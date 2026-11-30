/**
 * TownBuildings.js — Bước 8.3: công trình 2.5D 4 lớp của Thị Trấn Tempest
 * ----------------------------------------------------------------------
 * Nguồn: assets/packs/tempest_town/tempest_town_buildings_manifest.json (gói trong manifest bundle)
 *   buildings.<id>: { name, width_1x, height_1x, collision_box_1x:[x,y,w,h], roof_split_y_1x }
 *   Ảnh: <id>/<id>_<L0_shadow|L1_base_wall|L2_roof_overlay|L3_glow_fx>_4x.png  (Bước 12: bản HD 4x — gói
 *        tempest_chibi_buildings_25d v3, chibi trực diện khớp nhân vật 32×32; thiếu 4x thì dùng _1x)
 *   Vẽ HD: ctx.save() → imageSmoothingEnabled = true (CHỈ cho công trình) → drawImage(4x → kích thước 1x × WORLD_SCALE)
 *          → ctx.restore() trả lại imageSmoothingEnabled = false cho nhân vật / tile pixel art.
 *
 * Thứ tự vẽ (LayeredRenderer):
 *   L0_shadow        → ngay trên mặt đất (sau cache nền)
 *   L1_base_wall     → cùng lớp va chạm (trước mọi nhân vật); collision_box_1x thành hitbox chữ nhật (GridMap.colliders)
 *   L2_roof_overlay  → Y-Sort với key = y0 + roof_split_y_1x:
 *                        chân nhân vật PHÍA TRÊN đường cắt (y < key) → nhân vật vẽ TRƯỚC, mái che nhân vật
 *                        chân nhân vật PHÍA DƯỚI (y ≥ key)          → nhân vật vẽ SAU, đè trước mặt tiền
 *   L3_glow_fx       → trên cùng (sau nhân vật, cộng sáng, nhịp thở nhẹ)
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const LAYERS = ['L0_shadow', 'L1_base_wall', 'L2_roof_overlay', 'L3_glow_fx'];
  const PACK = 'tempest_town';
  const MANIFEST = 'tempest_town_buildings_manifest.json';
  const imgs = new Map(); // `${id}:${layer}` → Image
  const RES = '4x'; // Bước 12: ảnh HD

  const TownBuildings = {
    _pack() {
      const b = window.TENSURA_MANIFEST_BUNDLE;
      return (b && b.packs || []).find((p) => p.name === PACK) || null;
    },
    defs() {
      const p = this._pack();
      const m = p && p.files && p.files[MANIFEST];
      return (m && m.buildings) || {};
    },
    def(id) { return this.defs()[id] || null; },
    _img(id, layer) {
      const key = `${id}:${layer}`;
      let im = imgs.get(key);
      if (!im) {
        const p = this._pack();
        im = new Image();
        const base = `${(p && p.root) || 'assets/packs/' + PACK}/${id}/${id}_${layer}`;
        im.onerror = () => { if (!im._fallback) { im._fallback = true; im.src = `${base}_1x.png`; } }; // thiếu 4x → 1x
        im.src = `${base}_${RES}.png`;
        imgs.set(key, im);
      }
      return im.complete && im.naturalWidth ? im : null;
    },
    /** Tải trước toàn bộ ảnh 4 lớp. */
    preload() {
      const jobs = [];
      for (const id of Object.keys(this.defs())) for (const L of LAYERS) {
        this._img(id, L);
        const im = imgs.get(`${id}:${L}`);
        if (!im.complete) jobs.push(new Promise((res) => { im.addEventListener('load', res, { once: true }); setTimeout(res, 4000); }));
      }
      return Promise.all(jobs);
    },
    /**
     * Đặt 1 công trình tại góc trên-trái (x0, y0) px 1x. Trả về đối tượng vẽ + hitbox.
     */
    place(id, x0, y0) {
      const d = this.def(id);
      if (!d) return null;
      const [cx, cy, cw, ch] = d.collision_box_1x || [0, d.height_1x - 16, d.width_1x, 16];
      return {
        id, def: d, name: d.name, x0, y0, w: d.width_1x, h: d.height_1x,
        col: { x: x0 + cx, y: y0 + cy, w: cw, h: ch },
        sortY: y0 + (d.roof_split_y_1x !== undefined ? d.roof_split_y_1x : ch),
        // điểm cửa: giữa mép dưới hitbox
        door: { x: x0 + cx + cw / 2, y: y0 + cy + ch + 10 },
        locked: false,
      };
    },
    _draw(ctx, cam, b, layer, alpha = 1) {
      const im = this._img(b.id, layer);
      if (!im) return;
      const S = Config.WORLD_SCALE;
      const p = cam.toScreen(b.x0, b.y0);
      const x = Math.round(p.x), y = Math.round(p.y);
      if (x > Config.VIEW_W || y > Config.VIEW_H || x + b.w * S < 0 || y + b.h * S < 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = true; // CHỈ cho công trình HD — restore() trả lại false cho pixel art
      ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha *= alpha;
      ctx.drawImage(im, x, y, b.w * S, b.h * S);
      ctx.restore();
    },
    drawShadow(ctx, cam, b) { this._draw(ctx, cam, b, 'L0_shadow'); },
    drawBase(ctx, cam, b) {
      this._draw(ctx, cam, b, 'L1_base_wall');
    },
    drawRoof(ctx, cam, b) {
      this._draw(ctx, cam, b, 'L2_roof_overlay');
    },
    drawGlow(ctx, cam, b, t) {
      if (b.locked) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      this._draw(ctx, cam, b, 'L3_glow_fx', 0.75 + 0.25 * Math.sin(t * 2.2 + b.x0 * 0.01));
      ctx.restore();
    },
    /** Phủ tối công trình đang khoá (vẽ sau mái). */
    drawLockedTint(ctx, cam, b) {
      if (!b.locked) return;
      const S = Config.WORLD_SCALE;
      const p = cam.toScreen(b.col.x, b.y0 + 8);
      ctx.fillStyle = 'rgba(8,12,24,0.35)';
      ctx.fillRect(Math.round(p.x), Math.round(p.y), b.col.w * S, (b.col.y + b.col.h - b.y0 - 8) * S);
    },
  };

  T.TownBuildings = TownBuildings;
})();
