/**
 * Web Audio API synthesizer & SFX manager.
 * Provides crisp rhythmic feedback without external audio files.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.volume = 0.8;
    this.muted = false;
    this.music = null;
    this.currentSrc = '';
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.music) {
      this.music.volume = this.muted ? 0 : this.volume;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.music) {
      this.music.muted = this.muted;
      this.music.volume = this.muted ? 0 : this.volume;
    }
  }

  playTrack(src) {
    this.stopTrack();
    if (!src) return;
    const track = new Audio(src);
    track.loop = true;
    track.preload = 'auto';
    track.muted = this.muted;
    track.volume = this.muted ? 0 : this.volume;
    track.addEventListener('error', () => {
      console.warn(`Audio file failed to load: ${src}`);
    });
    this.music = track;
    this.currentSrc = src;
    track.play().catch((err) => {
      console.warn(`Audio playback deferred/blocked for ${src}:`, err?.message || err);
    });
  }

  pauseTrack() {
    if (this.music && !this.music.paused) {
      this.music.pause();
    }
  }

  resumeTrack() {
    if (this.music && this.music.paused) {
      this.music.play().catch(() => {});
    }
  }

  stopTrack() {
    if (this.music) {
      this.music.pause();
      this.music.currentTime = 0;
      this.music.src = '';
      this.music = null;
      this.currentSrc = '';
    }
  }

  getTrackTime() {
    if (this.music && !this.music.paused && !this.music.ended && this.music.readyState >= 2) {
      return this.music.currentTime;
    }
    return null;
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

    // Subtle background synth bass pulse
    if (isAccent) {
      const bass = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(110, now);
      bGain.gain.setValueAtTime(Math.max(0.0001, this._gainScale(0.06)), now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bass.connect(bGain);
      bGain.connect(this.ctx.destination);
      bass.start(now);
      bass.stop(now + 0.24);
    }
  }

  playAttack() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.05);
    gain.gain.setValueAtTime(Math.max(0.0001, this._gainScale(0.03)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playShield() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.08);
    gain.gain.setValueAtTime(Math.max(0.0001, this._gainScale(0.07)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playVictory() {
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const start = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(Math.max(0.0001, this._gainScale(0.16)), start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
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
