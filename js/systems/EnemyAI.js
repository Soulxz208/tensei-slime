/**
 * EnemyAI.js — AI quái thường & Boss + đạn địch + vùng cảnh báo (Telegraph AoE)
 * ----------------------------------------------------------------------------
 * monsters.json → "ai":
 *   melee   — CẬN CHIẾN LAO TỚI: áp sát, gồng 0.25s (dấu ! đỏ) rồi cắn/chém
 *   ranged  — TẦM XA: giữ khoảng cách 60–110px, gồng 0.45s rồi bắn đạn (né được bằng Dash)
 *   charger — ĐỘT KÍCH: vạch đỏ cảnh báo 0.6s theo hướng người chơi → lao thẳng, rồi hở 0.5s
 *   boss    — vừa áp sát cận chiến, vừa xoay vòng chiêu có VÙNG ĐỎ TRÊN SÀN hiện 0.8s trước khi nổ:
 *             slam (vòng tròn dưới chân người chơi) · triple (3 vòng) · charge (dải lao) · nova (vòng quanh Boss)
 *             Dưới 50% HP: ra chiêu nhanh hơn.
 *             (Bước 6) Chiêu theo dữ liệu: monsters.json → patterns / patternNames / phase2
 *             thêm: quake (Đập Đất quanh Boss) · fire_ring (Vành Lửa hình khuyên)
 *             phase2: { at, patterns, clones: { monster, count }, announce, speed } — vd Ifrit
 *   clone   — Phân Thân: lượn quanh mục tiêu, liên tục gọi vòng lửa dưới chân
 * Mục tiêu: a.aiTarget (đồng minh cần bảo vệ, vd Shizue) hoặc người chơi. Sát thương lên
 * đồng minh đi qua scene.damageAlly(); lên người chơi qua CombatSystem.damagePlayer().
 * Toàn bộ quái dùng Actor.ai = 'ext' → Actor không tự xử lý AI nữa.
 * Dữ liệu sống trong scene.st: telegraphs[], eproj[]
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TELEGRAPH_TIME = 0.8;

  const AI_ALIAS = { wander_chase: 'melee', chase: 'melee', boss_pattern: 'boss' };

  function playerRadius(p) { return 7 * (p.hitScale || 1); }
  function scaleOf(a) { return a.fitSize ? a.fitSize / a.size[1] : 1; }
  function reachOf(a) { return 14 + a.size[0] * 0.28 * scaleOf(a); }

  const EnemyAI = {
    TELEGRAPH_TIME,

    setup(a, m, sc) {
      a.ai = 'ext';
      a.aiType = AI_ALIAS[m.ai] || m.ai || 'melee';
      if (a.boss) a.aiType = 'boss';
      a.mdef = m;
      a.brain = { state: 'move', t: 0, cd: 0.6 + Math.random() * 0.8, pattern: 0, patternCd: 1.6, strafe: Math.random() < 0.5 ? 1 : -1 };
      a.anim.onAttackFrame = (f) => {
        if (a.dead || a.devoured || !a.brain.melee) return;
        if (f !== Math.floor(a.anim.info().frameCount / 2)) return;
        a.brain.melee = false;
        const p = a._tgt || sc.st.player;
        if (m.vfxChar && T.HDVFX) T.HDVFX.slashFrom(sc.st, a, p.x, p.y - 6, { size: T.HDVFX.SIZE.slashBig }); // Bước 8.5: đòn thường Boss
        if (Math.hypot(p.x - a.x, p.y - a.y) <= reachOf(a) + 6 + playerRadius(p)) this.hurt(sc, p, a.atk || m.stats.atk, a);
      };
    },

    /** Mục tiêu hiện tại: đồng minh được chỉ định (còn sống) hoặc người chơi. */
    _target(a, sc) {
      // Bước 7: Phân Thân — mọi kẻ địch trong tầm 280px bị thu hút bởi phân thân
      const dc = sc.st.decoy;
      if (dc && !dc.dead && Math.hypot(dc.x - a.x, dc.y - a.y) < 280) return dc;
      const t = a.aiTarget;
      return t && !t.dead && t.hp > 0 ? t : sc.st.player;
    },
    /** Gây sát thương cho mục tiêu (người chơi hoặc đồng minh). */
    hurt(sc, tgt, dmg, from, opts) {
      if (!sc.st) return false;
      if (tgt.kind === 'decoy') {
        tgt.flash = 1;
        sc.st.effects.text(tgt.x, tgt.y - 30, 'Đòn trượt!', '#9fd0ff');
        return true;
      }
      if (tgt === sc.st.player) return sc.st.combat.damagePlayer(Math.round(dmg), from, opts);
      if (sc.damageAlly) return sc.damageAlly(tgt, Math.round(dmg), from);
      return false;
    },

    // ------------------------------------------------------------------
    update(a, dt, sc) {
      const st = sc.st;
      if (!st || a.dead || a.devoured || a.ai !== 'ext') return;
      const p = this._target(a, sc);
      a._tgt = p;
      const b = a.brain;
      b.t += dt;
      b.cd -= dt;
      const S = a.status || {};
      if (S.stun > 0) { a.anim.play('idle'); b.state = b.state === 'dash' ? 'recover' : b.state; return; }
      if (a.knock) {
        a.moveBy(a.knock.x * dt, a.knock.y * dt, st.map);
        a.knock.x *= 0.82; a.knock.y *= 0.82;
        if (Math.abs(a.knock.x) + Math.abs(a.knock.y) < 4) a.knock = null;
        if (b.state === 'windup') b.state = 'move'; // bị đánh trúng → ngắt gồng
        return;
      }
      if (a.anim.isPlayingAttack()) return;
      const spd = a.speed * (S.slow > 0 ? 0.5 : 1);
      const dx = p.x - a.x, dy = p.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      const move = (vx, vy, k = 1) => {
        a.anim.face(vx, vy);
        if (!a.moveBy(vx * spd * k * dt, vy * spd * k * dt, st.map)) a.moveBy(-vy * spd * k * dt * 0.7, vx * spd * k * dt * 0.7, st.map);
        a.anim.play('walk');
      };

      switch (a.aiType) {
        case 'ranged': return this._ranged(a, dt, sc, d, ux, uy, move);
        case 'charger': return this._charger(a, dt, sc, d, ux, uy, move);
        case 'boss': return this._boss(a, dt, sc, d, ux, uy, move);
        case 'clone': return this._clone(a, dt, sc, d, ux, uy, move);
        case 'orbit': return a.orbitOf ? this._orbit(a, dt, sc, d, ux, uy, move) : this._ranged(a, dt, sc, d, ux, uy, move);
        default: return this._melee(a, dt, sc, d, ux, uy, move);
      }
    },

    _meleeCore(a, d, ux, uy, move, k = 1) {
      const b = a.brain;
      if (b.state === 'windup') {
        a.anim.play('idle');
        if (b.t >= 0.25) { b.state = 'move'; b.melee = true; a.anim.attack(); b.cd = 1.1 + Math.random() * 0.5; }
        return true;
      }
      if (d <= reachOf(a)) {
        a.anim.face(ux, uy);
        if (b.cd <= 0) { b.state = 'windup'; b.t = 0; } else a.anim.play('idle');
        return true;
      }
      move(ux, uy, k);
      return false;
    },

    _melee(a, dt, sc, d, ux, uy, move) {
      this._meleeCore(a, d, ux, uy, move, 1.1);
    },

    _ranged(a, dt, sc, d, ux, uy, move) {
      const b = a.brain;
      if (b.state === 'windup') {
        a.anim.play('idle');
        a.anim.face(ux, uy);
        if (b.t >= 0.45) {
          b.state = 'move';
          a.anim.attack();
          const p = a._tgt || sc.st.player;
          const tx = p.x - a.x, ty = p.y - 6 - (a.y - 10);
          const L = Math.hypot(tx, ty) || 1;
          this.shoot(sc, a, a.x, a.y - 10, (tx / L) * 115, (ty / L) * 115, (a.atk || a.mdef.stats.atk) * 0.85, a.mdef.projectileColor || '#ff8a8a');
          b.cd = 1.8 + Math.random() * 0.8;
        }
        return;
      }
      if (b.cd <= 0 && d < 170) { b.state = 'windup'; b.t = 0; return; }
      if (d < 58) move(-ux, -uy, 0.9);
      else if (d > 112) move(ux, uy, 1);
      else move(-uy * b.strafe, ux * b.strafe, 0.55);
      if (Math.random() < 0.005) b.strafe *= -1;
    },

    _charger(a, dt, sc, d, ux, uy, move) {
      const b = a.brain;
      const st = sc.st;
      if (b.state === 'aim') {
        a.anim.play('idle');
        if (b.t >= 0.6) { b.state = 'dash'; b.t = 0; }
        return;
      }
      if (b.state === 'dash') {
        const step = 250 * dt;
        const moved = a.moveBy(b.dir.x * step, b.dir.y * step, st.map);
        a.anim.face(b.dir.x, b.dir.y);
        a.anim.play('walk');
        const p = a._tgt || st.player;
        if (!b.hitDone && Math.hypot(p.x - a.x, p.y - a.y) < 10 + playerRadius(p) + a.size[0] * 0.2) {
          if (this.hurt(sc, p, (a.atk || a.mdef.stats.atk) * 1.25, a)) b.hitDone = true;
        }
        if (Math.random() < 0.5) st.vfx.spawn('fx_footstep_dust', { x: a.x, y: a.y - 1, dirX: b.dir.x });
        if (!moved || b.t >= 0.5) { b.state = 'recover'; b.t = 0; }
        return;
      }
      if (b.state === 'recover') {
        a.anim.play('idle');
        if (b.t >= 0.5) { b.state = 'move'; b.cd = 2.0 + Math.random() * 0.8; }
        return;
      }
      if (b.cd <= 0 && d < 110 && d > 30) {
        b.state = 'aim';
        b.t = 0;
        b.hitDone = false;
        b.dir = { x: ux, y: uy };
        a.anim.face(ux, uy);
        this.telegraph(sc, { shape: 'line', x: a.x, y: a.y - 4, ang: Math.atan2(uy, ux), len: 125, w: 18, dur: 0.6, dmg: 0, owner: a, soft: true });
        return;
      }
      this._meleeCore(a, d, ux, uy, move, 1.15);
    },

    _boss(a, dt, sc, d, ux, uy, move) {
      const b = a.brain;
      const st = sc.st;
      const p = a._tgt || st.player;
      const m = a.mdef;
      const atk = a.atk || m.stats.atk;
      if (b.state === 'dash') {
        const step = 300 * dt;
        const moved = a.moveBy(b.dir.x * step, b.dir.y * step, st.map);
        a.anim.play('walk');
        if (!b.hitDone && Math.hypot(p.x - a.x, p.y - a.y) < 14 + playerRadius(p) + 10) {
          if (this.hurt(sc, p, atk * 1.4, a)) b.hitDone = true;
        }
        st.vfx.spawn('fx_footstep_dust', { x: a.x, y: a.y - 1, dirX: b.dir.x });
        if (!moved || b.t >= 0.55) { b.state = 'move'; b.t = 0; st.combat.shake(3, 0.15); }
        return;
      }
      if (b.state === 'cast') {
        a.anim.play('idle');
        if (b.t >= TELEGRAPH_TIME) { b.state = 'move'; a.anim.attack(); }
        return;
      }
      // Bước 7: khiên vệ tinh (Charybdis) — báo khi vỡ
      if (a.satellites && !b.shieldDown && !a.shielded()) {
        b.shieldDown = true;
        T.StoryEngine.announce(`${m.name}: Khiên phản phép đã vỡ!`, { title: 'Cơ Hội', icon: '💥', sub: 'Kỹ năng giờ gây sát thương bình thường.', dur: 2.2 });
        st.vfx.spawn('fx_burst', { x: a.x, y: a.y - 20, r: 60, color: '#7ab0ff' });
        st.combat.shake(5, 0.3);
      }
      // Giai đoạn 2 (vd Ifrit ≤ 50%: Phân Thân Hỏa Ngục)
      const ph2 = m.phase2;
      if (ph2 && !b.phase2 && a.hp / a.maxHp <= (ph2.at || 0.5)) {
        b.phase2 = true;
        b.patternCd = 0.6;
        if (ph2.announce) T.StoryEngine.announce(`${m.name}: ${ph2.announce}`, { title: 'Cảnh Báo', icon: '🔥', dur: 2.2 });
        st.vfx.spawn('fx_burst', { x: a.x, y: a.y - 10, r: 70, color: m.projectileColor || '#ff6a2a' });
        st.combat.shake(5, 0.4);
        const cl = ph2.clones;
        if (cl && sc._spawnMonster) {
          for (let i = 0; i < (cl.count || 2); i++) {
            const ang = (i / (cl.count || 2)) * Math.PI * 2;
            sc._spawnMonster(cl.monster, Math.floor((a.x + Math.cos(ang) * 50) / 16), Math.floor((a.y + Math.sin(ang) * 36) / 16), a.room, false);
          }
        }
      }
      b.patternCd -= dt;
      const enraged = a.hp / a.maxHp < 0.5;
      const pats = (b.phase2 && ph2 && ph2.patterns) || m.patterns || ['slam', 'charge', 'triple', 'nova'];
      if (b.patternCd <= 0) {
        b.patternCd = (enraged ? 1.9 : 2.8) / ((b.phase2 && ph2 && ph2.speed) || 1);
        const pat = pats[b.pattern++ % pats.length];
        b.state = 'cast';
        b.t = 0;
        const nm = (m.patternNames || {})[pat];
        if (nm) st.effects.text(a.x, a.y - (a.fitSize || a.size[1]) - 16, nm + '!', '#ff8a6a', true);
        if (pat === 'slam') {
          this.telegraph(sc, { shape: 'circle', x: p.x, y: p.y - 2, r: 40, dmg: atk * 1.5, owner: a });
        } else if (pat === 'triple') {
          const base = Math.random() * Math.PI * 2;
          this.telegraph(sc, { shape: 'circle', x: p.x, y: p.y - 2, r: 26, dmg: atk * 1.2, owner: a });
          for (let i = 0; i < 2; i++) {
            const ang = base + i * Math.PI;
            this.telegraph(sc, { shape: 'circle', x: p.x + Math.cos(ang) * 46, y: p.y + Math.sin(ang) * 30, r: 26, dmg: atk * 1.2, owner: a });
          }
        } else if (pat === 'nova') {
          this.telegraph(sc, { shape: 'circle', x: a.x, y: a.y - 4, r: 68, dmg: atk * 1.3, owner: a });
        } else if (pat === 'quake') {
          // Đập Đất: vòng lớn quanh Boss, sát thương nặng
          this.telegraph(sc, { shape: 'circle', x: a.x, y: a.y - 4, r: 62, dmg: atk * 1.7, owner: a, heavy: true });
        } else if (pat === 'fire_ring') {
          // Vòng Lửa: vành khuyên quanh Boss — đứng sát Boss hoặc ra thật xa để né
          this.telegraph(sc, { shape: 'ring', x: a.x, y: a.y - 4, r0: 30, r: 86, dmg: atk * 1.3, owner: a, fire: true });
        } else if (pat === 'feast') {
          // Bước 7 — Hút Xác (Geld): hút xác & lính gần đó để hồi máu
          this.telegraph(sc, { shape: 'circle', x: a.x, y: a.y - 4, r: 110, dmg: 0, owner: a, soft: true, feast: true, onFire: () => this._feast(a, sc) });
        } else if (pat === 'charge') {
          const dir = { x: ux, y: uy };
          this.telegraph(sc, {
            shape: 'line', x: a.x, y: a.y - 4, ang: Math.atan2(uy, ux), len: 165, w: 26, dmg: 0, owner: a, soft: true,
            onFire: () => { b.state = 'dash'; b.t = 0; b.dir = dir; b.hitDone = false; },
          });
        }
        for (const tg of st.telegraphs) if (tg.owner === a && !tg.pat) tg.pat = pat; // Bước 8.5: gắn chiêu → HD VFX lúc nổ
        if (enraged && pat !== 'charge') st.combat.shake(2, 0.2);
        return;
      }
      this._meleeCore(a, d, ux, uy, move, 0.8);
    },

    /** Hút Xác: mỗi xác ≤110px hồi 4% HP (tối đa 6), mỗi lính còn sống ≤60px bị nuốt hồi 6%. */
    _feast(a, sc) {
      const st = sc.st;
      if (!st || a.dead) return;
      const R = 110;
      let heal = 0, n = 0;
      st.corpses = (st.corpses || []).filter((c) => {
        if (n >= 6 || Math.hypot(c.x - a.x, c.y - a.y) > R) return true;
        n++;
        heal += 0.04;
        st.effects.puff(c.x, c.y, '#8a3a2a', 8);
        st.vfx.spawn('vfx_predator', { x: c.x, y: c.y - 6, r: 10, dur: 0.4 });
        return false;
      });
      for (const m of st.actors) {
        if (m === a || m.kind !== 'monster' || m.dead || m.boss || Math.hypot(m.x - a.x, m.y - a.y) > 60) continue;
        m.dead = true; m.hidden = true;
        heal += 0.06;
        st.effects.puff(m.x, m.y, '#8a3a2a', 14);
      }
      if (heal <= 0) { st.effects.text(a.x, a.y - (a.fitSize || a.size[1]) - 10, 'Không có gì để ăn!', '#c8c8c8'); return; }
      const hp = Math.round(a.maxHp * heal);
      a.hp = Math.min(a.maxHp, a.hp + hp);
      st.effects.text(a.x, a.y - (a.fitSize || a.size[1]) - 10, `+${hp} Hút Xác`, '#7ae07a', true);
      st.vfx.spawn('vfx_predator', { x: a.x, y: a.y - 14, r: 30, dur: 0.6 });
    },

    /** Vệ tinh (Megalodon): bay vòng quanh chủ, định kỳ lao vào / bắn mục tiêu. */
    _orbit(a, dt, sc, d, ux, uy, move) {
      const b = a.brain;
      const o = a.orbitOf;
      if (o.dead) { a.orbitOf = null; return; }
      b.ang = (b.ang || 0) + dt * 0.9;
      const R = 64 + (o.fitSize || o.size[0]) * 0.3;
      const tx = o.x + Math.cos(b.ang) * R, ty = o.y + Math.sin(b.ang) * R * 0.7;
      const dx = tx - a.x, dy = ty - a.y, L = Math.hypot(dx, dy);
      if (L > 2) {
        const sp = Math.min(L, a.speed * 1.8 * dt);
        a.anim.face(dx, dy);
        a.x += (dx / L) * sp; a.y += (dy / L) * sp; // bay — bỏ qua va chạm
        a.anim.play('walk');
      }
      if (b.cd <= 0 && d < 200) {
        b.cd = 2.6 + Math.random();
        const p = a._tgt || sc.st.player;
        const tx2 = p.x - a.x, ty2 = p.y - 6 - (a.y - 10), L2 = Math.hypot(tx2, ty2) || 1;
        this.shoot(sc, a, a.x, a.y - 10, (tx2 / L2) * 110, (ty2 / L2) * 110, (a.atk || a.mdef.stats.atk) * 0.8, a.mdef.projectileColor || '#7ab0ff');
        a.anim.attack();
      }
    },

    /** Phân Thân Hỏa Ngục: lượn quanh mục tiêu, gọi vòng lửa dưới chân mỗi ~2.4s. */
    _clone(a, dt, sc, d, ux, uy, move) {
      const b = a.brain;
      const p = a._tgt || sc.st.player;
      if (b.state === 'cast') {
        a.anim.play('idle');
        if (b.t >= TELEGRAPH_TIME) { b.state = 'move'; a.anim.attack(); }
        return;
      }
      if (b.cd <= 0 && d < 180) {
        b.cd = 2.2 + Math.random() * 0.8;
        b.state = 'cast';
        b.t = 0;
        this.telegraph(sc, { shape: 'circle', x: p.x, y: p.y - 2, r: 24, dmg: (a.atk || a.mdef.stats.atk), owner: a, fire: true });
        return;
      }
      if (d < 70) move(-ux, -uy, 0.8);
      else if (d > 110) move(ux, uy, 1);
      else move(-uy * b.strafe, ux * b.strafe, 0.6);
    },

    /**
     * Bước 8.5: Boss có "vfxChar" (Benimaru, Geld, Gabiru, Milim, Veldora, Ranga, Ifrit→Shizue…):
     *   nova / quake / fire_ring → ult_<id> (có hướng: bắn về phía người chơi; không hướng: nổ tại tâm vòng)
     *   slam / triple            → slash_<id> tại mỗi vòng · charge → slash_<id> lúc lao tới
     */
    _hdPattern(sc, tg) {
      const st = sc.st, a = tg.owner, HD = T.HDVFX;
      const ch = a && HD.charOf(a);
      if (!ch) return;
      const p = st.player;
      if (tg.pat === 'nova' || tg.pat === 'quake' || tg.pat === 'fire_ring') {
        HD.ultAt(st, ch, a, p.x, p.y - 8, { pos: { x: tg.x, y: tg.y }, size: a.mdef && a.mdef.raid ? HD.SIZE.ultBig : HD.SIZE.ult });
      } else if (tg.pat === 'slam' || tg.pat === 'triple' || tg.pat === 'charge') {
        const at = tg.shape === 'line' ? { x: a.x, y: a.y } : { x: tg.x - Math.cos(Math.atan2(tg.y - a.y, tg.x - a.x)) * 10, y: tg.y };
        HD.slashFrom(st, { ...a, x: at.x, y: at.y + 8, kind: 'monster', mdef: a.mdef }, tg.shape === 'line' ? a.x + Math.cos(tg.ang) * 40 : tg.x + (tg.x - a.x) * 0.1, tg.shape === 'line' ? a.y + Math.sin(tg.ang) * 40 : tg.y, { size: HD.SIZE.slashBig });
      }
    },

    // ---------------- Telegraph & đạn ----------------
    telegraph(sc, o) {
      sc.st.telegraphs.push({ t: 0, dur: o.dur || TELEGRAPH_TIME, ...o });
    },
    shoot(sc, owner, x, y, vx, vy, dmg, color) {
      sc.st.eproj.push({ x, y, vx, vy, r: 4, dmg: Math.round(dmg), life: 2.4, t: 0, color, owner });
    },

    _inside(tg, p) {
      const pr = playerRadius(p);
      if (tg.shape === 'circle') return Math.hypot(p.x - tg.x, p.y - 2 - tg.y) <= tg.r + pr;
      if (tg.shape === 'ring') {
        const d = Math.hypot(p.x - tg.x, p.y - 2 - tg.y);
        return d >= tg.r0 - pr && d <= tg.r + pr;
      }
      const dx = p.x - tg.x, dy = p.y - 2 - tg.y;
      const cx = Math.cos(tg.ang), cy = Math.sin(tg.ang);
      const along = dx * cx + dy * cy;
      const perp = Math.abs(-dx * cy + dy * cx);
      return along >= -6 && along <= tg.len && perp <= tg.w / 2 + pr;
    },

    updateWorld(dt, sc) {
      const st = sc.st;
      if (!st) return;
      const p = st.player;
      for (const tg of st.telegraphs) {
        tg.t += dt;
        if (tg.owner && tg.owner.dead) { tg.done = true; continue; }
        if (tg.t >= tg.dur && !tg.done) {
          tg.done = true;
          if (tg.dmg > 0) {
            if (this._inside(tg, p)) st.combat.damagePlayer(Math.round(tg.dmg), tg.owner, { magic: true });
            for (const al of st.allies || []) if (!al.dead && this._inside(tg, al)) this.hurt(sc, al, tg.dmg, tg.owner);
            const fx = tg.shape !== 'line' ? { x: tg.x, y: tg.y, r: tg.r } : { x: tg.x + Math.cos(tg.ang) * tg.len, y: tg.y + Math.sin(tg.ang) * tg.len, r: 20 };
            const col = tg.fire ? '#ff8a2a' : '#ff4a3a';
            st.vfx.spawn('fx_burst', { ...fx, color: col });
            if (tg.shape === 'ring') st.vfx.spawn('fx_burst', { x: tg.x, y: tg.y, r: tg.r0, color: col });
            st.effects.debris(fx.x, fx.y + 4, tg.fire ? ['#ff8a2a', '#ffe08a', '#5a1a04'] : ['#ff6a4a', '#5a1a14', '#ffd0a0'], 12, 80);
            st.combat.shake(tg.heavy ? 5 : 3, tg.heavy ? 0.25 : 0.15);
          }
          if (tg.onFire) tg.onFire();
          if (tg.pat && T.HDVFX) this._hdPattern(sc, tg);
        }
      }
      st.telegraphs = st.telegraphs.filter((t) => !t.done);

      for (const e of st.eproj) {
        e.t += dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.t > e.life || st.map.isSolidPx(e.x, e.y + 8) && !st.map.propAtTile(Math.floor(e.x / 16), Math.floor((e.y + 8) / 16))) { e.dead = true; continue; }
        if (Math.hypot(p.x - e.x, p.y - 8 - e.y) < e.r + playerRadius(p)) {
          if (st.combat.damagePlayer(e.dmg, e, { magic: true })) {
            e.dead = true;
            st.vfx.spawn('fx_hit_spark', { x: e.x, y: e.y, color: e.color });
          }
        }
        for (const al of st.allies || []) {
          if (e.dead || al.dead || Math.hypot(al.x - e.x, al.y - 8 - e.y) > e.r + 7) continue;
          this.hurt(sc, al, e.dmg, e);
          e.dead = true;
        }
      }
      st.eproj = st.eproj.filter((e) => !e.dead);
    },

    /** Lớp sàn (sau L1): vùng cảnh báo đỏ + vạch đột kích. */
    drawGround(ctx, cam, sc) {
      const S = Config.WORLD_SCALE;
      for (const tg of sc.st.telegraphs) {
        const k = Math.min(1, tg.t / tg.dur);
        const blink = 0.5 + 0.5 * Math.sin(tg.t * 30);
        const p = cam.toScreen(tg.x, tg.y);
        ctx.save();
        ctx.translate(p.x, p.y);
        const fill = tg.fire ? 'rgba(255,110,20,' : tg.soft ? 'rgba(255,120,60,' : 'rgba(255,40,40,';
        if (tg.shape === 'circle') {
          ctx.scale(1, 0.7);
          ctx.fillStyle = fill + '0.18)';
          ctx.beginPath(); ctx.arc(0, 0, tg.r * S, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = fill + '0.35)';
          ctx.beginPath(); ctx.arc(0, 0, tg.r * S * k, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255,80,60,${0.6 + blink * 0.4})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, tg.r * S, 0, Math.PI * 2); ctx.stroke();
        } else if (tg.shape === 'ring') {
          // Vành khuyên (Vòng Lửa): vùng an toàn ở giữa
          ctx.scale(1, 0.7);
          const ring = (r1, r0, style) => {
            ctx.fillStyle = style;
            ctx.beginPath();
            ctx.arc(0, 0, r1, 0, Math.PI * 2);
            ctx.arc(0, 0, r0, 0, Math.PI * 2, true);
            ctx.fill('evenodd');
          };
          ring(tg.r * S, tg.r0 * S, fill + '0.18)');
          ring(tg.r0 * S + (tg.r - tg.r0) * S * k, tg.r0 * S, fill + '0.35)');
          ctx.strokeStyle = `rgba(255,140,60,${0.6 + blink * 0.4})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, tg.r * S, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, tg.r0 * S, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.rotate(tg.ang);
          const L = tg.len * S, Wd = tg.w * S;
          ctx.fillStyle = fill + '0.16)';
          ctx.fillRect(0, -Wd / 2, L, Wd);
          ctx.fillStyle = fill + '0.32)';
          ctx.fillRect(0, -Wd / 2, L * k, Wd);
          ctx.strokeStyle = `rgba(255,90,60,${0.5 + blink * 0.4})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(0, -Wd / 2, L, Wd);
          // mũi tên chỉ hướng lao
          ctx.fillStyle = `rgba(255,220,200,${0.4 + blink * 0.3})`;
          for (let i = 1; i <= 3; i++) {
            const x = (L * i) / 4;
            ctx.beginPath(); ctx.moveTo(x, -Wd / 4); ctx.lineTo(x + Wd / 3, 0); ctx.lineTo(x, Wd / 4); ctx.fill();
          }
        }
        ctx.restore();
      }
    },

    /** Lớp trên: đạn địch + dấu "!" khi quái đang gồng. */
    drawTop(ctx, cam, sc) {
      const S = Config.WORLD_SCALE;
      for (const e of sc.st.eproj) {
        const p = cam.toScreen(e.x, e.y);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 8 * S, 3 * S, 1.2 * S, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, e.r * S * 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff';
        ctx.fillRect(Math.round(p.x - S * 1.5), Math.round(p.y - S * 1.5), S * 3, S * 3);
        ctx.restore();
      }
      for (const a of sc.st.actors) {
        if (a.kind !== 'monster' || a.dead || !a.shielded || !a.shielded()) continue;
        const p = cam.toScreen(a.x, a.y - (a.fitSize || a.size[1]) * 0.45);
        const r = (a.fitSize || a.size[0]) * 0.62 * S;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(122,176,255,${0.5 + 0.3 * Math.sin(performance.now() / 150)})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.9, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(80,130,255,0.10)';
        ctx.fill();
        ctx.restore();
      }
      for (const a of sc.st.actors) {
        if (a.kind !== 'monster' || a.dead || !a.brain) continue;
        const st8 = a.brain.state;
        if (st8 !== 'windup' && st8 !== 'aim' && st8 !== 'cast') continue;
        const p = cam.toScreen(a.x, a.y - (a.fitSize || a.size[1]) - 4);
        const bob = Math.sin(performance.now() / 60) * 2;
        ctx.font = 'bold 22px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText('!', p.x + 2, p.y + bob + 2);
        ctx.fillStyle = '#ff4a3a';
        ctx.fillText('!', p.x, p.y + bob);
        ctx.textAlign = 'left';
      }
    },
  };

  T.EnemyAI = EnemyAI;
})();
