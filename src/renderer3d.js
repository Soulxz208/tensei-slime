/**
 * renderer3d.js — Bước 19: Chế độ đồ hoạ 3D HD-2D (Three.js r128) chạy SONG SONG với bản 2D
 * =========================================================================================
 * NGUYÊN TẮC AN TOÀN
 *   · Chỉ ĐỌC dữ liệu (map, actors, props, buildings, camera) — KHÔNG sửa di chuyển / va chạm / AI / chiến đấu.
 *   · Toạ độ 2D (x, y) px 1x  →  không gian 3D (x, 0, z = y). 1 đơn vị 3D = 1 px thế giới.
 *   · Canvas WebGL (#game3d) nằm DƯỚI canvas 2D (#game). Canvas 2D vẫn vẽ HUD, Joystick, Túi đồ, Hộp thoại,
 *     Modal, chữ nổi, HD VFX, hạt, biển tên… như cũ — nhưng camera.toScreen() được CHIẾU qua camera 3D,
 *     nên mọi thứ 2D tự bám đúng vị trí trong không gian 3D.
 *   · Lỗi WebGL / thiếu Three.js / thiết bị yếu → tự về 2D (LayeredRenderer gốc).
 *
 * DỰNG CẢNH
 *   · Camera phối cảnh FOV 40°, nghiêng 40° nhìn xuống, bám tâm camera 2D (đã lerp + rung sẵn).
 *   · Mặt đất: PlaneGeometry dán nguyên lớp nền L0 (NearestFilter — giữ pixel cỏ/đá/đất).
 *   · Vách: hang / mỏ / mê cung → khối 3D thật (BufferGeometry gộp 1 draw call) dán texture vách + đỉnh vách;
 *           Làng / Rừng Jura / Rừng Cháy → "bức tường rừng" cây standee (InstancedMesh theo dáng cây).
 *   · Nhân vật / quái / Boss / đồng hành: standee đứng (vẽ SpriteRenderer.drawActor 1x vào canvas nhỏ → texture,
 *     giữ 100% vũ khí động theo tay phải / 2 tay), alphaTest 0.45, bóng đổ thật (customDepthMaterial).
 *   · 8 công trình Tempest: phần đứng (L1+L2) dựng thẳng tại mép trước hitbox, phần bậc thềm nằm phẳng trên đất,
 *     L3 glow cộng sáng; Z-buffer tự che Rimuru khi đi ra sau nhà / cây.
 *   · Ánh sáng: DirectionalLight có bóng (nắng ấm / chàm huyền bí / cam lửa theo vùng) + Ambient
 *     + 6 PointLight dùng chung (Tượng Slime, Lò Rèn, Cổng, Đá Ma Thạch, đuốc của cảnh, chớp sáng HD VFX 0.4s)
 *     + FogExp2 theo vùng.
 *   · Hiệu năng: pixelRatio ≤ 1.5, shadow map 1024, gộp hình khối vách, InstancedMesh cho cây,
 *     texture nhân vật chỉ cập nhật khi đổi frame hoạt ảnh.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
    const PITCH = (40 * Math.PI) / 180;
  const FOV = 40;
  const KV = 1 / Math.cos(PITCH); // bù co ngắn chiều cao standee khi nhìn nghiêng
  const DIST = (Config.VIEW_H / Config.WORLD_SCALE / 2) / Math.tan((FOV / 2) * Math.PI / 180); // tâm màn: 1 đơn vị ≈ 3px như bản 2D
  const ALPHA_TEST = 0.45;
  const FOREST = new Set(['village', 'jura', 'burning']);
  const N_POINT = 8; // Bước 24: đêm ở Làng cần đủ 2 đèn lồng + lò rèn + tượng + Vesta + 2 cổng

  // Ánh sáng & sương mù theo vùng
  const MOOD = {
    village: { sun: 0xfff1d6, sunI: 0.55, amb: 0xffffff, ambI: 0.62, fog: 0xcfe9f5, fogD: 0.0011, bg: 0xbfe3f0 },
    jura: { sun: 0xfff1d6, sunI: 0.55, amb: 0xffffff, ambI: 0.62, fog: 0xc8e6d0, fogD: 0.0013, bg: 0xb4dcc0 },
    burning: { sun: 0xffb070, sunI: 0.6, amb: 0xffd6b0, ambI: 0.68, fog: 0x4a1d24, fogD: 0.0022, bg: 0x2a1018 },
    cave: { sun: 0xa8b4ff, sunI: 0.5, amb: 0xb4bcf0, ambI: 0.78, fog: 0x16132e, fogD: 0.0034, bg: 0x0e0c20 },
    mine: { sun: 0xffd9a0, sunI: 0.5, amb: 0xfff0dc, ambI: 0.72, fog: 0x22150f, fogD: 0.003, bg: 0x160d09 },
    marble: { sun: 0xc4b5ff, sunI: 0.5, amb: 0xd4ccff, ambI: 0.76, fog: 0x120d24, fogD: 0.0028, bg: 0x0b0818 },
    _: { sun: 0xffffff, sunI: 0.5, amb: 0xffffff, ambI: 0.6, fog: 0x101018, fogD: 0.0025, bg: 0x08080c },
  };
  const BUILD_LIGHT = {
    tempest_slime_plaza: 0x7dd3fc, tempest_smithy: 0xff8a3a, tempest_adventure_gate: 0x67e8f9,
    tempest_labyrinth_gate: 0xc084fc, tempest_alchemy: 0x86efac,
  };

  function webglOK() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  const R3D = {
    ok: false, // Three.js + WebGL sẵn sàng
    failed: false,
    used: false, // frame này có vẽ thế giới 3D
    senseK: 0, // Cảm Nhận Ma Lực: 0..1 (tối thế giới, model vẫn sáng)
    extraDim: 0, // VFX làm tối khung cảnh (Beelzebuth 30% · Thao Ty Yêu Phược Trận 25%)
    _errs: 0,
    flashes: [],
    stats: { calls: 0, tris: 0, actors: 0 },

    /** Bước 23: game chạy 100% 3D HD-2D (không còn chế độ 2D / nút chuyển). */
    init() {
      this.ok = !!window.THREE && webglOK();
      if (!this.ok) console.error('[R3D] Thiết bị / trình duyệt không có WebGL — Tempest 3D cần WebGL');
    },
    on() { return this.ok && !this.failed; },

    // ---------------------------------------------------------------- vòng đời mỗi frame
    beginFrame() { this.used = false; },
    endFrame() { if (!this.used) this._hide(); },
    _hide() {
      if (this.canvas) this.canvas.style.display = 'none';
      const st = document.getElementById('stage');
      if (st) st.classList.remove('r3d');
    },
    _show() {
      this.canvas.style.display = 'block';
      document.getElementById('stage').classList.add('r3d');
    },

    // ---------------------------------------------------------------- khởi tạo WebGL
    _setup() {
      if (this.renderer) return true;
      const THREE = window.THREE;
      const stage = document.getElementById('stage');
      const cv = document.createElement('canvas');
      cv.id = 'game3d';
      stage.insertBefore(cv, stage.firstChild);
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' });
      } catch (e) {
        console.warn('[R3D] WebGLRenderer lỗi → 2D', e);
        cv.remove();
        this.ok = false;
        return false;
      }
      // Bước 26: điện thoại (cảm ứng) bắt đầu ở ×1.0 — máy tính ×1.5; chất lượng tự điều chỉnh theo fps (_adapt)
      this._mobile = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
      this.quality = this._mobile ? 1 : 2; // 0 thấp · 1 vừa · 2 cao
      this._prList = [0.75, 1, 1.5];
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._prList[this.quality]));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false; // Bước 26: bóng đổ cập nhật cách khung (_frameNo)
      this.canvas = cv;
      this.renderer = renderer;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(FOV, Config.VIEW_W / Config.VIEW_H, 20, 2600);
      this.ambient = new THREE.AmbientLight(0xffffff, 0.6);
      this.sun = new THREE.DirectionalLight(0xffffff, 0.5);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(1024, 1024);
      const sc = this.sun.shadow.camera;
      sc.left = -300; sc.right = 300; sc.top = 300; sc.bottom = -300; sc.near = 10; sc.far = 1200;
      this.sun.shadow.bias = -0.0008;
      this.scene.add(this.ambient, this.sun, this.sun.target);
      this.points = [];
      for (let i = 0; i < N_POINT; i++) {
        const p = new THREE.PointLight(0xffffff, 0, 150, 1.2);
        this.points.push(p);
        this.scene.add(p);
      }
      this.unitPlane = new THREE.PlaneGeometry(1, 1);
      this._v = new THREE.Vector3();
      this.texCache = new WeakMap();
      this.world = null;
      this.actorMeshes = new Map();
      this.propMeshes = new Map();
      const resize = () => this._resize();
      window.addEventListener('resize', resize);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
      this._resize();
      return true;
    },
    _resize() {
      if (!this.renderer) return;
      const st = document.getElementById('stage');
      const w = Math.max(16, st.clientWidth), h = Math.max(16, st.clientHeight);
      if (w === this._w && h === this._h && this._vw === Config.VIEW_W) return;
      this._w = w; this._h = h; this._vw = Config.VIEW_W;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = Config.VIEW_W / Config.VIEW_H;
      this.camera.updateProjectionMatrix();
    },

    // ---------------------------------------------------------------- texture
    _tex(src, nearest = true) {
      let t = this.texCache.get(src);
      if (!t) {
        const THREE = window.THREE;
        t = new THREE.CanvasTexture(src);
        t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
        t.minFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
        t.generateMipmaps = false;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        this.texCache.set(src, t);
      }
      return t;
    },
    _standeeMats(tex, lit = true, opts = {}) {
      const THREE = window.THREE;
      const M = lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial;
      const mat = new M({ map: tex, alphaTest: ALPHA_TEST, side: THREE.DoubleSide, ...opts });
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: ALPHA_TEST });
      return { mat, depth };
    },

    // ---------------------------------------------------------------- dựng thế giới tĩnh theo map
    _disposeWorld() {
      const w = this.world;
      if (!w) return;
      if (T.VFX3D) T.VFX3D.clear();
      this.scene.remove(w.group);
      w.group.traverse((o) => {
        if (o.geometry && o.geometry !== this.unitPlane) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      for (const t of w.textures) t.dispose();
      for (const [, e] of this.actorMeshes) this._disposeActor(e);
      this.actorMeshes.clear();
      for (const [, e] of this.propMeshes) { this.scene.remove(e.mesh); e.mat.dispose(); }
      this.propMeshes.clear();
      this.world = null;
    },
    _buildWorld(map, sc) {
      const THREE = window.THREE;
      this._disposeWorld();
      const group = new THREE.Group();
      const w = { map, cache: map.groundCache, group, textures: [], buildings: new Map(), doors: [], style: map.groundStyle || '_' };
      const mood = MOOD[w.style] || MOOD._;
      w.mood = mood;
      this.scene.background = new THREE.Color(mood.bg);
      this.scene.fog = new THREE.FogExp2(mood.fog, mood.fogD);
      this.sun.color.setHex(mood.sun);
      this.ambient.color.setHex(mood.amb);

      // --- Mặt đất ---
      const gTex = new THREE.CanvasTexture(map.groundCache);
      gTex.magFilter = THREE.NearestFilter; gTex.minFilter = THREE.NearestFilter; gTex.generateMipmaps = false;
      w.textures.push(gTex);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(map.pxW, map.pxH), new THREE.MeshLambertMaterial({ map: gTex }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(map.pxW / 2, 0, map.pxH / 2);
      ground.receiveShadow = true;
      group.add(ground);
      // nền tối ngoài rìa map (không thấy "mép thế giới")
      const outer = new THREE.Mesh(new THREE.PlaneGeometry(map.pxW + 3000, map.pxH + 3000), new THREE.MeshBasicMaterial({ color: new THREE.Color(map.voidColor || '#101018') }));
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(map.pxW / 2, -0.6, map.pxH / 2);
      group.add(outer);

      if (w.style === 'village' && T.Buildings3D && T.SunnyArt) {
        // Bước 20: Làng — cây 3D thật (thân gỗ + cụm tán đa diện) cho bức tường rừng + cây trong làng
        const trees = T.SunnyArt.forestTrees(map).map((t, i) => ({ x: t.x, y: t.y, s: (t.crown ? 1.05 : 0.95) + ((i * 37) % 10) / 30, r: i * 1.7 }));
        for (const p of map.props) if (p.sprite === 'village_tree') trees.push({ x: p.x, y: p.y, s: 1.15, r: p.tx * 0.9 });
        T.Buildings3D.forest(group, trees);
        w.forest3d = true;
      } else if ((w.style === 'jura' || w.style === 'burning') && T.Buildings3D && T.SunnyArt) {
        // Bước 21: ải Rừng Jura / Rừng Cháy — vách bụi rậm thấp (khối 3D) + cây 3D THƯA (~45% số cây 2D) dọc rìa
        this._buildRockWalls(map, w, 14, 6);
        const trees = [];
        T.SunnyArt.forestTrees(map).forEach((t, i) => {
          if (t.crown) return;
          const h = Math.sin(t.x * 12.9898 + t.y * 78.233) * 43758.5453;
          if (h - Math.floor(h) > 0.55) return;
          trees.push({ x: t.x, y: t.y, s: 0.9 + ((i * 37) % 10) / 33, r: i * 1.7 });
        });
        T.Buildings3D.forest(group, trees, w.style === 'burning' ? 'fire' : 'sunny');
      } else if (FOREST.has(w.style) && T.SunnyArt) this._buildForest(map, w);
      else this._buildRockWalls(map, w);
      // Bước 21: vật thể môi trường ải 3D thật (InstancedMesh)
      if (T.Props3D && T.Buildings3D) w.props3d = T.Props3D.build(map, group);

      // Cửa chặn phòng (song chắn ma pháp)
      for (const d of map.doors || []) {
        for (const [tx, ty] of d.tiles) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(16, 22, 16), new THREE.MeshLambertMaterial({ color: 0x6b2bb8, emissive: 0x9b4dff, emissiveIntensity: 0.55, transparent: true, opacity: 0.78 }));
          m.position.set(tx * 16 + 8, 11, ty * 16 + 8);
          m.visible = false;
          group.add(m);
          w.doors.push({ d, m });
        }
      }
      this.scene.add(group);
      this.world = w;
    },

    /** Làng / Rừng Jura / Rừng Cháy: cây standee dày theo SunnyArt.forestTrees → InstancedMesh mỗi dáng cây. */
    _buildForest(map, w) {
      const THREE = window.THREE;
      const SA = T.SunnyArt;
      const pal = w.style === 'burning' ? 'fire' : 'sunny';
      const byV = new Map();
      for (const t of SA.forestTrees(map)) { if (!byV.has(t.v)) byV.set(t.v, []); byV.get(t.v).push(t); }
      const m4 = new THREE.Matrix4();
      for (const [v, list] of byV) {
        const cv = SA.tree(v, pal);
        const tex = this._tex(cv);
        const geo = new THREE.PlaneGeometry(cv.width, cv.height * KV);
        geo.translate(0, (cv.height * KV) / 2, 0);
        const { mat, depth } = this._standeeMats(tex, true);
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((t, i) => { m4.makeTranslation(t.x, 0, t.y); im.setMatrixAt(i, m4); });
        im.customDepthMaterial = depth;
        im.castShadow = true;
        im.receiveShadow = false;
        im.frustumCulled = false;
        w.group.add(im);
      }
    },

    /** Hang / Mỏ / Mê Cung: đùn ô vách gần sàn thành khối 3D (gộp 1 BufferGeometry), dán texture vách + đỉnh. */
    _buildRockWalls(map, w, FULL = 26, LOW = 7) {
      const THREE = window.THREE;
      const W = map.w, H = map.h, TS = 16;
      // texture tổng hợp L0 + L1 (đỉnh vách đã vẽ trong wallCache)
      const cv = document.createElement('canvas');
      cv.width = map.pxW; cv.height = map.pxH;
      const g = cv.getContext('2d');
      g.drawImage(map.groundCache, 0, 0);
      if (map.wallCache) g.drawImage(map.wallCache, 0, 0);
      const tex = new THREE.CanvasTexture(cv);
      tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
      w.textures.push(tex);
      const solid = (x, y) => x < 0 || y < 0 || x >= W || y >= H || map.cell[y * W + x] === 0;
      const floorNear = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!solid(x + dx, y + dy)) return true; return false; };
      const hgt = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!solid(x, y) || !floorNear(x, y, 2)) continue;
        // vách phía Nam (sàn chỉ ở phía Bắc) để THẤP → không che nhân vật đứng sát
        const floorN = !solid(x, y - 1) || !solid(x, y - 2) || !solid(x - 1, y - 1) || !solid(x + 1, y - 1);
        const floorS = !solid(x, y + 1) || !solid(x, y + 2) || !solid(x - 1, y + 1) || !solid(x + 1, y + 1);
        const floorEW = !solid(x - 1, y) || !solid(x + 1, y);
        hgt[y * W + x] = floorN && !floorS && !floorEW ? LOW : FULL;
      }
      const hAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : hgt[y * W + x]);
      const pos = [], nor = [], uv = [], idx = [];
      const U = (px) => px / map.pxW, V = (py) => 1 - py / map.pxH;
      const quad = (a, b, c, d, n, ua, ub, uc, ud) => {
        const i = pos.length / 3;
        for (const [p, t] of [[a, ua], [b, ub], [c, uc], [d, ud]]) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); uv.push(t[0], t[1]); }
        idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
      };
      const FACE = 14; // dải mặt đứng đã vẽ trong wallCache (px)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const h = hgt[y * W + x];
        if (!h) continue;
        const x0 = x * TS, x1 = x0 + TS, z0 = y * TS, z1 = z0 + TS;
        // đỉnh
        quad([x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0], [0, 1, 0], [U(x0), V(z0)], [U(x0), V(z1)], [U(x1), V(z1)], [U(x1), V(z0)]);
        // mặt Nam (+z, quay về camera): dán dải mặt đứng 14px phía dưới ô
        const hs = hAt(x, y + 1);
        if (hs < h) quad([x0, h, z1], [x0, hs, z1], [x1, hs, z1], [x1, h, z1], [0, 0, 1], [U(x0), V(z1 - FACE)], [U(x0), V(z1 - FACE * (hs / h))], [U(x1), V(z1 - FACE * (hs / h))], [U(x1), V(z1 - FACE)]);
        // mặt Đông / Tây
        const he = hAt(x + 1, y);
        if (he < h) quad([x1, h, z1], [x1, he, z1], [x1, he, z0], [x1, h, z0], [1, 0, 0], [U(x0), V(z1 - FACE)], [U(x0), V(z1)], [U(x1), V(z1)], [U(x1), V(z1 - FACE)]);
        const hw = hAt(x - 1, y);
        if (hw < h) quad([x0, h, z0], [x0, hw, z0], [x0, hw, z1], [x0, h, z1], [-1, 0, 0], [U(x0), V(z1 - FACE)], [U(x0), V(z1)], [U(x1), V(z1)], [U(x1), V(z1 - FACE)]);
      }
      if (!pos.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      w.group.add(mesh);
    },

    // ---------------------------------------------------------------- công trình Tempest
    _syncBuildings(sc, t, dt) {
      const THREE = window.THREE;
      const w = this.world;
      const B3 = T.Buildings3D;
      for (const b of sc.buildings || []) {
        let e = w.buildings.get(b);
        // Bước 20: công trình Tempest = mô hình khối 3D thật (src/buildings3d.js)
        if (!e && B3 && B3.has(b.id)) {
          const m = B3.build(b);
          w.group.add(m.group);
          e = { b3: m };
          w.buildings.set(b, e);
        }
        if (e && e.b3) { e.b3.update(t, dt, sc); continue; }
        if (!e) {
          const B = T.TownBuildings;
          const base = B._img(b.id, 'L1_base_wall'), roof = B._img(b.id, 'L2_roof_overlay');
          if (!w.waitAt) w.waitAt = new Map();
          if (!w.waitAt.has(b)) w.waitAt.set(b, performance.now());
          const waited = performance.now() - w.waitAt.get(b) > 4000; // ảnh lớp nào lỗi quá 4s → dựng với lớp đã có
          if (!base || (!roof && !waited)) continue; // ảnh chưa nạp → thử lại frame sau
          const glow = B._img(b.id, 'L3_glow_fx');
          const kx = base.naturalWidth / b.w;
          const front = Math.max(1, Math.min(b.h, Math.round(b.col.y + b.col.h - b.y0))); // hàng ảnh = mép trước hitbox
          const mk = (imgs, y0, y1) => {
            const c = document.createElement('canvas');
            c.width = Math.round(b.w * kx); c.height = Math.max(1, Math.round((y1 - y0) * kx));
            const g = c.getContext('2d');
            for (const im of imgs) if (im) g.drawImage(im, 0, Math.round(y0 * kx), c.width, c.height, 0, 0, c.width, c.height);
            return c;
          };
          const up = this._tex(mk([base, roof], 0, front), false);
          const flat = this._tex(mk([base, roof], front, b.h), false);
          w.textures.push(up, flat);
          const { mat, depth } = this._standeeMats(up, true);
          const upright = new THREE.Mesh(this.unitPlane, mat);
          upright.scale.set(b.w, front * KV, 1);
          upright.position.set(b.x0 + b.w / 2, (front * KV) / 2, b.y0 + front);
          upright.customDepthMaterial = depth;
          upright.castShadow = true;
          const fm = new THREE.MeshLambertMaterial({ map: flat, transparent: true, alphaTest: 0.05, depthWrite: false });
          const flatM = new THREE.Mesh(this.unitPlane, fm);
          flatM.rotation.x = -Math.PI / 2;
          flatM.scale.set(b.w, b.h - front, 1);
          flatM.position.set(b.x0 + b.w / 2, 0.3, b.y0 + front + (b.h - front) / 2);
          flatM.receiveShadow = true;
          w.group.add(upright, flatM);
          let gm = null;
          if (glow) {
            const gt = this._tex(mk([glow], 0, front), false);
            w.textures.push(gt);
            gm = new THREE.Mesh(this.unitPlane, new THREE.MeshBasicMaterial({ map: gt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
            gm.scale.copy(upright.scale);
            gm.position.copy(upright.position);
            gm.position.z += 0.6;
            w.group.add(gm);
          }
          e = { upright, flatM, gm, mat, fm };
          w.buildings.set(b, e);
        }
        const lk = b.locked ? 0.62 : 1;
        e.mat.color.setRGB(lk, lk, lk * 1.05);
        e.fm.color.setRGB(lk, lk, lk);
        if (e.gm) { e.gm.visible = !b.locked; e.gm.material.opacity = 0.75 + 0.25 * Math.sin(t * 2.2 + b.x0 * 0.01); }
      }
    },

    // ---------------------------------------------------------------- vật thể (thùng, chum, cây làng, tinh thể…)
    _syncProps(map) {
      const THREE = window.THREE;
      const seen = new Set();
      for (const p of map.props) {
        if (this.world.forest3d && p.sprite === 'village_tree') continue; // đã là cây 3D
        if (this.world.props3d && this.world.props3d.handles(p)) continue; // Bước 21: vật thể 3D instanced
        seen.add(p);
        const src = p.sprite === 'village_tree' && T.SunnyArt ? T.SunnyArt.tree((p.tx * 7 + p.ty * 3) % 3) : T.TileArt.get(p.sprite);
        let e = this.propMeshes.get(p);
        if (!e || e.src !== src) {
          if (e) { this.scene.remove(e.mesh); e.mat.dispose(); }
          const tex = this._tex(src);
          const flat = !!(p.def && p.def.flat);
          const { mat, depth } = this._standeeMats(tex, true);
          const mesh = new THREE.Mesh(this.unitPlane, mat);
          if (flat) {
            mesh.rotation.x = -Math.PI / 2;
            mesh.scale.set(src.width, src.height, 1);
            mesh.position.set(p.x, 0.4, p.y - src.height / 2);
          } else {
            mesh.scale.set(src.width, src.height * KV, 1);
            mesh.position.set(p.x, (src.height * KV) / 2, p.y);
            mesh.customDepthMaterial = depth;
            mesh.castShadow = true;
          }
          this.scene.add(mesh);
          e = { mesh, mat, src };
          this.propMeshes.set(p, e);
        }
        const f = p.flash > 0 ? 1 + p.flash * 1.5 : 1;
        e.mat.color.setRGB(f, f, f);
      }
      for (const [p, e] of this.propMeshes) if (!seen.has(p)) { this.scene.remove(e.mesh); e.mat.dispose(); this.propMeshes.delete(p); }
    },

    // ---------------------------------------------------------------- nhân vật (standee + vũ khí động)
    _disposeActor(e) {
      this.scene.remove(e.mesh);
      e.mat.dispose(); e.depth.dispose(); e.tex.dispose();
    },
    _syncActors(actors) {
      const THREE = window.THREE;
      const R = T.AssetRegistry;
      const seen = new Set();
      let n = 0;
      for (const a of actors) {
        if (a.hidden) continue;
        seen.add(a);
        n++;
        const [mw, mh] = R.getSize(a.modelId);
        const dim = a.fitSize || Math.max(mw, mh);
        const C = Math.max(64, Math.ceil((dim * 2.4) / 8) * 8);
        let e = this.actorMeshes.get(a);
        if (!e || e.C !== C) {
          if (e) this._disposeActor(e);
          const cv = document.createElement('canvas');
          cv.width = cv.height = C;
          const tex = new THREE.CanvasTexture(cv);
          tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
          const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: ALPHA_TEST, side: THREE.DoubleSide });
          const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: ALPHA_TEST });
          const mesh = new THREE.Mesh(this.unitPlane, mat);
          mesh.customDepthMaterial = depth;
          mesh.castShadow = true;
          mesh.scale.set(C, C * KV, 1);
          this.scene.add(mesh);
          e = { cv, g: cv.getContext('2d'), tex, mat, depth, mesh, C, fy: Math.round(C * 0.8), sig: '' };
          this.actorMeshes.set(a, e);
        }
        const an = a.anim;
        const sig = `${a.modelId}|${an.view}|${an.state}|${an.frame}|${an.flipX ? 1 : 0}|${a.weaponSprite || ''}|${a.flash > 0 ? Math.ceil(a.flash * 5) : 0}|${a.fitSize || 0}|${R.getFrame(a.modelId, an.view, an.state, an.frame) ? 1 : 0}`;
        if (sig !== e.sig) {
          e.sig = sig;
          const g = e.g;
          g.clearRect(0, 0, C, C);
          g.imageSmoothingEnabled = false;
          T.SpriteRenderer.drawActor(g, {
            modelId: a.modelId, x: C / 2, y: e.fy, scale: 1, view: an.view, flipX: an.flipX, state: an.state, frame: an.frame,
            weaponSprite: a.weaponSprite, showLabel: false, shadow: false, flash: a.flash, fitSize: a.fitSize, vfx: [],
          });
          e.tex.needsUpdate = true;
        }
        const below = C - e.fy;
        e.mesh.position.set(a.x, (C / 2 - below) * KV, a.y + 0.5);
        const op = a.alpha !== undefined ? a.alpha : 1;
        e.mat.transparent = op < 1;
        e.mat.opacity = op;
        const tint = this.actorTint === undefined ? 1 : this.actorTint; // Bước 24: nhân vật dịu theo ánh trăng
        e.mat.color.setRGB(tint, tint, Math.min(1, tint * 1.1));
        e.mat.alphaTest = op < 1 ? 0.05 : ALPHA_TEST;
      }
      for (const [a, e] of this.actorMeshes) if (!seen.has(a)) { this._disposeActor(e); this.actorMeshes.delete(a); }
      this.stats.actors = n;
    },

    // ---------------------------------------------------------------- ánh sáng động
    /** Chớp sáng ngắn (HD VFX): màu theo kỹ năng, 0.4s. */
    flash(x, y, color, life = 0.4, power = 2.4) {
      this.flashes.push({ x, y, color, life, max: life, power });
      if (this.flashes.length > 8) this.flashes.shift();
    },
    _syncLights(sc, t, dt, cx, cz) {
      const w = this.world, mood = w.mood;
      const dark = sc.ambientDark || 0;
      const sense = (1 - 0.55 * this.senseK) * (1 - 0.3 * (this.extraDim || 0)); // Cảm Nhận Ma Lực · VFX làm tối cảnh
      this.ambient.intensity = mood.ambI * (1 - dark * 0.55) * sense;
      this.sun.intensity = mood.sunI * (1 - dark * 0.5) * sense;
      this.sun.position.set(cx - 140, 260, cz + 170);
      this.sun.target.position.set(cx, 0, cz);
      // Bước 24: Chu kỳ Ngày – Hoàng Hôn – Đêm CHỈ ở Thị Trấn Tempest (ải / Mê Cung giữ ánh sáng cố định theo Chương)
      let lantern = 1;
      this.actorTint = 1;
      if (w.style === 'village' && T.DayNight) {
        const d = T.DayNight.sample();
        this.sun.color.setHex(d.sun); this.sun.intensity = d.sunI * sense;
        this.ambient.color.setHex(d.amb); this.ambient.intensity = d.ambI * sense;
        this.sun.position.set(cx + d.pos[0], d.pos[1], cz + d.pos[2]); // hoàng hôn hạ thấp → bóng đổ dài
        this.scene.fog.color.setHex(d.fog); this.scene.fog.density = d.fogD; this.scene.background.setHex(d.bg);
        lantern = 0.06 + d.lantern * 1.55; // ngày tắt · đêm bật sáng rực
        this.actorTint = d.actor;
        w.flyK = d.fly;
      }
      const cand = [];
      for (const f of this.flashes) cand.push({ x: f.x, y: f.y, h: 26, color: f.color, i: f.power * (f.life / f.max), d: 170, pri: 3 });
      if (sc.lights) {
        try {
          for (const L of sc.lights()) {
            const rgb = String(L.color || '255,255,255').split(',').map(Number);
            const fl = L.flicker ? 0.9 + 0.1 * Math.sin(t * 9 + L.x) : 1;
            cand.push({ x: L.x, y: L.y, h: 22, color: (rgb[0] << 16) | (rgb[1] << 8) | rgb[2], i: Math.min(1.6, 0.35 + (L.intensity || 0.1) * 4) * fl, d: Math.min(260, (L.radius || 120) * 1.1), pri: 1 });
          }
        } catch (e) { /* bỏ qua */ }
      }
      for (const b of sc.buildings || []) {
        const e3 = this.world.buildings.get(b);
        if (e3 && e3.b3) { if (!b.locked) for (const L of e3.b3.lights(t)) cand.push({ ...L, i: L.i * lantern, d: L.d * (0.8 + 0.25 * lantern), pri: 2 }); continue; }
        const c = BUILD_LIGHT[b.id];
        if (!c || b.locked) continue;
        cand.push({ x: b.x0 + b.w / 2, y: b.col.y + b.col.h + 6, h: 34, color: c, i: 1.1 + 0.25 * Math.sin(t * 3 + b.x0), d: 150, pri: 2 });
      }
      for (const c of cand) c.score = c.pri * 1000 - Math.hypot(c.x - cx, c.y - cz);
      cand.sort((a, b) => b.score - a.score);
      this.points.forEach((p, i) => {
        const c = cand[i];
        if (!c) { p.intensity = 0; return; }
        p.color.setHex(c.color);
        p.intensity = c.i * sense;
        p.distance = c.d;
        p.position.set(c.x, c.h, c.y);
      });
      for (const f of this.flashes) f.life -= dt;
      this.flashes = this.flashes.filter((f) => f.life > 0);
    },

    /** Bước 24: 24 đom đóm Ma Tố vàng–xanh bay chậm quanh khung nhìn (chỉ hiện khi đêm xuống). */
    _fireflies(t, cx, cz) {
      const THREE = window.THREE, w = this.world, N = 24;
      if (!w.flies) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
        const col = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) { const c = i % 3 ? [1, 0.88, 0.35] : [0.4, 0.95, 0.85]; col.set(c, i * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const tex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const rg = x.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, 32, 32); return c; })());
        w.flies = new THREE.Points(g, new THREE.PointsMaterial({ size: 9, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
        w.flies.frustumCulled = false;
        w.group.add(w.flies);
      }
      const k = w.flyK || 0;
      w.flies.visible = k > 0.02;
      if (!w.flies.visible) return;
      const a = w.flies.geometry.attributes.position.array, R = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < N; i++) {
        // ô lưới cố định quanh camera (cuộn theo camera) + bay lượn chậm
        const bx = (R(i, 1) - 0.5) * 420, bz = (R(i, 2) - 0.5) * 260;
        const x = cx + ((bx - cx % 420 + 630) % 420) - 210 + Math.sin(t * 0.6 + i) * 14;
        const z = cz + ((bz - cz % 260 + 390) % 260) - 130 + Math.cos(t * 0.5 + i * 1.3) * 10;
        a.set([x, 10 + R(i, 3) * 26 + Math.sin(t * 1.1 + i * 2) * 5, z], i * 3);
      }
      w.flies.geometry.attributes.position.needsUpdate = true;
      w.flies.material.opacity = k * (0.75 + 0.25 * Math.sin(t * 3));
    },

    /**
     * Bước 26: tự điều chỉnh chất lượng theo thời gian khung hình thực (trung bình 2s):
     * chậm (< ~45fps) → hạ 1 bậc (độ phân giải ×1.5 → ×1 → ×0.75 + tắt bóng); rất mượt lâu → nâng lại.
     */
    _adapt(dt) {
      if (!(dt > 0) || dt > 0.25) return; // bỏ khung bị dừng (chuyển tab, tải cảnh)
      this._aT = (this._aT || 0) + dt; this._aN = (this._aN || 0) + 1;
      if (this._aT < 2) return;
      const avg = this._aT / this._aN;
      this._aT = 0; this._aN = 0;
      const prev = this.quality;
      if (avg > 1 / 45 && this.quality > 0) this.quality--;
      else if (avg < 1 / 58 && this.quality < (this._mobile ? 1 : 2)) { this._good = (this._good || 0) + 1; if (this._good >= 3) { this.quality++; this._good = 0; } }
      else this._good = 0;
      if (this.quality !== prev) {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._prList[this.quality]));
        this._w = 0; this._resize();
        if (this.quality === 0 || prev === 0) this.scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); });
        console.info('[R3D] chất lượng →', ['thấp', 'vừa', 'cao'][this.quality], `(${Math.round(1 / avg)} fps)`);
      }
    },

    // ---------------------------------------------------------------- chiếu toạ độ
    /** (x, y) thế giới 2D + độ cao h → toạ độ màn hình logic (VIEW_W × VIEW_H). */
    project(x, y, h = 0) {
      const v = this._v.set(x, h, y).project(this.camera);
      return { x: (v.x + 1) * 0.5 * Config.VIEW_W, y: (1 - v.y) * 0.5 * Config.VIEW_H };
    },
    /** Đầu standee (dùng cho thanh máu, nhãn tên). */
    headOf(a) {
      const R = T.AssetRegistry;
      const fl = R.has(a.modelId) ? R.footLine(a.modelId) : a.size[1];
      const hh = fl * (a.fitSize ? a.fitSize / a.size[1] : 1);
      return this.project(a.x, a.y, hh * KV + 2);
    },

    // ---------------------------------------------------------------- vẽ 1 frame
    /**
     * Gọi từ LayeredRenderer.render khi chế độ 3D bật. Trả về false nếu không vẽ được (→ 2D).
     * ctx = canvas 2D (overlay trong suốt); sc = như LayeredRenderer.render.
     */
    renderScene(ctx, sc, LR) {
      if (!this.on() || !sc.map || !sc.map.groundCache) return false;
      if (!this._setup()) return false;
      const THREE = window.THREE;
      try {
        const map = sc.map;
        const t = sc.time || performance.now() / 1000;
        const now = performance.now() / 1000;
        const dt = Math.min(0.1, Math.max(0, now - (this._last || now)));
        this._last = now;
        this._resize();
        if (!this.world || this.world.map !== map || this.world.cache !== map.groundCache) this._buildWorld(map, sc);
        // Camera: bám tâm camera 2D (đã lerp mượt + rung)
        const cam2 = sc.camera, S = Config.WORLD_SCALE;
        const cx = cam2.x + Config.VIEW_W / S / 2, cz = cam2.y + Config.VIEW_H / S / 2;
        this.camera.position.set(cx, Math.sin(PITCH) * DIST, cz + Math.cos(PITCH) * DIST);
        this.camera.lookAt(cx, 0, cz);
        this.camera.updateMatrixWorld();
        this._syncBuildings(sc, t, dt);
        this._syncProps(map);
        if (this.world.props3d) this.world.props3d.update(t, dt);
        this._syncActors(sc.actors || []);
        for (const e of this.world.doors) { e.d.anim = Math.max(0, Math.min(1, e.d.anim + (e.d.closed ? 0.12 : -0.12))); e.m.visible = e.d.anim > 0; e.m.scale.y = Math.max(0.01, e.d.anim); e.m.position.y = 11 * e.d.anim; }
        if (T.VFX3D) T.VFX3D.update(sc, dt, t); // Bước 23: VFX kỹ năng 3D thật
        if (this.world.style === 'village') this._fireflies(t, cx, cz);
        this._syncLights(sc, t, dt, cx, cz);
        // Bước 26: bóng đổ — cao: mỗi khung · vừa: cách 1 khung · thấp: tắt
        this._frameNo = (this._frameNo || 0) + 1;
        this.renderer.shadowMap.enabled = this.quality > 0;
        this.renderer.shadowMap.needsUpdate = this.quality === 2 || this._frameNo % 2 === 0;
        this.renderer.render(this.scene, this.camera);
        this._adapt(dt);
        const info = this.renderer.info.render;
        this.stats.calls = info.calls; this.stats.tris = info.triangles;
        this.used = true;
        this._show();
        // camera 2D chiếu qua camera 3D cho mọi lớp 2D phía trên (VFX, chữ nổi, biển, gợi ý…)
        cam2.toScreen = (x, y) => this.project(x, y, 0);
        cam2._r3d = true;
        this._overlay(ctx, sc, LR, t);
        return true;
      } catch (e) {
        console.error('[R3D] lỗi khung hình 3D', e);
        if (++this._errs > 30) { this.failed = true; this._hide(); } // lỗi lặp liên tục → dừng và báo
        return false;
      }
    },
    /** Lớp 2D phía trên thế giới 3D (giữ y nguyên các hệ VFX / UI hiện có). */
    _overlay(ctx, sc, LR, t) {
      const cam = sc.camera, map = sc.map;
      ctx.clearRect(0, 0, Config.VIEW_W, Config.VIEW_H);
      if (sc.effects) sc.effects.drawPickups(ctx, cam);
      if (sc.drawGround) sc.drawGround(ctx, cam);
      // thanh máu + nhãn tên trên đầu standee
      for (const a of sc.actors || []) {
        if (a.hidden) continue;
        const hp = a.showHp && a.hp < a.maxHp && a.hp > 0;
        const lab = a.showLabel && a.name;
        if (a.kind === 'companion' && !a.temp && a.crage !== undefined) { // Bước 25: thanh Nộ riêng của thuộc hạ
          const q = this.headOf(a), w = 30, x = Math.round(q.x - w / 2), y = Math.round(q.y - 6), full = a.crage >= 100;
          ctx.fillStyle = 'rgba(11,21,38,0.8)'; ctx.fillRect(x - 1, y - 1, w + 2, 5);
          ctx.fillStyle = full && Math.sin(t * 12) > 0 ? '#FDE68A' : '#F59E0B'; ctx.fillRect(x, y, Math.round(w * a.crage / 100), 3);
        }
        if (!hp && !lab) continue;
        const p = this.headOf(a);
        if (hp) {
          const w = 36, x = Math.round(p.x - w / 2), y = Math.round(p.y - 8);
          ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x, y, w, 5);
          ctx.fillStyle = '#e24a5a'; ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * (a.hp / a.maxHp)), 3);
        }
        if (lab) T.SpriteRenderer.drawLabel(ctx, a.name, p.x, p.y - (hp ? 12 : 4), false);
      }
      const vfx = [];
      if (T.MagicSense) T.MagicSense.render(ctx, sc);
      for (const v of vfx) v.draw(ctx);
      if (sc.effects) sc.effects.drawParticles(ctx, cam);
      if (map.groundStyle && T.GroundArt && T.GroundArt.drawAmbient) T.GroundArt.drawAmbient(ctx, map, t);
      if (sc.guidePath) LR.drawGuide(ctx, cam, sc.guidePath, t, sc.guideBoost || 0);
      if (sc.drawTop) sc.drawTop(ctx, cam);
      // biển tên công trình: đặt trên đỉnh phần đứng của nhà
      for (const s of sc.signs || []) {
        const b = (sc.buildings || []).find((bb) => Math.abs(bb.x0 + bb.w / 2 - s.x) < 1 && Math.abs(bb.y0 - 2 - s.y) < 1);
        const e3 = b && this.world.buildings.get(b);
        if (e3 && e3.b3) {
          const p = this.project(b.col.x + b.col.w / 2, b.col.y + b.col.h / 2, e3.b3.top + 8);
          LR.drawSign(ctx, { toScreen: () => p }, s, t);
        } else if (b) {
          const front = b.col.y + b.col.h;
          const p = this.project(b.x0 + b.w / 2, front, (front - b.y0) * KV + 4);
          LR.drawSign(ctx, { toScreen: () => p }, s, t);
        } else LR.drawSign(ctx, cam, s, t);
      }
    },
  };

  T.R3D = R3D;
})();
