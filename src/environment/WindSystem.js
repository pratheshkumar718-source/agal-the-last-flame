import * as THREE from 'three';

/**
 * Global directional WindController / WindSystem originating from the Wind Monster's
 * northern boss location and streaming continuously southward (+Z) across the entire town.
 * Covers streets, courtyards, and distant southern spawn areas alike, synchronizes gusts with
 * the Wind Monster's mouth blasts, and reverses/scatters when the Great Sacred Agal defeats it.
 */
export class WindSystem {
  constructor(scene, performanceManager) {
    this.scene = scene;
    this.perf = performanceManager;

    // Direction: Math.PI / 2 -> (cos=0, sin=+1) => blowing South (+Z) from monster toward town
    this.baseDirectionAngle = Math.PI * 0.5;
    this.angle = this.baseDirectionAngle;
    this.targetAngle = this.baseDirectionAngle;

    this.intensity = 0.24;
    this.targetIntensity = 0.24;
    this.baseIntensity = 0.24;
    this.gustSurge = 0;
    this.reversed = false;
    this.weatherType = 'wind';
    this.shiftTimer = 5.0;

    this.sourcePos = new THREE.Vector3(0, 7.2, -82);
    this.vector = new THREE.Vector2(Math.cos(this.angle), Math.sin(this.angle));

    this.particles = this._createTownWideParticles();
    this.scene.add(this.particles.points);

    this.leaves = this._createLeafDebrisPool();
    this.scene.add(this.leaves.inst);
  }

