/**
 * Endgame.js — Bước 8: Mê Cung 100 Tầng Ramiris · Ultimate Skill · Đột Kích Bát Tinh
 * ----------------------------------------------------------------------------------
 * Dữ liệu: data/endgame.json   Trạng thái: GameState.data.endgame
 *   labyrinth: { best, runs, clears, checkpoints:[1, 11, 21...], ultimateUnlocked }
 *   ultimates: { raphael: 0..5, beelzebuth, uriel, megiddo_plus }
 *   raid:      { best, bestRank, runs, clears, scores:[{score, rank, rounds, at}], shards }
 *
 * Mê Cung:
 *   scaleFor(f)  = scale.base + scale.perFloor × f           (quái mạnh dần theo tầng)
 *   stageFor(f)  → định nghĩa "ải ảo" cho DungeonRunScene (theme / quần thể quái theo dải tầng,
 *                  Thủ Hộ ở tầng chia hết cho 10)
 *   recordFloor(f) → kỷ lục + checkpoint + mở Ultimate khi kỷ lục ≥ 50
 * Ultimate: ultValue(key) cộng hiệu ứng tất cả Ultimate theo cấp (Prestige/CombatSystem đọc)
 * Đột Kích: raidScale(vòng), scoreRound({ time, dmgTaken, maxHp }), rankFor(điểm), recordRaid(kết quả)
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const Endgame = {
    cfg() { return T.DataTables.endgame(); },
    lab() { return this.cfg().labyrinth || {}; },
    raidCfg() { return this.cfg().raid || {}; },
    state() {
      const d = T.GameState.data;
      if (!d.endgame) d.endgame = {};
      const e = d.endgame;
      e.labyrinth = Object.assign({ best: 0, runs: 0, clears: 0, checkpoints: [1], ultimateUnlocked: false }, e.labyrinth || {});
      e.ultimates = e.ultimates || {};
      e.raid = Object.assign({ best: 0, bestRank: null, runs: 0, clears: 0, scores: [], shards: 0 }, e.raid || {});
      return e;
    },
    unlocked() { return T.GameState.meets ? T.GameState.meets(this.lab().unlock || {}) : true; },

    // ================= Mê Cung =================
    scaleFor(f) {
      const s = this.lab().scale || { base: 5, perFloor: 0.11 };
      return Math.round((s.base + s.perFloor * f) * 100) / 100;
    },
    bandFor(f) {
      const bands = this.lab().bands || [];
      return bands.find((b) => f <= b.to) || bands[bands.length - 1] || { theme: 'cave', pool: ['giant_ant'], hpMult: 1, name: 'Mê Cung' };
    },
    guardianFor(f) {
      return (this.lab().guardians || {})[String(f)] || null;
    },
    isGuardianFloor(f) { return !!this.guardianFor(f); },
    stageFor(f) {
      const L = this.lab();
      const band = this.bandFor(f);
      const g = this.guardianFor(f);
      const rooms = (L.rooms || {})[g ? 'guardian' : 'normal'] || [2, 3];
      const st = {
        id: 'LAB', labyrinth: true,
        name: g ? `Thủ Hộ Mê Cung — ${(T.DataTables.monster(g.monster) || {}).name || g.monster}` : band.name,
        theme: band.theme, floors: L.floors || 100, rooms,
        recommendedLevel: 60, monsterScale: this.scaleFor(f), hpMult: band.hpMult || 1, atkFactor: (L.scale || {}).atkFactor || 0.6,
        monsters: band.pool, boss: g ? g.monster : null, bossHere: !!g,
        objectives: [], intro: g ? g.intro : null,
        groundStyle: 'marble', groundVariant: Math.floor((f - 1) / 10), // cẩm thạch Ramiris đổi sắc mỗi 10 tầng Thủ Hộ
        onClear: { title: L.clearTitle, setFlags: { labyrinthCleared: true } },
      };
      return st;
    },
    checkpoints() {
      const s = this.state().labyrinth;
      return [...new Set([1, ...s.checkpoints])].filter((f) => f <= (this.lab().floors || 100)).sort((a, b) => a - b);
    },
    /** Gọi khi VƯỢT tầng f. */
    recordFloor(f) {
      const s = this.state().labyrinth;
      const L = this.lab();
      let news = [];
      if (f > s.best) { s.best = f; news.push('record'); }
      if (this.isGuardianFloor(f) && f < (L.floors || 100) && !s.checkpoints.includes(f + 1)) { s.checkpoints.push(f + 1); news.push('checkpoint'); }
      if (!s.ultimateUnlocked && s.best >= (L.ultimateUnlockFloor || 50)) {
        s.ultimateUnlocked = true;
        news.push('ultimate');
        T.StoryEngine.announce('Mở khoá nâng cấp ULTIMATE SKILL!', { title: 'Mê Cung Ramiris', icon: '✦', sub: 'Trang bị Thần Thoại (Đỏ) · bộ Uy Áp Chân Long bắt đầu rơi', dur: 3.2 });
      }
      if (f >= (L.floors || 100)) s.clears++;
      T.GameState._emit('endgame');
      return news;
    },
    floorReward(f) {
      const R = (this.lab().rewards || {}).perFloor || {};
      const v = (k) => (R[k] ? Math.round(R[k][0] + R[k][1] * f) : 0);
      const r = { gold: v('gold'), magicules: v('magicules'), exp: v('exp') };
      if (this.isGuardianFloor(f)) {
        const gr = (this.lab().rewards || {}).guardian || {};
        r.gold *= gr.goldMult || 1;
        r.magicules *= gr.magiculeMult || 1;
        r.items = (gr.items || []).slice();
      }
      return r;
    },
    mythicChance(f) {
      const M = this.lab().mythic || {};
      if (!M.fromFloor || f <= M.fromFloor) return 0;
      return Math.min(0.5, (M.chance || 0) + (M.perFloor || 0) * (f - M.fromFloor));
    },
    /** Trang bị Thần Thoại (god) mang bộ hiếm cố định. */
    rollMythic() {
      const M = this.lab().mythic || {};
      return T.Gear.roll({ rarity: 'god', fixed: M.set || null });
    },
    /** Bước 15 — tỉ lệ rơi Khởi Nguyên (genesis) của Boss/Thủ Hộ Mê Cung (0 nếu không thuộc nguồn). */
    genesisChance(refId, floor) {
      const Gn = this.lab().genesis || {};
      const c = (Gn.guardians || {})[refId] || 0;
      return floor >= 100 ? Math.max(c, Gn.floor100Bonus || 0) : c;
    },
    rollGenesis() {
      const M = this.lab().mythic || {};
      return T.Gear.roll({ rarity: 'genesis', fixed: M.set || null });
    },

    // ================= Ultimate Skill =================
    ultUnlocked() { return !!this.state().labyrinth.ultimateUnlocked; },
    ultDefs() { return this.cfg().ultimates || {}; },
    ultLevel(id) { return this.state().ultimates[id] || 0; },
    ultCost(id) {
      const c = this.cfg().ultimateCost || {};
      const lv = this.ultLevel(id) + 1;
      return { magicules: (c.magicules || 0) * lv, items: (c.items || []).map((it) => ({ id: it.id, qty: it.qty * lv })) };
    },
    canUpgrade(id) {
      const d = this.ultDefs()[id];
      const G = T.GameState;
      if (!d) return { ok: false, reason: '?' };
      if (!this.ultUnlocked()) return { ok: false, reason: `Vượt tầng ${this.lab().ultimateUnlockFloor || 50} Mê Cung để mở` };
      if (this.ultLevel(id) >= (d.maxLevel || 5)) return { ok: false, reason: 'Đã tối đa' };
      if (d.requiresSkill && !G.hasSkill(d.requiresSkill)) return { ok: false, reason: `Cần kỹ năng ${(T.DataTables.skill(d.requiresSkill) || {}).name || d.requiresSkill}` };
      const c = this.ultCost(id);
      if (G.data.player.magicules < c.magicules) return { ok: false, reason: `Thiếu Ma Tố (${c.magicules})` };
      for (const it of c.items) if (G.countItem(it.id) < it.qty) return { ok: false, reason: `Thiếu ${(T.DataTables.item(it.id) || {}).name || it.id} ×${it.qty}` };
      return { ok: true };
    },
    upgrade(id) {
      const chk = this.canUpgrade(id);
      if (!chk.ok) { T.toast(`✦ ${chk.reason}`); return false; }
      const G = T.GameState;
      const d = this.ultDefs()[id];
      const c = this.ultCost(id);
      G.spendMagicules(c.magicules);
      for (const it of c.items) G.removeItem(it.id, it.qty);
      const st = this.state();
      st.ultimates[id] = this.ultLevel(id) + 1;
      if (d.grantSkill && !G.hasSkill(d.grantSkill)) G.absorbSkill(d.grantSkill);
      G._emit('endgame');
      T.StoryEngine.announce(`${d.name} — Cấp ${st.ultimates[id]}`, { title: 'Ultimate Skill', icon: d.icon, sub: d.desc, dur: 2.4 });
      return true;
    },
    /** Tổng hiệu ứng Ultimate theo khoá (cdMult / executeRatio / devourHeal / damageTaken / megiddoMult). */
    ultValue(key) {
      let v = 0;
      for (const [id, d] of Object.entries(this.ultDefs())) {
        const lv = this.ultLevel(id);
        if (lv && d.perLevel && typeof d.perLevel[key] === 'number') v += d.perLevel[key] * lv;
      }
      return v;
    },

    // ================= Ải Tài Nguyên (Bước 8.2) =================
    resources() { return this.cfg().resources || []; },
    resource(id) { return this.resources().find((r) => r.id === id) || null; },
    _today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; },
    resourceRunsLeft(id) {
      const r = this.resource(id);
      if (!r) return 0;
      const s = (this.state().resources = this.state().resources || {});
      const rec = s[id];
      const used = rec && rec.day === this._today() ? rec.runs : 0;
      return Math.max(0, (r.dailyRuns || 3) - used);
    },
    resourceLock(id) {
      const r = this.resource(id);
      if (!r) return '?';
      if (!T.GameState.meets(r.unlock || {})) return r.lockText || 'Chưa mở khoá';
      if (this.resourceRunsLeft(id) <= 0) return 'Hết lượt hôm nay';
      return null;
    },
    /** Trừ 1 lượt + phát thưởng khi hoàn thành ải Tài Nguyên. Trả về mô tả thưởng. */
    claimResource(id) {
      const r = this.resource(id);
      const G = T.GameState;
      const lv = G.data.player.level;
      const s = (this.state().resources = this.state().resources || {});
      const day = this._today();
      if (!s[id] || s[id].day !== day) s[id] = { day, runs: 0 };
      s[id].runs++;
      const rw = r.reward || {};
      const val = (k) => Math.round(rw[k][0] + rw[k][1] * lv);
      const out = [];
      if (rw.magicules) { const n = val('magicules'); G.addMagicules(n); out.push(`+${n} Ma Tố`); }
      if (rw.gold) { const n = val('gold'); G.addGold(n); out.push(`+${n} Vàng`); }
      if (rw.stones) { const n = val('stones'); G.addItem('magicule_stone', n); out.push(`+${n} Đá Tinh Luyện`); }
      if (rw.souls) {
        const n = val('souls');
        const pool = Object.keys((T.DataTables.raw.equipment || {}).items || {}).filter((k) => k.startsWith('soul_') && (r.monsters || []).concat(r.boss || []).some((m) => k === 'soul_' + m));
        for (let i = 0; i < n && pool.length; i++) { const it = pool[Math.floor(Math.random() * pool.length)]; G.addItem(it, 1); out.push(`+1 ${(T.DataTables.item(it) || {}).name}`); }
        if (lv >= (rw.demonSoulLevel || 50) && Math.random() < (rw.demonSoulChance || 0)) { G.addItem('demon_lord_soul', 1); out.push('+1 Mảnh Hồn Ma Vương'); }
      }
      G._emit('endgame');
      return out;
    },

    // ================= Đột Kích Bát Tinh =================
    raidUnlocked() { return T.GameState.meets ? T.GameState.meets(this.raidCfg().unlock || {}) : true; },
    raidScale(round) {
      const s = this.raidCfg().scale || { base: 3.5, perLevel: 0.08, perRound: 0.5 };
      return Math.round((s.base + s.perLevel * T.GameState.data.player.level + s.perRound * round) * 100) / 100;
    },
    scoreRound({ time, dmgTaken, maxHp }) {
      const S = this.raidCfg().score || {};
      const tm = S.time || { max: 1500, perSec: 15 };
      const timeB = Math.max(0, Math.round(tm.max - tm.perSec * time));
      const hitB = Math.round((S.noHit || 0) * Math.max(0, 1 - dmgTaken / Math.max(1, maxHp)));
      return { base: S.base || 1000, time: timeB, noHit: hitB, total: (S.base || 1000) + timeB + hitB };
    },
    rankFor(score) {
      const ranks = this.raidCfg().ranks || [];
      return ranks.find((r) => score >= r.min) || ranks[ranks.length - 1] || { id: 'C', color: '#fff', shards: 1 };
    },
    /** result: { score, rounds, cleared } → lưu bảng xếp hạng, trả về { rank, placed, best } */
    recordRaid(result) {
      const R = this.state().raid;
      const rank = this.rankFor(result.score);
      R.runs++;
      if (result.cleared) R.clears++;
      const entry = { score: result.score, rank: rank.id, rounds: result.rounds, cleared: !!result.cleared, at: Date.now(), lv: T.GameState.data.player.level };
      if (entry.rounds > 0) R.scores.push(entry); // lượt gục ngay vòng 1 không vào bảng xếp hạng
      R.scores.sort((a, b) => b.score - a.score);
      R.scores = R.scores.slice(0, this.raidCfg().leaderboardSize || 10);
      const best = result.score > R.best;
      if (best) { R.best = result.score; R.bestRank = rank.id; }
      T.GameState._emit('endgame');
      return { rank, placed: R.scores.indexOf(entry), best };
    },
  };

  T.Endgame = Endgame;
})();
