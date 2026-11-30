/**
 * EndgameScenes.js — Bước 8: LABYRINTH_ENDGAME (Mê Cung 100 Tầng Ramiris) · OCTAGRAM_RAID (Đột Kích Bát Tinh)
 * --------------------------------------------------------------------------------------------------------
 * Cả hai KẾ THỪA DungeonRunScene (Object.create) và chỉ ghi đè các điểm móc:
 *   _resolveStage(params) → "ải ảo" sinh từ data/endgame.json (T.Endgame)
 *   _bannerText · _locationText · objectivesView · _afterEnter · _beforeNextFloor · _dropGear
 *   _onWaveStart / _onWaveCleared (Đột Kích) · _nextFloor · onPlayerDefeated
 *
 * LABYRINTH_ENDGAME params: { floor, seed?, startFloor? }
 *   Mỗi tầng: map Soul Knight ngẫu nhiên, chỉ số quái theo T.Endgame.scaleFor(tầng).
 *   Tầng chia hết cho 10 → phòng Boss có Thủ Hộ Mê Cung; vượt qua → mở checkpoint tầng kế tiếp
 *   và hỏi "Tiếp tục / Về Làng". Mỗi tầng vượt qua: ghi kỷ lục, thưởng, hồi 20% HP/MP.
 *   Tầng > 50: trang bị Thần Thoại mang bộ Uy Áp Chân Long có thể rơi · Thủ Hộ Zegion (35%) / Veldora Tầng 100 (chắc chắn): Khởi Nguyên.
 *
 * OCTAGRAM_RAID params: {}
 *   Đấu trường phòng thủ; mỗi "đợt" là 1 Ma Vương (endgame.json → raid.bosses). Chỉ số tăng theo vòng.
 *   Điểm mỗi vòng = cơ bản + thưởng thời gian + thưởng ít trúng đòn. Hết 6 vòng (hoặc gục) →
 *   bảng kết quả, xếp hạng S/A/B/C, Mảnh Hồn Ma Vương, lưu bảng xếp hạng top 10.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const Base = T.DungeonRunScene;
  const E = () => T.Endgame;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // =====================================================================
  //  MÊ CUNG 100 TẦNG RAMIRIS
  // =====================================================================
  const Labyrinth = Object.assign(Object.create(Base), {
    sceneName: 'LABYRINTH_ENDGAME',
    st: null,

    _resolveStage(params) {
      const f = clamp(Math.floor((params && params.floor) || 1), 1, E().lab().floors || 100);
      return { chapter: 0, stage: E().stageFor(f) };
    },
    _bannerText(stage, floor) {
      return `🌀 Mê Cung Ramiris — Tầng ${floor}/${stage.floors}${stage.bossHere ? ' · THỦ HỘ MÊ CUNG' : ''}`;
    },
    _locationText() {
      const st = this.st;
      return `🌀 Mê Cung · ${st.stage.bossHere ? 'Thủ Hộ' : this._band().name} · Tầng ${st.floor}/${st.stage.floors}`;
    },
    _band() { return E().bandFor(this.st.floor); },
    objectivesView() {
      const st = this.st;
      if (!st) return null;
      const L = E().state().labyrinth;
      const g = E().guardianFor(st.floor);
      const main = st.rooms.filter((r) => r.type !== 'treasure');
      const out = [
        { text: g ? `Hạ ${(T.DataTables.monster(g.monster) || {}).name}` : 'Dọn sạch các phòng và tới cổng', done: !!main[main.length - 1].cleared },
        { text: `Kỷ lục: Tầng ${L.best} · Quái ×${st.stage.monsterScale}`, done: st.floor <= L.best, optional: true },
      ];
      const mc = E().mythicChance(st.floor);
      if (mc > 0) out.push({ text: `Thần Thoại: ${Math.round(mc * 100)}%/món${g ? ' · Thủ Hộ chắc chắn rơi' : ''}`, done: false, optional: true });
      const gc = g ? E().genesisChance(g.monster, st.floor) : 0; // Bước 15: Khởi Nguyên
      if (gc > 0) out.push({ text: `Khởi Nguyên: ${gc >= 1 ? 'chắc chắn rơi' : Math.round(gc * 100) + '%'} khi hạ Thủ Hộ`, done: false, optional: true });
      return out;
    },
    _afterEnter(params) {
      const st = this.st;
      const s = E().state().labyrinth;
      if (params.newRun) { s.runs++; delete params.newRun; }
      st.labStart = params.startFloor || st.floor;
      params.startFloor = st.labStart;
    },
    /** Vượt tầng (trừ tầng 100): kỷ lục, thưởng, hồi phục. Tầng Thủ Hộ → hỏi Tiếp tục / Về Làng. */
    _beforeNextFloor() {
      const st = this.st;
      const G = T.GameState;
      const f = st.floor;
      this._floorCleared(f);
      if (!E().isGuardianFloor(f)) return true;
      const next = f + 1;
      const go = (scene, params) => { T.UI.close(); this.st = null; T.SceneManager.change(scene, params, { fade: 0.6 }); };
      T.UI.open(new T.Panels.InfoPanel({
        title: `🌀 Đã hạ Thủ Hộ Tầng ${f}!`,
        lines: () => [
          { t: `Checkpoint mới: có thể xuất phát lại từ Tầng ${next} ở Cổng Mê Cung.`, bold: true, color: '#ffe9a0', gap: 6 },
          `Kỷ lục: Tầng ${E().state().labyrinth.best} · Tầng kế tiếp: quái ×${E().scaleFor(next)}`,
          E().mythicChance(next) > 0 ? { t: `Thần Thoại rơi ${Math.round(E().mythicChance(next) * 100)}% mỗi món`, color: '#FB7185' } : '',
          `HP ${G.data.player.hp}/${G.getStats().maxHp} · MP ${G.data.player.mp}/${G.getStats().maxMp}`,
        ],
        buttons: () => [
          { label: `▶ Tầng ${next}`, action: () => go(this.sceneName, { stageId: 'LAB', floor: next, startFloor: st.labStart, seed: Base.newSeed() }) },
          { label: '🏘 Về Làng', action: () => { G.setRun(null); go('VILLAGE_HUB', {}); } },
        ],
      }));
      return false;
    },
    _floorCleared(f) {
      const G = T.GameState;
      const st = this.st;
      E().recordFloor(f);
      const r = E().floorReward(f);
      G.grantReward(r);
      const s = G.getStats();
      const heal = E().lab().healPerFloor || 0.2;
      G.setHp(G.data.player.hp + Math.round(s.maxHp * heal));
      G.setMp(G.data.player.mp + Math.round(s.maxMp * heal));
      T.toast(`🌀 Vượt Tầng ${f}! +${r.gold} Vàng · +${r.magicules} Ma Tố${r.items ? ' · Lõi Mê Cung' : ''} · hồi ${Math.round(heal * 100)}%`, 2600);
      if (st) st.effects.sparkle(st.player.x, st.player.y - 10, '#c8a0ff', 20, 26);
    },
    /** Tầng 100: chinh phục Mê Cung. */
    _nextFloor() {
      const st = this.st;
      if (!st.lastFloor) return Base._nextFloor.call(this);
      const G = T.GameState;
      const first = !E().state().labyrinth.clears;
      this._floorCleared(st.floor);
      const oc = st.stage.onClear || {};
      if (oc.setFlags) G.setFlags(oc.setFlags);
      if (first && oc.title) { G.data.title = oc.title; T.toast(`👑 Danh hiệu mới: ${oc.title}`, 3500); }
      T.StoryEngine.announce('CHINH PHỤC MÊ CUNG 100 TẦNG!', { title: 'Mê Cung Ramiris', icon: '🐉', sub: `Bạo Phong Long Veldora đã bị khuất phục · Lượt chinh phục: ${E().state().labyrinth.clears}`, dur: 4 });
      G.setRun(null);
      this.st = null;
      T.SceneManager.change('VILLAGE_HUB', {}, { fade: 0.8 });
    },
    _dropGear(a) {
      const st = this.st;
      const f = st.floor;
      const mc = E().mythicChance(f);
      const M = E().lab().mythic || {};
      if (a.boss && mc > 0 && M.guardianGuaranteed) {
        const g = E().rollMythic();
        if (g) st.effects.drop('gear', 1, a.x, a.y - 4, { gear: g });
      }
      // Bước 15: Khởi Nguyên — Thủ Hộ Veldora (Tầng 100, chắc chắn) · Thủ Hộ Zegion (35%)
      if (a.boss && Math.random() < E().genesisChance(a.refId, f)) {
        const g = E().rollGenesis();
        if (g) st.effects.drop('gear', 1, a.x + 10, a.y - 4, { gear: g });
      }
      const dr = (T.DataTables.raw.forge || {}).drops || {};
      const n = a.boss ? dr.boss || 2 : Math.random() < (dr.normal || 0.12) + f * 0.001 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const g = mc > 0 && Math.random() < mc ? E().rollMythic() : T.Gear.roll({ boost: a.boss ? 2.5 : 0.5 + f * 0.02, minRarity: a.boss ? 'unique' : f > 30 ? 'special' : null });
        if (g) st.effects.drop('gear', 1, a.x, a.y - 4, { gear: g });
      }
    },
    onPlayerDefeated() {
      const st = this.st;
      if (st) T.toast(`🌀 Dừng chân ở Tầng ${st.floor} · Kỷ lục: Tầng ${E().state().labyrinth.best}`, 3500);
      return Base.onPlayerDefeated.call(this);
    },
  });

  // =====================================================================
  //  ĐỘT KÍCH BÁT TINH (Boss Rush)
  // =====================================================================
  const Raid = Object.assign(Object.create(Base), {
    sceneName: 'OCTAGRAM_RAID',
    st: null,

    _resolveStage() {
      const R = E().raidCfg();
      return {
        chapter: 0,
        stage: {
          id: 'RAID', name: 'Đột Kích Bát Tinh', theme: R.theme || 'cave', floors: 1, rooms: [1, 1], mode: 'defense', groundStyle: 'marble', groundVariant: 7,
          monsterScale: E().raidScale(0), monsters: [], recommendedLevel: 60,
          waves: (R.bosses || []).map((b) => ({ boss: b })),
          objectives: [{ id: 'raid', type: 'waves', text: `Đánh bại ${(R.bosses || []).length} Ma Vương` }],
          onClear: {},
        },
      };
    },
    _bannerText() { return '👑 Đột Kích Bát Tinh — Thử thách các Ma Vương'; },
    _locationText() {
      const r = this.st.raid;
      return `👑 Đột Kích Bát Tinh · Vòng ${Math.max(1, r.round + 1)}/${this.st.stage.waves.length} · ${r.score} điểm`;
    },
    objectivesView() {
      const st = this.st;
      if (!st) return null;
      const r = st.raid;
      const bosses = st.stage.waves.map((w) => w.boss);
      return bosses.map((b, i) => {
        const res = r.rounds[i];
        const nm = (T.DataTables.monster(b) || {}).name || b;
        return { text: res ? `${nm} — ${res.total} điểm (${Math.round(res.time)}s)` : i === r.round ? `${nm} — ${Math.round(r.tRound)}s` : nm, done: !!res, optional: i !== r.round && !res };
      });
    },
    _afterEnter() {
      const G = T.GameState;
      this.st.raid = { round: -1, score: 0, rounds: [], tRound: 0, dmg: 0, shards: 0, done: false };
      G.setRun(null); // Đột Kích không lưu "Tiếp Tục" giữa chừng
    },
    _onWaveStart(idx) {
      const st = this.st;
      const boss = st.stage.waves[idx].boss;
      st.stage.monsterScale = E().raidScale(idx);
      Object.assign(st.raid, { round: idx, tRound: 0, dmg: 0 });
      const intro = (E().raidCfg().intro || {})[boss];
      if (intro) T.StoryEngine.say(intro);
    },
    _onWaveCleared(idx) {
      const st = this.st;
      const r = st.raid;
      if (r.rounds[idx]) return;
      const G = T.GameState;
      const s = G.getStats();
      const res = E().scoreRound({ time: r.tRound, dmgTaken: r.dmg, maxHp: s.maxHp });
      res.timeBonus = res.time;
      res.time = r.tRound;
      res.boss = st.stage.waves[idx].boss;
      r.rounds[idx] = res;
      r.score += res.total;
      const per = E().raidCfg().shardPerBoss || 1;
      G.addItem('demon_lord_soul', per);
      r.shards += per;
      const heal = E().raidCfg().healBetween || 0.35;
      G.setHp(G.data.player.hp + Math.round(s.maxHp * heal));
      G.setMp(G.data.player.mp + Math.round(s.maxMp * heal));
      const nm = (T.DataTables.monster(res.boss) || {}).name || res.boss;
      T.StoryEngine.announce(`Hạ ${nm}! +${res.total} điểm`, { title: `Vòng ${idx + 1}`, icon: '👑', sub: `Cơ bản ${res.base} · Thời gian +${res.timeBonus} · Ít trúng đòn +${res.noHit} · +${per} Mảnh Hồn Ma Vương`, dur: 2.4 });
      if (idx + 1 >= st.stage.waves.length) this._finish(true);
    },
    update(dt) {
      const st = this.st;
      if (!st) return;
      const G = T.GameState;
      const hp0 = G.data.player.hp;
      const paused = !!T.UI.panel || T.DialogueBox.active;
      Base.update.call(this, dt);
      if (!this.st || !st.raid) return;
      if (!paused && st.raid.round >= 0 && !st.raid.rounds[st.raid.round]) st.raid.tRound += dt;
      const d = hp0 - G.data.player.hp;
      if (d > 0) st.raid.dmg += d;
    },
    _nextFloor() {
      if (this.st && !this.st.raid.done) this._finish(true);
    },
    onPlayerDefeated() {
      if (!this.st || this._defeated) return;
      const G = T.GameState;
      this._defeated = true;
      const s = G.getStats();
      G.data.player.hp = s.maxHp;
      G.data.player.mp = s.maxMp;
      this._finish(false);
    },
    _finish(cleared) {
      const st = this.st;
      const r = st.raid;
      if (r.done) return;
      r.done = true;
      const G = T.GameState;
      const R = E().raidCfg();
      const bonus = cleared ? (R.score || {}).clearBonus || 0 : 0;
      const total = r.score + bonus;
      const rec = E().recordRaid({ score: total, rounds: r.rounds.filter(Boolean).length, cleared });
      const rankShards = cleared ? rec.rank.shards || 0 : 0;
      if (rankShards) G.addItem('demon_lord_soul', rankShards);
      E().state().raid.shards += r.shards + rankShards;
      st.telegraphs.length = 0;
      st.eproj.length = 0;
      const leave = () => { this.st = null; T.SceneManager.change('VILLAGE_HUB', {}, { fade: 0.7 }); };
      const panel = new T.Panels.InfoPanel({
        title: cleared ? '👑 Đột Kích Bát Tinh — HOÀN THÀNH' : '👑 Đột Kích Bát Tinh — Kết thúc',
        lines: () => [
          { t: `Xếp hạng ${rec.rank.id} · ${total} điểm${rec.best ? '  ★ KỶ LỤC MỚI' : ''}${rec.placed >= 0 ? ` · Hạng #${rec.placed + 1} bảng xếp hạng` : ''}`, bold: true, size: 18, color: rec.rank.color, gap: 6 },
          ...r.rounds.filter(Boolean).map((x, i) => ({ t: `Vòng ${i + 1} · ${(T.DataTables.monster(x.boss) || {}).name}: ${x.total} (thời gian ${Math.round(x.time)}s, ít trúng đòn +${x.noHit})`, size: 13 })),
          cleared ? { t: `Thưởng hoàn thành +${bonus} điểm`, color: '#9af0b0' } : { t: `Gục ở vòng ${r.round + 1}`, color: '#ff9ab0' },
          { t: `Mảnh Hồn Ma Vương: +${r.shards + rankShards} (đang có ${G.countItem('demon_lord_soul')})`, color: '#ffd86b' },
        ],
        buttons: () => [{ label: '🏘 Về Làng', action: () => T.UI.close() }],
      });
      panel.onClose = leave;
      T.UI.open(panel);
    },
  });

  // =====================================================================
  //  ẢI TÀI NGUYÊN (Bước 8.2 — Cổng Thám Hiểm → tab Tài Nguyên)
  //  params: { resId } · 1 tầng · quái theo cấp người chơi · hoàn thành → thưởng + trừ 1 lượt/ngày
  // =====================================================================
  const Resource = Object.assign(Object.create(Base), {
    sceneName: 'RESOURCE_RUN',
    st: null,
    _resolveStage(params) {
      const r = E().resource((params && params.resId) || 'res_magicule') || E().resources()[0];
      const lv = T.GameState.data.player.level;
      return {
        chapter: 0,
        stage: {
          id: 'RES', resId: r.id, name: r.name, theme: r.theme, floors: 1, rooms: r.rooms || [2, 3],
          monsterScale: Math.round((1 + 0.12 * lv) * 100) / 100, monsters: r.monsters, boss: r.boss || null, bossHere: !!r.boss,
          objectives: [{ id: 'clear', type: 'clear', text: `Dọn sạch ${r.name} rồi tới cổng` }],
          onClear: {},
        },
      };
    },
    _bannerText(stage) { return `💎 ${stage.name} — Ải Tài Nguyên`; },
    _locationText() { const st = this.st; return `💎 ${st.stage.name} · còn ${E().resourceRunsLeft(st.stage.resId)} lượt hôm nay`; },
    _nextFloor() {
      const st = this.st;
      const G = T.GameState;
      const out = E().claimResource(st.stage.resId);
      T.StoryEngine.announce(`Hoàn thành ${st.stage.name}!`, { icon: '💎', sub: out.join(' · ') });
      G.setRun(null);
      this.st = null;
      T.SceneManager.change('VILLAGE_HUB', {}, { fade: 0.7 });
    },
  });

  T.SceneManager.register('RESOURCE_RUN', Resource);
  T.SceneManager.register('LABYRINTH_ENDGAME', Labyrinth);
  T.SceneManager.register('OCTAGRAM_RAID', Raid);
  T.EndgameScenes = { Labyrinth, Raid, Resource };
})();
