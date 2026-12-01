/**
 * CombatHUD.js — HUD chiến đấu chuẩn Soul Knight Prequel (canvas + nút cảm ứng)
 * ---------------------------------------------------------------------------
 *  ┌ Trên-trái : vòng tròn chia đôi HP (đỏ, nửa trái) / MP (xanh, nửa phải) ôm icon
 *  │             nhân vật · số "HP | MP" · hàng icon Buff · thanh cấp độ / trạng thái
 *  ├ Trên-phải : Minimap sương mù (phòng đã qua màu xám, chấm xanh = Rimuru,
 *  │             biểu tượng vàng = cổng "Tầng Tiếp Theo") + nút [Trang bị] [Túi đồ] (chấm đỏ !)
 *  ├ Dưới-trái : Joystick ảo bán trong suốt, núm vàng cam (chuột / cảm ứng / WASD)
 *  ├ Dưới-phải : cụm nút hình quạt — nút Đánh (to nhất, tự đổi thành [!] khi có thể
 *  │             tương tác) · 4 ô kỹ năng vòng cung (vòng đen hồi chiêu + số giây) ·
 *  │             nút Đổi Dạng / Đổi bộ vũ khí (phía trên) · nút Bình hồi máu (bên trái)
 *  └ Cạnh dưới : thanh EXP mảnh trải ngang, 10 vạch + "EXP hiện tại / EXP lên cấp"
 *
 * render(ctx, o):
 *   o.player (Actor) · o.combat (CombatSystem) · o.interact ({label}|null)
 *   o.minimap ({ map, player, portal, portalKnown, markers[] })
 *   o.location · o.objective · o.allowSkills · o.active (false → không nhận bấm)
 *   Khung Nhiệm vụ (trên-trái) có nút ▾/▸ thu gọn (phím O, nhớ trạng thái); DialogueBox.active → ẩn joystick + cụm nút
 *   o.extraButtons [{ action, label, icon }] — vd [Nhật Ký Cốt Truyện] ở Làng
 * Mọi nút đăng ký qua Input.addButton → hoạt động như phím thật (wasPressed/isDown).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const W = () => Config.VIEW_W;
  const H = () => Config.VIEW_H;
  const FONT = '"Segoe UI", Tahoma, sans-serif';

  // Bố cục cụm nút dưới-phải
  const L = {
    ring: { x: 62, y: 62, r: 44 },
    joy: { cx: 112, cy: 418, radius: 58, zone: { x: 0, y: 230, w: 360, h: 300 } },
    atk: { x: 868, y: 440, r: 48 },
    skillR: 104, // bán kính vòng cung kỹ năng quanh nút đánh
    skillAngles: [180, 213, 246, 279], // độ (0 = sang phải, 90 = xuống) — cách nhau ~57px, không chồng
    skill: 27,
    form: { x: 932, y: 288, r: 23 },
    dash: { x: 796, y: 506, r: 24 },
    unison: { x: 840, y: 282, r: 26 },
    potion: { x: 690, y: 478, r: 25 },
    mini: { w: 150, h: 100, right: 66, top: 10 },
  };
  // Bước 16: màn hình rộng (VIEW_W > 960) → cụm nút phải bám theo mép phải thật
  // Bước 18: màn hình cảm ứng → bố cục NÚT TO (Đánh r58, kỹ năng r33, joystick r70) + joystick nổi (hiện ở chỗ chạm)
  const RIGHT_KEYS = ['atk', 'form', 'dash', 'unison', 'potion'];
  const DESK = {
    ...Object.fromEntries(RIGHT_KEYS.map((k) => [k, { ...L[k], x: L[k].x - 28 }])), // Bước 25: lệch vào giữa 28px
    skillR: L.skillR, skillAngles: L.skillAngles.slice(), skill: L.skill,
    joy: { cx: L.joy.cx, cy: L.joy.cy, radius: L.joy.radius, zone: { ...L.joy.zone } },
  };
  const TOUCH = {
    // Bước 25: cả cụm dịch vào giữa 48px — không sát mép phải
    atk: { x: 810, y: 446, r: 58 }, form: { x: 886, y: 292, r: 27 }, dash: { x: 722, y: 508, r: 28 },
    unison: { x: 742, y: 248, r: 28 }, potion: { x: 614, y: 500, r: 28 },
    skillR: 124, skillAngles: [180, 212, 244, 276], skill: 33,
    joy: { cx: 126, cy: 402, radius: 70 },
  };
  const isTouch = () => T.Input.lastPointerType === 'touch' || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function relayout() {
    const touch = isTouch(), src = touch ? TOUCH : DESK, dx = W() - 960;
    for (const k of RIGHT_KEYS) Object.assign(L[k], src[k], { x: src[k].x + dx });
    L.skillR = src.skillR; L.skillAngles = src.skillAngles; L.skill = src.skill;
    const J = L.joy, I = T.Input;
    J.radius = src.joy.radius;
    J.homeX = src.joy.cx; J.homeY = src.joy.cy;
    J.floating = touch;
    // vùng chạm joystick: cảm ứng → cả nửa trái dưới thanh trạng thái (joystick hiện tại chỗ chạm)
    J.zone = touch ? { x: 0, y: 130, w: Math.round(W() * 0.42), h: H() - 130 } : { ...DESK.joy.zone };
    if (!I.joy.active) { J.cx = J.homeX; J.cy = J.homeY; }
  }

  const OBJ_GAP = 14; // khoảng cách tối thiểu giữa cụm vòng HP/MP (số "HP | MP") và khung Nhiệm vụ

  function circle(ctx, x, y, r, fill, stroke, lw = 2) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }
  function text(ctx, s, x, y, { size = 12, bold = false, color = '#fff', align = 'left', base = 'middle', shadow = true, outline = false } = {}) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = base;
    if (outline) { ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeText(s, x, y); }
    else if (shadow) { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillText(s, x + 1, y + 1); }
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  }
  function redDot(ctx, x, y) {
    circle(ctx, x, y, 7.5, '#E11D48', INK, 2);
    circle(ctx, x, y, 7.5, null, '#FDA4AF', 1);
    text(ctx, '!', x, y + 0.5, { size: 11, bold: true, align: 'center', shadow: false });
  }

  // ===================== Bước 10: bộ khung "Tempest Azure × Ma Trận Đại Hiền Giả" =====================
  const INK = '#0B1526';
  const ICON = () => T.HudIcons;
  const noEmoji = (s) => T.HudIcons.strip(s);
  // Bước 11: TutorialDirector — nút chưa mở khoá thì ẩn/làm mờ; nút đang cần dùng có quầng sáng
  const allow = (f) => !T.Tutorial || T.Tutorial.allows(f);
  function tutGlow(ctx, f, x, y, r) {
    const Tu = T.Tutorial;
    if (!Tu) return;
    const k = Tu.focus() === f ? 0.5 + 0.5 * Math.sin(performance.now() / 160) : Tu.pulse(f);
    if (!k) return;
    ctx.save();
    ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 16;
    ctx.strokeStyle = `rgba(125,211,252,${0.35 + 0.6 * k})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r + 5 + k * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Kim loại: [màu sáng (trên-trái) … màu tối (dưới-phải)] · mặt nút: [tâm, mép]
  const METAL = {
    azure: { rim: ['#BAE6FD', '#38BDF8', '#1E3A5F', '#0F223D'], face: ['#16304F', '#081426'], line: '#38BDF8' },
    royal: { rim: ['#FFFFFF', '#CBD5E1', '#94A3B8', '#FDE68A', '#B45309'], face: ['#173A63', '#07111F'], line: '#E2E8F0', notch: '#FBBF24' },
    gold: { rim: ['#FEF9C3', '#FBBF24', '#D97706', '#78350F'], face: ['#3B2A06', '#120C02'], line: '#FDE68A', notch: '#FFF7D6' },
    violet: { rim: ['#F5D0FE', '#C084FC', '#7C3AED', '#2E1065'], face: ['#3B1A6B', '#12062A'], line: '#E9D5FF', notch: '#FBBF24' },
  };
  /**
   * Vòng kim loại 3D: bóng đổ → vành kim loại (bevel chéo) → rãnh trong → mặt nút → kính bóng phía trên → 4 khía góc.
   * o: { kind, t (độ dày vành), face (ghi đè), notches, dim }
   */
  function metalRing(ctx, x, y, r, o = {}) {
    const M = METAL[o.kind || 'azure'];
    const t = o.t || Math.max(3, Math.round(r * 0.14));
    ctx.save();
    if (o.dim) ctx.globalAlpha *= 0.55;
    circle(ctx, x, y + 2.5, r + 1.5, 'rgba(2,6,18,0.5)');
    const lg = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    M.rim.forEach((c, i) => lg.addColorStop(i / (M.rim.length - 1), c));
    circle(ctx, x, y, r, lg);
    const ig = ctx.createLinearGradient(x, y - r, x, y + r); // rãnh trong (ngược sáng)
    ig.addColorStop(0, '#020617'); ig.addColorStop(1, M.rim[1]);
    circle(ctx, x, y, r - t + 1, ig);
    const fr = r - t;
    const fg = ctx.createRadialGradient(x, y - fr * 0.35, fr * 0.1, x, y, fr);
    const face = o.face || M.face;
    fg.addColorStop(0, face[0]); fg.addColorStop(1, face[1]);
    circle(ctx, x, y, fr, fg);
    if (o.pattern) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, fr, 0, Math.PI * 2); ctx.clip(); ctx.globalAlpha *= 0.55; ctx.fillStyle = matrixPattern(ctx); ctx.translate(x, y); ctx.fillRect(-fr, -fr, fr * 2, fr * 2); ctx.restore(); }
    // ánh bóng kính phía trên
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, fr, 0, Math.PI * 2); ctx.clip();
    const gl = ctx.createLinearGradient(x, y - fr, x, y);
    gl.addColorStop(0, 'rgba(255,255,255,0.26)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.ellipse(x, y - fr * 0.42, fr * 0.86, fr * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // viền sáng mảnh trong + viền mực ngoài
    circle(ctx, x, y, fr + 0.5, null, M.line, 1);
    ctx.globalAlpha *= 0.9;
    circle(ctx, x, y, r, null, INK, 1.6);
    // 4 khía góc (nút Đánh / Tương tác)
    if (o.notches && M.notch) {
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        ctx.save();
        ctx.translate(x + Math.cos(a) * (r - t / 2), y + Math.sin(a) * (r - t / 2));
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-t * 0.75, -4.5); ctx.lineTo(t * 0.75, -2.5); ctx.lineTo(t * 0.75, 2.5); ctx.lineTo(-t * 0.75, 4.5); ctx.closePath();
        ctx.fillStyle = M.notch; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    return fr;
  }
  /** Hoa văn mạch ma trận mờ (lưới lục giác + nút mạch) cho ô trống. */
  let _pat = null;
  function matrixPattern(ctx) {
    if (_pat) return _pat;
    const c = document.createElement('canvas');
    c.width = 24; c.height = 28;
    const g = c.getContext('2d');
    g.strokeStyle = 'rgba(56,189,248,0.55)';
    g.lineWidth = 1;
    g.beginPath();
    // lục giác + đường mạch
    g.moveTo(12, 0); g.lineTo(24, 7); g.lineTo(24, 21); g.lineTo(12, 28); g.lineTo(0, 21); g.lineTo(0, 7); g.closePath();
    g.moveTo(12, 7); g.lineTo(12, 14); g.lineTo(18, 17.5);
    g.stroke();
    g.fillStyle = 'rgba(125,211,252,0.8)';
    g.fillRect(11, 13, 2, 2);
    _pat = ctx.createPattern(c, 'repeat');
    return _pat;
  }
  /** Hồi chiêu: phủ tối phần còn lại + vòng cung sáng quét theo thời gian thực + chấm sáng đầu cung. */
  function cooldownSweep(ctx, x, y, r, left, total) {
    const k = T.Utils.clamp(left / (total || 1), 0, 1);
    if (k <= 0) return;
    const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * (1 - k);
    ctx.save();
    ctx.fillStyle = 'rgba(2,6,23,0.72)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a1, a0 + Math.PI * 2); ctx.closePath(); ctx.fill();
    ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 8;
    ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, r - 1.5, a0, a1); ctx.stroke();
    circle(ctx, x + Math.cos(a1) * (r - 1.5), y + Math.sin(a1) * (r - 1.5), 2.6, '#F0F9FF');
    ctx.restore();
  }
  /** Khung chữ nhật vát góc Tempest Azure (#0F1E36 viền #38BDF8, điểm nhấn vàng ở góc). */
  function chamferPath(ctx, x, y, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
  }
  function azurePanel(ctx, x, y, w, h, o = {}) {
    const c = o.cut || 6;
    ctx.save();
    chamferPath(ctx, x, y, w, h, c);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, o.top || 'rgba(18,35,61,0.92)');
    g.addColorStop(1, o.bottom || 'rgba(11,21,38,0.92)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    chamferPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, c);
    ctx.strokeStyle = o.border || '#38BDF8'; ctx.lineWidth = 1; ctx.stroke();
    if (o.gold !== false) {
      ctx.strokeStyle = o.goldColor || '#FBBF24'; ctx.lineWidth = 1.6;
      const L = Math.min(9, c + 4);
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
        ctx.beginPath(); ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx + sx * (c + L), cy); ctx.moveTo(cx, cy + sy * c); ctx.lineTo(cx, cy + sy * (c + L)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx, cy + sy * c); ctx.stroke();
      }
    }
    if (o.glass !== false) { // vệt kính phía trên
      ctx.save(); chamferPath(ctx, x, y, w, h, c); ctx.clip();
      const gl = ctx.createLinearGradient(x, y, x, y + h * 0.5);
      gl.addColorStop(0, 'rgba(186,230,253,0.14)'); gl.addColorStop(1, 'rgba(186,230,253,0)');
      ctx.fillStyle = gl; ctx.fillRect(x, y, w, h * 0.5);
      ctx.restore();
    }
    ctx.restore();
  }
  function keyHint(ctx, k, x, y) {
    ctx.save();
    ctx.font = `bold 9px ${FONT}`;
    const w = Math.max(14, Math.ceil(ctx.measureText(k).width) + 7);
    chamferPath(ctx, x - w / 2, y - 7, w, 14, 3);
    ctx.fillStyle = 'rgba(11,21,38,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(56,189,248,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, k, x, y + 0.5, { size: 9, bold: true, align: 'center', color: '#E0F2FE', shadow: false });
    ctx.restore();
  }

  let objCollapsed = false;
  try { objCollapsed = localStorage.getItem('tensura_obj_collapsed') === '1'; } catch (e) { /* bỏ qua */ }

  const CombatHUD = {
    L,
    _hideK: 0, // 0 = hiện hẳn · 1 = ẩn hẳn (joystick + cụm nút khi đang có hộp thoại)
    _hT: 0,
    get objCollapsed() { return objCollapsed; },
    toggleObjectives() {
      objCollapsed = !objCollapsed;
      try { localStorage.setItem('tensura_obj_collapsed', objCollapsed ? '1' : '0'); } catch (e) { /* bỏ qua */ }
    },

    render(ctx, o) {
      const I = T.Input;
      relayout();
      // Bước 8.3: đang mở cửa sổ Modal (Túi đồ, Cổng Thám Hiểm, …) → ẩn HUD hoàn toàn (không đè chữ, không nhận bấm)
      if (T.UI && T.UI.panel) { I.setJoystick(null); this._hideK = 1; return; }
      ctx.save();
      // Hộp thoại cốt truyện đang mở → ẩn Joystick + cụm nút Đánh/Kỹ năng để hộp thoại & Standing Portrait rộng rãi.
      // Hết thoại → hiện lại mờ dần (0.15s).
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - (this._hT || now)) / 1000));
      this._hT = now;
      const talking = !!(T.DialogueBox && T.DialogueBox.active);
      this._hideK = talking || o.active === false ? 1 : Math.max(0, this._hideK - dt * 7);
      this._status(ctx, o);
      this._minimap(ctx, o);
      this._topButtons(ctx, o);
      this._expBar(ctx);
      if (this._hideK < 1) {
        ctx.globalAlpha = 1 - this._hideK;
        this._joystick(ctx);
        this._cluster(ctx, o);
        ctx.globalAlpha = 1;
      } else {
        // Không còn vùng joystick "vô hình": chạm góc dưới-trái lúc đang thoại vẫn bấm sang câu kế được
        I.setJoystick(null);
        if (I.joy.active) { I.joy.active = false; I.joy.pid = null; I.joy.x = I.joy.y = I.joy.kx = I.joy.ky = 0; }
      }
      ctx.restore();
    },

    // ===================== TRÊN-TRÁI =====================
    _status(ctx, o) {
      const G = T.GameState;
      const p = G.data.player;
      const st = G.getStats();
      const { x, y, r } = L.ring;
      // Khung kim loại bạc – xanh ngọc ôm vòng HP/MP
      const lw = 8;
      circle(ctx, x, y + 2, r + 7, 'rgba(2,6,18,0.55)');
      const mg = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      mg.addColorStop(0, '#F1F5F9'); mg.addColorStop(0.35, '#99F6E4'); mg.addColorStop(0.7, '#1E3A5F'); mg.addColorStop(1, '#0B1526');
      circle(ctx, x, y, r + 6, mg);
      circle(ctx, x, y, r + 6, null, INK, 1.6);
      circle(ctx, x, y, r + 1, '#050B18');
      ctx.lineCap = 'butt';
      const arc = (from, to, color) => { ctx.beginPath(); ctx.arc(x, y, r - lw / 2, from, to); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); };
      // Nửa trái: HP (đáy → đỉnh)
      arc(Math.PI / 2 + 0.06, Math.PI * 1.5 - 0.06, '#3a1218');
      const hpR = T.Utils.clamp(p.hp / st.maxHp, 0, 1);
      const hpG = ctx.createLinearGradient(x - r, y, x, y);
      hpG.addColorStop(0, '#FB7185'); hpG.addColorStop(1, '#BE123C');
      if (hpR > 0) arc(Math.PI / 2 + 0.06 + (1 - hpR) * (Math.PI - 0.12), Math.PI * 1.5 - 0.06, hpR < 0.3 && Math.floor(performance.now() / 250) % 2 ? '#FDA4AF' : hpG);
      // Nửa phải: MP
      arc(-Math.PI / 2 + 0.06, Math.PI / 2 - 0.06, '#0c1a33');
      const mpR = T.Utils.clamp(p.mp / st.maxMp, 0, 1);
      const mpG = ctx.createLinearGradient(x, y, x + r, y);
      mpG.addColorStop(0, '#0284C7'); mpG.addColorStop(1, '#7DD3FC');
      if (mpR > 0) arc(Math.PI / 2 - 0.06 - mpR * (Math.PI - 0.12), Math.PI / 2 - 0.06, mpG);
      // Vạch chia sáng (mỗi 10%) trên dải HP/MP
      ctx.save();
      for (let i = 1; i < 10; i++) {
        for (const side of [-1, 1]) {
          const a = Math.PI / 2 + side * (0.06 + (i / 10) * (Math.PI - 0.12));
          const c = Math.cos(a), sn = Math.sin(a);
          ctx.strokeStyle = 'rgba(5,11,24,0.85)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(x + c * (r - lw), y + sn * (r - lw)); ctx.lineTo(x + c * r, y + sn * r); ctx.stroke();
        }
      }
      // vạch sáng trên vành kim loại
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, big = i % 6 === 0;
        ctx.strokeStyle = big ? '#F0FDFA' : 'rgba(240,253,250,0.45)'; ctx.lineWidth = big ? 1.6 : 1;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r + (big ? 2 : 3)), y + Math.sin(a) * (r + (big ? 2 : 3))); ctx.lineTo(x + Math.cos(a) * (r + 5.5), y + Math.sin(a) * (r + 5.5)); ctx.stroke();
      }
      ctx.restore();
      // Khiên Hộ Thuẫn Đại Hiền Giả
      const cb = o.combat;
      if (cb && cb.shield > 0 && cb.shieldMax > 0) {
        const sr = T.Utils.clamp(cb.shield / cb.shieldMax, 0, 1);
        ctx.save(); ctx.shadowColor = '#7DD3FC'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(x, y, r + 3.5, Math.PI / 2 + (1 - sr) * Math.PI, Math.PI * 1.5);
        ctx.strokeStyle = '#E0F2FE'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      }
      // Icon nhân vật
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r - lw - 1, 0, Math.PI * 2);
      ctx.clip();
      const g = ctx.createRadialGradient(x, y - 10, 4, x, y, r);
      g.addColorStop(0, '#1E4E7A');
      g.addColorStop(1, '#081426');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      const model = p.form === 'human' ? 'rimuru_human' : 'rimuru_slime';
      T.SpriteRenderer.drawActor(ctx, { modelId: model, x, y: y + (p.form === 'human' ? 40 : 30), scale: p.form === 'human' ? 3 : 2.5, view: 'front', state: 'idle', frame: Math.floor(performance.now() / 160) % 4, showLabel: false, shadow: false, frameAnchor: true, flash: o.combat && o.combat.iframes > 0.4 ? 0.8 : 0 });
      ctx.restore();
      circle(ctx, x, y, r - lw - 1, null, 'rgba(125,211,252,0.55)', 1);

      // Số HP | MP ngay bên dưới (chữ viền mực)
      const hpS = `${p.hp}`, mpS = `${p.mp}`;
      const cy = y + r + 16;
      text(ctx, hpS, x - 6, cy, { size: 13, bold: true, color: '#FDA4AF', align: 'right', outline: true });
      text(ctx, '|', x, cy, { size: 13, bold: true, color: '#64748B', align: 'center', outline: true });
      text(ctx, mpS, x + 6, cy, { size: 13, bold: true, color: '#7DD3FC', align: 'left', outline: true });

      // Bảng tên kính tối #0B1526 viền #38BDF8 (đồng bộ bảng Túi đồ)
      const bx = x + r + 14, by = 18, bw = 206, bh = 48;
      azurePanel(ctx, bx, by, bw, bh, { cut: 7, top: 'rgba(11,21,38,0.9)', bottom: 'rgba(11,21,38,0.9)' });
      text(ctx, `Lv.${p.level}`, bx + 10, by + 13, { size: 14, bold: true, color: '#FBBF24', outline: true });
      ctx.font = `bold 14px ${FONT}`;
      const lvW = ctx.measureText(`Lv.${p.level}`).width;
      text(ctx, `${p.name} · ${p.form === 'human' ? 'Dạng Người' : 'Dạng Slime'}`, bx + 18 + lvW, by + 13, { size: 12, bold: true, color: '#F1F5F9' });
      const lvR = T.Utils.clamp(p.exp / G.expToNext(), 0, 1);
      ctx.fillStyle = '#0a1a30'; ctx.fillRect(bx + 10, by + 23, bw - 20, 4);
      const eg = ctx.createLinearGradient(bx + 10, 0, bx + bw - 10, 0);
      eg.addColorStop(0, '#0284C7'); eg.addColorStop(1, '#7DD3FC');
      ctx.fillStyle = eg; ctx.fillRect(bx + 10, by + 23, Math.round((bw - 20) * lvR), 4);
      ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(bx + 9.5, by + 22.5, bw - 19, 5);
      // tài nguyên: Ma Tố (tinh thể) · Vàng · Bình máu
      const res = [['crystal', p.magicules, '#A5F3FC'], ['coin', p.gold, '#FDE68A'], ['potion', G.countItem('healing_potion'), '#FDA4AF']];
      res.forEach(([ic, v, col], i) => {
        const rx = bx + 12 + i * 66;
        ICON().draw(ctx, ic, rx + 5, by + 38, 14);
        text(ctx, `${v}`, rx + 15, by + 38, { size: 11, bold: true, color: col });
      });

      // Hàng icon buff (khung vát góc + icon vector)
      const buffs = o.combat ? o.combat.buffs() : [];
      buffs.slice(0, 8).forEach((b, i) => {
        const ix = bx + i * 25, iy = by + bh + 6;
        ctx.save();
        chamferPath(ctx, ix, iy, 22, 22, 4);
        ctx.fillStyle = 'rgba(11,21,38,0.88)'; ctx.fill();
        if (!b.passive && b.dur) {
          const k = 1 - b.t / b.dur;
          ctx.save(); ctx.clip();
          ctx.fillStyle = 'rgba(56,189,248,0.28)';
          ctx.fillRect(ix, iy + 22 - Math.round(22 * k), 22, Math.round(22 * k));
          ctx.restore();
        }
        chamferPath(ctx, ix + 0.5, iy + 0.5, 21, 21, 4);
        ctx.strokeStyle = b.passive ? 'rgba(56,189,248,0.75)' : '#FBBF24'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
        const ic = ICON().forBuff(b);
        ICON().draw(ctx, ic.name, ix + 11, iy + 11, 15, { tint: ic.tint });
      });

      // ---- Khung Nhiệm vụ ----
      const rows = o.objectives && o.objectives.length
        ? o.objectives.slice(0, 4).map((ob) => ({ text: `${ob.optional ? ' (tuỳ chọn)' : ''}`, base: noEmoji(ob.text), done: ob.done, optional: ob.optional }))
        : o.objective ? [{ text: '', base: noEmoji(o.objective), single: true }] : [];
      let chipY = cy + 46;
      if (T.Tutorial && T.Tutorial.ownsObjective()) rows.length = 0; // thẻ hướng dẫn là mục tiêu duy nhất
      if (rows.length) {
        const collapsed = this.objCollapsed;
        const hy = cy + 8 + OBJ_GAP;
        const doneN = rows.filter((r) => r.done).length;
        const lab = `${collapsed ? '▸' : '▾'} Nhiệm vụ${rows[0].single ? '' : ` ${doneN}/${rows.length}`}`;
        ctx.font = `bold 11px ${FONT}`;
        const hw = Math.ceil(ctx.measureText(lab).width) + 20;
        const hb = { x: 10, y: hy, w: hw, h: 19 };
        azurePanel(ctx, hb.x, hb.y, hb.w, hb.h, { cut: 4, gold: false, top: 'rgba(15,30,54,0.92)', bottom: 'rgba(11,21,38,0.92)' });
        text(ctx, lab, hb.x + 10, hb.y + 10, { size: 11, bold: true, color: '#FDE68A', shadow: false });
        if (o.active !== false) T.Input.addButton({ action: 'objtoggle', x: hb.x, y: hb.y, w: hb.w, h: hb.h });
        if (!T.Input.usingTouch()) keyHint(ctx, 'O', hb.x + hb.w + 11, hb.y + 9.5);
        let oy = hy + 19 + 12;
        if (!collapsed) {
          ctx.font = `bold 12px ${FONT}`;
          for (const r of rows) {
            const label = r.single ? r.base : `${r.done ? '✔' : '○'} ${r.base}${r.text}`;
            const tw = Math.min(400, ctx.measureText(label).width + 20);
            const gg = ctx.createLinearGradient(10, 0, 10 + tw, 0);
            gg.addColorStop(0, r.done ? 'rgba(6,46,40,0.82)' : 'rgba(11,21,38,0.82)'); gg.addColorStop(1, 'rgba(11,21,38,0.15)');
            ctx.fillStyle = gg; ctx.fillRect(10, oy - 9, tw, 18);
            ctx.fillStyle = r.done ? '#2DD4BF' : '#38BDF8'; ctx.fillRect(10, oy - 9, 2, 18);
            text(ctx, label.length > 58 ? label.slice(0, 57) + '…' : label, 17, oy, { size: 12, bold: true, color: r.done ? '#5EEAD4' : r.optional ? '#CBD5E1' : '#FDE68A' });
            oy += 19;
          }
          chipY = oy + 6;
        } else chipY = hy + 19 + 14;
      }
      // Đội đồng hành: thẻ tối + đá quý màu nhân vật
      if (o.companions && o.companions.length) {
        let px = 12;
        const py = chipY;
        for (const a of o.companions) {
          const cd = T.DataTables.character(a.refId) || {};
          const lab = cd.name || a.refId;
          ctx.font = `bold 11px ${FONT}`;
          const w = ctx.measureText(lab).width + 30;
          azurePanel(ctx, px, py - 10, w, 20, { cut: 4, gold: false, glass: false, border: 'rgba(56,189,248,0.6)' });
          ICON().draw(ctx, 'gem', px + 11, py, 12, { tint: cd.color || '#38BDF8' });
          text(ctx, lab, px + 21, py, { size: 11, bold: true, color: '#E0F2FE' });
          px += w + 6;
        }
      }
    },

    // ===================== TRÊN-PHẢI: MINIMAP =====================
    /** Bước 24: icon nhỏ Mặt Trời / Hoàng Hôn / Mặt Trăng (vector, khung Tempest Azure) cạnh trái Minimap. */
    _dayIcon(ctx, x, y, ph) {
      ctx.save();
      circle(ctx, x, y, 13, '#0B1526', 'rgba(56,189,248,0.8)', 1.5);
      circle(ctx, x, y, 10.5, null, 'rgba(56,189,248,0.25)', 1);
      if (ph === 'day') {
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 6.5, y + Math.sin(a) * 6.5); ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.stroke(); }
        circle(ctx, x, y, 4.6, '#FDE68A', '#F59E0B', 1.2);
      } else if (ph === 'dusk') {
        ctx.save(); ctx.beginPath(); ctx.rect(x - 11, y - 11, 22, 12.5); ctx.clip();
        circle(ctx, x, y + 2, 6, '#FB923C', '#EA580C', 1.2);
        ctx.strokeStyle = '#FDBA74'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        for (const a of [-2.6, -2.0, -1.57, -1.14, -0.55]) { ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 8, y + 2 + Math.sin(a) * 8); ctx.lineTo(x + Math.cos(a) * 10, y + 2 + Math.sin(a) * 10); ctx.stroke(); }
        ctx.restore();
        ctx.strokeStyle = '#F472B6'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 8, y + 2.5); ctx.lineTo(x + 8, y + 2.5); ctx.stroke(); // đường chân trời
      } else {
        ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0B1526'; ctx.beginPath(); ctx.arc(x + 3, y - 2, 5.5, 0, Math.PI * 2); ctx.fill(); // trăng khuyết
        ctx.fillStyle = '#7DD3FC'; ctx.fillRect(x + 5, y + 4, 1.5, 1.5); ctx.fillRect(x - 7, y - 6, 1.2, 1.2);
      }
      ctx.restore();
    },

    _minimap(ctx, o) {
      const mm = o.minimap;
      const bw = L.mini.w, bh = L.mini.h;
      const bx = W() - L.mini.right - bw, by = L.mini.top;
      // Khung kim loại xanh đêm bo góc + dấu chấm la bàn
      ctx.save();
      const fr = (xx, yy, ww, hh, rr) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(xx, yy, ww, hh, rr) : ctx.rect(xx, yy, ww, hh); };
      fr(bx - 6, by - 6, bw + 12, bh + 12, 7);
      const mg = ctx.createLinearGradient(bx, by - 6, bx + bw, by + bh + 6);
      mg.addColorStop(0, '#5B83B0'); mg.addColorStop(0.35, '#1E3A5F'); mg.addColorStop(1, '#0B1526');
      ctx.fillStyle = mg; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      fr(bx - 1.5, by - 1.5, bw + 3, bh + 3, 3);
      ctx.fillStyle = '#040A16'; ctx.fill();
      ctx.strokeStyle = 'rgba(56,189,248,0.75)'; ctx.lineWidth = 1; ctx.stroke();
      // la bàn: N vàng, E/S/W xanh
      const dots = [[bx + bw / 2, by - 4, '#FBBF24', 2.6], [bx + bw + 4, by + bh / 2, '#7DD3FC', 1.8], [bx + bw / 2, by + bh + 4, '#7DD3FC', 1.8], [bx - 4, by + bh / 2, '#7DD3FC', 1.8]];
      for (const [dx, dy, c, rr] of dots) circle(ctx, dx, dy, rr, c, INK, 1);
      ctx.restore();
      if (o.dayPhase) this._dayIcon(ctx, bx - 22, by + 14, o.dayPhase); // Bước 24: thời điểm trong ngày (chỉ Làng)
      if (o.location) {
        let loc = noEmoji(o.location);
        ctx.font = `bold 11px ${FONT}`;
        const maxW = bw + 12 - 16; // không tràn sang cột nút bên phải
        if (ctx.measureText(loc).width > maxW) { while (loc.length > 4 && ctx.measureText(loc + '…').width > maxW) loc = loc.slice(0, -1); loc += '…'; }
        o = { ...o, location: loc };
        const lw2 = Math.min(bw + 12, ctx.measureText(loc).width + 18);
        azurePanel(ctx, bx + bw / 2 - lw2 / 2, by + bh + 9, lw2, 18, { cut: 4, gold: false, glass: false, border: 'rgba(56,189,248,0.55)' });
        text(ctx, o.location, bx + bw / 2, by + bh + 18.5, { size: 11, bold: true, align: 'center', color: '#E0F2FE', shadow: false });
      }
      if (!mm || !mm.map || !mm.map.mini) return;
      const map = mm.map;
      const k = Math.min(bw / map.w, bh / map.h) * (mm.zoom || 1);
      const viewW = bw / k, viewH = bh / k;
      const ptx = mm.player.x / 16, pty = mm.player.y / 16;
      let sx = T.Utils.clamp(ptx - viewW / 2, 0, Math.max(0, map.w - viewW));
      let sy = T.Utils.clamp(pty - viewH / 2, 0, Math.max(0, map.h - viewH));
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, bw, bh);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      const offX = bx + Math.max(0, (bw - map.w * k) / 2), offY = by + Math.max(0, (bh - map.h * k) / 2);
      ctx.drawImage(map.mini, sx, sy, Math.min(viewW, map.w), Math.min(viewH, map.h), offX, offY, Math.min(viewW, map.w) * k, Math.min(viewH, map.h) * k);
      const toMini = (tx, ty) => ({ x: offX + (tx - sx) * k, y: offY + (ty - sy) * k });
      for (const m of mm.markers || []) {
        if (m.needSeen && !map.isSeen(Math.floor(m.tx), Math.floor(m.ty))) continue;
        const q = toMini(m.tx, m.ty);
        circle(ctx, q.x, q.y, m.r || 3, m.color, INK, 1);
      }
      if (mm.portal && mm.portalKnown) {
        const q = toMini(mm.portal.tx + 0.5, mm.portal.ty + 0.5);
        const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 200);
        ctx.globalAlpha = pulse;
        circle(ctx, q.x, q.y, 6, 'rgba(255,220,90,0.35)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(q.x, q.y - 5); ctx.lineTo(q.x + 4, q.y); ctx.lineTo(q.x, q.y + 5); ctx.lineTo(q.x - 4, q.y); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
      }
      const me = toMini(ptx, pty);
      circle(ctx, me.x, me.y, 3.5, '#38BDF8', '#F0F9FF', 1.5);
      ctx.restore();
      // vệt kính
      const gl = ctx.createLinearGradient(bx, by, bx, by + bh * 0.4);
      gl.addColorStop(0, 'rgba(186,230,253,0.12)'); gl.addColorStop(1, 'rgba(186,230,253,0)');
      ctx.fillStyle = gl; ctx.fillRect(bx, by, bw, bh * 0.4);
    },

    _topButtons(ctx, o) {
      const I = T.Input;
      const G = T.GameState.data;
      const x = W() - 56, s = 46;
      const muted = T.Audio && T.Audio.settings.muted;
      const btns = [
        { action: 'equip', icon: 'shield', label: 'Trang bị', dot: G.ui.newEquip, y: 10 },
        { action: 'inventory', icon: 'bag', label: 'Túi đồ', dot: G.ui.newItems, y: 62 },
        { action: 'cancel', icon: 'gear', label: 'Menu', y: 114, small: true },
        { action: 'audio', icon: muted ? 'speaker_off' : 'speaker', label: 'Âm thanh', y: 152, small: true }, // Bước 9
      ];
      for (const b of btns) {
        if ((b.action === 'equip' || b.action === 'inventory') && !allow('bag')) continue; // Bước 11
        const h = b.small ? 34 : s;
        const down = I.isDown(b.action);
        if (b.action === 'inventory') tutGlow(ctx, 'bag', x + s / 2, b.y + h / 2, s / 2);
        azurePanel(ctx, x, b.y, s, h, { cut: 6, top: down ? 'rgba(2,132,199,0.55)' : 'rgba(18,35,61,0.92)', bottom: 'rgba(11,21,38,0.94)' });
        if (!b.small) {
          ICON().draw(ctx, b.icon, x + s / 2, b.y + 17, 24);
          text(ctx, b.label, x + s / 2, b.y + 37, { size: 9, bold: true, align: 'center', color: '#E0F2FE' });
        } else {
          ICON().draw(ctx, b.icon, x + s / 2, b.y + 13, 17);
          text(ctx, b.label, x + s / 2, b.y + 28, { size: 8, bold: true, align: 'center', color: '#BAE6FD' });
        }
        if (b.dot) redDot(ctx, x + s - 2, b.y + 2);
        if (o.active !== false) I.addButton({ action: b.action, x, y: b.y, w: s, h });
      }
      // Nút thêm dưới minimap (Nhật Ký Cốt Truyện, Thức Tỉnh…) — khung Tempest Azure vát góc
      const EXTRA_ICON = { journal: 'scroll', prestige: 'star' };
      (allow('hub') ? o.extraButtons || [] : []).forEach((b, i) => {
        const bw = L.mini.w + 12, bx = W() - L.mini.right - L.mini.w - 6, by = L.mini.top + L.mini.h + 34 + i * 36;
        const down = I.isDown(b.action);
        azurePanel(ctx, bx, by, bw, 30, { cut: 7, top: down ? 'rgba(2,132,199,0.5)' : '#0F1E36', bottom: '#0B1526' });
        const ic = EXTRA_ICON[b.action] || 'rune';
        ICON().draw(ctx, ic, bx + 18, by + 15, 18);
        text(ctx, noEmoji(b.label), bx + 32, by + 15.5, { size: 12, bold: true, color: '#F1F5F9' });
        if (b.dot) redDot(ctx, bx + bw - 3, by + 3);
        if (o.active !== false) I.addButton({ action: b.action, x: bx, y: by, w: bw, h: 30 });
      });
    },

    // ===================== CẠNH DƯỚI: EXP =====================
    _expBar(ctx) {
      const G = T.GameState;
      const p = G.data.player;
      const need = G.expToNext();
      const h = 6, y = H() - h;
      ctx.fillStyle = 'rgba(5,11,24,0.85)';
      ctx.fillRect(0, y - 1, W(), h + 1);
      const g = ctx.createLinearGradient(0, 0, W(), 0);
      g.addColorStop(0, '#0284C7'); g.addColorStop(1, '#7DD3FC');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, Math.round(W() * T.Utils.clamp(p.exp / need, 0, 1)), h);
      ctx.fillStyle = 'rgba(11,21,38,0.85)';
      for (let i = 1; i < 10; i++) ctx.fillRect(Math.round((W() * i) / 10) - 1, y, 2, h);
      ctx.fillStyle = 'rgba(56,189,248,0.6)'; ctx.fillRect(0, y - 1, W(), 1);
      text(ctx, `EXP ${p.exp} / ${need}`, W() / 2, y - 8, { size: 10, bold: true, align: 'center', color: '#BAE6FD', outline: true });
    },

    // ===================== DƯỚI-TRÁI: JOYSTICK =====================
    _joystick(ctx) {
      const I = T.Input;
      const J = L.joy;
      I.setJoystick(J);
      const active = I.joy.active;
      ctx.save();
      if (J.floating && !active) ctx.globalAlpha *= 0.55; // Bước 18: joystick nổi — đang chờ chạm thì mờ ở vị trí gợi ý
      // Đế: 2 lớp viền ánh lam mờ + nền kính tối
      const bg = ctx.createRadialGradient(J.cx, J.cy, J.radius * 0.2, J.cx, J.cy, J.radius);
      bg.addColorStop(0, 'rgba(11,21,38,0.15)'); bg.addColorStop(1, 'rgba(11,21,38,0.5)');
      circle(ctx, J.cx, J.cy, J.radius, bg);
      ctx.globalAlpha *= active ? 1 : 0.75;
      circle(ctx, J.cx, J.cy, J.radius, null, 'rgba(56,189,248,0.55)', 2);
      circle(ctx, J.cx, J.cy, J.radius - 6, null, 'rgba(56,189,248,0.22)', 1);
      circle(ctx, J.cx, J.cy, J.radius * 0.5, null, 'rgba(125,211,252,0.12)', 1);
      // 4 mũi tên hướng nhỏ
      ctx.fillStyle = 'rgba(125,211,252,0.75)';
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 - Math.PI / 2;
        ctx.save();
        ctx.translate(J.cx + Math.cos(a) * (J.radius - 13), J.cy + Math.sin(a) * (J.radius - 13));
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(5, 2); ctx.lineTo(-5, 2); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      // Núm: giọt Slime xanh ngọc 3D (co giãn nhẹ theo hướng kéo)
      const kx = J.cx + I.joy.kx, ky = J.cy + I.joy.ky;
      const R = Math.round(22 * J.radius / 58);
      const dist = Math.hypot(I.joy.kx, I.joy.ky), ang = Math.atan2(I.joy.ky, I.joy.kx);
      const stretch = Math.min(0.14, dist / J.radius * 0.14);
      ctx.save();
      ctx.globalAlpha *= active ? 1 : 0.85;
      circle(ctx, kx, ky + R * 0.75, R * 0.8, 'rgba(2,6,18,0.35)'); // bóng
      ctx.translate(kx, ky);
      ctx.rotate(ang);
      ctx.scale(1 + stretch, 1 - stretch * 0.7);
      ctx.rotate(-ang);
      // thân giọt: đáy phẳng nhẹ, đỉnh hơi nhọn
      ctx.beginPath();
      ctx.moveTo(0, -R * 1.05);
      ctx.bezierCurveTo(R * 0.55, -R * 0.75, R * 1.05, -R * 0.1, R * 1.0, R * 0.32);
      ctx.bezierCurveTo(R * 0.95, R * 0.82, R * 0.5, R * 0.95, 0, R * 0.95);
      ctx.bezierCurveTo(-R * 0.5, R * 0.95, -R * 0.95, R * 0.82, -R * 1.0, R * 0.32);
      ctx.bezierCurveTo(-R * 1.05, -R * 0.1, -R * 0.55, -R * 0.75, 0, -R * 1.05);
      ctx.closePath();
      const sg = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * 1.1);
      sg.addColorStop(0, '#CCFBF1'); sg.addColorStop(0.35, '#2DD4BF'); sg.addColorStop(0.8, '#0D9488'); sg.addColorStop(1, '#115E59');
      ctx.fillStyle = sg; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      // ánh bóng trắng
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(-R * 0.38, -R * 0.42, R * 0.26, R * 0.15, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(-R * 0.08, -R * 0.66, R * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(204,251,241,0.35)';
      ctx.beginPath(); ctx.ellipse(R * 0.2, R * 0.55, R * 0.45, R * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    },

    // ===================== DƯỚI-PHẢI: CỤM NÚT HÌNH QUẠT =====================
    _cluster(ctx, o) {
      const I = T.Input;
      const G = T.GameState;
      const showKeys = !I.usingTouch();
      const c = o.combat;
      const IC = ICON();
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 180);

      // --- Nút Đánh / [!] Tương tác: vòng kim loại bạc–vàng kim 4 khía, nhấn lún scale(0.92) ---
      const A = L.atk;
      const inter = allow('interact') ? o.interact : null;
      // Bước 11: chưa mở nút Đánh và không có gì để tương tác → nút khoá mờ (Bước 2: hiện sẵn kiểu THÔN PHỆ mờ)
      if (!inter && !allow('attack')) {
        const devourMode = allow('interact');
        tutGlow(ctx, 'interact', A.x, A.y, A.r);
        ctx.save();
        ctx.globalAlpha *= devourMode ? 0.55 : 0.22;
        metalRing(ctx, A.x, A.y, A.r, { kind: devourMode ? 'violet' : 'royal', notches: true, t: 7 });
        IC.draw(ctx, devourMode ? 'vortex' : 'lock', A.x, A.y - (devourMode ? 5 : 0), Math.round((devourMode ? 46 : 34) * A.r / 48));
        if (devourMode) text(ctx, 'THÔN PHỆ', A.x, A.y + 26, { size: 11, bold: true, align: 'center', color: '#FDE68A', outline: true });
        ctx.restore();
      } else this._attackBtn(ctx, o, inter, A, pulse, showKeys);
      this._restOfCluster(ctx, o, pulse, showKeys);
    },

    _attackBtn(ctx, o, inter, A, pulse, showKeys) {
      const I = T.Input;
      const IC = ICON();
      tutGlow(ctx, inter ? 'interact' : 'attack', A.x, A.y, A.r);
      I.addButton({ action: inter ? 'interact' : 'attack', x: A.x, y: A.y, r: A.r, hold: !inter });
      const pressed = I.isDown(inter ? 'interact' : 'attack');
      ctx.save();
      if (pressed) { ctx.translate(A.x, A.y); ctx.scale(0.92, 0.92); ctx.translate(-A.x, -A.y); }
      if (inter && inter.type === 'devour') {
        ctx.save(); ctx.globalAlpha *= 0.35 + pulse * 0.35;
        circle(ctx, A.x, A.y, A.r + 7 + pulse * 4, 'rgba(192,132,252,0.55)');
        ctx.restore();
        metalRing(ctx, A.x, A.y, A.r, { kind: 'violet', notches: true, t: 7 });
        IC.draw(ctx, 'vortex', A.x, A.y - 5, Math.round(50 * A.r / 48), { glow: '#C084FC', glowBlur: 14 });
        text(ctx, 'THÔN PHỆ', A.x, A.y + 26, { size: 11, bold: true, align: 'center', color: '#FDE68A', outline: true });
      } else if (inter) {
        ctx.save(); ctx.globalAlpha *= 0.3 + pulse * 0.35; ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = 18;
        circle(ctx, A.x, A.y, A.r + 5 + pulse * 3, 'rgba(251,191,36,0.45)');
        ctx.restore();
        metalRing(ctx, A.x, A.y, A.r, { kind: 'gold', notches: true, t: 7 });
        IC.draw(ctx, 'exclaim', A.x, A.y, Math.round(52 * A.r / 48), { glow: 'rgba(251,191,36,0.9)', glowBlur: 12 });
      } else {
        metalRing(ctx, A.x, A.y, A.r, { kind: 'royal', notches: true, t: 7 });
        IC.draw(ctx, 'sword', A.x, A.y, Math.round(56 * A.r / 48), { glow: '#38BDF8', glowBlur: pressed ? 18 : 12 });
      }
      ctx.restore();
      if (showKeys) keyHint(ctx, inter ? 'E' : 'J', A.x + A.r - 8, A.y + A.r - 8);
    },

    _restOfCluster(ctx, o, pulse, showKeys) {
      const I = T.Input;
      const G = T.GameState;
      const c = o.combat;
      const IC = ICON();
      const A = L.atk;
      // --- 4 ô kỹ năng vòng cung: vòng kim loại xanh chàm #1E3A5F ánh lam #38BDF8 ---
      const hb = G.data.skills.hotbar;
      const keys = ['K', 'L', 'U', 'I'];
      if (allow('skills')) L.skillAngles.forEach((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const x = A.x + Math.cos(a) * L.skillR, y = A.y + Math.sin(a) * L.skillR;
        const id = hb[i];
        const s = id && T.DataTables.skill(id);
        const r = L.skill;
        if (!s) {
          metalRing(ctx, x, y, r, { kind: 'azure', pattern: true, dim: true, face: ['#0B1A2E', '#050B16'] });
          if (showKeys) keyHint(ctx, keys[i], x - r + 5, y - r + 6);
          return;
        }
        const usable = c && c.canCast(id);
        const down = I.isDown(`skill${i + 1}`);
        I.addButton({ action: `skill${i + 1}`, x, y, r, disabled: !o.allowSkills });
        ctx.save();
        if (down) { ctx.translate(x, y); ctx.scale(0.92, 0.92); ctx.translate(-x, -y); }
        const tint = s.color || '#38BDF8';
        const fr = metalRing(ctx, x, y, r, { kind: 'azure', face: [IC.shade(tint, -0.55), '#050B16'] });
        const ic = IC.forSkill({ ...s, id });
        IC.draw(ctx, ic.name, x, y - 1, Math.round(28 * r / 27), { tint: ic.tint, alpha: usable ? 1 : 0.4, glow: usable ? tint : null, glowBlur: 6 });
        const cd = c ? c.cooldownOf(id) : { left: 0, total: 1 };
        if (cd.left > 0) {
          cooldownSweep(ctx, x, y, fr, cd.left, cd.total);
          text(ctx, `${Math.ceil(cd.left)}`, x, y, { size: Math.round(16 * r / 27), bold: true, align: 'center', color: '#F0F9FF', outline: true });
        }
        ctx.restore();
        // Chi phí MP (huy hiệu dưới) + phím
        const enough = G.data.player.mp >= (s.mpCost || 0);
        text(ctx, `${s.mpCost || 0}`, x, y + r - 2, { size: 9, bold: true, align: 'center', color: enough ? '#7DD3FC' : '#FB7185', outline: true });
        if (showKeys) keyHint(ctx, keys[i], x - r + 5, y - r + 6);
      });

      // --- Nút Đổi Dạng / Đổi bộ vũ khí ---
      const F = L.form;
      if (allow('form')) {
      I.addButton({ action: 'form', x: F.x, y: F.y, r: F.r });
      ctx.save();
      if (I.isDown('form')) { ctx.translate(F.x, F.y); ctx.scale(0.92, 0.92); ctx.translate(-F.x, -F.y); }
      metalRing(ctx, F.x, F.y, F.r, { kind: 'azure' });
      IC.draw(ctx, 'swap', F.x, F.y, Math.round(26 * F.r / 23));
      ctx.restore();
      text(ctx, G.canUseHumanForm() ? 'Đổi dạng' : 'Đổi vũ khí', F.x, F.y + F.r + 9, { size: 9, bold: true, align: 'center', color: '#E0F2FE', outline: true });
      if (showKeys) keyHint(ctx, 'Q', F.x + F.r - 4, F.y - F.r + 4);
      }

      // --- Nút Slime Dash ---
      if (o.ctrl && allow('dash')) {
        const D = L.dash;
        tutGlow(ctx, 'dash', D.x, D.y, D.r);
        const dc = o.ctrl.dashCooldown();
        I.addButton({ action: 'dash', x: D.x, y: D.y, r: D.r });
        ctx.save();
        if (I.isDown('dash')) { ctx.translate(D.x, D.y); ctx.scale(0.92, 0.92); ctx.translate(-D.x, -D.y); }
        const fr = metalRing(ctx, D.x, D.y, D.r, { kind: 'azure' });
        IC.draw(ctx, 'dash', D.x, D.y - 3, Math.round(24 * D.r / 24), { alpha: dc.left > 0 ? 0.45 : 1 });
        text(ctx, 'Dash', D.x, D.y + 12, { size: 8, bold: true, align: 'center', color: '#E0F2FE', outline: true });
        if (dc.left > 0) {
          cooldownSweep(ctx, D.x, D.y, fr, dc.left, dc.total);
          text(ctx, dc.left.toFixed(1), D.x, D.y, { size: 12, bold: true, align: 'center', outline: true });
        }
        ctx.restore();
        if (showKeys) keyHint(ctx, 'Space', D.x, D.y - D.r - 7);
      }

      // --- Nút Hợp Kích (vòng Nộ) ---
      if (c && o.companions && o.companions.length && allow('unison')) {
        const U = L.unison;
        const full = c.rage >= 100;
        I.addButton({ action: 'unison', x: U.x, y: U.y, r: U.r });
        if (full) { ctx.save(); ctx.globalAlpha *= 0.3 + pulse * 0.4; circle(ctx, U.x, U.y, U.r + 5 + pulse * 4, 'rgba(251,191,36,0.6)'); ctx.restore(); }
        const fr = metalRing(ctx, U.x, U.y, U.r, { kind: full ? 'gold' : 'azure' });
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(2,6,23,0.7)';
        ctx.beginPath(); ctx.arc(U.x, U.y, fr - 3, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = full ? 10 : 4;
        ctx.strokeStyle = full ? '#FDE68A' : '#F59E0B';
        ctx.beginPath(); ctx.arc(U.x, U.y, fr - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (c.rage / 100)); ctx.stroke();
        ctx.restore();
        IC.draw(ctx, 'bolt', U.x, U.y - 1, Math.round(24 * U.r / 26), { glow: full ? '#FBBF24' : null });
        text(ctx, full ? 'HỢP KÍCH!' : `${Math.floor(c.rage)}%`, U.x, U.y + U.r + 9, { size: 10, bold: true, align: 'center', color: full ? '#FDE68A' : '#FCD34D', outline: true });
        if (showKeys) keyHint(ctx, 'R', U.x - U.r + 4, U.y - U.r + 4);
      }

      // --- Nút Bình hồi máu ---
      const P = L.potion;
      if (!allow('potion')) return;
      const cnt = G.countItem('healing_potion');
      tutGlow(ctx, 'potion', P.x, P.y, P.r);
      I.addButton({ action: 'potion', x: P.x, y: P.y, r: P.r, disabled: cnt <= 0 });
      ctx.save();
      if (I.isDown('potion') && cnt > 0) { ctx.translate(P.x, P.y); ctx.scale(0.92, 0.92); ctx.translate(-P.x, -P.y); }
      const pfr = metalRing(ctx, P.x, P.y, P.r, { kind: 'azure', dim: cnt <= 0 });
      IC.draw(ctx, 'potion', P.x, P.y - 1, Math.round(28 * P.r / 25), { alpha: cnt > 0 ? 1 : 0.4 });
      if (c && c.potionCd > 0) cooldownSweep(ctx, P.x, P.y, pfr, c.potionCd, 1.5);
      ctx.restore();
      // huy hiệu số lượng
      ctx.save();
      chamferPath(ctx, P.x + P.r - 16, P.y + P.r - 12, 24, 14, 3);
      ctx.fillStyle = 'rgba(11,21,38,0.95)'; ctx.fill();
      ctx.strokeStyle = cnt > 0 ? '#FB7185' : 'rgba(148,163,184,0.6)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      text(ctx, `×${cnt}`, P.x + P.r - 4, P.y + P.r - 4.5, { size: 10, bold: true, align: 'center', color: '#fff', shadow: false });
      if (showKeys) keyHint(ctx, 'H', P.x - P.r + 5, P.y - P.r + 5);
    },
  };

  T.CombatHUD = CombatHUD;
})();

