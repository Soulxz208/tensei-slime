/**
 * VoiceTester.js — Bước 9: bảng Debug "🗣 Nghe giọng" — nghe thử nhanh mọi câu thoại + SFX + đổi BGM
 * --------------------------------------------------------------------------------------------------
 * DebugBar → "🗣 Nghe giọng". Mỗi nhân vật 1 hàng: Đánh 1/2 · Kỹ năng · Ult (Ult có ducking BGM như trong trận)
 * · Đau. Phía dưới: 4 nút BGM và toàn bộ SFX tổng hợp.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const LABEL = { atk_1: 'Đánh 1', atk_2: 'Đánh 2', skill_1: 'Kỹ năng', ult: 'Ult', ult_megiddo: 'Megiddo', hurt: 'Đau', notice_skill: 'Học KN', notice_evolve: 'Tiến hoá' };
  const ORDER = ['atk_1', 'atk_2', 'skill_1', 'ult', 'ult_megiddo', 'hurt', 'notice_skill', 'notice_evolve'];

  function el(tag, css, html) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  const VoiceTester = {
    box: null,
    open() {
      if (this.box) { this.close(); return; }
      if (T.VfxTester && T.VfxTester.box) T.VfxTester.close();
      T.Audio.unlock(); // bấm nút debug cũng là 1 cử chỉ người dùng
      const box = (this.box = el('div', [
        'position:fixed', 'right:6px', 'top:40px', 'z-index:60', 'width:330px', 'max-height:84vh', 'overflow:auto',
        'background:rgba(11,21,38,0.95)', 'border:1px solid #38BDF8', 'border-radius:6px', 'padding:8px 10px',
        'font:11px/1.3 system-ui,sans-serif', 'color:#dbeafe', 'box-shadow:0 6px 24px rgba(0,0,0,.5)',
      ].join(';')));
      const bar = document.getElementById('debug-bar');
      if (bar) box.style.top = Math.round(bar.getBoundingClientRect().bottom + 4) + 'px';
      const btn = (label, fn, css = '') => {
        const b = el('button', 'background:#16263F;color:#e0f2fe;border:1px solid #38BDF8;border-radius:4px;padding:1px 5px;cursor:pointer;font:11px system-ui;white-space:nowrap;' + css, label);
        b.type = 'button';
        b.addEventListener('click', (e) => { e.preventDefault(); b.blur(); fn(); });
        return b;
      };
      const head = el('div', 'display:flex;align-items:center;gap:6px;margin-bottom:6px');
      head.appendChild(el('b', 'color:#FBBF24;flex:1', '🗣 Nghe giọng & âm thanh'));
      head.appendChild(btn('✕', () => this.close(), 'border-color:#FB7185;background:#BE123C'));
      box.appendChild(head);
      this.line = el('div', 'color:#7DD3FC;margin-bottom:6px;min-height:14px', '');
      box.appendChild(this.line);

      const V = T.Voice, B = (window.TENSURA_AUDIO_BUNDLE && window.TENSURA_AUDIO_BUNDLE.voices) || {};
      const chars = Object.keys(B).sort((a, b) => (a === 'great_sage' ? -1 : b === 'great_sage' ? 1 : a === 'rimuru' ? -1 : b === 'rimuru' ? 1 : a.localeCompare(b)));
      if (!chars.length) box.appendChild(el('div', 'color:#FB7185', 'Chưa có file giọng — chạy tools/generate_voices.py rồi build_bundles.js'));
      for (const ch of chars) {
        const row = el('div', 'display:flex;flex-wrap:wrap;align-items:center;gap:3px;margin:2px 0');
        row.appendChild(el('span', 'width:66px;color:#bae6fd;flex:none', ch));
        for (const k of ORDER.filter((x) => B[ch][x])) {
          row.appendChild(btn(LABEL[k] || k, () => {
            const ok = k.startsWith('ult') ? V.ult(ch, k === 'ult' ? null : k.slice(4)) : V.play(ch, k, { interrupt: true, force: true });
            this.line.textContent = ok ? `${ch}/${k}: ${V.text(ch, k)}` : `${ch}/${k}: không phát được (âm lượng Voice = 0?)`;
          }, k.startsWith('ult') ? 'border-color:#A855F7' : ''));
        }
        box.appendChild(row);
      }
      box.appendChild(el('div', 'color:#FBBF24;margin:8px 0 3px', '🎵 Nhạc nền (crossfade 0.8s)'));
      const bg = el('div', 'display:flex;gap:3px;flex-wrap:wrap');
      for (const id of ['title', 'village', 'dungeon', 'boss']) bg.appendChild(btn(id, () => { T.AudioHooks.base = null; T.Audio.playBgm(id); this.line.textContent = `BGM: ${id}${(window.TENSURA_AUDIO_BUNDLE.bgm || {})[id] ? ' (file)' : ' (tổng hợp)'} — chuyển cảnh sẽ trả về nhạc tự động`; }));
      bg.appendChild(btn('⏹', () => { T.AudioHooks.base = null; T.Audio.stopBgm(); }));
      box.appendChild(bg);
      box.appendChild(el('div', 'color:#FBBF24;margin:8px 0 3px', '⚔ Hiệu ứng (SFX)'));
      const sf = el('div', 'display:flex;gap:3px;flex-wrap:wrap');
      for (const id of T.Audio.SFX_IDS) sf.appendChild(btn(id, () => { T.Audio.sfx(id, { gap: 0 }); this.line.textContent = `SFX: ${id}`; }));
      box.appendChild(sf);
      document.body.appendChild(box);
    },
    close() {
      if (this.box) this.box.remove();
      this.box = null;
    },
  };

  T.VoiceTester = VoiceTester;
})();
