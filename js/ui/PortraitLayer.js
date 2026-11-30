/**
 * PortraitLayer.js — Anime Standing Portrait có nhịp thở (DOM overlay)
 * --------------------------------------------------------------------
 * Vì sao dùng DOM <img> thay vì vẽ canvas? drawImage() chỉ lấy FRAME ĐẦU
 * của Animated WebP/GIF, còn <img> phát animation gốc. Layer này nằm đè
 * lên canvas trong #stage nên tự co giãn theo khung game.
 *
 * Quy tắc: CHỈ hiện cho nhân vật đã được đặt tên
 *   (DataTables.isNamed(charId, storyFlags) === true).
 * Ảnh thiếu/lỗi → portrait Greybox (khối màu + tên) vẫn có nhịp thở.
 * Nhịp thở: CSS @keyframes "breathe" (scaleY nhẹ, gốc ở chân) — chồng lên
 * animation gốc của WebP/GIF. Tắt bằng "portraitBreath": false trong characters.json.
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const failed = new Set(); // url đã lỗi → không thử lại

  const PortraitLayer = {
    root: null,
    slots: {},

    init() {
      this.root = document.getElementById('portrait-layer');
      for (const side of ['left', 'right']) {
        const el = document.createElement('div');
        el.className = `portrait portrait-${side} hidden`;
        this.root.appendChild(el);
        this.slots[side] = { el, charId: null };
      }
    },

    /**
     * Hiện portrait. Trả về false nếu nhân vật chưa được đặt tên (không hiện).
     * @param {string} charId
     * @param {'left'|'right'} side
     */
    show(charId, side = 'right') {
      const DT = T.DataTables;
      const flags = T.GameState.data.storyFlags;
      if (!charId || !DT.isNamed(charId, flags)) return false;
      const c = DT.character(charId);
      const slot = this.slots[side];
      if (slot.charId !== charId) {
        slot.charId = charId;
        slot.el.innerHTML = '';
        // Ưu tiên portrait trong pack (portraitId) → đường dẫn tay (portrait) → Greybox
        const packed = c.portraitId ? T.AssetRegistry.getPortrait(c.portraitId) : null;
        const url = packed ? packed.url : c.portrait;
        // WebP pack đã có nhịp thở Live2D sẵn → không chồng CSS breathe
        const breathe = packed && packed.animated ? false : c.portraitBreath !== false;
        slot.el.classList.toggle('breathe', breathe);
        if (url && !failed.has(url)) {
          const img = document.createElement('img');
          img.alt = c.name;
          img.draggable = false;
          img.onerror = () => {
            failed.add(url);
            if (slot.charId === charId) {
              slot.el.innerHTML = '';
              slot.el.appendChild(this._greybox(c));
            }
          };
          img.src = url;
          slot.el.appendChild(img);
        } else {
          slot.el.appendChild(this._greybox(c));
        }
      }
      slot.el.classList.remove('hidden');
      return true;
    },

    /** Làm tối portrait không nói. */
    focus(side) {
      for (const [s, slot] of Object.entries(this.slots)) slot.el.classList.toggle('dim', s !== side);
    },

    hide(side) {
      const slot = this.slots[side];
      if (slot) slot.el.classList.add('hidden');
    },
    hideAll() {
      for (const slot of Object.values(this.slots)) {
        slot.el.classList.add('hidden');
        slot.el.classList.remove('dim');
      }
      this.hideFrame();
    },

    // ---------------- Khung Portrait trong hộp thoại (Bước 3) ----------------
    /**
     * Hiện portrait trong khung vuông của hộp thoại.
     *   - Đã đặt tên + có Standing Portrait → ảnh động (crop nửa thân trên)
     *   - Chưa đặt tên / chưa có ảnh → khung màu nhân vật + ký hiệu / chữ cái đầu
     * @param rect {x,y,w,h} toạ độ logic 960×540 (DialogueBox.FRAME)
     */
    showFrame(charId, rect, opts = {}) {
      if (!this.frameEl) {
        this.frameEl = document.createElement('div');
        this.frameEl.className = 'portrait-frame hidden';
        this.root.appendChild(this.frameEl);
      }
      const el = this.frameEl;
      // Bước 10: chế độ "stand" — Standing Portrait nhô khỏi mép trên khung thoại, tan mềm ở đáy, nhịp thở
      el.classList.toggle('stand', !!opts.stand);
      el.classList.toggle('stand-right', opts.side === 'right');
      const W = T.Wide.realW(), H = T.Config.VIEW_H, ox = T.Wide.ox(); // Bước 16: rect theo khung 960 ở giữa
      Object.assign(el.style, {
        left: ((rect.x + ox) / W) * 100 + '%', top: (rect.y / H) * 100 + '%',
        width: (rect.w / W) * 100 + '%', height: (rect.h / H) * 100 + '%',
      });
      const DT = T.DataTables;
      const c = DT.character(charId) || { name: charId, color: '#556' };
      const named = DT.isNamed(charId, T.GameState.data.storyFlags);
      const packed = named && c.portraitId ? T.AssetRegistry.getPortrait(c.portraitId) : null;
      const url = named ? (packed ? packed.url : c.portrait) : null;
      const key = charId + '|' + (url || 'fallback');
      if (el.dataset.key !== key) {
        el.dataset.key = key;
        el.innerHTML = '';
        el.style.setProperty('--pc', c.color || '#556');
        const fallback = () => {
          el.innerHTML = '';
          const f = document.createElement('div');
          f.className = 'pf-fallback';
          const glyph = named ? (c.name || '?')[0] : '?'; // Bước 10: không dùng emoji
          f.innerHTML = `<span class="pf-glyph"></span><span class="pf-name"></span>`;
          f.querySelector('.pf-glyph').textContent = glyph;
          f.querySelector('.pf-name').textContent = named ? c.name : '???';
          el.appendChild(f);
        };
        if (url && !failed.has(url)) {
          const img = document.createElement('img');
          img.alt = c.name;
          img.draggable = false;
          // WebP trong pack đã có nhịp thở sẵn → không chồng CSS breathe
          el.classList.toggle('breathe', !(packed && packed.animated));
          img.onerror = () => { failed.add(url); if (el.dataset.key === key) fallback(); };
          img.src = url;
          el.appendChild(img);
        } else fallback();
      }
      el.classList.remove('hidden');
    },
    hideFrame() {
      if (this.frameEl) this.frameEl.classList.add('hidden');
    },

    _greybox(c) {
      const d = document.createElement('div');
      d.className = 'portrait-greybox';
      d.style.setProperty('--pc', c.color || '#6a7aa0');
      d.innerHTML = '<div class="pg-head"></div><div class="pg-body"></div>';
      const label = document.createElement('span');
      label.className = 'pg-label';
      label.textContent = `${c.name} (portrait greybox)`;
      d.appendChild(label);
      return d;
    },
  };

  T.PortraitLayer = PortraitLayer;
})();
