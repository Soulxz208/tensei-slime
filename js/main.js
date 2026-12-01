/**
 * main.js — Khởi động & vòng lặp game (fixed timestep 60Hz)
 * ---------------------------------------------------------
 * Thứ tự boot:
 *   1. Canvas (imageSmoothing tắt) + co giãn giữ tỉ lệ 16:9
 *   2. Input, PortraitLayer
 *   3. DataTables.load()  (fetch JSON hoặc bundle)
 *   4. AssetRegistry.init() + placeholder Greybox từ DataTables
 *   5. SaveManager.init() (autosave), DebugBar.init()
 *   6. SceneManager → TITLE
 * Truy cập từ Console: window.Tensura (vd Tensura.GameState.data)
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const { Config } = T;

  function showFatal(err) {
    const el = document.getElementById('fatal');
    if (!el) return;
    el.classList.remove('hidden');
    el.textContent = '⚠ Lỗi: ' + (err && (err.stack || err.message || err));
  }
  window.addEventListener('error', (e) => showFatal(e.error || e.message));
  window.addEventListener('unhandledrejection', (e) => showFatal(e.reason));

  /**
   * Bước 16: khung game lấp đầy màn hình. Cao logic luôn 540; bề ngang logic = 540 × tỉ lệ màn hình
   * (960…1280) → điện thoại 19.5:9 không còn viền đen 2 bên. Chừa vùng tai thỏ (safe-area) + thanh debug.
   */
  let ctxRef = null;
  function fitStage() {
    const stage = document.getElementById('stage');
    const dbg = document.getElementById('debug-bar');
    const top = dbg && !dbg.classList.contains('hidden') ? dbg.offsetHeight + 8 : 0;
    const cs = getComputedStyle(document.body);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    // Bước 18: KHOÁ NGANG — máy đang dọc (cảm ứng) → xoay cả khung game 90°, game luôn hiển thị nằm ngang
    const portrait = window.innerHeight > window.innerWidth * 1.05 && !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    T.rotated = portrait;
    document.body.classList.toggle('rotated', portrait);
    const availW = portrait ? Math.max(200, window.innerHeight - padY) : Math.max(200, window.innerWidth - padX);
    const availH = portrait ? Math.max(120, window.innerWidth - padX) : Math.max(120, window.innerHeight - padY - top);
    const vw = Math.max(Config.BASE_W, Math.min(1280, Math.round((Config.VIEW_H * availW) / availH / 2) * 2));
    if (vw !== T._viewW) {
      T._viewW = vw;
      const canvas = document.getElementById('game');
      canvas.width = vw;
      if (ctxRef) ctxRef.imageSmoothingEnabled = false;
    }
    const s = Math.min(availW / Config.VIEW_W, availH / Config.VIEW_H);
    stage.style.width = Math.floor(Config.VIEW_W * s) + 'px';
    stage.style.height = Math.floor(Config.VIEW_H * s) + 'px';
    stage.style.marginTop = portrait ? '0px' : top + 'px';
  }
  /** Bước 18: Android / ứng dụng toàn màn hình hỗ trợ khoá hướng thật → khoá ngang ở lần chạm đầu. */
  function tryLockLandscape() {
    try {
      const o = screen.orientation;
      if (o && o.lock) o.lock('landscape').catch(() => {});
    } catch (e) { /* iOS không hỗ trợ — đã có xoay CSS */ }
  }
  window.addEventListener('pointerdown', tryLockLandscape, { once: true, capture: true });

  async function boot() {
    const canvas = document.getElementById('game');
    canvas.width = Config.VIEW_W;
    canvas.height = Config.VIEW_H;
    const ctx = canvas.getContext('2d');
    ctxRef = ctx;
    ctx.imageSmoothingEnabled = false; // pixel art sắc nét
    fitStage();
    window.addEventListener('resize', fitStage);
    window.addEventListener('orientationchange', () => setTimeout(fitStage, 250));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitStage);

    T.Input.init(canvas);
    if (T.R3D) T.R3D.init(); // Bước 19: 3D HD-2D (mặc định bật, tự về 2D nếu không có WebGL)
    T.PortraitLayer.init();

    await T.DataTables.load();
    await T.TileArt.preloadFiles(); // PNG tile thật (nếu tilesets.json có "file")
    T.AssetRegistry.init();
    T.AssetRegistry.registerPlaceholdersFromData(T.DataTables);
    T.SaveManager.init();
    T.DebugBar.init();
    T.DebugBar.onToggle = fitStage;
    fitStage();

    T.StoryEngine.init(); // thông báo Đại Hiền Giả: học kỹ năng, lên cấp, mở chương...
    T.AudioHooks.init();
    if (T.MagicSense) T.MagicSense.init(); // Bước 18 // Bước 9: âm thanh — mở khoá AudioContext ở lần chạm/click đầu tiên

    console.info(`[Tensura] v${Config.VERSION} · data: ${T.DataTables.source} · models: ${T.AssetRegistry.models.size}`);
    if (T.AssetRegistry.stats.warnings.length) console.warn('[AssetRegistry]', T.AssetRegistry.stats.warnings);

    T.SceneManager.change('TITLE', {}, { fade: 0.4 });

    // Bước 16: Service Worker (chỉ http/https) — lưu đệm ảnh/âm thanh → mở lại nhanh, chơi được khi mạng chập chờn
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[SW]', e));
    }

    // ---------------- Vòng lặp ----------------
    let last = performance.now();
    let acc = 0;
    const step = Config.FIXED_DT;
    function frame(now) {
      acc += Math.min(0.25, (now - last) / 1000);
      last = now;
      while (acc >= step) {
        if (T.Input.wasPressed('debug')) T.DebugBar.toggle();
        try {
          T.SceneManager.update(step);
        } catch (err) {
          // Không để 1 lỗi làm chết cả vòng lặp game — ghi log và chạy tiếp
          console.error('[Loop] Lỗi update:', err);
        }
        T.Input.endFrame();
        acc -= step;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      if (T.R3D) T.R3D.beginFrame();
      try {
        T.SceneManager.render(ctx);
      } catch (err) {
        console.error('[Loop] Lỗi render:', err);
      }
      if (T.R3D) T.R3D.endFrame(); // cảnh không có thế giới (Title, cutscene) → ẩn canvas 3D
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', () => {
    boot().catch(showFatal);
  });
})();
