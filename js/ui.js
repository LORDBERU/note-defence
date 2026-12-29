import { LEVELS } from './levels.js';

export class UIController {
  constructor() {
    this.hud = document.getElementById('hud');
    this.hudLevel = document.getElementById('hud-level');
    this.hudScore = document.getElementById('hud-score');
    this.hudCombo = document.getElementById('hud-combo');
    this.hudTimer = document.getElementById('hud-timer');
    this.hudSong = document.getElementById('hud-song');
    this.hudHpFill = document.getElementById('hud-hp-fill');
    this.hudShieldFill = document.getElementById('hud-shield-fill');

    this.overlayMenu = document.getElementById('overlay-menu');
    this.overlayLevels = document.getElementById('overlay-levels');
    this.overlaySettings = document.getElementById('overlay-settings');
    this.overlayHowTo = document.getElementById('overlay-howto');
    this.overlayPause = document.getElementById('overlay-pause');
    this.overlayResult = document.getElementById('overlay-result');
    this.levelGrid = document.getElementById('level-grid');

    this.volumeInput = document.getElementById('setting-volume');
    this.volumeVal = document.getElementById('setting-volume-val');
    this.muteInput = document.getElementById('setting-mute');

    this.resultTitle = document.getElementById('result-title');
    this.resultSubtitle = document.getElementById('result-subtitle');
    this.resultScore = document.getElementById('result-score');
    this.resultCombo = document.getElementById('result-combo');
    this.resultAccuracy = document.getElementById('result-accuracy');
    this.btnNext = document.getElementById('btn-next');
  }

  bindHandlers({ onPlay, onSelectLevel, onTogglePause, onRestart, onMenu, onNext, onVolumeChange, onMuteChange }) {
    document.getElementById('btn-play').addEventListener('click', () => onPlay());
    document.getElementById('btn-levels').addEventListener('click', () => this.showLevelSelect());
    document.getElementById('btn-levels-back').addEventListener('click', () => this.showMenu());
    document.getElementById('btn-settings').addEventListener('click', () => this.showSettings());
    document.getElementById('btn-settings-back').addEventListener('click', () => this.showMenu());
    document.getElementById('btn-howto').addEventListener('click', () => this.showHowTo());
    document.getElementById('btn-howto-back').addEventListener('click', () => this.showMenu());
    document.getElementById('btn-pause').addEventListener('click', () => onTogglePause());
    document.getElementById('btn-resume').addEventListener('click', () => onTogglePause());
    document.getElementById('btn-restart').addEventListener('click', () => onRestart());
    document.getElementById('btn-pause-menu').addEventListener('click', () => onMenu());
    document.getElementById('btn-retry').addEventListener('click', () => onRestart());
    document.getElementById('btn-result-menu').addEventListener('click', () => onMenu());
    this.btnNext.addEventListener('click', () => onNext());

    this.volumeInput.addEventListener('input', (e) => {
      const value = Number(e.target.value);
      this.volumeVal.textContent = `${value}%`;
      onVolumeChange?.(value / 100);
    });
    this.muteInput.addEventListener('change', (e) => {
      onMuteChange?.(Boolean(e.target.checked));
    });

    this._renderLevelGrid(onSelectLevel);
  }

  _renderLevelGrid(onSelectLevel) {
    this.levelGrid.innerHTML = '';
    for (const lv of LEVELS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card';
      card.innerHTML = `
        <div class="lv-num">STAGE ${lv.id}</div>
        <div class="lv-name">${lv.name}</div>
        <div class="lv-bpm">${lv.bpm} BPM</div>
      `;
      card.addEventListener('click', () => onSelectLevel(lv.id));
      this.levelGrid.appendChild(card);
    }
  }

  _hideAllOverlays() {
    this.overlayMenu.classList.add('hidden');
    this.overlayLevels.classList.add('hidden');
    this.overlaySettings.classList.add('hidden');
    this.overlayHowTo.classList.add('hidden');
    this.overlayPause.classList.add('hidden');
    this.overlayResult.classList.add('hidden');
  }

  showSettings() {
    this._hideAllOverlays();
    this.hud.classList.add('hidden');
    this.overlaySettings.classList.remove('hidden');
  }

  showHowTo() {
    this._hideAllOverlays();
    this.hud.classList.add('hidden');
    this.overlayHowTo.classList.remove('hidden');
  }

  showMenu() {
    this._hideAllOverlays();
    this.hud.classList.add('hidden');
    this.overlayMenu.classList.remove('hidden');
  }

  showLevelSelect() {
    this._hideAllOverlays();
    this.hud.classList.add('hidden');
    this.overlayLevels.classList.remove('hidden');
  }

  showPlaying(levelId, songTitle = '') {
    this._hideAllOverlays();
    this.hud.classList.remove('hidden');
    this.hudLevel.textContent = String(levelId);
    if (this.hudSong) {
      this.hudSong.textContent = songTitle ? `♪ ${songTitle}` : '—';
    }
  }

  hideOverlaysShowHud() {
    this._hideAllOverlays();
    this.hud.classList.remove('hidden');
  }

  showPause() {
    this._hideAllOverlays();
    this.overlayPause.classList.remove('hidden');
  }

  showResult({ cleared, level, score, maxCombo, accuracy, hasNext }) {
    this._hideAllOverlays();
    this.resultTitle.textContent = cleared ? 'Stage Clear!' : 'Core Breached';
    this.resultSubtitle.textContent = `Stage ${level.id}: ${level.name} (${level.bpm} BPM)`;
    this.resultScore.textContent = String(score);
    this.resultCombo.textContent = `${maxCombo}x`;
    this.resultAccuracy.textContent = `${accuracy}%`;
    this.btnNext.classList.toggle('hidden', !(cleared && hasNext));
    this.overlayResult.classList.remove('hidden');
  }

  updateHud({ level, score, combo, hp, shield = 100, timer = 0 }) {
    this.hudLevel.textContent = String(level);
    this.hudScore.textContent = String(score);
    this.hudCombo.textContent = `${combo}x`;
    const mins = Math.floor(timer / 60);
    const secs = Math.floor(timer % 60);
    this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.hudHpFill.style.width = `${Math.max(0, Math.min(100, hp))}%`;
    this.hudShieldFill.style.width = `${Math.max(0, Math.min(100, shield))}%`;
  }
}
