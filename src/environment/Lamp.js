import * as THREE from 'three';

const SHARED_CLAY_MAT = new THREE.MeshStandardMaterial({ color: 0xb45c39, roughness: 0.8 });
const SHARED_STONE_MAT = new THREE.MeshStandardMaterial({ color: 0x5c586d, roughness: 0.9 });
const SHARED_WICK_MAT = new THREE.MeshStandardMaterial({ color: 0x261d19, roughness: 0.95 });

// Shared reusable lamp geometries
const GEO_PEDESTAL = new THREE.CylinderGeometry(0.32, 0.42, 0.62, 8);
const GEO_RING = new THREE.TorusGeometry(0.36, 0.04, 6, 16);
const GEO_BOWL = new THREE.CylinderGeometry(0.24, 0.14, 0.14, 12);
const GEO_SPOUT = new THREE.ConeGeometry(0.08, 0.14, 6);
const GEO_WICK = new THREE.CylinderGeometry(0.02, 0.025, 0.09, 6);
const GEO_FLAME = new THREE.ConeGeometry(0.085, 0.28, 8);
const GEO_POOL = new THREE.CircleGeometry(3.6, 24);
const GEO_UNLIT_RING = new THREE.RingGeometry(0.48, 0.56, 24);

/**
 * Interactive clay oil lamp on a stone pedestal with gradual ignition ramp,
 * flickering golden glow, reusable geometry, and pooled spark burst.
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
    this.ignitionProgress = 0; // 0 -> 1 smooth fade-in upon ignition
    this.time = Math.random() * 10;

    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    this.group.visible = this.revealed;

    const pedestal = new THREE.Mesh(GEO_PEDESTAL, SHARED_STONE_MAT);
    pedestal.position.y = 0.31;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    this.group.add(pedestal);

    if (symbolColor) {
      const ring = new THREE.Mesh(
        GEO_RING,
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

    const bowl = new THREE.Mesh(GEO_BOWL, SHARED_CLAY_MAT);
    bowl.position.y = 0.69;
    bowl.castShadow = true;
    this.group.add(bowl);

    const spout = new THREE.Mesh(GEO_SPOUT, SHARED_CLAY_MAT);
    spout.rotation.x = Math.PI / 2;
    spout.position.set(0, 0.72, 0.22);
    this.group.add(spout);

    const wick = new THREE.Mesh(GEO_WICK, SHARED_WICK_MAT);
    wick.position.set(0, 0.77, 0.12);
    this.group.add(wick);

    this.flameMat = new THREE.MeshStandardMaterial({
      color: 0xffaa24,
      emissive: 0xff7b00,
      emissiveIntensity: 0,
      roughness: 0.15
    });
    this.flameMesh = new THREE.Mesh(GEO_FLAME, this.flameMat);
    this.flameMesh.position.set(0, 0.90, 0.12);
    this.flameMesh.visible = false;
    this.group.add(this.flameMesh);

    this.groundPool = new THREE.Mesh(
      GEO_POOL,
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

    this.unlitRing = new THREE.Mesh(
      GEO_UNLIT_RING,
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

    // Lightweight rising ignition spark pool (activated briefly on ignition)
    this._burstLife = 0;
    this._burstPoints = this._createBurstPoints();
    this.group.add(this._burstPoints.points);

    this.light = usePointLight ? new THREE.PointLight(0xffa73b, 0, 12.5, 1.55) : null;
    this.lightAllowed = true;
    if (this.light) {
      this.light.position.set(0, 1.25, 0);
      this.group.add(this.light);
    }
  }

  _createBurstPoints() {
    const count = 14;
    const positions = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      vel.push({
        x: Math.cos(angle) * (0.35 + Math.random() * 0.45),
        y: 0.9 + Math.random() * 0.9,
        z: Math.sin(angle) * (0.35 + Math.random() * 0.45)
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffd268,
      size: 0.11,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const points = new THREE.Points(geo, mat);
    points.visible = false;
    return { points, count, positions, vel };
  }

  setLightAllowed(allowed) {
    this.lightAllowed = allowed;
    if (!this.light) return;
    this.light.intensity = allowed && this.lit ? 4.2 * this.ignitionProgress : 0;
  }

  reveal() {
    this.revealed = true;
    this.group.visible = true;
  }

  ignite(immediate = false) {
    if (this.lit) return false;
    this.lit = true;
    this.revealed = true;
    this.group.visible = true;
    this.flameMesh.visible = true;
    this.unlitRing.visible = false;

    if (immediate) {
      this.ignitionProgress = 1;
      this.flameMat.emissiveIntensity = 2.6;
      this.groundPool.material.opacity = 0.24;
      if (this.light) this.light.intensity = this.lightAllowed ? 4.2 : 0;
    } else {
      // Gradual ignition ramp + golden spark burst
      this.ignitionProgress = 0.08;
      this._burstLife = 1.0;
      const bp = this._burstPoints;
      bp.points.visible = true;
      bp.points.material.opacity = 0.95;
      for (let i = 0; i < bp.count; i++) {
        bp.positions[i * 3] = (Math.random() - 0.5) * 0.12;
        bp.positions[i * 3 + 1] = 0.85;
        bp.positions[i * 3 + 2] = 0.12 + (Math.random() - 0.5) * 0.12;
      }
      bp.points.geometry.attributes.position.needsUpdate = true;
    }
    return true;
  }

  extinguish() {
    this.lit = false;
    this.ignitionProgress = 0;
    this._burstLife = 0;
    this.flameMesh.visible = false;
    this._burstPoints.points.visible = false;
    this.unlitRing.visible = true;
    this.groundPool.material.opacity = 0;
    if (this.light) this.light.intensity = 0;
  }

  update(dt, windIntensity = 0) {
    this.time += dt;
    if (!this.revealed) return;

    if (this.lit) {
      if (this.ignitionProgress < 1) {
        this.ignitionProgress = Math.min(1, this.ignitionProgress + dt * 1.55);
      }
      const ease = this.ignitionProgress * (2 - this.ignitionProgress);
      const flicker = Math.sin(this.time * 11) * 0.14 + Math.cos(this.time * 17) * 0.08;
      const s = (0.35 + 0.65 * ease) * (1 + flicker * (0.6 + windIntensity * 0.8));

      this.flameMesh.scale.set(0.5 + 0.45 * ease, Math.max(0.25, s), 0.5 + 0.45 * ease);
      this.flameMat.emissiveIntensity = 2.6 * ease;
      this.groundPool.material.opacity = (0.21 + flicker * 0.04) * ease;
      if (this.light) {
        this.light.intensity = this.lightAllowed ? (4.0 + flicker * 0.9) * ease : 0;
      }

      if (this._burstLife > 0) {
        this._burstLife = Math.max(0, this._burstLife - dt * 1.35);
        const bp = this._burstPoints;
        const pos = bp.points.geometry.attributes.position;
        for (let i = 0; i < bp.count; i++) {
          bp.positions[i * 3] += bp.vel[i].x * dt;
          bp.positions[i * 3 + 1] += bp.vel[i].y * dt;
          bp.positions[i * 3 + 2] += bp.vel[i].z * dt;
        }
        pos.needsUpdate = true;
        bp.points.material.opacity = this._burstLife;
        if (this._burstLife <= 0) bp.points.visible = false;
      }
    } else {
      this.unlitRing.material.opacity = 0.18 + Math.sin(this.time * 2.5) * 0.1;
    }
  }
}
