/**
 * props3d.js — Bước 21: vật thể môi trường ải 3D thật (chỉ chế độ 3D HD-2D; 2D giữ sprite cũ)
 * ============================================================================================
 * Mỗi LOẠI vật thể = 1 bộ THREE.InstancedMesh (mỗi phần hình khối 1 draw call cho mọi bản sao) — nhẹ trên điện thoại.
 *   · Thùng gỗ / Chum gốm / Rương báu   : khối nhỏ gọn; vỡ → bung mảnh gỗ / đất 3D rơi xuống sàn (có nảy).
 *   · Gốc cây · Đá rêu · Thạch nhũ        : đa diện thấp cạnh (Dodecahedron / Cone) bọc texture đá pixel.
 *   · Đá Ma Thạch xanh / tím             : cụm 3 tinh thể chóp nhọn nghiêng chụm, emissive; vỡ → nổ mảnh tinh thể.
 *   · Quặng Ma Thạch                      : đá + 2 tinh thể nhỏ (đào xong còn đá).
 *   · Cỏ / Hoa / Thảo dược Hipokute       : 2 mặt phẳng đan chéo chữ X đung đưa theo gió; Hipokute có quầng xanh ngọc.
 * Trạng thái (vỡ / đã hái / đã mở) đọc từ prop.sprite mỗi frame — KHÔNG sửa logic game.
 * Vật thể sinh thêm giữa chừng (rương thưởng…) không thuộc bộ instanced → renderer3d vẽ standee như cũ.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  let THREE = null, K = null;

  // ---------------------------------------------------------------- định nghĩa hình khối từng loại
  // part: { geo(), mat(), x, y, z, rx, ry, rz, sx, sy, sz, when: (state) => bool }
  const base = (id) => String(id).replace(/_(broken|open|closed|picked|mined)$/, '');
  const stateOf = (p) => (/_broken$/.test(p.sprite) ? 'broken' : /_open$/.test(p.sprite) ? 'open' : /_picked$/.test(p.sprite) ? 'picked' : /_mined$/.test(p.sprite) ? 'mined' : 'idle');
  function crystalGeo(s) { const g = new THREE.ConeGeometry(s * 0.55, s * 2.4, 5); g.translate(0, s * 1.2, 0); return g; }
  const glowLam = (hex) => new THREE.MeshLambertMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.55 });

  const TYPES = {
    jura_prop_crate: () => [
      { geo: () => K.boxGeo(12, 11, 12), mat: () => K.mat('wood'), y: 5.5, when: (s) => s !== 'broken' },
      { geo: () => K.boxGeo(12.6, 1.6, 12.6), mat: () => K.mat('darkwood'), y: 10, when: (s) => s !== 'broken' },
      { geo: () => K.boxGeo(12.6, 1.6, 12.6), mat: () => K.mat('darkwood'), y: 1.5, when: (s) => s !== 'broken' },
    ],
    jura_prop_jar: () => [
      { geo: () => K.cylGeo(3.5, 4.6, 9, 8), mat: () => K.mat('clay'), y: 4.5, when: (s) => s !== 'broken' },
      { geo: () => K.cylGeo(2.4, 3.2, 3, 8), mat: () => K.mat('clay'), y: 10, when: (s) => s !== 'broken' },
    ],
    jura_prop_chest: () => [
      { geo: () => K.boxGeo(14, 8, 10), mat: () => K.mat('chest'), y: 4 },
      { geo: () => K.boxGeo(14.4, 3, 10.4), mat: () => K.mat('chest'), y: 9.5, when: (s) => s !== 'open' },
      { geo: () => K.boxGeo(14.4, 3, 10.4), mat: () => K.mat('chest'), y: 12, z: -5, rx: -1.1, when: (s) => s === 'open' },
      { geo: () => K.boxGeo(3, 4, 1), mat: () => K.mat('gold'), y: 8, z: 5.2 },
      { geo: () => new THREE.SphereGeometry(3, 8, 6), mat: () => K.glowMat(0xfde047), y: 9, when: (s) => s === 'open' },
    ],
    jura_prop_stump: () => [
      { geo: () => K.cylGeo(5.5, 6.8, 6, 8), mat: () => K.mat('bark'), y: 3 },
      { geo: () => new THREE.CircleGeometry(5.5, 8), mat: () => K.mat('ring'), y: 6.05, rx: -Math.PI / 2 },
    ],
    jura_prop_moss_rock: () => [
      { geo: () => new THREE.DodecahedronGeometry(7, 0), mat: () => K.mat('rock'), y: 4.5, sy: 0.7 },
      { geo: () => new THREE.DodecahedronGeometry(5, 0), mat: () => K.mat('moss'), y: 8, sy: 0.45, x: -1 },
    ],
    cave_prop_stalagmite: () => [
      { geo: () => { const g = new THREE.ConeGeometry(6, 24, 6); g.translate(0, 12, 0); return g; }, mat: () => K.mat('caveRock') },
      { geo: () => { const g = new THREE.ConeGeometry(3.5, 12, 5); g.translate(0, 6, 0); return g; }, mat: () => K.mat('caveRock'), x: 5, z: 2, rz: -0.2 },
    ],
    cave_prop_magisteel_cyan: () => magisteel(0x67e8f9),
    cave_prop_magisteel_purple: () => magisteel(0xc084fc),
    cave_prop_magisteel_ore: () => [
      { geo: () => new THREE.DodecahedronGeometry(6, 0), mat: () => K.mat('caveRock'), y: 3.5, sy: 0.65 },
      { geo: () => crystalGeo(2), mat: () => glowLam(0x67e8f9), x: -2, y: 5, rz: 0.4, when: (s) => s !== 'mined' },
      { geo: () => crystalGeo(1.6), mat: () => glowLam(0x67e8f9), x: 2.5, y: 5, rz: -0.5, when: (s) => s !== 'mined' },
    ],
  };
  function magisteel(hex) { // cụm 3 tinh thể chóp nhọn nghiêng chụm; vỡ → 3 gốc ngắn
    const g = () => glowLam(hex);
    return [
      { geo: () => crystalGeo(3.4), mat: g, rz: 0.08, when: (s) => s !== 'broken' },
      { geo: () => crystalGeo(2.6), mat: g, x: -3.5, z: 1, rz: 0.45, when: (s) => s !== 'broken' },
      { geo: () => crystalGeo(2.4), mat: g, x: 3.5, z: 1.5, rz: -0.5, when: (s) => s !== 'broken' },
      { geo: () => crystalGeo(1.4), mat: g, x: -2, z: 1, sy: 0.45, when: (s) => s === 'broken' },
      { geo: () => crystalGeo(1.2), mat: g, x: 2, z: 1.5, sy: 0.4, when: (s) => s === 'broken' },
      { geo: () => new THREE.DodecahedronGeometry(4, 0), mat: () => K.mat('caveRock'), y: 0.5, sy: 0.4 },
    ];
  }
  // cỏ / hoa / thảo dược: mặt phẳng đan chéo chữ X dùng chính sprite 2D (đổi texture khi đã hái)
  const CROSS = new Set(['jura_prop_flower', 'jura_prop_herb', 'cave_prop_hipokute']);
  const DEBRIS = { jura_prop_crate: [0x9a6034, 0x5a3322], jura_prop_jar: [0xb5653a, 0x9a522e], cave_prop_magisteel_cyan: [0x67e8f9, 0xe0f7fa], cave_prop_magisteel_purple: [0xc084fc, 0xf5d0fe], cave_prop_magisteel_ore: [0x67e8f9, 0x6b7280] };

  // ---------------------------------------------------------------- bộ điều khiển cho 1 map
  function build(map, group) {
    THREE = window.THREE;
    K = T.Buildings3D.kit();
    const sets = []; // { type, props[], parts: [{ mesh, part }] }
    const handled = new Set();
    const byType = new Map();
    for (const p of map.props) {
      const b = base(p.sprite);
      const key = TYPES[b] ? b : CROSS.has(b) ? 'cross:' + b : null;
      if (!key) continue;
      if (!byType.has(key)) byType.set(key, []);
      byType.get(key).push(p);
      handled.add(p);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
    for (const [key, props] of byType) {
      const set = { key, props, parts: [], last: props.map(() => '') };
      if (key.startsWith('cross:')) {
        // 2 tấm chéo + (Hipokute) quầng sáng; mỗi biến thể sprite (đang mọc / đã hái) 1 bộ instanced riêng
        const id0 = key.slice(6);
        for (const sid of [id0, id0 + '_picked']) {
          if (!T.DataTables.tile(sid)) continue;
          const cv = T.TileArt.get(sid);
          const tex = new THREE.CanvasTexture(cv);
          tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
          const glow = id0 === 'cave_prop_hipokute';
          const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, emissive: glow ? 0x14b8a6 : 0x000000, emissiveIntensity: glow ? 0.6 : 0 });
          const geo = new THREE.PlaneGeometry(cv.width, cv.height); geo.translate(0, cv.height / 2, 0);
          for (const rot of [Math.PI / 4, -Math.PI / 4]) {
            const mesh = new THREE.InstancedMesh(geo, mat, props.length);
            mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
            group.add(mesh);
            set.parts.push({ mesh, part: { ry: rot, sway: true, when: (s, p) => p.sprite === sid } });
          }
          if (glow && sid === id0) {
            const halo = new THREE.InstancedMesh(new THREE.CircleGeometry(9, 16), new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), props.length);
            halo.frustumCulled = false; group.add(halo);
            set.parts.push({ mesh: halo, part: { y: 0.4, rx: -Math.PI / 2, pulse: true, when: (s, p) => p.sprite === sid } });
          }
        }
      } else {
        for (const part of TYPES[key]()) {
          const mesh = new THREE.InstancedMesh(part.geo(), part.mat(), props.length);
          mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
          group.add(mesh);
          set.parts.push({ mesh, part });
        }
      }
      sets.push(set);
    }
    // mảnh vỡ 3D (pool 72 khối nhỏ, màu theo từng mảnh)
    const NDEB = 72;
    const debMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), new THREE.MeshLambertMaterial({ color: 0xffffff }), NDEB);
    debMesh.castShadow = true; debMesh.frustumCulled = false;
    const col = new THREE.Color();
    for (let i = 0; i < NDEB; i++) { m4.makeScale(0, 0, 0); debMesh.setMatrixAt(i, m4); debMesh.setColorAt(i, col.setHex(0xffffff)); }
    group.add(debMesh);
    const debs = [];
    let debNext = 0;
    function burst(p, colors) {
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 45;
        const d = { i: debNext, x: p.x, y: 6 + Math.random() * 4, z: p.y, vx: Math.cos(a) * sp, vy: 40 + Math.random() * 50, vz: Math.sin(a) * sp * 0.7, life: 1.1 + Math.random() * 0.4, r: Math.random() * 6, s: 0.6 + Math.random() * 0.8 };
        debNext = (debNext + 1) % NDEB;
        debMesh.setColorAt(d.i, col.setHex(colors[i % colors.length]));
        for (let j = debs.length - 1; j >= 0; j--) if (debs[j].i === d.i) debs.splice(j, 1);
        debs.push(d);
      }
      if (debMesh.instanceColor) debMesh.instanceColor.needsUpdate = true;
    }

    return {
      handles: (p) => handled.has(p),
      update(t, dt) {
        for (const set of sets) {
          const anim = set.parts.some((x) => x.part.sway || x.part.pulse);
          let dirty = anim;
          set.props.forEach((p, i) => {
            const st = stateOf(p);
            const sig = p.sprite;
            if (sig !== set.last[i]) {
              if (set.last[i] && st === 'broken' || set.last[i] && st === 'mined') burst(p, DEBRIS[set.key] || [0x9a6034]);
              set.last[i] = sig; dirty = true;
            }
          });
          if (!dirty) continue;
          for (const { mesh, part } of set.parts) {
            set.props.forEach((p, i) => {
              const show = !part.when || part.when(stateOf(p), p);
              if (!show) { m4.makeScale(0, 0, 0); mesh.setMatrixAt(i, m4); return; }
              const sway = part.sway ? Math.sin(t * 2.2 + p.x * 0.13 + p.y * 0.07) * 0.12 : 0; // đung đưa theo gió
              const pul = part.pulse ? 0.85 + 0.2 * Math.sin(t * 3 + i) : 1;
              const flash = p.flash > 0 ? 1 + p.flash * 0.25 : 1;
              e.set(part.rx || 0, (part.ry || 0) + ((p.tx * 7 + p.ty * 3) % 6) * 0.25 * (part.sway ? 0 : 1), (part.rz || 0) + sway);
              q.setFromEuler(e);
              sc.set((part.sx || 1) * pul * flash, (part.sy || 1) * pul * flash, (part.sz || 1) * pul * flash);
              pos.set(p.x + (part.x || 0), part.y || 0, p.y - 4 + (part.z || 0));
              m4.compose(pos, q, sc);
              mesh.setMatrixAt(i, m4);
            });
            mesh.instanceMatrix.needsUpdate = true;
          }
        }
        // mảnh vỡ: trọng lực + nảy trên sàn, mờ dần bằng thu nhỏ
        if (debs.length) {
          for (let j = debs.length - 1; j >= 0; j--) {
            const d = debs[j];
            d.life -= dt;
            d.vy -= 220 * dt;
            d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.r += dt * 8;
            if (d.y < 1.1) { d.y = 1.1; d.vy *= -0.35; d.vx *= 0.6; d.vz *= 0.6; }
            const s = d.life > 0 ? d.s * Math.min(1, d.life * 2) : 0;
            e.set(d.r, d.r * 0.7, 0); q.setFromEuler(e); sc.set(s, s, s); pos.set(d.x, d.y, d.z);
            m4.compose(pos, q, sc); debMesh.setMatrixAt(d.i, m4);
            if (d.life <= 0) debs.splice(j, 1);
          }
          debMesh.instanceMatrix.needsUpdate = true;
        }
      },
    };
  }

  T.Props3D = { build, handlesSprite: (id) => !!TYPES[base(id)] || CROSS.has(base(id)) };
})();
