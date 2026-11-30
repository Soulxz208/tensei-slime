/**
 * Input.js — Bàn phím + Pointer Events (chuột / cảm ứng / bút), đa điểm chạm
 * -------------------------------------------------------------------------
 *   Input.isDown('left')       — đang giữ (phím HOẶC nút ảo HUD đang được giữ)
 *   Input.wasPressed('attack') — vừa nhấn trong bước update này
 *   Input.axis()               — vector di chuyển: WASD/mũi tên + Joystick ảo
 *   Input.mouse { x, y, down, clicked } — con trỏ CHÍNH chưa bị HUD "nuốt" (toạ độ logic 960×540)
 *
 * NÚT ẢO HUD: mỗi frame, HUD/hộp thoại đăng ký vùng bấm bằng Input.addButton({...}).
 * Khi pointerdown trúng nút → kích hoạt action (wasPressed/isDown như phím thật) và
 * KHÔNG sinh mouse.clicked. Mỗi ngón tay (pointerId) được theo dõi riêng → vừa kéo
 * joystick vừa bấm nút đánh được.
 *   addButton({ action, x, y, r })           — nút tròn
 *   addButton({ action, x, y, w, h })        — nút chữ nhật
 *   addButton({ ..., hold: true })            — giữ = isDown (đánh liên tục)
 *   setJoystick({ cx, cy, radius, zone:{x,y,w,h} }) — vùng joystick (null = tắt)
 * SceneManager gọi Input.beginHud() đầu mỗi lần render để xoá danh sách cũ.
 */
