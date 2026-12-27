import * as THREE from 'three';

/**
 * Controls progressive town illumination and per-town climate lighting
 * (Emberfield golden dusk, Frostvale ice-blue moonlight, Mistwood emerald fog).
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
    this.fogDensityDark = 0.024;
    this.fogDensityWarm = 0.011;
    this._tmpColor = new THREE.Color();
    this.progress = 0;
  }

  setTownTheme(townDef) {
    this.skyDark.setHex(townDef.skyDark);
    this.skyWarm.setHex(townDef.skyWarm);
    this.hemiSkyDark.setHex(townDef.hemiDark);
    this.hemiSkyWarm.setHex(townDef.hemiWarm);
    this.fogDensityDark = townDef.fogDensityDark;
    this.fogDensityWarm = townDef.fogDensityWarm;
    this.setProgress(0, false);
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

    this.hemiLight.intensity = celebratory ? 1.52 : 0.56 + p * 0.72;
    this.hemiLight.color.copy(this.hemiSkyDark).lerp(this.hemiSkyWarm, p * 0.85);
    this.moonLight.intensity = celebratory ? 1.65 : 0.82 + p * 0.62;
    this.moonLight.color.copy(this.hemiSkyDark).lerp(new THREE.Color(0xffd9a2), 0.25 + p * 0.65);

    this._tmpColor.copy(this.skyDark).lerp(this.skyWarm, p * 0.88);
    this.scene.background.copy(this._tmpColor);
    this.scene.fog.color.copy(this._tmpColor);
    this.scene.fog.density = this.fogDensityDark + (this.fogDensityWarm - this.fogDensityDark) * p;
  }

  updateFollow(playerPos) {
    this.moonLight.position.set(playerPos.x + 18, playerPos.y + 28, playerPos.z + 16);
    this.moonLight.target.position.copy(playerPos);
  }
}
