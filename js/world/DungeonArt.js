/**
 * DungeonArt.js — Bước 18: trùng tu các map ải còn lại theo cùng chất lượng 16-bit JRPG hue-shifting
 * ------------------------------------------------------------------------------------------------
 *   cave    — Hang Veldora (Chương 1): sàn đá lam–tím sáng hơn, rêu ngọc, vũng nước phát sáng, tinh thể Ma Tố;
 *             vách đá 2.5D (mặt đứng có thớ + mép sáng + mặt trên lởm chởm) cài tinh thể lam.
 *   mine    — Hầm Mỏ Dwargon (2-1): sàn sa thạch ấm, ván gỗ, đường ray xe goòng; vách đá nâu có cột chống gỗ.
 *   burning — Bìa Rừng Rực Cháy (2-2, 2-3, 3-4, 5-2, 5-3): cỏ cháy ô-liu/vàng úa, mảng tro, khe than hồng;
 *             tường = cây tán lửa (vàng → cam → đỏ gạch → tím than), tro tàn bay lên (L3).
 *   marble  — Walpurgis & Mê Cung (Chương 6+): cẩm thạch tím sáng hơn, chỉ vàng rực; vách cẩm thạch viền vàng kim.
 * Vẽ 1 lần ra canvas offscreen (L0 nền + L1 vách) như SunnyArt — mỗi frame chỉ drawImage.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TILE = Config.TILE;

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
  const P = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(rgb) : rgb(v)]));

  // ---------------- Bảng màu (hue-shifting: sáng ngả vàng/lục, tối ngả tím/chàm) ----------------
  const PAL = {
    cave: P({
      floor: ['#4A5A9E', '#3C4A8A', '#2E3873'], crack: '#1E1B45', moss: '#2F9E8F', glowW: '#38BDF8', glowL: '#A5F3FC',
      topL: '#8A93D6', top: '#5F68B0', topD: '#434A8C', faceL: '#55569A', face: '#3A3B78', faceD: '#24224F', deep: '#16132E', accent: '#67E8F9', accent2: '#C4B5FD',
      shade: '#1B1640',
    }),
    mine: P({
      floor: ['#C99A68', '#B0824F', '#93693F'], crack: '#4A2E22', plank: ['#D9A35F', '#C48C4A'], plankD: '#7A4A26', rail: '#9CA3AF', railD: '#4B5563',
      topL: '#D6B48A', top: '#A88160', topD: '#7E5E45', faceL: '#8C6548', face: '#6A4A35', faceD: '#432C22', deep: '#22150F', accent: '#C98F55', accent2: '#FBBF24',
      shade: '#3A1F2E',
    }),
    burning: P({
      floor: ['#B9A64E', '#94913F', '#6F7536'], ash: ['#8E7F78', '#6E625E'], dirt: '#C9763F', dirtEdge: '#9C5230', ember: '#FB923C', emberL: '#FDE68A',
      shade: '#3B1D3A',
      leafTop: '#FFD166', leaf: '#F08A3C', leafUnder: '#B23A2A', leafDeep: '#2A1530', trunk: '#3E2630', trunkL: '#5C3A3A', trunkD: '#24131E',
    }),
    marble: P({
      floor: ['#4B3C86', '#3D3072', '#2F255C'], seam: '#E8BE50', vein: '#8B7CC8',
      topL: '#8F80D0', top: '#5F519E', topD: '#463A7E', faceL: '#4C3F86', face: '#372C68', faceD: '#231A47', deep: '#120D24', accent: '#F0C75A', accent2: '#FDE68A',
      shade: '#140F2C',
    }),
  };
  const HANDLED = new Set(['cave', 'mine', 'burning', 'marble']);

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
    const set = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; };
    const get = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    return { img, d, W, H, kind, set, get };
  }
  /** Khoảng cách (px, tối đa max) tới ô KHÁC loại theo 4 hướng. want(i) = true nếu là "đích". */
  function dist4(kind, W, H, isTarget, max) {
    const up = new Uint8Array(W * H).fill(max), dn = new Uint8Array(W * H).fill(max), lf = new Uint8Array(W * H).fill(max), rt = new Uint8Array(W * H).fill(max);
    for (let x = 0; x < W; x++) {
      let r = max; for (let y = 0; y < H; y++) { const i = y * W + x; r = isTarget(kind[i]) ? 0 : Math.min(max, r + 1); up[i] = r; }
      r = max; for (let y = H - 1; y >= 0; y--) { const i = y * W + x; r = isTarget(kind[i]) ? 0 : Math.min(max, r + 1); dn[i] = r; }
    }
    for (let y = 0; y < H; y++) {
      let r = max; for (let x = 0; x < W; x++) { const i = y * W + x; r = isTarget(kind[i]) ? 0 : Math.min(max, r + 1); lf[i] = r; }
      r = max; for (let x = W - 1; x >= 0; x--) { const i = y * W + x; r = isTarget(kind[i]) ? 0 : Math.min(max, r + 1); rt[i] = r; }
    }
    return { up, dn, lf, rt };
  }

  // =====================================================================
  //  L0 — NỀN
  // =====================================================================
  function paint(g, map) {
    const style = map.groundStyle;
    const C = PAL[style];
    const dp = style === 'burning' ? C.leafDeep : C.deep;
    map.voidColor = '#' + dp.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    const B = buffer(g, map);
    const { W, H, kind, set } = B;
    const fx = (map.fxPoints = []);
    const WD = dist4(kind, W, H, (k) => k === 0, 14);
    const roomCache = new Map();
    const roomOf = (x, y) => { const k = (Math.floor(y / TILE) << 12) | Math.floor(x / TILE); if (!roomCache.has(k)) roomCache.set(k, map.roomAtTile(Math.floor(x / TILE), Math.floor(y / TILE))); return roomCache.get(k); };
    const V = map.groundVariant || 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = kind[i];
      if (k === 0) { set(x, y, style === 'burning' ? mix(C.leafDeep, C.shade, fbm(x / 9, y / 9, 41)) : C.deep); continue; } // nền sau vách (L1 phủ lên)
      let c;
      if (style === 'cave') {
        const [d1, d2, cx, cy] = voronoi(x, y, 13, 31);
        const n = fbm(x / 30, y / 30, 2) + hash(cx, cy, 33) * 0.25;
        c = n > 0.72 ? C.floor[0] : n > 0.45 ? C.floor[1] : C.floor[2];
        if (d2 - d1 < 1.1) c = mix(c, C.crack, 0.55); // khe phiến đá
        else if (d2 - d1 < 2.2 && y % 2 === 0) c = mix(c, C.floor[0], 0.25); // mép phiến sáng (nắng hang từ trên)
        if (fbm(x / 22, y / 22, 44) > 0.72) c = mix(c, C.moss, 0.45); // rêu ngọc
        const pud = fbm(x / 28, y / 28, 21);
        if (pud > 0.76) { c = pud > 0.775 ? C.glowW : mix(C.glowW, C.glowL, 0.6); if (pud > 0.78 && hash(x, y, 38) < 0.012) fx.push({ t: 'shimmer', x, y, ph: hash(x, y, 39) }); }
        if (hash(x, y, 37) < 0.004) c = C.accent2;
      } else if (style === 'mine') {
        const [d1, d2, cx, cy] = voronoi(x, y, 15, 51);
        const n = fbm(x / 28, y / 28, 4) + hash(cx, cy, 52) * 0.2;
        c = n > 0.66 ? C.floor[0] : n > 0.42 ? C.floor[1] : C.floor[2];
        if (d2 - d1 < 1) c = mix(c, C.crack, 0.5);
        if (hash(x, y, 53) < 0.01) c = mix(c, C.floor[0], 0.6);
        const r = roomOf(x, y);
        if (r) {
          // ván gỗ giữa phòng (~45% phòng) · đường ray xe goòng ngang (~40% phòng)
          if (hash(r.x0, r.y0, 56) < 0.45) {
            const px0 = (r.cx - 3) * TILE, px1 = (r.cx + 4) * TILE, py0 = (r.cy - 2) * TILE, py1 = (r.cy + 3) * TILE;
            if (x >= px0 && x < px1 && y >= py0 && y < py1) { const pl = Math.floor(y / 5); c = y % 5 === 0 ? C.plankD : mix(C.plank[pl % 2], C.plankD, hash(pl, Math.floor(x / 24), 57) * 0.25); }
          } else if (hash(r.x0, r.y0, 58) < 0.7) {
            const ry = r.cy * TILE + 8, dy = y - ry;
            if (Math.abs(dy) <= 6 && x % 8 < 3) c = C.plankD; // tà vẹt
            if (dy === -5 || dy === 4) c = C.rail; else if (dy === -4 || dy === 5) c = C.railD;
          }
        }
      } else if (style === 'burning') {
        const n = fbm(x / 40, y / 40, 6) * 0.75 + fbm(x / 12, y / 12, 61) * 0.25 + (hash(x, y, 62) - 0.5) * 0.04;
        c = n > 0.6 ? C.floor[0] : n > 0.38 ? C.floor[1] : C.floor[2]; // cỏ úa nắng lửa
        const a = fbm(x / 26, y / 26, 63);
        if (a > 0.62) c = a > 0.7 ? C.ash[1] : C.ash[0]; // mảng tro
        const dd = fbm(x / 34, y / 34, 64);
        if (dd > 0.66) {
          c = C.dirt;
          if (dd < 0.672) c = C.dirtEdge;
          else if (fbm(x / 7, y / 7, 65) > 0.7) { c = mix(C.ember, C.emberL, hash(x, y, 66)); if (hash(x, y, 67) < 0.03) fx.push({ t: 'ember', x, y, ph: hash(x, y, 68) }); }
        }
        if (hash(x >> 3, y >> 3, 69) < 0.05 && (x + y) % 9 === 0 && a <= 0.62) c = mix(c, C.floor[0], 0.6); // cỏ khô
      } else {
        // marble: gạch chéo 45° cẩm thạch tím sáng + chỉ vàng
        const vv = (V % 5) * 0.06;
        const u = x + y, v = x - y + 4096;
        const seam = u % 32 === 0 || v % 32 === 0;
        const chk = (Math.floor(u / 32) + Math.floor(v / 32)) % 2;
        c = chk ? C.floor[0] : C.floor[1];
        c = mix(c, C.vein, Math.max(0, fbm(x / 18, y / 52, 81) - 0.55) * 1.1); // vân đá
        if (vv) c = mix(c, [120, 60, 140], vv);
        if (seam) { c = mix(c, C.seam, 0.75); if (hash(x, y, 83) < 0.006) fx.push({ t: 'glint', x, y, ph: hash(x, y, 84) }); }
        else if ((u + 1) % 32 === 0 || (v + 1) % 32 === 0) c = mix(c, C.floor[2], 0.7);
        else if ((u - 1) % 32 === 0 || (v - 1) % 32 === 0) c = mix(c, C.vein, 0.35);
      }
      if (k === 2) c = style === 'burning' ? rgb('#7C2D12') : style === 'mine' ? rgb('#1F6F8B') : style === 'marble' ? rgb('#2A1F5C') : rgb('#1E78A8');
      // bóng đổ của vách (ngả tím/chàm theo bảng màu): dải mềm dưới vách phía trên, hai bên mảnh hơn
      const up = WD.up[i], lf = WD.lf[i], rt = WD.rt[i];
      let sh = 0;
      if (up < 12) sh = Math.max(sh, 0.55 * Math.pow(1 - (up - 1) / 11, 1.4));
      if (lf < 6) sh = Math.max(sh, 0.32 * (1 - (lf - 1) / 5));
      if (rt < 5) sh = Math.max(sh, 0.2 * (1 - (rt - 1) / 4));
      if (sh > 0) c = mix(c, C.shade, sh);
      set(x, y, c);
    }
    g.putImageData(B.img, 0, 0);
    if (style === 'marble' || style === 'burning') for (const r of map.rooms || []) {
      if (r.type !== 'boss' && r.type !== 'arena') continue;
      const cx = (r.cx + 0.5) * TILE, cy = (r.cy + 0.5) * TILE, R = Math.min(r.x1 - r.x0, r.y1 - r.y0) * TILE * 0.36;
      g.save(); g.strokeStyle = style === 'marble' ? 'rgba(240,199,90,0.4)' : 'rgba(251,146,60,0.35)'; g.lineWidth = 2;
      for (const k2 of [1, 0.72]) { g.beginPath(); g.arc(cx, cy, R * k2, 0, Math.PI * 2); g.stroke(); }
      g.restore();
    }
    if (style === 'cave' || style === 'marble') for (const r of map.rooms || []) for (let k2 = 0; k2 < 6; k2++) fx.push({ t: 'mote', x: (r.x0 + 1 + hash(r.x0, k2, 91) * (r.x1 - r.x0 - 1)) * TILE, y: (r.y0 + 1 + hash(r.y0, k2, 92) * (r.y1 - r.y0 - 1)) * TILE, ph: hash(r.cx, k2, 93) });
    return true;
  }

  // =====================================================================
  //  L1 — VÁCH ĐÁ 2.5D (cave / mine / marble) · RỪNG CÂY LỬA (burning)
  // =====================================================================
  function paintWalls(g1, map) {
    const style = map.groundStyle;
    if (!HANDLED.has(style)) return false;
    if (style === 'burning') {
      if (!T.SunnyArt) return false;
      g1.imageSmoothingEnabled = false;
      for (const t of T.SunnyArt.forestTrees(map)) {
        const im = T.SunnyArt.tree(t.v, 'fire');
        g1.drawImage(im, Math.round(t.x - im.width / 2), Math.round(t.y - im.height));
      }
      return true;
    }
    const C = PAL[style];
    const W = map.pxW, H = map.pxH;
    const img = g1.getImageData(0, 0, W, H), d = img.data;
    const kind = new Uint8Array(W * H);
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const c = map.cell[ty * map.w + tx];
      if (!c) continue;
      for (let y = 0; y < TILE; y++) kind.fill(1, (ty * TILE + y) * W + tx * TILE, (ty * TILE + y) * W + tx * TILE + TILE);
    }
    const D = dist4(kind, W, H, (k) => k === 1, 48);
    const set = (x, y, c) => { const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    const FACE = 14;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (kind[i]) continue;
      const dn = D.dn[i], up = D.up[i], lf = D.lf[i], rt = D.rt[i];
      const near = Math.min(dn, up, lf, rt);
      if (near > 40) continue; // xa sàn: để màu nền tối (void)
      let c;
      if (dn <= FACE) {
        // ---- Mặt đứng (nhìn từ phía Nam): sáng trên → tối dưới, thớ dọc / gạch ----
        const t = 1 - (dn - 1) / FACE;
        c = mix(C.faceL, C.faceD, Math.min(1, t * 1.1));
        if (style === 'cave') {
          const st = (x + Math.floor(vnoise(x / 5, y / 4, 11) * 4)) % 6;
          if (st === 0) c = mix(c, C.faceD, 0.65); else if (st === 2) c = mix(c, C.faceL, 0.3);
        } else if (style === 'mine') {
          const row = Math.floor((FACE - dn) / 5), off = (row % 2) * 6;
          if ((FACE - dn) % 5 === 0 || (x + off) % 12 === 0) c = mix(c, C.faceD, 0.6);
          const post = (x + Math.floor(hash(Math.floor(x / 48), 1, 12) * 8)) % 48;
          if (post < 4) c = post === 0 ? C.faceD : post === 3 ? mix(C.accent, C.faceD, 0.5) : C.accent; // cột chống gỗ
          if (dn >= FACE - 1 && post >= 0) c = mix(C.accent, C.faceD, 0.3); // xà ngang
        } else {
          const pil = x % 40;
          if (pil < 6) c = pil === 0 || pil === 5 ? C.faceD : mix(C.faceL, C.topL, 0.25); // trụ cẩm thạch
          if (dn === FACE || dn === FACE - 1) c = C.accent; // chỉ vàng mép trên
        }
        if (dn === 1) c = mix(C.faceD, C.deep, 0.5); // chân vách tối
        if (dn === FACE) c = mix(c, C.topL, style === 'marble' ? 0 : 0.5); // mép sáng
      } else {
        // ---- Mặt trên: đá lởm chởm, mép sáng giáp sàn, càng sâu càng tối ----
        const n = fbm(x / 10, y / 10, 21) + (hash(x >> 1, y >> 1, 22) - 0.5) * 0.12;
        c = n > 0.62 ? C.topL : n > 0.4 ? C.top : C.topD;
        if (style === 'cave') { const [d1, d2] = voronoi(x, y, 9, 23); if (d2 - d1 < 1) c = C.faceD; }
        if (style === 'marble' && ((x + y) % 24 === 0 || (x - y + 4096) % 24 === 0)) c = mix(c, C.accent, 0.35);
        const rim = Math.min(lf, rt, up, dn - FACE);
        if (rim <= 1) c = C.topL; else if (rim === 2) c = mix(C.topL, C.top, 0.5);
        if (style === 'marble' && rim <= 1) c = C.accent;
        const deepK = Math.min(1, Math.max(0, (near - 10) / 30));
        c = mix(c, C.deep, deepK * 0.85);
        // tinh thể Ma Tố (hang) / đèn lồng (mỏ)
        if (style === 'cave' && near < 18 && hash(x >> 2, y >> 2, 24) < 0.035) {
          const lx = x & 3, ly = y & 3;
          if ((lx === 1 || lx === 2) && ly <= 3) c = ly === 0 ? [236, 254, 255] : hash(x >> 2, y >> 2, 25) < 0.5 ? C.accent : C.accent2;
        }
      }
      set(x, y, c);
    }
    g1.putImageData(img, 0, 0);
    // đèn lồng treo trên vách mỏ (điểm sáng động)
    if (style === 'mine') {
      const fx = map.fxPoints || (map.fxPoints = []);
      for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 52) {
        const i = y * W + x;
        if (!kind[i] && D.dn[i] === 8 && hash(x, y, 31) < 0.6) {
          g1.fillStyle = '#3B2618'; g1.fillRect(x - 1, y - 3, 3, 6);
          g1.fillStyle = '#FBBF24'; g1.fillRect(x, y - 2, 1, 4);
          fx.push({ t: 'ember', x, y, ph: hash(x, y, 32) });
        }
      }
    }
    return true;
  }

  /** L3: tro tàn bay lên ở Rừng Cháy. */
  function drawAmbient(ctx, map, t) {
    if (map.groundStyle !== 'burning') return;
    const W = Config.VIEW_W, H = Config.VIEW_H, S = Config.WORLD_SCALE;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 14; k++) {
      const life = 5 + hash(k, 1, 301) * 5;
      const ph = (t / life + hash(k, 2, 302)) % 1;
      const x = hash(k, 3, 303) * W + Math.sin(t * 1.3 + k) * 22;
      const y = H + 10 - ph * (H + 30);
      const a = Math.sin(ph * Math.PI) * 0.75;
      ctx.fillStyle = `rgba(251,146,60,${a * 0.35})`;
      ctx.fillRect(Math.round(x - S), Math.round(y - S), S * 3, S * 3);
      ctx.fillStyle = `rgba(253,230,138,${a})`;
      ctx.fillRect(Math.round(x), Math.round(y), S, S);
    }
    ctx.restore();
  }

  T.DungeonArt = { handles: (s) => HANDLED.has(s), paint, paintWalls, drawAmbient, PAL };
})();
