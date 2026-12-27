export class PerformanceManager {
  constructor(quality = 'high') {
    this.quality = quality;
    this.fps = 60;
    this._frames = 0;
    this._accum = 0;
  }

  setQuality(quality) {
    this.quality = ['low', 'medium', 'high'].includes(quality) ? quality : 'high';
  }

  getPixelRatio() {
    const dpr = window.devicePixelRatio || 1;
    if (this.quality === 'low') return Math.min(1, dpr);
    if (this.quality === 'medium') return Math.min(1.5, dpr);
    return Math.min(2, dpr);
  }

  getShadowMapEnabled() {
    return this.quality !== 'low';
  }

  getShadowMapSize() {
    return this.quality === 'high' ? 2048 : 1024;
  }

  getParticleMultiplier() {
    if (this.quality === 'low') return 0.35;
    if (this.quality === 'medium') return 0.7;
    return 1.0;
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
