/**
 * SkillsExtra.js — Kỹ năng đặc biệt Bước 7 (kind: 'special' trong CombatSystem.SKILL_BEHAVIOURS)
 * ----------------------------------------------------------------------------------------------
 *   black_flame_slash  Hắc Viêm Trảm       — quạt lửa đen rộng, thiêu đốt
 *   soul_reaper        Trảm Hồn            — lướt chém xuyên, kẻ đủ yếu bị nuốt ngay
 *   elemental_storm    Bão Nguyên Tố       — vùng sấm quanh thân + 3 đợt sét dội
 *   labyrinth_summon   Sói Linh Hồn        — 2 sói tạm thời chiến đấu 12s
 *   shadow_butterfly   Ảnh Điệp Thuấn Sát  — dịch chuyển ra sau mục tiêu, đâm chí mạng
 *   megiddo            Thần Chi Nộ         — chùm tia trời giáng lên MỌI kẻ địch trong tầm 300px
 *   clone_decoy        Phân Thân           — mồi nhử 6s: kẻ địch đổi mục tiêu sang phân thân
 * update(cb, dt) gọi mỗi frame từ CombatSystem.update (phân thân, sói tạm thời).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const CS = T.CombatSystem;

  Object.assign(CS.SKILL_BEHAVIOURS, {
    black_flame_slash: { kind: 'special', range: 62, arc: 1.9, color: '#a050ff' },
    soul_reaper: { kind: 'special', dist: 78, color: '#c060ff' },
    elemental_storm: { kind: 'special', radius: 78, color: '#5ae0ff' },
    labyrinth_summon: { kind: 'special', life: 12, color: '#e0b040' },
    shadow_butterfly: { kind: 'special', range: 170, color: '#6a7aff' },
    megiddo: { kind: 'special', range: 300, color: '#ffe08a' },
    clone_decoy: { kind: 'special', life: 6, color: '#7ab0ff' },
  });

  const SkillsExtra = {
    cast(cb, id, B, dmg, aim) {
      const fn = this[id];
      if (fn) fn.call(this, cb, B, dmg, aim);
    },

    black_flame_slash(cb, B, dmg, aim) {
      const st = cb.st, p = st.player;
      const ang = Math.atan2(aim.y, aim.x);
      cb.zones.push({ type: 'cone', x: p.x, y: p.y - 8, ang, range: B.range, arc: B.arc, color: B.color, t: 0, dur: 0.45 });
      for (let i = 0; i < 2; i++) st.vfx.spawn('fx_slash_arc', { x: p.x, y: p.y - 8, ang: ang + Math.PI / 2, r: 22 + i * 10, span: 2.6, color: i ? '#3a0a5a' : B.color, width: 6, flip: !!i });
      for (const a of cb._monsters()) {
        const dx = a.x - p.x, dy = a.y - 6 - (p.y - 8);
        if (Math.hypot(dx, dy) > B.range + a.size[0] * 0.3) continue;
        let da = Math.atan2(dy, dx) - ang;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > B.arc / 2) continue;
        cb.damageMonster(a, dmg, { skill: true, knock: 140 });
        cb._applyStatus(a, { dot: 4 }, dmg);
        st.vfx.spawn('vfx_black_flame', { x: a.x, y: a.y, r: 12 });
      }
      cb._hitProps(p.x + aim.x * B.range * 0.5, p.y - 8 + aim.y * B.range * 0.5, B.range * 0.5);
      cb.shake(4, 0.15);
    },

    soul_reaper(cb, B, dmg, aim) {
      const st = cb.st, p = st.player;
      cb.autoAim(160);
      const d = cb._aim();
      cb.iframes = Math.max(cb.iframes, 0.4);
      const hit = new Set();
      let exec = null;
      for (let i = 0; i < 20; i++) {
        if (!p.moveBy(d.x * (B.dist / 20), d.y * (B.dist / 20), st.map)) break;
        if (i % 3 === 0) st.effects.puff(p.x, p.y, B.color, 3);
        for (const a of cb._monsters()) {
          if (hit.has(a) || Math.hypot(a.x - p.x, a.y - p.y) > 16 + a.size[0] * 0.3) continue;
          hit.add(a);
          st.vfx.spawn('fx_slash_arc', { x: a.x, y: a.y - 10, ang: Math.atan2(d.y, d.x) + Math.PI / 2, r: 16, span: 2.4, color: B.color, width: 5 });
          cb.damageMonster(a, dmg, { skill: true, knock: 60 });
          if (!exec && cb.isExecutable(a)) exec = a;
        }
      }
      if (exec) { st.effects.text(exec.x, exec.y - 30, 'Trảm Hồn!', '#e0a0ff', true); cb.startDevour(exec); }
    },

    elemental_storm(cb, B, dmg) {
      const st = cb.st, p = st.player;
      const strike = (k, r) => {
        if (!cb.st) return;
        const pl = cb.st.player;
        cb.zones.push({ type: 'lightning', x: pl.x, y: pl.y - 8, radius: r, color: k % 2 ? '#7fe0ff' : B.color, t: 0, dur: 0.5 });
        for (const a of cb._monsters()) {
          if (Math.hypot(a.x - pl.x, a.y - 6 - (pl.y - 8)) > r + a.size[0] * 0.3) continue;
          cb.damageMonster(a, Math.round(dmg * (k ? 0.4 : 1)), { skill: true, knock: k ? 40 : 160, from: pl });
          if (k === 2) cb._applyStatus(a, { stun: 0.8 }, dmg);
        }
        cb._hitProps(pl.x, pl.y - 8, r);
        cb.shake(4, 0.15);
      };
      strike(0, B.radius);
      cb._resonate(p.x, p.y - 8, B.radius, dmg);
      for (let k = 1; k <= 3; k++) cb.after(0.3 * k, () => strike(k, B.radius * 0.8));
    },

    labyrinth_summon(cb, B, dmg) {
      const st = cb.st, p = st.player, host = cb.host;
      if (!host.allowCombat || !T.CompanionAI.spawnTemp) return;
      for (const c of st.companions.filter((x) => x.temp)) c.temp = 0.01; // thay đàn cũ
      for (let i = 0; i < 2; i++) {
        const w = T.CompanionAI.spawnTemp(host, 'ranga', {
          x: p.x + (i ? 16 : -16), y: p.y + 6, life: B.life, slot: i ? 4 : 3, color: '#e0b040',
          atk: Math.max(8, Math.round(dmg)), name: 'Sói Linh Hồn',
        });
        if (w) st.effects.puff(w.x, w.y, '#e0b040', 14);
      }
      st.vfx.spawn('fx_burst', { x: p.x, y: p.y - 8, r: 30, color: '#e0b040' });
      st.effects.text(p.x, p.y - 36, 'Sói Linh Hồn!', '#ffe08a', true);
    },

    shadow_butterfly(cb, B, dmg) {
      const st = cb.st, p = st.player;
      const tg = cb.nearestMonster(p.x, p.y, B.range);
      if (!tg) { st.effects.text(p.x, p.y - 30, 'Không có mục tiêu', '#aab4e0'); return; }
      const dx = tg.x - p.x, dy = tg.y - p.y, L = Math.hypot(dx, dy) || 1;
      st.effects.sparkle(p.x, p.y - 8, B.color, 14, 14);
      const off = 14 + tg.size[0] * 0.3;
      const ox = p.x, oy = p.y;
      p.x = tg.x + (dx / L) * off;
      p.y = tg.y + (dy / L) * off;
      if (st.map.isSolidPx(p.x, p.y)) { p.x = ox; p.y = oy; p.moveBy(dx - (dx / L) * off, dy - (dy / L) * off, st.map); }
      p.anim.face(tg.x - p.x, tg.y - p.y);
      cb.iframes = Math.max(cb.iframes, 0.4);
      st.effects.sparkle(p.x, p.y - 8, '#b0c0ff', 18, 16);
      st.vfx.spawn('fx_slash_arc', { x: tg.x, y: tg.y - 10, ang: Math.atan2(-dy, -dx) + Math.PI / 2, r: 18, span: 2.8, color: B.color, width: 5 });
      cb.damageMonster(tg, dmg, { skill: true, crit: true, big: true, knock: 120, from: p });
    },

    megiddo(cb, B, dmg) {
      const st = cb.st, p = st.player;
      if (T.Endgame) dmg = Math.round(dmg * (1 + T.Endgame.ultValue('megiddoMult'))); // Megiddo Cực Hạn
      const targets = cb._monsters().filter((a) => Math.hypot(a.x - p.x, a.y - p.y) <= B.range).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      st.vfx.spawn('fx_burst', { x: p.x, y: p.y - 30, r: 26, color: '#ffffff' });
      st.effects.text(p.x, p.y - 44, 'Thần Chi Nộ — Megiddo!', '#ffe08a', true);
      // Bước 8.5: Đại chiêu HD ult_rimuru_megiddo (gói chưa có → Ultimate khác của Rimuru)
      if (T.HDVFX) {
        const tg = targets[0];
        const aim = p.aim || { x: 1, y: 0 };
        T.HDVFX.ultAt(st, 'rimuru', p, tg ? tg.x : p.x + aim.x * 80, tg ? tg.y - 8 : p.y - 8 + aim.y * 80, { variant: 'megiddo', size: T.HDVFX.SIZE.ultBig });
      }
      if (!targets.length) return;
      cb.shake(3, 0.3);
      targets.slice(0, 24).forEach((a, i) => {
        cb.after(0.12 + i * 0.07, () => {
          if (!cb.st || a.dead) return;
          cb.zones.push({ type: 'beam', x: a.x, y: a.y - 6, radius: 10, color: '#fff0b0', t: 0, dur: 0.35 });
          cb.damageMonster(a, dmg, { skill: true, knock: 30, big: true, from: { x: a.x, y: a.y - 40 } });
          cb.shake(4, 0.08);
        });
      });
    },

    clone_decoy(cb, B) {
      const st = cb.st, p = st.player, host = cb.host;
      if (st.decoy && !st.decoy.dead) { st.decoy.dead = true; st.decoy.hidden = true; }
      const d = new T.Actor({ kind: 'decoy', modelId: p.modelId, name: 'Phân Thân', x: p.x, y: p.y, ai: 'idle', showLabel: true });
      d.life = B.life;
      d.alpha = 0.7;
      d.anim.face(p.aim ? p.aim.x : 0, p.aim ? p.aim.y : 1);
      st.actors.push(d);
      st.decoy = d;
      st.effects.puff(p.x, p.y, '#7ab0ff', 16);
      // Bản thể lùi ra sau & ẩn đi chốc lát
      const a = cb._aim();
      p.moveBy(-a.x * 30, -a.y * 30, st.map);
      cb.iframes = Math.max(cb.iframes, 0.8);
      st.effects.text(d.x, d.y - 34, 'Phân Thân!', '#9fd0ff', true);
      if (host.onDecoy) host.onDecoy(d);
    },

    update(cb, dt) {
      const st = cb.st;
      if (!st) return;
      const d = st.decoy;
      if (d && !d.dead) {
        d.life -= dt;
        d.flash = Math.sin(cb.time * 10) > 0.6 ? 0.3 : 0;
        if (d.life <= 0) {
          d.dead = true;
          d.hidden = true;
          st.effects.puff(d.x, d.y, '#7ab0ff', 18);
          st.effects.text(d.x, d.y - 30, 'Phân thân tan biến', '#9fd0ff');
        }
      }
      if (st.companions && st.companions.some((c) => c.temp)) {
        for (const c of st.companions) {
          if (!c.temp) continue;
          c.temp -= dt;
          if (c.temp <= 0) { c.dead = true; c.hidden = true; st.effects.puff(c.x, c.y, '#e0b040', 12); }
        }
        st.companions = st.companions.filter((c) => !c.dead);
        st.actors = st.actors.filter((a) => !(a.kind === 'companion' && a.dead));
      }
    },
  };

  T.SkillsExtra = SkillsExtra;
})();
