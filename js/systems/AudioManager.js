/**
 * AudioManager.js — Bước 9: Nhạc nền (BGM) + Hiệu ứng âm thanh (SFX)
 * -------------------------------------------------------------------
 *   T.Audio.playBgm('village')        title | village | dungeon | boss — crossfade 0.8s
 *   T.Audio.sfx('hit_enemy', { vol })  — 23 hiệu ứng tổng hợp Web Audio (± 6% cao độ cho walk/slash/hit)
 *   T.Audio.duck(0.4, 1.5)            — hạ nhạc nền còn 40% trong 1.5s (giọng Ultimate)
 *   T.Audio.setVolume('bgm'|'sfx'|'voice', 0..1) · toggleMute() — lưu localStorage
 *
 * Ưu tiên FILE THẬT (bundle quét bởi tools/build_bundles.js, nhận .mp3/.wav/.ogg):
 *   assets/audio/bgm/{title,village,dungeon,boss}.*   → thay nhạc tổng hợp
 *   assets/audio/sfx/<id>.*                            → thay hiệu ứng tổng hợp cùng tên
 * File phát bằng <audio> (chạy được cả khi mở index.html qua file://, nơi fetch/decodeAudioData bị chặn).
 *
 * Mở khoá autoplay: AudioContext chỉ được tạo/resume ở lần chạm/click/phím đầu tiên → không có cảnh báo
 * autoplay. Mọi lệnh phát trước đó được bỏ qua êm (BGM được nhớ và tự phát ngay khi mở khoá).
 */
