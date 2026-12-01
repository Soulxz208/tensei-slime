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
  // Bước 27: Ma Vương & nhân vật mới (bảng màu theo Tensura Wiki)
  Object.assign(PAL, {
    guy_crimson: { glow: '#E11D48', edge: '#FDA4AF', core: '#FFFFFF', body: '#0A0204' }, // Death Streak: ánh sáng đen xuyên mọi vật chất
    luminous: { glow: '#C4B5FD', edge: '#F5F3FF', core: '#FFFFFF', body: '#1E0B2E', leaf: '#FB7185' }, // Thánh–Huyết: bạc tím + hoa hồng máu
    leon: { glow: '#FDE68A', edge: '#FFFBEB', core: '#FFFFFF', body: '#78350F' }, // Surya — Bạch Kim Quang
    dino: { glow: '#34D399', edge: '#D1FAE5', core: '#FFFFFF', body: '#052E16' }, // Astaroth — Đọa Thiên
    hinata: { glow: '#93C5FD', edge: '#EFF6FF', core: '#FFFFFF', body: '#1E3A8A', leaf: '#E0F2FE' }, // Melt Slash — Thánh Quang
    clayman: { glow: '#C026D3', edge: '#F5D0FE', core: '#FFFFFF', body: '#3B0764' }, // Demon Marionette — tơ rối tím
    razen: { glow: '#818CF8', edge: '#E0E7FF', core: '#FFFFFF', body: '#1E1B4B' }, // Ma Pháp Không Gian / Triệu Hồi
    apito: { glow: '#FACC15', edge: '#FEF9C3', core: '#FFFFFF', body: '#422006' }, // Độc Châm — Lethal Attack
    zegion: { glow: '#2DD4BF', edge: '#CCFBF1', core: '#FFFFFF', body: '#042F2E' }, // Dimension Ray — Thủy & Lôi
    dagruel: { glow: '#F59E0B', edge: '#FEF3C7', core: '#FFFFFF', body: '#451A03' }, // Đấu khí quyền cước — Tidal Wave
    ramiris: { glow: '#A7F3D0', edge: '#FDF4FF', core: '#FFFFFF', body: '#064E3B', leaf: '#F0ABFC' }, // Tiểu Thế Giới — tinh linh
  });
  const PAL_KEYS = () => Object.keys(PAL).sort((a, b) => b.length - a.length);
  const palOf = (id) => { const s = String(id).replace(/^(slash|ult)_/, ''); const k = PAL_KEYS().find((q) => s === q || s.startsWith(q + '_')); return PAL[k] || PAL.rimuru; };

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
  // ===================================================================== CHẤT LIỆU "KHỐI ĐẶC + VIỀN NEON" (Bước 21)
  // Theo clip nguyên tác: khối năng lượng ĐẶC (đen tuyền / trắng rực), mép RĂNG CƯA sắc, viền neon 2 lớp
  // (quầng rộng mờ + viền sáng mảnh) — tuyệt đối không dùng nét dây mảnh lưới / chấm tròn mờ.
  /** Tô path hiện tại: quầng neon rộng → thân đặc → viền neon sáng mảnh. */
  function neon(ctx, fill, rimA, rimB, w) {
    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rimA; ctx.globalAlpha *= 0.32; ctx.lineWidth = w * 3.4; ctx.stroke();
    ctx.globalAlpha /= 0.32; ctx.lineWidth = w * 1.6; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rimB; ctx.lineWidth = Math.max(1, w * 0.55); ctx.stroke();
    ctx.restore();
  }
  /** Path khối mây/khói răng cưa khép kín quanh (x,y): N mũi nhọn, độ gắt `spike`, cuộn theo t. */
  function blobPath(ctx, x, y, R, seed, t, N = 18, spike = 0.22, sq = 1) {
    ctx.beginPath();
    for (let i = 0; i <= N * 2; i++) {
      const a = (i / (N * 2)) * TAU + Math.sin(t * 1.3 + seed) * 0.15;
      const tip = i % 2 === 0;
      const r = R * (tip ? 1 + spike * (0.6 + 0.8 * rnd(seed, i % (N * 2) + Math.floor(t * 8) * 0)) : 1 - spike * 0.35) * (1 + 0.06 * Math.sin(t * 6 + i));
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * sq;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  /** Móng vuốt / xúc tu răng cưa: dải cong nhọn từ (x0,y0) theo góc a, dài L, cong `bend`. */
  function clawPath(ctx, x0, y0, a, L, w, bend, seed) {
    const N = 8;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, an = a + bend * u * u;
      pts.push([x0 + Math.cos(an) * L * u, y0 + Math.sin(an) * L * u, an]);
    }
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const [px, py, an] = pts[i]; const ww = w * (1 - i / N) * (i % 2 ? 1.25 : 0.8); ctx[i ? 'lineTo' : 'moveTo'](px + Math.cos(an - Math.PI / 2) * ww, py + Math.sin(an - Math.PI / 2) * ww); }
    for (let i = N; i >= 0; i--) { const [px, py, an] = pts[i]; const ww = w * (1 - i / N) * (i % 2 ? 0.7 : 1.1) * (0.8 + 0.4 * rnd(seed, i)); ctx.lineTo(px + Math.cos(an + Math.PI / 2) * ww, py + Math.sin(an + Math.PI / 2) * ww); }
    ctx.closePath();
  }
  /** Sao chữ thập 4 cánh anime (Cross-Flare): tia ngang/dọc kéo dài + quầng màu + lõi trắng. */
  function crossFlare(ctx, x, y, L, color, alpha = 1, thin = 0.05) {
    if (alpha <= 0 || L <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= alpha;
    for (const [len, w, c] of [[L, L * thin * 2.2, color], [L * 0.85, L * thin, '#FFFFFF']]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x - len, y); ctx.lineTo(x, y - w); ctx.lineTo(x + len, y); ctx.lineTo(x, y + w); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y - len * 0.8); ctx.lineTo(x + w, y); ctx.lineTo(x, y + len * 0.8); ctx.lineTo(x - w, y); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = color; ctx.globalAlpha *= 0.5;
    ctx.beginPath(); ctx.arc(x, y, L * 0.12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha *= 2;
    ctx.beginPath(); ctx.arc(x, y, L * 0.05, 0, TAU); ctx.fill();
    ctx.restore();
  }
  /** Khối lửa ĐẶC răng cưa cuộn sóng (Hắc Viêm): thân đen tuyền + viền neon đỏ–cam–tím. */
  function darkFlame(ctx, x, y, w, h, t, seed, rimA, rimB, fill = '#06020D') {
    const teeth = 6;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    for (let i = 0; i <= teeth * 2; i++) {
      const u = i / (teeth * 2), tip = i % 2 === 1;
      const sway = Math.sin(t * 12 + seed + u * 7) * w * 0.14 * (1 - u * 0.3);
      const hh = tip ? h * (0.5 + 0.5 * rnd(seed, i + Math.floor(t * 14))) * Math.pow(Math.sin(u * Math.PI), 0.7) : h * 0.3 * Math.sin(u * Math.PI);
      ctx.lineTo(x - w / 2 + w * u + sway, y - hh);
    }
    ctx.lineTo(x + w / 2, y);
    ctx.quadraticCurveTo(x, y + w * 0.2, x - w / 2, y);
    neon(ctx, fill, rimA, rimB, Math.max(1.5, w * 0.05));
  }
  /** Lốc xoáy KHỐI ĐẶC: 6–8 nhánh răng cưa sắc nhọn đen tuyền viền neon, co rút vào tâm (không nét dây). */
  function vortex(ctx, x, y, R, t, seed, cols, squash = 0.6, arms = 7) {
    if (R <= 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);
    for (let a = 0; a < arms; a++) {
      const base = (a / arms) * TAU + t * 6;
      ctx.beginPath();
      const N = 9;
      for (let i = 0; i <= N; i++) {
        const u = i / N, r = R * (0.12 + u * 0.95), an = base - u * 2.4;
        const th = R * 0.2 * Math.sin(u * Math.PI) * (i % 2 ? 1.25 : 0.75);
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r + Math.cos(an + 1.57) * th, Math.sin(an) * r + Math.sin(an + 1.57) * th);
      }
      for (let i = N; i >= 0; i--) {
        const u = i / N, r = R * (0.12 + u * 0.95), an = base - u * 2.4;
        const th = R * 0.06 * Math.sin(u * Math.PI);
        ctx.lineTo(Math.cos(an) * r - Math.cos(an + 1.57) * th, Math.sin(an) * r - Math.sin(an + 1.57) * th);
      }
      ctx.closePath();
      neon(ctx, cols[0], cols[1], cols[2], Math.max(1.5, R * 0.035));
    }
    ctx.fillStyle = cols[0];
    ctx.beginPath(); ctx.arc(0, 0, R * 0.16, 0, TAU); ctx.fill();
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
  const SLASH_STYLE = { dagruel: 'punch', guy_crimson: 'claws', luminous: 'thin', leon: 'thin', dino: 'crescent', hinata: 'thin', clayman: 'thin', razen: 'bolt', apito: 'thrust', zegion: 'bolt', ramiris: 'crescent', benimaru: 'black', diablo: 'claws', hakurou: 'thin', milim: 'punch', gabiru: 'thrust', shion: 'bolt', souei: 'thin', veldora: 'bolt', ranga: 'bolt' };

  // ===================================================================== ULTIMATE
  /** Khung chung: tụ lực (Vòng Ma Trận) → Impact Frame → thân chiêu (k: 0..1 sau tụ lực). */
  function ultFrame(ctx, v, p, pal, body) {
    const t = v.t, R = (v.size || 250) / 2;
    const gx = p.x, gy = p.y;
    // Bước 21: chiêu XUẤT PHÁT ở chính người tung — Vòng Ma Trận dưới chân caster, Cross-Flare loé ở caster khi phóng
    const sp = v.src && v._cam ? v._cam.toScreen(v.src.x, v.src.y) : { x: gx, y: gy };
    const cA = t < CHARGE ? ease(t / CHARGE) : Math.max(0, 1 - (t - CHARGE) / 0.5);
    circle(ctx, sp.x, sp.y, R * 0.5 * (0.6 + 0.4 * ease(t / CHARGE)), t * 3, pal.glow, cA * 0.95);
    circle(ctx, sp.x, sp.y, R * 0.3, -t * 4, pal.edge, cA * 0.7);
    const lf = clamp01(1 - Math.abs(t - CHARGE) / 0.12);
    if (lf > 0) crossFlare(ctx, sp.x, sp.y - 16, R * 0.75 * lf, pal.glow, lf);
    if (t < CHARGE) { // hạt tụ lực bay vào người tung
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = pal.edge;
      for (let i = 0; i < 14; i++) {
        const k = (t / CHARGE + rnd(v.seed, i)) % 1, an = rnd(v.seed, i + 30) * TAU, r = R * 0.7 * (1.1 - k);
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.fillRect(sp.x + Math.cos(an) * r - 1.5, sp.y - 12 + Math.sin(an) * r * 0.55 - 1.5, 3, 3);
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
    // Bạo Thực Chi Vương Beelzebuth — 4 nhịp theo clip nguyên tác (Sakuga.draw gọi riêng, không qua ultFrame):
    //   A 0–0.15s  khởi phát: điểm đen + Cross-Flare tím–hồng trước tay Rimuru + vòng nén năng lượng
    //   B 0.15–0.6 bủa vây: cầu sáng trắng–hồng vân tinh thể bị lớp mây ĐEN TUYỀN viền tím–hồng răng cưa trùm kín,
    //              6–8 móng vuốt vươn ra ôm quanh → quả cầu hắc ám
    //   C 0.6–0.95 siết: cầu đen xé vết nứt hồng → xoáy 7 nhánh sắc nhọn co rút vào tâm, khung cảnh tối 30%
    //   D 0.95–1.4 hút ngược: dải bóng tối viền neon chảy về tay Rimuru + Cross-Flare tím + chớp sáng tím (3D)
    beelzebuth(ctx, v, p) {
      const t = v.t, S = (v.size || 250) / 250;
      const R = 95 * S;
      const src = v.src && v._cam ? v._cam.toScreen(v.src.x, v.src.y - 12) : { x: p.x - 80, y: p.y };
      const hand = { x: src.x + Math.cos(v.ang || 0) * 14, y: src.y + Math.sin(v.ang || 0) * 8 };
      const PINK = '#FF2E93', VIO = '#D946EF', VOID = '#06020D';
      // khung cảnh tối nhẹ 30% trong lúc nuốt / siết
      const dim = t < 0.3 ? clamp01((t - 0.15) / 0.15) : t < 1.0 ? 1 : 1 - clamp01((t - 1.0) / 0.3);
      if (dim > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(6,2,13,${0.3 * dim})`; ctx.fillRect(0, 0, T.Config.VIEW_W, T.Config.VIEW_H); ctx.restore(); }
      // A — khởi phát ở tay
      if (t < 0.32) {
        const k = clamp01(t / 0.15), f = t < 0.15 ? ease(k) : 1 - clamp01((t - 0.15) / 0.17);
        shock(ctx, hand.x, hand.y, 34 * S * (1 - ease(k)) + 4, 2.5, VIO, f, 1); // vòng nén
        ctx.save(); ctx.fillStyle = VOID; ctx.beginPath(); ctx.arc(hand.x, hand.y, 5 * S * f + 1, 0, TAU); ctx.fill(); ctx.restore();
        crossFlare(ctx, hand.x, hand.y, 70 * S * f, VIO, f);
      }
      // B + C — quả cầu tại mục tiêu
      if (t >= 0.15 && t < 1.05) {
        const kb = clamp01((t - 0.15) / 0.45), kc = clamp01((t - 0.6) / 0.35);
        const r = R * (0.55 + 0.45 * ease(kb * 1.6)) * (1 - 0.82 * ease(kc));
        if (kc <= 0.02) {
          // cầu sáng trắng–hồng vân tinh thể
          ctx.save();
          const g = ctx.createRadialGradient(p.x - r * 0.2, p.y - r * 0.2, r * 0.1, p.x, p.y, r);
          g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, '#F5D0FE'); g.addColorStop(1, '#C026D3');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#F0ABFC';
          for (let i = 0; i < 14; i++) { // vân tinh thể (mảnh tam giác sáng)
            const a = rnd(v.seed, i) * TAU, d = r * rnd(v.seed, i + 30) * 0.85, s = r * 0.14;
            const cx = p.x + Math.cos(a) * d, cy = p.y + Math.sin(a) * d;
            ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s * 0.7, cy + s * 0.5); ctx.lineTo(cx - s * 0.6, cy + s * 0.4); ctx.closePath(); ctx.fill();
          }
          // lớp mây đen tuyền trùm dần từ một phía (mép răng cưa viền đỏ–hồng)
          ctx.beginPath(); ctx.arc(p.x, p.y, r + 1, 0, TAU); ctx.clip();
          ctx.globalCompositeOperation = 'source-over';
          const off = r * 2.3 * (1 - Math.pow(kb, 1.7)); // vỏ đen bò dần từ 1 phía (thấy rõ cầu sáng lúc đầu)
          blobPath(ctx, p.x + off, p.y - off * 0.15, r * 1.25, v.seed, t, 16, 0.28);
          neon(ctx, VOID, PINK, '#FFB3D9', Math.max(2, r * 0.07));
          ctx.restore();
          // 6–8 móng vuốt răng cưa vươn ra ôm lấy quả cầu
          const n = 7;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + 0.4, L = r * (0.6 + 0.9 * ease(kb)) * (0.8 + 0.4 * rnd(v.seed, i));
            const ox = p.x + Math.cos(a) * r * 0.85, oy = p.y + Math.sin(a) * r * 0.85;
            clawPath(ctx, ox, oy, a + 1.3, L, r * 0.13, 1.6, v.seed + i);
            neon(ctx, VOID, VIO, PINK, Math.max(1.5, r * 0.04));
          }
          // viền neon tím–hồng quanh cầu
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU);
          neon(ctx, null, VIO, PINK, Math.max(2, r * 0.06));
        } else {
          // C — cầu hắc ám xé vết nứt hồng → xoáy 7 nhánh sắc nhọn co rút
          const m = ease(kc);
          if (m < 0.7) {
            ctx.save();
            ctx.globalAlpha *= 1 - m / 0.7;
            blobPath(ctx, p.x, p.y, r, v.seed + 5, t, 20, 0.12);
            neon(ctx, VOID, PINK, '#FFB3D9', Math.max(2, r * 0.07));
            ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#F472B6';
            for (let i = 0; i < 6; i++) { // vết nứt hồng xoay
              const a = rnd(v.seed, i + 50) * TAU + t * 3, d = r * 0.45 * rnd(v.seed, i + 60);
              const cx = p.x + Math.cos(a) * d, cy = p.y + Math.sin(a) * d, L = r * 0.45;
              ctx.beginPath(); ctx.moveTo(cx - Math.cos(a + 1.2) * L, cy - Math.sin(a + 1.2) * L); ctx.lineTo(cx + Math.cos(a) * r * 0.06, cy + Math.sin(a) * r * 0.06);
              ctx.lineTo(cx + Math.cos(a + 1.2) * L, cy + Math.sin(a + 1.2) * L); ctx.lineTo(cx - Math.cos(a) * r * 0.08, cy - Math.sin(a) * r * 0.08); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          }
          ctx.save(); ctx.globalAlpha *= clamp01(m * 2);
          vortex(ctx, p.x, p.y, r * (1.25 - 0.3 * m), t * 1.4, v.seed, [VOID, VIO, PINK], 0.9, 7);
          ctx.restore();
          if (m > 0.85) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#FDE68A'; for (let i = 0; i < 8; i++) { const a = rnd(v.seed, i + 70) * TAU, d = r * rnd(v.seed, i + 80); ctx.fillRect(p.x + Math.cos(a) * d - 1.5, p.y + Math.sin(a) * d - 1.5, 3, 3); } ctx.restore(); }
        }
      }
      // D — dải bóng tối viền neon chảy ngược về tay Rimuru
      if (t >= 0.95) {
        const kd = clamp01((t - 0.95) / 0.45);
        const head = ease(kd * 1.3), tail = ease(Math.max(0, kd * 1.3 - 0.45));
        for (let s = 0; s < 2; s++) {
          const bend = (s ? -1 : 1) * 46 * S;
          const qx = (p.x + hand.x) / 2 + bend * 0.3, qy = Math.min(p.y, hand.y) - 40 * S + bend * 0.4;
          const at = (u) => ({ x: (1 - u) * (1 - u) * p.x + 2 * (1 - u) * u * qx + u * u * hand.x, y: (1 - u) * (1 - u) * p.y + 2 * (1 - u) * u * qy + u * u * hand.y });
          const N = 12, wmax = 20 * S * (1 - kd * 0.5);
          const pts = [];
          for (let i = 0; i <= N; i++) { const u = tail + (head - tail) * (i / N); pts.push(at(u)); }
          ctx.beginPath();
          for (let i = 0; i <= N; i++) { const q = pts[i], n = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)]; const dx = n.x - o.x, dy = n.y - o.y, L = Math.hypot(dx, dy) || 1; const w = wmax * Math.sin((i / N) * Math.PI) * (i % 2 ? 1.3 : 0.8); ctx[i ? 'lineTo' : 'moveTo'](q.x - dy / L * w, q.y + dx / L * w); }
          for (let i = N; i >= 0; i--) { const q = pts[i], n = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)]; const dx = n.x - o.x, dy = n.y - o.y, L = Math.hypot(dx, dy) || 1; const w = wmax * Math.sin((i / N) * Math.PI) * 0.7; ctx.lineTo(q.x + dy / L * w, q.y - dx / L * w); }
          ctx.closePath();
          neon(ctx, VOID, VIO, PINK, 2.2);
        }
        const fz = kd > 0.6 ? Math.sin(clamp01((kd - 0.6) / 0.4) * Math.PI) : 0;
        crossFlare(ctx, hand.x, hand.y, 80 * S * fz, VIO, fz);
        if (kd > 0.6 && !v._sucked) { v._sucked = true; if (T.R3D && T.R3D.on() && v.src) T.R3D.flash(v.src.x, v.src.y, 0xc026d3, 0.45, 3); }
      }
    },
    // Thần Chi Nộ Megiddo (wiki: giọt nước thành THẤU KÍNH LỒI hội tụ ánh mặt trời thành tia hẹp cực nóng; giọt nhỏ làm gương lái tia)
    //   P1 hàng chục giọt nước trong suốt lơ lửng phía trên chiến trường, mỗi giọt loé chữ thập trắng khi hội tụ ánh sáng
    //   P2 mỗi giọt bắn xuống 1 tia laser trắng–vàng SIÊU MẢNH thẳng tắp, xuất hiện tức thời → chớp trắng + khói bốc tại điểm chạm
    megiddo(ctx, x, y, R, k, t, v) {
      const N = 26, sky = y - R * 1.55;
      for (let i = 0; i < N; i++) {
        const gx = x + (rnd(v.seed, i + 200) - 0.5) * R * 1.4; // điểm đích dưới đất
        const lx = gx + (rnd(v.seed, i) - 0.5) * R * 0.3, ly = sky + (rnd(v.seed, i + 40) - 0.5) * R * 0.5; // thấu kính ngay phía trên
        const appear = clamp01(k / 0.25 - rnd(v.seed, i + 80) * 0.6);
        if (appear <= 0) continue;
        const fade = 1 - clamp01((k - 0.85) / 0.15);
        const rr = (3 + rnd(v.seed, i + 120) * 4) * appear; // giọt nhỏ trong suốt
        ctx.save(); ctx.globalAlpha *= fade;
        ctx.fillStyle = 'rgba(186,230,253,0.28)'; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(lx, ly, rr, rr * 0.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(lx - rr * 0.4, ly - rr * 0.45, 1.5, 1.5);
        ctx.restore();
        const fireAt = 0.3 + rnd(v.seed, i + 160) * 0.45; // bắn lệch nhịp, tia sống ~0.06 (≈ 3–4 khung)
        const focus = clamp01(1 - Math.abs(k - (fireAt - 0.05)) / 0.06);
        if (focus > 0) crossFlare(ctx, lx, ly, 16 * focus + 4, '#E0F2FE', focus, 0.05);
        const kb = (k - fireAt) / 0.06;
        if (kb >= 0 && kb < 1) {
          const tx = gx, ty = y + (rnd(v.seed, i + 240) - 0.5) * R * 0.45;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 1 - kb * 0.5;
          ctx.lineCap = 'butt';
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.strokeStyle = '#FFFBEB'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 0.6; ctx.stroke(); // lõi vàng siêu mảnh
          ctx.restore();
          crossFlare(ctx, tx, ty, 22, '#FFFFFF', 1 - kb);
        }
        // chớp trắng + khói bốc lên tại điểm chạm
        const ks = (k - fireAt - 0.04) / 0.4;
        if (ks > 0 && ks < 1) {
          const tx = gx, ty = y + (rnd(v.seed, i + 240) - 0.5) * R * 0.45;
          ctx.save();
          ctx.globalAlpha *= (1 - ks) * 0.85;
          ctx.fillStyle = ks < 0.15 ? '#FFFFFF' : 'rgba(148,148,160,0.55)';
          for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.arc(tx + (q - 1) * 4, ty - ks * 26 - q * 4, 3 + ks * 7, 0, TAU); ctx.fill(); }
          ctx.restore();
        }
      }
    },
    // Hắc Viêm Ngục (wiki: cầu lửa đen nhỏ lớn dần khi bay → thành VÒM kết giới; lửa đen bị giam bên trong)
    //   P1 cầu lửa đen bay từ người tung tới mục tiêu → nở thành vòm kết giới cầu trong suốt đỏ–tím
    //   P2 lửa đen tuyền viền đỏ–tím bùng phủ kín BÊN TRONG vòm (cắt theo vòm, không tràn ra ngoài)
    //   P3 lõi rực trắng → vòm thu sụp → vòng khói đen + mặt đất cháy xém
    hell_flare(ctx, x, y, R, k, t, v, pal) {
      const Rd = R * 0.62, cy = y - Rd * 0.55;
      const sp = v.src && v._cam ? v._cam.toScreen(v.src.x, v.src.y - 14) : { x: x - R, y: cy };
      // P1a: cầu lửa đen bay tới
      if (k < 0.18) {
        const u = ease(k / 0.18), bx = sp.x + (x - sp.x) * u, by = sp.y + (cy - sp.y) * u, br = 4 + Rd * 0.18 * u;
        blobPath(ctx, bx, by, br, v.seed, t, 10, 0.3); neon(ctx, '#06020D', '#B026FF', '#FF2D55', 2);
      }
      const dome = clamp01((k - 0.15) / 0.12), collapse = clamp01((k - 0.78) / 0.12);
      const r = Rd * ease(dome) * (1 - ease(collapse));
      // mặt đất cháy xém + vòng khói đen (P3, còn lại tới hết)
      if (k > 0.8) {
        const s = clamp01((k - 0.8) / 0.2);
        ctx.save(); ctx.globalAlpha *= 0.55 * (1 - s * 0.4); ctx.fillStyle = '#120806';
        ctx.beginPath(); ctx.ellipse(x, y, Rd * 0.95, Rd * 0.4, 0, 0, TAU); ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalAlpha *= (1 - s); ctx.strokeStyle = 'rgba(20,14,18,0.85)'; ctx.lineWidth = 10 * (1 - s) + 3;
        ctx.beginPath(); ctx.ellipse(x, y - s * 10, Rd * (0.9 + s * 0.8), Rd * (0.38 + s * 0.3), 0, 0, TAU); ctx.stroke(); ctx.restore();
      }
      if (r <= 1) return;
      // P2: lửa đen giam trong vòm (clip theo hình cầu)
      if (k > 0.24) {
        ctx.save();
        ctx.beginPath(); ctx.arc(x, cy, r, 0, TAU); ctx.clip();
        ctx.fillStyle = '#06020D'; ctx.globalAlpha *= clamp01((k - 0.24) / 0.08); ctx.fillRect(x - r, cy - r, r * 2, r * 2);
        for (let i = 0; i < 9; i++) {
          const fx = x + (rnd(v.seed, i) - 0.5) * r * 1.8, fy = cy + r * (0.2 + rnd(v.seed, i + 9) * 0.8);
          darkFlame(ctx, fx, fy, r * 0.55, r * (0.9 + rnd(v.seed, i + 3) * 0.6), t, v.seed + i, i % 2 ? '#FF2D55' : '#B026FF', '#FF8A3D');
        }
        // P3a: lõi rực trắng
        const hot = clamp01((k - 0.62) / 0.16);
        if (hot > 0) {
          const g = ctx.createRadialGradient(x, cy, 1, x, cy, r);
          g.addColorStop(0, `rgba(255,255,255,${hot})`); g.addColorStop(0.35, `rgba(255,180,220,${hot * 0.7})`); g.addColorStop(1, 'rgba(176,38,255,0)');
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, cy - r, r * 2, r * 2);
        }
        ctx.restore();
      }
      // vòm kết giới trong suốt
      ctx.save();
      ctx.beginPath(); ctx.arc(x, cy, r, 0, TAU);
      ctx.fillStyle = 'rgba(176,38,255,0.10)'; ctx.fill();
      neon(ctx, null, '#B026FF', '#FF2D55', 1.6);
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, cy, r * 0.86, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke(); // ánh phản chiếu
      ctx.restore();
      if (collapse > 0 && collapse < 1) crossFlare(ctx, x, cy, R * 1.2 * (1 - collapse), '#FFFFFF', 1 - collapse);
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
    // Hắc Lôi / Tử Vong Hắc Lôi (wiki: Black Lightning = dạng suy yếu Dark Lightning của Veldora; Death Storm = bão lốc xoáy + cột sét)
    //   P1 mây bão đen kịt xoáy trên đầu mục tiêu + cột lốc xoáy gió đen–xanh đậm
    //   P2 nhiều tia sét răng cưa LÕI ĐEN viền vàng–xanh ngọc giật xuống, chớp trắng mặt đất, tia điện lan quanh
    black_lightning(ctx, x, y, R, k, t, v, pal, style) {
      const cyc = y - R * 1.7, fl = Math.floor(t * 30);
      const g = k < 0.12 ? ease(k / 0.12) : 1 - clamp01((k - 0.82) / 0.18);
      ctx.save(); ctx.globalAlpha *= g;
      // cột lốc xoáy (Death Storm của Ranga: 3 cột)
      const cols = style === 'storm' ? [-0.55, 0, 0.55] : [0];
      for (const off of cols) {
        const bx = x + off * R, h = y - cyc;
        ctx.save();
        ctx.beginPath();
        const N = 10;
        for (let i = 0; i <= N; i++) { const u = i / N, w = R * (0.06 + 0.32 * u * u); const sw = Math.sin(t * 9 + u * 6 + off * 3) * R * 0.05; ctx[i ? 'lineTo' : 'moveTo'](bx - w + sw, y - u * h); }
        for (let i = N; i >= 0; i--) { const u = i / N, w = R * (0.06 + 0.32 * u * u); const sw = Math.sin(t * 9 + u * 6 + off * 3) * R * 0.05; ctx.lineTo(bx + w + sw, y - u * h); }
        ctx.closePath();
        neon(ctx, 'rgba(11,18,32,0.88)', '#155E75', '#0E7490', 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(14,116,144,0.55)'; ctx.lineWidth = 3; // dải gió xoắn
        for (let b = 0; b < 7; b++) { const yy = y - ((t * 120 + b * h / 7) % h); ctx.beginPath(); ctx.moveTo(bx - R * 0.5, yy + 6); ctx.lineTo(bx + R * 0.5, yy - 6); ctx.stroke(); }
        ctx.restore();
      }
      // mây bão đen kịt xoáy
      ctx.save(); ctx.translate(x, cyc); ctx.rotate(t * 1.2);
      blobPath(ctx, 0, 0, R * 0.85, v.seed, t, 14, 0.22, 0.42); neon(ctx, '#05070D', '#164E63', '#0E7490', 2.5);
      blobPath(ctx, R * 0.1, -2, R * 0.5, v.seed + 3, t, 10, 0.25, 0.4); neon(ctx, '#0B1220', '#155E75', '#22D3EE', 1.5);
      ctx.restore();
      ctx.restore();
      // P2: sét
      if (k > 0.3 && k < 0.88) {
        const kk = (k - 0.3) / 0.58;
        if (kk < 0.08) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - kk / 0.08)})`; ctx.fillRect(0, 0, T.Config.VIEW_W, T.Config.VIEW_H); ctx.restore(); }
        const nb = style === 'storm' ? 6 : 4;
        for (let i = 0; i < nb; i++) {
          if (rnd(fl, i) < 0.3) continue; // giật nhấp nháy
          const ox = (rnd(v.seed + fl, i) - 0.5) * R * (style === 'storm' ? 1.4 : 0.7);
          boltPath(ctx, x + ox * 0.4, cyc + 8, x + ox, y, v.seed + fl * 7 + i, 12, 0.15);
          ctx.save(); ctx.lineJoin = 'miter';
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#22D3EE'; ctx.globalAlpha *= 0.35; ctx.lineWidth = i ? 9 : 15; ctx.stroke();
          ctx.globalAlpha /= 0.35; ctx.strokeStyle = '#FACC15'; ctx.lineWidth = i ? 5 : 8; ctx.stroke();
          ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = '#05070D'; ctx.lineWidth = i ? 2 : 3.5; ctx.stroke();
          ctx.restore();
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.beginPath(); ctx.ellipse(x + ox, y, 22, 8, 0, 0, TAU); ctx.fill(); ctx.restore(); // chớp trắng mặt đất
        }
        for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU + rnd(fl, i), r = R * (0.25 + kk * 0.7); bolt(ctx, x, y, x + Math.cos(an) * r, y + Math.sin(an) * r * 0.45, v.seed + fl + i * 3, 1.4, ['#22D3EE', '#FACC15', '#05070D'], 5); }
        shock(ctx, x, y, R * (0.3 + kk * 0.8), 3, '#FACC15', 1 - kk);
      }
    },
    // Drago Nova (Milim — Tinh Tú ma pháp): P1 quả cầu tinh tú hồng–tím–trắng chói giữa 2 tay, 4 tia chữ thập CỰC DÀI xoay toả
    //   P2 chùm tia hủy diệt khổng lồ hồng–trắng lõi vàng + 2 vòng xung kích đồng tâm + chớp sáng màn hình
    drago_nova(ctx, x, y, R, k, t, v, pal) {
      const ang = v.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang);
      const orb = k < 0.38 ? ease(k / 0.38) : 1 - clamp01((k - 0.42) / 0.3);
      if (orb > 0) {
        const r = R * 0.24 * orb + 2;
        ctx.save();
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
        const g = ctx.createRadialGradient(x, y, 1, x, y, r);
        g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, '#FBCFE8'); g.addColorStop(0.8, '#F472B6'); g.addColorStop(1, '#A855F7');
        neon(ctx, g, '#E879F9', '#FFFFFF', 3);
        ctx.restore();
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.7);
        crossFlare(ctx, 0, 0, R * 2.8 * orb, '#F472B6', orb, 0.03); // 4 tia chữ thập cực dài xoay
        ctx.rotate(Math.PI / 4);
        crossFlare(ctx, 0, 0, R * 1.2 * orb, '#C084FC', orb * 0.7, 0.03);
        ctx.restore();
      }
      const bm = clamp01((k - 0.38) / 0.55);
      if (bm > 0 && bm < 1) {
        if (bm < 0.06) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,228,246,${0.8 * (1 - bm / 0.06)})`; ctx.fillRect(0, 0, T.Config.VIEW_W, T.Config.VIEW_H); ctx.restore(); }
        const L = R * 3.8 * ease(bm * 2.5), wv = R * 0.48 * (1 - bm * 0.7) + 4;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(0, -wv * 0.55); ctx.lineTo(L, -wv * 0.5); ctx.quadraticCurveTo(L + wv, 0, L, wv * 0.5); ctx.lineTo(0, wv * 0.55); ctx.closePath();
        neon(ctx, '#FFE4F6', '#F472B6', '#FFFFFF', wv * 0.22);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, -wv * 0.22, L, wv * 0.44);
        ctx.fillStyle = '#FDE047'; ctx.fillRect(0, -wv * 0.07, L, wv * 0.14); // lõi vàng
        ctx.restore();
        shock(ctx, x, y, R * (0.3 + bm * 1.1), 5, '#F472B6', 1 - bm, 0.85); // 2 vòng xung kích đồng tâm
        shock(ctx, x, y, R * (0.15 + bm * 0.75), 3, '#FDE047', 1 - bm, 0.85);
        crossFlare(ctx, x + ca * L, y + sa * L, R * 0.7 * (1 - bm), '#FFFFFF', 1 - bm);
      }
    },
    // Tơ Thép (Souei): hàng chục sợi tơ bạc siêu mảnh căng đan chéo khắp vùng → khoá 0.3s → loé trắng đồng loạt cắt ngang
    steel_thread(ctx, x, y, R, k, t, v, pal) {
      const N = 28, ext = clamp01(k / 0.25), lock = k >= 0.25 && k < 0.5, cut = clamp01((k - 0.5) / 0.08), fade = 1 - clamp01((k - 0.62) / 0.38);
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < N; i++) {
        const an = rnd(v.seed, i) * Math.PI, ox = (rnd(v.seed, i + 30) - 0.5) * R * 1.4, oy = (rnd(v.seed, i + 60) - 0.5) * R * 0.6;
        const L = R * 2.6 * ease(ext * (1.2 - rnd(v.seed, i + 90) * 0.4));
        const cx = x + ox, cy = y + oy, dx = Math.cos(an) * L / 2, dy = Math.sin(an) * L / 2 * 0.55;
        const vib = lock ? Math.sin(t * 60 + i) * 0.6 : 0;
        const split = cut > 0 ? (k - 0.5) * 40 : 0;
        ctx.globalAlpha = fade;
        for (const s of cut > 0 ? [-1, 1] : [0]) {
          const ex = s * split * Math.cos(an + 1.57), ey = s * split * Math.sin(an + 1.57) * 0.5;
          ctx.beginPath(); ctx.moveTo(cx - dx + ex, cy - dy + ey + vib); ctx.lineTo(cx + dx + ex, cy + dy + ey - vib);
          if (cut > 0 && cut < 1) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke(); }
          else { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = 'rgba(226,232,240,0.9)'; ctx.lineWidth = 0.8; ctx.stroke(); }
        }
      }
      ctx.restore();
      if (cut > 0 && cut < 1) { crossFlare(ctx, x, y, R * 1.4, '#E2E8F0', 1 - cut); for (let i = 0; i < 6; i++) star4(ctx, x + (rnd(v.seed, i + 7) - 0.5) * R * 1.2, y + (rnd(v.seed, i + 8) - 0.5) * R * 0.5, 10, '#FFFFFF', i); }
    },
    // Hakurou — Thiên Địa Nhất Kiếm: tan thành tàn ảnh sương mờ → 1 đường cắt bạc SIÊU MẢNH xuyên ngang → cánh lá bay chậm
    haze(ctx, x, y, R, k, t, v, pal) {
      const sp = v.src && v._cam ? v._cam.toScreen(v.src.x, v.src.y - 14) : { x: x - R, y: y - 10 };
      if (k < 0.4) { // tàn ảnh sương
        for (let i = 0; i < 5; i++) {
          const u = i / 4, ax = sp.x + (x - sp.x) * u * ease(k / 0.3), ay = sp.y + (y - 14 - sp.y) * u * ease(k / 0.3);
          ctx.save(); ctx.globalAlpha *= (1 - k / 0.4) * (0.15 + u * 0.25);
          ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.ellipse(ax, ay, 9, 17, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
      }
      const c = clamp01((k - 0.3) / 0.05), cf = 1 - clamp01((k - 0.42) / 0.3);
      if (c > 0 && cf > 0) {
        const a = -0.12, L = R * 2.2 * ease(c);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= cf; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(203,213,225,0.45)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * L, y - 14 - Math.sin(a) * L); ctx.lineTo(x + Math.cos(a) * L, y - 14 + Math.sin(a) * L); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.stroke(); // đường cắt bạc siêu mảnh
        ctx.restore();
        if (k < 0.5) crossFlare(ctx, x, y - 14, R * 0.7 * cf, '#E2E8F0', cf);
      }
      if (k > 0.35) { // cánh lá bay chậm
        ctx.save(); ctx.fillStyle = pal.leaf || '#86EFAC';
        for (let i = 0; i < 9; i++) {
          const kk = k - 0.35, lx = x + (rnd(v.seed, i) - 0.5) * R * 1.6 + Math.sin(t * 2 + i) * 10, ly = y - R * 0.6 + rnd(v.seed, i + 9) * R * 0.4 + kk * 70;
          ctx.globalAlpha = 1 - clamp01((k - 0.75) / 0.25);
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * 2 + i); ctx.beginPath(); ctx.ellipse(0, 0, 5, 1.8, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
    },
    // Shion — Đoạn Không Trảm: nhát bổ DỌC cực nặng tím đen viền đỏ sấm sét, xé nứt vệt sáng trên mặt đất
    cleave(ctx, x, y, R, k, t, v, pal) {
      const sw = clamp01(k / 0.18), f = 1 - clamp01((k - 0.25) / 0.5);
      if (f > 0) { // lưỡi bổ dọc khổng lồ: đỉnh trên cao → cắm xuống mục tiêu, lộ dần từ trên xuống
        const top = y - R * 1.5;
        ctx.save(); ctx.globalAlpha *= f;
        ctx.beginPath(); ctx.rect(x - R, top - 10, R * 2, (y - top + 20) * ease(sw)); ctx.clip();
        ctx.beginPath(); ctx.moveTo(x + R * 0.12, top);
        ctx.quadraticCurveTo(x + R * 0.5, y - R * 0.7, x, y + 4);
        ctx.quadraticCurveTo(x + R * 0.16, y - R * 0.7, x + R * 0.12, top);
        neon(ctx, '#1A0628', '#A855F7', '#FF2D55', 3);
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x + R * 0.13, top + 6); ctx.quadraticCurveTo(x + R * 0.36, y - R * 0.7, x + 2, y); ctx.stroke();
        ctx.restore();
      }
      if (k > 0.15) { // vết nứt sáng trên mặt đất lan về phía trước
        const kc = clamp01((k - 0.15) / 0.25), g = 1 - clamp01((k - 0.6) / 0.4);
        ctx.save(); ctx.globalAlpha *= g;
        boltPath(ctx, x - R * 0.9 * kc, y + 2, x + R * 0.9 * kc, y - 2, v.seed, 12, 0.06);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = '#FF2D55'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
        const fl = Math.floor(t * 30);
        for (let i = 0; i < 4; i++) if (rnd(fl, i) > 0.35) bolt(ctx, x + (rnd(v.seed, i) - 0.5) * R, y - R * 0.9, x + (rnd(v.seed, i + 4) - 0.5) * R * 0.8, y, fl * 3 + i, 1.6, ['#FF2D55', '#A855F7', '#1A0628'], 7);
        if (k < 0.35) crossFlare(ctx, x, y, R * 1.1 * (1 - (k - 0.15) / 0.2), '#FF2D55', 1);
        shock(ctx, x, y, R * (0.3 + kc * 0.9), 5, '#A855F7', g);
      }
    },
    // Diablo — Despair Time (wiki: hiện thực hoá Thế Giới Cám Dỗ thành thực tại, giam & gây sát thương thật):
    //   vòng ma trận ác quỷ đỏ máu–đen nở dưới chân → 5 vệt vuốt đỏ–đen xé không gian → bóng tối sụp nổ
    despair(ctx, x, y, R, k, t, v, pal) {
      const open = ease(k / 0.25), g = 1 - clamp01((k - 0.85) / 0.15);
      ctx.save(); ctx.globalAlpha *= g;
      ctx.fillStyle = 'rgba(5,2,3,0.65)'; ctx.beginPath(); ctx.ellipse(x, y, R * 0.95 * open, R * 0.42 * open, 0, 0, TAU); ctx.fill();
      ctx.restore();
      circle(ctx, x, y, R * 0.95 * open, t * 1.5, '#DC2626', g);
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.44); ctx.globalAlpha *= g; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#B91C1C'; ctx.lineWidth = 2.4;
      ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + (i * 2 * TAU) / 5 - t * 0.6; const px = Math.cos(a) * R * 0.8 * open, py = Math.sin(a) * R * 0.8 * open; ctx[i ? 'lineTo' : 'moveTo'](px, py); } ctx.stroke(); // ngũ giác tinh ác quỷ
      ctx.restore();
      for (let i = 0; i < 5; i++) { // 5 vệt vuốt xé không gian, lần lượt
        const kk = clamp01((k - 0.25 - i * 0.05) / 0.12), ff = 1 - clamp01((k - 0.55 - i * 0.03) / 0.25);
        if (kk <= 0 || ff <= 0) continue;
        const a = 0.75, ca = Math.cos(a), sa = Math.sin(a), off = (i - 2) * R * 0.16;
        const L = R * 1.7 * ease(kk), x0 = x - ca * R * 0.85 - sa * off, y0 = y - R * 0.45 - sa * R * 0.85 + ca * off;
        ctx.save(); ctx.globalAlpha *= ff;
        clawPath(ctx, x0, y0, a, L, R * 0.07, 0.12, v.seed + i);
        neon(ctx, '#050203', '#DC2626', '#FCA5A5', 2);
        ctx.restore();
      }
      const imp = clamp01((k - 0.62) / 0.25);
      if (imp > 0) { // bóng tối sụp → nổ
        const rr = R * 0.6 * (1 - ease(imp));
        if (rr > 1) { ctx.save(); ctx.globalAlpha *= g; blobPath(ctx, x, y - R * 0.3, rr, v.seed, t, 14, 0.3); neon(ctx, '#050203', '#7F1D1D', '#DC2626', 2.5); ctx.restore(); }
        shock(ctx, x, y, R * (0.2 + imp * 1.2), 6, '#DC2626', (1 - imp) * g);
        if (imp > 0.85) crossFlare(ctx, x, y - R * 0.3, R * 1.3, '#DC2626', g);
      }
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
    ult_shion_chaotic_cleave: 'cleave', ult_souei_steel_thread: 'steel_thread',
    ult_shuna_disintegration: 'holy', ult_hakurou_haze_slash: 'haze',
    ult_ranga_death_storm: ['black_lightning', 'storm'], ult_geld_chaos_eater: 'chaos', ult_gabiru_vortex_crash: 'water_vortex',
    ult_gobta_shadow_tempest: ['giant_slash', 'crescent'], ult_veldora_storm_blast: 'black_lightning',
    ult_diablo_end_of_world: 'despair', ult_milim_drago_nova: 'drago_nova',
  };
  /** Bước 27 — chùm tia đặc (Death Streak của Guy / Deep Bullet của Dino / Dimension Ray của Zegion): lõi tối viền neon màu riêng. */
  ULTS.darkbeam = (ctx, x, y, R, k, t, v, pal) => {
    const ang = v.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang);
    const ch = k < 0.3 ? ease(k / 0.3) : 1 - clamp01((k - 0.35) / 0.2);
    if (ch > 0) { crossFlare(ctx, x, y, R * 1.6 * ch, pal.glow, ch, 0.04); ctx.save(); ctx.beginPath(); ctx.arc(x, y, R * 0.16 * ch + 2, 0, TAU); neon(ctx, pal.body, pal.glow, pal.edge, 2); ctx.restore(); }
    const bm = clamp01((k - 0.3) / 0.6);
    if (bm > 0 && bm < 1) {
      const L = R * 3.6 * ease(bm * 2.5), wv = R * 0.32 * (1 - bm * 0.6) + 3;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(0, -wv * 0.5); ctx.lineTo(L, -wv * 0.42); ctx.lineTo(L + wv, 0); ctx.lineTo(L, wv * 0.42); ctx.lineTo(0, wv * 0.5); ctx.closePath();
      neon(ctx, pal.body, pal.glow, pal.edge, wv * 0.22);
      ctx.restore();
      shock(ctx, x + ca * L, y + sa * L, R * (0.2 + bm * 0.8), 4, pal.glow, 1 - bm, 0.6);
      crossFlare(ctx, x + ca * L, y + sa * L, R * 0.8 * (1 - bm), pal.edge, 1 - bm);
    }
  };
  /** Bước 27 — Tidal Wave (Dagruel): sóng thần năng lượng trên mặt đất rung chuyển mọi hướng + đá vỡ bật lên. */
  ULTS.tidal = (ctx, x, y, R, k, t, v, pal) => {
    const fl = Math.floor(t * 30);
    if (k < 0.18) crossFlare(ctx, x, y - 6, R * 1.4 * (1 - k / 0.18), pal.glow, 1 - k / 0.18, 0.05);
    for (let w = 0; w < 3; w++) {
      const kk = clamp01((k - w * 0.12) / 0.7);
      if (kk <= 0 || kk >= 1) continue;
      const r = R * (0.3 + kk * 1.6);
      ctx.save(); ctx.globalAlpha *= 1 - kk;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, rr = r * (1 + 0.08 * Math.sin(a * 7 + t * 20 + w)), hh = (8 + 10 * (1 - kk)) * (0.6 + 0.4 * rnd(fl + w, i)); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.45 - hh; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      neon(ctx, null, pal.glow, pal.edge, 3);
      ctx.restore();
      shock(ctx, x, y, r, 5, pal.body, (1 - kk) * 0.8, 0.45);
    }
    ctx.save(); ctx.fillStyle = '#6B4F2A';
    for (let i = 0; i < 14; i++) { const a = rnd(v.seed, i) * TAU, d = R * (0.3 + k * 1.2) * rnd(v.seed, i + 3), up = Math.sin(clamp01(k * 1.6 - rnd(v.seed, i + 6) * 0.4) * Math.PI) * 26; ctx.globalAlpha = 1 - k; ctx.fillRect(x + Math.cos(a) * d - 2, y + Math.sin(a) * d * 0.45 - up - 2, 4, 4); }
    ctx.restore();
  };
  ULTS.chaos = (ctx, x, y, R, k, t, v, pal) => { // Bạo Thực Geld: xoáy ăn mòn vàng–lục
    const g = k < 0.15 ? ease(k / 0.15) : 1 - clamp01((k - 0.75) / 0.25);
    ctx.save(); ctx.globalAlpha *= g; vortex(ctx, x, y, R * 0.75, t, v.seed, ['#0A1402', '#A3E635', '#FDE047'], 0.55, 7); ctx.restore();
  };
  ULTS.water_vortex = (ctx, x, y, R, k, t, v, pal) => { // Gabiru: xoáy nước + mũi giáo
    const g = k < 0.15 ? ease(k / 0.15) : 1 - clamp01((k - 0.75) / 0.25);
    ctx.save(); ctx.globalAlpha *= g; vortex(ctx, x, y, R * 0.7, t, v.seed, ['#0E3A4F', '#22D3EE', '#E0F2FE'], 0.55, 6); ctx.restore();
    slash(ctx, x - R * 0.6, y, R * 0.9, 0, clamp01(k * 1.5), pal, { style: 'thrust' });
  };

  const DUR = { slash: 0.3, ult: 1.45 };
  // Bước 22: thời lượng riêng (3 pha theo nguyên tác) — đã cộng 0.25s tụ lực
  const ULT_DUR = { ult_rimuru_beelzebuth: 1.4, ult_benimaru_hell_flare: 2.05, ult_rimuru_megiddo: 1.85, ult_veldora_storm_blast: 1.85, ult_ranga_death_storm: 1.85, ult_milim_drago_nova: 1.85, ult_souei_steel_thread: 1.75, ult_hakurou_haze_slash: 1.5, ult_diablo_end_of_world: 1.85 };
  const NEW_ULTS = {
    ult_guy_crimson_death_streak: 'darkbeam', ult_luminous_sanctuary: 'holy', ult_leon_hundred_prison: ['giant_slash', 'thin'],
    ult_dino_deep_bullet: 'darkbeam', ult_hinata_melt_slash: 'haze', ult_clayman_marionette: 'steel_thread',
    ult_razen_magic_circle: 'flare_circle', ult_apito_lethal_attack: ['giant_slash', 'thrust'], ult_zegion_dimension_ray: 'darkbeam',
    ult_ramiris_small_world: 'holy', ult_dagruel_tidal_wave: 'tidal',
  };
  Object.assign(ULT_OF, NEW_ULTS);
  const EXTRA_IDS = ['ult_rimuru_megiddo', ...Object.keys(PAL).filter((c) => !['rimuru', 'benimaru', 'shizue', 'shion', 'souei', 'shuna', 'hakurou', 'ranga', 'geld', 'gabiru', 'gobta', 'veldora', 'diablo', 'milim'].includes(c)).map((c) => 'slash_' + c), ...Object.keys(NEW_ULTS)];

  const Sakuga = {
    CHARGE, PAL, palOf,
    has(id) { return /^slash_/.test(id) ? !!PAL[id.slice(6)] : !!ULT_OF[id]; },
    ids() { return [...Object.keys(PAL).map((c) => 'slash_' + c), ...Object.keys(ULT_OF)]; },
    extraIds: EXTRA_IDS,
    dur(id) { return ULT_DUR[id] || (/^ult_/.test(id) ? DUR.ult : DUR.slash); },
    /** Khoảnh khắc bùng nổ (hit-stop + rung + chớp sáng 3D). */
    burstAt(id) { return id === 'ult_rimuru_beelzebuth' ? 0.15 : CHARGE; },
    /** Chiêu phóng từ người tung (chùm tia) — còn lại nổ tại mục tiêu. */
    charOfId(id) { const t = String(id).replace(/^(slash|ult)_/, ''); return PAL_KEYS().find((q) => t === q || t.startsWith(q + '_')) || null; },
    fromCaster(id) { return /drago_nova|death_streak|deep_bullet|dimension_ray/.test(id); },
    /** Vẽ 1 instance hd_vfx tại p (toạ độ màn hình). */
    draw(ctx, v, p) {
      const id = v.hd;
      const pal = palOf(id);
      if (v._3d) { // Bước 23: thân chiêu vẽ bằng VFX 3D — lớp 2D chỉ còn Impact Frame của Ultimate
        const b = this.burstAt(id);
        if (/^ult_/.test(id) && v.t >= b && v.t < b + IMPACT) impact(ctx, pal.glow);
        return;
      }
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
        if (name === 'beelzebuth') { // 4 nhịp riêng theo clip nguyên tác
          ULTS.beelzebuth(ctx, v, p);
          if (v.t >= 0.15 && v.t < 0.15 + IMPACT) impact(ctx, '#D946EF');
        } else {
          const fn = ULTS[name] || ULTS.giant_slash;
          ultFrame(ctx, v, p, pal, (c, x, y, R, k, t) => fn(c, x, y, R, k, t, v, pal, style));
        }
      }
      ctx.restore();
    },
    slash, crescent, star4, bolt, flame, vortex, circle, shock, impact, neon, blobPath, clawPath, crossFlare, darkFlame,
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
  // Thôn Phệ (Bước 21): khối mây đen tuyền viền tím–hồng + móng vuốt ôm mục tiêu → xoáy 7 nhánh co rút vào tâm
  D.vfx_predator.draw = (ctx, o, k, S, p) => {
    const R = (o.r || 26) * S, g = k < 0.12 ? ease(k / 0.12) : 1 - clamp01((k - 0.82) / 0.18);
    ctx.save(); ctx.globalAlpha *= g;
    if (k < 0.55) {
      const kb = ease(k / 0.55);
      blobPath(ctx, p.x, p.y, R * (0.5 + 0.35 * kb), o.seed * 100, o.t, 14, 0.25);
      neon(ctx, '#06020D', '#D946EF', '#FF2E93', Math.max(1.5, R * 0.06));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + o.seed, L = R * (0.4 + 0.6 * kb);
        clawPath(ctx, p.x + Math.cos(a) * R * 0.4, p.y + Math.sin(a) * R * 0.4, a + 1.2, L, R * 0.12, 1.5, o.seed * 10 + i);
        neon(ctx, '#06020D', '#D946EF', '#FF2E93', Math.max(1.2, R * 0.04));
      }
    } else {
      const m = ease((k - 0.55) / 0.45);
      vortex(ctx, p.x, p.y, R * (0.95 - 0.6 * m), o.t * 1.3, o.seed * 100, ['#06020D', '#D946EF', '#FF2E93'], 0.8, 7);
    }
    if (k < 0.12) crossFlare(ctx, p.x, p.y, R * 1.6 * (1 - k / 0.12), '#D946EF', 1 - k / 0.12);
    ctx.restore();
  };
  // Hắc Viêm: lửa đen cel-shading viền đỏ–tím bùng lên rồi tắt
  D.vfx_black_flame.draw = (ctx, o, k, S, p) => {
    const r = (o.r || 10) * S, g = 1 - clamp01((k - 0.55) / 0.45);
    ctx.save(); ctx.globalAlpha *= g;
    const n = Math.max(3, Math.min(7, Math.round(r / 12)));
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU + o.seed, d = r * 0.55 * ease(k * 2);
      darkFlame(ctx, p.x + Math.cos(an) * d, p.y + Math.sin(an) * d * 0.45, r * 0.7, r * 1.4 * (0.5 + 0.5 * ease(k * 3)), o.t, o.seed * 50 + i, i % 2 ? '#FF2D55' : '#B026FF', '#FF8A3D');
    }
    darkFlame(ctx, p.x, p.y, r * 0.9, r * 1.9 * ease(k * 3), o.t, o.seed * 77, '#FF2D55', '#FFB020');
    if (k < 0.25) crossFlare(ctx, p.x, p.y - r * 0.6, r * 2 * (1 - k / 0.25), '#FF2D55', 1 - k / 0.25);
    ctx.restore();
    shock(ctx, p.x, p.y, r * (0.6 + k * 0.9), 2.5, '#FF2D55', 1 - k);
  };
  // Tia nước vỡ tung khi Thủy Nhận trúng quái
  D.fx_water_splash = {
    layer: 'top', dur: 0.38,
    // Bước 22: tia nước vỡ thành MÀN SƯƠNG bọt trắng mảnh (hạt li ti + vệt bắn mảnh + sương mờ lan)
    draw(ctx, o, k, S, p) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35 * (1 - k); ctx.fillStyle = '#E0F7FA';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, (4 + k * 16) * S, (2 + k * 7) * S, 0, 0, TAU); ctx.fill();
      const a0 = o.ang || 0;
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const a = a0 + (rnd(o.seed * 10, i) - 0.5) * 2.8, d = (3 + 20 * ease(k)) * S * (0.4 + rnd(o.seed * 10, i + 9) * 0.8);
        const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.6 + k * k * 6 * S;
        ctx.globalAlpha = 0.9 * (1 - k);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * 3 * S, y - Math.sin(a) * 2 * S); ctx.stroke();
        ctx.fillStyle = i % 3 ? '#A5F3FC' : '#FFFFFF'; ctx.fillRect(x + 2, y - 1, 1.2, 1.2);
      }
      ctx.restore();
    },
  };

  // Đạn kỹ năng: Thủy Nhận gương sắc + dải bọt trắng · Hắc Viêm cầu lửa đen
  const origProj = V.drawProjectile;
  V.drawProjectile = function (ctx, pj, p, S) {
    if (pj._3d) return; // Bước 23: lưỡi đao nước 3D
    if (pj.vfx === 'vfx_water_blade') {
      // Bước 22 — Thủy Nhận (wiki: nước xoáy được phun ở vận tốc cao thành lưỡi mảnh có tính cắt): tia nước SIÊU MẢNH
      // áp suất cao trong suốt viền xanh ngọc–trắng, thẳng sắc như lưỡi laze (không vẽ cục nước tròn)
      const ang = Math.atan2(pj.vy, pj.vx), L = 30 * S, w = 1.6 * S;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(34,211,238,0.35)';
      ctx.beginPath(); ctx.moveTo(4 * S, 0); ctx.lineTo(-L * 0.2, -w * 1.5); ctx.lineTo(-L, -w * 0.4); ctx.lineTo(-L, w * 0.4); ctx.lineTo(-L * 0.2, w * 1.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(165,243,252,0.85)';
      ctx.beginPath(); ctx.moveTo(4 * S, 0); ctx.lineTo(-L * 0.15, -w * 0.7); ctx.lineTo(-L * 0.85, -w * 0.2); ctx.lineTo(-L * 0.85, w * 0.2); ctx.lineTo(-L * 0.15, w * 0.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-L * 0.7, -0.5, L * 0.72, 1); // lõi trắng sắc
      // vệt xoáy sáng chạy dọc tia (nước được xoay)
      const ph = ((pj.t || 0) * 18) % 1;
      for (let i = 0; i < 3; i++) { const u = (ph + i / 3) % 1; ctx.fillRect(-L * u, (i % 2 ? -1 : 1) * w * 0.5, 3 * S, 0.8); }
      ctx.restore();
      return;
    }
    if (pj.vfx === 'vfx_black_flame') {
      ctx.save();
      darkFlame(ctx, p.x, p.y + 6 * S, 9 * S, 16 * S, pj.t || 0, 3, '#FF2D55', '#FF8A3D');
      ctx.restore();
      return;
    }
    if (pj.B && pj.B.color === '#c8d4e8') { // Tơ Thép của Rimuru: sợi tơ bạc siêu mảnh kéo dài theo đường bay
      const ang = Math.atan2(pj.vy, pj.vx), L = 34 * S;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(2 * S, 0); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
      star4(ctx, p.x, p.y, 5 * S, '#E2E8F0', (pj.t || 0) * 8);
      return;
    }
    return origProj(ctx, pj, p, S);
  };
  // Vùng kỹ năng: Megiddo laser trắng–vàng siêu mảnh · Hắc Lôi sét răng cưa lõi đen viền vàng–cyan
  Sakuga.zone = function (ctx, z, p, S) {
    if (z._3d) return true; // Bước 23: vùng beam / lightning vẽ 3D
    const k = z.t / z.dur;
    if (z.type === 'beam') {
      // Bước 22: tia laser trắng–vàng SIÊU MẢNH từ giọt nước thấu kính phía trên, tức thời → chớp trắng + khói bốc
      const top = p.y - 300, lx = p.x + (rnd(z.x, 3) - 0.5) * 40, a = 1 - k;
      ctx.save(); ctx.fillStyle = 'rgba(186,230,253,0.3)'; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(lx, top, 6, 5, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      if (k < 0.3) {
        const b = 1 - k / 0.3;
        crossFlare(ctx, lx, top, 18 * b + 4, '#FFFFFF', b);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = b; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(lx, top); ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = '#FFFBEB'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.restore();
        crossFlare(ctx, p.x, p.y, 26 * b, '#FFFFFF', b);
      }
      ctx.save(); ctx.globalAlpha = a * 0.7; ctx.fillStyle = k < 0.15 ? '#FFFFFF' : 'rgba(148,148,160,0.6)';
      for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.arc(p.x + (q - 1) * 4, p.y - k * 24 - q * 4, 3 + k * 7, 0, TAU); ctx.fill(); }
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
