/**
 * SakugaVFX.js — Bước 20: HD Anime Sakuga VFX vẽ TRỰC TIẾP 60fps (thay toàn bộ spritesheet VFX cũ)
 * ------------------------------------------------------------------------------------------------
 * Vector thuần (Path2D/Canvas 2D) → sắc nét ở mọi độ phân giải, chạy y hệt trên 2D và 3D HD-2D
 * (lớp overlay đã được chiếu qua camera 3D). KHÔNG cấp phát mảng hạt mỗi frame: mọi "hạt" được tính
 * tất định từ seed + thời gian (zero-GC) → nhiều Ultimate cùng lúc vẫn mượt trên điện thoại.
 *
 * NGÔN NGỮ HÌNH ẢNH (Tensura / Studio 8bit)
 *   · Vệt chém: lưỡi liềm VÁT NHỌN 2 đầu (đường cong Bézier khép kín), lõi trắng #FFF, hào quang màu nguyên tố
 *     (composite 'lighter'), 2–3 đường gió mảnh, sao 4 cánh ở điểm chạm.
 *   · Cel-shading: lửa / khói / sét là đa giác răng cưa, khối rõ (lửa đen lõi rực · sét gãy khúc ziczac).
 *   · Ultimate: 0.25s tụ lực — Vòng Ma Trận (lục giác + vòng cổ tự) xoay dưới đất → Impact Frame 35ms
 *     (chớp tương phản + tia tốc độ hội tụ 4 góc) + hit-stop 40ms + rung camera + chớp sáng 3D.
 *
 * API (HDVFX & VFX.js gọi):
 *   Sakuga.has(id) · Sakuga.ids() · Sakuga.dur(id) · Sakuga.CHARGE
 *   Sakuga.draw(ctx, v, p)            — instance hd_vfx (slash_<ch> / ult_<ch>_<chiêu>)
 *   Sakuga.slash(ctx, x, y, R, ang, prog, pal, o)  — vệt chém dùng chung (fx_slash_arc)
 *   Sakuga.bolt / flame / vortex / circle / star4 / shock — nét vẽ cơ bản
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const TAU = Math.PI * 2;
  const CHARGE = 0.25; // tụ lực Ultimate
  const IMPACT = 0.035; // Impact Frame

  // ---------------- ngẫu nhiên tất định ----------------
  const rnd = (s, i) => { const x = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
  const clamp01 = (k) => Math.min(1, Math.max(0, k));

  // ---------------- bảng màu 14 nhân vật: [hào quang, viền, lõi, thân tối] ----------------
  const PAL = {
    rimuru: { glow: '#38BDF8', edge: '#7DD3FC', core: '#FFFFFF', body: '#0C4A6E' },
    benimaru: { glow: '#FF2D55', edge: '#B026FF', core: '#FFE4F1', body: '#08030C' },
    shizue: { glow: '#FB923C', edge: '#FDE047', core: '#FFFFFF', body: '#7C2D12' },
    shion: { glow: '#A855F7', edge: '#E9D5FF', core: '#FFFFFF', body: '#2E1065' },
    souei: { glow: '#60A5FA', edge: '#E2E8F0', core: '#FFFFFF', body: '#0B1022' },
    shuna: { glow: '#F9A8D4', edge: '#FDE68A', core: '#FFFFFF', body: '#831843' },
    hakurou: { glow: '#CBD5E1', edge: '#F8FAFC', core: '#FFFFFF', body: '#334155', leaf: '#86EFAC' },
    ranga: { glow: '#22D3EE', edge: '#FDE047', core: '#FFFFFF', body: '#05070D' },
    geld: { glow: '#A3E635', edge: '#FDE047', core: '#FFFFFF', body: '#1A2E05' },
    gabiru: { glow: '#22D3EE', edge: '#A5F3FC', core: '#FFFFFF', body: '#164E63' },
    gobta: { glow: '#4ADE80', edge: '#BBF7D0', core: '#FFFFFF', body: '#052E16' },
    veldora: { glow: '#FACC15', edge: '#67E8F9', core: '#FFFFFF', body: '#05070D' },
    diablo: { glow: '#DC2626', edge: '#7F1D1D', core: '#FECACA', body: '#050203' },
    milim: { glow: '#FF4FD8', edge: '#FDE047', core: '#FFFFFF', body: '#500724' },
  };
  const palOf = (id) => PAL[String(id).replace(/^(slash|ult)_/, '').split('_')[0]] || PAL.rimuru;

  // ===================================================================== NÉT VẼ CƠ BẢN
  /**
   * Lưỡi liềm vát nhọn 2 đầu: dải cong quanh tâm (x,y) bán kính R, từ a0 → a1, dày tối đa w ở giữa.
   * Dựng bằng 2 đường cong (ngoài: R + w·sin, trong: R) nối Bézier → 2 đầu nhọn như dao cạo.
   */
  function crescent(ctx, x, y, R, a0, a1, w, squash = 1) {
    const N = 14;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = a0 + (a1 - a0) * t;
      const th = w * Math.pow(Math.sin(t * Math.PI), 0.85);
      const r = R + th * 0.5;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * squash;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    for (let i = N; i >= 0; i--) {
      const t = i / N, a = a0 + (a1 - a0) * t;
      const th = w * Math.pow(Math.sin(t * Math.PI), 0.85);
      const r = R - th * 0.5;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * squash);
    }
    ctx.closePath();
  }
  /** Sao 4 cánh kiểu anime (tia dài ngang/dọc + 4 tia chéo ngắn). */
  function star4(ctx, x, y, s, color, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    for (const [L, W] of [[s, s * 0.11], [s * 0.45, s * 0.07]]) {
      for (let k = 0; k < 4; k++) {
        ctx.rotate(L === s ? Math.PI / 2 : Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -L); ctx.lineTo(W, 0); ctx.lineTo(0, L); ctx.lineTo(-W, 0);
        ctx.closePath(); ctx.fill();
      }
      ctx.rotate(Math.PI / 4);
    }
    ctx.restore();
  }
  /** Sét gãy khúc ziczac (tất định theo seed + "nhịp giật" 30Hz). */
  function boltPath(ctx, x0, y0, x1, y1, seed, segs = 9, jit = 0.18) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < segs; i++) {
      const t = i / segs, o = (rnd(seed, i) - 0.5) * 2 * L * jit * Math.sin(t * Math.PI);
      ctx.lineTo(x0 + dx * t + nx * o, y0 + dy * t + ny * o);
    }
    ctx.lineTo(x1, y1);
  }
  function bolt(ctx, x0, y0, x1, y1, seed, w, cols, segs) {
    // cols: [quầng ngoài, viền, lõi] — 'lighter' cho quầng, lõi vẽ đè (đen hoặc trắng)
    ctx.save();
    ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = 'lighter';
    boltPath(ctx, x0, y0, x1, y1, seed, segs);
    ctx.strokeStyle = cols[0]; ctx.globalAlpha *= 0.55; ctx.lineWidth = w * 3.2; ctx.stroke();
    ctx.globalAlpha /= 0.55;
    ctx.strokeStyle = cols[1]; ctx.lineWidth = w * 1.6; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = cols[2]; ctx.lineWidth = w * 0.7; ctx.stroke();
    ctx.restore();
  }
  /** Ngọn lửa cel-shading: đa giác răng cưa, 3 lớp (viền rực · thân · lõi). */
  function flame(ctx, x, y, w, h, t, seed, cols) {
    const layers = [[1, cols[0]], [0.72, cols[1]], [0.42, cols[2]]];
    for (const [k, c] of layers) {
      const W = w * k, Hh = h * (0.55 + 0.45 * k);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - W / 2, y);
      const teeth = 5;
      for (let i = 0; i <= teeth * 2; i++) {
        const u = i / (teeth * 2);
        const tip = i % 2 === 1;
        const sway = Math.sin(t * 14 + seed + u * 6) * W * 0.12;
        const hh = tip ? Hh * (0.55 + 0.45 * rnd(seed, i + Math.floor(t * 18))) * Math.sin(u * Math.PI + 0.25) : Hh * 0.28 * Math.sin(u * Math.PI);
        ctx.lineTo(x - W / 2 + W * u + sway * (tip ? 1 : 0.3), y - hh);
      }
      ctx.lineTo(x + W / 2, y);
      ctx.quadraticCurveTo(x, y + W * 0.18, x - W / 2, y);
      ctx.fill();
    }
  }
  /** Vòng xung kích (elip phẳng theo mặt đất). */
  function shock(ctx, x, y, r, w, color, alpha, squash = 0.5) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * squash, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  /** Vòng Ma Trận Phép Thuật: 2 vòng + lục giác + vạch cổ tự, xoay, nằm trên mặt đất. */
  function circle(ctx, x, y, R, rot, color, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.5);
    ctx.globalAlpha *= alpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, TAU); ctx.stroke();
    ctx.rotate(rot);
    ctx.lineWidth = 1.6;
    for (const off of [0, Math.PI / 6]) { // 2 lục giác lồng → sao 6 cánh
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const a = off + (i / 6) * TAU; const px = Math.cos(a) * R * 0.84, py = Math.sin(a) * R * 0.84; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    ctx.rotate(-rot * 2.3);
    ctx.lineWidth = 2.2; // vòng cổ tự: vạch ngắn đều + vạch dài
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU, l = i % 3 === 0 ? 0.08 : 0.04;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); ctx.lineTo(Math.cos(a) * R * (0.88 + l), Math.sin(a) * R * (0.88 + l)); ctx.stroke();
    }
    ctx.restore();
  }
  /** Lốc xoáy cel-shading: nhiều dải xoắn răng cưa đen tuyền, viền tím điện + cyan, hố đen giữa. */
  function vortex(ctx, x, y, R, t, seed, cols, squash = 0.6, pull = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);
    const arms = 7;
    for (let a = 0; a < arms; a++) {
      const base = (a / arms) * TAU + t * 5.5;
      for (const [w, c, comp] of [[1, cols[1], 'lighter'], [0.62, cols[2], 'lighter'], [0.4, cols[0], 'source-over']]) {
        ctx.globalCompositeOperation = comp;
        ctx.fillStyle = c;
        ctx.beginPath();
        const N = 10;
        for (let i = 0; i <= N; i++) {
          const u = i / N, r = R * (1 - u * 0.86), an = base + u * 2.6;
          const th = R * 0.16 * w * Math.sin(u * Math.PI) * (0.8 + 0.4 * rnd(seed + a, i));
          const px = Math.cos(an) * (r + th), py = Math.sin(an) * (r + th);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        for (let i = N; i >= 0; i--) {
          const u = i / N, r = R * (1 - u * 0.86), an = base + u * 2.6;
          const th = R * 0.16 * w * Math.sin(u * Math.PI);
          ctx.lineTo(Math.cos(an) * (r - th), Math.sin(an) * (r - th));
        }
        ctx.closePath(); ctx.fill();
      }
    }
    // hố đen + viền chân trời sự kiện
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.arc(0, 0, R * 0.2, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = cols[2]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, TAU); ctx.stroke();
    // dải năng lượng bị hút vào tâm
    if (pull) {
      ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const k = (t * 1.6 + rnd(seed, i)) % 1;
        const an = rnd(seed, i + 20) * TAU + k * 1.6;
        const r0 = R * 1.45 * (1 - k), r1 = r0 * 0.7;
        ctx.globalAlpha = 0.9 * Math.sin(k * Math.PI);
        ctx.strokeStyle = i % 2 ? cols[1] : cols[2];
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); ctx.lineTo(Math.cos(an + 0.35) * r1, Math.sin(an + 0.35) * r1); ctx.stroke();
      }
    }
    ctx.restore();
  }
  /** Impact Frame: chớp tương phản + tia tốc độ hội tụ từ 4 góc. */
  function impact(ctx, color) {
    const W = T.Config.VIEW_W, H = T.Config.VIEW_H;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(8,4,16,0.92)';
    const cx = W / 2, cy = H / 2;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + rnd(7, i) * 0.2;
      const r0 = Math.max(W, H) * 0.95, r1 = Math.min(W, H) * (0.3 + rnd(9, i) * 0.12);
      const w = 0.018 + rnd(11, i) * 0.02;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a - w) * r0, cy + Math.sin(a - w) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a + w) * r0, cy + Math.sin(a + w) * r0);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // ===================================================================== VỆT CHÉM (đòn thường)
  /**
   * Vệt chém vát nhọn quanh (x,y): R = bán kính, ang = hướng chém, prog 0..1 (quét nhanh rồi tan).
   * o.style: 'crescent' | 'black' | 'thin' | 'claws' | 'punch' | 'thrust' | 'bolt' · o.flip đảo chiều quét.
   */
  function slash(ctx, x, y, R, ang, k, pal, o = {}) {
    const style = o.style || 'crescent';
    const sweep = ease(k / 0.45), fade = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
    const span = o.span || 2.3;
    const dir = o.flip ? -1 : 1;
    const head = ang - (dir * span) / 2 + dir * span * sweep;
    const tail = head - dir * span * 0.72 * Math.min(1, sweep * 1.4);
    const a0 = Math.min(head, tail), a1 = Math.max(head, tail);
    const w = (o.width || R * 0.36) * (0.55 + 0.45 * fade);
    ctx.save();
    ctx.globalAlpha *= fade;
    if (style === 'claws') {
      for (let i = 0; i < 5; i++) { // Diablo: 5 đường vuốt song song đen – đỏ máu
        const off = (i - 2) * R * 0.13;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = pal.glow; crescent(ctx, x, y, R + off, a0, a1, w * 0.45); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = pal.body; crescent(ctx, x, y, R + off, a0 + 0.05, a1 - 0.05, w * 0.2); ctx.fill();
      }
    } else if (style === 'punch' || style === 'thrust') {
      const L = R * (style === 'punch' ? 1.4 : 1.8) * sweep, ca = Math.cos(ang), sa = Math.sin(ang);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      for (const [ww, c] of [[w * 1.1, pal.glow], [w * 0.55, pal.edge], [w * 0.22, pal.core]]) {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(0, -ww * 0.15); ctx.quadraticCurveTo(L * 0.6, -ww, L, 0); ctx.quadraticCurveTo(L * 0.6, ww, 0, ww * 0.15); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      if (style === 'punch') { star4(ctx, x + ca * L, y + sa * L, R * 0.55 * fade, pal.edge, k * 2); star4(ctx, x + ca * L, y + sa * L, R * 0.3 * fade, '#FFFFFF', k * 2); }
    } else {
      ctx.globalCompositeOperation = 'lighter';
      const thin = style === 'thin' ? 0.45 : 1;
      ctx.fillStyle = pal.glow; crescent(ctx, x, y, R, a0, a1, w * 1.25 * thin); ctx.fill();
      ctx.fillStyle = pal.edge; crescent(ctx, x, y, R, a0, a1, w * 0.7 * thin); ctx.fill();
      if (style === 'black') { // Hắc Viêm: lõi đen tuyền viền đỏ–tím
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = pal.body; crescent(ctx, x, y, R, a0 + 0.04, a1 - 0.04, w * 0.42); ctx.fill();
      } else { ctx.fillStyle = pal.core; crescent(ctx, x, y, R, a0, a1, w * 0.3 * thin); ctx.fill(); }
      // 2–3 đường gió mảnh
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = pal.edge; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const rr = R * (1.18 + i * 0.12), aa0 = a0 + (a1 - a0) * (0.15 + i * 0.1), aa1 = a1 - (a1 - a0) * 0.05;
        ctx.globalAlpha = fade * (0.75 - i * 0.2);
        ctx.beginPath(); ctx.arc(x, y, rr, aa0, aa1); ctx.stroke();
      }
      ctx.globalAlpha = fade;
      if (style === 'bolt') { // Shion: tia sét tím xé đất theo vệt
        const hx = x + Math.cos(head) * R, hy = y + Math.sin(head) * R;
        bolt(ctx, x + Math.cos(tail) * R, y + Math.sin(tail) * R, hx, hy, Math.floor(k * 30), 2, [pal.glow, pal.edge, '#FFFFFF'], 6);
      }
      if (style === 'thin' && pal.leaf) { // Hakurou: cánh lá trúc bay theo đường kiếm
        ctx.fillStyle = pal.leaf;
        for (let i = 0; i < 5; i++) {
          const aa = a0 + (a1 - a0) * rnd(o.seed || 1, i), rr = R * (0.9 + rnd(o.seed || 1, i + 9) * 0.5) + k * 18;
          const lx = x + Math.cos(aa) * rr, ly = y + Math.sin(aa) * rr;
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(aa + k * 6);
          ctx.beginPath(); ctx.ellipse(0, 0, 5, 1.6, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
      }
    }
    // sao 4 cánh bung ra ở điểm chạm (cuối nhát chém)
    if (k > 0.22 && k < 0.8 && style !== 'punch') {
      const kk = (k - 0.22) / 0.58;
      const hx = x + Math.cos(ang + (dir * span) / 2 * 0.6) * R, hy = y + Math.sin(ang + (dir * span) / 2 * 0.6) * R;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - kk);
      star4(ctx, hx, hy, R * 0.5 * (0.5 + kk), pal.edge, kk * 1.2);
      star4(ctx, hx, hy, R * 0.28 * (0.5 + kk), '#FFFFFF', kk * 1.2);
    }
    ctx.restore();
  }
  const SLASH_STYLE = { benimaru: 'black', diablo: 'claws', hakurou: 'thin', milim: 'punch', gabiru: 'thrust', shion: 'bolt', souei: 'thin', veldora: 'bolt', ranga: 'bolt' };

  // ===================================================================== ULTIMATE
  /** Khung chung: tụ lực (Vòng Ma Trận) → Impact Frame → thân chiêu (k: 0..1 sau tụ lực). */
  function ultFrame(ctx, v, p, pal, body) {
    const t = v.t, R = (v.size || 250) / 2;
    const gx = p.x, gy = p.y + (v.ang === undefined ? 0 : 0);
    // 1) Vòng Ma Trận dưới đất
    const cA = t < CHARGE ? ease(t / CHARGE) : Math.max(0, 1 - (t - CHARGE) / 0.5);
    circle(ctx, gx, gy + R * 0.12, R * 0.75 * (0.6 + 0.4 * ease(t / CHARGE)), t * 3, pal.glow, cA * 0.95);
    circle(ctx, gx, gy + R * 0.12, R * 0.45, -t * 4, pal.edge, cA * 0.7);
    if (t < CHARGE) { // hạt tụ lực bay vào tâm
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = pal.edge;
      for (let i = 0; i < 14; i++) {
        const k = (t / CHARGE + rnd(v.seed, i)) % 1, an = rnd(v.seed, i + 30) * TAU, r = R * (1.1 - k);
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.fillRect(gx + Math.cos(an) * r - 1.5, gy + Math.sin(an) * r * 0.55 - 1.5, 3, 3);
      }
      ctx.restore();
      return;
    }
    // 2) thân chiêu
    const k = clamp01((t - CHARGE) / Math.max(0.01, v.dur - CHARGE));
    body(ctx, gx, gy, R, k, t - CHARGE);
    // 3) Impact Frame 35ms ngay lúc bùng nổ
    if (t >= CHARGE && t < CHARGE + IMPACT) impact(ctx, pal.glow);
  }

  const ULTS = {
    // Thôn Phệ / Bạo Thực Beelzebuth: lốc xoáy sương mù đen tuyền viền tím điện + cyan, hút dải năng lượng vào hố đen
    beelzebuth(ctx, x, y, R, k, t, v) {
      const g = k < 0.15 ? ease(k / 0.15) : k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1;
      ctx.save(); ctx.globalAlpha *= g;
      vortex(ctx, x, y, R * 0.8 * (0.7 + 0.3 * g), t, v.seed, ['#050208', '#8B5CF6', '#22D3EE'], 0.62, true);
      ctx.restore();
      shock(ctx, x, y, R * (0.3 + k * 0.9), 3, '#A78BFA', 1 - k);
    },
    // Thần Chi Nộ Megiddo: thấu kính nước lơ lửng loé sáng → hàng chục tia laser trắng–vàng siêu mảnh đâm xuống
    megiddo(ctx, x, y, R, k, t, v) {
      const lensY = y - R * 1.15;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const lx = x + (rnd(v.seed, i) - 0.5) * R * 1.6, ly = lensY + (rnd(v.seed, i + 9) - 0.5) * R * 0.3;
        const fl = 0.6 + 0.4 * Math.sin(t * 30 + i);
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.strokeStyle = '#A5F3FC'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(lx, ly, 7, 4, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#E0F2FE'; ctx.beginPath(); ctx.ellipse(lx - 2, ly - 1, 2.5, 1.4, 0, 0, TAU); ctx.fill();
        if (k < 0.75) star4(ctx, lx, ly, 10 * fl, '#FFFBEB', t * 3);
        // tia laser trắng–vàng siêu mảnh
        for (let j = 0; j < 3; j++) {
          const kk = clamp01(k * 3 - j * 0.35 - rnd(v.seed, i + j * 3) * 0.4);
          if (kk <= 0 || kk >= 1) continue;
          const tx = x + (rnd(v.seed, i * 7 + j) - 0.5) * R * 0.9, ty = y + (rnd(v.seed, i * 5 + j) - 0.5) * R * 0.35;
          ctx.globalAlpha = 1 - kk;
          ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.stroke();
          star4(ctx, tx, ty, 12 * (1 - kk) + 4, '#FFFFFF', kk);
        }
      }
      ctx.globalAlpha = Math.max(0, 0.7 - k * 2);
      ctx.fillStyle = '#FFFBEB'; ctx.beginPath(); ctx.ellipse(x, y, R * 0.7, R * 0.3, 0, 0, TAU); ctx.fill(); // chớp nổ trắng chói
      ctx.restore();
    },
    // Hắc Viêm Ngục: lồng cầu bán trong suốt → bùng nổ lửa đen viền đỏ tím cel-shading + sóng xung kích
    hell_flare(ctx, x, y, R, k, t, v, pal) {
      const cage = clamp01(k / 0.3), boom = clamp01((k - 0.3) / 0.7);
      ctx.save();
      if (k < 0.35) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha *= 0.55 * (1 - clamp01((k - 0.25) / 0.1));
        ctx.strokeStyle = pal.edge; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y - R * 0.3, R * 0.55 * cage, Math.PI, TAU); ctx.ellipse(x, y - R * 0.3, R * 0.55 * cage, R * 0.2 * cage, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = pal.glow; ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.arc(x, y - R * 0.3, R * 0.55 * cage, 0, TAU); ctx.fill();
      }
      if (boom > 0) {
        const fade = 1 - clamp01((boom - 0.6) / 0.4);
        ctx.globalAlpha = fade;
        ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 9; i++) {
          const an = (i / 9) * TAU + rnd(v.seed, i), d = R * 0.42 * ease(boom) * (0.5 + rnd(v.seed, i + 3) * 0.5);
          flame(ctx, x + Math.cos(an) * d, y + Math.sin(an) * d * 0.45, R * 0.5, R * (0.6 + rnd(v.seed, i + 6) * 0.5) * (0.4 + 0.6 * ease(boom)), t, v.seed + i, [pal.glow, pal.edge, pal.body]);
        }
        flame(ctx, x, y + 4, R * 0.7, R * 1.25 * ease(boom), t, v.seed + 99, [pal.glow, pal.body, '#000000']);
        shock(ctx, x, y, R * (0.4 + boom * 1.1), 5, pal.glow, (1 - boom) * 1.2);
        shock(ctx, x, y, R * (0.2 + boom * 0.8), 2, '#FFFFFF', 1 - boom);
      }
      ctx.restore();
    },
    // Vòng lửa Ifrit (Shizue): cột lửa cel quanh vòng tròn
    flare_circle(ctx, x, y, R, k, t, v, pal) {
      const g = k < 0.2 ? ease(k / 0.2) : 1 - clamp01((k - 0.75) / 0.25);
      ctx.save(); ctx.globalAlpha *= g;
      for (let i = 0; i < 10; i++) {
        const an = (i / 10) * TAU + t * 1.5;
        flame(ctx, x + Math.cos(an) * R * 0.62, y + Math.sin(an) * R * 0.3, R * 0.22, R * (0.5 + 0.2 * Math.sin(t * 9 + i)), t, v.seed + i, [pal.glow, pal.edge, '#FFFFFF']);
      }
      flame(ctx, x, y, R * 0.45, R * 0.9, t, v.seed, [pal.glow, pal.edge, '#FFF7ED']);
      ctx.restore();
      shock(ctx, x, y, R * (0.5 + k * 0.6), 3, pal.glow, 1 - k);
    },
    // Hắc Lôi (Veldora / Ranga): cột sét răng cưa lõi đen viền vàng–xanh ngọc giật thẳng từ trời + vòng điện mặt đất
    black_lightning(ctx, x, y, R, k, t, v, pal) {
      const fl = Math.floor(t * 30);
      ctx.save();
      const g = 1 - clamp01((k - 0.7) / 0.3);
      ctx.globalAlpha *= g;
      for (let i = 0; i < 5; i++) {
        const ox = (rnd(v.seed + fl, i) - 0.5) * R * 0.7;
        bolt(ctx, x + ox * 0.3, y - R * 2.2, x + ox, y, v.seed + fl * 7 + i, i ? 3 : 6, ['#FACC15', '#22D3EE', '#05070D'], 11);
      }
      for (let i = 0; i < 6; i++) { // vòng điện lan trên mặt đất
        const an = (i / 6) * TAU + rnd(fl, i), r = R * (0.3 + k * 0.7);
        bolt(ctx, x, y, x + Math.cos(an) * r, y + Math.sin(an) * r * 0.5, v.seed + fl + i * 3, 1.6, ['#FACC15', '#67E8F9', '#FFFFFF'], 5);
      }
      ctx.restore();
      shock(ctx, x, y, R * (0.3 + k * 0.8), 3, '#FDE047', g);
      shock(ctx, x, y, R * (0.2 + k * 0.6), 2, '#67E8F9', g);
    },
    // Drago Nova (Milim): quả cầu sao hồng–vàng 4 tia chữ thập → chùm năng lượng hủy diệt + 2 vòng xung kích
    drago_nova(ctx, x, y, R, k, t, v, pal) {
      const ang = v.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang);
      const orb = k < 0.3 ? ease(k / 0.3) : 1 - clamp01((k - 0.3) / 0.25);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (orb > 0) {
        ctx.globalAlpha = orb;
        ctx.fillStyle = pal.glow; ctx.beginPath(); ctx.arc(x, y, R * 0.28, 0, TAU); ctx.fill();
        ctx.fillStyle = pal.edge; ctx.beginPath(); ctx.arc(x, y, R * 0.18, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, R * 0.09, 0, TAU); ctx.fill();
        star4(ctx, x, y, R * 0.95 * orb, pal.edge, t * 0.6);
        star4(ctx, x, y, R * 0.55 * orb, '#FFFFFF', t * 0.6);
      }
      const bm = clamp01((k - 0.25) / 0.6);
      if (bm > 0 && bm < 1) {
        const L = R * 3.2 * ease(bm * 2), wv = R * 0.34 * (1 - bm) + 4;
        ctx.globalAlpha = 1 - bm * 0.6;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        for (const [ww, c] of [[wv * 1.4, pal.glow], [wv * 0.8, pal.edge], [wv * 0.35, '#FFFFFF']]) {
          ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -ww * 0.6); ctx.lineTo(L, -ww / 2); ctx.lineTo(L + ww, 0); ctx.lineTo(L, ww / 2); ctx.lineTo(0, ww * 0.6); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        shock(ctx, x + ca * R * 0.3, y + sa * R * 0.3, R * (0.3 + bm * 0.9), 4, pal.glow, 1 - bm, 0.75);
        shock(ctx, x + ca * R * 0.3, y + sa * R * 0.3, R * (0.15 + bm * 0.6), 3, pal.edge, 1 - bm, 0.75);
      }
      ctx.restore();
    },
    // Tơ Thép (Souei): lưới tơ bạc căng ngang màn hình loé sáng rồi cắt đồng loạt
    steel_thread(ctx, x, y, R, k, t, v, pal) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      const pull = ease(k / 0.35), cut = clamp01((k - 0.45) / 0.15), fade = 1 - clamp01((k - 0.6) / 0.4);
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * Math.PI + rnd(v.seed, i) * 0.2, L = R * 2.4 * pull;
        const ox = Math.cos(an) * L, oy = Math.sin(an) * L * 0.55;
        ctx.globalAlpha = fade * (cut > 0 && cut < 1 ? 1 : 0.75);
        ctx.strokeStyle = cut > 0 ? '#FFFFFF' : pal.edge; ctx.lineWidth = cut > 0 && cut < 1 ? 2.2 : 1;
        ctx.beginPath(); ctx.moveTo(x - ox, y - oy); ctx.lineTo(x + ox, y + oy); ctx.stroke();
      }
      if (cut > 0 && cut < 1) { star4(ctx, x, y, R * 0.7, '#FFFFFF', 0.3); for (let i = 0; i < 5; i++) star4(ctx, x + (rnd(v.seed, i) - 0.5) * R, y + (rnd(v.seed, i + 5) - 0.5) * R * 0.5, 14, pal.edge, i); }
      ctx.restore();
    },
    // Thánh Quang (Shuna): vòng hoa anh đào + cột sáng hồng–vàng thanh tẩy
    holy(ctx, x, y, R, k, t, v, pal) {
      const g = k < 0.15 ? ease(k / 0.15) : 1 - clamp01((k - 0.7) / 0.3);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= g;
      const w = R * 0.42;
      for (const [ww, c, a] of [[w, pal.glow, 0.45], [w * 0.55, pal.edge, 0.7], [w * 0.2, '#FFFFFF', 1]]) {
        ctx.globalAlpha = g * a; ctx.fillStyle = c; ctx.fillRect(x - ww / 2, y - R * 2.4, ww, R * 2.4);
      }
      ctx.globalAlpha = g;
      for (let i = 0; i < 16; i++) { // vòng hoa anh đào xoay
        const an = (i / 16) * TAU + t * 1.4, rr = R * (0.55 + 0.08 * Math.sin(t * 3 + i));
        const px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.45 - (i % 2) * 8;
        ctx.save(); ctx.translate(px, py); ctx.rotate(an + t * 2);
        ctx.fillStyle = i % 3 ? '#FBCFE8' : '#FDE68A';
        for (let q = 0; q < 5; q++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.ellipse(0, -4, 2.2, 4, 0, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      ctx.restore();
      shock(ctx, x, y, R * (0.3 + k * 0.8), 2, pal.edge, g);
    },
    // Chém hỗn mang (Shion) / Nhất Thiểm (Hakurou) / Gió đen (Gobta) / Vuốt tận thế (Diablo)…: nhát chém khổng lồ cel
    giant_slash(ctx, x, y, R, k, t, v, pal, style) {
      const n = style === 'thin' ? 6 : style === 'claws' ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const kk = clamp01(k * (n > 2 ? 1.8 : 1.3) - i * 0.12);
        if (kk <= 0 || kk >= 1) continue;
        const ang = (v.ang !== undefined ? v.ang : -0.5) + (i % 2 ? Math.PI * 0.9 : 0) + rnd(v.seed, i) * 0.5;
        slash(ctx, x, y - R * 0.15, R * (0.75 + 0.1 * i), ang, kk, pal, { style: style || 'crescent', span: 2.9, width: R * 0.34, flip: !!(i % 2), seed: v.seed + i });
      }
      if (style === 'bolt') for (let i = 0; i < 4; i++) bolt(ctx, x, y, x + (rnd(v.seed, i) - 0.5) * R * 1.6, y + (rnd(v.seed, i + 4) - 0.5) * R * 0.6, v.seed + Math.floor(t * 30) + i, 2.2, [pal.glow, pal.edge, '#FFFFFF'], 7);
      if (style === 'claws') { // tận thế: vòm đen + cột máu
        ctx.save();
        ctx.globalAlpha *= 1 - k; ctx.fillStyle = '#050203';
        ctx.beginPath(); ctx.arc(x, y, R * 0.6 * ease(k * 2), Math.PI, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = pal.glow; ctx.fillRect(x - R * 0.12, y - R * 2, R * 0.24, R * 2);
        ctx.restore();
      }
      shock(ctx, x, y, R * (0.3 + k), 3, pal.glow, 1 - k);
    },
  };
  // id Ultimate → công thức
  const ULT_OF = {
    ult_rimuru_beelzebuth: 'beelzebuth', ult_rimuru_megiddo: 'megiddo',
    ult_benimaru_hell_flare: 'hell_flare', ult_shizue_flare_circle: 'flare_circle',
    ult_shion_chaotic_cleave: ['giant_slash', 'bolt'], ult_souei_steel_thread: 'steel_thread',
    ult_shuna_disintegration: 'holy', ult_hakurou_haze_slash: ['giant_slash', 'thin'],
    ult_ranga_death_storm: 'black_lightning', ult_geld_chaos_eater: 'chaos', ult_gabiru_vortex_crash: 'water_vortex',
    ult_gobta_shadow_tempest: ['giant_slash', 'crescent'], ult_veldora_storm_blast: 'black_lightning',
    ult_diablo_end_of_world: ['giant_slash', 'claws'], ult_milim_drago_nova: 'drago_nova',
  };
  ULTS.chaos = (ctx, x, y, R, k, t, v, pal) => { // Bạo Thực Geld: xoáy ăn mòn vàng–lục
    const g = k < 0.15 ? ease(k / 0.15) : 1 - clamp01((k - 0.75) / 0.25);
    ctx.save(); ctx.globalAlpha *= g; vortex(ctx, x, y, R * 0.75, t, v.seed, ['#0A1402', '#A3E635', '#FDE047'], 0.55, true); ctx.restore();
  };
  ULTS.water_vortex = (ctx, x, y, R, k, t, v, pal) => { // Gabiru: xoáy nước + mũi giáo
    const g = k < 0.15 ? ease(k / 0.15) : 1 - clamp01((k - 0.75) / 0.25);
    ctx.save(); ctx.globalAlpha *= g; vortex(ctx, x, y, R * 0.7, t, v.seed, ['#0E3A4F', '#22D3EE', '#E0F2FE'], 0.55, false); ctx.restore();
    slash(ctx, x - R * 0.6, y, R * 0.9, 0, clamp01(k * 1.5), pal, { style: 'thrust' });
  };

  const DUR = { slash: 0.3, ult: 1.45 };
  const EXTRA_IDS = ['ult_rimuru_megiddo'];

  const Sakuga = {
    CHARGE, PAL, palOf,
    has(id) { return /^slash_/.test(id) ? !!PAL[id.slice(6)] : !!ULT_OF[id]; },
    ids() { return [...Object.keys(PAL).map((c) => 'slash_' + c), ...Object.keys(ULT_OF)]; },
    extraIds: EXTRA_IDS,
    dur(id) { return /^ult_/.test(id) ? DUR.ult : DUR.slash; },
    /** Vẽ 1 instance hd_vfx tại p (toạ độ màn hình). */
    draw(ctx, v, p) {
      const id = v.hd;
      const pal = palOf(id);
      ctx.save();
      if (v.alpha !== undefined) ctx.globalAlpha = v.alpha;
      if (/^slash_/.test(id)) {
        const ch = id.slice(6);
        const k = clamp01(v.t / v.dur);
        const R = (v.size || 116) * 0.42;
        const ang = v.ang || 0;
        const flip = !!v.mirror || Math.cos(ang) < 0;
        slash(ctx, p.x, p.y, R, ang + (flip ? -1 : 1) * Math.PI * 0.08, k, pal, { style: SLASH_STYLE[ch] || 'crescent', flip, seed: v.seed });
      } else {
        const rec = ULT_OF[id];
        const name = Array.isArray(rec) ? rec[0] : rec, style = Array.isArray(rec) ? rec[1] : null;
        const fn = ULTS[name] || ULTS.giant_slash;
        ultFrame(ctx, v, p, pal, (c, x, y, R, k, t) => fn(c, x, y, R, k, t, v, pal, style));
      }
      ctx.restore();
    },
    slash, crescent, star4, bolt, flame, vortex, circle, shock, impact,
  };
  T.Sakuga = Sakuga;

  // ===================================================================== HIỆU ỨNG KỸ NĂNG CŨ → SAKUGA
  // Giữ nguyên tên / thời lượng / lớp (nơi gọi spawn không đổi) — chỉ thay hàm vẽ.
  const V = T.VFX;
  if (!V) return;
  const D = V.DEFS;
  const hexPal = (c) => ({ glow: c || '#7DD3FC', edge: '#E0F2FE', core: '#FFFFFF', body: '#0B1022' });
  // Vệt chém combo / kỹ năng: lưỡi liềm vát nhọn
  D.fx_slash_arc.draw = (ctx, o, k, S, p) => {
    const dark = o.color && /^#(1|2|3)/.test(o.color);
    const pal = dark ? { glow: '#B026FF', edge: '#FF2D55', core: '#FFE4F1', body: o.color } : hexPal(o.color);
    slash(ctx, p.x, p.y, (o.r || 22) * S, o.ang + (o.flip ? 0.25 : -0.25), k, pal, { style: dark ? 'black' : 'crescent', flip: !!o.flip, span: o.span || 2.2, width: (o.width || 5) * S * 1.3, seed: o.seed });
  };
  // Thôn Phệ: lốc xoáy đen tuyền viền tím điện + cyan hút dải năng lượng vào hố đen
  D.vfx_predator.draw = (ctx, o, k, S, p) => {
    const g = k < 0.15 ? ease(k / 0.15) : 1 - clamp01((k - 0.7) / 0.3);
    ctx.save(); ctx.globalAlpha *= g;
    vortex(ctx, p.x, p.y, (o.r || 26) * S * (1.05 - k * 0.35), o.t, o.seed * 100, ['#050208', '#8B5CF6', '#22D3EE'], 0.66, true);
    ctx.restore();
  };
  // Hắc Viêm: lửa đen cel-shading viền đỏ–tím bùng lên rồi tắt
  D.vfx_black_flame.draw = (ctx, o, k, S, p) => {
    const r = (o.r || 10) * S, g = 1 - clamp01((k - 0.55) / 0.45);
    ctx.save(); ctx.globalAlpha *= g;
    const n = Math.max(3, Math.min(7, Math.round(r / 12)));
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU + o.seed, d = r * 0.55 * ease(k * 2);
      flame(ctx, p.x + Math.cos(an) * d, p.y + Math.sin(an) * d * 0.45, r * 0.7, r * 1.4 * (0.5 + 0.5 * ease(k * 3)), o.t, o.seed * 50 + i, ['#FF2D55', '#B026FF', '#05020A']);
    }
    flame(ctx, p.x, p.y, r * 0.9, r * 1.9 * ease(k * 3), o.t, o.seed * 77, ['#FF2D55', '#08030C', '#000000']);
    ctx.restore();
    shock(ctx, p.x, p.y, r * (0.6 + k * 0.9), 2.5, '#FF2D55', 1 - k);
  };
  // Tia nước vỡ tung khi Thủy Nhận trúng quái
  D.fx_water_splash = {
    layer: 'top', dur: 0.32,
    draw(ctx, o, k, S, p) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a0 = (o.ang || 0);
      for (let i = 0; i < 9; i++) {
        const a = a0 + (rnd(o.seed * 10, i) - 0.5) * 2.4, d = (6 + 22 * ease(k)) * S * (0.5 + rnd(o.seed * 10, i + 9) * 0.6);
        const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7 + k * k * 10 * S;
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = i % 3 ? '#7DD3FC' : '#FFFFFF';
        ctx.beginPath(); ctx.ellipse(x, y, 2.4 * S * (1 - k * 0.5), 1.1 * S, a, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1 - k; star4(ctx, p.x, p.y, 9 * S * (1 - k * 0.6), '#E0F2FE', k);
      shock(ctx, p.x, p.y + 6, (4 + k * 14) * S, 2, '#FFFFFF', 1 - k, 0.45);
      ctx.restore();
    },
  };

  // Đạn kỹ năng: Thủy Nhận gương sắc + dải bọt trắng · Hắc Viêm cầu lửa đen
  const origProj = V.drawProjectile;
  V.drawProjectile = function (ctx, pj, p, S) {
    if (pj.vfx === 'vfx_water_blade') {
      const ang = Math.atan2(pj.vy, pj.vx);
      // dải bọt trắng phía sau (vị trí cũ lưu trong pj._tr — toạ độ thế giới)
      if (pj._tr && pj._cam) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < pj._tr.length; i++) {
          const q = pj._cam.toScreen(pj._tr[i].x, pj._tr[i].y), a = (i + 1) / (pj._tr.length + 1);
          ctx.globalAlpha = a * 0.7; ctx.fillStyle = i % 2 ? '#E0F2FE' : '#7DD3FC';
          ctx.beginPath(); ctx.ellipse(q.x, q.y, 3.2 * S * a, 1.4 * S * a, ang, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      const pal = { glow: '#38BDF8', edge: '#A5F3FC', core: '#FFFFFF', body: '#0C4A6E' };
      ctx.fillStyle = pal.glow; crescent(ctx, -4 * S, 0, 8 * S, -1.15, 1.15, 3.2 * S); ctx.fill();
      ctx.fillStyle = pal.edge; crescent(ctx, -4 * S, 0, 8 * S, -1.05, 1.05, 1.8 * S); ctx.fill();
      ctx.fillStyle = pal.core; crescent(ctx, -4 * S, 0, 8.2 * S, -0.9, 0.9, 0.7 * S); ctx.fill(); // mép gương sắc lẹm
      ctx.restore();
      return;
    }
    if (pj.vfx === 'vfx_black_flame') {
      ctx.save();
      flame(ctx, p.x, p.y + 6 * S, 9 * S, 16 * S, pj.t || 0, 3, ['#FF2D55', '#B026FF', '#05020A']);
      ctx.restore();
      return;
    }
    return origProj(ctx, pj, p, S);
  };
  // Vùng kỹ năng: Megiddo laser trắng–vàng siêu mảnh · Hắc Lôi sét răng cưa lõi đen viền vàng–cyan
  Sakuga.zone = function (ctx, z, p, S) {
    const k = z.t / z.dur;
    if (z.type === 'beam') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const top = p.y - 420, sway = (rnd(z.x, 1) - 0.5) * 60;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.moveTo(p.x + sway, top); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.5; ctx.stroke();
      star4(ctx, p.x, p.y, 26 * (1 - k) + 6, '#FFFFFF', k);
      ctx.fillStyle = '#FFFBEB'; ctx.globalAlpha = (1 - k) * 0.8; ctx.beginPath(); ctx.ellipse(p.x, p.y, 22 * (1 - k * 0.5), 9, 0, 0, TAU); ctx.fill();
      ctx.restore();
      return true;
    }
    if (z.type === 'lightning') {
      const fl = Math.floor(z.t * 30);
      ctx.save(); ctx.globalAlpha = 1 - k;
      for (let b = 0; b < 3; b++) bolt(ctx, p.x + (rnd(fl, b) - 0.5) * 40, p.y - 280, p.x + (rnd(fl, b + 3) - 0.5) * 20, p.y, fl * 5 + b, b ? 2.5 : 4.5, ['#FACC15', '#22D3EE', '#05070D'], 10);
      for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU + fl; const r = z.radius * S * (0.4 + k * 0.6); bolt(ctx, p.x, p.y, p.x + Math.cos(an) * r, p.y + Math.sin(an) * r * 0.5, fl + i * 9, 1.4, ['#FACC15', '#67E8F9', '#FFFFFF'], 5); }
      ctx.restore();
      shock(ctx, p.x, p.y, z.radius * S * (0.5 + k * 0.5), 2.5, '#FDE047', 1 - k);
      return true;
    }
    return false;
  };
})();
