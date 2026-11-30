/**
 * HUD.js — Thanh trạng thái trong các scene thế giới (canvas)
 * [HOOK BƯỚC 2] thêm thanh kỹ năng (hotbar), mini-map phòng dungeon, máu boss.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  function bar(ctx, x, y, w, h, ratio, color, bg = 'rgba(0,0,0,0.55)') {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * T.Utils.clamp(ratio, 0, 1)), h - 4);
  }

  const HUD = {
    render(ctx, opts = {}) {
      const G = T.GameState;
      const p = G.data.player;
      const st = G.getStats();
      ctx.save();
      ctx.font = 'bold 13px "Segoe UI", Tahoma, sans-serif';
      ctx.textBaseline = 'middle';

      // Khung trái trên
      ctx.fillStyle = 'rgba(8,10,24,0.72)';
      ctx.fillRect(12, 12, 270, 108);
      ctx.strokeStyle = 'rgba(140,170,255,0.5)';
      ctx.strokeRect(12.5, 12.5, 269, 107);

      ctx.fillStyle = '#e8f0ff';
      const formTxt = p.form === 'slime' ? 'Slime' : 'Người';
      ctx.fillText(`${p.name}  Lv.${p.level}  ·  Dạng: ${formTxt}`, 22, 26);

      bar(ctx, 22, 38, 180, 14, p.hp / st.maxHp, '#e24a5a');
      bar(ctx, 22, 56, 180, 14, p.mp / st.maxMp, '#4a8ae2');
      bar(ctx, 22, 74, 180, 8, p.exp / G.expToNext(), '#e2c44a');
      ctx.font = '11px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(`HP ${p.hp}/${st.maxHp}`, 208, 45);
      ctx.fillText(`MP ${p.mp}/${st.maxMp}`, 208, 63);
      ctx.fillText(`EXP ${p.exp}/${G.expToNext()}`, 208, 78);

      ctx.font = 'bold 12px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#9fe8ff';
      ctx.fillText(`✦ Ma Tố: ${p.magicules}`, 22, 96);
      ctx.fillStyle = '#ffd86b';
      ctx.fillText(`● Vàng: ${p.gold}`, 140, 96);
      ctx.fillStyle = '#b8c4e8';
      ctx.font = '11px "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(`Tempest Lv.${G.data.tempest.level} · Kỹ năng: ${G.data.skills.absorbed.length} · Đồng hành: ${G.data.companions.length}`, 22, 111);

      // Tên khu vực (phải trên)
      if (opts.location) {
        ctx.font = 'bold 15px "Segoe UI", Tahoma, sans-serif';
        const w = ctx.measureText(opts.location).width + 24;
        ctx.fillStyle = 'rgba(8,10,24,0.72)';
        ctx.fillRect(Config.VIEW_W - w - 12, 12, w, 28);
        ctx.fillStyle = '#fff';
        ctx.fillText(opts.location, Config.VIEW_W - w, 26);
      }

      // Gợi ý điều khiển
      ctx.font = '12px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = 'rgba(220,230,255,0.7)';
      ctx.textAlign = 'center';
      ctx.fillText(opts.hint || 'WASD: di chuyển · J/Space: tấn công · E: tương tác · Q: đổi dạng · Esc: về Title', Config.VIEW_W / 2, Config.VIEW_H - 12);
      ctx.restore();
    },

    /**
     * Bước 10: gợi ý tương tác nổi trên đầu — thẻ tối bán trong suốt rgba(11,21,38,0.88), viền mảnh #38BDF8,
     * chữ trắng có bóng nhẹ, icon [!] vàng kim (hoặc ổ khoá khi khu vực đang khoá) bên trái.
     */
    prompt(ctx, text, x, y) {
      const IC = T.HudIcons;
      const locked = IC.isLocked(text);
      const label = IC.strip(String(text).replace(/^\s*\[(?:E|!)\]\s*/, ''));
      ctx.save();
      ctx.font = 'bold 13px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(label).width;
      const w = Math.round(tw + 40), h = 26;
      const bob = Math.sin(performance.now() / 260) * 2;
      const x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2 + bob);
      const c = 5;
      const path = () => { ctx.beginPath(); ctx.moveTo(x0 + c, y0); ctx.lineTo(x0 + w - c, y0); ctx.lineTo(x0 + w, y0 + c); ctx.lineTo(x0 + w, y0 + h - c); ctx.lineTo(x0 + w - c, y0 + h); ctx.lineTo(x0 + c, y0 + h); ctx.lineTo(x0, y0 + h - c); ctx.lineTo(x0, y0 + c); ctx.closePath(); };
      ctx.shadowColor = 'rgba(2,6,23,0.6)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
      path(); ctx.fillStyle = 'rgba(11,21,38,0.88)'; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = locked ? 'rgba(251,113,133,0.9)' : '#38BDF8'; ctx.lineWidth = 1; ctx.stroke();
      // mũi nhọn nhỏ chỉ xuống nhân vật
      ctx.beginPath(); ctx.moveTo(x - 5, y0 + h); ctx.lineTo(x, y0 + h + 5); ctx.lineTo(x + 5, y0 + h); ctx.closePath();
      ctx.fillStyle = 'rgba(11,21,38,0.88)'; ctx.fill();
      ctx.strokeStyle = locked ? 'rgba(251,113,133,0.9)' : '#38BDF8'; ctx.beginPath(); ctx.moveTo(x - 5, y0 + h); ctx.lineTo(x, y0 + h + 5); ctx.lineTo(x + 5, y0 + h); ctx.stroke();
      IC.draw(ctx, locked ? 'lock' : 'exclaim', x0 + 15, y0 + h / 2, 15);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText(label, x0 + 28, y0 + h / 2 + 1);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(label, x0 + 27, y0 + h / 2);
      ctx.restore();
    },
  };

  T.HUD = HUD;
})();
