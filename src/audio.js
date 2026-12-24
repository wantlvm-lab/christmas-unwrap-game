// Fully synthesized audio: paper rips, ribbon snaps, festive bells and a
// gentle music-box waltz. No audio files are loaded.

// Exact 20ms valid 8-bit 8kHz mono PCM silent WAV for unlocking iOS / WKWebView playback audio route.
const SILENT_WAV_URI =
  'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 8-bar 6/8 music-box loop (each bar = 1.8s, eighth = 0.3s)
const BAR_LEN = 1.8;
const EIGHTH = 0.3;
const PAD_CHORDS = [
  [48, 55, 64], // C
  [45, 52, 60], // Am
  [41, 48, 57], // F
  [43, 50, 59], // G
  [48, 55, 64], // C
  [45, 52, 60], // Am
  [41, 48, 57], // F
  [43, 50, 59], // G
];
const MELODY = [
  [76, null, 79, 84, null, 79],
  [72, null, 76, 81, null, 76],
  [69, null, 72, 77, 81, null],
  [71, null, 74, 79, 83, null],
  [79, null, 84, 88, null, 84],
  [81, null, 76, 72, 76, null],
  [77, null, 81, 84, 81, null],
  [74, null, 79, 83, null, 86],
];

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.started = false;
    this.nextBarTime = 0;
    this.barIndex = 0;
    this._timer = null;
    this.tear = null;
    this.ribbonPull = null;
    this.lidSlide = null;
    this._htmlAudio = null;
    this._htmlUnlocked = false;
  }

  get supported() {
    return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  _configureAudioSession() {
    // iOS 17+ Safari / WebKit: switch from default 'ambient' (muted by ringer switch)
    // to 'playback' so game sound works even when the phone's side silent switch is on.
    if (typeof navigator !== 'undefined' && navigator.audioSession) {
      try {
        if (navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (_e) {
        /* unsupported value or browser */
      }
    }
  }

  _unlockHtmlAudio() {
    // Fallback for older iOS / WeChat WKWebView without navigator.audioSession:
    // playing a tiny silent WAV inside a touch/click gesture switches the iOS hardware
    // audio route out of ringer-muted 'ambient' mode into 'playback'.
    if (typeof Audio === 'undefined' || typeof navigator === 'undefined') return;
    const isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    if (!isTouch) return;
    const hasAudioSession = 'audioSession' in navigator;
    if (this._htmlUnlocked && hasAudioSession) return;
    const isAppleMobile =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    try {
      if (!this._htmlAudio) {
        const a = new Audio(SILENT_WAV_URI);
        a.setAttribute('playsinline', '');
        a.setAttribute('webkit-playsinline', '');
        a.playsInline = true;
        a.preload = 'auto';
        // On iOS < 17 or WKWebView without navigator.audioSession, keeping the silent track
        // alive while unmuted prevents AVAudioSession from reverting to ringer-muted ambient mode.
        a.loop = !hasAudioSession && isAppleMobile;
        this._htmlAudio = a;
      }
      if (!this.muted && this._htmlAudio.paused) {
        const p = this._htmlAudio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this._htmlUnlocked = true;
          }).catch(() => {});
        } else {
          this._htmlUnlocked = true;
        }
      }
    } catch (_e) {
      /* ignore */
    }
  }

  _primeWebAudio(ctx) {
    // Synchronous 1-sample silent buffer playback inside the user gesture unlocks iOS WebKit.
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (_e) {
      /* ignore */
    }
  }

  /** Must be called from a user gesture (safe & fast to call repeatedly until running). */
  unlock() {
    if (!this.supported) return;
    this._configureAudioSession();

    if (this.started && this.ctx) {
      if (this.ctx.state === 'running') return;
      this._unlockHtmlAudio();
      this._primeWebAudio(this.ctx);
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx && this.ctx.state === 'running') {
            this.nextBarTime = Math.max(this.nextBarTime, this.ctx.currentTime + 0.08);
            this._scheduleMusic();
          }
        })
        .catch(() => {});
      return;
    }

    const Ctor = window.AudioContext || window.webkitAudioContext;
    try {
      let ctx;
      try {
        ctx = new Ctor({ latencyHint: 'interactive' });
      } catch (_e) {
        ctx = new Ctor();
      }
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.94;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 20;
      comp.ratio.value = 3.0;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;
      master.connect(comp);
      comp.connect(ctx.destination);
      this.master = master;

      const musicGain = ctx.createGain();
      musicGain.gain.value = 1.0;
      musicGain.connect(master);
      this.musicGain = musicGain;

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = 1.08;
      sfxGain.connect(master);
      this.sfxGain = sfxGain;

      // 2s white noise buffer
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;

      this.started = true;
      this.nextBarTime = ctx.currentTime + 0.18;
      this.barIndex = 0;
      this._timer = setInterval(() => this._scheduleMusic(), 110);

      ctx.addEventListener?.('statechange', () => {
        if (this.ctx && this.ctx.state === 'running') {
          this.nextBarTime = Math.max(this.nextBarTime, this.ctx.currentTime + 0.08);
          this._scheduleMusic();
        }
      });

      this._unlockHtmlAudio();
      this._primeWebAudio(ctx);
      if (ctx.state !== 'running') {
        ctx
          .resume()
          .then(() => {
            if (this.ctx && this.ctx.state === 'running') {
              this.nextBarTime = Math.max(this.nextBarTime, this.ctx.currentTime + 0.08);
              this._scheduleMusic();
            }
          })
          .catch(() => {});
      } else {
        this._scheduleMusic();
      }
    } catch (err) {
      console.warn('[audio] WebAudio unavailable', err);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (!this.muted) {
      this.unlock();
    } else if (this._htmlAudio && !this._htmlAudio.paused) {
      try {
        this._htmlAudio.pause();
      } catch (_e) {
        /* ignore */
      }
    }
    if (this.master && this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.94, t, 0.035);
    }
  }

  setPaused(paused) {
    if (paused && this._htmlAudio && !this._htmlAudio.paused) {
      try {
        this._htmlAudio.pause();
      } catch (_e) {
        /* ignore */
      }
    }
    if (!this.ctx) return;
    if (paused) {
      this.stopAllLoops();
      if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    } else {
      this._configureAudioSession();
      if (!this.muted) this._unlockHtmlAudio();
      if (this.ctx.state !== 'running') {
        this.ctx
          .resume()
          .then(() => {
            if (this.ctx && this.ctx.state === 'running') {
              this.nextBarTime = Math.max(this.nextBarTime, this.ctx.currentTime + 0.12);
              this._scheduleMusic();
            }
          })
          .catch(() => {});
      }
    }
  }

  stopAllLoops() {
    this.stopTear();
    this.stopRibbonPull();
    this.stopLidSlide();
  }

  // ---------------------------------------------------------------- helpers

  _noiseSource(when, duration) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = this.noiseBuffer.duration;
    src.start(when, Math.random() * 1.5);
    src.stop(when + duration + 0.05);
    return src;
  }

  _noiseBurst({ when = 0, duration = 0.15, type = 'bandpass', f0 = 1200, f1 = f0, q = 0.8, gain = 0.15, attack = 0.004, hold = 0 }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const src = this._noiseSource(t, duration);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + duration);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    if (hold > 0) g.gain.setValueAtTime(gain, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
  }

  _tone({ when = 0, freq = 440, freqEnd = null, duration = 0.3, type = 'sine', gain = 0.12, attack = 0.005, hold = 0, dest = null, detune = 0 }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (detune) osc.detune.value = detune;
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    if (hold > 0) g.gain.setValueAtTime(gain, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  }

  _bell(when, freq, gain = 0.1, decay = 1.4) {
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const partials = [
      [1, 1, 1],
      [2.005, 0.3, 0.62],
      [2.76, 0.34, 0.48],
      [4.07, 0.12, 0.32],
      [5.42, 0.09, 0.22],
    ];
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(this.sfxGain);
    for (const [ratio, amp, decayMul] of partials) {
      const f = freq * ratio;
      if (f > 15000) continue;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain * amp, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay * decayMul);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + decay * decayMul + 0.05);
    }
  }

  // ---------------------------------------------------------------- SFX

  hoverTick() {
    if (!this.ctx) return;
    this._tone({ freq: 1180, freqEnd: 980, duration: 0.06, gain: 0.025, type: 'sine' });
  }

  uiClick() {
    if (!this.ctx) return;
    this._tone({ freq: 740, freqEnd: 560, duration: 0.08, gain: 0.08, type: 'sine' });
    this._noiseBurst({ duration: 0.04, type: 'highpass', f0: 3000, gain: 0.045 });
  }

  pluckBow() {
    if (!this.ctx) return;
    this.stopRibbonPull();
    // quick fabric zip + little bow "pop" + tiny jingle
    this._noiseBurst({ duration: 0.24, type: 'bandpass', f0: 2900, f1: 620, q: 1.3, gain: 0.16, attack: 0.008 });
    this._noiseBurst({ when: 0.02, duration: 0.2, type: 'highpass', f0: 5200, f1: 2600, q: 0.6, gain: 0.05 });
    this._tone({ freq: 560, freqEnd: 250, duration: 0.18, gain: 0.09, type: 'sine' });
    this._tone({ when: 0.09, freq: 1568, duration: 0.32, gain: 0.035, type: 'sine' });
    this._tone({ when: 0.13, freq: 2093, duration: 0.28, gain: 0.028, type: 'sine' });
    this._noiseBurst({ when: 0.42, duration: 0.1, type: 'bandpass', f0: 420, f1: 260, q: 1.6, gain: 0.1, attack: 0.003 });
  }

  ribbonTug() {
    if (!this.ctx) return;
    this._noiseBurst({ duration: 0.09, type: 'bandpass', f0: 2400, f1: 1500, q: 1.5, gain: 0.08, attack: 0.006 });
    this._tone({ freq: 420, freqEnd: 310, duration: 0.08, gain: 0.04, type: 'sine' });
  }

  startRibbonPull() {
    if (!this.ctx || this.ribbonPull) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 1.45;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.09, t + 0.05);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t, 0.2);
    this.ribbonPull = { src, bp, gain };
  }

  setRibbonPullEnergy(energy = 0.5, progress = 0) {
    if (!this.ribbonPull || !this.ctx) return;
    const t = this.ctx.currentTime;
    const e = Math.min(1, Math.max(0, energy));
    const p = Math.min(1, Math.max(0, progress));
    this.ribbonPull.bp.frequency.setTargetAtTime(2100 + p * 1850 + e * 650, t, 0.04);
    this.ribbonPull.gain.gain.setTargetAtTime(0.08 + e * 0.12, t, 0.04);
  }

  stopRibbonPull() {
    if (!this.ribbonPull || !this.ctx) return;
    const nodes = this.ribbonPull;
    this.ribbonPull = null;
    const t = this.ctx.currentTime;
    try {
      nodes.gain.gain.cancelScheduledValues(t);
      nodes.gain.gain.setTargetAtTime(0.0001, t, 0.025);
      nodes.src.stop(t + 0.14);
    } catch (_e) {
      /* already stopped */
    }
    setTimeout(() => {
      try {
        nodes.src.disconnect();
        nodes.bp.disconnect();
        nodes.gain.disconnect();
      } catch (_e) {
        /* noop */
      }
    }, 300);
  }

  paperClear() {
    if (!this.ctx) return;
    this.stopTear();
    this._noiseBurst({ duration: 0.28, type: 'bandpass', f0: 2600, f1: 720, q: 0.85, gain: 0.24, attack: 0.006 });
    this._noiseBurst({ when: 0.02, duration: 0.2, type: 'highpass', f0: 4200, q: 0.65, gain: 0.07, attack: 0.008 });
    this._tone({ freq: 240, freqEnd: 110, duration: 0.18, gain: 0.16, type: 'sine', attack: 0.005 });
    this.sparkle(3, 0.06);
  }

  startLidSlide() {
    if (!this.ctx || this.lidSlide) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 540;
    bp.Q.value = 1.25;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.05);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t, 0.9);
    this.lidSlide = { src, bp, gain };
  }

  setLidSlideEnergy(energy = 0.5, progress = 0) {
    if (!this.lidSlide || !this.ctx) return;
    const t = this.ctx.currentTime;
    const e = Math.min(1, Math.max(0, energy));
    const p = Math.min(1, Math.max(0, progress));
    this.lidSlide.bp.frequency.setTargetAtTime(480 + p * 680 + e * 320, t, 0.045);
    this.lidSlide.gain.gain.setTargetAtTime(0.085 + e * 0.14, t, 0.045);
  }

  stopLidSlide() {
    if (!this.lidSlide || !this.ctx) return;
    const nodes = this.lidSlide;
    this.lidSlide = null;
    const t = this.ctx.currentTime;
    try {
      nodes.gain.gain.cancelScheduledValues(t);
      nodes.gain.gain.setTargetAtTime(0.0001, t, 0.025);
      nodes.src.stop(t + 0.14);
    } catch (_e) {
      /* already stopped */
    }
    setTimeout(() => {
      try {
        nodes.src.disconnect();
        nodes.bp.disconnect();
        nodes.gain.disconnect();
      } catch (_e) {
        /* noop */
      }
    }, 300);
  }

  startTear() {
    if (!this.ctx || this.tear) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const mainSrc = ctx.createBufferSource();
    mainSrc.buffer = this.noiseBuffer;
    mainSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1500;
    bp.Q.value = 0.65;
    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, t);
    mainGain.gain.linearRampToValueAtTime(0.2, t + 0.07);
    mainSrc.connect(bp);
    bp.connect(mainGain);
    mainGain.connect(this.sfxGain);
    mainSrc.start(t);

    const crispSrc = ctx.createBufferSource();
    crispSrc.buffer = this.noiseBuffer;
    crispSrc.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3600;
    const crispGain = ctx.createGain();
    crispGain.gain.setValueAtTime(0.0001, t);
    crispGain.gain.linearRampToValueAtTime(0.055, t + 0.09);
    crispSrc.connect(hp);
    hp.connect(crispGain);
    crispGain.connect(this.sfxGain);
    crispSrc.start(t, 0.6);

    this.tear = { mainSrc, bp, mainGain, crispSrc, hp, crispGain };
  }

  setTearEnergy(energy = 0.5) {
    if (!this.tear || !this.ctx) return;
    const t = this.ctx.currentTime;
    const e = Math.min(1, Math.max(0, energy));
    this.tear.bp.frequency.setTargetAtTime(1050 + e * 1700, t, 0.05);
    this.tear.mainGain.gain.setTargetAtTime(0.13 + e * 0.13, t, 0.05);
    this.tear.crispGain.gain.setTargetAtTime(0.035 + e * 0.05, t, 0.05);
  }

  stopTear() {
    if (!this.tear || !this.ctx) return;
    const { mainSrc, mainGain, crispSrc, crispGain } = this.tear;
    const t = this.ctx.currentTime;
    const nodes = this.tear;
    this.tear = null;
    try {
      mainGain.gain.cancelScheduledValues(t);
      crispGain.gain.cancelScheduledValues(t);
      mainGain.gain.setTargetAtTime(0.0001, t, 0.03);
      crispGain.gain.setTargetAtTime(0.0001, t, 0.03);
      mainSrc.stop(t + 0.16);
      crispSrc.stop(t + 0.16);
    } catch (_e) {
      /* already stopped */
    }
    setTimeout(() => {
      try {
        mainSrc.disconnect();
        crispSrc.disconnect();
        nodes.bp.disconnect();
        nodes.hp.disconnect();
        nodes.mainGain.disconnect();
        nodes.crispGain.disconnect();
      } catch (_e) {
        /* noop */
      }
    }, 400);
  }

  tearCrackle(strength = 1) {
    if (!this.ctx) return;
    const f = 1900 + Math.random() * 2100;
    this._noiseBurst({
      duration: 0.05 + Math.random() * 0.04,
      type: 'bandpass',
      f0: f,
      f1: f * (0.55 + Math.random() * 0.35),
      q: 1.6,
      gain: 0.07 + 0.07 * strength,
      attack: 0.003,
    });
  }

  popLid() {
    if (!this.ctx) return;
    this.stopLidSlide();
    this.stopTear();
    // Hollow box-pop thump + air release whoosh + celebratory shimmer
    this._tone({ freq: 175, freqEnd: 46, duration: 0.32, gain: 0.48, type: 'sine', attack: 0.004 });
    this._tone({ when: 0.015, freq: 340, freqEnd: 520, duration: 0.16, gain: 0.12, type: 'triangle', attack: 0.006 });
    this._noiseBurst({ duration: 0.32, type: 'lowpass', f0: 4200, f1: 320, q: 0.75, gain: 0.3, attack: 0.006 });
    this._noiseBurst({ when: 0.02, duration: 0.42, type: 'bandpass', f0: 480, f1: 2600, q: 0.8, gain: 0.14, attack: 0.04 });
    this._noiseBurst({ when: 0.03, duration: 0.22, type: 'highpass', f0: 4800, q: 0.6, gain: 0.07, attack: 0.01 });
    this.sparkle(6, 0.08);
  }

  burstPaper() {
    this.popLid();
  }

  chime(rarity = 1) {
    if (!this.ctx) return;
    if (rarity >= 5) {
      // HIDDEN — epic multi-stage reveal: rising run, wide chord, high bells
      const run = [60, 64, 67, 72, 76, 79, 84, 88, 91, 96];
      run.forEach((m, i) => this._bell(i * 0.06, midiToFreq(m), 0.1, 2.3));
      [48, 60, 64, 67, 72, 76].forEach((m) =>
        this._tone({ when: 0.5, freq: midiToFreq(m), duration: 2.4, gain: 0.055, type: 'triangle', attack: 0.04 }),
      );
      [84, 88, 91, 96, 100].forEach((m, i) => this._bell(0.72 + i * 0.07, midiToFreq(m), 0.09, 2.4));
      this._tone({ when: 0.02, freq: midiToFreq(36), duration: 2.2, gain: 0.09, type: 'sine', attack: 0.03 });
      this.sparkle(16, 0.3);
    } else if (rarity >= 4) {
      // SSR — grand brass-bell fanfare
      const notes = [67, 72, 76, 79, 84, 88, 91, 96];
      notes.forEach((m, i) => this._bell(i * 0.065, midiToFreq(m), 0.1, 2.2));
      [36, 48, 55, 64].forEach((m) =>
        this._tone({ when: 0.08, freq: midiToFreq(m), duration: 2.0, gain: 0.07, type: 'triangle', attack: 0.03 }),
      );
      [72, 76, 79, 84].forEach((m) => this._bell(0.56, midiToFreq(m), 0.075, 2.5));
      this.sparkle(12, 0.28);
    } else if (rarity >= 3) {
      const notes = [72, 76, 79, 83, 86, 91];
      notes.forEach((m, i) => this._bell(i * 0.075, midiToFreq(m), 0.11, 2.0));
      this._tone({ when: 0.05, freq: midiToFreq(48), duration: 1.8, gain: 0.07, type: 'sine', attack: 0.06 });
      this.sparkle(9, 0.28);
    } else if (rarity === 2) {
      const notes = [76, 79, 83, 86];
      notes.forEach((m, i) => this._bell(i * 0.085, midiToFreq(m), 0.115, 1.7));
      this._tone({ when: 0.02, freq: midiToFreq(55), duration: 1.0, gain: 0.04, type: 'sine', attack: 0.04 });
      this.sparkle(5, 0.26);
    } else {
      // N — modest two-note "pa-ding"
      const notes = [79, 84];
      notes.forEach((m, i) => this._bell(i * 0.1, midiToFreq(m), 0.1, 1.25));
      this.sparkle(2, 0.22);
    }
  }

  /** Camera shutter click for the Leica rangefinder reveal. */
  shutter(when = 0) {
    if (!this.ctx) return;
    // curtain "clack-clack": two tight metallic clicks + tiny motor whir
    this._noiseBurst({ when, duration: 0.035, type: 'bandpass', f0: 3200, f1: 2200, q: 2.2, gain: 0.22, attack: 0.001 });
    this._noiseBurst({ when: when + 0.055, duration: 0.045, type: 'bandpass', f0: 1800, f1: 900, q: 1.8, gain: 0.2, attack: 0.001 });
    this._noiseBurst({ when: when + 0.012, duration: 0.11, type: 'highpass', f0: 5200, q: 0.6, gain: 0.045, attack: 0.004 });
    this._tone({ when, freq: 2100, freqEnd: 1500, duration: 0.03, gain: 0.07, type: 'square', attack: 0.001 });
    this._tone({ when: when + 0.055, freq: 1300, freqEnd: 760, duration: 0.04, gain: 0.07, type: 'square', attack: 0.001 });
    this._tone({ when: when + 0.1, freq: 420, freqEnd: 300, duration: 0.08, gain: 0.05, type: 'triangle', attack: 0.003 });
  }

  /** Grand "jackpot" fanfare for the hidden 24K golden prank gift — then it deflates. */
  trollFanfare() {
    if (!this.ctx) return;
    const brassNote = (m, when, dur, gain = 0.085, type = 'sawtooth') => {
      const ctx = this.ctx;
      const t = ctx.currentTime + when;
      const f = midiToFreq(m);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.1;
      lp.frequency.setValueAtTime(900, t);
      lp.frequency.linearRampToValueAtTime(3600, t + 0.06);
      lp.frequency.exponentialRampToValueAtTime(1400, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.03);
      g.gain.setValueAtTime(gain, t + Math.max(0.03, dur - 0.09));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      lp.connect(g);
      g.connect(this.sfxGain);
      for (const [mult, det] of [
        [1, -6],
        [1, 7],
        [0.5, 0],
      ]) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(f * mult, t);
        osc.detune.value = det;
        osc.connect(lp);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      }
    };
    // Majestic rising fanfare (0 → ~1.05s)
    brassNote(60, 0.0, 0.16, 0.07);
    brassNote(64, 0.13, 0.16, 0.075);
    brassNote(67, 0.26, 0.16, 0.08);
    brassNote(72, 0.39, 0.5, 0.095);
    [60, 64, 67, 72].forEach((m) => brassNote(m, 0.62, 0.46, 0.06));
    [79, 84, 88].forEach((m, i) => this._bell(0.62 + i * 0.055, midiToFreq(m), 0.085, 1.8));
    [36, 48].forEach((m) => this._tone({ when: 0.5, freq: midiToFreq(m), duration: 0.9, gain: 0.1, type: 'sine', attack: 0.01 }));
    this._noiseBurst({ when: 0.6, duration: 0.5, type: 'highpass', f0: 6200, q: 0.5, gain: 0.05, attack: 0.02 });
    // Deflating "wah-wah-waaah" as the golden prank rises (~1.25s)
    const wah = (m, when, dur) => {
      const ctx = this.ctx;
      const t = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(m), t);
      osc.frequency.linearRampToValueAtTime(midiToFreq(m) * (dur > 0.4 ? 0.38 : 0.94), t + dur);
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.Q.value = 4;
      bp.frequency.setValueAtTime(1500, t);
      bp.frequency.linearRampToValueAtTime(520, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.025);
      g.gain.setValueAtTime(0.075, t + Math.max(0.03, dur * 0.6));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    };
    wah(63, 1.22, 0.22);
    wah(62, 1.46, 0.22);
    wah(61, 1.7, 0.2);
    wah(60, 1.92, 0.55);
    this._tone({ when: 1.92, freq: 196, freqEnd: 62, duration: 0.6, gain: 0.07, type: 'triangle', attack: 0.02 });
  }

  sparkle(count = 5, when = 0.05) {
    if (!this.ctx) return;
    const scale = [84, 86, 88, 91, 93, 96, 98, 100, 103];
    for (let i = 0; i < count; i++) {
      const m = scale[Math.floor(Math.random() * scale.length)];
      this._bell(when + Math.random() * 0.5, midiToFreq(m), 0.028 + Math.random() * 0.02, 0.55 + Math.random() * 0.4);
    }
  }

  collect() {
    if (!this.ctx) return;
    this._noiseBurst({ duration: 0.22, type: 'bandpass', f0: 500, f1: 2200, q: 0.9, gain: 0.08, attack: 0.04 });
    this._bell(0.0, midiToFreq(88), 0.07, 0.8);
    this._bell(0.07, midiToFreq(95), 0.06, 0.9);
  }

  success() {
    if (!this.ctx) return;
    const run = [72, 76, 79, 84, 88, 91, 96];
    run.forEach((m, i) => this._bell(i * 0.09, midiToFreq(m), 0.1, 1.9));
    [60, 64, 67, 72].forEach((m) => this._bell(0.78, midiToFreq(m), 0.08, 2.6));
    this.sparkle(10, 0.5);
  }

  timeUp() {
    if (!this.ctx) return;
    const notes = [79, 76, 72];
    notes.forEach((m, i) => {
      this._tone({ when: i * 0.16, freq: midiToFreq(m), duration: 0.9, gain: 0.08, type: 'triangle', attack: 0.01 });
      this._bell(i * 0.16, midiToFreq(m), 0.045, 1.1);
    });
  }

  // ---------------------------------------------------------------- music

  _scheduleMusic() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (this.nextBarTime < ctx.currentTime - 0.3) {
      this.nextBarTime = ctx.currentTime + 0.08;
    }
    while (this.nextBarTime < ctx.currentTime + 0.6) {
      this._scheduleBar(this.barIndex, this.nextBarTime);
      this.nextBarTime += BAR_LEN;
      this.barIndex++;
    }
  }

  _scheduleBar(barIndex, t) {
    const ctx = this.ctx;
    const bar = barIndex % PAD_CHORDS.length;

    // Warm pad
    for (const m of PAD_CHORDS[bar]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(m);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      lp.Q.value = 0.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.042, t + 0.65);
      g.gain.setValueAtTime(0.042, t + 1.25);
      g.gain.linearRampToValueAtTime(0.0001, t + 2.25);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 2.3);
    }

    // Music box melody
    const melody = MELODY[bar];
    for (let i = 0; i < melody.length; i++) {
      const m = melody[i];
      if (m == null) continue;
      const nt = t + i * EIGHTH + (Math.random() - 0.5) * 0.008;
      const vel = 0.8 + Math.random() * 0.25;
      this._musicBoxNote(midiToFreq(m), nt, vel);
    }

    // Soft sleigh-bell pulse on beats 1 and 2
    for (const step of [0, 3]) {
      const nt = t + step * EIGHTH;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, nt);
      g.gain.linearRampToValueAtTime(0.024, nt + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, nt + 0.14);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.musicGain);
      src.start(nt, (barIndex * 0.37 + step * 0.21) % 1.5);
      src.stop(nt + 0.2);
    }
  }

  _musicBoxNote(freq, t, vel = 1, gainScale = 1) {
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(this.musicGain);
    const partials = [
      [1, 1, 1.5],
      [2.0, 0.28, 0.85],
      [4.01, 0.09, 0.3],
    ];
    for (const [ratio, amp, decay] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * ratio;
      const g = ctx.createGain();
      const peak = 0.095 * vel * amp * gainScale;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + decay + 0.05);
    }
  }
}
