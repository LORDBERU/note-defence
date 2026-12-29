export class InputHandler {
  constructor({ canvas, getLaneAtY, onLanePress, onShieldPress, onPauseToggle }) {
    this.canvas = canvas;
    this.getLaneAtY = getLaneAtY;
    this.onLanePress = onLanePress;
    this.onShieldPress = onShieldPress;
    this.onPauseToggle = onPauseToggle;

    this.keyMap = {
      '1': 0,
      '2': 1,
      '3': 2,
      '4': 3,
      a: 0,
      s: 1,
      d: 2,
      f: 3,
      ArrowLeft: 0,
      ArrowUp: 1,
      ArrowDown: 2,
      ArrowRight: 3,
    };

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handlePointerDown = this._handlePointerDown.bind(this);
    window.addEventListener('keydown', this._handleKeyDown);
    if (this.canvas) {
      this.canvas.style.touchAction = 'none';
      this.canvas.addEventListener('pointerdown', this._handlePointerDown);
    }
  }

  _handlePointerDown(e) {
    if (!this.canvas || !this.getLaneAtY) return;
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const scaleY = this.canvas.height / rect.height;
    const canvasY = (e.clientY - rect.top) * scaleY;
    const lane = this.getLaneAtY(canvasY);
    if (lane >= 0) {
      this.onLanePress?.(lane);
    }
  }

  _handleKeyDown(e) {
    if (e.repeat) return;

    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      this.onPauseToggle?.();
      return;
    }

    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      this.onShieldPress?.();
      return;
    }

    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key in this.keyMap) {
      e.preventDefault();
      this.onLanePress?.(this.keyMap[key]);
    }
  }

  destroy() {
    window.removeEventListener('keydown', this._handleKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._handlePointerDown);
    }
  }
}
