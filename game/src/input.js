export class InputController {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.driftJustPressed = false;
    this.itemJustPressed = false;
    this.pauseJustPressed = false;
    this.restartJustPressed = false;
    this.muteJustPressed = false;
    this.mouseSteerEnabled = false;
    this.mouseDown = false;
    this.mouseNormX = 0;
    this.clickHandlers = [];
    this.bind();
  }

  onClick(handler) {
    this.clickHandlers.push(handler);
  }

  bind() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.driftJustPressed = true;
        if (e.code === 'KeyE' || e.code === 'Enter') this.itemJustPressed = true;
        if (e.code === 'KeyP' || e.code === 'Escape') this.pauseJustPressed = true;
        if (e.code === 'KeyR') this.restartJustPressed = true;
        if (e.code === 'KeyM') this.muteJustPressed = true;
        if (e.code === 'KeyT') this.autoPilotJustPressed = true;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width > 0) {
        this.mouseNormX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const nx = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0;
      const ny = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0;
      let consumed = false;
      for (const h of this.clickHandlers) {
        if (h(nx, ny, e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height)) {
          consumed = true;
          break;
        }
      }
      if (!consumed) {
        this.mouseDown = true;
        this.itemJustPressed = true;
      }
    });

    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
  }

  sampleRaceInput() {
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const driftHeld = this.keys.has('Space') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (steer === 0 && this.mouseSteerEnabled && Math.abs(this.mouseNormX) > 0.08) {
      steer = this.mouseNormX;
    }

    const out = {
      throttle: up || this.mouseSteerEnabled ? 1 : 0,
      brake: down ? 1 : 0,
      steer,
      driftHeld,
      driftPressed: this.driftJustPressed,
      useItem: this.itemJustPressed,
      pausePressed: this.pauseJustPressed,
      restartPressed: this.restartJustPressed,
      mutePressed: this.muteJustPressed,
      autoPilotPressed: this.autoPilotJustPressed,
    };
    this.driftJustPressed = false;
    this.itemJustPressed = false;
    this.pauseJustPressed = false;
    this.restartJustPressed = false;
    this.muteJustPressed = false;
    this.autoPilotJustPressed = false;
    return out;
  }
}
