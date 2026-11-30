/**
 * Naming.js — Hệ Thống Đặt Tên (contracts.json, type "naming")
 * ------------------------------------------------------------
 *   Naming.list()            → [{ id, contract, char, named, can, reason }]
 *   Naming.perform(id)       → tốn Ma Tố, bật cờ contract_<char>, nhận grants
 *                              (đồng hành / kỹ năng / XP Làng) → trả { before, after } model
 *   Naming.modelFor(charId)  → model theo trạng thái tên: unnamedModelId ↔ namedModelId/modelId
 *   Naming.displayName(id)   → tên thật (đã đặt) hoặc unnamedName / "???"
 *   Naming.companionStats(id)→ chỉ số AI đồng hành (đã đặt tên × namedBonus)
 * Sau khi đặt tên: DataTables.isNamed() = true → mở Anime Standing Portrait.
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const Naming = {
    bonus() {
      return (T.DataTables.raw.contracts && T.DataTables.raw.contracts.namedBonus) || { atkMult: 1.6, cdMult: 0.8, passiveMult: 1.5, unisonMult: 1.5 };
    },
    isNamed(charId) {
      return T.DataTables.isNamed(charId, T.GameState.data.storyFlags);
    },
    modelFor(charId) {
      const c = T.DataTables.character(charId) || {};
      if (this.isNamed(charId)) return c.namedModelId || c.modelId;
      return c.unnamedModelId || c.modelId;
    },
    displayName(charId) {
      const c = T.DataTables.character(charId) || {};
      if (!c.named || this.isNamed(charId)) return c.name || charId;
      return c.unnamedName || '???';
    },
    /** Chỉ số đồng hành sau khi áp thưởng Đặt Tên. */
    companionStats(charId) {
      const c = T.DataTables.character(charId) || {};
      const cs = { atk: 6, range: 'melee', cd: 1, speed: 80, ...(c.companion || {}) };
      if (!this.isNamed(charId)) return cs;
      const b = this.bonus();
      return { ...cs, atk: Math.round(cs.atk * b.atkMult), cd: cs.cd * b.cdMult, named: true };
    },
    passiveMult(charId) {
      return this.isNamed(charId) ? this.bonus().passiveMult : 1;
    },

    _contracts() {
      const e = (T.DataTables.raw.contracts && T.DataTables.raw.contracts.entries) || {};
      return Object.entries(e).filter(([, c]) => c.type === 'naming').map(([id, c]) => ({ id, c }));
    },

    check(id) {
      const G = T.GameState;
      const c = T.DataTables.contract(id);
      if (!c) return { can: false, reason: '?' };
      if (this.isNamed(c.characterId)) return { can: false, reason: 'Đã đặt tên', named: true };
      const r = c.requires || {};
      for (const f of r.flags || []) if (!G.data.storyFlags[f]) return { can: false, reason: `Chưa đủ cốt truyện (${f})`, locked: true };
      if (r.level && G.data.player.level < r.level) return { can: false, reason: `Cần Lv.${r.level}`, locked: true };
      if (r.tempestLevel && G.data.tempest.level < r.tempestLevel) return { can: false, reason: `Cần Làng Tempest Lv.${r.tempestLevel}`, locked: true };
      if (G.data.player.magicules < c.magiculeCost) return { can: false, reason: `Thiếu Ma Tố (${G.data.player.magicules}/${c.magiculeCost})` };
      return { can: true, reason: '' };
    },

    list() {
      return this._contracts().map(({ id, c }) => {
        const chk = this.check(id);
        return { id, contract: c, char: T.DataTables.character(c.characterId) || {}, named: !!chk.named, can: chk.can, locked: !!chk.locked, reason: chk.reason };
      });
    },

    perform(id) {
      const chk = this.check(id);
      if (!chk.can) return { ok: false, reason: chk.reason };
      const G = T.GameState;
      const c = T.DataTables.contract(id);
      const charId = c.characterId;
      const before = this.modelFor(charId);
      const statsBefore = this.companionStats(charId);
      G.spendMagicules(c.magiculeCost);
      G.setFlag(`contract_${charId}`, true);
      const g = c.grants || {};
      if (g.companion) G.addCompanion(g.companion);
      for (const s of g.skills || []) G.absorbSkill(s);
      if (g.tempestXp) G.addTempestXp(g.tempestXp);
      T.events.emit('naming:done', { id, charId });
      return { ok: true, charId, before, after: this.modelFor(charId), statsBefore, statsAfter: this.companionStats(charId) };
    },
  };

  T.Naming = Naming;
})();
