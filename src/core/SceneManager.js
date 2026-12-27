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

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.applyQuality();

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  applyQuality() {
    this.renderer.setPixelRatio(this.perf.getPixelRatio());
    this.renderer.shadowMap.enabled = this.perf.getShadowMapEnabled();
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    // Slightly widen FOV on narrow portrait viewports so top-down framing remains clear
    this.camera.fov = w < 640 ? 54 : 44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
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

    const desiredPos = new THREE.Vector3(
      targetPos.x + this.cameraOffset.x,
      targetPos.y + this.cameraOffset.y,
      targetPos.z + this.cameraOffset.z
    );
    const desiredLook = new THREE.Vector3(
      targetPos.x + this.cameraLookAhead.x,
      targetPos.y + this.cameraLookAhead.y,
      targetPos.z + this.cameraLookAhead.z
    );

    const smooth = immediate ? 1 : 1 - Math.exp(-7.5 * sensitivity * dt);
    this.camera.position.lerp(desiredPos, smooth);
    this.cameraTarget.lerp(desiredLook, smooth);
    this.camera.lookAt(this.cameraTarget);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
