/**
 * daynight.js — Bước 24: Chu kỳ Ngày → Hoàng Hôn → Đêm → Bình Minh (CHỈ Thị Trấn Tempest / VILLAGE_HUB)
 * ---------------------------------------------------------------------------------------------------
 * · Đồng hồ trôi tự động liên tục, 1 vòng = 6 phút (không có nút tua cho người chơi; Debug có "🌗 Pha kế").
 * · sample() trả về bộ thông số ánh sáng đã NỘI SUY mượt (smoothstep giữa các mốc) cho renderer3d:
 *     sun (màu), sunI, sunPos (lệch so với tâm camera — hoàng hôn hạ thấp → bóng đổ dài), amb, ambI,
 *     fog, fogD, bg, lantern (0 ngày → 1 đêm: hệ số đèn lồng / lò rèn / tượng / cổng), fly (đom đóm), actor (độ sáng nhân vật).
 * · phase(): 'day' | 'dusk' | 'night' — cho icon nhỏ cạnh Minimap.
 * Ải phụ bản & Mê Cung KHÔNG dùng module này (ánh sáng cố định theo Chương).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const PERIOD = 360; // giây / vòng
  // Mốc (p = vị trí trong vòng 0..1)
  const KEYS = [
    { p: 0.00, sun: '#FFE2C2', sunI: 0.85, pos: [-260, 150, 160], amb: '#E8ECFF', ambI: 0.36, fog: '#D9E6F2', fogD: 0.0012, bg: '#C9DDF0', lantern: 0.15, fly: 0, actor: 0.92 }, // bình minh → ngày
    { p: 0.08, sun: '#FFF4D6', sunI: 1.15, pos: [-140, 260, 170], amb: '#F2F6FF', ambI: 0.30, fog: '#CFE9F5', fogD: 0.0011, bg: '#BFE3F0', lantern: 0, fly: 0, actor: 1 },
    { p: 0.42, sun: '#FFF4D6', sunI: 1.15, pos: [-120, 270, 160], amb: '#F2F6FF', ambI: 0.30, fog: '#CFE9F5', fogD: 0.0011, bg: '#BFE3F0', lantern: 0, fly: 0, actor: 1 },
    { p: 0.52, sun: '#FF8A4C', sunI: 0.95, pos: [-330, 95, 110], amb: '#C98AA6', ambI: 0.34, fog: '#C58A9E', fogD: 0.0016, bg: '#E08A6E', lantern: 0.35, fly: 0, actor: 0.9 }, // hoàng hôn
    { p: 0.58, sun: '#F06A5A', sunI: 0.7, pos: [-360, 70, 90], amb: '#8E6AA0', ambI: 0.32, fog: '#7E5A86', fogD: 0.0018, bg: '#5E3E6E', lantern: 0.7, fly: 0.3, actor: 0.8 },
    { p: 0.66, sun: '#6085B8', sunI: 0.42, pos: [150, 230, 140], amb: '#2B3A66', ambI: 0.34, fog: '#141B34', fogD: 0.0022, bg: '#0B1026', lantern: 1, fly: 1, actor: 0.62 }, // đêm
    { p: 0.90, sun: '#6085B8', sunI: 0.42, pos: [180, 220, 140], amb: '#2B3A66', ambI: 0.34, fog: '#141B34', fogD: 0.0022, bg: '#0B1026', lantern: 1, fly: 1, actor: 0.62 },
    { p: 1.00, sun: '#FFE2C2', sunI: 0.85, pos: [-260, 150, 160], amb: '#E8ECFF', ambI: 0.36, fog: '#D9E6F2', fogD: 0.0012, bg: '#C9DDF0', lantern: 0.15, fly: 0, actor: 0.92 },
  ];
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  KEYS.forEach((k) => { k._sun = rgb(k.sun); k._amb = rgb(k.amb); k._fog = rgb(k.fog); k._bg = rgb(k.bg); });
  const smooth = (u) => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const toHex = (c) => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);

  const DayNight = {
    offset: PERIOD * 0.1 - performance.now() / 1000, // vào game lúc ban ngày
    PERIOD,
    /** Vị trí trong vòng (0..1). */
    p() { return (((performance.now() / 1000 + this.offset) / PERIOD) % 1 + 1) % 1; },
    phase(p = this.p()) { return p >= 0.47 && p < 0.62 ? 'dusk' : p >= 0.62 && p < 0.95 ? 'night' : 'day'; },
    label(ph = this.phase()) { return { day: 'Ban Ngày', dusk: 'Hoàng Hôn', night: 'Ban Đêm' }[ph]; },
    /** Debug: nhảy sang giữa pha kế tiếp. */
    next() {
      const target = { day: 0.52, dusk: 0.72, night: 0.2 }[this.phase()];
      this.offset += (((target - this.p()) % 1 + 1) % 1) * PERIOD;
      if (T.toast) T.toast(`Thời gian: ${this.label()}`, 1400);
    },
    sample(p = this.p()) {
      let i = 0;
      while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
      const a = KEYS[i], b = KEYS[i + 1], u = smooth(Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p || 1))));
      return {
        sun: toHex(lerp3(a._sun, b._sun, u)), sunI: lerp(a.sunI, b.sunI, u), pos: lerp3(a.pos, b.pos, u),
        amb: toHex(lerp3(a._amb, b._amb, u)), ambI: lerp(a.ambI, b.ambI, u),
        fog: toHex(lerp3(a._fog, b._fog, u)), fogD: lerp(a.fogD, b.fogD, u), bg: toHex(lerp3(a._bg, b._bg, u)),
        lantern: lerp(a.lantern, b.lantern, u), fly: lerp(a.fly, b.fly, u), actor: lerp(a.actor, b.actor, u),
      };
    },
  };
  T.DayNight = DayNight;
})();
