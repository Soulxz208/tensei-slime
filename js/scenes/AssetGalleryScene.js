/**
 * AssetGalleryScene.js — (Debug) Xem toàn bộ model đã đăng ký
 * -----------------------------------------------------------
 * Kiểm tra nhanh: ảnh thật vs Greybox, kích thước khung, 2 góc nhìn,
 * 3 trạng thái, flipX và vị trí gắn vũ khí theo tay phải.
 *   1/2/3: idle/walk/attack · V: front/back · F: flipX · W: bật/tắt vũ khí (vũ khí riêng theo owner_id)
 *   ←/→: trang · Esc: quay lại
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  const COLS = 6, ROWS = 2, CELL_W = 150, CELL_H = 200;

  const AssetGalleryScene = {
    persist: false,
    preload() {
      return T.AssetRegistry.list().filter((m) => m.real).map((m) => m.id);
    },
    enter() {
      this.items = T.AssetRegistry.list();
      this.page = 0;
      this.state = 'idle';
      this.view = 'front';
      this.flip = false;
      this.weapon = true;
      this.t = 0;
    },
    update(dt) {
      this.t += dt;
      const I = T.Input;
      if (I.wasPressed('Digit1')) { this.state = 'idle'; this.t = 0; }
      if (I.wasPressed('Digit2')) { this.state = 'walk'; this.t = 0; }
      if (I.wasPressed('Digit3')) { this.state = 'attack'; this.t = 0; }
      if (I.wasPressed('KeyV')) this.view = this.view === 'front' ? 'back' : 'front';
      if (I.wasPressed('KeyF')) this.flip = !this.flip;
      if (I.wasPressed('KeyW')) this.weapon = !this.weapon;
      const pages = Math.ceil(this.items.length / (COLS * ROWS));
      if (I.wasPressed('ArrowRight') || I.wasPressed('KeyD')) this.page = (this.page + 1) % pages;
      if (I.wasPressed('ArrowLeft') || I.wasPressed('KeyA')) this.page = (this.page - 1 + pages) % pages;
      if (I.wasPressed('cancel')) {
        const G = T.GameState;
        if (G.data.storyFlags.gameStarted && G.data.progress.scene !== 'TITLE') {
          T.SceneManager.change(G.data.progress.scene, G.data.progress.sceneParams);
        } else T.SceneManager.change('TITLE', {});
      }
    },
    render(ctx) {
      const W = Config.VIEW_W, H = Config.VIEW_H;
      ctx.fillStyle = '#14172a';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 16px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'top';
      const per = COLS * ROWS;
      const pages = Math.ceil(this.items.length / per);
      const real = this.items.filter((i) => i.real).length;
      ctx.fillText(`ASSET GALLERY — ${real} model ảnh thật · ${this.items.length - real} Greybox · trang ${this.page + 1}/${pages}`, 20, 14);
      ctx.font = '12px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#aab4e0';
      ctx.fillText(`1/2/3: ${this.state.toUpperCase()} · V: ${this.view} · F: flipX=${this.flip} · W: vũ khí=${this.weapon} · ←/→ trang · Esc: thoát`, 20, 36);

      const slice = this.items.slice(this.page * per, this.page * per + per);
      slice.forEach((m, i) => {
        const cx = 20 + (i % COLS) * (CELL_W + 6);
        const cy = 64 + Math.floor(i / COLS) * (CELL_H + 12);
        // Nền ô kẻ caro để thấy rõ nền trong suốt
        ctx.fillStyle = m.real ? '#20253f' : '#3a2030';
        ctx.fillRect(cx, cy, CELL_W, CELL_H);
        const info = T.AssetRegistry.getAnimInfo(m.id, this.view, this.state);
        let frame = Math.floor(this.t * info.fps);
        frame = info.loop ? frame % info.frameCount : Math.min(frame % (info.frameCount + 4), info.frameCount - 1);
        const scale = m.size[1] >= 64 ? 2 : m.size[1] >= 48 ? 2 : 3;
        T.SpriteRenderer.drawActor(ctx, {
          modelId: m.id, x: cx + CELL_W / 2, y: cy + 150, scale,
          view: this.view, flipX: this.flip, state: this.state, frame,
          weaponSprite: this.weapon ? T.AssetRegistry.weaponForOwner(m.id) || (m.humanoid ? 'rimuru_tempest_katana' : null) : null, showLabel: false,
        });
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px "Segoe UI", Tahoma, sans-serif';
        ctx.fillText(m.id, cx + 6, cy + 156);
        ctx.font = '10px "Segoe UI", Tahoma, sans-serif';
        ctx.fillStyle = m.real ? '#8fe3a0' : '#ff9ab0';
        ctx.fillText(`${m.real ? 'ẢNH THẬT' : 'GREYBOX'} ${m.size[0]}×${m.size[1]}`, cx + 6, cy + 172);
        ctx.fillStyle = '#aab4e0';
        ctx.fillText(m.humanoid ? `tay: ${m.handsSource || 'mặc định'}` : 'không tay', cx + 6, cy + 185);
      });
    },
  };

  T.SceneManager.register('ASSET_GALLERY', AssetGalleryScene);
})();
