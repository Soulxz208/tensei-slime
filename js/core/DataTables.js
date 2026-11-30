/**
 * DataTables.js — Bảng dữ liệu JSON tách riêng
 * --------------------------------------------
 * Nguồn gốc: data/monsters.json, skills.json, equipment.json, contracts.json,
 *            chapters.json, characters.json
 *
 * Cách nạp:
 *   - http(s):  fetch trực tiếp data/<tên>.json (sửa JSON → F5 là thấy).
 *   - file://:  dùng window.TENSURA_DATA_BUNDLE (sinh bởi tools/build_bundles.js).
 *
 * API:
 *   DataTables.monster(id) / skill(id) / equipment(id) / item(id) / contract(id)
 *   DataTables.character(id) / cutscene(chapterId, key) / location(id)
 *   DataTables.raw.<table>   — truy cập toàn bộ JSON gốc
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const TABLE_NAMES = ['monsters', 'skills', 'equipment', 'contracts', 'chapters', 'characters', 'tilesets', 'stages', 'hub', 'quests', 'forge', 'classes', 'endgame'];

  const DataTables = {
    raw: {},
    source: 'none',

    async load() {
      const bundle = (window.TENSURA_DATA_BUNDLE && window.TENSURA_DATA_BUNDLE.tables) || {};
      let fetched = 0;
      for (const name of TABLE_NAMES) {
        let data = null;
        if (!T.Utils.isFileProtocol()) {
          try {
            const res = await fetch(`data/${name}.json`, { cache: 'no-cache' });
            if (res.ok) {
              data = await res.json();
              fetched++;
            }
          } catch (err) {
            console.warn(`[DataTables] fetch data/${name}.json lỗi, dùng bundle.`, err);
          }
        }
        if (!data) data = bundle[name] || null;
        if (!data) {
          console.error(`[DataTables] THIẾU bảng "${name}". Hãy chạy: node tools/build_bundles.js`);
          data = { entries: {} };
        }
        this.raw[name] = data;
      }
      this.source = fetched === TABLE_NAMES.length ? 'fetch' : fetched > 0 ? 'mixed' : 'bundle';
      this.validate();
      return this;
    },

    // ---------- Truy vấn ----------
    _entry(table, id) {
      const t = this.raw[table];
      return (t && t.entries && t.entries[id]) || null;
    },
    monster(id) { return this._entry('monsters', id); },
    skill(id) { return this._entry('skills', id); },
    equipment(id) { return this._entry('equipment', id); },
    contract(id) { return this._entry('contracts', id); },
    character(id) { return this._entry('characters', id); },
    item(id) {
      const eq = this.raw.equipment;
      return (eq && eq.items && eq.items[id]) || this.equipment(id);
    },
    equipmentSlots() {
      return (this.raw.equipment && this.raw.equipment.slots) || {};
    },
    endgame() { return this.raw.endgame || { labyrinth: {}, ultimates: {}, raid: {} }; },
    classes() { return this.raw.classes || { bases: {}, tracks: {}, awakenings: {} }; },
    classBranch(id) {
      const s = this.raw.skills;
      return (s && s.classBranches && s.classBranches[id]) || null;
    },
    cutscene(chapterId, key) {
      const ch = this.raw.chapters && this.raw.chapters.chapters && this.raw.chapters.chapters[chapterId];
      return (ch && ch.cutscenes && ch.cutscenes[key]) || null;
    },
    /** Tìm cutscene theo key ở mọi chương. */
    findCutscene(key) {
      const chs = (this.raw.chapters && this.raw.chapters.chapters) || {};
      for (const chId of Object.keys(chs)) {
        const c = chs[chId].cutscenes && chs[chId].cutscenes[key];
        if (c) return { chapterId: chId, cutscene: c };
      }
      return null;
    },
    location(id) {
      const l = this.raw.chapters && this.raw.chapters.locations;
      return (l && l[id]) || null;
    },
    dialogue(charId) {
      const d = this.raw.chapters && this.raw.chapters.dialogue;
      return (d && d[charId]) || null;
    },

    // ---------- Bước 2: tileset / ải / làng / nhiệm vụ ----------
    tile(id) {
      const t = this.raw.tilesets;
      return (t && t.tiles && t.tiles[id]) || null;
    },
    theme(id) {
      const t = this.raw.tilesets;
      return (t && t.themes && t.themes[id]) || null;
    },
    chapterDef(n) {
      const s = this.raw.stages;
      return (s && s.chapters && s.chapters[String(n)]) || null;
    },
    chapterNumbers() {
      const s = this.raw.stages;
      return s && s.chapters ? Object.keys(s.chapters).map(Number).sort((a, b) => a - b) : [];
    },
    /** Trả về { chapter, stage } theo id "1-2". */
    stage(id) {
      for (const n of this.chapterNumbers()) {
        const st = (this.chapterDef(n).stages || []).find((x) => x.id === id);
        if (st) return { chapter: n, stage: st };
      }
      return null;
    },
    hub() {
      return this.raw.hub || null;
    },
    quests() {
      return this.raw.quests || { story: [], hunts: [] };
    },

    /**
     * Nhân vật đã được đặt tên chưa? (quyết định có hiện Standing Portrait)
     *   named:false             → không bao giờ
     *   nameFlag có giá trị      → chỉ khi storyFlags[nameFlag] = true
     */
    isNamed(charId, storyFlags) {
      const c = this.character(charId);
      if (!c || !c.named) return false;
      if (c.nameFlag) return !!(storyFlags && storyFlags[c.nameFlag]);
      return true;
    },

    /** Kiểm tra tham chiếu chéo giữa các bảng — cảnh báo ra console. */
    validate() {
      const warn = (m) => console.warn('[DataTables] ' + m);
      const mons = (this.raw.monsters && this.raw.monsters.entries) || {};
      for (const [id, m] of Object.entries(mons)) {
        if (m.absorb && m.absorb.skill && !this.skill(m.absorb.skill)) warn(`monster ${id}: skill "${m.absorb.skill}" không tồn tại`);
        for (const d of m.drops || []) if (!this.item(d.item)) warn(`monster ${id}: item "${d.item}" không tồn tại`);
      }
      const cons = (this.raw.contracts && this.raw.contracts.entries) || {};
      for (const [id, c] of Object.entries(cons)) {
        if (!this.character(c.characterId)) warn(`contract ${id}: character "${c.characterId}" không tồn tại`);
        for (const s of (c.grants && c.grants.skills) || []) if (!this.skill(s)) warn(`contract ${id}: skill "${s}" không tồn tại`);
      }
      const eq = (this.raw.equipment && this.raw.equipment.entries) || {};
      const slots = this.equipmentSlots();
      for (const [id, e] of Object.entries(eq)) if (!slots[e.slot]) warn(`equipment ${id}: slot "${e.slot}" không hợp lệ`);
    },
  };

  T.DataTables = DataTables;
})();
