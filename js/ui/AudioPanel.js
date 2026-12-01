/**
 * AudioPanel.js — Bước 9: Bảng Cài Đặt Âm Thanh (theme Tempest Azure)
 * ------------------------------------------------------------------
 * Mở bằng nút 🔊 trên HUD (dưới nút Menu). 3 thanh trượt độc lập — Nhạc nền / Hiệu ứng / Giọng nói —
 * + nút Tắt tiếng nhanh. Lưu localStorage (T.Audio.settings). Kéo chuột/ngón tay, hoặc ↑↓ chọn · ←→ ±5%.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const U = () => T.RpgUI;
  const hit = (r, m) => r && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
  const ROWS = [
    { key: 'bgm', name: 'Nhạc nền', sub: 'BGM', icon: '🎵' },
    { key: 'sfx', name: 'Hiệu ứng', sub: 'SFX', icon: '⚔' },
    { key: 'voice', name: 'Giọng nói', sub: 'Voice', icon: '🗣' },
  ];

  class AudioSettingsPanel {
    constructor() {
      this.sel = 0;
      this.drag = -1;
      this.r = { rows: [], mute: null, close: null, mode: null };
    }
    _preview(key) {
      const A = T.Audio;
      if (key === 'sfx') A.sfx('hit_enemy', { gap: 0.15 });
      if (key === 'voice') T.Voice.play('rimuru', 'atk_2', { interrupt: true, force: true });
    }
    _set(key, v) {
      T.Audio.setVolume(key, Math.round(v * 100) / 100);
      if (T.Audio.settings.muted && v > 0) T.Audio.toggleMute(); // kéo thanh khi đang tắt tiếng → bật lại
    }
    update(dt, I) {
      const A = T.Audio, m = I.mouse;
      if (I.wasPressed('up')) this.sel = (this.sel + 4) % 5;
      if (I.wasPressed('down')) this.sel = (this.sel + 1) % 5;
      if ((I.wasPressed('Enter') || I.wasPressed('Space')) && this.sel === 4 && T.R3D) T.R3D.toggle();
      if (this.sel < 3 && (I.wasPressed('left') || I.wasPressed('right'))) {
        const k = ROWS[this.sel].key;
        this._set(k, A.settings[k] + (I.wasPressed('left') ? -0.05 : 0.05));
        this._preview(k);
      }
      if ((I.wasPressed('Enter') || I.wasPressed('Space')) && this.sel === 3) A.toggleMute();
      if (m.clicked) {
        if (hit(this.r.close, m)) { T.UI.close(); return; }
        if (hit(this.r.mute, m)) { A.toggleMute(); this.sel = 3; }
        if (hit(this.r.mode, m) && T.R3D) { T.R3D.toggle(); this.sel = 4; } // Bước 19: Chế độ 3D (HD-2D)
        this.r.rows.forEach((r, i) => { if (hit(r.hitbox, m)) { this.drag = i; this.sel = i; } });
      }
      if (this.drag >= 0) {
        const r = this.r.rows[this.drag];
        if (m.down) this._set(ROWS[this.drag].key, (m.x - r.track.x) / r.track.w);
        else { this._preview(ROWS[this.drag].key); this.drag = -1; }
      }
    }
    render(ctx) {
      const { wood, plank, inset, label, closeX, C } = U();
      const A = T.Audio, S = A.settings;
      ctx.fillStyle = 'rgba(2,6,18,0.62)';
      ctx.fillRect(0, 0, T.Config.VIEW_W, T.Config.VIEW_H);
      const X = 250, Y = 78, W = 460, H = 384; // Bước 19: thêm hàng Chế độ 3D (HD-2D)
      wood(ctx, X, Y, W, H);
      const g = ctx.createLinearGradient(X, 0, X + W, 0);
      g.addColorStop(0, 'rgba(2,132,199,0.55)'); g.addColorStop(1, 'rgba(2,132,199,0.05)');
      ctx.fillStyle = g;
      ctx.fillRect(X + 8, Y + 6, W - 16, 38);
      label(ctx, `${S.muted ? '🔇' : '🔊'} Cài Đặt Âm Thanh & Đồ Hoạ`, X + 22, Y + 25, { size: 20, color: '#FFFFFF', stroke: '#0c4a6e', lw: 4 });
      this.r.close = { x: X + W - 48, y: Y + 6, w: 38, h: 36 };
      closeX(ctx, this.r.close);
      this.r.rows = [];
      ROWS.forEach((row, i) => {
        const y = Y + 64 + i * 66;
        const v = S[row.key];
        inset(ctx, X + 16, y, W - 32, 56, i === this.sel ? 'rgba(2,132,199,0.22)' : '#0E1B30');
        if (i === this.sel) { ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.5; ctx.strokeRect(X + 16.5, y + 0.5, W - 33, 55); }
        label(ctx, `${row.icon} ${row.name}`, X + 30, y + 19, { size: 16, color: S.muted ? '#64748b' : '#E2E8F0' });
        label(ctx, row.sub, X + 30, y + 40, { size: 11, color: '#7DD3FC', stroke: false, bold: false });
        // thanh trượt
        const track = { x: X + 160, y: y + 24, w: 210, h: 8 };
        ctx.fillStyle = '#16263F';
        ctx.fillRect(track.x, track.y, track.w, track.h);
        const gg = ctx.createLinearGradient(track.x, 0, track.x + track.w, 0);
        gg.addColorStop(0, '#0284C7'); gg.addColorStop(1, '#38BDF8');
        ctx.fillStyle = S.muted ? '#334155' : gg;
        ctx.fillRect(track.x, track.y, Math.round(track.w * v), track.h);
        ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 1;
        ctx.strokeRect(track.x + 0.5, track.y + 0.5, track.w - 1, track.h - 1);
        // núm: kim cương vàng
        const kx = track.x + track.w * v, ky = track.y + track.h / 2;
        ctx.fillStyle = S.muted ? '#64748b' : C.gold || '#FBBF24';
        ctx.beginPath(); ctx.moveTo(kx, ky - 10); ctx.lineTo(kx + 8, ky); ctx.lineTo(kx, ky + 10); ctx.lineTo(kx - 8, ky); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0B1526'; ctx.lineWidth = 2; ctx.stroke();
        label(ctx, `${Math.round(v * 100)}%`, X + W - 30, y + 29, { size: 16, align: 'right', color: S.muted ? '#64748b' : '#FBBF24' });
        this.r.rows.push({ track, hitbox: { x: track.x - 12, y: y + 4, w: track.w + 24, h: 48 } });
      });
      // Bước 19: công tắc đồ hoạ 3D HD-2D ⇄ 2D (lưu localStorage, thiếu WebGL → khoá 2D)
      const R = T.R3D, on3d = !!(R && R.on());
      this.r.mode = { x: X + 16, y: Y + H - 114, w: W - 32, h: 44 };
      plank(ctx, this.r.mode, R && !R.ok ? 'Chế độ 3D (HD-2D): thiết bị không hỗ trợ WebGL' : `Chế độ 3D (HD-2D): ${on3d ? 'BẬT' : 'TẮT — đang 2D'}`, on3d ? 'primary' : 'wine', { size: 16 });
      if (this.sel === 4) { ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2; ctx.strokeRect(this.r.mode.x - 2.5, this.r.mode.y - 2.5, this.r.mode.w + 5, this.r.mode.h + 5); }
      this.r.mute = { x: X + 16, y: Y + H - 62, w: W - 32, h: 44 };
      plank(ctx, this.r.mute, S.muted ? '🔈 Bật lại âm thanh' : '🔇 Tắt tiếng nhanh (Mute All)', S.muted ? 'primary' : 'wine', { size: 16 });
      if (this.sel === 3) { ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2; ctx.strokeRect(this.r.mute.x - 2.5, this.r.mute.y - 2.5, this.r.mute.w + 5, this.r.mute.h + 5); }
      label(ctx, A.unlocked ? 'Kéo thanh trượt · ↑↓ chọn · ←→ ±5% · Esc đóng' : 'Chạm/bấm bất kỳ để bật âm thanh (trình duyệt chặn tự phát)', X + W / 2, Y + H + 14, { size: 11, align: 'center', color: 'rgba(186,230,253,0.75)', stroke: false, bold: false });
    }
  }

  T.Panels.AudioSettingsPanel = AudioSettingsPanel;
})();
