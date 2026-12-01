/**
 * MagicSense.js — Bước 18: hiệu ứng "Cảm Nhận Ma Lực" (Magic Sense)
 * ------------------------------------------------------------------
 * Chạm vào vùng trống của màn hình (cảm ứng, không trúng nút / joystick) khi đang ở Làng hoặc trong ải:
 *   · cả khung cảnh tối nhẹ (xanh đêm) trong ~1.8s rồi sáng lại dần
 *   · mọi MODEL (Rimuru, đồng đội, NPC, quái) được vẽ lại phía trên lớp tối → vẫn sáng rõ, kèm viền sáng ma lực mảnh
 *   · sóng cảm nhận màu lam lan ra từ Rimuru; Đại Hiền Giả "告。魔力感知…" (hồi 12s)
 * LayeredRenderer gọi MagicSense.render(ctx, sc) ngay sau lớp L2 (Y-sort).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const SCENES = new Set(['VILLAGE_HUB', 'DUNGEON_RUN', 'LABYRINTH_ENDGAME', 'RESOURCE_RUN', 'OCTAGRAM_RAID', 'WORLD']);
  const HOLD = 1.8, FADE_IN = 0.15, FADE_OUT = 0.5, DIM = 0.45;

  const MagicSense = {
    k: 0, last: -99, pulseAt: -99, _t: 0, _voiceAt: -99,
    init() {
      T.events.on('input:worldtap', (e) => {
        if (e.type !== 'touch') return;
        const SM = T.SceneManager;
        if (!SCENES.has(SM.currentName) || SM.isTransitioning()) return;
        if ((T.UI && T.UI.panel) || (T.DialogueBox && T.DialogueBox.active)) return;
        this.trigger();
      });
    },
    trigger() {
      const now = performance.now() / 1000;
      if (now - this.last > HOLD) this.pulseAt = now; // sóng mới khi bắt đầu lượt cảm nhận
      this.last = now;
      if (T.Audio) T.Audio.sfx('great_sage_ping', { gap: 0.4, vol: 0.5 });
      if (now - this._voiceAt > 12 && T.Voice && T.Voice.sage('notice_magic_sense')) this._voiceAt = now;
    },
    _update() {
      const now = performance.now() / 1000;
      const dt = Math.min(0.1, Math.max(0, now - (this._t || now)));
      this._t = now;
      const on = now - this.last < HOLD;
      this.k = on ? Math.min(1, this.k + dt / FADE_IN) : Math.max(0, this.k - dt / FADE_OUT);
      return now;
    },
    render(ctx, sc) {
      const now = this._update();
      const r3d = T.R3D && T.R3D.used; // Bước 19: 3D → tối ánh sáng thế giới, standee nhân vật (unlit) vẫn sáng
      if (r3d) T.R3D.senseK = this.k;
      if (this.k <= 0) return;
      const { Config } = T;
      const W = Config.VIEW_W, H = Config.VIEW_H, cam = sc.camera;
      ctx.save();
      // 1) khung cảnh tối nhẹ (2D: phủ màn; 3D: giảm đèn trong renderer3d)
      if (!r3d) {
        ctx.fillStyle = `rgba(6,10,30,${DIM * this.k})`;
        ctx.fillRect(0, 0, W, H);
      }
      // 2) sóng cảm nhận lan ra từ Rimuru
      const p = sc.actors.find((a) => a.kind === 'player');
      const age = now - this.pulseAt;
      if (p && age < 1.1) {
        const sp = cam.toScreen(p.x, p.y - 12);
        const r = 20 + age * 520;
        ctx.globalAlpha = (1 - age / 1.1) * this.k;
        ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y, r, r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(56,189,248,0.5)'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y, r * 0.92, r * 0.92 * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      if (r3d) return;
      // 3) model vẽ lại trên lớp tối (giữ sáng) — theo thứ tự Y, viền sáng ma lực mảnh phía sau
      const list = sc.actors.filter((a) => !a.hidden && !a.dead).sort((a, b) => a.y - b.y);
      const dummy = [];
      for (const a of list) {
        // quầng ma lực mềm sau lưng model (gradient rẻ — không dùng ctx.filter cho mượt trên điện thoại)
        const sp = cam.toScreen(a.x, a.y - 14);
        const rr = 34 + (a.boss ? 24 : 0);
        const g = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, rr);
        const col = a.kind === 'monster' ? '251,113,133' : '125,211,252';
        g.addColorStop(0, `rgba(${col},${0.32 * this.k})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(sp.x - rr, sp.y - rr, rr * 2, rr * 2);
        ctx.save();
        try { a.draw(ctx, cam, dummy); } catch (e) { /* bỏ qua */ }
        ctx.restore();
      }
    },
  };
  T.MagicSense = MagicSense;
})();
