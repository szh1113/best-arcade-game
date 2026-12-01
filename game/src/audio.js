// VEXLUME — all sound is synthesized with WebAudio. No audio files, no network.
// One SoundBank: tiny oscillators + filtered noise, one method per game event.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.padNodes = null;
  }

  // Must be called from a user gesture at least once.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startPad();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  // A quiet two-oscillator night drone under the game.
  startPad() {
    if (!this.ctx || this.padNodes) return;
    const g = this.ctx.createGain();
    g.gain.value = 0.045;
    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 110;
    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 164.81;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    o1.connect(g);
    o2.connect(g);
    g.connect(this.master);
    o1.start();
    o2.start();
    lfo.start();
    this.padNodes = { o1, o2, lfo, g };
  }

  tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone(880 + Math.random() * 120, 0.07, 'square', 0.08, 320);
  }

  enemyDie() {
    this.noise(0.18, 0.22, 2400);
    this.tone(320, 0.16, 'sawtooth', 0.1, 60);
  }

  pickup(combo) {
    // Rising pickup scale: higher combo, higher note.
    const step = Math.min(combo, 12);
    const freq = 523.25 * Math.pow(2, step / 12);
    this.tone(freq, 0.12, 'sine', 0.16);
    this.tone(freq * 1.5, 0.1, 'sine', 0.08, undefined, 0.05);
  }

  graze() {
    this.tone(1560, 0.05, 'sine', 0.07);
  }

  dash() {
    this.noise(0.16, 0.14, 3600);
  }

  hurt() {
    this.tone(140, 0.3, 'sawtooth', 0.22, 55);
    this.noise(0.25, 0.2, 900);
  }

  powerup() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.14, undefined, i * 0.06));
  }

  waveHorn() {
    this.tone(220, 0.35, 'sawtooth', 0.12, 220);
    this.tone(330, 0.35, 'sawtooth', 0.12, 330, 0.12);
    this.tone(440, 0.5, 'sawtooth', 0.12, 440, 0.24);
  }

  waveClear() {
    [392, 523.25, 659.25].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.13, undefined, i * 0.07));
  }

  gameOver() {
    // A short descending lantern melody in A minor.
    [440, 415.3, 392, 329.63, 261.63].forEach((f, i) => this.tone(f, 0.42, 'triangle', 0.16, undefined, i * 0.22));
  }

  startJingle() {
    [261.63, 329.63, 392, 523.25].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.13, undefined, i * 0.06));
  }
}
