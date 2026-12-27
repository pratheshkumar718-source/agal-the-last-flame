import { isTouchDevice } from '../utils/Helpers.js';

export class PerformanceManager {
  constructor(quality = 'high') {
    this.quality = ['low', 'medium', 'high'].includes(quality) ? quality : 'high';
    this.fps = 60;
    this._frames = 0;
    this._accum = 0;
  }

  setQuality(quality) {
    this.quality = ['low', 'medium', 'high'].includes(quality) ? quality : 'high';
  }

  getPixelRatio() {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (this.quality === 'low') return Math.min(1.0, dpr);
    if (this.quality === 'medium') return Math.min(1.4, dpr);
    return isTouchDevice() ? Math.min(1.75, dpr) : Math.min(2.0, dpr);
  }

  getShadowMapEnabled() {
    return this.quality !== 'low';
  }

  getShadowMapSize() {
    if (this.quality === 'low') return 512;
    if (this.quality === 'medium') return 1024;
    return isTouchDevice() ? 1024 : 2048;
  }

  getParticleMultiplier() {
    if (this.quality === 'low') return 0.35;
    if (this.quality === 'medium') return 0.7;
    return 1.0;
  }

  getLampLightStep() {
    if (this.quality === 'low') return Infinity; // rely on lantern + ground light pools on low-end mobile
    if (this.quality === 'medium') return 2; // every 2nd lamp uses a dynamic PointLight
    return 1; // all lamps
  }

  update(dt) {
    this._frames++;
    this._accum += dt;
    if (this._accum >= 1.0) {
      this.fps = Math.round(this._frames / this._accum);
      this._frames = 0;
      this._accum = 0;
    }
  }
}
