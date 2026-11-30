/**
 * TitleScene.js — Màn hình TITLE
 * "Bắt Đầu Mới" (xác nhận nếu đã có save) · "Tiếp Tục" (mờ nếu chưa có save)
 * Điều khiển: ↑/↓ + Enter, hoặc chuột.
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  const SCENE_LABEL = {
    STORY_CUTSCENE: 'Cốt truyện',
    VILLAGE_HUB: 'Làng Tempest',
    DUNGEON_RUN: 'Phụ bản',
    LABYRINTH_ENDGAME: 'Mê Cung Ramiris',
    OCTAGRAM_RAID: 'Đột Kích Bát Tinh',
    RESOURCE_RUN: 'Ải Tài Nguyên',
  };

  function fmtTime(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return `${h}g ${String(m).padStart(2, '0')}p`;
  }

  const TitleScene = {
    persist: false,
    t: 0,
    selected: 0,
    confirmNew: false,
    particles: [],
    buttons: [],

    preload() {
      return ['rimuru_slime', 'rimuru_human'];
    },

    enter() {
      this.t = 0;
      this.confirmNew = false;
      this.save = T.SaveManager.peek();
      this.selected = this.save ? 1 : 0;
      this.particles = Array.from({ length: 60 }, () => ({
        x: Math.random() * Config.VIEW_W,
        y: Math.random() * Config.VIEW_H,
        r: 1 + Math.random() * 2.5,
        v: 8 + Math.random() * 22,
        p: Math.random() * Math.PI * 2,
      }));
      const cx = Config.VIEW_W / 2;
      this.buttons = [
        { id: 'new', label: 'Bắt Đầu Mới', x: cx - 130, y: 360, w: 260, h: 46 },
        { id: 'continue', label: 'Tiếp Tục', x: cx - 130, y: 416, w: 260, h: 46 },
        // Bước 16: chuyển tiến trình Safari ⇄ ứng dụng Màn hình chính (iOS tách bộ nhớ)
        { id: 'export', label: 'Sao lưu (copy mã)', small: true, x: 14, y: 14, w: 170, h: 32 },
        { id: 'import', label: 'Khôi phục (dán mã)', small: true, x: 14, y: 52, w: 170, h: 32 },
      ];
      this._bindGesture();
    },

    /** Sao chép vào clipboard phải chạy TRONG sự kiện chạm (iOS) → nghe pointerup trực tiếp trên canvas. */
    _bindGesture() {
      if (this._gestureBound) return;
      this._gestureBound = true;
      const cv = document.getElementById('game');
      cv.addEventListener('pointerup', (e) => {
        if (T.SceneManager.current !== this || T.SceneManager.isTransitioning()) return;
        const r = cv.getBoundingClientRect();
        const m = { x: ((e.clientX - r.left) / r.width) * Config.VIEW_W, y: ((e.clientY - r.top) / r.height) * Config.VIEW_H };
        const b = this.buttons.find((bb) => bb.id === 'export' && this._hit(bb, m));
        if (b) { this._gestureExport = performance.now(); this._export(); }
      });
    },
    _export() {
      const code = T.SaveManager.exportCode();
      if (!code) { T.toast('Chưa có dữ liệu lưu để sao lưu.', 2200); return; }
      const fallback = () => { window.prompt('Không tự sao chép được — hãy chọn tất cả & Sao chép mã này:', code); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => T.toast('Đã sao chép mã sao lưu. Mở game ở nơi khác → Khôi phục (dán mã).', 3500), fallback);
      } else fallback();
    },
    _import() {
      const code = window.prompt('Dán mã sao lưu (bắt đầu bằng TENSURA1:)', '');
      if (!code) return;
      if (this.save && !window.confirm('Ghi đè dữ liệu đang có trên máy này?')) return;
      const res = T.SaveManager.importCode(code);
      if (!res.ok) { T.toast('⚠ ' + res.msg, 3000); return; }
      this.save = T.SaveManager.peek();
      this.selected = 1;
      T.toast('Đã khôi phục dữ liệu — bấm Tiếp Tục.', 3000);
    },

    isEnabled(b) {
      return b.id !== 'continue' || !!this.save;
    },

    activate(b) {
      if (!this.isEnabled(b)) return;
      if (b.id === 'new') {
        if (this.save && !this.confirmNew) {
          this.confirmNew = true;
          return;
        }
        T.SaveManager.reset();
        T.GameState.setFlag('gameStarted', true);
        if (T.Tutorial) T.Tutorial.begin(); // Bước 11: hướng dẫn tân thủ tuần tự
        T.SaveManager.save();
        T.SceneManager.change('STORY_CUTSCENE', { chapter: 'ch1', key: 'prologue' }, { fade: 0.6 });
      } else if (b.id === 'export') {
        this._export(); // bàn phím (Enter)
      } else if (b.id === 'import') {
        T.Input._releaseAll && T.Input._releaseAll();
        setTimeout(() => this._import(), 30);
      } else if (b.id === 'continue') {
        if (!T.SaveManager.load()) return;
        const prog = T.GameState.data.progress;
        const scene = prog.scene && prog.scene !== 'TITLE' && T.SceneManager.scenes[prog.scene] ? prog.scene : 'VILLAGE_HUB';
        const params = prog.sceneParams || {};
        T.SceneManager.change(scene, params, { fade: 0.5 });
      }
    },

    update(dt) {
      this.t += dt;
      const I = T.Input;
      for (const p of this.particles) {
        p.y -= p.v * dt;
        p.x += Math.sin(this.t + p.p) * 6 * dt;
        if (p.y < -5) { p.y = Config.VIEW_H + 5; p.x = Math.random() * Config.VIEW_W; }
      }
      if (I.wasPressed('up') || I.wasPressed('down')) {
        this.selected = (this.selected + 1) % this.buttons.length;
        this.confirmNew = false;
      }
      if (I.mouse.moved) {
        const i = this.buttons.findIndex((b) => this._hit(b, I.mouse));
        if (i >= 0 && i !== this.selected) { this.selected = i; this.confirmNew = false; }
      }
      if (I.mouse.clicked) {
        const b = this.buttons.find((bb) => this._hit(bb, I.mouse));
        if (b && b.id !== 'export') this.activate(b); // Sao lưu: xử lý ngay trong sự kiện pointerup (clipboard iOS)
      } else if (I.wasPressed('Enter') || I.wasPressed('Space')) {
        this.activate(this.buttons[this.selected]);
      }
    },

    _hit(b, m) {
      return m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h;
    },

    render(ctx) {
      const W = Config.VIEW_W, H = Config.VIEW_H;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#070a1c');
      g.addColorStop(0.6, '#10193a');
      g.addColorStop(1, '#0b2a3a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Hạt Ma Tố bay lên
      for (const p of this.particles) {
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(this.t * 2 + p.p);
        ctx.fillStyle = '#7fe0ff';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.r), Math.ceil(p.r));
      }
      ctx.globalAlpha = 1;

      // Tiêu đề
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 44px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#0b1230';
      ctx.fillText('CHUYỂN SINH THÀNH SLIME', W / 2 + 3, 78 + 3);
      ctx.fillStyle = '#8fe3ff';
      ctx.fillText('CHUYỂN SINH THÀNH SLIME', W / 2, 78);
      ctx.font = 'bold 20px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#ffd86b';
      ctx.fillText('— Tempest Chronicles · Action RPG —', W / 2, 118);

      // Slime nhún nhảy + dạng người
      const s = 4;
      T.SpriteRenderer.drawActor(ctx, { modelId: 'rimuru_slime', x: W / 2 - 70, y: 300, scale: s, view: 'front', state: 'idle', frame: Math.floor(this.t * 6) % 4, showLabel: false });
      const atkFrame = Math.floor(this.t * 9) % 12;
      T.SpriteRenderer.drawActor(ctx, {
        modelId: 'rimuru_human', x: W / 2 + 70, y: 300, scale: s, view: 'front', flipX: true,
        state: atkFrame < 6 ? 'attack' : 'idle', frame: atkFrame < 6 ? atkFrame : Math.floor(this.t * 6) % 4,
        weaponSprite: 'rimuru_tempest_katana', showLabel: false,
      });

      // Nút
      this.buttons.forEach((b, i) => {
        const en = this.isEnabled(b);
        const sel = i === this.selected;
        if (!b.small) b.x = Math.round(W / 2 - b.w / 2); // xoay máy → bề ngang logic đổi
        if (b.small) {
          ctx.fillStyle = sel ? 'rgba(47,79,176,0.9)' : 'rgba(11,21,38,0.78)';
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.strokeStyle = sel ? '#9fe3ff' : 'rgba(56,189,248,0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
          ctx.font = 'bold 13px "Segoe UI", Tahoma, sans-serif';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
          return;
        }
        ctx.fillStyle = !en ? 'rgba(40,44,70,0.6)' : sel ? '#2f4fb0' : 'rgba(20,28,64,0.85)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = sel && en ? '#9fe3ff' : 'rgba(140,160,230,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
        ctx.font = 'bold 19px "Segoe UI", Tahoma, sans-serif';
        ctx.fillStyle = en ? '#fff' : 'rgba(255,255,255,0.35)';
        let label = b.label;
        if (b.id === 'new' && this.confirmNew) label = 'Ghi đè save? Bấm lần nữa';
        ctx.fillText((sel && en ? '▶ ' : '') + label, b.x + b.w / 2, b.y + b.h / 2 + 1);
      });

      // Thông tin save
      ctx.font = '13px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = 'rgba(200,215,255,0.75)';
      if (this.save && this.save.player) {
        const sp = this.save.player;
        const where = SCENE_LABEL[(this.save.progress || {}).scene] || '—';
        ctx.fillText(`Save: Lv.${sp.level} · ${sp.form === 'human' ? 'Người' : 'Slime'} · ${where} · ${fmtTime((this.save.meta || {}).playtime || 0)}`, W / 2, 482);
      } else {
        ctx.fillText('Chưa có dữ liệu lưu', W / 2, 482);
      }
      // Bước 16: đang chơi trong tab Safari trên iPhone/iPad → gợi ý cài như ứng dụng (toàn màn hình)
      const standalone = (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) || navigator.standalone;
      if (!standalone && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
        ctx.font = 'bold 13px "Segoe UI", Tahoma, sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('Mẹo: Safari → nút Chia sẻ → "Thêm vào MH chính" để chơi toàn màn hình như ứng dụng', W / 2, H - 40);
      }
      ctx.font = '13px "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = 'rgba(200,215,255,0.45)';
      ctx.fillText(`v${Config.VERSION} · ↑↓ + Enter hoặc chuột · Phím \` bật/tắt Debug`, W / 2, H - 18);
      ctx.textAlign = 'left';
    },
  };

  T.SceneManager.register('TITLE', TitleScene);
})();
