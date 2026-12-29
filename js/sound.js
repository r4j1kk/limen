// LIMEN — Cinematic Layered Web Audio Soundscape & SFX Engine
(function () {
  class LimenAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.unlocked = false;
      this.master = null;
      this.reverbBus = null;
      this.padGain = null;
      this.padFilter = null;
      this.padOscs = [];
      this.shimmerGain = null;
      this.lastStepAt = 0;
      this.lastHeartAt = 0;
      this.lastSlideAt = 0;
      this.mood = "clarity";
    }

    unlock() {
      if (this.unlocked) {
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;
        this.master.connect(this.ctx.destination);

        // Soft algorithmic stereo feedback echo/reverb bus for museum acoustics
        this.reverbBus = this.ctx.createGain();
        this.reverbBus.gain.value = 0.42;

        const d1 = this.ctx.createDelay(1.0);
        d1.delayTime.value = 0.29;
        const d2 = this.ctx.createDelay(1.0);
        d2.delayTime.value = 0.47;
        const fb1 = this.ctx.createGain();
        fb1.gain.value = 0.34;
        const fb2 = this.ctx.createGain();
        fb2.gain.value = 0.28;
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 1850;

        this.reverbBus.connect(lp);
        lp.connect(d1);
        lp.connect(d2);
        d1.connect(fb1);
        fb1.connect(d2);
        d2.connect(fb2);
        fb2.connect(d1);
        d1.connect(this.master);
        d2.connect(this.master);

        this._startPads();
        this.unlocked = true;
      } catch (e) {
        // Ignore gracefully
      }
    }

    _startPads() {
      if (!this.ctx) return;
      this.padFilter = this.ctx.createBiquadFilter();
      this.padFilter.type = "lowpass";
      this.padFilter.frequency.value = 420;
      this.padFilter.Q.value = 1.2;

      this.padGain = this.ctx.createGain();
      this.padGain.gain.value = 0.055;

      // 4-voice evolving harmonic drone (Fmaj7 <-> Dm9 <-> eerie suspended)
      const freqs = [174.61, 220.0, 261.63, 329.63];
      const types = ["sine", "triangle", "sine", "sine"];
      freqs.forEach((fr, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = types[i];
        o.frequency.value = fr;
        o.detune.value = (i - 1.5) * 4.5;
        g.gain.value = i === 0 ? 0.35 : 0.22;
        o.connect(g);
        g.connect(this.padFilter);
        o.start();
        this.padOscs.push(o);
      });

      this.padFilter.connect(this.padGain);
      this.padGain.connect(this.master);
      this.padGain.connect(this.reverbBus);
    }

    setMood(mood, instant = false) {
      this.mood = mood;
      if (!this.ctx || !this.padOscs.length) return;
      const t = this.ctx.currentTime;
      const tc = instant ? 0.05 : 0.65;

      const chords = {
        clarity: [174.61, 220.0, 261.63, 329.63],   // warm Fmaj7
        verity: [146.83, 174.61, 220.0, 261.63],    // deep Dm7
        tension: [130.81, 185.0, 233.08, 293.66],   // haunting tritone/dim color
        mirror: [164.81, 196.0, 246.94, 329.63],    // glassy Em7
        dawn: [196.0, 246.94, 293.66, 392.0]        // luminous G major
      };
      const target = chords[mood] || chords.clarity;
      target.forEach((f, i) => {
        this.padOscs[i].frequency.setTargetAtTime(f, t, tc);
      });
      const cutoff = mood === "dawn" ? 720 : mood === "tension" ? 290 : mood === "verity" ? 320 : 480;
      this.padFilter.frequency.setTargetAtTime(cutoff, t, tc);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.06);
      }
      return this.muted;
    }

    _tone(freq, dur, type = "sine", vol = 0.14, slideTo = null, delay = 0, wet = true) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo !== null) {
        o.frequency.exponentialRampToValueAtTime(Math.max(18, slideTo), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      if (wet && this.reverbBus) g.connect(this.reverbBus);
      o.start(t);
      o.stop(t + dur + 0.04);
    }

    _noise(dur, freq = 1000, vol = 0.08, q = 1.5, delay = 0, wet = false, filterType = "bandpass") {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(freq, t);
      f.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      if (wet && this.reverbBus) g.connect(this.reverbBus);
      src.start(t);
    }

    step(glassy = false) {
      const now = performance.now();
      if (now - this.lastStepAt < 210) return;
      this.lastStepAt = now;
      const p = 0.92 + Math.random() * 0.16;
      if (glassy) {
        this._tone(680 * p, 0.08, "sine", 0.032, 420 * p, 0, true);
      } else {
        this._noise(0.055, 620 * p, 0.036, 2.2, 0, true);
        this._tone(130 * p, 0.05, "triangle", 0.025, 70, 0, false);
      }
    }

    jump() {
      this._noise(0.14, 920, 0.055, 1.3, 0, true);
      this._tone(210, 0.16, "sine", 0.075, 420, 0, true);
    }

    land(strength = 1) {
      const s = Math.min(1.4, Math.max(0.4, strength));
      this._tone(125, 0.14, "sine", 0.11 * s, 44, 0, false);
      this._noise(0.09, 480, 0.055 * s, 1.8, 0, true);
    }

    // Dramatic iris reality-flip chord + sub-bass drop
    flip(toInverted = true) {
      this._tone(toInverted ? 185 : 110, 0.42, "sine", 0.18, toInverted ? 52 : 175, 0, false);
      this._noise(0.32, toInverted ? 680 : 1450, 0.085, 1.2, 0, true);
      const chord = toInverted ? [523.25, 440, 349.23] : [349.23, 440, 587.33];
      chord.forEach((n, i) => {
        this._tone(n, 0.65, "triangle", 0.06, null, i * 0.04, true);
      });
    }

    gravityRoll() {
      this._tone(260, 0.52, "sine", 0.12, 85, 0, true);
      this._noise(0.45, 520, 0.08, 0.9, 0, true, "lowpass");
      this._tone(587.33, 0.55, "sine", 0.055, 293.66, 0.06, true);
    }

    mirrorSplash() {
      this._noise(0.35, 2200, 0.08, 2.4, 0, true);
      [880, 659.25, 523.25, 1046.5].forEach((f, i) => {
        this._tone(f, 0.6, "sine", 0.055, f * 0.97, i * 0.035, true);
      });
    }

    blinkSwap() {
      // Crisp shutter + timpani thump
      this._noise(0.065, 2800, 0.09, 2.0, 0, false);
      this._tone(145, 0.22, "sine", 0.15, 55, 0, true);
      this._tone(520, 0.18, "triangle", 0.045, 360, 0.02, true);
    }

    scaleZoom(zoomOut = true) {
      this._tone(zoomOut ? 420 : 120, 0.58, "sine", 0.11, zoomOut ? 110 : 480, 0, true);
      this._noise(0.5, zoomOut ? 900 : 1800, 0.07, 1.0, 0, true, "bandpass");
      this._tone(zoomOut ? 659.25 : 329.63, 0.65, "triangle", 0.05, zoomOut ? 329.63 : 659.25, 0.05, true);
    }

    heartbeat() {
      const now = performance.now();
      if (now - this.lastHeartAt < 920) return;
      this.lastHeartAt = now;
      this._tone(68, 0.18, "sine", 0.13, 42, 0, false);
      this._tone(62, 0.22, "sine", 0.095, 38, 0.21, false);
    }

    shardPickup() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, 0.72, "sine", 0.085, null, i * 0.065, true);
      });
    }

    lieSting() {
      // Uncanny dissonant detuned glass crack
      this._tone(233.08, 0.55, "sawtooth", 0.065, 200, 0, true);
      this._tone(246.94, 0.62, "triangle", 0.07, 190, 0.02, true);
      this._noise(0.28, 3200, 0.09, 1.4, 0, true);
    }

    truthChime() {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this._tone(f, 0.9, "sine", 0.08, null, i * 0.055, true);
      });
    }

    porcelainCrack() {
      this._noise(0.38, 4200, 0.14, 1.1, 0, true);
      this._noise(0.24, 2400, 0.11, 1.6, 0.08, true);
      this._tone(1320, 0.35, "triangle", 0.07, 420, 0, true);
      this._tone(987.7, 0.45, "sine", 0.06, 880, 0.1, true);
    }

    thresholdClear() {
      [349.23, 440, 523.25, 659.25, 880].forEach((f, i) => {
        this._tone(f, 1.1, "sine", 0.08, null, i * 0.075, true);
      });
    }

    dawnResolve() {
      const chord = [196, 246.94, 293.66, 392, 493.88, 587.33, 783.99];
      chord.forEach((f, i) => {
        this._tone(f, 2.8, i < 2 ? "triangle" : "sine", 0.075, null, i * 0.12, true);
      });
    }

    // Trap Adventure 2 style reactive foley!
    spikePop() {
      this._tone(280, 0.09, "sawtooth", 0.11, 940, 0, false);
      this._noise(0.06, 2900, 0.08, 2.8, 0, false);
    }

    crumbleWarn() {
      this._noise(0.16, 420, 0.09, 1.4, 0, false);
      this._tone(110, 0.14, "triangle", 0.07, 78, 0, false);
    }

    crumbleBreak() {
      this._noise(0.32, 580, 0.14, 1.1, 0, true);
      this._noise(0.22, 1280, 0.11, 1.8, 0.05, true);
      this._tone(96, 0.24, "sine", 0.13, 38, 0, false);
    }

    blockFall() {
      this._tone(320, 0.28, "sine", 0.08, 65, 0, false);
      this._noise(0.24, 340, 0.1, 0.9, 0, true, "lowpass");
    }

    blockImpact() {
      this._tone(78, 0.34, "sine", 0.22, 28, 0, true);
      this._noise(0.26, 280, 0.18, 0.8, 0, true, "lowpass");
    }

    archDodge() {
      this._tone(580, 0.18, "triangle", 0.1, 240, 0, true);
      this._tone(320, 0.2, "sine", 0.09, 680, 0.06, true);
      this._noise(0.14, 1600, 0.06, 1.6, 0, true);
    }

    checkpointLit() {
      [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
        this._tone(f, 0.85, "sine", 0.075, null, i * 0.06, true);
      });
    }

    controlFlip() {
      this._tone(520, 0.24, "sawtooth", 0.07, 260, 0, true);
      this._tone(260, 0.3, "triangle", 0.09, 520, 0.08, true);
    }

    deathSnap() {
      this._noise(0.22, 1800, 0.13, 1.3, 0, true);
      this._tone(180, 0.25, "sawtooth", 0.11, 52, 0, true);
      this._tone(110, 0.32, "sine", 0.12, 34, 0.04, false);
    }

    boxSlide() {
      const now = performance.now();
      if (now - this.lastSlideAt < 120) return;
      this.lastSlideAt = now;
      this._noise(0.09, 320, 0.055, 1.6, 0, false, "bandpass");
      this._tone(84, 0.08, "triangle", 0.032, 68, 0, false);
    }

    twistGlitch() {
      this._tone(420, 0.16, "sawtooth", 0.09, 95, 0, true);
      this._tone(190, 0.22, "square", 0.055, 58, 0.05, true);
      this._noise(0.24, 2400, 0.11, 1.8, 0.02, true);
    }
  }

  window.LimenAudio = new LimenAudio();
})();
