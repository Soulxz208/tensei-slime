/**
 * GameState.js — Nguồn dữ liệu DUY NHẤT của tiến trình người chơi
 * ---------------------------------------------------------------
 * Mọi thay đổi phải đi qua các method ở đây → phát 'state:changed'
 * → SaveManager tự động lưu (debounce).
 *
 * Cấu trúc (xem createDefault):
 *   player      : level, exp, hp/mp, magicules (Ma Tố), gold, form (slime|human)
 *   inventory   : [{ id, qty }]
 *   equipment   : 6 ô { weapon, cloak, mask, boots, ring, necklace } → uid trong gear[]
 *   gear        : bản thể trang bị { uid, base, rarity, plus, sigils, fixed, extra?, keepAll? } (js/systems/Gear.js)
 *   skills      : absorbed[] (kỹ năng đã thôn phệ/sở hữu), hotbar[]
 *   classBranch : nhánh nghề (null | 'sage' | 'swordsman' | 'devourer')
 *   companions  : [{ id, joinedAt }]
 *   storyFlags  : { flagName: true/false/giá trị }
 *   tempest     : { level, xp } — cấp Làng Tempest
 *   progress    : scene hiện tại + tham số để "Tiếp Tục"
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const SAVE_VERSION = 10; // Bước 15: 7 bậc phẩm chất

  const EQUIP_SLOTS = ['weapon', 'cloak', 'mask', 'boots', 'ring', 'necklace']; // Bước 5

  function createDefault() {
    const now = Date.now();
    return {
      meta: { version: SAVE_VERSION, createdAt: now, updatedAt: now, playtime: 0 },
      player: {
        name: 'Rimuru',
        level: 1,
        exp: 0,
        hp: 100,
        maxHp: 100,
        mp: 50,
        maxMp: 50,
        magicules: 0, // Ma Tố — tiền tệ cho Khế Ước & tiến hóa
        gold: 0,
        form: 'slime', // 'slime' | 'human'
      },
      inventory: [{ id: 'healing_potion', qty: 3 }],
      equipment: { weapon: null, cloak: null, mask: null, boots: null, ring: null, necklace: null },
      gear: [], // bản thể trang bị (Bước 5)
      gearSeq: 1,
      skills: { absorbed: [], hotbar: [] },
      classBranch: null,
      prestige: { base: null, second: null, awakening: null },
      endgame: { labyrinth: { best: 0, runs: 0, clears: 0, checkpoints: [1], ultimateUnlocked: false }, ultimates: {}, raid: { best: 0, bestRank: null, runs: 0, clears: 0, scores: [], shards: 0 } },
      title: null,
      companions: [],
      tutorial: { active: false, step: 0, sub: null }, // Bước 11: TutorialDirector (chỉ bật ở Game Mới)
      storyFlags: {},
      tempest: { level: 1, xp: 0 },
      progress: {
        chapter: 'ch1',
        scene: 'TITLE',
        sceneParams: {},
        maxChapter: 1, // chương cao nhất đã mở trong bảng Chọn Chương
        chapterCleared: 0, // chương cao nhất đã hoàn thành (Mê Cung cần ≥ 6)
        clearedStages: {}, // { '1-1': số lần hoàn thành }
      },
      quests: { hunts: {}, claimed: {} }, // hunts: { id: { progress } } (đang nhận)
      killStats: {}, // { monsterId: tổng số đã hạ }
      altWeapon: null, // bộ vũ khí phụ (nút Đổi bộ vũ khí)
      party: [], // tối đa 2 đồng hành mang theo vào phụ bản (Bước 4)
      sagePoints: 0, // điểm Đại Hiền Giả (Thôn Phệ) — [HOOK BƯỚC 5+] dùng để tiến hoá kỹ năng
      ui: { newItems: false, newEquip: false, seenItems: {} }, // chấm đỏ "!" trên HUD
      run: null, // phụ bản đang chạy { stageId, floor, seed } — để "Tiếp Tục" sinh lại đúng tầng
    };
  }

  const GameState = {
    SAVE_VERSION,
    EQUIP_SLOTS,
    data: createDefault(),
    createDefault,

    /** Gán toàn bộ dữ liệu (dùng khi nạp save / reset). */
    replace(newData, reason = 'replace') {
      this.data = newData;
      this._emit(reason);
    },
    reset() {
      this.replace(createDefault(), 'reset');
    },

    _emit(reason) {
      this.data.meta.updatedAt = Date.now();
      T.events.emit('state:changed', { reason, state: this.data });
    },

    // ---------------- Cấp độ / EXP ----------------
    expToNext(level = this.data.player.level) {
      return Math.floor(40 * Math.pow(level, 1.6)) + 20;
    },
    addExp(amount) {
      const p = this.data.player;
      p.exp += Math.max(0, Math.floor(amount));
      let leveled = 0;
      while (p.exp >= this.expToNext(p.level)) {
        p.exp -= this.expToNext(p.level);
        p.level++;
        leveled++;
        // [HOOK BƯỚC 2] cân bằng chỉ số theo cấp / nhánh nghề tại đây
        p.maxHp += 12;
        p.maxMp += 6;
        p.hp = p.maxHp;
        p.mp = p.maxMp;
      }
      this._emit('exp');
      if (leveled) T.events.emit('player:levelup', { level: p.level, gained: leveled });
      return leveled;
    },

    // ---------------- Tài nguyên ----------------
    addGold(n) {
      this.data.player.gold = Math.max(0, this.data.player.gold + Math.floor(n));
      this._emit('gold');
    },
    addMagicules(n) {
      this.data.player.magicules = Math.max(0, this.data.player.magicules + Math.floor(n));
      this._emit('magicules');
    },
    spendMagicules(n) {
      if (this.data.player.magicules < n) return false;
      this.data.player.magicules -= n;
      this._emit('magicules');
      return true;
    },
    setHp(v) {
      const p = this.data.player;
      p.hp = T.Utils.clamp(Math.round(v), 0, this.getStats().maxHp);
      this._emit('hp');
    },
    setMp(v) {
      const p = this.data.player;
      p.mp = T.Utils.clamp(Math.round(v), 0, this.getStats().maxMp);
      this._emit('mp');
    },

    // ---------------- Dạng Slime ↔ Người ----------------
    setForm(form) {
      if (form !== 'slime' && form !== 'human') return;
      this.data.player.form = form;
      this._emit('form');
    },
    toggleForm() {
      this.setForm(this.data.player.form === 'slime' ? 'human' : 'slime');
      return this.data.player.form;
    },
    canUseHumanForm() {
      return !!this.data.storyFlags.humanFormUnlocked;
    },

    // ---------------- Túi đồ ----------------
    /** Thêm vật phẩm. ID là mẫu trang bị → tự tạo 1 BẢN THỂ trang bị (tương thích dữ liệu cũ). */
    addItem(id, qty = 1) {
      if (T.DataTables.equipment(id) && T.Gear) {
        for (let i = 0; i < qty; i++) this.addGear(T.Gear.create(id));
        return;
      }
      const inv = this.data.inventory;
      const slot = inv.find((s) => s.id === id);
      if (slot) slot.qty += qty;
      else inv.push({ id, qty });
      if (!this.data.ui.seenItems[id]) this.data.ui.newItems = true; // chấm đỏ "!"
      this._emit('inventory');
    },
    removeItem(id, qty = 1) {
      const inv = this.data.inventory;
      const i = inv.findIndex((s) => s.id === id);
      if (i < 0 || inv[i].qty < qty) return false;
      inv[i].qty -= qty;
      if (inv[i].qty <= 0) inv.splice(i, 1);
      this._emit('inventory');
      return true;
    },
    countItem(id) {
      const s = this.data.inventory.find((x) => x.id === id);
      return s ? s.qty : 0;
    },

    // ---------------- Trang bị bản thể (6 ô) ----------------
    addGear(inst) {
      if (!inst) return null;
      inst.isNew = true;
      this.data.gear.push(inst);
      this.data.ui.newEquip = true;
      this.data.ui.newItems = true;
      this._emit('gear');
      T.events.emit('gear:gained', { inst });
      return inst;
    },
    getGear(uid) {
      return uid ? this.data.gear.find((g) => g.uid === uid) || null : null;
    },
    isEquipped(uid) {
      return EQUIP_SLOTS.some((s) => this.data.equipment[s] === uid) || this.data.altWeapon === uid;
    },
    equippedGear() {
      return EQUIP_SLOTS.map((s) => this.getGear(this.data.equipment[s])).filter(Boolean);
    },
    bagGear() {
      return this.data.gear.filter((g) => !this.isEquipped(g.uid));
    },
    /** Mặc 1 bản thể (món cũ cùng ô quay về túi). */
    equipGear(uid, force = false) {
      const g = this.getGear(uid);
      const slot = g && T.Gear.slotOf(g);
      if (!slot || !EQUIP_SLOTS.includes(slot)) return false;
      // Bước 13: khoá vũ khí theo Định Hướng Tiến Hoá (món đang mặc từ trước vẫn giữ nguyên)
      const fit = force ? { ok: true } : T.Gear.canRimuruUse(g);
      if (!fit.ok) { T.toast(`Không hợp nhánh: ${fit.short}.`, 2600); return false; }
      if (this.data.altWeapon === uid) this.data.altWeapon = null;
      this.data.equipment[slot] = uid;
      g.isNew = false;
      this._emit('equipment');
      return true;
    },
    /** Tương thích: mặc theo ID mẫu — lấy món chưa mặc có cùng mẫu (không có thì tạo mới). */
    equip(baseId) {
      let g = this.bagGear().find((x) => x.base === baseId);
      if (!g) g = this.addGear(T.Gear.create(baseId));
      return g ? this.equipGear(g.uid) : false;
    },
    unequip(slot) {
      if (!this.data.equipment[slot]) return false;
      this.data.equipment[slot] = null;
      this._emit('equipment');
      return true;
    },
    /** Debug: tạo + mặc ngay theo ID mẫu. */
    forceEquip(baseId) {
      const g = this.addGear(T.Gear.create(baseId));
      return g ? this.equipGear(g.uid, true) : false; // debug: bỏ qua khoá nhánh
    },
    /** Phân rã món trong túi → Ma Tố (+ Đá Tinh Luyện với Sử Thi trở lên). */
    salvageGear(uid) {
      const g = this.getGear(uid);
      if (!g || this.isEquipped(uid)) return null;
      const v = T.Gear.salvageValue(g);
      this.data.gear = this.data.gear.filter((x) => x.uid !== uid);
      this.addMagicules(v.magicules);
      if (v.stones) this.addItem('magicule_stone', v.stones);
      this._emit('gear');
      return v;
    },
    /** Mẫu vũ khí đang cầm (để vẽ sprite / icon nút đánh). */
    weaponBase() {
      const g = this.getGear(this.data.equipment.weapon);
      return g ? T.DataTables.equipment(g.base) : null;
    },

    /**
     * Chỉ số tổng hợp = gốc + trang bị (+ nhánh nghề).
     * [HOOK BƯỚC 2] CombatSystem đọc hàm này; thêm buff/kỹ năng nội tại tại đây.
     */
    getStats() {
      const p = this.data.player;
      const s = { maxHp: p.maxHp, maxMp: p.maxMp, atk: 5 + p.level * 2, def: 1 + p.level, spd: 1, attackSpeed: 0, skillPower: 0, crit: 0.05 };
      for (const g of this.equippedGear()) {
        for (const [k, v] of Object.entries(T.Gear.stats(g))) {
          const key = k === 'hpMax' ? 'maxHp' : k === 'mpMax' ? 'maxMp' : k;
          s[key] = (s[key] || 0) + v;
        }
      }
      // Nội tại đồng hành trong đội (characters.json → companion.passive)
      for (const id of this.data.party || []) {
        const c = T.DataTables.character(id);
        const ps = c && c.companion && c.companion.passive;
        if (!ps) continue;
        const pm = T.Naming ? T.Naming.passiveMult(id) : 1; // đã Đặt Tên → nội tại ×1.5
        for (const [k, v] of Object.entries(ps)) {
          const key = k === 'hpMax' ? 'maxHp' : k === 'mpMax' ? 'maxMp' : k;
          const val = typeof v === 'number' && Math.abs(v) >= 1 ? Math.round(v * pm) : v * pm;
          s[key] = (s[key] || 0) + val;
        }
      }
      if (this.data.skills.absorbed.includes('iron_body')) s.def += 4; // Giáp Thép
      // Dạng Slime: tốc chạy +25% (giảm 15% sát thương vật lý xử lý trong CombatSystem)
      if (p.form === 'slime') s.spd = (s.spd || 1) + 0.25;
      // Bước 7: Cây Kỹ Năng Lai (nhánh cơ bản + Nhánh Thức Tỉnh) — js/systems/Prestige.js
      if (T.Prestige) {
        for (const [k, v] of Object.entries(T.Prestige.statBonus())) {
          const key = k === 'hpMax' ? 'maxHp' : k === 'mpMax' ? 'maxMp' : k;
          s[key] = (s[key] || 0) + v;
        }
      }
      return s;
    },

    // ---------------- Kỹ năng thôn phệ ----------------
    hasSkill(id) {
      return this.data.skills.absorbed.includes(id);
    },
    /** Trả về true nếu là kỹ năng MỚI. */
    absorbSkill(id) {
      if (this.hasSkill(id)) return false;
      this.data.skills.absorbed.push(id);
      // Kỹ năng chủ động mới → tự gắn vào ô trống của thanh kỹ năng (tối đa 4)
      const def = T.DataTables.skill(id);
      const hb = this.data.skills.hotbar;
      if (def && def.type === 'active' && !hb.includes(id) && hb.length < 4) hb.push(id);
      this._emit('skills');
      T.events.emit('skill:absorbed', { id });
      return true;
    },
    /** Gắn kỹ năng vào ô hotbar (0..3). */
    setHotbar(slot, id) {
      const hb = this.data.skills.hotbar;
      const cur = hb.indexOf(id);
      if (cur >= 0) hb[cur] = hb[slot] || null;
      hb[slot] = id;
      this.data.skills.hotbar = hb.map((x) => x || null).slice(0, 4);
      while (this.data.skills.hotbar.length && !this.data.skills.hotbar[this.data.skills.hotbar.length - 1]) this.data.skills.hotbar.pop();
      this._emit('skills');
    },
    /** Đổi vũ khí chính ↔ vũ khí phụ (nút Đổi Dạng/Đổi bộ vũ khí). */
    swapWeaponSet() {
      const e = this.data.equipment;
      const alt = this.data.altWeapon;
      if (!alt && !e.weapon) return false;
      const ag = alt && this.getGear(alt);
      if (ag && !T.Gear.canRimuruUse(ag).ok) { T.toast(`Vũ khí phụ không hợp nhánh: ${T.Gear.canRimuruUse(ag).short}.`, 2600); return null; } // null = bị chặn (đã báo lý do)
      this.data.altWeapon = e.weapon;
      e.weapon = alt;
      this._emit('equipment');
      return true;
    },
    /** Đặt 1 vũ khí (uid) làm vũ khí phụ; null = bỏ. */
    setAltWeapon(uid) {
      if (uid) {
        const g = this.getGear(uid);
        if (!g || T.Gear.slotOf(g) !== 'weapon') return false;
        const fit = T.Gear.canRimuruUse(g);
        if (!fit.ok) { T.toast(`Không hợp nhánh: ${fit.short}.`, 2600); return false; }
        if (this.data.equipment.weapon === uid) this.data.equipment.weapon = null;
      }
      this.data.altWeapon = uid || null;
      this._emit('equipment');
      return true;
    },
    markItemsSeen() {
      for (const s of this.data.inventory) this.data.ui.seenItems[s.id] = true;
      for (const g of this.data.gear) g.isNew = false;
      this.data.ui.newItems = false;
      this.data.ui.newEquip = false;
      this._emit('ui');
    },
    setClassBranch(id) {
      this.data.classBranch = id;
      this._emit('classBranch');
    },

    // ---------------- Đồng hành ----------------
    /** Bật/tắt đồng hành trong đội (tối đa 2). */
    toggleParty(id) {
      const pt = this.data.party;
      const i = pt.indexOf(id);
      if (i >= 0) pt.splice(i, 1);
      else if (pt.length < 2 && this.hasCompanion(id)) pt.push(id);
      else return false;
      this._emit('party');
      return true;
    },
    addSagePoints(n) {
      this.data.sagePoints += n;
      this._emit('sage');
    },
    hasCompanion(id) {
      return this.data.companions.some((c) => c.id === id);
    },
    addCompanion(id) {
      if (!id || this.hasCompanion(id)) return false;
      this.data.companions.push({ id, joinedAt: Date.now() });
      if (this.data.party.length < 2) this.data.party.push(id); // tự vào đội nếu còn chỗ
      this._emit('companions');
      return true;
    },

    // ---------------- Cờ cốt truyện ----------------
    getFlag(name) {
      return this.data.storyFlags[name];
    },
    setFlag(name, value = true) {
      this.data.storyFlags[name] = value;
      this._emit('flags');
    },
    setFlags(obj) {
      Object.assign(this.data.storyFlags, obj || {});
      this._emit('flags');
    },

    // ---------------- Làng Tempest ----------------
    tempestXpToNext(level = this.data.tempest.level) {
      return 100 * level;
    },
    addTempestXp(n) {
      const t = this.data.tempest;
      t.xp += n;
      while (t.xp >= this.tempestXpToNext(t.level)) {
        t.xp -= this.tempestXpToNext(t.level);
        t.level++;
        T.events.emit('tempest:levelup', { level: t.level });
      }
      this._emit('tempest');
    },

    // ---------------- Bước 2: chương / ải / nhiệm vụ ----------------
    isStageCleared(id) {
      return !!this.data.progress.clearedStages[id];
    },
    /** Ải mở khi chương đã mở và ải yêu cầu (requires) đã hoàn thành. */
    isStageUnlocked(id) {
      const f = T.DataTables.stage(id);
      if (!f) return false;
      if (f.chapter > this.data.progress.maxChapter) return false;
      if (f.stage.requires && !this.isStageCleared(f.stage.requires)) return false;
      if ((f.stage.requiresFlags || []).some((fl) => !this.data.storyFlags[fl])) return false;
      return true;
    },
    /** Lý do ải bị khoá (hiển thị ở Cổng Phụ Bản). */
    stageLockReason(id) {
      const f = T.DataTables.stage(id);
      if (!f) return 'Không tồn tại';
      if (f.chapter > this.data.progress.maxChapter) return 'Chương chưa mở';
      if (f.stage.requires && !this.isStageCleared(f.stage.requires)) return `Cần hoàn thành ải ${f.stage.requires} trước`;
      if ((f.stage.requiresFlags || []).some((fl) => !this.data.storyFlags[fl])) return f.stage.lockedText || 'Chưa đủ điều kiện cốt truyện';
      return null;
    },
    markStageCleared(id) {
      const c = this.data.progress.clearedStages;
      c[id] = (c[id] || 0) + 1;
      this._emit('stage');
      return c[id] === 1; // lần đầu?
    },
    unlockChapter(n) {
      if (n > this.data.progress.maxChapter) {
        this.data.progress.maxChapter = n;
        this._emit('chapter');
        T.events.emit('chapter:unlocked', { chapter: n });
      }
    },
    setChapterCleared(n) {
      if (n > this.data.progress.chapterCleared) {
        this.data.progress.chapterCleared = n;
        this._emit('chapter');
      }
    },
    /** Điều kiện mở khoá chung: { chapter, chapterCleared, flag } */
    meets(req) {
      if (!req) return true;
      const p = this.data.progress;
      if (req.chapter && p.maxChapter < req.chapter) return false;
      if (req.chapterCleared && p.chapterCleared < req.chapterCleared) return false;
      if (req.flag && !this.data.storyFlags[req.flag]) return false;
      if (req.level && this.data.player.level < req.level) return false;
      return true;
    },
    recordKill(monsterId) {
      const k = this.data.killStats;
      k[monsterId] = (k[monsterId] || 0) + 1;
      for (const [qid, q] of Object.entries(this.data.quests.hunts)) {
        const def = T.DataTables.quests().hunts.find((h) => h.id === qid);
        if (def && def.target === monsterId && q.progress < def.count) q.progress++;
      }
      this._emit('kill');
    },
    /** Phát thưởng chung (nhiệm vụ / ải). */
    grantReward(r) {
      if (!r) return;
      if (r.exp) this.addExp(r.exp);
      if (r.gold) this.addGold(r.gold);
      if (r.magicules) this.addMagicules(r.magicules);
      if (r.tempestXp) this.addTempestXp(r.tempestXp);
      for (const it of r.items || []) this.addItem(it.id, it.qty || 1);
    },
    setRun(run) {
      this.data.run = run;
      this._emit('run');
    },

    // ---------------- Tiến trình scene ----------------
    /** Ghi lại scene hiện tại để nút "Tiếp Tục" quay về đúng chỗ. */
    setProgressScene(scene, params) {
      this.data.progress.scene = scene;
      this.data.progress.sceneParams = params || {};
      this._emit('progress');
    },
    addPlaytime(sec) {
      // Không emit để tránh autosave liên tục — SaveManager tự lưu định kỳ.
      this.data.meta.playtime += sec;
    },
  };

  T.GameState = GameState;
})();
