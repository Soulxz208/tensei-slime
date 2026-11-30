/**
 * StoryCutsceneScene.js — STORY_CUTSCENE
 * params: { chapter?: 'ch1', key: 'prologue' }
 * Đọc kịch bản từ data/chapters.json, chạy DialogueBox (có portrait cho
 * nhân vật đã đặt tên), rồi thực thi onComplete:
 *   setFlags · grantSkills · form · gotoScene + params
 * [HOOK BƯỚC 2+] thêm "actions" trong từng dòng (rung màn hình, hiện sprite,
 * di chuyển nhân vật, âm thanh...) — đọc line.action tại _onLine().
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  const StoryCutsceneScene = {
    persist: true, // Tiếp Tục giữa cutscene → phát lại cutscene đó
    cut: null,
    t: 0,
    stars: [],

    preload(params) {
      const cut = this._resolve(params);
      const ids = new Set();
      for (const l of (cut && cut.lines) || []) {
        const c = l.speaker && T.DataTables.character(l.speaker);
        if (c && c.modelId) ids.add(c.modelId);
      }
      return [...ids];
    },

    _resolve(params) {
      if (params.chapter) return T.DataTables.cutscene(params.chapter, params.key);
      const f = T.DataTables.findCutscene(params.key);
      return f ? f.cutscene : null;
    },

    enter(params) {
      this.t = 0;
      this.params = params;
      this.cut = this._resolve(params);
      this.stars = Array.from({ length: 40 }, () => ({ x: Math.random() * Config.VIEW_W, y: Math.random() * Config.VIEW_H, p: Math.random() * 6 }));
      if (!this.cut) {
        console.error('[Cutscene] Không tìm thấy cutscene', params);
        T.SceneManager.change('VILLAGE_HUB', { locationId: 'tempest_village' });
        return;
      }
      T.StoryEngine.say(this.cut.lines, () => this.finish(), { mode: 'stage' });
    },

    exit() {
      if (T.DialogueBox.active) {
        T.DialogueBox.onDone = null;
        T.DialogueBox.close();
      }
    },

    finish() {
      const G = T.GameState;
      const oc = this.cut.onComplete || {};
      if (oc.setFlags) G.setFlags(oc.setFlags);
      for (const s of oc.grantSkills || []) G.absorbSkill(s); // → thông báo Đại Hiền Giả (StoryEngine)
      if (oc.form) G.setForm(oc.form);
      G.setFlag(`cutscene_${this.params.key}`, true);
      if (oc.gotoScene) T.SceneManager.change(oc.gotoScene, oc.params || {}, { fade: 0.6 });
      else T.SceneManager.change('VILLAGE_HUB', { locationId: 'tempest_village' });
    },

    update(dt) {
      this.t += dt;
      T.DialogueBox.update(dt);
    },

    render(ctx) {
      const W = Config.VIEW_W, H = Config.VIEW_H;
      ctx.fillStyle = (this.cut && this.cut.background) || '#05060c';
      ctx.fillRect(0, 0, W, H);
      for (const s of this.stars) {
        ctx.globalAlpha = 0.2 + 0.3 * Math.sin(this.t * 1.5 + s.p);
        ctx.fillStyle = '#9fd8ff';
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }
      ctx.globalAlpha = 1;

      // Sprite người đang nói ở giữa màn (nếu có model) — sân khấu đơn giản
      const line = T.DialogueBox.active ? T.DialogueBox.lines[T.DialogueBox.index] : null;
      const c = line && line.speaker && T.DataTables.character(line.speaker);
      if (c && c.modelId) {
        const model = c.modelId === 'rimuru_slime' && T.GameState.data.player.form === 'human' ? 'rimuru_human' : c.modelId;
        const [, h] = T.AssetRegistry.getSize(model);
        const scale = h >= 64 ? 3 : 4;
        T.SpriteRenderer.drawActor(ctx, {
          modelId: model, x: W / 2, y: 330, scale, view: 'front', state: 'idle',
          frame: Math.floor(this.t * 6) % 4, showLabel: false,
        });
      }
      T.DialogueBox.render(ctx);
    },
  };

  T.SceneManager.register('STORY_CUTSCENE', StoryCutsceneScene);
})();
