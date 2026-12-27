import * as THREE from 'three';

export class SceneManager {
  constructor(canvas, performanceManager) {
    this.canvas = canvas;
    this.perf = performanceManager;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090c1d);
    this.scene.fog = new THREE.FogExp2(0x0b0f24, 0.022);

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.2, 260);
    this.cameraOffset = new THREE.Vector3(0, 14.5, 13.5);
    this.cameraLookAhead = new THREE.Vector3(0, 0.9, -1.2);
    this.cameraTarget = new THREE.Vector3(0, 0, 36);
    this.cinematicOverride = null;

    // Pre-allocated vectors to avoid per-frame GC allocations
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
    this._orientationTimer = null;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: this.perf.quality !== 'low',
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.applyQuality();

    this._onResize = () => this.resize();
    this._onOrientationChange = () => {
      this.resize();
      if (this._orientationTimer) clearTimeout(this._orientationTimer);
      this._orientationTimer = setTimeout(() => this.resize(), 180);
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onOrientationChange);
    this.resize();
  }

  applyQuality() {
    this.renderer.setPixelRatio(this.perf.getPixelRatio());
    this.renderer.shadowMap.enabled = this.perf.getShadowMapEnabled();
    this.renderer.shadowMap.type =
      this.perf.quality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  }

  resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;

    if (aspect < 1) {
      // Portrait mobile: pull back slightly so surrounding lamps/obstacles stay clear of bottom controls
      this.camera.fov = 52;
      this.cameraOffset.set(0, 14.8, 15.6);
      this.cameraLookAhead.set(0, 1.1, -2.2);
    } else if (h <= 500) {
      // Compact mobile landscape: keep Arivan well-framed between top HUD and thumb controls
      this.camera.fov = 46;
      this.cameraOffset.set(0, 12.6, 13.5);
      this.cameraLookAhead.set(0, 1.1, -2.4);
    } else {
      // Desktop / tablet landscape: slightly angled forward to reveal the Great Sacred Agal & Wind Monster ahead
      this.camera.fov = 45;
      this.cameraOffset.set(0, 11.8, 13.8);
      this.cameraLookAhead.set(0, 1.35, -3.2);
    }

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.renderer.setPixelRatio(this.perf.getPixelRatio());
  }

  setCinematicCamera(pos, lookAt) {
    this.cinematicOverride = { pos: pos.clone(), lookAt: lookAt.clone() };
  }

  clearCinematicCamera() {
    this.cinematicOverride = null;
  }

  updateCamera(targetPos, dt, sensitivity = 1.0, immediate = false) {
    if (this.cinematicOverride) {
      const t = immediate ? 1 : 1 - Math.exp(-3.2 * dt);
      this.camera.position.lerp(this.cinematicOverride.pos, t);
      this.cameraTarget.lerp(this.cinematicOverride.lookAt, t);
      this.camera.lookAt(this.cameraTarget);
      return;
    }

    this._desiredPos.set(
      targetPos.x + this.cameraOffset.x,
      targetPos.y + this.cameraOffset.y,
      targetPos.z + this.cameraOffset.z
    );
    this._desiredLook.set(
      targetPos.x + this.cameraLookAhead.x,
      targetPos.y + this.cameraLookAhead.y,
      targetPos.z + this.cameraLookAhead.z
    );

    const smooth = immediate ? 1 : 1 - Math.exp(-7.5 * sensitivity * dt);
    this.camera.position.lerp(this._desiredPos, smooth);
    this.cameraTarget.lerp(this._desiredLook, smooth);
    this.camera.lookAt(this.cameraTarget);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this._orientationTimer) clearTimeout(this._orientationTimer);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onOrientationChange);
    this.renderer.dispose();
  }
}
