export class InputManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.keys = new Set();
    this.mobileVector = { x: 0, z: 0 };
    this.mobileProtect = false;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      const wasDown = this.keys.has(code);
      this.keys.add(code);

      if (!wasDown) {
        if (code === 'KeyE') this.eventBus.emit('input:interact');
        if (code === 'KeyM') this.eventBus.emit('input:map');
        if (code === 'Escape') this.eventBus.emit('input:pause');
        if (code === 'Enter') this.eventBus.emit('input:advanceDialogue');
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.mobileVector = { x: 0, z: 0 };
      this.mobileProtect = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  getMoveVector() {
    let x = this.mobileVector.x;
    let z = this.mobileVector.z;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;

    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z, magnitude: Math.min(1, len) };
  }

  isProtecting() {
    return this.keys.has('Space') || this.mobileProtect;
  }

  isSprinting() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  setMobileVector(x, z) {
    this.mobileVector.x = x;
    this.mobileVector.z = z;
  }

  setMobileProtect(active) {
    this.mobileProtect = active;
  }

  triggerInteract() {
    this.eventBus.emit('input:interact');
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
