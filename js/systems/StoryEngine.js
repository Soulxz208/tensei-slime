/**
 * StoryEngine.js — Hệ thống cốt truyện, thoại & thông báo Đại Hiền Giả
 * -------------------------------------------------------------------
 *   StoryEngine.say(lines, onDone, opts)  — mở hộp thoại (DialogueBox)
 *   StoryEngine.playCutscene(key)          — chuyển sang STORY_CUTSCENE
 *   StoryEngine.announce(text, opts)       — thông báo giữa màn hình kiểu
 *        《Thông báo》 Đã học được kỹ năng Thủy Nhận!   (toast mảnh ≤44px, ~1.4s, gộp trùng / gộp lên cấp)
 *   StoryEngine.currentObjective()          — mục tiêu hiện tại (Nhật Ký / HUD)
 *   StoryEngine.journal()                   — dữ liệu cho bảng Nhật Ký Cốt Truyện
 *
 * Tự nghe sự kiện: skill:absorbed · player:levelup · chapter:unlocked ·
 * tempest:levelup → phát thông báo Đại Hiền Giả.
 * renderOverlay(ctx) được SceneManager gọi SAU mọi scene → luôn nằm trên cùng.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const FONT = '"Segoe UI", Tahoma, sans-serif';
  const TOAST_DUR = 1.4; // giây
  const TOAST_MAX = 2.0; // thông báo nào xin lâu hơn cũng bị cắt về đây
  const TOAST_Y = 52; // ngay dưới thanh máu Boss

  const StoryEngine = {
    queue: [],
    current: null,

    init() {
      T.events.on('skill:absorbed', ({ id }) => {
        const s = T.DataTables.skill(id);
        if (s) this.announce(`Đã học được kỹ năng ${s.name}!`, { icon: s.icon || '✦', sub: s.type === 'active' ? 'Đã gắn vào thanh kỹ năng.' : 'Kỹ năng nội tại — luôn có hiệu lực.' });
      });
      T.events.on('player:levelup', ({ level, gained }) => this._levelToast(level, gained));
      T.events.on('chapter:unlocked', ({ chapter }) => {
        const def = T.DataTables.chapterDef(chapter);
        this.announce(`Đã mở ${def ? def.title : 'Chương ' + chapter}`, { icon: '📖' });
      });
      T.events.on('tempest:levelup', ({ level }) => this.announce(`Làng Tempest đạt cấp ${level}!`, { icon: '🏘' }));
    },

    say(lines, onDone, opts) {
      T.DialogueBox.open(lines, onDone, opts);
    },

    playCutscene(key) {
      T.SceneManager.change('STORY_CUTSCENE', { key }, { fade: 0.6 });
    },

    /**
     * Thông báo Đại Hiền Giả — TOAST MẢNH (cao tối đa 44px), tự biến mất sau ~1.4s, nằm ngay dưới
     * thanh máu Boss, không che nhân vật. opts: { icon, sub, title, dur, kind }
     *  - Thông báo trùng nội dung đang hiện/đang chờ → gộp (làm mới thời gian).
     *  - kind 'levelup': lên nhiều cấp liên tiếp gộp thành 1 toast "Lv.a → Lv.b".
     *  - Hàng chờ tối đa 3 toast; đầy thì bỏ toast cũ nhất.
     */
    announce(text, opts = {}) {
      const toast = { text, icon: opts.icon || '📘', sub: opts.sub || '', title: opts.title || 'Thông báo', kind: opts.kind || null, t: 0, dur: Math.min(opts.dur || TOAST_DUR, TOAST_MAX) };
      const same = (x) => x && x.text === text;
      if (same(this.current)) { this.current.t = Math.min(this.current.t, 0.3); return; }
      const dup = this.queue.find(same);
      if (dup) return;
      this.queue.push(toast);
      while (this.queue.length > 3) this.queue.shift();
    },

    /** Lên cấp: gộp mọi lần lên cấp liên tiếp thành 1 thông báo duy nhất "Cấp độ tăng Lv.a → Lv.b!". */
    _levelToast(level, gained) {
      const mk = (from, to) => ({ from, to, text: to - from > 1 ? `Cấp độ tăng Lv.${from} → Lv.${to}!` : `Cấp độ tăng lên Lv.${to}!` });
      const live = (this.current && this.current.kind === 'levelup' && this.current) || this.queue.find((q) => q.kind === 'levelup');
      if (live) {
        Object.assign(live, mk(live.from, level));
        live.t = Math.min(live.t, 0.3); // làm mới thời gian hiển thị
        return;
      }
      const m = mk(level - (gained || 1), level);
      this.announce(m.text, { icon: '⬆', sub: 'HP / MP đã hồi đầy.', kind: 'levelup' });
      const t = this.queue[this.queue.length - 1];
      if (t) { t.from = m.from; t.to = m.to; }
    },

    update(dt) {
      if (!this.current && this.queue.length) this.current = this.queue.shift();
      const c = this.current;
      if (!c) return;
      c.t += dt;
      if (c.t >= c.dur) this.current = null;
    },

    renderOverlay(ctx) {
      const c = this.current;
      if (!c) return;
      const a = Math.min(1, c.t / 0.18, (c.dur - c.t) / 0.25);
      const slide = (1 - Math.min(1, c.t / 0.18)) * -10;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = `bold 15px ${FONT}`;
      const modal = !!(T.UI && T.UI.panel);
      const hasSub = !!c.sub && !modal; // Modal đang mở → bản 1 dòng gọn
      const h = hasSub ? 44 : 30;
      const text = T.HudIcons ? T.HudIcons.strip(c.text) : c.text;
      const w = Math.min(520, Math.max(240, ctx.measureText(text).width + 64));
      // Bước 13: ngay dưới thanh máu Boss; khi có Modal → SÁT MÉP TRÊN màn hình (không bao giờ đè nút cạnh dưới bảng)
      const x = Math.round((Config.VIEW_W - w) / 2), y = Math.round((modal ? 2 : TOAST_Y) + slide);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(20,60,110,0.92)');
      g.addColorStop(1, 'rgba(8,24,52,0.92)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#8fdcff';
      ctx.fillRect(x, y, 3, h); // vạch nhấn của Đại Hiền Giả
      ctx.strokeStyle = 'rgba(143,220,255,0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      if (T.HudIcons) T.HudIcons.draw(ctx, T.HudIcons.iconFor(c.icon), x + 20, y + (hasSub ? 15 : h / 2), 16, { tint: '#38BDF8' });
      ctx.fillText(text, x + w / 2 + 8, y + (hasSub ? 15 : h / 2));
      if (hasSub) {
        ctx.font = `11px ${FONT}`;
        ctx.fillStyle = '#bfeaff';
        let sub = c.sub;
        while (sub.length > 4 && ctx.measureText(sub).width > w - 20) sub = sub.slice(0, -2);
        ctx.fillText(sub === c.sub ? sub : sub + '…', x + w / 2, y + 33);
      }
      ctx.restore();
    },

    // ---------------- Nhật ký ----------------
    _storyQuests() {
      const maxC = T.GameState.data.progress.maxChapter;
      return (T.DataTables.quests().story || []).filter((q) => (q.chapter || 1) <= maxC);
    },
    /** { name, desc, hint, state: 'active'|'claim' } hoặc null nếu đã xong hết. */
    currentObjective() {
      const G = T.GameState.data;
      for (const q of this._storyQuests()) {
        if (!G.storyFlags[q.completeFlag]) return { ...q, state: 'active' };
      }
      for (const q of this._storyQuests()) {
        if (!G.quests.claimed[q.id]) return { ...q, state: 'claim', hint: 'Đến Bảng Nhiệm Vụ của Rigurd để nhận thưởng.' };
      }
      return null;
    },
    journal() {
      const G = T.GameState.data;
      const quests = this._storyQuests().map((q) => ({
        ...q,
        state: G.quests.claimed[q.id] ? 'claimed' : G.storyFlags[q.completeFlag] ? 'done' : 'active',
      }));
      const cutscenes = [];
      const chs = (T.DataTables.raw.chapters && T.DataTables.raw.chapters.chapters) || {};
      for (const ch of Object.values(chs)) {
        for (const [key, c] of Object.entries(ch.cutscenes || {})) {
          if (G.storyFlags[`cutscene_${key}`]) cutscenes.push({ key, title: c.title || key, first: (c.lines[0] || {}).text || '' });
        }
      }
      return { objective: this.currentObjective(), quests, cutscenes };
    },
  };

  T.StoryEngine = StoryEngine;
})();
