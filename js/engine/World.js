/**
 * World.js — TileMap (greybox), Camera, Actor
 * --------------------------------------------
 * Đơn vị thế giới = pixel 1x (1 ô = 16 px). Khi vẽ nhân với WORLD_SCALE.
 *
 * [HOOK BƯỚC 2]
 *   - TileMap.generate(): thay bằng DungeonGenerator kiểu Soul Knight
 *     (phòng + hành lang, cửa khoá khi combat) và tileset thật.
 *   - Actor.updateAI(): thay "wander" bằng AI chiến đấu theo monster.ai.
 *   - Actor.hp / takeHit(): đã có khung tối thiểu, CombatSystem sẽ dùng.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config, Utils } = T;
  const TILE = Config.TILE;

  // ---------------- RNG có seed (bản đồ ổn định giữa các lần vào) ----------------
  // Băm chuỗi (FNV-1a) → mulberry32: ổn định theo seed, phân bố đều
  function seededRng(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
    let a = h >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const THEMES = {
    cave:      { floor: ['#23263a', '#24283c', '#222538'], wall: '#0e0f1a', wallTop: '#3a3f5c', speck: '#4b5578', crystal: '#4fd0ff' },
    forest:    { floor: ['#24442c', '#25462e', '#23422b'], wall: '#14261a', wallTop: '#2f5a37', speck: '#3f7a4a', crystal: '#ffe07a' },
    village:   { floor: ['#4f8a45', '#518c47', '#4d8843'], wall: '#5a3d28', wallTop: '#a8743f', speck: '#6fae5d', crystal: '#ffd36b', path: '#a68b5b' },
    labyrinth: { floor: ['#2b2236', '#2d2438', '#2a2134'], wall: '#120c1a', wallTop: '#5a3f7a', speck: '#6c4f90', crystal: '#d78bff' },
  };

  // ---------------- TileMap ----------------
  // 0 = sàn, 1 = tường/vật cản, 2 = đường đất (sàn), 3 = trang trí phát sáng (sàn)
  class TileMap {
    constructor(w, h, theme) {
      this.w = w;
      this.h = h;
      this.theme = THEMES[theme] ? theme : 'cave';
      this.tiles = new Uint8Array(w * h);
      this.pxW = w * TILE;
      this.pxH = h * TILE;
    }
    get(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return 1;
      return this.tiles[ty * this.w + tx];
    }
    set(tx, ty, v) {
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return;
      this.tiles[ty * this.w + tx] = v;
    }
    isSolidPx(px, py) {
      return this.get(Math.floor(px / TILE), Math.floor(py / TILE)) === 1;
    }

    /** Sinh bản đồ greybox theo theme. reserved = các ô [tx,ty] phải để trống. */
    static generate(theme, w, h, seed, reserved = []) {
      const map = new TileMap(w, h, theme);
      const rnd = seededRng(seed);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const border = x === 0 || y === 0 || x === w - 1 || y === h - 1;
        map.set(x, y, border ? 1 : 0);
      }
      if (theme === 'village') {
        // Đường đất hình chữ thập + vài "nhà" (khối đặc)
        const cy = Math.floor(h / 2), cx = Math.floor(w / 2);
        for (let x = 1; x < w - 1; x++) { map.set(x, cy, 2); map.set(x, cy + 1, 2); }
        for (let y = 1; y < h - 1; y++) { map.set(cx, y, 2); map.set(cx + 1, y, 2); }
        const houses = [[4, 3, 5, 3], [w - 10, 3, 5, 3], [4, h - 6, 5, 3], [w - 10, h - 6, 5, 3], [cx - 7, 3, 4, 2]];
        for (const [hx, hy, hw, hh] of houses) for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) map.set(x, y, 1);
      } else {
        // Cụm đá / cột ngẫu nhiên
        const clusters = Math.floor((w * h) / (theme === 'labyrinth' ? 40 : 55));
        for (let i = 0; i < clusters; i++) {
          const x = 2 + Math.floor(rnd() * (w - 4));
          const y = 2 + Math.floor(rnd() * (h - 4));
          const n = theme === 'labyrinth' ? 1 : 1 + Math.floor(rnd() * 3);
          for (let k = 0; k < n; k++) map.set(x + Math.floor(rnd() * 2), y + Math.floor(rnd() * 2), 1);
        }
        // Tinh thể phát sáng trang trí
        for (let i = 0; i < Math.floor((w * h) / 70); i++) {
          const x = 1 + Math.floor(rnd() * (w - 2)), y = 1 + Math.floor(rnd() * (h - 2));
          if (map.get(x, y) === 0) map.set(x, y, 3);
        }
      }
      // Dọn trống quanh các điểm đặt sẵn
      for (const [rx, ry] of reserved) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const tx = rx + dx, ty = ry + dy;
          if (tx > 0 && ty > 0 && tx < w - 1 && ty < h - 1 && map.get(tx, ty) === 1) map.set(tx, ty, 0);
        }
      }
      return map;
    }

    draw(ctx, cam) {
      const S = Config.WORLD_SCALE;
      const ts = TILE * S;
      const pal = THEMES[this.theme];
      const x0 = Math.max(0, Math.floor(cam.x / TILE));
      const y0 = Math.max(0, Math.floor(cam.y / TILE));
      const x1 = Math.min(this.w - 1, Math.ceil((cam.x + Config.VIEW_W / S) / TILE));
      const y1 = Math.min(this.h - 1, Math.ceil((cam.y + Config.VIEW_H / S) / TILE));
      const t = performance.now() / 1000;
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          const v = this.get(tx, ty);
          const sx = Math.round((tx * TILE - cam.x) * S);
          const sy = Math.round((ty * TILE - cam.y) * S);
          const hsh = (tx * 73856093) ^ (ty * 19349663);
          if (v === 1) {
            ctx.fillStyle = pal.wall;
            ctx.fillRect(sx, sy, ts, ts);
            ctx.fillStyle = pal.wallTop;
            ctx.fillRect(sx, sy, ts, Math.round(ts * 0.6));
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.fillRect(sx, sy + Math.round(ts * 0.6) - S, ts, S);
          } else {
            ctx.fillStyle = v === 2 && pal.path ? pal.path : pal.floor[Math.abs(hsh) % pal.floor.length];
            ctx.fillRect(sx, sy, ts, ts);
            if ((hsh & 7) === 0) {
              ctx.fillStyle = pal.speck;
              ctx.fillRect(sx + ((hsh >> 3) & 7) * S * 1.5, sy + ((hsh >> 6) & 7) * S * 1.5, S * 2, S);
            }
            if (v === 3) {
              const glow = 0.55 + 0.45 * Math.sin(t * 2 + tx);
              ctx.globalAlpha = glow;
              ctx.fillStyle = pal.crystal;
              ctx.fillRect(sx + 7 * S, sy + 5 * S, 2 * S, 5 * S);
              ctx.fillRect(sx + 5 * S, sy + 8 * S, 2 * S, 3 * S);
              ctx.globalAlpha = 1;
            }
          }
        }
      }
    }
  }

  // ---------------- Camera ----------------
  class Camera {
    constructor() {
      this.x = 0;
      this.y = 0;
    }
    follow(tx, ty, map, dt, snap = false) {
      const S = Config.WORLD_SCALE;
      const vw = Config.VIEW_W / S, vh = Config.VIEW_H / S;
      let nx = tx - vw / 2, ny = ty - vh / 2;
      if (map) {
        nx = map.pxW <= vw ? (map.pxW - vw) / 2 : Utils.clamp(nx, 0, map.pxW - vw);
        ny = map.pxH <= vh ? (map.pxH - vh) / 2 : Utils.clamp(ny, 0, map.pxH - vh);
      }
      const k = snap ? 1 : 1 - Math.exp(-dt * 8);
      this.x += (nx - this.x) * k;
      this.y += (ny - this.y) * k;
    }
    toScreen(wx, wy) {
      const S = Config.WORLD_SCALE;
      return { x: (wx - this.x) * S, y: (wy - this.y) * S };
    }
  }

  // ---------------- Actor ----------------
  let nextUid = 1;
  class Actor {
    /**
     * @param {object} o { modelId, x, y, name, kind: 'player'|'monster'|'npc'|'story', speed, weaponSprite, ai, data }
     */
    constructor(o) {
      this.uid = nextUid++;
      this.kind = o.kind || 'npc';
      this.refId = o.refId || null; // id trong DataTables (monster/character)
      this.modelId = o.modelId;
      this.name = o.name || o.modelId;
      this.x = o.x;
      this.y = o.y;
      this.speed = o.speed || 40; // px/s (1x)
      this.weaponSprite = o.weaponSprite || null;
      this.ai = o.ai || 'idle';
      this.data = o.data || {};
      this.showLabel = o.showLabel;
      this.fitSize = o.fitSize || null; // vẽ sprite theo kích thước chuẩn khác (vd sprite 32 làm boss 48)
      this.showHp = false;
      this.anim = new T.Animator(this.modelId);
      this.home = { x: o.x, y: o.y };
      this.wanderTimer = Math.random() * 2;
      this.wanderDir = { x: 0, y: 0 };
      this.flash = 0;
      this.hidden = false;
      // [HOOK BƯỚC 2] chỉ số chiến đấu
      this.hp = o.hp || 1;
      this.maxHp = o.hp || 1;
    }

    get size() {
      return T.AssetRegistry.getSize(this.modelId);
    }

    setModel(id) {
      this.modelId = id;
      this.anim.setModel(id);
    }

    /** Di chuyển có va chạm (hộp chân 10×5 px). Trả về true nếu có di chuyển. */
    moveBy(dx, dy, map) {
      const k = this.hitScale || 1; // Slime: hitbox nhỏ hơn 40% (hitScale 0.6)
      const hw = 5 * k, hh = 3 * k;
      const blocked = (x, y) =>
        map && (map.isSolidPx(x - hw, y - hh) || map.isSolidPx(x + hw, y - hh) || map.isSolidPx(x - hw, y) || map.isSolidPx(x + hw, y));
      let moved = false;
      if (dx && !blocked(this.x + dx, this.y)) { this.x += dx; moved = true; }
      if (dy && !blocked(this.x, this.y + dy)) { this.y += dy; moved = true; }
      return moved;
    }

    /** AI tối giản cho Bước 1: đứng yên / đi lang thang quanh điểm gốc. */
    updateAI(dt, map) {
      if (this.ai === 'ext') return; // AI do EnemyAI / CompanionAI điều khiển từ bên ngoài
      if (this.ai === 'follow' && this.followTarget) return this._follow(dt, map);
      if (this.ai === 'chase' && this.chaseTarget) return this._chase(dt, map);
      if (this.ai === 'idle' || this.ai === 'story_npc' || this.anim.isPlayingAttack()) {
        if (!this.anim.isPlayingAttack()) this.anim.play('idle');
        return;
      }
      // wander | wander_chase | ranged | boss_pattern → tạm thời đều "wander"
      // [HOOK BƯỚC 2] switch (this.ai) { case 'wander_chase': ... }
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = 1 + Math.random() * 2.2;
        if (Math.random() < 0.4) {
          this.wanderDir = { x: 0, y: 0 };
        } else {
          const toHomeX = this.home.x - this.x, toHomeY = this.home.y - this.y;
          const far = Math.hypot(toHomeX, toHomeY) > 48;
          const a = far ? Math.atan2(toHomeY, toHomeX) : Math.random() * Math.PI * 2;
          this.wanderDir = { x: Math.cos(a), y: Math.sin(a) };
        }
      }
      const { x, y } = this.wanderDir;
      if (x || y) {
        this.anim.face(x, y);
        const moved = this.moveBy(x * this.speed * dt, y * this.speed * dt, map);
        this.anim.play(moved ? 'walk' : 'idle');
        if (!moved) this.wanderTimer = 0;
      } else {
        this.anim.play('idle');
      }
    }

    /** Đồng hành đi theo sau người chơi (Bước 2: chưa chiến đấu). */
    _follow(dt, map) {
      const tg = this.followTarget;
      // Bước 16: đi tới ô của mình trong đội hình tam giác (CompanionAI.formationPoint), không dồn vào 1 chỗ
      const [gx, gy] = T.CompanionAI ? T.CompanionAI.formationPoint(tg, this.slot || 0) : [tg.x - 12, tg.y + 4];
      const d = Math.hypot(gx - this.x, gy - this.y);
      if (d > 220) { this.x = gx; this.y = gy; return; }
      const moving = this._fMoving ? d > 4 : d > 12; // trễ nhẹ: không giật đi/đứng liên tục
      this._fMoving = moving;
      if (moving) {
        const dx = (gx - this.x) / d, dy = (gy - this.y) / d;
        this.anim.face(dx, dy);
        const sp = Math.min(d / dt, this.speed * (d > 60 ? 1.5 : d > 24 ? 1.15 : 0.9));
        if (!this.moveBy(dx * sp * dt, dy * sp * dt, map)) { this.x += dx * sp * dt; this.y += dy * sp * dt; }
        this.anim.play('walk');
      } else {
        this.anim.play('idle');
        if (tg.aim) this.anim.face(tg.aim.x, tg.aim.y);
      }
    }

    /**
     * Quái đuổi theo người chơi khi phòng bị khoá.
     * Sát thương lên người chơi: DungeonRunScene gắn anim.onAttackFrame → CombatSystem.damagePlayer.
     */
    _chase(dt, map) {
      const tg = this.chaseTarget;
      this.attackCd = Math.max(0, (this.attackCd || 0) - dt);
      if (this.anim.isPlayingAttack()) return;
      const st = this.status || {};
      if (st.stun > 0) { this.anim.play('idle'); return; } // Tê liệt
      const spd = this.speed * (st.slow > 0 ? 0.5 : 1); // Tơ Dính làm chậm
      if (this.knock) {
        this.moveBy(this.knock.x * dt, this.knock.y * dt, map);
        this.knock.x *= 0.85; this.knock.y *= 0.85;
        if (Math.abs(this.knock.x) + Math.abs(this.knock.y) < 4) this.knock = null;
        return;
      }
      const d = Math.hypot(tg.x - this.x, tg.y - this.y);
      const reach = 14 + this.size[0] * 0.25;
      if (d <= reach) {
        this.anim.face(tg.x - this.x, tg.y - this.y);
        if (this.attackCd <= 0) { this.anim.attack(); this.attackCd = 1.3 + Math.random() * 0.6; }
        else this.anim.play('idle');
        return;
      }
      const dx = (tg.x - this.x) / d, dy = (tg.y - this.y) / d;
      this.anim.face(dx, dy);
      // trượt dọc tường nếu bị chặn
      if (!this.moveBy(dx * spd * dt, dy * spd * dt, map)) this.moveBy(-dy * spd * dt * 0.7, dx * spd * dt * 0.7, map);
      this.anim.play('walk');
    }

    update(dt, map) {
      if (this.kind !== 'player') this.updateAI(dt, map);
      this.anim.update(dt);
      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 12.5); // chớp trắng ~80ms
    }

    draw(ctx, cam, vfx) {
      if (this.hidden) return;
      const p = cam.toScreen(this.x, this.y);
      const ga = ctx.globalAlpha;
      if (this.alpha !== undefined) ctx.globalAlpha = ga * this.alpha; // Phân Thân (Bước 7)
      T.SpriteRenderer.drawActor(ctx, {
        modelId: this.modelId,
        x: p.x,
        y: p.y,
        scale: Config.WORLD_SCALE,
        view: this.anim.view,
        flipX: this.anim.flipX,
        state: this.anim.state,
        frame: this.anim.frame,
        weaponSprite: this.weaponSprite,
        label: this.name,
        showLabel: this.showLabel,
        flash: this.flash,
        fitSize: this.fitSize,
        vfx,
      });
      ctx.globalAlpha = ga;
      if (this.showHp && this.hp < this.maxHp && this.hp > 0) {
        const S = Config.WORLD_SCALE;
        const fl = T.AssetRegistry.has(this.modelId) ? T.AssetRegistry.footLine(this.modelId) : this.size[1];
        const h = fl * (this.fitSize ? this.fitSize / this.size[1] : 1) * S;
        const w = 36;
        const x = Math.round(p.x - w / 2), y = Math.round(p.y - h - 8);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(x, y, w, 5);
        ctx.fillStyle = '#e24a5a';
        ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * (this.hp / this.maxHp)), 3);
      }
    }

    distTo(other) {
      return Math.hypot(other.x - this.x, other.y - this.y);
    }
  }

  T.TileMap = TileMap;
  T.Camera = Camera;
  T.Actor = Actor;
  T.seededRng = seededRng;
})();
