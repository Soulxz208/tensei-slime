/**
 * buildings3d.js — Bước 20: Thị Trấn Tempest 3D HD-2D (low-poly + texture pixel NearestFilter)
 * =========================================================================================
 * Chỉ dùng ở chế độ 3D (renderer3d.js). Chế độ 2D giữ nguyên sprite 2D cũ.
 *   · Texture vẽ bằng Offscreen Canvas 64×64 (đá móng, tường kem, ván gỗ, ngói vảy chàm/đỏ/rêu, vàng kim…),
 *     mật độ 1 texel / 1 px thế giới — khớp nhân vật 32×32 & vách hang 3D.
 *   · Mỗi công trình: bệ đá 3D + bậc thang nhô ra, thân khối, mái 2 mặt dốc nhô hiên (đổ bóng thật xuống mặt tiền).
 *   · Gộp hình khối theo vật liệu (1 mesh / vật liệu / công trình) → ít draw call, mượt trên điện thoại.
 *   · Phần động tách riêng: mặt nước + thác (texture chạy), xoáy cổng (AdditiveBlending quay), khói lò rèn,
 *     tượng Slime nhún, Hình Nhân Rơm / Rương rung khi Rimuru chém trúng.
 *   · Cây Rừng Jura 3D: thân gỗ + 4 cụm tán đa diện hue-shifting (#B8EA62 → #5CC249 → #246941), InstancedMesh.
 *   · Giữ nguyên hitbox / vùng tương tác / biển tên / nút [!] (chỉ đọc dữ liệu công trình).
 * Toạ độ: x = x 2D · z = y 2D · y = độ cao. Gốc mỗi công trình = tâm hitbox (collision_box) trên mặt đất.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const TEXEL = 64; // 1 ô texture 64px phủ 64 đơn vị thế giới (1 texel / px)

  // ---------------------------------------------------------------- texture pixel
  const rnd = (s, i) => { const x = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(g, w, h); return c; }
  function px(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
  const TEX_DEF = {
    stone: (g) => { // đá móng: viên đá so le xám ấm, vữa tối, mép sáng
      g.fillStyle = '#5E5648'; g.fillRect(0, 0, 64, 64);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
        const x = c * 16 + (r % 2) * 8, y = r * 8, v = rnd(r, c);
        g.fillStyle = v < 0.33 ? '#9E937F' : v < 0.66 ? '#8E8471' : '#A99E89';
        g.fillRect((x + 1) % 64, y + 1, 14, 6); if (x + 15 > 64) g.fillRect(0, y + 1, x + 15 - 64, 6);
        g.fillStyle = '#C2B8A2'; g.fillRect((x + 1) % 64, y + 1, 13, 1);
        g.fillStyle = '#746A58'; g.fillRect((x + 1) % 64, y + 6, 14, 1);
      }
    },
    plaster: (g) => { // tường kem có vân nhẹ
      g.fillStyle = '#F3E6C8'; g.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 160; i++) px(g, rnd(i, 1) * 64 | 0, rnd(i, 2) * 64 | 0, rnd(i, 3) < 0.5 ? '#E8D8B4' : '#FBF3DE');
    },
    wood: (g) => { // ván gỗ ngang
      for (let y = 0; y < 64; y++) { const pl = y >> 3; g.fillStyle = y % 8 === 0 ? '#5A3322' : pl % 2 ? '#A86C3E' : '#9A6034'; g.fillRect(0, y, 64, 1); }
      for (let i = 0; i < 40; i++) px(g, rnd(i, 4) * 64 | 0, rnd(i, 5) * 64 | 0, '#7A4A28');
      for (let i = 0; i < 8; i++) { const y = i * 8 + 4; px(g, (rnd(i, 6) * 60 | 0) + 2, y, '#3E2418'); }
    },
    darkwood: (g) => { for (let x = 0; x < 64; x++) { g.fillStyle = x % 8 === 0 ? '#2E1A12' : x % 8 < 2 ? '#7A4A30' : '#5C3424'; g.fillRect(x, 0, 1, 64); } },
    roofIndigo: (g) => roofTiles(g, ['#1E3A8A', '#2B4DA8', '#3B63C9', '#152A66']),
    roofRed: (g) => roofTiles(g, ['#8A2E20', '#A83C2A', '#C4553A', '#5E1F16']),
    roofMoss: (g) => roofTiles(g, ['#2F6B3A', '#3F8A48', '#55A85A', '#1F4A28']),
    gold: (g) => { g.fillStyle = '#E8B33A'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 4) { g.fillStyle = '#FDE68A'; g.fillRect(0, y, 64, 1); g.fillStyle = '#B7791F'; g.fillRect(0, y + 3, 64, 1); } },
    iron: (g) => { g.fillStyle = '#3F4650'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 90; i++) px(g, rnd(i, 7) * 64 | 0, rnd(i, 8) * 64 | 0, rnd(i, 9) < 0.5 ? '#5B6470' : '#2A3038'); },
    straw: (g) => { g.fillStyle = '#E3B95A'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 220; i++) { const x = rnd(i, 10) * 64 | 0, y = rnd(i, 11) * 64 | 0; g.fillStyle = rnd(i, 12) < 0.5 ? '#C99A3E' : '#F5D88A'; g.fillRect(x, y, 1, 3); } },
    chest: (g) => { g.fillStyle = '#B91C1C'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) { g.fillStyle = '#991B1B'; g.fillRect(0, i, 64, 1); } g.fillStyle = '#FBBF24'; g.fillRect(0, 28, 64, 6); g.fillRect(28, 0, 6, 64); },
    door: (g) => { // cửa đôi gỗ + tay nắm vàng
      g.fillStyle = '#5A3322'; g.fillRect(0, 0, 64, 64);
      for (let x = 2; x < 62; x += 6) { g.fillStyle = '#7A4A30'; g.fillRect(x, 2, 5, 62); g.fillStyle = '#8E5A3A'; g.fillRect(x, 2, 1, 62); }
      g.fillStyle = '#2E1A12'; g.fillRect(31, 0, 2, 64);
      g.fillStyle = '#FBBF24'; g.fillRect(26, 34, 3, 3); g.fillRect(35, 34, 3, 3);
    },
    window: (g) => { g.fillStyle = '#3E2418'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#FDE68A'; g.fillRect(4, 4, 56, 56); g.fillStyle = '#FBBF24'; g.fillRect(4, 34, 56, 26); g.fillStyle = '#3E2418'; g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4); },
    rune: (g) => { // trụ đá khắc cổ tự (vạch phát sáng vẽ ở lớp emissive riêng)
      TEX_DEF.stone(g);
      g.fillStyle = '#5EEAD4';
      for (let i = 0; i < 6; i++) { const y = 6 + i * 10; g.fillRect(28, y, 8, 1); g.fillRect(31, y - 2, 2, 5); if (i % 2) g.fillRect(25, y + 2, 3, 1); }
    },
    runeViolet: (g) => { TEX_DEF.stone(g); g.fillStyle = '#E9D5FF'; for (let i = 0; i < 6; i++) { const y = 6 + i * 10; g.fillRect(28, y, 8, 1); g.fillRect(31, y - 2, 2, 5); if (i % 2) g.fillRect(36, y + 2, 3, 1); } },
    water: (g) => { g.fillStyle = '#2FA4C0'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 26; i++) { const x = rnd(i, 13) * 64 | 0, y = rnd(i, 14) * 64 | 0; g.fillStyle = rnd(i, 15) < 0.5 ? '#8BE0EB' : '#5DC4D6'; g.fillRect(x, y, 4 + (rnd(i, 16) * 5 | 0), 1); } },
    fall: (g) => { for (let x = 0; x < 64; x++) { g.fillStyle = x % 6 < 2 ? '#E0F7FA' : x % 6 < 4 ? '#8BE0EB' : '#5DC4D6'; g.fillRect(x, 0, 1, 64); } for (let i = 0; i < 30; i++) px(g, rnd(i, 17) * 64 | 0, rnd(i, 18) * 64 | 0, '#FFFFFF'); },
    marble: (g) => { g.fillStyle = '#EEF2F7'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 60; i++) px(g, rnd(i, 19) * 64 | 0, rnd(i, 20) * 64 | 0, '#CBD5E1'); },
    bark: (g) => { for (let x = 0; x < 64; x++) { g.fillStyle = x % 5 === 0 ? '#4A2531' : x % 5 < 2 ? '#8E5341' : '#6E3B2E'; g.fillRect(x, 0, 1, 64); } },
    leafTop: (g) => leaves(g, ['#B8EA62', '#A6E05A', '#D2F58A']),
    leafBody: (g) => leaves(g, ['#5CC249', '#4FAE45', '#7BD453']),
    leafUnder: (g) => leaves(g, ['#246941', '#2F7A3A', '#1E5634']),
    // Bước 21: Rừng Cháy (tán lửa) + vật thể ải
    fireTop: (g) => leaves(g, ['#FFD166', '#FBBF24', '#FFE7A0']),
    fireBody: (g) => leaves(g, ['#F08A3C', '#E2702A', '#FFA45B']),
    fireUnder: (g) => leaves(g, ['#B23A2A', '#8E2A22', '#C9472E']),
    barkBurnt: (g) => { for (let x = 0; x < 64; x++) { g.fillStyle = x % 5 === 0 ? '#1A0F14' : x % 5 < 2 ? '#4A2E2E' : '#33201F'; g.fillRect(x, 0, 1, 64); } for (let i = 0; i < 30; i++) px(g, rnd(i, 31) * 64 | 0, rnd(i, 32) * 64 | 0, '#FB923C'); },
    clay: (g) => { g.fillStyle = '#B5653A'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 6) { g.fillStyle = '#9A522E'; g.fillRect(0, y, 64, 1); } for (let i = 0; i < 80; i++) px(g, rnd(i, 33) * 64 | 0, rnd(i, 34) * 64 | 0, '#CC7A4A'); },
    rock: (g) => { g.fillStyle = '#6B7280'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) px(g, rnd(i, 35) * 64 | 0, rnd(i, 36) * 64 | 0, rnd(i, 37) < 0.5 ? '#8B93A1' : '#4B5563'); },
    caveRock: (g) => { g.fillStyle = '#3F4A86'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) px(g, rnd(i, 38) * 64 | 0, rnd(i, 39) * 64 | 0, rnd(i, 40) < 0.5 ? '#5F6BB0' : '#2B3263'); },
    moss: (g) => leaves(g, ['#4F8F3A', '#3E7A2E', '#6BAE4E']),
    ring: (g) => { g.fillStyle = '#C89A62'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#8E6238'; for (let r = 4; r < 32; r += 5) { g.beginPath(); g.arc(32, 32, r, 0, 6.29); g.stroke(); } },
  };
  function roofTiles(g, [a, b, hi, lo]) { // ngói vảy cá: hàng bán nguyệt so le
    g.fillStyle = lo; g.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) {
      const cx = c * 8 + (r % 2) * 4, cy = r * 8;
      for (let y = 0; y < 8; y++) for (let x = -4; x < 4; x++) {
        if (x * x + (y - 1) * (y - 1) * 0.55 > 15) continue;
        const X = (cx + x + 64) % 64, Y = cy + y;
        px(g, X, Y, y === 0 ? hi : y > 5 ? lo : (x < -1 ? hi : x > 1 ? b : a));
      }
    }
  }
  function leaves(g, cols) { g.fillStyle = cols[0]; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 300; i++) { g.fillStyle = cols[1 + (rnd(i, 21) < 0.5 ? 0 : 1)]; g.fillRect(rnd(i, 22) * 64 | 0, rnd(i, 23) * 64 | 0, 2, 2); } }

  let THREE = null;
  const texCache = {}, matCache = {};
  function tex(name) {
    if (!texCache[name]) {
      const t = new THREE.CanvasTexture(canvas(64, 64, TEX_DEF[name]));
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      texCache[name] = t;
    }
    return texCache[name];
  }
  function mat(name, o = {}) {
    const key = name + JSON.stringify(o);
    if (!matCache[key]) matCache[key] = new THREE.MeshLambertMaterial({ map: tex(name), ...o });
    return matCache[key];
  }
  const glowMat = (hex, o = {}) => { const key = 'glow' + hex + JSON.stringify(o); if (!matCache[key]) matCache[key] = new THREE.MeshBasicMaterial({ color: hex, ...o }); return matCache[key]; };

  // ---------------------------------------------------------------- hình khối (UV theo kích thước thật)
  function boxGeo(w, h, d) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    for (let f = 0; f < 6; f++) {
      const [du, dv] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h];
      for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * du / TEXEL, uv.getY(i) * dv / TEXEL);
    }
    return geo;
  }
  function cylGeo(rt, rb, h, seg) {
    const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
    const uv = geo.attributes.uv, circ = Math.PI * 2 * Math.max(rt, rb);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ / TEXEL, uv.getY(i) * h / TEXEL);
    return geo;
  }
  /** Mái 2 mặt dốc (sống mái chạy theo x), nhô hiên `o` mọi phía; đáy mái ở y = 0. */
  function gableGeo(W, D, H, o) {
    const x0 = -W / 2 - o, x1 = W / 2 + o, zf = D / 2 + o, zb = -D / 2 - o;
    const sl = Math.hypot(zf, H) / TEXEL, u = (x1 - x0) / TEXEL;
    const pos = [], uvs = [];
    const quad = (a, b, c, d, ua, ub, uc, ud) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uvs.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); };
    quad([x0, 0, zf], [x1, 0, zf], [x1, H, 0], [x0, H, 0], [0, 0], [u, 0], [u, sl], [0, sl]); // dốc trước
    quad([x1, 0, zb], [x0, 0, zb], [x0, H, 0], [x1, H, 0], [0, 0], [u, 0], [u, sl], [0, sl]); // dốc sau
    // đầu hồi (tam giác) ở 2 bên, lùi vào trong hiên
    const he = H * o / zf;
    for (const [x, s] of [[-W / 2, -1], [W / 2, 1]]) {
      const a = [x, he, D / 2], b = [x, he, -D / 2], c = [x, H * (1 - (o * 0) / zf), 0];
      if (s < 0) { pos.push(...a, ...c, ...b); } else { pos.push(...a, ...b, ...c); }
      uvs.push(0, 0, D / TEXEL, 0, D / 2 / TEXEL, H / TEXEL);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }

  /** Bộ gom: part(geo, matKey, x, y, z, rotY) → gộp theo vật liệu thành ít mesh. */
  class Kit {
    constructor() { this.parts = new Map(); this.mats = new Map(); this.extra = []; }
    add(geo, material, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.applyMatrix4(m);
      const k = material.uuid;
      if (!this.parts.has(k)) { this.parts.set(k, []); this.mats.set(k, material); }
      this.parts.get(k).push(g);
      return this;
    }
    box(w, h, d, material, x, y, z, ry = 0) { return this.add(boxGeo(w, h, d), material, x, y + h / 2, z, ry); }
    /** Mesh riêng (phần động) — không gộp. */
    mesh(geo, material, x, y, z) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); this.extra.push(m); return m; }
    build() {
      const grp = new THREE.Group();
      for (const [k, list] of this.parts) {
        let n = 0; for (const g of list) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        let o = 0;
        for (const g of list) {
          if (!g.attributes.normal) g.computeVertexNormals();
          pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
          if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
          o += g.attributes.position.count;
          g.dispose();
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        const mesh = new THREE.Mesh(geo, this.mats.get(k));
        mesh.castShadow = true; mesh.receiveShadow = true;
        grp.add(mesh);
      }
      for (const m of this.extra) grp.add(m);
      return grp;
    }
  }

  // bệ đá + bậc thang nhô ra phía trước (z+)
  function plinth(K, W, D, h, steps, stepW) {
    K.box(W + 6, h, D + 6, mat('stone'), 0, 0, 0);
    for (let i = 0; i < steps; i++) K.box(stepW, h * (steps - i) / steps, 4, mat('stone'), 0, 0, D / 2 + 3 + i * 4 + 2);
  }
  function crystal(K, x, y, z, s, hex) {
    K.add(new THREE.OctahedronGeometry(s, 0).scale(0.6, 1.4, 0.6), glowMat(hex), x, y + s * 1.2, z, rnd(x, z) * 3);
  }

  // ---------------------------------------------------------------- 8 công trình
  const BUILD = {
    /** Dinh Thự Rimuru: 2 tầng tường kem – cột gỗ, mái ngói chàm 2 tầng, sống nóc vàng, huy hiệu Slime, 2 lồng đèn. */
    tempest_hall(b, K, A) {
      const W = b.col.w, D = b.col.h;
      plinth(K, W, D, 4, 3, 26);
      K.box(W - 4, 22, D - 4, mat('plaster'), 0, 4, 0);
      K.box(W - 14, 16, D - 10, mat('plaster'), 0, 26 + 6, -1);
      for (const x of [-W / 2 + 3, -10, 10, W / 2 - 3]) K.box(3, 22, 3, mat('darkwood'), x, 4, D / 2 - 2); // cột gỗ trầm
      K.box(W - 2, 2, D - 2, mat('darkwood'), 0, 25, 0);
      K.add(gableGeo(W - 4, D - 4, 9, 6), mat('roofIndigo', { side: THREE.DoubleSide }), 0, 25, 0); // mái tầng 1 (hiên)
      K.add(gableGeo(W - 14, D - 10, 13, 6), mat('roofIndigo', { side: THREE.DoubleSide }), 0, 41, -1); // mái tầng 2
      K.box(W - 6, 3, 3, mat('gold'), 0, 53, -1); // sống nóc vàng kim
      for (const s of [-1, 1]) K.add(boxGeo(6, 3, 3), mat('gold'), s * (W / 2 - 2), 56, -1, 0, 0, s * 0.5); // 2 đầu uốn cong lên
      K.box(18, 18, 1, mat('door'), 0, 4, D / 2 - 1.5);
      for (const s of [-1, 1]) K.box(9, 8, 1, mat('window'), s * 20, 12, D / 2 - 1.6);
      // huy hiệu Slime phát sáng phía trên cửa
      const em = K.mesh(new THREE.CircleGeometry(6, 16), glowMat(0x7dd3fc), 0, 34, D / 2 - 3.5);
      em.scale.set(1.2, 0.85, 1);
      K.mesh(new THREE.CircleGeometry(1, 8), glowMat(0x0b1526), -2.5, 34, D / 2 - 3.3);
      K.mesh(new THREE.CircleGeometry(1, 8), glowMat(0x0b1526), 2.5, 34, D / 2 - 3.3);
      // 2 lồng đèn 3D
      for (const s of [-1, 1]) {
        K.box(1.5, 14, 1.5, mat('darkwood'), s * 15, 4, D / 2 + 5);
        K.add(new THREE.BoxGeometry(5, 6, 5), glowMat(0xffd27a), s * 15, 21, D / 2 + 5);
        K.box(6, 1, 6, mat('darkwood'), s * 15, 24, D / 2 + 5);
        A.lights.push({ x: s * 15, h: 21, z: D / 2 + 7, color: 0xffc56b, i: 1.0, d: 90, flick: 0.08 });
      }
      A.top = 58;
    },
    /** Xưởng Rèn: thân đá, mái ngói đỏ nâu, ống khói nhả khói, hiên gỗ mở bên phải: lò rèn rực lửa, đe sắt, thùng nước, biển búa. */
    tempest_smithy(b, K, A) {
      const W = b.col.w, D = b.col.h, main = W * 0.62, mx = -W / 2 + main / 2;
      plinth(K, W, D, 3, 2, 22);
      K.box(main, 24, D - 4, mat('stone'), mx, 3, 0);
      K.add(gableGeo(main, D - 4, 12, 5), mat('roofRed', { side: THREE.DoubleSide }), mx, 25, 0);
      K.box(9, 22, 9, mat('stone'), mx - main / 2 + 9, 27, -4); // ống khói đá
      K.box(16, 16, 1, mat('door'), mx, 3, D / 2 - 1.5);
      // hiên gỗ mở bên phải
      const px0 = -W / 2 + main, pw = W - main, pc = px0 + pw / 2;
      K.box(pw, 2, D - 4, mat('wood'), pc, 3, 0);
      for (const x of [px0 + 3, px0 + pw - 3]) for (const z of [-D / 2 + 4, D / 2 - 4]) K.box(2.5, 20, 2.5, mat('darkwood'), x, 3, z);
      K.add(gableGeo(pw, D - 4, 6, 3), mat('roofRed', { side: THREE.DoubleSide }), pc, 23, 0);
      // lò rèn hốc sâu
      K.box(12, 12, 10, mat('stone'), pc, 5, -4);
      K.mesh(new THREE.PlaneGeometry(7, 6), glowMat(0xff7a2a), pc, 10, 1.1);
      K.mesh(new THREE.PlaneGeometry(4, 3), glowMat(0xfff1a8), pc, 9, 1.2);
      // đe sắt + thùng nước tôi kiếm
      K.box(7, 3, 4, mat('iron'), pc - 2, 5, 8); K.box(3, 3, 3, mat('iron'), pc - 2, 5, 8); K.box(9, 2, 4, mat('iron'), pc - 2, 8, 8);
      K.add(cylGeo(3.5, 3.5, 6, 8), mat('wood'), pc + 8, 8, 8);
      K.mesh(new THREE.CircleGeometry(3, 8), glowMat(0x38bdf8), pc + 8, 11.1, 8).rotation.x = -Math.PI / 2;
      // biển hiệu búa treo
      const sign = K.mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(canvas(20, 16, (g) => { g.fillStyle = '#7A4A30'; g.fillRect(0, 0, 20, 16); g.fillStyle = '#2E1A12'; g.fillRect(0, 0, 20, 1); g.fillRect(0, 15, 20, 1); g.fillStyle = '#9CA3AF'; g.fillRect(5, 4, 10, 4); g.fillStyle = '#B97A45'; g.fillRect(9, 8, 2, 6); })), side: THREE.DoubleSide }), px0 + 2, 18, D / 2 + 1);
      sign.material.map.magFilter = THREE.NearestFilter;
      A.forge = { x: pc, h: 11, z: 3 };
      A.lights.push({ x: pc, h: 12, z: 6, color: 0xff7a2a, i: 1.6, d: 120, flick: 0.35 });
      // khói ống khói (6 tấm mờ bay lên, lặp vòng)
      A.smoke = [];
      for (let i = 0; i < 6; i++) {
        const m = K.mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: 0xd8d4cc, transparent: true, opacity: 0.5, depthWrite: false }), mx - main / 2 + 9, 52, -4);
        A.smoke.push({ m, ph: i / 6, x0: m.position.x });
      }
      A.top = 50;
    },
    /** Quảng Trường: hồ bát giác thành đá dày, 4 trụ góc tinh thể xanh, 3 bậc thang, nước gợn, bệ cẩm thạch chữ thập vàng, tượng Slime + 2 thác. */
    tempest_slime_plaza(b, K, A) {
      const W = b.col.w, D = b.col.h, R = Math.min(W, D * 1.6) / 2;
      const oct = (r, h, open) => { const g = open ? new THREE.CylinderGeometry(r, r, h, 8, 1, true) : cylGeo(r, r, h, 8); g.rotateY(Math.PI / 8); return g; };
      K.add(oct(R + 2, 3), mat('stone'), 0, 1.5, 0); // đáy hồ
      // thành hồ bát giác dày: mặt ngoài + mặt trong (hở nắp) + gờ đỉnh
      K.add(oct(R, 8, true), mat('stone', { side: THREE.DoubleSide }), 0, 4, 0);
      K.add(oct(R - 3, 8, true), mat('stone', { side: THREE.DoubleSide }), 0, 4, 0);
      const rim = new THREE.RingGeometry(R - 3, R, 8, 1); rim.rotateX(-Math.PI / 2); rim.rotateY(Math.PI / 8);
      K.add(rim, mat('marble', { side: THREE.DoubleSide }), 0, 8, 0);
      for (let i = 0; i < 3; i++) K.box(26, 3 - i, 4, mat('stone'), 0, 0, R * 0.92 + 2 + i * 4); // 3 bậc
      const water = K.mesh(oct(R - 3, 1), mat('water', { transparent: true, opacity: 0.92 }), 0, 7, 0);
      water.receiveShadow = true;
      A.water = water.material.map;
      for (let i = 0; i < 4; i++) { // 4 trụ góc + tinh thể xanh
        const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a) * (R + 1), z = Math.sin(a) * (R + 1) * 0.92;
        K.box(5, 12, 5, mat('stone'), x, 0, z);
        crystal(K, x, 12, z, 2.6, 0x67e8f9);
      }
      K.add(oct(8, 10), mat('marble'), 0, 8, 0); // bệ cẩm thạch
      K.box(1.6, 7, 0.6, mat('gold'), 0, 9, 8.1); K.box(5, 1.6, 0.6, mat('gold'), 0, 12, 8.1); // chữ thập vàng
      // tượng Rimuru Slime đầu tròn (khối cầu dẹt bóng trong suốt)
      const slime = K.mesh(new THREE.SphereGeometry(8, 16, 12), new THREE.MeshPhongMaterial({ color: 0x7dd3fc, emissive: 0x0c4a6e, emissiveIntensity: 0.35, shininess: 90, specular: 0xffffff, transparent: true, opacity: 0.9 }), 0, 22, 0);
      slime.scale.set(1.15, 0.72, 1);
      slime.castShadow = true;
      for (const s of [-1, 1]) K.mesh(new THREE.CircleGeometry(1.1, 8), glowMat(0x0b1526), s * 3, 23, 7.2);
      A.slime = slime;
      // 2 dòng thác chảy xuống hồ
      A.falls = [];
      for (const s of [-1, 1]) {
        const f = K.mesh(new THREE.PlaneGeometry(4, 11), new THREE.MeshBasicMaterial({ map: tex('fall'), transparent: true, opacity: 0.85, depthWrite: false }), s * 7, 13, 6);
        f.rotation.y = s * 0.5;
        A.falls.push(f);
      }
      A.lights.push({ x: 0, h: 26, z: 4, color: 0x7dd3fc, i: 1.2, d: 130, flick: 0.1 });
      A.top = 32;
    },
    /** Phòng Pha Chế: tường gỗ–kem, mái ngói rêu, cửa sổ tròn khung đồng phát lam, quầy gỗ 3 bình Full Potion. */
    tempest_alchemy(b, K, A) {
      const W = b.col.w, D = b.col.h;
      plinth(K, W, D, 3, 2, 20);
      K.box(W - 4, 20, D - 4, mat('plaster'), 0, 3, 0);
      K.box(W - 4, 6, D - 3.6, mat('wood'), 0, 3, 0); // chân tường gỗ
      for (const x of [-W / 2 + 3, W / 2 - 3]) K.box(3, 20, 3, mat('darkwood'), x, 3, D / 2 - 2);
      K.add(gableGeo(W - 4, D - 4, 12, 5), mat('roofMoss', { side: THREE.DoubleSide }), 0, 23, 0);
      K.box(12, 15, 1, mat('door'), -8, 3, D / 2 - 1.5);
      const win = K.mesh(new THREE.CircleGeometry(4.5, 12), glowMat(0x60a5fa), 12, 15, D / 2 - 1.4);
      K.mesh(new THREE.RingGeometry(4.5, 5.8, 12), glowMat(0xc08a3e, { side: THREE.DoubleSide }), 12, 15, D / 2 - 1.3);
      win.renderOrder = 1;
      // quầy gỗ ngoài hiên + 3 bình
      K.box(22, 8, 5, mat('wood'), 12, 0, D / 2 + 6);
      [0x60a5fa, 0x4ade80, 0xc084fc].forEach((c, i) => {
        K.add(cylGeo(1.4, 1.8, 4, 6), glowMat(c), 5 + i * 7, 10, D / 2 + 6);
        K.add(new THREE.SphereGeometry(1.4, 6, 4), glowMat(c), 5 + i * 7, 12.5, D / 2 + 6);
      });
      A.lights.push({ x: 12, h: 14, z: D / 2 + 8, color: 0x86efac, i: 0.9, d: 90, flick: 0.12 });
      A.top = 36;
    },
    tempest_adventure_gate(b, K, A) { gate(b, K, A, 'rune', 0x2dd4bf, 0x67e8f9, false); },
    tempest_labyrinth_gate(b, K, A) { gate(b, K, A, 'runeViolet', 0xc084fc, 0xfde047, true); },
    /** Hình Nhân Rơm: cọc gỗ + thân rơm + đầu + tay; rung lắc khi bị chém. */
    prop_training_dummy(b, K, A) {
      K.box(10, 2, 8, mat('wood'), 0, 0, 0);
      const g = new THREE.Group();
      const add = (geo, m, x, y, z) => { const mm = new THREE.Mesh(geo, m); mm.position.set(x, y, z); mm.castShadow = true; g.add(mm); };
      add(boxGeo(2.5, 26, 2.5), mat('darkwood'), 0, 13, 0);
      add(cylGeo(4.5, 5, 12, 8), mat('straw'), 0, 18, 0);
      add(boxGeo(20, 2.5, 2.5), mat('darkwood'), 0, 21, 0);
      add(new THREE.SphereGeometry(4.2, 8, 6), mat('straw'), 0, 28, 0);
      add(boxGeo(9, 1.6, 0.4), glowMat(0xb91c1c), 0, 14, 5.1);
      g.position.y = 2;
      K.extra.push(g);
      A.wobble = g;
      A.top = 34;
    },
    /** Rương Kho Đồ: thân + nắp vòm đỏ đai vàng; rung khi bị chém. */
    prop_storage_chest(b, K, A) {
      const g = new THREE.Group();
      const add = (geo, m, x, y, z, rz = 0) => { const mm = new THREE.Mesh(geo, m); mm.position.set(x, y, z); mm.rotation.z = rz; mm.castShadow = true; g.add(mm); };
      add(boxGeo(22, 10, 14), mat('chest'), 0, 5, 0);
      const lid = new THREE.CylinderGeometry(7, 7, 22, 10, 1, false, 0, Math.PI); lid.rotateZ(Math.PI / 2); lid.rotateX(Math.PI / 2);
      add(lid, mat('chest'), 0, 10, 0);
      add(boxGeo(4, 5, 1), mat('gold'), 0, 9, 7.2);
      K.extra.push(g);
      A.wobble = g;
      A.top = 20;
    },
  };
  /** Cổng vòm đá: 2 trụ khắc cổ tự phát sáng, vòm, bệ bậc thang, tinh thể 2 bên chân, xoáy năng lượng quay. */
  function gate(b, K, A, runeTex, swirlA, swirlB, gold) {
    const W = b.col.w, D = b.col.h;
    plinth(K, W, D, 3, 2, 24);
    for (const s of [-1, 1]) {
      K.box(10, 34, 10, mat(runeTex), s * (W / 2 - 7), 3, 0);
      K.box(13, 3, 13, mat('stone'), s * (W / 2 - 7), 37, 0);
      crystal(K, s * (W / 2 + 2), 3, D / 2, 3.2, swirlA); crystal(K, s * (W / 2 - 1), 3, D / 2 + 4, 2.2, swirlA);
    }
    K.box(W + 2, 6, 12, mat('stone'), 0, 40, 0);
    K.box(W - 10, 4, 10, mat(gold ? 'gold' : 'stone'), 0, 46, 0);
    // xoáy năng lượng (canvas xoắn ốc) — AdditiveBlending quay
    const sw = canvas(64, 64, (g) => {
      const C = 32;
      for (let a = 0; a < 3; a++) for (let i = 0; i < 160; i++) {
        const u = i / 160, an = a * 2.094 + u * 7, r = u * 30;
        g.fillStyle = i % 3 ? '#' + swirlA.toString(16).padStart(6, '0') : '#' + swirlB.toString(16).padStart(6, '0');
        g.fillRect(C + Math.cos(an) * r | 0, C + Math.sin(an) * r | 0, 2, 2);
      }
      g.fillStyle = '#FFFFFF'; g.fillRect(30, 30, 4, 4);
    });
    const st = new THREE.CanvasTexture(sw); st.magFilter = THREE.NearestFilter; st.minFilter = THREE.NearestFilter;
    const swirl = K.mesh(new THREE.CircleGeometry(W / 2 - 13, 24), new THREE.MeshBasicMaterial({ map: st, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 21, 0);
    A.swirl = swirl;
    A.lights.push({ x: 0, h: 18, z: D / 2 + 6, color: swirlA, i: 1.4, d: 130, flick: 0.15 });
    A.top = 50;
  }

  // ---------------------------------------------------------------- cây Rừng Jura 3D (InstancedMesh)
  const CLUSTERS = [ // [tex, bán kính, dx, dy, dz]
    ['leafUnder', 11, 0, 15, 4], ['leafBody', 13, 0, 23, 0], ['leafBody', 9, -9, 20, 1], ['leafBody', 9, 9, 19, 2], ['leafTop', 8, -3, 31, -2],
  ];
  const FIRE = { leafTop: 'fireTop', leafBody: 'fireBody', leafUnder: 'fireUnder' };
  function forest(group, trees, pal) {
    if (!trees.length) return;
    const trunkG = cylGeo(2.4, 3.4, 16, 6); trunkG.translate(0, 8, 0);
    const trunk = new THREE.InstancedMesh(trunkG, mat(pal === 'fire' ? 'barkBurnt' : 'bark'), trees.length);
    const parts = CLUSTERS.map(([tx0, r]) => {
      const tx = pal === 'fire' ? FIRE[tx0] : tx0; const g = new THREE.IcosahedronGeometry(r, 0); g.computeVertexNormals(); /* pháp tuyến mặt → khối đa diện sắc cạnh */ return new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: tex(tx) }), trees.length); });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    trees.forEach((t, i) => {
      const sc = t.s || 1, ry = t.r || 0;
      e.set(0, ry, 0); q.setFromEuler(e); s.set(sc, sc, sc); p.set(t.x, 0, t.y);
      m4.compose(p, q, s); trunk.setMatrixAt(i, m4);
      CLUSTERS.forEach(([, , dx, dy, dz], k) => {
        const c = Math.cos(ry), sn = Math.sin(ry);
        p.set(t.x + (dx * c + dz * sn) * sc, dy * sc, t.y + (-dx * sn + dz * c) * sc);
        e.set(rnd(i, k) * 2, rnd(i, k + 5) * 3, 0); q.setFromEuler(e);
        const j = 0.9 + rnd(i, k + 9) * 0.25; s.set(sc * j, sc * j * 0.92, sc * j);
        m4.compose(p, q, s); parts[k].setMatrixAt(i, m4);
      });
    });
    for (const m of [trunk, ...parts]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
  }

  // ---------------------------------------------------------------- API cho renderer3d
  const Buildings3D = {
    has(id) { return !!BUILD[id]; },
    /** Dựng 1 công trình → { group, lights[], top, update(t, dt, sc) } (đã đặt đúng vị trí thế giới). */
    build(b) {
      THREE = window.THREE;
      const K = new Kit();
      const A = { lights: [], top: 40 };
      BUILD[b.id](b, K, A);
      const grp = K.build();
      const cx = b.col.x + b.col.w / 2, cz = b.col.y + b.col.h / 2;
      grp.position.set(cx, 0, cz);
      grp.traverse((o) => { if (o.isMesh && o.castShadow === false && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
      let hitT = 0;
      return {
        group: grp,
        top: A.top,
        lights(t) { return A.lights.map((L) => ({ x: cx + L.x, y: cz + L.z, h: L.h, color: L.color, i: L.i * (1 - L.flick + L.flick * 2 * (0.5 + 0.5 * Math.sin(t * 13 + L.x) * Math.sin(t * 7.3))), d: L.d })); },
        update(t, dt, sc) {
          if (A.water) { A.water.offset.x = (t * 0.03) % 1; A.water.offset.y = (t * 0.05) % 1; }
          if (A.falls) for (const f of A.falls) f.material.map.offset.y = (t * 1.4) % 1;
          if (A.slime) { A.slime.position.y = 22 + Math.sin(t * 2.2) * 0.8; A.slime.scale.y = 0.72 + Math.sin(t * 2.2) * 0.03; }
          if (A.swirl) { A.swirl.rotation.z = -t * 1.8; A.swirl.visible = !b.locked; A.swirl.material.opacity = 0.75 + 0.25 * Math.sin(t * 3); }
          if (A.smoke) for (const s of A.smoke) {
            const k = (t * 0.35 + s.ph) % 1;
            s.m.position.y = 50 + k * 30; s.m.position.x = s.x0 + Math.sin(k * 4 + s.ph * 9) * 3;
            s.m.material.opacity = 0.45 * Math.sin(k * Math.PI); s.m.scale.setScalar(0.6 + k * 1.4);
          }
          // Hình Nhân Rơm / Rương: rung lắc khi Rimuru chém trúng (đứng gần + đang vung đòn)
          if (A.wobble && sc) {
            const p = (sc.actors || []).find((a) => a.kind === 'player');
            if (p && p.anim.isPlayingAttack() && Math.hypot(p.x - cx, p.y - (b.col.y + b.col.h)) < 44 && hitT <= 0.05) hitT = 0.5;
            hitT = Math.max(0, hitT - dt);
            A.wobble.rotation.z = Math.sin(t * 40) * 0.22 * hitT;
            A.wobble.rotation.x = Math.sin(t * 33) * 0.08 * hitT;
          }
        },
      };
    },
    /** Rừng 3D cho Làng: cây bức tường rừng + cây trong làng. trees: [{ x, y, s, r }] */
    forest(group, trees, pal) { THREE = window.THREE; forest(group, trees, pal); },
    /** Bước 21: bộ dụng cụ dùng chung cho props3d.js (texture pixel + hình khối có UV theo kích thước thật). */
    kit() { THREE = window.THREE; return { tex, mat, glowMat, boxGeo, cylGeo }; },
  };
  T.Buildings3D = Buildings3D;
})();