(function () {
  'use strict';
  const T = window.Tensura;
  const KEY = 'tensura_audio_v1';
  const XFADE = 0.8;
  const bundle = () => window.TENSURA_AUDIO_BUNDLE || { bgm: {}, sfx: {}, voices: {} };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // =====================================================================
  //  BỘ TỔNG HỢP NHẠC — sequencer lookahead (lập lịch trước 0.15s, chính xác theo đồng hồ âm thanh)
  // =====================================================================
  const CH = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], s4: [0, 5, 7], d7: [0, 4, 7, 10], m9: [0, 3, 7, 10, 14], add9: [0, 4, 7, 14] };

  /*
   * Mỗi bài: bpm, prog (hợp âm mỗi ô nhịp: [nốt gốc MIDI, loại]), các lớp nhạc cụ.
   *   pattern 16 ký tự / ô nhịp: 'x' = đánh, '.' = nghỉ, 'o' = nhẹ
   *   lead: danh sách giai điệu [ô nhịp, bước 16, MIDI, độ dài (bước)]
   */
  const SONGS = {
    // Huyền bí, nhẹ: La thứ — Fa trưởng 7 — Rê thứ 9 — Mi thứ. Pad + chuông rải + sáo dài
    title: {
      bpm: 70, prog: [[57, 'm9'], [53, 'M7'], [50, 'm9'], [52, 'm7']],
      pad: { gain: 0.07, cutoff: 1300, wave: 'sawtooth' },
      arp: { pat: 'x.x.x.x.x.x.x.x.', order: [0, 2, 1, 3, 2, 4, 3, 1], oct: 24, gain: 0.065, wave: 'bell' },
      bass: { pat: 'x...............', gain: 0.09, wave: 'sine', len: 14 },
      lead: { wave: 'flute', gain: 0.055, notes: [
        [0, 0, 76, 6], [0, 8, 74, 4], [0, 12, 72, 4], [1, 0, 72, 10], [1, 12, 69, 4],
        [2, 0, 74, 6], [2, 8, 77, 6], [3, 0, 76, 12],
        [4, 0, 81, 6], [4, 8, 79, 4], [4, 12, 77, 4], [5, 0, 76, 12], [6, 0, 74, 6], [6, 8, 72, 6], [7, 0, 71, 8], [7, 8, 69, 8],
      ] },
      bars: 8, reverb: 0.45,
    },
    // Thị trấn ấm áp: Đô trưởng I–vi–IV–V / IV–V–iii–vi. Bass tam giác êm, gảy đàn nhịp lệch, sáo vui
    village: {
      bpm: 104, prog: [[48, 'M'], [45, 'm'], [41, 'M'], [43, 'M'], [41, 'M'], [43, 'M'], [40, 'm'], [45, 'm']],
      pad: { gain: 0.035, cutoff: 900, wave: 'triangle' },
      strum: { pat: '..x...x...x...x.', oct: 12, gain: 0.06 },
      bass: { pat: 'x.......x...x...', gain: 0.075, wave: 'triangle', len: 3, cutoff: 600, keep: true },
      drums: { hat: 'o.o.o.o.o.o.o.o.', kick: 'x.......x.......', snare: '....o.......o...', soft: true, kickGain: 0.25 },
      lead: { wave: 'flute', gain: 0.075, notes: [
        [0, 0, 72, 2], [0, 2, 74, 2], [0, 4, 76, 4], [0, 8, 79, 4], [0, 12, 76, 4], [1, 0, 72, 6], [1, 8, 76, 2], [1, 10, 74, 2], [1, 12, 72, 4],
        [2, 0, 69, 2], [2, 2, 72, 2], [2, 4, 77, 6], [2, 12, 76, 2], [2, 14, 74, 2], [3, 0, 74, 8], [3, 8, 71, 4], [3, 12, 74, 4],
        [4, 0, 77, 4], [4, 4, 76, 2], [4, 6, 74, 2], [4, 8, 72, 4], [4, 12, 69, 4], [5, 0, 74, 4], [5, 4, 76, 2], [5, 6, 77, 2], [5, 8, 79, 8],
        [6, 0, 79, 2], [6, 2, 77, 2], [6, 4, 76, 4], [6, 8, 71, 4], [6, 12, 72, 4], [7, 0, 72, 12],
      ] },
      bars: 8, reverb: 0.25,
    },
    // Phiêu lưu dồn dập: Rê thứ i–VI–VII–v. Bass móc 8 nốt, trống 4/4, arp 16 nốt
    dungeon: {
      bpm: 132, prog: [[50, 'm'], [46, 'M'], [48, 'M'], [45, 'm']],
      pad: { gain: 0.03, cutoff: 1100, wave: 'sawtooth' },
      arp: { pat: 'xxxxxxxxxxxxxxxx', order: [0, 1, 2, 1, 0, 2, 1, 2], oct: 24, gain: 0.032, wave: 'square', cutoff: 1800 },
      bass: { pat: 'x.xxx.xxx.xxx.xx', gain: 0.1, wave: 'sawtooth', len: 1, cutoff: 420 },
      drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xo' },
      lead: { wave: 'saw', gain: 0.04, notes: [
        [0, 0, 74, 3], [0, 3, 77, 3], [0, 6, 81, 2], [0, 8, 79, 4], [0, 12, 77, 4], [1, 0, 74, 6], [1, 8, 70, 4], [1, 12, 72, 4],
        [2, 0, 72, 3], [2, 3, 76, 3], [2, 6, 79, 2], [2, 8, 77, 4], [2, 12, 76, 4], [3, 0, 73, 8], [3, 8, 76, 8],
      ] },
      bars: 4, reverb: 0.18, leadEvery: 2,
    },
    // Cao trào Boss: Mi thứ i–VI–VII–V (Si trưởng) / Phrygian. Dàn dây giật, trống trận, kèn
    boss: {
      bpm: 150, prog: [[52, 'm'], [48, 'M'], [50, 'M'], [47, 'M'], [52, 'm'], [53, 'M'], [50, 'M'], [47, 'd7']],
      pad: { gain: 0.045, cutoff: 1600, wave: 'sawtooth' },
      stab: { pat: 'x..x..x...x..x..', oct: 12, gain: 0.05 },
      bass: { pat: 'xxxxxxxxxxxxxxxx', gain: 0.07, wave: 'sawtooth', len: 1, cutoff: 380 },
      drums: { kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', tom: '..............xx' },
      lead: { wave: 'brass', gain: 0.05, notes: [
        [0, 0, 76, 6], [0, 6, 79, 2], [0, 8, 83, 8], [1, 0, 84, 6], [1, 6, 83, 2], [1, 8, 79, 8],
        [2, 0, 81, 4], [2, 4, 79, 4], [2, 8, 78, 4], [2, 12, 74, 4], [3, 0, 75, 16],
        [4, 0, 76, 4], [4, 4, 79, 4], [4, 8, 84, 8], [5, 0, 77, 6], [5, 6, 76, 2], [5, 8, 72, 8],
        [6, 0, 74, 4], [6, 4, 78, 4], [6, 8, 81, 8], [7, 0, 83, 8], [7, 8, 75, 8],
      ] },
      bars: 8, reverb: 0.22,
    },
  };

  class SynthTrack {
    constructor(A, id) {
      this.A = A; this.id = id; this.song = SONGS[id];
      const c = A.ctx;
      // nốt → dry/wet → [out: gain crossfade của bài] → bgmBus ; wet → send → revIn (crossfade) → reverb chung
      this.out = c.createGain();
      this.out.gain.value = 0;
      this.out.connect(A.bgmBus);
      this.dry = c.createGain();
      this.dry.connect(this.out);
      this.wet = c.createGain();
      this.wet.gain.value = this.song.reverb || 0.2;
      this.revIn = c.createGain();
      this.revIn.gain.value = 0;
      this.wet.connect(this.revIn);
      this.revIn.connect(A.reverb);
      this.step = 0;
      this.next = c.currentTime + 0.08;
      this.level = 0;
      this.timer = setInterval(() => this._schedule(), 25);
    }
    get spb() { return 60 / this.song.bpm / 4; } // giây / bước 16
    stop() { clearInterval(this.timer); setTimeout(() => { try { this.out.disconnect(); this.revIn.disconnect(); } catch (e) { /* */ } }, 3000); }
    setLevel(v, time = XFADE) {
      const g = this.out.gain, t = this.A.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(v, t + time);
      const r = this.revIn.gain; // phần gửi vang cũng crossfade theo
      r.cancelScheduledValues(t); r.setValueAtTime(r.value, t); r.linearRampToValueAtTime(v, t + time);
      this.level = v;
    }
    _schedule() {
      const c = this.A.ctx;
      if (c.state !== 'running') { this.next = c.currentTime + 0.05; return; }
      while (this.next < c.currentTime + 0.15) {
        this._play(this.step, this.next);
        this.next += this.spb;
        this.step++;
      }
    }
    _play(step, t) {
      const S = this.song, s16 = step % 16, bar = Math.floor(step / 16);
      const [root, q] = S.prog[bar % S.prog.length];
      const iv = CH[q], spb = this.spb, A = this.A, dst = this.dry, wet = this.wet;
      const hit = (pat, i) => pat && pat[i] !== '.' && pat[i] !== undefined;
      // Pad: mỗi ô nhịp 1 hợp âm kéo dài
      if (S.pad && s16 === 0) for (const i of iv.slice(0, 4)) A._voice({ t, f: mtof(root + 12 + i), dur: spb * 16, wave: S.pad.wave, gain: S.pad.gain / iv.length * 2.2, attack: spb * 4, release: spb * 6, cutoff: S.pad.cutoff, detune: 7, dst, wet });
      // Bass
      if (S.bass && hit(S.bass.pat, s16)) A._voice({ t, f: mtof(root - (root > 47 && !S.bass.keep ? 12 : 0)), dur: spb * (S.bass.len || 2), wave: S.bass.wave, gain: S.bass.gain, attack: 0.005, release: 0.08, cutoff: S.bass.cutoff || 700, dst });
      // Arp
      if (S.arp && hit(S.arp.pat, s16)) {
        const k = S.arp.order[s16 % S.arp.order.length] % iv.length;
        const f = mtof(root + S.arp.oct + iv[k] + (S.arp.order[s16 % S.arp.order.length] >= iv.length ? 12 : 0));
        if (S.arp.wave === 'bell') A._bell(t, f, S.arp.gain, 1.6, dst, wet);
        else A._voice({ t, f, dur: spb * 0.9, wave: S.arp.wave, gain: S.arp.gain, attack: 0.003, release: 0.06, cutoff: S.arp.cutoff || 2400, dst, wet });
      }
      // Gảy đàn (village) / dây giật (boss)
      const chordHit = (o, gain, len, wave, cutoff) => iv.forEach((i, n) => A._voice({ t: t + n * 0.012, f: mtof(root + o + 12 + i), dur: len, wave, gain, attack: 0.003, release: 0.12, cutoff, dst, wet }));
      if (S.strum && hit(S.strum.pat, s16)) chordHit(S.strum.oct, S.strum.gain, spb * 1.6, 'triangle', 2600);
      if (S.stab && hit(S.stab.pat, s16)) chordHit(S.stab.oct, S.stab.gain, spb * 1.2, 'sawtooth', 2200);
      // Trống
      const D = S.drums;
      if (D) {
        const sv = D.soft ? 0.55 : 1;
        if (hit(D.kick, s16)) A._kick(t, (D.kickGain || 0.5) * sv, dst);
        if (hit(D.snare, s16)) A._snare(t, (D.snare[s16] === 'o' ? 0.08 : 0.16) * sv, dst, wet);
        if (hit(D.hat, s16)) A._hat(t, (D.hat[s16] === 'o' ? 0.025 : 0.04) * sv, dst);
        if (hit(D.tom, s16)) A._tom(t, 0.22, dst, 110 - (s16 % 2) * 25);
      }
      // Giai điệu chính
      const L = S.lead;
      if (L) {
        const every = S.leadEvery || 1;
        const loop = Math.floor(bar / (S.bars || 8));
        if (loop % every === 0) {
          const b = bar % (S.bars || 8);
          for (const [nb, ns, m, len] of L.notes) if (nb === b && ns === s16) A._lead(t, mtof(m), spb * len, L.wave, L.gain, dst, wet);
        }
      }
    }
  }

  // =====================================================================
  //  AUDIO MANAGER
  // =====================================================================
  const AudioMgr = {
    ctx: null,
    unlocked: false,
    settings: { bgm: 0.55, sfx: 0.8, voice: 0.9, muted: false },
    bgmId: null,
    tracks: [], // { id, kind:'synth'|'file', synth?, el?, level, target, from, t }
    duckF: 1, duckUntil: 0,
    _last: {},

    init() {
      try { Object.assign(this.settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* */ }
      const unlock = () => this.unlock();
      for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend', 'mousedown']) window.addEventListener(ev, unlock, { capture: true, passive: true });
      this._unlockFn = unlock;
      setInterval(() => this._tick(), 50);
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) this.ctx.suspend().catch(() => {}); else if (this.unlocked) this.ctx.resume().catch(() => {});
        for (const tr of this.tracks) if (tr.el) { if (document.hidden) tr.el.pause(); else if (this.unlocked) tr.el.play().catch(() => {}); }
      });
    },

    /** Lần tương tác đầu tiên: tạo AudioContext + bus, rồi phát BGM đang chờ. */
    unlock() {
      if (this.unlocked) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const c = (this.ctx = new AC({ latencyHint: 'interactive' }));
        this.master = c.createGain();
        this.comp = c.createDynamicsCompressor(); // chống vỡ tiếng khi nhiều hiệu ứng chồng nhau
        this.comp.threshold.value = -14; this.comp.ratio.value = 4; this.comp.attack.value = 0.004; this.comp.release.value = 0.18;
        this.master.connect(this.comp).connect(c.destination);
        this.bgmBus = c.createGain(); this.bgmBus.connect(this.master);
        this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
        this.reverb = c.createConvolver();
        this.reverb.buffer = this._impulse(2.2, 2.6);
        this.reverb.connect(this.bgmBus);
        const sfxVerb = c.createConvolver(); // vang riêng cho SFX (không bị âm lượng/ducking BGM ảnh hưởng)
        sfxVerb.buffer = this._impulse(1.4, 3);
        sfxVerb.connect(this.sfxBus);
        this.sfxRev = c.createGain(); this.sfxRev.gain.value = 0.18;
        this.sfxRev.connect(sfxVerb); // đuôi vang nhẹ cho kỹ năng
        this.noise = this._noiseBuf();
        this._applyVolumes(0);
        c.resume().catch(() => {});
        this.unlocked = true;
      } catch (e) { console.warn('[Audio] không khởi tạo được', e); return; }
      for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend', 'mousedown']) window.removeEventListener(ev, this._unlockFn, { capture: true });
      if (this.bgmId) { const id = this.bgmId; this.bgmId = null; this.playBgm(id); }
      if (T.Voice) T.Voice.onUnlock();
    },

    // ---------------- Âm lượng ----------------
    vol(kind) { return this.settings.muted ? 0 : clamp01(this.settings[kind]); },
    setVolume(kind, v) { this.settings[kind] = clamp01(v); this._save(); this._applyVolumes(); },
    toggleMute() { this.settings.muted = !this.settings.muted; this._save(); this._applyVolumes(); return this.settings.muted; },
    _save() { try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch (e) { /* */ } },
    _applyVolumes(tc = 0.05) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.bgmBus.gain.setTargetAtTime(this.vol('bgm') * this.duckF * 0.9, t, tc || 0.001);
      this.sfxBus.gain.setTargetAtTime(this.vol('sfx'), t, tc || 0.001);
    },
    /** Hạ nhạc nền còn `to` (0..1) trong `dur` giây (ducking cho giọng Ultimate). */
    duck(to = 0.4, dur = 1.5) {
      this.duckF = to;
      this.duckUntil = performance.now() + dur * 1000;
      if (this.ctx) this.bgmBus.gain.setTargetAtTime(this.vol('bgm') * to * 0.9, this.ctx.currentTime, 0.06);
    },

    // ---------------- BGM ----------------
    /** title | village | dungeon | boss. Ưu tiên file thật, không có thì nhạc tổng hợp. Crossfade 0.8s. */
    playBgm(id) {
      if (!SONGS[id] && !bundle().bgm[id]) return;
      if (this.bgmId === id) return;
      this.bgmId = id;
      if (!this.unlocked) return; // phát khi mở khoá
      for (const tr of this.tracks) this._fade(tr, 0, true);
      const url = bundle().bgm[id];
      let tr;
      if (url) {
        const el = new Audio(url);
        el.loop = true; el.preload = 'auto'; el.volume = 0;
        tr = { id, kind: 'file', el, level: 0 };
        el.addEventListener('error', () => { // file hỏng → quay về nhạc tổng hợp
          if (tr.dead) return;
          tr.dead = true;
          this.tracks = this.tracks.filter((x) => x !== tr);
          if (this.bgmId === id && SONGS[id]) { const s = { id, kind: 'synth', synth: new SynthTrack(this, id), level: 0 }; this.tracks.push(s); this._fade(s, 1); }
        });
        el.play().catch(() => {});
      } else tr = { id, kind: 'synth', synth: new SynthTrack(this, id), level: 0 };
      this.tracks.push(tr);
      this._fade(tr, 1);
    },
    stopBgm() { this.bgmId = null; for (const tr of this.tracks) this._fade(tr, 0, true); },
    _fade(tr, to, kill) {
      tr.from = tr.level; tr.target = to; tr.t0 = performance.now(); tr.kill = !!kill;
      if (tr.synth) tr.synth.setLevel(to, XFADE);
    },
    _tick() {
      const now = performance.now();
      if (this.duckF < 1 && now > this.duckUntil) { this.duckF = 1; this._applyVolumes(0.25); }
      for (const tr of this.tracks) {
        const k = clamp01((now - tr.t0) / (XFADE * 1000));
        tr.level = tr.from + (tr.target - tr.from) * k;
        if (tr.el) tr.el.volume = clamp01(tr.level * this.vol('bgm') * this.duckF * 0.9);
        if (k >= 1 && tr.kill && !tr.gone) {
          tr.gone = true;
          if (tr.el) { tr.el.pause(); tr.el.src = ''; }
          if (tr.synth) tr.synth.stop();
        }
      }
      this.tracks = this.tracks.filter((tr) => !tr.gone);
    },

    // ---------------- SFX ----------------
    /**
     * Phát hiệu ứng. o: { vol (0..1), pitch (hệ số), vary (true = ±6% ngẫu nhiên), gap (giây chống lặp) }
     */
    sfx(id, o = {}) {
      if (!this.unlocked || this.vol('sfx') <= 0) return;
      const now = performance.now();
      const gap = (o.gap !== undefined ? o.gap : 0.035) * 1000;
      if (this._last[id] && now - this._last[id] < gap) return;
      this._last[id] = now;
      const vary = o.vary !== undefined ? o.vary : VARY.has(id);
      const pitch = (o.pitch || 1) * (vary ? 1 + (Math.random() * 2 - 1) * 0.06 : 1);
      const vol = o.vol !== undefined ? o.vol : 1;
      const url = bundle().sfx[id];
      if (url) return this._sfxFile(id, url, vol, pitch);
      const fn = SFX[id];
      if (!fn) return;
      try { fn(this, this.ctx.currentTime + 0.005, vol, pitch); } catch (e) { console.warn('[Audio] sfx', id, e); }
    },
    _pool: {},
    _sfxFile(id, url, vol, pitch) {
      const pool = (this._pool[id] = this._pool[id] || []);
      let el = pool.find((a) => a.paused || a.ended);
      if (!el) {
        if (pool.length >= 5) return;
        el = new Audio(url);
        el.preload = 'auto';
        el.addEventListener('error', () => { delete bundle().sfx[id]; }); // hỏng → dùng bản tổng hợp
        pool.push(el);
      }
      el.volume = clamp01(vol * this.vol('sfx'));
      el.preservesPitch = el.mozPreservesPitch = el.webkitPreservesPitch = false;
      el.playbackRate = pitch;
      el.currentTime = 0;
      el.play().catch(() => {});
    },

    // ---------------- Khối dựng âm (dùng chung cho nhạc & hiệu ứng) ----------------
    _noiseBuf() {
      const c = this.ctx, n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return b;
    },
    _impulse(sec, decay) {
      const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
      return b;
    },
    _env(g, t, peak, attack, hold, release) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.setValueAtTime(peak, t + attack + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
      return t + attack + hold + release + 0.02;
    },
    /** Nốt tổng hợp: { t, f, dur, wave, gain, attack, release, cutoff, detune, dst, wet, glide } */
    _voice(o) {
      const c = this.ctx;
      const g = c.createGain();
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = o.cutoff || 3000; lp.Q.value = 0.4;
      lp.connect(g);
      g.connect(o.dst);
      if (o.wet) { const w = c.createGain(); w.gain.value = 0.5; g.connect(w); w.connect(o.wet); }
      const end = this._env(g, o.t, o.gain, o.attack || 0.01, Math.max(0, o.dur - (o.attack || 0.01)), o.release || 0.1);
      const waves = o.detune ? [-o.detune, o.detune] : [0];
      for (const dt of waves) {
        const osc = c.createOscillator();
        osc.type = o.wave === 'saw' ? 'sawtooth' : o.wave || 'triangle';
        osc.frequency.setValueAtTime(o.f, o.t);
        if (o.glide) osc.frequency.exponentialRampToValueAtTime(o.glide, o.t + o.dur);
        osc.detune.value = dt;
        osc.connect(lp);
        osc.start(o.t); osc.stop(end);
      }
    },
    _bell(t, f, gain, dur, dst, wet) {
      const c = this.ctx;
      for (const [mul, gm, d] of [[1, 1, dur], [2.76, 0.35, dur * 0.5], [5.4, 0.12, dur * 0.25]]) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = f * mul;
        o.connect(g); g.connect(dst);
        if (wet) g.connect(wet);
        const end = this._env(g, t, gain * gm, 0.004, 0, d);
        o.start(t); o.stop(end);
      }
    },
    _lead(t, f, dur, wave, gain, dst, wet) {
      const c = this.ctx;
      const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      const lfo = c.createOscillator(), lg = c.createGain();
      o.type = wave === 'flute' ? 'triangle' : 'sawtooth';
      o.frequency.value = f;
      lfo.frequency.value = 5.2; lg.gain.value = f * 0.006; // rung giọng nhẹ
      lfo.connect(lg).connect(o.frequency);
      lp.type = 'lowpass'; lp.frequency.value = wave === 'flute' ? 2600 : wave === 'brass' ? 1900 : 2200;
      o.connect(lp).connect(g);
      g.connect(dst); if (wet) g.connect(wet);
      const end = this._env(g, t, gain, wave === 'brass' ? 0.04 : 0.025, Math.max(0, dur - 0.06), 0.18);
      o.start(t); o.stop(end); lfo.start(t); lfo.stop(end);
    },
    _noise(t, dur, gain, type, freq, dst, q = 0.8, sweepTo) {
      const c = this.ctx;
      const s = c.createBufferSource(); s.buffer = this.noise;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
      const g = c.createGain();
      s.connect(f).connect(g).connect(dst);
      const end = this._env(g, t, gain, Math.min(0.01, dur * 0.2), dur * 0.3, dur * 0.7);
      s.start(t, Math.random() * 0.5); s.stop(end);
      return g;
    },
    _kick(t, gain, dst) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      o.connect(g).connect(dst);
      const end = this._env(g, t, gain, 0.002, 0.02, 0.16);
      o.start(t); o.stop(end);
    },
    _snare(t, gain, dst, wet) { const g = this._noise(t, 0.14, gain, 'bandpass', 1800, dst, 0.7); if (wet) g.connect(wet); this._voice({ t, f: 190, dur: 0.04, wave: 'triangle', gain: gain * 0.6, attack: 0.002, release: 0.06, dst }); },
    _hat(t, gain, dst) { this._noise(t, 0.04, gain, 'highpass', 7000, dst, 0.5); },
    _tom(t, gain, dst, f) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.2);
      o.connect(g).connect(dst);
      const end = this._env(g, t, gain, 0.003, 0.03, 0.22);
      o.start(t); o.stop(end);
    },
    /** Quét tần số đơn giản cho SFX: (t, f0 → f1, dur, wave, gain). */
    _sweep(t, f0, f1, dur, wave, gain, dst, cutoff = 6000, attack = 0.004) {
      this._voice({ t, f: f0, glide: f1, dur, wave, gain, attack, release: dur * 0.5, cutoff, dst: dst || this.sfxBus });
    },
  };

  // =====================================================================
  //  23 HIỆU ỨNG TỔNG HỢP — (A, t, vol, pitch)
  // =====================================================================
  const VARY = new Set(['walk_grass', 'walk_stone', 'walk_slime', 'attack_slash', 'hit_enemy']);
  const SFX = {
    // --- Di chuyển ---
    walk_grass(A, t, v, p) { A._noise(t, 0.07, 0.08 * v, 'bandpass', 2400 * p, A.sfxBus, 1.2); A._noise(t + 0.02, 0.05, 0.04 * v, 'highpass', 5000 * p, A.sfxBus); },
    walk_stone(A, t, v, p) { A._noise(t, 0.035, 0.09 * v, 'highpass', 3200 * p, A.sfxBus, 1); A._voice({ t, f: 210 * p, dur: 0.025, wave: 'triangle', gain: 0.07 * v, attack: 0.001, release: 0.04, dst: A.sfxBus }); },
    walk_slime(A, t, v, p) { A._sweep(t, 380 * p, 170 * p, 0.09, 'sine', 0.12 * v, null, 1200); A._noise(t, 0.06, 0.03 * v, 'lowpass', 900, A.sfxBus); },
    // --- Chiến đấu ---
    attack_slash(A, t, v, p) { A._noise(t, 0.15, 0.22 * v, 'bandpass', 1100 * p, A.sfxBus, 1.4, 5200 * p); },
    attack_heavy(A, t, v, p) { A._noise(t, 0.24, 0.26 * v, 'bandpass', 600 * p, A.sfxBus, 1.2, 2600 * p); A._kick(t + 0.03, 0.35 * v, A.sfxBus); },
    hit_enemy(A, t, v, p) { A._sweep(t, 170 * p, 60 * p, 0.09, 'sine', 0.32 * v, null, 2000, 0.001); A._noise(t, 0.05, 0.13 * v, 'bandpass', 1500 * p, A.sfxBus, 0.9); },
    hit_crit(A, t, v, p) { SFX.hit_enemy(A, t, v, p); A._sweep(t, 1500 * p, 1900 * p, 0.14, 'square', 0.06 * v, null, 5000, 0.001); A._bell(t + 0.01, 2400 * p, 0.07 * v, 0.35, A.sfxBus, A.sfxRev); },
    player_hurt(A, t, v, p) { A._sweep(t, 320 * p, 110 * p, 0.17, 'sawtooth', 0.15 * v, null, 900, 0.002); A._noise(t, 0.08, 0.12 * v, 'lowpass', 1200, A.sfxBus); },
    crate_break(A, t, v) {
      A._kick(t, 0.3 * v, A.sfxBus);
      for (let i = 0; i < 4; i++) A._noise(t + i * 0.035 + Math.random() * 0.01, 0.06, 0.16 * v, 'bandpass', 700 + Math.random() * 900, A.sfxBus, 2.5);
    },
    // --- Kỹ năng ---
    slime_dash(A, t, v, p) {
      A._noise(t, 0.26, 0.16 * v, 'bandpass', 420 * p, A.sfxBus, 1.5, 2200 * p);
      for (let i = 0; i < 3; i++) A._sweep(t + 0.04 + i * 0.05, 500 + i * 160, 900 + i * 200, 0.05, 'sine', 0.05 * v, null, 3000);
    },
    predator_suck(A, t, v) { // xoáy hút trầm sâu
      A._sweep(t, 120, 38, 0.7, 'sine', 0.34 * v, null, 600, 0.05);
      A._sweep(t, 240, 70, 0.7, 'sawtooth', 0.06 * v, null, 400, 0.08);
      const g = A._noise(t, 0.7, 0.16 * v, 'bandpass', 2600, A.sfxBus, 2, 180);
      g.connect(A.sfxRev);
    },
    skill_water(A, t, v, p) {
      A._noise(t, 0.22, 0.12 * v, 'bandpass', 900 * p, A.sfxBus, 1.2, 2400);
      for (let i = 0; i < 4; i++) A._sweep(t + i * 0.04, 520 + Math.random() * 300, 1100 + Math.random() * 500, 0.06, 'sine', 0.07 * v, null, 4000);
    },
    skill_fire(A, t, v) {
      const g = A._noise(t, 0.45, 0.24 * v, 'lowpass', 1600, A.sfxBus, 0.6, 400); g.connect(A.sfxRev);
      A._sweep(t, 90, 55, 0.4, 'sawtooth', 0.08 * v, null, 300, 0.02);
      for (let i = 0; i < 5; i++) A._noise(t + 0.05 + Math.random() * 0.3, 0.02, 0.07 * v, 'highpass', 3500, A.sfxBus); // lách tách
    },
    skill_lightning(A, t, v) {
      A._noise(t, 0.1, 0.3 * v, 'highpass', 2500, A.sfxBus, 0.7);
      for (let i = 0; i < 4; i++) A._sweep(t + i * 0.03, 900 + Math.random() * 1400, 200, 0.05, 'square', 0.05 * v, null, 4000, 0.001);
      const g = A._noise(t + 0.06, 0.5, 0.14 * v, 'lowpass', 700, A.sfxBus, 0.5, 120); g.connect(A.sfxRev); // tiếng sấm đuôi
    },
    skill_poison(A, t, v) {
      for (let i = 0; i < 6; i++) A._sweep(t + i * 0.05 + Math.random() * 0.02, 170 + Math.random() * 120, 320 + Math.random() * 160, 0.07, 'sine', 0.08 * v, null, 900);
      A._noise(t, 0.35, 0.07 * v, 'lowpass', 700, A.sfxBus, 1.5);
    },
    ultimate_cast(A, t, v) { // tụ lực 0.45s → bùng nổ
      A._sweep(t, 160, 880, 0.45, 'sawtooth', 0.07 * v, null, 2400, 0.3);
      A._sweep(t, 80, 440, 0.45, 'sine', 0.12 * v, null, 2000, 0.3);
      const b = t + 0.42;
      A._kick(b, 0.6 * v, A.sfxBus);
      A._sweep(b, 70, 32, 0.9, 'sine', 0.38 * v, null, 400, 0.002);
      const g = A._noise(b, 1.0, 0.3 * v, 'lowpass', 3000, A.sfxBus, 0.6, 160); g.connect(A.sfxRev);
    },
    // --- UI & sự kiện ---
    ui_click(A, t, v) { A._voice({ t, f: 1050, dur: 0.02, wave: 'sine', gain: 0.09 * v, attack: 0.001, release: 0.04, dst: A.sfxBus }); },
    ui_equip(A, t, v) { A._bell(t, 660, 0.08 * v, 0.25, A.sfxBus); A._bell(t + 0.05, 990, 0.07 * v, 0.3, A.sfxBus); A._noise(t, 0.04, 0.06 * v, 'highpass', 4000, A.sfxBus); },
    chest_open(A, t, v) {
      A._voice({ t, f: 110, dur: 0.22, wave: 'sawtooth', gain: 0.05 * v, attack: 0.02, release: 0.08, cutoff: 700, dst: A.sfxBus });
      [72, 76, 79, 84, 88].forEach((m, i) => A._bell(t + 0.2 + i * 0.06, mtof(m), 0.06 * v, 0.6, A.sfxBus, A.sfxRev));
    },
    level_up(A, t, v) {
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => A._voice({ t: t + i * 0.065, f: mtof(m), dur: 0.12, wave: 'triangle', gain: 0.09 * v, attack: 0.004, release: 0.25, dst: A.sfxBus, wet: A.sfxRev }));
      [72, 76, 79].forEach((m) => A._voice({ t: t + 0.46, f: mtof(m), dur: 0.5, wave: 'triangle', gain: 0.06 * v, attack: 0.01, release: 0.5, dst: A.sfxBus, wet: A.sfxRev }));
    },
    naming_evolve(A, t, v) {
      A._sweep(t, 220, 1320, 0.9, 'triangle', 0.08 * v, null, 3000, 0.4);
      [60, 67, 72, 76, 79, 84].forEach((m) => A._voice({ t: t + 0.85, f: mtof(m), dur: 0.9, wave: 'sawtooth', gain: 0.03 * v, attack: 0.08, release: 0.8, cutoff: 2600, detune: 6, dst: A.sfxBus, wet: A.sfxRev }));
      for (let i = 0; i < 8; i++) A._bell(t + 0.9 + i * 0.07, mtof(84 + (i % 4) * 3), 0.04 * v, 0.5, A.sfxBus, A.sfxRev);
    },
    great_sage_ping(A, t, v) { // "Ting!" trong trẻo
      A._bell(t, 1760, 0.16 * v, 1.1, A.sfxBus, A.sfxRev);
      A._bell(t + 0.002, 2637, 0.06 * v, 0.7, A.sfxBus);
    },
  };

  AudioMgr.SFX_IDS = Object.keys(SFX);
  AudioMgr.SONGS = Object.keys(SONGS);
  T.Audio = AudioMgr;
})();
