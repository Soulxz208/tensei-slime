/**
 * DialogueBox.js — Hộp thoại cạnh dưới (StoryEngine dùng)
 * -------------------------------------------------------
 *   DialogueBox.open(lines, onDone, { mode })
 *     line = { speaker: charId|null, text, side?: 'left'|'right' }
 *     mode 'frame' (mặc định, trong gameplay): khung Portrait trong hộp thoại
 *          → Standing Portrait động nếu nhân vật đã được đặt tên, khung màu nếu chưa
 *     mode 'stage' (cutscene): Standing Portrait lớn hai bên phía trên hộp thoại
 *   update(dt) → true khi đang mở (scene nên khoá điều khiển) · render(ctx)
 *
 * Điều khiển: Space/Enter/E/chạm vào hộp hoặc nút [▶ Tiếp tục] → hiện hết chữ / sang dòng.
 *             Esc hoặc nút [⏭ Bỏ qua] → bỏ qua cả đoạn.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const FONT = '"Segoe UI", Tahoma, sans-serif';

  // Bố cục (toạ độ logic 960×540) — PortraitLayer dùng FRAME để đặt khung DOM
  // Bước 10: Standing Portrait đứng bên trái/phải, nhô lên khỏi mép trên khung thoại, tan mềm ở đáy
  const BOX = { x: 20, y: 376, w: 920, h: 142 };
  const FRAME = { x: 26, y: 376 - 156, w: 214, h: 156 + 142 - 4 };
  const INK = '#0B1526';
  // Người nói là Boss/Ma Vương → thẻ tên vàng kim
  const BOSS = new Set(['clayman', 'hinata', 'guy_crimson', 'luminous', 'leon', 'dagruel', 'dino', 'razen', 'kumara', 'zegion', 'apito', 'adalman', 'beretta', 'milim', 'veldora', 'geld', 'ifrit']);
  const chamfer = (ctx, x, y, w, h, c) => {
    ctx.beginPath();
    ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
  };
  // Dải hoạ tiết mạch ma trận (vẽ sẵn 1 lần): đường mạch gấp khúc + nút sáng, mờ dần về phía trong
  let _circuit = null;
  function circuit() {
    if (_circuit) return _circuit;
    const c = document.createElement('canvas');
    c.width = 260; c.height = 70;
    const g = c.getContext('2d');
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      let x = 260 - rnd() * 40, y = 6 + i * 4.5;
      g.strokeStyle = `rgba(56,189,248,${0.25 + rnd() * 0.35})`;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x -= 18 + rnd() * 40;
        g.lineTo(x, y);
        if (rnd() < 0.5) { y += (rnd() < 0.5 ? -1 : 1) * 6; g.lineTo(x - 6, y); x -= 6; }
      }
      g.stroke();
      g.fillStyle = 'rgba(125,211,252,0.8)';
      g.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    // mờ dần sang trái & xuống dưới
    g.globalCompositeOperation = 'destination-in';
    const f = g.createLinearGradient(0, 0, 260, 0);
    f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = f; g.fillRect(0, 0, 260, 70);
    return (_circuit = c);
  }

  function wrap(ctx, text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  const DialogueBox = {
    BOX,
    FRAME,
    active: false,
    lines: [],
    index: 0,
    shown: 0,
    onDone: null,
    blink: 0,
    mode: 'frame',
    hasPortrait: false,
    CHARS_PER_SEC: 42,

    open(lines, onDone, opts = {}) {
      this.lines = (lines || []).filter(Boolean);
      this.index = 0;
      this.onDone = onDone || null;
      this.mode = opts.mode || 'frame';
      this.active = this.lines.length > 0;
      if (this.active) this._enterLine();
      else if (onDone) onDone(false);
    },

    close(skipped = false) {
      this.active = false;
      T.PortraitLayer.hideAll();
      const cb = this.onDone;
      this.onDone = null;
      if (cb) cb(skipped);
    },

    _enterLine() {
      this.shown = 0;
      const line = this.lines[this.index];
      if (!line) return;
      const side = line.side || (line.speaker === 'rimuru' ? 'left' : 'right');
      line._side = side;
      if (this.mode === 'stage') {
        T.PortraitLayer.hideFrame();
        this.hasPortrait = line.speaker ? T.PortraitLayer.show(line.speaker, side) : false;
        T.PortraitLayer.focus(this.hasPortrait ? side : null);
      } else {
        this.hasPortrait = !!line.speaker;
        const rect = side === 'right' ? { ...FRAME, x: BOX.x + BOX.w - FRAME.w - (FRAME.x - BOX.x) } : FRAME;
        if (line.speaker) T.PortraitLayer.showFrame(line.speaker, rect, { stand: true, side });
        else T.PortraitLayer.hideFrame();
      }
    },

    _next() {
      const line = this.lines[this.index];
      if (this.shown < line.text.length) this.shown = line.text.length;
      else if (++this.index >= this.lines.length) this.close(false);
      else this._enterLine();
    },

    update(dt) {
      if (!this.active) return false;
      const I = T.Input;
      const line = this.lines[this.index];
      this.blink += dt;
      this.shown = Math.min(line.text.length, this.shown + dt * this.CHARS_PER_SEC);
      if (I.wasPressed('cancel') || I.wasPressed('dlg_skip')) {
        this.close(true);
        return true;
      }
      if (I.wasPressed('confirm') || I.wasPressed('dlg_next') || I.mouse.clicked) this._next();
      return true;
    },

    /**
     * Bước 10 — khung phân tích Raphael / Đại Hiền Giả:
     *   nền xanh đêm chuyển sắc sâu rgba(8,16,30,0.94) · viền đôi #38BDF8 · vàng kim ở 4 góc vát chéo ·
     *   dải mạch ma trận mờ góc trên-phải · thẻ tên nhô lên cạnh trên (xanh Slime / vàng kim cho Boss) ·
     *   Standing Portrait (DOM) bên trái/phải nhô lên khỏi mép trên · [Bỏ qua] góc trên-phải · ▼ Tiếp tục nhấp nháy góc dưới-phải.
     */
    render(ctx) {
      if (this.active) T.Wide.run(ctx, () => this._render(ctx)); // Bước 16: khung 960 ở giữa màn hình rộng
    },
    _render(ctx) {
      if (!this.active) return;
      const line = this.lines[this.index];
      if (!line) return;
      const IC = T.HudIcons;
      const isSage = line.speaker === 'great_sage';
      const framed = this.mode === 'frame' && this.hasPortrait;
      const right = framed && line._side === 'right';
      const { x, y, w, h } = BOX;
      const cut = 16;
      ctx.save();

      // --- Khung ---
      ctx.shadowColor = 'rgba(2,6,23,0.7)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
      chamfer(ctx, x, y, w, h, cut);
      const bg = ctx.createLinearGradient(0, y, 0, y + h);
      bg.addColorStop(0, isSage ? 'rgba(8,28,52,0.95)' : 'rgba(12,24,44,0.95)');
      bg.addColorStop(1, 'rgba(8,16,30,0.94)');
      ctx.fillStyle = bg; ctx.fill();
      ctx.shadowColor = 'transparent';
      // quầng sáng xanh nhẹ ở giữa
      ctx.save(); chamfer(ctx, x, y, w, h, cut); ctx.clip();
      const rg = ctx.createRadialGradient(x + w * 0.55, y + h * 0.2, 10, x + w * 0.55, y + h * 0.2, w * 0.6);
      rg.addColorStop(0, isSage ? 'rgba(56,189,248,0.14)' : 'rgba(56,189,248,0.08)'); rg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = rg; ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = isSage ? 0.75 : 0.5;
      ctx.drawImage(circuit(), x + w - 266, y + 4);
      ctx.globalAlpha = 1;
      if (isSage) { // lưới phân tích mờ cho Đại Hiền Giả
        ctx.strokeStyle = 'rgba(56,189,248,0.06)'; ctx.lineWidth = 1;
        for (let gx = x; gx < x + w; gx += 22) { ctx.beginPath(); ctx.moveTo(gx + 0.5, y); ctx.lineTo(gx + 0.5, y + h); ctx.stroke(); }
        for (let gy = y; gy < y + h; gy += 22) { ctx.beginPath(); ctx.moveTo(x, gy + 0.5); ctx.lineTo(x + w, gy + 0.5); ctx.stroke(); }
      }
      ctx.restore();
      // viền đôi
      chamfer(ctx, x, y, w, h, cut); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      chamfer(ctx, x + 0.5, y + 0.5, w - 1, h - 1, cut); ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.5; ctx.stroke();
      chamfer(ctx, x + 5.5, y + 5.5, w - 11, h - 11, cut - 4); ctx.strokeStyle = 'rgba(56,189,248,0.38)'; ctx.lineWidth = 1; ctx.stroke();
      // vàng kim ở 4 góc vát chéo
      ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
        ctx.beginPath(); ctx.moveTo(cx + sx * (cut + 22), cy); ctx.lineTo(cx + sx * cut, cy); ctx.lineTo(cx, cy + sy * cut); ctx.lineTo(cx, cy + sy * (cut + 14)); ctx.stroke();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath(); ctx.arc(cx + sx * (cut / 2), cy + sy * (cut / 2), 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineCap = 'butt';

      // --- Vùng chữ (chừa chỗ cho Standing Portrait) ---
      const tx = framed && !right ? FRAME.x + FRAME.w + 14 : x + 26;
      const tRight = framed && right ? x + w - FRAME.w - 26 : x + w - 30;

      // --- Thẻ tên nhô lên cạnh trên ---
      const c = line.speaker && T.DataTables.character(line.speaker);
      let speakerName = c ? c.name : '';
      if (c && c.named && !T.DataTables.isNamed(line.speaker, T.GameState.data.storyFlags)) speakerName = '???';
      if (speakerName) {
        const boss = BOSS.has(line.speaker);
        ctx.font = `bold 16px ${FONT}`;
        const nw = ctx.measureText(speakerName).width + 34, nh = 28;
        const nx = this.mode === 'stage' && line._side === 'right' ? x + w - nw - 24 : tx - 4;
        const ny = y - nh / 2 - 4;
        ctx.save();
        ctx.shadowColor = boss ? 'rgba(251,191,36,0.75)' : 'rgba(45,212,191,0.7)'; ctx.shadowBlur = 12;
        chamfer(ctx, nx, ny, nw, nh, 7);
        const ng = ctx.createLinearGradient(nx, ny, nx, ny + nh);
        if (boss) { ng.addColorStop(0, '#FDE68A'); ng.addColorStop(0.5, '#F59E0B'); ng.addColorStop(1, '#92400E'); }
        else if (isSage) { ng.addColorStop(0, '#7DD3FC'); ng.addColorStop(1, '#0369A1'); }
        else { ng.addColorStop(0, '#5EEAD4'); ng.addColorStop(0.5, '#0EA5E9'); ng.addColorStop(1, '#075985'); }
        ctx.fillStyle = ng; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        chamfer(ctx, nx + 2.5, ny + 2.5, nw - 5, nh - 5, 5); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
        IC.draw(ctx, isSage ? 'eye' : boss ? 'crown' : 'rune', nx + 13, ny + nh / 2, 13, { tint: isSage ? '#22D3EE' : boss ? '#B45309' : '#5EEAD4' });
        ctx.font = `bold 16px ${FONT}`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        ctx.strokeText(speakerName, nx + 24, ny + nh / 2 + 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(speakerName, nx + 24, ny + nh / 2 + 1);
      }

      // --- Chữ chạy từng ký tự ---
      ctx.font = `${isSage ? 'italic ' : ''}18px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const txt = line.text.slice(0, Math.floor(this.shown));
      const skipX = right ? x + w - FRAME.w - 118 : x + w - 104; // nút [Bỏ qua] tránh portrait bên phải
      const rows = wrap(ctx, txt, Math.min(tRight, skipX - 14) - tx);
      rows.slice(0, 3).forEach((r, i) => {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillText(r, tx + 1, y + 26 + i * 28 + 1);
        ctx.fillStyle = isSage ? '#BAE6FD' : line.speaker ? '#F1F5F9' : '#CBD5E1';
        ctx.fillText(r, tx, y + 26 + i * 28);
      });

      // --- [Bỏ qua] gọn góc trên-phải · ▼ Tiếp tục nhấp nháy góc dưới-phải ---
      const I = T.Input;
      const done = this.shown >= line.text.length;
      const skipB = { action: 'dlg_skip', x: skipX, y: y + 9, w: 84, h: 24 };
      const nextB = { action: 'dlg_next', x: (right ? x + w - FRAME.w - 14 : x + w) - 150, y: y + h - 38, w: 132, h: 30 };
      I.addButton(skipB);
      I.addButton(nextB);
      chamfer(ctx, skipB.x, skipB.y, skipB.w, skipB.h, 5);
      ctx.fillStyle = I.isDown('dlg_skip') ? 'rgba(2,132,199,0.55)' : 'rgba(11,21,38,0.85)'; ctx.fill();
      ctx.strokeStyle = 'rgba(56,189,248,0.6)'; ctx.lineWidth = 1; ctx.stroke();
      IC.draw(ctx, 'skip', skipB.x + 15, skipB.y + 12, 12);
      ctx.font = `bold 12px ${FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#BAE6FD';
      ctx.fillText('Bỏ qua', skipB.x + 27, skipB.y + 12.5);
      // Tiếp tục: chữ + tam giác ▼ nhấp nháy, nhún nhẹ
      const blinkA = done ? 0.55 + 0.45 * Math.sin(this.blink * 6) : 0.35;
      const bob = done ? Math.sin(this.blink * 6) * 2 : 0;
      ctx.textAlign = 'right';
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = done ? '#FDE68A' : 'rgba(186,230,253,0.6)';
      ctx.fillText(done ? 'Tiếp tục' : 'Hiện hết', nextB.x + nextB.w - 32, nextB.y + 15);
      if (!I.usingTouch()) {
        ctx.font = `10px ${FONT}`;
        ctx.fillStyle = 'rgba(186,230,253,0.5)';
        ctx.fillText('Space', nextB.x + nextB.w - 32, nextB.y + 28);
      }
      ctx.save();
      ctx.globalAlpha = blinkA;
      ctx.translate(nextB.x + nextB.w - 16, nextB.y + 14 + bob);
      ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(8, -5); ctx.lineTo(0, 7); ctx.closePath();
      ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = done ? 10 : 0;
      const tg = ctx.createLinearGradient(0, -5, 0, 7);
      tg.addColorStop(0, '#FEF3C7'); tg.addColorStop(1, '#F59E0B');
      ctx.fillStyle = tg; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      // số dòng
      ctx.textAlign = 'left';
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = 'rgba(125,211,252,0.5)';
      ctx.fillText(`${this.index + 1}/${this.lines.length}`, tx, y + h - 16);
      ctx.restore();
    },
  };

  T.DialogueBox = DialogueBox;
})();
