/**
 * RpgPanels.js — Bước 8.2: 2 màn hình chính phong cách pixel-RPG (khung gỗ nâu ấm)
 * ------------------------------------------------------------------------------
 * Bước 8.3 — Theme Tempest Azure × Ma Trận Đại Hiền Giả / Raphael: nền #0B1526→#12233D, viền #38BDF8,
 * góc vát 45° nhấn Vàng Kim #FBBF24, nút chính Xanh Slime #0284C7→#38BDF8, nút mạnh/Đóng Đỏ rượu #BE123C
 *           · nút đóng X đỏ viền đen. Toàn bộ vẽ trên canvas 960×540 (16:9, pixel-crisp).
 *
 *  BagPanel      — "Túi": Top bar (tài nguyên · Nhật ký · X) │ 5 tab dọc │ khu nhân vật (sprite idle
 *                  cầm vũ khí, 8 ô trang bị đối xứng, biển tên, Nhánh Thức Tỉnh, Cấp, Lực chiến,
 *                  [Khế Ước] [Thông tin] [Thuộc tính]) │ lưới túi 6 cột cuộn mượt (7 bộ lọc,
 *                  viền phẩm chất, mũi tên ▲ mạnh hơn, tooltip Mặc/Tháo/Phân giải, [Lọc] [Phân giải])
 *  ExplorePanel  — "Con Đường Thám Hiểm": 3 tab dọc (Mạo Hiểm · Khiêu Chiến · Tài Nguyên) × 3 thẻ cổng
 *                  dọc có trạng thái Mở / Khóa (ổ khóa vàng + điều kiện) · nút [Đội Đồng Hành] · X
 *
 * Chỉ ĐỌC/GỌI API sẵn có (GameState / Gear / Prestige / Endgame / SceneManager) — không đổi logic dữ liệu.
 * Điều khiển: chuột/cảm ứng · ←→↑↓ · Enter · Esc (đóng popup trước, rồi đóng bảng) · phím 1–5 đổi tab.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;
  const FONT = '"Segoe UI", Tahoma, sans-serif';
  // Bảng màu Tempest Azure × Ma Trận Đại Hiền Giả / Raphael (Bước 8.3 — thay toàn bộ khung gỗ)
  const C = {
    bg0: '#0B1526', bg1: '#12233D', line: 'rgba(56,189,248,0.28)', azure: '#38BDF8', azureD: '#0284C7', azureL: '#7DD3FC',
    gold: '#FBBF24', goldD: '#B45309', slate: '#16263F', slateL: '#1E3352', cell: '#0E1B30', ink: '#020617',
    wine: '#BE123C', wineL: '#FB7185', wineD: '#7F0A26', text: '#E2E8F0', dimText: '#94A3B8', night: '#06111e',
    // tên cũ (giữ tương thích nội bộ)
    wood: '#12233D', woodD: '#020617', orange: '#0284C7', cream: '#E2E8F0',
  };
  const hit = (r, m) => r && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;

  // =====================================================================
  //  VẼ CHUNG
  // =====================================================================
  function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  /** Chữ trắng sắc nét có viền tối. */
  function label(ctx, s, x, y, o = {}) {
    ctx.font = `${o.bold === false ? '' : 'bold '}${o.size || 14}px ${FONT}`;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'middle';
    if (o.stroke !== false) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = o.lw || 3;
      ctx.strokeStyle = o.stroke || C.ink;
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(s, x, y);
  }
  function fit(ctx, s, w, size, bold = true) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    if (ctx.measureText(s).width <= w) return s;
    while (s.length > 2 && ctx.measureText(s + '…').width > w) s = s.slice(0, -1);
    return s + '…';
  }
  /** Đường viền đa giác vát góc 45° (clip-path kiểu Raphael). */
  function chamfer(ctx, x, y, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
  }
  /** Điểm nhấn Vàng Kim Hoàng Gia ở 4 góc vát. */
  function goldCorners(ctx, x, y, w, h, c, col = C.gold) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    const k = Math.max(6, c * 0.9);
    const seg = (ax, ay, bx, by) => { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); };
    seg(x + 1, y + c + k * 0.6, x + 1, y + c); seg(x + 1, y + c, x + c, y + 1); seg(x + c, y + 1, x + c + k * 0.6, y + 1);
    seg(x + w - c - k * 0.6, y + 1, x + w - c, y + 1); seg(x + w - c, y + 1, x + w - 1, y + c); seg(x + w - 1, y + c, x + w - 1, y + c + k * 0.6);
    seg(x + 1, y + h - c - k * 0.6, x + 1, y + h - c); seg(x + 1, y + h - c, x + c, y + h - 1); seg(x + c, y + h - 1, x + c + k * 0.6, y + h - 1);
    seg(x + w - c - k * 0.6, y + h - 1, x + w - c, y + h - 1); seg(x + w - c, y + h - 1, x + w - 1, y + h - c); seg(x + w - 1, y + h - c, x + w - 1, y + h - c - k * 0.6);
  }
  /**
   * Cửa sổ / khung chính: nền xanh đêm Ma Tố #0B1526→#12233D, lưới phân tích mờ, viền bạc–xanh ngọc #38BDF8,
   * viền trong ánh lam, 4 góc vát 45° nhấn Vàng Kim. (tên cũ "wood" giữ để không phải sửa nơi gọi)
   */
  function wood(ctx, x, y, w, h, o = {}) {
    const c = o.cut !== undefined ? o.cut : Math.min(14, Math.floor(Math.min(w, h) / 4));
    ctx.save();
    chamfer(ctx, x, y, w, h, c);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, o.top || C.bg0);
    g.addColorStop(1, o.bottom || C.bg1);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();
    if (o.grid !== false && w > 80 && h > 50) {
      ctx.fillStyle = 'rgba(56,189,248,0.045)';
      for (let gx = x + 12; gx < x + w; gx += 16) ctx.fillRect(gx, y, 1, h);
      for (let gy = y + 12; gy < y + h; gy += 16) ctx.fillRect(x, gy, w, 1);
    }
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.ink;
    chamfer(ctx, x - 1, y - 1, w + 2, h + 2, c + 1); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = o.border || C.azure;
    chamfer(ctx, x + 1, y + 1, w - 2, h - 2, c); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = C.line;
    chamfer(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(2, c - 3)); ctx.stroke();
    if (o.gold !== false && c >= 6) goldCorners(ctx, x, y, w, h, c, o.goldColor);
  }
  /** Ô lõm tối (nền chàm). */
  function inset(ctx, x, y, w, h, fill = C.cell) {
    px(ctx, x, y, w, h, C.ink);
    px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
    ctx.strokeStyle = 'rgba(56,189,248,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  }
  /** Nền xanh đêm có chấm sao lấp lánh (vị trí cố định theo hạt giống). */
  function nightSky(ctx, x, y, w, h, seed = 7, base = C.night) {
    px(ctx, x, y, w, h, base);
    const g = ctx.createRadialGradient(x + w / 2, y + h * 0.45, 10, x + w / 2, y + h * 0.45, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(56,140,220,0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    let s = seed * 9301 + 49297;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const t = performance.now() / 1000;
    const cols = ['#7DD3FC', '#c8a0ff', '#ffffff', '#38BDF8'];
    for (let i = 0; i < Math.round((w * h) / 2600); i++) {
      const sx = x + 4 + rnd() * (w - 8), sy = y + 4 + rnd() * (h - 8);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + rnd()) + i));
      ctx.globalAlpha = tw;
      px(ctx, sx, sy, rnd() < 0.2 ? 3 : 2, rnd() < 0.2 ? 3 : 2, cols[i % cols.length]);
    }
    ctx.globalAlpha = 1;
  }
  /**
   * Nút / tab vát góc. kind:
   *   'primary' (= 'orange', 'tabOn') — Xanh Slime phát sáng #0284C7→#38BDF8, viền #7DD3FC, chữ trắng
   *   'wine'    (= 'brick')            — Đỏ rượu Ma Vương #BE123C viền #FB7185 (Phân giải / Đóng)
   *   'dark'    (= 'wood', 'tab')      — xanh đá tối #16263F
   */
  function plank(ctx, r, text, kind = 'dark', o = {}) {
    const K = { orange: 'primary', tabOn: 'primary', brick: 'wine', wood: 'dark', tab: 'dark' }[kind] || kind;
    const c = Math.min(8, Math.floor(r.h / 4));
    ctx.save();
    chamfer(ctx, r.x, r.y, r.w, r.h, c);
    let border, textCol = '#ffffff';
    if (o.disabled) {
      ctx.fillStyle = '#111a2a'; border = 'rgba(148,163,184,0.35)'; textCol = '#64748b';
    } else if (K === 'primary') {
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, C.azure); g.addColorStop(1, C.azureD);
      ctx.fillStyle = g; border = C.azureL;
    } else if (K === 'wine') {
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#E11D48'); g.addColorStop(1, C.wine);
      ctx.fillStyle = g; border = C.wineL;
    } else {
      ctx.fillStyle = C.slate; border = 'rgba(56,189,248,0.35)'; textCol = '#CBD5E1';
    }
    ctx.fill();
    // chỉ sáng mặt trên
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(r.x, r.y, r.w, Math.max(2, Math.floor(r.h * 0.18)));
    ctx.restore();
    if (K === 'primary' && !o.disabled) {
      ctx.save();
      ctx.shadowColor = 'rgba(56,189,248,0.7)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      chamfer(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, c); ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      chamfer(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, c); ctx.stroke();
    }
    if (o.selected) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; chamfer(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, Math.max(2, c - 3)); ctx.stroke(); }
    if (text) label(ctx, text, r.x + r.w / 2, r.y + r.h / 2, { size: o.size || 16, align: 'center', color: textCol, stroke: K === 'dark' || o.disabled ? C.ink : 'rgba(2,6,23,0.65)', lw: 3 });
  }
  /** Nút đóng X — Đỏ rượu Ma Vương. */
  function closeX(ctx, r) {
    plank(ctx, r, '', 'wine');
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'square';
    const m = Math.round(r.w * 0.3);
    ctx.beginPath(); ctx.moveTo(r.x + m, r.y + m); ctx.lineTo(r.x + r.w - m, r.y + r.h - m); ctx.moveTo(r.x + r.w - m, r.y + m); ctx.lineTo(r.x + m, r.y + r.h - m); ctx.stroke();
    ctx.lineCap = 'butt';
    T.Input.addButton({ action: 'cancel', x: r.x, y: r.y, w: r.w, h: r.h });
  }
  function dim(ctx, a = 0.62) { ctx.fillStyle = `rgba(2,6,18,${a})`; ctx.fillRect(0, 0, Config.VIEW_W, Config.VIEW_H); }

  // =====================================================================
  //  ICON PIXEL 12×12 (k viền · m màu chính · w sáng · a nhấn · s bóng)
  // =====================================================================
  const GLYPH = {
    weapon: ['..........kk', '.........kwk', '........kwmk', '.......kwmk.', '......kwmk..', '..k..kwmk...', '..kkkwmk....', '...kamk.....', '..kaakk.....', '.kak.k......', 'kak.........', 'kk..........'],
    cloak: ['....kkkk....', '...kaaaak...', '..kmmaammk..', '..kmmmmmmk..', '.kmmmmmmmmk.', '.kmmwmmmmmk.', '.kmmwmmmmmk.', 'kmmmwmmmmmmk', 'kmmmmmmmmsmk', 'kmmmmmmmmsmk', 'ksmmsmmsmssk', '.kkkkkkkkkk.'],
    mask: ['............', '...kkkkkk...', '..kmmmmmmk..', '.kmwmmmmmmk.', '.kmmmmmmmmk.', '.kmkkmmkkmk.', '.kmkakkakmk.', '.kmmmmmmmmk.', '..kmmmmmmk..', '..kmmssmmk..', '...kkmmkk...', '.....kk.....'],
    boots: ['............', '...kkkkk....', '...kmwmk....', '...kmmmk....', '...kmmmk....', '...kmmmk....', '...kmmmkkk..', '..kmmmmmmmk.', '..kmmmmmmmmk', '..kaaaaaaaak', '..kssssssssk', '...kkkkkkkk.'],
    ring: ['....kkkk....', '...kaaaak...', '....kaak....', '..kkkkkkkk..', '.kmwk..kmmk.', 'kmwk....kmmk', 'kmk......kmk', 'kmk......kmk', 'kmmk....kmsk', '.kmmk..kmsk.', '..kkkkkkkk..', '............'],
    necklace: ['kk........kk', 'kmk......kmk', '.kmk....kmk.', '.kmk....kmk.', '..kmk..kmk..', '..kmk..kmk..', '...kmkkmk...', '....kaak....', '...kaaaak...', '...kawaak...', '....kaak....', '.....kk.....'],
    potion: ['....kkkk....', '....kwwk....', '....kmmk....', '...kkmmkk...', '..kaaaaaak..', '.kaawaaaaak.', '.kawaaaaaak.', '.kaaaaaaaak.', '.kaaaaaaaak.', '.ksaaaaaask.', '..kssssssk..', '...kkkkkk...'],
    crystal: ['.....kk.....', '....kwak....', '...kwaaak...', '..kwaaaaak..', '..kwaaaaak..', '.kwaaaamaak.', '.kwaaamaaak.', '..kaaamaak..', '..kaamaaak..', '...kamaak...', '....kaak....', '.....kk.....'],
    herb: ['............', '......kkk...', '.....kaaak..', '....kaawak..', '...kaaaak...', '..kaaaak....', '.kmaaak.....', '.kmkkk......', 'kmk.........', 'kk..........', '............', '............'],
    orb: ['....kkkk....', '..kkaaaakk..', '.kaawwaaaak.', '.kawwaaaaak.', 'kaawaaaaaaak', 'kaaaaaaamaak', 'kaaaaaaamaak', 'kaaaaaammaak', '.kaaammmaak.', '.ksaaaaaask.', '..kksssskk..', '....kkkk....'],
    material: ['............', '...kkkkkk...', '..kmmwmmmk..', '.kmwmmmmmsk.', '.kmmmmmmmsk.', '.kmmmmmmssk.', '.kkkkkkkkkk.', '.kaaaaaaaak.', '.kawaaaaaak.', '.kaaaaaaaak.', '.kkkkkkkkkk.', '............'],
    padlock: ['...kkkkkk...', '..kmmmmmmk..', '.kmk....kmk.', '.kmk....kmk.', '.kmk....kmk.', 'kkkkkkkkkkkk', 'kaaaaaaaaaak', 'kawaaakaaaak', 'kaaaaksaaaak', 'kaaaaksaaaak', 'kaaaaaaaaaak', 'kkkkkkkkkkkk'],
    fist: ['..kkkkkk....', '.kaakaakk...', 'kawakaakak..', 'kaaakaakaak.', 'kaaakaakaak.', 'kaaaaaaaaak.', 'kkaaaaaaaak.', 'kaaaaaaaaak.', '.kaaaaaaaak.', '.ksaaaaaask.', '..kkkkkkkk..', '............'],
    crown: ['............', 'k....kk....k', 'kk..kaak..kk', 'kak.kaak.kak', 'kaakkaakkaak', 'kaaaaaaaaaak', 'kaawaaaawaak', 'kaaaaaaaaaak', 'kmmmmmmmmmmk', 'kmwmmmmmmwmk', 'kkkkkkkkkkkk', '............'],
    spiral: ['..kkkkkkkk..', '.kmmmmmmmmk.', 'kmkkkkkkkkmk', 'kmkaaaaaakmk', 'kmkakkkkakmk', 'kmkakwwkakmk', 'kmkakwkkakmk', 'kmkakkkaakmk', 'kmkaaaaaakmk', 'kmkkkkkkkkmk', 'kmmmmmmmmmmk', 'kkkkkkkkkkkk'],
    sword: ['.....kk.....', '....kwak....', '....kwak....', '....kwak....', '....kwak....', '....kwak....', '..kkkwakkk..', '.kaaaaaaaak.', '..kkkmmkkk..', '....kmmk....', '....kaak....', '.....kk.....'],
    pickaxe: ['...kkkkkk...', '..kwmmmmmk..', '.kmk.kk.kmk.', '.kk..ka..kk.', '.....ka.....', '.....ka.....', '.....ka.....', '.....ka.....', '.....ka.....', '.....ka.....', '.....ks.....', '.....kk.....'],
    skull: ['..kkkkkkkk..', '.kwwwwwwwwk.', 'kwwwwwwwwwwk', 'kwkkwwwwkkwk', 'kwkkwwwwkkwk', 'kwwwwkkwwwwk', '.kwwwwwwwwk.', '..kwkwkwkwk.', '..kkkkkkkkk.', '............', '............', '............'],
    flag: ['.k..........', '.kkkkkkkk...', '.kaaaaaaak..', '.kawaaaaaak.', '.kaaaaaaak..', '.kaaaaaak...', '.kkkkkkk....', '.k..........', '.k..........', '.k..........', '.k..........', 'kkk.........'],
    scroll: ['.kkkkkkkkkk.', 'kwmmmmmmmmsk', '.kmmmmmmmmk.', '.kmkkkkkkmk.', '.kmmmmmmmmk.', '.kmkkkkkmmk.', '.kmmmmmmmmk.', '.kmkkkkkkmk.', '.kmmmmmmmmk.', 'kwmmmmmmmmsk', '.kkkkkkkkkk.', '............'],
    droplet: ['.....kk.....', '.....kk.....', '....kaak....', '....kaak....', '...kaaaak...', '..kawaaaak..', '..kawaaaak..', '.kaaaaaaaak.', '.kaaaaaaask.', '.kaaaaaassk.', '..kaassssk..', '...kkkkkk...'],
    info: ['...kkkkkk...', '..kwwwwwwk..', '.kwwwkkwwwk.', '.kwwwkkwwwk.', '.kwwwwwwwwk.', '.kwwwkkwwwk.', '.kwwwkkwwwk.', '.kwwwkkwwwk.', '.kwwwkkwwwk.', '..kwwwwwwk..', '...kkkkkk...', '............'],
  };
  function glyph(ctx, name, x, y, s, pal) {
    const rows = GLYPH[name];
    if (!rows) return;
    const P = { k: '#1a0f07', m: '#b8c4d8', w: '#ffffff', a: '#f5c242', s: '#5a4a3a', ...pal };
    for (let j = 0; j < rows.length; j++) {
      const r = rows[j];
      for (let i = 0; i < r.length; i++) {
        const c = r[i];
        if (c === '.' || c === ' ') continue;
        ctx.fillStyle = P[c] || P.m;
        ctx.fillRect(Math.round(x + i * s), Math.round(y + j * s), Math.ceil(s), Math.ceil(s));
      }
    }
  }
  const METALS = ['#b8c4d8', '#c89a5a', '#9a8ad0', '#7ac0b0', '#d0866a', '#8aa0c0'];
  function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  /**
   * Bước 15 — viền ô theo 7 bậc chuẩn nguyên tác Tensura:
   * Thường xám bạc · Đặc Biệt xanh lá · Hiếm xanh dương · Độc Nhất tím chàm · Truyền Thuyết vàng cam phát sáng ·
   * Thần Thoại đỏ hồng viền vàng kim · Khởi Nguyên trắng bạch kim viền cầu vồng phát sáng đa sắc.
   */
  const TIER = {
    normal: { bd: '#94A3B8', rank: 0 },
    special: { bd: '#22C55E', rank: 1 },
    rare: { bd: '#38BDF8', rank: 2 },
    unique: { bd: '#818CF8', rank: 3 },
    legend: { bd: '#F59E0B', rank: 4, glow: true },
    god: { bd: '#E11D48', rank: 5, glow: true, gold: true },
    genesis: { bd: '#F8FAFC', rank: 6, glow: true, rainbow: true },
  };
  // tương thích tên bậc cũ (thẻ nguyên liệu hiếm dùng lại kiểu ô)
  TIER.common = TIER.normal; TIER.elite = TIER.special; TIER.epic = TIER.unique; TIER.legendary = TIER.legend; TIER.mythic = TIER.god;
  function tierOf(g) {
    if (!g) return null;
    return TIER[T.Gear.norm(g.rarity)] || TIER.normal;
  }
  const RAINBOW = ['#F43F5E', '#F59E0B', '#FDE047', '#22C55E', '#38BDF8', '#818CF8', '#E879F9'];
  /** Viền cầu vồng chạy vòng quanh ô (Khởi Nguyên). */
  function rainbowStroke(ctx, x, y, w, h, lw) {
    const t = performance.now() / 900;
    const g = ctx.createLinearGradient(x + Math.cos(t) * w, y + Math.sin(t) * h, x + w - Math.cos(t) * w, y + h - Math.sin(t) * h);
    RAINBOW.forEach((c, i) => g.addColorStop(i / (RAINBOW.length - 1), c));
    ctx.strokeStyle = g; ctx.lineWidth = lw;
    ctx.strokeRect(x, y, w, h);
  }
  /** Ô vuông: nền chàm #0E1B30, viền màu phẩm chất, phát sáng VIỀN TRONG khi chọn hoặc món bậc cao. */
  function cell(ctx, r, o) {
    const tier = o.tier || { bd: '#1E3352', rank: -1 };
    ctx.save();
    if (tier.glow) {
      const k = 0.5 + 0.5 * Math.sin(performance.now() / 260);
      ctx.shadowColor = tier.bd;
      ctx.shadowBlur = 8 + 6 * k;
    }
    px(ctx, r.x, r.y, r.w, r.h, C.ink);
    ctx.shadowBlur = 0;
    px(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, o.bg || C.cell);
    // viền phẩm chất (Thần Thoại: thêm viền vàng kim · Khởi Nguyên: viền cầu vồng)
    if (tier.rainbow) rainbowStroke(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 2.5);
    else { ctx.strokeStyle = tier.bd; ctx.lineWidth = 2; ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); }
    if (tier.gold) { ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); }
    // inner glow
    const glow = o.selected || tier.rank >= 2;
    if (glow) {
      ctx.beginPath(); ctx.rect(r.x + 3, r.y + 3, r.w - 6, r.h - 6); ctx.clip();
      ctx.shadowColor = tier.rainbow ? RAINBOW[Math.floor(performance.now() / 250) % RAINBOW.length] : tier.bd;
      ctx.shadowBlur = o.selected ? 16 : tier.rank >= 4 ? 12 : 8;
      ctx.lineWidth = 6;
      ctx.strokeStyle = tier.rainbow ? ctx.shadowColor : tier.bd;
      ctx.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
    }
    ctx.restore();
    if (o.selected) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
    }
  }
  /** Icon của 1 món trang bị (vũ khí: ảnh vũ khí thật nếu có; còn lại: icon pixel theo ô). */
  function gearIcon(ctx, g, x, y, size) {
    const b = T.DataTables.equipment(g.base) || {};
    const slot = b.slot || 'weapon';
    const W = b.weaponSprite && T.AssetRegistry.getWeapon(b.weaponSprite);
    if (slot === 'weapon' && W && W.img) {
      ctx.imageSmoothingEnabled = false;
      const s = Math.floor(size / W.w) || 1;
      ctx.drawImage(W.img, x + (size - W.w * s) / 2, y + (size - W.h * s) / 2, W.w * s, W.h * s);
      return;
    }
    const metal = METALS[hashStr(g.base) % METALS.length];
    glyph(ctx, slot, x + (size - 12 * (size / 12)) / 2, y, size / 12, { m: metal, a: T.Gear.color(g), s: '#3a2a20' });
  }
  function itemIcon(ctx, id, def, x, y, size) {
    let gname = 'material', pal = {};
    if (def.type === 'consumable') { gname = 'potion'; pal = { a: id === 'full_potion' ? '#5ae07a' : id === 'magic_potion' ? '#5a8aff' : '#e24a5a', m: '#c8d8e8' }; }
    else if (id.startsWith('soul_') || id === 'demon_lord_soul' || id === 'labyrinth_core') { gname = 'orb'; pal = { a: id === 'demon_lord_soul' ? '#ff4a6a' : id === 'labyrinth_core' ? '#c8a0ff' : '#9a70ff', m: '#ffffff', s: '#3a1a5a' }; }
    else if (/crystal|stone|shard|scale/.test(id)) { gname = 'crystal'; pal = { a: id === 'magicule_stone' ? '#5ae0ff' : '#9ad0ff', m: '#2a6aa0' }; }
    else if (/herb/.test(id)) { gname = 'herb'; pal = { a: '#5ae05a', m: '#2a7a3a' }; }
    else pal = { m: METALS[hashStr(id) % METALS.length], a: '#d8b070' };
    glyph(ctx, gname, x, y, size / 12, pal);
  }

  // =====================================================================
  //  TÚI ĐỒ & TRANG BỊ
  // =====================================================================
  const BAG_TABS = [
    { id: 'gear', name: 'Trang Bị' },
    { id: 'mat', name: 'Nguyên liệu' },
    { id: 'use', name: 'Tiêu hao' },
    { id: 'store', name: 'Kho' },
    { id: 'soul', name: 'Thẻ Hồn' },
  ];
  const FILTERS = [
    { id: 'all', name: 'Tất cả', icon: 'grid' },
    { id: 'weapon', name: 'Vũ khí', icon: 'weapon' },
    { id: 'cloak', name: 'Áo', icon: 'cloak' },
    { id: 'mask', name: 'Mũ', icon: 'mask' },
    { id: 'boots', name: 'Giày', icon: 'boots' },
    { id: 'necklace', name: 'Dây chuyền', icon: 'necklace' },
    { id: 'ring', name: 'Nhẫn', icon: 'ring' },
  ];
  // Ô trang bị quanh nhân vật: trái (khóa · Dây chuyền · Nhẫn · Giày) — phải (Vũ khí phụ · Mũ/Mặt nạ · Áo choàng · Vũ khí)
  const SLOTS_L = ['lock', 'necklace', 'ring', 'boots'];
  const SLOTS_R = ['alt', 'mask', 'cloak', 'weapon'];
  // Bước 15: phân giải nhanh tối đa tới bậc (không bao giờ đụng Truyền Thuyết trở lên)
  const SALV_TIERS = [{ id: 'normal', name: 'Thường' }, { id: 'special', name: '≤ Đặc Biệt' }, { id: 'rare', name: '≤ Hiếm' }, { id: 'unique', name: '≤ Độc Nhất' }];
  const SORTS = [{ id: 'rarity', name: 'Phẩm chất ↓' }, { id: 'power', name: 'Lực chiến ↓' }, { id: 'new', name: 'Mới nhặt' }, { id: 'plus', name: 'Cường hoá ↓' }];
  // Bước 15: lọc theo 7 bậc phẩm chất
  const MIN_RAR = [{ id: null, name: 'Mọi phẩm chất' }, { id: 'special', name: '≥ Đặc Biệt' }, { id: 'rare', name: '≥ Hiếm' }, { id: 'unique', name: '≥ Độc Nhất' }, { id: 'legend', name: '≥ Truyền Thuyết' }, { id: 'god', name: '≥ Thần Thoại' }, { id: 'genesis', name: 'Khởi Nguyên' }];

  const L = {
    panel: { x: 10, y: 8, w: 940, h: 524 },
    tabs: { x: 22, y: 72, w: 130, h: 54, gap: 8 },
    mid: { x: 162, y: 64, w: 372, h: 458 },
    right: { x: 542, y: 64, w: 398, h: 458 },
    grid: { x: 556, y: 116, w: 372, h: 352, cell: 56, gap: 6, cols: 6 },
    slotL: 176, slotR: 464, slotY: [78, 142, 206, 270], slot: 56,
  };

  class BagPanel {
    constructor(tab = 0) {
      this.tab = tab;
      this.filter = 0;
      this.sort = 0;
      this.minRar = 0;
      this.sel = -1;
      this.tip = null; // { kind:'gear'|'item'|'skill'|'slot', it, rect }
      this.popup = null; // { type: 'filter'|'salvage'|'sets'|'stats'|'info', ... }
      this.scroll = 0;
      this.scrollT = 0;
      this.drag = null;
      this.r = {};
      this.salvTier = 1;
      this.confirm = null;
    }
    onOpen() { const G = T.GameState.data; G.ui.newEquip = false; G.ui.newItems = false; }
    onClose() { T.GameState.markItemsSeen(); T.PortraitLayer.hideAll(); }
    onCancel() {
      if (this.popup) { this._closePopup(); return true; }
      if (this.tip) { this.tip = null; return true; }
      return false;
    }
    _closePopup() { if (this.popup && this.popup.type === 'info') T.PortraitLayer.hideAll(); this.popup = null; }

    // ---------- Dữ liệu lưới ----------
    _list() {
      const G = T.GameState;
      const tab = BAG_TABS[this.tab].id;
      if (tab === 'gear') {
        const f = FILTERS[this.filter].id;
        const ro = T.Gear.RARITY_ORDER;
        const minR = MIN_RAR[this.minRar].id;
        let list = G.data.gear.filter((g) => !G.isEquipped(g.uid) && (f === 'all' || T.Gear.slotOf(g) === f) && (!minR || T.Gear.rank(g.rarity) >= T.Gear.rank(minR)));
        const s = SORTS[this.sort].id;
        const by = {
          rarity: (a, b) => T.Gear.rank(b.rarity) - T.Gear.rank(a.rarity) || T.Gear.power(b) - T.Gear.power(a),
          power: (a, b) => T.Gear.power(b) - T.Gear.power(a),
          new: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || G.data.gear.indexOf(b) - G.data.gear.indexOf(a),
          plus: (a, b) => (b.plus || 0) - (a.plus || 0) || T.Gear.rank(b.rarity) - T.Gear.rank(a.rarity),
        }[s];
        return list.sort(by).map((g) => ({ kind: 'gear', g }));
      }
      if (tab === 'store') return G.data.skills.absorbed.map((id) => ({ kind: 'skill', id, def: T.DataTables.skill(id) || {} }));
      const items = G.data.inventory.map((s) => ({ kind: 'item', id: s.id, qty: s.qty, def: T.DataTables.item(s.id) || {} }));
      const isSoul = (it) => it.id.startsWith('soul_') || it.id === 'demon_lord_soul' || it.id === 'labyrinth_core';
      if (tab === 'soul') return items.filter(isSoul);
      if (tab === 'use') return items.filter((it) => it.def.type === 'consumable');
      return items.filter((it) => it.def.type !== 'consumable' && !isSoul(it));
    }
    _cellRect(i) {
      const g = L.grid;
      const c = i % g.cols, row = Math.floor(i / g.cols);
      return { x: g.x + c * (g.cell + g.gap), y: g.y + 4 + row * (g.cell + g.gap) - this.scroll, w: g.cell, h: g.cell };
    }
    _maxScroll(n) {
      const g = L.grid;
      const rows = Math.ceil(n / g.cols);
      return Math.max(0, rows * (g.cell + g.gap) + 8 - g.h);
    }
    _ensureVisible(i) {
      const r = this._cellRect(i);
      const g = L.grid;
      const top = r.y + this.scroll - this.scroll; // vị trí theo scroll hiện tại
      if (top < g.y) this.scrollT -= g.y - top + 4;
      if (top + r.h > g.y + g.h) this.scrollT += top + r.h - (g.y + g.h) + 4;
    }

    // ---------- Hành động ----------
    _gearActs(g) {
      const G = T.GameState;
      const acts = [];
      const eq = G.isEquipped(g.uid);
      const slot = T.Gear.slotOf(g);
      const fitW = T.Gear.canRimuruUse(g); // Bước 13: khoá theo Định Hướng Tiến Hoá
      if (!eq || G.data.altWeapon === g.uid) acts.push({ label: 'Mặc', kind: 'orange', disabled: !fitW.ok, why: fitW.ok ? null : `Không hợp nhánh: ${fitW.short}. Phân giải hoặc giữ cho đồng hành.`, run: () => { if (G.equipGear(g.uid)) T.toast(`Đã mặc ${T.Gear.name(g)}`); this.tip = null; } });
      else acts.push({ label: 'Tháo', kind: 'wood', run: () => { if (G.data.equipment[slot] === g.uid) G.unequip(slot); this.tip = null; } });
      if (slot === 'weapon' && !eq) acts.push({ label: 'V.khí phụ', kind: 'wood', disabled: !fitW.ok, why: fitW.ok ? null : `Không hợp nhánh: ${fitW.short}.`, run: () => { if (G.setAltWeapon(g.uid)) T.toast('Đã đặt làm vũ khí phụ'); this.tip = null; } });
      const sv = T.Gear.salvageValue(g);
      const pricey = T.Gear.rank(g.rarity) >= T.Gear.rank('rare') || (g.plus || 0) > 0;
      acts.push({
        label: this.confirm === g.uid ? 'Chắc chắn?' : 'Phân giải', kind: 'brick', disabled: eq,
        run: () => {
          if (pricey && this.confirm !== g.uid) { this.confirm = g.uid; return; }
          this.confirm = null;
          const v = G.salvageGear(g.uid);
          if (v) T.toast(`Phân giải → +${v.magicules} Ma Tố${v.stones ? ` · +${v.stones} Đá Tinh Luyện` : ''}`);
          this.tip = null;
        },
      });
      return acts;
    }
    _itemActs(it) {
      const G = T.GameState;
      if (it.kind === 'skill') {
        if (it.def.type !== 'active') return [];
        return [0, 1, 2, 3].map((i) => ({ label: `Ô ${i + 1}${G.data.skills.hotbar[i] === it.id ? '✓' : ''}`, kind: G.data.skills.hotbar[i] === it.id ? 'orange' : 'wood', run: () => G.setHotbar(i, it.id) }));
      }
      if (it.def.type === 'consumable' && it.def.effect) {
        return [{ label: 'Dùng', kind: 'orange', run: () => {
          if (it.def.effect.hp) G.setHp(G.data.player.hp + it.def.effect.hp);
          if (it.def.effect.mp) G.setMp(G.data.player.mp + it.def.effect.mp);
          G.removeItem(it.id, 1);
          T.toast(`Đã dùng ${it.def.name}`);
          if (G.countItem(it.id) <= 0) this.tip = null;
        } }];
      }
      return [];
    }
    _openTip(it, rect) {
      this.confirm = null;
      this.tip = { it, rect };
    }
    _slotGear(id) {
      const G = T.GameState;
      if (id === 'alt') return G.getGear(G.data.altWeapon);
      if (id === 'lock') return null;
      return G.getGear(G.data.equipment[id]);
    }
    _quickSalvageList() {
      const G = T.GameState;
      const ro = T.Gear.RARITY_ORDER;
      const max = SALV_TIERS[this.salvTier].id;
      return G.data.gear.filter((g) => !G.isEquipped(g.uid) && T.Gear.rank(g.rarity) <= T.Gear.rank(max) && !(g.plus > 0));
    }

    // ---------- Cập nhật ----------
    update(dt, I) {
      const m = I.mouse;
      const list = this._list();
      // Cuộn mượt
      const maxS = this._maxScroll(list.length);
      if (m.wheel) { if (!this.popup) this.scrollT += m.wheel * 0.6; m.wheel = 0; }
      this.scrollT = Math.max(0, Math.min(maxS, this.scrollT));
      this.scroll += (this.scrollT - this.scroll) * Math.min(1, dt * 14);
      if (Math.abs(this.scrollT - this.scroll) < 0.3) this.scroll = this.scrollT;

      if (this.popup) return this._updatePopup(dt, I);

      // Phím tab 1–5 · mũi tên trong lưới · Enter
      for (let i = 0; i < BAG_TABS.length; i++) if (I.wasPressed(`Digit${i + 1}`)) this._setTab(i);
      // Q: đổi dạng Slime ↔ Người ngay trong Túi (ảnh Anime nền tự đổi theo) · [ ]: đổi nhân vật đang xem
      if (I.wasPressed('form')) { const G = T.GameState; if (G.canUseHumanForm() || G.data.player.form === 'human') T.toast(G.toggleForm() === 'human' ? '⟳ Dạng Người' : '⟳ Dạng Slime'); }
      if (I.wasPressed('BracketLeft')) this._cycleView(-1);
      if (I.wasPressed('BracketRight')) this._cycleView(1);
      const n = list.length;
      const mv = (d) => { this.sel = n ? Math.max(0, Math.min(n - 1, (this.sel < 0 ? 0 : this.sel + d))) : -1; this.tip = null; if (this.sel >= 0) this._ensureVisible(this.sel); };
      if (I.wasPressed('left')) mv(-1);
      if (I.wasPressed('right')) mv(1);
      if (I.wasPressed('up')) mv(-L.grid.cols);
      if (I.wasPressed('down')) mv(L.grid.cols);
      if (I.wasPressed('Enter') || I.wasPressed('Space')) {
        if (this.tip) { const a = this._tipActs()[0]; if (a && !a.disabled) a.run(); else if (a && a.why) T.toast(a.why, 2800); }
        else if (list[this.sel]) this._openTip(list[this.sel], this._cellRect(this.sel));
      }

      // Kéo để cuộn / nhả để chọn ô
      if (this.drag) {
        const dy = m.y - this.drag.y0;
        if (Math.abs(dy) > 6) this.drag.moved = true;
        if (this.drag.moved) this.scrollT = this.scroll = Math.max(0, Math.min(maxS, this.drag.s0 - dy));
        if (!m.down) {
          if (!this.drag.moved && this.drag.idx >= 0 && list[this.drag.idx]) {
            if (this.sel === this.drag.idx && this.tip) this.tip = null;
            else { this.sel = this.drag.idx; this._openTip(list[this.sel], this._cellRect(this.sel)); }
          }
          this.drag = null;
        }
        return;
      }
      if (!m.clicked) return;
      const r = this.r;
      // Tooltip
      if (this.tip) {
        const acts = this._tipActs();
        for (let i = 0; i < (r.tipBtn || []).length; i++) if (hit(r.tipBtn[i], m)) { if (acts[i] && !acts[i].disabled) acts[i].run(); else if (acts[i] && acts[i].why) T.toast(acts[i].why, 2800); return; }
        if (hit(r.tipBox, m)) return;
        this.tip = null;
      }
      r.tabs.forEach((t, i) => { if (hit(t, m)) this._setTab(i); });
      if (BAG_TABS[this.tab].id === 'gear') r.filters.forEach((t, i) => { if (hit(t, m)) { this.filter = i; this.sel = -1; this.scrollT = 0; } });
      if (hit(r.btnFilter, m)) { this.popup = { type: 'filter' }; return; }
      if (hit(r.btnSalvage, m)) { this.popup = { type: 'salvage' }; return; }
      if (hit(r.btnSets, m)) { this.popup = { type: 'sets' }; return; }
      if (hit(r.btnInfo, m)) { this.popup = { type: 'info' }; T.PortraitLayer.show('rimuru', 'left'); return; }
      if (hit(r.btnStats, m)) { this.popup = { type: 'stats' }; return; }
      if (hit(r.btnMail, m)) { T.UI.open(new T.Panels.JournalPanel()); return; }
      if (hit(r.viewPrev, m)) { this._cycleView(-1); return; }
      if (hit(r.viewNext, m)) { this._cycleView(1); return; }
      for (const s of r.slots) {
        if (!hit(s, m)) continue;
        if (s.id === 'lock') { T.toast('🔒 Ô phụ kiện — sẽ mở ở bản cập nhật sau'); return; }
        const g = this._slotGear(s.id);
        if (g) this._openTip({ kind: 'gear', g, slot: s.id }, s);
        else { this._setTab(0); this.filter = Math.max(0, FILTERS.findIndex((f) => f.id === (s.id === 'alt' ? 'weapon' : s.id))); T.toast(`Chọn ${s.name} trong túi để mặc`); }
        return;
      }
      if (hit(L.grid, m)) {
        let idx = -1;
        for (let i = 0; i < list.length; i++) if (hit(this._cellRect(i), m)) { idx = i; break; }
        this.drag = { y0: m.y, s0: this.scroll, moved: false, idx };
      }
    }
    _setTab(i) { this.tab = i; this.sel = -1; this.tip = null; this.scroll = this.scrollT = 0; }
    _tipActs() {
      const t = this.tip;
      if (!t) return [];
      return t.it.kind === 'gear' ? this._gearActs(t.it.g) : this._itemActs(t.it);
    }
    _updatePopup(dt, I) {
      const m = I.mouse;
      const p = this.popup;
      const r = this.r;
      if (!m.clicked) {
        if (p.type === 'salvage' && (I.wasPressed('Enter'))) this._doQuickSalvage();
        return;
      }
      if (r.popClose && hit(r.popClose, m)) { this._closePopup(); return; }
      for (const b of r.popBtns || []) if (hit(b, m)) { b.run(); return; }
      if (r.popBox && !hit(r.popBox, m)) this._closePopup();
    }
    _doQuickSalvage() {
      const G = T.GameState;
      let mag = 0, st = 0, n = 0;
      for (const g of this._quickSalvageList()) { const v = G.salvageGear(g.uid); if (v) { mag += v.magicules; st += v.stones || 0; n++; } }
      T.toast(n ? `Phân giải ${n} món → +${mag} Ma Tố${st ? ` · +${st} Đá Tinh Luyện` : ''}` : 'Không có món nào phù hợp.');
      this._closePopup();
      this.sel = -1;
    }

    // ---------- Vẽ ----------
    render(ctx) {
      const G = T.GameState;
      const p = L.panel;
      dim(ctx, 0.7);
      wood(ctx, p.x, p.y, p.w, p.h);
      this.r = { tabs: [], filters: [], slots: [] };
      this._topBar(ctx);
      this._leftTabs(ctx);
      this._middle(ctx);
      this._right(ctx);
      if (this.tip) this._tooltip(ctx);
      if (this.popup) this._popup(ctx);
      void G;
    }
    _topBar(ctx) {
      const G = T.GameState;
      // Thẻ tiêu đề "Túi"
      const t = { x: 18, y: 4, w: 138, h: 50 };
      plank(ctx, t, '', 'primary');
      label(ctx, 'Túi', t.x + t.w / 2, t.y + t.h / 2, { size: 28, align: 'center', color: '#FFFFFF', stroke: '#075985', lw: 4 });
      // 3 ô tài nguyên
      const res = [
        { icon: 'crystal', pal: { a: '#9fe8ff', m: '#2a6aa0' }, v: G.data.player.magicules, name: 'Ma Tố' },
        { icon: 'crystal', pal: { a: '#5ae0ff', m: '#1a8a9a', w: '#d0ffff' }, v: G.countItem('magicule_stone'), name: 'Đá Tinh Luyện' },
        { icon: 'orb', pal: { a: '#ffd84a', m: '#fff3a0', s: '#a06a10' }, v: G.data.player.gold, name: 'Vàng' },
      ];
      const fmt = (v) => (v >= 100000 ? `${Math.floor(v / 1000)}K` : `${v}`);
      res.forEach((r, i) => {
        const x = 432 + i * 142, y = 16;
        wood(ctx, x, y, 132, 32, { cut: 6, gold: false, grid: false });
        glyph(ctx, r.icon, x + 6, y + 4, 2, r.pal);
        label(ctx, fmt(r.v), x + 38, y + 16, { size: 16, color: '#FFFFFF', stroke: '#000' });
        ctx.font = `9px ${FONT}`;
        ctx.fillStyle = 'rgba(226,232,240,0.55)';
        ctx.textAlign = 'right';
        ctx.fillText(r.name, x + 126, y + 26);
      });
      // Nhật ký (thư) + X
      const mail = { x: 858, y: 12, w: 40, h: 40 };
      plank(ctx, mail, '', 'dark');
      ctx.strokeStyle = C.azureL; ctx.lineWidth = 2;
      ctx.strokeRect(mail.x + 8, mail.y + 11, 24, 18);
      ctx.beginPath(); ctx.moveTo(mail.x + 8, mail.y + 11); ctx.lineTo(mail.x + 20, mail.y + 21); ctx.lineTo(mail.x + 32, mail.y + 11); ctx.stroke();
      if (T.StoryEngine.currentObjective() && T.StoryEngine.currentObjective().state === 'claim') { px(ctx, mail.x + 30, mail.y - 2, 12, 12, '#000'); px(ctx, mail.x + 32, mail.y, 8, 8, '#e2263a'); }
      this.r.btnMail = mail;
      closeX(ctx, { x: 904, y: 10, w: 42, h: 42 });
    }
    _leftTabs(ctx) {
      const t = L.tabs;
      BAG_TABS.forEach((tb, i) => {
        const r = { x: t.x, y: t.y + i * (t.h + t.gap), w: t.w, h: t.h };
        plank(ctx, r, tb.name, i === this.tab ? 'tabOn' : 'tab', { size: 16 });
        if (i === this.tab) { px(ctx, r.x + r.w - 1, r.y + 10, 8, r.h - 20, C.azureL); px(ctx, r.x + r.w + 7, r.y + 14, 2, r.h - 28, C.gold); }
        this.r.tabs.push(r);
      });
      label(ctx, 'Phím 1–5', t.x + t.w / 2, t.y + 5 * (t.h + t.gap) + 6, { size: 10, align: 'center', color: 'rgba(226,232,240,0.6)', stroke: false });
    }
    _middle(ctx) {
      const G = T.GameState;
      const M = L.mid;
      const p = G.data.player;
      const V = this._viewed();
      const cx = M.x + M.w / 2, feet = M.y + 248;
      const t = performance.now() / 1000;
      // ── Khung Cột 2 cắt nội dung (≈ overflow:hidden; position:relative) — lớp 0..2 không bao giờ tràn sang tab / lưới ──
      px(ctx, M.x, M.y, M.w, M.h, C.ink);
      ctx.save();
      ctx.beginPath(); ctx.rect(M.x + 2, M.y + 2, M.w - 4, M.h - 4); ctx.clip();
      // Lớp 0 — nền đêm Ma Tố có chấm sao
      nightSky(ctx, M.x + 2, M.y + 2, M.w - 4, M.h - 4, 11);
      // Lớp 1 — Anime Standing Portrait nhịp thở (vẽ trên canvas nên không bắt sự kiện bấm: ≈ pointer-events:none)
      this._portrait(ctx, M, V.portraitId, t);
      // Lớp 2 — Chibi pixel cầm vũ khí động: vòng sáng Ma Tố cyan + bóng bầu dục sát chân
      const g = ctx.createRadialGradient(cx, feet - 70, 8, cx, feet - 70, 120);
      g.addColorStop(0, 'rgba(56,189,248,0.30)');
      g.addColorStop(0.55, 'rgba(56,189,248,0.10)');
      g.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 130, feet - 190, 260, 220);
      ctx.save();
      ctx.translate(cx, feet);
      ctx.scale(1, 0.28);
      const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, 74);
      rg.addColorStop(0, 'rgba(125,211,252,0.55)');
      rg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(125,211,252,${0.35 + 0.2 * Math.sin(t * 2.4)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      T.SpriteRenderer.drawActor(ctx, { modelId: V.model, x: cx, y: feet, scale: 6, view: 'front', state: 'idle', frame: Math.floor(t * 6) % 4, weaponSprite: V.weapon, showLabel: false });
      ctx.restore();
      // Lớp 3 — viền khung, ô trang bị, biển tên, cấp, lực chiến, nút (luôn trên cùng, bấm được)
      ctx.strokeStyle = C.azure; ctx.lineWidth = 2; ctx.strokeRect(M.x + 1, M.y + 1, M.w - 2, M.h - 2);
      goldCorners(ctx, M.x, M.y, M.w, M.h, 10);
      // Ô trang bị 2 bên
      const names = { lock: 'Ô phụ kiện', necklace: 'Dây chuyền', ring: 'Nhẫn', boots: 'Giày', alt: 'Vũ khí phụ', mask: 'Mũ/Mặt nạ', cloak: 'Áo choàng', weapon: 'Vũ khí' };
      const drawSlot = (id, x, y) => {
        const r = { x, y, w: L.slot, h: L.slot, id, name: names[id] };
        const gg = this._slotGear(id);
        if (id === 'lock') {
          px(ctx, x, y, r.w, r.h, '#000');
          px(ctx, x + 2, y + 2, r.w - 4, r.h - 4, '#3a3d48');
          px(ctx, x + 4, y + 4, r.w - 8, r.h - 8, '#2a2c34');
          glyph(ctx, 'padlock', x + 10, y + 10, 3, { m: '#8a8d98', a: '#a8abb6', w: '#d0d3dc', s: '#3a3d48', k: '#14151a' });
        } else {
          cell(ctx, r, { tier: gg ? tierOf(gg) : { bg: '#3a5a7a', bd: '#5a8ab0', hi: '#4a6a8a' }, selected: this.tip && this.tip.it.g === gg && gg });
          if (gg) gearIcon(ctx, gg, x + 4, y + 4, r.w - 8);
          else glyph(ctx, id === 'alt' ? 'weapon' : id, x + 10, y + 10, 3, { k: 'rgba(10,20,40,0.55)', m: 'rgba(200,220,255,0.28)', w: 'rgba(255,255,255,0.3)', a: 'rgba(200,220,255,0.35)', s: 'rgba(0,0,0,0.2)' });
          if (gg && gg.plus) label(ctx, `+${gg.plus}`, x + r.w - 5, y + r.h - 9, { size: 11, align: 'right', color: '#fff' });
          if (id === 'alt') label(ctx, 'Phụ', x + 5, y + 10, { size: 9, color: '#cfe0ff', stroke: '#000', lw: 2 });
        }
        this.r.slots.push(r);
      };
      SLOTS_L.forEach((id, i) => drawSlot(id, L.slotL, L.slotY[i]));
      SLOTS_R.forEach((id, i) => drawSlot(id, L.slotR, L.slotY[i]));
      // Biển gỗ tên + Nhánh Thức Tỉnh
      const plate = { x: cx - 142, y: M.y + 272, w: 284, h: 40 };
      wood(ctx, plate.x, plate.y, plate.w, plate.h);
      // đầu mũi tên kim loại 2 bên biển tên
      for (const sx of [plate.x - 9, plate.x + plate.w + 1]) { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(sx + 4, plate.y + 12); ctx.lineTo(sx + 8, plate.y + 20); ctx.lineTo(sx + 4, plate.y + 28); ctx.lineTo(sx, plate.y + 20); ctx.closePath(); ctx.fill(); }
      label(ctx, fit(ctx, V.name, plate.w - 70, 20), cx, plate.y + 20, { size: 20, align: 'center', color: '#FFFFFF' });
      // ◀ ▶ chuyển nhân vật đang xem (Rimuru ↔ đồng hành trong đội) — đổi Chibi + ảnh Anime nền
      const roster = this._roster();
      this.r.viewPrev = this.r.viewNext = null;
      if (roster.length > 1) {
        this.r.viewPrev = { x: plate.x + 6, y: plate.y + 6, w: 26, h: 28 };
        this.r.viewNext = { x: plate.x + plate.w - 32, y: plate.y + 6, w: 26, h: 28 };
        plank(ctx, this.r.viewPrev, '◀', 'dark', { size: 12 });
        plank(ctx, this.r.viewNext, '▶', 'dark', { size: 12 });
      }
      const role = !V.isPlayer && T.Gear.companionRole(V.id); // Bước 13: vai trò & loại vũ khí của đồng hành
      const aw = V.isPlayer ? (T.Prestige ? T.Prestige.label() : null) : role ? `${role.name} · ${role.types.map((x) => T.Gear.typeName(x)).join(' / ')}` : `Đồng hành · ${V.title || ''}`;
      const sub = { x: cx - 104, y: plate.y + 40, w: 208, h: 22 };
      plank(ctx, sub, '', 'dark');
      label(ctx, fit(ctx, `${aw || 'Chưa chọn Định Hướng Tiến Hoá'}${V.isPlayer && G.data.title ? ' · ' + G.data.title : ''}`, sub.w - 12, 11), cx, sub.y + 10, { size: 11, align: 'center', color: '#c4b5fd' });
      // Hàng đáy
      const by = M.y + 344;
      inset(ctx, M.x + 10, by, M.w - 20, M.h - (by - M.y) - 10, 'rgba(11,21,38,0.9)');
      // Huy hiệu cấp
      const bx = M.x + 26, bcy = by + 34;
      ctx.save();
      ctx.translate(bx + 40, bcy);
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-30, -20); ctx.lineTo(30, -20); ctx.lineTo(44, 0); ctx.lineTo(30, 20); ctx.lineTo(-30, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C.azure;
      ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-28, -17); ctx.lineTo(28, -17); ctx.lineTo(40, 0); ctx.lineTo(28, 17); ctx.lineTo(-28, 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0B1526';
      ctx.fillRect(-24, -12, 48, 24);
      ctx.restore();
      label(ctx, 'Cấp', bx + 40, bcy - 28, { size: 13, align: 'center', color: C.gold });
      label(ctx, `${p.level}`, bx + 40, bcy + 1, { size: 18, align: 'center', color: '#fff' });
      // Lực chiến
      glyph(ctx, 'fist', bx + 104, bcy - 14, 2.4, { a: '#e2263a', w: '#ff8a8a', s: '#7a0a14' });
      label(ctx, `${T.Gear.playerPower()}`, bx + 140, bcy + 1, { size: 26, color: '#ffd84a', stroke: '#4a1a04', lw: 4 });
      // 2 nút icon nhỏ + Thuộc tính
      const iy = by + 70;
      const ib = (x, name, gname, pal) => {
        const r = { x, y: iy, w: 58, h: 42 };
        glyph(ctx, gname, x + 17, iy, 2, pal);
        label(ctx, name, x + 29, iy + 34, { size: 11, align: 'center', color: '#E2E8F0', stroke: '#000', lw: 2 });
        return r;
      };
      this.r.btnSets = ib(M.x + 20, 'Khế Ước', 'crown', { a: '#c890ff', m: '#8a5ad0', w: '#f0d8ff' });
      this.r.btnInfo = ib(M.x + 84, 'Thông tin', 'info', { w: '#ffe08a', k: '#6a3a08' });
      const sets = T.Gear.activeSets();
      const nSet = Object.keys(sets).length;
      if (nSet) { px(ctx, M.x + 64, iy - 4, 14, 14, '#000'); px(ctx, M.x + 66, iy - 2, 10, 10, '#5ae05a'); label(ctx, `${nSet}`, M.x + 71, iy + 3, { size: 9, align: 'center', color: '#000', stroke: false }); }
      const st = { x: M.x + M.w - 158, y: iy - 2, w: 140, h: 42 };
      plank(ctx, st, 'Thuộc tính', 'orange', { size: 17 });
      this.r.btnStats = st;
    }
    // ---------- Nhân vật đang xem (Bước 8.4) ----------
    _roster() {
      const G = T.GameState;
      const list = [{ id: 'rimuru' }];
      for (const id of G.data.party || []) if (T.DataTables.character(id)) list.push({ id });
      return list;
    }
    /** { model, weapon, name, title, portraitId|null, isPlayer } của nhân vật đang xem. */
    _viewed() {
      const G = T.GameState;
      const roster = this._roster();
      this.viewIdx = Math.min(this.viewIdx || 0, roster.length - 1);
      const cur = roster[this.viewIdx];
      if (cur.id === 'rimuru') {
        const p = G.data.player;
        const human = p.form === 'human';
        const wb = G.weaponBase();
        const c = T.DataTables.character('rimuru') || {};
        return {
          isPlayer: true,
          model: human ? 'rimuru_human' : 'rimuru_slime',
          weapon: human ? (wb && wb.formRestriction !== 'slime' ? wb.weaponSprite || null : null) : 'rimuru_water_blade',
          name: !p.name || p.name === 'Rimuru' ? 'Rimuru Tempest' : p.name,
          // Dạng Người có ảnh Anime; dạng Slime chưa có ảnh riêng → ẩn lớp Anime (form.portrait)
          portraitId: human ? c.portraitId || null : (c.slimePortraitId || null),
        };
      }
      const c = T.DataTables.character(cur.id) || {};
      const model = T.Naming.modelFor(cur.id);
      const named = T.DataTables.isNamed(cur.id, G.data.storyFlags);
      return {
        isPlayer: false, id: cur.id, model, weapon: T.AssetRegistry.weaponForOwner(model),
        name: T.Naming.displayName(cur.id), title: c.title,
        portraitId: named ? c.portraitId || null : null, // chưa Đặt Tên → chưa mở Standing Portrait
      };
    }
    /**
     * Lớp 1: ảnh Anime nhịp thở (sprite sheet 24 khung @10 FPS; thiếu sheet → ảnh tĩnh + nhịp thở tổng hợp).
     * Cao ~92% khung, căn giữa, dịch lên trên; opacity 0.75; mask dọc: rõ tới 62% → tan hết ở 96%.
     */
    _portrait(ctx, M, portraitId, t) {
      const P = portraitId && T.AssetRegistry.getPortrait(portraitId);
      if (!P) return;
      const sheet = P.sheet;
      const url = sheet ? sheet.url : P.staticUrl || P.url;
      this._pimg = this._pimg || {};
      let im = this._pimg[url];
      if (!im) { im = this._pimg[url] = new Image(); im.src = url; }
      if (!im.complete || !im.naturalWidth) return;
      let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight, breathe = 1;
      if (sheet) {
        const f = Math.floor(t * sheet.fps) % sheet.frames;
        sw = sheet.fw; sh = sheet.fh;
        sx = (f % sheet.cols) * sw; sy = Math.floor(f / sheet.cols) * sh;
      } else breathe = 1 + 0.012 * Math.sin((t * Math.PI * 2) / 2.4);
      const dh = Math.round(M.h * 0.92), dw = Math.round((dh * sw) / sh);
      // offscreen để áp mask-image dọc rồi vẽ với opacity 0.75
      const oc = (this._pcan = this._pcan || document.createElement('canvas'));
      if (oc.width !== dw || oc.height !== dh) { oc.width = dw; oc.height = dh; }
      const o = oc.getContext('2d');
      o.globalCompositeOperation = 'source-over';
      o.clearRect(0, 0, dw, dh);
      o.imageSmoothingEnabled = true;
      o.save();
      o.translate(dw / 2, dh);
      o.scale(1, breathe);
      o.drawImage(im, sx, sy, sw, sh, -dw / 2, -dh, dw, dh);
      o.restore();
      o.globalCompositeOperation = 'destination-in';
      const mg = o.createLinearGradient(0, 0, 0, dh);
      mg.addColorStop(0, 'rgba(0,0,0,1)');
      mg.addColorStop(0.62, 'rgba(0,0,0,1)');
      mg.addColorStop(0.96, 'rgba(0,0,0,0)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      o.fillStyle = mg;
      o.fillRect(0, 0, dw, dh);
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.drawImage(oc, Math.round(M.x + (M.w - dw) / 2), Math.round(M.y + M.h * 0.015));
      ctx.restore();
    }
    _cycleView(d) {
      const n = this._roster().length;
      this.viewIdx = ((this.viewIdx || 0) + d + n) % n;
    }

    _right(ctx) {
      const R = L.right;
      const tab = BAG_TABS[this.tab].id;
      wood(ctx, R.x, R.y, R.w, R.h);
      // Hàng lọc
      if (tab === 'gear') {
        FILTERS.forEach((f, i) => {
          const r = { x: R.x + 12 + i * 54, y: R.y + 8, w: 50, h: 38 };
          const on = i === this.filter;
          plank(ctx, r, '', on ? 'primary' : 'dark');
          const pal = on ? { k: '#020617', m: '#ffffff', w: '#ffffff', a: '#ffffff', s: '#bae6fd' } : { k: '#020617', m: '#7DD3FC', w: '#E2E8F0', a: '#7DD3FC', s: '#1E3352' };
          if (f.icon === 'grid') { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) px(ctx, r.x + 13 + a * 9, r.y + 7 + b * 9, 7, 7, on ? '#ffffff' : '#7DD3FC'); }
          else glyph(ctx, f.icon, r.x + 13, r.y + 7, 2, pal);
          this.r.filters.push(r);
        });
      } else {
        inset(ctx, R.x + 12, R.y + 8, R.w - 24, 38, '#0E1B30');
        label(ctx, `${BAG_TABS[this.tab].name} · ${this._list().length} ${tab === 'store' ? 'kỹ năng (Dạ Dày — gắn vào ô)' : 'loại'}`, R.x + 24, R.y + 27, { size: 14, color: '#E2E8F0' });
      }
      // Lưới
      const g = L.grid;
      inset(ctx, g.x - 6, g.y - 4, g.w + 12, g.h + 8, '#0E1B30');
      const list = this._list();
      ctx.save();
      ctx.beginPath();
      ctx.rect(g.x - 4, g.y - 2, g.w + 8, g.h + 4);
      ctx.clip();
      const rowsVisible = Math.ceil(g.h / (g.cell + g.gap)) + 2;
      const first = Math.max(0, Math.floor(this.scroll / (g.cell + g.gap)) * g.cols);
      const totalCells = Math.max(list.length, Math.ceil(g.h / (g.cell + g.gap)) * g.cols);
      for (let i = first; i < Math.min(totalCells, first + rowsVisible * g.cols); i++) {
        const r = this._cellRect(i);
        const it = list[i];
        if (!it) { px(ctx, r.x, r.y, r.w, r.h, '#0a1424'); px(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, '#0E1B30'); continue; }
        const sel = i === this.sel;
        if (it.kind === 'gear') {
          cell(ctx, r, { tier: tierOf(it.g), selected: sel });
          gearIcon(ctx, it.g, r.x + 4, r.y + 4, r.w - 8);
          if (T.Gear.rank(it.g.rarity) >= 5 && it.g.ilv) label(ctx, `LV${it.g.ilv}`, r.x + r.w / 2, r.y + r.h / 2, { size: 15, align: 'center', color: it.g.rarity === 'genesis' ? '#F8FAFC' : '#FB7185', stroke: '#2a0004', lw: 3 });
          if (it.g.plus) label(ctx, `+${it.g.plus}`, r.x + r.w - 5, r.y + r.h - 9, { size: 11, align: 'right', color: '#fff' });
          if (T.Gear.isUpgrade(it.g)) {
            // mũi tên xanh lá "mạnh hơn"
            const ax = r.x + r.w - 14, ay = r.y + 2;
            px(ctx, ax + 3, ay + 6, 6, 8, '#0a3a0a'); px(ctx, ax, ay + 4, 12, 4, '#0a3a0a'); px(ctx, ax + 2, ay + 1, 8, 4, '#0a3a0a');
            px(ctx, ax + 4, ay + 6, 4, 7, '#3ae04a'); px(ctx, ax + 1, ay + 5, 10, 2, '#3ae04a'); px(ctx, ax + 3, ay + 2, 6, 3, '#3ae04a'); px(ctx, ax + 5, ay, 2, 2, '#3ae04a');
          }
          if (it.g.isNew) { px(ctx, r.x + 3, r.y + 3, 7, 7, '#000'); px(ctx, r.x + 4, r.y + 4, 5, 5, '#ffe14a'); }
          if (!T.Gear.canRimuruUse(it.g).ok) { // Bước 13: nhãn đỏ nhỏ ở góc ô
            px(ctx, r.x + 1, r.y + r.h - 13, r.w - 2, 12, 'rgba(127,29,29,0.92)');
            px(ctx, r.x + 1, r.y + r.h - 13, r.w - 2, 1, '#FB7185');
            ctx.font = `bold 7.5px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFE4E6';
            ctx.fillText('Không hợp nhánh', r.x + r.w / 2, r.y + r.h - 6.5);
          }
        } else if (it.kind === 'skill') {
          cell(ctx, r, { tier: { bg: '#1a2a4a', bd: it.def.color || '#5a8aff', hi: '#24365a' }, selected: sel });
          { const ic = T.HudIcons.forSkill({ ...it.def, id: it.id }); T.HudIcons.draw(ctx, ic.name, r.x + r.w / 2, r.y + r.h / 2, 30, { tint: ic.tint }); } // Bước 13: icon vector
          const hb = T.GameState.data.skills.hotbar.indexOf(it.id);
          if (hb >= 0) label(ctx, `${hb + 1}`, r.x + r.w - 6, r.y + 10, { size: 11, align: 'right', color: '#ffd84a', stroke: '#000', lw: 2 });
        } else {
          const soul = it.id === 'demon_lord_soul' ? TIER.mythic : it.id.startsWith('soul_') ? TIER.legendary : it.id === 'labyrinth_core' ? TIER.legendary : it.def.type === 'consumable' ? TIER.elite : TIER.common;
          cell(ctx, r, { tier: soul, selected: sel });
          itemIcon(ctx, it.id, it.def, r.x + 8, r.y + 6, r.w - 16);
          label(ctx, `×${it.qty}`, r.x + r.w - 5, r.y + r.h - 9, { size: 11, align: 'right', color: '#fff' });
        }
      }
      ctx.restore();
      // Thanh cuộn
      const maxS = this._maxScroll(list.length);
      if (maxS > 0) {
        const th = Math.max(30, (g.h * g.h) / (g.h + maxS));
        const ty = g.y + (g.h - th) * (this.scroll / maxS);
        px(ctx, g.x + g.w + 2, g.y, 4, g.h, 'rgba(0,0,0,0.3)');
        px(ctx, g.x + g.w + 2, ty, 4, th, '#38BDF8');
      }
      if (!list.length) label(ctx, tab === 'gear' ? 'Không có trang bị phù hợp bộ lọc.' : 'Trống.', g.x + g.w / 2, g.y + 60, { size: 13, align: 'center', color: '#CBD5E1' });
      // Nút đáy
      this.r.btnFilter = { x: R.x + 14, y: R.y + R.h - 48, w: 182, h: 40 };
      this.r.btnSalvage = { x: R.x + R.w - 196, y: R.y + R.h - 48, w: 182, h: 40 };
      plank(ctx, this.r.btnFilter, 'Lọc', 'orange', { size: 18 });
      plank(ctx, this.r.btnSalvage, 'Phân giải', 'brick', { size: 18 });
    }

    _tooltip(ctx) {
      const t = this.tip;
      const it = t.it;
      const w = 262;
      let lines = [];
      let title = '', col = '#fff', sub = '';
      if (it.kind === 'gear') {
        const g = it.g;
        title = T.Gear.name(g); col = T.Gear.color(g);
        sub = `${T.Gear.rarity(g.rarity).name} · ${(T.DataTables.equipmentSlots()[T.Gear.slotOf(g)] || {}).name}${g.ilv ? ` · Lv${g.ilv}` : ''}`;
        lines.push({ t: T.Gear.statText(g).join(' · '), c: '#9af0b0' });
        const eff = T.Gear.effectText(g); // Bước 15: hiệu ứng đặc biệt (Truyền Thuyết trở lên)
        if (eff) lines.push({ t: `★ ${eff}`, c: T.Gear.color(g) });
        lines.push({ t: `Cường hoá +${g.plus || 0} / tối đa +${T.Gear.enhanceMax(g)}`, c: '#94A3B8' });
        const cur = T.GameState.getGear(T.GameState.data.equipment[T.Gear.slotOf(g)]);
        if (!T.GameState.isEquipped(g.uid)) {
          const d = T.Gear.power(g) - T.Gear.power(cur);
          lines.push({ t: `Lực chiến ${T.Gear.power(g)} (${d >= 0 ? '▲ +' : '▼ '}${d} so với đồ đang mặc)`, c: d > 0 ? '#5ae05a' : '#ff8a8a' });
        } else lines.push({ t: `Lực chiến ${T.Gear.power(g)} · ĐANG MẶC`, c: '#ffd84a' });
        for (const s of g.sigils) { const d = T.Gear.setDef(s); if (d) lines.push({ t: `${d.icon} ${d.name}${g.fixed === s ? ' (cố định)' : ''}`, c: d.color }); }
        const wt = T.Gear.weaponType(g);
        if (wt) { // Bước 13: loại vũ khí · đồng hành hợp · khoá theo nhánh
          lines.push({ t: `Loại: ${T.Gear.typeName(wt)}`, c: '#7DD3FC' });
          const cs = T.Gear.companionsFor(wt);
          if (cs.length) lines.push({ t: `Đồng hành hợp: ${cs.join(', ')}`, c: '#94A3B8' });
          const fw = T.Gear.canRimuruUse(g);
          if (!fw.ok) lines.push({ t: `Không hợp nhánh: ${fw.reason}`, c: '#FB7185' });
        }
      } else if (it.kind === 'skill') {
        title = `${it.def.name || it.id}`; col = '#9fe3ff';
        sub = it.def.type === 'active' ? `Chủ động · ${it.def.mpCost} MP · hồi ${it.def.cooldown}s` : it.def.type === 'unique' ? 'Kỹ năng Độc nhất' : 'Nội tại';
        if (it.def.description) lines.push({ t: it.def.description, c: '#e8eeff' });
        if (it.def.type === 'active') lines.push({ t: 'Gắn vào ô thanh kỹ năng:', c: '#ffd84a' });
      } else {
        title = it.def.name || it.id; col = '#ffe9a0';
        sub = `${it.def.type === 'consumable' ? 'Tiêu hao' : it.id.startsWith('soul_') || it.id === 'demon_lord_soul' ? 'Thẻ Hồn' : 'Nguyên liệu'} · ×${it.qty}`;
        if (it.def.description) lines.push({ t: it.def.description, c: '#e8eeff' });
        if (it.def.effect) lines.push({ t: `Hiệu quả: ${Object.entries(it.def.effect).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(', ')}`, c: '#9af0b0' });
      }
      // đo chiều cao
      ctx.font = `12px ${FONT}`;
      const wrap = (s) => { const out = []; let cur = ''; for (const wd of s.split(' ')) { const tst = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tst).width > w - 24 && cur) { out.push(cur); cur = wd; } else cur = tst; } if (cur) out.push(cur); return out; };
      const wrapped = [];
      for (const l of lines) for (const s of wrap(l.t)) wrapped.push({ t: s, c: l.c });
      const acts = this._tipActs();
      const h = 52 + wrapped.length * 16 + (acts.length ? 48 : 8);
      // Đặt cạnh ô (bên trái lưới / bên phải ô trang bị nhân vật)
      let x = t.rect.x - w - 10;
      if (x < 160) x = t.rect.x + t.rect.w + 10;
      let y = Math.max(60, Math.min(Config.VIEW_H - h - 10, t.rect.y - 10));
      const box = { x, y, w, h };
      px(ctx, x - 3, y - 3, w + 6, h + 6, '#000');
      px(ctx, x, y, w, h, '#0B1526'); // Bước 13: nền kính Tempest Azure
      px(ctx, x, y, w, 3, col);
      label(ctx, fit(ctx, title, w - 20, 15), x + 12, y + 18, { size: 15, color: col, stroke: '#000' });
      label(ctx, fit(ctx, sub, w - 20, 11, false), x + 12, y + 37, { size: 11, bold: false, color: '#94A3B8', stroke: false });
      wrapped.forEach((l, i) => label(ctx, l.t, x + 12, y + 58 + i * 16, { size: 12, bold: false, color: l.c, stroke: false }));
      this.r.tipBtn = [];
      if (acts.length) {
        const bw = Math.min(78, (w - 16 - (acts.length - 1) * 6) / acts.length);
        acts.forEach((a, i) => {
          const r = { x: x + 8 + i * (bw + 6), y: y + h - 42, w: bw, h: 34 };
          plank(ctx, r, a.label, a.kind, { size: 12, disabled: a.disabled });
          this.r.tipBtn.push(r);
        });
      }
      this.r.tipBox = box;
    }

    _popup(ctx) {
      const G = T.GameState;
      const p = this.popup;
      dim(ctx, 0.5);
      const box = p.type === 'info' ? { x: 400, y: 70, w: 520, h: 400 } : { x: 210, y: 70, w: 540, h: 400 };
      wood(ctx, box.x, box.y, box.w, box.h);
      inset(ctx, box.x + 12, box.y + 50, box.w - 24, box.h - 62, '#0E1B30');
      const titles = { filter: 'Lọc & Sắp xếp', salvage: 'Phân giải nhanh', sets: 'Khế Ước — Bộ Fatebound', stats: 'Thuộc tính chi tiết', info: 'Thông tin nhân vật' };
      label(ctx, titles[p.type], box.x + 18, box.y + 26, { size: 19, color: '#FFFFFF' });
      const cl = { x: box.x + box.w - 44, y: box.y + 6, w: 36, h: 36 };
      closeX(ctx, cl);
      this.r.popBox = box;
      this.r.popClose = cl;
      this.r.popBtns = [];
      const ix = box.x + 26, iy = box.y + 66, iw = box.w - 52;
      const btn = (r, text, kind, run, o) => { plank(ctx, r, text, kind, o); this.r.popBtns.push({ ...r, run }); };
      if (p.type === 'filter') {
        label(ctx, 'Sắp xếp', ix, iy + 8, { size: 14, color: '#ffd84a' });
        SORTS.forEach((s, i) => btn({ x: ix + (i % 2) * 248, y: iy + 22 + Math.floor(i / 2) * 44, w: 238, h: 38 }, s.name, i === this.sort ? 'orange' : 'wood', () => { this.sort = i; this.scrollT = 0; }, { size: 14 }));
        label(ctx, 'Phẩm chất tối thiểu', ix, iy + 128, { size: 14, color: '#ffd84a' });
        MIN_RAR.forEach((s, i) => btn({ x: ix + (i % 3) * 164, y: iy + 142 + Math.floor(i / 3) * 44, w: 156, h: 38 }, s.name, i === this.minRar ? 'orange' : 'wood', () => { this.minRar = i; this.scrollT = 0; }, { size: 13 }));
        btn({ x: box.x + box.w - 200, y: box.y + box.h - 58, w: 180, h: 42 }, 'Xong', 'orange', () => this._closePopup(), { size: 16 });
      } else if (p.type === 'salvage') {
        label(ctx, 'Phân rã các món CHƯA MẶC, chưa cường hoá, phẩm chất:', ix, iy + 8, { size: 13, color: '#CBD5E1', stroke: false });
        SALV_TIERS.forEach((s, i) => btn({ x: ix + i * 124, y: iy + 24, w: 118, h: 40 }, s.name, i === this.salvTier ? 'orange' : 'wood', () => { this.salvTier = i; }, { size: 13, color: s.color }));
        const ls = this._quickSalvageList();
        let mag = 0, st = 0;
        for (const g of ls) { const v = T.Gear.salvageValue(g); mag += v.magicules; st += v.stones || 0; }
        label(ctx, `${ls.length} món → +${mag} Ma Tố${st ? ` · +${st} Đá Tinh Luyện` : ''}`, ix, iy + 92, { size: 18, color: '#ffd84a' });
        ls.slice(0, 18).forEach((g, i) => {
          const r = { x: ix + (i % 9) * 52, y: iy + 116 + Math.floor(i / 9) * 52, w: 46, h: 46 };
          cell(ctx, r, { tier: tierOf(g) });
          gearIcon(ctx, g, r.x + 4, r.y + 4, r.w - 8);
        });
        if (ls.length > 18) label(ctx, `… và ${ls.length - 18} món khác`, ix, iy + 232, { size: 12, color: '#94A3B8', stroke: false });
        btn({ x: box.x + box.w - 220, y: box.y + box.h - 58, w: 200, h: 42 }, `Phân giải (${ls.length})`, 'brick', () => this._doQuickSalvage(), { size: 16, disabled: !ls.length });
      } else if (p.type === 'sets') {
        const counts = T.Gear.setCounts(G.equippedGear());
        T.Gear.setIds().forEach((sid, i) => {
          const d = T.Gear.setDef(sid);
          const n = counts[sid] || 0;
          const y = iy + i * 50;
          px(ctx, ix - 6, y - 4, iw + 12, 46, n >= 2 ? 'rgba(56,189,248,0.12)' : 'rgba(0,0,0,0.25)');
          label(ctx, `${d.icon} ${d.name}${d.rare ? ' (hiếm)' : ''}`, ix, y + 8, { size: 14, color: n >= 2 ? d.color : '#94A3B8' });
          label(ctx, `${n}/3`, ix + iw, y + 8, { size: 14, align: 'right', color: n >= 3 ? '#5ae05a' : n >= 2 ? '#ffd84a' : '#94A3B8' });
          label(ctx, fit(ctx, `2: ${d.tiers['2'].desc} · 3: ${d.tiers['3'].desc}`, iw, 11, false), ix, y + 28, { size: 11, bold: false, color: n >= 2 ? '#E2E8F0' : '#64748b', stroke: false });
        });
      } else if (p.type === 'stats') {
        const s = G.getStats();
        const P = T.Prestige;
        const pct = (v) => `${Math.round(v * 100)}%`;
        const rows = [
          ['HP tối đa', s.maxHp], ['MP tối đa', s.maxMp], ['Tấn công', s.atk], ['Phòng thủ', s.def],
          ['Chí mạng', pct(s.crit || 0)], ['Sức mạnh kỹ năng', `+${pct(s.skillPower || 0)}`], ['Tốc đánh', `+${pct(s.attackSpeed || 0)}`], ['Tốc chạy', `×${(s.spd || 1).toFixed(2)}`],
          ['Cận chiến', `×${P.mult('meleeMult').toFixed(2)}`], ['Kỹ năng', `×${P.mult('skillMult').toFixed(2)}`], ['Hồi chiêu', `×${P.cdMult().toFixed(2)}`], ['Ngưỡng Thôn Phệ', pct(P.executeRatio())],
          ['Hồi khi Thôn Phệ', pct(P.devourHeal())], ['Hút máu', pct(P.add('lifesteal'))], ['Hồi MP/giây', `+${2 + (s.mpRegen || 0) + P.add('mpRegen')}`], ['Lực chiến', T.Gear.playerPower()],
        ];
        rows.forEach(([k, v], i) => {
          const x = ix + (i % 2) * (iw / 2 + 6), y = iy + 6 + Math.floor(i / 2) * 36;
          px(ctx, x - 4, y - 8, iw / 2 - 6, 30, i % 4 < 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.15)');
          label(ctx, k, x + 4, y + 7, { size: 13, color: '#CBD5E1', stroke: false, bold: false });
          label(ctx, `${v}`, x + iw / 2 - 18, y + 7, { size: 15, align: 'right', color: '#ffd84a' });
        });
      } else if (p.type === 'info') {
        const pr = T.Prestige;
        const lines = [
          ['Tên', 'Rimuru Tempest'], ['Danh hiệu', G.data.title || '—'], ['Cấp', G.data.player.level], ['Dạng', G.data.player.form === 'human' ? 'Người' : 'Slime'],
          ['Nhánh cơ bản', (pr.baseDef() || {}).name || '—'], ['Thức Tỉnh', (pr.awakeningDef() || {}).name || '—'],
          ['Đồng hành', (G.data.party || []).map((id) => T.Naming.displayName(id)).join(', ') || '—'],
          ['Kỹ năng', `${G.data.skills.absorbed.length} đã Thôn Phệ`], ['Mê Cung', T.Endgame ? `Tầng ${T.Endgame.state().labyrinth.best}` : '—'],
          ['Thời gian chơi', `${Math.floor((G.data.meta.playtime || 0) / 3600)} giờ ${Math.floor(((G.data.meta.playtime || 0) % 3600) / 60)} phút`],
        ];
        lines.forEach(([k, v], i) => {
          const y = iy + 4 + i * 31;
          label(ctx, k, ix, y + 8, { size: 13, color: '#94A3B8', stroke: false, bold: false });
          label(ctx, fit(ctx, `${v}`, iw - 130, 14), ix + 130, y + 8, { size: 14, color: '#FFFFFF' });
        });
      }
    }
  }

  // =====================================================================
  //  CỔNG THÁM HIỂM — Con Đường Thám Hiểm
  // =====================================================================
  const EX_TABS = [
    { id: 'adv', name: 'Mạo Hiểm', icon: 'sword', pal: {} },
    { id: 'chal', name: 'Khiêu Chiến', icon: 'skull', pal: {} },
    { id: 'res', name: 'Tài Nguyên', icon: 'crystal', pal: { a: '#5ae0ff', m: '#1a8a9a' } },
  ];

  class ExplorePanel {
    constructor(tab = 0) { this.tab = tab; this.sel = 0; this.r = {}; }
    _cards() {
      const G = T.GameState;
      const E = T.Endgame;
      const P = T.Panels;
      const open = (make) => () => T.UI.open(make());
      const labLock = !G.meets({ chapterCleared: 6 }) ? 'Hoàn thành Chương 6 mở khóa' : null;
      const raidLv = ((E.raidCfg().unlock || {}).level) || 50;
      const raidLock = !E.raidUnlocked() ? `Đạt cấp ${raidLv} mở khóa` : null;
      const ch = G.data.progress;
      const totalStages = T.DataTables.chapterNumbers().reduce((n, c) => n + ((T.DataTables.chapterDef(c) || {}).stages || []).length, 0);
      const cleared = Object.keys(ch.clearedStages || {}).filter((k) => T.DataTables.stage(k)).length;
      const tab = EX_TABS[this.tab].id;
      if (tab === 'adv') return [
        { title: 'Thám Hiểm Thế Giới', desc: 'Khám phá Rừng Jura qua 6 Chương', emblem: 'sword', emblem2: 'droplet', color: '#38BDF8', glow: '#0284C7', bg: '#04192a', status: `Chương ${Math.min(ch.maxChapter, 6)} · ${cleared}/${totalStages} ải`, run: open(() => new P.StageSelectPanel()) },
        { title: 'Mê Cung 100 Tầng Ramiris', desc: 'Vượt 100 tầng, hạ 10 Thủ Hộ', emblem: 'spiral', color: '#A855F7', glow: '#7e22ce', bg: '#12082a', sparkle: true, lock: labLock, status: `Kỷ lục: Tầng ${E.state().labyrinth.best}`, run: open(() => new P.EndgamePanel(0)) },
        { title: 'Đột Kích Bát Tinh', desc: 'Boss Rush 6 Ma Vương', emblem: 'crown', color: '#E11D48', color2: '#F59E0B', accent: '#F59E0B', glow: '#9f1239', bg: '#1a0408', lock: raidLock, status: `Kỷ lục: ${E.state().raid.best} điểm`, run: open(() => new P.EndgamePanel(1)) },
      ];
      if (tab === 'chal') {
        const anyBoss = Object.keys(ch.clearedStages || {}).length > 0;
        return [
          { title: 'Đột Kích Bát Tinh', desc: 'Săn Mảnh Hồn Ma Vương & điểm xếp hạng', emblem: 'crown', color: '#E11D48', color2: '#F59E0B', accent: '#F59E0B', glow: '#9f1239', bg: '#1a0408', lock: raidLock, status: E.state().raid.bestRank ? `Hạng cao nhất: ${E.state().raid.bestRank}` : 'Chưa có xếp hạng', run: open(() => new P.EndgamePanel(1)) },
          { title: 'Thủ Hộ Mê Cung', desc: 'Thách đấu Thủ Hộ từ checkpoint', emblem: 'skull', color: '#A855F7', glow: '#7e22ce', bg: '#12082a', sparkle: true, lock: labLock, status: `${E.checkpoints().length} điểm xuất phát`, run: open(() => new P.EndgamePanel(0)) },
          { title: 'Tái Chiến Boss', desc: 'Đấu lại các Boss đã hạ trong 6 Chương', emblem: 'sword', color: '#38BDF8', glow: '#0284C7', bg: '#04192a', lock: anyBoss ? null : 'Hoàn thành 1 ải để mở khóa', status: `${cleared} ải đã vượt`, run: open(() => new P.StageSelectPanel()) },
        ];
      }
      return E.resources().map((r) => ({
        title: r.name, desc: r.desc, emblem: r.emblem, color: r.color, glow: r.color,
        lock: E.resourceLock(r.id) && !G.meets(r.unlock || {}) ? r.lockText : null,
        soft: G.meets(r.unlock || {}) && E.resourceRunsLeft(r.id) <= 0 ? 'Hết lượt hôm nay' : null,
        status: `Lượt hôm nay: ${E.resourceRunsLeft(r.id)}/${r.dailyRuns || 3}`,
        run: () => {
          if (E.resourceRunsLeft(r.id) <= 0) { T.toast('Hết lượt hôm nay — quay lại vào ngày mai!'); return; }
          T.UI.close();
          G.setHp(G.getStats().maxHp);
          G.setMp(G.getStats().maxMp);
          T.SceneManager.change('RESOURCE_RUN', { resId: r.id }, { fade: 0.6 });
        },
      }));
    }
    _activate(i) {
      const c = this._cards()[i];
      if (!c) return;
      if (c.lock) { T.toast(`🔒 ${c.lock}`); return; }
      c.run();
    }
    update(dt, I) {
      const cards = this._cards();
      if (I.wasPressed('left')) this.sel = (this.sel + cards.length - 1) % cards.length;
      if (I.wasPressed('right')) this.sel = (this.sel + 1) % cards.length;
      if (I.wasPressed('up')) { this.tab = (this.tab + EX_TABS.length - 1) % EX_TABS.length; this.sel = 0; }
      if (I.wasPressed('down')) { this.tab = (this.tab + 1) % EX_TABS.length; this.sel = 0; }
      for (let i = 0; i < EX_TABS.length; i++) if (I.wasPressed(`Digit${i + 1}`)) { this.tab = i; this.sel = 0; }
      if (I.wasPressed('Enter') || I.wasPressed('Space')) this._activate(this.sel);
      const m = I.mouse;
      if (!m.clicked) return;
      (this.r.tabs || []).forEach((r, i) => { if (hit(r, m)) { this.tab = i; this.sel = 0; } });
      (this.r.cards || []).forEach((r, i) => { if (hit(r, m)) { this.sel = i; this._activate(i); } });
      if (hit(this.r.party, m)) {
        if (!T.GameState.data.storyFlags.rangaRecruited) T.toast('🔒 Khu Đồng Hành mở sau ải 1-4');
        else T.UI.open(new T.Panels.PartyPanel());
      }
    }
    render(ctx) {
      const W = Config.VIEW_W, H = Config.VIEW_H;
      const t = performance.now() / 1000;
      // Nền xanh đêm Ma Tố + vòng ma trận Đại Hiền Giả xoay chậm
      nightSky(ctx, 0, 0, W, H, 3, '#07101f');
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(18,35,61,0.55)');
      g.addColorStop(1, 'rgba(4,8,18,0.6)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      magicCircle(ctx, 568, 300, 250, t * 0.12, 'rgba(56,189,248,0.13)');
      magicCircle(ctx, 568, 300, 160, -t * 0.2, 'rgba(125,211,252,0.09)');
      this.r = { tabs: [], cards: [] };
      // Tiêu đề
      label(ctx, 'Con Đường Thám Hiểm', 196, 36, { size: 30, color: '#ffffff', stroke: '#0c4a6e', lw: 5 });
      ctx.fillStyle = C.gold; ctx.fillRect(196, 56, 64, 2); ctx.fillStyle = C.azure; ctx.fillRect(262, 56, 220, 2);
      // Nút Đội Đồng Hành + X
      const pb = { x: 702, y: 12, w: 176, h: 44 };
      plank(ctx, pb, '', 'dark');
      glyph(ctx, 'flag', pb.x + 10, pb.y + 8, 2.4, { a: '#E11D48', w: '#FB7185', k: '#020617' });
      label(ctx, 'Đội Đồng Hành', pb.x + 44, pb.y + 22, { size: 15, color: '#E2E8F0' });
      this.r.party = pb;
      closeX(ctx, { x: 898, y: 10, w: 48, h: 48 });
      // 3 tab dọc
      EX_TABS.forEach((tb, i) => {
        const r = { x: 18, y: 78 + i * 92, w: 160, h: 82 };
        const on = i === this.tab;
        plank(ctx, r, '', on ? 'primary' : 'dark');
        glyph(ctx, tb.icon, r.x + 10, r.y + 20, 3.2, on ? { k: '#020617', m: '#ffffff', w: '#ffffff', a: '#ffffff', s: '#bae6fd' } : { k: '#020617', m: '#7DD3FC', w: '#E2E8F0', a: '#7DD3FC', s: '#1E3352' });
        const words = tb.name.split(' ');
        words.forEach((wd, k) => label(ctx, wd, r.x + 58, r.y + 28 + k * 26 - (words.length - 1) * 4, { size: 20, color: on ? '#ffffff' : '#CBD5E1', stroke: on ? '#075985' : C.ink }));
        this.r.tabs.push(r);
      });
      // 3 thẻ cổng dọc
      const cards = this._cards();
      const cw = 236, gap = 16, x0 = 196, y0 = 72, ch = 428;
      cards.forEach((c, i) => {
        const x = x0 + i * (cw + gap);
        const r = { x, y: y0, w: cw, h: ch };
        const locked = !!c.lock;
        const sel = i === this.sel;
        const col = locked ? '#475569' : c.color;
        // khung thẻ vát góc: viền màu riêng (Ma Vương: viền kép Đỏ Đen – Vàng Kim)
        wood(ctx, x, y0, cw, ch, { border: col, goldColor: locked ? '#64748b' : c.color2 || C.gold, top: '#0B1526', bottom: '#0a1426' });
        if (c.color2 && !locked) { ctx.strokeStyle = c.color2; ctx.lineWidth = 2; chamfer(ctx, x + 6, y0 + 6, cw - 12, ch - 12, 9); ctx.stroke(); }
        // tranh minh hoạ
        const art = { x: x + 14, y: y0 + 14, w: cw - 28, h: 252 };
        ctx.save();
        chamfer(ctx, art.x, art.y, art.w, art.h, 8);
        ctx.clip();
        nightSky(ctx, art.x, art.y, art.w, art.h, 20 + i * 7 + this.tab * 3, locked ? '#05080f' : c.bg || '#061423');
        if (!locked) {
          const k = 0.6 + 0.4 * Math.sin(t * 2 + i);
          const gg = ctx.createRadialGradient(art.x + art.w / 2, art.y + art.h / 2, 10, art.x + art.w / 2, art.y + art.h / 2, 130);
          gg.addColorStop(0, hexA(c.glow, 0.55 * k));
          gg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gg;
          ctx.fillRect(art.x, art.y, art.w, art.h);
          magicCircle(ctx, art.x + art.w / 2, art.y + art.h / 2 - 6, 86, t * (0.25 + i * 0.05), hexA(c.color, 0.22));
          if (c.sparkle) for (let k2 = 0; k2 < 14; k2++) {
            const a = t * 0.7 + k2 * 0.45, rr = 40 + ((k2 * 37) % 60);
            ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + k2));
            px(ctx, art.x + art.w / 2 + Math.cos(a) * rr, art.y + art.h / 2 + Math.sin(a) * rr * 0.8, 2, 2, k2 % 2 ? '#e9d5ff' : '#ffffff');
          }
          ctx.globalAlpha = 1;
        }
        const es = 11;
        glyph(ctx, c.emblem, art.x + (art.w - 12 * es) / 2, art.y + (art.h - 12 * es) / 2 - 6, es, locked ? { k: '#000', m: '#1e293b', w: '#334155', a: '#273449', s: '#0f172a' } : { k: '#020617', m: hexA(c.color, 1), w: '#ffffff', a: c.accent || c.color, s: hexA(c.glow, 1) });
        if (c.emblem2 && !locked) glyph(ctx, c.emblem2, art.x + art.w - 62, art.y + art.h - 66, 4, { k: '#020617', m: '#38BDF8', w: '#ffffff', a: '#7DD3FC', s: '#0284C7' });
        ctx.restore();
        ctx.strokeStyle = hexA(col, 0.6); ctx.lineWidth = 1; chamfer(ctx, art.x, art.y, art.w, art.h, 8); ctx.stroke();
        // tấm tên
        const pl = { x: x + 14, y: y0 + 274, w: cw - 28, h: 138 };
        inset(ctx, pl.x, pl.y, pl.w, pl.h, '#0a1424');
        const words = c.title.split(' ');
        const l1 = words.length > 3 ? words.slice(0, Math.ceil(words.length / 2)).join(' ') : c.title;
        const l2 = words.length > 3 ? words.slice(Math.ceil(words.length / 2)).join(' ') : '';
        const tc = locked ? '#475569' : hexA(c.color, 1);
        label(ctx, l1, x + cw / 2, pl.y + (l2 ? 22 : 30), { size: 20, align: 'center', color: tc });
        if (l2) label(ctx, l2, x + cw / 2, pl.y + 46, { size: 20, align: 'center', color: tc });
        px(ctx, pl.x + 18, pl.y + 64, pl.w - 36, 1, locked ? '#334155' : hexA(c.color, 0.7));
        ctx.fillStyle = locked ? '#334155' : C.gold;
        ctx.beginPath(); ctx.moveTo(x + cw / 2, pl.y + 59); ctx.lineTo(x + cw / 2 + 5, pl.y + 64); ctx.lineTo(x + cw / 2, pl.y + 69); ctx.lineTo(x + cw / 2 - 5, pl.y + 64); ctx.closePath(); ctx.fill();
        // mô tả tối đa 2 dòng
        ctx.font = `12px ${FONT}`;
        const dl = [];
        let cur = '';
        for (const wd of c.desc.split(' ')) { const tst = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tst).width > pl.w - 18 && cur) { dl.push(cur); cur = wd; } else cur = tst; }
        if (cur) dl.push(cur);
        dl.slice(0, 2).forEach((ln, k) => label(ctx, ln, x + cw / 2, pl.y + 82 + k * 16, { size: 12, bold: false, align: 'center', color: locked ? '#475569' : '#E2E8F0', stroke: false }));
        // dòng trạng thái cuối thẻ — cách mép dưới khung ≥ 12px
        label(ctx, fit(ctx, c.status || '', pl.w - 16, 12), x + cw / 2, pl.y + pl.h - 16, { size: 12, align: 'center', color: locked ? '#475569' : c.soft ? '#FB7185' : C.gold, stroke: C.ink, lw: 2 });
        // khóa
        if (locked) {
          ctx.fillStyle = 'rgba(2,6,18,0.5)';
          chamfer(ctx, x + 3, y0 + 3, cw - 6, ch - 6, 12); ctx.fill();
          glyph(ctx, 'padlock', x + cw / 2 - 42, y0 + 70, 7, { m: '#d97706', a: '#FBBF24', w: '#fef3c7', s: '#92400e', k: '#1c1206' });
          const lw = c.lock.split(' ');
          const half = Math.ceil(lw.length / 2);
          label(ctx, lw.slice(0, half).join(' '), x + cw / 2, y0 + 186, { size: 20, align: 'center', color: C.gold, stroke: C.ink, lw: 4 });
          label(ctx, lw.slice(half).join(' '), x + cw / 2, y0 + 214, { size: 20, align: 'center', color: C.gold, stroke: C.ink, lw: 4 });
        }
        if (sel) {
          const k = 0.5 + 0.5 * Math.sin(t * 5);
          ctx.save();
          ctx.shadowColor = locked ? C.gold : c.color;
          ctx.shadowBlur = 14;
          ctx.strokeStyle = locked ? `rgba(251,191,36,${0.4 + 0.4 * k})` : hexA(c.color, 0.5 + 0.5 * k);
          ctx.lineWidth = 3;
          chamfer(ctx, x - 6, y0 - 6, cw + 12, ch + 12, 16); ctx.stroke();
          ctx.restore();
        }
        this.r.cards.push(r);
      });
      label(ctx, '←→ chọn thẻ · ↑↓ / 1–3 đổi tab · Enter vào', 196, H - 18, { size: 11, color: 'rgba(186,230,253,0.6)', stroke: false, bold: false });
    }
  }
  /** Vòng ma trận phép thuật Đại Hiền Giả (2 vòng tròn · lục mang tinh · vạch khắc rune), xoay theo `rot`. */
  function magicCircle(ctx, cx, cy, R, rot, col) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3 - Math.PI / 2; const x = Math.cos(a) * R * 0.86, y = Math.sin(a) * R * 0.86; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
    }
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const len = i % 4 === 0 ? 8 : 3;
      ctx.fillRect(Math.cos(a) * (R * 0.93) - 1, Math.sin(a) * (R * 0.93) - 1, i % 4 === 0 ? 3 : 2, len > 3 ? 3 : 2);
    }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, R * 0.07, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  Object.assign(T.Panels, { BagPanel, ExplorePanel });
  T.RpgUI = { wood, plank, inset, nightSky, closeX, glyph, label, cell, GLYPH, C };
})();
