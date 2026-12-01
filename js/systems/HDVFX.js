/**
 * HDVFX.js — Bước 8.5: 28 HD Anime Pure VFX (assets/packs/tensura_hd_vfx/vfx_master_manifest.json)
 * ------------------------------------------------------------------------------------------------
 * Mỗi hiệu ứng là 1 spritesheet WebP RGBA lưới 2D (sheet_cols × sheet_rows). Frame f:
 *     col = f % sheet_cols · row = floor(f / sheet_cols) · sx = col * frame_width · sy = row * frame_height
 *
 * Vẽ đè lên pixel art:
 *   ctx.save() → imageSmoothingEnabled = true (CHỈ khi vẽ HD VFX) → globalCompositeOperation = blend_mode
 *   → translate(x, y) → directional: xoay theo aimAngle (hướng trái: lật ngang + xoay để ảnh không bị lộn ngược)
 *   → drawImage tại (-anchor_x * w, -anchor_y * h) → ctx.restore() (pixel art trở lại imageSmoothing = false)
 *
 * Kích thước hiển thị (px canvas 960×540, nhân vật 32×32 ×3 = 96px):
 *   slash_* : 104–128px  (lớp 'top')
 *   ult_*   : 220–280px  (lớp 'ult' = L3 trên cùng) + rung camera 4px & hit-stop 40ms lúc bùng nổ
 *
 * Nạp mượt 60fps:
 *   - Ảnh được giải mã bất đồng bộ (img.decode) rồi thu nhỏ đúng cỡ hiển thị bằng createImageBitmap
 *     (resize chất lượng cao, ngoài luồng vẽ) → bitmap sẵn sàng, không giải mã lại khi tung chiêu.
 *   - SceneManager chờ scene.preloadVfx(params) cùng lúc nạp model (màn chờ chuyển cảnh): VFX của Rimuru + đội
 *     + đồng minh + Boss của ải sẵn sàng TRƯỚC khi vào; sau đó nạp nền các vệt chém còn lại (needFor / preloadIds).
 *   - warm(ctx): vẽ thử 1px gần như trong suốt để GPU tải texture trước lần tung chiêu đầu tiên.
 *   - Chưa sẵn sàng → bỏ qua HD (hiệu ứng thủ tục cũ vẫn chạy), tuyệt đối không chặn khung hình.
 */
