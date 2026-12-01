/**
 * VFX.js — Hiệu ứng hình ảnh có TÊN (đúng ID trong thiết kế)
 * ---------------------------------------------------------
 *   const vfx = new T.VFX();  vfx.spawn('fx_slash_arc', { x, y, ang, ... })
 *   vfx.update(dt) · vfx.draw(ctx, cam, 'ground' | 'top')
 *
 * Danh sách:
 *   fx_footstep_dust   bụi chân trắng mỗi nhịp chạy          (ground)
 *   fx_slash_arc       vệt chém lưỡi liềm của combo           (top)
 *   fx_hit_spark       tia sáng chỗ trúng đòn                 (top)
 *   vfx_slime_dash     vệt nước + bóng mờ khi Slime Dash      (ground+top)
 *   vfx_water_blade    lưỡi nước (vẽ đạn Thủy Nhận)           (top, dùng qua drawProjectile)
 *   vfx_poison_breath  luồng bọt độc hình nón                 (top)
 *   vfx_black_flame    lửa đen Hắc Viêm                        (top)
 *   vfx_predator       xoáy hư không hút mục tiêu (Thôn Phệ)  (top)
 *   vfx_unison         vòng nổ Hợp Kích                        (top)
 *   fx_burst           vòng nổ màu tuỳ chọn                    (top)
 * Mỗi hiệu ứng là hàm vẽ thủ tục (pixel/vector), không cần ảnh. Khi có sprite
 * sheet thật, thay phần `draw` tương ứng mà không phải sửa nơi gọi spawn().
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  const DEFS = {
    fx_footstep_dust: {
      layer: 'ground', dur: 0.38,
      init(o) {
        o.puffs = [0, 1, 2].map(() => ({ dx: (Math.random() - 0.5) * 8, dy: (Math.random() - 0.5) * 3, r: 1 + Math.random() * 1.2, vx: (Math.random() - 0.5) * 14 - (o.dirX || 0) * 10 }));
      },
      draw(ctx, o, k, S, p) {
        ctx.fillStyle = `rgba(240,240,235,${0.65 * (1 - k)})`;
        for (const q of o.puffs) {
          const r = (q.r + k * 2.2) * S;
          ctx.fillRect(Math.round(p.x + (q.dx + q.vx * k) * S - r / 2), Math.round(p.y + (q.dy - k * 3) * S - r / 2), Math.round(r), Math.round(r));
        }
      },
    },
    fx_slash_arc: {
      layer: 'top', dur: 0.2,
      draw(ctx, o, k, S, p) {
        const r = (o.r || 22) * S * (0.8 + k * 0.35);
        const span = o.span || 2.2;
        const prog = Math.min(1, k * 2.2); // đầu vệt quét qua cung trong ~45% thời gian
        // Quét theo chiều kim đồng hồ (hoặc ngược nếu flip): vệt = đoạn [tail, head]
        let a, b;
        if (!o.flip) {
          const head = o.ang - span / 2 + span * prog;
          a = Math.max(o.ang - span / 2, head - span * 0.6); b = head;
        } else {
          const head = o.ang + span / 2 - span * prog;
          a = head; b = Math.min(o.ang + span / 2, head + span * 0.6);
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          ctx.globalAlpha = (1 - k) * (0.9 - i * 0.2);
          ctx.strokeStyle = i === 0 ? '#ffffff' : o.color || '#9fe8ff';
          ctx.lineWidth = (o.width || 5) * S * (1 - i * 0.22) * (1 - k * 0.5);
          ctx.beginPath();
          ctx.arc(p.x, p.y, r - i * S * 1.5, a, b);
          ctx.stroke();
        }
        ctx.restore();
      },
    },
    fx_hit_spark: {
      layer: 'top', dur: 0.14,
      draw(ctx, o, k, S, p) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = o.color || '#fff6c0';
        ctx.globalAlpha = 1 - k;
        ctx.lineWidth = S;
        const n = 6, len = (4 + k * 8) * S;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + o.seed;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(a) * len * 0.3, p.y + Math.sin(a) * len * 0.3);
          ctx.lineTo(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len);
          ctx.stroke();
        }
        ctx.restore();
      },
    },
    vfx_slime_dash: {
      layer: 'ground', dur: 0.45,
      draw(ctx, o, k, S, p) {
        // vệt nước loang + giọt bắn
        ctx.save();
        ctx.globalAlpha = 0.55 * (1 - k);
        ctx.fillStyle = '#5ac8ff';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - S, (7 - k * 3) * S, (3 - k) * S, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c8f0ff';
        for (let i = 0; i < 4; i++) {
          const a = o.seed + i * 1.6;
          ctx.fillRect(Math.round(p.x + Math.cos(a) * (4 + k * 10) * S), Math.round(p.y - (2 + Math.sin(k * 3) * 6) * S + Math.sin(a) * 2 * S), S * 2, S * 2);
        }
        // bóng mờ (afterimage)
        if (o.ghost) {
          ctx.globalAlpha = 0.35 * (1 - k);
          T.SpriteRenderer.drawActor(ctx, { ...o.ghost, x: p.x, y: p.y, shadow: false, showLabel: false });
        }
        ctx.restore();
      },
    },
    vfx_poison_breath: {
      layer: 'top', dur: 0.55,
      init(o) {
        o.bubbles = Array.from({ length: 18 }, () => ({ a: o.ang + (Math.random() - 0.5) * o.arc, d: Math.random(), r: 1 + Math.random() * 2.5 }));
      },
      draw(ctx, o, k, S, p) {
        ctx.save();
        ctx.globalAlpha = 0.28 * (1 - k);
        ctx.fillStyle = '#6ac83a';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.arc(p.x, p.y, o.range * S * (0.5 + k * 0.5), o.ang - o.arc / 2, o.ang + o.arc / 2);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.9 * (1 - k);
        for (const b of o.bubbles) {
          const d = (b.d * 0.5 + k * 0.6) * o.range * S;
          ctx.fillStyle = b.r > 2.5 ? '#c8ff8a' : '#7ad04a';
          const r = b.r * S;
          ctx.fillRect(Math.round(p.x + Math.cos(b.a) * d - r / 2), Math.round(p.y + Math.sin(b.a) * d - r / 2), Math.round(r), Math.round(r));
        }
        ctx.restore();
      },
    },
    vfx_black_flame: {
      layer: 'top', dur: 0.6,
      init(o) { o.f = Array.from({ length: 16 }, () => ({ a: Math.random() * 6.28, d: Math.random(), s: 1 + Math.random() * 2 })); },
      draw(ctx, o, k, S, p) {
        ctx.save();
        for (const f of o.f) {
          const d = f.d * (o.r || 30) * S * (0.4 + k);
          const x = p.x + Math.cos(f.a) * d, y = p.y + Math.sin(f.a) * d * 0.6 - k * 14 * S * f.s;
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = f.s > 2 ? '#1a0a2a' : '#6a2a9a';
          ctx.fillRect(Math.round(x), Math.round(y), Math.round(f.s * S * 1.5), Math.round(f.s * S * 2));
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = '#c070ff';
          ctx.fillRect(Math.round(x + S * 0.5), Math.round(y + S * 0.5), S, S);
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.restore();
      },
    },
    vfx_predator: {
      layer: 'top', dur: 0.7,
      draw(ctx, o, k, S, p) {
        ctx.save();
        const R = (o.r || 26) * S * (1 - k * 0.6);
        // đĩa hư không
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
        g.addColorStop(0, `rgba(10,0,20,${0.9 * (1 - k * 0.5)})`);
        g.addColorStop(0.6, `rgba(70,20,120,${0.6 * (1 - k)})`);
        g.addColorStop(1, 'rgba(120,60,200,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill();
        // tay xoắn hút vào
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#c890ff';
        ctx.lineWidth = 2 * S * (1 - k);
        for (let arm = 0; arm < 4; arm++) {
          ctx.beginPath();
          for (let i = 0; i <= 14; i++) {
            const t = i / 14;
            const a = arm * (Math.PI / 2) + t * 3.4 + k * 9;
            const rr = R * 1.3 * (1 - t);
            const x = p.x + Math.cos(a) * rr, y = p.y + Math.sin(a) * rr * 0.75;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
        ctx.fillStyle = '#ffe08a';
        for (let i = 0; i < 6; i++) {
          const a = o.seed + i + k * 12;
          const rr = R * 1.4 * (1 - ((k * 2 + i / 6) % 1));
          ctx.fillRect(Math.round(p.x + Math.cos(a) * rr), Math.round(p.y + Math.sin(a) * rr * 0.75), S * 1.5, S * 1.5);
        }
        ctx.restore();
      },
    },
    vfx_unison: {
      layer: 'top', dur: 0.9,
      draw(ctx, o, k, S, p) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const kk = Math.min(1, k * 1.4 + i * 0.12);
          ctx.globalAlpha = (1 - kk) * 0.9;
          ctx.strokeStyle = i === 1 ? '#ffffff' : o.color || '#ffd86b';
          ctx.lineWidth = (8 - i * 2) * S * (1 - kk);
          ctx.beginPath();
          ctx.arc(p.x, p.y, (o.r || 80) * S * (0.2 + kk * 0.9), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (k < 0.25) {
          ctx.globalAlpha = (0.25 - k) * 1.2;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H);
        }
        ctx.restore();
      },
    },
    fx_burst: {
      layer: 'top', dur: 0.35,
      draw(ctx, o, k, S, p) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = o.color || '#ff6a5a';
        ctx.lineWidth = 4 * S * (1 - k);
        ctx.beginPath();
        ctx.arc(p.x, p.y, (o.r || 30) * S * (0.3 + k * 0.8), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = (1 - k) * 0.3;
        ctx.fillStyle = o.color || '#ff6a5a';
        ctx.fill();
        ctx.restore();
      },
    },
  };

  /** Vẽ 1 viên đạn theo tên VFX (vfx_water_blade, vfx_black_flame...). */
  function drawProjectile(ctx, pj, p, S) {
    const ang = Math.atan2(pj.vy, pj.vx);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter';
    if (pj.vfx === 'vfx_water_blade') {
      // lưỡi liềm nước
      ctx.strokeStyle = '#7fe0ff';
      ctx.lineWidth = 3 * S;
      ctx.beginPath(); ctx.arc(-3 * S, 0, 7 * S, -1.1, 1.1); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2 * S;
      ctx.beginPath(); ctx.arc(-3 * S, 0, 7 * S, -0.8, 0.8); ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#7fe0ff';
      ctx.fillRect(-14 * S, -1 * S, 9 * S, 2 * S);
    } else if (pj.vfx === 'vfx_black_flame') {
      ctx.fillStyle = '#3a1060';
      ctx.beginPath(); ctx.arc(0, 0, 6 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c070ff';
      ctx.fillRect(-2 * S, -2 * S, 4 * S, 4 * S);
      ctx.globalAlpha = 0.4;
      ctx.fillRect(-12 * S, -2 * S, 8 * S, 4 * S);
    } else {
      const r = (pj.radius || 4) * S * 0.6;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = pj.color || '#fff';
      ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = pj.core || '#fff';
      ctx.fillRect(Math.round(-r / 2), Math.round(-r / 2), Math.round(r), Math.round(r));
    }
    ctx.restore();
  }

  // Bước 8 (Dev Asset Loader): sprite sheet thay cho hiệu ứng vẽ thủ tục. name → { frames:[img], fps, w, h }
  const SPRITES = {};
  function drawSprite(ctx, spr, v, S, p) {
    const n = spr.frames.length;
    const i = Math.min(n - 1, Math.floor(v.t * (spr.fps || 12)) % (spr.loop ? n : n + 1));
    const img = spr.frames[Math.max(0, i)];
    if (!img || !img.complete) return;
    const sc = (v.r ? (v.r * 2) / spr.w : 1) * S;
    const w = spr.w * sc, h = spr.h * sc;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (spr.additive) ctx.globalCompositeOperation = 'lighter';
    ctx.translate(p.x, p.y);
    if (v.ang !== undefined && spr.rotate) ctx.rotate(v.ang);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  class VFX {
    constructor() {
      this.list = [];
      this.pool = []; // Bước 20: object pooling — instance hết hạn được tái dùng (giảm GC khi nhiều Ultimate)
    }
    spawn(name, o = {}) {
      const def = DEFS[name];
      if (!def) { console.warn('[VFX] không có hiệu ứng', name); return null; }
      const inst = this.pool.pop() || {};
      for (const key in inst) inst[key] = undefined;
      inst.name = name; inst.def = def; inst.t = 0; inst.dur = o.dur || def.dur; inst.seed = Math.random() * 6.28;
      for (const key in o) inst[key] = o[key];
      if (!inst.dur) inst.dur = def.dur;
      if (def.init) def.init(inst);
      if (T.VFX3D) T.VFX3D.attach(inst); // Bước 23: hiệu ứng có bản 3D thật → vẽ trong cảnh Three.js
      this.list.push(inst);
      return inst;
    }
    update(dt) {
      for (const v of this.list) {
        v.t += dt;
        if (v.follow) { v.x = v.follow.x; v.y = v.follow.y - (v.followOffY || 0); }
        // Bước 8.5: khoảnh khắc bùng nổ của Ultimate HD (rung camera + hit-stop)
        if (v.onBurst && !v._burst && v.t >= v.burstAt) { v._burst = true; v.onBurst(); }
        if (v.onTick) v.onTick(dt); // Bước 21: hiệu ứng tác động theo thời gian (vd Beelzebuth kéo quái vào tâm)
      }
      // nén mảng tại chỗ (không tạo mảng mới mỗi frame) + trả instance hết hạn về pool
      let j = 0;
      for (let i = 0; i < this.list.length; i++) {
        const v = this.list[i];
        if (v.t < v.dur) this.list[j++] = v;
        else if (this.pool.length < 96) this.pool.push(v);
      }
      this.list.length = j;
    }
    /** layer: 'ground' | 'top' | 'ult' (Bước 8.5: Ultimate HD — L3 trên cùng). */
    draw(ctx, cam, layer) {
      const S = Config.WORLD_SCALE;
      if (layer === 'top' && T.HDVFX) T.HDVFX.warm(ctx);
      for (const v of this.list) {
        if ((v.layer || v.def.layer) !== layer) continue;
        if (v._3d && v.name !== 'hd_vfx') continue; // đã vẽ 3D (hd_vfx: SakugaVFX chỉ giữ Impact Frame)
        const p = cam.toScreen(v.x, v.y);
        v._cam = cam; // Bước 21: VFX cần chiếu vị trí người tung (chiêu xuất phát từ caster)
        const spr = SPRITES[v.name];
        if (spr) drawSprite(ctx, spr, v, S, p);
        else v.def.draw(ctx, v, Math.min(1, v.t / v.dur), S, p);
      }
    }
  }

  VFX.DEFS = DEFS;
  VFX.SPRITES = SPRITES;
  VFX.setSprite = (name, spr) => { SPRITES[name] = spr; };
  VFX.drawProjectile = drawProjectile;
  T.VFX = VFX;
})();
