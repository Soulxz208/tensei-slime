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

  function fitStage() {
    const stage = document.getElementById('stage');
    // Chừa chỗ cho thanh debug phía trên để nó không đè lên HUD
    const dbg = document.getElementById('debug-bar');
    const top = dbg && !dbg.classList.contains('hidden') ? dbg.offsetHeight + 8 : 0;
    const availH = window.innerHeight - top;
    const s = Math.min(window.innerWidth / Config.VIEW_W, availH / Config.VIEW_H);
    stage.style.width = Math.floor(Config.VIEW_W * s) + 'px';
    stage.style.height = Math.floor(Config.VIEW_H * s) + 'px';
    stage.style.marginTop = top + 'px';
  }

  async function boot() {
    const canvas = document.getElementById('game');
    canvas.width = Config.VIEW_W;
    canvas.height = Config.VIEW_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false; // pixel art sắc nét
    fitStage();
    window.addEventListener('resize', fitStage);

    T.Input.init(canvas);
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
    T.AudioHooks.init(); // Bước 9: âm thanh — mở khoá AudioContext ở lần chạm/click đầu tiên

    console.info(`[Tensura] v${Config.VERSION} · data: ${T.DataTables.source} · models: ${T.AssetRegistry.models.size}`);
    if (T.AssetRegistry.stats.warnings.length) console.warn('[AssetRegistry]', T.AssetRegistry.stats.warnings);

    T.SceneManager.change('TITLE', {}, { fade: 0.4 });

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
      try {
        T.SceneManager.render(ctx);
      } catch (err) {
        console.error('[Loop] Lỗi render:', err);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', () => {
    boot().catch(showFatal);
  });
})();