  _createTownWideParticles() {
    const maxCount = 320;
    const positions = new Float32Array(maxCount * 3);
    for (let i = 0; i < maxCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 66;
      positions[i * 3 + 1] = 0.35 + Math.random() * 7.8;
      positions[i * 3 + 2] = -84 + Math.random() * 128; // full monster -> town corridor
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xaad8ff,
      size: 0.17,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    return { points: new THREE.Points(geo, mat), maxCount, positions };
  }

  _createLeafDebrisPool() {
    const maxCount = 48;
    const geo = new THREE.PlaneGeometry(0.28, 0.16);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xc29354,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const inst = new THREE.InstancedMesh(geo, mat, maxCount);
    const states = [];
    for (let i = 0; i < maxCount; i++) {
      states.push({
        x: (Math.random() - 0.5) * 52,
        y: 0.4 + Math.random() * 4.2,
        z: -80 + Math.random() * 122,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        spin: 2.5 + Math.random() * 4.5,
        speedMult: 0.8 + Math.random() * 0.45
      });
    }
    return { inst, maxCount, states, dummy: new THREE.Object3D(), mat };
  }

  setSourcePosition(pos) {
    if (pos) this.sourcePos.copy(pos);
  }

  setWeather(type = 'wind', baseIntensity = 0.24) {
    this.weatherType = type;
    this.baseIntensity = baseIntensity;
    this.targetIntensity = baseIntensity;
    this.intensity = baseIntensity;
    this.reversed = false;
    this.gustSurge = 0;
    this.angle = this.baseDirectionAngle;
    this.targetAngle = this.baseDirectionAngle;

    const pMat = this.particles.points.material;
    if (type === 'snow') {
      pMat.color.setHex(0xe8f3ff);
      pMat.size = 0.22;
      this.leaves.mat.color.setHex(0xdcecff);
    } else if (type === 'rain') {
      pMat.color.setHex(0x88e0cf);
      pMat.size = 0.16;
      this.leaves.mat.color.setHex(0x3b8c6b);
    } else {
      pMat.color.setHex(0xb4dcff);
      pMat.size = 0.16;
      this.leaves.mat.color.setHex(0xc99652);
    }
  }

  setBaseIntensity(base) {
    this.baseIntensity = base;
    this.targetIntensity = base;
  }

  triggerGustPulse(surge = 0.42) {
    this.gustSurge = Math.max(this.gustSurge, surge);
    this.targetIntensity = Math.min(1.0, this.baseIntensity + surge);
  }

  triggerReverseScatter() {
    this.reversed = true;
    this.gustSurge = 0.85;
    this.particles.points.material.color.setHex(0xffe188);
    this.leaves.mat.color.setHex(0xffd268);
  }

  update(dt, playerPos) {
    this.shiftTimer -= dt;
    if (this.shiftTimer <= 0) {
      this.shiftTimer = 4.5 + Math.random() * 4.0;
      // Subtle cross-breeze sway around the southward monster-to-town axis (never reverses randomly)
      this.targetAngle = this.baseDirectionAngle + (Math.random() - 0.5) * 0.34;
      const gust = Math.random() * 0.22;
      this.targetIntensity = Math.min(1.0, Math.max(0.08, this.baseIntensity + (Math.random() > 0.35 ? gust : -0.05)));
    }

    if (this.gustSurge > 0) {
      this.gustSurge = Math.max(0, this.gustSurge - dt * 0.28);
    }

    let diff = ((this.targetAngle - this.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, dt * 1.4);
    const goalIntensity = this.reversed ? 0.12 : Math.min(1.0, this.targetIntensity + this.gustSurge);
    this.intensity += (goalIntensity - this.intensity) * Math.min(1, dt * 2.0);

    // Direction from Wind Monster (+Z across the town), or reversing upward/north during Phase 4 defeat!
    const dirSign = this.reversed ? -1 : 1;
    this.vector.set(Math.cos(this.angle) * dirSign, Math.sin(this.angle) * dirSign);

    const mult = this.perf.getParticleMultiplier();
    const activeCount = Math.floor(this.particles.maxCount * mult);
    this.particles.points.geometry.setDrawRange(0, activeCount);
    this.particles.points.material.opacity = this.reversed
      ? Math.max(0, 0.85 * (this.gustSurge / 0.85))
      : this.weatherType === 'snow'
        ? 0.55 + this.intensity * 0.35
        : 0.24 + this.intensity * 0.62;

    const posAttr = this.particles.points.geometry.attributes.position;
    const speed =
      (this.weatherType === 'snow' ? 4.2 + this.intensity * 10.5 : 6.0 + this.intensity * 16.5) *
      (this.reversed ? 1.55 : 1.0);
    const fallSpeed = this.reversed ? 4.2 : this.weatherType === 'rain' ? -8.5 : this.weatherType === 'snow' ? -2.2 : -0.25;

    const minZ = Math.min(-86, this.sourcePos.z - 2);
    const maxZ = 46;

    for (let i = 0; i < activeCount; i++) {
      let px = this.particles.positions[i * 3] + this.vector.x * speed * dt;
      let py =
        this.particles.positions[i * 3 + 1] +
        (fallSpeed !== 0 ? fallSpeed * dt : Math.sin(i + this.shiftTimer * 2) * 0.4 * dt);
      let pz = this.particles.positions[i * 3 + 2] + this.vector.y * speed * dt;

      // Wrap along full monster-to-town street corridor so particles constantly flow out of north
      if (!this.reversed) {
        if (pz > maxZ || pz < minZ) {
          pz = minZ + Math.random() * 8;
          // 35% stream right from the monster mouth lane; 65% span the full town width
          if (i % 3 === 0) {
            px = this.sourcePos.x + (Math.random() - 0.5) * 14;
            py = 1.5 + Math.random() * 6.5;
          } else {
            px = (Math.random() - 0.5) * 62;
            py = 0.5 + Math.random() * 7.2;
          }
        }
        if (px < -34) px += 68;
        if (px > 34) px -= 68;
      }

      if (py < 0.25) py = 6.2 + Math.random() * 2.0;
      else if (py > 9.0 && !this.reversed) py = 0.5 + Math.random() * 4.5;

      this.particles.positions[i * 3] = px;
      this.particles.positions[i * 3 + 1] = py;
      this.particles.positions[i * 3 + 2] = pz;
    }
    posAttr.needsUpdate = true;

    // Update tumbling leaves/snow debris rushing across town streets
    const leafCount = Math.floor(this.leaves.maxCount * mult);
    this.leaves.inst.count = leafCount;
    this.leaves.inst.visible = !this.reversed || this.gustSurge > 0.1;
    const dummy = this.leaves.dummy;
    for (let i = 0; i < leafCount; i++) {
      const s = this.leaves.states[i];
      const lSpeed = speed * 0.88 * s.speedMult;
      s.x += this.vector.x * lSpeed * dt;
      s.z += this.vector.y * lSpeed * dt;
      s.y += (this.reversed ? 3.2 : Math.sin(this.shiftTimer * 2 + i) * 0.65) * dt;
      s.rx += s.spin * dt;
      s.ry += s.spin * 0.7 * dt;

      if (!this.reversed && s.z > maxZ) {
        s.z = minZ + Math.random() * 14;
        s.x = (Math.random() - 0.5) * 52;
        s.y = 0.45 + Math.random() * 3.8;
      }
      if (s.y < 0.35) s.y = 0.35;

      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.rx, s.ry, 0);
      dummy.scale.setScalar(this.intensity > 0.15 || this.reversed ? 1 : 0.45);
      dummy.updateMatrix();
      this.leaves.inst.setMatrixAt(i, dummy.matrix);
    }
    this.leaves.inst.instanceMatrix.needsUpdate = true;

    // Also focus extra dust feel near player coordinates without hiding full-town wind
    if (playerPos && !this.reversed) {
      // Keep base reference tidy
      this.leaves.mat.opacity = Math.min(0.85, 0.25 + this.intensity * 0.6);
    }
  }

  getIntensityLabel() {
    if (this.reversed) return 'Light Triumph';
    if (this.weatherType === 'snow') {
      if (this.intensity >= 0.72) return 'Blizzard';
      if (this.intensity >= 0.42) return 'Frost Gale';
      return 'Snow Flurry';
    }
    if (this.weatherType === 'rain') {
      if (this.intensity >= 0.68) return 'Downpour';
      if (this.intensity >= 0.38) return 'Misty Rain';
      return 'Soft Mist';
    }
    if (this.intensity >= 0.72) return 'Storm Gale';
    if (this.intensity >= 0.38) return 'Strong Wind';
    if (this.intensity >= 0.16) return 'Light Breeze';
    return 'Calm';
  }
}

export { WindSystem as WindController };
