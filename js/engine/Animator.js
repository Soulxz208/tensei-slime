/**
 * Animator.js — Máy trạng thái animation 2 góc nhìn × 3 trạng thái
 * ----------------------------------------------------------------
 *   view  : 'front' | 'back'
 *   flipX : true khi quay TRÁI (sprite gốc hướng phải/chính diện)
 *   state : 'idle' | 'walk' | 'attack'  (attack chạy 1 lần rồi về idle)
 * Số frame / fps lấy từ AssetRegistry (manifest), Greybox dùng mặc định.
 */
(function () {
  'use strict';
  const T = window.Tensura;

  class Animator {
    constructor(modelId) {
      this.modelId = modelId;
      this.view = 'front';
      this.flipX = false;
      this.state = 'idle';
      this.time = 0;
      this.frame = 0;
      this.onAttackFrame = null; // (frameIndex) => void — [HOOK BƯỚC 2] khung gây sát thương
      this.onFinish = null;
    }

    setModel(id) {
      if (this.modelId === id) return;
      this.modelId = id;
      this.time = 0;
      this.frame = 0;
    }

    info() {
      return T.AssetRegistry.getAnimInfo(this.modelId, this.view, this.state);
    }

    /** Đổi trạng thái. attack luôn restart; idle/walk chỉ đổi khi khác. */
    play(state, force = false) {
      if (!force && this.state === state) return;
      if (this.state === 'attack' && !force && this.isPlayingAttack()) return; // không cắt ngang đòn đánh
      this.state = state;
      this.time = 0;
      this.frame = 0;
    }
    attack() {
      this.state = 'idle'; // reset để play() không bị chặn
      this.play('attack', true);
      if (this.onAttackFrame) this.onAttackFrame(0);
    }
    isPlayingAttack() {
      return this.state === 'attack' && this.frame < this.info().frameCount;
    }

    /** Hướng theo vector di chuyển / ngắm. */
    face(dx, dy) {
      if (Math.abs(dy) > Math.abs(dx) * 0.6 && dy !== 0) this.view = dy < 0 ? 'back' : 'front';
      else if (dx !== 0 && Math.abs(dy) < 0.01) this.view = 'front';
      if (dx !== 0) this.flipX = dx < 0;
    }

    update(dt) {
      const { frameCount, fps, loop } = this.info();
      this.time += dt;
      const prev = this.frame;
      const f = Math.floor(this.time * fps);
      if (loop) {
        this.frame = f % frameCount;
      } else if (f >= frameCount) {
        this.frame = frameCount - 1;
        if (this.state === 'attack') {
          this.state = 'idle';
          this.time = 0;
          this.frame = 0;
          if (this.onFinish) this.onFinish('attack');
          return;
        }
      } else {
        this.frame = f;
      }
      if (this.state === 'attack' && this.frame !== prev && this.onAttackFrame) this.onAttackFrame(this.frame);
    }
  }

  T.Animator = Animator;
})();
