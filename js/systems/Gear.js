/**
 * Gear.js — Trang bị bản thể + Bộ Khế Ước Ma Tố (Fatebound) + Xưởng Rèn
 * ---------------------------------------------------------------------
 * Mỗi món là 1 BẢN THỂ riêng trong GameState.data.gear:
 *   { uid, base, rarity, plus, sigils: [setId, ...], fixed: setId|null, isNew }
 *   base   → mẫu gốc trong equipment.json (slot, stats, weaponSprite)
 *   rarity → forge.json rarities — Bước 15: 7 bậc chuẩn nguyên tác Tensura
 *            normal Thường · special Đặc Biệt · rare Hiếm · unique Độc Nhất · legend Truyền Thuyết ·
 *            god Thần Thoại · genesis Khởi Nguyên  (tên bậc cũ tự quy đổi: Gear.norm)
 *   extra  → chỉ số phụ sinh thêm khi mẫu gốc có ít dòng hơn số dòng của bậc (stats)
 *   keepAll→ đồ từ save cũ (trước v10): giữ nguyên mọi dòng chỉ số gốc, không bị cắt bớt
 *   plus   → cường hoá +0..+10 (mỗi cấp +10% chỉ số)
 *   sigils → 1–2 ấn ký trong 6 bộ Khế Ước; fixed = ấn ký cố định của đồ rèn bộ Boss
 *
 * Bộ Khế Ước: đếm số món ĐANG MẶC mang ấn ký của bộ (mỗi món tính 1 lần / bộ)
 *   ≥ 2 món → bậc "2" · ≥ 3 món → bậc "3"  (forge.json → sets[*].tiers)
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const RARITY_ORDER = ['normal', 'special', 'rare', 'unique', 'legend', 'god', 'genesis'];
  // Bậc cũ (≤ Bước 14) → bậc mới. "mythical" là tên gọi khác của Thần Thoại.
  const LEGACY = { common: 'normal', uncommon: 'special', elite: 'special', epic: 'unique', legendary: 'legend', mythic: 'god', mythical: 'god' };
  // Chỉ số phụ cho bậc cao (giá trị gốc, nhân theo mult của bậc khi tính)
  const EXTRA_POOL = {
    weapon: { crit: 0.04, attackSpeed: 0.06, skillPower: 0.06, atk: 4 },
    other: { hpMax: 15, def: 2, mpMax: 12, crit: 0.03, spd: 0.04, skillPower: 0.05 },
  };
  const INT_STATS = new Set(['atk', 'def', 'hpMax', 'mpMax']);

  const Gear = {
    RARITY_ORDER,
    LEGACY,
    cfg() { return T.DataTables.raw.forge || {}; },
    /** Chuẩn hoá tên bậc (nhận cả tên cũ). */
    norm(r) { return RARITY_ORDER.includes(r) ? r : LEGACY[r] || 'normal'; },
    rank(r) { return RARITY_ORDER.indexOf(this.norm(r)); },
    rarity(r) { return (this.cfg().rarities || {})[this.norm(r)] || { name: r, color: '#94A3B8', mult: 1, sigils: [1, 1], weight: 1, stats: 9 }; },
    setDef(id) { return (this.cfg().sets || {})[id] || null; },
    setIds() { return Object.keys(this.cfg().sets || {}); },
    base(id) { return T.DataTables.equipment(id); },

    newUid() {
      const G = T.GameState.data;
      G.gearSeq = (G.gearSeq || 1) + 1;
      return 'g' + G.gearSeq.toString(36) + Math.floor(Math.random() * 1296).toString(36);
    },

    /** Tạo bản thể. opts: { rarity, plus, fixed, sigils } */
    create(baseId, opts = {}) {
      const b = this.base(baseId);
      if (!b) return null;
      const rarity = this.norm(opts.rarity || b.rarity || 'normal');
      const R = this.rarity(rarity);
      const lvNow = (T.GameState && T.GameState.data && T.GameState.data.player && T.GameState.data.player.level) || 1;
      const inst = { uid: this.newUid(), base: baseId, rarity, plus: opts.plus || 0, sigils: [], fixed: opts.fixed || null, isNew: true, ilv: opts.ilv || lvNow };
      // Bước 15: mẫu gốc ít dòng hơn số dòng của bậc → sinh thêm chỉ số phụ (lưu cố định trên bản thể)
      const baseKeys = Object.keys(b.stats || {});
      const need = Math.max(0, (R.stats || 1) - baseKeys.length);
      if (need) {
        const pool = Object.entries(EXTRA_POOL[b.slot === 'weapon' ? 'weapon' : 'other']).filter(([k]) => !baseKeys.includes(k));
        inst.extra = {};
        for (let i = 0; i < need && pool.length; i++) {
          const [k, v] = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
          inst.extra[k] = v;
        }
      }
      if (opts.sigils) inst.sigils = opts.sigils.slice();
      else {
        const [mn, mx] = R.sigils || [1, 1];
        const n = mn + Math.floor(Math.random() * (mx - mn + 1));
        if (inst.fixed) inst.sigils.push(inst.fixed);
        while (inst.sigils.length < Math.max(n, inst.fixed ? Math.max(2, n) : n)) {
          const s = this._randomSet(inst.sigils, !!R.rareSets);
          if (!s) break;
          inst.sigils.push(s);
        }
      }
      return inst;
    },

    /** Ấn ký ngẫu nhiên. Bộ hiếm (sets[*].rare — Uy Áp Chân Long) chỉ có trên đồ Thần Thoại. */
    _randomSet(exclude = [], allowRare = false) {
      const pool = this.setIds().filter((s) => !exclude.includes(s) && (allowRare || !(this.setDef(s) || {}).rare));
      return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    },

    /** Quay phẩm chất. boost 0 = bình thường; boost 1..3 dời lên phẩm chất cao. */
    rollRarity(boost = 0, minRarity = null) {
      const rs = this.cfg().rarities || {};
      let order = RARITY_ORDER.filter((r) => rs[r]);
      if (minRarity) order = order.slice(Math.max(0, order.indexOf(this.norm(minRarity))));
      if (order.every((r) => !rs[r].weight)) return order[0]; // chỉ còn bậc nguồn đặc biệt
      const w = order.map((r, i) => (rs[r].weight !== undefined ? rs[r].weight : 1) * Math.pow(1 + boost * 1.6, i));
      let x = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < order.length; i++) { x -= w[i]; if (x <= 0) return order[i]; }
      return order[0];
    },

    randomBase(slot) {
      const all = (T.DataTables.raw.equipment && T.DataTables.raw.equipment.entries) || {};
      const ids = Object.keys(all).filter((id) => !all[id].forgeOnly && (!slot || all[id].slot === slot));
      return ids[Math.floor(Math.random() * ids.length)];
    },

    /** Rơi đồ ngẫu nhiên. */
    roll({ boost = 0, minRarity = null, slot = null, rarity = null, fixed = null } = {}) {
      return this.create(this.randomBase(slot), { rarity: rarity ? this.norm(rarity) : this.rollRarity(boost, minRarity), fixed });
    },

    // ---------------- Lực chiến (Bước 8.2 — màn Túi đồ) ----------------
    /** Trọng số quy đổi chỉ số → điểm lực chiến (dùng chung cho món đồ & nhân vật). */
    POWER_W: { atk: 4, def: 3, hpMax: 0.5, maxHp: 0.5, mpMax: 0.3, maxMp: 0.3, crit: 400, skillPower: 300, attackSpeed: 300, spd: 120, magiculeGain: 100 },
    /** Lực chiến của 1 món (chỉ số × trọng số + thưởng ấn ký). So sánh để hiện mũi tên "mạnh hơn". */
    power(inst) {
      if (!inst) return 0;
      let p = 0;
      for (const [k, v] of Object.entries(this.stats(inst))) p += (this.POWER_W[k] || 0) * v;
      return Math.round(p + (inst.sigils || []).length * 25);
    },
    /** Món này mạnh hơn món đang mặc cùng ô? */
    isUpgrade(inst) {
      if (!this.canRimuruUse(inst).ok) return false; // Bước 13: không hợp nhánh → không gợi ý mạnh hơn
      const G = T.GameState;
      if (!inst || G.isEquipped(inst.uid)) return false;
      const cur = G.getGear(G.data.equipment[this.slotOf(inst)]);
      return this.power(inst) > this.power(cur);
    },
    /** Lực chiến tổng của nhân vật (chỉ số cuối cùng + cấp). */
    playerPower() {
      const G = T.GameState;
      const s = G.getStats();
      let p = G.data.player.level * 10;
      for (const [k, v] of Object.entries(s)) p += (this.POWER_W[k] || 0) * (v || 0);
      return Math.round(p);
    },

    // ---------------- Hiển thị ----------------
    name(inst) {
      const b = this.base(inst.base) || { name: inst.base };
      return `${b.name}${inst.plus ? ' +' + inst.plus : ''}`;
    },
    color(inst) { return this.rarity(inst.rarity).color; },
    slotOf(inst) { return (this.base(inst.base) || {}).slot; },

    // ---------------- Bước 13: loại vũ khí & khoá theo chuyên môn ----------------
    WEAPON_TYPES: {
      sword: 'Kiếm / Katana', staff: 'Trượng / Ấn phép', heavy: 'Búa / Chùy / Cự Đao',
      dagger: 'Dao / Nhẫn Đao / Vuốt', potion: 'Bình thuốc / Hỗ trợ',
    },
    /** Vai trò đồng hành → loại vũ khí dùng được (hiển thị trong Túi, dùng khi lắp vũ khí cho đồng hành). */
    COMPANION_ROLES: {
      swordsman: { name: 'Kiếm sĩ', types: ['sword'], ids: ['benimaru', 'hakurou', 'shizue', 'gazel'] },
      caster: { name: 'Pháp sư / Hỗ trợ', types: ['staff', 'potion'], ids: ['shuna', 'vesta', 'treyni'] },
      bruiser: { name: 'Đấu sĩ / Đỡ đòn', types: ['heavy'], ids: ['shion', 'geld', 'gobta', 'rigurd', 'kaijin', 'garm', 'dold', 'mildo', 'kurobe'] },
      assassin: { name: 'Sát thủ / Nhanh nhẹn', types: ['dagger'], ids: ['souei', 'diablo', 'milim'] },
    },
    weaponType(instOrId) {
      const b = this.base(typeof instOrId === 'string' ? instOrId : instOrId.base);
      return b && b.slot === 'weapon' ? b.weaponType || 'sword' : null;
    },
    typeName(t) { return this.WEAPON_TYPES[t] || t; },
    SHORT_TYPES: { sword: 'Kiếm', staff: 'Trượng', heavy: 'Vũ khí nặng', dagger: 'Dao/Vuốt', potion: 'Bình thuốc' },
    companionRole(id) {
      for (const [k, r] of Object.entries(this.COMPANION_ROLES)) if (r.ids.includes(id)) return { id: k, ...r };
      return null;
    },
    /** Tên các đồng hành (đã có trong danh sách) hợp với loại vũ khí này. */
    companionsFor(type) {
      const out = [];
      for (const r of Object.values(this.COMPANION_ROLES)) if (r.types.includes(type)) for (const id of r.ids) { const c = T.DataTables.character(id); if (c) out.push(c.name); }
      return out;
    },
    /**
     * Rimuru có được mặc món này không (theo Định Hướng / Nhánh Tiến Hoá)? → { ok, reason }
     * Ấn phép riêng của dạng Slime (formRestriction "slime") luôn dùng được.
     */
    canRimuruUse(inst) {
      const b = this.base(inst.base);
      if (!b || b.slot !== 'weapon' || b.formRestriction === 'slime') return { ok: true };
      const types = T.Prestige && T.Prestige.weaponTypes ? T.Prestige.weaponTypes() : null;
      const t = b.weaponType || 'sword';
      if (!types || types.includes(t)) return { ok: true };
      const d = T.Prestige.awakeningDef() || T.Prestige.baseDef();
      return { ok: false, reason: `${d.name} chỉ dùng ${types.map((x) => this.typeName(x)).join(' · ')}`, short: `${d.name} chỉ dùng ${types.map((x) => this.SHORT_TYPES[x] || x).join(' / ')}` };
    },
    stats(inst) {
      const b = this.base(inst.base);
      if (!b) return {};
      const R = this.rarity(inst.rarity);
      const k = R.mult * (1 + (inst.plus || 0) * ((this.cfg().enhance || {}).statPerLevel || 0.1));
      const out = {};
      // Bước 15: số dòng chỉ số theo bậc (đồ save cũ keepAll → giữ đủ mọi dòng gốc)
      let entries = Object.entries(b.stats || {});
      if (!inst.keepAll) entries = entries.slice(0, Math.max(1, R.stats || entries.length));
      for (const [s, v] of entries.concat(Object.entries(inst.extra || {}))) {
        const val = (out[s] || 0) + v * k;
        out[s] = INT_STATS.has(s) ? Math.round(val) : Math.round(val * 1000) / 1000;
      }
      // hiệu ứng đặc biệt (Truyền Thuyết trở lên) — cộng cố định, không nhân cường hoá
      for (const [s, v] of Object.entries(R.bonus || {})) out[s] = Math.round(((out[s] || 0) + v) * 1000) / 1000;
      return out;
    },
    /** Dòng hiệu ứng đặc biệt của bậc (hoặc null). */
    effectText(inst) { return this.rarity(inst.rarity).effect || null; },
    statText(inst) {
      const LBL = { atk: 'ATK', def: 'DEF', hpMax: 'HP', mpMax: 'MP', spd: 'Tốc chạy', crit: 'Chí mạng', attackSpeed: 'Tốc đánh', skillPower: 'Sức mạnh kỹ năng', magiculeGain: 'Ma Tố nhận' };
      return Object.entries(this.stats(inst)).map(([k, v]) => {
        const pct = !INT_STATS.has(k);
        return `${LBL[k] || k} ${v >= 0 ? '+' : ''}${pct ? Math.round(v * 100) + '%' : v}`;
      });
    },
    sigilText(inst) {
      return inst.sigils.map((s) => {
        const d = this.setDef(s) || { name: s, icon: '◆' };
        return `${d.icon} ${d.name}${inst.fixed === s ? ' (cố định)' : ''}`;
      });
    },

    // ---------------- Bộ Khế Ước ----------------
    setCounts(list) {
      const c = {};
      for (const g of list) for (const s of new Set(g.sigils)) c[s] = (c[s] || 0) + 1;
      return c;
    },
    /** { setId: { tier: '2'|'3', count, ...tierValues } } cho đồ đang mặc. */
    activeSets() {
      const G = T.GameState;
      const counts = this.setCounts(G.equippedGear());
      const out = {};
      for (const [s, n] of Object.entries(counts)) {
        const d = this.setDef(s);
        if (!d || n < 2) continue;
        const tier = n >= 3 ? '3' : '2';
        out[s] = { tier, count: n, ...(d.tiers[tier] || {}) };
      }
      return out;
    },
    /** Giá trị bậc đang kích hoạt của 1 bộ, hoặc null. */
    active(setId) {
      return this.activeSets()[setId] || null;
    },

    // ---------------- Xưởng Rèn ----------------
    salvageValue(inst) {
      const cfg = this.cfg().salvage || {};
      const m = Math.round(((cfg.magicules || {})[this.norm(inst.rarity)] || 5) * (1 + (inst.plus || 0) * 0.2));
      const stones = this.rank(inst.rarity) >= this.rank(cfg.stoneFrom || 'unique') ? (this.rank(inst.rarity) >= this.rank('god') ? 2 : 1) : 0;
      return { magicules: m, stones };
    },
    enhanceCost(inst) {
      const e = this.cfg().enhance || {};
      const i = inst.plus || 0;
      if (i >= this.enhanceMax(inst)) return null;
      return { gold: e.gold[i], magicules: e.magicules[i], rate: e.successRate[i] };
    },
    /** Cường hoá tối đa theo bậc (Thường +4 · Đặc Biệt +6 · Hiếm +8 · Độc Nhất trở lên +10). */
    enhanceMax(inst) { return Math.min((this.cfg().enhance || {}).max || 10, this.rarity(inst.rarity).enhanceMax || 10); },
    /** Cường hoá: trả về { ok, success, reason }. Thất bại vẫn mất phí nhưng không tụt cấp. */
    enhance(inst) {
      const G = T.GameState;
      const c = this.enhanceCost(inst);
      if (!c) return { ok: false, reason: `Đã đạt +${this.enhanceMax(inst)} — tối đa của bậc ${this.rarity(inst.rarity).name}.` };
      if (G.data.player.gold < c.gold) return { ok: false, reason: `Thiếu Vàng (cần ${c.gold}).` };
      if (G.data.player.magicules < c.magicules) return { ok: false, reason: `Thiếu Ma Tố (cần ${c.magicules}).` };
      G.addGold(-c.gold);
      G.spendMagicules(c.magicules);
      const success = Math.random() < c.rate;
      if (success) inst.plus = (inst.plus || 0) + 1;
      G._emit('gear');
      return { ok: true, success };
    },
    /** Tẩy luyện: đổi ngẫu nhiên các ấn ký KHÔNG cố định. */
    reroll(inst) {
      const G = T.GameState;
      const rc = this.cfg().reroll || {};
      if (G.countItem(rc.stoneItem) < (rc.cost || 1)) return { ok: false, reason: 'Thiếu Đá Tinh Luyện.' };
      G.removeItem(rc.stoneItem, rc.cost || 1);
      const keep = inst.fixed ? [inst.fixed] : [];
      const n = inst.sigils.length;
      const out = keep.slice();
      while (out.length < n) {
        const s = this._randomSet(out, !!this.rarity(inst.rarity).rareSets);
        if (!s) break;
        out.push(s);
      }
      inst.sigils = out;
      G._emit('gear');
      return { ok: true };
    },
    /** Rèn bộ Boss theo công thức forge.json. */
    canCraft(recipeId) {
      const r = (this.cfg().recipes || {})[recipeId];
      if (!r) return { ok: false, reason: '?' };
      const G = T.GameState;
      for (const [k, v] of Object.entries(r.cost)) {
        const have = k === 'gold' ? G.data.player.gold : G.countItem(k);
        if (have < v) return { ok: false, reason: `Thiếu ${k === 'gold' ? 'Vàng' : (T.DataTables.item(k) || {}).name || k} (${have}/${v})` };
      }
      return { ok: true };
    },
    craft(recipeId) {
      const chk = this.canCraft(recipeId);
      if (!chk.ok) return chk;
      const r = this.cfg().recipes[recipeId];
      const G = T.GameState;
      for (const [k, v] of Object.entries(r.cost)) {
        if (k === 'gold') G.addGold(-v);
        else G.removeItem(k, v);
      }
      const inst = this.create(r.base, { rarity: r.rarity, fixed: r.fixedSigil });
      G.addGear(inst);
      return { ok: true, inst };
    },
  };

  T.Gear = Gear;
})();
