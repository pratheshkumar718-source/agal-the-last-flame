import * as THREE from 'three';

/**
 * Controls progressive village illumination: as Arivan ignites lamps and clears stages,
 * the deep midnight sky & fog warm noticeably from stark indigo toward festive golden dusk.
 */
export class LightingSystem {
  constructor(scene, performanceManager) {
    this.scene = scene;
    this.perf = performanceManager;

    this.hemiLight = new THREE.HemisphereLight(0x4b5d9a, 0x161426, 0.55);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight(0x88a4e6, 0.85);
    this.moonLight.position.set(18, 28, 16);
    this.moonLight.castShadow = this.perf.getShadowMapEnabled();
    const s = this.perf.getShadowMapSize();
    this.moonLight.shadow.mapSize.set(s, s);
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 90;
    const d = 26;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0005;
    this.scene.add(this.moonLight);
    this.scene.add(this.moonLight.target);

    this.skyDark = new THREE.Color(0x090c1d);
    this.skyWarm = new THREE.Color(0x231a2c);
    this.hemiSkyDark = new THREE.Color(0x465896);
    this.hemiSkyWarm = new THREE.Color(0xffbd6b);
    this.progress = 0;
  }

  applyQuality() {
    this.moonLight.castShadow = this.perf.getShadowMapEnabled();
    const s = this.perf.getShadowMapSize();
    if (this.moonLight.shadow.mapSize.width !== s) {
      this.moonLight.shadow.mapSize.set(s, s);
      if (this.moonLight.shadow.map) {
        this.moonLight.shadow.map.dispose();
        this.moonLight.shadow.map = null;
      }
    }
  }

  setProgress(ratio, celebratory = false) {
    this.progress = Math.max(0, Math.min(1, ratio));
    const p = celebratory ? 1.0 : this.progress;

    this.hemiLight.intensity = 0.52 + p * 0.72;
    this.hemiLight.color.copy(this.hemiSkyDark).lerp(this.hemiSkyWarm, p * 0.78);
    this.moonLight.intensity = 0.8 + p * 0.6;
    this.moonLight.color.setHex(0x88a4e6).lerp(new THREE.Color(0xffd7a1), p * 0.7);

    const bg = this.skyDark.clone().lerp(this.skyWarm, p * 0.85);
    this.scene.background.copy(bg);
    this.scene.fog.color.copy(bg);
    this.scene.fog.density = 0.024 - p * 0.011;
  }

  updateFollow(playerPos) {
    this.moonLight.position.set(playerPos.x + 18, playerPos.y + 28, playerPos.z + 16);
    this.moonLight.target.position.copy(playerPos);
  }
}
