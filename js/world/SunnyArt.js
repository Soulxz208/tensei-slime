/**
 * SunnyArt.js — Bước 17: Trùng tu Thị Trấn Tempest & Rừng Jura ngoài trời theo phong cách 16-bit JRPG nắng ấm
 * --------------------------------------------------------------------------------------------------------
 * Toàn bộ vẽ THỦ TỤC từng pixel 1 lần ra canvas offscreen (pre-render) — mỗi frame chỉ drawImage cache:
 *   · paintVillage(g, map)  L0  thảm cỏ nắng 3 sắc (#7BD453 nắng · #5CB845 nền · #3F913A râm) loang hữu cơ,
 *                               cụm cỏ 2–3 nét, bụi rậm hoa vàng, cọc rào gỗ, đường đất cam-be #E3A46B viền #C9844F
 *                               mép uốn lượn có cỏ ăn lẹm; đá lát sáng CHỈ ở lõi Quảng Trường & trước Dinh Thự;
 *                               bờ sông Nam: cỏ rủ phủ vách đất 2.5D #7A3E36/#4A2331 sọc thớ dọc → bọt #8BE0EB →
 *                               nước ngọc lam #3B9CB5; cầu ván vàng nắng #F2C166/#C4833F có cọc 2 bên;
 *                               bóng tán cây xanh chàm mờ đổ lệch xuống-phải (nắng từ trên-trái).
 *   · paintJura(B, map)     L0  sàn ải Rừng Jura (theme "jura") cùng bảng màu: cỏ nắng + mảng đất cam-be.
 *   · paintWalls(g1, map)   L1  "bức tường rừng": cây tán tròn hue-shifting 4 bậc xếp chồng tán dọc rìa
 *                               (Làng: Bắc/Đông/Tây · ải Jura: mọi vách) — thay hàng rào / bờ giậu cũ.
 *   · tree(variant)             cây tán tròn bồng bềnh: đỉnh #B8EA62 → thân #5CC249 → gầm #246941 →
 *                               viền & khe sâu #1E1B38 (không đen thuần), thân gỗ #6E3B2E rễ bám đất.
 *   · drawAmbient(ctx, map, t)  L3  hạt nắng + lá nhỏ bay thưa (không trạng thái, rẻ).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TILE = Config.TILE;

  // ---------------- Nhiễu có seed ----------------
  function hash(x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s) { return vnoise(x, y, s) * 0.6 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.1; }
  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }

  // ---------------- Bảng màu ----------------
  const C = {
    sun: rgb('#7BD453'), grass: rgb('#5CB845'), shade: rgb('#3F913A'),
    tuftL: rgb('#A6E86F'), tuftD: rgb('#347F33'),
    dirt: rgb('#E3A46B'), dirtL: rgb('#EDB680'), dirtD: rgb('#D6935B'), dirtEdge: rgb('#C9844F'), pebble: rgb('#F5CFA0'),
    stone: rgb('#E4DCCB'), stone2: rgb('#D3C8B2'), stoneHi: rgb('#F4EEE2'), stoneLo: rgb('#BCAF97'), mortar: rgb('#A3957D'), curb: rgb('#968770'),
    cliffT: rgb('#7A3E36'), cliffB: rgb('#4A2331'), cliffHi: rgb('#97533F'),
    water: rgb('#3B9CB5'), waterD: rgb('#2E829F'), waterL: rgb('#5DB9CC'), foam: rgb('#8BE0EB'), foamW: rgb('#D8F6F8'),
    plank: rgb('#F2C166'), plank2: rgb('#E6B058'), plankD: rgb('#C4833F'), post: rgb('#8A5530'), postHi: rgb('#B97A45'), postD: rgb('#5A3322'),
    leafTop: rgb('#B8EA62'), leaf: rgb('#5CC249'), leafUnder: rgb('#246941'), deep: rgb('#1E1B38'),
    trunk: rgb('#6E3B2E'), trunkL: rgb('#8E5341'), trunkD: rgb('#4A2531'),
    indigo: rgb('#2A2F6B'), flower: rgb('#FDE047'), flowerW: rgb('#FFF7D6'), bush: rgb('#2F7A3A'), bushL: rgb('#4FAE45'),
  };

  // =====================================================================
  //  CÂY TÁN TRÒN BỒNG BỀNH — hue-shifting 4 bậc, nắng từ trên-trái
  // =====================================================================
  const treeCache = new Map();
  const TREE_SIZES = [[48, 56], [40, 48], [52, 58], [34, 30, 'crown'], [28, 24, 'crown']];
  function makeTree(w, h, seed, withTrunk, bias = 0, Q = C) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const img = g.createImageData(w, h), d = img.data;
    const put = (x, y, col) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; };
    const cx = w / 2;
    const bottom = withTrunk ? h - 13 : h - 1; // đáy tán
    // --- Thân gỗ + rễ bám đất ---
    if (withTrunk) {
      const tw = 8, x0 = Math.round(cx - tw / 2);
      for (let y = bottom - 10; y < h; y++) {
        const flare = y >= h - 3 ? (y - (h - 4)) : 0; // rễ loe ra ở chân
        for (let x = x0 - flare; x < x0 + tw + flare; x++) {
          const lx = x - x0;
          let col = lx < 2 ? Q.trunkL : lx >= tw - 2 ? Q.trunkD : Q.trunk;
          if (lx < 0 || lx >= tw) col = y === h - 1 ? Q.trunkD : Q.trunk;
          if (lx >= 0 && lx < tw && (y + lx * 3) % 7 === 0) col = Q.trunkD; // thớ vỏ cây
          put(x, y, col);
        }
      }
      // rễ nhỏ toả 2 bên
      for (const s of [-1, 1]) { put(Math.round(cx + s * 7), h - 1, Q.trunkD); put(Math.round(cx + s * 8), h - 1, Q.trunkD); put(Math.round(cx + s * 6), h - 2, Q.trunk); }
    }
    // --- Tán: nhiều cụm lá tròn, cụm thấp (gần người xem) vẽ sau ---
    const R = Math.min(w * 0.44, bottom * 0.52);
    const ccy = bottom - R * 0.98;
    const blobs = [[cx, ccy, R * 0.72]];
    const n = 7 + Math.floor(hash(seed, 1, 5) * 2);
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k / n) * Math.PI * 2 + (hash(seed, k, 6) - 0.5) * 0.5;
      const dist = R * (0.42 + hash(seed, k, 7) * 0.12);
      blobs.push([cx + Math.cos(a) * dist * 1.08, ccy + Math.sin(a) * dist * 0.9, R * (0.4 + hash(seed, k, 8) * 0.14)]);
    }
    blobs.push([cx - R * 0.28, ccy - R * 0.3, R * 0.34]); // chùm nắng trên-trái
    blobs.push([cx + R * 0.05, ccy + R * 0.36, R * 0.44]); // bụng tán phía trước
    blobs.sort((a, b) => a[1] - b[1]);
    const own = new Int16Array(w * h).fill(-1), lum = new Float32Array(w * h);
    const L = [-0.52, -0.62, 0.58];
    blobs.forEach(([bx, by, br], bi) => {
      for (let y = Math.max(0, Math.floor(by - br - 2)); y <= Math.min(h - 1, Math.ceil(by + br + 2)); y++) {
        for (let x = Math.max(0, Math.floor(bx - br - 2)); x <= Math.min(w - 1, Math.ceil(bx + br + 2)); x++) {
          const dx = x + 0.5 - bx, dy = y + 0.5 - by, dd = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const rr = br * (1 + (vnoise(ang * 2.2 + 10, bi * 3.1, seed) - 0.5) * 0.24); // mép tán lởm chởm như lá
          if (dd > rr) continue;
          const nx = dx / rr, ny = dy / rr, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          let l = nx * L[0] + ny * L[1] + nz * L[2];
          l += (ccy - y) / R * 0.22; // đỉnh tán sáng hơn
          if (y > ccy + R * 0.5) l -= 0.28 * Math.min(1, (y - ccy - R * 0.5) / (R * 0.4)); // gầm tán
          own[y * w + x] = bi; lum[y * w + x] = l + bias;
        }
      }
    });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = own[i];
      if (o < 0) continue;
      const out = (xx, yy) => xx < 0 || yy < 0 || xx >= w || yy >= h || own[yy * w + xx] < 0;
      let col;
      if (out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1)) col = Q.deep; // viền tím than
      else {
        // khe sâu giữa 2 cụm: phần cụm phía sau ngay trên mép cụm phía trước
        const below = own[(y + 1) * w + x];
        if (below > o && y + 1 < h) col = lum[i] > 0.45 ? Q.leafUnder : Q.deep;
        else {
          const tq = lum[i] + (hash(x >> 1, y >> 1, seed + 9) - 0.5) * 0.22; // chấm lá (cụm 2px)
          col = tq > 0.6 ? Q.leafTop : tq > 0.02 ? Q.leaf : tq > -0.42 ? Q.leafUnder : Q.deep;
          if (col === Q.leaf && hash(x, y, seed + 11) < 0.05) col = Q.leafTop;
          if (col === Q.leafUnder && hash(x, y, seed + 12) < 0.06) col = Q.deep;
        }
      }
      put(x, y, col);
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  /** pal: 'sunny' (mặc định) | 'fire' (Rừng Cháy: tán vàng → cam → đỏ gạch → tím than, thân cháy sém). */
  function tree(variant = 0, pal = 'sunny') {
    const v = ((variant % TREE_SIZES.length) + TREE_SIZES.length) % TREE_SIZES.length;
    const key = pal + ':' + v;
    if (!treeCache.has(key)) {
      const [w, h, kind] = TREE_SIZES[v];
      const F = pal === 'fire' && T.DungeonArt ? T.DungeonArt.PAL.burning : null;
      const Q = F ? { leafTop: F.leafTop, leaf: F.leaf, leafUnder: F.leafUnder, deep: F.leafDeep, trunk: F.trunk, trunkL: F.trunkL, trunkD: F.trunkD } : C;
      treeCache.set(key, makeTree(w, h, 101 + v * 17 + (F ? 5 : 0), kind !== 'crown', kind === 'crown' ? -0.18 : F ? -0.14 : 0, Q));
    }
    return treeCache.get(key);
  }

  // ---------------- Bộ đệm pixel ----------------
  function buffer(g, map) {
    const W = map.pxW, H = map.pxH;
    const img = g.getImageData(0, 0, W, H);
    const d = img.data;
    const kind = new Uint8Array(W * H);
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const c = map.cell[ty * map.w + tx];
      if (!c) continue;
      for (let y = 0; y < TILE; y++) kind.fill(c, (ty * TILE + y) * W + tx * TILE, (ty * TILE + y) * W + tx * TILE + TILE);
    }
    const set = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    const get = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    return { img, d, W, H, kind, set, get };
  }
  function blur(src, W, H, r) {
    const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) { let acc = 0; for (let x = -r; x <= r; x++) acc += src[y * W + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { tmp[y * W + x] = acc / (2 * r + 1); acc += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)]; } }
    for (let x = 0; x < W; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { out[y * W + x] = acc / (2 * r + 1); acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } }
    return out;
  }
  /** Màu cỏ nắng 3 sắc loang hữu cơ (không ô bàn cờ). */
  function grassAt(x, y) {
    const n = fbm(x / 44, y / 44, 1) * 0.75 + fbm(x / 13, y / 13, 2) * 0.25 + (hash(x, y, 3) - 0.5) * 0.04;
    return n > 0.6 ? C.sun : n > 0.37 ? C.grass : C.shade;
  }
  /** Bóng (xanh chàm mờ): elip lệch xuống-phải của 1 cây. */
  function treeShadow(B, isGround, bx, by, rx, ry, k = 0.36) {
    const cx = bx + 5, cy = by - 1;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (x < 0 || y < 0 || x >= B.W || y >= B.H || !isGround(x, y)) continue;
      const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (e > 1 + (hash(x, y, 71) - 0.5) * 0.25) continue; // mép bóng hạt sần (pixel)
      B.set(x, y, mix(B.get(x, y), C.indigo, k));
    }
  }
  function tufts(B, okAt, seed, dens = 0.22) {
    for (let gy = 0; gy < B.H; gy += 8) for (let gx = 0; gx < B.W; gx += 8) {
      const r = hash(gx, gy, seed);
      if (r > dens) continue;
      const x = gx + Math.floor(hash(gx, gy, seed + 1) * 6), y = gy + Math.floor(hash(gx, gy, seed + 2) * 6);
      if (!okAt(x, y) || !okAt(x + 2, y) || !okAt(x - 2, y)) continue;
      const base = B.get(x, y);
      const lit = base[1] > 190;
      const c = lit ? C.tuftL : r < dens * 0.5 ? C.tuftD : mix(C.sun, C.tuftL, 0.5);
      // cụm cỏ 2–3 nét hình chữ V
      B.set(x, y, c); B.set(x, y - 1, c); B.set(x - 1, y - 1, c); B.set(x - 2, y - 2, c);
      B.set(x + 1, y - 1, c); B.set(x + 2, y - 2, c);
      if (r < dens * 0.4) { B.set(x, y - 2, c); B.set(x, y - 3, c); }
    }
  }
  function bushAt(B, cx, cy, r, seed) {
    for (let y = cy - r; y <= cy + 2; y++) for (let x = cx - r - 1; x <= cx + r + 1; x++) {
      const dx = (x - cx) / (r + 1), dy = (y - cy + r * 0.2) / r;
      const e = dx * dx + dy * dy * 1.3 + (vnoise(x / 2.3, y / 2.3, seed) - 0.5) * 0.35;
      if (e > 1) continue;
      let c = dy < -0.35 && dx < 0.25 ? C.bushL : C.bush;
      if (e > 0.78 || y >= cy + 1) c = y >= cy ? C.deep : mix(C.bush, C.deep, 0.5);
      B.set(x, y, c);
    }
    for (let k = 0; k < 4 + Math.floor(hash(cx, cy, seed) * 3); k++) { // hoa vàng li ti
      const fx = cx - r + 1 + Math.floor(hash(cx, k, seed + 1) * (2 * r - 1)), fy = cy - r + 1 + Math.floor(hash(cy, k, seed + 2) * r);
      B.set(fx, fy, hash(k, cx, seed + 3) < 0.25 ? C.flowerW : C.flower);
    }
    // bóng chân bụi
    for (let x = cx - r; x <= cx + r + 2; x++) { const y = cy + 3; if (y < B.H) B.set(x, y, mix(B.get(x, y), C.indigo, 0.3)); }
  }
  function fencePosts(B, x0, x1, yBase, seed) {
    for (let x = x0; x <= x1; x++) { // 2 thanh ngang
      for (const yy of [yBase - 7, yBase - 3]) { B.set(x, yy, C.postHi); B.set(x, yy + 1, C.post); }
      B.set(x, yBase + 1, mix(B.get(x, yBase + 1), C.indigo, 0.3));
    }
    for (let x = x0; x <= x1; x += 9 + Math.floor(hash(x, yBase, seed) * 3)) {
      for (let y = yBase - 10; y <= yBase; y++) { B.set(x, y, C.postHi); B.set(x + 1, y, C.post); B.set(x + 2, y, C.postD); }
      B.set(x + 1, yBase - 11, C.postHi);
    }
  }

  // ---------------- Vị trí cây rừng (dùng chung cho bóng L0 & tán L1) ----------------
  /**
   * Cây "bức tường rừng" trên các ô đặc gần sàn. Làng: rìa Bắc/Đông/Tây (không đặt ở bờ Nam dưới sông).
   * Trả về [{ x, y (chân, px), v (biến thể), crown }] sắp theo y.
   */
  function forestTrees(map) {
    if (map._forest) return map._forest;
    const out = [];
    const W = map.w, Hh = map.h;
    const solid = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= Hh || map.cell[ty * W + tx] === 0;
    const village = map.groundStyle === 'village';
    const southRow = village ? map._riverBottom || Hh : Hh;
    const nearFloor = (tx, ty, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!solid(tx + dx, ty + dy)) return true; return false; };
    const step = 11;
    for (let py = 6; py < map.pxH + 40; py += step) {
      for (let px = 4 + ((py / step) % 2) * 6; px < map.pxW; px += 13) {
        const x = px + Math.floor((hash(px, py, 31) - 0.5) * 8), y = py + Math.floor((hash(px, py, 32) - 0.5) * 6);
        const tx = Math.floor(x / TILE), ty = Math.floor((y - 2) / TILE);
        if (!solid(tx, ty)) continue;
        if (village && ty >= southRow) continue;
        if (!nearFloor(tx, ty, village ? 3 : 2)) continue;
        // ô ngay trên sàn → cây có thân (rễ bám đất); sâu hơn → tán dày lấp kín
        const front = !solid(tx, ty + 1) || !solid(Math.floor(x / TILE), Math.floor((y + 4) / TILE));
        const crown = !front && hash(px, py, 33) < 0.35;
        const v = crown ? 3 + (hash(px, py, 34) < 0.5 ? 1 : 0) : Math.floor(hash(px, py, 35) * 3);
        // vách phía Nam / hai bên (sàn ở trên): đẩy cây xuống để tán không trồi đè lên lối đi
        let yy = y;
        if (!front) {
          const th = TREE_SIZES[v][1];
          for (let k = 0; k < 6 && !solid(Math.floor(x / TILE), Math.floor((yy - th * 0.8) / TILE)); k++) yy += 6;
        }
        out.push({ x, y: yy, v, crown });
      }
    }
    out.sort((a, b) => a.y - b.y);
    map._forest = out;
    return out;
  }

  // =====================================================================
  //  THỊ TRẤN TEMPEST (VILLAGE_HUB)
  // =====================================================================
  function paintVillage(g, map) {
    const B = buffer(g, map);
    const { W, H, kind, set, get } = B;
    const fx = (map.fxPoints = []);
    const ROAD = 3, PLAZA = 4, BRIDGE = 5;
    const stoneRects = map.stoneRects || [];
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const id = map.ground[ty * map.w + tx] || '';
      let k = /bridge/.test(id) ? BRIDGE : /plaza/.test(id) ? PLAZA : /path/.test(id) ? ROAD : 0;
      if (k === ROAD && stoneRects.some(([x, y, w, h]) => tx >= x && tx < x + w && ty >= y && ty < y + h)) k = PLAZA;
      if (!k) continue;
      for (let y = 0; y < TILE; y++) kind.fill(k, (ty * TILE + y) * W + tx * TILE, (ty * TILE + y) * W + tx * TILE + TILE);
    }
    // hàng nước đầu / cuối (bờ sông)
    let riverTop = -1, riverBot = -1;
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) if (map.cell[ty * map.w + tx] === 2) { if (riverTop < 0) riverTop = ty; riverBot = ty; }
    map._riverBottom = riverBot >= 0 ? riverBot + 1 : map.h;
    // Mặt nạ đường đất (mép uốn lượn) & đá lát (bo tròn)
    const mRoad = new Float32Array(W * H), mStone = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { mRoad[i] = kind[i] >= ROAD && kind[i] !== BRIDGE ? 1 : 0; mStone[i] = kind[i] === PLAZA ? 1 : 0; }
    const sRoad = blur(blur(mRoad, W, H, 4), W, H, 4), sStone = blur(blur(mStone, W, H, 3), W, H, 2);
    const road = new Uint8Array(W * H), stone = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (kind[i] === 0 || kind[i] === 2 || kind[i] === BRIDGE) continue;
      if (sStone[i] > 0.5) stone[i] = 1;
      else if (sRoad[i] + (fbm(x / 11, y / 11, 9) - 0.5) * 0.34 > 0.5) road[i] = 1;
    }
    const isR = (x, y) => x >= 0 && y >= 0 && x < W && y < H && road[y * W + x] === 1;
    const isS = (x, y) => x >= 0 && y >= 0 && x < W && y < H && stone[y * W + x] === 1;
    const isWater = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kind[y * W + x] === 2;
    const isBridge = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kind[y * W + x] === BRIDGE;
    const southSolidY = map._riverBottom * TILE;

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = kind[i];
      // ---- Ô đặc: nền rừng rậm phía Bắc/Đông/Tây (tán cây phủ lên ở L1) · bờ Nam: thảm cỏ + rào gỗ ----
      if (k === 0) {
        if (y >= southSolidY) { set(x, y, grassAt(x, y)); continue; }
        const n = fbm(x / 9, y / 9, 41);
        set(x, y, n > 0.55 ? C.leafUnder : mix(C.deep, C.leafUnder, 0.45 + n * 0.4));
        continue;
      }
      // ---- Cầu gỗ ván ngang vàng nắng ----
      if (k === BRIDGE) {
        const lb = !isBridge(x - 2, y), rb = !isBridge(x + 2, y);
        if (lb || rb) { set(x, y, (lb && !isBridge(x - 1, y)) || (rb && !isBridge(x + 1, y)) ? C.postD : C.plankD); continue; }
        const plank = Math.floor(y / 5);
        let c = plank % 2 ? C.plank : C.plank2;
        if (y % 5 === 0) c = C.plankD;
        else if (y % 5 === 1) c = mix(c, [255, 236, 190], 0.25);
        if (hash(Math.floor(x / 7), plank, 3) < 0.15 && y % 5 === 3) c = C.plankD; // vân gỗ / đinh
        set(x, y, c);
        continue;
      }
      // ---- Sông: cỏ rủ → vách đất 2.5D → bọt → nước ngọc lam ----
      if (k === 2) {
        let up = 0; while (up < 30 && isWater(x, y - up - 1)) up++;
        let dn = 0; while (dn < 30 && isWater(x, y + dn + 1)) dn++;
        const lip = 2 + Math.floor(vnoise(x / 3, 0, 51) * 3); // cỏ trên bờ rủ xuống
        const cliffH = 15 + Math.floor(vnoise(x / 9, 0, 52) * 3);
        if (up < lip) { set(x, y, up === lip - 1 ? C.shade : hash(x, 0, 53) < 0.5 ? C.grass : C.sun); continue; }
        if (up === lip && hash(x, 1, 54) < 0.45) { set(x, y, C.shade); continue; } // ngọn cỏ rủ lởm chởm
        if (up < cliffH) {
          const t = (up - lip) / (cliffH - lip);
          let c = mix(C.cliffT, C.cliffB, Math.min(1, t * 1.15));
          const stripe = (x + Math.floor(vnoise(x / 4, up / 3, 55) * 3)) % 5;
          if (stripe === 0) c = mix(c, C.cliffB, 0.6); // sọc thớ đất dọc
          else if (stripe === 2 && t < 0.6) c = mix(c, C.cliffHi, 0.35);
          if (up === lip) c = mix(C.cliffB, C.deep, 0.4); // bóng dưới mép cỏ
          if (hash(x, y, 56) < 0.03) c = C.cliffHi;
          set(x, y, c);
          continue;
        }
        const fw = 1 + Math.floor(vnoise(x / 5, 2, 57) * 2.4);
        if (up < cliffH + fw) { set(x, y, up === cliffH ? C.foamW : C.foam); continue; } // viền bọt sát chân vách
        if (dn < 1 + Math.floor(vnoise(x / 6, 3, 58) * 2)) { set(x, y, C.foam); continue; } // bọt bờ Nam
        const depth = Math.min(up - cliffH, dn);
        let c = mix(C.water, C.waterD, Math.min(1, Math.max(0, (depth - 5) / 12)));
        if (up < cliffH + 6) c = mul(c, 0.8 + (up - cliffH) * 0.033); // bóng vách đổ xuống nước
        if (isBridge(x - 1, y) || isBridge(x - 2, y) || isBridge(x - 3, y)) c = mul(c, 0.78); // bóng cầu
        const rip = fbm(x / 18, y / 3.5, 59);
        if (rip > 0.66) c = mix(c, C.waterL, 0.6);
        set(x, y, c);
        if (hash(x, y, 77) < 0.004 && depth > 4) fx.push({ t: 'wave', x, y, ph: hash(x, y, 78) });
        continue;
      }
      // ---- Đá lát sáng: lõi Quảng Trường Tượng Slime & sân trước Dinh Thự ----
      if (stone[i]) {
        const row = Math.floor(y / 7), off = (row % 2) * 6, bx = Math.floor((x + off) / 12);
        const mortar = y % 7 === 0 || (x + off) % 12 === 0;
        let c = mortar ? C.mortar : mix(C.stone2, C.stone, 0.25 + hash(bx, row, 5) * 0.7);
        if (!mortar && y % 7 === 1) c = C.stoneHi;
        else if (!mortar && y % 7 === 6) c = C.stoneLo;
        if (!isS(x, y - 1) || !isS(x - 1, y) || !isS(x + 1, y)) c = C.stoneHi; // mép sáng
        if (!isS(x, y + 1) || !isS(x, y + 2)) c = C.curb; // gờ đá
        set(x, y, c);
        continue;
      }
      // ---- Đường đất cam-be hữu cơ ----
      if (road[i]) {
        let c = mix(C.dirt, fbm(x / 16, y / 16, 61) > 0.55 ? C.dirtL : C.dirtD, 0.35 + hash(x >> 1, y >> 1, 62) * 0.3);
        const edge = !isR(x, y - 1) || !isR(x, y + 1) || !isR(x - 1, y) || !isR(x + 1, y);
        const near = !isR(x, y - 2) || !isR(x, y + 2) || !isR(x - 2, y) || !isR(x + 2, y);
        if (edge) c = C.dirtEdge;
        else if (near && hash(x, y, 63) < 0.22) c = grassAt(x, y); // cỏ ăn lẹm vào rìa đường
        else if (!isR(x, y - 3) && hash(x, y, 64) < 0.5) c = mix(c, C.dirtEdge, 0.35);
        if (!edge && hash(x, y, 65) < 0.012) { c = C.pebble; set(x, y + 1, C.dirtEdge); } // sỏi nhỏ
        set(x, y, c);
        continue;
      }
      // ---- Thảm cỏ nắng ----
      let c = grassAt(x, y);
      if (isS(x, y - 1) || isS(x, y - 2)) c = mix(c, C.indigo, 0.3); // bóng gờ đá lát
      set(x, y, c);
    }

    // ---- Chi tiết trên cỏ ----
    const blockers = (map.colliders || []).map((r) => ({ x: r.x - 6, y: r.y - 30, w: r.w + 12, h: r.h + 48 }));
    const free = (x, y) => x > 3 && y > 3 && x < W - 4 && y < H - 4 && kind[y * W + x] === 1 && !road[y * W + x] && !stone[y * W + x] && !blockers.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    const ground = (x, y) => kind[y * W + x] !== 2 && kind[y * W + x] !== BRIDGE && (kind[y * W + x] !== 0 || y >= southSolidY);
    // bóng tán cây (cây trong làng + cây bức tường rừng) đổ lệch xuống-phải
    for (const p of map.props) if (p.sprite === 'village_tree') treeShadow(B, ground, p.x, p.y, 20, 7);
    for (const t of forestTrees(map)) if (!t.crown) treeShadow(B, (x, y) => ground(x, y) && kind[y * W + x] !== 0, t.x, t.y + 2, 18, 6, 0.3);
    // dải râm dọc bìa rừng (tán cây che nắng)
    for (let y = 0; y < southSolidY; y++) for (let x = 0; x < W; x++) {
      if (kind[y * W + x] === 0 || kind[y * W + x] === 2 || road[y * W + x] || stone[y * W + x]) continue;
      let dd = 99;
      for (let r = 1; r <= 12 && dd === 99; r++) if ((y - r >= 0 && kind[(y - r) * W + x] === 0) || (x - r >= 0 && kind[y * W + x - r] === 0) || (x + r < W && kind[y * W + x + r] === 0)) dd = r;
      if (dd < 12) set(x, y, mix(get(x, y), C.indigo, 0.28 * (1 - dd / 12) * (0.8 + hash(x, y, 66) * 0.4)));
    }
    tufts(B, free, 81, 0.24);
    // bụi rậm hoa vàng (thưa, tránh đường & công trình)
    let placed = 0;
    for (let k = 0; k < 400 && placed < 26; k++) {
      const x = 8 + Math.floor(hash(k, 1, 91) * (W - 16)), y = 8 + Math.floor(hash(k, 2, 92) * (H - 16));
      let ok = true;
      for (let dy = -9; dy <= 6 && ok; dy += 3) for (let dx = -9; dx <= 9 && ok; dx += 3) if (!free(x + dx, y + dy)) ok = false;
      if (!ok || map.props.some((p) => Math.abs(p.x - x) < 22 && Math.abs(p.y - y) < 16)) continue;
      bushAt(B, x, y, 4 + Math.floor(hash(k, 3, 93) * 3), 94 + k);
      placed++;
    }
    // hoa dại lẻ
    for (let gy = 0; gy < H; gy += 11) for (let gx = 0; gx < W; gx += 11) {
      const x = gx + Math.floor(hash(gx, gy, 95) * 8), y = gy + Math.floor(hash(gx, gy, 96) * 8);
      if (hash(gx, gy, 97) > 0.07 || !free(x, y)) continue;
      const pc = hash(gx, gy, 98) < 0.6 ? C.flower : C.flowerW;
      set(x, y - 1, pc); set(x - 1, y, pc); set(x + 1, y, pc); set(x, y + 1, pc); set(x, y, rgb('#F59E0B'));
    }
    // cọc rào gỗ nâu ấm: bờ Nam (dưới sông) + vài đoạn rào trang trí bìa rừng
    if (riverBot >= 0) fencePosts(B, 2, W - 3, H - 4, 99);
    for (const [fx0, fy0] of map.fenceSegments || []) fencePosts(B, fx0, fx0 + 30, fy0, 100 + fx0);
    g.putImageData(B.img, 0, 0);
    // hạt nắng trên mặt sông (L0 động)
    return true;
  }

  // =====================================================================
  //  ẢI RỪNG JURA NGOÀI TRỜI (theme "jura")
  // =====================================================================
  function paintJura(g, map) {
    const B = buffer(g, map);
    const { W, H, kind, set, get } = B;
    const fx = (map.fxPoints = []);
    // khoảng cách tới vách (đổ bóng tán)
    const up = new Uint8Array(W * H).fill(12), lf = new Uint8Array(W * H).fill(12), rt = new Uint8Array(W * H).fill(12);
    for (let x = 0; x < W; x++) { let r = 12; for (let y = 0; y < H; y++) { const i = y * W + x; r = kind[i] === 0 ? 0 : Math.min(12, r + 1); up[i] = r; } }
    for (let y = 0; y < H; y++) {
      let r = 12; for (let x = 0; x < W; x++) { const i = y * W + x; r = kind[i] === 0 ? 0 : Math.min(12, r + 1); lf[i] = r; }
      r = 12; for (let x = W - 1; x >= 0; x--) { const i = y * W + x; r = kind[i] === 0 ? 0 : Math.min(12, r + 1); rt[i] = r; }
    }
    const dirt = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (kind[i] === 1 && fbm(x / 34, y / 34, 121) + (fbm(x / 9, y / 9, 122) - 0.5) * 0.18 > 0.64) dirt[i] = 1;
    }
    const isD = (x, y) => x >= 0 && y >= 0 && x < W && y < H && dirt[y * W + x] === 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = kind[i];
      let c;
      if (k === 0) { const n = fbm(x / 9, y / 9, 41); c = n > 0.55 ? C.leafUnder : mix(C.deep, C.leafUnder, 0.45 + n * 0.4); set(x, y, c); continue; }
      if (k === 2) {
        c = fbm(x / 18, y / 4, 123) > 0.66 ? C.waterL : C.water;
        if (kind[(y - 1) * W + x] !== 2 || kind[(y + 1) * W + x] !== 2) c = C.foam;
        set(x, y, c);
        if (hash(x, y, 77) < 0.004) fx.push({ t: 'wave', x, y, ph: hash(x, y, 78) });
        continue;
      }
      if (dirt[i]) {
        c = mix(C.dirt, fbm(x / 16, y / 16, 61) > 0.55 ? C.dirtL : C.dirtD, 0.35 + hash(x >> 1, y >> 1, 62) * 0.3);
        if (!isD(x, y - 1) || !isD(x, y + 1) || !isD(x - 1, y) || !isD(x + 1, y)) c = C.dirtEdge;
        else if ((!isD(x, y - 2) || !isD(x - 2, y) || !isD(x + 2, y) || !isD(x, y + 2)) && hash(x, y, 63) < 0.22) c = grassAt(x, y);
        else if (hash(x, y, 65) < 0.012) c = C.pebble;
      } else c = grassAt(x, y);
      // bóng tán rừng (xanh chàm) dưới vách phía trên & hai bên
      let sh = 0;
      if (up[i] < 12) sh = Math.max(sh, 0.5 * Math.pow(1 - up[i] / 12, 1.3));
      if (lf[i] < 7) sh = Math.max(sh, 0.3 * (1 - lf[i] / 7));
      if (rt[i] < 6) sh = Math.max(sh, 0.22 * (1 - rt[i] / 6));
      if (sh > 0) c = mix(c, C.indigo, sh * (0.85 + hash(x, y, 124) * 0.3));
      set(x, y, c);
    }
    const free = (x, y) => x > 2 && y > 2 && x < W - 3 && y < H - 3 && kind[y * W + x] === 1 && !dirt[y * W + x] && up[y * W + x] > 6;
    tufts(B, free, 131, 0.2);
    for (let gy = 0; gy < H; gy += 12) for (let gx = 0; gx < W; gx += 12) {
      const x = gx + Math.floor(hash(gx, gy, 132) * 8), y = gy + Math.floor(hash(gx, gy, 133) * 8);
      const r = hash(gx, gy, 134);
      if (!free(x, y)) continue;
      if (r < 0.06) { const pc = r < 0.035 ? C.flower : C.flowerW; set(x, y - 1, pc); set(x - 1, y, pc); set(x + 1, y, pc); set(x, y + 1, pc); set(x, y, rgb('#F59E0B')); }
      else if (r < 0.085) {
        let ok = true;
        for (let dy = -8; dy <= 5 && ok; dy += 2) for (let dx = -8; dx <= 8 && ok; dx += 2) if (!free(x + dx, y + dy)) ok = false;
        if (ok) bushAt(B, x, y, 4 + Math.floor(r * 30) % 3, 140 + gx);
      }
    }
    // Kết giới khắc chìm ở phòng Boss (giữ cảm giác đấu trường)
    g.putImageData(B.img, 0, 0);
    for (const r of map.rooms || []) {
      if (r.type !== 'boss' && r.type !== 'arena') continue;
      const cx = (r.cx + 0.5) * TILE, cy = (r.cy + 0.5) * TILE, R = Math.min(r.x1 - r.x0, r.y1 - r.y0) * TILE * 0.36;
      g.save(); g.strokeStyle = 'rgba(120,60,30,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, R * 0.7, 0, Math.PI * 2); g.stroke(); g.restore();
    }
    return true;
  }

  // =====================================================================
  //  L1: BỨC TƯỜNG RỪNG (thay hàng rào / bờ giậu)
  // =====================================================================
  function paintWalls(g1, map) {
    if (map.groundStyle !== 'village' && map.groundStyle !== 'jura') return false;
    g1.imageSmoothingEnabled = false;
    for (const t of forestTrees(map)) {
      const im = tree(t.v);
      g1.drawImage(im, Math.round(t.x - im.width / 2), Math.round(t.y - im.height));
    }
    return true;
  }

  // =====================================================================
  //  L3: hạt nắng + lá nhỏ bay thưa
  // =====================================================================
  function drawAmbient(ctx, map, t) {
    const W = Config.VIEW_W, H = Config.VIEW_H, S = Config.WORLD_SCALE;
    ctx.save();
    // hạt nắng (cộng sáng, mềm)
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) {
      const sp = 9 + hash(k, 1, 201) * 10;
      const life = 7 + hash(k, 2, 202) * 5;
      const ph = (t / life + hash(k, 3, 203)) % 1;
      const x = ((hash(k, 4, 204) * W + t * sp) % (W + 40)) - 20;
      const y = H * (0.1 + hash(k, 5, 205) * 0.8) - ph * 60 + Math.sin(t * 0.8 + k) * 8;
      const a = 0.32 * Math.sin(ph * Math.PI);
      ctx.fillStyle = `rgba(255,236,150,${a * 0.45})`;
      ctx.fillRect(Math.round(x - S * 1.5), Math.round(y - S * 1.5), S * 4, S * 4);
      ctx.fillStyle = `rgba(255,250,210,${a})`;
      ctx.fillRect(Math.round(x), Math.round(y), S, S);
    }
    ctx.globalCompositeOperation = 'source-over';
    // lá nhỏ chao lượn rơi chéo
    const LEAF = ['#B8EA62', '#7BD453', '#F2C166'];
    for (let k = 0; k < 7; k++) {
      const life = 9 + hash(k, 6, 206) * 6;
      const ph = (t / life + hash(k, 7, 207)) % 1;
      const x = ((hash(k, 8, 208) * (W + 200)) + ph * 260 + Math.sin(t * 1.7 + k * 2) * 18) % (W + 60) - 30;
      const y = -20 + ph * (H + 40);
      const flip = Math.sin(t * 3 + k) > 0;
      ctx.globalAlpha = Math.min(1, Math.sin(ph * Math.PI) * 1.6) * 0.85;
      ctx.fillStyle = LEAF[k % 3];
      ctx.fillRect(Math.round(x), Math.round(y), flip ? S * 2 : S, flip ? S : S * 2);
      ctx.fillStyle = '#246941';
      ctx.fillRect(Math.round(x + (flip ? S * 2 : 0)), Math.round(y + (flip ? 0 : S * 2)), S, S);
    }
    ctx.restore();
  }

  T.SunnyArt = { tree, paintVillage, paintJura, paintWalls, drawAmbient, forestTrees, COLORS: C };
})();
