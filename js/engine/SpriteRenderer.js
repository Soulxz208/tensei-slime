/**
 * SpriteRenderer.js — Vẽ nhân vật/quái theo chuẩn model + gắn vũ khí động
 * ----------------------------------------------------------------------
 * drawActor(ctx, opts)
 *   opts.modelId, x, y        : toạ độ MÀN HÌNH của GÓT CHÂN = hàng pixel cuối có alpha > 20 (AssetRegistry.footInfo),
 *                               không phải đáy khung; bóng bầu dục mềm nằm đúng tại (x, y)
 *   opts.frameAnchor          : true → neo đáy khung như cũ (ảnh đại diện trong HUD)
 *   opts.scale                : 3–4 (pixel-perfect, imageSmoothing tắt)
 *   opts.fitSize              : (tuỳ chọn) phóng khung về kích thước chuẩn, vd sprite 32 làm boss 48
 *   opts.view, flipX, state, frame
 *   opts.weaponSprite         : ID vũ khí trong weapons_manifest.json
 *   opts.vfx                  : mảng để đẩy VFX vệt chém (vẽ ở lớp L3). Không có → vẽ ngay.
 *   opts.label / showLabel    : nhãn tên (Greybox luôn có nhãn)
 *   opts.flash                : 0..1 nháy trắng khi trúng đòn
 *
 * Gắn vũ khí — đúng quy ước CLAUDE_HANDOFF của Weapon Pack:
 *   1. Tay phải: attack → attack_right_hand_positions_1x[frame]; idle/walk → neutral.right
 *   2. Tâm tay = hand + (2,2); điểm neo = tâm tay + equip_offset_1x
 *   3. Đặt grip_anchor_1x của vũ khí trùng điểm neo, xoay attack_angles_deg[frame]
 *      (idle/walk = 0°, ảnh gốc vẽ chéo 45°) + vệt chém màu slash_color
 *   4. View 'back' → vẽ SAU thân; 'front' → vẽ TRƯỚC thân rồi chép ô tay 4×4 đè lên chuôi
 *   5. flipX lật cả container (thân + vũ khí) quanh trục giữa khung
 *   - dual_hand (Diablo, Milim): thêm sprite trái ở tay trái (neutral.left)
 *   - magic_orbit (Thủy Nhận của Slime): Bước 18 — KHÔNG vẽ (dạng Slime không còn vũ khí bay lơ lửng)
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const DEG = Math.PI / 180;
  const NATIVE_DIR = -45 * DEG; // ảnh vũ khí hướng lên-phải 45°
  const WEAPON_SCALE = { greatsword: 0.78, odachi: 0.76, katana: 0.7, sword: 0.7, ninjato: 0.66, staff: 0.72, hammer: 0.66, axe: 0.66, club: 0.66, spear: 0.74, dagger: 0.6, bow: 0.66, potion: 0.6 };

  function angleAt(list, frame, count) {
    if (!list || !list.length) return 0;
    if (count <= 1) return list[0];
    const t = (frame / (count - 1)) * (list.length - 1);
    const i = Math.floor(t), f = t - i;
    const a = list[Math.min(i, list.length - 1)], b = list[Math.min(i + 1, list.length - 1)];
    return a + (b - a) * f;
  }

  const SpriteRenderer = {
    /**
     * Bóng bầu dục mềm rgba(0,0,0,0.32) đặt ĐÚNG tại điểm chân (x, y), bán kính ngang = 65% bề ngang thân
     * (bodyW 1x), dẹt theo trục dọc. Viền mờ dần (radial gradient) để không có cạnh cứng.
     */
    drawShadow(ctx, x, y, bodyW, scale) {
      const rx = Math.max(4, bodyW * 0.65) * scale;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(1, 0.3);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, 'rgba(0,0,0,0.32)');
      g.addColorStop(0.62, 'rgba(0,0,0,0.26)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },

    drawActor(ctx, o) {
      const R = T.AssetRegistry;
      const view = o.view || 'front';
      const state = o.state || 'idle';
      const frame = o.frame || 0;
      const [w, h] = R.getSize(o.modelId);
      const scale = (o.scale || Config.WORLD_SCALE) * (o.fitSize ? o.fitSize / h : 1);
      const img = R.getFrame(o.modelId, view, state, frame);
      // Neo gót chân: (x, y) là điểm chạm đất = hàng pixel cuối có alpha > 20 của sprite (không phải đáy khung).
      // Greybox / o.frameAnchor (ảnh đại diện HUD) → neo theo đáy khung như cũ.
      const fi = img && !o.frameAnchor ? R.footInfo(o.modelId) : null;
      const footLine = fi ? fi.foot + 1 : h;

      if (o.shadow !== false) this.drawShadow(ctx, o.x, o.y, fi ? fi.bodyW : w * 0.5, scale);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(o.x), Math.round(o.y));
      if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
      if (o.flipX) ctx.scale(-1, 1);
      ctx.scale(scale, scale);
      const ox = -w / 2; // gốc khung sprite (góc trên-trái) = (-w/2, -footLine)
      const oy = -footLine;

      const weapon = o.weaponSprite ? R.getWeapon(o.weaponSprite) : null;
      const humanoid = R.isHumanoid(o.modelId);
      const info = weapon ? R.getAnimInfo(o.modelId, view, state) : null;
      let rightHand = null, leftHand = null, orbit = false;
      if (weapon && humanoid) {
        rightHand = R.getRightHand(o.modelId, view, state, frame);
        if (weapon.dual) leftHand = this._leftHand(o.modelId);
      } // Bước 18: dạng Slime KHÔNG còn vẽ vũ khí phép (vòng nước cong) bay lơ lửng quanh thân
      const drawW = (behind) => {
        if (!weapon || !rightHand) return;
        if (weapon.dual && leftHand) this._drawWeapon(ctx, weapon, ox, oy, leftHand, state, frame, info, behind, 'left', o.vfx);
        this._drawWeapon(ctx, weapon, ox, oy, rightHand, state, frame, info, behind, weapon.dual ? 'right' : 'main', o.vfx);
      };

      if (view === 'back' && !orbit) drawW(true);

      if (img) ctx.drawImage(img, ox, oy, w, h);
      else this._drawGreybox(ctx, o.modelId, ox, oy, w, h, view, state, frame);

      if (view !== 'back' || orbit) {
        drawW(false);
        if (!orbit && rightHand) {
          const hs = Config.HAND_SIZE;
          for (const hd of [rightHand, leftHand]) {
            if (!hd) continue;
            if (img) ctx.drawImage(img, hd[0], hd[1], hs, hs, ox + hd[0], oy + hd[1], hs, hs);
            else this._drawGreyHand(ctx, ox + hd[0], oy + hd[1]);
          }
        }
      }

      if (o.flash && img) {
        const tmp = this._flashCanvas(w, h);
        const tctx = tmp.getContext('2d');
        tctx.clearRect(0, 0, w, h);
        tctx.globalCompositeOperation = 'source-over';
        tctx.drawImage(img, 0, 0, w, h);
        tctx.globalCompositeOperation = 'source-atop';
        tctx.fillStyle = '#ffffff';
        tctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = Math.min(1, o.flash) * 0.85;
        ctx.drawImage(tmp, 0, 0, w, h, ox, oy, w, h);
      }
      ctx.restore();

      const isGrey = !img;
      if (o.showLabel || (isGrey && o.showLabel !== false)) {
        const label = o.label || (R.getPlaceholder(o.modelId) || {}).label || o.modelId;
        this.drawLabel(ctx, label, o.x, o.y - footLine * scale - 6, isGrey);
      }
    },

    _leftHand(modelId) {
      const m = T.AssetRegistry.getModel(modelId);
      return (m && m.hands && m.hands.neutral && m.hands.neutral.left) || [6, 20];
    },

    /**
     * @param which 'main' | 'left' | 'right' (dual_hand)
     */
    _drawWeapon(ctx, weapon, ox, oy, hand, state, frame, info, behind, which, vfx) {
      const hs = Config.HAND_SIZE;
      const ax = ox + hand[0] + hs / 2 + weapon.offset[0];
      const ay = oy + hand[1] + hs / 2 + weapon.offset[1];
      let deg = 0;
      // Bước 26: tỉ lệ vũ khí cân thân 32px (trước vẽ nguyên 24×24 — quá to) + tư thế nghỉ
      const fist = weapon.category === 'claws' || weapon.category === 'gauntlet';
      const ws = fist ? 0.5 : WEAPON_SCALE[weapon.category] || 0.7;
      // móng vuốt / găng: lúc đứng / đi chĩa XUỐNG ra ngoài (không che mặt); vũ khí dài: hạ nghiêng nhẹ
      const rest = fist ? 115 : 18;
      if (state === 'attack') deg = angleAt(weapon.anglesDeg, frame, info.frameCount) + (fist ? 40 : 0);
      else deg = rest + (state === 'walk' ? (frame % 2 ? 4 : -2) : 0);
      if (which === 'left') deg = -deg;
      const img = which === 'left' ? weapon.leftImg : which === 'right' ? weapon.rightImg || weapon.img : weapon.img;
      const grip = which === 'left' && weapon.left ? weapon.left.grip : which === 'right' && weapon.right ? weapon.right.grip : weapon.grip;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(deg * DEG);
      ctx.scale(ws, ws);
      if (img) {
        ctx.drawImage(img, -grip[0], -grip[1], weapon.w, weapon.h);
      } else {
        // Greybox vũ khí (ảnh chưa tải xong / lỗi): thanh chéo 45°
        ctx.rotate(NATIVE_DIR + Math.PI / 2);
        ctx.fillStyle = '#15101f';
        ctx.fillRect(-1.5, -16, 3, 18);
        ctx.fillStyle = weapon.slashColor || '#ccc';
        ctx.fillRect(-0.5, -15, 1, 12);
      }
      ctx.restore();

      // Vệt chém ở các frame vung tới (góc tăng dần)
      if (state === 'attack' && which !== 'left' && info.frameCount > 2) {
        const prev = angleAt(weapon.anglesDeg, Math.max(0, frame - 1), info.frameCount);
        if (deg - prev > 20) {
          const m = ctx.getTransform();
          const draw = (c) => {
            c.save();
            c.setTransform(m);
            c.globalAlpha = 0.75;
            c.strokeStyle = weapon.slashColor;
            c.lineCap = 'round';
            const r = Math.hypot(weapon.w - grip[0], grip[1]) * 0.85 * ws;
            for (let k = 0; k < 3; k++) {
              c.lineWidth = 3 - k;
              c.globalAlpha = 0.7 - k * 0.2;
              c.beginPath();
              c.arc(ax, ay, r - k * 2, NATIVE_DIR + prev * DEG, NATIVE_DIR + deg * DEG);
              c.stroke();
            }
            c.restore();
          };
          if (vfx) vfx.push({ draw });
          else draw(ctx);
        }
      }
    },

    _flashCanvas(w, h) {
      if (!this._fc) this._fc = document.createElement('canvas');
      if (this._fc.width !== w || this._fc.height !== h) {
        this._fc.width = w;
        this._fc.height = h;
      }
      return this._fc;
    },

    _drawGreyHand(ctx, x, y) {
      ctx.fillStyle = '#141018';
      ctx.fillRect(x, y, 4, 4);
      ctx.fillStyle = '#f2dcc0';
      ctx.fillRect(x + 1, y + 1, 2, 2);
    },

    /**
     * GREYBOX: khối màu rõ ràng đúng kích thước chuẩn, có hướng nhìn và
     * chuyển động theo trạng thái để kiểm thử gameplay khi chưa có ảnh.
     */
    _drawGreybox(ctx, id, ox, oy, w, h, view, state, frame) {
      const ph = T.AssetRegistry.getPlaceholder(id);
      const bw = Math.round(w * 0.62);
      const bh = Math.round(h * 0.7);
      let dx = 0, dy = 0, squash = 0;
      if (state === 'idle') dy = frame % 2;
      if (state === 'walk') { dy = frame % 2 ? -1 : 0; squash = frame % 2; }
      if (state === 'attack') dx = [0, -1, 2, 3, 2, 0][frame % 6];
      const x = ox + Math.round((w - bw) / 2) + dx;
      const y = oy + (h - bh) + dy + squash;
      const hh = bh - squash;

      ctx.fillStyle = '#101018';
      ctx.fillRect(x - 1, y - 1, bw + 2, hh + 2);
      ctx.fillStyle = ph.color;
      ctx.fillRect(x, y, bw, hh);
      // Mặt sáng phía trên
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x, y, bw, Math.max(2, Math.round(hh * 0.18)));
      if (view === 'front') {
        const ey = y + Math.round(hh * 0.35);
        const ex = Math.round(bw * 0.22);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + ex, ey, 3, 3);
        ctx.fillRect(x + bw - ex - 3, ey, 3, 3);
        ctx.fillStyle = '#101018';
        ctx.fillRect(x + ex + 1, ey + 1, 2, 2);
        ctx.fillRect(x + bw - ex - 2, ey + 1, 2, 2);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x + Math.round(bw / 2) - 1, y + 2, 2, hh - 4);
      }
      if (ph.humanoid) {
        const hand = T.AssetRegistry.getRightHand(id, view, state, frame);
        this._drawGreyHand(ctx, ox + 6, oy + 20 + dy);
        if (hand) this._drawGreyHand(ctx, ox + hand[0], oy + hand[1]);
      }
    },

    drawLabel(ctx, text, x, y, greybox) {
      ctx.save();
      ctx.font = 'bold 12px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      // Bước 10: thẻ tên kính tối rgba(11,21,38,0.88) viền mảnh #38BDF8, chữ trắng có bóng
      const tw = ctx.measureText(text).width;
      const bx = Math.round(x - tw / 2 - 7), by = Math.round(y - 17), bw = Math.round(tw + 14), bh = 18, c = 4;
      ctx.beginPath();
      ctx.moveTo(bx + c, by); ctx.lineTo(bx + bw - c, by); ctx.lineTo(bx + bw, by + c); ctx.lineTo(bx + bw, by + bh - c);
      ctx.lineTo(bx + bw - c, by + bh); ctx.lineTo(bx + c, by + bh); ctx.lineTo(bx, by + bh - c); ctx.lineTo(bx, by + c); ctx.closePath();
      ctx.fillStyle = greybox ? 'rgba(60,14,34,0.88)' : 'rgba(11,21,38,0.88)';
      ctx.fill();
      ctx.strokeStyle = greybox ? 'rgba(251,113,133,0.8)' : 'rgba(56,189,248,0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillText(text, Math.round(x) + 1, Math.round(y) + 0);
      ctx.fillStyle = greybox ? '#FFE4E6' : '#F8FAFC';
      ctx.fillText(text, Math.round(x), Math.round(y) - 1);
      ctx.restore();
    },
  };

  T.SpriteRenderer = SpriteRenderer;
})();
