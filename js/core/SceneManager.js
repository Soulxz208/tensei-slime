/**
 * SceneManager.js — Chuyển cảnh mượt (fade out → tải asset → fade in)
 * -------------------------------------------------------------------
 * Scene chuẩn: TITLE, STORY_CUTSCENE, VILLAGE_HUB, DUNGEON_RUN, LABYRINTH_ENDGAME
 * (+ ASSET_GALLERY chỉ dùng debug)
 *
 * Interface 1 scene (mọi hàm đều tuỳ chọn):
 *   persist: boolean          — true → ghi vào save để "Tiếp Tục" quay lại
 *   preload(params) → [ids]  — model cần tải trước khi vào
 *   enter(params), exit()
 *   update(dt), render(ctx)
 *
 *   SceneManager.change('DUNGEON_RUN', { locationId: 'veldora_cave' })
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  const PRELOAD_TIMEOUT = 12000; // Bước 16: mạng điện thoại chậm → đợi lâu hơn trước khi vào cảnh

  const SceneManager = {
    scenes: {},
    current: null,
    currentName: null,
    currentParams: {},
    // { phase: 'out'|'load'|'in', t, dur, target, params }
    transition: null,
    loadProgress: 0,

    register(name, scene) {
      scene.name = name;
      this.scenes[name] = scene;
    },

    isTransitioning() {
      return !!this.transition;
    },

    change(name, params = {}, opts = {}) {
      if (!this.scenes[name]) {
        console.error(`[SceneManager] Scene "${name}" chưa đăng ký.`);
        return;
      }
      if (this.transition && this.transition.phase !== 'in') return; // đang chuyển
      const dur = opts.fade !== undefined ? opts.fade : 0.35;
      this.transition = { phase: this.current ? 'out' : 'load', t: 0, dur, target: name, params };
      if (!this.current) this._load();
    },

    async _load() {
      const tr = this.transition;
      tr.phase = 'load';
      if (this.current && this.current.exit) {
        try { this.current.exit(); } catch (e) { console.error(e); }
      }
      T.PortraitLayer.hideAll();
      const next = this.scenes[tr.target];
      const ids = next.preload ? next.preload(tr.params) || [] : [];
      this.loadProgress = 0;
      // Bước 8.5: HD Anime VFX của cảnh (Rimuru + đội + Boss) nạp song song trong màn chờ
      let vfx = null;
      try { vfx = T.HDVFX && next.preloadVfx ? T.HDVFX.preloadIds(next.preloadVfx(tr.params) || []) : null; } catch (e) { console.error(e); }
      await Promise.race([
        Promise.all([T.AssetRegistry.preload(ids, (p) => (this.loadProgress = p)), vfx]),
        new Promise((r) => setTimeout(r, PRELOAD_TIMEOUT)), // chậm quá → vào luôn, Greybox thế chỗ
      ]);
      this.current = next;
      this.currentName = tr.target;
      this.currentParams = tr.params;
      try {
        if (next.enter) next.enter(tr.params);
      } catch (e) {
        console.error(`[SceneManager] Lỗi enter("${tr.target}")`, e);
      }
      if (next.persist && T.GameState.data.storyFlags.gameStarted) {
        T.GameState.setProgressScene(tr.target, tr.params);
      }
      T.Input.flush();
      T.events.emit('scene:changed', { name: tr.target, params: tr.params });
      tr.phase = 'in';
      tr.t = 0;
    },

    update(dt) {
      if (T.StoryEngine) T.StoryEngine.update(dt);
      const tr = this.transition;
      if (tr) {
        if (tr.phase === 'out') {
          tr.t += dt;
          if (tr.t >= tr.dur) this._load();
          return;
        }
        if (tr.phase === 'load') return;
        if (tr.phase === 'in') {
          tr.t += dt;
          if (tr.t >= tr.dur) this.transition = null;
        }
      }
      if (this.current && this.current.update) this.current.update(dt);
    },

    render(ctx) {
      T.Input.beginHud(); // HUD/hộp thoại đăng ký lại nút ảo mỗi frame
      if (this.current && this.current.render) {
        ctx.save();
        this.current.render(ctx);
        ctx.restore();
      } else {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
      }
      if (T.StoryEngine) T.StoryEngine.renderOverlay(ctx); // thông báo Đại Hiền Giả luôn trên cùng
      const tr = this.transition;
      if (!tr) return;
      T.Input.beginHud(); // đang chuyển cảnh: không nhận bấm nút HUD
      let a = 1;
      if (tr.phase === 'out') a = Math.min(1, tr.t / Math.max(0.001, tr.dur));
      if (tr.phase === 'in') a = 1 - Math.min(1, tr.t / Math.max(0.001, tr.dur));
      ctx.fillStyle = `rgba(4,5,12,${a})`;
      ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
      if (tr.phase === 'load') {
        ctx.fillStyle = '#9fb4ff';
        ctx.font = '14px "Segoe UI", Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Đang tải... ${Math.round(this.loadProgress * 100)}%`, Config.VIEW_W / 2, Config.VIEW_H / 2);
        ctx.textAlign = 'left';
      }
    },
  };

  T.SceneManager = SceneManager;
})();
