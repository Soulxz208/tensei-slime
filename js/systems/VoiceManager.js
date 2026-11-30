/**
 * VoiceManager.js — Bước 9: Giọng nói nhân vật (tiếng Nhật, tạo bởi tools/generate_voices.py)
 * ------------------------------------------------------------------------------------------
 *   T.Voice.attack('benimaru')   đánh thường — xác suất 30%, hồi 2.2s / nhân vật (chống ồn)
 *   T.Voice.skill('rimuru')      kỹ năng     — hồi 1.8s / nhân vật
 *   T.Voice.ult('milim')         Ultimate    — ưu tiên 100%: ngắt câu cũ của nhân vật đó + hạ nhạc nền 40% trong 1.5s
 *   T.Voice.hurt('rimuru')       bị đánh     — 45%, hồi 3s
 *   T.Voice.sage('notice_skill' | 'notice_evolve')   Đại Hiền Giả "告。…"
 *
 * Bước 11: CHỈ giọng Đại Hiền Giả (great_sage) được tạo sẵn (notice_skill · notice_evolve · notice_magic_sense ·
 * notice_craft · notice_analysis). Giọng TTS của 14 nhân vật đã gỡ — các hàm attack/skill/ult/hurt vẫn giữ nguyên
 * làm "cổng chờ": chép file thật vào assets/audio/voices/<id>/ + build_bundles.js là nhân vật tự có giọng.
 *
 * File: assets/audio/voices/<id>/<key>.(mp3|wav|ogg) — bundle (build_bundles.js) chọn file sửa gần nhất,
 * nên chép đè bằng file gốc bất kỳ đuôi nào rồi build lại là xong. Thiếu file / file hỏng → bỏ qua êm
 * (KHÔNG dùng giọng máy speechSynthesis).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const B = () => (window.TENSURA_AUDIO_BUNDLE && window.TENSURA_AUDIO_BUNDLE.voices) || {};
  const ATK_P = 0.3, ATK_CD = 2.2, SKILL_CD = 1.8, HURT_P = 0.45, HURT_CD = 3;
  const MAX_TALKING = 2; // tối đa 2 câu (không phải Ultimate) cùng lúc

  const Voice = {
    els: {}, // url → <audio>
    cur: {}, // nhân vật → <audio> đang nói
    next: {}, // `${ch}:${kind}` → thời điểm được nói lại (ms)
    bad: new Set(),
    lastLine: null, // để test / debug

    has(ch, key) { return !!(B()[ch] && B()[ch][key]) && !this.bad.has(`${ch}/${key}`); },
    keys(ch, prefix) { return Object.keys(B()[ch] || {}).filter((k) => k.startsWith(prefix) && !this.bad.has(`${ch}/${k}`)); },
    characters() { return Object.keys(B()); },
    text(ch, key) {
      const m = window.TENSURA_AUDIO_BUNDLE && window.TENSURA_AUDIO_BUNDLE.voicesManifest;
      const l = m && m.voices && m.voices[ch] && m.voices[ch].lines[key];
      return l ? l.text : '';
    },

    /** Gọi khi AudioContext mở khoá: nạp trước giọng của Rimuru + đội + Đại Hiền Giả. */
    onUnlock() {
      const ids = ['rimuru', 'great_sage', ...((T.GameState && T.GameState.data.party) || [])];
      for (const ch of ids) for (const k of Object.keys(B()[ch] || {})) this._el(ch, k);
    },
    _el(ch, key) {
      const url = B()[ch] && B()[ch][key];
      if (!url) return null;
      let el = this.els[url];
      if (!el) {
        el = this.els[url] = new Audio(url);
        el.preload = 'auto';
        el.addEventListener('error', () => this.bad.add(`${ch}/${key}`));
      }
      return el;
    },
    _talking() { return Object.values(this.cur).filter((e) => e && !e.paused && !e.ended).length; },
    _ready(ch, kind, cd) {
      const k = `${ch}:${kind}`, now = performance.now();
      if ((this.next[k] || 0) > now) return false;
      this.next[k] = now + cd * 1000;
      return true;
    },

    /** Phát 1 câu. o: { interrupt (ngắt câu cũ của nhân vật), force (bỏ giới hạn số người nói) } */
    play(ch, key, o = {}) {
      const A = T.Audio;
      if (!A || !A.unlocked || A.vol('voice') <= 0 || !this.has(ch, key)) return false;
      const old = this.cur[ch];
      if (old && !old.paused && !old.ended) {
        if (!o.interrupt) return false;
        old.pause();
      }
      if (!o.force && this._talking() >= MAX_TALKING) return false;
      const el = this._el(ch, key);
      if (!el) return false;
      el.volume = Math.max(0, Math.min(1, A.vol('voice') * (o.vol || 1)));
      try { el.currentTime = 0; } catch (e) { /* chưa nạp metadata */ }
      el.play().catch(() => {});
      this.cur[ch] = el;
      this.lastLine = { ch, key, text: this.text(ch, key), at: performance.now() };
      return true;
    },

    attack(ch) {
      if (!ch || Math.random() > ATK_P || !this._ready(ch, 'atk', ATK_CD)) return false;
      const ks = this.keys(ch, 'atk');
      return ks.length ? this.play(ch, ks[Math.floor(Math.random() * ks.length)]) : false;
    },
    skill(ch, key) {
      if (!ch || !this._ready(ch, 'skill', SKILL_CD)) return false;
      const ks = key && this.has(ch, key) ? [key] : this.keys(ch, 'skill');
      return ks.length ? this.play(ch, ks[Math.floor(Math.random() * ks.length)], { interrupt: true }) : false;
    },
    /** variant: câu riêng ult_<variant> nếu có (vd Rimuru: ult_megiddo), không thì 'ult'. */
    ult(ch, variant) {
      const key = variant && this.has(ch, `ult_${variant}`) ? `ult_${variant}` : 'ult';
      if (!ch || !this.has(ch, key)) return false;
      const ok = this.play(ch, key, { interrupt: true, force: true });
      if (ok && T.Audio) T.Audio.duck(0.4, 1.5);
      if (ok) { this.next[`${ch}:atk`] = performance.now() + 2500; this.next[`${ch}:skill`] = performance.now() + 2000; }
      return ok;
    },
    hurt(ch) {
      if (!ch || Math.random() > HURT_P || !this._ready(ch, 'hurt', HURT_CD)) return false;
      return this.play(ch, 'hurt', { interrupt: true });
    },
    sage(key) {
      if (!this._ready('great_sage', key, 1.2)) return false;
      return this.play('great_sage', key, { interrupt: true, force: true });
    },
    stopAll() { for (const el of Object.values(this.cur)) if (el) el.pause(); },
  };

  T.Voice = Voice;
})();
