/**
 * Core.js — Namespace, cấu hình chung, tiện ích và EventBus
 * ---------------------------------------------------------
 * Dự án dùng <script> thường (KHÔNG dùng ES module) để chạy được khi mở
 * index.html bằng file:// (Chrome chặn module qua file://).
 * Mọi module gắn vào window.Tensura.
 */
(function () {
  'use strict';

  const Tensura = (window.Tensura = window.Tensura || {});

  // ------------------------------------------------------------------
  // CONFIG — các hằng số chuẩn sprite của dự án
  // ------------------------------------------------------------------
  Tensura.Config = Object.freeze({
    VERSION: '0.1.0-step1',
    VIEW_W: 960, // độ phân giải logic của canvas (16:9)
    VIEW_H: 540,
    TILE: 16, // 1 ô bản đồ = 16 px ở 1x
    WORLD_SCALE: 3, // nhân vật 32×32 → 96 px trên màn hình (yêu cầu 3x–4x)
    PORTRAIT_SCALE: 4, // phóng to sprite khi xem trong gallery / bảng nhân vật
    FIXED_DT: 1 / 60,

    // Kích thước khung chuẩn theo loại (dùng cho Greybox khi chưa có ảnh)
    SPRITE_SIZE: Object.freeze({
      character: [32, 32],
      normal: [32, 32],
      elite: [32, 32],
      boss: [48, 48],
      dragon: [64, 64],
    }),

    // Đúng 2 góc nhìn + 3 trạng thái
    VIEWS: Object.freeze(['front', 'back']),
    STATES: Object.freeze(['idle', 'walk', 'attack']),
    DEFAULT_FPS: Object.freeze({ idle: 6, walk: 8, attack: 11 }),
    HAND_SIZE: 4, // bàn tay vuông 4×4 px

    SAVE_KEY: 'tensura_rpg_save_v1',
    SETTINGS_KEY: 'tensura_rpg_settings_v1',
    AUTOSAVE_INTERVAL: 30, // giây
  });

  // ------------------------------------------------------------------
  // Utils
  // ------------------------------------------------------------------
  const Utils = (Tensura.Utils = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    randInt: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    deepClone: (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o))),

    /** Gộp sâu: giữ cấu trúc `base`, ghi đè bằng giá trị có trong `over`. */
    deepMerge(base, over) {
      if (Array.isArray(base) || Array.isArray(over)) return over !== undefined ? over : base;
      if (typeof base !== 'object' || base === null) return over !== undefined ? over : base;
      const out = { ...base };
      if (over && typeof over === 'object') {
        for (const k of Object.keys(over)) {
          out[k] = k in base ? Utils.deepMerge(base[k], over[k]) : over[k];
        }
      }
      return out;
    },

    /** Màu ổn định theo chuỗi ID — dùng cho Greybox. */
    colorFromId(id) {
      let h = 0;
      for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
      return `hsl(${h % 360}, 55%, 52%)`;
    },

    dirname(p) {
      const i = p.lastIndexOf('/');
      return i < 0 ? '' : p.slice(0, i);
    },
    joinPath(...parts) {
      return parts
        .filter((p) => p !== undefined && p !== null && p !== '')
        .join('/')
        .replace(/\/{2,}/g, '/');
    },
    isFileProtocol: () => location.protocol === 'file:',
  });

  // ------------------------------------------------------------------
  // EventBus — giao tiếp lỏng giữa các module
  // Sự kiện chính: 'state:changed', 'save:done', 'scene:changed', 'assets:progress'
  // ------------------------------------------------------------------
  class EventBus {
    constructor() {
      this.map = new Map();
    }
    on(evt, fn) {
      if (!this.map.has(evt)) this.map.set(evt, new Set());
      this.map.get(evt).add(fn);
      return () => this.off(evt, fn);
    }
    off(evt, fn) {
      const s = this.map.get(evt);
      if (s) s.delete(fn);
    }
    emit(evt, payload) {
      const s = this.map.get(evt);
      if (!s) return;
      for (const fn of [...s]) {
        try {
          fn(payload);
        } catch (err) {
          console.error(`[EventBus] lỗi khi xử lý "${evt}":`, err);
        }
      }
    }
  }
  Tensura.EventBus = EventBus;
  Tensura.events = new EventBus();

  // ------------------------------------------------------------------
  // Toast — thông báo nhỏ góc dưới (DOM)
  // ------------------------------------------------------------------
  Tensura.toast = function (msg, ms = 1800) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    layer.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 400);
  };
})();
