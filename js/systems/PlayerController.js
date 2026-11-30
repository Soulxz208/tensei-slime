/**
 * PlayerController.js — Điều khiển Rimuru trong phụ bản (song dạng)
 * ------------------------------------------------------------------
 * DẠNG SLIME (rimuru_slime)
 *   - Hitbox nhỏ hơn 40% (Actor.hitScale = 0.6), tốc chạy +25% (GameState.getStats),
 *     giảm 15% sát thương vật lý (CombatSystem.damagePlayer)
 *   - Đánh thường: quái ở gần → HÚC THÂN (lao tới); quái ở xa → BẮN GIỌT NƯỚC
 * DẠNG NGƯỜI (rimuru_human — mở khi xong Chương 2)
 *   - Vũ khí gắn động theo attack_right_hand_positions_1x (SpriteRenderer)
 *   - COMBO 3 ĐÒN: 1.0× → 1.15× → 1.7× (đòn cuối đẩy lùi mạnh + hitstop), vệt chém fx_slash_arc
 *   - Kỹ năng nguyên tố +30% (CombatSystem)
 * CHUNG
 *   - Slime Dash (Space / Shift / nút ⇢): i-frame 0.25s, hồi 1.8s, vfx_slime_dash
 *   - Auto-aim nhẹ: tự xoay về quái gần nhất khi bấm đánh / tung kỹ năng
 *   - Chuột: click vào map = đánh về hướng con trỏ
 *   - fx_footstep_dust mỗi nhịp chạy
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  const DASH = { iframes: 0.25, cooldown: 1.8, dur: 0.18, speed: 300 };
  const COMBO = { mult: [1.0, 1.15, 1.7], reach: [26, 27, 32], arc: [1.9, 1.9, 2.6], window: 0.55 };

  class PlayerController {
    constructor(scene) {
      this.sc = scene;
      this.dashCd = 0;
      this.dashT = 0;
      this.dashDir = { x: 0, y: 1 };
      this.ghostT = 0;
      this.comboIdx = -1;
      this.comboTimer = 0;
      this.pending = null;
      this.footT = 0;
      this.lunge = null;
    }

    get st() { return this.sc.st; }
    get form() { return T.GameState.data.player.form; }

    dashCooldown() {
      return { left: this.dashCd, total: DASH.cooldown };
    }

    update(dt) {
      const st = this.st;
      const I = T.Input;
      const G = T.GameState;
      const p = st.player;
      const combat = st.combat;
      p.hitScale = this.form === 'slime' ? 0.6 : 1;
      this.dashCd = Math.max(0, this.dashCd - dt);
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0 && !p.anim.isPlayingAttack()) this.comboIdx = -1;
      if (combat.devour) { p.anim.update(0); return; }

      // ---------- Slime Dash ----------
      if (I.wasPressed('dash') && this.dashCd <= 0) this._startDash(I);
      if (this.dashT > 0) {
        this.dashT -= dt;
        const step = DASH.speed * dt;
        p.moveBy(this.dashDir.x * step, this.dashDir.y * step, st.map);
        this.ghostT -= dt;
        if (this.ghostT <= 0) {
          this.ghostT = 0.035;
          st.vfx.spawn('vfx_slime_dash', {
            x: p.x, y: p.y,
            ghost: { modelId: p.modelId, scale: Config.WORLD_SCALE, view: p.anim.view, flipX: p.anim.flipX, state: 'walk', frame: p.anim.frame },
          });
        }
        p.anim.play('walk');
        return;
      }

      // ---------- Lao tới (húc thân / bước combo) ----------
      if (this.lunge) {
        const l = this.lunge;
        const step = Math.min(l.left, l.speed * dt);
        p.moveBy(l.x * step, l.y * step, st.map);
        l.left -= step;
        if (l.left <= 0) this.lunge = null;
      }

      // ---------- Đánh ----------
      const busy = T.DialogueBox.active || !!T.UI.panel;
      let clickAim = null;
      if (I.mouse.clicked && !busy && I.lastPointerType === 'mouse' && !I.blocked.has('attack')) {
        const wx = st.camera.x + I.mouse.x / Config.WORLD_SCALE, wy = st.camera.y + I.mouse.y / Config.WORLD_SCALE;
        clickAim = { x: wx - p.x, y: wy - (p.y - 8) };
      }
      const want = I.wasPressed('attack') || I.isDown('attack') || !!clickAim;
      if (want && !p.anim.isPlayingAttack()) this.attack(clickAim);

      // ---------- Di chuyển ----------
      const attacking = p.anim.isPlayingAttack();
      const ax = I.axis();
      if (ax.x || ax.y) {
        if (!attacking) { p.aim = { x: ax.x, y: ax.y }; p.anim.face(ax.x, ax.y); }
        // Đang vung đòn: dạng Người đứng tấn (0.25), Slime vẫn trườn (0.6)
        const slow = attacking ? (this.form === 'slime' ? 0.6 : 0.25) : 1;
        const sp = p.speed * G.getStats().spd * slow;
        p.moveBy(ax.x * sp * dt, ax.y * sp * dt, st.map);
        if (!attacking) p.anim.play('walk');
        this.footT -= dt;
        if (this.footT <= 0) {
          this.footT = this.form === 'slime' ? 0.18 : 0.24;
          st.vfx.spawn('fx_footstep_dust', { x: p.x + (Math.random() - 0.5) * 4, y: p.y - 1, dirX: ax.x });
          if (T.AudioHooks) T.AudioHooks.step(st, p.x, p.y, this.form === 'slime'); // Bước 9: cỏ / đá / nhún nước
        }
      } else if (!attacking) p.anim.play('idle');
    }

    _startDash(I) {
      const st = this.st;
      const p = st.player;
      const ax = I.axis();
      let dx = ax.x, dy = ax.y;
      if (!dx && !dy) { dx = p.aim.x; dy = p.aim.y; }
      const d = Math.hypot(dx, dy) || 1;
      this.dashDir = { x: dx / d, y: dy / d };
      this.dashT = DASH.dur;
      if (T.Audio) T.Audio.sfx('slime_dash'); // Bước 9
      this.lastDashAt = performance.now(); // Bước 11: TutorialDirector kiểm tra đã Dash
      this.dashCd = DASH.cooldown;
      this.ghostT = 0;
      st.combat.iframes = Math.max(st.combat.iframes, DASH.iframes);
      st.combat.dashPrimed = true; // Sát Thủ Ảnh Điệp
      p.anim.face(this.dashDir.x, this.dashDir.y);
      st.effects.puff(p.x, p.y, '#bfeaff', 8);
    }

    /** Bấm đánh: auto-aim → combo (Người) / húc thân hoặc giọt nước (Slime). */
    attack(clickAim) {
      const st = this.st;
      const p = st.player;
      let tg = null;
      if (clickAim) {
        const d = Math.hypot(clickAim.x, clickAim.y) || 1;
        p.aim = { x: clickAim.x / d, y: clickAim.y / d };
        p.anim.face(p.aim.x, p.aim.y);
        tg = st.combat.nearestMonster(p.x + p.aim.x * 40, p.y + p.aim.y * 40, 60);
      } else {
        tg = st.combat.autoAim(150);
      }
      const G = T.GameState;
      const atk = G.getStats().atk;
      if (this.form === 'human') {
        this.comboIdx = this.comboTimer > 0 ? (this.comboIdx + 1) % 3 : 0;
        this.comboTimer = COMBO.window + 0.5;
        this.pending = { type: 'combo', idx: this.comboIdx };
        this.lunge = { x: p.aim.x, y: p.aim.y, left: this.comboIdx === 2 ? 10 : 5, speed: 160 };
        p.anim.attack();
        return;
      }
      // Slime
      const far = tg && Math.hypot(tg.x - p.x, tg.y - p.y) > 34;
      p.anim.attack();
      if (far || (!tg && clickAim)) {
        // Giọt nước (đánh thường tầm xa, không tốn MP)
        if (T.Audio) T.Audio.sfx('skill_water', { vol: 0.45, gap: 0.1 });
        st.combat.spawnProjectile({
          x: p.x + p.aim.x * 6, y: p.y - 8 + p.aim.y * 4,
          vx: p.aim.x * 210, vy: p.aim.y * 210, life: 0.55,
          dmg: Math.max(1, Math.round(atk * 0.75)), pierce: 1, knock: 70,
          B: { radius: 5, color: '#7fd8ff', core: '#e8faff' },
        });
        this.pending = null;
      } else {
        // Húc thân
        this.pending = { type: 'slam' };
        this.lunge = { x: p.aim.x, y: p.aim.y, left: 14, speed: 200 };
      }
    }

    /** Gắn vào player.anim.onAttackFrame — khung "chạm". */
    onAttackFrame(frame) {
      const st = this.st;
      if (!st || !this.pending) return;
      const p = st.player;
      const info = p.anim.info();
      if (frame !== Math.floor(info.frameCount / 2)) return;
      const pend = this.pending;
      this.pending = null;
      const atk = T.GameState.getStats().atk;
      const ang = Math.atan2(p.aim.y, p.aim.x);
      const cx = p.x, cy = p.y - 8;

      if (pend.type === 'combo') {
        const i = pend.idx;
        const w = p.weaponSprite && T.AssetRegistry.getWeapon(p.weaponSprite);
        // Bước 8.5: vệt chém HD Anime (slash_rimuru / theo vũ khí · nhánh Thức Tỉnh); chưa nạp xong → vệt thủ tục cũ
        const HD = T.HDVFX;
        const hd = HD && HD.spawn(st.vfx, HD.playerSlashId(), {
          x: cx + p.aim.x * 12, y: cy + p.aim.y * 8, ang, mirror: i === 1,
          size: i === 2 ? HD.SIZE.slashBig : i === 1 ? HD.SIZE.slash : HD.SIZE.slashSmall,
        });
        if (T.Audio) { T.Audio.sfx(i === 2 ? 'attack_heavy' : 'attack_slash'); T.Voice.attack('rimuru'); } // Bước 9
        if (!hd) st.vfx.spawn('fx_slash_arc', {
          x: cx + p.aim.x * 6, y: cy + p.aim.y * 4, ang, r: 18 + i * 4, span: COMBO.arc[i],
          flip: i === 1, color: (w && w.slashColor) || '#9fe8ff', width: i === 2 ? 7 : 5, dur: i === 2 ? 0.26 : 0.2,
        });
        const reach = COMBO.reach[i];
        for (const a of st.combat._monsters()) {
          const dx = a.x - cx, dy = a.y - 6 - cy;
          const d = Math.hypot(dx, dy);
          if (d > reach + (a.fitSize || a.size[0]) * 0.3) continue;
          let da = Math.atan2(dy, dx) - ang;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          if (d > 10 && Math.abs(da) > COMBO.arc[i] / 2 + 0.2) continue;
          st.combat.meleeHit(a, Math.round(atk * COMBO.mult[i] * (0.9 + Math.random() * 0.2)), { knock: i === 2 ? 280 : 120, big: i === 2 });
        }
        if (i === 2) { st.combat.hitstop = Math.max(st.combat.hitstop, 0.06); st.combat.shake(3, 0.12); }
        this._hitPropsArc(cx, cy, ang, reach, COMBO.arc[i]);
      } else if (pend.type === 'slam') {
        const fx = cx + p.aim.x * 8, fy = cy + p.aim.y * 6;
        if (T.Audio) T.Audio.sfx('attack_heavy', { vol: 0.6, pitch: 1.3 });
        st.vfx.spawn('fx_footstep_dust', { x: fx, y: p.y, dirX: -p.aim.x });
        for (const a of st.combat._monsters()) {
          if (Math.hypot(a.x - fx, a.y - 6 - fy) > 16 + (a.fitSize || a.size[0]) * 0.3) continue;
          st.combat.meleeHit(a, Math.round(atk * (0.9 + Math.random() * 0.2)), { knock: 200 });
        }
        this._hitPropsArc(cx, cy, ang, 20, 2.4);
      }
    }

    _hitPropsArc(cx, cy, ang, reach, arc) {
      const st = this.st;
      for (const pr of st.map.props) {
        if (!pr.def.destructible || pr.broken) continue;
        const dx = pr.x - cx, dy = pr.y - 6 - cy;
        if (Math.hypot(dx, dy) > reach + 8) continue;
        let da = Math.atan2(dy, dx) - ang;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > arc / 2 + 0.4) continue;
        pr.hp -= 1;
        pr.flash = 1;
        if (pr.hp <= 0) this.sc._breakProp(pr);
      }
    }
  }

  PlayerController.DASH = DASH;
  T.PlayerController = PlayerController;
})();
