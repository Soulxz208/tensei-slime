/**
 * TutorialDirector.js — Bước 11: hướng dẫn tân thủ tuần tự (No-Overwhelm Onboarding)
 * ----------------------------------------------------------------------------------
 * Mỗi thời điểm CHỈ 1 mục tiêu. Xong bước hiện tại mới mở bước sau. Nút chưa dùng tới bị ẩn/làm mờ
 * và thao tác tương ứng bị khoá (Input.blocked) — kể cả phím tắt.
 *
 *   Bước 1  Thức Tỉnh & Di Chuyển      (1-0) màn tối dần sáng (Cảm Thụ Ma Lực) · chỉ Joystick → chạm vùng sáng
 *   Bước 2  Hấp Thụ Thảo Dược           (1-0) bật nút Thôn Phệ → Hipokute 3/3 + Đá Ma Thạch 2/2 → chế Thuốc Hồi Phục
 *   Bước 3  Tập Chiến Đấu & Slime Dash  (1-0) quái thử nghiệm: bật nút Đánh (hạ 1) → bật Dash (né 1 vòng đỏ)
 *   Bước 4  Gặp Bạo Phong Long Veldora  (1-0) chấm sáng tới Kết Giới → thoại & đặt tên Rimuru Tempest → THÔN PHỆ Veldora
 *   Bước 5  Trang Bị Đầu Tiên           (1-0) nhặt Dây Chuyền Hiền Giả → mở Túi đồ (chấm đỏ) → Mặc → đóng Túi
 *   Bước 6  Mở Làng Goblin              (1-1 → 1-3 → Làng) ra khỏi hang, gặp Rigurd → mở toàn bộ nút Làng → KẾT THÚC
 *
 * Trạng thái lưu trong save: GameState.data.tutorial = { active, step, sub, ... } · kết thúc: storyFlags.tutorialCompleted
 * Chỉ bật khi bắt đầu Game Mới (TitleScene). Save cũ / nhảy Debug không bị ảnh hưởng. Nút [Bỏ qua hướng dẫn] ở thẻ mục tiêu.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const TILE = 16;
  const TOTAL = 6;
  const FONT = '"Segoe UI", Tahoma, sans-serif';
  const INK = '#0B1526';

  // tính năng → action của Input
  const ACTIONS = {
    interact: ['interact'], attack: ['attack'], dash: ['dash'], potion: ['potion'],
    skills: ['skill1', 'skill2', 'skill3', 'skill4'], form: ['form'], unison: ['unison'],
    bag: ['equip', 'inventory'], hub: ['journal', 'prestige'],
  };
  const ALL = Object.keys(ACTIONS);
  const sceneOf = (sc) => (sc && sc.sceneName) || (T.SceneManager.current === sc ? T.SceneManager.currentName : null);
  // tính năng được phép theo (bước, bước phụ)
  function allowedFor(step, sub) {
    if (step <= 1) return [];
    if (step === 2) return ['interact'];
    if (step === 3) return sub === 'dash' ? ['interact', 'attack', 'potion', 'dash'] : ['interact', 'attack', 'potion'];
    if (step === 4) return ['interact', 'attack', 'potion', 'dash'];
    if (step === 5) return ['interact', 'attack', 'potion', 'dash', 'bag'];
    if (step === 6) return ALL.filter((f) => f !== 'hub');
    return ALL;
  }

  const Tutorial = {
    TOTAL,
    _t: 0, // thời gian trong bước hiện tại
    _fade: 0, // màn tối khi vừa tỉnh dậy (Bước 1)
    _pulse: {}, // tính năng vừa mở khoá → nhấp sáng vài giây
    _target: null, // { x, y } (toạ độ thế giới) hoặc { screen: rect }
    _scene: null,
    _spot: null,
    _circle: null,
    _skipR: null,

    state() {
      const d = T.GameState.data;
      if (!d.tutorial) d.tutorial = { active: false, step: 0, sub: null };
      return d.tutorial;
    },
    get active() { const s = this.state(); return !!s.active && !T.GameState.data.storyFlags.tutorialCompleted; },
    /** Bắt đầu cho Game Mới. */
    begin() {
      const d = T.GameState.data;
      d.tutorial = { active: true, step: 1, sub: null };
      d.storyFlags.tutorialCompleted = false;
      d.storyFlags.hubTutorial = true; // thẻ mục tiêu thay cho toast gợi ý cũ ở Làng
      this._fade = 1;
      this._t = 0;
    },
    allows(feature) {
      if (!this.active) return true;
      const s = this.state();
      return allowedFor(s.step, s.sub).includes(feature);
    },
    /** Mức nhấp sáng (0..1) cho nút vừa được mở khoá — CombatHUD vẽ quầng sáng. */
    pulse(feature) {
      const t = this._pulse[feature];
      if (!t) return 0;
      const k = (performance.now() - t) / 1000;
      if (k > 4) { delete this._pulse[feature]; return 0; }
      return 0.5 + 0.5 * Math.sin(k * 7);
    },
    /** Nút cần nhấn mạnh ở bước hiện tại (quầng sáng liên tục trên HUD). */
    focus() {
      if (!this.active) return null;
      const s = this.state();
      if (s.step === 2) return 'interact';
      if (s.step === 3) return s.sub === 'dash' ? 'dash' : 'attack';
      if (s.step === 4 && T.GameState.data.storyFlags.veldoraMet) return 'interact';
      if (s.step === 5 && s.sub === 'open') return 'bag';
      return null;
    },
    /** Thẻ mục tiêu đang thay cho khung Nhiệm vụ trên HUD? */
    ownsObjective() { return this.active; },

    _go(step, sub = null) {
      const s = this.state();
      const before = allowedFor(s.step, s.sub);
      s.step = step; s.sub = sub;
      this._t = 0;
      this._circle = null;
      for (const f of allowedFor(step, sub)) if (!before.includes(f)) this._pulse[f] = performance.now();
      if (T.Audio) T.Audio.sfx('great_sage_ping', { gap: 0.2 });
      T.SaveManager && T.SaveManager.save && T.SaveManager.save();
    },
    skip() {
      this.complete(true);
    },
    complete(skipped) {
      const s = this.state();
      s.active = false; s.step = TOTAL + 1; s.sub = null;
      T.GameState.setFlag('tutorialCompleted', true);
      T.Input.blocked.clear();
      for (const f of ALL) this._pulse[f] = performance.now();
      if (skipped) T.toast('Đã bỏ qua hướng dẫn — mở khoá toàn bộ nút chức năng.', 2600);
      else T.StoryEngine.announce('Hoàn thành hướng dẫn — Làng Goblin mở khoá toàn bộ chức năng!', { title: 'Đại Hiền Giả', icon: '✦', sub: 'Nhật Ký Cốt Truyện · Thức Tỉnh · Cổng Thám Hiểm đã sẵn sàng.', dur: 3 });
      T.SaveManager && T.SaveManager.save && T.SaveManager.save();
    },
    /** Sự kiện từ game (veldoraAbsorbed, talk:<id>, …). */
    event(name, arg) {
      if (!this.active) return;
      const s = this.state();
      if (name === 'veldoraAbsorbed' && s.step <= 4) this._go(5, 'pick');
      if (name === 'talk' && arg === 'rigurd' && s.step === 6 && T.GameState.data.storyFlags.arrivedGoblinVillage) this.complete(false);
    },

    // =====================================================================
    //  CẬP NHẬT — gọi đầu update() của DungeonRunScene / HubScene (cả khi bảng UI đang mở)
    // =====================================================================
    update(dt, sc) {
      const I = T.Input;
      if (!this.active) { if (I.blocked.size) I.blocked.clear(); return; }
      if (I.wasPressed('tut_skip')) { this.skip(); return; }
      const s = this.state();
      const G = T.GameState;
      const F = G.data.storyFlags;
      // vào cảnh mới
      if (this._scene !== sc || (sc.st && this._st !== sc.st)) { this._scene = sc; this._st = sc.st; this._enter(sc); }
      this._t += dt;
      this._fade = Math.max(0, this._fade - dt / 2.8);
      // khoá thao tác chưa mở
      I.blocked.clear();
      const ok = allowedFor(s.step, s.sub);
      for (const f of ALL) if (!ok.includes(f)) for (const a of ACTIONS[f]) I.blocked.add(a);
      const st = sc.st;
      this._target = null;
      if (!st) return;
      const p = st.player;
      const inCave0 = sceneOf(sc) === 'DUNGEON_RUN' && st.stageId === '1-0';

      switch (s.step) {
        case 1: {
          if (!inCave0) break;
          if (!this._voiced1 && this._t > 0.4) { this._voiced1 = true; if (T.Voice) T.Voice.sage('notice_magic_sense'); }
          this._target = this._spot;
          if (this._spot && Math.hypot(p.x - this._spot.x, p.y - this._spot.y) < 20 && !T.DialogueBox.active) {
            st.effects.sparkle(this._spot.x, this._spot.y - 6, '#7DD3FC', 22, 20);
            this._go(2);
          }
          break;
        }
        case 2: {
          if (!inCave0) break;
          const c = this._counts(sc);
          if (c.herb >= 3 && c.ore >= 2) {
            G.addItem('healing_potion', 3);
            T.StoryEngine.announce('Chế tạo thành công Thuốc Hồi Phục ×3', { title: 'Đại Hiền Giả', icon: '✦', sub: 'Phân tích Hipokute + Đá Ma Thạch hoàn tất. Nút Bình máu đã sẵn sàng.', dur: 2.6 });
            if (T.Voice) setTimeout(() => T.Voice.sage('notice_craft'), 300);
            this._go(3, 'atk');
          } else this._target = this._nearestProp(st, p);
          break;
        }
        case 3: {
          if (!inCave0) break;
          if (s.sub === 'atk') {
            if (!st._tutMobs) this._spawnTrainees(sc);
            const mobs = st._tutMobs || [];
            if (mobs.some((m) => m.dead || m.devoured)) { this._go(3, 'dash'); break; }
            const m = mobs.find((x) => !x.dead);
            this._target = m ? { x: m.x, y: m.y - 6 } : null;
          } else {
            // vòng cảnh báo đỏ dưới chân Rimuru — lướt (Dash) ra ngoài trước khi nổ
            if (!this._circle && this._t > 0.8 && !T.DialogueBox.active) {
              const tg = { shape: 'circle', x: p.x, y: p.y - 2, r: 30, dmg: 2, dur: 1.6, tutorial: true, spawnAt: performance.now() };
              tg.onFire = () => {
                const dashed = !!(st.ctrl && st.ctrl.lastDashAt >= tg.spawnAt);
                const pl = st.player;
                const outside = Math.hypot(pl.x - tg.x, pl.y - 2 - tg.y) > tg.r + 4;
                if (outside && dashed) {
                  st.effects.text(pl.x, pl.y - 34, 'NÉ HOÀN HẢO!', '#7DD3FC', true);
                  this._go(4);
                } else {
                  st.effects.text(pl.x, pl.y - 34, outside ? 'Hãy dùng Dash!' : 'Thử lại!', '#FDE68A', true);
                  this._circle = null; this._t = 0.2;
                }
              };
              T.EnemyAI.telegraph(sc, tg);
              this._circle = tg;
            }
            if (this._circle) this._target = { x: this._circle.x, y: this._circle.y, r: this._circle.r, red: true };
          }
          break;
        }
        case 4: {
          if (!inCave0) break;
          if (F.veldoraAbsorbed) { this._go(5, 'pick'); break; }
          if (st.veldora) this._target = { x: st.veldora.x, y: st.veldora.y - 24, dots: true };
          break;
        }
        case 5: {
          const has = () => G.bagGear().some((g) => g.base === 'sage_pendant') || this._equipped();
          if (s.sub === 'pick') {
            if (has()) { this._go(5, 'open'); break; }
            const k = st.effects.pickups.find((x) => x.type === 'gear' && !x.collected && x.gear && x.gear.base === 'sage_pendant');
            if (k) this._target = { x: k.x, y: k.y - 4 };
            else if (!has()) { G.addGear(T.Gear.create('sage_pendant', { rarity: 'special' })); } // rơi mất → đưa thẳng vào Túi
          } else if (s.sub === 'open') {
            G.data.ui.newEquip = true; // chấm đỏ nhấp nháy trên nút Túi đồ
            if (this._bagOpen()) this._go(5, this._equipped() ? 'close' : 'equip');
          } else if (s.sub === 'equip') {
            if (this._equipped()) this._go(5, 'close');
            else if (!this._bagOpen()) s.sub = 'open';
          } else if (s.sub === 'close') {
            if (!T.UI.panel) this._go(6);
          }
          break;
        }
        case 6: {
          if (sceneOf(sc) === 'VILLAGE_HUB') {
            if (F.arrivedGoblinVillage) {
              const rig = st.actors.find((a) => a.refId === 'rigurd');
              if (!rig) { this.complete(false); break; }
              this._target = { x: rig.x, y: rig.y - 10 };
            } else {
              const z = st.zones.find((q) => q.action === 'stage_select');
              if (z) this._target = { x: z.door[0] * TILE, y: z.door[1] * TILE - 6 };
            }
          } else if (st.portal && st.portalKnown !== false) {
            this._target = { x: st.portal.x, y: st.portal.y - 6 };
          }
          break;
        }
        default: break;
      }
    },

    _enter(sc) {
      const s = this.state();
      const st = sc.st;
      if (!st) return;
      const F = T.GameState.data.storyFlags;
      const inCave0 = sceneOf(sc) === 'DUNGEON_RUN' && st.stageId === '1-0';
      if (inCave0) {
        if (F.veldoraAbsorbed && s.step < 5) this._go(5, 'pick');
        else if (F.veldoraMet && s.step < 4) this._go(4);
        if (s.step >= 3) { const pr = sc._prog(); pr.herbs = Math.max(pr.herbs || 0, 3); pr.ore = Math.max(pr.ore || 0, 2); } // vào lại hang: giữ cổng Veldora mở
        if (s.step === 1) this._spot = this._findSpot(st);
      } else if (s.step < 6) {
        // ra ngoài hang (vd thua rồi về Làng, hay nhảy ải khác): bước 1–5 chỉ dạy trong 1-0
        if (sceneOf(sc) === 'VILLAGE_HUB' && !F.stage_1_0) { /* vẫn chờ quay lại 1-0 */ } else this._go(6);
      }
      this._voiced1 = s.step !== 1;
    },
    _findSpot(st) {
      const p = st.player;
      const v = st.veldora;
      for (const [dx, dy] of [[-64, 8], [64, 8], [0, 52], [-48, 40], [48, 40], [0, -48]]) {
        const x = p.x + dx, y = p.y + dy;
        if (st.map.isSolidPx(x, y) || st.map.isSolidPx(x, y - 6)) continue;
        if (v && Math.hypot(v.x - x, v.y - y) < 60) continue;
        return { x, y };
      }
      return { x: p.x, y: p.y + 40 };
    },
    _counts(sc) {
      const pr = sc._prog();
      return { herb: Math.min(3, pr.herbs || 0), ore: Math.min(2, pr.ore || 0) };
    },
    _nearestProp(st, p) {
      const c = this._counts(this._scene);
      let best = null, bd = Infinity;
      for (const pr of st.map.props) {
        if (pr.devoured || pr.broken || pr.harvested) continue;
        const herb = /hipokute/.test(pr.id), ore = /magisteel_(cyan|purple)$/.test(pr.id);
        if (!(herb && c.herb < 3) && !(ore && c.ore < 2)) continue;
        const d = Math.hypot(pr.x - p.x, pr.y - p.y);
        if (d < bd) { bd = d; best = { x: pr.x, y: pr.y - 6 }; }
      }
      return best;
    },
    _spawnTrainees(sc) {
      const st = sc.st, p = st.player;
      st._tutMobs = [];
      for (const [dx, dy] of [[56, -6], [-56, 10], [40, 40], [-40, -30]]) {
        if (st._tutMobs.length >= 2) break;
        const x = p.x + dx, y = p.y + dy;
        if (st.map.isSolidPx(x, y) || st.map.isSolidPx(x, y - 8)) continue;
        const a = sc._spawnMonster('black_spider', Math.floor(x / TILE), Math.floor(y / TILE), null, false);
        if (!a) continue;
        a.hp = a.maxHp = 18; a.atk = 2; a.tutorial = true; a.name = 'Nhện Thử Nghiệm';
        st.effects.puff(a.x, a.y, '#5a3a7a', 10);
        st._tutMobs.push(a);
      }
    },
    _bagOpen() { return !!(T.UI.panel && T.Panels.BagPanel && T.UI.panel instanceof T.Panels.BagPanel); },
    _equipped() {
      const G = T.GameState;
      const uid = G.data.equipment.necklace;
      const g = uid && G.getGear(uid);
      return !!(g && g.base === 'sage_pendant');
    },

    // =====================================================================
    //  VẼ
    // =====================================================================
    _text() {
      const s = this.state();
      const sc = this._scene, st = sc && sc.st;
      switch (s.step) {
        case 1: return ['Thức Tỉnh & Di Chuyển', 'Dùng cần điều khiển (WASD) để di chuyển tới vùng sáng'];
        case 2: { const c = sc ? this._counts(sc) : { herb: 0, ore: 0 }; return ['Hấp Thụ Thảo Dược', `Lại gần & bấm THÔN PHỆ: Hipokute ${c.herb}/3 · Đá Ma Thạch ${c.ore}/2`]; }
        case 3: return s.sub === 'dash' ? ['Slime Dash', 'Bấm DASH (Space) để lướt ra khỏi vòng cảnh báo đỏ'] : ['Tập Chiến Đấu', 'Bấm nút ĐÁNH (J) để hạ 1 Nhện Thử Nghiệm'];
        case 4: return T.GameState.data.storyFlags.veldoraMet ? ['Bạo Phong Long Veldora', 'Bấm THÔN PHỆ để đưa Veldora vào Dạ Dày'] : ['Bạo Phong Long Veldora', 'Theo chấm sáng tới Kết Giới Vô Hạn và tiếp cận Veldora'];
        case 5: return {
          pick: ['Trang Bị Đầu Tiên', 'Nhặt Dây Chuyền Hiền Giả vừa rơi (bấm [!])'],
          open: ['Trang Bị Đầu Tiên', 'Mở TÚI ĐỒ (nút có chấm đỏ góc trên phải)'],
          equip: ['Trang Bị Đầu Tiên', 'Chọn Dây Chuyền Hiền Giả (MỚI) rồi bấm MẶC'],
          close: ['Trang Bị Đầu Tiên', 'Đã mặc! Đóng Túi đồ (Esc hoặc nút ✕)'],
        }[s.sub] || ['Trang Bị Đầu Tiên', 'Mở Túi đồ và mặc món mới'];
        case 6: {
          const F = T.GameState.data.storyFlags;
          if (F.arrivedGoblinVillage) return ['Mở Làng Goblin', 'Tới nói chuyện với Trưởng làng Rigurd'];
          if (sc && sceneOf(sc) === 'VILLAGE_HUB') return ['Mở Làng Goblin', 'Vào Cổng Thám Hiểm (phía Đông) để đi tiếp ải kế'];
          const id = st && st.stageId;
          const n = { '1-0': 0, '1-1': 1, '1-2': 2, '1-3': 3 }[id];
          return ['Mở Làng Goblin', n !== undefined ? `Ra khỏi hang: vượt ải 1-1 → 1-3 (${n}/3) rồi gặp Rigurd` : 'Ra khỏi hang và gặp Trưởng làng Rigurd'];
        }
        default: return null;
      }
    },

    /** Lớp thế giới (trước HUD): màn tối khi tỉnh dậy, vòng sáng mục tiêu, chấm sáng / mũi tên chỉ hướng. */
    renderWorld(ctx, sc) {
      if (!this.active || !sc.st) return;
      const st = sc.st, cam = st.camera, p = st.player;
      const now = performance.now() / 1000;
      const tg = this._target;
      if (tg && !(tg.screen)) {
        const sp = cam.toScreen(tg.x, tg.y), pp = cam.toScreen(p.x, p.y - 8);
        const W = T.Config.VIEW_W, H = T.Config.VIEW_H;
        const on = sp.x > 20 && sp.x < W - 20 && sp.y > 20 && sp.y < H - 20;
        ctx.save();
        if (tg.dots) { // đường chấm sáng
          const d = Math.hypot(sp.x - pp.x, sp.y - pp.y), n = Math.floor(d / 16);
          for (let i = 1; i < n; i++) {
            const k = i / n, w = 0.5 + 0.5 * Math.sin(now * 6 - i * 0.6);
            ctx.globalAlpha = 0.35 + 0.55 * w;
            ctx.fillStyle = '#7DD3FC';
            ctx.beginPath(); ctx.arc(pp.x + (sp.x - pp.x) * k, pp.y + (sp.y - pp.y) * k, 2 + w * 1.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        if (on) {
          const r = tg.r ? tg.r * T.Config.WORLD_SCALE : 26;
          const pulse = 0.5 + 0.5 * Math.sin(now * 5);
          ctx.strokeStyle = tg.red ? `rgba(251,113,133,${0.5 + pulse * 0.4})` : `rgba(125,211,252,${0.45 + pulse * 0.45})`;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = tg.red ? '#FB7185' : '#38BDF8'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 6, r + pulse * 4, (r + pulse * 4) * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
          if (!tg.red) { // mũi tên nhỏ nhún trên đầu mục tiêu
            const by = sp.y - 34 - Math.abs(Math.sin(now * 4)) * 6;
            ctx.fillStyle = '#FDE68A'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.shadowBlur = 8; ctx.shadowColor = '#FBBF24';
            ctx.beginPath(); ctx.moveTo(sp.x - 8, by - 8); ctx.lineTo(sp.x + 8, by - 8); ctx.lineTo(sp.x, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
          }
        }
        if (!on || Math.hypot(sp.x - pp.x, sp.y - pp.y) > 120) { // mũi tên quanh Rimuru chỉ hướng mục tiêu
          const a = Math.atan2(sp.y - pp.y, sp.x - pp.x);
          ctx.translate(pp.x + Math.cos(a) * 46, pp.y + Math.sin(a) * 34);
          ctx.rotate(a);
          ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now * 6);
          ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 10;
          ctx.fillStyle = '#7DD3FC'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      // vùng sáng Bước 1 (luôn vẽ dù xa)
      if (this.state().step === 1 && this._spot) {
        const sp = cam.toScreen(this._spot.x, this._spot.y);
        const g = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, 40);
        g.addColorStop(0, `rgba(186,230,253,${0.55 + 0.2 * Math.sin(now * 3)})`); g.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 40, 22, 0, 0, Math.PI * 2); ctx.fill();
      }
      // màn tối dần sáng (Cảm Thụ Ma Lực kích hoạt)
      if (this._fade > 0) {
        ctx.fillStyle = `rgba(2,4,10,${Math.min(1, this._fade)})`;
        ctx.fillRect(0, 0, T.Config.VIEW_W, T.Config.VIEW_H);
      }
    },

    /** Thẻ mục tiêu (trên cùng, cả khi Túi đồ đang mở) + nút [Bỏ qua hướng dẫn]. */
    render(ctx, sc) {
      this._skipR = null;
      if (!this.active) return;
      const tx = this._text();
      if (!tx) return;
      const s = this.state();
      const [title, body] = tx;
      if (T.UI.panel) return this._renderCompact(ctx, s, title, body);
      ctx.save();
      ctx.font = `bold 13px ${FONT}`;
      const head = `[Bước ${Math.min(s.step, TOTAL)}/${TOTAL}] ${title}`;
      // nằm giữa bảng tên (trái, tới x≈322) và minimap (phải, từ x≈738) — không đè HUD
      const w = Math.min(410, Math.max(ctx.measureText(head).width + 150, (ctx.font = `13px ${FONT}`, ctx.measureText(body).width) + 44));
      const h = 46;
      const x = Math.round(322 + (416 - w) / 2), y = 4;
      const c = 8;
      const path = (px, py, pw, ph, cc) => { ctx.beginPath(); ctx.moveTo(px + cc, py); ctx.lineTo(px + pw - cc, py); ctx.lineTo(px + pw, py + cc); ctx.lineTo(px + pw, py + ph - cc); ctx.lineTo(px + pw - cc, py + ph); ctx.lineTo(px + cc, py + ph); ctx.lineTo(px, py + ph - cc); ctx.lineTo(px, py + cc); ctx.closePath(); };
      ctx.shadowColor = 'rgba(56,189,248,0.45)'; ctx.shadowBlur = 14;
      path(x, y, w, h, c);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(15,30,54,0.95)'); g.addColorStop(1, 'rgba(8,16,30,0.95)');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      path(x + 0.5, y + 0.5, w - 1, h - 1, c); ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1; ctx.stroke();
      // thanh tiến độ 6 bước
      for (let i = 0; i < TOTAL; i++) {
        ctx.fillStyle = i < s.step - 1 ? '#2DD4BF' : i === s.step - 1 ? '#FBBF24' : 'rgba(56,189,248,0.25)';
        ctx.fillRect(x + 14 + i * 14, y + h - 6, 11, 3);
      }
      T.HudIcons.draw(ctx, s.step === 2 || (s.step === 4 && T.GameState.data.storyFlags.veldoraMet) ? 'vortex' : s.step === 3 ? (s.sub === 'dash' ? 'dash' : 'sword') : s.step === 5 ? 'bag' : s.step === 6 ? 'star' : 'eye', x + 20, y + 21, 22, { tint: '#22D3EE' });
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = `bold 12px ${FONT}`;
      ctx.fillStyle = '#FBBF24';
      ctx.fillText(head, x + 38, y + 14);
      ctx.font = `13px ${FONT}`;
      if (ctx.measureText(body).width > w - 46) ctx.font = `12px ${FONT}`;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(body, x + 39, y + 32);
      ctx.fillStyle = '#F1F5F9'; ctx.fillText(body, x + 38, y + 31);
      // nút [Bỏ qua hướng dẫn] gọn ở góc trên-phải thẻ
      ctx.font = `bold 10px ${FONT}`;
      const sw = ctx.measureText('Bỏ qua hướng dẫn').width + 14;
      const r = { x: x + w - sw - 6, y: y + 5, w: sw, h: 16 };
      path(r.x, r.y, r.w, r.h, 3);
      ctx.fillStyle = T.Input.isDown('tut_skip') ? 'rgba(190,18,60,0.8)' : 'rgba(11,21,38,0.9)'; ctx.fill();
      ctx.strokeStyle = 'rgba(251,113,133,0.7)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#FDA4AF';
      ctx.fillText('Bỏ qua hướng dẫn', r.x + 7, r.y + 8.5);
      T.Input.addButton({ action: 'tut_skip', x: r.x, y: r.y, w: r.w, h: r.h });
      this._skipR = r;
      ctx.restore();
    },
  };

  /** Thẻ gọn khi đang mở bảng (Túi đồ…): đặt dưới cột tab trái, không đè nút chức năng của bảng. */
  Tutorial._renderCompact = function (ctx, s, title, body) {
    const x = 14, w = 144;
    ctx.save();
    ctx.font = `12px ${FONT}`;
    const words = body.split(' '), lines = [];
    let cur = '';
    for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > w - 18 && cur) { lines.push(cur); cur = wd; } else cur = t; }
    if (cur) lines.push(cur);
    const h = 40 + lines.length * 15 + 24;
    const y = T.Config.VIEW_H - h - 40;
    ctx.shadowColor = 'rgba(56,189,248,0.45)'; ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(8,16,30,0.95)'; ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = '#FBBF24'; ctx.fillRect(x, y, w, 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = '#FBBF24';
    ctx.fillText(`[Bước ${Math.min(s.step, TOTAL)}/${TOTAL}]`, x + 9, y + 13);
    ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#E0F2FE';
    ctx.fillText(title, x + 9, y + 28);
    ctx.font = `12px ${FONT}`; ctx.fillStyle = '#F1F5F9';
    lines.forEach((l, i) => ctx.fillText(l, x + 9, y + 46 + i * 15));
    const r = { x: x + 8, y: y + h - 22, w: w - 16, h: 16 };
    ctx.fillStyle = T.Input.isDown('tut_skip') ? 'rgba(190,18,60,0.8)' : 'rgba(11,21,38,0.9)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = 'rgba(251,113,133,0.7)'; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.font = `bold 10px ${FONT}`; ctx.fillStyle = '#FDA4AF'; ctx.textAlign = 'center';
    ctx.fillText('Bỏ qua hướng dẫn', r.x + r.w / 2, r.y + 8.5);
    T.Input.addButton({ action: 'tut_skip', x: r.x, y: r.y, w: r.w, h: r.h });
    ctx.restore();
  };

  T.Tutorial = Tutorial;
})();
