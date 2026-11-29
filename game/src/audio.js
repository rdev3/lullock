// Sound for Lullock: one soft pad and one quiet chime, both made with
// the Web Audio API, nothing loaded from a file. Everything stays
// very quiet and fades with the light; M mutes it all.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.padGain = null;
    this.muted = false;
    this.padLevel = 0.05;
  }

  // Browsers only let sound start after a gesture, so call this from
  // the Begin click (or any key press).
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = this.muted ? 0 : this.padLevel;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.padGain.connect(filter);
    filter.connect(this.ctx.destination);
    // Two slow, detuned sines a fifth apart: a warm, still chord.
    for (const [freq, detune] of [[110, 0], [164.81, 4], [220, -3]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = this.ctx.createGain();
      g.gain.value = 0.33;
      osc.connect(g);
      g.connect(this.padGain);
      osc.start();
    }
  }

  setPadLevel(level) {
    this.padLevel = level;
    if (this.padGain && this.ctx) {
      this.padGain.gain.setTargetAtTime(
        this.muted ? 0 : level,
        this.ctx.currentTime,
        1.5,
      );
    }
  }

  // One soft bell when a ring settles. Short, quiet, no startle.
  chime() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 523.25;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 2.4);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.padGain && this.ctx) {
      this.padGain.gain.setTargetAtTime(
        this.muted ? 0 : this.padLevel,
        this.ctx.currentTime,
        0.3,
      );
    }
    return this.muted;
  }
}
