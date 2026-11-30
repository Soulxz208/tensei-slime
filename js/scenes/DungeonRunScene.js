/**
 * DungeonRunScene.js — DUNGEON_RUN: 1 tầng phụ bản sinh ngẫu nhiên
 * ----------------------------------------------------------------
 * params: { stageId: '1-1', floor: 1, seed?: string, resume?: true }
 *   - seed được ghi lại vào params → "Tiếp Tục" sinh lại đúng tầng đó.
 *   - resume: quay lại sau cutscene (gặp Veldora) — giữ nguyên trạng thái tầng.
 *
 * Vòng chơi kiểu Soul Knight:
 *   Phòng Đầu → bước vào Phòng Chiến Đấu → cửa đóng, quái xuất hiện → hạ hết →
 *   cửa mở → ... → Phòng Cuối → Hành Lang Thoát → Vùng Sáng Chuyển Tầng.
 *   Phòng phụ có Rương Báu. Thùng/Chum/Đá Ma Thạch phá được, rơi Vàng/Ma Tố/Cầu Hồi Máu.
 *   Chấm dẫn đường (L3) chỉ tới phòng chưa dọn kế tiếp hoặc cổng.
 *
 * Bước 6: nội dung Chương 1–2 theo stages.json —
 *   objectives (mục tiêu ải trên HUD, chặn cổng thoát ở tầng cuối) · devourProps (Thôn Phệ vật thể
 *   trong ải hướng dẫn) · lakeEvent (Hồ Nước Ngầm → Thủy Nhận) · mode "defense" (đấu trường, quái
 *   theo đợt) · protect (đồng minh có HP, chết = thất bại ải) · monsterScale · intro (thoại mở ải)
 * Bước 4: PlayerController (song dạng, Dash, combo, auto-aim) · EnemyAI (melee/ranged/
 *   charger/boss + Telegraph) · CompanionAI (đội 2 người, Hợp Kích) · Thôn Phệ kết liễu (E)
 *   · VFX có tên · hitstop + rung camera.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TILE = Config.TILE;

  /** Dấu báo điểm xuất hiện quái của đợt phòng thủ (vòng cam nhạt, không gây sát thương). */
  function EnemyMark(st, mk) {
    st.telegraphs.push({ shape: 'circle', x: (mk.tx + 0.5) * TILE, y: (mk.ty + 1) * TILE - 4, r: mk.boss ? 30 : 12, dmg: 0, t: 0, dur: 0.9, soft: true });
  }

  function newSeed() {
    return Math.random().toString(36).slice(2, 10);
  }

  const DungeonRunScene = {
    persist: true,
    st: null, // trạng thái tầng hiện tại
    allowCombat: true,
    sceneName: 'DUNGEON_RUN', // Bước 8: LABYRINTH_ENDGAME / OCTAGRAM_RAID kế thừa scene này

    /** Bước 8: định nghĩa ải — mặc định đọc stages.json; scene con trả về "ải ảo". */
    _resolveStage(params) {
      return T.DataTables.stage((params && params.stageId) || '1-0');
    },
    _bannerText(stage, floor) {
      return `Ải ${stage.id} · ${stage.name} — Tầng ${floor}/${stage.floors}`;
    },

    preload(params) {
      const ids = new Set(['rimuru_slime', 'rimuru_human', 'ranga', 'veldora_dragon']);
      for (const id of T.GameState.data.party || []) ids.add(T.Naming.modelFor(id));
      const f0 = this._resolveStage(params || {});
      if (f0) {
        for (const cid of [...(f0.stage.villagers || []), f0.stage.protect && f0.stage.protect.character, ...(f0.stage.allies || []).map((a) => a.character)].filter(Boolean)) {
          const mid = T.Naming.modelFor(cid);
          if (mid) ids.add(mid);
        }
      }
      const f = f0;
      if (f) {
        for (const w of f.stage.waves || []) for (const k of Object.keys(w)) { const d = T.DataTables.monster(k === 'boss' ? w.boss : k); if (d) ids.add(d.spriteId); }
        for (const m of [...(f.stage.monsters || []), f.stage.boss].filter(Boolean)) {
          const d = T.DataTables.monster(m);
          if (d) ids.add(d.spriteId);
        }
      }
      return [...ids];
    },

    /** Bước 8.5: HD VFX cần nạp trước khi vào ải (SceneManager chờ cùng model). */
    preloadVfx(params) {
      const f = this._resolveStage(params || {});
      return T.HDVFX.needFor(f && f.stage);
    },

    enter(params) {
      const G = T.GameState;
      if (params.resume && this.st) {
        // Quay lại sau cutscene: giữ map, cập nhật params để Tiếp Tục đúng tầng
        Object.assign(params, { stageId: this.st.stageId, floor: this.st.floor, seed: this.st.seed });
        delete params.resume;
        return;
      }
      this._defeated = false;
      const stageId = params.stageId || (G.data.run && G.data.run.stageId) || '1-0';
      const found = this._resolveStage({ ...params, stageId }) || T.DataTables.stage('1-0');
      const stage = found.stage;
      const floor = params.floor || 1;
      const seed = params.seed || newSeed();
      Object.assign(params, { stageId: stage.id, floor, seed });
      delete params.resume;
      // Tiến độ mục tiêu giữ qua các tầng của cùng 1 ải
      const prev = G.data.run && G.data.run.stageId === stage.id && floor > 1 ? G.data.run.obj : null;
      G.setRun({ stageId: stage.id, floor, seed, obj: prev || {} });

      const lastFloor = floor >= (stage.floors || 1);
      const gen = T.ProceduralDungeonGenerator.generate({
        theme: stage.theme, seed: `${stage.id}:${floor}:${seed}`, floor,
        rooms: stage.rooms, prologue: !!stage.prologue && floor === 1,
        monsters: stage.monsters, boss: stage.boss, lastFloor: lastFloor || !!stage.bossHere,
        arena: stage.mode === 'defense', lakeEvent: !!stage.lakeEvent && lastFloor,
        // Bước 8.3: nền 2.5D theo 5 chủ đề chương (Hang Veldora · Dwargon/Rừng cháy · Đầm Orc · Thảo nguyên/Falmuth · Walpurgis/Mê Cung)
        groundStyle: stage.groundStyle || (T.GroundArt ? T.GroundArt.styleFor(found.chapter, stage.theme) : null),
        groundVariant: stage.groundVariant || 0,
      });
      const theme = T.DataTables.theme(stage.theme) || {};

      const st = (this.st = {
        stageId: stage.id, stage, chapter: found.chapter, floor, seed, lastFloor,
        map: gen.map, rooms: gen.rooms, portal: gen.portal, chest: gen.chest,
        theme, ambientDark: theme.ambientDark || 0,
        actors: [], effects: new T.Effects(), camera: new T.Camera(),
        player: null, companions: [], activeRoom: null, guidePath: null, guideTimer: 0,
        portalKnown: false, interact: null, time: 0, banner: null,
        vfx: new T.VFX(), telegraphs: [], eproj: [], waypointFlash: 0,
        allies: [], waves: null, arena: gen.arena || null, lake: gen.lake || null,
      });
      gen.rooms[0].visited = true;
      gen.map.revealRoom(gen.rooms[0]);
      st.combat = new T.CombatSystem(this);

      // Người chơi
      const p = new T.Actor({ kind: 'player', modelId: this._playerModel(), x: gen.start.x, y: gen.start.y, name: 'Rimuru', speed: 76, showLabel: false });
      p.aim = { x: 0, y: 1 };
      st.player = p;
      st.actors.push(p);
      st.ctrl = new T.PlayerController(this);
      p.anim.onAttackFrame = (f) => st.ctrl.onAttackFrame(f);

      // Đồng hành chiến đấu (tối đa 2 — GameState.data.party)
      st.companions = T.CompanionAI.spawnParty(this);
      st.actors.push(...st.companions);

      // Phòng Phong Ấn: Veldora nằm trên bùa ấn
      if (gen.prologueRoom && !G.data.storyFlags.veldoraAbsorbed) {
        const r = gen.prologueRoom;
        const m = T.DataTables.monster('veldora_dragon');
        const v = new T.Actor({ kind: 'story', refId: 'veldora_dragon', modelId: m.spriteId, name: m.name, x: (r.cx + 0.5) * TILE, y: (r.cy - 0.5) * TILE, ai: 'story_npc', showLabel: true });
        v.storyFlagHide = 'veldoraAbsorbed';
        st.actors.push(v);
        st.veldora = v;
      }

      // ---- Bước 6: chế độ phòng thủ / đồng minh / thoại mở ải ----
      if (stage.mode === 'defense' && st.arena) {
        const ar = st.arena;
        st.activeRoom = ar;
        for (const d of ar.doors) d.closed = true;
        st.waves = { list: stage.waves || [], idx: -1, pending: true, timer: 2.6, done: false, marks: [] };
        (stage.villagers || []).forEach((cid, i) => {
          const c = T.DataTables.character(cid);
          if (!c) return;
          const v = new T.Actor({ kind: 'npc', refId: cid, modelId: c.modelId, name: c.name, x: (ar.x0 + 2 + i * 2 + 0.5) * TILE, y: (ar.cy + 1) * TILE, ai: 'idle', showLabel: false });
          v.weaponSprite = T.AssetRegistry.weaponForOwner(c.modelId);
          st.actors.push(v);
        });
        if (stage.protect) {
          const pc = stage.protect;
          const c = T.DataTables.character(pc.character) || {};
          const al = new T.Actor({ kind: 'ally', refId: pc.character, modelId: c.modelId, name: c.name, x: (ar.cx + 0.5) * TILE, y: (ar.cy + 0.5) * TILE, ai: 'idle', hp: pc.hp, showLabel: true });
          al.showHp = true;
          al.atk = pc.atk || 15;
          al.cd = 0;
          al.weaponSprite = T.AssetRegistry.weaponForOwner(c.modelId);
          st.allies.push(al);
          st.actors.push(al);
        }
        // Bước 7: đồng minh chiến đấu cùng (Gabiru, Treyni) — gục thì rút lui, KHÔNG gây thất bại
        (stage.allies || []).forEach((ad, i) => {
          const c = T.DataTables.character(ad.character) || {};
          const al = new T.Actor({ kind: 'ally', refId: ad.character, modelId: T.Naming.modelFor(ad.character) || 'grey_' + ad.character, name: c.name || ad.character, x: (ar.cx - 2 + i * 4 + 0.5) * TILE, y: (ar.cy - 1.5) * TILE, ai: 'idle', hp: ad.hp || 600, showLabel: true, speed: 60 });
          al.showHp = true;
          al.atk = ad.atk || 20;
          al.cd = 0;
          al.noFail = true;
          al.color = c.color;
          st.allies.push(al);
          st.actors.push(al);
        });
        if (stage.survive) st.survive = { t: 0, dur: stage.survive, done: false };
      }
      if (floor === 1) {
        for (const sk of stage.grantOnEnter || []) {
          G.absorbSkill(sk);
          // Kỹ năng cốt truyện bắt buộc dùng (Phân Thân / Megiddo) → luôn có trên thanh kỹ năng
          const hb = G.data.skills.hotbar;
          if (!hb.includes(sk)) { hb[Math.min(hb.length, 3)] = sk; G._emit('skills'); }
        }
        if (stage.intro && stage.intro.length) T.StoryEngine.say(stage.intro);
      }

      st.camera.follow(p.x, p.y, st.map, 0, true);
      st.banner = { text: this._bannerText(stage, floor), t: 2.6 };
      if (this._afterEnter) this._afterEnter(params);
    },

    // ================= Bước 6: mục tiêu ải =================
    _prog() {
      const G = T.GameState;
      if (!G.data.run) G.data.run = { obj: {} };
      if (!G.data.run.obj) G.data.run.obj = {};
      return G.data.run.obj;
    },
    _objDone(o) {
      const st = this.st;
      const G = T.GameState.data;
      const pr = this._prog();
      switch (o.type) {
        case 'devour_prop': return (pr[o.id] || 0) >= (o.count || 1);
        case 'flag': return !!G.storyFlags[o.flag];
        case 'event': return !!G.storyFlags[o.flag || o.event];
        case 'skill': return T.GameState.hasSkill(o.skill);
        case 'chest': return !!pr[o.id];
        case 'boss': return !!pr.boss;
        case 'waves': return !!(st.waves && st.waves.done);
        case 'protect': return !!(st.waves && st.waves.done) && st.allies.every((a) => a.noFail || !a.dead);
        case 'survive': return !!(st.survive && st.survive.done) || !!pr.survived;
        case 'escape': return !!pr.escaped;
        case 'clear': {
          if (!st.lastFloor) return false;
          const main = st.rooms.filter((r) => r.type !== 'treasure');
          return main[main.length - 1].cleared;
        }
        default: return false;
      }
    },
    /** Danh sách mục tiêu cho HUD: [{ text, done, optional }] */
    objectivesView() {
      const st = this.st;
      if (!st || !st.stage.objectives) return null;
      const pr = this._prog();
      return st.stage.objectives.map((o) => {
        let text = o.text;
        if (o.type === 'devour_prop') text += ` (${Math.min(pr[o.id] || 0, o.count)}/${o.count})`;
        if (o.type === 'waves' && st.waves) text += ` (${Math.max(0, Math.min(st.waves.idx + (st.waves.pending ? 0 : 1), st.waves.list.length))}/${st.waves.list.length})`;
        if (o.type === 'survive' && st.survive && !st.survive.done) text += ` — còn ${Math.max(0, Math.ceil(st.survive.dur - st.survive.t))}s`;
        if (o.type === 'protect' && st.allies[0]) text += ` — HP ${Math.max(0, Math.ceil(st.allies[0].hp))}/${st.allies[0].maxHp}`;
        return { text, done: this._objDone(o), optional: !!o.optional };
      });
    },
    _bump(type, match, n = 1) {
      const st = this.st;
      const pr = this._prog();
      for (const o of st.stage.objectives || []) {
        if (o.type !== type || (match && !match(o))) continue;
        const was = this._objDone(o);
        pr[o.id] = (pr[o.id] || 0) + n;
        if (!was && this._objDone(o)) T.StoryEngine.announce(`Mục tiêu hoàn thành: ${o.text}`, { icon: '✔', dur: 1.8 });
      }
    },

    // ================= Bước 6: Thôn Phệ vật thể / sự kiện =================
    _devourProp(pr) {
      const st = this.st;
      const G = T.GameState;
      const isHerb = /hipokute|herb/.test(pr.id);
      st.vfx.spawn('vfx_predator', { x: pr.x, y: pr.y - 8, r: 14, dur: 0.5 });
      st.effects.sparkle(pr.x, pr.y - 8, '#c890ff', 12, 12);
      if (isHerb) { pr.harvested = true; pr.sprite = pr.def.harvested || pr.sprite; G.addItem('hipokute_herb', 1); }
      else { pr.broken = true; st.map.setPropSolid(pr, false); pr.sprite = pr.def.broken || pr.sprite; G.addItem('magic_crystal_shard', 1); }
      pr.devoured = true;
      G.addMagicules(3);
      st.effects.text(pr.x, pr.y - 22, isHerb ? '《Phân tích: Cỏ Hồi Phục》' : '《Phân tích: Ma Thạch》', '#bfeaff');
      this._bump('devour_prop', (o) => (o.props || []).includes(pr.id));
    },
    _event(pr) {
      const G = T.GameState;
      pr.used = true;
      if (pr.def.event === 'underground_lake') {
        T.StoryEngine.say([
          { speaker: 'great_sage', text: '《Phát hiện hồ nước ngầm tinh khiết. Đề xuất: Thôn Phệ một lượng lớn nước vào Dạ Dày.》' },
          { speaker: 'rimuru', side: 'left', text: 'Hút nước vào... rồi thử phun ra thật mạnh xem nào — PHỤTTT!' },
          { speaker: 'great_sage', text: '《Nước nén ở áp suất cao có thể cắt đứt đá. Đã tạo kỹ năng chiến đấu: "Thủy Nhận".》' },
        ], () => {
          G.setFlag('waterBladeLearned', true);
          G.absorbSkill('water_blade');
          this.st && this.st.effects.sparkle(pr.x, pr.y - 6, '#7fd8ff', 24, 20);
        });
      }
    },

    // ================= Bước 6: phòng thủ theo đợt =================
    _updateWaves(dt) {
      const st = this.st;
      const W = st.waves;
      if (!W || W.done) return;
      const ar = st.arena;
      if (W.pending) {
        W.timer -= dt;
        // Điểm xuất hiện cảnh báo 0.9s trước khi quái tới
        if (W.timer <= 0.9 && !W.marks.length && W.idx + 1 < W.list.length) {
          const wave = W.list[W.idx + 1];
          for (const [mid, n] of Object.entries(wave)) {
            if (mid === 'boss') { W.marks.push({ mid: wave.boss, tx: ar.cx + 9, ty: ar.cy - 4, boss: true }); continue; }
            for (let i = 0; i < n; i++) {
              const side = i % 4;
              const tx = side === 0 ? ar.x0 + 1 : side === 1 ? ar.x1 - 1 : T.Utils.randInt(ar.x0 + 2, ar.x1 - 2);
              const ty = side === 2 ? ar.y0 + 1 : side === 3 ? ar.y1 - 1 : T.Utils.randInt(ar.y0 + 2, ar.y1 - 2);
              W.marks.push({ mid, tx, ty });
            }
          }
          for (const mk of W.marks) EnemyMark(st, mk);
        }
        if (W.timer <= 0) {
          W.idx++;
          W.pending = false;
          if (this._onWaveStart) this._onWaveStart(W.idx);
          for (const mk of W.marks) this._spawnMonster(mk.mid, mk.tx, mk.ty, ar, !!mk.boss);
          W.marks = [];
          st.banner = { text: W.list[W.idx].boss ? `⚠ Đợt cuối ${W.idx + 1}/${W.list.length} — BOSS!` : `⚔ Đợt ${W.idx + 1}/${W.list.length}`, t: 1.6 };
        }
        return;
      }
      const alive = st.actors.some((a) => a.kind === 'monster' && a.room === ar && !a.dead);
      if (alive) return;
      if (this._onWaveCleared) { this._onWaveCleared(W.idx); if (!this.st) return; }
      if (W.idx + 1 >= W.list.length) {
        W.done = true;
        ar.cleared = true;
        st.activeRoom = null;
        for (const d of ar.doors) d.closed = false;
        st.actors = st.actors.filter((a) => !a.dead);
        st.telegraphs.length = 0;
        st.eproj.length = 0;
        st.banner = { text: '✓ Đã đẩy lùi mọi đợt tấn công!', t: 2 };
        st.portalKnown = true;
        st.guideTimer = 0;
        st.waypointFlash = 1.6;
      } else {
        W.pending = true;
        W.timer = 2.2;
      }
    },

    // ================= Bước 7: sinh tồn (Milim) / thoát hiểm (Hinata) =================
    _updateSurvive(dt) {
      const st = this.st;
      const S = st.survive;
      if (!S || S.done || !st.waves || st.waves.idx < 0) return;
      S.t += dt;
      if (S.t < S.dur) return;
      S.done = true;
      this._prog().survived = true;
      // Kẻ bất khả chiến bại rút lui (không tính hạ gục)
      for (const a of st.actors) {
        if (a.kind !== 'monster' || a.dead || !a.invulnerable) continue;
        a.dead = true;
        a.hidden = true;
        st.effects.puff(a.x, a.y, '#f07aa8', 24);
        st.effects.sparkle(a.x, a.y - 16, '#ffd0e8', 24, 30);
      }
      st.telegraphs.length = 0;
      st.eproj.length = 0;
      T.StoryEngine.announce('Đã cầm cự thành công!', { icon: '⏱', sub: 'Đi tới cổng để kết thúc ải.', dur: 2.2 });
    },
    /** SkillsExtra.clone_decoy → gọi khi dùng Phân Thân. */
    onDecoy() {
      const st = this.st;
      if (!st || !st.stage.escape || st.escapeOpen) return;
      st.escapeOpen = true;
      T.GameState.setFlag('hinataDecoyUsed', true);
      const ar = st.arena;
      if (ar) { for (const d of ar.doors) d.closed = false; ar.cleared = true; }
      st.portalKnown = true;
      st.guideTimer = 0;
      st.waypointFlash = 2;
      st.banner = { text: '➜ Hinata bị đánh lạc hướng — CHẠY tới cổng!', t: 2.4 };
    },

    // ================= Bước 6: đồng minh cần bảo vệ =================
    _updateAllies(dt) {
      const st = this.st;
      for (const al of st.allies) {
        if (al.dead) continue;
        al.cd -= dt;
        if (al.anim.isPlayingAttack()) continue;
        let m = st.combat.nearestMonster(al.x, al.y, 40);
        if (!m && al.noFail) {
          // Đồng minh chiến đấu: tự áp sát quái trong tầm 150px
          const far = st.combat.nearestMonster(al.x, al.y, 150);
          if (far && !far.invulnerable) {
            const dx = far.x - al.x, dy = far.y - al.y, L = Math.hypot(dx, dy) || 1;
            al.anim.face(dx, dy);
            al.moveBy((dx / L) * al.speed * dt, (dy / L) * al.speed * dt, st.map);
            al.anim.play('walk');
            continue;
          }
        }
        if (m) {
          al.anim.face(m.x - al.x, m.y - al.y);
          if (al.cd <= 0) {
            al.cd = 1.1;
            al.anim.attack();
            if (!(T.HDVFX && T.HDVFX.slashFrom(st, al, m.x, m.y - 6))) st.vfx.spawn('fx_slash_arc', { x: al.x, y: al.y - 8, ang: Math.atan2(m.y - al.y, m.x - al.x), r: 16, color: '#ff8a3a', width: 4 });
            st.combat.damageMonster(m, al.atk, { source: 'companion', knock: 50, from: al });
          }
        } else al.anim.play('idle');
      }
    },
    /** EnemyAI gọi khi quái đánh trúng đồng minh. */
    damageAlly(al, dmg) {
      const st = this.st;
      if (!st || al.dead) return false;
      al.hp = Math.max(0, al.hp - dmg);
      al.flash = 1;
      st.effects.text(al.x, al.y - 30, `-${dmg}`, '#ffb0a0');
      if (al.hp <= 0 && al.noFail) {
        al.dead = true;
        al.hidden = true;
        st.effects.puff(al.x, al.y, '#c8c8c8', 14);
        T.StoryEngine.announce(`${al.name} bị thương nặng và rút lui!`, { icon: '⚠', dur: 1.8 });
        return true;
      }
      if (al.hp <= 0) {
        al.dead = true;
        this._failStage(`${al.name} đã gục ngã... Nhiệm vụ bảo vệ thất bại.`);
      }
      return true;
    },
    _failStage(reason) {
      const G = T.GameState;
      if (this._defeated) return;
      this._defeated = true;
      T.StoryEngine.announce(reason, { title: 'Thất Bại', icon: '✘', sub: 'Hãy chuẩn bị kỹ rồi thử lại ải này.', dur: 3 });
      G.setRun(null);
      const s = G.getStats();
      G.data.player.hp = s.maxHp;
      G.data.player.mp = s.maxMp;
      this.st = null;
      T.SceneManager.change(G.data.storyFlags.arrivedGoblinVillage ? 'VILLAGE_HUB' : 'TITLE', {}, { fade: 1.0 });
    },

    /** Tạo 1 quái (đã nhân monsterScale của ải) — dùng cho phòng, đợt phòng thủ và phân thân Boss. */
    _spawnMonster(id, tx, ty, room, isBoss) {
      const st = this.st;
      const m = T.DataTables.monster(id);
      if (!st || !m) return null;
      const sc = st.stage.monsterScale || 1;
      const x = (tx + 0.5) * TILE, y = (ty + 1) * TILE - 2;
      const realH = T.AssetRegistry.getSize(m.spriteId)[1];
      const a = new T.Actor({
        kind: 'monster', refId: id, modelId: m.spriteId, name: m.name, x, y,
        speed: 26 * (m.stats.spd || 1), ai: 'ext', hp: Math.round(m.stats.hp * sc * (isBoss ? 1 : st.stage.hpMult || 1)),
        showLabel: isBoss ? false : undefined,
        fitSize: m.spriteSize && m.spriteSize !== realH && T.AssetRegistry.has(m.spriteId) ? m.spriteSize : null,
      });
      a.atk = Math.round(m.stats.atk * (1 + (sc - 1) * (st.stage.atkFactor || 0.6)));
      a.room = room;
      a.boss = !!isBoss;
      T.EnemyAI.setup(a, m, this);
      if (m.invulnerable) a.invulnerable = true;
      // Ải bảo vệ: ~60% quái nhắm vào đồng minh (người chơi phải chủ động chặn); đồng minh chiến đấu: 40%
      const live = st.allies.filter((al) => !al.dead);
      if (live.length && !isBoss) {
        if (st.stage.protect && Math.random() < 0.6) a.aiTarget = st.allies[0];
        else if (!st.stage.protect && Math.random() < 0.4) a.aiTarget = live[Math.floor(Math.random() * live.length)];
      }
      st.actors.push(a);
      // Bước 7: vệ tinh (Charybdis → Megalodon) bảo vệ bằng khiên phản phép
      if (m.satellites) {
        a.satellites = [];
        a.shielded = () => a.satellites.some((x) => !x.dead);
        const n = m.satellites.count || 4;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2;
          const sat = this._spawnMonster(m.satellites.monster, Math.floor((x + Math.cos(ang) * 60) / TILE), Math.floor((y + Math.sin(ang) * 40) / TILE), room, false);
          if (!sat) continue;
          sat.orbitOf = a;
          sat.brain.ang = ang;
          sat.aiType = 'orbit';
          a.satellites.push(sat);
        }
      }
      st.effects.puff(x, y, '#c8a8ff', 12);
      return a;
    },

    exit() {
      T.UI.close();
      T.PortraitLayer.hideAll();
      if (T.DialogueBox.active) {
        T.DialogueBox.onDone = null;
        T.DialogueBox.close();
      }
    },

    // ------------------------------------------------------------------
    _playerModel() {
      return T.GameState.data.player.form === 'human' ? 'rimuru_human' : 'rimuru_slime';
    },
    _playerWeapon() {
      const G = T.GameState;
      if (G.data.player.form === 'slime') return 'rimuru_water_blade'; // Thủy Nhận bay quanh Slime
      const def = G.weaponBase();
      return def && def.formRestriction !== 'slime' ? def.weaponSprite || null : null;
    },

    _killMonster(a, opts = {}) {
      const st = this.st;
      const G = T.GameState;
      if (a.dead) return;
      a.dead = true;
      a.hidden = true;
      const m = T.DataTables.monster(a.refId) || {};
      st.effects.puff(a.x, a.y, '#e8e0ff', 16);
      st.effects.debris(a.x, a.y, ['#2a2030', '#5a4a6a', '#e0d0ff'], 8, 50);
      const rw = m.rewards || {};
      if (rw.exp) G.addExp(Math.round(rw.exp * Math.max(1, st.stage.monsterScale || 1)));
      if (a.boss) this._prog().boss = true;
      // Xác quái (Geld dùng để Hút Xác) — tồn tại 25s
      if (!a.boss && !opts.devoured) {
        st.corpses = (st.corpses || []).filter((c) => st.time - c.t < 25);
        st.corpses.push({ x: a.x, y: a.y, t: st.time });
      }
      const [g0, g1] = rw.gold || [0, 0];
      const gold = T.Utils.randInt(g0, g1);
      for (let i = 0; i < Math.min(5, Math.ceil(gold / 3)); i++) st.effects.drop('gold', Math.ceil(gold / Math.min(5, Math.ceil(gold / 3))), a.x, a.y - 4);
      if (rw.magicules) st.effects.drop('magicule', rw.magicules, a.x, a.y - 4);
      if (Math.random() < 0.12) st.effects.drop('heal', 15, a.x, a.y - 4);
      // Vật phẩm rơi trên đất (nguyên liệu) — nhặt bằng nút [!]
      for (const d of m.drops || []) if (Math.random() < d.chance) st.effects.drop('item', 1, a.x, a.y - 4, { itemId: d.item });
      // Trang bị rơi (Bước 5): quái thường ~12%, Boss 2 món phẩm chất cao
      this._dropGear(a);
      if (a.boss) st.effects.drop('item', 1, a.x, a.y - 4, { itemId: 'magicule_stone' });
      st.combat.onKill(a); // Bạo Thực Hấp Thụ (Khế Ước)
      T.events.emit('combat:kill', { actor: a, devoured: !!opts.devoured });
      G.recordKill(a.refId);
      T.events.emit('monster:killed', { id: a.refId, actor: a, devoured: !!opts.devoured });
      // Thôn Phệ: CombatSystem._devour (kỹ năng Bạo Thực Giả) → cướp kỹ năng m.absorb
    },

    /** Trang bị rơi (Bước 5): quái thường ~12%, Boss 2 món phẩm chất cao. Scene con có thể ghi đè. */
    _dropGear(a) {
      const st = this.st;
      const dr = (T.DataTables.raw.forge || {}).drops || {};
      const nGear = a.boss ? dr.boss || 2 : Math.random() < (dr.normal || 0.12) ? 1 : 0;
      for (let i = 0; i < nGear; i++) {
        const g = T.Gear.roll({ boost: a.boss ? dr.bossRarityBoost || 2 : st.floor * 0.15, minRarity: a.boss ? 'unique' : null });
        if (g) st.effects.drop('gear', 1, a.x, a.y - 4, { gear: g });
      }
      // Bước 15: Thần Thoại — Boss Chương 6 (godChance) · Boss Đột Kích Bát Tinh (endgame.json raid.godChance)
      if (a.boss) {
        const raid = this.sceneName === 'OCTAGRAM_RAID';
        const chance = raid ? ((T.Endgame && T.Endgame.cfg().raid) || {}).godChance || 0 : (st.chapter || 0) >= (dr.godFromChapter || 99) ? dr.godChance || 0 : 0;
        if (chance && Math.random() < chance) {
          const g = T.Gear.roll({ rarity: 'god' });
          if (g) st.effects.drop('gear', 1, a.x - 10, a.y - 4, { gear: g });
        }
      }
    },

    _breakProp(pr) {
      const st = this.st;
      pr.broken = true;
      if (T.Audio) T.Audio.sfx('crate_break'); // Bước 9
      st.map.setPropSolid(pr, false);
      if (pr.def.broken) pr.sprite = pr.def.broken;
      st.effects.debris(pr.x, pr.y - 6, pr.def.debris || ['#aaa', '#777'], 14, 70);
      for (const d of pr.def.drops || []) {
        if (Math.random() > d.chance) continue;
        const amt = T.Utils.randInt(d.amount[0], d.amount[1]);
        if (d.type === 'gold') for (let i = 0; i < Math.min(3, amt); i++) st.effects.drop('gold', Math.ceil(amt / Math.min(3, amt)), pr.x, pr.y - 6);
        else st.effects.drop(d.type, amt, pr.x, pr.y - 6);
      }
    },

    /** HP về 0 → Đại Hiền Giả đưa về làng (giữ đồ, mất tiến độ ải). */
    onPlayerDefeated() {
      const G = T.GameState;
      if (this._defeated) return;
      this._defeated = true;
      T.StoryEngine.announce('Rimuru đã kiệt sức... Đưa về Làng để hồi phục.', { icon: '💤', sub: 'Vật phẩm & kinh nghiệm vẫn được giữ lại.', dur: 3 });
      G.setRun(null);
      const st = G.getStats();
      G.data.player.hp = st.maxHp;
      G.data.player.mp = st.maxMp;
      G._emit('defeat');
      this.st = null;
      T.SceneManager.change('VILLAGE_HUB', {}, { fade: 1.0 });
    },

    _collect(k) {
      const G = T.GameState;
      const st = this.st;
      if (k.type === 'gold') { G.addGold(k.amount); st.effects.text(k.x, k.y - 8, `+${k.amount}`, '#ffd86b'); }
      else if (k.type === 'magicule') { G.addMagicules(k.amount); st.effects.text(k.x, k.y - 8, `+${k.amount} Ma Tố`, '#9fe8ff'); }
      else if (k.type === 'heal') { G.setHp(G.data.player.hp + k.amount); st.effects.text(k.x, k.y - 8, `+${k.amount} HP`, '#ff8a9a'); }
      else if (k.type === 'gear') {
        G.addGear(k.gear);
        st.effects.text(k.x, k.y - 8, `+${T.Gear.name(k.gear)}`, T.Gear.color(k.gear), true);
        if (T.Gear.rank(k.gear.rarity) >= T.Gear.rank('legend')) T.StoryEngine.announce(`Nhặt được ${T.Gear.name(k.gear)}!`, { icon: '✨', sub: `${T.Gear.rarity(k.gear.rarity).name} · ${T.Gear.sigilText(k.gear).join(' · ')}`, dur: 2 });
      }
      else if (k.type === 'item') {
        G.addItem(k.itemId, k.amount);
        st.effects.text(k.x, k.y - 8, `+${(T.DataTables.item(k.itemId) || {}).name || k.itemId}`, '#ffe9a0');
      }
    },

    // ---------------- Khoá / mở phòng ----------------
    _activateRoom(r) {
      const st = this.st;
      r.active = true;
      st.activeRoom = r;
      for (const d of r.doors) d.closed = true;
      // Đưa đồng hành vào trong phòng
      for (const c of st.companions) { c.x = st.player.x - 10; c.y = st.player.y + 4; }
      for (const s of r.spawns) this._spawnMonster(s.monster, s.tx, s.ty, r, !!s.boss);
      st.banner = { text: r.type === 'boss' ? '⚠ BOSS xuất hiện!' : '⚔ Phòng chiến đấu — cửa đã khoá!', t: 1.6 };
    },

    _checkRoomCleared() {
      const st = this.st;
      const r = st.activeRoom;
      if (!r || r.type === 'arena') return; // đấu trường: do _updateWaves quản lý
      const alive = st.actors.some((a) => a.kind === 'monster' && a.room === r && !a.dead);
      if (alive) return;
      r.cleared = true;
      r.active = false;
      st.activeRoom = null;
      for (const d of r.doors) d.closed = false;
      st.actors = st.actors.filter((a) => !a.dead);
      st.effects.sparkle(st.player.x, st.player.y - 10, '#fff6b0', 14, 30);
      st.banner = { text: '✓ Phòng đã dọn sạch — cửa mở!', t: 1.4 };
      st.telegraphs.length = 0;
      st.eproj.length = 0;
      // fx_waypoint_dot: nối ngay đường chấm sáng tới cửa mở / cổng tiếp theo
      st.guideTimer = 0;
      st.waypointFlash = 1.6;
    },

    _portalLocked() {
      const st = this.st;
      if (st.stage.escape && !st.escapeOpen) return 'Vòng vây quá chặt — dùng Phân Thân để đánh lạc hướng!';
      const main = st.rooms.filter((r) => r.type !== 'treasure');
      if (!main[main.length - 1].cleared) return 'Dọn sạch phòng cuối để mở lối thoát';
      const flag = st.stage.exitRequiresFlag;
      if (flag && !T.GameState.data.storyFlags[flag]) return 'Có thứ gì đó đang gọi bạn trong hang...';
      if (st.lastFloor) {
        const miss = (st.stage.objectives || []).find((o) => !o.optional && o.type !== 'clear' && o.type !== 'escape' && !this._objDone(o));
        if (miss) return `Chưa xong: ${miss.text}`;
      }
      return null;
    },

    _nextFloor() {
      const st = this.st;
      const G = T.GameState;
      if (!st.lastFloor) {
        if (this._beforeNextFloor && this._beforeNextFloor() === false) return;
        T.SceneManager.change(this.sceneName, { stageId: st.stageId, floor: st.floor + 1, seed: newSeed() }, { fade: 0.6 });
        return;
      }
      // Hoàn thành ải
      if (st.stage.escape) this._prog().escaped = true;
      const first = G.markStageCleared(st.stageId);
      const oc = st.stage.onClear || {};
      if (oc.reward) G.grantReward(oc.reward);
      if (first) {
        if (oc.setFlags) G.setFlags(oc.setFlags);
        if (oc.companion && G.addCompanion(oc.companion)) T.toast(oc.toast || `${oc.companion} gia nhập đội!`, 3000);
        for (const cid of oc.companions || []) G.addCompanion(cid);
        if (oc.title) { G.data.title = oc.title; T.toast(`👑 Danh hiệu mới: ${oc.title}`, 3200); }
        if (oc.unlockChapter) G.unlockChapter(oc.unlockChapter);
        if (oc.chapterCleared) G.setChapterCleared(oc.chapterCleared);
        for (const sk of oc.grantSkills || []) G.absorbSkill(sk);
        if (oc.grantGear) {
          const g = G.addGear(T.Gear.create(oc.grantGear.base, { rarity: oc.grantGear.rarity, fixed: oc.grantGear.fixed }));
          if (g) T.toast(`🎁 Nhận ${T.Gear.name(g)} (${T.Gear.rarity(g.rarity).name})`, 3000);
        }
        if (oc.announce) T.StoryEngine.announce(oc.announce, { icon: '✨', dur: 3 });
      }
      G.setRun(null);
      T.toast(`🏆 Hoàn thành ải ${st.stageId}! ${oc.reward ? T.Panels.rewardText(oc.reward) : ''}`, 2800);
      this.st = null;
      if (first && oc.cutscene) T.SceneManager.change('STORY_CUTSCENE', { key: oc.cutscene }, { fade: 0.7 });
      else T.SceneManager.change('VILLAGE_HUB', {}, { fade: 0.7 });
    },

    // ---------------- Chấm dẫn đường ----------------
    _updateGuide(dt) {
      const st = this.st;
      st.guideTimer -= dt;
      if (st.guideTimer > 0) return;
      st.guideTimer = 0.35;
      if (st.activeRoom) { st.guidePath = null; return; }
      const ptx = Math.floor(st.player.x / TILE), pty = Math.floor((st.player.y - 2) / TILE);
      const cur = st.map.roomAtTile(ptx, pty);
      const target = st.rooms.find((r) => r.type !== 'treasure' && !r.cleared && r !== cur);
      let gx, gy;
      if (target) { gx = target.cx; gy = target.cy; }
      else if (!this._portalLocked()) { gx = st.portal.tx; gy = st.portal.ty; }
      else { st.guidePath = null; return; }
      st.guidePath = st.map.findPath(ptx, pty, gx, gy);
    },

    // ------------------------------------------------------------------
    update(dt) {
      const st = this.st;
      if (!st) return;
      const I = T.Input;
      const G = T.GameState;
      st.time += dt;
      G.addPlaytime(dt);
      const p = st.player;
      p.setModel(this._playerModel());
      p.weaponSprite = this._playerWeapon();
      if (st.veldora) st.veldora.hidden = !!G.data.storyFlags.veldoraAbsorbed;
      if (st.banner) { st.banner.t -= dt; if (st.banner.t <= 0) st.banner = null; }
      if (T.Tutorial) { T.Tutorial.update(dt, this); if (!this.st) return; } // Bước 11: hướng dẫn tân thủ (khoá nút chưa dùng)

      if (T.UI.update(dt)) { p.anim.play('idle'); p.anim.update(dt); return; } // bảng mở = tạm dừng
      if (T.DialogueBox.update(dt)) return;
      if (I.wasPressed('cancel')) {
        T.SaveManager.save();
        T.SceneManager.change('TITLE', {});
        return;
      }
      // Hitstop: đóng băng khung hình rất ngắn khi chí mạng / đòn kết combo / Thôn Phệ
      if (st.combat.hitstop > 0) { st.combat.hitstop -= dt; return; }
      if (T.HudActions.handle(st.combat)) return; // Trang bị / Túi đồ / Đổi dạng / Bình máu / Kỹ năng / Hợp Kích

      // Rimuru: di chuyển, Slime Dash, đánh thường (combo / húc thân / giọt nước), auto-aim
      st.ctrl.update(dt);

      for (const a of st.actors) {
        if (!this.st) return; // bị hạ ngay trong vòng lặp (đòn của quái trước)
        if (a.kind === 'monster') T.EnemyAI.update(a, dt, this);
        else if (a.kind === 'ally' && a.dead) continue;
        else if (a.kind === 'companion') T.CompanionAI.update(a, dt, this);
        if (!this.st) return;
        a.update(dt, st.map);
      }
      if (!this.st) return; // bị hạ trong lúc cập nhật
      T.EnemyAI.updateWorld(dt, this);
      if (!this.st) return;
      this._updateSurvive(dt);
      this._updateWaves(dt);
      this._updateAllies(dt);
      if (!this.st) return;
      st.combat.update(dt);
      if (!this.st) return;
      st.vfx.update(dt);
      st.waypointFlash = Math.max(0, st.waypointFlash - dt);
      // Rừng rực cháy: tàn lửa bay
      if (st.theme.embers && Math.random() < 0.5) {
        const S = Config.WORLD_SCALE;
        st.effects.sparkle(st.camera.x + Math.random() * Config.VIEW_W / S, st.camera.y + Config.VIEW_H / S - Math.random() * 40, Math.random() < 0.5 ? '#ff8a2a' : '#ffd06a', 1, 4);
      }
      for (const pr of st.map.props) if (pr.flash > 0) pr.flash = Math.max(0, pr.flash - dt * 5);
      st.effects.update(dt, p, (k) => this._collect(k));
      st.map.reveal(Math.floor(p.x / TILE), Math.floor((p.y - 4) / TILE), 5); // sương mù minimap

      // Vào phòng
      const ptx = Math.floor(p.x / TILE), pty = Math.floor((p.y - 2) / TILE);
      const room = st.map.roomAtTile(ptx, pty);
      if (room) {
        if (!room.visited) st.map.revealRoom(room);
        room.visited = true;
        const main = st.rooms.filter((x) => x.type !== 'treasure');
        if (room === main[main.length - 1]) st.portalKnown = true;
        if (!room.cleared && !room.active && (room.type === 'combat' || room.type === 'boss')) {
          const inside = ptx > room.x0 && ptx < room.x1 && pty > room.y0 && pty < room.y1;
          if (inside) this._activateRoom(room);
        }
      }
      this._checkRoomCleared();
      this._updateGuide(dt);

      // Tương tác
      st.interact = this._findInteract();
      if (st.interact && I.wasPressed('interact')) st.interact.action();

      st.camera.follow(p.x, p.y, st.map, dt);
    },

    _findInteract() {
      const st = this.st;
      const p = st.player;
      const near = (x, y, r) => Math.hypot(x - p.x, y - p.y) < r;
      // Thôn Phệ kết liễu: quái/Boss ≤ 20% HP trong tầm → ưu tiên cao nhất
      const ex = st.combat.findExecuteTarget(44);
      if (ex) {
        return { type: 'devour', x: ex.x, y: ex.y - (ex.fitSize || ex.size[1]) - 22, label: `[E] Thôn Phệ ${ex.name}`, short: 'THÔN PHỆ', action: () => st.combat.startDevour(ex) };
      }
      if (st.veldora && !st.veldora.hidden && near(st.veldora.x, st.veldora.y, 52)) {
        const gate = (st.stage.veldoraGate || []).map((id) => (st.stage.objectives || []).find((o) => o.id === id)).filter((o) => o && !this._objDone(o));
        if (gate.length) return { x: st.veldora.x, y: st.veldora.y - 70, label: '🔒 Kết Giới Vô Hạn', short: 'Kết Giới Vô Hạn', action: () => T.StoryEngine.say([{ speaker: 'great_sage', text: `《Kết Giới Vô Hạn chặn đường. Đề xuất hoàn thành trước: ${gate.map((o) => o.text).join(' · ')}.》` }]) };
        // Bước 11: hướng dẫn tân thủ — chưa xong bài tập chiến đấu/Dash thì chưa tới lượt Veldora
        const tu = T.Tutorial && T.Tutorial.active && T.Tutorial.state();
        if (tu && tu.step < 4) return { x: st.veldora.x, y: st.veldora.y - 70, label: '🔒 Kết Giới Vô Hạn', short: 'Kết Giới Vô Hạn', action: () => T.toast('Hoàn thành bước hướng dẫn hiện tại trước đã.') };
        // Bước 11: đã kết bạn & được đặt tên → người chơi tự bấm THÔN PHỆ đưa Veldora vào Dạ Dày
        if (T.GameState.data.storyFlags.veldoraMet) return { type: 'devour', x: st.veldora.x, y: st.veldora.y - 70, label: '[E] Thôn Phệ Bạo Phong Long Veldora', short: 'THÔN PHỆ', action: () => this._devourVeldora() };
        return { x: st.veldora.x, y: st.veldora.y - 70, label: '[E] Tiếp cận Bạo Phong Long', action: () => T.SceneManager.change('STORY_CUTSCENE', { key: 'meet_veldora' }, { fade: 0.6 }) };
      }
      if (near(st.portal.x, st.portal.y + 4, 22)) {
        const lock = this._portalLocked();
        return {
          x: st.portal.x, y: st.portal.y - 30,
          label: lock ? `🔒 ${lock}` : st.lastFloor ? '[E] Hoàn Thành Ải' : '[E] Tầng Tiếp Theo',
          action: () => (lock ? T.toast(lock) : this._nextFloor()),
        };
      }
      for (const k of st.effects.pickups) {
        if ((k.type !== 'item' && k.type !== 'gear') || k.t < 0.3 || !near(k.x, k.y, 22)) continue;
        const nm = k.type === 'gear' ? T.Gear.name(k.gear) : (T.DataTables.item(k.itemId) || {}).name || k.itemId;
        return { x: k.x, y: k.y - 24, label: `[E] Nhặt ${nm}`, short: `Nhặt ${nm}`, action: () => { k.collected = true; this._collect(k); } };
      }
      // Ải hướng dẫn: Thôn Phệ thảo dược / Đá Ma Thạch
      if (st.stage.devourProps) {
        for (const pr of st.map.props) {
          if (pr.devoured || pr.broken || pr.harvested || !near(pr.x, pr.y, 22)) continue;
          if (!/hipokute|magisteel_(cyan|purple)$/.test(pr.id)) continue;
          const nm = /hipokute/.test(pr.id) ? 'Thảo dược Hipokute' : 'Đá Ma Thạch';
          return { type: 'devour', x: pr.x, y: pr.y - 24, label: `[E] Thôn Phệ ${nm}`, short: `Thôn Phệ ${nm}`, action: () => this._devourProp(pr) };
        }
      }
      // Sự kiện cốt truyện ưu tiên hơn rương / thảo dược ở gần
      for (const pr of st.map.props) {
        if (pr.def.interact === 'event' && !pr.used && near(pr.x, pr.y, 24)) return { x: pr.x, y: pr.y - 24, label: '[E] Điều tra hồ nước ngầm', short: 'Điều tra hồ nước', action: () => this._event(pr) };
      }
      let best = null, bestD = Infinity;
      for (const pr of st.map.props) {
        if (!pr.def.interact || pr.def.interact === 'event' || !near(pr.x, pr.y, 22)) continue;
        const d = Math.hypot(pr.x - p.x, pr.y - p.y);
        if (best && d >= bestD) continue; // chọn vật thể GẦN NHẤT (rương cạnh bụi thảo dược...)
        if (pr.def.interact === 'chest' && !pr.opened) { best = { x: pr.x, y: pr.y - 26, label: '[E] Mở Rương Báu', action: () => this._openChest(pr) }; bestD = d; }
        else if (pr.def.interact === 'harvest' && !pr.harvested) {
          const nm = (T.DataTables.item(pr.def.harvestItem) || {}).name || '';
          best = { x: pr.x, y: pr.y - 22, label: `[E] ${pr.def.harvestVerb || 'Hái'} ${nm}`, action: () => this._harvest(pr) };
          bestD = d;
        }
      }
      return best;
    },

    /** Bước 11: Thôn Phệ Veldora (sau cutscene kết bạn & đặt tên Rimuru Tempest). */
    _devourVeldora() {
      const st = this.st, G = T.GameState, v = st.veldora;
      if (!v || G.data.storyFlags.veldoraAbsorbed) return;
      st.vfx.spawn('vfx_predator', { x: v.x, y: v.y - 20, r: 46, dur: 1.2 });
      if (T.HDVFX) T.HDVFX.ultAt(st, 'rimuru', st.player, v.x, v.y - 20, { variant: 'beelzebuth', size: T.HDVFX.SIZE.ultBig, voice: false });
      if (T.Audio) T.Audio.sfx('predator_suck');
      st.effects.sparkle(v.x, v.y - 20, '#c890ff', 40, 40);
      st.combat.shake(5, 0.5);
      G.setFlags({ veldoraAbsorbed: true });
      v.hidden = true;
      T.StoryEngine.announce('Bạo Thực Giả nuốt trọn Veldora vào Dạ Dày', { title: 'Đại Hiền Giả', icon: '✦', sub: 'Bắt đầu phân tích Kết Giới Vô Hạn… Hang động trở nên tĩnh lặng.', dur: 2.6 });
      if (T.Voice) setTimeout(() => T.Voice.sage('notice_analysis'), 500);
      // Món trang bị đầu tiên (Bước 5 của hướng dẫn) rơi ngay cạnh Rimuru
      if (!G.data.storyFlags.starterGear) {
        G.setFlag('starterGear', true);
        const g = T.Gear.create('sage_pendant', { rarity: 'special' });
        if (g) st.effects.drop('gear', 1, st.player.x + 10, st.player.y - 4, { gear: g });
      }
      if (T.Tutorial) T.Tutorial.event('veldoraAbsorbed');
    },

    _openChest(pr) {
      const st = this.st;
      pr.opened = true;
      if (T.Audio) T.Audio.sfx('chest_open'); // Bước 9
      pr.sprite = pr.def.opened || pr.sprite;
      if ((st.stage.objectives || []).some((o) => o.type === 'chest')) {
        this._bump('chest', null, 1);
        T.StoryEngine.announce('Trang bị Khế Ước đầu tiên!', { icon: '🎁', sub: 'Mỗi món mang ấn ký Khế Ước — đủ 2/3 món cùng bộ sẽ kích hoạt hiệu ứng.', dur: 2.6 });
      }
      const loot = pr.def.loot || {};
      const gold = T.Utils.randInt(...(loot.gold || [10, 20]));
      for (let i = 0; i < 6; i++) st.effects.drop('gold', Math.ceil(gold / 6), pr.x, pr.y - 8);
      if (loot.magicules) st.effects.drop('magicule', T.Utils.randInt(...loot.magicules), pr.x, pr.y - 8);
      st.effects.sparkle(pr.x, pr.y - 8, '#fff0a0', 18, 16);
      // Rương Báu: luôn rơi 1 trang bị (Tinh Anh trở lên) + 1 tiêu hao trên sàn
      const dr = (T.DataTables.raw.forge || {}).drops || {};
      for (let i = 0; i < (dr.chest || 1); i++) {
        const g = T.Gear.roll({ boost: dr.chestRarityBoost || 1, minRarity: 'special' });
        if (g) st.effects.drop('gear', 1, pr.x, pr.y - 8, { gear: g });
      }
      const pool = (loot.itemPool || []).filter((id) => !T.DataTables.equipment(id));
      if (pool.length) st.effects.drop('item', 1, pr.x, pr.y - 8, { itemId: pool[Math.floor(Math.random() * pool.length)] });
    },

    _harvest(pr) {
      const st = this.st;
      pr.harvested = true;
      pr.sprite = pr.def.harvested || pr.sprite;
      T.GameState.addItem(pr.def.harvestItem, 1);
      st.effects.sparkle(pr.x, pr.y - 6, '#a8ecff', 10, 10);
      T.toast(`+1 ${(T.DataTables.item(pr.def.harvestItem) || {}).name}`);
    },

    lights() {
      const st = this.st;
      const L = [{ x: st.player.x, y: st.player.y - 10, radius: 190, color: '200,230,255', intensity: 0.08, flicker: true }];
      for (const pr of st.map.props) {
        if (pr.def.light && !pr.broken && !pr.harvested) L.push({ x: pr.x, y: pr.y - 8, radius: pr.def.light.radius, color: pr.def.light.color, intensity: 0.25 });
      }
      L.push({ x: st.portal.x, y: st.portal.y, radius: 150, color: '120,230,255', intensity: this._portalLocked() ? 0.1 : 0.35 });
      return L;
    },

    render(ctx) {
      const st = this.st;
      if (!st) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
        return;
      }
      const locked = this._portalLocked();
      const signs = [{ x: st.portal.x, y: st.portal.y - 46, text: st.lastFloor ? 'Hoàn Thành Ải' : 'Tầng Tiếp Theo', locked: !!locked }];
      // Cột sáng của Vùng Chuyển Tầng nằm ở L3 → thêm như "đèn"
      // Rung camera 2–3px (tính bằng px màn hình → đổi ra đơn vị thế giới)
      const sh = st.combat.shakeOffset();
      const S = Config.WORLD_SCALE;
      st.camera.x += sh.x / S;
      st.camera.y += sh.y / S;
      T.LayeredRenderer.render(ctx, {
        map: st.map, camera: st.camera, actors: st.actors, effects: st.effects,
        guidePath: st.guidePath, guideBoost: st.waypointFlash, signs, ambientDark: st.ambientDark, time: st.time,
        lights: () => this.lights(),
        drawGround: (c, cam) => this._drawGround(c, cam),
        drawTop: (c, cam) => {
          st.combat.draw(c, cam); // đạn kỹ năng, vùng nón/vòng/sét
          st.vfx.draw(c, cam, 'top');
          T.EnemyAI.drawTop(c, cam, this);
          st.effects.drawLabels(c, cam); // nhãn tên đồ rơi theo màu phẩm chất
          if (st.theme.tint) { c.fillStyle = st.theme.tint; c.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H); }
          st.vfx.draw(c, cam, 'ult'); // Bước 8.5: Ultimate HD — L3 trên cùng
        },
      });
      this._drawPortalBeam(ctx, locked);
      st.camera.x -= sh.x / S;
      st.camera.y -= sh.y / S;
      if (st.interact && !T.DialogueBox.active && !T.UI.panel) {
        const sp = st.camera.toScreen(st.interact.x, st.interact.y);
        T.HUD.prompt(ctx, st.interact.label.replace('[E] ', '[!] '), sp.x, sp.y);
      }
      const busy = T.DialogueBox.active || !!T.UI.panel;
      const obj = T.StoryEngine.currentObjective();
      if (T.Tutorial) T.Tutorial.renderWorld(ctx, this);
      T.CombatHUD.render(ctx, {
        player: st.player, combat: st.combat, interact: busy ? null : st.interact, allowSkills: true, active: !busy,
        ctrl: st.ctrl, companions: st.companions,
        location: this._locationText ? this._locationText() : `${st.theme.name || ''} · Ải ${st.stageId} · Tầng ${st.floor}/${st.stage.floors}`,
        objective: obj && !st.stage.objectives ? `🎯 ${obj.name}` : null,
        objectives: this.objectivesView(),
        minimap: { map: st.map, player: st.player, portal: st.portal, portalKnown: st.portalKnown, zoom: 1.5 },
      });
      this._drawBossBar(ctx);
      if (st.banner) this._drawBanner(ctx, st.banner);
      T.DialogueBox.render(ctx);
      T.UI.render(ctx);
      if (T.Tutorial && !T.DialogueBox.active) T.Tutorial.render(ctx, this);
    },

    /** Lớp sàn (sau L1, trước nhân vật): bụi chân, vệt Dash, vùng cảnh báo, vòng Thôn Phệ. */
    _drawGround(ctx, cam) {
      const st = this.st;
      const S = Config.WORLD_SCALE;
      st.vfx.draw(ctx, cam, 'ground');
      T.EnemyAI.drawGround(ctx, cam, this);
      const t = st.time;
      for (const a of st.actors) {
        if (a.kind !== 'monster' || !st.combat.isExecutable(a)) continue;
        const p = cam.toScreen(a.x, a.y - 1);
        const r = ((a.fitSize || a.size[0]) * 0.45 + 3) * S;
        const pulse = 0.5 + 0.5 * Math.sin(t * 8);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(1, 0.45);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255,214,90,${0.6 + pulse * 0.4})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r * (1 + pulse * 0.12), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(90,230,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.75, t * 3, t * 3 + Math.PI * 1.3); ctx.stroke();
        ctx.restore();
      }
    },

    _drawPortalBeam(ctx, locked) {
      const st = this.st;
      const S = Config.WORLD_SCALE;
      const p = st.camera.toScreen(st.portal.x, st.portal.y);
      const pulse = 0.5 + 0.5 * Math.sin(st.time * 3);
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createLinearGradient(0, p.y - 90, 0, p.y + 10);
      const c = locked ? '255,120,160' : '120,230,255';
      gr.addColorStop(0, `rgba(${c},0)`);
      gr.addColorStop(1, `rgba(${c},${0.25 + pulse * 0.2})`);
      ctx.fillStyle = gr;
      ctx.fillRect(Math.round(p.x - 10 * S), Math.round(p.y - 90), 20 * S, 100);
      ctx.globalCompositeOperation = 'source-over';
      if (!locked && Math.random() < 0.3) st.effects.sparkle(st.portal.x, st.portal.y + 2, '#b8f4ff', 1, 20);
    },

    _drawBossBar(ctx) {
      const boss = this.st.actors.find((a) => a.boss && !a.dead);
      if (!boss) return;
      const w = 360, x = 330, y = 30; // lệch phải: không đè khung trạng thái Rimuru (trái) và minimap (phải, x ≥ 724)
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(x, y, w, 16);
      const shield = boss.shielded && boss.shielded();
      ctx.fillStyle = boss.invulnerable ? '#8a8aa8' : shield ? '#5a8aff' : '#e24a5a';
      ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, boss.hp / boss.maxHp), 12);
      ctx.font = 'bold 13px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const tag = boss.invulnerable ? ' — BẤT KHẢ CHIẾN BẠI' : shield ? ` — 🛡 ${(T.DataTables.monster(boss.refId) || {}).shieldText || 'Khiên'}` : '';
      ctx.fillText(boss.name + tag, x + w / 2, y - 2);
      ctx.textAlign = 'left';
    },

    _drawBanner(ctx, b) {
      // Bước 10: dải tiêu đề Tempest Azure (kính tối, viền #38BDF8, vạch vàng kim) — không emoji
      const txt = T.HudIcons.strip(b.text);
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.t * 2);
      ctx.font = 'bold 20px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(txt).width + 64, x0 = (Config.VIEW_W - w) / 2, y0 = 234, h = 42;
      const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(0, 'rgba(11,21,38,0)'); g.addColorStop(0.15, 'rgba(11,21,38,0.9)'); g.addColorStop(0.85, 'rgba(11,21,38,0.9)'); g.addColorStop(1, 'rgba(11,21,38,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, w, h);
      const lg = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      lg.addColorStop(0, 'rgba(56,189,248,0)'); lg.addColorStop(0.5, '#38BDF8'); lg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(x0, y0, w, 1.5); ctx.fillRect(x0, y0 + h - 1.5, w, 1.5);
      ctx.fillStyle = '#FBBF24';
      for (const dx of [-1, 1]) { ctx.save(); ctx.translate(Config.VIEW_W / 2 + dx * (w / 2 - 34), y0 + h / 2); ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -3, 6, 6); ctx.restore(); }
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#0B1526'; ctx.lineWidth = 4;
      ctx.strokeText(txt, Config.VIEW_W / 2, y0 + h / 2 + 1);
      ctx.fillStyle = '#FDE68A';
      ctx.fillText(txt, Config.VIEW_W / 2, y0 + h / 2 + 1);
      ctx.restore();
    },

    /** Debug: sinh lại tầng hiện tại với seed mới. */
    regenerate() {
      const st = this.st;
      if (!st) return;
      T.SceneManager.change(this.sceneName, { stageId: st.stageId, floor: st.floor, seed: newSeed() }, { fade: 0.3 });
    },
  };

  DungeonRunScene.newSeed = newSeed;
  T.DungeonRunScene = DungeonRunScene;
  T.SceneManager.register('DUNGEON_RUN', DungeonRunScene);
})();
