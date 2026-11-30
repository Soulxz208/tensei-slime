/**
 * VfxTester.js — Bước 8.5: bảng Debug bắn thử 28 HD Anime VFX tại bãi tập Làng (Hình Nhân Rơm)
 * ---------------------------------------------------------------------------------------------
 * DebugBar → "✨ Test VFX". Chọn 1 hiệu ứng: tự về Làng (nếu đang ở nơi khác), đặt Rimuru cạnh
 * Hình Nhân Rơm rồi bắn: slash_* từ tay Rimuru vào hình nhân; ult_* có hướng bắn từ Rimuru,
 * không hướng nổ ngay tại chân hình nhân. "▶ Lần lượt" phát cả 28 hiệu ứng liên tiếp.
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const NAMES = {
    rimuru: 'Rimuru', benimaru: 'Benimaru', shizue: 'Shizue', shion: 'Shion', souei: 'Souei', shuna: 'Shuna',
    hakurou: 'Hakurou', ranga: 'Ranga', geld: 'Geld', gabiru: 'Gabiru', gobta: 'Gobta', veldora: 'Veldora',
    diablo: 'Diablo', milim: 'Milim',
  };

  function el(tag, css, html) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  const VfxTester = {
    box: null,
    seqTimer: null,

    open() {
      if (this.box) { this.close(); return; }
      const HD = T.HDVFX;
      const box = (this.box = el('div', [
        'position:fixed', 'right:6px', 'top:40px', 'z-index:60', 'width:252px', 'max-height:84vh', 'overflow:auto',
        'background:rgba(11,21,38,0.94)', 'border:1px solid #38BDF8', 'border-radius:6px', 'padding:8px 10px',
        'font:11px/1.3 system-ui,sans-serif', 'color:#dbeafe', 'box-shadow:0 6px 24px rgba(0,0,0,.5)',
      ].join(';')));
      const head = el('div', 'display:flex;align-items:center;gap:6px;margin-bottom:6px');
      head.appendChild(el('b', 'color:#FBBF24;flex:1', '✨ HD VFX'));
      const btn = (label, fn, css = '') => {
        const b = el('button', 'background:#16263F;color:#e0f2fe;border:1px solid #38BDF8;border-radius:4px;padding:1px 5px;cursor:pointer;font:11px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + css, label);
        b.type = 'button';
        b.addEventListener('click', (e) => { e.preventDefault(); b.blur(); fn(b); });
        return b;
      };
      head.appendChild(btn('⬇ Nạp hết', () => HD.preload(HD.ids()).then(() => this.refresh())));
      head.appendChild(btn('▶ Lần lượt', () => this.sequence()));
      head.appendChild(btn('✕', () => this.close(), 'border-color:#FB7185;background:#BE123C'));
      box.appendChild(head);
      this.statusEl = el('div', 'color:#7DD3FC;margin-bottom:6px');
      box.appendChild(this.statusEl);

      // Nhóm theo nhân vật: [Chém] [Đại chiêu]
      const byChar = {};
      for (const id of HD.ids()) {
        const d = HD.def(id);
        (byChar[d.character] = byChar[d.character] || []).push(d);
      }
      this.cells = {};
      for (const [ch, list] of Object.entries(byChar)) {
        const row = el('div', 'display:flex;align-items:center;gap:3px;margin:2px 0');
        row.appendChild(el('span', 'width:52px;color:#bae6fd;flex:none', NAMES[ch] || ch));
        for (const d of list.sort((a, b) => (a.id < b.id ? 1 : -1))) { // slash trước, ult sau
          const ult = HD.isUlt(d.id);
          const label = ult ? '💥 ' + d.id.replace(`ult_${ch}_`, '').replace(/_/g, ' ') : '⚔ Chém';
          const b = btn(label, () => this.fire(d.id), ult ? 'border-color:#A855F7;flex:1;min-width:0;text-align:left' : 'flex:none;width:56px');
          b.title = `${d.id} · ${d.type} · ${d.frame_width}×${d.frame_height} · ${d.frame_count}f@${d.fps} · ${d.blend_mode}${d.directional ? ' · có hướng' : ''}`;
          this.cells[d.id] = b;
          row.appendChild(b);
        }
        box.appendChild(row);
      }
      box.appendChild(el('div', 'color:#94a3b8;margin-top:6px;font-size:11px', 'Bắn vào Hình Nhân Rơm (bãi tập Làng). Viền xanh lá = đã nạp sẵn.'));
      document.body.appendChild(box);
      // nằm ngay dưới thanh Debug (thanh có thể mở rộng nhiều hàng)
      const bar = document.getElementById('debug-bar');
      if (bar) box.style.top = Math.round(bar.getBoundingClientRect().bottom + 4) + 'px';
      this.refresh();
      this.timer = setInterval(() => this.refresh(), 400);
    },

    close() {
      if (this.box) this.box.remove();
      this.box = null;
      clearInterval(this.timer);
      clearTimeout(this.seqTimer);
    },

    refresh() {
      if (!this.box) return;
      const HD = T.HDVFX, s = HD.stats();
      this.statusEl.textContent = `Đã nạp ${s.ready}/${s.total}${s.loading ? ` · đang nạp ${s.loading}` : ''}`;
      for (const [id, b] of Object.entries(this.cells)) b.style.boxShadow = HD.ready(id) ? 'inset 0 0 0 1px #4ade80' : 'none';
    },

    /** Đảm bảo đang ở Làng rồi gọi fn(scene). */
    _inHub(fn) {
      const SM = T.SceneManager;
      if (SM.currentName === 'VILLAGE_HUB' && SM.current && SM.current.st && !(SM.transition && SM.transition.phase)) return fn(SM.current);
      const G = T.GameState;
      if (!G.data.storyFlags.gameStarted) { G.setFlags({ gameStarted: true, prologueDone: true }); G.absorbSkill('predator'); G.absorbSkill('great_sage'); }
      const off = T.events.on('scene:changed', (e) => {
        if (e.name !== 'VILLAGE_HUB') return;
        if (typeof off === 'function') off();
        setTimeout(() => fn(T.SceneManager.current), 700); // chờ hiệu ứng mờ chuyển cảnh
      });
      SM.change('VILLAGE_HUB', {});
    },

    /** Toạ độ Hình Nhân Rơm (giữa hitbox) + đặt Rimuru đứng bên trái, quay mặt vào. */
    _stage(sc) {
      const st = sc.st;
      const z = st.zones.find((q) => q.action === 'dummy');
      let tx, ty;
      if (z && z.b) { tx = z.b.col.x + z.b.col.w / 2; ty = z.b.col.y + z.b.col.h / 2 - 6; }
      else if (z) { tx = z.prop.x; ty = z.prop.y - 10; }
      else { tx = st.player.x + 50; ty = st.player.y - 8; }
      const p = st.player;
      // chỗ đứng trống quanh hình nhân (ưu tiên ngang hàng để thấy rõ VFX có hướng)
      const spots = [[54, 8], [-54, 8], [60, 26], [-60, 26], [0, 46]];
      const free = (x, y) => [[-5, 0], [5, 0], [0, -4], [0, 0]].every(([dx, dy]) => !st.map.isSolidPx(x + dx, y + dy));
      const s = spots.find(([dx, dy]) => free(tx + dx, ty + dy)) || spots[0];
      p.x = tx + s[0]; p.y = ty + s[1];
      const ax = tx - p.x, ay = ty - 8 - p.y, L = Math.hypot(ax, ay) || 1;
      p.aim = { x: ax / L, y: ay / L };
      p.anim.face(ax, ay);
      st.camera.follow(p.x, p.y, st.map, 0, true);
      return { st, p, tx, ty };
    },

    fire(id) {
      const HD = T.HDVFX;
      this._inHub((sc) => {
        HD.load(id).then((e) => {
          if (!e || !sc.st) { T.toast('Không nạp được ' + id); return; }
          const { st, p, tx, ty } = this._stage(sc);
          const d = HD.def(id);
          if (!p.anim.isPlayingAttack()) p.anim.attack();
          if (HD.isUlt(id)) HD.ultAt(st, d.character, p, tx, ty, { id, pos: { x: tx, y: ty }, size: HD.SIZE.ultBig });
          else HD.slashFrom(st, { ...p, kind: 'player', x: tx - 26, y: ty + 8 }, tx, ty, { id, size: HD.SIZE.slashBig });
          st.effects.text(tx, ty - 34, id, HD.isUlt(id) ? '#e9d5ff' : '#bae6fd', HD.isUlt(id));
          if (T.DebugBar) T.DebugBar.setStatus(`VFX ${id} · ${d.blend_mode}${d.directional ? ' · có hướng' : ''}`);
          this.refresh();
        });
      });
    },

    sequence() {
      clearTimeout(this.seqTimer);
      const ids = T.HDVFX.ids().slice().sort((a, b) => (T.HDVFX.def(a).character + a).localeCompare(T.HDVFX.def(b).character + b));
      let i = 0;
      const next = () => {
        if (i >= ids.length || !this.box) return;
        const id = ids[i++];
        this.fire(id);
        this.seqTimer = setTimeout(next, T.HDVFX.isUlt(id) ? 1250 : 650);
      };
      this._inHub(() => next());
    },
  };

  T.VfxTester = VfxTester;
})();
