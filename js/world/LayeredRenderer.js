/**
 * LayeredRenderer.js — (Bước 23: 2D thế giới đã gỡ — xem src/renderer3d.js) Điều phối render + overlay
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


  const LayeredRenderer = {
    /** Vẽ 1 phần canvas cache (1x) ra màn hình theo camera, pixel-perfect. */
    /**
     * Bước 23: 100% 3D HD-2D — thế giới vẽ bằng src/renderer3d.js (Three.js); file này chỉ còn điều phối
     * + các nét vẽ overlay 2D mà lớp 3D dùng (chấm dẫn đường, biển nổi, minimap). Không còn bộ vẽ thế giới 2D.
     */
    render(ctx, sc) {
      if (T.R3D && T.R3D.on() && T.R3D.renderScene(ctx, sc, this)) return;
      // Thiết bị không có WebGL (hoặc lỗi lặp lại): báo rõ thay vì vẽ 2D
      ctx.fillStyle = '#05060c';
      ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 18px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(T.R3D && T.R3D.ok ? 'Đang dựng thế giới 3D…' : 'Tempest 3D HD-2D cần WebGL — hãy bật WebGL / cập nhật trình duyệt.', Config.VIEW_W / 2, Config.VIEW_H / 2);
      ctx.textAlign = 'left';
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
