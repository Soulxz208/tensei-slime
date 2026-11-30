/**
 * PrestigePanel.js — Bảng "Định Hướng Tiến Hoá — Đại Hiền Giả" (Bước 7 · đổi tên Bước 13 · thiết kế lại Bước 14)
 * ---------------------------------------------------------------------------------------------------------
 * Mở bằng phím P / nút "Tiến Hoá" (icon ngôi sao) ở Làng & phụ bản (T.HudActions 'prestige').
 *
 * Bố cục (theme Tempest Azure × Raphael):
 *   Nền: vòng tròn ma trận phép thuật + lưới lục giác mờ, xoay rất chậm.
 *   Cột TRÁI (60%) — Sơ Đồ Tiến Hoá:
 *     hàng trên  3 thẻ Định Hướng Gốc (thẻ đứng vát chéo 45°, huy hiệu phát sáng, 2 thanh chỉ số mini, icon vũ khí)
 *     hàng dưới  6 lá bài Tiến Hoá Hợp Thành (màu riêng từng nhánh) — nhánh hợp với định hướng đang chọn sáng rực
 *                + tia năng lượng nối từ thẻ gốc; nhánh chưa đủ điều kiện / khoá Chương 5 phủ kính mờ + ổ khoá vàng
 *   Cột PHẢI (40%) — Khung Xem Trước: Rimuru cầm vũ khí đại diện + hào quang màu nhánh, hộp mô tả ngắn
 *     (1 câu cốt lõi + kỹ năng đặc trưng + huy hiệu vũ khí) và nút lớn [Kích Hoạt Tiến Hoá] ở đáy.
 *   Kích hoạt: lóe vòng sáng Ma Tố xanh–vàng + "Ting!" (great_sage_ping) rồi đóng bảng.
 *
 * Luồng giữ nguyên: Bước 1 chọn Định Hướng Gốc (sau ải 1-0) → Bước 2 (Lv ≥ 10) chọn nhánh Tiến Hoá
 * (= ghép nhánh thứ 2 tương ứng) → Chân Ma Vương (Chương 5) · Đặt lại tốn Vàng.
 * Điều khiển: ←→↑↓ chọn · Enter kích hoạt · Esc / ✕ đóng · chuột / cảm ứng.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const FONT = '"Segoe UI", Tahoma, sans-serif';
  const INK = '#0B1526';

  // Khung bảng & 2 cột (toạ độ logic 960×540)
  const X = 40, Y = 16, W = 880, H = 508;
  const LEFT = { x: 56, y: 70, w: 528, h: 438 };
  const RIGHT = { x: 600, y: 70, w: 304, h: 438 };

  // Màu chủ đạo từng nhánh Tiến Hoá (lá bài): [màu chính, màu nền tối]
  const BRANCH = {
    black_flame_swordsman: ['#EF4444', '#1F0707'],
    soul_reaper: ['#A855F7', '#1A0B2E'],
    elemental_sage: ['#2DD4BF', '#052A2A'],
    labyrinth_lord: ['#D97706', '#2A1704'],
    shadow_butterfly: ['#6366F1', '#0D0F33'],
    true_demon_lord: ['#FBBF24', '#2A1F04'],
  };
  // 2 thanh chỉ số mini của 3 Định Hướng Gốc: [nhãn, khoá stats/mods, mức đầy (giá trị = 100%)]
  const BARS = {
    swordsman: [['ATK', 'stats.atk', 5], ['DEF', 'stats.def', 4]],
    mage: [['MP', 'stats.mpMax', 36], ['Kỹ năng', 'stats.skillPower', 0.2]],
    devourer: [['HP', 'stats.hpMax', 24], ['Hút máu', 'mods.lifesteal', 0.05]],
  };
  const WEAPON_ICON = { sword: 'sword', staff: 'staff', heavy: 'hammer', dagger: 'dagger', potion: 'potion' };
  // Vũ khí đại diện để Rimuru "cầm thử" trong khung xem trước
  const WEAPON_SPRITE = { sword: 'rimuru_tempest_katana', staff: 'shuna_miko_staff', heavy: 'shion_gorikimaru', dagger: 'souei_shadow_ninjato', '*': 'benimaru_guren_odachi' };

  // ---------------- tiện ích vẽ ----------------
  function chamfer(ctx, x, y, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
  }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function txt(ctx, s, x, y, { size = 12, bold = false, color = '#F1F5F9', align = 'left', outline = false, maxW } = {}) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    let t = String(s);
    if (maxW) {
      let fs = size;
      while (fs > 9 && ctx.measureText(t).width > maxW) { fs--; ctx.font = `${bold ? 'bold ' : ''}${fs}px ${FONT}`; }
      while (t.length > 3 && ctx.measureText(t).width > maxW) t = t.slice(0, -2) + '…';
    }
    if (outline) { ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeText(t, x, y); }
    ctx.fillStyle = color;
    ctx.fillText(t, x, y);
  }
  function wrapLines(ctx, s, maxW, maxLines) {
    const words = String(s || '').split(' '), lines = [];
    let cur = '';
    for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      let l = lines[maxLines - 1];
      while (l.length > 2 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1);
      lines[maxLines - 1] = l + '…';
    }
    return lines;
  }
  const firstSentence = (s) => { const m = String(s || '').match(/^[^.!?]+[.!?]?/); return m ? m[0].trim() : s; };
  const getPath = (o, path) => path.split('.').reduce((a, k) => (a ? a[k] : undefined), o);

  // Hoạ tiết nền vẽ sẵn: lưới lục giác + vòng ma trận
  let _hex = null, _circle = null;
  function hexTile() {
    if (_hex) return _hex;
    const c = document.createElement('canvas'); c.width = 36; c.height = 42;
    const g = c.getContext('2d');
    g.strokeStyle = 'rgba(56,189,248,0.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(18, 0); g.lineTo(36, 10.5); g.lineTo(36, 31.5); g.lineTo(18, 42); g.lineTo(0, 31.5); g.lineTo(0, 10.5); g.closePath(); g.stroke();
    return (_hex = c);
  }
  function magicCircle() {
    if (_circle) return _circle;
    const S = 520, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), m = S / 2;
    g.translate(m, m);
    g.strokeStyle = 'rgba(56,189,248,0.9)';
    for (const [r, lw] of [[250, 2], [236, 1], [180, 1.5], [168, 1], [96, 1.5]]) { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    g.lineWidth = 1.5; // ngôi sao lục giác (2 tam giác)
    for (const off of [0, Math.PI / 3]) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) { const a = off + (i * 2 * Math.PI) / 3 - Math.PI / 2; const x = Math.cos(a) * 236, y = Math.sin(a) * 236; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    }
    g.fillStyle = 'rgba(125,211,252,0.95)'; // vạch rune
    for (let i = 0; i < 48; i++) {
      g.save(); g.rotate((i / 48) * Math.PI * 2);
      g.fillRect(-1, -248, 2, i % 4 === 0 ? 10 : 5);
      if (i % 6 === 0) { g.fillRect(-6, -206, 12, 2); g.fillRect(-1, -212, 2, 12); }
      g.restore();
    }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 168, Math.sin(a) * 168, 14, 0, Math.PI * 2); g.stroke(); }
    return (_circle = c);
  }

  class PrestigePanel {
    constructor() {
      this.sel = 0; // bước 1: thẻ gốc 0..2 · sau đó: lá bài nhánh 0..5
      this.r = { bases: [], branches: [], act: null, respec: null };
      this.confirmRespec = false;
      this.fx = null; // hiệu ứng kích hoạt { t, col }
      this.t0 = performance.now();
    }
    _P() { return T.Prestige; }
    _mode() {
      const s = this._P().state();
      if (!s.base) return 'base';
      if (!s.awakening) return 'track';
      return 'done';
    }
    _bases() { return Object.keys(this._P().cfg().bases); }
    _branches() { return Object.keys(this._P().cfg().awakenings); }
    /** Định hướng gốc đang xem: bước 1 = thẻ đang chọn, sau đó = định hướng đã chọn. */
    _baseId() { return this._mode() === 'base' ? this._bases()[this.sel] : this._P().state().base; }
    /** Nhánh thứ 2 cần ghép để ra nhánh Tiến Hoá `id` từ định hướng `base` (null nếu không ghép được). */
    _trackFor(id, base) {
      const a = this._P().cfg().awakenings[id];
      if (!a || !base) return null;
      const [x, y] = a.pair;
      if (x === '*') return y;
      if (x === base && y !== base) return y;
      if (y === base && x !== base) return x;
      return null;
    }
    /** Trạng thái lá bài: { track, ok (ghép được ngay), locked (Chương 5), mine (đang dùng) } */
    _branchState(id) {
      const P = this._P(), s = P.state();
      const track = this._trackFor(id, this._baseId());
      const locked = !!(track && P.trackLocked(track));
      return { track, ok: !!track && !locked, locked, mine: s.awakening === id };
    }
    /** Đang xem trước: { kind: 'base'|'branch', id, def } */
    _focus() {
      const P = this._P();
      if (this._mode() === 'base') { const id = this._bases()[this.sel]; return { kind: 'base', id, def: P.cfg().bases[id] }; }
      const id = this._branches()[this.sel];
      return { kind: 'branch', id, def: P.cfg().awakenings[id] };
    }
    /** Nút chính: { label, disabled, why, run } */
    _action() {
      const P = this._P(), G = T.GameState, m = this._mode(), f = this._focus();
      const label = 'Kích Hoạt Tiến Hoá';
      if (m === 'base') {
        if (!P.canChooseBase()) return { label, disabled: true, why: 'Hoàn thành ải 1-0 để chọn Định Hướng' };
        return { label, run: () => P.chooseBase(f.id) };
      }
      const st = this._branchState(f.id);
      if (m === 'done') {
        if (P.canAscend() && f.id === 'true_demon_lord') return { label: 'Thức Tỉnh Chân Ma Vương', run: () => P.ascend() };
        if (st.mine) return { label: 'Đang Kích Hoạt', disabled: true, why: P.canAscend() ? 'Chọn lá bài Chân Ma Vương để thức tỉnh' : 'Đặt lại để chọn nhánh khác' };
        return { label, disabled: true, why: 'Đã Tiến Hoá — Đặt lại để đổi nhánh' };
      }
      if (st.locked) return { label, disabled: true, why: 'Mở khoá ở Chương 5 (Harvest Festival)' };
      if (!st.ok) return { label, disabled: true, why: `Không ghép được với ${P.baseDef().name}` };
      if (!P.canAwaken()) return { label, disabled: true, why: `Cần Lv ${P.unlockLevel()} (hiện Lv ${G.data.player.level})` };
      return { label, run: () => P.awaken(st.track) };
    }
    _activate() {
      if (this.fx) return;
      const a = this._action();
      if (a.disabled) { if (a.why) T.toast(a.why, 2200); return; }
      const f = this._focus();
      const col = f.kind === 'branch' ? (BRANCH[f.id] || ['#38BDF8'])[0] : f.def.color || '#38BDF8';
      this._fxFocus = f; // giữ khung xem trước của nhánh vừa kích hoạt trong lúc lóe sáng
      a.run();
      if (T.Audio) T.Audio.sfx('great_sage_ping', { gap: 0 });
      this.fx = { t: 0, col };
    }
    onCancel() { return !!this.fx; } // đang lóe sáng → Esc chưa đóng

    update(dt, I) {
      if (this.fx) {
        this.fx.t += dt;
        if (this.fx.t >= 1.0) { this.fx = null; T.UI.close(); }
        return;
      }
      const m = this._mode();
      if (m !== this._lastMode) { // đổi bước → con trỏ tới lựa chọn hợp lệ đầu tiên
        this._lastMode = m;
        if (m === 'base') this.sel = 0;
        else {
          const br = this._branches();
          const mine = br.indexOf(this._P().state().awakening);
          const ok = br.findIndex((id) => this._branchState(id).ok);
          this.sel = mine >= 0 ? mine : Math.max(0, ok);
        }
      }
      const n = m === 'base' ? 3 : 6;
      if (I.wasPressed('left')) this.sel = (this.sel - 1 + n) % n;
      if (I.wasPressed('right')) this.sel = (this.sel + 1) % n;
      if (m !== 'base' && (I.wasPressed('up') || I.wasPressed('down'))) this.sel = (this.sel + 3) % n;
      if (I.wasPressed('Enter') || I.wasPressed('Space')) this._activate();
      const ms = I.mouse;
      if (!ms.clicked) return;
      const hit = T.Panels.ui.hit;
      if (hit(this.r.act, ms)) { this._activate(); return; }
      if (hit(this.r.respec, ms)) {
        const P = this._P();
        if (T.GameState.data.player.gold < P.respecCost()) { T.toast(`Cần ${P.respecCost()} Vàng để Đặt lại.`); return; }
        if (this.confirmRespec) { P.respec(); this.confirmRespec = false; this._lastMode = null; } else this.confirmRespec = true;
        return;
      }
      if (m === 'base') this.r.bases.forEach((r, i) => { if (hit(r, ms)) { this.sel = i; this.confirmRespec = false; } });
      else this.r.branches.forEach((r, i) => { if (hit(r, ms)) { this.sel = i; this.confirmRespec = false; } });
    }

    // =====================================================================
    //  VẼ
    // =====================================================================
    render(ctx) {
      const P = this._P(), m = this._mode();
      const t = (performance.now() - this.t0) / 1000;
      T.Panels.ui.frame(ctx, X, Y, W, H, 'Định Hướng Tiến Hoá — Đại Hiền Giả');
      this._background(ctx, t);
      const head = m === 'base'
        ? (P.canChooseBase() ? '《Đề xuất》 Bước 1/2 — Chọn 1 Định Hướng Gốc' : 'Hoàn thành ải 1-0 để chọn Định Hướng Tiến Hoá')
        : m === 'track' ? `《Đề xuất》 Bước 2/2 — Chọn nhánh Tiến Hoá hợp với ${P.baseDef().name}`
          : `Đã Tiến Hoá: ${P.label()}`;
      txt(ctx, head, LEFT.x + 4, Y + 46, { size: 12, bold: true, color: '#FDE68A', maxW: LEFT.w });
      this._baseRow(ctx, t);
      this._layoutBranches();
      this._beams(ctx, t); // tia năng lượng nằm SAU lá bài → không đè chữ
      this._branchRows(ctx, t);
      this._preview(ctx, t);
      if (this.fx) this._flash(ctx);
    }

    _background(ctx, t) {
      ctx.save();
      chamfer(ctx, X + 6, Y + 40, W - 12, H - 46, 10);
      ctx.clip();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = ctx.createPattern(hexTile(), 'repeat');
      ctx.fillRect(X, Y, W, H);
      const mc = magicCircle();
      for (const [cx, cy, sz, sp, al] of [[LEFT.x + LEFT.w / 2, Y + 300, 520, 0.05, 0.07], [RIGHT.x + RIGHT.w / 2, RIGHT.y + 112, 260, -0.12, 0.12]]) {
        ctx.save();
        ctx.globalAlpha = al;
        ctx.translate(cx, cy);
        ctx.rotate(t * sp); // xoay rất chậm
        ctx.drawImage(mc, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
      ctx.restore();
    }

    // ---------- Hàng trên: 3 thẻ Định Hướng Gốc ----------
    _baseRow(ctx, t) {
      const P = this._P(), m = this._mode(), cfg = P.cfg();
      const cw = 168, ch = 184, gap = (LEFT.w - cw * 3) / 2, y = LEFT.y;
      const curBase = this._baseId();
      this.r.bases = [];
      this._bases().forEach((id, i) => {
        const d = cfg.bases[id];
        const r = { x: LEFT.x + i * (cw + gap), y, w: cw, h: ch };
        this.r.bases.push(r);
        const active = id === curBase;
        const dim = m !== 'base' && !active; // đã chọn định hướng khác
        const col = d.color || '#38BDF8';
        ctx.save();
        if (dim) ctx.globalAlpha = 0.42;
        if (active) { ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 18 + 6 * Math.sin(t * 3); }
        chamfer(ctx, r.x, r.y, r.w, r.h, 16);
        const bg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        bg.addColorStop(0, hexA(col, active ? 0.28 : 0.14)); bg.addColorStop(0.55, 'rgba(11,21,38,0.94)'); bg.addColorStop(1, 'rgba(8,16,30,0.97)');
        ctx.fillStyle = bg; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        chamfer(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 15);
        ctx.strokeStyle = active ? '#38BDF8' : hexA(col, 0.55); ctx.lineWidth = active ? 2 : 1; ctx.stroke();
        // huy hiệu phát sáng cỡ lớn (Kiếm / Tinh cầu Ma Tố / Ấn ký Bạo Thực)
        const bx = r.x + r.w / 2, by = r.y + 50;
        const glow = ctx.createRadialGradient(bx, by, 4, bx, by, 46);
        glow.addColorStop(0, hexA(col, active ? 0.55 : 0.3)); glow.addColorStop(1, hexA(col, 0));
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bx, by, 46, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hexA(col, 0.6); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(bx, by, 32, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.translate(bx, by);
        if (id === 'mage') ctx.rotate(Math.sin(t * 1.6) * 0.25); // tinh cầu Ma Tố đung đưa
        if (id === 'devourer') ctx.rotate(t * 0.8); // ấn ký xoáy Bạo Thực quay
        T.HudIcons.draw(ctx, d.icon, 0, 0, 46, { tint: col, glow: col, glowBlur: active ? 16 : 8 });
        ctx.restore();
        txt(ctx, d.name, bx, r.y + 98, { size: 14, bold: true, color: active ? '#FFFFFF' : '#E0F2FE', align: 'center', maxW: r.w - 16 });
        // 2 thanh chỉ số mini
        (BARS[id] || []).forEach(([lab, path, full], k) => {
          const v = getPath(d, path) || 0;
          const yy = r.y + 120 + k * 17;
          txt(ctx, lab, r.x + 12, yy, { size: 10, bold: true, color: '#BAE6FD' });
          const bx0 = r.x + 62, bw = r.w - 74;
          ctx.fillStyle = '#0a1a30'; ctx.fillRect(bx0, yy - 3.5, bw, 7);
          const g = ctx.createLinearGradient(bx0, 0, bx0 + bw, 0); g.addColorStop(0, hexA(col, 0.7)); g.addColorStop(1, col);
          ctx.fillStyle = g; ctx.fillRect(bx0, yy - 3.5, Math.round(bw * Math.min(1, v / full)), 7);
          ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(bx0 - 0.5, yy - 4, bw + 1, 8);
        });
        // icon loại vũ khí được phép dùng
        const ws = d.weapons || [];
        ws.forEach((w, k) => {
          const ix = bx + (k - (ws.length - 1) / 2) * 30, iy = r.y + r.h - 22;
          chamfer(ctx, ix - 12, iy - 12, 24, 24, 5);
          ctx.fillStyle = 'rgba(11,21,38,0.9)'; ctx.fill();
          ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 1; ctx.stroke();
          T.HudIcons.draw(ctx, WEAPON_ICON[w] || 'rune', ix, iy, 18);
        });
        if (active && m !== 'base') txt(ctx, '★ ĐÃ CHỌN', r.x + r.w - 10, r.y + 14, { size: 10, bold: true, color: '#FBBF24', align: 'right' });
        ctx.restore();
      });
    }

    _layoutBranches() {
      const cw = 168, ch = 104, gapX = (LEFT.w - cw * 3) / 2, y0 = LEFT.y + 224;
      this.r.branches = this._branches().map((id, i) => ({ x: LEFT.x + (i % 3) * (cw + gapX), y: y0 + Math.floor(i / 3) * (ch + 10), w: cw, h: ch }));
    }

    // ---------- Hàng dưới: 6 lá bài Tiến Hoá Hợp Thành ----------
    _branchRows(ctx, t) {
      const P = this._P(), m = this._mode(), cfg = P.cfg();
      const y0 = this.r.branches[0].y;
      // nhãn mục: nền tối nhỏ để tia năng lượng chạy phía sau không làm rối chữ
      ctx.save();
      ctx.font = `bold 12px ${FONT}`;
      const lw = ctx.measureText('6 Nhánh Tiến Hoá Hợp Thành').width + 12;
      ctx.fillStyle = 'rgba(8,16,30,0.85)'; ctx.fillRect(LEFT.x, y0 - 22, lw, 16);
      ctx.restore();
      txt(ctx, '6 Nhánh Tiến Hoá Hợp Thành', LEFT.x + 4, y0 - 14, { size: 12, bold: true, color: '#7DD3FC' });
      this._branches().forEach((id, i) => {
        const a = cfg.awakenings[id];
        const [col, dark] = BRANCH[id] || [a.color || '#38BDF8', '#0B1526'];
        const r = this.r.branches[i];
        const st = this._branchState(id);
        const selected = m !== 'base' && i === this.sel;
        const lit = st.ok || st.mine;
        const nameW = r.w - 52 - (lit ? 0 : 22); // chừa chỗ ổ khoá
        ctx.save();
        if (lit) { ctx.shadowColor = col; ctx.shadowBlur = selected ? 22 : 10 + 4 * Math.sin(t * 4 + i); }
        chamfer(ctx, r.x, r.y, r.w, r.h, 12);
        const bg = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        bg.addColorStop(0, hexA(col, lit ? 0.42 : 0.18)); bg.addColorStop(0.5, dark); bg.addColorStop(1, 'rgba(8,16,30,0.97)');
        ctx.fillStyle = bg; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        chamfer(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 11);
        ctx.strokeStyle = selected ? '#FFFFFF' : hexA(col, lit ? 0.95 : 0.4); ctx.lineWidth = selected ? 2.4 : 1.2; ctx.stroke();
        chamfer(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 8); // viền trong kiểu lá bài
        ctx.strokeStyle = hexA(col, 0.25); ctx.lineWidth = 1; ctx.stroke();
        T.HudIcons.draw(ctx, T.HudIcons.has(a.icon) ? a.icon : 'rune', r.x + 24, r.y + 26, 30, { tint: col, glow: lit ? col : null, glowBlur: 10 });
        txt(ctx, a.name, r.x + 44, r.y + 22, { size: 13, bold: true, color: lit ? '#FFFFFF' : '#CBD5E1', maxW: nameW });
        const pair = a.pair.map((x) => (x === '*' ? 'Mọi nhánh' : (P.trackDef(x) || {}).name || x)).join(' + ');
        txt(ctx, pair, r.x + 44, r.y + 38, { size: 10, color: hexA(col, 0.95), maxW: nameW });
        ctx.font = `11px ${FONT}`;
        wrapLines(ctx, a.perk, r.w - 20, st.locked ? 1 : 2).forEach((l, k) => txt(ctx, l, r.x + 10, r.y + 62 + k * 14, { size: 11, color: '#E2E8F0' }));
        if (st.mine) txt(ctx, '★ ĐANG DÙNG', r.x + r.w - 10, r.y + r.h - 12, { size: 10, bold: true, color: '#FBBF24', align: 'right' });
        // chưa đủ điều kiện / khoá Chương 5 → kính mờ + ổ khoá vàng
        if (!lit) {
          chamfer(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 11);
          const gl = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
          gl.addColorStop(0, 'rgba(148,163,184,0.20)'); gl.addColorStop(0.5, 'rgba(15,23,42,0.55)'); gl.addColorStop(1, 'rgba(148,163,184,0.16)');
          ctx.fillStyle = gl; ctx.fill();
          ctx.save(); ctx.clip();
          ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1;
          for (let k = -2; k < 6; k++) { ctx.beginPath(); ctx.moveTo(r.x + k * 34, r.y + r.h); ctx.lineTo(r.x + k * 34 + 50, r.y); ctx.stroke(); } // vệt kính
          ctx.restore();
          T.HudIcons.draw(ctx, 'lock', r.x + r.w - 16, r.y + 18, 17);
          if (st.locked) txt(ctx, 'Mở ở Chương 5', r.x + r.w - 10, r.y + r.h - 11, { size: 10, bold: true, color: '#FDE68A', align: 'right' });
        }
        ctx.restore();
      });
    }

    // ---------- Tia năng lượng: thẻ gốc đang chọn → các lá bài ghép được ----------
    _beams(ctx, t) {
      const bi = this._bases().indexOf(this._baseId());
      const from = this.r.bases[bi];
      if (!from) return;
      const sx = from.x + from.w / 2, sy = from.y + from.h;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      this._branches().forEach((id, i) => {
        const st = this._branchState(id);
        if (!st.ok && !st.mine) return;
        const r = this.r.branches[i];
        const ex = r.x + r.w / 2, ey = r.y;
        const col = (BRANCH[id] || ['#38BDF8'])[0];
        const mx = (sx + ex) / 2, my = sy + (ey - sy) * 0.55;
        const g = ctx.createLinearGradient(sx, sy, ex, ey);
        g.addColorStop(0, 'rgba(56,189,248,0.85)'); g.addColorStop(1, hexA(col, 0.85));
        ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.shadowColor = col; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
        for (let k = 0; k < 2; k++) { // hạt sáng chạy dọc tia
          const u = (t * 0.7 + k * 0.5 + i * 0.13) % 1;
          const qx = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex;
          const qy = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ey;
          ctx.fillStyle = '#F0F9FF'; ctx.beginPath(); ctx.arc(qx, qy, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();
    }

    // ---------- Cột phải: khung xem trước ----------
    _preview(ctx, t) {
      const P = this._P(), G = T.GameState;
      const f = (this.fx && this._fxFocus) || this._focus(), d = f.def;
      const R = RIGHT;
      const col = f.kind === 'branch' ? (BRANCH[f.id] || [d.color])[0] : d.color || '#38BDF8';
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
      ctx.save();
      chamfer(ctx, R.x, R.y, R.w, R.h, 14);
      ctx.fillStyle = 'rgba(8,16,30,0.78)'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      chamfer(ctx, R.x + 1, R.y + 1, R.w - 2, R.h - 2, 13);
      ctx.strokeStyle = 'rgba(56,189,248,0.7)'; ctx.lineWidth = 1; ctx.stroke();
      // sân khấu: Standing Portrait mờ + hào quang màu nhánh + Rimuru cầm vũ khí đại diện
      const cx = R.x + R.w / 2, feet = R.y + 206;
      ctx.save();
      chamfer(ctx, R.x + 2, R.y + 2, R.w - 4, 222, 12); ctx.clip();
      const por = T.AssetRegistry.getPortrait && T.AssetRegistry.getPortrait('rimuru_tempest');
      if (por && (por.staticUrl || por.url)) {
        this._pimg = this._pimg || Object.assign(new Image(), { src: por.staticUrl || por.url });
        const im = this._pimg;
        if (im.complete && im.naturalWidth) {
          const h = 250, w = (im.naturalWidth / im.naturalHeight) * h;
          ctx.globalAlpha = 0.22; ctx.imageSmoothingEnabled = true;
          ctx.drawImage(im, cx - w / 2 + 70, R.y - 6, w, h);
          ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
        }
      }
      const aura = ctx.createRadialGradient(cx, feet - 52, 6, cx, feet - 52, 110);
      aura.addColorStop(0, hexA(col, 0.55 + 0.15 * pulse)); aura.addColorStop(0.5, hexA(col, 0.18)); aura.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = aura; ctx.fillRect(R.x, R.y, R.w, 224);
      ctx.strokeStyle = hexA(col, 0.6); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(cx, feet + 2, 60 + pulse * 6, 16 + pulse * 2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, feet + 2, 40, 10, 0, 0, Math.PI * 2); ctx.stroke();
      const ws = d.weapons || ['sword'];
      const wt = ws.includes('*') ? '*' : ws[0];
      T.SpriteRenderer.drawActor(ctx, { modelId: 'rimuru_human', x: cx, y: feet, scale: 5, view: 'front', state: 'idle', frame: Math.floor(t * 6) % 4, weaponSprite: WEAPON_SPRITE[wt] || WEAPON_SPRITE.sword, showLabel: false });
      ctx.globalCompositeOperation = 'lighter'; // hạt Ma Tố bay lên
      for (let k = 0; k < 10; k++) {
        const u = (t * 0.35 + k / 10) % 1;
        ctx.fillStyle = hexA(col, (1 - u) * 0.8);
        ctx.fillRect(cx + Math.sin(k * 2.3 + t) * 56 - 1.5, feet - u * 170, 3, 3);
      }
      ctx.restore();
      // hộp mô tả: tên + loại + 1 câu cốt lõi
      const by = R.y + 238;
      txt(ctx, d.name, R.x + 16, by, { size: 16, bold: true, color: col, maxW: R.w - 32, outline: true });
      const kind = f.kind === 'base' ? 'Định Hướng Gốc' : `Tiến Hoá Hợp Thành · ${d.pair.map((x) => (x === '*' ? 'Mọi nhánh' : (P.trackDef(x) || {}).name || x)).join(' + ')}`;
      txt(ctx, kind, R.x + 16, by + 18, { size: 10, color: '#7DD3FC', maxW: R.w - 32 });
      ctx.font = `12px ${FONT}`;
      wrapLines(ctx, firstSentence(d.desc), R.w - 32, 3).forEach((l, k) => txt(ctx, l, R.x + 16, by + 38 + k * 15, { size: 12, color: '#F1F5F9' }));
      // kỹ năng đặc trưng + huy hiệu vũ khí mở khoá
      const ry = by + 92;
      const sig = d.signature && T.DataTables.skill(d.signature);
      const allW = ws.includes('*');
      const wl = allW ? ['sword', 'staff', 'heavy', 'dagger'] : ws;
      const badgesW = wl.length * 26;
      if (sig) {
        const ic = T.HudIcons.forSkill({ ...sig, id: d.signature });
        chamfer(ctx, R.x + 14, ry - 13, 26, 26, 5); ctx.fillStyle = 'rgba(11,21,38,0.9)'; ctx.fill(); ctx.strokeStyle = hexA(col, 0.8); ctx.lineWidth = 1; ctx.stroke();
        T.HudIcons.draw(ctx, ic.name, R.x + 27, ry, 20, { tint: ic.tint });
        txt(ctx, sig.name, R.x + 46, ry, { size: 11, bold: true, color: '#E0F2FE', maxW: R.w - 70 - badgesW });
      } else {
        txt(ctx, this._statLine(d), R.x + 16, ry, { size: 11, bold: true, color: '#E0F2FE', maxW: R.w - 40 - badgesW });
      }
      wl.forEach((w, k) => {
        const ix = R.x + R.w - 22 - (wl.length - 1 - k) * 26;
        chamfer(ctx, ix - 11, ry - 11, 22, 22, 4); ctx.fillStyle = 'rgba(11,21,38,0.9)'; ctx.fill(); ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 1; ctx.stroke();
        T.HudIcons.draw(ctx, WEAPON_ICON[w] || 'rune', ix, ry, 16);
      });
      // nút phụ: Đặt lại
      this.r.respec = null;
      if (P.state().base) {
        const rr = { x: R.x + 14, y: R.y + R.h - 92, w: R.w - 28, h: 24 };
        this.r.respec = rr;
        const can = G.data.player.gold >= P.respecCost();
        chamfer(ctx, rr.x, rr.y, rr.w, rr.h, 5);
        ctx.fillStyle = this.confirmRespec ? 'rgba(190,18,60,0.7)' : 'rgba(11,21,38,0.85)'; ctx.fill();
        ctx.strokeStyle = this.confirmRespec ? '#FB7185' : 'rgba(148,163,184,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        txt(ctx, this.confirmRespec ? `Xác nhận Đặt lại — trừ ${P.respecCost()} Vàng?` : `↺ Đặt lại Định Hướng (${P.respecCost()} Vàng · có ${G.data.player.gold})`, rr.x + rr.w / 2, rr.y + 12, { size: 11, bold: true, color: can ? '#E2E8F0' : '#64748B', align: 'center', maxW: rr.w - 12 });
      }
      // nút chính [Kích Hoạt Tiến Hoá] — luôn ở đáy cột phải
      const a = this.fx ? { label: 'Đang Tiến Hoá…', disabled: false } : this._action();
      const btn = { x: R.x + 14, y: R.y + R.h - 60, w: R.w - 28, h: 46 };
      this.r.act = btn;
      ctx.save();
      if (!a.disabled) { ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 14 + 8 * pulse; }
      chamfer(ctx, btn.x, btn.y, btn.w, btn.h, 10);
      const bg = ctx.createLinearGradient(0, btn.y, 0, btn.y + btn.h);
      if (a.disabled) { bg.addColorStop(0, '#1E293B'); bg.addColorStop(1, '#0F172A'); } else { bg.addColorStop(0, '#38BDF8'); bg.addColorStop(1, '#0284C7'); }
      ctx.fillStyle = bg; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      chamfer(ctx, btn.x + 2, btn.y + 2, btn.w - 4, btn.h - 4, 8);
      ctx.strokeStyle = a.disabled ? 'rgba(148,163,184,0.35)' : '#BAE6FD'; ctx.lineWidth = 1; ctx.stroke();
      if (!a.disabled) { // vệt bóng kính
        ctx.save(); chamfer(ctx, btn.x, btn.y, btn.w, btn.h, 10); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(btn.x, btn.y, btn.w, btn.h * 0.45);
        ctx.restore();
      }
      txt(ctx, a.label, btn.x + btn.w / 2, btn.y + (a.why ? 17 : btn.h / 2), { size: 17, bold: true, color: a.disabled ? '#94A3B8' : '#FFFFFF', align: 'center', outline: !a.disabled, maxW: btn.w - 20 });
      if (a.why) txt(ctx, a.why, btn.x + btn.w / 2, btn.y + 34, { size: 10, color: '#FDA4AF', align: 'center', maxW: btn.w - 16 });
      ctx.restore();
      ctx.restore();
    }
    _statLine(d) {
      return Object.entries(d.stats || {}).map(([k, v]) => {
        const name = { atk: 'ATK', def: 'DEF', hpMax: 'HP', mpMax: 'MP', crit: 'Chí mạng', spd: 'Tốc chạy', skillPower: 'Kỹ năng' }[k] || k;
        return v < 1 && v > 0 ? `+${Math.round(v * 100)}% ${name}` : `+${v} ${name}`;
      }).join(' · ');
    }

    /** Vòng sáng Ma Tố xanh–vàng lóe khi kích hoạt (1 giây) rồi đóng bảng. */
    _flash(ctx) {
      const k = Math.min(1, this.fx.t / 1.0);
      const cx = RIGHT.x + RIGHT.w / 2, cy = RIGHT.y + 160;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [delay, color, lw] of [[0, '#38BDF8', 6], [0.12, '#FBBF24', 4], [0.24, '#E0F2FE', 2]]) {
        const u = Math.max(0, Math.min(1, (k - delay) / 0.75));
        if (u <= 0) continue;
        const e = 1 - Math.pow(1 - u, 2); // chậm dần
        ctx.globalAlpha = (1 - u) * 0.95;
        ctx.strokeStyle = color; ctx.lineWidth = lw * (1.4 - u * 0.6);
        ctx.shadowColor = color; ctx.shadowBlur = 24;
        ctx.beginPath(); ctx.arc(cx, cy, 24 + e * 230, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = Math.max(0, 0.5 - k * 0.6);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 300);
      g.addColorStop(0, '#FDE68A'); g.addColorStop(0.4, 'rgba(56,189,248,0.6)'); g.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = g; ctx.fillRect(X, Y, W, H);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(1, k * 4) * (1 - Math.max(0, k - 0.6) / 0.4);
      txt(ctx, 'Tiến Hoá thành công!', cx, cy + 40, { size: 20, bold: true, color: '#FDE68A', align: 'center', outline: true });
      ctx.restore();
    }
  }

  T.Panels.PrestigePanel = PrestigePanel;
})();
