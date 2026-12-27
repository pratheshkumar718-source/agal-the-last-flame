import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PlayerAnimation } from './PlayerAnimation.js';
import { getCharacterDef, getCosmeticDef } from './CharacterRegistry.js';

/**
 * Unified playable character loader supporting Arivan, Ilaveni, Kavin, and Maravan GLBs,
 * cosmetic lantern/aura finishes, skeletal AnimationMixer playback, and procedural fallback.
 */
export class Arivan {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'PlayerCharacterRoot';
    this.modelRoot = null;
    this.animator = null;
    this.lanternAnchor = null;
    this.usingFallback = false;
    this.loadError = null;
    this.currentCharacterId = 'arivan';
    this.currentCosmeticId = 'classic';

    this.lanternLight = new THREE.PointLight(0xffa938, 5.8, 16.5, 1.5);
    this.lanternLight.castShadow = false;
    this.lanternHalo = this._createLanternHalo();
    this.protectDome = this._createProtectDome();
    this.group.add(this.protectDome);

    this._flameTime = 0;
    this._anchorPos = new THREE.Vector3();
    this._sparkData = this._createSparkPool();
    this.group.add(this._sparkData.points);
    this._loader = new GLTFLoader();
    this._cache = new Map();
  }

  _clearCurrentModel() {
    if (this.lanternAnchor && this.lanternAnchor.parent) {
      this.lanternAnchor.remove(this.lanternLight);
      this.lanternAnchor.remove(this.lanternHalo);
      this.lanternAnchor.parent.remove(this.lanternAnchor);
    }
    this.lanternAnchor = null;
    if (this.modelRoot) {
      this.group.remove(this.modelRoot);
      this.modelRoot = null;
    }
  }

  async load(characterIdOrUrl = 'arivan', cosmeticId = 'classic') {
    const isUrl = typeof characterIdOrUrl === 'string' && characterIdOrUrl.endsWith('.glb');
    const charDef = isUrl ? getCharacterDef('arivan') : getCharacterDef(characterIdOrUrl);
    const modelUrl = isUrl ? characterIdOrUrl : charDef.modelUrl;

    this.currentCharacterId = charDef.id;
    this._clearCurrentModel();

    try {
      const gltf = await this._loader.loadAsync(modelUrl);
      this.modelRoot = gltf.scene;
      this.modelRoot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.frustumCulled = false;
        }
      });

      this.group.add(this.modelRoot);

      const lanternBone = this.modelRoot.getObjectByName('LanternMount');
      if (lanternBone) {
        this.lanternAnchor = new THREE.Object3D();
        this.lanternAnchor.position.set(0, -0.07, 0);
        lanternBone.add(this.lanternAnchor);
        this.lanternAnchor.add(this.lanternLight);
        this.lanternAnchor.add(this.lanternHalo);
      } else {
        this.lanternLight.position.set(-0.24, 0.88, 0.25);
        this.lanternHalo.position.copy(this.lanternLight.position);
        this.group.add(this.lanternLight);
        this.group.add(this.lanternHalo);
      }

      this.animator = new PlayerAnimation(this.modelRoot, gltf.animations || [], false);
      this.usingFallback = false;
      this.loadError = null;
      this.applyCosmetic(cosmeticId);
    } catch (err) {
      console.error(`[CharacterLoader] Failed to load ${modelUrl}, using stylized fallback:`, err);
      this.loadError = err;
      this._buildFallbackCharacter(charDef);
      this.applyCosmetic(cosmeticId);
    }
  }

  setLanternVisible(visible) {
    this.lanternLight.visible = visible;
    this.lanternHalo.visible = visible;
    this._sparkData.points.visible = visible;
    if (this.modelRoot) {
      this.modelRoot.traverse((child) => {
        if (child.isMesh && child.name.startsWith('Lantern')) {
          child.visible = visible;
        }
      });
    }
  }

  applyCosmetic(cosmeticId = 'classic') {
    const cos = getCosmeticDef(cosmeticId);
    this.currentCosmeticId = cos.id;
    this.lanternLight.color.setHex(cos.lightHex);
    this._sparkData.points.material.color.setHex(cos.flameHex);
    this.protectDome.material.color.setHex(cos.lightHex);

    if (this.modelRoot) {
      this.modelRoot.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        if (child.name === 'LanternFlameOuter') {
          child.material.color.setHex(cos.flameHex);
          child.material.emissive.setHex(cos.flameHex);
        } else if (child.name === 'LanternBrass' && cos.brassHex !== null) {
          child.material.color.setHex(cos.brassHex);
        }
      });
    }
  }

  _buildFallbackCharacter(charDef) {
    this.usingFallback = true;
    const bodyGroup = new THREE.Group();
    const torso = new THREE.Group();
    torso.position.y = 0.92;
    bodyGroup.add(torso);

    const primaryHex = charDef?.palette?.[0] || '#1d2b6b';
    const matSkin = new THREE.MeshStandardMaterial({ color: 0x8e5638, roughness: 0.68 });
    const matHair = new THREE.MeshStandardMaterial({ color: 0x17131c, roughness: 0.86 });
    const matLower = new THREE.MeshStandardMaterial({ color: 0xf0e8d6, roughness: 0.85 });
    const matAccent = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.82 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xd19a38, roughness: 0.35, metalness: 0.78 });
    const matFlame = new THREE.MeshStandardMaterial({
      color: 0xffb32c,
      emissive: 0xff8000,
      emissiveIntensity: 2.5
    });

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.44, 12), matSkin);
    chest.position.y = 0.26;
    chest.castShadow = true;
    torso.add(chest);

    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.28), matAccent);
    sash.position.set(0.03, 0.27, 0);
    sash.rotation.z = -0.52;
    torso.add(sash);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), matSkin);
    head.position.set(0, 0.66, 0);
    head.castShadow = true;
    torso.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10), matHair);
    hair.position.set(0, 0.70, -0.02);
    torso.add(hair);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.21, 0.68, 14), matLower);
    lower.position.y = 0.60;
    lower.castShadow = true;
    bodyGroup.add(lower);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(0.10, 0.55, 0);
    const lShin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.52, 8), matSkin);
    lShin.position.y = -0.26;
    leftLeg.add(lShin);
    bodyGroup.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(-0.10, 0.55, 0);
    const rShin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.52, 8), matSkin);
    rShin.position.y = -0.26;
    rightLeg.add(rShin);
    bodyGroup.add(rightLeg);

    const leftArm = new THREE.Group();
    leftArm.position.set(0.21, 0.44, 0);
    const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.46, 8), matSkin);
    lArmMesh.position.y = -0.22;
    leftArm.add(lArmMesh);
    torso.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(-0.21, 0.44, 0);
    const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.46, 8), matSkin);
    rArmMesh.position.y = -0.22;
    rightArm.add(rArmMesh);

    const lantern = new THREE.Group();
    lantern.position.set(0, -0.48, 0.10);
    lantern.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.16, 8), matBrass));
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), matFlame);
    lantern.add(flame);
    lantern.add(this.lanternLight);
    lantern.add(this.lanternHalo);
    rightArm.add(lantern);
    torso.add(rightArm);

    this.modelRoot = bodyGroup;
    this.group.add(bodyGroup);
    this.animator = new PlayerAnimation(bodyGroup, [], true, {
      bodyGroup,
      torso,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm
    });
  }

  _createLanternHalo() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 240, 175, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 172, 48, 0.55)');
    grad.addColorStop(1, 'rgba(255, 120, 10, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.65, 0.65, 0.65);
    return sprite;
  }

  _createProtectDome() {
    const ringGeo = new THREE.RingGeometry(0.46, 0.56, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffcf6b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.position.y = 0.06;
    return mesh;
  }

  _createSparkPool() {
    const count = 18;
    const positions = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const vel = [];
    for (let i = 0; i < count; i++) {
      life[i] = Math.random();
      vel.push({ x: (Math.random() - 0.5) * 0.4, y: 0.4 + Math.random() * 0.6, z: (Math.random() - 0.5) * 0.4 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffbf47,
      size: 0.08,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    return { points: new THREE.Points(geo, mat), count, positions, life, vel };
  }

  updateVisuals(dt, flameStability, isProtecting, windVector, moveSpeedRatio) {
    this._flameTime += dt;
    if (this.animator) {
      this.animator.update(dt, moveSpeedRatio);
    }

    const ratio = Math.max(0.05, flameStability / 100);
    const instability = 1 - ratio;
    const flicker =
      Math.sin(this._flameTime * (10 + instability * 22)) * (0.25 + instability * 0.65) +
      Math.cos(this._flameTime * 19.3) * (0.12 + instability * 0.35);

    this.lanternLight.intensity = Math.max(0.6, (2.2 + ratio * 4.8) + flicker);
    this.lanternLight.distance = 8.5 + ratio * 9.5;
    const haloScale = 0.38 + ratio * 0.42 + flicker * 0.05;
    this.lanternHalo.scale.set(haloScale, haloScale, haloScale);
    this.lanternHalo.material.opacity = 0.45 + ratio * 0.45;

    const targetProtectOpacity = isProtecting ? 0.65 + Math.sin(this._flameTime * 6) * 0.15 : 0;
    this.protectDome.material.opacity = THREE.MathUtils.lerp(
      this.protectDome.material.opacity,
      targetProtectOpacity,
      0.18
    );
    this.protectDome.rotation.y += dt * 1.4;

    const anchorPos = this._anchorPos.set(0, 0.85, 0.25);
    if (this.lanternAnchor) {
      this.lanternAnchor.getWorldPosition(anchorPos);
      this.group.worldToLocal(anchorPos);
    }

    const sp = this._sparkData;
    const posAttr = sp.points.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      sp.life[i] += dt * (1.1 + instability * 1.4);
      if (sp.life[i] >= 1) {
        sp.life[i] = 0;
        sp.positions[i * 3] = anchorPos.x + (Math.random() - 0.5) * 0.08;
        sp.positions[i * 3 + 1] = anchorPos.y;
        sp.positions[i * 3 + 2] = anchorPos.z + (Math.random() - 0.5) * 0.08;
        sp.vel[i].x = (Math.random() - 0.5) * (0.25 + instability * 0.8) + windVector.x * 0.45;
        sp.vel[i].y = 0.45 + Math.random() * 0.55;
        sp.vel[i].z = (Math.random() - 0.5) * (0.25 + instability * 0.8) + windVector.z * 0.45;
      } else {
        sp.positions[i * 3] += sp.vel[i].x * dt;
        sp.positions[i * 3 + 1] += sp.vel[i].y * dt;
        sp.positions[i * 3 + 2] += sp.vel[i].z * dt;
      }
    }
    posAttr.needsUpdate = true;
  }
}
