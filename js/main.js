import { AudioManager } from './audio.js';
import { Renderer } from './renderer.js';
import { UIController } from './ui.js';
import { InputHandler } from './input.js';
import { GameEngine } from './engine.js';

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const audio = new AudioManager();
const ui = new UIController();
const engine = new GameEngine({ renderer, audio, ui });

ui.bindHandlers({
  onPlay: () => engine.startLevel(1),
  onSelectLevel: (id) => engine.startLevel(id),
  onTogglePause: () => engine.togglePause(),
  onRestart: () => engine.startLevel(engine.level.id),
  onMenu: () => engine.returnToMenu(),
  onNext: () => engine.startLevel(engine.level.id + 1),
  onVolumeChange: (val) => audio.setVolume(val),
  onMuteChange: (muted) => audio.setMuted(muted),
});

new InputHandler({
  canvas,
  getLaneAtY: (y) => renderer.getLaneAtY(y),
  onLanePress: (lane) => engine.handleLanePress(lane),
  onShieldPress: () => engine.handleShieldPress(),
  onPauseToggle: () => engine.togglePause(),
});

engine.start();
