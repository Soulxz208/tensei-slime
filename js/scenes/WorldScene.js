/**
 * WorldScene.js — Lớp nền cho VILLAGE_HUB / DUNGEON_RUN / LABYRINTH_ENDGAME
 * -----------------------------------------------------------------------
 * Đọc "locations" trong data/chapters.json:
 *   size, theme, playerSpawn, spawns (quái), npcs, story (đối tượng cốt truyện),
 *   exit, portals
 * Người chơi: model theo dạng (rimuru_slime | rimuru_human), vũ khí theo ô
 * "weapon" — chỉ gắn khi ở dạng Người (Slime không có tay).
 *
 * ĐIỂM MÓC NỐI BƯỚC 2 (tìm "[HOOK BƯỚC 2]"):
 *   - _onPlayerAttackFrame(): thay hiệu ứng nháy bằng CombatSystem thật
 *     (sát thương, knockback, chết → rơi đồ/EXP/Ma Tố, Thôn Phệ cướp kỹ năng).
 *   - _buildWorld(): thay TileMap.generate bằng DungeonGenerator phòng-hành lang.
 *   - _spawnMonsters(): wave theo phòng, khoá cửa khi combat (kiểu Soul Knight).
 *   - Đồng hành (GameState.companions) đi theo người chơi.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TILE = Config.TILE;
  const tileCenter = ([tx, ty]) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 2 });

  class WorldScene {
    constructor(opts) {
      this.persist = true;
      this.defaultLocation = opts.defaultLocation;
      this.hint = opts.hint || null;
      this.overlay = opts.overlay || null; // (ctx, scene) => void
    }

    _location(params) {
      const id = (params && params.locationId) || this.defaultLocation;
      return { id, loc: T.DataTables.location(id) || T.DataTables.location(this.defaultLocation) };
    }

    preload(params) {
      const { loc } = this._location(params);
      const ids = new Set(['rimuru_slime', 'rimuru_human']);
      if (!loc) return [...ids];
      for (const s of [...(loc.spawns || []), ...(loc.story || [])]) {
        const m = T.DataTables.monster(s.monster);
        if (m) ids.add(m.spriteId);
      }
      for (const n of loc.npcs || []) {
        const c = T.DataTables.character(n.character);
        if (c) ids.add(this._npcModel(n.character, c));
      }
      return [...ids];
    }

    enter(params) {
      const { id, loc } = this._location(params);
      this.locationId = id;
      this.loc = loc || { name: id, size: [30, 20], theme: 'cave', playerSpawn: [15, 10] };
      this.params = params || {};
      this.t = 0;
      this.actors = [];
      this.interactables = [];
      this.nearest = null;
      this.message = null;
      this._buildWorld();
      this.camera = new T.Camera();
      this.camera.follow(this.player.x, this.player.y, this.map, 0, true);
    }

    exit() {
      T.PortraitLayer.hideAll();
      if (T.DialogueBox.active) {
        T.DialogueBox.onDone = null;
        T.DialogueBox.close();
      }
    }

    // ------------------------------------------------------------------
    _buildWorld() {
      const loc = this.loc;
      const [w, h] = loc.size || [30, 20];
      const reserved = [loc.playerSpawn];
      for (const s of [...(loc.spawns || []), ...(loc.story || []), ...(loc.npcs || []), ...(loc.portals || [])]) reserved.push(s.at);
      if (loc.exit) reserved.push(loc.exit.at);
      if (this.params.spawnAt) reserved.push(this.params.spawnAt);
      // [HOOK BƯỚC 2] DungeonGenerator.generate(loc, seed) cho DUNGEON_RUN
      this.map = T.TileMap.generate(loc.theme || 'cave', w, h, this.locationId, reserved.filter(Boolean));

      // Người chơi
      const sp = tileCenter(this.params.spawnAt || loc.playerSpawn || [Math.floor(w / 2), Math.floor(h / 2)]);
      this.player = new T.Actor({ kind: 'player', modelId: this._playerModel(), x: sp.x, y: sp.y, name: 'Rimuru', speed: 72, showLabel: false });
      this.player.anim.onAttackFrame = (f) => this._onPlayerAttackFrame(f);
      this.actors.push(this.player);

      this._spawnMonsters();
      this._spawnNpcs();
      this._spawnStory();
      this._spawnExits();
    }

    _spawnMonsters() {
      for (const s of this.loc.spawns || []) {
        const m = T.DataTables.monster(s.monster);
        if (!m) continue;
        const p = tileCenter(s.at);
        this.actors.push(new T.Actor({
          kind: 'monster', refId: s.monster, modelId: m.spriteId, name: m.name, x: p.x, y: p.y,
          speed: 28 * (m.stats.spd || 1), ai: m.ai, hp: m.stats.hp,
          showLabel: m.kind === 'boss' ? true : undefined,
        }));
      }
    }

    _npcModel(charId, c) {
      if (c.namedModelId && T.DataTables.isNamed(charId, T.GameState.data.storyFlags)) return c.namedModelId;
      return c.modelId;
    }

    _spawnNpcs() {
      const flags = T.GameState.data.storyFlags;
      for (const n of this.loc.npcs || []) {
        if (n.requiresFlag && !flags[n.requiresFlag]) continue;
        const c = T.DataTables.character(n.character);
        if (!c || !c.modelId) continue;
        const p = tileCenter(n.at);
        const named = T.DataTables.isNamed(n.character, flags);
        const actor = new T.Actor({
          kind: 'npc', refId: n.character, modelId: this._npcModel(n.character, c),
          name: named ? c.name : c.named ? '???' : c.name,
          x: p.x, y: p.y, speed: 18, ai: n.character.startsWith('goblin_villager') ? 'wander' : 'idle', showLabel: true,
        });
        this.actors.push(actor);
        this.interactables.push({
          actor, radius: 26, label: `[E] Nói chuyện với ${actor.name}`,
          action: () => this._talk(n.character, actor),
        });
      }
    }

    _spawnStory() {
      const flags = T.GameState.data.storyFlags;
      for (const s of this.loc.story || []) {
        const it = s.interact || {};
        if (it.hideFlag && flags[it.hideFlag]) continue;
        const m = T.DataTables.monster(s.monster);
        if (!m) continue;
        const p = tileCenter(s.at);
        const actor = new T.Actor({ kind: 'story', refId: s.monster, modelId: m.spriteId, name: m.name, x: p.x, y: p.y, ai: 'story_npc', showLabel: true });
        this.actors.push(actor);
        if (it.cutscene) {
          this.interactables.push({
            actor, radius: 44, label: `[E] Tiếp cận ${m.name}`,
            action: () => T.SceneManager.change('STORY_CUTSCENE', { key: it.cutscene }, { fade: 0.6 }),
          });
        }
      }
    }

    _spawnExits() {
      const flags = T.GameState.data.storyFlags;
      const add = (def, label) => {
        const p = tileCenter(def.at);
        this.interactables.push({
          pos: p, radius: 22, portal: true, label,
          locked: def.requiresFlag && !flags[def.requiresFlag] ? def.requiresFlag : null,
          action: () => {
            if (def.cutscene && !flags[`cutscene_${def.cutscene}`]) {
              T.SceneManager.change('STORY_CUTSCENE', { key: def.cutscene }, { fade: 0.6 });
            } else {
              const params = def.params || (def.gotoScene === 'VILLAGE_HUB' ? { locationId: 'tempest_village' } : {});
              T.SceneManager.change(def.gotoScene, params);
            }
          },
        });
      };
      if (this.loc.exit) add(this.loc.exit, '[E] Rời khỏi khu vực');
      for (const p of this.loc.portals || []) add(p, `[E] Đi tới: ${p.label}`);
    }

    _talk(charId, actor) {
      const lines = T.DataTables.dialogue(charId) || ['...'];
      // Quay mặt NPC về phía người chơi
      actor.anim.face(this.player.x - actor.x, this.player.y - actor.y);
      const text = lines[Math.floor(Math.random() * lines.length)];
      T.DialogueBox.open([{ speaker: charId, side: 'right', text }]);
      // [HOOK BƯỚC 2+] mở Shop / Bảng Khế Ước / Nâng cấp Làng tuỳ NPC
    }

    // ------------------------------------------------------------------
    _playerModel() {
      return T.GameState.data.player.form === 'human' ? 'rimuru_human' : 'rimuru_slime';
    }
    _playerWeapon() {
      const G = T.GameState;
      if (G.data.player.form !== 'human') return null;
      const def = G.weaponBase();
      return def ? def.weaponSprite || null : null;
    }

    /**
     * Gọi mỗi khi animation attack của người chơi đổi frame.
     * [HOOK BƯỚC 2] CombatSystem.resolvePlayerHit(this.player, targets, GameState.getStats())
     */
    _onPlayerAttackFrame(frame) {
      const info = this.player.anim.info();
      if (frame !== Math.floor(info.frameCount / 2)) return; // khung "chạm"
      const reach = this.player.anim.state === 'attack' && this.player.weaponSprite ? 30 : 22;
      for (const a of this.actors) {
        if (a.kind !== 'monster' || a.hidden) continue;
        if (a.distTo(this.player) <= reach + a.size[0] * 0.3) {
          a.flash = 1;
          T.events.emit('combat:hit', { attacker: this.player, target: a }); // chưa trừ máu ở Bước 1
        }
      }
    }

    // ------------------------------------------------------------------
    update(dt) {
      this.t += dt;
      const I = T.Input;
      const G = T.GameState;
      G.addPlaytime(dt);

      // Đồng bộ dạng & vũ khí (debug có thể đổi bất cứ lúc nào)
      this.player.setModel(this._playerModel());
      this.player.weaponSprite = this._playerWeapon();

      if (T.DialogueBox.update(dt)) {
        for (const a of this.actors) if (a !== this.player) a.update(dt, this.map);
        this.player.anim.play('idle');
        this.player.anim.update(dt);
        return;
      }

      if (T.UI.update(dt)) return;
      if (T.HudActions.handle(null)) return;
      if (I.wasPressed('cancel')) {
        T.SaveManager.save();
        T.SceneManager.change('TITLE', {});
        return;
      }


      // Di chuyển / tấn công
      const p = this.player;
      if (I.wasPressed('attack') && !p.anim.isPlayingAttack()) p.anim.attack();
      if (!p.anim.isPlayingAttack()) {
        const ax = I.axis();
        if (ax.x || ax.y) {
          p.anim.face(ax.x, ax.y);
          p.moveBy(ax.x * p.speed * dt, ax.y * p.speed * dt, this.map);
          p.anim.play('walk');
        } else {
          p.anim.play('idle');
        }
      }

      for (const a of this.actors) a.update(dt, this.map);

      // Đối tượng tương tác gần nhất
      this.nearest = null;
      let best = Infinity;
      for (const it of this.interactables) {
        if (it.actor && it.actor.hidden) continue;
        const pos = it.actor || it.pos;
        const d = Math.hypot(pos.x - p.x, pos.y - p.y);
        if (d < it.radius && d < best) {
          best = d;
          this.nearest = it;
        }
      }
      if (this.nearest && I.wasPressed('interact')) {
        if (this.nearest.locked) T.toast(`Chưa thể đi — cần cờ cốt truyện: ${this.nearest.locked}`);
        else this.nearest.action();
      }

      this.camera.follow(p.x, p.y, this.map, dt);
    }

    render(ctx) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
      this.map.draw(ctx, this.camera);

      // Cổng / lối ra
      const S = Config.WORLD_SCALE;
      for (const it of this.interactables) {
        if (!it.portal) continue;
        const sp = this.camera.toScreen(it.pos.x, it.pos.y);
        const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
        ctx.fillStyle = it.locked ? `rgba(160,60,80,${0.35 + pulse * 0.2})` : `rgba(90,220,255,${0.3 + pulse * 0.3})`;
        ctx.fillRect(Math.round(sp.x - 8 * S), Math.round(sp.y - 14 * S), 16 * S, 14 * S);
        ctx.strokeStyle = it.locked ? '#ff8aa0' : '#bff4ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(sp.x - 8 * S) + 1, Math.round(sp.y - 14 * S) + 1, 16 * S - 2, 14 * S - 2);
      }

      // Y-sort để nhân vật phía dưới đè lên phía trên
      const sorted = this.actors.slice().sort((a, b) => a.y - b.y);
      for (const a of sorted) a.draw(ctx, this.camera);

      if (this.overlay) this.overlay(ctx, this);

      if (this.nearest && !T.DialogueBox.active) {
        const pos = this.nearest.actor || this.nearest.pos;
        const sp = this.camera.toScreen(pos.x, pos.y);
        const h = this.nearest.actor ? this.nearest.actor.size[1] : 16;
        const txt = this.nearest.locked ? '🔒 ' + this.nearest.label.replace('[E] ', '') : this.nearest.label;
        T.HUD.prompt(ctx, txt, sp.x, sp.y - h * S - 30);
      }

      T.CombatHUD.render(ctx, {
        player: this.player, combat: null, allowSkills: false, active: !T.DialogueBox.active,
        interact: this.nearest && !T.DialogueBox.active ? { label: this.nearest.label } : null,
        location: this.loc.name,
      });
      T.DialogueBox.render(ctx);
      T.UI.render(ctx);
    }
  }

  T.WorldScene = WorldScene;
  T.tileCenter = tileCenter;
})();
