/**
 * Effects.js — Hạt (mảnh vụn, tia sáng), chữ nổi, vật phẩm rơi (pickup)
 * ---------------------------------------------------------------------
 * Toạ độ thế giới (px 1x). Hạt + chữ vẽ ở L3; pickup vẽ ở L1 (nằm trên nền).
 * Pickup: gold (Vàng) · magicule (Ma Tố) · heal (Cầu Hồi Máu) — tự hút về
 * người chơi khi lại gần.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const S = () => T.Config.WORLD_SCALE;

  class Effects {
    constructor() {
      this.particles = [];
      this.texts = [];
      this.pickups = [];
    }

    clear() {
      this.particles.length = 0;
      this.texts.length = 0;
      this.pickups.length = 0;
    }

    /** Mảnh vụn văng ra (có độ cao z + trọng lực). */
    debris(x, y, colors, n = 10, power = 60) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = power * (0.4 + Math.random() * 0.8);
        this.particles.push({
          x, y, z: 4 + Math.random() * 6,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: 40 + Math.random() * 60,
          size: Math.random() < 0.4 ? 2 : 1,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 0.9 + Math.random() * 0.6, t: 0, gravity: true,
        });
      }
    }

    /** Tia lấp lánh bay lên (không trọng lực). */
    sparkle(x, y, color, n = 8, spread = 10) {
      for (let i = 0; i < n; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * spread, y, z: Math.random() * 12,
          vx: (Math.random() - 0.5) * 10, vy: 0, vz: 15 + Math.random() * 25,
          size: 1, color, life: 0.6 + Math.random() * 0.6, t: 0, gravity: false, glow: true,
        });
      }
    }

    /** Khói xuất hiện (quái spawn / chết). */
    puff(x, y, color = '#d8d0ff', n = 14) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        this.particles.push({
          x, y: y - 6, z: 0, vx: Math.cos(a) * 35, vy: Math.sin(a) * 20, vz: 8,
          size: 2, color, life: 0.45, t: 0, gravity: false,
        });
      }
    }

    text(x, y, str, color = '#fff', big = false) {
      this.texts.push({ x, y, str, color, big, t: 0, life: 0.9 });
    }

    /** type: gold | magicule | heal | item (item: extra.itemId, nhặt bằng nút [!]) */
    drop(type, amount, x, y, extra = {}) {
      const a = Math.random() * Math.PI * 2;
      const sp = type === 'gear' ? 60 : type === 'item' ? 45 : 30; // trang bị văng xa hơn cho dễ nhặt
      this.pickups.push({
        ...extra,
        type, amount, x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.65, z: 6, vz: 50,
        t: 0, magnet: false,
      });
    }

    /** onCollect(pickup) được gọi khi người chơi nhặt. */
    update(dt, player, onCollect) {
      for (const p of this.particles) {
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.gravity) {
          p.vz -= 220 * dt;
          p.z += p.vz * dt;
          if (p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; }
        } else {
          p.z += p.vz * dt;
          p.vx *= 0.92; p.vy *= 0.92;
        }
      }
      this.particles = this.particles.filter((p) => p.t < p.life);
      for (const t of this.texts) { t.t += dt; t.y -= 18 * dt; }
      this.texts = this.texts.filter((t) => t.t < t.life);

      for (const k of this.pickups) {
        k.t += dt;
        if (k.z > 0 || k.vz > 0) {
          k.vz -= 200 * dt;
          k.z = Math.max(0, k.z + k.vz * dt);
          k.x += k.vx * dt; k.y += k.vy * dt;
          if (k.z === 0) k.vz = 0;
        }
        if (!player || k.type === 'item' || k.type === 'gear') continue; // vật phẩm / trang bị: nhặt bằng [!]
        const dx = player.x - k.x, dy = player.y - 6 - k.y;
        const d = Math.hypot(dx, dy);
        if (k.t > 0.35 && d < 40) k.magnet = true;
        if (k.magnet) {
          const sp = 160 + k.t * 60;
          k.x += (dx / (d || 1)) * sp * dt;
          k.y += (dy / (d || 1)) * sp * dt;
        }
        if (k.magnet && d < 6) { k.collected = true; if (onCollect) onCollect(k); }
      }
      this.pickups = this.pickups.filter((k) => !k.collected);
    }

    /** L1 — vật phẩm trên mặt đất. */
    drawPickups(ctx, cam) {
      const s = S();
      for (const k of this.pickups) {
        const p = cam.toScreen(k.x, k.y);
        const bob = Math.sin(k.t * 6) * 1.5 + k.z;
        const x = Math.round(p.x), y = Math.round(p.y - bob * s);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x - 2 * s, Math.round(p.y), 4 * s, s);
        if (k.type === 'gold') {
          ctx.fillStyle = '#8a5a10'; ctx.fillRect(x - 2 * s, y - 4 * s, 4 * s, 4 * s);
          ctx.fillStyle = '#ffd040'; ctx.fillRect(x - 1.5 * s, y - 3.5 * s, 3 * s, 3 * s);
          ctx.fillStyle = '#fff6b0'; ctx.fillRect(x - 1 * s, y - 3 * s, s, s);
        } else if (k.type === 'magicule') {
          ctx.fillStyle = '#1c6a8a';
          ctx.fillRect(x - s, y - 6 * s, 2 * s, 6 * s); ctx.fillRect(x - 2 * s, y - 4 * s, 4 * s, 2 * s);
          ctx.fillStyle = '#9fe8ff'; ctx.fillRect(x - 0.5 * s, y - 5 * s, s, 4 * s);
        } else if (k.type === 'gear') {
          // Trang bị: cột sáng theo màu phẩm chất + icon ô
          const ri = T.Gear.rank(k.gear.rarity);
          const col = ri >= 6 ? `hsl(${(k.t * 160) % 360},90%,72%)` : T.Gear.color(k.gear); // Khởi Nguyên: đổi màu cầu vồng
          if (ri >= 2) { // Bước 15: cột sáng từ bậc Hiếm trở lên
            const gr = ctx.createLinearGradient(0, y - 60, 0, y);
            gr.addColorStop(0, 'rgba(0,0,0,0)');
            gr.addColorStop(1, col);
            ctx.globalAlpha = 0.35 + 0.15 * Math.sin(k.t * 4);
            ctx.fillStyle = gr;
            ctx.fillRect(x - 3 * s, y - 60, 6 * s, 60);
            ctx.globalAlpha = 1;
          }
          ctx.fillStyle = '#15101f'; ctx.fillRect(x - 5 * s, y - 10 * s, 10 * s, 10 * s);
          ctx.fillStyle = col; ctx.fillRect(x - 4 * s, y - 9 * s, 8 * s, 8 * s);
          const b = T.DataTables.equipment(k.gear.base) || {};
          const w = b.weaponSprite && T.AssetRegistry.getWeapon(b.weaponSprite);
          if (w && w.img) { ctx.imageSmoothingEnabled = false; ctx.drawImage(w.img, x - 5 * s, y - 10 * s, 10 * s, 10 * s); }
          else {
            ctx.font = `${7 * s}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(((T.DataTables.equipmentSlots()[b.slot] || {}).icon) || '◆', x, y - 5 * s);
            ctx.textAlign = 'left';
          }
        } else if (k.type === 'item') {
          // Túi vật phẩm + vòng sáng
          ctx.globalAlpha = 0.35 + 0.25 * Math.sin(k.t * 5);
          ctx.fillStyle = '#ffe9a0';
          ctx.fillRect(x - 5 * s, y - 9 * s, 10 * s, 10 * s);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#3a2410'; ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 6 * s);
          ctx.fillStyle = '#c08850'; ctx.fillRect(x - 2.5 * s, y - 5.5 * s, 5 * s, 5 * s);
          ctx.fillStyle = '#e0b040'; ctx.fillRect(x - 1 * s, y - 7 * s, 2 * s, 2 * s);
        } else {
          ctx.fillStyle = '#7a1020';
          ctx.fillRect(x - 3 * s, y - 5 * s, 2 * s, 2 * s); ctx.fillRect(x + s, y - 5 * s, 2 * s, 2 * s);
          ctx.fillRect(x - 3 * s, y - 4 * s, 6 * s, 2 * s); ctx.fillRect(x - 2 * s, y - 2 * s, 4 * s, s); ctx.fillRect(x - s, y - s, 2 * s, s);
          ctx.fillStyle = '#ff5a6a'; ctx.fillRect(x - 2 * s, y - 4 * s, 4 * s, s);
        }
      }
    }

    /** L3 — nhãn tên nổi trên đồ rơi (màu theo phẩm chất: Trắng/Xanh lá/Tím/Cam/Đỏ). */
    drawLabels(ctx, cam) {
      const s = S();
      ctx.save();
      ctx.font = 'bold 12px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const placed = []; // tránh nhãn chồng lên nhau
      const list = this.pickups.filter((k) => k.type === 'gear' || k.type === 'item').sort((a, b) => b.y - a.y);
      for (const k of list) {
        const p = cam.toScreen(k.x, k.y);
        if (p.x < -80 || p.x > T.Config.VIEW_W + 80 || p.y < -40 || p.y > T.Config.VIEW_H + 40) continue;
        const label = k.type === 'gear' ? `${T.Gear.name(k.gear)} · ${T.Gear.rarity(k.gear.rarity).name}` : (T.DataTables.item(k.itemId) || {}).name || k.itemId;
        const rk = k.type === 'gear' ? T.Gear.rank(k.gear.rarity) : -1;
        // Bước 15: màu chữ đúng 7 bậc · Khởi Nguyên đổi màu cầu vồng · Thần Thoại có gạch vàng kim
        const col = k.type === 'gear' ? (rk >= 6 ? `hsl(${(k.t * 160) % 360},90%,76%)` : T.Gear.color(k.gear)) : '#e8e8e8';
        let y = Math.round(p.y - (k.type === 'gear' ? 13 : 10) * s - 8 + Math.sin(k.t * 3) * 1.5);
        const w = ctx.measureText(label).width + 12;
        for (let n = 0; n < 6; n++) {
          const clash = placed.some((r) => Math.abs(r.y - y) < 19 && Math.abs(r.x - p.x) < (r.w + w) / 2);
          if (!clash) break;
          y -= 20;
        }
        placed.push({ x: p.x, y, w });
        ctx.fillStyle = 'rgba(8,8,16,0.78)';
        ctx.fillRect(Math.round(p.x - w / 2), y - 9, Math.round(w), 18);
        ctx.fillStyle = rk === 5 ? '#FBBF24' : col;
        ctx.fillRect(Math.round(p.x - w / 2), y + 8, Math.round(w), rk >= 5 ? 2 : 1);
        if (rk >= 4) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 8; }
        ctx.fillStyle = col;
        ctx.fillText(label, Math.round(p.x), y);
        if (rk >= 4) ctx.restore();
      }
      ctx.restore();
    }

    /** L3 — hạt + chữ nổi. */
    drawParticles(ctx, cam) {
      const s = S();
      for (const p of this.particles) {
        const sp = cam.toScreen(p.x, p.y);
        const a = 1 - p.t / p.life;
        ctx.globalAlpha = Math.max(0, a);
        if (p.glow) ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y - p.z * s), p.size * s, p.size * s);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const t of this.texts) {
        const sp = cam.toScreen(t.x, t.y);
        ctx.globalAlpha = Math.max(0, 1 - t.t / t.life);
        ctx.font = `bold ${t.big ? 22 : 15}px "Segoe UI", Tahoma, sans-serif`;
        ctx.fillStyle = '#000';
        ctx.fillText(t.str, Math.round(sp.x) + 2, Math.round(sp.y) + 2);
        ctx.fillStyle = t.color;
        ctx.fillText(t.str, Math.round(sp.x), Math.round(sp.y));
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }

  T.Effects = Effects;
})();
