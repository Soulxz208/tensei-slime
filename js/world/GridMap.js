/**
 * GridMap.js — Bản đồ lưới 16×16 dùng chung cho Phụ Bản & Làng Hub
 * ----------------------------------------------------------------
 *   cell[]   : 0 = tường/khoảng trống · 1 = sàn đi được · 2 = nước (không đi được)
 *   ground[] : ID tile nền (L0) cho ô sàn/nước
 *   props[]  : vật thể L1 (thùng, chum, đá ma thạch, rương, cây, công trình...)
 *   doors[]  : cửa chặn hành lang khi phòng đang khoá (Soul Knight)
 *
 * Tường 2.5D tự suy ra từ cell:
 *   ô tường có ô SÀN ngay bên dưới → mặt đứng (wallFront) + đổ bóng xuống sàn
 *   ô tường cạnh sàn / trên mặt đứng → mặt trên (wallTop)
 *   còn lại → khoảng tối (void)
 * buildCaches() vẽ sẵn L0 (nền + bóng) và L1-tĩnh (tường) ra canvas 1x.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const TILE = T.Config.TILE;

  class GridMap {
    constructor(w, h, theme) {
      this.w = w;
      this.h = h;
      this.theme = theme;
      this.pxW = w * TILE;
      this.pxH = h * TILE;
      this.cell = new Uint8Array(w * h);
      this.ground = new Array(w * h).fill(null);
      this.props = [];
      this.propGrid = new Map(); // idx → prop (ô bị chiếm bởi prop đặc)
      this.doors = [];
      this.doorGrid = new Map(); // idx → door
      this.rooms = [];
      this.wallTopId = null;
      this.wallFrontId = null;
      this.voidColor = '#000';
      this.groundCache = null;
      this.wallCache = null;
      this.colliders = []; // Bước 8.3: hitbox chữ nhật px 1x (công trình Tempest — collision_box_1x)
      this.groundStyle = null; // Bước 8.3: bộ vẽ nền GroundArt ('village' | 'cave' | 'ember' | 'swamp' | 'steppe' | 'marble')
      this.groundVariant = 0;
      this.fxPoints = []; // điểm chi tiết động trên nền (sóng, bọt khí, than hồng, hạt Ma Tố)
    }

    idx(tx, ty) { return ty * this.w + tx; }
    inside(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
    getCell(tx, ty) { return this.inside(tx, ty) ? this.cell[this.idx(tx, ty)] : 0; }
    setFloor(tx, ty, groundId) {
      if (!this.inside(tx, ty)) return;
      const i = this.idx(tx, ty);
      this.cell[i] = 1;
      this.ground[i] = groundId;
    }
    setWater(tx, ty, groundId) {
      if (!this.inside(tx, ty)) return;
      const i = this.idx(tx, ty);
      this.cell[i] = 2;
      this.ground[i] = groundId;
    }
    isFloor(tx, ty) { return this.getCell(tx, ty) === 1; }

    /** Ô có chặn di chuyển không (tường, nước, prop đặc, cửa đóng). */
    isSolidTile(tx, ty) {
      if (this.getCell(tx, ty) !== 1) return true;
      const i = this.idx(tx, ty);
      const p = this.propGrid.get(i);
      if (p && p.solid) return true;
      const d = this.doorGrid.get(i);
      return !!(d && d.closed);
    }
    isSolidPx(px, py) {
      for (const c of this.colliders) if (px >= c.x && px < c.x + c.w && py >= c.y && py < c.y + c.h) return true;
      return this.isSolidTile(Math.floor(px / TILE), Math.floor(py / TILE));
    }

    /** 'front' | 'top' | null (void) cho ô tường. */
    wallKind(tx, ty) {
      if (this.getCell(tx, ty) !== 0) return null;
      if (this.getCell(tx, ty + 1) !== 0) return 'front';
      for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (this.getCell(tx + dx, ty + dy) !== 0) return 'top';
      }
      return null;
    }

    // ---------------- Prop ----------------
    /**
     * Thêm prop theo ID trong tilesets.json. (tx, ty) = ô góc trên-trái footprint.
     * Neo vẽ: đáy-giữa footprint.
     */
    addProp(tileId, tx, ty, extra = {}) {
      const def = T.DataTables.tile(tileId) || {};
      const [fw, fh] = def.footprint || extra.footprint || [1, 1];
      const prop = {
        id: tileId,
        sprite: tileId,
        def,
        tx, ty, fw, fh,
        x: (tx + fw / 2) * TILE,
        y: (ty + fh) * TILE,
        solid: extra.solid !== undefined ? extra.solid : !!def.solid,
        hp: def.hp || 0,
        broken: false,
        opened: false,
        flash: 0,
        ...extra,
      };
      this.props.push(prop);
      if (prop.solid) this._occupy(prop, true);
      return prop;
    }
    _occupy(prop, on) {
      for (let y = 0; y < prop.fh; y++) for (let x = 0; x < prop.fw; x++) {
        const i = this.idx(prop.tx + x, prop.ty + y);
        if (on) this.propGrid.set(i, prop);
        else if (this.propGrid.get(i) === prop) this.propGrid.delete(i);
      }
    }
    setPropSolid(prop, solid) {
      prop.solid = solid;
      this._occupy(prop, solid);
    }
    propAtTile(tx, ty) {
      return this.propGrid.get(this.idx(tx, ty)) || null;
    }
    tileFree(tx, ty) {
      return this.isFloor(tx, ty) && !this.propGrid.has(this.idx(tx, ty)) && !this.props.some((p) => p.tx === tx && p.ty === ty);
    }

    // ---------------- Cửa ----------------
    addDoor(tiles, roomId, orient) {
      const door = { id: this.doors.length, tiles, roomId, orient, closed: false, anim: 0 };
      this.doors.push(door);
      for (const [x, y] of tiles) this.doorGrid.set(this.idx(x, y), door);
      return door;
    }

    roomAtTile(tx, ty) {
      return this.rooms.find((r) => tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1) || null;
    }

    // ---------------- Cache L0 / L1-tĩnh ----------------
    buildCaches() {
      const TA = T.TileArt;
      const g0c = document.createElement('canvas');
      g0c.width = this.pxW;
      g0c.height = this.pxH;
      const g0 = g0c.getContext('2d');
      const g1c = document.createElement('canvas');
      g1c.width = this.pxW;
      g1c.height = this.pxH;
      const g1 = g1c.getContext('2d');
      g0.imageSmoothingEnabled = g1.imageSmoothingEnabled = false;

      // L0: nền
      g0.fillStyle = this.voidColor;
      g0.fillRect(0, 0, this.pxW, this.pxH);
      // Bước 8.3: nền vẽ thủ tục 2.5D (GroundArt) — pre-render 1 lần ra canvas offscreen
      const painted = this.groundStyle && T.GroundArt && T.GroundArt.paint(g0, this);
      if (!painted) for (let ty = 0; ty < this.h; ty++) for (let tx = 0; tx < this.w; tx++) {
        const i = this.idx(tx, ty);
        if (this.cell[i] === 0 || !this.ground[i]) continue;
        const v = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        g0.drawImage(TA.get(this.ground[i], v % 4), tx * TILE, ty * TILE);
      }
      // Bóng đổ 2.5D: tường mặt đứng phía trên đổ bóng xuống sàn, tường bên trái đổ mép
      if (!painted) for (let ty = 0; ty < this.h; ty++) for (let tx = 0; tx < this.w; tx++) {
        if (this.getCell(tx, ty) === 0) continue;
        const x = tx * TILE, y = ty * TILE;
        if (this.getCell(tx, ty - 1) === 0) {
          const alphas = [0.42, 0.32, 0.22, 0.14, 0.07];
          alphas.forEach((a, k) => { g0.fillStyle = `rgba(0,0,10,${a})`; g0.fillRect(x, y + k, TILE, 1); });
        }
        if (this.getCell(tx - 1, ty) === 0) {
          g0.fillStyle = 'rgba(0,0,10,0.22)';
          g0.fillRect(x, y, 2, TILE);
        }
      }

      // L1-tĩnh: tường 2.5D — Bước 17: Làng / Rừng Jura dùng "bức tường rừng" cây tán tròn (SunnyArt)
      const forest = this.groundStyle && ((T.SunnyArt && T.SunnyArt.paintWalls(g1, this)) || (T.DungeonArt && T.DungeonArt.paintWalls(g1, this)));
      if (!forest) for (let ty = 0; ty < this.h; ty++) for (let tx = 0; tx < this.w; tx++) {
        const kind = this.wallKind(tx, ty);
        if (!kind) continue;
        const v = ((tx * 83492791) ^ (ty * 2971215073)) >>> 0;
        const id = kind === 'front' ? this.wallFrontId : this.wallTopId;
        if (id) g1.drawImage(TA.get(id, v % 3), tx * TILE, ty * TILE);
        // Viền tối giữa mặt trên và khoảng trống
        if (kind === 'top' && !this.wallKind(tx, ty - 1) && this.getCell(tx, ty - 1) === 0) {
          g1.fillStyle = 'rgba(0,0,0,0.35)';
          g1.fillRect(tx * TILE, ty * TILE, TILE, 1);
        }
      }
      this.groundCache = g0c;
      this.wallCache = g1c;
    }

    // ---------------- Sương mù minimap (Fog-of-War) ----------------
    /** Canvas 1 px / ô; chỉ tô những ô đã khám phá. */
    _miniCanvas() {
      if (!this.mini) {
        this.mini = document.createElement('canvas');
        this.mini.width = this.w;
        this.mini.height = this.h;
        this.seen = new Uint8Array(this.w * this.h);
      }
      return this.mini;
    }
    _paintSeen(tx, ty, g) {
      const i = this.idx(tx, ty);
      if (this.seen[i]) return;
      const c = this.cell[i];
      if (c === 0 && !this.wallKind(tx, ty)) return;
      this.seen[i] = 1;
      g.fillStyle = c === 1 ? this.miniFloor || '#8a8f9c' : c === 2 ? '#4a6a8a' : '#3a3d48';
      g.fillRect(tx, ty, 1, 1);
    }
    /** Khám phá vùng tròn bán kính r ô quanh (tx, ty). */
    reveal(tx, ty, r = 5) {
      const g = this._miniCanvas().getContext('2d');
      for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
        if (!this.inside(x, y) || (x - tx) * (x - tx) + (y - ty) * (y - ty) > r * r) continue;
        this._paintSeen(x, y, g);
      }
    }
    /** Khám phá toàn bộ 1 phòng (+ viền tường). */
    revealRoom(r) {
      const g = this._miniCanvas().getContext('2d');
      for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) if (this.inside(x, y)) this._paintSeen(x, y, g);
    }
    revealAll() {
      const g = this._miniCanvas().getContext('2d');
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this._paintSeen(x, y, g);
    }
    isSeen(tx, ty) {
      return !!(this.seen && this.inside(tx, ty) && this.seen[this.idx(tx, ty)]);
    }

    /** BFS đường đi theo ô (dùng cho chấm dẫn đường). */
    findPath(sx, sy, gx, gy, maxNodes = 6000) {
      if (!this.inside(gx, gy)) return null;
      const key = (x, y) => y * this.w + x;
      const prev = new Map();
      const q = [[sx, sy]];
      prev.set(key(sx, sy), -1);
      let n = 0;
      while (q.length && n++ < maxNodes) {
        const [x, y] = q.shift();
        if (x === gx && y === gy) {
          const path = [];
          let k = key(x, y);
          while (k !== -1) { path.push([k % this.w, Math.floor(k / this.w)]); k = prev.get(k); }
          return path.reverse();
        }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          const k2 = key(nx, ny);
          if (prev.has(k2) || !this.inside(nx, ny)) continue;
          if (this.getCell(nx, ny) !== 1) continue;
          const d = this.doorGrid.get(k2);
          if (d && d.closed) continue;
          const p = this.propGrid.get(k2);
          if (p && p.solid && !(nx === gx && ny === gy)) continue;
          prev.set(k2, key(x, y));
          q.push([nx, ny]);
        }
      }
      return null;
    }
  }

  T.GridMap = GridMap;
})();
