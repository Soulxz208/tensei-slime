/**
 * TileArt.js — Bộ vẽ pixel-art THỦ TỤC cho mọi tile/prop theo đúng ID
 * -------------------------------------------------------------------
 * Các ID (jura_floor_grass_0, cave_wall_cliff_front, jura_prop_crate...) được
 * khai báo trong data/tilesets.json. Khi trường "file" có đường dẫn PNG thật →
 * dùng ảnh thật; chưa có → vẽ thủ tục ở đây (1x, lưới 16 px), cache lại canvas.
 * ID lạ → ô Greybox màu theo hash + chữ viết tắt. Game luôn chạy được.
 *
 *   TileArt.get(id, variant=0) → HTMLCanvasElement | HTMLImageElement
 *   TileArt.size(id)            → [w, h]
 *   TileArt.preloadFiles()      → Promise (nạp các PNG khai báo trong tilesets.json)
 */
(function () {
  'use strict';
  const T = window.Tensura;

  // ---------------- Bút vẽ pixel ----------------
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function pen(g, rng) {
    const P = {
      g,
      rng,
      ri: (a, b) => a + Math.floor(rng() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(rng() * arr.length)],
      p(x, y, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); },
      r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); },
      speckle(n, cols, x0 = 0, y0 = 0, w = g.canvas.width, h = g.canvas.height) {
        for (let i = 0; i < n; i++) P.p(x0 + P.ri(0, w - 1), y0 + P.ri(0, h - 1), P.pick(cols));
      },
      ellipse(cx, cy, rx, ry, c) {
        g.fillStyle = c;
        for (let y = -ry; y <= ry; y++) {
          const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1))));
          g.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2 + 1, 1);
        }
      },
      ring(cx, cy, rx, ry, c, step = 0) {
        // Viền ellipse pixel (Bresenham-ish theo góc)
        const n = Math.ceil((rx + ry) * 4);
        for (let i = 0; i < n; i++) {
          if (step && i % step) continue;
          const a = (i / n) * Math.PI * 2;
          P.p(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), c);
        }
      },
      line(x0, y0, x1, y1, c) {
        x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        for (;;) {
          P.p(x0, y0, c);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
      },
      /** Viền 1px quanh mọi pixel đục (dùng cho prop). */
      outline(c) {
        const w = g.canvas.width, h = g.canvas.height;
        const d = g.getImageData(0, 0, w, h).data;
        const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
        g.fillStyle = c;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (solid(x, y)) continue;
          if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) g.fillRect(x, y, 1, 1);
        }
      },
    };
    return P;
  }

  // ---------------- Các painter ----------------
  const O = '#15101f'; // viền chuẩn pack

  function grass(P, base, dark, light, extra) {
    P.r(0, 0, 16, 16, base);
    P.speckle(26, [dark]);
    P.speckle(14, [light]);
    for (let i = 0; i < 4; i++) {
      const x = P.ri(1, 14), y = P.ri(2, 15);
      P.p(x, y, light); P.p(x - 1, y - 1, light); P.p(x + 1, y - 1, light);
    }
    if (extra) extra(P);
  }

  function stoneFloor(P, base, crack, peb, moss) {
    P.r(0, 0, 16, 16, base);
    P.speckle(22, ['#353845', '#404352']);
    for (let k = 0; k < 2; k++) {
      let x = P.ri(1, 14), y = P.ri(1, 14);
      for (let i = 0; i < 5; i++) { P.p(x, y, crack); x += P.ri(-1, 1); y += P.ri(0, 1); }
    }
    for (let k = 0; k < 3; k++) {
      const x = P.ri(1, 13), y = P.ri(1, 14);
      P.r(x, y, 2, 1, peb); P.p(x, y + 1, crack);
    }
    if (moss) P.speckle(8, [moss]);
  }

  function crystal(P, x, base, hgt, wid, main, light, dark) {
    for (let i = 0; i < hgt; i++) {
      const y = base - i;
      const ww = Math.max(1, Math.round(wid * (1 - i / (hgt + 1))));
      const x0 = x - Math.floor(ww / 2);
      P.r(x0, y, ww, 1, main);
      P.p(x0, y, light);
      if (ww > 2) P.p(x0 + ww - 1, y, dark);
    }
  }

  function water(P, base, wave, hi) {
    P.r(0, 0, 16, 16, base);
    for (let i = 0; i < 5; i++) {
      const x = P.ri(0, 12), y = P.ri(1, 15);
      P.r(x, y, P.ri(2, 4), 1, wave);
    }
    P.speckle(4, [hi]);
  }

  function shingles(P, x0, y0, w, h, a, b) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) P.p(x0 + x, y0 + y, (Math.floor(y / 3) + Math.floor((x + (Math.floor(y / 3) % 2) * 2) / 4)) % 2 ? a : b);
    }
  }

  const PAINTERS = {
    // ===== Rừng Jura =====
    jura_floor_grass_0: (P) => grass(P, '#4a8238', '#3f7230', '#5c9a48'),
    jura_floor_grass_1: (P) => grass(P, '#4a8238', '#3f7230', '#5c9a48', (P2) => {
      for (let i = 0; i < 2; i++) { const x = P2.ri(2, 12), y = P2.ri(2, 13); P2.r(x, y, 2, 1, '#8a8a7a'); P2.p(x, y + 1, '#5a5a50'); }
    }),
    jura_floor_grass_2: (P) => grass(P, '#4a8238', '#3f7230', '#5c9a48', (P2) => {
      P2.ellipse(P2.ri(5, 10), P2.ri(6, 10), 3, 2, '#6b5a3a');
      for (let i = 0; i < 3; i++) P2.p(P2.ri(1, 14), P2.ri(1, 14), P2.pick(['#fff4b0', '#ffffff', '#ffb0d0']));
    }),
    jura_wall_hedge_top: (P) => {
      P.r(0, 0, 16, 16, '#22441e');
      for (let i = 0; i < 14; i++) { const x = P.ri(0, 14), y = P.ri(0, 14); P.r(x, y, 2, 2, '#2f5c29'); }
      P.speckle(10, ['#43803a']);
      P.speckle(10, ['#173014']);
    },
    jura_wall_hedge_front: (P) => {
      P.r(0, 0, 16, 16, '#1d3a1a');
      for (let x = 0; x < 16; x += 2) P.r(x, 0, 2, 3 + ((x * 7) % 3), '#2f5c29');
      P.r(0, 0, 16, 1, '#43803a');
      for (let i = 0; i < 12; i++) { const x = P.ri(0, 15), y = P.ri(4, 13); P.r(x, y, 1, P.ri(1, 3), P.pick(['#2a5225', '#3a6e33', '#16301a'])); }
      P.r(0, 14, 16, 2, '#0f200d');
    },
    jura_prop_crate: (P) => {
      P.r(1, 3, 14, 12, '#9a6a3a');
      P.r(1, 3, 14, 1, '#c08850');
      P.r(1, 7, 14, 1, '#7a5230'); P.r(1, 11, 14, 1, '#7a5230');
      P.line(2, 4, 13, 14, '#7a5230'); P.line(3, 4, 14, 14, '#6a4628');
      for (const [x, y] of [[2, 4], [13, 4], [2, 13], [13, 13]]) P.p(x, y, '#d8c8a0');
      P.outline(O);
    },
    jura_prop_crate_broken: (P) => {
      P.r(2, 12, 6, 2, '#9a6a3a'); P.r(9, 13, 5, 2, '#7a5230'); P.r(4, 10, 2, 3, '#c08850');
      P.line(10, 10, 13, 12, '#9a6a3a'); P.r(1, 14, 3, 1, '#7a5230');
      P.outline(O);
    },
    jura_prop_jar: (P) => {
      P.ellipse(8, 10, 5, 4, '#b0603a');
      P.r(5, 4, 6, 3, '#a05030');
      P.r(4, 3, 8, 2, '#d08050');
      P.r(4, 12, 9, 2, '#7a3a22');
      P.p(5, 8, '#e0a070'); P.p(5, 9, '#e0a070'); P.p(6, 7, '#e0a070');
      P.r(6, 3, 4, 1, '#3a1a0e');
      P.outline(O);
    },
    jura_prop_jar_broken: (P) => {
      P.ellipse(8, 13, 4, 1, '#7a3a22');
      P.r(4, 11, 3, 2, '#b0603a'); P.r(10, 12, 3, 2, '#d08050'); P.p(12, 10, '#b0603a'); P.p(3, 14, '#d08050');
      P.outline(O);
    },
    jura_prop_stump: (P) => {
      P.r(3, 7, 10, 7, '#5a3a22');
      for (let x = 4; x < 13; x += 3) P.r(x, 8, 1, 6, '#432a18');
      P.r(2, 13, 2, 2, '#5a3a22'); P.r(12, 13, 2, 2, '#5a3a22');
      P.ellipse(8, 7, 5, 2, '#c09a66');
      P.ring(8, 7, 3, 1, '#a07a4a');
      P.p(8, 7, '#a07a4a');
      P.outline(O);
    },
    jura_prop_flower: (P) => {
      for (let i = 0; i < 4; i++) {
        const x = P.ri(3, 12), y = P.ri(6, 13);
        P.p(x, y + 1, '#3f7a35'); P.p(x - 1, y + 2, '#3f7a35'); P.p(x + 1, y + 2, '#2f6a2c');
        const pet = P.pick(['#ff8fb8', '#ffffff', '#b48cff', '#ffd166']);
        P.p(x - 1, y, pet); P.p(x + 1, y, pet); P.p(x, y - 1, pet); P.p(x, y + 1, pet); P.p(x, y, '#ffe066');
      }
    },
    jura_prop_herb: (P) => {
      P.line(8, 14, 8, 8, '#3f8a4a');
      P.line(8, 12, 4, 10, '#4f9a4a'); P.line(8, 11, 12, 9, '#4f9a4a');
      P.r(5, 14, 6, 1, '#2f6a3a');
      for (const [x, y] of [[8, 6], [4, 9], [12, 8]]) { P.r(x - 1, y - 1, 3, 3, '#e8f8d0'); P.p(x, y, '#9ad070'); }
    },
    jura_prop_herb_picked: (P) => {
      P.r(6, 14, 4, 1, '#2f6a3a'); P.p(7, 13, '#3f8a4a'); P.p(9, 13, '#3f8a4a');
    },
    jura_prop_moss_rock: (P) => {
      P.ellipse(8, 10, 6, 4, '#7a7f88');
      P.ellipse(8, 12, 6, 2, '#5a5e66');
      P.r(4, 7, 3, 1, '#9aa0aa');
      P.ellipse(7, 7, 4, 1, '#5a9a45');
      P.speckle(5, ['#78b85a'], 4, 6, 8, 3);
      P.outline(O);
    },
    jura_prop_chest_closed: (P) => {
      P.r(2, 8, 12, 6, '#8a4a28');
      P.r(2, 4, 12, 4, '#a85a30'); P.r(3, 3, 10, 1, '#a85a30');
      P.r(2, 8, 12, 1, '#e0b040');
      P.r(4, 3, 1, 11, '#e0b040'); P.r(11, 3, 1, 11, '#e0b040');
      P.r(7, 7, 2, 3, '#ffe080'); P.p(7, 9, '#5a3010');
      P.r(3, 4, 8, 1, '#c87a48');
      P.outline(O);
    },
    jura_prop_chest_open: (P) => {
      P.r(2, 2, 12, 3, '#6a3a1e'); P.r(4, 2, 1, 3, '#e0b040'); P.r(11, 2, 1, 3, '#e0b040');
      P.r(2, 6, 12, 8, '#8a4a28');
      P.r(3, 6, 10, 3, '#2a1208');
      P.speckle(5, ['#ffd040', '#fff0a0'], 3, 6, 10, 2);
      P.r(2, 9, 12, 1, '#e0b040'); P.r(4, 9, 1, 5, '#e0b040'); P.r(11, 9, 1, 5, '#e0b040');
      P.outline(O);
    },
    jura_portal_next: (P) => {
      P.ellipse(16, 22, 14, 7, '#0f3a4c');
      P.ellipse(16, 22, 11, 5, '#1a6a8a');
      P.ellipse(16, 22, 6, 3, '#5ad8ff');
      P.ring(16, 22, 14, 7, '#5ad8ff');
      P.ring(16, 22, 11, 5, '#b8f4ff', 3);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        P.p(Math.round(16 + Math.cos(a) * 12.5), Math.round(22 + Math.sin(a) * 6), '#ffffff');
      }
    },

    // ===== Hang Veldora =====
    cave_floor_stone_0: (P) => stoneFloor(P, '#3a3d4a', '#2a2c37', '#4b4f5e'),
    cave_floor_stone_1: (P) => stoneFloor(P, '#373a47', '#2a2c37', '#484c5a', '#3f5a4a'),
    cave_floor_flagstone: (P) => {
      P.r(0, 0, 16, 16, '#2a2c36');
      const rows = [[0, 5, 0], [5, 5, 4], [10, 6, 2]];
      for (const [y, h, off] of rows) {
        for (let x = -off; x < 16; x += 8) {
          const c = P.pick(['#4a4d5c', '#454857', '#4e5163']);
          P.r(x + 1, y + 1, 7, h - 1, c);
          P.r(x + 1, y + 1, 7, 1, '#57596b');
        }
      }
    },
    cave_floor_water: (P) => water(P, '#1d4466', '#2a5f8a', '#6fb0d8'),
    cave_wall_cliff_top: (P) => {
      P.r(0, 0, 16, 16, '#23252f');
      P.speckle(20, ['#2e3140', '#1b1c24']);
      for (let i = 0; i < 3; i++) P.r(P.ri(0, 13), P.ri(0, 13), 2, 2, '#383b4d');
    },
    cave_wall_cliff_front: (P) => {
      P.r(0, 0, 16, 16, '#33364a');
      for (let x = 1; x < 16; x += 3) P.r(x, 3, 1, 12, '#2a2c3c');
      for (let i = 0; i < 4; i++) P.r(P.ri(0, 13), P.ri(4, 12), P.ri(2, 3), 1, '#3f4356');
      P.r(0, 0, 16, 2, '#4e5266');
      P.r(0, 2, 16, 1, '#3d4055');
      P.r(0, 15, 16, 1, '#1c1d27');
      P.line(P.ri(3, 12), 4, P.ri(3, 12), 12, '#26283a');
    },
    cave_prop_magisteel_cyan: (P) => {
      crystal(P, 8, 18, 15, 5, '#4fd0ff', '#c8f4ff', '#1c6a8a');
      crystal(P, 4, 18, 9, 4, '#3ab8e8', '#a8ecff', '#1c5a7a');
      crystal(P, 12, 18, 11, 4, '#3ab8e8', '#a8ecff', '#1c5a7a');
      P.r(2, 18, 12, 1, '#3a3d4a');
      P.outline('#0e2430');
    },
    cave_prop_magisteel_purple: (P) => {
      crystal(P, 8, 18, 15, 5, '#b070ff', '#ead0ff', '#5a2a8a');
      crystal(P, 4, 18, 10, 4, '#9a58e8', '#e0b8ff', '#4a2278');
      crystal(P, 12, 18, 8, 4, '#9a58e8', '#e0b8ff', '#4a2278');
      P.r(2, 18, 12, 1, '#3a3d4a');
      P.outline('#1c0e30');
    },
    cave_prop_magisteel_cyan_broken: (P) => {
      P.r(5, 13, 2, 2, '#4fd0ff'); P.r(9, 14, 3, 1, '#a8ecff'); P.p(3, 14, '#3ab8e8'); P.p(12, 12, '#4fd0ff'); P.r(6, 15, 5, 1, '#1c6a8a');
      P.outline('#0e2430');
    },
    cave_prop_magisteel_purple_broken: (P) => {
      P.r(5, 13, 2, 2, '#b070ff'); P.r(9, 14, 3, 1, '#e0b8ff'); P.p(3, 14, '#9a58e8'); P.p(12, 12, '#b070ff'); P.r(6, 15, 5, 1, '#5a2a8a');
      P.outline('#1c0e30');
    },
    cave_prop_hipokute: (P) => {
      P.line(8, 14, 8, 7, '#3f8a4a');
      P.line(8, 12, 4, 9, '#3f8a4a'); P.line(8, 11, 12, 8, '#3f8a4a');
      P.r(5, 13, 6, 1, '#2f6a3a');
      for (const [x, y] of [[8, 5], [4, 8], [12, 7]]) { P.r(x - 1, y - 1, 3, 3, '#7ac8ff'); P.p(x, y - 1, '#e8f8ff'); }
    },
    cave_prop_hipokute_picked: (P) => {
      P.r(6, 13, 4, 1, '#2f6a3a'); P.p(7, 12, '#3f8a4a'); P.p(9, 12, '#3f8a4a');
    },
    cave_prop_magisteel_ore: (P) => {
      P.ellipse(8, 12, 6, 3, '#3a3d4a');
      P.ellipse(8, 11, 5, 2, '#4a4e5c');
      crystal(P, 6, 11, 5, 3, '#4fd0ff', '#c8f4ff', '#1c6a8a');
      crystal(P, 10, 11, 4, 2, '#4fd0ff', '#c8f4ff', '#1c6a8a');
      P.p(4, 11, '#a8ecff'); P.p(12, 12, '#a8ecff');
      P.outline('#15161f');
    },
    cave_prop_magisteel_ore_mined: (P) => {
      P.ellipse(8, 12, 6, 3, '#3a3d4a');
      P.ellipse(8, 11, 5, 2, '#2e313c');
      P.p(6, 11, '#1c6a8a'); P.p(10, 12, '#1c6a8a');
      P.outline('#15161f');
    },
    cave_prop_underground_lake: (P) => {
      // Điểm điều tra hồ nước ngầm: gợn nước phát sáng
      P.ring(8, 11, 6, 3, '#7fd8ff');
      P.ring(8, 11, 3, 1, '#c8f4ff');
      P.p(8, 6, '#c8f4ff'); P.p(7, 7, '#7fd8ff'); P.p(9, 7, '#7fd8ff'); P.p(8, 8, '#7fd8ff');
    },
    cave_prop_stalagmite: (P) => {
      for (let y = 3; y < 24; y++) {
        const t = (y - 3) / 20;
        const w = Math.max(1, Math.round(1 + t * 10));
        const x0 = 8 - Math.floor(w / 2);
        P.r(x0, y, w, 1, '#4a4d5c');
        P.p(x0, y, '#5c6072');
        if (w > 2) P.r(x0 + w - 2, y, 2, 1, '#34364a');
      }
      P.r(2, 23, 12, 1, '#2a2c37');
      P.outline('#1c1d27');
    },
    cave_prop_seal_rune: (P) => {
      P.ring(32, 32, 30, 30, '#b070ff');
      P.ring(32, 32, 29, 29, '#5a2a8a');
      P.ring(32, 32, 24, 24, '#e0b8ff', 2);
      const tri = (rot) => {
        const pts = [0, 1, 2].map((i) => {
          const a = rot + (i / 3) * Math.PI * 2;
          return [32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22];
        });
        for (let i = 0; i < 3; i++) P.line(pts[i][0], pts[i][1], pts[(i + 1) % 3][0], pts[(i + 1) % 3][1], '#c890ff');
      };
      tri(-Math.PI / 2);
      tri(Math.PI / 2);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const x = Math.round(32 + Math.cos(a) * 27), y = Math.round(32 + Math.sin(a) * 27);
        P.r(x - 1, y - 1, 2, 2, '#ffd86b');
      }
      P.ellipse(32, 32, 3, 3, '#e0b8ff');
    },

    // ===== Làng =====
    village_grass_0: (P) => grass(P, '#5a9a45', '#4f8a3c', '#6eb058'),
    village_grass_1: (P) => grass(P, '#58963f', '#4c8538', '#6eb058', (P2) => P2.speckle(2, ['#fff4b0', '#ffffff'])),
    village_path: (P) => {
      P.r(0, 0, 16, 16, '#a68b5b');
      P.speckle(26, ['#957a4c', '#b39a68']);
      for (let i = 0; i < 3; i++) { const x = P.ri(1, 13), y = P.ri(1, 13); P.r(x, y, 2, 1, '#c0a878'); P.p(x, y + 1, '#806840'); }
    },
    village_plaza: (P) => {
      P.r(0, 0, 16, 16, '#6a655c');
      for (const [x, y] of [[0, 0], [8, 0], [4, 5], [12, 5], [0, 10], [8, 10]]) {
        P.r(x + 1, y + 1, 6, 4, P.pick(['#a09a8c', '#958f82', '#aaa496']));
        P.r(x + 1, y + 1, 6, 1, '#b8b2a4');
      }
    },
    village_water: (P) => water(P, '#2a6a9a', '#3a80b0', '#a8dcff'),
    village_wall_fence: (P) => {
      P.r(0, 0, 16, 16, '#3a5a2a');
      for (let x = 0; x < 16; x += 4) { P.ellipse(x + 2, 8, 2, 2, '#8a5a30'); P.p(x + 2, 8, '#6a4220'); }
    },
    village_wall_fence_front: (P) => {
      P.r(0, 0, 16, 16, '#5a9a45');
      for (let x = 0; x < 16; x += 4) {
        P.r(x, 3, 4, 13, '#8a5a30');
        P.r(x + 3, 3, 1, 13, '#5a3a1e');
        P.r(x + 1, 1, 2, 2, '#a86a3a');
        P.p(x + 1, 3, '#b87a48');
      }
      P.r(0, 8, 16, 1, '#5a3a1e');
      P.r(0, 15, 16, 1, '#2a1a0e');
    },
    village_tree: (P) => {
      P.r(13, 27, 6, 13, '#6a4226'); P.r(17, 27, 2, 13, '#4a2e18');
      P.r(11, 38, 10, 2, '#4a2e18');
      for (const [x, y, r] of [[16, 14, 10], [9, 19, 7], [23, 19, 7], [16, 22, 9]]) P.ellipse(x, y, r, r - 1, '#2f6a2c');
      for (const [x, y, r] of [[14, 11, 6], [8, 17, 4], [21, 16, 5]]) P.ellipse(x, y, r, r - 1, '#3f8a38');
      P.speckle(14, ['#56a84a'], 6, 5, 18, 12);
      P.outline('#16301a');
    },
    village_hut_straw: (P) => {
      P.r(8, 24, 48, 22, '#8a6a44');
      for (let y = 27; y < 46; y += 4) P.r(8, y, 48, 1, '#6a5034');
      P.r(28, 32, 9, 14, '#4a2e18'); P.p(35, 39, '#e0b040');
      P.r(14, 30, 7, 6, '#2a4a5a'); P.r(17, 30, 1, 6, '#6a5034');
      for (let y = 4; y < 26; y++) {
        const inset = Math.max(0, 22 - y);
        P.r(2 + Math.floor(inset * 0.9), y, 60 - Math.floor(inset * 1.8), 1, y % 3 ? '#d8b860' : '#b8983c');
      }
      P.outline('#2a1a0e');
    },
    village_house_wood: (P) => {
      P.r(6, 26, 52, 24, '#b89060');
      for (let x = 6; x < 58; x += 6) P.r(x, 26, 1, 24, '#8a6a44');
      P.r(27, 34, 10, 16, '#5a3a22'); P.p(35, 42, '#ffd86b');
      P.r(12, 32, 9, 7, '#7ad0ff'); P.r(43, 32, 9, 7, '#7ad0ff');
      shingles(P, 2, 6, 60, 20, '#8a3a2a', '#6a2a1e');
      P.r(0, 25, 64, 2, '#4a1a12');
      P.outline('#24140a');
    },
    hub_dungeon_gate: (P) => {
      P.ellipse(48, 46, 30, 16, '#0f3a4c');
      P.ellipse(48, 46, 24, 12, '#1a6a8a');
      P.ellipse(48, 46, 14, 7, '#5ad8ff');
      P.ring(48, 46, 30, 16, '#b8f4ff', 2);
      for (const x of [10, 74]) {
        P.r(x, 14, 12, 50, '#7a7f8a'); P.r(x, 14, 3, 50, '#9aa0aa'); P.r(x + 9, 14, 3, 50, '#5a5e66');
        P.r(x - 2, 58, 16, 6, '#5a5e66');
      }
      P.r(2, 6, 92, 9, '#a83a2a'); P.r(2, 6, 92, 2, '#d04a36'); P.r(2, 13, 92, 2, '#7a2a1e');
      P.r(8, 20, 80, 4, '#a83a2a');
      P.r(38, 8, 20, 12, '#2a1a10'); P.r(40, 10, 16, 8, '#e0b040');
      P.outline('#1a0e08');
    },
    hub_quest_board: (P) => {
      P.r(5, 18, 3, 14, '#6a4226'); P.r(24, 18, 3, 14, '#6a4226');
      P.r(2, 3, 28, 18, '#a07a48'); P.r(2, 3, 28, 2, '#c09a66');
      for (const [x, y] of [[5, 7], [13, 6], [21, 8], [8, 13], [17, 13]]) {
        P.r(x, y, 7, 6, '#f0e8d0'); P.r(x + 1, y + 2, 5, 1, '#8a8070'); P.r(x + 1, y + 4, 4, 1, '#8a8070'); P.p(x + 3, y, '#d03030');
      }
      P.outline('#2a1a0e');
    },
    hub_forge: (P) => {
      P.r(4, 30, 88, 40, '#7a7f8a');
      for (let y = 30; y < 70; y += 5) for (let x = 4 + ((y / 5) % 2) * 6; x < 92; x += 12) P.r(x, y, 1, 5, '#5a5e66');
      for (let y = 34; y < 70; y += 5) P.r(4, y, 88, 1, '#5a5e66');
      shingles(P, 0, 10, 96, 20, '#5a3a2a', '#4a2e20');
      P.r(68, 0, 12, 22, '#6a6a70'); P.r(68, 0, 12, 2, '#ff8a3a'); P.p(72, 0, '#ffe08a');
      P.r(40, 46, 16, 24, '#3a2414');
      P.r(14, 42, 16, 12, '#ff8a3a'); P.r(16, 44, 12, 8, '#ffd06a');
      P.r(64, 42, 18, 10, '#2a2a30'); P.r(66, 40, 14, 3, '#4a4a52');
      P.outline('#1a120c');
    },
    hub_alchemy: (P) => {
      P.r(4, 30, 88, 40, '#b89060');
      for (let x = 4; x < 92; x += 6) P.r(x, 30, 1, 40, '#8a6a44');
      shingles(P, 0, 8, 96, 22, '#2a7a7a', '#1f5f60');
      P.r(74, 0, 10, 16, '#7a7f8a'); P.speckle(6, ['#9af0b0', '#d0ffe0'], 72, 0, 14, 4);
      P.r(42, 46, 14, 24, '#5a3a22');
      P.ellipse(22, 48, 7, 7, '#7ad0ff'); P.ring(22, 48, 7, 7, '#5a3a22');
      P.r(66, 38, 18, 18, '#e8dcc0'); P.r(73, 40, 4, 4, '#4ad08a'); P.ellipse(75, 49, 5, 5, '#4ad08a'); P.p(73, 47, '#c8ffe0');
      P.outline('#24140a');
    },
    hub_companion_den: (P) => {
      for (let y = 4; y < 62; y++) {
        const w = Math.round(10 + (y - 4) * 1.4);
        P.r(48 - w / 2, y, w, 1, y % 6 < 3 ? '#30344a' : '#3a3f58');
      }
      P.ellipse(48, 52, 16, 12, '#0c0e18');
      P.ellipse(48, 26, 7, 7, '#e0b040'); P.ellipse(48, 26, 5, 5, '#30344a');
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; P.p(Math.round(48 + Math.cos(a) * 3), Math.round(26 + Math.sin(a) * 3), '#ffe080'); }
      P.r(14, 60, 68, 4, '#5a3a22');
      P.outline('#0a0c14');
    },
    hub_labyrinth_gate: (P) => {
      P.r(6, 16, 84, 56, '#4a3a6a');
      for (let y = 16; y < 72; y += 6) P.r(6, y, 84, 1, '#3a2a58');
      P.ellipse(48, 20, 42, 16, '#4a3a6a');
      P.ellipse(48, 52, 24, 20, '#140a24');
      P.r(24, 52, 48, 20, '#140a24');
      P.ring(48, 52, 18, 14, '#b070ff', 2);
      P.ring(48, 52, 10, 8, '#e0b8ff', 3);
      for (let i = 0; i < 7; i++) P.r(14 + i * 11, 10 + (i % 2) * 3, 3, 3, '#d8a0ff');
      P.outline('#0e0818');
    },
  };
  PAINTERS.village_hut = PAINTERS.village_hut_straw;

  // ---------------- Bộ đệm ----------------
  const cache = new Map();
  const fileImages = new Map(); // id → HTMLImageElement đã tải

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  const TileArt = {
    PAINTERS,

    size(id) {
      const def = T.DataTables.tile(id);
      if (def && def.size) return def.size;
      return [16, 16];
    },

    /** Nạp ảnh PNG thật cho tile khai báo "file" trong tilesets.json. */
    preloadFiles() {
      const tiles = (T.DataTables.raw.tilesets && T.DataTables.raw.tilesets.tiles) || {};
      const jobs = [];
      for (const [id, def] of Object.entries(tiles)) {
        if (!def.file || fileImages.has(id)) continue;
        jobs.push(new Promise((res) => {
          const img = new Image();
          img.onload = () => { fileImages.set(id, img); res(); };
          img.onerror = () => { console.warn('[TileArt] Không tải được', def.file, '→ vẽ thủ tục'); res(); };
          img.src = def.file;
        }));
      }
      return Promise.all(jobs);
    },

    /** Bước 8 (Dev Asset Loader): thay ảnh tile lúc chạy. */
    setImage(id, img) {
      fileImages.set(id, img);
      for (const k of [...cache.keys()]) if (k.startsWith(id + '#')) cache.delete(k);
    },

    get(id, variant = 0) {
      if (fileImages.has(id)) return fileImages.get(id);
      const key = id + '#' + variant;
      if (cache.has(key)) return cache.get(key);
      const [w, h] = this.size(id);
      const c = makeCanvas(w, h);
      const g = c.getContext('2d');
      const rng = T.seededRng(key);
      const painter = PAINTERS[id];
      if (painter) {
        painter(pen(g, rng), w, h);
      } else {
        // Greybox tile: màu theo hash + viết tắt ID
        const hue = hashStr(id) % 360;
        g.fillStyle = `hsl(${hue},45%,40%)`;
        g.fillRect(0, 0, w, h);
        g.fillStyle = `hsl(${hue},45%,60%)`;
        g.fillRect(0, 0, w, 1);
        g.fillRect(0, 0, 1, h);
        g.fillStyle = '#fff';
        g.font = '6px monospace';
        g.fillText(id.split('_').map((s) => s[0]).join('').slice(0, 3).toUpperCase(), 1, 7);
      }
      cache.set(key, c);
      return c;
    },
  };

  T.TileArt = TileArt;
})();
