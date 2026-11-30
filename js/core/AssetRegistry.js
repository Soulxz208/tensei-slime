/**
 * AssetRegistry.js — Cổng nạp asset CHUẨN MODEL của dự án
 * -------------------------------------------------------
 * Chuẩn sprite:
 *   - Nhân vật / quái thường 32×32, Boss 48×48, Veldora Dạng Rồng 64×64
 *   - Đúng 2 góc nhìn: front, back  (lật ngang flipX khi quay trái/phải)
 *   - Đúng 3 trạng thái: idle, walk, attack
 *   - Nhân vật người: 2 bàn tay vuông 4×4 tách rời, KHÔNG vẽ sẵn vũ khí.
 *     Vị trí tay phải theo từng frame attack đọc từ manifest:
 *         attack_right_hand_positions_1x: [[x,y], ...]   (toạ độ góc trên-trái bàn tay, 1x)
 *   - imageSmoothingEnabled = false ở mọi nơi vẽ (xem SpriteRenderer / main.js)
 *
 * Nguồn dữ liệu: window.TENSURA_MANIFEST_BUNDLE (tools/build_bundles.js gói
 * NGUYÊN VĂN các manifest.json trong assets/packs/*).
 * Hiểu được các định dạng manifest đang có trong 2 pack:
 *   [A] "animations": { idle_front: {direction,state,files_1x,fps,loop} }   (Sprites Master Pack)
 *   [M] master_manifest.json: models[].animations.<state>.front_1x/back_1x (Finalized Models Pack)
 *   [B] "directions": { front: { idle: { frames_1x } } }                   (model đơn lẻ)
 *   [C] "characters" / "forms" / "variants" chứa nhiều model con
 *   [D] "animations": { front_idle: { view, animation, frames:[{file_1x,right_hand}] } }  (Gazel/Vesta)
 *
 * Ngoài model: pack có "weapons" (weapons_manifest.json) → vũ khí rời;
 * pack có "characters"[] kèm animated_webp → Standing Portrait.
 *
 * Fallback: ID không có ảnh (hoặc ảnh lỗi) → SpriteRenderer tự vẽ GREYBOX
 * đúng kích thước chuẩn + nhãn tên. Game luôn chạy được.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Utils, Config } = T;

  // Đổi ID khi 2 pack trùng tên thư mục. Key = "<tên pack>:<đường dẫn manifest>"
  const ID_OVERRIDES = {
    'sprites_master:veldora/manifest.json': 'veldora_dragon', // 64×64 Dạng Rồng (khác veldora 32×32 dạng người)
  };
  // Model 32×32 có attack nhưng KHÔNG có tay (không gắn vũ khí)
  const NON_HUMANOID = new Set(['rimuru_slime', 'ranga', 'direwolf']);
  // Vị trí tay mặc định (chuẩn standard_specs) khi manifest không ghi
  const DEFAULT_HANDS = {
    neutral: { left: [6, 20], right: [22, 20] },
    attackRight: [[21, 21], [22, 16], [24, 18], [25, 20], [24, 21], [23, 20]],
  };

  // Vũ khí rời: nạp từ weapons_manifest.json (Tensura Weapon Pack, 24×24, vẽ chéo 45°).
  // id → { url, w, h, grip:[x,y], offset:[x,y], anglesDeg:[6], slashColor, category,
  //        ownerId, dual, left?:{url,grip}, right?:{url,grip} }
  const WEAPONS = {};
  const HD_VFX = {}; // Bước 8.5: id → định nghĩa HD Anime VFX (vfx_master_manifest.json)
  // Portrait: nạp từ master_manifest.json của pack portrait. portraitId → { url, staticUrl, anchor }
  const PORTRAITS = {};

  const FOOT_ALPHA = 20; // ngưỡng alpha tìm hàng chân cuối cùng

  // ---------------- Bộ đệm ảnh ----------------
  const imageCache = new Map(); // url → { img, status: 'loading'|'ok'|'error', promise }
  const failCount = new Map(); // url → số lần lỗi (Bước 16: mạng điện thoại chập chờn → thử lại, không Greybox vĩnh viễn)
  const MAX_RETRY = 4;

  function loadImage(url) {
    let rec = imageCache.get(url);
    if (rec) return rec.promise;
    const img = new Image();
    img.decoding = 'async';
    rec = { img, status: 'loading', promise: null };
    rec.promise = new Promise((resolve) => {
      img.onload = () => { rec.status = 'ok'; failCount.delete(url); resolve(true); };
      img.onerror = () => {
        rec.status = 'error';
        const n = (failCount.get(url) || 0) + 1;
        failCount.set(url, n);
        if (n <= MAX_RETRY) {
          // xoá khỏi bộ đệm sau 1.5s, 3s, 6s, 12s → lần vẽ kế tiếp tự tải lại
          setTimeout(() => { if (imageCache.get(url) === rec) imageCache.delete(url); }, 1500 * Math.pow(2, n - 1));
        } else console.warn('[AssetRegistry] Không tải được ảnh → dùng Greybox:', url);
        resolve(false);
      };
    });
    imageCache.set(url, rec);
    img.src = url;
    return rec.promise;
  }
  function readyImage(url) {
    const rec = imageCache.get(url);
    return rec && rec.status === 'ok' ? rec.img : null;
  }

  // ---------------- Chuẩn hoá ----------------
  // Tên trạng thái khác chuẩn trong manifest → idle/walk/attack
  const STATE_ALIAS = { fly: 'walk', move: 'walk', run: 'walk', stand: 'idle' };
  function emptyAnims() {
    return { front: {}, back: {} };
  }
  function mkAnim(state, frames, fps, loop) {
    return {
      fps: fps || Config.DEFAULT_FPS[state] || 8,
      loop: loop !== undefined ? loop : state !== 'attack',
      frames: frames || [],
    };
  }
  function normalizeHands(src) {
    if (!src) return null;
    const neutral = src.neutral_hand_positions_1x || null;
    const atk = src.attack_right_hand_positions_1x || null;
    if (!neutral && !atk) return null;
    return {
      neutral: neutral || DEFAULT_HANDS.neutral,
      attackRight: { front: atk || null, back: atk || null },
      source: 'manifest',
    };
  }

  const AssetRegistry = {
    models: new Map(), // id → model record
    placeholders: new Map(), // id → { w, h, color, label, humanoid }
    weapons: WEAPONS,
    portraits: PORTRAITS,
    stats: { packs: 0, models: 0, warnings: [] },

    // ==========================================================
    //  KHỞI TẠO
    // ==========================================================
    init() {
      const bundle = window.TENSURA_MANIFEST_BUNDLE;
      if (!bundle || !bundle.packs) {
        console.error('[AssetRegistry] Không có manifest bundle — mọi sprite sẽ là Greybox. Chạy: node tools/build_bundles.js');
        return this;
      }
      for (const pack of bundle.packs) this.registerPack(pack);
      this.stats.packs = bundle.packs.length;
      this.stats.models = this.models.size;
      console.info(`[AssetRegistry] ${this.models.size} model từ ${bundle.packs.length} pack.`, [...this.models.keys()]);
      return this;
    },

    /**
     * Đăng ký 1 pack: { name, root, files: { "<rel path>.json": <json> } }
     * Có thể gọi lúc runtime để thêm pack mới (vd tải qua fetch).
     */
    registerPack(pack) {
      const files = pack.files || {};
      const masterDirs = new Set();

      // Pack vũ khí / portrait (không phải model)
      for (const [rel, json] of Object.entries(files)) {
        if (json && Array.isArray(json.weapons)) this._registerWeapons(pack, Utils.dirname(rel), json);
        if (json && Array.isArray(json.characters) && json.characters.some((c) => c.animated_webp || c.static_webp)) {
          this._registerPortraits(pack, Utils.dirname(rel), json);
        }
        // Bước 8.5: gói HD Anime VFX (vfx_master_manifest.json — skills[] có sheet_file)
        if (json && Array.isArray(json.skills) && json.skills.some((s) => s.sheet_file)) this._registerHdVfx(pack, Utils.dirname(rel), json);
      }

      // [M] master_manifest.json — ưu tiên
      for (const [rel, json] of Object.entries(files)) {
        if (!json || !Array.isArray(json.models)) continue;
        const baseDir = Utils.dirname(rel);
        for (const m of json.models) {
          masterDirs.add(Utils.joinPath(baseDir, m.pack_folder || ''));
          this._registerFromMaster(pack, baseDir, m, files);
        }
      }

      // Các manifest model đơn lẻ không thuộc master
      for (const [rel, json] of Object.entries(files)) {
        if (!json || Array.isArray(json.models) || Array.isArray(json.weapons) || Array.isArray(json.characters) || Array.isArray(json.skills)) continue;
        const dir = Utils.dirname(rel);
        if (masterDirs.has(dir)) continue;
        this._registerModelManifest(pack, rel, json);
      }
    },

    /**
     * Bước 8.5 — HD Anime VFX: mỗi skill { id, character, type, frame_width, frame_height, frame_count, fps,
     * blend_mode, sheet_file, sheet_cols, sheet_rows, anchor_x, anchor_y (tỉ lệ 0–1), directional }.
     */
    _registerHdVfx(pack, dir, json) {
      for (const s of json.skills) {
        if (!s.id || !s.sheet_file) continue;
        HD_VFX[s.id] = Object.assign({}, s, { url: this._url(pack, dir, s.sheet_file), pack: pack.name });
      }
    },
    getHdVfx(id) { return HD_VFX[id] || null; },
    hdVfxIds() { return Object.keys(HD_VFX); },

    /**
     * weapons_manifest.json — quy ước gắn (CLAUDE_HANDOFF của pack):
     *   tâm tay = hand + (2,2); điểm grip_anchor_1x đặt tại tâm tay + equip_offset_1x;
     *   xoay quanh grip theo attack_angles_deg[frame] khi attack, 0° khi idle/walk.
     */
    _registerWeapons(pack, dir, json) {
      const [cw, ch] = json.canvas_size_1x || [24, 24];
      for (const w of json.weapons) {
        WEAPONS[w.id] = {
          id: w.id,
          name: w.name_vi || w.id,
          url: this._url(pack, dir, w.sprite_1x),
          w: cw, h: ch,
          grip: w.grip_anchor_1x || [cw / 2, ch / 2],
          offset: w.equip_offset_1x || [0, 0],
          anglesDeg: w.attack_angles_deg || [-30, -80, -10, 55, 38, 6],
          slashColor: w.slash_color || '#ffffff',
          category: w.category || 'sword',
          rarity: w.rarity || 'N',
          ownerId: w.owner_id || null,
          dual: !!w.dual_hand,
          left: w.dual_hand && w.sprite_left_1x ? { url: this._url(pack, dir, w.sprite_left_1x), grip: w.grip_anchor_left_1x || w.grip_anchor_1x } : null,
          right: w.dual_hand && w.sprite_right_1x ? { url: this._url(pack, dir, w.sprite_right_1x), grip: w.grip_anchor_right_1x || w.grip_anchor_1x } : null,
        };
      }
    },

    _registerPortraits(pack, dir, json) {
      for (const c of json.characters) {
        const anim = c.animated_webp && c.animated_webp.file;
        const stat = c.static_webp && c.static_webp.file;
        PORTRAITS[c.character_id] = {
          id: c.character_id,
          name: c.display_name,
          url: this._url(pack, dir, anim || stat),
          staticUrl: stat ? this._url(pack, dir, stat) : null,
          animated: !!anim, // WebP đã có nhịp thở sẵn → không chồng CSS breathe
          anchor: c.anchor_normalized || { x: 0.5, y: 1 },
          // Bước 8.4: sprite sheet nhịp thở 24 khung → vẽ thẳng lên canvas (lớp nền Anime trong màn Túi)
          sheet: c.spritesheet_webp ? {
            url: this._url(pack, dir, c.spritesheet_webp.file), fw: c.spritesheet_webp.frame_width, fh: c.spritesheet_webp.frame_height,
            cols: c.spritesheet_webp.cols || 6, frames: c.spritesheet_webp.frames || 24, fps: c.spritesheet_webp.fps || 10,
          } : null,
          staticSize: c.static_webp ? [c.static_webp.width, c.static_webp.height] : null,
        };
      }
    },

    getPortrait(portraitId) {
      return PORTRAITS[portraitId] || null;
    },

    /** Vũ khí riêng của 1 model (owner_id trong manifest). */
    weaponForOwner(modelId) {
      for (const w of Object.values(WEAPONS)) if (w.ownerId === modelId) return w.id;
      return null;
    },

    _url(pack, ...parts) {
      // Manifest con ghi đường dẫn TỪ GỐC PACK (vd "geld_armored/manifest.json" trỏ "geld_armored/1x/..."):
      // nếu file bắt đầu bằng đúng tên thư mục chứa manifest thì không lặp thư mục.
      if (parts.length >= 2) {
        const dir = String(parts[parts.length - 2] || '');
        const file = String(parts[parts.length - 1] || '');
        const last = dir.split('/').pop();
        if (last && file.startsWith(last + '/')) parts = [...parts.slice(0, -2), dir.split('/').slice(0, -1).join('/'), file];
      }
      if (pack.resolve) return pack.resolve(Utils.joinPath(...parts)); // Bước 8: Dev Asset Loader (blob URL)
      return Utils.joinPath(pack.root, ...parts);
    },

    // ---------------- Bước 8: Dev Asset Loader ----------------
    /**
     * Đăng ký pack nạp lúc chạy (chọn file trong menu Debug). Model trùng ID sẽ được THAY THẾ.
     * pack: { name, root, files: { rel: json }, resolve(path) → url }  → trả về danh sách ID mới/đổi
     */
    registerDevPack(pack) {
      const before = new Map(this.models);
      const wBefore = new Set(Object.keys(WEAPONS));
      const pBefore = new Set(Object.keys(PORTRAITS));
      this._override = true;
      try { this.registerPack(pack); } finally { this._override = false; }
      const models = [...this.models.keys()].filter((id) => before.get(id) !== this.models.get(id));
      return {
        models,
        weapons: Object.keys(WEAPONS).filter((id) => !wBefore.has(id) || WEAPONS[id].url.startsWith('blob:')),
        portraits: Object.keys(PORTRAITS).filter((id) => !pBefore.has(id) || String(PORTRAITS[id].url).startsWith('blob:')),
      };
    },
    /** Dùng model `srcId` cho ID `targetId` (vd thay Greybox "grey_zegion"). */
    alias(srcId, targetId) {
      const m = this.models.get(srcId);
      if (!m || !targetId) return false;
      this.models.set(targetId, { ...m, id: targetId, source: `${m.source} → ${targetId}` });
      return true;
    },
    portraitIds() { return Object.keys(PORTRAITS); },
    setPortrait(charId, srcId) {
      if (!PORTRAITS[srcId]) return false;
      PORTRAITS[charId] = { ...PORTRAITS[srcId], id: charId };
      return true;
    },
    weaponIds() { return Object.keys(WEAPONS); },

    _add(model) {
      if (this.models.has(model.id) && this._override) this.models.delete(model.id);
      if (this.models.has(model.id)) {
        this.stats.warnings.push(`Trùng ID "${model.id}" (${model.source}) — giữ bản đầu tiên.`);
        return;
      }
      // Model không có frame nào → bỏ (sẽ thành Greybox)
      const hasFrames = Object.values(model.anims).some((v) => Object.values(v).some((a) => a.frames.length));
      if (!hasFrames) return;
      model.humanoid = !!model.hands;
      this.models.set(model.id, model);
    },

    _resolveHumanHands(id, w, h, hasAttack, found) {
      if (found) return found;
      if (w === 32 && h === 32 && hasAttack && !NON_HUMANOID.has(id)) {
        return {
          neutral: DEFAULT_HANDS.neutral,
          attackRight: { front: DEFAULT_HANDS.attackRight, back: DEFAULT_HANDS.attackRight },
          source: 'default',
        };
      }
      return null;
    },

    // ---------- [M] master manifest ----------
    _registerFromMaster(pack, baseDir, m, files) {
      const [w, h] = m.canvas_size_1x || [32, 32];
      const anims = emptyAnims();
      for (const [state, a] of Object.entries(m.animations || {})) {
        if (!Config.STATES.includes(state)) continue;
        for (const view of Config.VIEWS) {
          const list = a[`${view}_1x`];
          if (!list) continue;
          anims[view][state] = mkAnim(state, list.map((p) => this._url(pack, baseDir, p)), a.fps, state !== 'attack');
        }
      }
      const modelDir = Utils.joinPath(baseDir, m.pack_folder || '');
      const per = files[Utils.joinPath(modelDir, 'manifest.json')];
      const found = this._handsFromModelManifest(per, m.id);
      const hasAttack = !!(anims.front.attack || anims.back.attack);
      this._add({
        id: m.id,
        displayName: m.display_name || m.id,
        group: m.group || '',
        source: `${pack.name}:master`,
        w, h, anims,
        hands: NON_HUMANOID.has(m.id) ? null : this._resolveHumanHands(m.id, w, h, hasAttack, found),
      });
    },

    /** Tìm dữ liệu tay của 1 model trong manifest riêng của nó (mọi định dạng). */
    _handsFromModelManifest(json, id) {
      if (!json) return null;
      if (json.forms && json.forms[id]) return normalizeHands(json.forms[id]);
      if (json.variants && json.variants[id]) return normalizeHands(json); // tay dùng chung ở top-level
      if (json.characters && json.characters[id]) {
        const mp = json.characters[id].modular_parts || json.modular_parts;
        // modular_parts của rimuru chỉ thuộc rimuru_human (đường dẫn chứa "rimuru_human/")
        if (mp && JSON.stringify(mp).includes(id + '/')) return normalizeHands(mp);
        return null;
      }
      if (json.individual_brothers_32x32 || json.trio_unit) return null;
      if (json.animations && Object.values(json.animations).some((a) => a && a.view && Array.isArray(a.frames))) {
        return this._handsFromFrameList(json.animations);
      }
      return normalizeHands(json.modular_parts && json.modular_parts.attack_right_hand_positions_1x ? json.modular_parts : json);
    },

    /** [D] Gazel/Vesta: mỗi frame có right_hand/left_hand riêng. */
    _handsFromFrameList(animations) {
      const out = { neutral: null, attackRight: { front: null, back: null }, source: 'manifest' };
      for (const a of Object.values(animations)) {
        if (!a || !a.view || !Array.isArray(a.frames)) continue;
        if (a.animation === 'attack') out.attackRight[a.view] = a.frames.map((f) => f.right_hand);
        if (a.animation === 'idle' && a.view === 'front' && a.frames[0]) {
          out.neutral = { left: a.frames[0].left_hand, right: a.frames[0].right_hand };
        }
      }
      if (!out.neutral) out.neutral = DEFAULT_HANDS.neutral;
      return out.attackRight.front || out.attackRight.back ? out : null;
    },

    // ---------- Manifest model đơn lẻ ----------
    _registerModelManifest(pack, rel, json) {
      const dir = Utils.dirname(rel);
      const folder = dir.split('/').pop() || pack.name;
      const overrideId = ID_OVERRIDES[`${pack.name}:${rel}`];

      // [A] Sprites Master Pack: animations.{idle_front|idle}
      //     (+ Bước 8.2: Monsters Pack Chương 3–4 dùng "animation_map", trạng thái bay "fly" → walk)
      const animSrc = json.animation_map && typeof json.animation_map === 'object' ? json.animation_map : json.animations;
      if (animSrc && !Array.isArray(animSrc) && Object.values(animSrc).some((a) => a && (a.files_1x || a.state))) {
        const id = overrideId || json.id || folder;
        const w = json.frameWidth || 32;
        const h = json.frameHeight || 32;
        const anims = emptyAnims();
        for (const a of Object.values(animSrc)) {
          if (!a || typeof a !== 'object') continue;
          const state = STATE_ALIAS[a.state] || a.state || 'idle';
          const view = a.direction || a.view || 'front';
          // Hàng "side" (Ranga/Sói) bị BỎ QUA có chủ đích: chuẩn dự án chỉ dùng
          // front/back + flipX cho trái/phải.
          if (!Config.STATES.includes(state) || !Config.VIEWS.includes(view)) continue;
          const frames = (a.files_1x || []).map((p) => this._url(pack, dir, p));
          anims[view][state] = mkAnim(state, frames, a.fps, a.loop);
        }
        this._add({
          id,
          displayName: json.name || json.character || id,
          group: json.chapter ? `Chapter ${json.chapter}` : '',
          source: `${pack.name}:${rel}`,
          w, h, anims,
          hands: null, // Quái/sói/rồng không có tay → không gắn vũ khí
        });
        return;
      }

      // [B] directions
      if (json.directions) {
        this._registerDirections(pack, dir, overrideId || json.character || folder, json.display_name, json, json.directions, json.frame_size_native);
        return;
      }
      // [C] characters / forms / variants
      for (const key of ['characters', 'forms', 'variants']) {
        if (!json[key]) continue;
        for (const [id, sub] of Object.entries(json[key])) {
          if (!sub.directions && !sub.front) continue;
          this._registerDirections(pack, dir, id, sub.display_name, json, sub.directions || sub, json.frame_size_native);
        }
        return;
      }
      // [D] Gazel/Vesta
      if (json.animations) {
        const id = overrideId || json.character || folder;
        const [w, h] = json.canvas_size_1x || [32, 32];
        const anims = emptyAnims();
        for (const a of Object.values(json.animations)) {
          if (!a || !a.view || !Array.isArray(a.frames)) continue;
          if (!Config.VIEWS.includes(a.view) || !Config.STATES.includes(a.animation)) continue;
          anims[a.view][a.animation] = mkAnim(a.animation, a.frames.map((f) => this._url(pack, dir, f.file_1x)), a.fps);
        }
        const found = this._handsFromFrameList(json.animations);
        this._add({ id, displayName: json.display_name || id, source: `${pack.name}:${rel}`, w, h, anims, hands: this._resolveHumanHands(id, w, h, true, found) });
      }
      // Các manifest nhóm (chỉ liệt kê thư mục con) → bỏ qua, model con có manifest riêng.
    },

    _registerDirections(pack, dir, id, displayName, rootJson, directions, size) {
      const [w, h] = size || [32, 32];
      const fps = rootJson.fps || {};
      const anims = emptyAnims();
      for (const view of Config.VIEWS) {
        const d = directions[view];
        if (!d) continue;
        for (const state of Config.STATES) {
          const a = d[state];
          if (!a || !a.frames_1x) continue;
          anims[view][state] = mkAnim(state, a.frames_1x.map((p) => this._url(pack, dir, p)), fps[state]);
        }
      }
      const hasAttack = !!(anims.front.attack || anims.back.attack);
      const found = this._handsFromModelManifest(rootJson, id);
      this._add({
        id,
        displayName: displayName || id,
        source: `${pack.name}:${dir}`,
        w, h, anims,
        hands: NON_HUMANOID.has(id) ? null : this._resolveHumanHands(id, w, h, hasAttack, found),
      });
    },

    // ==========================================================
    //  PLACEHOLDER / GREYBOX
    // ==========================================================
    /**
     * Khai báo kích thước Greybox cho ID chưa có ảnh (vd boss 48×48).
     * Gọi an toàn nhiều lần; nếu ID đã có ảnh thật thì không ảnh hưởng.
     */
    ensurePlaceholder(id, opts = {}) {
      if (!id || this.placeholders.has(id)) return;
      const kind = opts.kind || 'normal';
      const size = opts.size ? [opts.size, opts.size] : Config.SPRITE_SIZE[kind] || [32, 32];
      this.placeholders.set(id, {
        w: size[0],
        h: size[1],
        color: opts.color || Utils.colorFromId(id),
        label: opts.label || id,
        humanoid: !!opts.humanoid,
      });
    },

    /** Đăng ký placeholder cho mọi monster / character trong DataTables. */
    registerPlaceholdersFromData(DT) {
      const mons = (DT.raw.monsters && DT.raw.monsters.entries) || {};
      for (const [key, m] of Object.entries(mons)) {
        if (!m.spriteId) m.spriteId = 'grey_' + key; // Bước 7: quái chưa có sprite → greybox riêng từng loài
        this.ensurePlaceholder(m.spriteId, { kind: m.kind, size: m.spriteSize, color: m.greyboxColor, label: m.name });
      }
      const chars = (DT.raw.characters && DT.raw.characters.entries) || {};
      for (const [key, c] of Object.entries(chars)) {
        if (!c.modelId) this.ensurePlaceholder('grey_' + key, { kind: 'character', color: c.color, label: c.name, humanoid: true });
        for (const mid of [c.modelId, c.humanModelId, c.namedModelId]) {
          if (mid) this.ensurePlaceholder(mid, { kind: 'character', color: c.color, label: c.name, humanoid: mid !== 'rimuru_slime' });
        }
      }
    },

    // ==========================================================
    //  TRUY VẤN
    // ==========================================================
    has(id) {
      return this.models.has(id);
    },
    getModel(id) {
      return this.models.get(id) || null;
    },
    /** Kích thước khung 1x của ID (ảnh thật hoặc placeholder). */
    getSize(id) {
      const m = this.models.get(id);
      if (m) return [m.w, m.h];
      const p = this.placeholders.get(id);
      return p ? [p.w, p.h] : [32, 32];
    },
    getPlaceholder(id) {
      if (!this.placeholders.has(id)) this.ensurePlaceholder(id);
      return this.placeholders.get(id);
    },
    isHumanoid(id) {
      const m = this.models.get(id);
      if (m) return m.humanoid;
      const p = this.placeholders.get(id);
      return !!(p && p.humanoid);
    },

    /** Lấy thông số animation (fallback: state→idle, view→front). */
    getAnim(id, view, state) {
      const m = this.models.get(id);
      if (!m) return null;
      const byView = m.anims[view] && Object.keys(m.anims[view]).length ? m.anims[view] : m.anims.front;
      return byView[state] || byView.idle || m.anims.front.idle || null;
    },
    /** Số frame + fps + loop cho Animator (kể cả Greybox). */
    getAnimInfo(id, view, state) {
      const a = this.getAnim(id, view, state);
      // Nếu model thiếu state này (vd Veldora rồng chỉ có idle) thì getAnim trả idle
      if (a) return { frameCount: a.frames.length || 1, fps: a.fps, loop: state === 'attack' ? false : a.loop };
      return {
        frameCount: state === 'attack' ? 6 : 4,
        fps: Config.DEFAULT_FPS[state] || 8,
        loop: state !== 'attack',
      };
    },
    // ---------------- Neo gót chân (Bước 8.1) ----------------
    /** Quét 1 ảnh: hàng cuối có alpha > 20 + khoảng cột. undefined = ảnh chưa tải · null = không quét được (file:// bị chặn canvas). */
    _scanFoot(url) {
      this._footCache = this._footCache || new Map();
      if (this._footCache.has(url)) return this._footCache.get(url);
      const img = readyImage(url);
      if (!img) return undefined;
      let res = null;
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let foot = -1, x0 = c.width, x1 = -1;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
          if (d[(y * c.width + x) * 4 + 3] > FOOT_ALPHA) { foot = y; if (x < x0) x0 = x; if (x > x1) x1 = x; }
        }
        if (foot >= 0) res = [foot, x0, x1];
      } catch (e) { res = null; }
      this._footCache.set(url, res);
      return res;
    },
    /**
     * Thông số chân của model: { foot: hàng pixel cuối có alpha > 20 (1x), x0, x1, bodyW, real }.
     * Nguồn: bảng quét sẵn lúc build (TENSURA_FOOT_BUNDLE, dùng được cả file://) → quét canvas
     * (pack nạp lúc chạy) → fallback 26 cho khung 32×32 (tỉ lệ cho 48/64). Greybox: chân = đáy khung.
     */
    footInfo(id) {
      const m = this.models.get(id);
      const [w, h] = this.getSize(id);
      if (!m) return { foot: h - 1, x0: 0, x1: w - 1, bodyW: w, real: false };
      if (m._foot) return m._foot;
      const table = window.TENSURA_FOOT_BUNDLE || {};
      const urls = [];
      for (const v of Config.VIEWS) {
        const a = m.anims[v] && m.anims[v].idle;
        if (a) urls.push(...a.frames);
      }
      if (!urls.length) urls.push(...this.urlsFor(id));
      let foot = -1, x0 = w, x1 = -1, pending = false;
      for (const u of urls) {
        const r = table[u] || this._scanFoot(u);
        if (r === undefined) { pending = true; continue; }
        if (!r) continue;
        if (r[0] > foot) foot = r[0];
        if (r[1] < x0) x0 = r[1];
        if (r[2] > x1) x1 = r[2];
      }
      if (foot < 0) {
        const fb = { foot: Math.round((26 * h) / 32), x0: Math.round(w * 0.25), x1: Math.round(w * 0.75), real: true, fallback: true };
        fb.bodyW = fb.x1 - fb.x0 + 1;
        if (!pending) m._foot = fb; // không quét được → dùng fallback lâu dài
        return fb;
      }
      const info = { foot, x0, x1, bodyW: Math.max(6, x1 - x0 + 1), real: true };
      if (!pending) m._foot = info;
      return info;
    },
    /** Số hàng pixel 1x tính từ đỉnh khung tới đường chân (foot + 1). Dùng đặt nhãn/thanh máu. */
    footLine(id) {
      const f = this.footInfo(id);
      return f.foot + 1;
    },

    /** Ảnh frame đã sẵn sàng hoặc null (→ Greybox). Tự kích hoạt tải nếu chưa. */
    getFrame(id, view, state, index) {
      const a = this.getAnim(id, view, state);
      if (!a || !a.frames.length) return null;
      const url = a.frames[((index % a.frames.length) + a.frames.length) % a.frames.length];
      const img = readyImage(url);
      if (img) return img;
      if (!imageCache.has(url)) loadImage(url);
      // Bước 16: frame này chưa tải xong → tải trước CẢ model, tạm vẽ frame gần nhất đã có
      // (cùng động tác → đứng yên cùng hướng → đứng yên mặt trước) thay vì nháy Greybox.
      this.warm(id);
      for (const u of a.frames) { const im = readyImage(u); if (im) return im; }
      for (const [v, st] of [[view, 'idle'], ['front', 'idle'], ['back', 'idle'], ['front', 'walk']]) {
        const b = this.getAnim(id, v, st);
        if (b) for (const u of b.frames) { const im = readyImage(u); if (im) return im; }
      }
      return null;
    },
    /** Tải nền mọi frame của 1 model (1 lần / model; ảnh lỗi tự thử lại qua loadImage). */
    warm(id) {
      if (!this._warmed) this._warmed = new Set();
      if (this._warmed.has(id)) return;
      this._warmed.add(id);
      for (const u of this.urlsFor(id)) if (!imageCache.has(u)) loadImage(u);
    },

    /**
     * Vị trí góc trên-trái bàn tay PHẢI (1x) ở frame hiện tại.
     * attack → đọc attack_right_hand_positions_1x[frame]; còn lại → neutral.right
     */
    getRightHand(id, view, state, frameIndex) {
      const m = this.models.get(id);
      let hands = m ? m.hands : null;
      if (!hands) {
        const p = this.placeholders.get(id);
        if (!p || !p.humanoid) return null;
        hands = { neutral: DEFAULT_HANDS.neutral, attackRight: { front: DEFAULT_HANDS.attackRight, back: DEFAULT_HANDS.attackRight } };
      }
      if (state === 'attack') {
        const list = hands.attackRight[view] || hands.attackRight.front;
        if (list && list.length) return list[Math.min(frameIndex, list.length - 1)];
      }
      return hands.neutral.right;
    },

    getWeapon(spriteId) {
      const w = WEAPONS[spriteId];
      if (!w) return null;
      if (!imageCache.has(w.url)) this._loadWeapon(w);
      return {
        ...w,
        img: readyImage(w.url),
        leftImg: w.left ? readyImage(w.left.url) : null,
        rightImg: w.right ? readyImage(w.right.url) : null,
      };
    },
    _loadWeapon(w) {
      const urls = [w.url];
      if (w.left) urls.push(w.left.url);
      if (w.right) urls.push(w.right.url);
      return Promise.all(urls.map(loadImage));
    },

    // ==========================================================
    //  TẢI TRƯỚC
    // ==========================================================
    urlsFor(id) {
      const m = this.models.get(id);
      if (!m) return [];
      const urls = [];
      for (const v of Object.values(m.anims)) for (const a of Object.values(v)) urls.push(...a.frames);
      return urls;
    },
    /** Tải trước danh sách ID (+ toàn bộ vũ khí). Không bao giờ reject. */
    preload(ids, onProgress) {
      const urls = new Set();
      for (const id of ids || []) for (const u of this.urlsFor(id)) urls.add(u);
      for (const w of Object.values(WEAPONS)) {
        urls.add(w.url);
        if (w.left) urls.add(w.left.url);
        if (w.right) urls.add(w.right.url);
      }
      const list = [...urls];
      if (!list.length) return Promise.resolve();
      let done = 0;
      return Promise.all(
        list.map((u) =>
          loadImage(u).then(() => {
            done++;
            if (onProgress) onProgress(done / list.length);
          })
        )
      ).then(() => undefined);
    },

    list() {
      const ids = new Set([...this.models.keys(), ...this.placeholders.keys()]);
      return [...ids].sort().map((id) => ({
        id,
        real: this.models.has(id),
        size: this.getSize(id),
        humanoid: this.isHumanoid(id),
        displayName: (this.models.get(id) || {}).displayName || (this.placeholders.get(id) || {}).label || id,
        handsSource: ((this.models.get(id) || {}).hands || {}).source || null,
      }));
    },
  };

  T.AssetRegistry = AssetRegistry;
})();
