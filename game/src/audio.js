// Aurora Post — every sound synthesised with WebAudio, no audio files.
// Engine hum follows throttle; chimes for rings/parcels; thunder for the boss.

export class SkyAudio {
  constructor() { this.ctx = null; this.muted = false; this.engineOsc = null; this.engineGain = null; }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  setEngine(throttle, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(52 + throttle * 88, t, 0.08);
    this.engineGain.gain.setTargetAtTime(this.muted || !flying ? 0 : 0.028 + throttle * 0.05, t, 0.1);
  }

  tone(freq, dur = 0.16, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  ring() { this.tone(880, 0.22, 'sine', 0.18); this.tone(1318, 0.3, 'sine', 0.12); }
  parcel() { this.tone(659, 0.14, 'triangle', 0.18); this.tone(988, 0.2, 'triangle', 0.14); }
  hurt() { this.tone(140, 0.3, 'square', 0.14, -70); }
  flare() { this.tone(1200, 0.28, 'sawtooth', 0.07, -800); }
  thunder() { this.tone(64, 0.7, 'sawtooth', 0.2, -28); }
  stall() { this.tone(440, 0.12, 'square', 0.06); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'triangle', 0.16), i * 130)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.36, 'triangle', 0.15), i * 150)); }
  click() { this.tone(720, 0.06, 'triangle', 0.1); }

  toggleMute() { this.muted = !this.muted; return this.muted; }
}
