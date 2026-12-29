/**
 * Web Audio API synthesizer & SFX manager.
 * Provides crisp rhythmic feedback without external audio files.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.volume = 0.8;
    this.muted = false;
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value));
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  _gainScale(base) {
    if (this.muted) return 0;
    return base * this.volume;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playBeat(isAccent = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isAccent ? 150 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);

    gain.gain.setValueAtTime(Math.max(0.0001, this._gainScale(isAccent ? 0.18 : 0.1)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playHit(quality = 'PERFECT', laneIndex = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const baseFreqs = [261.63, 329.63, 392.0, 523.25];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = quality === 'PERFECT' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreqs[laneIndex % baseFreqs.length], now);
    osc.frequency.exponentialRampToValueAtTime(
      baseFreqs[laneIndex % baseFreqs.length] * (quality === 'PERFECT' ? 1.5 : 1.15),
      now + 0.12
    );

    gain.gain.setValueAtTime(Math.max(0.0001, this._gainScale(quality === 'PERFECT' ? 0.2 : 0.14)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playMiss() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);

    gain.gain.setValueAtTime(Math.max(0.0001, this._gainScale(0.12)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }
}
