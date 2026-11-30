/**
 * DevAssetLoader.js — Bước 8: Màn hình nạp tài nguyên cho nhà phát triển (menu Debug → "📦 Nạp Asset")
 * --------------------------------------------------------------------------------------------------
 * Chọn trực tiếp manifest .json (kèm ảnh) từ máy → xem trước NGAY trong game, thay thế Greybox.
 * Không ghi file, không cần build lại: mọi thứ nằm trong bộ nhớ tới khi tải lại trang.
 * (Muốn dùng lâu dài: chép pack vào assets/packs/ rồi chạy `node tools/build_bundles.js`.)
 *
 * Cách chọn:
 *   📁 Thư mục pack (khuyên dùng) — giữ cấu trúc thư mục, ảnh được ánh xạ đúng đường dẫn trong manifest.
 *   📄 File lẻ (.json + ảnh)      — ảnh khớp theo đường dẫn / tên file; ảnh không có sẽ tìm theo
 *                                   "Thư mục gốc ảnh" (URL tương đối, khi chạy qua http).
 *
 * Định dạng hiểu được:
 *   - Mọi manifest model mà AssetRegistry đã hỗ trợ ([A] [M] [B] [C] [D]) → nhân vật / quái
 *   - weapons_manifest.json ("weapons": [...]) → vũ khí rời
 *   - master_manifest.json có "characters": [{ character_id, animated_webp|static_webp }] → Anime Portrait
 *   - Tileset: { "type": "tileset", "tiles": { "<tileId>": "file.png" } }
 *   - VFX:     { "type": "vfx", "effects": { "<vfxId>": { "frames": ["f0.png", ...], "fps": 12,
 *                "size": [w, h], "loop": false, "additive": true, "rotate": false } } }
 * Model mới có ID trùng monster/character (vd "zegion") được tự gán vào Greybox tương ứng
 * ("grey_zegion"); có thể gán tay cho bất kỳ ID nào trong danh sách.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const IMG_EXT = /\.(png|webp|gif|jpe?g)$/i;

  function normPath(p) {
    const out = [];
    for (const seg of String(p).replace(/\\/g, '/').split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') out.pop();
      else out.push(seg);
    }
    return out.join('/');
  }
  function el(tag, css, html) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  const DevAssetLoader = {
    root: null,
    loaded: [], // { id, kind, source }
    blobs: [],
    packSeq: 0,

    open() {
      if (!this.root) this._build();
      this.root.style.display = 'flex';
      this._refreshTargets();
    },
    close() { if (this.root) this.root.style.display = 'none'; },

    _build() {
      const r = (this.root = el('div', 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,10,.6);font:13px "Segoe UI",Tahoma,sans-serif;color:#e8eeff'));
      r.className = 'dev-asset-loader';
      const box = el('div', 'width:min(860px,96vw);max-height:92vh;overflow:auto;background:#0c1024;border:2px solid #8fa8ff;border-radius:6px;padding:12px 14px;box-sizing:border-box');
      r.appendChild(box);
      const head = el('div', 'display:flex;align-items:center;gap:8px;margin-bottom:8px');
      head.appendChild(el('b', 'font-size:16px;flex:1', '📦 Dev Asset Loader — xem trước sprite thay Greybox'));
      const x = el('button', 'background:#7a2a3a;color:#fff;border:0;border-radius:4px;padding:4px 10px;cursor:pointer', '✕');
      x.onclick = () => this.close();
      head.appendChild(x);
      box.appendChild(head);
      box.appendChild(el('div', 'color:#aab4e0;margin-bottom:8px', 'Chọn manifest <code>.json</code> của gói sprite nhân vật / quái / tileset / VFX / Anime Portrait. Dữ liệu chỉ nằm trong bộ nhớ (F5 sẽ mất). Muốn dùng lâu dài: chép vào <code>assets/packs/</code> và chạy <code>node tools/build_bundles.js</code>.'));

      const row = el('div', 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px');
      const mkPick = (label, opts) => {
        const inp = el('input');
        inp.type = 'file';
        inp.multiple = true;
        if (opts.dir) { inp.webkitdirectory = true; inp.setAttribute('webkitdirectory', ''); }
        else inp.accept = '.json,.png,.webp,.gif,.jpg,.jpeg';
        inp.style.display = 'none';
        inp.onchange = () => { this.loadFiles([...inp.files]); inp.value = ''; };
        const b = el('button', 'background:#2f4fb0;color:#fff;border:0;border-radius:4px;padding:6px 12px;cursor:pointer;font-weight:bold', label);
        b.onclick = () => inp.click();
        row.appendChild(inp);
        row.appendChild(b);
        return inp;
      };
      this.dirInput = mkPick('📁 Chọn thư mục pack', { dir: true });
      this.fileInput = mkPick('📄 Chọn file .json (+ ảnh)', {});
      row.appendChild(el('span', 'color:#aab4e0', 'Thư mục gốc ảnh:'));
      this.baseInput = el('input', 'background:#1a2048;color:#fff;border:1px solid #4a5aa0;border-radius:3px;padding:4px 6px;width:200px');
      this.baseInput.value = 'assets/packs/dev/';
      this.baseInput.title = 'Dùng khi chỉ chọn file .json: ảnh được tìm tại <thư mục gốc>/<đường dẫn trong manifest> (chạy qua http)';
      row.appendChild(this.baseInput);
      box.appendChild(row);

      this.logEl = el('div', 'background:#060818;border:1px solid #2a3470;border-radius:4px;padding:6px;height:86px;overflow:auto;font:12px monospace;color:#9fe3ff;margin-bottom:8px');
      box.appendChild(this.logEl);
      this.listEl = el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px');
      box.appendChild(this.listEl);
      document.body.appendChild(r);
      r.addEventListener('click', (e) => { if (e.target === r) this.close(); });
      // Phím trong hộp thoại không lọt xuống game
      r.addEventListener('keydown', (e) => e.stopPropagation());
      this._anim();
      this.log('Sẵn sàng. Mẹo: chọn THƯ MỤC pack để ảnh khớp đúng đường dẫn.');
    },

    log(msg, color) {
      if (!this.logEl) return;
      const d = el('div', color ? `color:${color}` : '', msg);
      this.logEl.appendChild(d);
      this.logEl.scrollTop = this.logEl.scrollHeight;
      console.info('[DevAssetLoader]', msg.replace(/<[^>]+>/g, ''));
    },

    // ---------------- Nạp ----------------
    async loadFiles(files) {
      if (!files.length) return;
      const blobMap = new Map(); // đường dẫn chuẩn hoá → blob URL
      const byName = new Map(); // tên file → [đường dẫn]
      const jsons = [];
      for (const f of files) {
        const rel = normPath(f.webkitRelativePath || f.name);
        if (/\.json$/i.test(f.name)) jsons.push({ rel, file: f });
        else if (IMG_EXT.test(f.name)) {
          const url = URL.createObjectURL(f);
          this.blobs.push(url);
          blobMap.set(rel, url);
          const k = f.name.toLowerCase();
          if (!byName.has(k)) byName.set(k, []);
          byName.get(k).push(rel);
        }
      }
      if (!jsons.length) { this.log('✘ Không có file .json nào trong lựa chọn.', '#ff9ab0'); return; }
      const base = normPath(this.baseInput.value || '');
      const miss = new Set();
      const resolve = (p) => {
        const n = normPath(p);
        if (blobMap.has(n)) return blobMap.get(n);
        // khớp theo hậu tố đường dẫn (pack chọn từ thư mục cha / con)
        const suf = [...blobMap.keys()].filter((k) => k.endsWith('/' + n) || n.endsWith('/' + k));
        if (suf.length === 1) return blobMap.get(suf[0]);
        const nm = n.split('/').pop().toLowerCase();
        const same = byName.get(nm) || [];
        if (same.length === 1) return blobMap.get(same[0]);
        miss.add(n);
        return base ? `${base}/${n}` : n;
      };
      const files2 = {};
      const extra = [];
      for (const j of jsons) {
        try {
          const json = JSON.parse(await j.file.text());
          if (json && (json.type === 'tileset' || json.type === 'vfx')) extra.push({ rel: j.rel, json });
          else files2[j.rel] = json;
        } catch (e) {
          this.log(`✘ ${j.rel}: JSON lỗi — ${e.message}`, '#ff9ab0');
        }
      }
      const R = T.AssetRegistry;
      const pack = { name: `dev_${++this.packSeq}`, root: '', files: files2, resolve };
      const res = Object.keys(files2).length ? R.registerDevPack(pack) : { models: [], weapons: [], portraits: [] };
      for (const ex of extra) this._registerExtra(ex, resolve);
      await R.preload(res.models);
      for (const id of res.models) {
        const m = R.getModel(id);
        this.loaded.push({ id, kind: 'model' });
        this.log(`✔ Model <b>${id}</b> ${m.w}×${m.h} (${m.humanoid ? 'có tay' : 'không tay'})`, '#9af0b0');
        this._autoAlias(id);
      }
      for (const id of res.weapons) this.log(`✔ Vũ khí <b>${id}</b>`, '#9af0b0');
      for (const id of res.portraits) this.log(`✔ Portrait <b>${id}</b> (hiện khi nhân vật này nói chuyện)`, '#9af0b0');
      if (!res.models.length && !res.weapons.length && !res.portraits.length && !extra.length) this.log('⚠ Không nhận ra model nào. Kiểm tra định dạng manifest (xem chú thích đầu file DevAssetLoader.js).', '#ffd86b');
      if (miss.size) this.log(`⚠ ${miss.size} ảnh không có trong lựa chọn → tìm tại "${base}/…" (vd ${[...miss][0]}).`, '#ffd86b');
      this._renderList();
    },

    _registerExtra({ rel, json }, resolve) {
      const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
      const join = (p) => resolve(dir ? `${dir}/${p}` : p);
      if (json.type === 'tileset') {
        let n = 0;
        for (const [id, file] of Object.entries(json.tiles || {})) {
          const img = new Image();
          img.onload = () => {
            T.TileArt.setImage(id, img);
            const st = T.SceneManager.current && T.SceneManager.current.st;
            if (st && st.map && st.map.buildCaches) st.map.buildCaches();
          };
          img.src = join(typeof file === 'string' ? file : file.file);
          n++;
        }
        this.log(`✔ Tileset ${rel}: ${n} tile (vẽ lại bản đồ hiện tại)`, '#9af0b0');
        this.loaded.push({ id: rel, kind: 'tileset' });
      } else if (json.type === 'vfx') {
        for (const [id, fx] of Object.entries(json.effects || {})) {
          const frames = (fx.frames || []).map((f) => { const img = new Image(); img.src = join(f); return img; });
          const [w, h] = fx.size || [32, 32];
          T.VFX.setSprite(id, { frames, fps: fx.fps || 12, w, h, loop: !!fx.loop, additive: fx.additive !== false, rotate: !!fx.rotate });
          this.log(`✔ VFX <b>${id}</b> ${frames.length} frame${T.VFX.DEFS[id] ? '' : ' (chưa có hiệu ứng tên này trong game)'}`, T.VFX.DEFS[id] ? '#9af0b0' : '#ffd86b');
          this.loaded.push({ id, kind: 'vfx' });
        }
      }
    },

    /** Tự gán model vào Greybox cùng tên (monster key / character key). */
    _autoAlias(id) {
      const DT = T.DataTables;
      const R = T.AssetRegistry;
      const targets = [];
      const mon = DT.monster(id);
      if (mon && mon.spriteId && mon.spriteId !== id) targets.push(mon.spriteId);
      const ch = DT.character(id);
      if (ch && ch.modelId && ch.modelId !== id && !R.has(ch.modelId)) targets.push(ch.modelId);
      if (R.getPlaceholder && R.placeholders && R.placeholders.has('grey_' + id)) targets.push('grey_' + id);
      for (const tg of new Set(targets)) if (R.alias(id, tg)) this.log(`↪ Tự gán ${id} → <b>${tg}</b>`, '#c8a0ff');
    },

    _targets() {
      const R = T.AssetRegistry;
      const ids = new Set();
      for (const m of Object.values((T.DataTables.raw.monsters || {}).entries || {})) if (m.spriteId) ids.add(m.spriteId);
      for (const c of Object.values((T.DataTables.raw.characters || {}).entries || {})) if (c.modelId) ids.add(c.modelId);
      for (const id of R.placeholders.keys()) ids.add(id);
      return [...ids].sort((a, b) => (R.has(a) === R.has(b) ? a.localeCompare(b) : R.has(a) ? 1 : -1));
    },
    _refreshTargets() { if (this.loaded.length) this._renderList(); },

    _renderList() {
      const R = T.AssetRegistry;
      this.listEl.innerHTML = '';
      const targets = this._targets();
      for (const it of this.loaded.filter((x) => x.kind === 'model')) {
        const m = R.getModel(it.id);
        if (!m) continue;
        const card = el('div', 'background:#141a3a;border:1px solid #3a4a90;border-radius:4px;padding:6px;display:flex;gap:8px;align-items:center');
        const cv = el('canvas', 'background:#2a3050;image-rendering:pixelated;border-radius:3px;flex:none');
        cv.width = 72; cv.height = 72;
        cv.dataset.model = it.id;
        card.appendChild(cv);
        const right = el('div', 'flex:1;min-width:0');
        right.appendChild(el('div', 'font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', `${it.id} <span style="color:#8a93b8;font-weight:normal">${m.w}×${m.h}</span>`));
        const sel = el('select', 'width:100%;background:#1a2048;color:#fff;border:1px solid #4a5aa0;margin:4px 0');
        sel.appendChild(el('option', '', '— Gán thay cho ID… —'));
        for (const id of targets) {
          const o = el('option', '', `${R.has(id) ? '' : '▢ '}${id}`);
          o.value = id;
          sel.appendChild(o);
        }
        right.appendChild(sel);
        const b = el('button', 'background:#2f8a4f;color:#fff;border:0;border-radius:3px;padding:3px 8px;cursor:pointer', 'Gán');
        b.onclick = () => {
          if (!sel.value || sel.selectedIndex === 0) return;
          R.alias(it.id, sel.value);
          this.log(`↪ ${it.id} → <b>${sel.value}</b> (áp dụng ngay)`, '#c8a0ff');
          this._renderList();
        };
        right.appendChild(b);
        card.appendChild(right);
        this.listEl.appendChild(card);
      }
      const others = this.loaded.filter((x) => x.kind !== 'model');
      if (others.length) this.listEl.appendChild(el('div', 'grid-column:1/-1;color:#aab4e0', `Khác: ${others.map((o) => `${o.kind}:${o.id}`).join(' · ')}`));
    },

    /** Xem trước: xoay vòng idle → walk → attack, front ↔ back. */
    _anim() {
      const states = ['idle', 'walk', 'attack'];
      const tick = (now) => {
        if (this.root && this.root.style.display !== 'none') {
          for (const cv of this.listEl.querySelectorAll('canvas[data-model]')) {
            const id = cv.dataset.model;
            const t = now / 1000;
            const state = states[Math.floor(t / 2) % 3];
            const view = Math.floor(t / 6) % 2 ? 'back' : 'front';
            const info = T.AssetRegistry.getAnimInfo(id, view, state);
            const n = (info && info.frameCount) || 1;
            const frame = Math.floor(t * ((info && info.fps) || 8)) % n;
            const g = cv.getContext('2d');
            g.imageSmoothingEnabled = false;
            g.clearRect(0, 0, cv.width, cv.height);
            const img = T.AssetRegistry.getFrame(id, view, state, frame);
            const [w, h] = T.AssetRegistry.getSize(id);
            const k = Math.max(1, Math.floor(Math.min(cv.width / w, cv.height / h)));
            if (img) g.drawImage(img, (cv.width - w * k) / 2, (cv.height - h * k) / 2, w * k, h * k);
            g.fillStyle = '#fff';
            g.font = '9px monospace';
            g.fillText(`${state}/${view}`, 2, cv.height - 3);
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
  };

  T.DevAssetLoader = DevAssetLoader;
})();
