/**
 * SaveManager.js — Lưu / nạp GameState qua localStorage
 * -----------------------------------------------------
 *  - Tự lưu: debounce 800ms sau mỗi 'state:changed', + định kỳ 30s,
 *            + khi tab bị ẩn / đóng trang.
 *  - Nạp: merge với createDefault() → save cũ thiếu field mới vẫn chạy.
 *  - migrate(): nâng cấp cấu trúc save giữa các phiên bản (Bước 2..8).
 *  - reset(): xóa save để test.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const KEY = T.Config.SAVE_KEY;

  function storageAvailable() {
    try {
      const k = '__tensura_probe__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  const SaveManager = {
    enabled: storageAvailable(),
    autosave: true,
    _timer: null,
    _interval: null,
    _suspended: false,

    init() {
      if (!this.enabled) {
        console.warn('[SaveManager] localStorage không khả dụng — chạy không lưu.');
        T.toast('⚠ Trình duyệt chặn localStorage — game sẽ không lưu.', 3500);
      }
      T.events.on('state:changed', ({ reason }) => {
        if (reason === 'replace' || this._suspended) return;
        this.scheduleSave();
      });
      this._interval = setInterval(() => this.save(), T.Config.AUTOSAVE_INTERVAL * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.save();
      });
      window.addEventListener('beforeunload', () => this.save());
    },

    hasSave() {
      if (!this.enabled) return false;
      try {
        return !!localStorage.getItem(KEY);
      } catch (e) {
        return false;
      }
    },

    scheduleSave() {
      if (!this.autosave) return;
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this.save(), 800);
    },

    save() {
      if (!this.enabled || this._suspended) return false;
      // Chưa bắt đầu game (đang ở Title với dữ liệu mặc định) → không ghi đè save cũ
      if (!T.GameState.data.storyFlags.gameStarted) return false;
      try {
        localStorage.setItem(KEY, JSON.stringify(T.GameState.data));
        T.events.emit('save:done', { at: Date.now() });
        return true;
      } catch (err) {
        console.error('[SaveManager] Lưu thất bại:', err);
        return false;
      }
    },

    /** Đọc save → GameState. Trả về true nếu thành công. */
    load() {
      if (!this.enabled) return false;
      let raw;
      try {
        raw = localStorage.getItem(KEY);
      } catch (e) {
        return false;
      }
      if (!raw) return false;
      try {
        const parsed = JSON.parse(raw);
        const migrated = this.migrate(parsed);
        const merged = T.Utils.deepMerge(T.GameState.createDefault(), migrated);
        merged.meta.version = T.GameState.SAVE_VERSION;
        T.GameState.replace(merged, 'replace');
        return true;
      } catch (err) {
        console.error('[SaveManager] Save hỏng, bỏ qua:', err);
        T.toast('⚠ File save bị hỏng — hãy bấm Reset Save.', 3500);
        return false;
      }
    },

    /**
     * Bước 16: Sao lưu / Khôi phục bằng MÃ CHỮ — iOS tách bộ nhớ Safari và ứng dụng ngoài Màn hình chính,
     * nên chuyển tiến trình qua lại bằng cách sao chép mã này. Mã = "TENSURA1:" + base64(UTF-8 JSON).
     */
    exportCode() {
      let raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) { /* bỏ qua */ }
      if (!raw) return null;
      return 'TENSURA1:' + btoa(unescape(encodeURIComponent(raw)));
    },
    importCode(code) {
      const m = String(code || '').trim().match(/^TENSURA1:([A-Za-z0-9+/=\s]+)$/);
      if (!m) return { ok: false, msg: 'Mã không hợp lệ (phải bắt đầu bằng TENSURA1:)' };
      let data;
      try { data = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g, ''))))); } catch (e) { return { ok: false, msg: 'Mã bị lỗi / thiếu ký tự' }; }
      if (!data || typeof data !== 'object' || !data.player || !data.meta) return { ok: false, msg: 'Mã không phải dữ liệu game' };
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { return { ok: false, msg: 'Không ghi được bộ nhớ trình duyệt' }; }
      return { ok: true, data };
    },

    /** Xem nhanh save mà không nạp (dùng cho màn Title). */
    peek() {
      if (!this.hasSave()) return null;
      try {
        return JSON.parse(localStorage.getItem(KEY));
      } catch (e) {
        return null;
      }
    },

    /**
     * Nâng cấp save cũ → mới.
     * [HOOK BƯỚC 2+] thêm case khi đổi cấu trúc, ví dụ:
     *   if (v < 2) { data.dungeon = { bestFloor: 0 }; v = 2; }
     */
    migrate(data) {
      let v = (data && data.meta && data.meta.version) || 0;
      if (v < 1) {
        // Phiên bản thử nghiệm chưa có meta
        data.meta = data.meta || { playtime: 0 };
        v = 1;
      }
      if (v < 2) {
        // Bước 2: thêm progress.maxChapter/clearedStages, quests, killStats, run
        // (deepMerge với createDefault tự điền). Save cũ ở scene map cố định → về Làng.
        if (data.progress && (data.progress.scene === 'DUNGEON_RUN' || data.progress.scene === 'VILLAGE_HUB')) {
          data.progress.sceneParams = data.progress.scene === 'DUNGEON_RUN' ? { stageId: '1-1', floor: 1 } : {};
        }
        v = 2;
      }
      if (v < 3) {
        // Bước 3: hotbar kỹ năng + cờ UI. Tự điền hotbar từ kỹ năng chủ động đã có.
        const sk = data.skills || { absorbed: [], hotbar: [] };
        sk.hotbar = (sk.absorbed || []).filter((id) => (T.DataTables.skill(id) || {}).type === 'active').slice(0, 4);
        data.skills = sk;
        v = 3;
      }
      if (v < 4) {
        // Bước 4: Bạo Thực Giả thành nút Thôn Phệ (E) — bỏ khỏi thanh kỹ năng; đội = 2 đồng hành đầu
        if (data.skills && data.skills.hotbar) data.skills.hotbar = data.skills.hotbar.filter((id) => id && id !== 'predator');
        data.party = (data.companions || []).slice(0, 2).map((c) => c.id);
        v = 4;
      }
      if (v < 5) {
        // Bước 5: trang bị thành BẢN THỂ (gear[]) + đổi tên ô (helmet→mask, armor→cloak, amulet→necklace)
        const remap = { helmet: 'mask', armor: 'cloak', amulet: 'necklace' };
        const old = data.equipment || {};
        data.gear = data.gear || [];
        data.gearSeq = data.gearSeq || 1;
        const toGear = (baseId) => {
          const tmp = T.GameState.data;
          T.GameState.data = data; // Gear.newUid đọc gearSeq từ dữ liệu đang migrate
          const g = T.Gear.create(baseId);
          T.GameState.data = tmp;
          if (g) { g.isNew = false; data.gear.push(g); }
          return g ? g.uid : null;
        };
        const eq = { weapon: null, cloak: null, mask: null, boots: null, ring: null, necklace: null };
        for (const [slot, id] of Object.entries(old)) if (id && T.DataTables.equipment(id)) eq[remap[slot] || slot] = toGear(id);
        data.equipment = eq;
        if (data.altWeapon && T.DataTables.equipment(data.altWeapon)) data.altWeapon = toGear(data.altWeapon);
        const inv = [];
        for (const it of data.inventory || []) {
          if (T.DataTables.equipment(it.id)) for (let i = 0; i < it.qty; i++) toGear(it.id);
          else inv.push(it);
        }
        data.inventory = inv;
        v = 5;
      }
      if (v < 6) {
        // Bước 6: Chương 1–2 dựng lại thành 1-0..1-4 & 2-1..2-3 — ánh xạ tiến độ cũ
        const pg = data.progress || {};
        const old = pg.clearedStages || {};
        const fl = data.storyFlags || {};
        const cleared = {};
        const mark = (...ids) => ids.forEach((id) => { cleared[id] = cleared[id] || 1; });
        if (old['1-1'] || fl.veldoraAbsorbed) mark('1-0');
        if (old['1-1']) mark('1-1', '1-2', '1-3');
        if (old['1-3']) mark('1-4');
        if (old['2-1']) mark('2-1');
        if (old['2-2']) mark('2-2', '2-3');
        pg.clearedStages = cleared;
        if (cleared['1-3']) Object.assign(fl, { arrivedGoblinVillage: true, leftCave: true, waterBladeLearned: true });
        if (cleared['1-4']) Object.assign(fl, { rangaRecruited: true, gobtaRecruited: true, stage_1_4: true });
        if (cleared['2-1']) Object.assign(fl, { dwarvesRecruited: true, vestaMet: true, forgeUnlocked: true });
        data.storyFlags = fl;
        if (data.progress && data.progress.scene === 'DUNGEON_RUN') data.progress.sceneParams = {};
        data.run = null;
        v = 6;
      }
      if (v < 7) {
        // Bước 7: classBranch cũ (sage|swordsman|devourer) → Cây Kỹ Năng Lai
        const map = { sage: 'mage', swordsman: 'swordsman', devourer: 'devourer' };
        const base = map[data.classBranch] || null;
        data.prestige = { base, second: null, awakening: null };
        data.classBranch = base;
        v = 7;
      }
      if (v < 8) {
        // Bước 8: Mê Cung 100 tầng / Đột Kích Bát Tinh / Ultimate — mặc định từ createDefault (deepMerge)
        if (data.progress && data.progress.scene === 'LABYRINTH_ENDGAME') { data.progress.scene = 'VILLAGE_HUB'; data.progress.sceneParams = {}; }
        v = 8;
      }
      if (v < 9) {
        // Bước 8.2: Gabiru có 2 model (Lizardman xanh → Dragonewt tím sau khi hạ Geld)
        if (data.storyFlags && data.storyFlags.stage_3_4) data.storyFlags.gabiruEvolved = true;
        v = 9;
      }
      if (v < 10) {
        // Bước 15: 7 bậc phẩm chất chuẩn nguyên tác (common→normal · elite→special · epic→unique ·
        // legendary→legend · mythic→god). keepAll: đồ cũ giữ đủ mọi dòng chỉ số gốc — không mất đồ, không yếu đi.
        for (const g of data.gear || []) {
          if (!g) continue;
          g.rarity = T.Gear.norm(g.rarity);
          g.keepAll = true;
        }
        v = 10;
      }
      data.meta.version = v;
      return data;
    },

    reset() {
      clearTimeout(this._timer);
      try {
        if (this.enabled) localStorage.removeItem(KEY);
      } catch (e) { /* bỏ qua */ }
      this._suspended = true;
      T.GameState.reset();
      this._suspended = false;
    },
  };

  T.SaveManager = SaveManager;
})();
