import * as THREE from 'three';

/**
 * Dynamic weather & wind particle system supporting:
 * - 'wind' (Emberfield golden-blue breeze streaks)
 * - 'snow' (Frostvale falling snow & blizzard flurries)
 * - 'rain' (Mistwood angled rain & mist droplets)
 */
export class WindSystem {
  constructor(scene, performanceManager) {
    this.scene = scene;
    this.perf = performanceManager;
    this.angle = Math.PI * 0.25;
    this.targetAngle = this.angle;
    this.intensity = 0.2;
    this.targetIntensity = 0.2;
    this.baseIntensity = 0.2;
    this.weatherType = 'wind';
    this.shiftTimer = 7.0;

    this.vector = new THREE.Vector2(Math.cos(this.angle), Math.sin(this.angle));
    this.particles = this._createWindParticles();
    this.scene.add(this.particles.points);
  }

  _createWindParticles() {
    const maxCount = 180;
    const positions = new Float32Array(maxCount * 3);
    for (let i = 0; i < maxCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = 0.4 + Math.random() * 6.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xaad4ff,
      size: 0.14,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    return { points: new THREE.Points(geo, mat), maxCount, positions };
  }

  setWeather(type = 'wind', baseIntensity = 0.2) {
    this.weatherType = type;
    this.baseIntensity = baseIntensity;
    this.targetIntensity = baseIntensity;
    this.intensity = baseIntensity;

    const mat = this.particles.points.material;
    if (type === 'snow') {
      mat.color.setHex(0xe8f3ff);
      mat.size = 0.20;
    } else if (type === 'rain') {
      mat.color.setHex(0x88d8cf);
      mat.size = 0.15;
    } else {
      mat.color.setHex(0xaad4ff);
      mat.size = 0.14;
    }
  }

  setBaseIntensity(base) {
    this.baseIntensity = base;
    this.targetIntensity = base;
  }

  update(dt, playerPos) {
    this.shiftTimer -= dt;
    if (this.shiftTimer <= 0) {
      this.shiftTimer = 6.0 + Math.random() * 5.0;
      this.targetAngle += (Math.random() - 0.5) * Math.PI * 0.85;
      const gust = Math.random() * 0.30;
      this.targetIntensity = Math.min(1.0, Math.max(0.1, this.baseIntensity + (Math.random() > 0.4 ? gust : -0.1)));
    }

    let diff = ((this.targetAngle - this.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, dt * 0.9);
    this.intensity += (this.targetIntensity - this.intensity) * Math.min(1, dt * 1.1);

    this.vector.set(Math.cos(this.angle), Math.sin(this.angle));

    const activeCount = Math.floor(this.particles.maxCount * this.perf.getParticleMultiplier());
    this.particles.points.geometry.setDrawRange(0, activeCount);
    this.particles.points.material.opacity =
      this.weatherType === 'snow' ? 0.55 + this.intensity * 0.35 : 0.2 + this.intensity * 0.55;

    const posAttr = this.particles.points.geometry.attributes.position;
    const speed = this.weatherType === 'snow' ? 2.5 + this.intensity * 8.5 : 3.5 + this.intensity * 13.5;
    const fallSpeed = this.weatherType === 'rain' ? -9.5 : this.weatherType === 'snow' ? -2.4 : 0;
    const span = 22;

    for (let i = 0; i < activeCount; i++) {
      let px = this.particles.positions[i * 3] + this.vector.x * speed * dt;
      let py =
        this.particles.positions[i * 3 + 1] +
        (fallSpeed !== 0 ? fallSpeed * dt : Math.sin(i + this.shiftTimer * 2) * 0.35 * dt);
      let pz = this.particles.positions[i * 3 + 2] + this.vector.y * speed * dt;

      if (px - playerPos.x > span) px -= span * 2;
      if (px - playerPos.x < -span) px += span * 2;
      if (pz - playerPos.z > span) pz -= span * 2;
      if (pz - playerPos.z < -span) pz += span * 2;
      if (py < 0.2) py = 6.5 + Math.random() * 1.5;
      else if (py > 8.2) py = 0.5 + Math.random() * 4.5;

      this.particles.positions[i * 3] = px;
      this.particles.positions[i * 3 + 1] = py;
      this.particles.positions[i * 3 + 2] = pz;
    }
    posAttr.needsUpdate = true;
  }

  getIntensityLabel() {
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
    if (this.intensity >= 0.75) return 'Storm Gale';
    if (this.intensity >= 0.4) return 'Strong Wind';
    if (this.intensity >= 0.18) return 'Light Breeze';
    return 'Calm';
  }
}
