/**
 * ProceduralDungeonGenerator.js — Sinh 1 tầng phụ bản kiểu Soul Knight
 * --------------------------------------------------------------------
 * Bố cục: lưới ô lớn GC×GR (mỗi ô 22×20 tile). Đi ngẫu nhiên qua các ô để tạo
 * CHUỖI phòng chính (Phòng Đầu → Phòng Chiến Đấu … → Phòng Cuối), gắn thêm 1
 * PHÒNG PHỤ (Rương Báu) vào giữa chuỗi. Tổng 3–4 phòng / tầng.
 * Các phòng nối nhau bằng hành lang rộng 3 ô; mỗi đầu hành lang có 1 "cửa"
 * đóng lại khi phòng chiến đấu bị khoá. Từ phòng cuối mở 1 HÀNH LANG THOÁT
 * dẫn tới hốc nhỏ chứa Vùng Sáng Chuyển Tầng (jura_portal_next).
 *
 *   generate({ theme, seed, floor, rooms:[min,max], prologue, monsters, boss, lastFloor })
 *   → { map: GridMap, start:{x,y}, portal:{tx,ty,x,y}, rooms, chest, prologueRoom, seed }
 *
 * Mọi ngẫu nhiên đi qua RNG có seed → cùng seed = cùng map (dùng cho "Tiếp Tục").
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const TILE = T.Config.TILE;

  const CW = 22, CH = 20; // kích thước 1 ô lớn (tile)
  const GC = 4, GR = 3; // số ô lớn
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function weightedPick(rng, ids, weights) {
    if (!weights) return ids[Math.floor(rng() * ids.length)];
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    for (let i = 0; i < ids.length; i++) { r -= weights[i]; if (r <= 0) return ids[i]; }
    return ids[0];
  }

  const ProceduralDungeonGenerator = {
    CW, CH, GC, GR,

    generate(opts) {
      const seed = String(opts.seed);
      const rng = T.seededRng(seed);
      const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
      const theme = T.DataTables.theme(opts.theme) || T.DataTables.theme('jura');
      if (opts.arena) return this._arena(opts, rng, ri, theme, seed); // chế độ phòng thủ (Bước 6)
      const [rmin, rmax] = opts.rooms || [3, 4];
      const total = T.Utils.clamp(ri(rmin, rmax), 3, 4);

      // ---------- 1) Bố cục ô lớn ----------
      let layout = null;
      for (let attempt = 0; attempt < 200 && !layout; attempt++) layout = this._layout(rng, total);
      if (!layout) layout = { main: [[0, 1], [1, 1], [2, 1]], side: { cell: [1, 0], parent: 1 }, exitDir: [1, 0] };

      const map = new T.GridMap(GC * CW, GR * CH, opts.theme);
      map.groundStyle = opts.groundStyle || null; // Bước 8.3: nền GroundArt theo chủ đề chương
      map.groundVariant = opts.groundVariant || 0;
      map.wallTopId = theme.wallTop;
      map.wallFrontId = theme.wallFront;
      map.voidColor = theme.void || '#000';
      const floorId = () => weightedPick(rng, theme.floor, theme.floorWeights);

      // ---------- 2) Phòng ----------
      const mkRoom = (cell, type, idx) => {
        let w = 2 * ri(5, 7) + 1, h = 2 * ri(4, 6) + 1; // 11–15 × 9–13
        if (type === 'treasure') { w = 9; h = 9; }
        if (type === 'start' && opts.prologue) { w = 15; h = 13; }
        if (type === 'boss') { w = 17; h = 13; }
        const cx = cell[0] * CW + Math.floor(CW / 2) + ri(-1, 1);
        const cy = cell[1] * CH + Math.floor(CH / 2) + ri(-1, 1);
        const r = {
          id: idx, cell, type,
          x0: cx - Math.floor(w / 2), y0: cy - Math.floor(h / 2),
          x1: cx + Math.floor(w / 2), y1: cy + Math.floor(h / 2),
          cx, cy, doors: [], spawns: [], cleared: type === 'start' || type === 'treasure', visited: false,
        };
        for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) map.setFloor(x, y, floorId());
        return r;
      };
      const rooms = [];
      layout.main.forEach((cell, i) => {
        let type = 'combat';
        if (i === 0) type = 'start';
        else if (i === layout.main.length - 1 && opts.boss && opts.lastFloor) type = 'boss';
        rooms.push(mkRoom(cell, type, rooms.length));
      });
      const sideRoom = mkRoom(layout.side.cell, 'treasure', rooms.length);
      rooms.push(sideRoom);
      map.rooms = rooms;

      // ---------- 3) Hành lang + cửa ----------
      const corridorFloor = theme.floorAccent || null;
      const connect = (A, B) => {
        const dx = B.cell[0] - A.cell[0], dy = B.cell[1] - A.cell[1];
        if (dx !== 0) {
          const [L, R] = dx > 0 ? [A, B] : [B, A];
          const lo = Math.max(L.y0 + 1, R.y0 + 1), hi = Math.min(L.y1 - 1, R.y1 - 1);
          const c = lo <= hi ? Math.round((lo + hi) / 2) : Math.round((L.cy + R.cy) / 2);
          for (let x = L.x1 + 1; x < R.x0; x++) for (let y = c - 1; y <= c + 1; y++) map.setFloor(x, y, corridorFloor || floorId());
          L.doors.push(map.addDoor([[L.x1 + 1, c - 1], [L.x1 + 1, c], [L.x1 + 1, c + 1]], L.id, 'v'));
          R.doors.push(map.addDoor([[R.x0 - 1, c - 1], [R.x0 - 1, c], [R.x0 - 1, c + 1]], R.id, 'v'));
        } else {
          const [U, D] = dy > 0 ? [A, B] : [B, A];
          const lo = Math.max(U.x0 + 1, D.x0 + 1), hi = Math.min(U.x1 - 1, D.x1 - 1);
          const c = lo <= hi ? Math.round((lo + hi) / 2) : Math.round((U.cx + D.cx) / 2);
          for (let y = U.y1 + 1; y < D.y0; y++) for (let x = c - 1; x <= c + 1; x++) map.setFloor(x, y, corridorFloor || floorId());
          U.doors.push(map.addDoor([[c - 1, U.y1 + 1], [c, U.y1 + 1], [c + 1, U.y1 + 1]], U.id, 'h'));
          D.doors.push(map.addDoor([[c - 1, D.y0 - 1], [c, D.y0 - 1], [c + 1, D.y0 - 1]], D.id, 'h'));
        }
      };
      for (let i = 0; i < layout.main.length - 1; i++) connect(rooms[i], rooms[i + 1]);
      connect(rooms[layout.side.parent], sideRoom);

      // ---------- 4) Hành lang thoát + Vùng Sáng Chuyển Tầng ----------
      const last = rooms[layout.main.length - 1];
      const [ex, ey] = layout.exitDir;
      let portal;
      {
        const len = 6;
        let ax, ay; // tâm hốc
        if (ex !== 0) {
          const sx = ex > 0 ? last.x1 + 1 : last.x0 - 1;
          for (let k = 0; k < len; k++) for (let d = -1; d <= 1; d++) map.setFloor(sx + ex * k, last.cy + d, corridorFloor || floorId());
          ax = sx + ex * (len + 1); ay = last.cy;
          last.doors.push(map.addDoor([[sx, last.cy - 1], [sx, last.cy], [sx, last.cy + 1]], last.id, 'v'));
        } else {
          const sy = ey > 0 ? last.y1 + 1 : last.y0 - 1;
          for (let k = 0; k < len; k++) for (let d = -1; d <= 1; d++) map.setFloor(last.cx + d, sy + ey * k, corridorFloor || floorId());
          ax = last.cx; ay = sy + ey * (len + 1);
          last.doors.push(map.addDoor([[last.cx - 1, sy], [last.cx, sy], [last.cx + 1, sy]], last.id, 'h'));
        }
        for (let y = ay - 2; y <= ay + 2; y++) for (let x = ax - 2; x <= ax + 2; x++) map.setFloor(x, y, corridorFloor || floorId());
        portal = { tx: ax, ty: ay, x: (ax + 0.5) * TILE, y: (ay + 0.5) * TILE };
        // Vùng Sáng Chuyển Tầng: tấm phẳng 32×32 (L1), cột sáng + biển nổi vẽ ở L3
        portal.prop = map.addProp(theme.portal || 'jura_portal_next', ax, ay, { y: (ay + 1) * TILE + 8, solid: false });
      }

      // ---------- 5) Nước (hang) ----------
      if (theme.water) {
        for (const r of rooms) {
          if (r.type !== 'combat' || rng() < 0.4) continue;
          const qx = rng() < 0.5 ? r.x0 + 2 : r.x1 - 4;
          const qy = rng() < 0.5 ? r.y0 + 2 : r.y1 - 3;
          const pw = ri(2, 3), ph = ri(1, 2);
          for (let y = qy; y < qy + ph; y++) for (let x = qx; x < qx + pw; x++) map.setWater(x, y, theme.water);
        }
      }

      // ---------- 6) Prop ----------
      const nearDoor = (tx, ty) => map.doors.some((d) => d.tiles.some(([x, y]) => Math.abs(x - tx) <= 2 && Math.abs(y - ty) <= 2));
      const edgeDist = (r, tx, ty) => Math.min(tx - r.x0, r.x1 - tx, ty - r.y0, r.y1 - ty);
      const place = (r, id, { nearWall = true, avoidCenter = 3 } = {}) => {
        for (let k = 0; k < 40; k++) {
          const tx = ri(r.x0, r.x1), ty = ri(r.y0, r.y1);
          if (nearWall && edgeDist(r, tx, ty) > 1) continue;
          if (Math.abs(tx - r.cx) <= avoidCenter && Math.abs(ty - r.cy) <= avoidCenter) continue;
          if (nearDoor(tx, ty) || !map.tileFree(tx, ty)) continue;
          return map.addProp(id, tx, ty);
        }
        return null;
      };
      let prologueRoom = null;
      for (const r of rooms) {
        const pr = theme.props || {};
        if (r.type === 'start' && opts.prologue && theme.prologueProp) {
          prologueRoom = r;
          r.prologue = true;
          // Phòng Phong Ấn: bùa ấn 4×4 ô ở giữa-trên, đèn ma thạch quanh tường
          map.addProp(theme.prologueProp, r.cx - 2, r.cy - 4);
          for (let i = 0; i < 4; i++) place(r, pr.solid ? pr.solid[0] : 'cave_prop_stalagmite');
          for (let i = 0; i < 4; i++) place(r, rng() < 0.5 ? 'cave_prop_magisteel_cyan' : 'cave_prop_magisteel_purple');
          for (let i = 0; i < 3; i++) place(r, (pr.decor || [])[0] || 'cave_prop_hipokute', { nearWall: false });
          continue;
        }
        const nD = r.type === 'treasure' ? 2 : ri(3, 6);
        const nS = r.type === 'treasure' ? 0 : ri(1, 3);
        const nDec = ri(2, 5);
        for (let i = 0; i < nD && pr.destructible; i++) place(r, pr.destructible[Math.floor(rng() * pr.destructible.length)]);
        for (let i = 0; i < nS && pr.solid; i++) place(r, pr.solid[Math.floor(rng() * pr.solid.length)]);
        for (let i = 0; i < nDec && pr.decor; i++) place(r, pr.decor[Math.floor(rng() * pr.decor.length)], { nearWall: false, avoidCenter: 1 });
      }
      // Rương Báu ở giữa phòng phụ
      const chest = map.addProp(theme.chest || 'jura_prop_chest_closed', sideRoom.cx, sideRoom.cy);
      // Sự kiện Hồ Nước Ngầm (ải 1-2): hồ 4×2 phía trên rương + điểm điều tra
      let lake = null;
      if (opts.lakeEvent && theme.water) {
        const lx = sideRoom.cx - 2, ly = sideRoom.y0 + 1;
        for (let y = ly; y < ly + 2; y++) for (let x = lx; x < lx + 4; x++) {
          const pp = map.propAtTile(x, y);
          if (pp) map.setPropSolid(pp, false);
          map.props = map.props.filter((q) => !(q.tx === x && q.ty === y));
          map.setWater(x, y, theme.water);
        }
        lake = map.addProp('cave_prop_underground_lake', sideRoom.cx, ly + 2);
      }

      // ---------- 7) Quái ----------
      const pool = opts.monsters && opts.monsters.length ? opts.monsters : ['black_spider'];
      for (const r of rooms) {
        if (r.type !== 'combat' && r.type !== 'boss') continue;
        const n = Math.min(7, 2 + (opts.floor || 1) + ri(0, 2));
        const count = r.type === 'boss' ? 2 : n;
        for (let i = 0; i < count; i++) {
          for (let k = 0; k < 30; k++) {
            const tx = ri(r.x0 + 1, r.x1 - 1), ty = ri(r.y0 + 1, r.y1 - 1);
            if (!map.tileFree(tx, ty) || nearDoor(tx, ty)) continue;
            r.spawns.push({ monster: pool[Math.floor(rng() * pool.length)], tx, ty });
            break;
          }
        }
        if (r.type === 'boss') r.spawns.push({ monster: opts.boss, tx: r.cx, ty: r.cy - 2, boss: true });
      }

      map.buildCaches();
      const start = rooms[0];
      return {
        map,
        seed,
        rooms,
        chest,
        portal,
        prologueRoom,
        lake,
        start: { x: (start.cx + 0.5) * TILE, y: (opts.prologue ? start.y1 - 1 : start.cy + 1) * TILE },
      };
    },

    /**
     * Đấu trường phòng thủ: 1 phòng lớn 27×17 ở giữa map + hành lang thoát sang phải.
     * Quái không đặt sẵn — DungeonRunScene thả theo từng đợt (stage.waves).
     */
    _arena(opts, rng, ri, theme, seed) {
      const map = new T.GridMap(GC * CW, GR * CH, opts.theme);
      map.groundStyle = opts.groundStyle || null; // Bước 8.3: nền GroundArt theo chủ đề chương
      map.groundVariant = opts.groundVariant || 0;
      map.wallTopId = theme.wallTop;
      map.wallFrontId = theme.wallFront;
      map.voidColor = theme.void || '#000';
      const floorId = () => weightedPick(rng, theme.floor, theme.floorWeights);
      const w = 27, h = 17;
      const cx = Math.floor(map.w / 2) - 4, cy = Math.floor(map.h / 2);
      const room = { id: 0, cell: [1, 1], type: 'arena', x0: cx - 13, y0: cy - 8, x1: cx + 13, y1: cy + 8, cx, cy, doors: [], spawns: [], cleared: false, visited: true };
      for (let y = room.y0; y <= room.y1; y++) for (let x = room.x0; x <= room.x1; x++) map.setFloor(x, y, floorId());
      map.rooms = [room];
      const sx = room.x1 + 1;
      for (let k = 0; k < 6; k++) for (let d = -1; d <= 1; d++) map.setFloor(sx + k, cy + d, theme.floorAccent || floorId());
      const ax = sx + 7, ay = cy;
      for (let y = ay - 2; y <= ay + 2; y++) for (let x = ax - 2; x <= ax + 2; x++) map.setFloor(x, y, theme.floorAccent || floorId());
      room.doors.push(map.addDoor([[sx, cy - 1], [sx, cy], [sx, cy + 1]], 0, 'v'));
      const portal = { tx: ax, ty: ay, x: (ax + 0.5) * TILE, y: (ay + 0.5) * TILE };
      portal.prop = map.addProp(theme.portal || 'jura_portal_next', ax, ay, { y: (ay + 1) * TILE + 8, solid: false });
      // Vật thể dọc mép đấu trường (chừa trống giữa sân và lối thoát)
      const pr = theme.props || {};
      const edge = (x, y) => Math.min(x - room.x0, room.x1 - x, y - room.y0, room.y1 - y) <= 1;
      for (let i = 0; i < 26; i++) {
        const x = ri(room.x0, room.x1), y = ri(room.y0, room.y1);
        if (!edge(x, y) || (x > room.x1 - 3 && Math.abs(y - cy) <= 2) || !map.tileFree(x, y)) continue;
        const pool = i % 3 === 0 && pr.solid ? pr.solid : i % 3 === 1 && pr.destructible ? pr.destructible : pr.decor || [];
        if (pool.length) map.addProp(pool[Math.floor(rng() * pool.length)], x, y);
      }
      map.buildCaches();
      return { map, seed, rooms: [room], chest: null, portal, prologueRoom: null, lake: null, arena: room, start: { x: (cx + 0.5) * TILE, y: (cy + 3) * TILE } };
    },

    /** Đi ngẫu nhiên trên lưới ô lớn; trả về null nếu không thoả điều kiện. */
    _layout(rng, total) {
      const key = (c) => c[0] + ',' + c[1];
      const inb = (c) => c[0] >= 0 && c[1] >= 0 && c[0] < GC && c[1] < GR;
      const used = new Set();
      const mainLen = total - 1;
      const start = [Math.floor(rng() * GC), Math.floor(rng() * GR)];
      const main = [start];
      used.add(key(start));
      while (main.length < mainLen) {
        const cur = main[main.length - 1];
        const opts = DIRS.map(([dx, dy]) => [cur[0] + dx, cur[1] + dy]).filter((c) => inb(c) && !used.has(key(c)));
        if (!opts.length) return null;
        const nxt = opts[Math.floor(rng() * opts.length)];
        main.push(nxt);
        used.add(key(nxt));
      }
      // Hướng thoát của phòng cuối: 1 ô lớn còn trống
      const last = main[main.length - 1];
      const exits = DIRS.filter(([dx, dy]) => { const c = [last[0] + dx, last[1] + dy]; return inb(c) && !used.has(key(c)); });
      if (!exits.length) return null;
      const exitDir = exits[Math.floor(rng() * exits.length)];
      used.add(key([last[0] + exitDir[0], last[1] + exitDir[1]]));
      // Phòng phụ gắn vào phòng giữa chuỗi (ưu tiên không phải phòng đầu/cuối)
      const parents = main.map((_, i) => i).filter((i) => i > 0 && i < main.length - 1);
      const order = (parents.length ? parents : [0]).concat([0]);
      for (const pi of order) {
        const p = main[pi];
        const cands = DIRS.map(([dx, dy]) => [p[0] + dx, p[1] + dy]).filter((c) => inb(c) && !used.has(key(c)));
        if (cands.length) return { main, side: { cell: cands[Math.floor(rng() * cands.length)], parent: pi }, exitDir };
      }
      return null;
    },
  };

  T.ProceduralDungeonGenerator = ProceduralDungeonGenerator;
})();
