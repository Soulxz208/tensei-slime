/**
 * Prestige.js — Cây Kỹ Năng Lai (Hybrid Prestige, Bước 7)
 * --------------------------------------------------------
 * Dữ liệu: data/classes.json  (bases · tracks · awakenings)
 * Trạng thái: GameState.data.prestige = { base, second, awakening, sigGranted }
 *
 *   1) Sau ải 1-0 chọn 1 trong 3 nhánh cơ bản: Kiếm Sĩ Bão Tố / Pháp Sư Ma Tố / Kẻ Thôn Phệ
 *   2) Lv 10 chọn nhánh thứ 2 → mở 1 trong 6 Nhánh Thức Tỉnh (cặp nhánh, không phân biệt thứ tự
 *      giữa 2 nhánh cơ bản). Nhánh 'demon_lord' cần cờ trueDemonLord (Chương 5), ghép với mọi nhánh cơ bản.
 *   3) Đặt lại (respec) tốn Vàng = respecCost.
 *
 * API chiến đấu:
 *   Prestige.statBonus()      → cộng vào GameState.getStats()
 *   Prestige.mult(key)        → tích các hệ số *Mult (mặc định 1)
 *   Prestige.add(key)         → tổng các giá trị cộng (mặc định 0)
 *   Prestige.executeRatio()   → ngưỡng Thôn Phệ (≥ 0.2; Bạo Thực / Beelzebuth +5% mỗi kỹ năng)
 *   Prestige.devourHeal()     → % HP/MP hồi khi Thôn Phệ (0.15 + …)
 *   Prestige.cdMult()         → hệ số hồi chiêu (Raphael −15%)
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const BASE_EXECUTE = 0.2;
  const BASE_DEVOUR_HEAL = 0.15;

  const Prestige = {
    cfg() { return T.DataTables.classes(); },
    state() {
      const d = T.GameState.data;
      if (!d.prestige) d.prestige = { base: null, second: null, awakening: null };
      return d.prestige;
    },
    baseDef(id = this.state().base) { return (id && this.cfg().bases[id]) || null; },
    awakeningDef(id = this.state().awakening) { return (id && this.cfg().awakenings[id]) || null; },
    trackDef(id) { return this.cfg().tracks[id] || null; },
    unlockLevel() { return this.cfg().unlockLevel || 10; },

    // ---------------- Điều kiện ----------------
    canChooseBase() {
      const G = T.GameState;
      return !this.state().base && (G.isStageCleared('1-0') || !!G.data.storyFlags.veldoraAbsorbed);
    },
    canAwaken() {
      const s = this.state();
      return !!s.base && !s.awakening && T.GameState.data.player.level >= this.unlockLevel();
    },
    /** Có lựa chọn đang chờ (chấm đỏ trên nút). */
    pending() { return this.canChooseBase() || this.canAwaken(); },
    trackLocked(id) {
      const t = this.trackDef(id);
      return !!(t && t.requiresFlag && !T.GameState.data.storyFlags[t.requiresFlag]);
    },
    /** Nhánh Thức Tỉnh tạo ra từ (base, track) — hoặc null nếu cặp không hợp lệ. */
    awakeningFor(base, track) {
      if (!base || !track || base === track) return null;
      for (const [id, a] of Object.entries(this.cfg().awakenings)) {
        const [x, y] = a.pair;
        if (x === '*' && y === track) return id;
        if ((x === base && y === track) || (x === track && y === base)) return id;
      }
      return null;
    },
    /** Danh sách nhánh thứ 2 cho nhánh cơ bản hiện tại. */
    trackOptions(base = this.state().base) {
      return Object.keys(this.cfg().tracks)
        .filter((t) => t !== base)
        .map((t) => ({ id: t, def: this.trackDef(t), awakening: this.awakeningFor(base, t), locked: this.trackLocked(t) }));
    },

    // ---------------- Hành động ----------------
    chooseBase(id) {
      if (!this.cfg().bases[id] || this.state().base) return false;
      const s = this.state();
      s.base = id;
      T.GameState.data.classBranch = id; // tương thích Bước 1
      T.GameState._emit('prestige');
      const d = this.baseDef();
      T.StoryEngine && T.StoryEngine.announce(`Định Hướng Tiến Hoá: ${d.name}`, { title: 'Đại Hiền Giả', icon: d.icon, sub: d.desc, dur: 2.4 });
      return true;
    },
    awaken(track) {
      const s = this.state();
      if (!this.canAwaken() || this.trackLocked(track)) return false;
      const id = this.awakeningFor(s.base, track);
      if (!id) return false;
      s.second = track;
      s.awakening = id;
      const a = this.awakeningDef();
      const G = T.GameState;
      s.sigGranted = false;
      if (a.signature && !G.hasSkill(a.signature)) {
        G.absorbSkill(a.signature);
        s.sigGranted = true;
        const hb = G.data.skills.hotbar;
        if (!hb.includes(a.signature)) { hb[hb.length >= 4 ? 3 : hb.length] = a.signature; G._emit('skills'); }
      }
      G.setHp(G.getStats().maxHp);
      G.setMp(G.getStats().maxMp);
      G._emit('prestige');
      T.StoryEngine && T.StoryEngine.announce(`Tiến Hoá: ${a.name}!`, { title: 'Đại Hiền Giả', icon: a.icon, sub: a.perk, dur: 3 });
      return true;
    },
    /** Thức Tỉnh lại thành Chân Ma Vương sau Chương 5 (giữ nhánh cơ bản, miễn phí lần đầu). */
    canAscend() {
      const s = this.state();
      return !!s.awakening && s.awakening !== 'true_demon_lord' && !this.trackLocked('demon_lord');
    },
    ascend() {
      if (!this.canAscend()) return false;
      this._clearAwakening();
      return this.awaken('demon_lord');
    },
    respecCost() { return this.cfg().respecCost || 500; },
    respec() {
      const G = T.GameState;
      const s = this.state();
      if (!s.base) return false;
      if (G.data.player.gold < this.respecCost()) { T.toast(`Cần ${this.respecCost()} Vàng để đặt lại.`); return false; }
      G.addGold(-this.respecCost());
      this._clearAwakening();
      s.base = null;
      G.data.classBranch = null;
      G._emit('prestige');
      G.setHp(Math.min(G.data.player.hp, G.getStats().maxHp));
      G.setMp(Math.min(G.data.player.mp, G.getStats().maxMp));
      return true;
    },
    _clearAwakening() {
      const G = T.GameState;
      const s = this.state();
      const a = this.awakeningDef();
      // Gỡ kỹ năng đặc trưng chỉ khi nó đến từ Thức Tỉnh (Megiddo của ải 5-2 thì giữ)
      if (a && a.signature && s.sigGranted) {
        const sk = G.data.skills;
        sk.absorbed = sk.absorbed.filter((x) => x !== a.signature);
        sk.hotbar = sk.hotbar.filter((x) => x !== a.signature);
        G._emit('skills');
      }
      s.second = null;
      s.awakening = null;
      s.sigGranted = false;
    },

    // ---------------- Chỉ số & hệ số ----------------
    _defs() { return [this.baseDef(), this.awakeningDef()].filter(Boolean); },
    statBonus() {
      const out = {};
      for (const d of this._defs()) for (const [k, v] of Object.entries(d.stats || {})) out[k] = (out[k] || 0) + v;
      return out;
    },
    mult(key) {
      let m = 1;
      for (const d of this._defs()) if (d.mods && typeof d.mods[key] === 'number') m *= d.mods[key];
      return m;
    },
    add(key) {
      let s = 0;
      for (const d of this._defs()) if (d.mods && typeof d.mods[key] === 'number') s += d.mods[key];
      return s;
    },
    _max(key, base) {
      let v = base;
      for (const d of this._defs()) if (d.mods && typeof d.mods[key] === 'number') v = Math.max(v, d.mods[key]);
      return v;
    },
    executeRatio() {
      const G = T.GameState;
      let r = this._max('executeRatio', BASE_EXECUTE);
      if (G.hasSkill('gluttony')) r += 0.05;
      if (G.hasSkill('beelzebuth')) r += 0.05;
      if (T.Endgame) r += T.Endgame.ultValue('executeRatio'); // Ultimate Beelzebuth (Bước 8)
      return Math.min(0.45, r);
    },
    devourHeal() {
      const G = T.GameState;
      let h = BASE_DEVOUR_HEAL;
      for (const d of this._defs()) if (d.mods && d.mods.devourHeal) h = Math.max(h, BASE_DEVOUR_HEAL + d.mods.devourHeal);
      if (G.hasSkill('gluttony')) h += 0.1;
      if (G.hasSkill('beelzebuth')) h += 0.1;
      if (T.Endgame) h += T.Endgame.ultValue('devourHeal');
      return h;
    },
    cdMult() {
      const ult = T.Endgame ? 1 + T.Endgame.ultValue('cdMult') : 1; // Ultimate Raphael (Bước 8)
      return this.mult('cdMult') * (T.GameState.hasSkill('raphael') ? 0.85 : 1) * ult;
    },

    /**
     * Bước 13: loại vũ khí Rimuru được mặc theo Định Hướng / Nhánh Tiến Hoá (field "weapons" trong classes.json).
     * null = chưa chọn định hướng → mọi loại. ['*'] = Chân Ma Vương → mọi loại.
     */
    weaponTypes() {
      const d = this.awakeningDef() || this.baseDef();
      if (!d || !d.weapons || d.weapons.includes('*')) return null;
      return d.weapons;
    },
    /** Nhãn ngắn hiển thị (HUD / bảng). */
    label() {
      const a = this.awakeningDef(), b = this.baseDef();
      if (a) return a.name; // Bước 13: không ghép emoji — icon vector vẽ riêng (T.HudIcons, field "icon")
      if (b) return b.name;
      return null;
    },
    /** Buff thụ động cho thanh trạng thái. */
    buff() {
      const a = this.awakeningDef(), b = this.baseDef();
      const d = a || b;
      if (!d) return null;
      return { id: 'prestige', icon: d.icon, glyph: d.icon, color: d.color, label: `${d.name}: ${a ? a.perk : d.desc}`, passive: true };
    },
  };

  T.Prestige = Prestige;
})();