(function () {
  'use strict';
  const T = window.Tensura;

  const BINDINGS = {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    attack: ['KeyJ'], // + click chuột trái lên map (PlayerController) / nút Đánh
    dash: ['Space', 'ShiftLeft', 'ShiftRight'], // Slime Dash (Bước 4)
    unison: ['KeyR'], // Hợp Kích khi đầy nộ
    interact: ['KeyE', 'Enter'],
    confirm: ['Enter', 'Space', 'KeyE'],
    cancel: ['Escape'],
    form: ['KeyQ'],
    skill1: ['KeyK', 'Digit1'],
    skill2: ['KeyL', 'Digit2'],
    skill3: ['KeyU', 'Digit3'],
    skill4: ['KeyI', 'Digit4'],
    potion: ['KeyH'],
    equip: ['KeyC'],
    inventory: ['KeyB', 'Tab'],
    journal: ['KeyN'],
    prestige: ['KeyP'],
    objtoggle: ['KeyO'],
    dlg_next: [],
    dlg_skip: [],
    debug: ['Backquote', 'F1'],
  };

  const Input = {
    down: new Set(),
    pressed: new Set(),
    vDown: new Map(), // action → số pointer đang giữ
    vPressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, moved: false, wheel: 0 },
    blocked: new Set(), // Bước 11: action đang bị khoá (hướng dẫn tân thủ)
    pointers: new Map(), // pointerId → { kind: 'button'|'joy'|'free', action }
    buttons: [],
    joyDef: null,
    joy: { active: false, x: 0, y: 0, kx: 0, ky: 0, pid: null },
    lastPointerType: 'mouse',
    canvas: null,

    init(canvas) {
      this.canvas = canvas;
      window.addEventListener('keydown', (e) => {
        if (e.target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)) return;
        if (!this.down.has(e.code)) this.pressed.add(e.code);
        this.down.add(e.code);
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F1', 'Tab'].includes(e.code)) e.preventDefault();
      });
      window.addEventListener('keyup', (e) => this.down.delete(e.code));
      window.addEventListener('blur', () => { this.down.clear(); this._releaseAll(); });

      const toLogical = (this.toLogical = (e) => {
        const r = canvas.getBoundingClientRect();
        // Bước 18: khung xoay 90° (máy dọc) — trục ngang game = trục dọc màn hình
        if (T.rotated) return {
          x: ((e.clientY - r.top) / r.height) * T.Config.VIEW_W,
          y: ((r.right - e.clientX) / r.width) * T.Config.VIEW_H,
        };
        return {
          x: ((e.clientX - r.left) / r.width) * T.Config.VIEW_W,
          y: ((e.clientY - r.top) / r.height) * T.Config.VIEW_H,
        };
      });

      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.lastPointerType = e.pointerType || 'mouse';
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ }
        const p = toLogical(e);
        // 1) Nút HUD (duyệt ngược: nút vẽ sau nằm trên)
        for (let i = this.buttons.length - 1; i >= 0; i--) {
          const b = this.buttons[i];
          if (!this._hit(b, p)) continue;
          if (b.disabled) { this.pointers.set(e.pointerId, { kind: 'dead' }); return; }
          this.vPressed.add(b.action);
          this.vDown.set(b.action, (this.vDown.get(b.action) || 0) + 1);
          this.pointers.set(e.pointerId, { kind: 'button', action: b.action });
          if (navigator.vibrate && e.pointerType === 'touch') navigator.vibrate(8);
          return;
        }
        // 2) Joystick ảo
        const J = this.joyDef;
        if (J && !this.joy.active && p.x >= J.zone.x && p.x <= J.zone.x + J.zone.w && p.y >= J.zone.y && p.y <= J.zone.y + J.zone.h) {
          // Bước 18: joystick nổi — tâm đặt ngay tại điểm chạm (giữ đế trong màn hình)
          if (J.floating) {
            J.cx = Math.max(J.radius + 6, Math.min(J.zone.x + J.zone.w, p.x));
            J.cy = Math.max(J.zone.y + 10, Math.min(T.Config.VIEW_H - J.radius - 10, p.y));
          }
          this.joy.active = true;
          this.joy.pid = e.pointerId;
          this.pointers.set(e.pointerId, { kind: 'joy' });
          this._moveJoy(p);
          return;
        }
        // 3) Click/tap tự do (Title, Panel, hộp thoại...)
        this.pointers.set(e.pointerId, { kind: 'free' });
        T.events.emit('input:worldtap', { x: p.x, y: p.y, type: this.lastPointerType }); // Bước 18: Cảm Nhận Ma Lực
        this.mouse.x = p.x;
        this.mouse.y = p.y;
        this.mouse.down = true;
        this.mouse.clicked = true;
      });
      canvas.addEventListener('pointermove', (e) => {
        const p = toLogical(e);
        const ptr = this.pointers.get(e.pointerId);
        if (ptr && ptr.kind === 'joy') { this._moveJoy(p); return; }
        if (!ptr || ptr.kind === 'free') {
          this.mouse.x = p.x;
          this.mouse.y = p.y;
          this.mouse.moved = true;
        }
      });
      const end = (e) => {
        const ptr = this.pointers.get(e.pointerId);
        this.pointers.delete(e.pointerId);
        if (!ptr) return;
        if (ptr.kind === 'button') {
          const n = (this.vDown.get(ptr.action) || 1) - 1;
          if (n <= 0) this.vDown.delete(ptr.action);
          else this.vDown.set(ptr.action, n);
        } else if (ptr.kind === 'joy') {
          this.joy.active = false;
          this.joy.pid = null;
          this.joy.x = this.joy.y = this.joy.kx = this.joy.ky = 0;
        } else if (ptr.kind === 'free') {
          this.mouse.down = false;
        }
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('lostpointercapture', end);
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      // Bước 16 (iOS Safari): giữ lâu / chạm đúp KHÔNG được bật kính lúp, bôi xanh chọn chữ, menu Sao chép hay phóng to
      canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
      canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
      document.addEventListener('selectstart', (e) => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) e.preventDefault(); });
      document.addEventListener('gesturestart', (e) => e.preventDefault());
      document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
      // Bước 8.2: lăn chuột (lưới Túi đồ cuộn mượt) — cộng dồn, bảng UI đọc rồi xoá
      canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.mouse.wheel += e.deltaY; }, { passive: false });
    },

    _hit(b, p) {
      if (b.r !== undefined) return Math.hypot(p.x - b.x, p.y - b.y) <= b.r + (this.lastPointerType === 'touch' ? 8 : 0);
      return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    },

    _moveJoy(p) {
      const J = this.joyDef;
      if (!J) return;
      let dx = p.x - J.cx, dy = p.y - J.cy;
      const d = Math.hypot(dx, dy);
      if (d > J.radius) { dx = (dx / d) * J.radius; dy = (dy / d) * J.radius; }
      this.joy.kx = dx;
      this.joy.ky = dy;
      const m = Math.min(1, d / J.radius);
      const dead = 0.18;
      if (m < dead) { this.joy.x = 0; this.joy.y = 0; return; }
      const k = (m - dead) / (1 - dead) / (Math.hypot(dx, dy) || 1);
      this.joy.x = dx * k;
      this.joy.y = dy * k;
    },

    _releaseAll() {
      this.pointers.clear();
      this.vDown.clear();
      this.joy.active = false;
      this.joy.x = this.joy.y = this.joy.kx = this.joy.ky = 0;
      this.mouse.down = false;
    },

    // ---------- Đăng ký HUD mỗi frame ----------
    beginHud() {
      this.buttons = [];
      this.joyDef = null;
    },
    addButton(b) {
      // Bước 16: nút của bảng UI / hộp thoại (vẽ trong khung 960 ở giữa) → đổi sang toạ độ canvas thật
      if (this.uiOX) { const r = { ...b, x: b.x + this.uiOX }; this.buttons.push(r); return b; }
      this.buttons.push(b);
      return b;
    },
    setJoystick(def) {
      this.joyDef = def;
    },

    // ---------- Truy vấn ----------
    isDown(action) {
      if (this.blocked.has(action)) return false; // Bước 11: thao tác chưa mở khoá (TutorialDirector)
      if (this.vDown.has(action)) return true;
      return (BINDINGS[action] || [action]).some((c) => this.down.has(c));
    },
    wasPressed(action) {
      if (this.blocked.has(action)) return false;
      if (this.vPressed.has(action)) return true;
      return (BINDINGS[action] || [action]).some((c) => this.pressed.has(c));
    },
    /** Vector di chuyển (-1..1): bàn phím ưu tiên, nếu không có thì joystick. */
    axis() {
      let x = 0, y = 0;
      if (this.isDown('left')) x -= 1;
      if (this.isDown('right')) x += 1;
      if (this.isDown('up')) y -= 1;
      if (this.isDown('down')) y += 1;
      if (x || y) {
        if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
        return { x, y };
      }
      return { x: this.joy.x, y: this.joy.y };
    },
    usingTouch() {
      return this.lastPointerType === 'touch';
    },
    /** Xoá trạng thái "vừa nhấn" (dùng khi chuyển scene để không bị nhấn lan). */
    flush() {
      this.pressed.clear();
      this.vPressed.clear();
      this.mouse.clicked = false;
    },
    endFrame() {
      this.pressed.clear();
      this.vPressed.clear();
      this.mouse.clicked = false;
      this.mouse.moved = false;
    },
  };

  T.Input = Input;
  T.INPUT_BINDINGS = BINDINGS;
})();
