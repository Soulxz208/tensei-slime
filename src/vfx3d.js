/**
 * vfx3d.js — Bước 23: VFX kỹ năng 3D THẬT trong cảnh Three.js (khối hình học, cột năng lượng, vòng xung kích,
 * tia sét ribbon, sprite chữ thập, Points hạt) + PointLight động (renderer3d.flash) hắt lên sàn / vách 3D.
 * ------------------------------------------------------------------------------------------------------
 * Gắn vào hệ VFX sẵn có: VFX.spawn(...) → VFX3D.attach(inst) — chiêu có bản 3D được đánh dấu inst._3d
 * (lớp 2D bỏ qua, chỉ giữ Impact Frame / chớp màn hình); thời lượng, hit-stop, rung camera, sát thương vẫn do
 * instance gốc điều khiển (không đổi logic). Đạn Thủy Nhận & vùng Megiddo / Hắc Lôi của CombatSystem được đồng
 * bộ mỗi frame. Mọi hiệu ứng dùng OBJECT POOLING theo loại (mesh tạo 1 lần, tái sử dụng) → mượt trên điện thoại.
 *
 * 3D: slash_* · fx_slash_arc · fx_hit_spark · vfx_predator · vfx_black_flame · fx_water_splash · ult_rimuru_beelzebuth ·
 *     ult_benimaru_hell_flare · ult_rimuru_megiddo · ult_veldora_storm_blast · ult_ranga_death_storm · ult_milim_drago_nova ·
 *     ult_souei_steel_thread (Thao Ty Yêu Phược Trận — giăng tơ toàn phòng) · đạn Thủy Nhận · vùng beam / lightning.
 * Đơn vị: 1 = 1 px thế giới (nhân vật cao ~30). Toạ độ 3D (x, cao, y).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  let THREE = null;
  const TAU = Math.PI * 2;
  const rnd = (s, i) => { const x = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  const clamp01 = (k) => Math.min(1, Math.max(0, k));
  const ease = (k) => 1 - Math.pow(1 - clamp01(k), 3);
  const hex = (c) => (typeof c === 'number' ? c : parseInt(String(c || '#ffffff').slice(1), 16));

  // ---------------------------------------------------------------- tài nguyên dùng chung
  let R = null; // T.R3D
  const RES = {};
  function canvasTex(size, fn) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    fn(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
    return t;
  }
  function initRes() {
    if (RES.ok) return;
    RES.star = canvasTex(128, (g, s) => { // sao chữ thập 4 cánh trắng (tô màu bằng material.color)
      g.globalCompositeOperation = 'lighter';
      const c = s / 2;
      for (const [L, W, a] of [[c, s * 0.035, 1], [c * 0.55, s * 0.025, 0.7]]) {
        g.fillStyle = `rgba(255,255,255,${a})`;
        g.beginPath(); g.moveTo(c - L, c); g.lineTo(c, c - W); g.lineTo(c + L, c); g.lineTo(c, c + W); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(c, c - L); g.lineTo(c + W, c); g.lineTo(c, c + L); g.lineTo(c - W, c); g.closePath(); g.fill();
      }
      const rg = g.createRadialGradient(c, c, 0, c, c, s * 0.16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, s, s);
    });
    RES.glow = canvasTex(64, (g, s) => { const rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, 'rgba(255,255,255,0.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, s, s); });
    RES.smoke = canvasTex(64, (g, s) => { const rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); rg.addColorStop(0, 'rgba(40,36,44,0.9)'); rg.addColorStop(0.6, 'rgba(30,28,34,0.5)'); rg.addColorStop(1, 'rgba(20,20,24,0)'); g.fillStyle = rg; g.fillRect(0, 0, s, s); });
    RES.circle = canvasTex(256, (g, s) => { // Vòng Ma Trận (lục giác + vòng cổ tự) nét trắng
      const c = s / 2, Rr = s * 0.46; g.strokeStyle = '#fff'; g.lineWidth = 3;
      g.beginPath(); g.arc(c, c, Rr, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(c, c, Rr * 0.86, 0, TAU); g.stroke(); g.beginPath(); g.arc(c, c, Rr * 0.42, 0, TAU); g.stroke();
      for (const off of [0, Math.PI / 6]) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = off + (i / 6) * TAU; g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * Rr * 0.84, c + Math.sin(a) * Rr * 0.84); } g.stroke(); }
      for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, l = i % 3 === 0 ? 0.08 : 0.04; g.beginPath(); g.moveTo(c + Math.cos(a) * Rr * 0.88, c + Math.sin(a) * Rr * 0.88); g.lineTo(c + Math.cos(a) * Rr * (0.88 + l), c + Math.sin(a) * Rr * (0.88 + l)); g.stroke(); }
    });
    RES.swirl = canvasTex(128, (g, s) => { g.fillStyle = 'rgba(8,14,28,0.92)'; g.fillRect(0, 0, s, s); for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? 'rgba(14,116,144,0.85)' : 'rgba(21,94,117,0.7)'; g.lineWidth = 6; g.beginPath(); g.moveTo(-20, i * 16); g.lineTo(s + 20, i * 16 - 40); g.stroke(); } });
    RES.swirl.wrapS = RES.swirl.wrapT = THREE.RepeatWrapping;
    RES.unit = new THREE.PlaneGeometry(1, 1);
    RES.sphere = new THREE.SphereGeometry(1, 20, 14);
    RES.ico = new THREE.IcosahedronGeometry(1, 1);
    RES.dome = new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2);
    RES.cyl = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
    RES.cone = new THREE.ConeGeometry(1, 1, 7, 1, true); RES.cone.translate(0, 0.5, 0);
    RES.ring = new THREE.RingGeometry(0.86, 1, 48); RES.ring.rotateX(-Math.PI / 2);
    RES.disc = new THREE.CircleGeometry(1, 32); RES.disc.rotateX(-Math.PI / 2);
    RES.torus = new THREE.TorusGeometry(1, 0.08, 6, 24); RES.torus.rotateX(Math.PI / 2);
    // lưỡi liềm vát nhọn 2 đầu (bán kính 1, nằm trong mặt phẳng XY)
    const crescent = (w) => { const sh = new THREE.Shape(); const N = 18, a0 = -1.25, a1 = 1.25;
      for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + (a1 - a0) * u, r = 1 + w * Math.pow(Math.sin(u * Math.PI), 0.85) * 0.5; const p = [Math.cos(a) * r, Math.sin(a) * r]; if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); }
      for (let i = N; i >= 0; i--) { const u = i / N, a = a0 + (a1 - a0) * u, r = 1 - w * Math.pow(Math.sin(u * Math.PI), 0.85) * 0.5; sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      return new THREE.ShapeGeometry(sh); };
    RES.cres = crescent(0.36); RES.cresCore = crescent(0.12);
    const blade = new THREE.Shape(); blade.moveTo(1, 0); blade.lineTo(-0.2, 0.16); blade.lineTo(-1, 0.03); blade.lineTo(-1, -0.03); blade.lineTo(-0.2, -0.16); blade.closePath();
    RES.blade = new THREE.ShapeGeometry(blade); RES.blade.rotateX(-Math.PI / 2);
    RES.ok = true;
  }
  const add = (c, o = 1, side) => new THREE.MeshBasicMaterial({ color: hex(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: side || THREE.DoubleSide });
  const solid = (c, o = 1) => new THREE.MeshBasicMaterial({ color: hex(c), transparent: o < 1, opacity: o, depthWrite: o >= 1 });
  const sprite = (tex, c, o = 1, additive = true) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: hex(c), transparent: true, opacity: o, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })); return s; };
  function points(n, c, size, tex) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: hex(c), size, map: tex || RES.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    p.frustumCulled = false; return p;
  }
  // ribbon (dải phẳng hướng camera) theo dãy điểm — dùng cho tia sét ziczac
  function ribbon(nPts, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nPts * 2 * 3), 3));
    const idx = []; for (let i = 0; i < nPts - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
  }
  function setRibbon(m, pts, w) {
    const a = m.geometry.attributes.position.array, n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      const dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L * w * 0.5, ny = dx / L * w * 0.5;
      a.set([p[0] + nx, p[1] + ny, p[2], p[0] - nx, p[1] - ny, p[2]], i * 6);
    }
    m.geometry.attributes.position.needsUpdate = true;
  }
  /** Dãy điểm sét ziczac từ A → B (thế giới 3D). */
  function boltPts(a, b, seed, n = 12, jit = 0.16) {
    const out = [], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), off = (i === 0 || i === n - 1) ? 0 : (rnd(seed, i) - 0.5) * 2 * L * jit * Math.sin(u * Math.PI);
      out.push([a[0] + dx * u + off, a[1] + dy * u, a[2] + dz * u + off * 0.3]);
    }
    return out;
  }
  const _m4 = () => new THREE.Matrix4(), _q = () => new THREE.Quaternion(), _v = () => new THREE.Vector3();
  let M4, Q, V1, V2, UP;
  /** Ma trận trụ nối A → B, bán kính r (RES.cyl cao 1 tâm 0). */
  function beam(m4, a, b, r) {
    V1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = V1.length() || 1; V1.multiplyScalar(1 / L);
    Q.setFromUnitVectors(UP, V1);
    V2.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m4.compose(V2, Q, new THREE.Vector3(r, L, r));
    return m4;
  }

  // ---------------------------------------------------------------- chung cho Ultimate: Vòng Ma Trận dưới chân người tung
  function chargeRing(fx, inst, color) {
    if (!fx.ring) { fx.ring = new THREE.Mesh(RES.unit, new THREE.MeshBasicMaterial({ map: RES.circle, color: hex(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); fx.ring.rotation.x = -Math.PI / 2; fx.g.add(fx.ring); }
    fx.ring.material.color.setHex(hex(color));
    return (t) => {
      const C = T.Sakuga ? T.Sakuga.CHARGE : 0.25, s = inst.src || inst;
      const a = t < C ? ease(t / C) : Math.max(0, 1 - (t - C) / 0.5);
      fx.ring.visible = a > 0.01;
      fx.ring.position.set(s.x, 0.6, s.y);
      fx.ring.scale.setScalar(40 * (0.6 + 0.4 * ease(t / C)));
      fx.ring.rotation.z = t * 3; fx.ring.material.opacity = a;
    };
  }

  // ---------------------------------------------------------------- công thức từng loại (create → update(t, k, dt) → reset)
  const KINDS = {};

  // VỆT CHÉM 3D: cung lưỡi liềm nghiêng theo góc đánh, màu riêng nhân vật, sao chữ thập ở điểm trúng
  KINDS.slash = {
    create(fx) {
      fx.outer = new THREE.Mesh(RES.cres, add('#ffffff', 1)); fx.core = new THREE.Mesh(RES.cresCore, add('#ffffff', 1));
      fx.pivot = new THREE.Group(); fx.pivot.add(fx.outer, fx.core); fx.g.add(fx.pivot);
      fx.star = sprite(RES.star, '#ffffff'); fx.g.add(fx.star);
    },
    start(fx, inst) {
      const pal = inst.hd && T.Sakuga ? T.Sakuga.palOf(inst.hd) : { glow: inst.color || '#9fe8ff' };
      fx.outer.material.color.setHex(hex(pal.glow));
      fx.R = inst.hd ? (inst.size || 116) * 0.42 / 3 : (inst.r || 22);
      fx.ang = inst.ang || 0; fx.flip = !!inst.flip || !!inst.mirror || Math.cos(fx.ang) < 0;
      fx.h = inst.hd ? 12 : 10;
    },
    update(fx, inst, t, k) {
      const sweep = ease(k / 0.45), fade = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
      fx.pivot.position.set(inst.x, fx.h, inst.y);
      fx.pivot.rotation.set(-Math.PI / 2 + 0.55, 0, 0); // nằm nghiêng ~30° so với sàn
      fx.pivot.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -fx.ang);
      fx.outer.rotation.z = fx.core.rotation.z = (fx.flip ? 1 : -1) * (1.15 - 2.3 * sweep);
      fx.pivot.scale.setScalar(fx.R * (0.85 + 0.25 * k));
      fx.outer.material.opacity = fade; fx.core.material.opacity = fade;
      const sk = clamp01((k - 0.25) / 0.5);
      fx.star.visible = sk > 0 && sk < 1;
      fx.star.position.set(inst.x + Math.cos(fx.ang) * fx.R, fx.h, inst.y + Math.sin(fx.ang) * fx.R);
      fx.star.scale.setScalar(fx.R * 1.2 * (1 - sk * 0.6)); fx.star.material.opacity = 1 - sk;
    },
  };
  // TIA SÁNG TRÚNG ĐÒN
  KINDS.spark = {
    create(fx) { fx.star = sprite(RES.star, '#fff6c0'); fx.g.add(fx.star); },
    start(fx, inst) { fx.star.material.color.setHex(hex(inst.color || '#fff6c0')); },
    update(fx, inst, t, k) { fx.star.position.set(inst.x, 12, inst.y); fx.star.scale.setScalar(26 * (0.6 + k)); fx.star.material.opacity = 1 - k; fx.star.material.rotation = k * 1.2; },
  };

  // KHỐI CẦU HẮC ÁM + XÚC TU (Beelzebuth / Thôn Phệ)
  const NT = 7, NS = 6;
  function darkSphereParts(fx) {
    fx.core = new THREE.Mesh(RES.sphere, solid('#06020D')); fx.rim = new THREE.Mesh(RES.sphere, add('#D946EF', 0.55, THREE.BackSide)); fx.rim2 = new THREE.Mesh(RES.sphere, add('#FF2E93', 0.25, THREE.BackSide));
    fx.ball = new THREE.Group(); fx.ball.add(fx.core, fx.rim, fx.rim2); fx.rim.scale.setScalar(1.12); fx.rim2.scale.setScalar(1.28);
    fx.tent = new THREE.InstancedMesh(RES.cone, solid('#06020D'), NT * NS); fx.tentRim = new THREE.InstancedMesh(RES.cone, add('#FF2E93', 0.6, THREE.BackSide), NT * NS);
    fx.tent.frustumCulled = fx.tentRim.frustumCulled = false;
    fx.g.add(fx.ball, fx.tent, fx.tentRim);
  }
  /** Xúc tu i: đường cong từ mặt cầu vươn ra rồi cuộn ôm lại (wrap 0..1), xoay theo spin. */
  function setTentacles(fx, cx, cy, cz, r, reach, wrap, spin, scale) {
    for (let i = 0; i < NT; i++) {
      const a0 = (i / NT) * TAU + spin, el = 0.35 + 0.5 * rnd(i, 3);
      let px = cx + Math.cos(a0) * r * Math.cos(el), py = cy + Math.sin(el) * r * 0.6, pz = cz + Math.sin(a0) * r * Math.cos(el);
      for (let s = 0; s < NS; s++) {
        const u = (s + 1) / NS, ang = a0 + wrap * 2.2 * u + Math.sin(u * 3 + i) * 0.2, rr = r + reach * Math.sin(u * Math.PI * (0.5 + wrap * 0.5)) * (1 - wrap * 0.35);
        const nx = cx + Math.cos(ang) * rr, ny = cy + (Math.sin(el) * r * 0.6) * (1 - u) + reach * 0.35 * Math.sin(u * Math.PI), nz = cz + Math.sin(ang) * rr;
        const w = Math.max(0.3, (1 - u) * r * 0.22) * scale;
        beam(M4, [px, py, pz], [nx, ny, nz], w); fx.tent.setMatrixAt(i * NS + s, M4);
        beam(M4, [px, py, pz], [nx, ny, nz], w * 1.35); fx.tentRim.setMatrixAt(i * NS + s, M4);
        px = nx; py = ny; pz = nz;
      }
    }
    fx.tent.instanceMatrix.needsUpdate = true; fx.tentRim.instanceMatrix.needsUpdate = true;
  }
  KINDS.beelzebuth = {
    create(fx) {
      darkSphereParts(fx);
      fx.bright = new THREE.Mesh(RES.sphere, add('#F5D0FE', 0.9)); fx.g.add(fx.bright);
      fx.hand = sprite(RES.star, '#D946EF'); fx.g.add(fx.hand);
      fx.stream = points(60, '#D946EF', 7); fx.g.add(fx.stream);
      fx.hot = sprite(RES.glow, '#FF2E93', 0.8); fx.g.add(fx.hot);
    },
    start(fx, inst) { fx.R = 26 * ((inst.size || 250) / 250); fx.flashed = false; },
    update(fx, inst, t) {
      const R = fx.R, cx = inst.x, cz = inst.y, cy = R * 0.95;
      const s = inst.src || { x: cx - 60, y: cz };
      const hx = s.x + Math.cos(inst.ang || 0) * 8, hz = s.y + Math.sin(inst.ang || 0) * 5, hy = 16;
      // A: khởi phát — chữ thập tím–hồng trước tay
      const fA = t < 0.15 ? ease(t / 0.15) : 1 - clamp01((t - 0.15) / 0.17);
      fx.hand.visible = fA > 0.01; fx.hand.position.set(hx, hy, hz); fx.hand.scale.setScalar(70 * fA); fx.hand.material.opacity = fA;
      // B / C: cầu sáng → cầu hắc ám + xúc tu → xoáy siết về 0
      const kb = clamp01((t - 0.15) / 0.45), kc = clamp01((t - 0.6) / 0.35);
      const on = t >= 0.15 && t < 0.98;
      const r = R * (0.55 + 0.45 * ease(kb * 1.6)) * (1 - ease(kc));
      fx.ball.visible = fx.tent.visible = fx.tentRim.visible = on && r > 0.3;
      fx.bright.visible = on && kb < 0.55;
      fx.bright.position.set(cx, cy, cz); fx.bright.scale.setScalar(r * 0.98); fx.bright.material.opacity = 1 - kb / 0.55;
      fx.ball.position.set(cx, cy, cz); fx.ball.scale.setScalar(Math.max(0.01, r * Math.min(1, 0.25 + kb * 1.3)));
      fx.ball.rotation.y = t * 6 * (1 + kc * 3);
      if (on) setTentacles(fx, cx, cy, cz, Math.max(0.5, r), R * 1.3 * ease(kb) * (1 - kc), clamp01(kb * 1.4), t * (2 + kc * 14), 1 - kc * 0.8);
      fx.hot.visible = on && kc > 0.7; fx.hot.position.set(cx, cy, cz); fx.hot.scale.setScalar(R * 1.2 * (1 - kc));
      if (R3() && on) R3().extraDim = Math.max(R3().extraDim, t < 0.3 ? clamp01((t - 0.15) / 0.15) : 1);
      // D: hút ngược — dòng hạt về tay Rimuru
      const kd = clamp01((t - 0.95) / 0.45);
      fx.stream.visible = t >= 0.95 && kd < 1;
      if (fx.stream.visible) {
        const a = fx.stream.geometry.attributes.position.array;
        for (let i = 0; i < 60; i++) {
          const u = clamp01(kd * 1.6 - rnd(i, 1) * 0.6), q = 1 - u;
          const mx = (cx + hx) / 2, mz = (cz + hz) / 2, my = 50 + rnd(i, 2) * 20;
          a[i * 3] = q * q * cx + 2 * q * u * mx + u * u * hx + (rnd(i, 3) - 0.5) * 8;
          a[i * 3 + 1] = q * q * cy + 2 * q * u * my + u * u * hy;
          a[i * 3 + 2] = q * q * cz + 2 * q * u * mz + u * u * hz + (rnd(i, 4) - 0.5) * 8;
        }
        fx.stream.geometry.attributes.position.needsUpdate = true;
        fx.stream.material.opacity = 1 - kd * 0.5;
        const fz = kd > 0.6 ? Math.sin(clamp01((kd - 0.6) / 0.4) * Math.PI) : 0;
        fx.hand.visible = fz > 0.01; fx.hand.scale.setScalar(80 * fz); fx.hand.material.opacity = fz;
        if (kd > 0.6 && !fx.flashed) { fx.flashed = true; if (R3()) R3().flash(s.x, s.y, 0xc026d3, 0.5, 3.2); }
      }
    },
  };
  // Thôn Phệ (kỹ năng): bản thu nhỏ bám mục tiêu
  KINDS.predator = {
    create(fx) { darkSphereParts(fx); fx.star = sprite(RES.star, '#D946EF'); fx.g.add(fx.star); },
    start(fx, inst) { fx.R = (inst.r || 20) * 0.55; },
    update(fx, inst, t, k) {
      const R = fx.R, cx = inst.x, cz = inst.y + (inst.followOffY || 0) * 0.3, cy = R + 4;
      const kb = clamp01(k / 0.55), kc = clamp01((k - 0.55) / 0.45), r = R * (0.5 + 0.5 * ease(kb)) * (1 - ease(kc) * 0.9);
      fx.ball.position.set(cx, cy, cz); fx.ball.scale.setScalar(Math.max(0.01, r)); fx.ball.rotation.y = t * 8;
      setTentacles(fx, cx, cy, cz, Math.max(0.5, r), R * 1.4 * ease(kb) * (1 - kc), clamp01(kb * 1.3), t * (3 + kc * 12), 1);
      const fs = k < 0.15 ? 1 - k / 0.15 : 0; fx.star.visible = fs > 0; fx.star.position.set(cx, cy, cz); fx.star.scale.setScalar(R * 3 * fs); fx.star.material.opacity = fs;
    },
  };

  // HẮC VIÊM NGỤC: cầu lửa đen bay tới → vòm kết giới cầu 3D bán trong suốt → lửa đen 3D bên trong → lõi trắng → sụp + khói
  const NF = 7;
  function flameParts(fx, n) {
    fx.flames = []; for (let i = 0; i < n; i++) { const d = new THREE.Mesh(RES.cone, solid('#06020D')), r = new THREE.Mesh(RES.cone, add('#FF2D55', 0.75, THREE.BackSide)), r2 = new THREE.Mesh(RES.cone, add('#FF8A3D', 0.35, THREE.BackSide)); const g = new THREE.Group(); g.add(d, r, r2); r.scale.set(1.18, 1.08, 1.18); r2.scale.set(1.35, 1.14, 1.35); fx.g.add(g); fx.flames.push(g); }
  }
  KINDS.hellflare = {
    create(fx) {
      fx.orb = new THREE.Group(); const oc = new THREE.Mesh(RES.sphere, solid('#06020D')), orim = new THREE.Mesh(RES.sphere, add('#B026FF', 0.7, THREE.BackSide)); orim.scale.setScalar(1.25); fx.orb.add(oc, orim); fx.g.add(fx.orb);
      fx.dome = new THREE.Mesh(RES.sphere, add('#B026FF', 0.16)); fx.domeRim = new THREE.Mesh(RES.sphere, add('#FF2D55', 0.45, THREE.BackSide)); fx.g.add(fx.dome, fx.domeRim);
      // Bước 24: lửa đen nằm GIỮA quả cầu — lõi cầu lửa đen + gai lửa toả ra từ tâm (không mọc từ mặt đất)
      fx.fcore = new THREE.Group(); const cc = new THREE.Mesh(RES.ico, solid('#06020D')), cr = new THREE.Mesh(RES.ico, add('#FF2D55', 0.7, THREE.BackSide)), cr2 = new THREE.Mesh(RES.ico, add('#FF8A3D', 0.3, THREE.BackSide));
      cr.scale.setScalar(1.15); cr2.scale.setScalar(1.32); fx.fcore.add(cc, cr, cr2); fx.g.add(fx.fcore);
      flameParts(fx, 12);
      fx.dirs = []; for (let i = 0; i < 12; i++) { const u = rnd(i, 21) * 2 - 1, a = rnd(i, 22) * TAU, r = Math.sqrt(1 - u * u); fx.dirs.push(new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a))); }
      fx.core = sprite(RES.glow, '#ffffff', 1); fx.g.add(fx.core);
      fx.scorch = new THREE.Mesh(RES.disc, new THREE.MeshBasicMaterial({ color: 0x120806, transparent: true, opacity: 0.6, depthWrite: false })); fx.g.add(fx.scorch);
      fx.smoke = []; for (let i = 0; i < 6; i++) { const s = sprite(RES.smoke, '#ffffff', 0.8, false); fx.g.add(s); fx.smoke.push(s); }
      fx.star = sprite(RES.star, '#FF2D55'); fx.g.add(fx.star);
    },
    start(fx, inst) { fx.R = 36 * ((inst.size || 250) / 250); fx.ch = chargeRing(fx, inst, '#B026FF'); },
    update(fx, inst, t, k) {
      fx.ch(t);
      const C = T.Sakuga.CHARGE, kk = clamp01((t - C) / Math.max(0.01, inst.dur - C)), R = fx.R, x = inst.x, z = inst.y;
      const s = inst.src || inst;
      // cầu lửa đen bay tới
      const kt = clamp01(kk / 0.18); fx.orb.visible = t > C && kk < 0.2;
      fx.orb.position.set(s.x + (x - s.x) * ease(kt), 16 + Math.sin(kt * Math.PI) * 18, s.y + (z - s.y) * ease(kt)); fx.orb.scale.setScalar(3 + R * 0.2 * kt);
      const dome = clamp01((kk - 0.15) / 0.12), col = clamp01((kk - 0.78) / 0.12), r = R * ease(dome) * (1 - ease(col));
      const cy = R * 0.95; // tâm quả cầu kết giới lơ lửng (đáy chạm sàn)
      fx.dome.visible = fx.domeRim.visible = r > 0.5;
      fx.dome.position.set(x, cy, z); fx.domeRim.position.set(x, cy, z); fx.dome.scale.setScalar(Math.max(0.01, r)); fx.domeRim.scale.setScalar(Math.max(0.01, r * 1.02));
      // lửa đen GIAM giữa quả cầu: lõi cầu đen viền đỏ–cam + 12 gai lửa toả từ tâm, đầu gai ≤ 0.9 bán kính kết giới
      const burn = clamp01((kk - 0.24) / 0.1);
      fx.fcore.visible = burn > 0 && r > 1;
      fx.fcore.position.set(x, cy, z); fx.fcore.scale.setScalar(Math.max(0.01, r * 0.8 * burn * (0.95 + 0.05 * Math.sin(t * 14)))); fx.fcore.rotation.set(t * 1.3, t * 2.1, 0); // Bước 25: lõi đen gần bằng vòm (viền neon chạm vòm)
      fx.flames.forEach((g, i) => {
        const L = r * (0.96 + 0.06 * Math.abs(Math.sin(t * 9 + i * 1.7))) * burn; // gai chạm vòm tím
        g.visible = burn > 0 && r > 1;
        g.position.set(x, cy, z);
        Q.setFromUnitVectors(UP, V1.copy(fx.dirs[i]).applyAxisAngle(UP, t * 1.5));
        g.quaternion.copy(Q);
        g.scale.set(r * 0.3 * (0.8 + 0.3 * Math.sin(t * 13 + i)), Math.max(0.01, Math.min(L, r)), r * 0.3);
      });
      const hot = clamp01((kk - 0.62) / 0.16); fx.core.visible = hot > 0 && r > 1; fx.core.position.set(x, cy, z); fx.core.scale.setScalar(r * 1.6 * hot);
      fx.star.visible = col > 0 && col < 1; fx.star.position.set(x, cy, z); fx.star.scale.setScalar(R * 3 * (1 - col)); fx.star.material.opacity = 1 - col;
      // cháy xém + khói đen
      const sk = clamp01((kk - 0.8) / 0.2);
      fx.scorch.visible = kk > 0.8; fx.scorch.position.set(x, 0.35, z); fx.scorch.scale.setScalar(R * 0.95); fx.scorch.material.opacity = 0.6 * (1 - sk * 0.5);
      fx.smoke.forEach((sp, i) => { sp.visible = kk > 0.8; const a = (i / 6) * TAU; sp.position.set(x + Math.cos(a) * R * (0.5 + sk * 0.5), 6 + sk * 30 + i * 2, z + Math.sin(a) * R * 0.5); sp.scale.setScalar(14 + sk * 26); sp.material.opacity = 0.75 * (1 - sk); });
    },
  };
  // HẮC VIÊM nhỏ (kỹ năng / nổ đạn)
  KINDS.blackflame = {
    create(fx) { flameParts(fx, 5); fx.star = sprite(RES.star, '#FF2D55'); fx.g.add(fx.star); },
    update(fx, inst, t, k) {
      const r = (inst.r || 10), g = 1 - clamp01((k - 0.55) / 0.45);
      fx.flames.forEach((f, i) => { const a = (i / 5) * TAU + inst.seed, d = r * 0.5 * ease(k * 2); f.visible = g > 0.02; f.position.set(inst.x + Math.cos(a) * d, 0, inst.y + Math.sin(a) * d); f.scale.set(r * 0.35 * g, Math.max(0.01, r * (1.1 + 0.4 * Math.sin(t * 12 + i)) * ease(k * 3) * g), r * 0.35 * g); });
      const fs = k < 0.25 ? 1 - k / 0.25 : 0; fx.star.visible = fs > 0; fx.star.position.set(inst.x, r, inst.y); fx.star.scale.setScalar(r * 4 * fs); fx.star.material.opacity = fs;
    },
  };

  // MEGIDDO: giọt nước thấu kính 3D trên cao → tia laser 3D mảnh lõi trắng viền vàng thẳng xuống sàn → chớp + cột khói
  const NL = 26;
  function megiddoParts(fx, n) {
    fx.lens = new THREE.InstancedMesh(RES.sphere, new THREE.MeshPhongMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, shininess: 120, specular: 0xffffff, emissive: 0x0c4a6e, emissiveIntensity: 0.3 }), n);
    fx.bo = new THREE.InstancedMesh(RES.cyl, add('#FDE047', 0.9), n); fx.bi = new THREE.InstancedMesh(RES.cyl, add('#FFFFFF', 1), n);
    for (const m of [fx.lens, fx.bo, fx.bi]) { m.frustumCulled = false; fx.g.add(m); }
    fx.flares = []; fx.hits = []; fx.smk = [];
    for (let i = 0; i < n; i++) { const a = sprite(RES.star, '#E0F2FE'), b = sprite(RES.star, '#FFFFFF'), c = sprite(RES.smoke, '#9a9aa6', 0.7, false); fx.g.add(a, b, c); fx.flares.push(a); fx.hits.push(b); fx.smk.push(c); }
  }
  function megiddoShot(fx, i, lx, ly, lz, tx, tz, appear, fire, t) {
    // thấu kính
    M4.compose(V2.set(lx, ly, lz), Q.identity(), new THREE.Vector3(1, 0.8, 1).multiplyScalar(Math.max(0.01, (3 + rnd(i, 120) * 3) * appear)));
    fx.lens.setMatrixAt(i, M4);
    const focus = clamp01(1 - Math.abs(fire + 0.05) / 0.06);
    fx.flares[i].visible = focus > 0.01 && appear > 0; fx.flares[i].position.set(lx, ly, lz); fx.flares[i].scale.setScalar(22 * focus + 6); fx.flares[i].material.opacity = focus;
    const kb = fire / 0.06, on = kb >= 0 && kb < 1;
    if (on) { beam(M4, [lx, ly, lz], [tx, 0, tz], 0.9); fx.bo.setMatrixAt(i, M4); beam(M4, [lx, ly, lz], [tx, 0, tz], 0.35); fx.bi.setMatrixAt(i, M4); }
    else { M4.makeScale(0, 0, 0); fx.bo.setMatrixAt(i, M4); fx.bi.setMatrixAt(i, M4); }
    fx.hits[i].visible = on; fx.hits[i].position.set(tx, 4, tz); fx.hits[i].scale.setScalar(34 * (1 - kb * 0.6)); fx.hits[i].material.opacity = 1 - kb * 0.5;
    const ks = (fire - 0.04) / 0.4; fx.smk[i].visible = ks > 0 && ks < 1; fx.smk[i].position.set(tx, 6 + ks * 34, tz); fx.smk[i].scale.setScalar(8 + ks * 18); fx.smk[i].material.opacity = 0.7 * (1 - ks);
  }
  KINDS.megiddo = {
    create(fx) { megiddoParts(fx, NL); },
    start(fx, inst) { fx.R = 40 * ((inst.size || 250) / 250); fx.ch = chargeRing(fx, inst, '#38BDF8'); },
    update(fx, inst, t) {
      fx.ch(t);
      const C = T.Sakuga.CHARGE, k = clamp01((t - C) / Math.max(0.01, inst.dur - C)), R = fx.R;
      for (let i = 0; i < NL; i++) {
        const gx = inst.x + (rnd(inst.seed, i + 200) - 0.5) * R * 2.8, gz = inst.y + (rnd(inst.seed, i + 240) - 0.5) * R * 1.2;
        const lx = gx + (rnd(inst.seed, i) - 0.5) * 12, lz = gz + (rnd(inst.seed, i + 40) - 0.5) * 8, ly = 110 + rnd(inst.seed, i + 80) * 40;
        const appear = t < C ? 0 : clamp01(k / 0.25 - rnd(inst.seed, i + 80) * 0.6) * (1 - clamp01((k - 0.85) / 0.15));
        const fireAt = 0.3 + rnd(inst.seed, i + 160) * 0.45;
        megiddoShot(fx, i, lx, ly, lz, gx, gz, appear, k - fireAt, t);
      }
      for (const m of [fx.lens, fx.bo, fx.bi]) m.instanceMatrix.needsUpdate = true;
    },
  };
  // vùng beam (Megiddo kỹ năng, mỗi mục tiêu 1 tia)
  KINDS.zbeam = {
    create(fx) { megiddoParts(fx, 1); },
    update(fx, z, t, k) {
      const lx = z.x + (rnd(z.x, 3) - 0.5) * 10;
      megiddoShot(fx, 0, lx, 120, z.y - 4, z.x, z.y, 1 - clamp01((k - 0.7) / 0.3), k * 0.35 - 0.06, t);
      for (const m of [fx.lens, fx.bo, fx.bi]) m.instanceMatrix.needsUpdate = true;
    },
  };

  // HẮC LÔI / TỬ VONG HẮC LÔI: mây bão đen 3D + cột lốc gió 3D → tia sét ribbon ziczac lõi đen viền vàng–xanh ngọc + vòng điện
  const NB = 6;
  function boltParts(fx, n) {
    fx.bolts = [];
    for (let i = 0; i < n; i++) {
      const o = ribbon(12, add('#22D3EE', 0.45)), m = ribbon(12, add('#FACC15', 1)), c = ribbon(12, new THREE.MeshBasicMaterial({ color: 0x05070d, side: THREE.DoubleSide, depthWrite: false, transparent: true }));
      c.renderOrder = 3; fx.g.add(o, m, c); fx.bolts.push([o, m, c]);
    }
    fx.gflash = new THREE.Mesh(RES.disc, add('#FFFFFF', 0.8)); fx.ring1 = new THREE.Mesh(RES.ring, add('#FACC15', 0.9)); fx.ring2 = new THREE.Mesh(RES.ring, add('#22D3EE', 0.8));
    fx.g.add(fx.gflash, fx.ring1, fx.ring2);
  }
  function drawBolt(fx, i, a, b, seed, w) {
    const pts = boltPts(a, b, seed, 12, 0.15);
    const [o, m, c] = fx.bolts[i]; o.visible = m.visible = c.visible = true;
    setRibbon(o, pts, w * 2.6); setRibbon(m, pts, w * 1.3); setRibbon(c, pts, w * 0.45);
  }
  KINDS.storm = {
    create(fx) {
      fx.cloud = new THREE.Group();
      for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(RES.ico, solid('#05070D')), r = new THREE.Mesh(RES.ico, add('#155E75', 0.6, THREE.BackSide)); r.scale.setScalar(1.12); const g = new THREE.Group(); g.add(c, r); g.position.set((rnd(i, 1) - 0.5) * 2.2, (rnd(i, 2) - 0.5) * 0.3, (rnd(i, 3) - 0.5) * 1.4); g.scale.set(1, 0.42, 0.8).multiplyScalar(0.7 + rnd(i, 4) * 0.5); fx.cloud.add(g); }
      fx.g.add(fx.cloud);
      fx.torn = []; for (let i = 0; i < 3; i++) { const g = new THREE.CylinderGeometry(1, 0.2, 1, 14, 1, true); g.translate(0, 0.5, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: RES.swirl, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); fx.g.add(m); fx.torn.push(m); }
      boltParts(fx, NB);
    },
    start(fx, inst, style) { fx.R = 38 * ((inst.size || 250) / 250); fx.style = style; fx.ch = chargeRing(fx, inst, '#FACC15'); },
    update(fx, inst, t) {
      fx.ch(t);
      const C = T.Sakuga.CHARGE, k = clamp01((t - C) / Math.max(0.01, inst.dur - C)), R = fx.R, x = inst.x, z = inst.y, top = 120;
      const g = t < C ? 0 : k < 0.12 ? ease(k / 0.12) : 1 - clamp01((k - 0.82) / 0.18);
      fx.cloud.visible = g > 0.01; fx.cloud.position.set(x, top, z - 10); fx.cloud.scale.setScalar(R * 1.1 * g); fx.cloud.rotation.y = t * 1.2;
      const cols = fx.style === 'storm' ? [-0.7, 0, 0.7] : [0];
      fx.torn.forEach((m, i) => { const on = i < cols.length && g > 0.01; m.visible = on; if (!on) return; m.position.set(x + cols[i] * R, 0, z + (i - 1) * 6); m.scale.set(R * 0.5 * g, top, R * 0.5 * g); m.rotation.y = -t * 7; m.material.map.offset.y = (t * 1.5) % 1; m.material.opacity = 0.85 * g; });
      const kk = (k - 0.3) / 0.58, live = kk > 0 && kk < 1, fl = Math.floor(t * 30);
      const nb = fx.style === 'storm' ? NB : 4;
      for (let i = 0; i < NB; i++) {
        const on = live && i < nb && rnd(fl, i) > 0.25;
        if (!on) { for (const r of fx.bolts[i]) r.visible = false; continue; }
        const ox = (rnd(inst.seed + fl, i) - 0.5) * R * (fx.style === 'storm' ? 2.2 : 1.1);
        drawBolt(fx, i, [x + ox * 0.4, top - 6, z - 10], [x + ox, 0, z + (rnd(fl, i + 9) - 0.5) * 10], inst.seed + fl * 7 + i, i ? 3 : 5);
      }
      fx.gflash.visible = live; fx.gflash.position.set(x, 0.5, z); fx.gflash.scale.setScalar(R * (0.6 + 0.4 * Math.sin(t * 50))); fx.gflash.material.opacity = live ? 0.65 * (1 - kk) : 0;
      fx.ring1.visible = fx.ring2.visible = live; fx.ring1.position.set(x, 0.6, z); fx.ring2.position.set(x, 0.7, z);
      fx.ring1.scale.setScalar(R * (0.3 + kk * 1.4)); fx.ring2.scale.setScalar(R * (0.2 + kk * 1.0)); fx.ring1.material.opacity = 1 - kk; fx.ring2.material.opacity = 1 - kk;
    },
  };
  // vùng Hắc Lôi (kỹ năng)
  KINDS.zlightning = {
    create(fx) { boltParts(fx, 3); },
    update(fx, z, t, k) {
      const fl = Math.floor(t * 30), r = (z.radius || 40);
      for (let i = 0; i < 3; i++) drawBolt(fx, i, [z.x + (rnd(fl, i) - 0.5) * 20, 110, z.y - 8], [z.x + (rnd(fl, i + 3) - 0.5) * 16, 0, z.y], fl * 5 + i, i ? 2.5 : 4);
      fx.gflash.visible = true; fx.gflash.position.set(z.x, 0.5, z.y); fx.gflash.scale.setScalar(r * 0.6); fx.gflash.material.opacity = 0.6 * (1 - k);
      fx.ring1.visible = fx.ring2.visible = true; fx.ring1.position.set(z.x, 0.6, z.y); fx.ring2.position.set(z.x, 0.7, z.y);
      fx.ring1.scale.setScalar(r * (0.5 + k * 0.6)); fx.ring2.scale.setScalar(r * (0.3 + k * 0.5)); fx.ring1.material.opacity = 1 - k; fx.ring2.material.opacity = 1 - k;
    },
  };

  // DRAGO NOVA: cầu sao 3D hồng–tím + chữ thập 4 cánh → chùm tia trụ 3D khổng lồ + 2 vòng xung kích 3D trên mặt đất
  KINDS.drago = {
    create(fx) {
      fx.orb = new THREE.Group();
      [['#FFFFFF', 0.55, 1], ['#F472B6', 0.85, 0.7], ['#A855F7', 1.15, 0.45]].forEach(([c, s, o]) => { const m = new THREE.Mesh(RES.sphere, add(c, o, c === '#FFFFFF' ? THREE.FrontSide : THREE.BackSide)); m.scale.setScalar(s); fx.orb.add(m); });
      fx.cross = sprite(RES.star, '#F472B6'); fx.cross2 = sprite(RES.star, '#C084FC');
      fx.bm = [['#F472B6', 1, 0.75], ['#FFFFFF', 0.5, 0.95], ['#FDE047', 0.18, 1]].map(([c, s, o]) => { const m = new THREE.Mesh(RES.cyl, add(c, o)); m.userData.s = s; return m; });
      fx.tip = sprite(RES.star, '#FFFFFF'); fx.r1 = new THREE.Mesh(RES.ring, add('#F472B6', 0.9)); fx.r2 = new THREE.Mesh(RES.ring, add('#FDE047', 0.9));
      fx.g.add(fx.orb, fx.cross, fx.cross2, ...fx.bm, fx.tip, fx.r1, fx.r2);
    },
    start(fx, inst) { fx.R = 32 * ((inst.size || 250) / 250); fx.ch = chargeRing(fx, inst, '#F472B6'); },
    update(fx, inst, t) {
      fx.ch(t);
      const C = T.Sakuga.CHARGE, k = clamp01((t - C) / Math.max(0.01, inst.dur - C)), R = fx.R, h = 16;
      const ang = inst.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang), x = inst.x, z = inst.y;
      const orb = t < C ? 0 : k < 0.38 ? ease(k / 0.38) : 1 - clamp01((k - 0.42) / 0.3);
      fx.orb.visible = fx.cross.visible = fx.cross2.visible = orb > 0.01;
      fx.orb.position.set(x, h, z); fx.orb.scale.setScalar(R * 0.3 * orb + 0.5);
      fx.cross.position.set(x, h, z); fx.cross.scale.setScalar(R * 5.5 * orb); fx.cross.material.rotation = t * 0.7; fx.cross.material.opacity = orb;
      fx.cross2.position.set(x, h, z); fx.cross2.scale.setScalar(R * 2.6 * orb); fx.cross2.material.rotation = t * 0.7 + Math.PI / 4; fx.cross2.material.opacity = orb * 0.7;
      const bm = clamp01((k - 0.38) / 0.55), on = bm > 0 && bm < 1;
      const L = R * 4.2 * ease(bm * 2.5), W = R * 0.5 * (1 - bm * 0.7) + 2;
      fx.bm.forEach((m) => { m.visible = on && L > 1; if (!m.visible) return; beam(M4, [x, h, z], [x + ca * L, h, z + sa * L], W * m.userData.s); m.matrix.copy(M4); m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true; });
      fx.tip.visible = on; fx.tip.position.set(x + ca * L, h, z + sa * L); fx.tip.scale.setScalar(R * 2 * (1 - bm)); fx.tip.material.opacity = 1 - bm;
      fx.r1.visible = fx.r2.visible = on; fx.r1.position.set(x, 0.6, z); fx.r2.position.set(x, 0.7, z);
      fx.r1.scale.setScalar(R * (0.3 + bm * 2.2)); fx.r2.scale.setScalar(R * (0.15 + bm * 1.5)); fx.r1.material.opacity = 1 - bm; fx.r2.material.opacity = 1 - bm;
    },
  };

  // THỦY NHẬN — tia vỡ: sương bọt trắng (Points) + vòng
  KINDS.splash = {
    create(fx) { fx.p = points(20, '#E0F7FA', 3); fx.ring = new THREE.Mesh(RES.ring, add('#FFFFFF', 0.8)); fx.g.add(fx.p, fx.ring); },
    update(fx, inst, t, k) {
      const a = fx.p.geometry.attributes.position.array, a0 = inst.ang || 0;
      for (let i = 0; i < 20; i++) { const an = a0 + (rnd(inst.seed * 10, i) - 0.5) * 2.8, d = (3 + 22 * ease(k)) * (0.4 + rnd(inst.seed * 10, i + 9) * 0.8); a[i * 3] = inst.x + Math.cos(an) * d; a[i * 3 + 1] = 10 + Math.sin(k * Math.PI) * 8 * rnd(i, 2) - k * k * 8; a[i * 3 + 2] = inst.y + 10 + Math.sin(an) * d * 0.7; }
      fx.p.geometry.attributes.position.needsUpdate = true; fx.p.material.opacity = 1 - k;
      fx.ring.position.set(inst.x, 0.6, inst.y + 10); fx.ring.scale.setScalar(4 + k * 14); fx.ring.material.opacity = 1 - k;
    },
  };

  // THAO TY YÊU PHƯỢC TRẬN (Souei) — giăng 28–40 sợi tơ thép 3D xuyên suốt toàn phòng
  const NTH = 36, NW = 24;
  KINDS.web = {
    create(fx) {
      fx.th = new THREE.InstancedMesh(RES.cyl, add('#E0F2FE', 1), NTH); fx.glow = new THREE.InstancedMesh(RES.cyl, add('#38BDF8', 0.45), NTH);
      fx.wrap = new THREE.InstancedMesh(RES.torus, add('#E0F2FE', 0.95), NW);
      for (const m of [fx.th, fx.glow, fx.wrap]) { m.frustumCulled = false; fx.g.add(m); }
      fx.stars = []; for (let i = 0; i < NW; i++) { const s = sprite(RES.star, '#E2E8F0'); fx.g.add(s); fx.stars.push(s); }
      fx.dust = points(90, '#E0F2FE', 3.5); fx.g.add(fx.dust);
    },
    start(fx, inst) {
      fx.ch = chargeRing(fx, inst, '#38BDF8');
      // phạm vi = phòng hiện tại của Rimuru (tường ↔ tường), không có phòng → khung camera
      const st = inst.st, p = st && st.player, map = st && st.map;
      const room = map && p ? map.roomAtTile(Math.floor(p.x / 16), Math.floor(p.y / 16)) : null;
      fx.box = room ? { x0: room.x0 * 16, x1: (room.x1 + 1) * 16, z0: room.y0 * 16, z1: (room.y1 + 1) * 16 } : { x0: (p ? p.x : inst.x) - 200, x1: (p ? p.x : inst.x) + 200, z0: (p ? p.y : inst.y) - 110, z1: (p ? p.y : inst.y) + 110 };
      const b = fx.box, s = inst.seed * 100;
      fx.lines = [];
      for (let i = 0; i < NTH; i++) { // 2 đầu tơ nằm trên 2 cạnh khác nhau của phòng, độ cao 6..42
        const e1 = Math.floor(rnd(s, i) * 4), e2 = (e1 + 1 + Math.floor(rnd(s, i + 50) * 3)) % 4;
        const pt = (e, u) => (e === 0 ? [b.x0 + (b.x1 - b.x0) * u, b.z0] : e === 1 ? [b.x1, b.z0 + (b.z1 - b.z0) * u] : e === 2 ? [b.x0 + (b.x1 - b.x0) * u, b.z1] : [b.x0, b.z0 + (b.z1 - b.z0) * u]);
        const A = pt(e1, rnd(s, i + 100)), B = pt(e2, rnd(s, i + 150));
        fx.lines.push([[A[0], 6 + rnd(s, i + 200) * 36, A[1]], [B[0], 6 + rnd(s, i + 250) * 36, B[1]]]);
      }
    },
    update(fx, inst, t) {
      fx.ch(t);
      const C = T.Sakuga.CHARGE, tt = t - C;
      const ext = clamp01(tt / 0.35), lock = tt >= 0.35 && tt < 0.9, cut = clamp01((tt - 0.9) / 0.25), gone = clamp01((tt - 1.15) / 0.3);
      fx.th.visible = fx.glow.visible = tt > 0 && gone < 1;
      for (let i = 0; i < NTH; i++) {
        const [A, B] = fx.lines[i], e = ease(ext * (1.25 - rnd(i, 7) * 0.4));
        const vib = lock ? Math.sin(t * 70 + i) * 0.5 : 0;
        const Bp = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e + vib, A[2] + (B[2] - A[2]) * e];
        const flash = cut > 0 && cut < 1;
        if (e < 0.01 || gone >= 1) { M4.makeScale(0, 0, 0); fx.th.setMatrixAt(i, M4); fx.glow.setMatrixAt(i, M4); continue; }
        beam(M4, A, Bp, flash ? 0.9 : 0.35); fx.th.setMatrixAt(i, M4);
        beam(M4, A, Bp, flash ? 2.4 : 0.8); fx.glow.setMatrixAt(i, M4);
      }
      fx.th.material.color.setHex(cut > 0 ? 0xffffff : 0xe0f2fe); fx.th.material.opacity = 1 - gone; fx.glow.material.opacity = (cut > 0 && cut < 1 ? 0.9 : 0.45) * (1 - gone);
      fx.th.instanceMatrix.needsUpdate = true; fx.glow.instanceMatrix.needsUpdate = true;
      // vòng tơ quấn thân từng mục tiêu (pha khoá) + sao chữ thập cắt (pha 3)
      const mons = (inst.st && inst.st.actors || []).filter((a) => a.kind === 'monster' && !a.dead && !a.hidden && a.x >= fx.box.x0 && a.x <= fx.box.x1 && a.y >= fx.box.z0 && a.y <= fx.box.z1).slice(0, NW);
      fx.wrap.visible = (lock || (cut > 0 && cut < 1)) && mons.length > 0;
      for (let i = 0; i < NW; i++) {
        const a = mons[i];
        if (!a || !fx.wrap.visible) { M4.makeScale(0, 0, 0); fx.wrap.setMatrixAt(i, M4); fx.stars[i].visible = false; continue; }
        const rr = (a.fitSize || a.size[0]) * 0.42;
        M4.compose(V2.set(a.x, 12 + Math.sin(t * 8 + i) * 2, a.y), Q.setFromAxisAngle(UP, t * 4 + i), new THREE.Vector3(rr, rr, rr)); fx.wrap.setMatrixAt(i, M4);
        fx.stars[i].visible = cut > 0 && cut < 1; fx.stars[i].position.set(a.x, 14, a.y); fx.stars[i].scale.setScalar(46 * (1 - cut * 0.5)); fx.stars[i].material.opacity = 1 - cut;
      }
      fx.wrap.instanceMatrix.needsUpdate = true;
      if (R3() && (lock || (cut > 0 && cut < 1))) R3().extraDim = Math.max(R3().extraDim, 0.83); // tối khung cảnh ~25%
      // tan thành hạt bạc
      fx.dust.visible = gone > 0 && gone < 1;
      if (fx.dust.visible) {
        const a = fx.dust.geometry.attributes.position.array;
        for (let i = 0; i < 90; i++) { const [A, B] = fx.lines[i % NTH], u = rnd(i, 11); a[i * 3] = A[0] + (B[0] - A[0]) * u; a[i * 3 + 1] = A[1] + (B[1] - A[1]) * u - gone * 12 * rnd(i, 12); a[i * 3 + 2] = A[2] + (B[2] - A[2]) * u; }
        fx.dust.geometry.attributes.position.needsUpdate = true; fx.dust.material.opacity = 1 - gone;
      }
    },
  };

  // ---------------------------------------------------------------- ánh xạ id → loại 3D
  const ULT3D = { ult_rimuru_beelzebuth: 'beelzebuth', ult_benimaru_hell_flare: 'hellflare', ult_rimuru_megiddo: 'megiddo', ult_veldora_storm_blast: 'storm', ult_ranga_death_storm: ['storm', 'storm'], ult_milim_drago_nova: 'drago', ult_souei_steel_thread: 'web' };
  const NAME3D = { fx_slash_arc: 'slash', fx_hit_spark: 'spark', vfx_predator: 'predator', vfx_black_flame: 'blackflame', fx_water_splash: 'splash' };
  function kindOf(inst) {
    if (inst.name === 'hd_vfx') {
      if (/^slash_/.test(inst.hd)) return ['slash'];
      const u = ULT3D[inst.hd];
      return u ? (Array.isArray(u) ? u : [u]) : null;
    }
    const n = NAME3D[inst.name];
    return n ? [n] : null;
  }
  const R3 = () => (R && R.used !== undefined ? R : null);

  // ---------------------------------------------------------------- vòng đời + pool
  const pools = {}; // kind → [fx]
  const live = []; // fx đang chạy
  let tokSeq = 0;
  function acquire(kind) {
    const pool = pools[kind] || (pools[kind] = []);
    let fx = pool.pop();
    if (!fx) { fx = { kind, g: new THREE.Group() }; KINDS[kind].create(fx); R.scene.add(fx.g); }
    fx.g.visible = true;
    return fx;
  }
  function release(fx) {
    fx.g.visible = false;
    fx.inst = null; fx.zone = null; fx.pj = null;
    (pools[fx.kind] || (pools[fx.kind] = [])).push(fx);
  }

  const VFX3D = {
    /** Sẵn sàng khi renderer3d đã dựng cảnh. */
    ready() { R = T.R3D; return !!(R && R.on && R.on() && R.scene && window.THREE); },
    _init() { THREE = window.THREE; R = T.R3D; initRes(); if (!M4) { M4 = _m4(); Q = _q(); V1 = _v(); V2 = _v(); UP = new THREE.Vector3(0, 1, 0); } },
    /** VFX.spawn gọi: hiệu ứng có bản 3D → tạo hiệu ứng 3D gắn với instance (lớp 2D bỏ qua). */
    attach(inst) {
      if (!this.ready()) return false;
      const k = kindOf(inst);
      if (!k) return false;
      this._init();
      const fx = acquire(k[0]);
      fx.inst = inst; fx.tok = inst._tok = ++tokSeq;
      if (KINDS[k[0]].start) KINDS[k[0]].start(fx, inst, k[1]);
      inst._3d = true;
      live.push(fx);
      return true;
    },
    /** Đồng bộ mỗi frame từ renderer3d (sau camera, trước render). */
    update(sc, dt, t) {
      if (!this.ready()) return;
      this._init();
      R.extraDim = 0;
      for (let i = live.length - 1; i >= 0; i--) {
        const fx = live[i];
        let obj = fx.inst || fx.zone, alive = false, tt = 0, k = 0;
        if (fx.inst) { alive = fx.inst._tok === fx.tok && fx.inst.t < fx.inst.dur; tt = fx.inst.t; k = clamp01(tt / fx.inst.dur); }
        else if (fx.zone) { const z = fx.zone; alive = !z._gone && z.t < z.dur && fx.zlist.includes(z); tt = z.t; k = clamp01(z.t / z.dur); }
        if (!alive) { release(fx); live.splice(i, 1); continue; }
        try { KINDS[fx.kind].update(fx, obj, tt, k, dt); } catch (e) { console.error('[VFX3D]', fx.kind, e); release(fx); live.splice(i, 1); }
      }
      this._syncCombat(dt, t);
    },
    /** Đạn Thủy Nhận & vùng beam / lightning của CombatSystem. */
    _syncCombat(dt, t) {
      const sc = T.SceneManager.current, st = sc && sc.st, cb = st && st.combat;
      if (!cb) return;
      for (const z of cb.zones || []) {
        if (z._3d || (z.type !== 'beam' && z.type !== 'lightning')) continue;
        const fx = acquire(z.type === 'beam' ? 'zbeam' : 'zlightning');
        fx.zone = z; fx.zlist = cb.zones; z._3d = true; live.push(fx);
      }
      // đạn Thủy Nhận: lưỡi đao nước 3D dẹt lướt sát sàn + hạt nước
      if (!this._blades) this._blades = new Map();
      const seen = new Set();
      for (const pj of cb.projectiles || []) {
        if (pj.vfx !== 'vfx_water_blade') continue;
        pj._3d = true; seen.add(pj);
        let b = this._blades.get(pj);
        if (!b) {
          b = (this._bladePool || (this._bladePool = [])).pop();
          if (!b) { b = { g: new THREE.Group() }; b.o = new THREE.Mesh(RES.blade, add('#22D3EE', 0.75)); b.c = new THREE.Mesh(RES.blade, add('#FFFFFF', 1)); b.c.scale.set(0.85, 1, 0.35); b.d = points(14, '#A5F3FC', 3); b.g.add(b.o, b.c); R.scene.add(b.g, b.d); }
          b.g.visible = b.d.visible = true; b.hist = []; this._blades.set(pj, b);
        }
        const ang = Math.atan2(pj.vy, pj.vx);
        b.g.position.set(pj.x, 7, pj.y + 8); b.g.rotation.set(0, -ang, 0); b.g.scale.setScalar(16);
        b.hist.unshift([pj.x, pj.y + 8]); if (b.hist.length > 14) b.hist.pop();
        const a = b.d.geometry.attributes.position.array;
        for (let i = 0; i < 14; i++) { const h = b.hist[Math.min(i, b.hist.length - 1)]; a[i * 3] = h[0] + (rnd(i, t * 60 | 0) - 0.5) * 4; a[i * 3 + 1] = 3 + rnd(i, 7) * 6 - i * 0.2; a[i * 3 + 2] = h[1] + (rnd(i, 8) - 0.5) * 3; }
        b.d.geometry.attributes.position.needsUpdate = true;
      }
      for (const [pj, b] of this._blades) if (!seen.has(pj)) { b.g.visible = b.d.visible = false; this._bladePool.push(b); this._blades.delete(pj); }
    },
    /** Đổi map / thoát cảnh → ẩn hết. */
    clear() {
      for (const fx of live) release(fx);
      live.length = 0;
      if (this._blades) { for (const [, b] of this._blades) { b.g.visible = b.d.visible = false; this._bladePool.push(b); } this._blades.clear(); }
    },
    stats() { return { live: live.length, pooled: Object.values(pools).reduce((n, p) => n + p.length, 0) }; },
  };
  T.VFX3D = VFX3D;
})();
