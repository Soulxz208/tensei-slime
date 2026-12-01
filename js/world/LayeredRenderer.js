/**
 * LayeredRenderer.js — Render 4 lớp chuẩn dự án
 * ----------------------------------------------
 *   L0  Nền: cache đất/đá/cỏ + nước gợn sóng động + bóng đổ 2.5D (đã bake)
 *   L1  Tường 2.5D (cache) · cửa chặn phòng · vật thể thấp (thùng, chum, rương,
 *       đá ma thạch, hoa...) · vật phẩm rơi
 *   L2  Nhân vật / quái / đồng hành + vật thể CAO (cây, nhũ đá, công trình —
 *       def.ysort) → sắp xếp Y-sort theo chân
 *   L3  VFX (vệt chém, mảnh vụn, chữ nổi) · bóng tối + nguồn sáng · chấm dẫn
 *       đường · biển nổi
 *
 * render(ctx, scene) — scene cần có: map (GridMap), camera, actors[], effects,
 *   và tuỳ chọn: lights(), guidePath[], signs[], ambientDark, time
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const TILE = Config.TILE;

  const TALL = new Set(['village_tree', 'cave_prop_stalagmite']);

  let darkCanvas = null;

  const LayeredRenderer = {
    /** Vẽ 1 phần canvas cache (1x) ra màn hình theo camera, pixel-perfect. */
    drawCache(ctx, cache, cam) {
      if (!cache) return;
      const S = Config.WORLD_SCALE;
      const sx = Math.floor(cam.x), sy = Math.floor(cam.y);
      const offX = Math.round((cam.x - sx) * S), offY = Math.round((cam.y - sy) * S);
      let vw = Math.ceil(Config.VIEW_W / S) + 1, vh = Math.ceil(Config.VIEW_H / S) + 1;
      let dx = -offX, dy = -offY, cx = sx, cy = sy;
      if (cx < 0) { dx += -cx * S; vw += cx; cx = 0; }
      if (cy < 0) { dy += -cy * S; vh += cy; cy = 0; }
      vw = Math.min(vw, cache.width - cx);
      vh = Math.min(vh, cache.height - cy);
      if (vw <= 0 || vh <= 0) return;
      ctx.drawImage(cache, cx, cy, vw, vh, dx, dy, vw * S, vh * S);
    },

    isTall(prop) {
      const k = prop.def && prop.def.kind;
      return k === 'building' || TALL.has(prop.sprite) || (prop.def && prop.def.ysort);
    },

    drawProp(ctx, cam, prop, t) {
      const S = Config.WORLD_SCALE;
      // Bước 17: cây Làng = cây tán tròn hue-shifting (3 dáng, chọn theo vị trí)
      const img = prop.sprite === 'village_tree' && T.SunnyArt ? T.SunnyArt.tree((prop.tx * 7 + prop.ty * 3) % 3) : T.TileArt.get(prop.sprite);
      const w = img.width, h = img.height;
      const p = cam.toScreen(prop.x, prop.y);
      const x = Math.round(p.x - (w / 2) * S), y = Math.round(p.y - h * S);
      if (x > Config.VIEW_W || y > Config.VIEW_H || x + w * S < 0 || y + h * S < 0) return;
      if (prop.def && prop.def.flat) {
        // Bùa ấn phát sáng nhấp nháy
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2);
      }
      ctx.drawImage(img, x, y, w * S, h * S);
      ctx.globalAlpha = 1;
      if (prop.flash > 0) {
        ctx.globalAlpha = prop.flash * 0.7;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(img, x, y, w * S, h * S);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
      if (prop.locked) {
        ctx.font = 'bold 26px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔒', Math.round(p.x), Math.round(y + 26));
        ctx.textAlign = 'left';
      }
    },

    drawDoors(ctx, cam, map, t) {
      const S = Config.WORLD_SCALE;
      for (const d of map.doors) {
        d.anim = T.Utils.clamp(d.anim + (d.closed ? 0.12 : -0.12), 0, 1);
        if (d.anim <= 0) continue;
        for (const [tx, ty] of d.tiles) {
          const p = cam.toScreen(tx * TILE, ty * TILE);
          const h = Math.round(TILE * S * d.anim);
          const x = Math.round(p.x), y = Math.round(p.y + TILE * S - h);
          ctx.fillStyle = '#2a1830';
          ctx.fillRect(x, y, TILE * S, h);
          // Song chắn ma pháp
          ctx.fillStyle = `rgba(200,120,255,${0.55 + 0.25 * Math.sin(t * 6 + tx)})`;
          for (let k = 2; k < TILE; k += 4) ctx.fillRect(x + k * S, y, S * 2, h);
          ctx.fillStyle = '#e0b8ff';
          ctx.fillRect(x, y, TILE * S, S);
        }
      }
    },

    drawWater(ctx, cam, map, t) {
      const S = Config.WORLD_SCALE;
      const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
      const x1 = Math.min(map.w - 1, Math.ceil((cam.x + Config.VIEW_W / S) / TILE));
      const y1 = Math.min(map.h - 1, Math.ceil((cam.y + Config.VIEW_H / S) / TILE));
      ctx.fillStyle = 'rgba(170,220,255,0.55)';
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (map.getCell(tx, ty) !== 2) continue;
        const p = cam.toScreen(tx * TILE, ty * TILE);
        const ph = t * 2 + tx * 0.7 + ty * 1.3;
        const wx = Math.round(((Math.sin(ph) + 1) / 2) * 10);
        const wy = Math.round(((ty * 5 + Math.floor(t * 2)) % 12) + 2);
        ctx.fillRect(Math.round(p.x + wx * S), Math.round(p.y + wy * S), 4 * S, S);
      }
    },

    render(ctx, sc) {
      // Bước 19: chế độ 3D HD-2D — thế giới vẽ bằng WebGL (src/renderer3d.js), lớp 2D chỉ còn overlay
      if (T.R3D && T.R3D.on() && T.R3D.renderScene(ctx, sc, this)) return;
      if (sc.camera && sc.camera._r3d) { delete sc.camera.toScreen; delete sc.camera._r3d; } // về 2D: bỏ phép chiếu 3D
      const cam = sc.camera;
      const map = sc.map;
      const t = sc.time || performance.now() / 1000;
      ctx.fillStyle = map.voidColor || '#000';
      ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);

      // ---------- L0 ----------
      this.drawCache(ctx, map.groundCache, cam);
      if (map.groundStyle && T.GroundArt) T.GroundArt.drawDynamic(ctx, cam, map, t); // sóng nước, bọt khí, than hồng, hạt Ma Tố
      else this.drawWater(ctx, cam, map, t);
      const B = T.TownBuildings;
      for (const b of sc.buildings || []) B.drawShadow(ctx, cam, b); // L0_shadow

      // ---------- L1 ----------
      this.drawCache(ctx, map.wallCache, cam);
      this.drawDoors(ctx, cam, map, t);
      for (const b of sc.buildings || []) B.drawBase(ctx, cam, b); // L1_base_wall (cùng lớp va chạm)
      const low = [], tall = [];
      for (const p of map.props) (this.isTall(p) ? tall : low).push(p);
      low.sort((a, b) => (a.def.flat ? -1 : 0) - (b.def.flat ? -1 : 0) || a.y - b.y);
      for (const p of low) this.drawProp(ctx, cam, p, t);
      if (sc.effects) sc.effects.drawPickups(ctx, cam);
      if (sc.drawGround) sc.drawGround(ctx, cam); // vệt bụi, vùng cảnh báo đỏ, vòng Thôn Phệ

      // ---------- L2 (Y-sort theo chân) ----------
      const vfx = [];
      const items = [];
      for (const a of sc.actors) if (!a.hidden) items.push({ y: a.y, a });
      for (const p of tall) items.push({ y: p.y, p });
      // L2_roof_overlay Y-sort theo roof_split_y: chân nhân vật phía trên → vẽ trước (mái che); phía dưới → vẽ sau
      for (const b of sc.buildings || []) items.push({ y: b.sortY, b });
      items.sort((m, n) => m.y - n.y);
      for (const it of items) {
        if (it.b) { B.drawRoof(ctx, cam, it.b); B.drawLockedTint(ctx, cam, it.b); continue; }
        if (it.a) it.a.draw(ctx, cam, vfx);
        else this.drawProp(ctx, cam, it.p, t);
      }

      if (T.MagicSense) T.MagicSense.render(ctx, sc); // Bước 18: chạm màn hình → tối nhẹ, model vẫn sáng

      // ---------- L3 ----------
      for (const b of sc.buildings || []) B.drawGlow(ctx, cam, b, t); // L3_glow_fx
      for (const v of vfx) v.draw(ctx);
      if (sc.effects) sc.effects.drawParticles(ctx, cam);
      if (map.groundStyle && T.GroundArt && T.GroundArt.drawAmbient) T.GroundArt.drawAmbient(ctx, map, t); // Bước 17: hạt nắng, lá bay
      if (sc.guidePath) this.drawGuide(ctx, cam, sc.guidePath, t, sc.guideBoost || 0);
      this.drawLights(ctx, cam, sc, t);
      if (sc.drawTop) sc.drawTop(ctx, cam); // VFX phát sáng nằm trên lớp bóng tối
      for (const s of sc.signs || []) this.drawSign(ctx, cam, s, t);
    },

    /**
     * fx_waypoint_dot — chuỗi chấm sáng dẫn đường từ Rimuru tới cửa mở / cổng.
     * Một "sóng sáng" chạy dọc chuỗi về phía đích; boost > 0 ngay sau khi dọn phòng
     * (chấm to, sáng hơn, hiện dài hơn).
     */
    drawGuide(ctx, cam, path, t, boost = 0) {
      const S = Config.WORLD_SCALE;
      const maxN = boost > 0 ? 70 : 44;
      ctx.save();
      for (let i = 2; i < path.length && i < maxN; i += 2) {
        const [tx, ty] = path[i];
        const p = cam.toScreen((tx + 0.5) * TILE, (ty + 0.5) * TILE);
        const wave = (Math.sin(t * 6 - i * 0.45) + 1) / 2;
        const fade = Math.min(1, (maxN - i) / 10);
        const r = Math.round(S * (1.3 + wave * 0.9 + boost * 0.6));
        const x = Math.round(p.x), y = Math.round(p.y);
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(40,24,0,0.5)';
        ctx.fillRect(x - r - S, y - r - S, r * 2 + S * 2, r * 2 + S * 2);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,214,90,${0.25 * wave + 0.1 * boost})`;
        ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(255,${230 + Math.round(wave * 25)},${120 + Math.round(wave * 100)},${0.6 + wave * 0.4})`;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
    },

    /** Bóng tối môi trường + đục lỗ sáng (destination-out) + quầng màu (lighter). */
    drawLights(ctx, cam, sc, t) {
      const amb = sc.ambientDark || 0;
      const lights = sc.lights ? sc.lights() : [];
      if (amb > 0) {
        if (!darkCanvas || darkCanvas.width !== Config.VIEW_W) {
          darkCanvas = document.createElement('canvas');
          darkCanvas.width = Config.VIEW_W;
          darkCanvas.height = Config.VIEW_H;
        }
        const g = darkCanvas.getContext('2d');
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, Config.VIEW_W, Config.VIEW_H);
        g.fillStyle = `rgba(2,3,14,${amb})`;
        g.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
        g.globalCompositeOperation = 'destination-out';
        for (const L of lights) {
          const p = cam.toScreen(L.x, L.y);
          const r = L.radius * (1 + (L.flicker ? 0.04 * Math.sin(t * 9 + L.x) : 0));
          if (p.x < -r || p.y < -r || p.x > Config.VIEW_W + r || p.y > Config.VIEW_H + r) continue;
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          gr.addColorStop(0, 'rgba(0,0,0,1)');
          gr.addColorStop(0.55, 'rgba(0,0,0,0.75)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr;
          g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
        ctx.drawImage(darkCanvas, 0, 0);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const L of lights) {
        if (!L.color) continue;
        const p = cam.toScreen(L.x, L.y);
        const r = L.radius * 0.6;
        if (p.x < -r || p.y < -r || p.x > Config.VIEW_W + r || p.y > Config.VIEW_H + r) continue;
        const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, `rgba(${L.color},${L.intensity || 0.22})`);
        gr.addColorStop(1, `rgba(${L.color},0)`);
        ctx.fillStyle = gr;
        ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
    },

    /** Biển nổi (vd "Tầng Tiếp Theo") lơ lửng. */
    drawSign(ctx, cam, s, t) {
      const p = cam.toScreen(s.x, s.y);
      const bob = Math.sin(t * 2.5) * 4;
      ctx.save();
      ctx.font = 'bold 16px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Bước 13: không emoji — biển khoá vẽ icon ổ khoá vector
      const txt = T.HudIcons ? T.HudIcons.strip(s.text) : s.text;
      const lockW = s.locked ? 20 : 0;
      const w = ctx.measureText(txt).width + 26 + lockW;
      const x = Math.round(p.x - w / 2), y = Math.round(p.y + bob - 14);
      ctx.fillStyle = s.locked ? 'rgba(60,20,40,0.85)' : 'rgba(10,40,60,0.85)';
      ctx.fillRect(x, y, w, 28);
      ctx.strokeStyle = s.locked ? '#ff8aa0' : '#9fe8ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, 26);
      if (s.locked && T.HudIcons) T.HudIcons.draw(ctx, 'lock', x + 15, y + 14, 15);
      ctx.fillStyle = '#fff';
      ctx.fillText(txt, Math.round(p.x + lockW / 2), y + 15);
      ctx.restore();
    },

    /** Mini-map phòng (góc phải trên). */
    drawMinimap(ctx, sc, x, y) {
      const map = sc.map;
      const k = 1.6;
      const w = Math.round(map.w * k), h = Math.round(map.h * k);
      ctx.fillStyle = 'rgba(6,8,20,0.7)';
      ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      for (const r of map.rooms) {
        if (!r.visited && !r.revealed) continue;
        ctx.fillStyle = r.visited ? (r.type === 'treasure' ? '#e0b040' : r.type === 'boss' ? '#e05a6a' : '#7a9ae0') : 'rgba(120,140,200,0.35)';
        ctx.fillRect(x + Math.round(r.x0 * k), y + Math.round(r.y0 * k), Math.round((r.x1 - r.x0 + 1) * k), Math.round((r.y1 - r.y0 + 1) * k));
      }
      if (sc.portal && sc.portalKnown) {
        ctx.fillStyle = '#5ad8ff';
        ctx.fillRect(x + Math.round(sc.portal.tx * k) - 2, y + Math.round(sc.portal.ty * k) - 2, 5, 5);
      }
      const pl = sc.player;
      if (pl) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + Math.round((pl.x / TILE) * k) - 2, y + Math.round((pl.y / TILE) * k) - 2, 4, 4);
      }
    },
  };

  T.LayeredRenderer = LayeredRenderer;
})();
