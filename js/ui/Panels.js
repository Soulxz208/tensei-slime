/**
 * Panels.js — Bảng UI dạng modal trên canvas (Làng Hub)
 * -----------------------------------------------------
 *   T.UI.open(panel) / T.UI.close() / T.UI.update(dt) → true nếu đang mở
 *   StageSelectPanel  — Cổng Phụ Bản: chọn Chương & Ải
 *   QuestBoardPanel   — Bảng Nhiệm Vụ: cốt truyện + săn quái lặp lại
 *   InfoPanel         — Pha Chế / Mê Cung (nội dung + nút)
 *   (Bước 5: EquipmentPanel, InventoryPanel, ForgePanel, PartyPanel, NamingCeremony → GearPanels.js)
 * Điều khiển: ↑↓ chọn · ←→ đổi cột/tab · Enter xác nhận · Esc đóng · chuột.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const FONT = '"Segoe UI", Tahoma, sans-serif';

  // ---------------- Vẽ chung ----------------
  // Bước 8.3: theme Tempest Azure × Raphael (dùng chung bộ vẽ T.RpgUI của RpgPanels.js)
  function frame(ctx, x, y, w, h, title) {
    const U = T.RpgUI;
    ctx.fillStyle = 'rgba(2,6,18,0.62)';
    ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
    U.wood(ctx, x, y, w, h);
    // dải tiêu đề
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(2,132,199,0.55)');
    g.addColorStop(1, 'rgba(2,132,199,0.05)');
    ctx.fillStyle = g;
    ctx.fillRect(x + 8, y + 6, w - 16, 34);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(x + 8, y + 40, 48, 2);
    ctx.fillStyle = 'rgba(56,189,248,0.6)';
    ctx.fillRect(x + 58, y + 40, w - 66, 1);
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#020617';
    ctx.strokeText(title, x + 18, y + 23);
    ctx.fillText(title, x + 18, y + 23);
    // Nút ✕ đóng (Đỏ rượu Ma Vương) — Esc cũng đóng
    U.closeX(ctx, { x: x + w - 46, y: y + 6, w: 38, h: 32 });
    // Bước 13: nút ✕ bấm được (chuột/cảm ứng) — vùng chạm nới rộng 10px cho màn hình điện thoại
    UI._closeR = { x: x + w - 56, y: y - 4, w: 58, h: 52 };
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = 'rgba(186,230,253,0.6)';
    ctx.textAlign = 'right';
    if (!T.Input.usingTouch()) ctx.fillText('Esc', x + w - 54, y + 23);
    ctx.textAlign = 'left';
  }
  function row(ctx, r, text, { selected, disabled, right, sub, color } = {}) {
    const U = T.RpgUI;
    U.plank(ctx, r, '', selected ? 'primary' : 'dark', { disabled: false });
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = disabled ? 'rgba(203,213,225,0.35)' : selected && !color ? '#ffffff' : color || '#E2E8F0';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, r.x + 10, r.y + (sub ? r.h / 2 - 7 : r.h / 2));
    if (sub) {
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = disabled ? 'rgba(148,163,184,0.35)' : selected ? 'rgba(224,242,254,0.9)' : 'rgba(148,163,184,0.95)';
      ctx.fillText(sub, r.x + 10, r.y + r.h / 2 + 9);
    }
    if (right) {
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = disabled ? 'rgba(203,213,225,0.35)' : '#FBBF24';
      ctx.fillText(right, r.x + r.w - 10, r.y + r.h / 2);
      ctx.textAlign = 'left';
    }
  }
  function textBlock(ctx, lines, x, y, w, lh = 20) {
    ctx.font = `14px ${FONT}`;
    ctx.textBaseline = 'top';
    let yy = y;
    for (const ln of lines) {
      const obj = typeof ln === 'string' ? { t: ln } : ln;
      ctx.font = `${obj.bold ? 'bold ' : ''}${obj.size || 14}px ${FONT}`;
      ctx.fillStyle = obj.color || '#E2E8F0';
      // xuống dòng đơn giản
      const words = obj.t.split(' ');
      let cur = '';
      for (const wd of words) {
        const test = cur ? cur + ' ' + wd : wd;
        if (ctx.measureText(test).width > w && cur) { ctx.fillText(cur, x, yy); yy += lh; cur = wd; }
        else cur = test;
      }
      ctx.fillText(cur, x, yy);
      yy += lh + (obj.gap || 0);
    }
    return yy;
  }
  const hit = (r, m) => r && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
  function rewardText(r) {
    if (!r) return '';
    const parts = [];
    if (r.exp) parts.push(`${r.exp} EXP`);
    if (r.gold) parts.push(`${r.gold} Vàng`);
    if (r.magicules) parts.push(`${r.magicules} Ma Tố`);
    if (r.tempestXp) parts.push(`${r.tempestXp} XP Làng`);
    for (const it of r.items || []) parts.push(`${(T.DataTables.item(it.id) || {}).name || it.id} ×${it.qty || 1}`);
    return parts.join(' · ');
  }

  // ---------------- Quản lý ----------------
  const UI = {
    panel: null,
    open(p) {
      this.panel = p;
      // Bước 8.3: ẩn hoàn toàn gợi ý nổi (vd "Đi tới Cổng Phụ Bản…") khi mở cửa sổ Modal
      const stage = document.getElementById('stage');
      if (stage) stage.classList.add('ui-modal');
      document.querySelectorAll('#toast-layer .toast').forEach((el) => el.remove());
      T.Input.flush();
      if (p.onOpen) p.onOpen();
    },
    close() {
      const p = this.panel;
      this.panel = null;
      const stage = document.getElementById('stage');
      if (stage) stage.classList.remove('ui-modal');
      if (p && p.onClose) p.onClose();
      T.Input.flush();
    },
    update(dt) {
      if (!this.panel) return false;
      const I = T.Input;
      // Bảng có popup con (Túi đồ, Cổng Thám Hiểm): Esc đóng popup trước
      if (I.wasPressed('cancel')) { if (!(this.panel.onCancel && this.panel.onCancel())) this.close(); return true; }
      return T.Wide.run(null, () => {
        if (this._closeR && I.mouse.clicked && hit(this._closeR, I.mouse)) { this.close(); return true; } // Bước 13: nút ✕ của khung
        this.panel.update(dt, I);
        return true;
      });
    },
    render(ctx) {
      this._closeR = null; // khung frame() vẽ trong lượt này sẽ đặt lại
      if (!this.panel) return;
      // Bước 16: màn hình rộng → phủ tối 2 dải bên, bảng vẽ trong khung 960 ở giữa
      const ox = T.Wide.ox();
      if (ox > 0) {
        ctx.fillStyle = 'rgba(2,6,18,0.62)';
        ctx.fillRect(0, 0, ox, Config.VIEW_H);
        ctx.fillRect(ox + 960, 0, Config.VIEW_W - ox - 960, Config.VIEW_H);
      }
      T.Wide.run(ctx, () => this.panel && this.panel.render(ctx));
    },
  };

  // =====================================================================
  //  CỔNG PHỤ BẢN — Chọn Chương & Ải
  // =====================================================================
  class StageSelectPanel {
    constructor() {
      this.col = 0; // 0 = chương, 1 = ải
      this.ch = 0;
      this.st = 0;
      this.rects = { ch: [], st: [], go: null };
    }
    onOpen() {
      const chs = T.DataTables.chapterNumbers();
      this.chapters = chs;
      const maxC = T.GameState.data.progress.maxChapter;
      this.ch = Math.max(0, chs.indexOf(Math.min(maxC, chs[chs.length - 1])));
      this.st = this._firstOpenStage();
    }
    _stages() {
      const def = T.DataTables.chapterDef(this.chapters[this.ch]);
      return (def && def.stages) || [];
    }
    _firstOpenStage() {
      const st = this._stages();
      const i = st.findIndex((s) => T.GameState.isStageUnlocked(s.id) && !T.GameState.isStageCleared(s.id));
      return i >= 0 ? i : 0;
    }
    _chapterOpen(n) {
      return n <= T.GameState.data.progress.maxChapter;
    }
    _start() {
      const s = this._stages()[this.st];
      if (!s) return;
      if (!T.GameState.isStageUnlocked(s.id)) {
        T.toast(`🔒 ${T.GameState.stageLockReason(s.id)}`);
        return;
      }
      UI.close();
      T.SceneManager.change('DUNGEON_RUN', { stageId: s.id, floor: 1 }, { fade: 0.5 });
    }
    update(dt, I) {
      const stages = this._stages();
      if (I.wasPressed('left')) this.col = 0;
      if (I.wasPressed('right') && stages.length) this.col = 1;
      if (I.wasPressed('up') || I.wasPressed('down')) {
        const d = I.wasPressed('up') ? -1 : 1;
        if (this.col === 0) {
          this.ch = (this.ch + d + this.chapters.length) % this.chapters.length;
          this.st = this._firstOpenStage();
        } else if (stages.length) this.st = (this.st + d + stages.length) % stages.length;
      }
      if (I.wasPressed('Enter') || I.wasPressed('Space')) {
        if (this.col === 0) { if (stages.length) this.col = 1; } else this._start();
      }
      const m = I.mouse;
      if (m.clicked) {
        this.rects.ch.forEach((r, i) => { if (hit(r, m)) { this.ch = i; this.col = 0; this.st = this._firstOpenStage(); } });
        this.rects.st.forEach((r, i) => { if (hit(r, m)) { if (this.col === 1 && this.st === i) this._start(); this.st = i; this.col = 1; } });
        if (hit(this.rects.go, m)) this._start();
      }
    }
    render(ctx) {
      const X = 90, Y = 50, W = 780, H = 440;
      frame(ctx, X, Y, W, H, '⛩ Cổng Phụ Bản — Chọn Chương & Ải');
      const G = T.GameState;
      this.rects.ch = this.chapters.map((n, i) => {
        const r = { x: X + 14, y: Y + 54 + i * 46, w: 250, h: 40 };
        const def = T.DataTables.chapterDef(n);
        const open = this._chapterOpen(n);
        const title = def.title.replace(/^Chương \d+ — /, '');
        row(ctx, r, `${open ? '' : '🔒 '}Chương ${n}`, { selected: i === this.ch, disabled: !open, sub: `${title}${def.levels ? ' · ' + def.levels : ''}` });
        return r;
      });
      const stages = this._stages();
      const n = this.chapters[this.ch];
      const sx = X + 280, sw = W - 294;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillStyle = '#9fe3ff';
      ctx.textBaseline = 'top';
      ctx.fillText(T.DataTables.chapterDef(n).title, sx, Y + 54);
      if (!stages.length) {
        textBlock(ctx, [{ t: 'Nội dung chương này sẽ được bổ sung ở các bước sau.', color: '#aab4e0' }], sx, Y + 86, sw);
        this.rects.st = [];
        this.rects.go = null;
        return;
      }
      this.rects.st = stages.map((s, i) => {
        const r = { x: sx, y: Y + 82 + i * 50, w: sw, h: 44 };
        const unlocked = G.isStageUnlocked(s.id);
        const cleared = G.isStageCleared(s.id);
        const theme = (T.DataTables.theme(s.theme) || {}).name || s.theme;
        row(ctx, r, `${unlocked ? '' : '🔒 '}Ải ${s.id} · ${s.name}`, {
          selected: this.col === 1 && i === this.st, disabled: !unlocked,
          sub: `${theme} · ${s.floors} tầng · Lv đề nghị ${s.recommendedLevel || 1}${s.boss ? ' · BOSS' : ''}`,
          right: cleared ? `✓ ×${G.data.progress.clearedStages[s.id]}` : '',
          color: s.boss ? '#ffb0b8' : undefined,
        });
        return r;
      });
      // Chi tiết ải đang chọn
      const s = stages[this.st];
      if (s) {
        const dy = Y + 82 + stages.length * 50 + 10;
        const mons = (s.monsters || []).map((id) => (T.DataTables.monster(id) || {}).name || id).join(', ');
        const lines = [
          { t: `Quái: ${mons}`, color: '#c9d2f0' },
          s.boss ? { t: `Boss: ${(T.DataTables.monster(s.boss) || {}).name}`, color: '#ffb0b8' } : null,
          s.onClear && s.onClear.reward ? { t: `Thưởng: ${rewardText(s.onClear.reward)}`, color: '#ffd86b' } : null,
          !G.isStageUnlocked(s.id) ? { t: `🔒 ${G.stageLockReason(s.id)}`, color: '#ff9ab0' } : null,
        ].filter(Boolean);
        textBlock(ctx, lines, sx, dy, sw, 19);
        const go = { x: X + W - 190, y: Y + H - 56, w: 176, h: 42 };
        row(ctx, go, G.isStageUnlocked(s.id) ? '▶ Xuất Phát (Enter)' : '🔒 Chưa mở', { selected: this.col === 1, disabled: !G.isStageUnlocked(s.id) });
        this.rects.go = go;
      }
    }
  }

  // =====================================================================
  //  BẢNG NHIỆM VỤ
  // =====================================================================
  class QuestBoardPanel {
    constructor() {
      this.tab = 0; // 0 cốt truyện, 1 săn quái
      this.sel = 0;
      this.rects = [];
      this.tabRects = [];
    }
    _list() {
      const Q = T.DataTables.quests();
      const maxC = T.GameState.data.progress.maxChapter;
      return (this.tab === 0 ? Q.story : Q.hunts).filter((q) => (q.chapter || 1) <= maxC);
    }
    _storyState(q) {
      const G = T.GameState.data;
      if (G.quests.claimed[q.id]) return 'claimed';
      return G.storyFlags[q.completeFlag] ? 'done' : 'active';
    }
    _huntState(q) {
      const h = T.GameState.data.quests.hunts[q.id];
      if (!h) return 'available';
      return h.progress >= q.count ? 'done' : 'active';
    }
    _act() {
      const q = this._list()[this.sel];
      if (!q) return;
      const G = T.GameState;
      if (this.tab === 0) {
        if (this._storyState(q) === 'done') {
          G.data.quests.claimed[q.id] = true;
          G.grantReward(q.reward);
          T.toast(`✓ ${q.name}: ${rewardText(q.reward)}`);
        }
      } else {
        const st = this._huntState(q);
        if (st === 'available') {
          G.data.quests.hunts[q.id] = { progress: 0 };
          G._emit('quest');
          T.toast(`Nhận nhiệm vụ: ${q.name}`);
        } else if (st === 'done') {
          delete G.data.quests.hunts[q.id];
          G.grantReward(q.reward);
          T.toast(`✓ ${q.name}: ${rewardText(q.reward)} (có thể nhận lại)`);
        }
      }
    }
    update(dt, I) {
      const list = this._list();
      if (I.wasPressed('left') || I.wasPressed('right')) { this.tab = 1 - this.tab; this.sel = 0; }
      if (I.wasPressed('up') && list.length) this.sel = (this.sel - 1 + list.length) % list.length;
      if (I.wasPressed('down') && list.length) this.sel = (this.sel + 1) % list.length;
      if (I.wasPressed('Enter') || I.wasPressed('Space')) this._act();
      const m = I.mouse;
      if (m.clicked) {
        this.tabRects.forEach((r, i) => { if (hit(r, m)) { this.tab = i; this.sel = 0; } });
        this.rects.forEach((r, i) => { if (hit(r, m)) { if (this.sel === i) this._act(); this.sel = i; } });
      }
    }
    render(ctx) {
      const X = 110, Y = 46, W = 740, H = 448;
      frame(ctx, X, Y, W, H, '📜 Bảng Nhiệm Vụ của Rigurd');
      this.tabRects = ['Cốt Truyện', 'Săn Quái (lặp lại)'].map((t, i) => {
        const r = { x: X + 14 + i * 180, y: Y + 50, w: 170, h: 30 };
        row(ctx, r, t, { selected: this.tab === i });
        return r;
      });
      const list = this._list();
      const G = T.GameState.data;
      this.rects = list.map((q, i) => {
        const r = { x: X + 14, y: Y + 90 + i * 52, w: W - 28, h: 46 };
        let right, sub, disabled = false;
        if (this.tab === 0) {
          const st = this._storyState(q);
          right = st === 'claimed' ? '✓ Đã nhận' : st === 'done' ? '★ Nhận thưởng (Enter)' : 'Đang làm';
          disabled = st === 'claimed';
          sub = `${q.desc}  ·  Thưởng: ${rewardText(q.reward)}`;
        } else {
          const st = this._huntState(q);
          const prog = G.quests.hunts[q.id] ? G.quests.hunts[q.id].progress : 0;
          const mon = (T.DataTables.monster(q.target) || {}).name || q.target;
          right = st === 'available' ? 'Nhận (Enter)' : st === 'done' ? '★ Trả nhiệm vụ (Enter)' : `${prog}/${q.count}`;
          sub = `Hạ ${q.count} ${mon}  ·  Thưởng: ${rewardText(q.reward)}  ·  Đã hạ tổng: ${G.killStats[q.target] || 0}`;
        }
        row(ctx, r, q.name, { selected: i === this.sel, disabled, right, sub });
        return r;
      });
      if (!list.length) textBlock(ctx, [{ t: 'Chưa có nhiệm vụ.', color: '#aab4e0' }], X + 20, Y + 100, W - 40);
    }
  }

  // =====================================================================
  //  BẢNG THÔNG TIN (Xưởng Rèn / Pha Chế / Đồng Hành / Mê Cung)
  // =====================================================================
  class InfoPanel {
    /** opts: { title, lines: () => [...], buttons: () => [{label, action, disabled}] } */
    constructor(opts) {
      this.opts = opts;
      this.sel = 0;
      this.rects = [];
    }
    update(dt, I) {
      const btns = this.opts.buttons ? this.opts.buttons() : [];
      if ((I.wasPressed('up') || I.wasPressed('left')) && btns.length) this.sel = (this.sel - 1 + btns.length) % btns.length;
      if ((I.wasPressed('down') || I.wasPressed('right')) && btns.length) this.sel = (this.sel + 1) % btns.length;
      const run = (b) => { if (b && !b.disabled) b.action(); };
      if (I.wasPressed('Enter') || I.wasPressed('Space')) run(btns[this.sel]);
      if (I.mouse.clicked) this.rects.forEach((r, i) => { if (hit(r, I.mouse)) { this.sel = i; run(btns[i]); } });
    }
    render(ctx) {
      const X = 170, Y = 70, W = 620, H = 400;
      frame(ctx, X, Y, W, H, this.opts.title);
      const lines = this.opts.lines ? this.opts.lines() : [];
      textBlock(ctx, lines, X + 20, Y + 56, W - 40, 21);
      const btns = this.opts.buttons ? this.opts.buttons() : [];
      this.rects = btns.map((b, i) => {
        const r = { x: X + 20 + i * 200, y: Y + H - 60, w: 190, h: 42 };
        row(ctx, r, b.label, { selected: i === this.sel, disabled: b.disabled });
        return r;
      });
    }
  }


  // =====================================================================
  //  NHẬT KÝ CỐT TRUYỆN
  // =====================================================================
  class JournalPanel {
    constructor() { this.sel = 0; this.r = []; }
    update(dt, I) {
      const j = T.StoryEngine.journal();
      const n = j.cutscenes.length;
      if (n && I.wasPressed('up')) this.sel = (this.sel - 1 + n) % n;
      if (n && I.wasPressed('down')) this.sel = (this.sel + 1) % n;
      const replay = (c) => { UI.close(); T.StoryEngine.playCutscene(c.key); };
      if ((I.wasPressed('Enter') || I.wasPressed('Space')) && j.cutscenes[this.sel]) replay(j.cutscenes[this.sel]);
      if (I.mouse.clicked) this.r.forEach((r, i) => { if (hit(r, I.mouse)) { if (this.sel === i) replay(j.cutscenes[i]); this.sel = i; } });
    }
    render(ctx) {
      const X = 90, Y = 36, Wd = 780, Hd = 468;
      frame(ctx, X, Y, Wd, Hd, '📜 Nhật Ký Cốt Truyện');
      const j = T.StoryEngine.journal();
      const o = j.objective;
      ctx.fillStyle = 'rgba(60,44,10,0.85)';
      ctx.fillRect(X + 14, Y + 50, Wd - 28, 70);
      textBlock(ctx, o ? [
        { t: `🎯 Mục tiêu hiện tại: ${o.name}`, bold: true, size: 16, color: '#ffe9a0' },
        { t: o.desc, color: '#f0e6c8' },
        { t: `➜ ${o.hint || ''}`, color: '#9fe3ff' },
      ] : [{ t: '🎯 Đã hoàn thành mọi mục tiêu hiện có. Chờ chương mới!', bold: true, color: '#ffe9a0' }], X + 26, Y + 58, Wd - 52, 20);
      textBlock(ctx, [{ t: 'Tiến trình cốt truyện', bold: true, color: '#9fe3ff' }], X + 14, Y + 132, 360);
      j.quests.slice(0, 7).forEach((q, i) => {
        const mark = q.state === 'claimed' ? '✔' : q.state === 'done' ? '★' : '○';
        const col = q.state === 'active' ? '#ffffff' : q.state === 'done' ? '#ffd86b' : '#8a93b8';
        textBlock(ctx, [{ t: `${mark} [C${q.chapter}] ${q.name}`, color: col, bold: q.state !== 'claimed' }], X + 18, Y + 158 + i * 24, 360);
      });
      textBlock(ctx, [{ t: 'Đoạn phim đã xem (chạm 2 lần / Enter: xem lại)', bold: true, color: '#9fe3ff' }], X + 400, Y + 132, 360);
      this.r = j.cutscenes.slice(0, 7).map((c, i) => {
        const r = { x: X + 400, y: Y + 156 + i * 44, w: Wd - 414, h: 40 };
        row(ctx, r, `🎬 ${c.title}`, { selected: i === this.sel, sub: c.first.slice(0, 60) });
        return r;
      });
      if (!j.cutscenes.length) textBlock(ctx, [{ t: 'Chưa có.', color: '#aab4e0' }], X + 404, Y + 160, 300);
    }
  }



  T.UI = UI;
  // Trang bị / Túi đồ / Xưởng Rèn / Đồng Hành & Đặt Tên: js/ui/GearPanels.js (Bước 5)
  T.Panels = { StageSelectPanel, QuestBoardPanel, InfoPanel, JournalPanel, rewardText, ui: { frame, row, textBlock, hit } };
})();
