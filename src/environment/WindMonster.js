import * as THREE from 'three';

/**
 * Colossal grounded 3D Wind Monster stationed on the raised dais directly behind
 * the Great Sacred Agal at the northern end of the town.
 * Features heavy digitigrade legs & claws (no clouds/floating), muscular charcoal torso,
 * glowing energy vein patterns, articulated multi-jointed arms, horned head,
 * wide fang-lined articulated jaw with swirling internal gale vortex,
 * 4 weakening states (stable -> dim -> hunched -> unstable flicker),
 * and a multi-stage golden disintegration particle destruction sequence.
 */
export class WindMonster {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'WindMonster';
    this.root.visible = false;
    this.scene.add(this.root);

    this.strength = 100; // 100 -> 15 across town lamps, 0 only upon Sacred Agal destruction
    this.state = 'hidden'; // 'hidden' | 'lurk' | 'gather' | 'blast' | 'recoil' | 'defeated'
    this._time = 0;
    this._recoilTimer = 0;
    this._blastTimer = 0;
    this._defeatProgress = 0;
    this._anchor = new THREE.Vector3(0, 4.0, -83.5);

    this._disintegrationPieces = [];
    this._buildCreature();
    this._buildDisintegrationParticles();
  }

  _buildCreature() {
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1d222e,
      emissive: 0x101d36,
      emissiveIntensity: 0.45,
      roughness: 0.62,
      metalness: 0.25,
      transparent: true,
      opacity: 1
    });

    this.armorMat = new THREE.MeshStandardMaterial({
      color: 0x2c3345,
      emissive: 0x142442,
      emissiveIntensity: 0.35,
      roughness: 0.48,
      metalness: 0.38,
      transparent: true,
      opacity: 1
    });

    this.veinMat = new THREE.MeshStandardMaterial({
      color: 0x62d9ff,
      emissive: 0x3bc2ff,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      transparent: true,
      opacity: 0.95
    });

    this.eyeMat = new THREE.MeshStandardMaterial({
      color: 0xc2f6ff,
      emissive: 0x4ae4ff,
      emissiveIntensity: 3.4,
      roughness: 0.12,
      fog: false,
      transparent: true,
      opacity: 1
    });

    this.fangMat = new THREE.MeshStandardMaterial({
      color: 0xd9e5f5,
      emissive: 0x3b6891,
      emissiveIntensity: 0.45,
      roughness: 0.32,
      metalness: 0.3,
      transparent: true,
      opacity: 1
    });

    this.blastMat = new THREE.MeshBasicMaterial({
      color: 0x4ac8ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.goldenBindMat = new THREE.MeshBasicMaterial({
      color: 0xffdf7a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    // -----------------------------------------------------------------------
    // 1. Grounded Digitigrade Legs & Stone-Clawed Feet (anchored firmly at y = 0)
    // -----------------------------------------------------------------------
    this.legs = [];
    for (const side of [-1, 1]) {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 1.45, 0, 0);

      // Heavy planted foot + 3 clawed toes facing forward (+Z)
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.55), this.armorMat);
      foot.position.set(0, 0.275, 0.2);
      foot.castShadow = true;
      legGroup.add(foot);
      this._disintegrationPieces.push({ mesh: foot, home: foot.position.clone() });

      for (const toeOffset of [-0.36, 0, 0.36]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 5), this.armorMat);
        claw.rotation.x = Math.PI / 2;
        claw.position.set(toeOffset, 0.22, 1.05);
        legGroup.add(claw);
      }

      // Lower shin + ankle vein
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 2.0, 8), this.bodyMat);
      shin.position.set(0, 1.35, -0.08);
      shin.rotation.x = 0.14;
      shin.castShadow = true;
      legGroup.add(shin);
      this._disintegrationPieces.push({ mesh: shin, home: shin.position.clone() });

      // Upper thigh
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.58, 2.1, 8), this.bodyMat);
      thigh.position.set(0, 3.0, -0.05);
      thigh.rotation.x = -0.14;
      thigh.castShadow = true;
      legGroup.add(thigh);

      const kneeGuard = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), this.armorMat);
      kneeGuard.position.set(0, 2.25, 0.38);
      legGroup.add(kneeGuard);

      const legVein = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), this.veinMat);
      legVein.position.set(side * 0.45, 2.4, 0.35);
      legGroup.add(legVein);

      this.bodyPivot.add(legGroup);
      this.legs.push(legGroup);
    }

    // -----------------------------------------------------------------------
    // 2. Muscular Torso, Armored Shoulders & Energy Vein Pattern
    // -----------------------------------------------------------------------
    this.upperBody = new THREE.Group();
    this.upperBody.position.set(0, 3.85, 0);
    this.bodyPivot.add(this.upperBody);

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.18, 1.3, 9), this.bodyMat);
    waist.position.y = 0.45;
    waist.castShadow = true;
    this.upperBody.add(waist);

    const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(2.35, 0), this.bodyMat);
    chest.scale.set(1.28, 1.05, 0.88);
    chest.position.set(0, 1.95, 0.15);
    chest.castShadow = true;
    this.upperBody.add(chest);
    this._disintegrationPieces.push({ mesh: chest, home: chest.position.clone() });

    // Glowing Energy Core & Diagonal Energy Veins across chest
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 8, 20), this.veinMat);
    coreRing.position.set(0, 2.0, 1.92);
    this.upperBody.add(coreRing);

    const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), this.eyeMat);
    coreCrystal.position.set(0, 2.0, 1.95);
    this.upperBody.add(coreCrystal);

    for (const side of [-1, 1]) {
      // Shoulder Armor Pauldron
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 0), this.armorMat);
      pauldron.scale.set(1.25, 0.9, 1.05);
      pauldron.position.set(side * 2.65, 2.75, 0.05);
      pauldron.castShadow = true;
      this.upperBody.add(pauldron);
      this._disintegrationPieces.push({ mesh: pauldron, home: pauldron.position.clone() });

      // Shoulder Horn Spike
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.55, 6), this.armorMat);
      spike.position.set(side * 3.15, 3.6, -0.1);
      spike.rotation.z = -side * 0.48;
      this.upperBody.add(spike);

      // Chest Energy Vein Ribbon
      const chestVein = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), this.veinMat);
      chestVein.position.set(side * 1.25, 2.25, 1.68);
      chestVein.rotation.z = side * 0.62;
      this.upperBody.add(chestVein);

      // Dorsal Back Spines (for silhouette)
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.75, 5), this.armorMat);
      dorsal.position.set(side * 0.9, 2.7, -1.55);
      dorsal.rotation.x = -0.52;
      this.upperBody.add(dorsal);
    }

    // -----------------------------------------------------------------------
    // 3. Articulated Left & Right Arms + Clawed Hands
    // -----------------------------------------------------------------------
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-2.95, 2.45, 0.1);
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(2.95, 2.45, 0.1);

    for (const [armGroup, side] of [[this.leftArm, -1], [this.rightArm, 1]]) {
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.44, 2.0, 8), this.bodyMat);
      upperArm.position.set(side * 0.25, -0.95, 0.1);
      upperArm.rotation.z = side * 0.22;
      upperArm.castShadow = true;
      armGroup.add(upperArm);

      const forearm = new THREE.Group();
      forearm.position.set(side * 0.48, -1.85, 0.25);

      const foreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.36, 1.95, 8), this.armorMat);
      foreMesh.position.set(0, -0.85, 0.35);
      foreMesh.rotation.x = -0.45;
      foreMesh.castShadow = true;
      forearm.add(foreMesh);

      const armVein = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.3, 0.11), this.veinMat);
      armVein.position.set(side * 0.38, -0.85, 0.45);
      armVein.rotation.x = -0.45;
      forearm.add(armVein);

      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.54, 0), this.armorMat);
      fist.position.set(0, -1.7, 0.8);
      forearm.add(fist);

      for (const c of [-0.24, 0, 0.24]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.62, 5), this.fangMat);
        claw.position.set(c, -2.15, 0.95);
        claw.rotation.x = Math.PI * 0.85;
        forearm.add(claw);
      }

      armGroup.add(forearm);
      armGroup.userData.forearm = forearm;
      this.upperBody.add(armGroup);
    }

    // -----------------------------------------------------------------------
    // 4. Sculpted Menacing Head, Brow Crest, Fangs & Articulated Wind Mouth
    // -----------------------------------------------------------------------
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 3.85, 0.55);

    const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(1.38, 0), this.bodyMat);
    cranium.scale.set(1.12, 1.0, 1.15);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    const browRidge = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.42, 0.95), this.armorMat);
    browRidge.position.set(0, 0.56, 0.95);
    browRidge.rotation.x = 0.22;
    this.headGroup.add(browRidge);

    for (const side of [-1, 1]) {
      // Swept Horns (distinctive boss silhouette visible across town)
      const mainHorn = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.55, 6), this.armorMat);
      mainHorn.position.set(side * 1.12, 1.38, -0.15);
      mainHorn.rotation.z = -side * 0.48;
      mainHorn.rotation.x = -0.25;
      this.headGroup.add(mainHorn);

      const earFin = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.75, 5), this.veinMat);
      earFin.position.set(side * 1.35, 0.35, -0.25);
      earFin.rotation.z = -side * 1.05;
      this.headGroup.add(earFin);

      // Glowing Eyes
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), this.eyeMat);
      eye.scale.set(1.35, 0.72, 0.68);
      eye.position.set(side * 0.56, 0.34, 1.25);
      this.headGroup.add(eye);

      // Upper fangs
      const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 5), this.fangMat);
      upperFang.position.set(side * 0.42, -0.22, 1.38);
      upperFang.rotation.x = Math.PI;
      this.headGroup.add(upperFang);
    }

    // Wide Articulated Lower Jaw with fangs
    this.jaw = new THREE.Group();
    this.jaw.position.set(0, -0.36, 0.28);
    const jawBlock = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 1.42), this.armorMat);
    jawBlock.position.set(0, -0.22, 0.58);
    this.jaw.add(jawBlock);
    for (const fx of [-0.46, -0.16, 0.16, 0.46]) {
      const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 5), this.fangMat);
      lowerFang.position.set(fx, 0.12, 1.18);
      this.jaw.add(lowerFang);
    }
    this.headGroup.add(this.jaw);

    // Swirling Gale Energy Sphere inside the Mouth + Throat Ring
    this.mouthOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 14, 12),
      new THREE.MeshBasicMaterial({
        color: 0xaaf0ff,
        transparent: true,
        opacity: 0.25,
        fog: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.mouthOrb.position.set(0, -0.18, 1.15);
    this.headGroup.add(this.mouthOrb);

    this.mouthVortexRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0x7ce6ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.mouthVortexRing.position.set(0, -0.18, 1.55);
    this.headGroup.add(this.mouthVortexRing);

    this.upperBody.add(this.headGroup);

    // -----------------------------------------------------------------------
    // 5. Directional Gale Tunnel Cone originating from Mouth toward +Z Town
    // -----------------------------------------------------------------------
    const blastGeo = new THREE.ConeGeometry(3.8, 38, 14, 1, true);
    blastGeo.translate(0, -19, 0);
    blastGeo.rotateX(-Math.PI / 2);
    this.blastBeam = new THREE.Mesh(blastGeo, this.blastMat);
    this.blastBeam.position.set(0, 7.2, 2.0);
    this.blastBeam.rotation.x = 0.09;
    this.blastBeam.visible = false;
    this.root.add(this.blastBeam);

    // Golden binding rings around monster during Phase 4 Destruction Climax
    this.bindRings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * 0.65, 0.12, 8, 32), this.goldenBindMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 2.5 + i * 2.2, 0);
      ring.visible = false;
      this.root.add(ring);
      this.bindRings.push(ring);
    }
  }

  _buildDisintegrationParticles() {
    const count = 1650;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      velocities.push({
        vx: (Math.random() - 0.5) * 9.5,
        vy: 3.5 + Math.random() * 11.0,
        vz: (Math.random() - 0.5) * 9.5,
        swirl: (Math.random() - 0.5) * 4.2
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffe27a,
      size: 0.24,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.disintegrationPoints = new THREE.Points(geo, mat);
    this.disintegrationPoints.visible = false;
    this.root.add(this.disintegrationPoints);
    this._disintegrationData = { count, positions, velocities, mat, active: false };
  }

  setAnchor(x, y, z) {
    this._anchor.set(x, y, z);
    this.root.position.copy(this._anchor);
  }

  show() {
    this.root.visible = true;
    this.root.position.copy(this._anchor);
    this.root.rotation.set(0, 0, 0);
    if (this.state === 'hidden' || this.state === 'defeated') {
      this.state = 'lurk';
      this._defeatProgress = 0;
      this._resetVisualMaterials();
    }
  }

  hide() {
    this.root.visible = false;
    this.state = 'hidden';
    this.blastBeam.visible = false;
    this.disintegrationPoints.visible = false;
    this._disintegrationData.active = false;
    for (const r of this.bindRings) r.visible = false;
  }

  _resetVisualMaterials() {
    this.bodyPivot.visible = true;
    this.bodyPivot.scale.setScalar(1);
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyMat.opacity = 1;
    this.armorMat.opacity = 1;
    this.veinMat.opacity = 0.95;
    this.veinMat.color.setHex(0x62d9ff);
    this.veinMat.emissive.setHex(0x3bc2ff);
    this.eyeMat.opacity = 1;
    this.eyeMat.color.setHex(0xc2f6ff);
    this.eyeMat.emissive.setHex(0x4ae4ff);
    this.fangMat.opacity = 1;
    this.disintegrationPoints.visible = false;
    this._disintegrationData.active = false;
    for (const r of this.bindRings) r.visible = false;
  }

  setStrength(strengthPct) {
    this.strength = Math.max(0, Math.min(100, strengthPct));
    const ratio = this.strength / 100;
    this.eyeMat.emissiveIntensity = 1.0 + ratio * 2.6;
    this.veinMat.emissiveIntensity = 0.45 + ratio * 2.1;
    this.bodyMat.emissiveIntensity = 0.15 + ratio * 0.45;
  }

  triggerHit() {
    if (this.state === 'defeated' || !this.root.visible) return;
    this._recoilTimer = 0.85;
    this.state = 'recoil';
  }

  triggerGather() {
    if (!this.root.visible) this.show();
    if (this.state === 'defeated') return;
    this.state = 'gather';
  }

  triggerBlast(targetPos = null, duration = 2.6) {
    if (!this.root.visible) this.show();
    if (this.state === 'defeated') return;
    this.state = 'blast';
    this._blastTimer = duration;
    this.blastBeam.visible = true;
    if (targetPos) {
      const yaw = Math.atan2(targetPos.x - this._anchor.x, targetPos.z - this._anchor.z);
      this.root.rotation.y = THREE.MathUtils.clamp(yaw, -0.35, 0.35);
    }
  }

  triggerDefeat() {
    this.state = 'defeated';
    this._defeatProgress = 0;
    this.blastBeam.visible = false;

    // Seed golden disintegration particle cloud across the monster's body volume
    const d = this._disintegrationData;
    d.active = true;
    this.disintegrationPoints.visible = true;
    d.mat.opacity = 1;
    for (let i = 0; i < d.count; i++) {
      d.positions[i * 3] = (Math.random() - 0.5) * 6.2;
      d.positions[i * 3 + 1] = 0.6 + Math.random() * 8.4;
      d.positions[i * 3 + 2] = (Math.random() - 0.5) * 3.4;
    }
    this.disintegrationPoints.geometry.attributes.position.needsUpdate = true;

    for (const r of this.bindRings) r.visible = true;
  }

  update(dt, focusTarget = null) {
    if (!this.root.visible || this.state === 'hidden') return;
    this._time += dt;

    // Phase 4 Boss Destruction & Disintegration Sequence (~2.8s)
    if (this.state === 'defeated') {
      this._defeatProgress = Math.min(1, this._defeatProgress + dt * 0.34);
      const p = this._defeatProgress;
      const inv = Math.max(0, 1 - p);

      // Convulse & raise both arms fighting against golden rings before breaking apart
      const shake = Math.sin(this._time * 38) * 0.22 * (1 - p * 0.6);
      this.bodyPivot.position.set(shake, 0, -shake * 0.4);
      this.upperBody.rotation.x = -0.25 * Math.sin(p * Math.PI);
      this.leftArm.rotation.z = 1.65 * Math.min(1, p * 2.2);
      this.rightArm.rotation.z = -1.65 * Math.min(1, p * 2.2);
      this.jaw.rotation.x = 0.9;

      // Energy veins fracture from storm-cyan to blinding golden-white!
      this.veinMat.color.setHex(0xffe680);
      this.veinMat.emissive.setHex(0xffb830);
      this.veinMat.emissiveIntensity = 3.5 * inv;
      this.eyeMat.emissive.setHex(0xffdf7a);

      // Golden binding rings constrict & glow
      for (let i = 0; i < this.bindRings.length; i++) {
        const ring = this.bindRings[i];
        ring.rotation.z += dt * (3.0 + i);
        ring.scale.setScalar(1.3 - p * 0.55);
        this.goldenBindMat.opacity = Math.sin(p * Math.PI) * 0.85;
      }

      // Shrink & fade physical mesh after golden overload (0.35 -> 1.0)
      if (p > 0.32) {
        const fadeP = (p - 0.32) / 0.68;
        const bodyFade = Math.max(0, 1 - fadeP);
        this.bodyMat.opacity = bodyFade;
        this.armorMat.opacity = bodyFade;
        this.veinMat.opacity = bodyFade;
        this.eyeMat.opacity = bodyFade;
        this.fangMat.opacity = bodyFade;
        this.bodyPivot.scale.setScalar(Math.max(0.05, 1 - fadeP * 0.45));
      }

      // Animate 1,650+ swirling golden disintegration embers rising skyward
      const d = this._disintegrationData;
      for (let i = 0; i < d.count; i++) {
        const v = d.velocities[i];
        let x = d.positions[i * 3];
        let y = d.positions[i * 3 + 1];
        let z = d.positions[i * 3 + 2];
        const ang = v.swirl * dt;
        const nx = x * Math.cos(ang) - z * Math.sin(ang);
        const nz = x * Math.sin(ang) + z * Math.cos(ang);
        x = nx + v.vx * dt * (0.25 + p * 0.9);
        z = nz + v.vz * dt * (0.25 + p * 0.9);
        y += v.vy * dt * (0.4 + p * 0.85);
        d.positions[i * 3] = x;
        d.positions[i * 3 + 1] = y;
        d.positions[i * 3 + 2] = z;
      }
      d.mat.opacity = p < 0.72 ? 0.95 : Math.max(0, (1 - p) / 0.28);
      this.disintegrationPoints.geometry.attributes.position.needsUpdate = true;

      if (this._defeatProgress >= 1) {
        this.hide();
        this._resetVisualMaterials();
      }
      return;
    }

    // Monster stays physically planted on the ground dais at _anchor (NEVER floats!)
    this.root.position.copy(this._anchor);
    if (focusTarget && this.state !== 'blast') {
      const targetYaw = THREE.MathUtils.clamp(
        Math.atan2(focusTarget.x - this._anchor.x, focusTarget.z - this._anchor.z),
        -0.32,
        0.32
      );
      this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, targetYaw, Math.min(1, dt * 2.0));
    }

    // Instability when monster strength drops <= 25% (75-99% lamps restored)
    const isUnstable = this.strength <= 25;
    const isWeakened = this.strength <= 55;
    const ratio = this.strength / 100;

    if (isUnstable) {
      const flicker = Math.sin(this._time * 24) * Math.cos(this._time * 13) > -0.15 ? 1.0 : 0.25;
      this.veinMat.emissiveIntensity = (0.45 + ratio * 1.4) * flicker;
      this.eyeMat.emissiveIntensity = (1.1 + ratio * 1.5) * flicker;
    } else {
      this.veinMat.emissiveIntensity = 0.5 + ratio * 1.9 + Math.sin(this._time * 3) * 0.2;
    }

    // Heavy grounded breathing (compressing knees slightly + heaving chest)
    const breathSpeed = isUnstable ? 4.2 : 1.9;
    const breath = Math.sin(this._time * breathSpeed);
    const hunch = isUnstable ? 0.24 : isWeakened ? 0.14 : 0.06;
    this.upperBody.position.y = 3.85 + breath * 0.14 - (isWeakened ? 0.18 : 0);

    // State animations: recoil | gather | blast | lurk (steady menacing stance & continuous wind exhale)
    if (this.state === 'recoil') {
      this._recoilTimer -= dt;
      const k = Math.sin((this._recoilTimer / 0.85) * Math.PI);
      this.upperBody.rotation.x = -0.32 * k;
      this.leftArm.rotation.x = -0.7 * k;
      this.leftArm.rotation.z = 0.55 * k;
      this.rightArm.rotation.x = -0.7 * k;
      this.rightArm.rotation.z = -0.55 * k;
      this.jaw.rotation.x = 0.65 * k;
      this.blastBeam.visible = false;
      this.mouthVortexRing.material.opacity = 0;
      if (this._recoilTimer <= 0) {
        this.state = 'lurk';
      }
    } else if (this.state === 'gather') {
      this.upperBody.rotation.x = -0.12;
      this.leftArm.rotation.x = -0.45;
      this.leftArm.rotation.z = 0.35;
      this.rightArm.rotation.x = -0.45;
      this.rightArm.rotation.z = -0.35;
      this.jaw.rotation.x = 0.72;
      const pulse = 1.2 + Math.sin(this._time * 14) * 0.24;
      this.mouthOrb.scale.setScalar(pulse * (0.65 + ratio * 0.5));
      this.mouthOrb.material.opacity = 0.88;
      this.mouthVortexRing.material.opacity = 0.75;
      this.mouthVortexRing.rotation.z -= dt * 7.5;
      this.mouthVortexRing.scale.setScalar(1.3 - ((this._time * 2) % 0.7));
      this.blastBeam.visible = false;
    } else if (this.state === 'blast') {
      this._blastTimer -= dt;
      this.upperBody.rotation.x = 0.22;
      this.leftArm.rotation.x = -0.95;
      this.leftArm.rotation.z = 0.25;
      this.rightArm.rotation.x = -0.95;
      this.rightArm.rotation.z = -0.25;
      this.jaw.rotation.x = 0.88;
      this.mouthOrb.scale.setScalar(1.4 * (0.65 + ratio * 0.45));
      this.mouthOrb.material.opacity = 0.95;
      this.mouthVortexRing.material.opacity = 0.82;
      this.mouthVortexRing.rotation.z += dt * 11;
      this.mouthVortexRing.scale.setScalar(1.25);
      this.blastBeam.visible = true;
      this.blastBeam.rotation.z += dt * 4.8;
      this.blastMat.opacity = (0.11 + Math.sin(this._time * 18) * 0.04) * (0.45 + ratio * 0.65);
      if (this._blastTimer <= 0) {
        this.blastBeam.visible = false;
        this.state = 'lurk';
      }
    } else {
      // Menacing grounded idle / steady exhaling gale toward town
      this.upperBody.rotation.x = hunch + breath * 0.04;
      this.leftArm.rotation.x = -0.18 + breath * 0.06;
      this.leftArm.rotation.z = 0.12;
      this.rightArm.rotation.x = -0.18 + breath * 0.06;
      this.rightArm.rotation.z = -0.12;
      this.jaw.rotation.x = 0.34 + breath * 0.12;
      this.mouthOrb.scale.setScalar((0.68 + Math.sin(this._time * 5) * 0.14) * (0.55 + ratio * 0.55));
      this.mouthOrb.material.opacity = 0.32 + ratio * 0.36;
      this.mouthVortexRing.material.opacity = 0.2 + ratio * 0.3;
      this.mouthVortexRing.rotation.z += dt * 3.5;
      this.mouthVortexRing.scale.setScalar(0.95);
      this.blastBeam.visible = false;
    }
  }
}