(function () {
  'use strict';
  const T = window.Tensura;

  // Tỉ lệ thu nhỏ sheet (khung 256 → 128px · 512 → 288px) — gần đúng cỡ hiển thị, frame vẫn nguyên số nguyên px
  const DOWNSCALE = { slash: 0.5, ult: 0.5625 };
  const SIZE = { slash: 116, slashBig: 128, slashSmall: 104, ult: 250, ultBig: 276, ultSmall: 220 };
  const MAX_ULT_RESIDENT = 10; // giữ tối đa 10 sheet Ultimate trong bộ nhớ (LRU, ~7MB/sheet)
  const BURST_AT = 0.34; // khoảnh khắc bùng nổ (tỉ lệ thời lượng)

  // Nhánh Thức Tỉnh → tông vệt chém của Rimuru (ghi đè được bằng "hdSlash" trong data/classes.json)
  const AWAKEN_SLASH = {
    black_flame_swordsman: 'slash_benimaru',
    shadow_butterfly: 'slash_souei',
    elemental_sage: 'slash_shuna',
    true_demon_lord: 'slash_diablo',
  };

  const cache = new Map(); // id → { def, state, bmp, k, used, warm, promise }
  let pinned = new Set();
  let bgStarted = false;

  const now = () => (window.performance ? performance.now() : Date.now());

  const HDVFX = {
    SIZE,
    // Bước 20: danh sách & thông số (nhân vật, có hướng, neo) vẫn đọc từ manifest; hình vẽ do SakugaVFX đảm nhận
    ids() {
      const base = T.AssetRegistry.hdVfxIds ? T.AssetRegistry.hdVfxIds() : [];
      return T.Sakuga ? [...new Set([...base, ...T.Sakuga.extraIds])] : base;
    },
    def(id) {
      const d = T.AssetRegistry.getHdVfx && T.AssetRegistry.getHdVfx(id);
      if (d) return d;
      if (id === 'ult_rimuru_megiddo' && T.Sakuga) return { id, character: 'rimuru', character_name: 'Rimuru Tempest', type: 'ultimate', directional: false, anchor_x: 0.5, anchor_y: 0.5, blend_mode: 'lighter' };
      // Bước 27: chiêu Sakuga của Ma Vương / nhân vật mới (không có trong manifest cũ)
      if (T.Sakuga && T.Sakuga.has(id) && T.Sakuga.extraIds.includes(id)) {
        const ch = (T.Sakuga.charOfId && T.Sakuga.charOfId(id)) || id.replace(/^(slash|ult)_/, '');
        return { id, character: ch, character_name: ch, type: /^ult_/.test(id) ? 'ultimate' : 'basic_slash', directional: T.Sakuga.fromCaster(id), anchor_x: 0.5, anchor_y: 0.5, blend_mode: 'lighter' };
      }
      return null;
    },
    isUlt(id) { return /^ult_/.test(id); },
    has(id) { return !!this.def(id); },
    ready(id) { if (T.Sakuga && T.Sakuga.has(id)) return true; const e = cache.get(id); return !!(e && e.state === 'ready'); },
    stats() {
      let ready = 0, loading = 0;
      for (const e of cache.values()) { if (e.state === 'ready') ready++; else if (e.state === 'loading') loading++; }
      return { total: this.ids().length, ready, loading };
    },

    // ---------------- Ánh xạ nhân vật → VFX ----------------
    slashId(ch) { const id = `slash_${ch}`; return this.has(id) ? id : null; },
    /** ult_<ch>_<variant> nếu có, không thì Ultimate đầu tiên của nhân vật. */
    ultId(ch, variant) {
      if (!ch) return null;
      if (variant) {
        const exact = this.ids().find((id) => id === `ult_${ch}_${variant}`);
        if (exact) return exact;
      }
      return this.ids().find((id) => id.startsWith(`ult_${ch}_`)) || null;
    },
    /** Đòn thường của Rimuru: vũ khí ("hdSlash") → nhánh Thức Tỉnh → slash_rimuru. */
    playerSlashId() {
      const G = T.GameState;
      const w = G.data.player.form === 'human' && G.weaponBase ? G.weaponBase() : null;
      if (w && w.hdSlash && this.has(w.hdSlash)) return w.hdSlash;
      const aw = T.Prestige && T.Prestige.awakeningDef && T.Prestige.awakeningDef();
      const awId = T.Prestige && T.Prestige.state && T.Prestige.state().awakening;
      const pick = (aw && aw.hdSlash) || AWAKEN_SLASH[awId];
      if (pick && this.has(pick)) return pick;
      return this.slashId('rimuru');
    },
    /** Nhân vật VFX của một Actor (đồng hành / đồng minh / Boss) — null nếu không có bộ VFX riêng. */
    charOf(a) {
      if (!a) return null;
      if (a.kind === 'player') return 'rimuru';
      if (a.kind === 'monster') {
        const m = a.mdef || (T.DataTables.monster && T.DataTables.monster(a.refId)) || {};
        return m.vfxChar || null;
      }
      const id = a.refId;
      if (!id) return null;
      const c = T.DataTables.character(id) || {};
      const ch = c.vfxChar || id;
      return this.slashId(ch) || this.ultId(ch) ? ch : null;
    },

    // ---------------- Nạp & bộ nhớ ----------------
    load(id) {
      const d = this.def(id);
      if (!d) return Promise.resolve(null);
      if (T.Sakuga && T.Sakuga.has(id)) return Promise.resolve(true); // Bước 20: vẽ trực tiếp — không tải spritesheet
      let e = cache.get(id);
      if (e) { e.used = now(); return e.promise; }
      e = { id, def: d, state: 'loading', bmp: null, k: 1, used: now(), warm: false };
      cache.set(id, e);
      const f = this.isUlt(id) ? DOWNSCALE.ult : DOWNSCALE.slash;
      const finish = (bmp) => {
        if (!bmp) { e.state = 'error'; console.warn('[HDVFX] không nạp được', d.url); return null; }
        if (e.state === 'evicted') { if (bmp.close) bmp.close(); return null; }
        e.bmp = bmp;
        e.k = bmp.width / (d.frame_width * d.sheet_cols); // px bitmap / px gốc
        e.state = 'ready';
        this._evict();
        return e;
      };
      const opts = (w, h) => ({ resizeWidth: Math.round(w * f), resizeHeight: Math.round(h * f), resizeQuality: 'high', premultiplyAlpha: 'premultiply' });
      // Đường nhanh (http/https): fetch → Blob → createImageBitmap — giải mã + thu nhỏ hoàn toàn NGOÀI luồng vẽ.
      const viaBlob = () => {
        if (!window.fetch || !window.createImageBitmap || location.protocol === 'file:') return Promise.reject();
        const W = d.frame_width * d.sheet_cols, H = d.frame_height * d.sheet_rows;
        return fetch(d.url).then((r) => (r.ok ? r.blob() : Promise.reject())).then((blob) => createImageBitmap(blob, opts(W, H)));
      };
      // Dự phòng (file://): <img> + decode() bất đồng bộ → createImageBitmap(img) thu nhỏ.
      const viaImg = () => new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onerror = () => resolve(null);
        img.onload = () => {
          const decoded = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
          decoded.then(() => {
            if (!window.createImageBitmap) return resolve(img);
            createImageBitmap(img, opts(img.naturalWidth, img.naturalHeight)).then(resolve).catch(() => resolve(img));
          });
        };
        img.src = d.url;
      });
      e.promise = viaBlob().catch(viaImg).then(finish);
      return e.promise;
    },
    /** Giữ tối đa MAX_ULT_RESIDENT sheet Ultimate — bỏ cái lâu không dùng nhất (trừ cái đang ghim cho ải). */
    _evict() {
      const ults = [...cache.values()].filter((e) => e.state === 'ready' && this.isUlt(e.id) && !pinned.has(e.id));
      const over = [...cache.values()].filter((e) => e.state === 'ready' && this.isUlt(e.id)).length - MAX_ULT_RESIDENT;
      if (over <= 0) return;
      ults.sort((a, b) => a.used - b.used);
      for (const e of ults.slice(0, over)) {
        if (e.bmp && e.bmp.close) e.bmp.close();
        cache.delete(e.id);
      }
    },
    /** Nạp tuần tự (2 luồng) để không giành băng thông/CPU với khung hình. */
    preload(ids) {
      const list = [...new Set(ids.filter((id) => id && this.has(id)))];
      let i = 0;
      const worker = () => (i < list.length ? this.load(list[i++]).then(worker) : Promise.resolve());
      return Promise.all([worker(), worker()]);
    },
    /**
     * Danh sách VFX cần cho 1 cảnh: Rimuru (vệt chém + Ultimate) + đội + đồng minh + Boss/quái có "vfxChar".
     * stage: định nghĩa ải (monsters, boss, waves, allies) · extra: mảng nhân vật/monster id bổ sung.
     */
    needFor(stage, extra = []) {
      const need = [this.playerSlashId(), this.ultId('rimuru', 'beelzebuth'), this.ultId('rimuru', 'megiddo')];
      const chars = new Set();
      for (const id of (T.GameState.data.party || [])) chars.add(this.charOf({ kind: 'companion', refId: id }));
      const mons = [...extra];
      if (stage) {
        mons.push(...(stage.monsters || []), stage.boss);
        for (const w of stage.waves || []) for (const k of Object.keys(w)) mons.push(k === 'boss' ? w.boss : k);
        for (const al of stage.allies || []) chars.add(this.charOf({ kind: 'ally', refId: al.character }));
      }
      for (const mid of mons) {
        const m = mid && T.DataTables.monster(mid);
        if (m && m.vfxChar) chars.add(m.vfxChar);
        else if (mid && !m) chars.add(this.charOf({ kind: 'companion', refId: mid }));
      }
      chars.delete(null);
      for (const ch of chars) need.push(this.slashId(ch), this.ultId(ch));
      return [...new Set(need.filter(Boolean))];
    },
    /** Nạp (và ghim khỏi LRU) đúng danh sách cần, rồi nạp nền các vệt chém còn lại. */
    preloadIds(ids) {
      pinned = new Set(ids);
      const p = this.preload(ids);
      p.then(() => this.preloadBackground());
      return p;
    },
    /** Nạp nền các vệt chém còn lại (nhẹ, ~0.8MB/sheet) khi trình duyệt rảnh. */
    preloadBackground() {
      if (T.Sakuga) return; // Bước 20: không còn spritesheet để nạp nền
      if (bgStarted) return;
      bgStarted = true;
      const rest = this.ids().filter((id) => !this.isUlt(id) && !cache.has(id));
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 120));
      const step = () => {
        const id = rest.shift();
        if (!id) return;
        idle(() => this.load(id).then(step));
      };
      step();
    },

    /** Vẽ thử 1px gần trong suốt cho sheet mới sẵn sàng → GPU tải texture trước (tối đa 2 sheet/khung). */
    warm(ctx) {
      if (T.Sakuga) return;
      let n = 0;
      for (const e of cache.values()) {
        if (e.state !== 'ready' || e.warm) continue;
        e.warm = true;
        ctx.save();
        ctx.globalAlpha = 0.004;
        ctx.drawImage(e.bmp, 0, 0, 2, 2, 0, 0, 1, 1);
        ctx.restore();
        if (++n >= 2) break;
      }
    },

    // ---------------- Phát ----------------
    /**
     * Phát 1 HD VFX vào hệ T.VFX của cảnh.
     *   o: { x, y, ang, size, follow, followOffY, mirror, flipX, combat, burst(false để tắt), alpha }
     * Trả về instance, hoặc null nếu sheet chưa sẵn sàng (sẽ được nạp nền cho lần sau).
     */
    spawn(vfx, id, o = {}) {
      if (!vfx || !id) return null;
      if (T.Sakuga && T.Sakuga.has(id)) return this._spawnSakuga(vfx, id, o);
      const e = cache.get(id);
      if (!e || e.state !== 'ready') { this.load(id); return null; }
      e.used = now();
      const d = e.def;
      const ult = this.isUlt(id);
      const dur = (d.frame_count || 1) / (d.fps || 24);
      const inst = vfx.spawn('hd_vfx', {
        ...o, hd: id, dur, layer: ult ? 'ult' : 'top',
        size: o.size || (ult ? SIZE.ult : SIZE.slash),
      });
      // Bước 19: chế độ 3D — chớp PointLight 0.4s đúng màu kỹ năng hắt lên đất & vách
      if (inst && T.R3D && T.R3D.on() && o.x !== undefined) T.R3D.flash(o.x, o.y, this.lightColor(id), ult ? 0.6 : 0.4, ult ? 3.2 : 1.6);
      if (inst && ult && o.combat && o.burst !== false) {
        const cb = o.combat;
        inst.burstAt = dur * BURST_AT;
        inst.onBurst = () => { cb.shake(4, 0.18); cb.hitstop = Math.max(cb.hitstop || 0, 0.04); };
      }
      return inst;
    },
    /**
     * Bước 20: HD Anime Sakuga — instance vẽ trực tiếp. Ultimate: 0.25s tụ lực (Vòng Ma Trận) → bùng nổ:
     * Impact Frame 35ms (vẽ trong SakugaVFX) + hit-stop 40ms + rung camera + chớp sáng 3D đúng màu.
     * Giới hạn 4 Ultimate cùng lúc (cái cũ nhất kết thúc sớm) để giữ 60fps trên điện thoại.
     */
    _spawnSakuga(vfx, id, o) {
      const ult = this.isUlt(id);
      const dur = T.Sakuga.dur(id);
      if (ult) {
        const live = vfx.list.filter((v) => v.hd && this.isUlt(v.hd) && v.t < v.dur);
        if (live.length >= 4) live[0].t = live[0].dur; // nhường chỗ
      }
      const inst = vfx.spawn('hd_vfx', { ...o, hd: id, dur, layer: ult ? 'ult' : 'top', size: o.size || (ult ? SIZE.ult : SIZE.slash) });
      if (!inst) return null;
      const R = T.R3D && T.R3D.on() ? T.R3D : null;
      if (!ult) { if (R && o.x !== undefined) R.flash(o.x, o.y, this.lightColor(id), 0.3, 1.2); return inst; }
      inst.burstAt = T.Sakuga.burstAt(id);
      // Bước 23 — Thao Ty Yêu Phược Trận (Souei): giăng tơ TOÀN PHÒNG → khoá cứng mọi địch trong phòng 0.55s → cắt đồng loạt
      if (/souei_steel_thread/.test(id) && o.st) {
        const st = o.st, C = T.Sakuga.CHARGE;
        const p = st.player, room = st.map && p ? st.map.roomAtTile(Math.floor(p.x / 16), Math.floor(p.y / 16)) : null;
        const inRoom = (a) => room ? a.x >= room.x0 * 16 && a.x <= (room.x1 + 1) * 16 && a.y >= room.y0 * 16 && a.y <= (room.y1 + 1) * 16 : Math.hypot(a.x - inst.x, a.y - inst.y) < 220;
        let cut = false;
        inst.onTick = () => {
          const tt = inst.t - C;
          if (tt < 0.3 || !st.actors) return;
          const mons = st.actors.filter((a) => a.kind === 'monster' && !a.dead && !a.hidden && inRoom(a));
          if (tt < 0.9) for (const a of mons) { a.status = a.status || {}; a.status.stun = Math.max(a.status.stun || 0, 0.2); } // khoá cứng
          else if (!cut && st.combat) {
            cut = true;
            const dmg = Math.round(T.GameState.getStats().atk * 2.4);
            for (const a of mons) st.combat.damageMonster(a, dmg, { crit: true, big: true, knock: 40, from: { x: a.x, y: a.y - 20 } });
            st.combat.shake(4, 0.2);
            if (T.R3D && T.R3D.on()) T.R3D.flash(p.x, p.y, 0xe0f2fe, 0.4, 3);
          }
        };
      }
      // Beelzebuth: kéo quái trong vùng vào tâm quả cầu (nhịp bủa vây + siết, 0.15–0.95s)
      if (/beelzebuth/.test(id) && o.st) {
        const st = o.st, cx = inst.x, cy = inst.y + 10, Rw = (inst.size || 250) / T.Config.WORLD_SCALE * 0.42;
        inst.onTick = (dt) => {
          if (inst.t < 0.15 || inst.t > 0.95 || !st.actors) return;
          for (const a of st.actors) {
            if (a.kind !== 'monster' || a.dead || a.hidden) continue;
            const dx = cx - a.x, dy = cy - a.y, d = Math.hypot(dx, dy);
            if (d < 4 || d > Rw * 1.6) continue;
            const sp = Math.min(d, (a.boss ? 30 : 120) * dt);
            a.moveBy((dx / d) * sp, (dy / d) * sp, st.map);
          }
        };
      }
      const cb = o.combat;
      inst.onBurst = () => {
        if (cb && o.burst !== false) { cb.shake(5, 0.22); cb.hitstop = Math.max(cb.hitstop || 0, 0.04); }
        if (R && inst.x !== undefined) R.flash(inst.x, inst.y, this.lightColor(id), 0.7, 3.4);
      };
      return inst;
    },
    /** Bước 19: màu chớp sáng 3D theo kỹ năng. */
    lightColor(id) {
      const s = String(id);
      if (/beelzebuth|gluttony|chaos_eater|end_of_world/.test(s)) return 0x9b5cff; // xanh–tím
      if (/hell_flare|flare|benimaru|shizue|black_flame/.test(s)) return 0xff5a1f; // đỏ–cam Hắc Viêm
      if (/drago_nova|milim/.test(s)) return 0xff8ad8; // hồng–vàng
      if (/storm|veldora|ranga|vortex|gabiru/.test(s)) return 0x67e8f9;
      if (/shion|chaotic/.test(s)) return 0xc084fc;
      if (/souei|steel_thread|shadow|gobta/.test(s)) return 0x60a5fa;
      if (/shuna|disintegration/.test(s)) return 0xfde68a;
      return 0x7dd3fc;
    },
    /** Vệt chém của actor (đồng hành / Boss) hướng tới (tx, ty). */
    slashFrom(st, a, tx, ty, o = {}) {
      const ch = this.charOf(a);
      const id = o.id || (ch && this.slashId(ch));
      if (!id || !st || !st.vfx) return null;
      const d = this.def(id);
      const ang = Math.atan2(ty - (a.y - 8), tx - a.x);
      const off = d && d.anchor_x < 0.3 ? 3 : 12; // neo ở tay (đâm giáo) hay tâm vệt chém
      if (T.Audio && o.sound !== false) { T.Audio.sfx('attack_slash', { vol: 0.5 }); T.Voice.attack((d && d.character) || ch); } // Bước 9
      return this.spawn(st.vfx, id, { x: a.x + Math.cos(ang) * off, y: a.y - 8 + Math.sin(ang) * off * 0.7, ang, size: o.size || SIZE.slash, mirror: o.mirror });
    },
    /**
     * Đại chiêu của nhân vật ch: hướng (directional) → neo ở tay caster, xoay về mục tiêu;
     * không hướng → đặt tại o.pos hoặc (tx, ty) (tâm vụ nổ / chân cột lửa).
     */
    ultAt(st, ch, caster, tx, ty, o = {}) {
      const id = o.id || this.ultId(ch, o.variant);
      if (!id || !st || !st.vfx) return null;
      const d = this.def(id);
      // Bước 9: tụ lực + bùng nổ, và giọng hô Ultimate (ưu tiên 100%, hạ nhạc nền 40% trong 1.5s)
      if (T.Audio && o.sound !== false) T.Audio.sfx('ultimate_cast', { gap: 0.25 });
      if (T.Voice && o.voice !== false) T.Voice.ult(d.character || ch, o.variant);
      // Bước 21: Sakuga — chiêu xuất phát từ CHÍNH người tung (src = caster); thân chiêu nổ tại mục tiêu,
      // riêng chùm tia (Drago Nova) đặt ở caster và bắn về mục tiêu.
      if (T.Sakuga && T.Sakuga.has(id)) {
        const cy = caster.y - 10, ang = Math.atan2(ty - cy, tx - caster.x);
        const at = T.Sakuga.fromCaster(id) ? { x: caster.x + Math.cos(ang) * 8, y: cy + Math.sin(ang) * 5 } : (o.pos || { x: tx, y: ty });
        return this.spawn(st.vfx, id, { x: at.x, y: at.y, ang, size: o.size, combat: st.combat, burst: o.burst, src: caster, st });
      }
      if (d.directional) {
        const cx = caster.x, cy = caster.y - 10;
        const ang = Math.atan2(ty - cy, tx - cx);
        return this.spawn(st.vfx, id, { x: cx + Math.cos(ang) * 6, y: cy + Math.sin(ang) * 4, ang, size: o.size, combat: st.combat, burst: o.burst });
      }
      // neo đáy (cột lửa / cột thánh): đặt ở mặt đất của điểm đích
      const at = o.pos || { x: tx, y: ty };
      const groundY = d.anchor_y > 0.7 ? at.y + 6 : at.y;
      return this.spawn(st.vfx, id, { x: at.x, y: groundY, size: o.size, combat: st.combat, burst: o.burst, flipX: tx < caster.x });
    },

    /** Vẽ 1 instance (gọi từ VFX.draw). p = toạ độ màn hình. */
    draw(ctx, v, p) {
      if (T.Sakuga && T.Sakuga.has(v.hd)) { T.Sakuga.draw(ctx, v, p); return; } // Bước 20
      const e = cache.get(v.hd);
      if (!e || e.state !== 'ready') return;
      const d = e.def;
      const fc = d.frame_count || 1;
      const f = Math.min(fc - 1, Math.floor(v.t * (d.fps || 24)));
      const col = f % d.sheet_cols, row = Math.floor(f / d.sheet_cols);
      const k = e.k;
      const fw = d.frame_width * k, fh = d.frame_height * k;
      const sx = col * fw, sy = row * fh;
      const scale = v.size / Math.max(d.frame_width, d.frame_height); // px canvas / px gốc
      const dw = d.frame_width * scale, dh = d.frame_height * scale;
      ctx.save();
      ctx.imageSmoothingEnabled = true; // CHỈ cho HD VFX — restore() trả lại false cho pixel art
      ctx.imageSmoothingQuality = 'high';
      ctx.globalCompositeOperation = d.blend_mode || 'source-over';
      if (v.alpha !== undefined) ctx.globalAlpha = v.alpha;
      ctx.translate(p.x, p.y);
      if (d.directional) {
        const ang = v.ang || 0;
        if (Math.cos(ang) < -0.001) { ctx.scale(-1, 1); ctx.rotate(Math.PI - ang); } // hướng trái: lật ngang, không lộn ngược
        else ctx.rotate(ang);
        if (v.mirror) ctx.scale(1, -1);
      } else if (v.flipX) ctx.scale(-1, 1);
      // co 0.5px mỗi mép để không lem sang frame bên cạnh khi làm mượt
      ctx.drawImage(e.bmp, sx + 0.5, sy + 0.5, fw - 1, fh - 1, -d.anchor_x * dw, -d.anchor_y * dh, dw, dh);
      ctx.restore();
    },
  };

  // Hiệu ứng "hd_vfx" trong hệ VFX có tên (spawn → update → draw theo lớp riêng của instance)
  if (T.VFX) {
    T.VFX.DEFS.hd_vfx = {
      layer: 'top', dur: 0.5,
      draw(ctx, o, k, S, p) { HDVFX.draw(ctx, o, p); },
    };
  }

  T.HDVFX = HDVFX;
})();