/**
 * HudActions — xử lý chung các action của HUD (bàn phím hoặc nút cảm ứng).
 * Trả về true nếu vừa mở một bảng (scene nên dừng cập nhật frame này).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  T.HudActions = {
    handle(combat) {
      const I = T.Input;
      const G = T.GameState;
      const P = T.Panels;
      // Bước 8.2: màn "Túi" 3 cột (Trang bị + Túi đồ gộp chung)
      if (I.wasPressed('equip')) { T.UI.open(new P.BagPanel(0)); return true; }
      if (I.wasPressed('inventory')) { T.UI.open(new P.BagPanel(G.data.ui.newItems && !G.data.ui.newEquip ? 1 : 0)); return true; }
      if (I.wasPressed('objtoggle')) T.CombatHUD.toggleObjectives();
      if (I.wasPressed('journal')) { T.UI.open(new P.JournalPanel()); return true; }
      if (I.wasPressed('audio') && P.AudioSettingsPanel) { T.UI.open(new P.AudioSettingsPanel()); return true; } // Bước 9
      if (I.wasPressed('prestige') && P.PrestigePanel) { T.UI.open(new P.PrestigePanel()); return true; }
      if (combat) {
        if (I.wasPressed('unison') && combat.unison) combat.unison();
        if (I.wasPressed('potion')) combat.usePotion();
        for (let i = 0; i < 4; i++) if (I.wasPressed(`skill${i + 1}`)) combat.castSkill(i);
      }
      if (I.wasPressed('form')) {
        if (G.canUseHumanForm() || G.data.player.form === 'human') {
          const f = G.toggleForm();
          T.toast(f === 'human' ? '⟳ Dạng Người' : '⟳ Dạng Slime');
        } else if ((this._sw = G.swapWeaponSet()) === null) {
          // Bước 13: vũ khí phụ không hợp nhánh — đã báo lý do
        } else if (this._sw) {
          const w = G.weaponBase();
          T.toast(`⟳ Đổi bộ vũ khí: ${w ? w.name : 'Tay không'}${G.data.player.form === 'slime' ? ' (hiện ở dạng Người)' : ''}`);
        } else {
          T.toast('Chưa mở khoá dạng Người & chưa có vũ khí phụ (Trang bị → Vũ khí phụ).');
        }
      }
      return false;
    },
  };
})();
