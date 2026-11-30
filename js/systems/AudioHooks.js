/**
 * AudioHooks.js — Bước 9: nối AudioManager / VoiceManager vào cảnh & sự kiện game
 * ------------------------------------------------------------------------------
 *   BGM theo cảnh: Title → title · Làng → village · Ải / Mê Cung / Tài Nguyên → dungeon
 *                  Boss còn sống (Boss ải, Thủ Hộ Mê Cung, Walpurgis…) hoặc Đột Kích Bát Tinh → boss
 *   Sự kiện: thông báo Đại Hiền Giả → "Ting!" · học kỹ năng → 告。スキルを獲得しました。
 *            Đặt Tên / tiến hoá → naming_evolve + 告。進化を開始します。 · lên cấp → level_up
 *            đổi trang bị → ui_equip · bấm trong bảng UI / hộp thoại → ui_click
 *   Tiện ích: T.AudioHooks.step(st, x, y, isSlime) — tiếng bước chân theo mặt đất (cỏ / đá / slime)
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const SCENE_BGM = {
    TITLE: 'title', VILLAGE_HUB: 'village',
    DUNGEON_RUN: 'dungeon', LABYRINTH_ENDGAME: 'dungeon', RESOURCE_RUN: 'dungeon', WORLD: 'dungeon',
    OCTAGRAM_RAID: 'boss',
  };
  const STONE_STYLES = new Set(['cave', 'marble', 'ember']);

  const Hooks = {
    base: null,

    init() {
      const A = T.Audio, V = T.Voice;
      A.init();
      T.events.on('scene:changed', (e) => {
        const b = SCENE_BGM[e.name];
        if (b) this.base = b;
        else if (!this.base) this.base = 'title'; // cutscene mở đầu
        this._updateBgm();
      });
      setInterval(() => this._updateBgm(), 300);
      T.events.on('skill:absorbed', () => V.sage('notice_skill'));
      T.events.on('chapter:unlocked', () => setTimeout(() => V.sage('notice_analysis'), 400)); // Bước 11: thông báo cốt truyện
      T.events.on('naming:done', () => { A.sfx('naming_evolve', { gap: 1 }); setTimeout(() => V.sage('notice_evolve'), 350); });
      T.events.on('player:levelup', () => A.sfx('level_up', { gap: 0.5 }));
      T.events.on('state:changed', (e) => { if (e.reason === 'equipment') A.sfx('ui_equip', { gap: 0.2 }); });
      // Mọi thông báo Đại Hiền Giả → tiếng chuông "Ting!"
      const SE = T.StoryEngine;
      if (SE && SE.announce && !SE._audioWrapped) {
        const orig = SE.announce;
        SE.announce = function (...args) { A.sfx('great_sage_ping', { gap: 0.3 }); return orig.apply(this, args); };
        SE._audioWrapped = true;
      }
      // Bấm trong bảng UI / hộp thoại
      window.addEventListener('pointerdown', (e) => {
        if (e.target && e.target.tagName === 'CANVAS' && (T.UI.panel || (T.DialogueBox && T.DialogueBox.active))) A.sfx('ui_click', { gap: 0.06 });
      }, true);
    },

    /** BGM mục tiêu: nền của cảnh, đổi sang 'boss' khi còn Boss sống trong ải. */
    _updateBgm() {
      if (!this.base) return;
      let id = this.base;
      const SM = T.SceneManager, st = SM.current && SM.current.st;
      if (id === 'dungeon' && st && st.actors && st.actors.some((a) => a.boss && !a.dead && !a.hidden)) id = 'boss';
      T.Audio.playBgm(id);
    },

    /** Mặt đất tại (x, y) px: 'grass' | 'stone'. */
    surface(st, x, y) {
      const m = st && st.map;
      if (!m) return 'grass';
      const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
      const id = (m.ground && m.ground[ty * m.w + tx]) || '';
      if (/bridge|plaza|path|stone|marble|cave|brick/.test(id)) return 'stone';
      if (/grass|jura|forest|swamp|steppe/.test(id)) return 'grass';
      return STONE_STYLES.has(m.groundStyle) ? 'stone' : 'grass';
    },
    step(st, x, y, slime) {
      T.Audio.sfx(slime ? 'walk_slime' : this.surface(st, x, y) === 'stone' ? 'walk_stone' : 'walk_grass', { vol: slime ? 0.7 : 0.55, gap: 0.12 });
    },
  };

  T.AudioHooks = Hooks;
})();
