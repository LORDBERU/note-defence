export class InputHandler {
  constructor({ onLanePress, onPauseToggle }) {
    this.onLanePress = onLanePress;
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
    window.addEventListener('keydown', this._handleKeyDown);
  }

  _handleKeyDown(e) {
    if (e.repeat) return;

    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      this.onPauseToggle?.();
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
  }
}
