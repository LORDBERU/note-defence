import { CONFIG } from './config.js';
import { LEVELS, buildLevelChart } from './levels.js';
import { NoteEntity, Particle, Shockwave, FloatingText } from './entities.js';
import { Musician } from './character.js';

export class GameEngine {
  constructor({ renderer, audio, ui }) {
    this.renderer = renderer;
    this.audio = audio;
    this.ui = ui;

    this.mode = 'menu'; // menu | playing | paused | complete | gameover
    this.level = LEVELS[0];
    this.chart = [];
    this.notes = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
    this.screenShake = 0;
    this.laneFlashes = [0, 0, 0, 0];
    this.musician = new Musician(88, 305);

    this.songTime = 0;
    this.lastBeatIndex = -1;
    this.beatPulse = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hp = CONFIG.MAX_HP;
    this.shieldEnergy = 100;
    this.bossHp = 100;
    this.bossMaxHp = 100;
    this.hits = 0;
    this.misses = 0;

    this._lastFrame = 0;
    this._rafId = null;
    this._loop = this._loop.bind(this);
  }

  start() {
    this._lastFrame = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
    this.renderer.render(this);
  }

  startLevel(levelId) {
    this.audio.unlock();
    const found = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.level = found;
    this.chart = buildLevelChart(found);
    this.notes = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
    this.screenShake = 0;
    this.laneFlashes = [0, 0, 0, 0];
    this.musician = new Musician(88, 305);

    this.songTime = 0;
    this.lastBeatIndex = -1;
    this.beatPulse = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hp = CONFIG.MAX_HP;
    this.shieldEnergy = 100;
    this.bossMaxHp = found.boss ? found.noteCount * 2 : 100;
    this.bossHp = this.bossMaxHp;
    this.hits = 0;
    this.misses = 0;

    this.mode = 'playing';
    this.musician.setState('idle');
    this.audio.playTrack(found.audioFile);
    this.ui.showPlaying(this.level.id, this.level.songTitle);
    this._syncHud();
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.audio.pauseTrack();
      this.ui.showPause();
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      this._lastFrame = performance.now();
      this.audio.resumeTrack();
      this.ui.hideOverlaysShowHud();
    }
  }

  returnToMenu() {
    this.mode = 'menu';
    this.notes = [];
    this.audio.stopTrack();
    this.musician.setState('idle');
    this.ui.showMenu();
  }

  handleShieldPress() {
    if (this.mode !== 'playing') return;
    this.shieldEnergy = Math.max(0, this.shieldEnergy - 6);
    this.audio.playShield();

    // Block all incoming notes currently inside the timing window (both front & back!)
    let blockedAny = false;
    let bestDiff = Infinity;
    for (const note of this.notes) {
      if (!note.alive) continue;
      const diff = Math.abs(note.hitTime - this.songTime);
      if (diff <= CONFIG.TIMING_WINDOWS.GOOD) {
        blockedAny = true;
        bestDiff = Math.min(bestDiff, diff);
        note.alive = false;
        note.resolved = true;
        this.laneFlashes[note.lane] = 1;

        const isPerfect = diff <= CONFIG.TIMING_WINDOWS.PERFECT;
        this.hits += 1;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += isPerfect ? CONFIG.SCORES.PERFECT : CONFIG.SCORES.GOOD;
        if (this.level.boss) {
          this.bossHp = Math.max(0, this.bossHp - (isPerfect ? 2 : 1));
        }
        if (isPerfect) {
          this.shieldEnergy = Math.min(100, this.shieldEnergy + 8);
        }

        const hitY = this.renderer.getLaneY(note.lane);
        this._spawnBurst(CONFIG.HIT_ZONE_X, hitY, note.color, isPerfect ? 14 : 8);
        this.shockwaves.push(new Shockwave(CONFIG.HIT_ZONE_X, hitY, isPerfect ? 64 : 46, note.color));
        this.floatingTexts.push(
          new FloatingText(
            CONFIG.HIT_ZONE_X,
            hitY - 28,
            isPerfect ? 'PERFECT!' : 'BLOCKED',
            isPerfect ? '#34f5a5' : '#38e8ff'
          )
        );
      }
    }

    if (blockedAny) {
      const quality = bestDiff <= CONFIG.TIMING_WINDOWS.PERFECT ? 'PERFECT' : 'GOOD';
      this.audio.playHit(quality, 1);
      this.musician.setState(
        this.notes.some((n) => n.resolved && n.side === 'left') ? 'blocking_rear' : 'blocking_front',
        0.28,
        '#38e8ff'
      );
    } else {
      this.combo = 0;
      this.audio.playMiss();
      this.musician.setState('blocking', 0.16, '#ff4fa3');
    }
    this._syncHud();
  }

  handleLanePress(lane) {
    if (this.mode !== 'playing') return;
    this.laneFlashes[lane] = 1;
    this.shieldEnergy = Math.max(0, this.shieldEnergy - 6);

    // Find closest unresolved note in lane
    let bestNote = null;
    let bestDiff = Infinity;
    for (const note of this.notes) {
      if (!note.alive || note.lane !== lane) continue;
      const diff = Math.abs(note.hitTime - this.songTime);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestNote = note;
      }
    }

    const hitY = this.renderer.getLaneY(lane);
    if (bestNote && bestDiff <= CONFIG.TIMING_WINDOWS.GOOD) {
      const isPerfect = bestDiff <= CONFIG.TIMING_WINDOWS.PERFECT;
      bestNote.alive = false;
      bestNote.resolved = true;

      this.hits += 1;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += isPerfect ? CONFIG.SCORES.PERFECT : CONFIG.SCORES.GOOD;
      if (this.level.boss) {
        this.bossHp = Math.max(0, this.bossHp - (isPerfect ? 2 : 1));
      }
      if (isPerfect) {
        this.shieldEnergy = Math.min(100, this.shieldEnergy + 10);
      }

      this.audio.playHit(isPerfect ? 'PERFECT' : 'GOOD', lane);
      this.musician.setState(bestNote.side === 'left' ? 'blocking_rear' : 'blocking_front', 0.28, bestNote.color);
      this._spawnBurst(CONFIG.HIT_ZONE_X, hitY, bestNote.color, isPerfect ? 14 : 8);
      this.shockwaves.push(new Shockwave(CONFIG.HIT_ZONE_X, hitY, isPerfect ? 64 : 46, bestNote.color));
      this.floatingTexts.push(
        new FloatingText(
          CONFIG.HIT_ZONE_X,
          hitY - 28,
          isPerfect ? 'PERFECT!' : 'GOOD',
          isPerfect ? '#34f5a5' : '#38e8ff'
        )
      );
      this._syncHud();
    } else {
      this.combo = 0;
      this.audio.playMiss();
      this.musician.setState('damage', 0.3);
      this.floatingTexts.push(new FloatingText(CONFIG.HIT_ZONE_X, hitY - 28, 'MISS', '#ff4f6d'));
      this._syncHud();
    }
  }

  _spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 70 + Math.random() * 140;
      this.particles.push(
        new Particle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 0.35 + Math.random() * 0.2, 3, color)
      );
    }
  }

  _syncHud() {
    this.ui.updateHud({
      level: this.level.id,
      score: this.score,
      combo: this.combo,
      hp: Math.max(0, this.hp),
      shield: Math.max(0, this.shieldEnergy),
      timer: this.songTime,
    });
  }

  _finishLevel(cleared) {
    this.mode = cleared ? 'complete' : 'gameover';
    this.audio.stopTrack();
    this.musician.setState(cleared ? 'victory' : 'defeated');
    if (cleared) {
      this.audio.playVictory();
    }
    const total = this.hits + this.misses;
    const accuracy = total > 0 ? Math.round((this.hits / total) * 100) : 0;
    this.ui.showResult({
      cleared,
      level: this.level,
      score: this.score,
      maxCombo: this.maxCombo,
      accuracy,
      hasNext: this.level.id < LEVELS.length,
    });
  }

  _update(dt) {
    this.beatPulse = Math.max(0, this.beatPulse - dt * 3.5);
    this.screenShake = Math.max(0, this.screenShake - dt * 28);
    this.musician.update(dt);
    for (let i = 0; i < this.laneFlashes.length; i++) {
      this.laneFlashes[i] = Math.max(0, this.laneFlashes[i] - dt * 6);
    }

    if (this.mode !== 'playing') return;

    const trackTime = this.audio.getTrackTime();
    if (trackTime !== null) {
      this.songTime = trackTime;
    } else {
      this.songTime += dt;
    }
    this.shieldEnergy = Math.min(100, this.shieldEnergy + dt * 12);
    this._syncHud();

    // Beat metronome pulse
    const beatIndex = Math.floor(this.songTime / (60 / this.level.bpm));
    if (beatIndex > this.lastBeatIndex) {
      this.lastBeatIndex = beatIndex;
      this.beatPulse = 1;
      this.audio.playBeat(beatIndex % 4 === 0);
    }

    // Spawn scheduled notes
    for (const item of this.chart) {
      if (!item.spawned && this.songTime >= item.hitTime - this.level.travelTime) {
        item.spawned = true;
        this.audio.playAttack();
        this.notes.push(
          new NoteEntity(
            item.id,
            item.lane,
            item.hitTime,
            this.level.travelTime,
            item.side === 'left' ? '#ffbe3d' : CONFIG.LANE_COLORS[item.lane],
            item.side || 'right'
          )
        );
      }
    }

    // Move notes & detect misses (supports both front/right & back/left spawns)
    for (const note of this.notes) {
      if (!note.alive) continue;
      const progress = 1 - (note.hitTime - this.songTime) / note.travelTime;
      const startX = note.side === 'left' ? -40 : CONFIG.SPAWN_X;
      note.x = startX + (CONFIG.HIT_ZONE_X - startX) * progress;
      const baseY = this.renderer.getLaneY(note.lane);
      if (this.level.flyingNotes) {
        note.y = baseY + Math.sin(this.songTime * 5 + note.id * 1.1) * 18;
      } else if (this.level.curvedProjectiles) {
        const arc = Math.sin(Math.max(0, Math.min(1, progress)) * Math.PI);
        const dir = note.id % 2 === 0 ? -1 : 1;
        note.y = baseY + arc * 48 * dir;
      } else {
        note.y = baseY;
      }

      if (this.songTime - note.hitTime > CONFIG.TIMING_WINDOWS.GOOD) {
        note.alive = false;
        note.resolved = true;
        this.misses += 1;
        this.combo = 0;
        this.hp = Math.max(0, this.hp - CONFIG.MISS_DAMAGE);
        this.audio.playMiss();
        this.screenShake = 8;
        this.musician.setState('damage', 0.35);
        this.shockwaves.push(new Shockwave(CONFIG.HIT_ZONE_X, note.y, 58, '#ff4f6d'));
        this.floatingTexts.push(new FloatingText(CONFIG.HIT_ZONE_X, note.y - 28, 'MISS', '#ff4f6d'));
        this._syncHud();

        if (this.hp <= 0) {
          this._finishLevel(false);
          return;
        }
      }
    }

    // Update particles, shockwaves & texts
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const sw of this.shockwaves) sw.update(dt);
    this.shockwaves = this.shockwaves.filter((sw) => sw.life > 0);

    for (const ft of this.floatingTexts) ft.update(dt);
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);

    // Check stage clear
    const allSpawned = this.chart.every((c) => c.spawned);
    const anyAlive = this.notes.some((n) => n.alive);
    if (allSpawned && !anyAlive) {
      this._finishLevel(true);
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this._lastFrame) / 1000);
    this._lastFrame = now;

    this._update(dt);
    this.renderer.render(this);
    this._rafId = requestAnimationFrame(this._loop);
  }
}
