/**
 * GroundArt.js — Bước 8.3: vẽ lại lớp nền L0 2.5D (Top-Down 3/4) cho Làng Tempest & phụ bản
 * -----------------------------------------------------------------------------------------
 * GridMap.buildCaches() gọi GroundArt.paint(g0, map) khi map.groundStyle có giá trị → vẽ TỪNG PIXEL 1 lần
 * ra canvas offscreen (map.groundCache) mỗi khi vào Làng / sang tầng mới. Mỗi frame chỉ vẽ thêm chi tiết
 * động qua drawDynamic() (sóng nước, bọt khí đầm lầy, than hồng, ánh Ma Tố, chỉ vàng lấp lánh).
 *
 * Phong cách (map.groundStyle):
 *   village — thảm cỏ Jura loang hữu cơ 4 sắc + cỏ 3 lá + hoa dại (seed cố định), đại lộ lát phiến đá so le
 *             bo tròn giao lộ, gờ vỉa hè cao 3px (mép sáng · mặt đứng tối · bóng 3px), rêu khe đá,
 *             sông xanh ngọc phía Nam (nông ven bờ → sâu giữa) + bờ kè đá 2.5D + cầu gỗ
 *   cave    — Chương 1 Hang Veldora: đá xanh chàm, phiến đá lối đi không đều, khe nứt ánh Ma Tố cyan, sỏi, vũng nước phát sáng
 *   ember   — Chương 2 Dwargon & Bìa Rừng Rực Cháy: đất đá nâu sẫm, vệt cháy xém, khe than hồng, ván gỗ hầm mỏ
 *   swamp   — Chương 3 Đại Ngàn & Đầm Lầy Orc: cỏ xanh đậm, đất ẩm, vũng đầm rêu (bọt khí động)
 *   steppe  — Chương 4–5 Thảo Nguyên Bão Tố & Falmuth: cỏ xanh–vàng rạp gió, vết bánh xe, kết giới khắc chìm ở phòng Boss
 *   marble  — Chương 6 Walpurgis & Mê Cung Ramiris: cẩm thạch đen–tím than gạch chéo, chỉ vàng kim; đổi sắc mỗi 10 tầng
 * Mọi phong cách phụ bản: Auto-Tile Wall Shadow — tường phía trên đổ dải bóng mềm 8px xuống sàn, tường hai bên
 * đổ bóng 4px, góc trong bo mềm. Toàn bộ nền giảm độ chói ~12% để sprite & VFX nổi bật.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TILE = Config.TILE;
  const DIM = 0.88; // giảm độ chói nền 12%

  // ---------------- Nhiễu có seed (ổn định, không nhấp nháy) ----------------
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
  /** Voronoi lưới jitter: trả về [d1, d2, idCellX, idCellY] (khoảng cách tới điểm gần nhất/nhì). */
  function voronoi(x, y, size, s) {
    const gx = Math.floor(x / size), gy = Math.floor(y / size);
    let d1 = 1e9, d2 = 1e9, ix = 0, iy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = gx + i, cy = gy + j;
      const px = (cx + 0.15 + hash(cx, cy, s) * 0.7) * size, py = (cy + 0.15 + hash(cx, cy, s + 1) * 0.7) * size;
      const d = Math.hypot(px - x, py - y);
      if (d < d1) { d2 = d1; d1 = d; ix = cx; iy = cy; } else if (d < d2) d2 = d;
    }
    return [d1, d2, ix, iy];
  }

  // ---------------- Bộ đệm pixel ----------------
  function buffer(g, map) {
    const W = map.pxW, H = map.pxH;
    const img = g.getImageData(0, 0, W, H);
    const d = img.data;
    const kind = new Uint8Array(W * H); // 0 tường/void · 1 sàn · 2 nước (+ các mã riêng)
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const c = map.cell[ty * map.w + tx];
      if (!c) continue;
      for (let y = 0; y < TILE; y++) kind.fill(c, (ty * TILE + y) * W + tx * TILE, (ty * TILE + y) * W + tx * TILE + TILE);
    }
    const set = (x, y, c) => { const i = (y * W + x) * 4; d[i] = c[0] * DIM; d[i + 1] = c[1] * DIM; d[i + 2] = c[2] * DIM; d[i + 3] = 255; };
    const get = (x, y) => { const i = (y * W + x) * 4; return [d[i] / DIM, d[i + 1] / DIM, d[i + 2] / DIM]; };
    return { img, d, W, H, kind, set, get };
  }
  /** Khoảng cách (px) tới ô tường gần nhất theo 4 hướng, tối đa `max`. */
  function wallDist(B, max) {
    const { W, H, kind } = B;
    const up = new Uint8Array(W * H).fill(max), left = new Uint8Array(W * H).fill(max), right = new Uint8Array(W * H).fill(max);
    for (let x = 0; x < W; x++) { let run = max; for (let y = 0; y < H; y++) { const i = y * W + x; run = kind[i] === 0 ? 0 : Math.min(max, run + 1); up[i] = run; } }
    for (let y = 0; y < H; y++) {
      let run = max;
      for (let x = 0; x < W; x++) { const i = y * W + x; run = kind[i] === 0 ? 0 : Math.min(max, run + 1); left[i] = run; }
      run = max;
      for (let x = W - 1; x >= 0; x--) { const i = y * W + x; run = kind[i] === 0 ? 0 : Math.min(max, run + 1); right[i] = run; }
    }
    return { up, left, right };
  }

  // =====================================================================
  //  LÀNG TEMPEST
  // =====================================================================
  const GRASS = ['#336b3a', '#3b7a42', '#438a49', '#3f8046'].map(rgb);
  const STONE_D = rgb('#94a3b8'), STONE_L = rgb('#cbd5e1'), MORTAR = rgb('#475569'), MOSS = rgb('#4d7c3a');
  function paintVillage(g, map) {
    const B = buffer(g, map);
    const { W, H, kind, set, get } = B;
    const fx = (map.fxPoints = []);
    // Phân loại theo id nền từng ô
    const ROAD = 3, PLAZA = 4, BRIDGE = 5;
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const id = map.ground[ty * map.w + tx] || '';
      const k = /bridge/.test(id) ? BRIDGE : /plaza/.test(id) ? PLAZA : /path/.test(id) ? ROAD : 0;
      if (!k) continue;
      for (let y = 0; y < TILE; y++) kind.fill(k, (ty * TILE + y) * W + tx * TILE, (ty * TILE + y) * W + tx * TILE + TILE);
    }
    // Mặt nạ đường được làm mượt (box blur 2 lượt) → bo tròn mọi góc giao lộ (lồi & lõm)
    let m = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) m[i] = kind[i] >= ROAD ? 1 : 0;
    const blur = (src, r) => {
      const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
      for (let y = 0; y < H; y++) { let acc = 0; for (let x = -r; x <= r; x++) acc += src[y * W + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { tmp[y * W + x] = acc / (2 * r + 1); acc += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)]; } }
      for (let x = 0; x < W; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { out[y * W + x] = acc / (2 * r + 1); acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } }
      return out;
    };
    m = blur(blur(m, 4), 4);
    const road = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) road[i] = (m[i] > 0.5 && kind[i] !== 0 && kind[i] !== 2) || kind[i] === BRIDGE ? 1 : 0;
    const isRoad = (x, y) => x >= 0 && y >= 0 && x < W && y < H && road[y * W + x] === 1;
    const isWater = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kind[y * W + x] === 2;

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = kind[i];
      if (k === 0) continue;
      if (k === BRIDGE) {
        // Cầu gỗ: ván ngang 4px, khe tối, lan can 2 bên + cột
        const tx0 = Math.floor(x / TILE);
        const leftEdge = kind[y * W + (tx0 * TILE - 1)] !== BRIDGE, rightEdge = kind[y * W + (tx0 * TILE + TILE)] !== BRIDGE;
        const lx = x % TILE;
        if ((leftEdge && lx < 3) || (rightEdge && lx > TILE - 4)) { set(x, y, y % 12 < 3 ? rgb('#a0692f') : rgb('#5b3a1a')); continue; }
        const plank = Math.floor(y / 4);
        let c = plank % 2 ? rgb('#8b5a2b') : rgb('#9a6532');
        if (y % 4 === 0) c = rgb('#3f2a14');
        c = mul(c, 0.94 + hash(plank, Math.floor(x / 22), 3) * 0.12);
        set(x, y, c);
        continue;
      }
      if (k === 2) {
        // Sông: khoảng cách tới bờ (trên/dưới)
        let up = 0; while (up < 26 && isWater(x, y - up - 1)) up++;
        let dn = 0; while (dn < 26 && isWater(x, y + dn + 1)) dn++;
        const bridgeL = isRoad(x - 1, y) || isRoad(x - 2, y) || isRoad(x - 3, y);
        if (up <= 1) { set(x, y, mix(STONE_L, rgb('#e2e8f0'), 0.4)); continue; } // mép kè (cạnh trên sáng)
        if (up <= 7) { // mặt đứng bờ kè đá
          const blk = (x + (up > 4 ? 5 : 0)) % 10 === 0 || up === 4;
          set(x, y, blk ? rgb('#334155') : mul(rgb('#64748b'), 0.85 + hash(Math.floor(x / 10), up > 4 ? 1 : 0, 9) * 0.25));
          continue;
        }
        const depth = Math.min(up - 7, dn);
        let c = mix(rgb('#1fa5a0'), rgb('#1d4f8f'), Math.min(1, Math.max(0, (depth - 4) / 16)));
        if (up <= 11) c = mul(c, 0.62 + (up - 7) * 0.08); // bóng bờ kè đổ xuống nước
        if (dn <= 1) c = mix(c, rgb('#5eead4'), 0.35); // mép nông bờ Nam
        if (bridgeL) c = mul(c, 0.7); // bóng cầu
        if (fbm(x / 22, y / 5, 11) > 0.64) c = mix(c, rgb('#7dd3fc'), 0.12);
        set(x, y, c);
        if (hash(x, y, 77) < 0.0035 && up > 10 && dn > 2) fx.push({ t: 'wave', x, y, ph: hash(x, y, 78) });
        continue;
      }
      if (road[i]) {
        // Phiến đá so le (6px × 10px), vữa tối, rêu bám khe
        const row = Math.floor(y / 6), off = (row % 2) * 5, bx = Math.floor((x + off) / 10);
        const mortar = y % 6 === 0 || (x + off) % 10 === 0;
        let c;
        if (mortar) c = fbm(x / 9, y / 9, 8) > 0.63 ? MOSS : MORTAR;
        else {
          c = mix(STONE_D, STONE_L, 0.15 + hash(bx, row, 5) * 0.7 + (k === PLAZA ? 0.1 : 0));
          c = mul(c, 0.96 + hash(x, y, 6) * 0.08);
          if (y % 6 === 1) c = mul(c, 1.08);
          else if (y % 6 === 5) c = mul(c, 0.9);
        }
        // gờ vỉa hè: mép sáng
        if (!isRoad(x, y - 1) || !isRoad(x - 1, y) || !isRoad(x + 1, y)) c = rgb('#e2e8f0');
        set(x, y, c);
        continue;
      }
      // Thảm cỏ Rừng Jura loang hữu cơ
      const n = fbm(x / 46, y / 46, 1);
      let c = GRASS[n < 0.4 ? 0 : n < 0.52 ? 3 : n < 0.64 ? 1 : 2];
      const h = hash(x, y, 3);
      if (h < 0.07) c = mul(c, 0.86);
      else if (h > 0.985 && fbm(x / 12, y / 12, 2) > 0.5) c = mul(c, 1.14);
      // Gờ vỉa hè: mặt đứng tối 3px + bóng đổ 3px xuống thảm cỏ (phía Nam), bóng nhẹ phía Đông
      let sh = 1;
      if (isRoad(x, y - 1)) c = rgb('#64748b');
      else if (isRoad(x, y - 2)) c = rgb('#566275');
      else if (isRoad(x, y - 3)) c = rgb('#475569');
      else if (isRoad(x, y - 4)) sh = 0.62;
      else if (isRoad(x, y - 5)) sh = 0.74;
      else if (isRoad(x, y - 6)) sh = 0.86;
      if (sh === 1 && (isRoad(x - 1, y) || isRoad(x - 2, y))) sh = isRoad(x - 1, y) ? 0.78 : 0.88;
      if (sh === 1 && isWater(x, y + 1)) c = rgb('#94a3b8'); // mép bờ phía Nam
      set(x, y, mul(c, sh));
    }
    // Cỏ 3 lá & hoa dại (seed cố định)
    const FLOW = [rgb('#f8fafc'), rgb('#fde047'), rgb('#7dd3fc')];
    const grassAt = (x, y) => x > 2 && y > 2 && x < W - 3 && y < H - 3 && kind[y * W + x] === 1 && !road[y * W + x] && !isRoad(x, y - 6) && !isRoad(x, y + 3) && !isRoad(x - 3, y) && !isRoad(x + 3, y);
    for (let gy = 0; gy < H; gy += 9) for (let gx = 0; gx < W; gx += 9) {
      const r = hash(gx, gy, 41);
      const x = gx + Math.floor(hash(gx, gy, 42) * 7), y = gy + Math.floor(hash(gx, gy, 43) * 7);
      if (!grassAt(x, y)) continue;
      if (r < 0.2) {
        const leaf = rgb('#4fa356'), dark = rgb('#2f6b36');
        set(x, y - 1, leaf); set(x - 1, y, leaf); set(x + 1, y, leaf); set(x, y, dark); set(x, y + 1, dark);
      } else if (r < 0.255) {
        const pc = FLOW[Math.floor(hash(gx, gy, 44) * 3)];
        set(x, y - 1, pc); set(x - 1, y, pc); set(x + 1, y, pc); set(x, y + 1, pc); set(x, y, rgb('#f59e0b'));
        set(x, y + 2, rgb('#2f6b36'));
      }
    }
    g.putImageData(B.img, 0, 0);
    return true;
  }

  // =====================================================================
  //  PHỤ BẢN — 5 CHỦ ĐỀ
  // =====================================================================
  const MARBLE_VARIANTS = [
    ['#1a1426', '#221a33', '#b8860b'], ['#14182a', '#1c2238', '#c9a227'], ['#1c1022', '#281632', '#d4a017'],
    ['#10161e', '#1a2230', '#b89a3a'], ['#1e1218', '#2a1a24', '#c08a2a'], ['#121a1a', '#1a2626', '#a8a040'],
    ['#181430', '#221d40', '#d1b04a'], ['#1a0f14', '#26161e', '#e0a030'], ['#0f1420', '#182034', '#cbb060'], ['#1a1a28', '#262636', '#f0c050'],
  ];
  function paintDungeon(g, map) {
    const style = map.groundStyle;
    const B = buffer(g, map);
    const { W, H, kind, set } = B;
    const fx = (map.fxPoints = []);
    const WD = wallDist(B, 10);
    const V = MARBLE_VARIANTS[(map.groundVariant || 0) % MARBLE_VARIANTS.length].map(rgb);
    // phòng có ván gỗ (ember) / vết bánh xe (steppe)
    const roomAt = (x, y) => map.roomAtTile(Math.floor(x / TILE), Math.floor(y / TILE));
    const roomCache = new Map();
    const roomOf = (x, y) => { const k = (Math.floor(y / TILE) << 12) | Math.floor(x / TILE); if (!roomCache.has(k)) roomCache.set(k, roomAt(x, y)); return roomCache.get(k); };

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = kind[i];
      if (k === 0) continue;
      let c;
      if (style === 'cave') {
        const [d1, d2, cx, cy] = voronoi(x, y, 14, 31);
        const n = fbm(x / 34, y / 34, 2);
        c = mix(rgb('#1c2840'), rgb('#2a3a5c'), n);
        c = mul(c, 0.92 + hash(cx, cy, 33) * 0.16);
        if (d2 - d1 < 0.9) {
          // khe phiến đá: phần lớn chỉ tối nhẹ; ~8% là đường nứt ánh Ma Tố cyan mờ
          if (hash(cx, cy, 34) < 0.08 && fbm(x / 16, y / 16, 40) > 0.5) { c = mix(c, rgb('#22d3ee'), 0.32); if (hash(x, y, 35) < 0.03) fx.push({ t: 'shimmer', x, y, ph: hash(x, y, 36) }); }
          else c = mul(c, 0.72);
        }
        if (hash(x, y, 37) < 0.008) c = rgb('#4a5a7a');
        const pud = fbm(x / 30, y / 30, 21);
        if (pud > 0.7) { c = pud > 0.715 ? rgb('#0f3a52') : rgb('#1f8fae'); if (pud > 0.72 && hash(x, y, 38) < 0.01) fx.push({ t: 'shimmer', x, y, ph: hash(x, y, 39) }); }
      } else if (style === 'ember') {
        const [d1, d2, cx, cy] = voronoi(x, y, 16, 51);
        c = mix(rgb('#33251c'), rgb('#46331f'), fbm(x / 30, y / 30, 4));
        if (fbm(x / 26, y / 26, 5) > 0.6) c = mul(c, 0.6); // vệt cháy xém
        if (d2 - d1 < 0.9) {
          if (hash(cx, cy, 52) < 0.07 && fbm(x / 16, y / 16, 58) > 0.5) { c = mix(c, rgb('#f97316'), 0.45 + hash(x, y, 53) * 0.2); if (hash(x, y, 54) < 0.04) fx.push({ t: 'ember', x, y, ph: hash(x, y, 55) }); }
          else c = mul(c, 0.7);
        }
        const r = roomOf(x, y);
        if (r && hash(r.x0, r.y0, 56) < 0.45) {
          const px0 = (r.cx - 3) * TILE, px1 = (r.cx + 4) * TILE, py0 = (r.cy - 2) * TILE, py1 = (r.cy + 3) * TILE;
          if (x >= px0 && x < px1 && y >= py0 && y < py1) { const pl = Math.floor(y / 5); c = y % 5 === 0 ? rgb('#2a1a0e') : mul(pl % 2 ? rgb('#5a3a22') : rgb('#6b4528'), 0.9 + hash(pl, Math.floor(x / 24), 57) * 0.2); }
        }
      } else if (style === 'swamp') {
        const n = fbm(x / 40, y / 40, 6);
        c = mix(rgb('#22492a'), rgb('#2f6436'), n);
        if (hash(x, y, 61) < 0.06) c = mul(c, 0.85);
        if (fbm(x / 28, y / 28, 62) > 0.62) c = mix(c, rgb('#3b3a26'), 0.75); // đất ẩm
        const pud = fbm(x / 26, y / 26, 63);
        if (pud > 0.69) { c = pud > 0.705 ? rgb('#1d3b2a') : rgb('#3f6b3a'); if (pud > 0.71 && hash(x, y, 64) < 0.006) fx.push({ t: 'bubble', x, y, ph: hash(x, y, 65) }); }
      } else if (style === 'steppe') {
        const n = fbm(x / 44, y / 44, 7);
        const P = ['#5f7f33', '#6d8d3a', '#7c9a42', '#8aa64a'].map(rgb);
        c = P[Math.min(3, Math.floor(n * 4.4))];
        if (((x + y * 0.55 + fbm(x / 20, y / 20, 71) * 22) | 0) % 9 === 0) c = mix(c, rgb('#b5c76a'), 0.45); // cỏ rạp gió
        if (hash(x, y, 72) < 0.05) c = mul(c, 0.86);
        const r = roomOf(x, y);
        if (r && r.type !== 'boss') { const ry = r.cy * TILE + 8; const dy = Math.abs(Math.abs(y - ry) - 6); if (dy < 1.5 && fbm(x / 10, y, 73) > 0.32) c = mix(c, rgb('#6b5434'), 0.8); }
      } else {
        // marble: gạch chéo 45° cẩm thạch đen–tím than + chỉ vàng kim
        const u = x + y, v = x - y + 4096;
        const seam = u % 32 === 0 || v % 32 === 0;
        const chk = (Math.floor(u / 32) + Math.floor(v / 32)) % 2;
        c = chk ? V[0] : V[1];
        c = mix(c, rgb('#4a3f66'), Math.max(0, fbm(x / 18, y / 52, 81) - 0.55) * 0.9); // vân đá
        if (seam) { c = mix(c, V[2], 0.5 + hash(x, y, 82) * 0.15); if (hash(x, y, 83) < 0.006) fx.push({ t: 'glint', x, y, ph: hash(x, y, 84) }); }
        else if ((u + 1) % 32 === 0 || (v + 1) % 32 === 0) c = mul(c, 0.8); // rãnh tối cạnh chỉ vàng (chiều sâu)
      }
      if (k === 2) c = style === 'ember' ? rgb('#7c2d12') : style === 'marble' ? rgb('#1e1b4b') : style === 'swamp' ? rgb('#1d3b2a') : rgb('#164e63');
      // Auto-Tile Wall Shadow: dải bóng mềm 8px dưới tường phía trên, 4px hai bên, góc trong bo mềm
      const up = WD.up[i], lf = WD.left[i], rt = WD.right[i];
      let shade = 0;
      if (up < 9) shade = Math.max(shade, 0.55 * Math.pow(1 - (up - 1) / 8, 1.6));
      if (lf < 5) shade = Math.max(shade, 0.3 * (1 - (lf - 1) / 4));
      if (rt < 4) shade = Math.max(shade, 0.18 * (1 - (rt - 1) / 3));
      if (up < 12 && lf < 8) shade = Math.min(0.62, shade + 0.12 * (1 - Math.hypot(up, lf) / 13)); // góc trong
      if (shade > 0) c = mul(c, 1 - shade);
      set(x, y, c);
    }
    g.putImageData(B.img, 0, 0);
    // Kết giới khắc chìm ở phòng Boss (Thảo Nguyên / Falmuth) và Mê Cung
    if (style === 'steppe' || style === 'marble') {
      for (const r of map.rooms) {
        if (r.type !== 'boss' && r.type !== 'arena') continue;
        engraveCircle(g, (r.cx + 0.5) * TILE, (r.cy + 0.5) * TILE, Math.min(r.x1 - r.x0, r.y1 - r.y0) * TILE * 0.36, style === 'marble' ? 'rgba(232,190,80,0.28)' : 'rgba(30,24,10,0.35)');
      }
    }
    // Hạt Ma Tố trôi (hang, mê cung)
    if (style === 'cave' || style === 'marble') for (const r of map.rooms) for (let k2 = 0; k2 < 6; k2++) fx.push({ t: 'mote', x: (r.x0 + 1 + hash(r.x0, k2, 91) * (r.x1 - r.x0 - 1)) * TILE, y: (r.y0 + 1 + hash(r.y0, k2, 92) * (r.y1 - r.y0 - 1)) * TILE, ph: hash(r.cx, k2, 93) });
    return true;
  }
  function engraveCircle(g, cx, cy, R, col) {
    g.save();
    g.strokeStyle = col;
    g.lineWidth = 1;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, R * 0.82, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3 - Math.PI / 2; const x = cx + Math.cos(a) * R * 0.82, y = cy + Math.sin(a) * R * 0.82; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; g.fillStyle = col; g.fillRect(Math.round(cx + Math.cos(a) * R * 0.91), Math.round(cy + Math.sin(a) * R * 0.91), 2, 2); }
    g.restore();
  }

  // =====================================================================
  //  API
  // =====================================================================
  const GroundArt = {
    /** Gọi từ GridMap.buildCaches(); trả về true nếu đã vẽ. */
    paint(g, map) {
      try {
        const SA = T.SunnyArt; // Bước 17: Thị Trấn Tempest & Rừng Jura nắng ấm
        if (map.groundStyle === 'village') return SA ? SA.paintVillage(g, map) : paintVillage(g, map);
        if (map.groundStyle === 'jura' && SA) return SA.paintJura(g, map);
        if (T.DungeonArt && T.DungeonArt.handles(map.groundStyle)) return T.DungeonArt.paint(g, map); // Bước 18
        return paintDungeon(g, map);
      } catch (e) {
        console.error('[GroundArt] lỗi vẽ nền → dùng nền ô cũ', e);
        return false;
      }
    },
    /** Phong cách nền theo chương / chủ đề. */
    styleFor(chapter, theme) {
      if (theme === 'jura') return 'jura'; // Bước 17: Rừng Jura ngoài trời — phong cách 16-bit nắng ấm (1-4, 3-x, 4-x, 5-1)
      if (theme === 'jura_burning') return 'burning'; // Bước 18: Bìa Rừng Rực Cháy
      if (theme === 'dwarf_mine') return 'mine'; // Bước 18: Hầm Mỏ Dwargon
      if (chapter === 1) return 'cave';
      if (chapter === 2) return 'ember';
      if (chapter === 3) return 'swamp';
      if (chapter === 4 || chapter === 5) return 'steppe';
      if (chapter >= 6) return 'marble';
      return { cave: 'cave', dwarf_mine: 'ember', jura_burning: 'ember', jura: 'swamp' }[theme] || 'marble';
    },
    /** Bước 17: L3 hạt nắng + lá bay (Làng & Rừng Jura). */
    drawAmbient(ctx, map, t) {
      if (T.SunnyArt && (map.groundStyle === 'village' || map.groundStyle === 'jura')) T.SunnyArt.drawAmbient(ctx, map, t);
      if (T.DungeonArt) T.DungeonArt.drawAmbient(ctx, map, t);
    },
    /** Chi tiết động mỗi frame (chỉ các điểm trong khung nhìn). */
    drawDynamic(ctx, cam, map, t) {
      const S = Config.WORLD_SCALE;
      const vw = Config.VIEW_W / S, vh = Config.VIEW_H / S;
      ctx.save();
      for (const p of map.fxPoints || []) {
        if (p.x < cam.x - 16 || p.y < cam.y - 16 || p.x > cam.x + vw + 16 || p.y > cam.y + vh + 16) continue;
        const sp = cam.toScreen(p.x, p.y);
        if (p.t === 'wave') {
          const k = ((t * 0.35 + p.ph) % 1);
          const x = sp.x + (k * 26 - 13) * S;
          ctx.fillStyle = `rgba(224,242,254,${0.45 * Math.sin(k * Math.PI)})`;
          ctx.fillRect(Math.round(x), Math.round(sp.y), 5 * S, S);
          ctx.fillRect(Math.round(x + 2 * S), Math.round(sp.y - S), 2 * S, S);
        } else if (p.t === 'shimmer') {
          const a = Math.max(0, Math.sin(t * 2.6 + p.ph * 20));
          ctx.fillStyle = `rgba(103,232,249,${0.7 * a})`;
          ctx.fillRect(Math.round(sp.x), Math.round(sp.y), S, S);
        } else if (p.t === 'ember') {
          const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.1 + p.ph * 30));
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(251,146,60,${0.55 * a})`;
          ctx.fillRect(Math.round(sp.x - S), Math.round(sp.y - S), 3 * S, 3 * S);
          ctx.globalCompositeOperation = 'source-over';
        } else if (p.t === 'bubble') {
          const k = (t / 3 + p.ph) % 1;
          if (k < 0.8) {
            ctx.strokeStyle = `rgba(190,242,160,${0.6 * (1 - k)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(sp.x, sp.y - k * 4 * S, (1 + k * 1.5) * S, 0, Math.PI * 2); ctx.stroke();
          }
        } else if (p.t === 'glint') {
          const a = Math.max(0, Math.sin(t * 1.8 + p.ph * 40));
          ctx.fillStyle = `rgba(253,230,138,${0.8 * a * a})`;
          ctx.fillRect(Math.round(sp.x - S), Math.round(sp.y), 3 * S, S);
          ctx.fillRect(Math.round(sp.x), Math.round(sp.y - S), S, 3 * S);
        } else if (p.t === 'mote') {
          const k = (t / 6 + p.ph) % 1;
          ctx.fillStyle = `rgba(125,211,252,${0.5 * Math.sin(k * Math.PI)})`;
          ctx.fillRect(Math.round(sp.x + Math.sin(t + p.ph * 9) * 6 * S), Math.round(sp.y - k * 30 * S), S, S);
        }
      }
      ctx.restore();
    },
  };

  T.GroundArt = GroundArt;
})();
