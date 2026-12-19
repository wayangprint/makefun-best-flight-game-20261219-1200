// Aurora Post — keyboard + mouse flight controls.
// Arrows/WASD pitch & roll, Shift/Ctrl (or R/F) throttle, Space/click flare.
// Moving the mouse also steers: the plane banks and climbs toward the cursor.

export class FlightInput {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0.5, y: 0.5, active: false, down: false };
    this.pressed = new Set();
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) / r.width;
      this.mouse.y = (e.clientY - r.top) / r.height;
      this.mouse.active = true;
    });
    canvas.addEventListener('mousedown', () => { this.mouse.down = true; this.pressed.add('Mouse'); });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  wasPressed(code) { return this.pressed.has(code); }
  endFrame() { this.pressed.clear(); }

  flight() {
    const k = this.keys;
    let pitch = (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0) - (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0);
    let roll = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
    if (this.mouse.active && pitch === 0 && roll === 0) {
      roll = Math.max(-1, Math.min(1, (this.mouse.x - 0.5) * 2.6));
      pitch = Math.max(-1, Math.min(1, (0.5 - this.mouse.y) * 2.6));
      if (Math.abs(roll) < 0.08) roll = 0;
      if (Math.abs(pitch) < 0.08) pitch = 0;
    }
    const throttleDelta = (k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyR') ? 0.55 : 0)
      - (k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyF') ? 0.55 : 0);
    return { pitch, roll, throttleDelta, fire: k.has('Space') || this.mouse.down };
  }
}
