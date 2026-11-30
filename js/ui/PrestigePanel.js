/**
 * PrestigePanel.js — Bảng "Định Hướng Tiến Hoá — Đại Hiền Giả" (Bước 7 · đổi tên chuẩn nguyên tác ở Bước 13)
 * ------------------------------------------------
 * Mở bằng phím P / nút "Tiến Hoá" (icon ngôi sao) ở Làng & phụ bản (T.HudActions 'prestige').
 *   Bước A (chưa có nhánh cơ bản): 3 thẻ Kiếm Sĩ Bão Tố / Pháp Sư Ma Tố / Kẻ Thôn Phệ
 *   Bước B (Lv ≥ 10): chọn nhánh thứ 2 → xem trước Nhánh Thức Tỉnh → xác nhận
 *   Luôn hiển thị lưới 6 Nhánh Thức Tỉnh (đã mở / có thể mở / khoá) + nút Đặt Lại.
 * Điều khiển: ←→↑↓ chọn · Enter xác nhận · Esc đóng · chuột/cảm ứng.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const FONT = '"Segoe UI", Tahoma, sans-serif';

  class PrestigePanel {
    constructor() {
      this.sel = 0;
      this.rects = [];
      this.btns = [];
      this.confirmRespec = false;
    }
    _P() { return T.Prestige; }
    _mode() {
      const P = this._P(), s = P.state();
      if (!s.base) return 'base';
      if (!s.awakening) return 'track';
      return 'done';
    }
    _items() {
      const P = this._P();
      const m = this._mode();
      if (m === 'base') return Object.keys(P.cfg().bases).map((id) => ({ kind: 'base', id }));
      if (m === 'track') return P.trackOptions().map((t) => ({ kind: 'track', ...t }));
      return [];
    }
    _buttons() {
      const P = this._P(), G = T.GameState, m = this._mode();
      const out = [];
      if (m === 'base') out.push({ label: '✔ Chọn Định Hướng (Enter)', disabled: !P.canChooseBase(), run: () => this._confirm() });
      if (m === 'track') out.push({ label: '✔ Tiến Hoá (Enter)', disabled: !this._canPickTrack(), run: () => this._confirm() });
      if (P.canAscend()) out.push({ label: 'Thức tỉnh Chân Ma Vương', run: () => { P.ascend(); } });
      if (P.state().base) out.push({
        label: this.confirmRespec ? `Xác nhận −${P.respecCost()} Vàng?` : `↺ Đặt Lại (${P.respecCost()} Vàng)`,
        disabled: G.data.player.gold < P.respecCost(),
        run: () => { if (this.confirmRespec) { P.respec(); this.confirmRespec = false; this.sel = 0; } else this.confirmRespec = true; },
      });
      return out;
    }
    _canPickTrack() {
      const it = this._items()[this.sel];
      return !!(it && it.awakening && !it.locked && this._P().canAwaken());
    }
    _confirm() {
      const P = this._P();
      const it = this._items()[this.sel];
      if (!it) return;
      if (it.kind === 'base') {
        if (!P.canChooseBase()) { T.toast('Hoàn thành ải 1-0 để chọn Định Hướng Tiến Hoá.'); return; }
        P.chooseBase(it.id);
        this.sel = 0;
      } else {
        if (it.locked) { T.toast(`${it.def.name}: mở khoá ở Chương 5 (Harvest Festival).`); return; }
        if (!it.awakening) { T.toast('Cặp nhánh này không tạo ra Nhánh Tiến Hoá.'); return; }
        if (!P.canAwaken()) { T.toast(`Cần đạt Lv ${P.unlockLevel()} để Tiến Hoá.`); return; }
        P.awaken(it.id);
        this.sel = 0;
      }
    }
    update(dt, I) {
      const items = this._items();
      // Đổi bước (chọn cơ bản → chọn nhánh 2) → con trỏ nhảy tới lựa chọn hợp lệ đầu tiên
      const mode = this._mode();
      if (mode !== this._lastMode) {
        this._lastMode = mode;
        const i = items.findIndex((it) => it.kind === 'base' || (it.awakening && !it.locked));
        this.sel = Math.max(0, i);
      }
      const cols = this._mode() === 'base' ? 3 : 3;
      const n = items.length;
      if (n) {
        if (I.wasPressed('left')) this.sel = (this.sel - 1 + n) % n;
        if (I.wasPressed('right')) this.sel = (this.sel + 1) % n;
        if (I.wasPressed('up')) this.sel = (this.sel - cols + n) % n;
        if (I.wasPressed('down')) this.sel = (this.sel + cols) % n;
      }
      if (I.wasPressed('Enter') || I.wasPressed('Space')) {
        const b = this._buttons()[0];
        if (n && b && !b.disabled) b.run();
      }
      const m = I.mouse;
      if (m.clicked) {
        const hit = T.Panels.ui.hit;
        this.rects.forEach((r, i) => { if (hit(r, m)) { if (this.sel === i && this._mode() !== 'done') this._confirm(); else this.sel = i; this.confirmRespec = false; } });
        const btns = this._buttons();
        this.btns.forEach((r, i) => { if (hit(r, m) && btns[i] && !btns[i].disabled) btns[i].run(); });
      }
    }

    // ---------------- Vẽ ----------------
    /**
     * Thẻ nhánh. Bước 13: icon vector · tên tự co cỡ chữ để không đè nhãn góc · mô tả tự xuống dòng và
     * cắt "…" vừa khít chiều cao thẻ (không tràn chữ trên màn hình ngang điện thoại).
     */
    _card(ctx, r, { icon, name, sub, color, selected, locked, done, badge, lockIcon }) {
      ctx.save();
      ctx.fillStyle = done ? 'rgba(120,80,6,0.35)' : selected ? 'rgba(2,132,199,0.55)' : '#16263F';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = done ? '#FBBF24' : selected ? '#7DD3FC' : locked ? 'rgba(148,163,184,0.2)' : color || '#38BDF8';
      ctx.lineWidth = selected || done ? 3 : 1.5;
      ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      // nhãn góc phải (đo trước để chừa chỗ cho tên)
      let badgeW = 0;
      if (badge) {
        ctx.font = `bold 11px ${FONT}`;
        badgeW = ctx.measureText(badge).width + (lockIcon ? 16 : 0) + 10;
      }
      ctx.globalAlpha = locked ? 0.45 : 1;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      T.HudIcons.draw(ctx, T.HudIcons.has(icon) ? icon : 'rune', r.x + 22, r.y + 22, 24, { tint: color });
      const nameW = r.w - 50 - badgeW;
      let fs = 14;
      ctx.font = `bold ${fs}px ${FONT}`;
      while (fs > 10 && ctx.measureText(name).width > nameW) { fs--; ctx.font = `bold ${fs}px ${FONT}`; }
      let nm = name;
      while (nm.length > 3 && ctx.measureText(nm).width > nameW) nm = nm.slice(0, -2) + '…';
      ctx.fillStyle = color || '#fff';
      ctx.fillText(nm, r.x + 42, r.y + 22);
      if (sub) {
        ctx.font = `11px ${FONT}`;
        const maxW = r.w - 20, lh = 14;
        const maxLines = Math.max(1, Math.floor((r.h - 40) / lh));
        const words = sub.split(' '), lines = [];
        let cur = '';
        for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; }
        if (cur) lines.push(cur);
        if (lines.length > maxLines) {
          lines.length = maxLines;
          let last = lines[maxLines - 1];
          while (last.length > 2 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
          lines[maxLines - 1] = last + '…';
        }
        ctx.fillStyle = '#c8d0f0';
        lines.forEach((l, i) => ctx.fillText(l, r.x + 10, r.y + 41 + i * lh));
      }
      ctx.globalAlpha = 1;
      if (badge) {
        ctx.font = `bold 11px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.fillStyle = locked ? '#ff9ab0' : '#ffd86b';
        ctx.fillText(badge, r.x + r.w - 8, r.y + 12);
        if (lockIcon) T.HudIcons.draw(ctx, 'lock', r.x + r.w - 16 - ctx.measureText(badge).width, r.y + 12, 11);
      }
      ctx.restore();
    }
    _modsText(d) {
      const st = Object.entries(d.stats || {}).map(([k, v]) => {
        const name = { atk: 'ATK', def: 'DEF', hpMax: 'HP', mpMax: 'MP', crit: 'Chí mạng', spd: 'Tốc chạy', skillPower: 'Sức mạnh kỹ năng' }[k] || k;
        return v < 1 && v > 0 ? `+${Math.round(v * 100)}% ${name}` : `+${v} ${name}`;
      });
      const w = d.weapons ? (d.weapons.includes('*') ? 'Vũ khí: mọi loại' : `Vũ khí: ${d.weapons.map((x) => T.Gear.typeName(x)).join(' · ')}`) : '';
      return [...st, w].filter(Boolean).join(' · ');
    }
    render(ctx) {
      const X = 60, Y = 24, W = 840, H = 492;
      const UIx = T.Panels.ui;
      const P = this._P(), G = T.GameState, s = P.state();
      UIx.frame(ctx, X, Y, W, H, 'Định Hướng Tiến Hoá — Đại Hiền Giả');
      const mode = this._mode();
      const b = P.baseDef();
      // Dòng trạng thái
      const head = mode === 'base'
        ? (P.canChooseBase() ? '《Đề xuất》 Bước 1/2 — Chọn 1 Định Hướng Gốc (ảnh hưởng chỉ số, cơ chế & loại vũ khí suốt hành trình)' : 'Hoàn thành ải 1-0 để chọn Định Hướng Tiến Hoá')
          : mode === 'track'
          ? (P.canAwaken() ? `《Đề xuất》 Bước 2/2 — Lv ${G.data.player.level}: ghép nhánh thứ 2 để Tiến Hoá` : `Định Hướng: ${b.name} · cần Lv ${P.unlockLevel()} để Tiến Hoá (hiện Lv ${G.data.player.level})`)
          : `Đã Tiến Hoá: ${P.label()}  ·  ${b.name} + ${P.trackDef(s.second).name}`;
      UIx.textBlock(ctx, [{ t: head, bold: true, color: '#ffe9a0' }], X + 18, Y + 50, W - 36, 18);

      const items = this._items();
      this.rects = [];
      const cw = 262, ch = 62, gx = X + 18, gy = Y + 78;
      if (mode === 'base') {
        items.forEach((it, i) => {
          const d = P.cfg().bases[it.id];
          const r = { x: gx + i * (cw + 10), y: gy, w: cw, h: 112 };
          this._card(ctx, r, { icon: d.icon, name: d.name, color: d.color, selected: i === this.sel, sub: `${d.desc} ${this._modsText(d)}`, locked: !P.canChooseBase() });
          this.rects.push(r);
        });
      } else if (mode === 'track') {
        items.forEach((it, i) => {
          const r = { x: gx + (i % 3) * (cw + 10), y: gy + Math.floor(i / 3) * (ch + 8), w: cw, h: ch };
          const a = it.awakening && P.cfg().awakenings[it.awakening];
          this._card(ctx, r, {
            icon: it.def.icon, name: it.def.name, color: a ? a.color : '#8890b0', selected: i === this.sel,
            locked: it.locked || !a, badge: it.locked ? 'Chương 5' : a ? '' : '—', lockIcon: !!it.locked,
            sub: a ? `→ ${a.name}` : 'Không tạo Nhánh Tiến Hoá',
          });
          this.rects.push(r);
        });
      }
      // Lưới 6 Nhánh Thức Tỉnh
      const ay = mode === 'base' ? gy + 126 : mode === 'track' ? gy + Math.ceil(items.length / 3) * (ch + 8) + 4 : gy;
      UIx.textBlock(ctx, [{ t: '6 Nhánh Tiến Hoá Hợp Thành', bold: true, color: '#9fe3ff' }], X + 18, ay, 300, 18);
      const preview = mode === 'track' && items[this.sel] ? items[this.sel].awakening : null;
      const aw = Object.entries(P.cfg().awakenings);
      const aw2 = 268, ah = 70;
      aw.forEach(([id, a], i) => {
        const r = { x: gx + (i % 3) * (aw2 + 4), y: ay + 22 + Math.floor(i / 3) * (ah + 6), w: aw2, h: ah };
        const pair = a.pair.map((t) => (t === '*' ? 'Mọi nhánh' : (P.trackDef(t) || {}).name || t)).join(' + ');
        const locked = a.pair.includes('demon_lord') && P.trackLocked('demon_lord');
        const isMine = s.awakening === id;
        const sig = T.DataTables.skill(a.signature);
        this._card(ctx, r, {
          icon: a.icon, name: a.name, color: a.color, done: isMine, selected: preview === id, locked,
          badge: isMine ? '★ ĐANG DÙNG' : locked ? 'Chương 5' : '', lockIcon: !isMine && locked,
          sub: `${pair} — ${a.perk}`,
        });
      });
      // Chi tiết nhánh đang xem (xem trước / đang dùng / nhánh cơ bản đang chọn)
      const focusId = preview || s.awakening;
      const fd = focusId ? P.cfg().awakenings[focusId] : mode === 'base' && items[this.sel] ? P.cfg().bases[items[this.sel].id] : null;
      if (fd) {
        const sig = fd.signature && T.DataTables.skill(fd.signature);
        const fy = ay + 22 + 2 * (ah + 6) + 2;
        UIx.textBlock(ctx, [{ t: `${fd.name}: ${this._modsText(fd)}${sig ? ` · Kỹ năng đặc trưng: ${sig.name} — ${sig.description}` : ''}`, size: 12, color: '#e8eeff' }], X + 20, fy, W - 40, 15);
      }
      // Nút
      const btns = this._buttons();
      this.btns = btns.map((bt, i) => {
        const r = { x: X + W - 18 - (btns.length - i) * 236, y: Y + H - 52, w: 228, h: 40 };
        UIx.row(ctx, r, bt.label, { disabled: bt.disabled, selected: i === 0 && !bt.disabled && mode !== 'done' });
        return r;
      });
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = 'rgba(200,210,255,0.6)';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Vàng: ${G.data.player.gold}`, X + 20, Y + H - 32);
    }
  }

  T.Panels.PrestigePanel = PrestigePanel;
})();
