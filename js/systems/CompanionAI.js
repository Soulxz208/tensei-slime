/**
 * CompanionAI.js — Đồng hành chiến đấu (tối đa 2, GameState.data.party)
 * ---------------------------------------------------------------------
 * characters.json → "companion": { atk, range: melee|ranged, cd, speed, projectile?, passive, unison }
 *   - Đội hình: 2 ô phía sau-trái / sau-phải Rimuru (xoay theo hướng ngắm)
 *   - Có quái trong tầm 150px quanh Rimuru → tự chạy tới đánh quái gần nhất
 *     melee: áp sát + chém (vệt chém màu riêng) · ranged: giữ ~70px + bắn đạn
 *   - Mỗi đòn trúng cộng Nộ cho Hợp Kích (CombatSystem.addRage)
 *   - Nội tại cộng chỉ số cho Rimuru khi ở trong đội (GameState.getStats)
 *   - Bước 4: đồng hành KHÔNG mất máu (bất tử) — [HOOK BƯỚC 5+] HP/hồi sinh đồng hành
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const CompanionAI = {
    /** Tạo Actor cho đội hiện tại, đứng quanh người chơi. */
    spawnParty(sc) {
      const st = sc.st;
      const p = st.player;
      const out = [];
      (T.GameState.data.party || []).slice(0, 2).forEach((id, i) => {
        const cd = T.DataTables.character(id);
        if (!cd || !cd.modelId) return;
        const cs = T.Naming.companionStats(id); // đã Đặt Tên → ATK ×1.6, hồi đòn nhanh hơn
        const model = T.Naming.modelFor(id); // chưa đặt tên → model trước tiến hoá (vd Sói Nha Lang)
        const a = new T.Actor({ kind: 'companion', refId: id, modelId: model, name: T.Naming.displayName(id), x: p.x + (i ? 14 : -14), y: p.y + 8, speed: cs.speed || 80, ai: 'ext', showLabel: false });
        a.weaponSprite = T.AssetRegistry.weaponForOwner(model);
        a.cstats = cs;
        a.slot = i;
        a.color = (cs.unison && cs.unison.color) || cd.color || '#ffd86b';
        a.brain = { cd: 0.4 + i * 0.3, target: null, foot: 0, pending: null };
        a.anim.onAttackFrame = (f) => this._onHit(a, f, sc);
        out.push(a);
      });
      return out;
    },

    /** Bước 7: đồng hành tạm thời (Sói Linh Hồn — Chúa Tể Mê Cung). o: { x, y, life, atk, slot, color, name } */
    spawnTemp(sc, refId, o) {
      const st = sc.st;
      const cd = T.DataTables.character(refId);
      if (!st || !cd) return null;
      const cs = { ...T.Naming.companionStats(refId), atk: o.atk, range: 'melee', cd: 0.7, speed: 104 };
      const model = T.Naming.modelFor(refId);
      const a = new T.Actor({ kind: 'companion', refId, modelId: model, name: o.name || cd.name, x: o.x, y: o.y, speed: cs.speed, ai: 'ext', showLabel: false });
      a.cstats = cs;
      a.slot = o.slot || 0;
      a.color = o.color || '#ffd86b';
      a.temp = o.life || 10;
      a.alpha = 0.8;
      a.brain = { cd: 0.2, target: null, foot: 0, pending: null };
      a.anim.onAttackFrame = (f) => this._onHit(a, f, sc);
      st.companions.push(a);
      st.actors.push(a);
      return a;
    },

    _dmg(a) {
      if (a.temp) return Math.round(a.cstats.atk * (0.9 + Math.random() * 0.2) * (T.Prestige ? T.Prestige.mult('companionAtkMult') : 1));
      const lv = T.GameState.data.player.level;
      return Math.round((a.cstats.atk + lv * 1.5) * (0.9 + Math.random() * 0.2) * (T.Prestige ? T.Prestige.mult('companionAtkMult') : 1));
    },

    _onHit(a, f, sc) {
      const st = sc.st;
      if (!st || !a.brain.pending) return;
      if (f !== Math.floor(a.anim.info().frameCount / 2)) return;
      const t = a.brain.pending;
      a.brain.pending = null;
      if (t.dead || t.devoured) return;
      if (Math.hypot(t.x - a.x, t.y - a.y) > 30 + (t.fitSize || t.size[0]) * 0.3) return;
      const hd = T.HDVFX && T.HDVFX.slashFrom(st, a, t.x, t.y - 6, { mirror: Math.random() < 0.5 }); // Bước 8.5: slash_<id>
      if (!hd) st.vfx.spawn('fx_slash_arc', { x: a.x, y: a.y - 8, ang: Math.atan2(t.y - a.y, t.x - a.x), r: 14, span: 1.8, color: a.color, width: 4, flip: Math.random() < 0.5 });
      st.combat.damageMonster(t, this._dmg(a), { source: 'companion', knock: 90, from: a });
      this.gainRage(a, 9);
    },

    // ---------------- Bước 25: Nộ RIÊNG của thuộc hạ → tự tung Ultimate ----------------
    gainRage(a, n) { if (!a.temp) a.crage = Math.min(100, (a.crage || 0) + n); },
    /** Nộ đầy + có quái trong 260px → phóng Ultimate từ CHÍNH thuộc hạ tới quái gần nhất (độc lập kỹ năng Rimuru). */
    _tryUlt(a, st) {
      if (a.temp || (a.crage || 0) < 100 || !T.HDVFX || !st.combat) return false;
      const HD = T.HDVFX, ch = HD.charOf(a);
      if (!ch || !HD.ultId(ch)) return false;
      const tg = st.combat.nearestMonster(a.x, a.y, 260);
      if (!tg) return false;
      a.crage = 0;
      a.anim.face(tg.x - a.x, tg.y - a.y);
      a.anim.attack();
      const inst = HD.ultAt(st, ch, a, tg.x, tg.y - 8, { size: HD.SIZE.ultBig, burst: true });
      if (st.effects) st.effects.text(a.x, a.y - 40, (a.name || '') + '!', a.color || '#ffd86b', true);
      // sát thương vùng tại mục tiêu lúc chiêu bùng nổ (Tơ Thép của Souei tự xử lý cả phòng trong HDVFX)
      if (ch !== 'souei') {
        const dly = inst ? Math.max(0.3, (inst.dur || 1.4) * 0.45) : 0.4;
        const x = tg.x, y = tg.y, dmg = Math.round(this._dmg(a) * 4 * (T.Naming.isNamed(a.refId) ? 1.4 : 1));
        st.combat.after(dly, () => {
          if (!st.combat) return;
          for (const m of st.combat._monsters()) if (Math.hypot(m.x - x, m.y - y) < 70 + m.size[0] * 0.3) st.combat.damageMonster(m, dmg, { source: 'companion', big: true, crit: true, knock: 140, from: { x, y } });
          st.combat.shake(4, 0.2);
        });
      }
      return true;
    },

    update(a, dt, sc) {
      const st = sc.st;
      if (!st) return;
      const p = st.player;
      const b = a.brain;
      const cs = a.cstats;
      b.cd -= dt;
      if (!a.temp && st.combat.nearestMonster(a.x, a.y, 260)) this.gainRage(a, dt * 3); // tích Nộ chậm khi đang giao chiến
      if (a.anim.isPlayingAttack()) return;
      if (this._tryUlt(a, st)) return;
      // Dịch chuyển về nếu bị bỏ xa (khác phòng)
      if (Math.hypot(p.x - a.x, p.y - a.y) > 220) { a.x = p.x - 10; a.y = p.y + 6; return; }

      // Chọn mục tiêu: quái gần nhất trong 150px quanh Rimuru
      if (!b.target || b.target.dead || b.target.devoured || Math.hypot(b.target.x - p.x, b.target.y - p.y) > 170) {
        b.target = st.combat.nearestMonster(p.x, p.y, 150);
      }
      const t = b.target;
      const walk = (tx, ty, k = 1) => {
        const dx = tx - a.x, dy = ty - a.y;
        const d = Math.hypot(dx, dy) || 1;
        a.anim.face(dx / d, dy / d);
        const sp = a.speed * k;
        if (!a.moveBy((dx / d) * sp * dt, (dy / d) * sp * dt, st.map)) { a.x += (dx / d) * sp * dt; a.y += (dy / d) * sp * dt; }
        a.anim.play('walk');
        b.foot -= dt;
        if (b.foot <= 0) { b.foot = 0.24; st.vfx.spawn('fx_footstep_dust', { x: a.x, y: a.y - 1, dirX: dx / d }); }
      };

      if (t) {
        const d = Math.hypot(t.x - a.x, t.y - a.y);
        if (cs.range === 'ranged') {
          if (d > 95) return walk(t.x, t.y);
          if (d < 40) return walk(a.x - (t.x - a.x), a.y - (t.y - a.y), 0.8);
          a.anim.face(t.x - a.x, t.y - a.y);
          a.anim.play('idle');
          if (b.cd <= 0) {
            b.cd = cs.cd;
            a.anim.attack();
            const dx = t.x - a.x, dy = t.y - 6 - (a.y - 10);
            const L = Math.hypot(dx, dy) || 1;
            const vfx = cs.projectile || null;
            if (T.HDVFX) T.HDVFX.slashFrom(st, a, t.x, t.y - 6, { size: T.HDVFX.SIZE.slashSmall }); // Bước 8.5: chớp phát chiêu
            this.gainRage(a, 9);
            st.combat.spawnProjectile({
              x: a.x, y: a.y - 10, vx: (dx / L) * 190, vy: (dy / L) * 190, life: 0.9,
              dmg: this._dmg(a), pierce: 1, knock: 80, source: 'companion', vfx,
              B: { radius: 6, color: a.color, core: '#ffffff', explode: vfx === 'vfx_black_flame' ? 26 : 0 },
            });
          }
          return;
        }
        const reach = 14 + (t.fitSize || t.size[0]) * 0.3;
        if (d > reach) return walk(t.x, t.y, 1.15);
        a.anim.face(t.x - a.x, t.y - a.y);
        if (b.cd <= 0) { b.cd = cs.cd; b.pending = t; a.anim.attack(); } else a.anim.play('idle');
        return;
      }

      // Đội hình TAM GIÁC: Rimuru ở đỉnh, đồng đội xếp phía sau theo hướng ngắm (Bước 16)
      const aim = p.aim || { x: 0, y: 1 };
      const [fx, fy] = this.formationPoint(p, a.slot || 0);
      const fd = Math.hypot(fx - a.x, fy - a.y);
      if (fd > 8) walk(fx, fy, fd > 50 ? 1.5 : 1);
      else { a.anim.play('idle'); a.anim.face(aim.x, aim.y); }
    },

    /**
     * Bước 16: vị trí trong đội hình tam giác phía SAU người chơi (theo hướng ngắm p.aim).
     *   slot 0 = sau-trái · 1 = sau-phải (cùng Rimuru tạo tam giác) · 2 = chính giữa hàng sau · 3/4 = 2 cánh hàng sau
     */
    formationPoint(p, slot) {
      const SLOTS = [[-1, 1], [1, 1], [0, 2], [-2, 2], [2, 2]];
      const [side, row] = SLOTS[slot % SLOTS.length];
      const aim = p.aim || { x: 0, y: 1 };
      const L = Math.hypot(aim.x, aim.y) || 1;
      const ax = aim.x / L, ay = aim.y / L;
      const BACK = 22, SPREAD = 24; // px thế giới (nhân vật rộng ~20px) → không chồng lên nhau
      return [p.x - ax * BACK * row - ay * SPREAD * side, p.y - ay * BACK * 0.8 * row + ax * SPREAD * 0.8 * side];
    },
  };

  T.CompanionAI = CompanionAI;
})();
