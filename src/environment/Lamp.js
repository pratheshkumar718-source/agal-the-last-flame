import * as THREE from 'three';

const SHARED_CLAY_MAT = new THREE.MeshStandardMaterial({ color: 0xb45c39, roughness: 0.8 });
const SHARED_STONE_MAT = new THREE.MeshStandardMaterial({ color: 0x5c586d, roughness: 0.9 });
const SHARED_WICK_MAT = new THREE.MeshStandardMaterial({ color: 0x261d19, roughness: 0.95 });

/**
 * Interactive traditional terracotta Agal Vilakku lamp mounted on a carved stone pedestal.
 * Supports unlit, hidden/locked, and ignited states with emissive glow, warm light pool,
 * and subtle flame flicker + ignition burst.
 */
export class AgalLamp {
  constructor({
    id,
    levelId,
    x,
    y = 0,
    z,
    puzzleTag = null,
    symbolColor = null,
    hiddenUntilReveal = false,
    usePointLight = true
  }) {
    this.id = id;
    this.levelId = levelId;
    this.x = x;
    this.y = y;
    this.z = z;
    this.puzzleTag = puzzleTag;
    this.symbolColor = symbolColor;
    this.hiddenUntilReveal = hiddenUntilReveal;
    this.revealed = !hiddenUntilReveal;
    this.lit = false;
    this.time = Math.random() * 10;

    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    this.group.visible = this.revealed;

    // Carved stone pedestal
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.62, 8), SHARED_STONE_MAT);
    pedestal.position.y = 0.31;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    this.group.add(pedestal);

    // Optional puzzle symbol stone ring
    if (symbolColor) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.04, 6, 16),
        new THREE.MeshStandardMaterial({
          color: symbolColor,
          emissive: symbolColor,
          emissiveIntensity: 0.45,
          roughness: 0.5
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.63;
      this.group.add(ring);
    }

    // Terracotta Agal bowl
    const agal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.14, 12), SHARED_CLAY_MAT);
    agal.position.y = 0.69;
    agal.castShadow = true;
    this.group.add(agal);

    // Spout lip
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 6), SHARED_CLAY_MAT);
    spout.rotation.x = Math.PI / 2;
    spout.position.set(0, 0.72, 0.22);
    this.group.add(spout);

    // Wick
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.09, 6), SHARED_WICK_MAT);
    wick.position.set(0, 0.77, 0.12);
    this.group.add(wick);

    // Flame mesh (hidden until lit)
    this.flameMat = new THREE.MeshStandardMaterial({
      color: 0xffaa24,
      emissive: 0xff7b00,
      emissiveIntensity: 2.6,
      roughness: 0.15
    });
    this.flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 8), this.flameMat);
    this.flameMesh.position.set(0, 0.90, 0.12);
    this.flameMesh.visible = false;
    this.group.add(this.flameMesh);

    // Ground warm light pool (zero-cost baked-looking illumination on every lamp!)
    this.groundPool = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.groundPool.rotation.x = -Math.PI / 2;
    this.groundPool.position.y = 0.03;
    this.group.add(this.groundPool);

    // Unlit guide ring so unlit lamps remain discoverable in the dark
    this.unlitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.56, 24),
      new THREE.MeshBasicMaterial({
        color: 0x8ea6ff,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.unlitRing.rotation.x = -Math.PI / 2;
    this.unlitRing.position.y = 0.04;
    this.group.add(this.unlitRing);

    // Selective real-time PointLight (toggled dynamically by quality preset)
    this.light = usePointLight ? new THREE.PointLight(0xffa73b, 0, 12, 1.6) : null;
    this.lightAllowed = true;
    if (this.light) {
      this.light.position.set(0, 1.25, 0);
      this.group.add(this.light);
    }
  }

  setLightAllowed(allowed) {
    this.lightAllowed = allowed;
    if (!this.light) return;
    this.light.intensity = allowed && this.lit ? 4.2 : 0;
  }

  reveal() {
    this.revealed = true;
    this.group.visible = true;
  }

  ignite() {
    if (this.lit) return false;
    this.lit = true;
    this.revealed = true;
    this.group.visible = true;
    this.flameMesh.visible = true;
    this.unlitRing.visible = false;
    this.groundPool.material.opacity = 0.24;
    if (this.light) this.light.intensity = this.lightAllowed ? 4.2 : 0;
    return true;
  }

  extinguish() {
    this.lit = false;
    this.flameMesh.visible = false;
    this.unlitRing.visible = true;
    this.groundPool.material.opacity = 0;
    if (this.light) this.light.intensity = 0;
  }

  update(dt, windIntensity = 0) {
    this.time += dt;
    if (!this.revealed) return;

    if (this.lit) {
      const flicker = Math.sin(this.time * 11) * 0.14 + Math.cos(this.time * 17) * 0.08;
      const s = 1 + flicker * (0.6 + windIntensity * 0.8);
      this.flameMesh.scale.set(0.95, Math.max(0.65, s), 0.95);
      this.groundPool.material.opacity = 0.21 + flicker * 0.04;
      if (this.light) {
        this.light.intensity = this.lightAllowed ? 3.9 + flicker * 0.9 : 0;
      }
    } else {
      this.unlitRing.material.opacity = 0.18 + Math.sin(this.time * 2.5) * 0.1;
    }
  }
}
