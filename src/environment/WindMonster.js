import * as THREE from 'three';

/**
 * Supernatural 3D Wind Monster hovering above the storm-swept town.
 * Features a sculpted dark-storm body, horned tempest crown, glowing eyes,
 * articulated jaw for wind-gathering & roaring blasts, sweeping spectral wing-arms,
 * swirling vortex aura, directional wind-blast cone, and gradual weakening/defeat animations.
 */
export class WindMonster {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'WindMonster';
    this.root.visible = false;
    this.scene.add(this.root);

    this.strength = 100; // 100 down to 15 while lamps remain, 0 when defeated
    this.state = 'hidden'; // 'hidden' | 'lurk' | 'gather' | 'blast' | 'recoil' | 'defeated'
    this._time = 0;
    this._recoilTimer = 0;
    this._blastTimer = 0;
    this._defeatProgress = 0;
    this._anchor = new THREE.Vector3(0, 14, -22);

    this._buildCreature();
  }

  _buildCreature() {
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x17223d,
      emissive: 0x1c3a6e,
      emissiveIntensity: 0.75,
      roughness: 0.55,
      metalness: 0.2,
      transparent: true,
      opacity: 0.94
    });
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0x141a30,
      emissive: 0x1c2c54,
      emissiveIntensity: 0.4,
      roughness: 0.9,
      transparent: true,
      opacity: 0.85
    });
    this.eyeMat = new THREE.MeshStandardMaterial({
      color: 0x9eeeff,
      emissive: 0x45d8ff,
      emissiveIntensity: 2.8,
      roughness: 0.15
    });
    this.vortexMat = new THREE.MeshBasicMaterial({
      color: 0x6cd6ff,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.blastMat = new THREE.MeshBasicMaterial({
      color: 0x8be4ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // Swirling storm-cloud mantle around base
    this.cloudRing = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 0), this.cloudMat);
      puff.position.set(Math.cos(a) * 3.1, -0.4 + (i % 2) * 0.4, Math.sin(a) * 2.8);
      puff.scale.set(1.3, 0.7, 1.3);
      this.cloudRing.add(puff);
    }
    this.root.add(this.cloudRing);

    // Core torso + chest ribs
    this.creatureBody = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.4, 8), this.bodyMat);
    torso.rotation.x = Math.PI;
    torso.position.y = 0.2;
    this.creatureBody.add(torso);

    const shoulders = new THREE.Mesh(new THREE.DodecahedronGeometry(2.05, 0), this.bodyMat);
    shoulders.scale.set(1.45, 0.78, 0.92);
    shoulders.position.set(0, 1.75, 0);
    this.creatureBody.add(shoulders);

    // Sculpted Head + Horns
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.75, 0.65);

    const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 0), this.bodyMat);
    cranium.scale.set(1.05, 0.95, 1.15);
    this.headGroup.add(cranium);

    // Tempest Horns
    for (const side of [-1, 1]) {
      const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.9, 6), this.bodyMat);
      horn1.position.set(side * 0.85, 0.95, -0.2);
      horn1.rotation.z = -side * 0.55;
      horn1.rotation.x = -0.35;
      this.headGroup.add(horn1);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), this.eyeMat);
      eye.scale.set(1.25, 0.75, 0.7);
      eye.position.set(side * 0.48, 0.25, 0.98);
      this.headGroup.add(eye);
    }

    // Articulated Jaw (opens wide when gathering & blasting wind!)
    this.jaw = new THREE.Group();
    this.jaw.position.set(0, -0.32, 0.25);
    const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.25), this.bodyMat);
    jawMesh.position.set(0, -0.18, 0.45);
    this.jaw.add(jawMesh);
    this.headGroup.add(this.jaw);

    // Swirling wind orb inside mouth
    this.mouthOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xa4ecff,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending
      })
    );
    this.mouthOrb.position.set(0, -0.15, 1.1);
    this.headGroup.add(this.mouthOrb);

    this.creatureBody.add(this.headGroup);

    // Sweeping Wing-Arms
    this.leftWing = new THREE.Group();
    this.leftWing.position.set(-2.2, 1.85, 0);
    const lBlade = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.6, 5), this.bodyMat);
    lBlade.rotation.z = Math.PI * 0.42;
    lBlade.position.set(-2.0, -0.3, 0.4);
    this.leftWing.add(lBlade);

    this.rightWing = new THREE.Group();
    this.rightWing.position.set(2.2, 1.85, 0);
    const rBlade = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.6, 5), this.bodyMat);
    rBlade.rotation.z = -Math.PI * 0.42;
    rBlade.position.set(2.0, -0.3, 0.4);
    this.rightWing.add(rBlade);

    this.creatureBody.add(this.leftWing, this.rightWing);
    this.root.add(this.creatureBody);

    // Swirling Vortex Aura Ring
    this.vortexRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.8, 28), this.vortexMat);
    this.vortexRing.rotation.x = Math.PI / 2;
    this.vortexRing.position.y = 0.8;
    this.root.add(this.vortexRing);

    // Visible Wind Blast Beam Cone extending from mouth toward town/target
    const blastGeo = new THREE.ConeGeometry(3.2, 26, 14, 1, true);
    blastGeo.translate(0, -13, 0);
    blastGeo.rotateX(-Math.PI / 2);
    this.blastBeam = new THREE.Mesh(blastGeo, this.blastMat);
    this.blastBeam.position.set(0, 2.5, 1.6);
    this.blastBeam.visible = false;
    this.root.add(this.blastBeam);
  }

  setAnchor(x, y, z) {
    this._anchor.set(x, y, z);
    this.root.position.copy(this._anchor);
  }

  show() {
    this.root.visible = true;
    if (this.state === 'hidden' || this.state === 'defeated') {
      this.state = 'lurk';
      this._defeatProgress = 0;
      this.root.scale.setScalar(1);
      this.cloudRing.scale.setScalar(1);
    }
  }

  hide() {
    this.root.visible = false;
    this.state = 'hidden';
    this.blastBeam.visible = false;
  }

  setStrength(strengthPct) {
    this.strength = Math.max(0, Math.min(100, strengthPct));
    const ratio = this.strength / 100;
    // Gradually dim eyes, body energy, and vortex aura as lamps weaken the monster
    this.eyeMat.emissiveIntensity = 0.8 + ratio * 2.2;
    this.bodyMat.emissiveIntensity = 0.25 + ratio * 0.65;
    this.vortexMat.opacity = 0.14 + ratio * 0.36;
    const auraScale = 0.68 + ratio * 0.42;
    this.vortexRing.scale.setScalar(auraScale);
  }

  triggerHit() {
    if (this.state === 'defeated' || !this.root.visible) return;
    this._recoilTimer = 0.75;
    this.state = 'recoil';
  }

  triggerBlast(targetPos = null, duration = 2.6) {
    if (!this.root.visible) this.show();
    this.state = 'blast';
    this._blastTimer = duration;
    this.blastBeam.visible = true;
    if (targetPos) {
      this.root.lookAt(targetPos.x, targetPos.y, targetPos.z);
    }
  }

  triggerGather() {
    if (!this.root.visible) this.show();
    this.state = 'gather';
  }

  triggerDefeat() {
    this.state = 'defeated';
    this._defeatProgress = 0;
    this.blastBeam.visible = false;
  }

  update(dt, focusTarget = null) {
    if (!this.root.visible || this.state === 'hidden') return;
    this._time += dt;

    if (this.state === 'defeated') {
      this._defeatProgress = Math.min(1, this._defeatProgress + dt * 0.45);
      const inv = 1 - this._defeatProgress;
      this.root.position.y = this._anchor.y + this._defeatProgress * 10;
      this.root.rotation.y += dt * 3.5;
      this.root.scale.setScalar(Math.max(0.01, inv));
      this.bodyMat.opacity = 0.94 * inv;
      this.cloudMat.opacity = 0.85 * inv;
      this.vortexMat.opacity = 0.4 * inv;
      this.eyeMat.emissiveIntensity = 2.0 * inv;
      if (this._defeatProgress >= 1) {
        this.hide();
        this.bodyMat.opacity = 0.94;
        this.cloudMat.opacity = 0.85;
      }
      return;
    }

    // Hover & face town / player subtly
    const hoverY = Math.sin(this._time * 1.4) * 0.85;
    this.root.position.set(
      this._anchor.x + Math.sin(this._time * 0.55) * 2.2,
      this._anchor.y + hoverY,
      this._anchor.z
    );
    if (focusTarget && this.state !== 'blast') {
      const targetYaw = Math.atan2(focusTarget.x - this.root.position.x, focusTarget.z - this.root.position.z);
      this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, targetYaw, Math.min(1, dt * 2.2));
      this.root.rotation.x = 0.24; // tilt slightly downward toward the town
    }

    this.cloudRing.rotation.y += dt * (0.45 + (this.strength / 100) * 0.85);
    this.vortexRing.rotation.z -= dt * (1.2 + (this.strength / 100) * 1.5);
    this.leftWing.rotation.z = Math.sin(this._time * 2.2) * 0.16;
    this.rightWing.rotation.z = -Math.sin(this._time * 2.2) * 0.16;

    // Jaw + mouth orb + blast animation
    if (this.state === 'recoil') {
      this._recoilTimer -= dt;
      this.creatureBody.rotation.x = -0.28 * Math.sin((this._recoilTimer / 0.75) * Math.PI);
      this.jaw.rotation.x = 0.55;
      this.mouthOrb.scale.setScalar(0.6);
      this.blastBeam.visible = false;
      if (this._recoilTimer <= 0) {
        this.creatureBody.rotation.x = 0;
        this.state = 'lurk';
      }
    } else if (this.state === 'gather') {
      this.jaw.rotation.x = 0.65;
      const pulse = 1.2 + Math.sin(this._time * 12) * 0.25;
      this.mouthOrb.scale.setScalar(pulse);
      this.mouthOrb.material.opacity = 0.85;
      this.blastBeam.visible = false;
    } else if (this.state === 'blast') {
      this._blastTimer -= dt;
      this.jaw.rotation.x = 0.82;
      this.mouthOrb.scale.setScalar(1.45);
      this.mouthOrb.material.opacity = 0.95;
      this.blastBeam.visible = true;
      this.blastBeam.rotation.z += dt * 4.5;
      this.blastMat.opacity = 0.34 + Math.sin(this._time * 18) * 0.12;
      if (this._blastTimer <= 0) {
        this.blastBeam.visible = false;
        this.state = 'lurk';
      }
    } else {
      // Lurk idle
      this.jaw.rotation.x = 0.14 + Math.sin(this._time * 2.2) * 0.08;
      this.mouthOrb.scale.setScalar(0.55 + Math.sin(this._time * 4) * 0.12);
      this.mouthOrb.material.opacity = 0.22 + (this.strength / 100) * 0.25;
      this.blastBeam.visible = false;
    }
  }
}
