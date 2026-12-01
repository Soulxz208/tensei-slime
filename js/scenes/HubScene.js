/**
 * HubScene.js — VILLAGE_HUB: Làng Goblin → Thị Trấn Tempest
 * ---------------------------------------------------------
 * Bản đồ thiết kế tay trong data/hub.json (layout ASCII + zones + npcs),
 * dựng trên GridMap và render 4 lớp như phụ bản.
 *
 * Khu chức năng (đứng ở cửa + bấm E):
 *   Cổng Phụ Bản          → Bảng Chọn Chương & Ải
 *   Rigurd / Bảng Nhiệm Vụ → nhiệm vụ cốt truyện + săn quái lặp lại
 *   Xưởng Rèn             → khoá đến Chương 2
 *   Phòng Pha Chế (Vesta) → khoá đến Chương 2 (Vesta xuất hiện Chương 4)
 *   Khu Đồng Hành         → mở sau khi thu phục Ranga (cuối Chương 1)
 *   Cổng Mê Cung Ramiris  → mở sau Chương 6
 * Hình thái làng đổi theo GameState.tempest.level (hub.json → tiers).
 *
 * Bước 8.3: Thị Trấn Tempest dựng bằng 8 công trình 2.5D 4 lớp (TownBuildings, zones[].sprite):
 *   Dinh Thự Rimuru (Bắc) · Quảng Trường Tượng Slime (trung tâm) · Xưởng Rèn + Hình Nhân Rơm (Tây) ·
 *   Phòng Pha Chế + Cổng Thám Hiểm + Cổng Mê Cung (Đông) · Rương Kho cạnh Dinh Thự.
 *   Hitbox = collision_box_1x (GridMap.colliders) · nền vẽ thủ tục GroundArt 'village'.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TILE = Config.TILE;

  const HubScene = {
    persist: true,
    st: null,
    allowCombat: false, // Làng: kỹ năng bị khoá, chỉ dùng bình máu

    preload() {
      // Bước 23: 3D HD-2D dựng nhà bằng mô hình khối (src/buildings3d.js) — không còn tải ảnh nhà 2D
      const ids = new Set(['rimuru_slime', 'rimuru_human', 'ranga']);
      const hub = T.DataTables.hub();
      for (const n of (hub && hub.npcs) || []) {
        const c = T.DataTables.character(n.character);
        if (c) for (const m of [c.modelId, c.namedModelId, c.unnamedModelId]) if (m) ids.add(m);
      }
      return [...ids];
    },

    tier() {
      const hub = T.DataTables.hub();
      const lv = T.GameState.data.tempest.level;
      let t = hub.tiers[0];
      for (const x of hub.tiers) if (lv >= x.minLevel) t = x;
      return t;
    },

    /** Bước 8.5: HD VFX của Rimuru + đội (bãi tập Hình Nhân Rơm dùng để bắn thử). */
    preloadVfx() { return T.HDVFX.needFor(null); },

    enter() {
      const G = T.GameState;
      const hub = T.DataTables.hub();
      const rows = hub.layout;
      const map = new T.GridMap(rows[0].length, rows.length, 'village');
      map.wallTopId = 'village_wall_fence';
      map.wallFrontId = 'village_wall_fence_front';
      map.voidColor = (T.DataTables.theme('village') || {}).void || '#16301a';
      map.groundStyle = hub.groundStyle || null; // Bước 8.3: nền vẽ thủ tục 2.5D
      map.stoneRects = hub.stoneRects || []; // Bước 17: đá lát sáng trước Dinh Thự
      map.fenceSegments = hub.fenceSegments || [];
      const props = [];
      rows.forEach((line, y) => {
        [...line].forEach((ch, x) => {
          const L = hub.legend[ch] || hub.legend['.'];
          if (L.solid) return; // tường / hàng rào
          if (L.water) map.setWater(x, y, 'village_water');
          else map.setFloor(x, y, L.tile);
          if (L.prop) props.push([L.prop, x, y]);
        });
      });
      for (const [id, x, y] of props) map.addProp(id, x, y);

      const tier = this.tier();
      const zones = [];
      const buildings = [];
      for (const z of hub.zones) {
        if (z.sprite && T.TownBuildings) {
          // Công trình 2.5D 4 lớp: hitbox chữ nhật + điểm cửa giữa mép dưới hitbox
          const b = T.TownBuildings.place(z.sprite, z.at[0], z.at[1]);
          if (!b) continue;
          b.locked = !G.meets(z.unlock);
          map.colliders.push(b.col);
          buildings.push(b);
          const pr = { x: b.door.x, y: b.col.y + b.col.h, locked: b.locked, def: {}, building: b };
          zones.push({ ...z, prop: pr, door: [b.door.x / TILE, b.door.y / TILE], b });
          continue;
        }
        const pr = map.addProp(z.building, z.at[0], z.at[1], { footprint: z.footprint, solid: true });
        pr.locked = !G.meets(z.unlock);
        zones.push({ ...z, prop: pr });
      }
      for (const d of hub.decor || []) {
        map.addProp(d.building === 'hut' ? tier.hut : d.building, d.at[0], d.at[1], { footprint: d.footprint, solid: true });
      }
      map.buildCaches();
      map.miniFloor = '#5CB845';
      map.revealAll(); // Làng: không có sương mù

      const st = (this.st = { map, zones, buildings, actors: [], effects: new T.Effects(), vfx: new T.VFX(), camera: new T.Camera(), time: 0, interact: null, tier });
      const [sx, sy] = hub.playerSpawn;
      const p = new T.Actor({ kind: 'player', modelId: this._playerModel(), x: sx * TILE, y: sy * TILE, name: 'Rimuru', speed: 76, showLabel: false });
      p.aim = { x: 0, y: 1 };
      st.player = p;
      st.actors.push(p);

      // NPC
      for (const n of hub.npcs) {
        if (n.requires && !G.meets(n.requires)) continue;
        const c = T.DataTables.character(n.character);
        if (!c || !c.modelId) continue;
        const model = T.Naming.modelFor(n.character);
        const a = new T.Actor({
          kind: 'npc', refId: n.character, modelId: model,
          name: T.Naming.displayName(n.character),
          x: n.at[0] * TILE, y: n.at[1] * TILE, speed: 16, ai: n.wander ? 'wander' : 'idle', showLabel: true,
        });
        a.weaponSprite = T.AssetRegistry.weaponForOwner(model);
        st.actors.push(a);
      }
      // Đồng hành trong đội đi theo (chọn đội ở Khu Đồng Hành)
      let slot = 0;
      for (const c of G.data.party.map((id) => ({ id }))) {
        const cd = T.DataTables.character(c.id);
        if (!cd || !cd.modelId) continue;
        const [fx, fy] = T.CompanionAI.formationPoint(p, slot); // Bước 16: đội hình tam giác, không đứng chồng
        const a = new T.Actor({ kind: 'companion', refId: c.id, modelId: T.Naming.modelFor(c.id), name: T.Naming.displayName(c.id), x: fx, y: fy, speed: 80, ai: 'follow', showLabel: false });
        a.followTarget = p;
        a.slot = slot++;
        st.actors.push(a);
      }
      st.combat = new T.CombatSystem(this);
      st.camera.follow(p.x, p.y, map, 0, true);
      if (!G.data.storyFlags.hubTutorial) {
        G.setFlag('hubTutorial', true);
        T.toast('Đi tới Cổng Cổ Tự Thám Hiểm (phía Đông) và bấm E để chọn ải.', 3500);
      }
    },

    exit() {
      T.UI.close();
      T.PortraitLayer.hideAll();
      if (T.DialogueBox.active) {
        T.DialogueBox.onDone = null;
        T.DialogueBox.close();
      }
    },

    _playerModel() {
      return T.GameState.data.player.form === 'human' ? 'rimuru_human' : 'rimuru_slime';
    },
    _playerWeapon() {
      const G = T.GameState;
      if (G.data.player.form === 'slime') return 'rimuru_water_blade';
      const def = G.weaponBase();
      return def && def.formRestriction !== 'slime' ? def.weaponSprite || null : null;
    },

    // ---------------- Hành động các khu ----------------
    _zoneAction(z) {
      const P = T.Panels;
      const G = T.GameState;
      if (z.prop.locked) { T.toast(`🔒 ${z.name}: ${z.lockedText || 'chưa mở'}`); return; }
      switch (z.action) {
        case 'stage_select': T.UI.open(new P.ExplorePanel()); break; // Bước 8.2: Con Đường Thám Hiểm (thẻ cổng dọc)
        case 'quest_board': T.UI.open(new P.QuestBoardPanel()); break;
        case 'forge': T.UI.open(new P.ForgePanel()); break;
        case 'alchemy': T.UI.open(new P.InfoPanel({
          title: '⚗ Phòng Pha Chế',
          lines: () => [
            G.data.progress.maxChapter >= 4 ? { t: 'Vesta: "Full Potion... sắp hoàn thiện rồi!"', color: '#9af0b0', gap: 6 } : { t: 'Vesta sẽ đến làng từ Chương 4. Tạm thời có thể pha chế cơ bản.', color: '#aab4e0', gap: 6 },
            { t: 'Công thức: 2 × Cỏ Hipokute → 1 × Hồi Phục Dược', bold: true },
            `Cỏ Hipokute: ${G.countItem('hipokute_herb')}  ·  Hồi Phục Dược: ${G.countItem('healing_potion')}`,
            G.data.storyFlags.fullPotion
              ? { t: `Công thức Vesta: 3 × Cỏ Hipokute + 1 × Mảnh Ma Thạch → 1 × Full Potion (hồi đầy HP) · Đang có: ${G.countItem('full_potion')}`, bold: true, color: '#9af0b0' }
              : { t: '🔒 Full Potion: hoàn thành ải 4-2 (Charybdis).', color: '#8a93b8' },
          ],
          buttons: () => {
            const b = [{
              label: '⚗ Hồi Phục Dược',
              disabled: G.countItem('hipokute_herb') < 2,
              action: () => { G.removeItem('hipokute_herb', 2); G.addItem('healing_potion', 1); T.toast('+1 Hồi Phục Dược'); },
            }];
            if (G.data.storyFlags.fullPotion) b.push({
              label: '⚗ Full Potion',
              disabled: G.countItem('hipokute_herb') < 3 || G.countItem('magic_crystal_shard') < 1,
              action: () => { G.removeItem('hipokute_herb', 3); G.removeItem('magic_crystal_shard', 1); G.addItem('full_potion', 1); T.toast('+1 Full Potion'); },
            });
            return b;
          },
        })); break;
        case 'companions': T.UI.open(new P.PartyPanel()); break;
        // Bước 8.3: công trình mới
        case 'plaza': {
          const s = G.getStats();
          G.setHp(s.maxHp); G.setMp(s.maxMp);
          T.SaveManager.save();
          this.st.effects.sparkle(this.st.player.x, this.st.player.y - 10, '#7DD3FC', 24, 26);
          T.toast('💧 Tượng Slime ban phước — HP/MP hồi đầy · đã lưu game');
          break;
        }
        case 'storage': T.UI.open(new P.BagPanel(1)); break;
        case 'dummy': {
          const s = G.getStats();
          T.toast(`🎯 Hình Nhân Rơm: Lực chiến ${T.Gear.playerPower()} · ATK ${s.atk} · Chí mạng ${Math.round((s.crit || 0) * 100)}%`, 2600);
          break;
        }
        case 'labyrinth': T.UI.open(new P.EndgamePanel()); break; // Bước 8: Mê Cung 100 tầng · Đột Kích · Ultimate
        default: break;
      }
    },

    _talk(a) {
      const lines = T.DataTables.dialogue(a.refId) || ['...'];
      a.anim.face(this.st.player.x - a.x, this.st.player.y - a.y);
      const text = lines[Math.floor(Math.random() * lines.length)];
      if (T.Tutorial) T.Tutorial.event('talk', a.refId); // Bước 11: gặp Rigurd → kết thúc hướng dẫn
      // Rigurd quản lý Bảng Nhiệm Vụ
      const after = a.refId === 'rigurd' ? () => T.UI.open(new T.Panels.QuestBoardPanel()) : null;
      T.DialogueBox.open([{ speaker: a.refId, side: 'right', text }], (skipped) => { if (after && !skipped) after(); });
    },

    _findInteract() {
      const st = this.st;
      const p = st.player;
      let best = null, bd = 30;
      for (const z of st.zones) {
        const x = z.door[0] * TILE, y = z.door[1] * TILE;
        const d = Math.hypot(x - p.x, y - p.y);
        if (d < bd) {
          bd = d;
          best = { x, y: y - 44, label: z.prop.locked ? `🔒 ${z.name} — ${z.lockedText}` : `[E] ${z.name}`, action: () => this._zoneAction(z) };
        }
      }
      for (const a of st.actors) {
        if (a.kind !== 'npc') continue;
        const d = Math.hypot(a.x - p.x, a.y - p.y);
        if (d < 26 && d < bd) { bd = d; best = { x: a.x, y: a.y - a.size[1] - 18, label: `[E] Nói chuyện với ${a.name}`, action: () => this._talk(a) }; }
      }
      return best;
    },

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
      for (const z of st.zones) { z.prop.locked = !G.meets(z.unlock); if (z.b) z.b.locked = z.prop.locked; }
      if (T.Tutorial) T.Tutorial.update(dt, this); // Bước 11

      if (T.UI.update(dt)) { p.anim.play('idle'); p.anim.update(dt); return; }
      if (T.DialogueBox.update(dt)) return;
      if (I.wasPressed('cancel')) { T.SaveManager.save(); T.SceneManager.change('TITLE', {}); return; }
      // Bước 8.5: hit-stop của Ultimate HD (bắn thử ở bãi tập)
      if (st.combat.hitstop > 0) { st.combat.hitstop -= dt; return; }
      if (T.HudActions.handle(st.combat)) return;
      // Bước 7: gợi ý chọn nhánh (1 lần cho mỗi mốc: nhánh cơ bản / Thức Tỉnh Lv10 / Chân Ma Vương)
      if (st.time > 0.8 && T.Tutorial.allows('hub')) {
        const PR = T.Prestige;
        const key = PR.canChooseBase() ? 'base' : PR.canAwaken() ? 'awaken' : PR.canAscend() ? 'ascend' : null;
        if (key && G.data.ui.prestigePrompted !== key) {
          G.data.ui.prestigePrompted = key;
          T.UI.open(new T.Panels.PrestigePanel());
          return;
        }
      }
      st.combat.update(dt);
      if ((I.wasPressed('attack') || I.isDown('attack')) && !p.anim.isPlayingAttack()) p.anim.attack();
      if (!p.anim.isPlayingAttack()) {
        const ax = I.axis();
        if (ax.x || ax.y) {
          p.aim = { x: ax.x, y: ax.y };
          p.anim.face(ax.x, ax.y);
          p.moveBy(ax.x * p.speed * dt, ax.y * p.speed * dt, st.map);
          p.anim.play('walk');
          st.footT = (st.footT || 0) - dt; // Bước 9: tiếng bước chân (đường đá / cỏ / Slime)
          if (st.footT <= 0) { st.footT = 0.27; T.AudioHooks.step(st, p.x, p.y, T.GameState.data.player.form === 'slime'); }
        } else p.anim.play('idle');
      }
      for (const a of st.actors) a.update(dt, st.map);
      st.effects.update(dt, p);
      st.vfx.update(dt);
      st.interact = this._findInteract();
      if (st.interact && I.wasPressed('interact')) st.interact.action();
      st.camera.follow(p.x, p.y, st.map, dt);
    },

    render(ctx) {
      const st = this.st;
      if (!st) return;
      const signs = st.zones.filter((z) => z.sign !== false).map((z) => ({
        x: z.b ? z.b.x0 + z.b.w / 2 : z.prop.x, y: z.b ? z.b.y0 - 2 : z.prop.y - T.TileArt.size(z.building)[1] - 4,
        text: (z.prop.locked ? '🔒 ' : '') + z.name, locked: z.prop.locked,
      }));
      const sh = st.combat.shakeOffset(); // rung camera (Ultimate HD bắn thử)
      const S = T.Config.WORLD_SCALE;
      st.camera.x += sh.x / S;
      st.camera.y += sh.y / S;
      T.LayeredRenderer.render(ctx, {
        map: st.map, camera: st.camera, actors: st.actors, effects: st.effects, signs, time: st.time, ambientDark: 0, buildings: st.buildings,
        drawTop: (c, cam) => { st.vfx.draw(c, cam, 'top'); st.vfx.draw(c, cam, 'ult'); },
        lights: () => st.zones.filter((z) => z.prop.def.light && !z.prop.locked).map((z) => ({ x: z.prop.x, y: z.prop.y - 24, radius: z.prop.def.light.radius, color: z.prop.def.light.color, intensity: 0.2 })),
      });
      st.camera.x -= sh.x / S;
      st.camera.y -= sh.y / S;
      // Vòng sáng đánh dấu cửa các khu (L3)
      for (const z of st.zones) {
        const sp = st.camera.toScreen(z.door[0] * TILE, z.door[1] * TILE);
        const pulse = 0.5 + 0.5 * Math.sin(st.time * 3);
        ctx.strokeStyle = z.prop.locked ? `rgba(255,130,160,${0.4 + pulse * 0.3})` : `rgba(140,240,255,${0.45 + pulse * 0.4})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(Math.round(sp.x), Math.round(sp.y), 26, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (st.interact && !T.DialogueBox.active && !T.UI.panel) {
        const sp = st.camera.toScreen(st.interact.x, st.interact.y);
        T.HUD.prompt(ctx, st.interact.label.replace('[E] ', '[!] '), sp.x, sp.y);
      }
      const busy = T.DialogueBox.active || !!T.UI.panel;
      const obj = T.StoryEngine.currentObjective();
      if (T.Tutorial) T.Tutorial.renderWorld(ctx, this);
      const markers = st.zones.map((z) => ({ tx: z.door[0], ty: z.door[1], color: z.prop.locked ? '#a05060' : '#ffd84a', r: 3 }));
      for (const a of st.actors) if (a.kind === 'npc') markers.push({ tx: a.x / TILE, ty: a.y / TILE, color: '#7ae07a', r: 2 });
      T.CombatHUD.render(ctx, {
        player: st.player, combat: st.combat, interact: busy ? null : st.interact, allowSkills: false, active: !busy,
        location: `${T.GameState.data.title ? T.GameState.data.title + ' · ' : ''}${this.tier().name} · Tempest Lv.${T.GameState.data.tempest.level}`,
        objective: obj ? `🎯 ${obj.name}` : null,
        minimap: { map: st.map, player: st.player, markers },
        dayPhase: T.DayNight ? T.DayNight.phase() : null, // Bước 24: icon thời điểm cạnh Minimap
        extraButtons: [
          { action: 'journal', icon: 'scroll', label: 'Nhật Ký Cốt Truyện', dot: !!(obj && obj.state === 'claim') },
          { action: 'prestige', icon: 'star', label: T.Prestige.label() || 'Tiến Hoá', dot: T.Prestige.pending() || T.Prestige.canAscend() },
        ],
      });
      T.DialogueBox.render(ctx);
      T.UI.render(ctx);
      if (T.Tutorial && !T.DialogueBox.active) T.Tutorial.render(ctx, this);
    },
  };

  T.SceneManager.register('VILLAGE_HUB', HubScene);
})();
