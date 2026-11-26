// Sky Courier — keyboard and mouse input. W/S or Up/Down throttle,
// A/D or Left/Right bank and turn, Up/Down arrows are throttle in this
// game (pitch is on I/K and the mouse wheel is not used); Space or click
// confirms, P pauses, R restarts. Controls answer at every speed.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export class FlightInput {
  constructor(canvas) {
    this.keys = new Set();
    this.actions = 0;
    this.canvas = canvas;
    this.bindKeyboard();
    this.bindMouse();
  }

  bindKeyboard() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'Space' || event.code === 'Enter') this.actions |= ACTION_CONFIRM;
      if (event.code === 'KeyP' || event.code === 'Escape') this.actions |= ACTION_PAUSE;
      if (event.code === 'KeyR') this.actions |= ACTION_RESTART;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  bindMouse() {
    this.canvas.addEventListener('mousedown', () => {
      this.actions |= ACTION_CONFIRM;
    });
  }

  takeActions() {
    const taken = this.actions;
    this.actions = 0;
    return taken;
  }

  /** -1, 0 or 1: throttle down, hold, up. */
  throttleInput() {
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) return 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) return -1;
    return 0;
  }

  /** -1 (left) to 1 (right): how far the control surfaces are deflected. */
  getControlSurfaceDeflection() {
    let bank = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) bank -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) bank += 1;
    return bank;
  }

  /** -1 (descend) to 1 (climb): pitch on I/K. */
  pitchInput() {
    if (this.keys.has('KeyI')) return 1;
    if (this.keys.has('KeyK')) return -1;
    return 0;
  }
}
