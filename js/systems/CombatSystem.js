/**
 * CombatSystem.js — Lõi chiến đấu phụ bản (Bước 4)
 * ------------------------------------------------
 * host (DungeonRunScene/HubScene) cung cấp: host.st.{player, actors, map, effects, vfx, companions}
 *   host._killMonster(a, opts) · host._breakProp(pr) · host.allowCombat · host.onPlayerDefeated()
 *
 * Kỹ năng   : castSkill(slot) — tự khoá mục tiêu (auto-aim), dạng Người +30% sức mạnh nguyên tố
 * Sát thương: damageMonster(a, dmg, opts) · damagePlayer(raw, from, { magic })
 *             → chớp trắng 80ms, số bay (vàng khi chí mạng), đẩy lùi, rung camera 2–3px, hitstop
 * Thôn Phệ  : quái/Boss ≤ 20% HP → executable; startDevour(a) hút mục tiêu (vfx_predator),
 *             kết liễu, hồi 15% HP/MP, +điểm Đại Hiền Giả, rơi Mảnh Hồn Quái, mở kỹ năng loài
 * Hợp Kích  : rage 0..100 (đánh / bị đánh / đồng hành đánh) → unison() khi đầy
 * Khế Ước   : (Bước 5) fate(setId) đọc bộ đang kích hoạt từ trang bị đang mặc
 *   storm_twin_slash      → meleeHit(): 30%/60% chém bồi 1 nhát (60% sát thương)
 *   black_flame_resonance → _resonate(): kỹ năng AoE 30%/60% kích nổ thêm 1 lần
 *   sage_aegis            → khiên 15%/30% máu tối đa mỗi 6s/4s, tồn tại 3s (chặn sát thương trước HP)
 *   gluttony_absorb       → onKill(): hồi 4%/8% HP & MP khi hạ gục / Thôn Phệ
 *   steel_thread_pierce   → spawnProjectile(): đạn tầm xa tách 2/4 tia phụ tự tìm mục tiêu
 *   true_dragon_pressure  → damageMonster({skill}): +20%/40% lên địch bị choáng / thiêu đốt
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  const POTION_ID = 'healing_potion';
  const POTION_CD = 1.5;
  const EXECUTE_RATIO = 0.2;
  const HUMAN_ELEMENT_BONUS = 1.3;

  // kind: projectile | cone | aoe | dash
  const SKILL_BEHAVIOURS = {
    water_blade:        { kind: 'projectile', vfx: 'vfx_water_blade', speed: 240, radius: 7, pierce: 2, life: 0.8, color: '#7fe0ff', core: '#ffffff' },
    steel_thread:       { kind: 'projectile', speed: 300, radius: 4, pierce: 4, life: 0.6, color: '#c8d4e8', core: '#ffffff' },
    sticky_thread:      { kind: 'projectile', speed: 200, radius: 6, pierce: 1, life: 0.9, color: '#e8e8f0', core: '#a0a0b0', status: { slow: 2.5 } },
    flame_manipulation: { kind: 'projectile', speed: 170, radius: 7, pierce: 1, life: 1.0, color: '#ff7a3a', core: '#ffe08a', explode: 34 },
    dark_flame:         { kind: 'projectile', vfx: 'vfx_black_flame', speed: 160, radius: 8, pierce: 1, life: 1.1, color: '#a050ff', core: '#ffffff', explode: 40, status: { dot: 3 } },
    poison_breath:      { kind: 'cone', vfx: 'vfx_poison_breath', range: 50, arc: 1.3, color: '#8ae04a', status: { dot: 3 } },
    paralyzing_breath:  { kind: 'cone', range: 44, arc: 1.2, color: '#ffe86a', status: { stun: 1.6 } },
    ultrasonic_wave:    { kind: 'aoe', radius: 52, color: '#7ae0d0', knock: 260, around: true },
    black_lightning:    { kind: 'aoe', radius: 46, color: '#a080ff', ahead: 34, lightning: true },
    shadow_motion:      { kind: 'dash', dist: 64, color: '#6a5aa0' },
  };

  class CombatSystem {
    constructor(host) {
      this.host = host;
      this.cd = {};
      this.cdTotal = {};
      this.potionCd = 0;
      this.iframes = 0;
      this.timed = [];
      this.projectiles = [];
      this.zones = [];
      this.time = 0;
      this.shakeT = 0;
      this.shakeAmp = 0;
      this.hitstop = 0;
      this.rage = 0;
      this.devour = null;
      this.delayed = []; // { t, fn } — hiệu ứng trễ (chém bồi, kích nổ cộng hưởng)
      this.shield = 0;
      this.shieldMax = 0;
      this.shieldT = 0;
      this.aegisT = 0;
      this._fate = null;
      this._fateT = 0;
    }

    // ---------------- Bộ Khế Ước (Fatebound) ----------------
    /** Giá trị bậc đang kích hoạt của bộ (cache 0.5s), hoặc null. */
    fate(setId) {
      if (!this._fate || this._fateT <= 0) { this._fate = T.Gear ? T.Gear.activeSets() : {}; this._fateT = 0.5; }
      return this._fate[setId] || null;
    }
    after(t, fn) { this.delayed.push({ t, fn }); }

    /** Đòn cận chiến của Rimuru (combo / húc thân) — có thể kích Song Trảm Bão Tố. */
    meleeHit(a, dmg, opts = {}) {
      const PR = T.Prestige;
      dmg = Math.round(dmg * PR.mult('meleeMult'));
      // Sát Thủ Ảnh Điệp: đòn đầu tiên sau Dash luôn chí mạng
      if (this.dashPrimed && PR.add('dashCrit') > 0) { opts = { ...opts, crit: true }; this.dashPrimed = false; }
      const dealt = this.damageMonster(a, dmg, opts);
      // Bạo Thực Trảm Hồn: hút máu
      const ls = PR.add('lifesteal');
      if (ls > 0 && dealt > 0) {
        const G = T.GameState;
        const h = Math.max(1, Math.round(dealt * ls));
        if (G.data.player.hp < G.getStats().maxHp) G.setHp(G.data.player.hp + h);
      }
      // Ma Kiếm Sĩ Hắc Viêm: thiêu đốt
      const ig = PR.add('igniteChance');
      if (ig > 0 && dealt > 0 && !a.dead && Math.random() < ig) {
        this._applyStatus(a, { dot: 3 }, dmg);
        this.st.vfx.spawn('vfx_black_flame', { x: a.x, y: a.y, r: 10 });
      }
      const f = this.fate('storm_twin_slash');
      if (f && Math.random() < f.chance) {
        this.after(0.12, () => {
          if (a.dead || a.devoured || !this.st) return;
          const p = this.st.player;
          this.st.vfx.spawn('fx_slash_arc', { x: a.x, y: a.y - 10, ang: Math.atan2(a.y - p.y, a.x - p.x) + Math.PI / 2, r: 14, span: 2.4, color: '#7ad0ff', width: 4, flip: true });
          this.st.effects.text(a.x, a.y - (a.fitSize || a.size[1]) - 10, 'Song Trảm!', '#7ad0ff');
          this.damageMonster(a, Math.round(dmg * 0.6), { knock: 60 });
        });
      }
    }

    /** Hắc Viêm Cộng Hưởng: kích nổ lại vùng AoE sau 0.35s. */
    _resonate(x, y, r, dmg) {
      const f = this.fate('black_flame_resonance');
      if (!f || Math.random() >= f.chance) return;
      this.after(0.35, () => {
        if (!this.st) return;
        this.st.vfx.spawn('vfx_black_flame', { x, y: y + 6, r });
        this.st.vfx.spawn('fx_burst', { x, y, r, color: '#a050ff' });
        this.st.effects.text(x, y - 16, 'Cộng Hưởng!', '#c890ff');
        for (const a of this._monsters()) if (Math.hypot(a.x - x, a.y - 6 - y) <= r + a.size[0] * 0.3) this.damageMonster(a, Math.round(dmg * 0.7), { skill: true, from: { x, y } });
        this._hitProps(x, y, r);
        this.shake(3, 0.12);
      });
    }

    /** Bạo Thực Hấp Thụ: gọi khi hạ gục / Thôn Phệ. */
    onKill(a) {
      const f = this.fate('gluttony_absorb');
      if (!f || !this.st) return;
      const G = T.GameState;
      const s = G.getStats();
      const hp = Math.max(1, Math.round(s.maxHp * f.ratio)), mp = Math.max(1, Math.round(s.maxMp * f.ratio));
      G.setHp(G.data.player.hp + hp);
      G.setMp(G.data.player.mp + mp);
      const p = this.st.player;
      this.st.effects.text(p.x + 10, p.y - 30, `+${hp} HP`, '#c890ff');
    }

    get st() { return this.host.st; }

    // ---------------- Game feel ----------------
    shake(amp, dur) {
      if (amp >= this.shakeAmp || this.shakeT <= 0) { this.shakeAmp = amp; this.shakeT = dur; }
    }
    /** Độ lệch camera (px màn hình) cho frame hiện tại. */
    shakeOffset() {
      if (this.shakeT <= 0) return { x: 0, y: 0 };
      return { x: (Math.random() * 2 - 1) * this.shakeAmp, y: (Math.random() * 2 - 1) * this.shakeAmp };
    }
    addRage(n) {
      if (!this.st || !this.st.companions || !this.st.companions.length) return;
      this.rage = Math.min(100, this.rage + n);
    }

    // ---------------- Hồi chiêu / buff ----------------
    cooldownOf(id) {
      return { left: this.cd[id] || 0, total: this.cdTotal[id] || 1 };
    }
    buffs() {
      const G = T.GameState.data;
      const list = this.timed.map((b) => ({ ...b }));
      for (const id of G.skills.absorbed) {
        const s = T.DataTables.skill(id);
        if (s && (s.type === 'passive' || id === 'great_sage')) list.push({ id, icon: s.icon, color: s.color, label: s.name, passive: true });
      }
      for (const id of G.party || []) {
        const c = T.DataTables.character(id);
        if (c && c.companion) list.push({ id: 'party_' + id, icon: c.companion.icon || '★', color: c.color, label: c.companion.passiveLabel, passive: true });
      }
      if (T.Gear) {
        for (const [sid, v] of Object.entries(T.Gear.activeSets())) {
          const d = T.Gear.setDef(sid);
          list.push({ id: 'set_' + sid, icon: d.icon, color: d.color, label: `${d.name} (${v.count} món): ${v.desc}`, passive: true, tier: v.tier });
        }
      }
      const pb = T.Prestige && T.Prestige.buff();
      if (pb) list.push(pb);
      if (T.Endgame) {
        for (const [uid, d] of Object.entries(T.Endgame.ultDefs())) {
          const lv = T.Endgame.ultLevel(uid);
          if (lv) list.push({ id: 'ult_' + uid, icon: d.icon, color: d.color, label: `${d.name} Cấp ${lv}: ${d.desc}`, passive: true });
        }
      }
      if (this.shield > 0) list.push({ id: 'aegis', icon: '🛡', color: '#8fdcff', label: `Khiên ${Math.ceil(this.shield)}`, t: 3 - this.shieldT, dur: 3 });
      if (G.player.form === 'slime') list.push({ id: 'slime_body', icon: '💧', color: '#3a8ad0', label: 'Thân Slime: -15% sát thương vật lý', passive: true });
      return list;
    }
    addBuff(b) {
      this.timed = this.timed.filter((x) => x.id !== b.id);
      this.timed.push({ t: 0, ...b });
    }

    // ---------------- Mục tiêu ----------------
    _monsters() {
      return this.st ? this.st.actors.filter((a) => a.kind === 'monster' && !a.dead && !a.devoured) : [];
    }
    nearestMonster(x, y, range) {
      let best = null, bd = range;
      for (const a of this._monsters()) {
        const d = Math.hypot(a.x - x, a.y - y);
        if (d < bd) { bd = d; best = a; }
      }
      return best;
    }
    /** Khoá mục tiêu nhẹ: xoay hướng ngắm về quái gần nhất trong tầm. */
    autoAim(range = 140) {
      const p = this.st.player;
      const tg = this.nearestMonster(p.x, p.y, range);
      if (tg) {
        const dx = tg.x - p.x, dy = tg.y - 4 - (p.y - 4);
        const d = Math.hypot(dx, dy) || 1;
        p.aim = { x: dx / d, y: dy / d };
        p.anim.face(p.aim.x, p.aim.y);
      }
      return tg;
    }
    _aim() {
      const a = this.st.player.aim || { x: 0, y: 1 };
      const d = Math.hypot(a.x, a.y) || 1;
      return { x: a.x / d, y: a.y / d };
    }

    // ---------------- Kỹ năng ----------------
    canCast(id) {
      const s = T.DataTables.skill(id);
      if (!s || !this.host.allowCombat) return false;
      const G = T.GameState.data;
      if (s.form && s.form !== 'any' && s.form !== G.player.form) return false;
      return (this.cd[id] || 0) <= 0 && G.player.mp >= (s.mpCost || 0);
    }

    castSkill(slot) {
      const G = T.GameState;
      const id = G.data.skills.hotbar[slot];
      const p = this.st && this.st.player;
      if (!id || !p) return;
      const s = T.DataTables.skill(id);
      if (!this.host.allowCombat) { T.toast('Không dùng kỹ năng trong làng.'); return; }
      if (s.form && s.form !== 'any' && s.form !== G.data.player.form) { T.toast(`${s.name}: chỉ dùng ở dạng ${s.form === 'human' ? 'Người' : 'Slime'}.`); return; }
      if ((this.cd[id] || 0) > 0) return;
      if (G.data.player.mp < (s.mpCost || 0)) { this.st.effects.text(p.x, p.y - 30, 'Thiếu MP', '#7aa8ff'); return; }
      const B = SKILL_BEHAVIOURS[id];
      if (!B) { T.toast(`${s.name}: chưa có hiệu ứng.`); return; }
      G.setMp(G.data.player.mp - (s.mpCost || 0));
      this._skillSound(id, s); // Bước 9: tiếng kỹ năng theo nguyên tố + giọng hô
      this.cd[id] = this.cdTotal[id] = Math.max(0.3, (s.cooldown || 1) * T.Prestige.cdMult());
      const stats = G.getStats();
      const formBonus = G.data.player.form === 'human' ? HUMAN_ELEMENT_BONUS : 1;
      const dmg = Math.max(1, Math.round(stats.atk * (s.power || 1) * (1 + (stats.skillPower || 0)) * formBonus * T.Prestige.mult('skillMult')));
      if (B.kind !== 'dash') this.autoAim(170);
      const aim = this._aim();
      if (!p.anim.isPlayingAttack()) p.anim.attack();
      const ox = p.x + aim.x * 8, oy = p.y - 10 + aim.y * 8;

      if (B.kind === 'projectile') {
        this.spawnProjectile({ x: ox, y: oy, vx: aim.x * B.speed, vy: aim.y * B.speed, life: B.life, dmg, B, pierce: B.pierce, vfx: B.vfx, skill: true });
      } else if (B.kind === 'cone') {
        const ang = Math.atan2(aim.y, aim.x);
        if (B.vfx) this.st.vfx.spawn(B.vfx, { x: p.x, y: p.y - 8, ang, range: B.range, arc: B.arc });
        else this.zones.push({ type: 'cone', x: p.x, y: p.y - 8, ang, range: B.range, arc: B.arc, color: B.color, t: 0, dur: 0.45 });
        for (const a of this._monsters()) {
          const dx = a.x - p.x, dy = a.y - 6 - (p.y - 8);
          if (Math.hypot(dx, dy) > B.range + a.size[0] * 0.3) continue;
          let da = Math.atan2(dy, dx) - ang;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > B.arc / 2) continue;
          this.damageMonster(a, Math.round(dmg * 0.6), { skill: true });
          this._applyStatus(a, B.status, dmg);
        }
        this._resonate(p.x + Math.cos(ang) * B.range * 0.5, p.y - 8 + Math.sin(ang) * B.range * 0.5, B.range * 0.55, Math.round(dmg * 0.6));
      } else if (B.kind === 'aoe') {
        const cx = B.around ? p.x : p.x + aim.x * B.ahead, cy = B.around ? p.y - 8 : p.y - 8 + aim.y * B.ahead;
        this.zones.push({ type: B.lightning ? 'lightning' : 'ring', x: cx, y: cy, radius: B.radius, color: B.color, t: 0, dur: 0.5 });
        if (B.lightning) this.shake(4, 0.2);
        for (const a of this._monsters()) {
          if (Math.hypot(a.x - cx, a.y - 6 - cy) > B.radius + a.size[0] * 0.3) continue;
          this.damageMonster(a, dmg, { knock: B.knock, from: { x: cx, y: cy }, skill: true });
        }
        this._hitProps(cx, cy, B.radius);
        this._resonate(cx, cy, B.radius, dmg);
      } else if (B.kind === 'special') {
        T.SkillsExtra.cast(this, id, B, dmg, aim);
      } else if (B.kind === 'dash') {
        this.iframes = Math.max(this.iframes, 0.35);
        for (let i = 0; i < 16; i++) {
          if (!p.moveBy(aim.x * (B.dist / 16), aim.y * (B.dist / 16), this.st.map)) break;
          if (i % 4 === 0) this.st.effects.puff(p.x, p.y, B.color, 4);
        }
      }
      T.events.emit('skill:cast', { id });
    }

    /** Đạn của phe người chơi (kỹ năng, giọt nước của Slime, đồng hành tầm xa). */
    spawnProjectile(o) {
      const pj = { t: 0, hit: new Set(), pierce: 1, ...o, B: o.B || { radius: o.radius || 4, color: o.color || '#7fe0ff', core: '#fff' } };
      this.projectiles.push(pj);
      // Tơ Thép Xuyên Phá: đạn tầm xa của Rimuru tách thêm tia phụ tự tìm mục tiêu
      const f = o.source !== 'companion' && !o.sub && this.fate('steel_thread_pierce');
      if (f) {
        const sp = Math.hypot(o.vx, o.vy) * 0.9;
        const base = Math.atan2(o.vy, o.vx);
        for (let i = 0; i < f.count; i++) {
          const ang = base + (i - (f.count - 1) / 2) * 0.35 + (i % 2 ? 0.08 : -0.08);
          this.projectiles.push({
            t: 0, hit: new Set(), pierce: 1, x: o.x, y: o.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            life: (o.life || 0.6) * 1.3, dmg: Math.max(1, Math.round(o.dmg * 0.35)), sub: true, homing: true, skill: o.skill, knock: 40,
            B: { radius: 3, color: '#d8e0f0', core: '#ffffff' },
          });
        }
      }
      return pj;
    }

    _applyStatus(a, status, dmg) {
      if (!status) return;
      a.status = a.status || {};
      if (status.slow) a.status.slow = Math.max(a.status.slow || 0, status.slow);
      if (status.stun) a.status.stun = Math.max(a.status.stun || 0, status.stun);
      if (status.dot) a.status.dot = { t: status.dot, dps: Math.max(1, Math.round(dmg * 0.35)), acc: 0 };
    }

    _hitProps(x, y, r) {
      for (const pr of this.st.map.props) {
        if (!pr.def.destructible || pr.broken) continue;
        if (Math.hypot(pr.x - x, pr.y - 6 - y) > r + 8) continue;
        pr.hp -= 1;
        pr.flash = 1;
        if (pr.hp <= 0) this.host._breakProp(pr);
      }
    }

    // ---------------- Sát thương ----------------
    damageMonster(a, dmg, opts = {}) {
      if (a.dead || a.devoured) return 0;
      if (a.invulnerable) {
        a.flash = 0.6;
        if (!a._immT || this.time - a._immT > 0.5) { a._immT = this.time; this.st.effects.text(a.x, a.y - (a.fitSize || a.size[1]) * 0.8, 'VÔ HIỆU', '#c8c8e0'); }
        this.st.vfx.spawn('fx_hit_spark', { x: a.x, y: a.y - 10, color: '#c8c8e0' });
        return 0;
      }
      // Khiên phản phép (Charybdis còn vệ tinh): kỹ năng bị phản, cận chiến chỉ 10%
      if (a.shielded && a.shielded()) {
        if (opts.skill) {
          if (!a._reflT || this.time - a._reflT > 0.4) {
            a._reflT = this.time;
            this.st.effects.text(a.x, a.y - (a.fitSize || a.size[1]) * 0.8, 'PHẢN PHÉP!', '#7ab0ff', true);
            this.st.vfx.spawn('fx_burst', { x: a.x, y: a.y - 14, r: 22, color: '#7ab0ff' });
            if (opts.source !== 'companion') this.damagePlayer(Math.round(dmg * 0.35), a, { magic: true });
          }
          return 0;
        }
        dmg = Math.max(1, Math.round(dmg * 0.1));
      }
      const stats = T.GameState.getStats();
      const crit = opts.crit !== undefined ? opts.crit : Math.random() < stats.crit;
      const m = T.DataTables.monster(a.refId) || { stats: {} };
      // Uy Áp Chân Long: kỹ năng mạnh hơn lên địch bị choáng / thiêu đốt
      let pressure = 1;
      const dp = opts.skill && this.fate('true_dragon_pressure');
      if (dp && a.status && (a.status.stun > 0 || (a.status.dot && a.status.dot.t > 0))) pressure = 1 + dp.bonus;
      const final = Math.max(1, Math.round(dmg * pressure * (crit ? 1.8 : 1) - (m.stats.def || 0) * 0.5));
      a.hp = Math.max(0, a.hp - final);
      a.flash = 1; // chớp trắng 80ms (Actor giảm flash theo 12.5/giây)
      a.showHp = true;
      const src = opts.from || this.st.player;
      const len = Math.hypot(a.x - src.x, a.y - src.y) || 1;
      const k = (opts.knock !== undefined ? opts.knock : 150) * (a.boss ? 0.25 : 1);
      if (k > 0) a.knock = { x: ((a.x - src.x) / len) * k, y: ((a.y - src.y) / len) * k };
      this.st.effects.text(a.x + (Math.random() - 0.5) * 8, a.y - (a.fitSize || a.size[1]) * 0.8, crit ? `${final}!` : `${final}`, crit ? '#ffd23a' : pressure > 1 ? '#ffb040' : '#ffffff', crit || opts.big);
      this.st.vfx.spawn('fx_hit_spark', { x: a.x, y: a.y - 10, color: crit ? '#ffe86a' : '#ffffff' });
      if (T.Audio) T.Audio.sfx(crit ? 'hit_crit' : 'hit_enemy', { vol: opts.source === 'companion' ? 0.6 : 1, gap: crit ? 0.06 : 0.045 }); // Bước 9
      this.shake(crit || opts.big ? 3 : 2, crit || opts.big ? 0.12 : 0.07);
      if (crit || opts.big) this.hitstop = Math.max(this.hitstop, 0.05);
      this.addRage(opts.source === 'companion' ? 1.5 : 2.5);
      if (a.hp <= 0) this.host._killMonster(a);
      return final;
    }

    /** Quái/đạn/telegraph trúng người chơi. opts.magic = sát thương phép (Slime không giảm). */
    damagePlayer(raw, from, opts = {}) {
      if (this.iframes > 0 || this.devour) return false;
      const G = T.GameState;
      const stats = G.getStats();
      let mult = G.hasSkill('hard_shell') ? 0.85 : 1;
      if (G.hasSkill('iron_body')) mult *= 0.9; // Giáp Thép (Armorsaurus)
      if (G.data.player.form === 'slime' && !opts.magic) mult *= 0.85; // Thân Slime: -15% vật lý
      if (T.Endgame) mult *= Math.max(0.5, 1 + T.Endgame.ultValue('damageTaken')); // Ultimate Uriel (Bước 8)
      let dmg = Math.max(1, Math.round((raw - stats.def * 0.6) * mult));
      // Hộ Thuẫn Đại Hiền Giả: khiên hấp thụ trước
      if (this.shield > 0) {
        const absorbed = Math.min(this.shield, dmg);
        this.shield -= absorbed;
        dmg -= absorbed;
        this.st.effects.text(this.st.player.x - 12, this.st.player.y - 40, `🛡-${absorbed}`, '#8fdcff');
        if (dmg <= 0) { this.iframes = 0.4; return true; }
      }
      G.setHp(G.data.player.hp - dmg);
      this.iframes = 0.6;
      const p = this.st.player;
      p.flash = 1;
      if (from) {
        const len = Math.hypot(p.x - from.x, p.y - from.y) || 1;
        p.moveBy(((p.x - from.x) / len) * 7, ((p.y - from.y) / len) * 7, this.st.map);
      }
      this.st.effects.text(p.x, p.y - 34, `-${dmg}`, '#ff5a6a', true);
      if (T.Audio) { T.Audio.sfx('player_hurt', { gap: 0.15 }); T.Voice.hurt('rimuru'); } // Bước 9
      this.shake(3, 0.15);
      this.addRage(4);
      if (G.data.player.hp <= 0 && this.host.onPlayerDefeated) this.host.onPlayerDefeated();
      return true;
    }

    // ---------------- Thôn Phệ kết liễu ----------------
    isExecutable(a) {
      return !!a && !a.dead && !a.devoured && !a.invulnerable && a.maxHp > 0 && a.hp / a.maxHp <= (T.Prestige ? T.Prestige.executeRatio() : EXECUTE_RATIO);
    }
    findExecuteTarget(range = 42) {
      const p = this.st.player;
      let best = null, bd = Infinity;
      for (const a of this._monsters()) {
        if (!this.isExecutable(a)) continue;
        const d = Math.hypot(a.x - p.x, a.y - p.y);
        if (d < range + (a.fitSize || a.size[0]) * 0.4 && d < bd) { bd = d; best = a; }
      }
      return best;
    }
    startDevour(a) {
      if (this.devour || !this.isExecutable(a)) return;
      const p = this.st.player;
      a.devoured = true;
      a.knock = null;
      this.devour = { target: a, t: 0, dur: 0.55, sx: a.x, sy: a.y, baseH: a.fitSize || a.size[1] };
      this.iframes = Math.max(this.iframes, 0.8);
      this.st.vfx.spawn('vfx_predator', { x: a.x, y: a.y - 10, follow: a, followOffY: 10, r: (a.fitSize || a.size[0]) * 0.9 });
      if (T.Audio) T.Audio.sfx('predator_suck'); // Bước 9: xoáy hút trầm
      // Bước 8.5: đã có Bạo Thực / Beelzebuth → xoáy Thôn Phệ HD ult_rimuru_beelzebuth (rung + hit-stop chỉ khi nuốt Boss)
      const G = T.GameState;
      if (T.HDVFX && (G.hasSkill('beelzebuth') || G.hasSkill('gluttony'))) {
        T.HDVFX.ultAt(this.st, 'rimuru', p, a.x, a.y - 8, { variant: 'beelzebuth', size: a.boss ? T.HDVFX.SIZE.ultBig : T.HDVFX.SIZE.ultSmall, burst: !!a.boss, sound: !!a.boss, voice: !!a.boss });
      }
      p.anim.face(a.x - p.x, a.y - p.y);
      p.anim.attack();
      this.shake(2, 0.5);
    }
    _finishDevour() {
      const { target: a } = this.devour;
      this.devour = null;
      const G = T.GameState;
      const p = this.st.player;
      const m = T.DataTables.monster(a.refId) || {};
      a.hp = 0;
      a.devoured = false;
      this.host._killMonster(a, { devoured: true });
      // Hồi 15% HP/MP
      const st = G.getStats();
      const heal = T.Prestige.devourHeal();
      G.setHp(G.data.player.hp + Math.round(st.maxHp * heal));
      G.setMp(G.data.player.mp + Math.round(st.maxMp * heal));
      this.st.effects.text(p.x, p.y - 40, `+${Math.round(heal * 100)}% HP/MP`, '#c890ff', true);
      // Bước 13 — Bạo Thực Giả (Gluttony): Thôn Phệ tạo giáp ảo Ma Tố (devourShield × HP tối đa, 6 giây)
      const dsh = T.Prestige.add('devourShield');
      if (dsh > 0) { this.shieldMax = Math.max(this.shield, Math.round(st.maxHp * dsh)); this.shield = this.shieldMax; this.shieldT = 6; this.st.effects.text(p.x, p.y - 54, 'Giáp ảo Ma Tố', '#7DD3FC'); }
      this.st.effects.sparkle(p.x, p.y - 10, '#c890ff', 24, 20);
      // Điểm Đại Hiền Giả
      const pts = a.boss ? 30 : 5;
      G.addSagePoints(pts);
      // Mảnh Hồn Quái — luôn rơi
      const soul = `soul_${a.refId}`;
      if (T.DataTables.item(soul)) this.st.effects.drop('item', 1, a.x, a.y - 4, { itemId: soul });
      // Mở khoá kỹ năng đặc trưng của loài (100% nếu chưa học)
      if (m.absorb && m.absorb.skill && !G.hasSkill(m.absorb.skill)) G.absorbSkill(m.absorb.skill); // → thông báo Đại Hiền Giả
      else T.StoryEngine.announce(`Thôn Phệ ${m.name || ''} — phân tích hoàn tất.`, { icon: '👄', sub: `+${pts} điểm Đại Hiền Giả · Mảnh Hồn Quái`, dur: 1.8 });
      this.hitstop = 0.08;
      this.shake(a.boss ? 6 : 3, 0.2);
      this.addRage(10);
    }

    // ---------------- Hợp Kích ----------------
    canUnison() {
      return this.rage >= 100 && this.st && this.st.companions && this.st.companions.length > 0 && this.host.allowCombat;
    }
    unison() {
      if (!this.canUnison()) {
        if (this.st && (!this.st.companions || !this.st.companions.length)) T.toast('Cần ít nhất 1 đồng hành trong đội (Khu Đồng Hành).');
        else if (this.host.allowCombat) T.toast(`Nộ chưa đầy (${Math.floor(this.rage)}/100).`);
        return;
      }
      const G = T.GameState;
      const p = this.st.player;
      const comps = this.st.companions;
      const lead = T.DataTables.character(comps[0].refId) || {};
      const un = (lead.companion && lead.companion.unison) || { name: 'Hợp Kích', color: '#ffd86b' };
      let power = G.getStats().atk;
      comps.forEach((c, i) => {
        const a = (i / comps.length) * Math.PI * 2;
        c.x = p.x + Math.cos(a) * 18; c.y = p.y + Math.sin(a) * 12;
        c.anim.attack();
        power += T.Naming.companionStats(c.refId).atk * (T.Naming.isNamed(c.refId) ? T.Naming.bonus().unisonMult : 1);
      });
      const R = 84;
      this.st.vfx.spawn('vfx_unison', { x: p.x, y: p.y - 8, r: R, color: un.color });
      // Bước 25: chiêu Ultimate của thuộc hạ tách riêng — tự dùng khi Nộ RIÊNG của từng thuộc hạ đầy (CompanionAI)
      if (un.lightning) this.zones.push({ type: 'lightning', x: p.x, y: p.y - 8, radius: R * 0.7, color: un.color, t: 0, dur: 0.6 });
      for (const a of this._monsters()) {
        if (Math.hypot(a.x - p.x, a.y - p.y) > R + a.size[0] * 0.3) continue;
        this.damageMonster(a, Math.round(power * 3), { crit: true, knock: 260, big: true, from: p });
      }
      this._hitProps(p.x, p.y - 8, R);
      this.iframes = Math.max(this.iframes, 1);
      this.hitstop = 0.12;
      this.shake(7, 0.35);
      this.rage = 0;
      T.StoryEngine.announce(`Hợp Kích: ${un.name}!`, { title: 'Hợp Kích', icon: '⚡', dur: 1.6 });
    }

    /**
     * Bước 8.5: Hợp Kích → ult_<id> của từng đồng hành (đồng hành dẫn đầu to nhất, người sau trễ 0.18s).
     * Có hướng → bắn từ đồng hành về quái gần nhất; không hướng → nổ quanh Rimuru.
     */
    /** Bước 9: SFX kỹ năng theo nguyên tố (khớp HD VFX) + giọng Rimuru. */
    _skillSound(id, s) {
      if (!T.Audio) return;
      const BY_ID = { megiddo: 'ultimate_cast', black_flame_slash: 'skill_fire', dark_flame: 'skill_fire', black_lightning: 'skill_lightning', elemental_storm: 'skill_lightning', soul_reaper: 'attack_heavy', shadow_butterfly: 'attack_slash', shadow_motion: 'slime_dash', clone_decoy: 'slime_dash', labyrinth_summon: 'skill_lightning', sticky_thread: 'skill_poison', steel_thread: 'attack_slash', paralyzing_breath: 'skill_poison', ultrasonic_wave: 'skill_water' };
      const BY_EL = { water: 'skill_water', fire: 'skill_fire', lightning: 'skill_lightning', poison: 'skill_poison', dark: 'skill_poison', wind: 'skill_water' };
      if (id !== 'megiddo') T.Audio.sfx(BY_ID[id] || BY_EL[s.element] || 'skill_water');
      if (id !== 'megiddo') T.Voice.skill('rimuru'); // Megiddo: giọng Ultimate phát trong HDVFX.ultAt
    }

    _unisonHD(comps, p, R) {
      const HD = T.HDVFX;
      if (!HD) return;
      const tgt = this.nearestMonster(p.x, p.y, R * 1.6);
      comps.forEach((c, i) => {
        const ch = HD.charOf(c);
        if (!ch) return;
        const fire = () => {
          if (!this.st) return;
          // Bước 21: chiêu của ai xuất phát từ người đó — nhắm quái gần đồng đội đó nhất (không dùng vị trí Rimuru)
          const own = this.nearestMonster(c.x, c.y, R * 1.6) || (tgt && !tgt.dead ? tgt : null);
          const tx = own ? own.x : c.x + (p.aim ? p.aim.x : 0) * 70;
          const ty = own ? own.y - 8 : c.y - 8 + (p.aim ? p.aim.y : 1) * 50;
          HD.ultAt(this.st, ch, c, tx, ty, { size: i ? HD.SIZE.ultSmall : HD.SIZE.ultBig, burst: i === 0, voice: i === 0 }); // chỉ đồng hành dẫn đầu hô chiêu
        };
        if (i) this.after(0.18 * i, fire); else fire();
      });
    }

    usePotion() {
      const G = T.GameState;
      if (this.potionCd > 0) return;
      // Full Potion (Vesta, Chương 4): ưu tiên khi HP < 35% hoặc hết bình thường
      const s0 = G.getStats();
      if (G.countItem('full_potion') > 0 && G.data.player.hp < s0.maxHp && (G.data.player.hp < s0.maxHp * 0.35 || G.countItem(POTION_ID) <= 0)) {
        G.removeItem('full_potion', 1);
        G.setHp(s0.maxHp);
        this.potionCd = POTION_CD;
        const p = this.st.player;
        this.st.effects.sparkle(p.x, p.y - 10, '#9af0b0', 26, 22);
        this.st.effects.text(p.x, p.y - 34, 'FULL POTION!', '#9af0b0', true);
        return;
      }
      if (G.countItem(POTION_ID) <= 0) { T.toast('Hết Hồi Phục Dược! (Phòng Pha Chế: 2 Cỏ Hipokute → 1 bình)'); return; }
      if (G.data.player.hp >= G.getStats().maxHp) { T.toast('HP đã đầy.'); return; }
      G.removeItem(POTION_ID, 1);
      G.setHp(G.data.player.hp + 50);
      this.potionCd = POTION_CD;
      this.addBuff({ id: 'regen', icon: '✚', color: '#e24a5a', label: 'Hồi phục', dur: 4, regen: 3 });
      const p = this.st.player;
      this.st.effects.sparkle(p.x, p.y - 10, '#ff8a9a', 16, 18);
      this.st.effects.text(p.x, p.y - 34, '+50 HP', '#ff8a9a');
    }

    // ---------------- Cập nhật ----------------
    update(dt) {
      const G = T.GameState;
      this.time += dt;
      for (const k of Object.keys(this.cd)) this.cd[k] = Math.max(0, this.cd[k] - dt);
      this.potionCd = Math.max(0, this.potionCd - dt);
      this.iframes = Math.max(0, this.iframes - dt);
      this.shakeT = Math.max(0, this.shakeT - dt);
      this._fateT -= dt;
      // Hiệu ứng trễ
      if (this.delayed.length) {
        for (const d of this.delayed) d.t -= dt;
        const ready = this.delayed.filter((d) => d.t <= 0);
        this.delayed = this.delayed.filter((d) => d.t > 0);
        for (const d of ready) d.fn();
      }
      // Hộ Thuẫn Đại Hiền Giả
      if (this.shieldT > 0) { this.shieldT -= dt; if (this.shieldT <= 0) this.shield = 0; }
      const aegis = this.host.allowCombat && this.fate('sage_aegis');
      if (aegis) {
        this.aegisT += dt;
        if (this.aegisT >= aegis.interval) {
          this.aegisT = 0;
          this.shieldMax = Math.round(G.getStats().maxHp * aegis.ratio);
          this.shield = this.shieldMax;
          this.shieldT = aegis.dur;
          if (this.st && this.st.vfx) this.st.vfx.spawn('fx_burst', { x: this.st.player.x, y: this.st.player.y - 10, r: 16, color: '#8fdcff' });
        }
      } else this.aegisT = 0;

      this._regenAcc = (this._regenAcc || 0) + dt;
      if (this._regenAcc >= 1) {
        this._regenAcc -= 1;
        const st = G.getStats();
        if (G.data.player.mp < st.maxMp) G.setMp(G.data.player.mp + 2 + (st.mpRegen || 0) + T.Prestige.add('mpRegen'));
        for (const b of this.timed) if (b.regen && G.data.player.hp < st.maxHp) G.setHp(G.data.player.hp + b.regen);
      }
      for (const b of this.timed) b.t += dt;
      this.timed = this.timed.filter((b) => b.t < b.dur);
      if (!this.st) return;

      // Thôn Phệ đang hút
      if (this.devour) {
        const d = this.devour;
        d.t += dt;
        const k = Math.min(1, d.t / d.dur);
        const e = k * k;
        const p = this.st.player;
        d.target.x = d.sx + (p.x - d.sx) * e;
        d.target.y = d.sy + (p.y - 2 - d.sy) * e;
        d.target.fitSize = Math.max(4, d.baseH * (1 - 0.85 * e));
        d.target.flash = 0.6;
        if (k >= 1) this._finishDevour();
      }

      for (const a of this._monsters()) {
        const s = a.status;
        if (!s) continue;
        if (s.slow > 0) s.slow -= dt;
        if (s.stun > 0) s.stun -= dt;
        if (s.dot && s.dot.t > 0) {
          s.dot.t -= dt;
          s.dot.acc += dt;
          if (s.dot.acc >= 0.5) {
            s.dot.acc -= 0.5;
            const n = Math.ceil(s.dot.dps / 2);
            a.hp = Math.max(0, a.hp - n);
            a.flash = 0.5;
            this.st.effects.text(a.x, a.y - a.size[1] * 0.8, `${n}`, '#9ae05a');
            if (a.hp <= 0) this.host._killMonster(a);
          }
        }
      }

      // Đạn phe người chơi
      for (const pj of this.projectiles) {
        pj.t += dt;
        if (pj.homing) {
          // Tia phụ tự tìm mục tiêu
          let best = null, bd = 140;
          for (const a of this._monsters()) {
            if (pj.hit.has(a)) continue;
            const d = Math.hypot(a.x - pj.x, a.y - 8 - pj.y);
            if (d < bd) { bd = d; best = a; }
          }
          if (best) {
            const sp = Math.hypot(pj.vx, pj.vy);
            const want = Math.atan2(best.y - 8 - pj.y, best.x - pj.x);
            let cur = Math.atan2(pj.vy, pj.vx);
            let da = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
            cur += T.Utils.clamp(da, -7 * dt, 7 * dt);
            pj.vx = Math.cos(cur) * sp;
            pj.vy = Math.sin(cur) * sp;
          }
        }
        if (pj.vfx === 'vfx_water_blade') { (pj._tr || (pj._tr = [])).push({ x: pj.x, y: pj.y }); if (pj._tr.length > 6) pj._tr.shift(); } // Bước 20: dải bọt
        pj.x += pj.vx * dt;
        pj.y += pj.vy * dt;
        const tx = Math.floor(pj.x / 16), ty = Math.floor((pj.y + 8) / 16);
        if (pj.t > pj.life || (this.st.map.isSolidPx(pj.x, pj.y + 8) && !this.st.map.propAtTile(tx, ty))) pj.dead = true;
        if (Math.random() < 0.5) this.st.effects.sparkle(pj.x, pj.y + 8, pj.B.color, 1, 4);
        for (const a of this._monsters()) {
          if (pj.hit.has(a)) continue;
          if (Math.hypot(a.x - pj.x, a.y - 8 - pj.y) > pj.B.radius + a.size[0] * 0.3) continue;
          pj.hit.add(a);
          if (pj.vfx === 'vfx_water_blade') this.st.vfx.spawn('fx_water_splash', { x: a.x, y: a.y - 10, ang: Math.atan2(pj.vy, pj.vx) }); // Bước 20
          this.damageMonster(a, pj.dmg, { from: { x: pj.x - pj.vx, y: pj.y - pj.vy }, source: pj.source, knock: pj.knock, skill: pj.skill });
          this._applyStatus(a, pj.B.status, pj.dmg);
          if (--pj.pierce <= 0) { pj.dead = true; break; }
        }
        for (const pr of this.st.map.props) {
          if (!pr.def.destructible || pr.broken) continue;
          if (Math.hypot(pr.x - pj.x, pr.y - 8 - pj.y) > 10) continue;
          pr.hp -= 1; pr.flash = 1;
          if (pr.hp <= 0) this.host._breakProp(pr);
          pj.dead = true;
        }
        if (pj.dead && pj.B.explode) {
          this.zones.push({ type: 'ring', x: pj.x, y: pj.y, radius: pj.B.explode, color: pj.B.color, t: 0, dur: 0.4 });
          if (pj.vfx === 'vfx_black_flame') this.st.vfx.spawn('vfx_black_flame', { x: pj.x, y: pj.y + 8, r: pj.B.explode });
          for (const a of this._monsters()) {
            if (Math.hypot(a.x - pj.x, a.y - 8 - pj.y) < pj.B.explode + 6 && !pj.hit.has(a)) {
              this.damageMonster(a, Math.round(pj.dmg * 0.7), { from: pj, skill: pj.skill });
              this._applyStatus(a, pj.B.status, pj.dmg);
            }
          }
          this._hitProps(pj.x, pj.y, pj.B.explode);
          if (pj.skill) this._resonate(pj.x, pj.y, pj.B.explode, Math.round(pj.dmg * 0.7));
          this.st.effects.debris(pj.x, pj.y + 8, [pj.B.color, '#ffe08a', '#3a1a1a'], 10, 60);
          this.shake(3, 0.12);
        }
      }
      this.projectiles = this.projectiles.filter((p) => !p.dead);
      if (T.SkillsExtra) T.SkillsExtra.update(this, dt);
      for (const z of this.zones) z.t += dt;
      this.zones = this.zones.filter((z) => z.t < z.dur);
    }

    // ---------------- Vẽ (L3) ----------------
    draw(ctx, cam) {
      const S = Config.WORLD_SCALE;
      for (const pj of this.projectiles) { pj._cam = cam; T.VFX.drawProjectile(ctx, pj, cam.toScreen(pj.x, pj.y), S); }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const z of this.zones) {
        const p = cam.toScreen(z.x, z.y);
        const k = z.t / z.dur;
        if (T.Sakuga && T.Sakuga.zone && T.Sakuga.zone(ctx, z, p, S)) continue; // Bước 20: Megiddo / Hắc Lôi sakuga
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = z.color;
        ctx.fillStyle = z.color;
        if (z.type === 'cone') {
          ctx.globalAlpha = (1 - k) * 0.45;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.arc(p.x, p.y, z.range * S * (0.6 + k * 0.4), z.ang - z.arc / 2, z.ang + z.arc / 2);
          ctx.closePath();
          ctx.fill();
        } else if (z.type === 'ring') {
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, z.radius * S * (0.4 + k * 0.6), 0, Math.PI * 2);
          ctx.stroke();
        } else if (z.type === 'beam') {
          // Megiddo: cột sáng trời giáng
          const w = z.radius * S * (1 - k * 0.6);
          const g = ctx.createLinearGradient(p.x, p.y - 400, p.x, p.y);
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(1, z.color);
          ctx.fillStyle = g;
          ctx.fillRect(p.x - w / 2, p.y - 400, w, 400);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(p.x - w / 6, p.y - 400, w / 3, 400);
          ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 1.2, w * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        } else if (z.type === 'lightning') {
          ctx.lineWidth = 4;
          for (let b = 0; b < 2; b++) {
            ctx.beginPath();
            let x = p.x + (Math.random() - 0.5) * 30, y = p.y - 260;
            ctx.moveTo(x, y);
            while (y < p.y) { y += 26; x += (Math.random() - 0.5) * 40; ctx.lineTo(x, y); }
            ctx.stroke();
          }
          ctx.globalAlpha = (1 - k) * 0.35;
          ctx.beginPath(); ctx.arc(p.x, p.y, z.radius * S, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  CombatSystem.SKILL_BEHAVIOURS = SKILL_BEHAVIOURS;
  CombatSystem.EXECUTE_RATIO = EXECUTE_RATIO;
  T.CombatSystem = CombatSystem;
})();
