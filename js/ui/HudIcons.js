/**
 * HudIcons.js — Bước 10: bộ icon vector đồng bộ "Tempest Azure × Ma Trận Đại Hiền Giả"
 * -----------------------------------------------------------------------------------
 * Không dùng emoji hệ thống trên HUD. Mỗi icon là vài đường SVG (Path2D) trên lưới 24×24:
 *   viền tối #0B1526 (vẽ trước, dày) → tô chuyển sắc trên-dưới → điểm sáng.
 * Ảnh được vẽ sẵn vào canvas phụ theo (tên, cỡ, màu nhuộm) → mỗi khung hình chỉ là 1 drawImage.
 *
 *   T.HudIcons.draw(ctx, 'shield', cx, cy, size, { tint, glow, alpha })
 *   T.HudIcons.forSkill(skillDef) / forBuff(buff) → { name, tint }
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const INK = '#0B1526';

  // ---- tiện ích màu ----
  function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function shade(c, k) { // k > 0 sáng hơn, k < 0 tối hơn
    const [r, g, b] = hex(c);
    const f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  const G = (top, bot) => ({ g: [top, bot] }); // chuyển sắc dọc
  const T2 = (c) => ({ tint: c }); // tô theo màu nhuộm (sáng → tối)

  function gearPath(teeth = 8, r1 = 10.6, r2 = 7.8) {
    const p = (ang, rr) => `${(12 + Math.cos(ang) * rr).toFixed(2)} ${(12 + Math.sin(ang) * rr).toFixed(2)}`;
    let d = '';
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      d += `${i ? 'L' : 'M'}${p(a - 0.34, r2)} L${p(a - 0.2, r1)} L${p(a + 0.2, r1)} L${p(a + 0.34, r2)} `;
    }
    return d + 'Z';
  }
  function sunRays() {
    let d = '';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, b = a + 0.22, c = a - 0.22;
      const p = (ang, r) => `${(12 + Math.cos(ang) * r).toFixed(2)} ${(12 + Math.sin(ang) * r).toFixed(2)}`;
      d += `M${p(c, 7.4)} L${p(a, 11.4)} L${p(b, 7.4)} Z `;
    }
    return d;
  }
  const circ = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`;

  /*
   * Mỗi icon: danh sách lớp { d, fill?, stroke?, w? (độ dày nét), noInk? }.
   *   fill: '#hex' | G(trên, dưới) | T2(mặc định) → nhuộm theo opts.tint nếu có
   *   rot: xoay cả icon (độ)
   */
  const DEFS = {
    shield: { layers: [
      { d: 'M12 1.8 L20.5 5 V11.2 C20.5 16.8 16.9 20.6 12 22.4 C7.1 20.6 3.5 16.8 3.5 11.2 V5 Z', fill: G('#E2E8F0', '#64748B') },
      { d: 'M12 4.6 L18 6.9 V11.3 C18 15.2 15.6 18 12 19.4 Z', fill: G('#7DD3FC', '#0369A1'), noInk: true },
      { d: 'M12 4.6 L6 6.9 V11.3 C6 15.2 8.4 18 12 19.4 Z', fill: G('#38BDF8', '#075985'), noInk: true },
      { d: 'M12 7.5 L13.2 10.8 L16.5 12 L13.2 13.2 L12 16.5 L10.8 13.2 L7.5 12 L10.8 10.8 Z', fill: '#FBBF24', noInk: true },
    ] },
    bag: { layers: [
      { d: 'M9 5 C9 2.4 15 2.4 15 5', stroke: '#92400E', w: 1.8 },
      { d: 'M5.5 9 C5.5 6 8 4.6 12 4.6 C16 4.6 18.5 6 18.5 9 V19.2 C18.5 20.6 17.4 21.6 16 21.6 H8 C6.6 21.6 5.5 20.6 5.5 19.2 Z', fill: G('#F59E0B', '#92400E') },
      { d: 'M5.5 9.4 H18.5 V12.6 C18.5 13.8 17.5 14.6 16.2 14.6 H7.8 C6.5 14.6 5.5 13.8 5.5 12.6 Z', fill: G('#38BDF8', '#0369A1') },
      { d: 'M10.4 13.2 H13.6 V16.4 H10.4 Z', fill: '#FBBF24' },
      { d: 'M7.6 17 H16.4', stroke: 'rgba(11,21,38,0.55)', w: 1, noInk: true },
    ] },
    scroll: { layers: [
      { d: 'M6.5 4.5 H17.5 V19.5 H6.5 Z', fill: G('#FEF3C7', '#F59E0B') },
      { d: 'M4.5 3 H19.5 C20.3 3 21 3.7 21 4.5 C21 5.3 20.3 6 19.5 6 H4.5 C3.7 6 3 5.3 3 4.5 C3 3.7 3.7 3 4.5 3 Z', fill: G('#38BDF8', '#075985') },
      { d: 'M4.5 18 H19.5 C20.3 18 21 18.7 21 19.5 C21 20.3 20.3 21 19.5 21 H4.5 C3.7 21 3 20.3 3 19.5 C3 18.7 3.7 18 4.5 18 Z', fill: G('#38BDF8', '#075985') },
      { d: 'M8.8 9 H15.2 M8.8 12 H15.2 M8.8 15 H13', stroke: '#92400E', w: 1.2, noInk: true },
    ] },
    star: { layers: [
      { d: 'M12 1.8 L14.9 8.4 L22 9.1 L16.6 13.9 L18.2 21 L12 17.2 L5.8 21 L7.4 13.9 L2 9.1 L9.1 8.4 Z', fill: G('#FDE68A', '#D97706') },
      { d: 'M12 5.4 L13.5 9.8 L12 14.6 L10.5 9.8 Z', fill: 'rgba(255,255,255,0.75)', noInk: true },
    ] },
    speaker: { layers: [
      { d: 'M3 9 H7 L12.5 4.5 V19.5 L7 15 H3 Z', fill: G('#E2E8F0', '#64748B') },
      { d: 'M15.4 8.8 C17 10.4 17 13.6 15.4 15.2', stroke: '#38BDF8', w: 1.9 },
      { d: 'M18 6.2 C21.3 9.5 21.3 14.5 18 17.8', stroke: '#7DD3FC', w: 1.9 },
    ] },
    speaker_off: { layers: [
      { d: 'M3 9 H7 L12.5 4.5 V19.5 L7 15 H3 Z', fill: G('#CBD5E1', '#475569') },
      { d: 'M15.5 9 L21 15 M21 9 L15.5 15', stroke: '#FB7185', w: 2.2 },
    ] },
    gear: { layers: [
      { d: gearPath() + ' ' + circ(12, 12, 3.3), fill: G('#E2E8F0', '#475569'), evenodd: true },
      { d: circ(12, 12, 5.2) + ' ' + circ(12, 12, 3.3), fill: G('#38BDF8', '#0369A1'), evenodd: true, noInk: true },
    ] },
    sword: { rot: -45, layers: [
      { d: 'M12 0.8 L14.2 3.8 V15.2 H9.8 V3.8 Z', fill: G('#F0F9FF', '#38BDF8') },
      { d: 'M12 2.6 V14.6', stroke: 'rgba(255,255,255,0.9)', w: 0.9, noInk: true },
      { d: 'M6 15.2 H18 C18.6 15.2 19 15.6 19 16.2 C19 16.8 18.6 17.2 18 17.2 H6 C5.4 17.2 5 16.8 5 16.2 C5 15.6 5.4 15.2 6 15.2 Z', fill: G('#FDE68A', '#B45309') },
      { d: 'M10.9 17.2 H13.1 V21 H10.9 Z', fill: G('#1E3A5F', '#0B1526') },
      { d: circ(12, 22, 1.5), fill: '#FBBF24' },
    ] },
    exclaim: { layers: [
      { d: 'M9.6 2.4 H14.4 L13.3 15.4 H10.7 Z', fill: G('#FEF3C7', '#F59E0B') },
      { d: circ(12, 19.4, 2.3), fill: G('#FEF3C7', '#F59E0B') },
    ] },
    swap: { layers: [
      { d: 'M3.5 11 C3.5 6.2 7.2 3.6 12 3.6 H14.6 V1.2 L20 5.8 L14.6 10.4 V8 H12 C9.4 8 7.8 9.3 7.8 11 Z', fill: G('#7DD3FC', '#0369A1') },
      { d: 'M20.5 13 C20.5 17.8 16.8 20.4 12 20.4 H9.4 V22.8 L4 18.2 L9.4 13.6 V16 H12 C14.6 16 16.2 14.7 16.2 13 Z', fill: G('#5EEAD4', '#0F766E') },
    ] },
    potion: { layers: [
      { d: 'M9.4 2 H14.6 V5 H13.6 V8.6 C16.9 9.6 19.2 12.4 19.2 15.6 C19.2 19.6 16 22.2 12 22.2 C8 22.2 4.8 19.6 4.8 15.6 C4.8 12.4 7.1 9.6 10.4 8.6 V5 H9.4 Z', fill: 'rgba(224,242,254,0.85)' },
      { d: 'M6 13.6 H18 C18.1 14.2 18.2 14.9 18.2 15.6 C18.2 19 15.4 21.2 12 21.2 C8.6 21.2 5.8 19 5.8 15.6 C5.8 14.9 5.9 14.2 6 13.6 Z', fill: G('#FB7185', '#BE123C'), noInk: true },
      { d: 'M9.4 1.6 H14.6 V4.4 H9.4 Z', fill: '#92400E' },
      { d: 'M7.6 15 C7.8 13.6 8.6 12.4 9.6 11.6', stroke: 'rgba(255,255,255,0.85)', w: 1.2, noInk: true },
    ] },
    crystal: { layers: [
      { d: 'M12 1.2 L18.6 8 L12 22.8 L5.4 8 Z', fill: G('#A5F3FC', '#0369A1') },
      { d: 'M12 1.2 L14.2 8 L12 22.8 L9.8 8 Z', fill: 'rgba(224,250,255,0.55)', noInk: true },
      { d: 'M5.4 8 H18.6', stroke: 'rgba(11,21,38,0.6)', w: 0.9, noInk: true },
    ] },
    coin: { layers: [
      { d: circ(12, 12, 9.6), fill: G('#FDE68A', '#B45309') },
      { d: circ(12, 12, 6.6), stroke: '#92400E', w: 1.2, noInk: true },
      { d: 'M12 7.6 L15.2 12 L12 16.4 L8.8 12 Z', fill: '#FEF3C7', noInk: true },
    ] },
    dash: { layers: [
      { d: 'M2.5 7 H12.5 L17.5 12 L12.5 17 H2.5 L7.5 12 Z', fill: G('#7DD3FC', '#0369A1') },
      { d: 'M11 7 H15 L20 12 L15 17 H11 L16 12 Z', fill: G('#E0F2FE', '#38BDF8') },
    ] },
    bolt: { layers: [{ d: 'M13.8 1.4 L4.6 13.6 H10.8 L9.2 22.6 L19.4 9.6 H13.2 Z', fill: G('#FEF08A', '#F59E0B') }] },
    vortex: { layers: [
      { d: circ(12, 12, 10), fill: G('#4C1D95', '#1E1B4B') },
      { d: 'M12 12 m-1.5 0 a1.5 1.5 0 1 1 3 0 a3.4 3.4 0 1 1 -6.8 0 a5.4 5.4 0 1 1 10.8 0 a7.4 7.4 0 1 1 -14.8 0', stroke: '#E9D5FF', w: 1.6, noInk: true },
      { d: circ(12, 12, 1.6), fill: '#FBBF24', noInk: true },
    ] },
    drop: { layers: [
      { d: 'M12 1.6 C12 1.6 4.8 9.8 4.8 14.6 C4.8 18.8 8 22.2 12 22.2 C16 22.2 19.2 18.8 19.2 14.6 C19.2 9.8 12 1.6 12 1.6 Z', fill: T2() },
      { d: 'M8.4 14.4 C8.4 12.6 9.4 10.8 10.6 9.4', stroke: 'rgba(255,255,255,0.85)', w: 1.4, noInk: true },
    ] },
    flame: { layers: [
      { d: 'M12 1.4 C13 6 18.6 8.4 18.6 14.4 C18.6 19 15.6 22.6 12 22.6 C8.4 22.6 5.4 19.6 5.4 15.6 C5.4 12 7.6 10.6 8.4 8 C9.6 10 10.4 10.6 11.2 10.4 C10.6 7.6 11 4.6 12 1.4 Z', fill: T2() },
      { d: 'M12 12 C13.8 14 15 15.4 15 17.4 C15 19.3 13.7 20.6 12 20.6 C10.3 20.6 9 19.3 9 17.6 C9 15.8 10.4 14.6 12 12 Z', fill: '#FEF08A', noInk: true },
    ] },
    bubbles: { layers: [
      { d: circ(9, 14.5, 6), fill: T2() }, { d: circ(16.5, 8, 4.2), fill: T2() }, { d: circ(17.5, 17.5, 2.8), fill: T2() },
      { d: 'M6.4 13 C6.6 11.8 7.4 10.8 8.4 10.4', stroke: 'rgba(255,255,255,0.8)', w: 1.2, noInk: true },
    ] },
    web: { layers: [
      { d: 'M12 2 V22 M2 12 H22 M4.9 4.9 L19.1 19.1 M19.1 4.9 L4.9 19.1', stroke: T2(), w: 1.4 },
      { d: 'M12 6 L16.2 7.8 L18 12 L16.2 16.2 L12 18 L7.8 16.2 L6 12 L7.8 7.8 Z M12 9.4 L13.8 10.2 L14.6 12 L13.8 13.8 L12 14.6 L10.2 13.8 L9.4 12 L10.2 10.2 Z', stroke: '#F1F5F9', w: 1.1, noInk: true },
    ] },
    eye: { layers: [
      { d: 'M1.8 12 C4.8 6.4 8.4 4.4 12 4.4 C15.6 4.4 19.2 6.4 22.2 12 C19.2 17.6 15.6 19.6 12 19.6 C8.4 19.6 4.8 17.6 1.8 12 Z', fill: '#E0F2FE' },
      { d: circ(12, 12, 5), fill: T2(), noInk: true },
      { d: circ(12, 12, 2.2), fill: INK, noInk: true },
      { d: circ(13.6, 10.4, 1.1), fill: '#fff', noInk: true },
    ] },
    wind: { layers: [
      { d: 'M2.5 9 H14 C16 9 17.4 7.6 17.4 6 C17.4 4.4 16 3.2 14.6 3.2 C13.2 3.2 12.2 4.2 12.2 5.4', stroke: T2(), w: 2 },
      { d: 'M2.5 13 H18.4 C20.4 13 21.6 14.4 21.6 16 C21.6 17.6 20.4 18.8 18.8 18.8 C17.4 18.8 16.4 17.8 16.4 16.6', stroke: T2(), w: 2 },
      { d: 'M4.5 17 H11', stroke: T2(), w: 2 },
    ] },
    moon: { layers: [{ d: 'M15 2.4 C9.4 3.4 5.8 7.6 5.8 12.6 C5.8 17.9 10 21.6 15 21.6 C17 21.6 18.8 21 20.2 19.9 C14 19.9 10.4 15.9 10.4 11.6 C10.4 7.6 12.4 4.4 15 2.4 Z', fill: T2() }] },
    sun: { layers: [{ d: sunRays(), fill: G('#FEF9C3', '#F59E0B') }, { d: circ(12, 12, 5.8), fill: G('#FFFBEB', '#FBBF24') }] },
    crown: { layers: [
      { d: 'M3 17.6 L4.4 6.8 L9 11.2 L12 4.2 L15 11.2 L19.6 6.8 L21 17.6 Z', fill: G('#FDE68A', '#B45309') },
      { d: 'M3 18.4 H21 V21.2 H3 Z', fill: T2() },
      { d: circ(12, 14.2, 1.6), fill: '#38BDF8', noInk: true },
    ] },
    paw: { layers: [
      { d: 'M12 11.4 C15.6 11.4 18.4 15 18.4 17.6 C18.4 20 16.4 21 14.6 20.4 C13.6 20.1 12.8 19.8 12 19.8 C11.2 19.8 10.4 20.1 9.4 20.4 C7.6 21 5.6 20 5.6 17.6 C5.6 15 8.4 11.4 12 11.4 Z', fill: T2() },
      { d: circ(6.4, 10.4, 2.1), fill: T2() }, { d: circ(9.8, 5.8, 2.2), fill: T2() }, { d: circ(14.2, 5.8, 2.2), fill: T2() }, { d: circ(17.6, 10.4, 2.1), fill: T2() },
    ] },
    twin: { layers: [
      { d: circ(15.5, 6.6, 3.2) + ' M10 21 C10 15.6 12.4 12.4 15.5 12.4 C18.6 12.4 21 15.6 21 21 Z', fill: 'rgba(125,211,252,0.55)' },
      { d: circ(8.5, 7.6, 3.4) + ' M2.6 21.6 C2.6 16 5.2 12.8 8.5 12.8 C11.8 12.8 14.4 16 14.4 21.6 Z', fill: T2() },
    ] },
    slash: { layers: [
      { d: 'M3.4 20.6 C9.4 18.4 16.4 12.2 20.6 2.6 C21.4 9.4 16.8 16.6 5 21.8 Z', fill: T2() },
      { d: 'M6.4 19.4 C11.4 16.8 16.4 11.6 19.4 5.4', stroke: 'rgba(255,255,255,0.85)', w: 1, noInk: true },
    ] },
    butterfly: { layers: [
      { d: 'M12 11 C10 5.4 5.2 2.6 2.6 4.4 C0.8 5.8 2.4 11 6.4 12 C3.6 13.4 3.4 18 5.8 19 C8.4 20 11 16.6 12 13.4 Z', fill: T2() },
      { d: 'M12 11 C14 5.4 18.8 2.6 21.4 4.4 C23.2 5.8 21.6 11 17.6 12 C20.4 13.4 20.6 18 18.2 19 C15.6 20 13 16.6 12 13.4 Z', fill: T2() },
      { d: 'M11.2 8.6 H12.8 V17.2 H11.2 Z', fill: INK, noInk: true },
    ] },
    rune: { layers: [
      { d: 'M12 1.6 L21.4 12 L12 22.4 L2.6 12 Z', fill: T2() },
      { d: 'M12 6.4 L16.6 12 L12 17.6 L7.4 12 Z', fill: 'rgba(240,249,255,0.85)', noInk: true },
      { d: circ(12, 12, 1.5), fill: INK, noInk: true },
    ] },
    gem: { layers: [
      { d: 'M7 3.2 H17 L21.8 9 L12 21.6 L2.2 9 Z', fill: T2() },
      { d: 'M2.2 9 H21.8 M7 3.2 L9.6 9 L12 21.6 L14.4 9 L17 3.2', stroke: 'rgba(255,255,255,0.55)', w: 0.9, noInk: true },
    ] },
    lock: { layers: [
      { d: 'M7.6 10 V7.6 C7.6 5 9.6 3.2 12 3.2 C14.4 3.2 16.4 5 16.4 7.6 V10', stroke: '#CBD5E1', w: 2.2 },
      { d: 'M5 10 H19 V20.4 C19 21.3 18.3 22 17.4 22 H6.6 C5.7 22 5 21.3 5 20.4 Z', fill: G('#FBBF24', '#B45309') },
      { d: circ(12, 15.4, 1.6) + ' M11.3 16 H12.7 V19 H11.3 Z', fill: INK, noInk: true },
    ] },
    skip: { layers: [{ d: 'M3 5 L11.5 12 L3 19 Z M12 5 L20.5 12 L12 19 Z', fill: G('#E0F2FE', '#38BDF8') }, { d: 'M20.5 5 H22.5 V19 H20.5 Z', fill: '#E0F2FE' }] },
    play: { layers: [{ d: 'M5 3 L20 12 L5 21 Z', fill: G('#FEF3C7', '#F59E0B') }] },
    // Bước 14: icon loại vũ khí (bảng Định Hướng Tiến Hoá / Túi đồ)
    staff: { rot: -35, layers: [
      { d: 'M11 7 H13 V22.5 H11 Z', fill: G('#B45309', '#78350F') },
      { d: 'M8.4 7.6 C8.4 4.4 15.6 4.4 15.6 7.6 L12 9.6 Z', fill: G('#FDE68A', '#B45309') },
      { d: circ(12, 4.6, 3.4), fill: G('#E0F2FE', '#7C3AED') },
      { d: circ(11, 3.6, 1), fill: '#fff', noInk: true },
    ] },
    hammer: { rot: -35, layers: [
      { d: 'M11 9 H13 V22.5 H11 Z', fill: G('#92400E', '#451A03') },
      { d: 'M4.5 2.6 H19.5 C20.3 2.6 21 3.3 21 4.1 V9.4 C21 10.2 20.3 10.9 19.5 10.9 H4.5 C3.7 10.9 3 10.2 3 9.4 V4.1 C3 3.3 3.7 2.6 4.5 2.6 Z', fill: G('#E2E8F0', '#475569') },
      { d: 'M5 4.6 H19', stroke: 'rgba(255,255,255,0.75)', w: 1, noInk: true },
    ] },
    dagger: { rot: -45, layers: [
      { d: 'M12 2 L14 6 V14 H10 V6 Z', fill: G('#F8FAFC', '#94A3B8') },
      { d: 'M7.6 14 H16.4 V16 H7.6 Z', fill: G('#C4B5FD', '#4C1D95') },
      { d: 'M11 16 H13 V21 H11 Z', fill: G('#1E293B', '#0B1526') },
      { d: circ(12, 22, 1.3), fill: '#A78BFA' },
    ] },
    heart: { layers: [{ d: 'M12 21 C4.6 15.6 2.2 12.2 2.2 8.6 C2.2 5.6 4.6 3.2 7.4 3.2 C9.4 3.2 11 4.4 12 6 C13 4.4 14.6 3.2 16.6 3.2 C19.4 3.2 21.8 5.6 21.8 8.6 C21.8 12.2 19.4 15.6 12 21 Z', fill: G('#FDA4AF', '#BE123C') }] },
  };

  const cache = new Map();
  function render(name, size, tint) {
    const def = DEFS[name] || DEFS.rune;
    const pad = Math.ceil(size * 0.12) + 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = size + pad * 2;
    const g = cv.getContext('2d');
    g.translate(pad, pad);
    g.scale(size / 24, size / 24);
    if (def.rot) { g.translate(12, 12); g.rotate((def.rot * Math.PI) / 180); g.translate(-12, -12); }
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const base = tint || '#38BDF8';
    const paint = (spec) => {
      if (!spec) return null;
      if (typeof spec === 'string') return spec;
      const [a, b] = spec.g || [shade(base, 0.55), shade(base, -0.45)];
      const lg = g.createLinearGradient(0, 1, 0, 23);
      lg.addColorStop(0, a); lg.addColorStop(1, b);
      return lg;
    };
    const paths = def.layers.map((L) => new Path2D(L.d));
    // 1) viền tối chung (#0B1526) — dày, bao quanh mọi lớp chính
    def.layers.forEach((L, i) => {
      if (L.noInk) return;
      g.strokeStyle = INK;
      g.lineWidth = (L.stroke ? (L.w || 1.6) : 0) + 2.6;
      g.stroke(paths[i]);
    });
    // 2) tô + nét màu
    def.layers.forEach((L, i) => {
      if (L.fill) { g.fillStyle = paint(L.fill); g.fill(paths[i], L.evenodd ? 'evenodd' : 'nonzero'); }
      if (L.stroke) { g.strokeStyle = paint(L.stroke); g.lineWidth = L.w || 1.6; g.stroke(paths[i]); }
    });
    return { cv, pad };
  }

  const EMOJI = /(?:\p{Extended_Pictographic}|[\u2600-\u27BF\u2B00-\u2BFF])\uFE0F?\u200D?/gu;
  const HudIcons = {
    DEFS,
    /** Bỏ emoji hệ thống khỏi chuỗi hiển thị trên HUD (giữ ✔ ○ ▾ ▸ · …). */
    strip(s) { return String(s || '').replace(EMOJI, (m) => (/[✔○▾▸·…]/.test(m) ? m : '')).replace(/\s{2,}/g, ' ').trim(); },
    /** Icon vector cho ký hiệu/emoji cũ trong dữ liệu (thông báo Đại Hiền Giả, buff…). */
    iconFor(sym) {
      if (sym && DEFS[sym]) return sym;
      const M = { '✦': 'rune', '✔': 'star', '🎁': 'gem', '👑': 'crown', '📖': 'scroll', '✨': 'star', '⚡': 'bolt', '👄': 'vortex', '🛡': 'shield', '💀': 'slash', '🏆': 'crown', '🌟': 'star', '🦋': 'butterfly', '🏰': 'crown', '🔒': 'lock', '🖤': 'flame', '🗡': 'sword', '⚔': 'sword', '💧': 'drop', '🔥': 'flame', '🐺': 'paw', '🧪': 'potion', '🎯': 'eye', '📜': 'scroll' };
      return M[sym] || 'rune';
    },
    /** Chuỗi có bắt đầu bằng biểu tượng khoá 🔒? */
    isLocked(s) { return /^\s*🔒/.test(String(s || '')); },
    shade,
    has(name) { return !!DEFS[name]; },
    /** Vẽ icon `name` tâm (cx, cy), cạnh `size` px. opts: { tint, glow, alpha } */
    draw(ctx, name, cx, cy, size, opts = {}) {
      size = Math.max(6, Math.round(size));
      const key = `${name}|${size}|${opts.tint || ''}`;
      let e = cache.get(key);
      if (!e) { e = render(name, size, opts.tint); cache.set(key, e); }
      ctx.save();
      if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
      if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = opts.glowBlur || 10; }
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(e.cv, Math.round(cx - size / 2 - e.pad), Math.round(cy - size / 2 - e.pad));
      ctx.restore();
    },

    /** Icon cho kỹ năng (theo id → nguyên tố → mặc định ký tự rune). */
    forSkill(s) {
      if (!s) return { name: 'rune', tint: '#38BDF8' };
      const BY_ID = {
        predator: 'vortex', gluttony: 'vortex', beelzebuth: 'vortex', great_sage: 'eye', raphael: 'eye', uriel: 'shield',
        sticky_thread: 'web', steel_thread: 'web', heat_sense: 'eye', magic_sense: 'eye', super_smell: 'paw',
        hard_shell: 'shield', iron_body: 'shield', shadow_motion: 'moon', black_flame_slash: 'slash', soul_reaper: 'slash',
        elemental_storm: 'bolt', labyrinth_summon: 'paw', shadow_butterfly: 'butterfly', megiddo: 'sun', clone_decoy: 'twin',
        paralyzing_breath: 'bubbles', ultrasonic_wave: 'wind',
      };
      const BY_EL = { water: 'drop', fire: 'flame', lightning: 'bolt', poison: 'bubbles', dark: 'moon', wind: 'wind' };
      return { name: BY_ID[s.id] || BY_EL[s.element] || 'rune', tint: s.color || '#38BDF8' };
    },
    /** Icon cho buff trên HUD (kỹ năng nội tại, đồng hành, bộ Khế Ước, Thức Tỉnh, Ultimate, Khiên…). */
    forBuff(b) {
      const id = b.id || '';
      if (b.glyph && DEFS[b.glyph]) return { name: b.glyph, tint: b.color }; // Bước 13: Định Hướng Tiến Hoá
      if (id === 'aegis') return { name: 'shield', tint: '#7DD3FC' };
      if (id.startsWith('party_')) return { name: 'gem', tint: b.color || '#38BDF8' };
      if (id.startsWith('set_')) return { name: 'gem', tint: b.color || '#FBBF24' };
      if (id.startsWith('ult_')) return { name: 'crown', tint: b.color || '#A855F7' };
      if (id.startsWith('prestige') || id === 'awaken') return { name: 'star', tint: b.color };
      const s = T.DataTables && T.DataTables.skill(id);
      if (s) return this.forSkill({ ...s, id });
      return { name: 'rune', tint: b.color || '#38BDF8' };
    },
  };

  T.HudIcons = HudIcons;
})();
