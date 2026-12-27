import * as THREE from 'three';
import { HouseBuilder } from '../environment/HouseBuilder.js';
import { TreeBuilder } from '../environment/Tree.js';
import { AgalLamp } from '../environment/Lamp.js';

/**
 * Modular multi-town 3D world loader.
 * Loads only the active town ('emberfield', 'frostvale', or 'mistwood'), cleanly disposing
 * previous town meshes before building the next town.
 */
export class WorldBuilder {
  constructor(scene, collisionSystem) {
    this.scene = scene;
    this.collision = collisionSystem;
    this.houseBuilder = new HouseBuilder();
    this.treeBuilder = new TreeBuilder();

    this.root = null;
    this.currentTownId = null;
    this.lamps = [];
    this.gates = new Map();
    this.relics = [];
    this.secretPaths = [];
    this.grandBeacon = null;
    this.bossDaisAnchor = { x: 0, y: 4.1, z: -84 };
    this.celebrationFlames = null;
    this.nightStars = null;
    this.animatedWater = [];
    this.stageProps = { 1: [], 2: [], 3: [] };
    this.transferOrb = null;
    this.transferAnim = null;
    this.energyStreams = [];
    this.rampStartZ = -48;
    this.rampEndZ = -74;
    this.summitHeight = 3.8;
    this._time = 0;
  }

  unload() {
    if (this.root) {
      this.root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.scene.remove(this.root);
      this.root = null;
    }
    this.collision.clear();
    this.houseBuilder.clear();
    this.treeBuilder.clear();
    this.lamps = [];
    this.gates.clear();
    this.relics = [];
    this.secretPaths = [];
    this.animatedWater = [];
    this.stageProps = { 1: [], 2: [], 3: [] };
    this.transferOrb = null;
    this.transferAnim = null;
    this.energyStreams = [];
    this.grandBeacon = null;
    this.bossDaisAnchor = { x: 0, y: 4.1, z: -84 };
    this.celebrationFlames = null;
    this.nightStars = null;
  }

  loadTown(townId) {
    this.unload();
    this.currentTownId = townId;
    this.root = new THREE.Group();
    this.root.name = `Town_${townId}`;
    this.scene.add(this.root);

    if (townId === 'frostvale') {
      this._buildFrostvale();
    } else if (townId === 'mistwood') {
      this._buildMistwood();
    } else {
      this._buildEmberfield();
    }
    this._createNightStars();
    this._createTransferOrb();
    this.applyRestorationStage(0);
  }

  _createNightStars() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 180;
      positions[i * 3 + 1] = 28 + Math.random() * 44;
      positions[i * 3 + 2] = -110 + Math.random() * 170;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfff1c9,
      size: 0.48,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false
    });
    const stars = new THREE.Points(geo, mat);
    stars.visible = false;
    this.root.add(stars);
    this.nightStars = stars;
  }

  setStarsVisibility(alpha) {
    if (!this.nightStars) return;
    const a = Math.max(0, Math.min(1, alpha));
    this.nightStars.visible = a > 0.01;
    this.nightStars.material.opacity = a * 0.88;
  }

  _createTransferOrb() {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd268, transparent: true, opacity: 0.95 })
    );
    orb.visible = false;
    this.root.add(orb);
    this.transferOrb = orb;
  }

  triggerFlameTransfer(fromPos, toPos) {
    if (!this.transferOrb) return;
    this.transferAnim = {
      from: fromPos.clone(),
      to: toPos.clone(),
      t: 0,
      duration: 0.28
    };
    this.transferOrb.position.copy(fromPos);
    this.transferOrb.visible = true;
  }

  spawnEnergyStream(fromPos, toPos, { duration = 0.85, color = 0xffd566, arcHeight = 2.0, onArrive = null } = {}) {
    if (!this.root) return;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 8, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
    );
    mesh.position.copy(fromPos);
    this.root.add(mesh);
    this.energyStreams.push({
      mesh,
      from: fromPos.clone(),
      to: toPos.clone(),
      t: 0,
      duration,
      arcHeight,
      onArrive
    });
  }

  _registerStageProp(stage, obj) {
    if (!this.stageProps[stage]) this.stageProps[stage] = [];
    obj.visible = false;
    this.stageProps[stage].push(obj);
  }

  applyRestorationStage(stage) {
    for (const s of [1, 2, 3]) {
      const visible = stage >= s;
      for (const obj of this.stageProps[s] || []) {
        obj.visible = visible;
      }
    }
  }

  getGroundY(z) {
    if (z >= this.rampStartZ) return 0;
    const t = Math.min(1, (this.rampStartZ - z) / (this.rampStartZ - this.rampEndZ));
    return t * this.summitHeight;
  }

  _addShelter(x, z, width = 5.0, depth = 4.4, id = 'shelter', theme = 'emberfield') {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.16, depth),
      new THREE.MeshStandardMaterial({ color: theme === 'frostvale' ? 0x6c7c94 : 0x5c586c, roughness: 0.9 })
    );
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    group.add(floor);

    const roofColor = theme === 'frostvale' ? 0xdde8f5 : theme === 'mistwood' ? 0x2f5446 : 0xa44b30;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.74, 1.4, 4),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.78 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.2;
    roof.castShadow = true;
    group.add(roof);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.85 });
    const px = width * 0.4;
    const pz = depth * 0.4;
    for (const [ox, oz] of [
      [-px, -pz],
      [px, -pz],
      [-px, pz],
      [px, pz]
    ]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.55, 8), pillarMat);
      p.position.set(ox, 1.35, oz);
      p.castShadow = true;
      group.add(p);
      this.collision.addCircle(x + ox, z + oz, 0.2, null, true);
    }

    // Sanctuary ring indicator
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 1.65, 24),
      new THREE.MeshBasicMaterial({
        color: theme === 'frostvale' ? 0xffb347 : 0x7ae2b3,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.17;
    group.add(ring);

    // Heated brazier in Frostvale shelters
    if (theme === 'frostvale') {
      const brazier = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.18, 0.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x454959, metalness: 0.6, roughness: 0.4 })
      );
      brazier.position.set(0, 0.42, 0);
      const ember = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xff9a24, emissive: 0xff6200, emissiveIntensity: 2.2 })
      );
      ember.position.set(0, 0.68, 0);
      group.add(brazier, ember);
    }

    this.root.add(group);
    this.collision.addShelter(x, z, width - 0.3, depth - 0.3, id);
  }

  _addStoneWall(x, z, w, d, h = 1.6, color = 0x4c4a5e, id = null) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.92 })
    );
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    this.collision.addBox(x, z, w, d, id, true);
    return mesh;
  }

  _addGate(id, x, z, width = 9.0, barrierColor = 0x263268, emissiveColor = 0x3b58b8) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x5c5770, roughness: 0.88 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 1.1), pillarMat);
    leftPillar.position.set(-width / 2 - 0.55, 1.7, 0);
    leftPillar.castShadow = true;
    const rightPillar = leftPillar.clone();
    rightPillar.position.x = width / 2 + 0.55;
    group.add(leftPillar, rightPillar);

    this.collision.addBox(x - width / 2 - 0.55, z, 1.1, 1.1);
    this.collision.addBox(x + width / 2 + 0.55, z, 1.1, 1.1);

    const barrier = new THREE.Mesh(
      new THREE.BoxGeometry(width, 2.6, 0.55),
      new THREE.MeshStandardMaterial({
        color: barrierColor,
        emissive: emissiveColor,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.72,
        roughness: 0.35
      })
    );
    barrier.position.set(0, 1.3, 0);
    group.add(barrier);

    const barrierId = `barrier_${id}`;
    this.collision.addBox(x, z, width, 0.85, barrierId, true);
    this.root.add(group);
    this.gates.set(id, { group, barrier, barrierId, open: false });
  }

  openGate(id) {
    const g = this.gates.get(id);
    if (!g || g.open) return;
    g.open = true;
    g.barrier.visible = false;
    this.collision.setObstacleActive(g.barrierId, false);
  }

  _addLamp(opts) {
    const lamp = new AgalLamp(opts);
    this.lamps.push(lamp);
    this.root.add(lamp.group);
    return lamp;
  }

  _addRelic(id, x, y, z, color = 0xffe27a, emissive = 0xffaa22) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: 1.9,
        metalness: 0.45,
        roughness: 0.2
      })
    );
    orb.position.y = 0.85;
    group.add(orb);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 20),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    group.add(ring);

    this.root.add(group);
    this.relics.push({ id, group, orb, x, y, z, collected: false });
  }

  _addSummitAndBeacon({ z = -76, height = 3.8, rampStart = -48, rampEnd = -74, stoneHex = 0x565166, flameHex = 0xffb324 }) {
    this.rampStartZ = rampStart;
    this.rampEndZ = rampEnd;
    this.summitHeight = height;

    const stepMat = new THREE.MeshStandardMaterial({ color: stoneHex, roughness: 0.88 });
    const steps = 14;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const sz = rampStart - t * (rampStart - rampEnd);
      const sy = t * height;
      const step = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.5, 2.3), stepMat);
      step.position.set(0, sy - 0.15, sz);
      step.receiveShadow = true;
      step.castShadow = true;
      this.root.add(step);
    }

    const summit = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 13, height + 0.3, 12), stepMat);
    summit.position.set(0, height / 2 - 0.15, z);
    summit.receiveShadow = true;
    this.root.add(summit);

    // Raised Boss Stone Dais directly BEHIND the Great Sacred Agal for the grounded Wind Monster
    const bossDais = new THREE.Mesh(new THREE.BoxGeometry(11.6, height + 0.56, 8.8), stepMat);
    bossDais.position.set(0, (height + 0.56) / 2 - 0.14, z - 8.2);
    bossDais.receiveShadow = true;
    bossDais.castShadow = true;
    this.root.add(bossDais);
    this.bossDaisAnchor = { x: 0, y: height + 0.28, z: z - 8.0 };

    // Subtle cool northern rim light illuminating the Great Sacred Agal & looming Wind Monster silhouette
    const bossRim = new THREE.PointLight(0x52a8e8, 3.8, 30, 1.3);
    bossRim.position.set(0, height + 7.5, z - 5.5);
    this.root.add(bossRim);

    // Enormous Multi-Tiered Great Sacred Agal
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0, height, z - 1);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca53d, metalness: 0.8, roughness: 0.26 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4c75c, metalness: 0.72, roughness: 0.3 });

    // Stepped carved stone dais
    const baseTier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.3, 0.75, 12), stepMat);
    baseTier1.position.y = 0.38;
    const baseTier2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.55, 12), stepMat);
    baseTier2.position.y = 1.02;
    beaconGroup.add(baseTier1, baseTier2);

    // Ornate central brass pillar
    const pillarCore = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.4, 12), brassMat);
    pillarCore.position.y = 2.35;
    pillarCore.castShadow = true;
    beaconGroup.add(pillarCore);

    // Tier 1 wide lotus basin + 8 decorative side spouts
    const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.3, 0.68, 16), brassMat);
    bowl1.position.y = 1.75;
    bowl1.castShadow = true;
    const rim1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.08, 8, 24), trimMat);
    rim1.rotation.x = Math.PI / 2;
    rim1.position.y = 2.08;
    beaconGroup.add(bowl1, rim1);

    const tier1Flames = [];
    const subFlameMat = new THREE.MeshStandardMaterial({
      color: flameHex,
      emissive: flameHex,
      emissiveIntensity: 2.6,
      roughness: 0.15
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 6), brassMat);
      spout.rotation.order = 'YXZ';
      spout.rotation.y = a;
      spout.rotation.x = Math.PI / 2;
      spout.position.set(Math.sin(a) * 2.25, 1.96, Math.cos(a) * 2.25);
      beaconGroup.add(spout);

      const sf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 7), subFlameMat);
      sf.position.set(Math.sin(a) * 2.25, 2.28, Math.cos(a) * 2.25);
      sf.visible = false;
      beaconGroup.add(sf);
      tier1Flames.push(sf);
    }

    // Tier 2 mid lotus bowl + 6 spout flames
    const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 0.85, 0.56, 16), brassMat);
    bowl2.position.y = 2.75;
    bowl2.castShadow = true;
    beaconGroup.add(bowl2);

    const tier2Flames = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sf = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 7), subFlameMat);
      sf.position.set(Math.sin(a) * 1.4, 3.2, Math.cos(a) * 1.4);
      sf.visible = false;
      beaconGroup.add(sf);
      tier2Flames.push(sf);
    }

    // Tier 3 central grand basin + central wick + main flame
    const bowl3 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.55, 0.6, 16), brassMat);
    bowl3.position.y = 3.55;
    beaconGroup.add(bowl3);

    const centralWick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 0.35, 8),
      new THREE.MeshStandardMaterial({ color: 0x241a14 })
    );
    centralWick.position.y = 3.92;
    beaconGroup.add(centralWick);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.92, 2.8, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfff0b2,
        emissive: flameHex,
        emissiveIntensity: 3.5,
        roughness: 0.1
      })
    );
    flame.position.y = 5.15;
    flame.visible = false;
    beaconGroup.add(flame);

    // Golden light pillar shooting skyward during climax
    const lightPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.05, 42, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffcc52,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    lightPillar.position.y = 24;
    lightPillar.visible = false;
    beaconGroup.add(lightPillar);

    // Expanding circular wave of golden light across the town
    const waveRing = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 3.2, 36),
      new THREE.MeshBasicMaterial({
        color: 0xffdf7a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    waveRing.rotation.x = -Math.PI / 2;
    waveRing.position.y = 0.25;
    waveRing.visible = false;
    beaconGroup.add(waveRing);

    const beaconLight = new THREE.PointLight(flameHex, 0, 56, 1.15);
    beaconLight.position.set(0, 5.4, 0);
    beaconGroup.add(beaconLight);

    this.root.add(beaconGroup);
    this.collision.addCircle(0, z - 1, 2.8);
    this.grandBeacon = {
      group: beaconGroup,
      flame,
      tier1Flames,
      tier2Flames,
      lightPillar,
      waveRing,
      waveProgress: 0,
      pillarAlpha: 0,
      light: beaconLight,
      lit: false,
      x: 0,
      y: height,
      z: z - 1
    };
  }

  _buildCelebrationFlames(color = 0xffc84d) {
    const count = 140;
    const geo = new THREE.ConeGeometry(0.11, 0.34, 6);
    const mat = new THREE.MeshBasicMaterial({ color });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.visible = false;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      // Ordered North (-76, near Sacred Agal) -> South (+36) so count scaling sweeps outward cleanly
      const z = -76 + (i / count) * 112;
      const x = side * (3.6 + (i % 6) * 1.4);
      const y = this.getGroundY(z) + 0.35;
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.root.add(inst);
    this.celebrationFlames = inst;
  }

  _addChalkPattern(x, z, size = 2.8) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = 'rgba(246, 238, 220, 0.84)';
    ctx.lineWidth = 4;
    ctx.translate(128, 128);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 8);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(34, -56, 0, -98);
      ctx.quadraticCurveTo(-34, -56, 0, -18);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255, 198, 92, 0.84)';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.03, z);
    this.root.add(mesh);
  }

  // =========================================================================
  // WORLD 1: EMBERFIELD – THE FORGOTTEN FLAME
  // =========================================================================
  _buildEmberfield() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 210),
      new THREE.MeshStandardMaterial({ color: 0x201d29, roughness: 0.96 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -34);
    ground.receiveShadow = true;
    this.root.add(ground);

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x3f363a, roughness: 0.92 });
    const road = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 96), roadMat);
    road.position.set(0, 0.02, -4);
    road.receiveShadow = true;
    this.root.add(road);

    const plaza = new THREE.Mesh(new THREE.CircleGeometry(8.5, 24), roadMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.025, 12);
    this.root.add(plaza);

    // Traditional tiled houses
    for (const [hx, hz, rot] of [
      [-12.5, 28, Math.PI / 2],
      [12.5, 26, -Math.PI / 2],
      [-13, 10, Math.PI / 2],
      [13, 4, -Math.PI / 2],
      [-12.5, -18, Math.PI / 2],
      [12.5, -26, -Math.PI / 2]
    ]) {
      const h = this.houseBuilder.createHouse({ width: 6.2, depth: 5.0, rotationY: rot, theme: 'emberfield', worldZ: hz });
      h.position.set(hx, 0, hz);
      this.root.add(h);
      this.collision.addBox(hx, hz, 6.2, 6.4);
    }

    // Temple pond
    const pondRim = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.45, 8.0), new THREE.MeshStandardMaterial({ color: 0x57546a }));
    pondRim.position.set(17, 0.22, 16);
    const pondWater = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshStandardMaterial({ color: 0x16385c, emissive: 0x0b1f38, roughness: 0.18, metalness: 0.35 })
    );
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.position.set(17, 0.46, 16);
    this.root.add(pondRim, pondWater);
    this.collision.addBox(17, 16, 8.0, 8.0);

    // Courtyard chalk mandalas
    this._addChalkPattern(0, 12, 3.8);
    this._addChalkPattern(-6.5, 28, 2.4);
    this._addChalkPattern(6.5, 26, 2.4);

    // Coconut palms
    for (const [tx, tz] of [[-19, 34], [19, 34], [-21, -4], [21, -4], [-19, -36], [19, -36]]) {
      this.root.add(this.treeBuilder.createCoconutPalm(tx, tz, 5.6, tx < 0 ? 0.14 : -0.14));
      this.collision.addCircle(tx, tz, 0.45);
    }

    // Stone Shelters
    this._addShelter(-7, 22, 4.6, 4.0, 'ef_shelter_1', 'emberfield');
    this._addShelter(7, -14, 4.6, 4.0, 'ef_shelter_2', 'emberfield');
    this._addShelter(-7, -36, 4.6, 4.0, 'ef_shelter_3', 'emberfield');

    // Perimeter & Gate
    this._addStoneWall(-31, -26, 1.2, 144);
    this._addStoneWall(31, -26, 1.2, 144);
    this._addStoneWall(0, 42, 62, 1.2);
    this._addStoneWall(0, -96, 62, 1.4, 2.2);
    this._addStoneWall(-17.5, -44, 26, 1.2);
    this._addStoneWall(17.5, -44, 26, 1.2);
    this._addGate('gate_ef_north', 0, -44, 9.5);

    this._addSummitAndBeacon({ z: -76, height: 3.8, rampStart: -48, rampEnd: -73 });
    this._buildCelebrationFlames(0xffc84d);

    // Stage 1-3 Emberfield restoration props (hanging lanterns, garlands, summit guide beacons)
    const garlandMat = new THREE.MeshStandardMaterial({ color: 0xffb838, emissive: 0xff8c1a, emissiveIntensity: 0.9 });
    for (const [gx, gz] of [[-5.5, 22], [5.5, 16], [-5.5, 4], [5.5, -10]]) {
      const post = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), garlandMat);
      post.position.set(gx, 2.2, gz);
      this.root.add(post);
      this._registerStageProp(1, post);
    }
    const festoonMat = new THREE.MeshStandardMaterial({ color: 0xffcf59, emissive: 0xffa624, emissiveIntensity: 0.7 });
    const festoonArch = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.16, 0.16), festoonMat);
    festoonArch.position.set(0, 3.3, 12);
    this.root.add(festoonArch);
    this._registerStageProp(2, festoonArch);

    const guideMat = new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.75 });
    for (let z = -48; z >= -70; z -= 5.5) {
      const marker = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), guideMat);
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(0, this.getGroundY(z) + 0.08, z);
      this.root.add(marker);
      this._registerStageProp(3, marker);
    }

    // 14 Lamps (including Network 1 hidden wing lamps ef_6 & ef_7, and Network 2 sequence ef_9->ef_10->ef_11)
    this._addLamp({ id: 'ef_1', levelId: 1, x: -3.5, z: 32 });
    this._addLamp({ id: 'ef_2', levelId: 1, x: 3.5, z: 29 });
    this._addLamp({ id: 'ef_3', levelId: 1, x: -4.2, z: 21 });
    this._addLamp({ id: 'ef_4', levelId: 1, x: 10.5, z: 16 });
    this._addLamp({ id: 'ef_5', levelId: 1, x: 0, z: 12, puzzleTag: 'ef_net1_hub', symbolColor: 0xffc857 });
    this._addLamp({ id: 'ef_6', levelId: 1, x: -6.2, z: 12, puzzleTag: 'ef_net1_wing', symbolColor: 0xffc857, hiddenUntilReveal: true });
    this._addLamp({ id: 'ef_7', levelId: 1, x: 6.2, z: 12, puzzleTag: 'ef_net1_wing', symbolColor: 0xffc857, hiddenUntilReveal: true });
    this._addLamp({ id: 'ef_8', levelId: 1, x: 0, z: -4 });
    this._addLamp({ id: 'ef_9', levelId: 1, x: 12, z: -20, puzzleTag: 'ef_seq_1', symbolColor: 0xffb830 });
    this._addLamp({ id: 'ef_10', levelId: 1, x: -12, z: -26, puzzleTag: 'ef_seq_2', symbolColor: 0x60d5ff });
    this._addLamp({ id: 'ef_11', levelId: 1, x: 0, z: -36, puzzleTag: 'ef_seq_3', symbolColor: 0x69e08a });
    this._addLamp({ id: 'ef_12', levelId: 1, x: -4.0, y: 0.7, z: -53 });
    this._addLamp({ id: 'ef_13', levelId: 1, x: 4.0, y: 1.9, z: -61 });
    this._addLamp({ id: 'ef_14', levelId: 1, x: -4.0, y: 3.1, z: -69 });

    // 3 Golden Embers (Special hidden challenge)
    this._addRelic('ef_relic_1', -23, 0, 18, 0xffe27a, 0xffaa22);
    this._addRelic('ef_relic_2', 23, 0, -28, 0xffe27a, 0xffaa22);
    this._addRelic('ef_relic_3', 0, 0, -40, 0xffe27a, 0xffaa22);
  }

  // =========================================================================
  // WORLD 2: FROSTVALE – THE FROZEN LIGHTS
  // =========================================================================
  _buildFrostvale() {
    const snowGround = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 220),
      new THREE.MeshStandardMaterial({ color: 0x8ea4c4, roughness: 0.88 })
    );
    snowGround.rotation.x = -Math.PI / 2;
    snowGround.position.set(0, 0, -38);
    snowGround.receiveShadow = true;
    this.root.add(snowGround);

    // Frozen path
    const pathMat = new THREE.MeshStandardMaterial({ color: 0x5c6d88, roughness: 0.75 });
    const southRoad = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 48), pathMat);
    southRoad.position.set(0, 0.025, 16);
    const northRoad = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 36), pathMat);
    northRoad.position.set(0, 0.025, -42);
    this.root.add(southRoad, northRoad);

    // Frozen alpine lake (z = -6 to -28) with an icy timber-and-stone bridge across the center!
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 20),
      new THREE.MeshStandardMaterial({
        color: 0x5e95c4,
        emissive: 0x16324f,
        roughness: 0.14,
        metalness: 0.42
      })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(0, 0.04, -17);
    this.root.add(lake);
    // Block crossing lake except over central icy bridge (width 7 around x=0)
    this.collision.addBox(-20, -17, 30, 20);
    this.collision.addBox(20, -17, 30, 20);

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.24, 21),
      new THREE.MeshStandardMaterial({ color: 0x87a9cc, roughness: 0.45, metalness: 0.15 })
    );
    bridge.position.set(0, 0.12, -17);
    bridge.receiveShadow = true;
    this.root.add(bridge);

    // Snow-roofed mountain cabins
    for (const [hx, hz, rot] of [
      [-13, 28, Math.PI / 2],
      [13, 26, -Math.PI / 2],
      [-14, -36, Math.PI / 2],
      [14, -38, -Math.PI / 2]
    ]) {
      const h = this.houseBuilder.createHouse({ width: 6.0, depth: 4.8, rotationY: rot, theme: 'frostvale', worldZ: hz });
      h.position.set(hx, 0, hz);
      this.root.add(h);
      this.collision.addBox(hx, hz, 6.2, 6.4);
    }

    // Alpine Pine Trees
    for (const [tx, tz, sc] of [
      [-20, 34, 1.1], [20, 34, 1.0], [-18, 12, 1.15], [18, 12, 0.95],
      [-22, -32, 1.2], [22, -32, 1.1], [-18, -46, 1.0], [18, -46, 1.15]
    ]) {
      this.root.add(this.treeBuilder.createPineTree(tx, tz, sc));
      this.collision.addCircle(tx, tz, 0.55);
    }

    // Heated Stone Shelters
    this._addShelter(-7.5, 18, 4.8, 4.2, 'fv_shelter_1', 'frostvale');
    this._addShelter(8.0, -34, 4.8, 4.2, 'fv_shelter_2', 'frostvale');

    // Perimeter cliffs & Ice Gates
    this._addStoneWall(-33, -30, 1.6, 148, 2.8, 0x3b4963);
    this._addStoneWall(33, -30, 1.6, 148, 2.8, 0x3b4963);
    this._addStoneWall(0, 42, 66, 1.4, 2.2, 0x3b4963);
    this._addStoneWall(0, -100, 66, 1.4, 2.6, 0x3b4963);

    this._addGate('gate_fv_bridge', 0, -6, 7.6, 0x56a3d9, 0x7fd4ff);
    this._addStoneWall(-18, -49, 28, 1.4, 2.2, 0x3b4963);
    this._addStoneWall(18, -49, 28, 1.4, 2.2, 0x3b4963);
    this._addGate('gate_fv_summit', 0, -49, 9.0, 0x56a3d9, 0x7fd4ff);

    this._addSummitAndBeacon({ z: -80, height: 4.0, rampStart: -52, rampEnd: -77, stoneHex: 0x5a6a85, flameHex: 0xffc65c });
    this._buildCelebrationFlames(0x9be2ff);

    // Stage 1-3 Frostvale restoration props (warm snow-side torches & summit ridge beacons)
    const frostTorchMat = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff7b00, emissiveIntensity: 1.4 });
    for (const [fx, fz] of [[-4.8, 22], [4.8, 12], [-4.8, -32], [4.8, -38]]) {
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), frostTorchMat);
      ember.position.set(fx, 1.4, fz);
      this.root.add(ember);
      this._registerStageProp(fx > 0 ? 2 : 1, ember);
    }
    const snowGuideMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.72 });
    for (let z = -52; z >= -74; z -= 5.5) {
      const marker = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), snowGuideMat);
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(0, this.getGroundY(z) + 0.08, z);
      this.root.add(marker);
      this._registerStageProp(3, marker);
    }

    // 12 Frostvale Lamps:
    // Puzzle 1: fv_4 & fv_5 melt ice gate_fv_bridge and reveal safe-path bridge lamps fv_6 & fv_7
    // Puzzle 2: Alpine Star sequence fv_8 (Ice Blue) -> fv_9 (Gold) -> fv_10 (Emerald) melts gate_fv_summit
    this._addLamp({ id: 'fv_1', levelId: 2, x: -3.5, z: 31 });
    this._addLamp({ id: 'fv_2', levelId: 2, x: 3.5, z: 26 });
    this._addLamp({ id: 'fv_3', levelId: 2, x: -5.5, z: 14 });
    this._addLamp({ id: 'fv_4', levelId: 2, x: -6.5, z: -2, puzzleTag: 'fv_bridge_crystal', symbolColor: 0x7fd4ff });
    this._addLamp({ id: 'fv_5', levelId: 2, x: 6.5, z: -2, puzzleTag: 'fv_bridge_crystal', symbolColor: 0x7fd4ff });
    this._addLamp({ id: 'fv_6', levelId: 2, x: 0, y: 0.12, z: -17, puzzleTag: 'fv_snow_path', symbolColor: 0xffe082, hiddenUntilReveal: true });
    this._addLamp({ id: 'fv_7', levelId: 2, x: 0, z: -30, puzzleTag: 'fv_snow_path', symbolColor: 0xffe082, hiddenUntilReveal: true });
    this._addLamp({ id: 'fv_8', levelId: 2, x: -10, z: -38, puzzleTag: 'fv_seq_1', symbolColor: 0x7fd4ff });
    this._addLamp({ id: 'fv_9', levelId: 2, x: 10, z: -38, puzzleTag: 'fv_seq_2', symbolColor: 0xffb830 });
    this._addLamp({ id: 'fv_10', levelId: 2, x: 0, z: -45, puzzleTag: 'fv_seq_3', symbolColor: 0x69e08a });
    this._addLamp({ id: 'fv_11', levelId: 2, x: -4.0, y: 1.1, z: -59 });
    this._addLamp({ id: 'fv_12', levelId: 2, x: 4.0, y: 2.7, z: -69 });

    // 3 Frost Shards
    this._addRelic('fv_relic_1', -24, 0, 8, 0x9de6ff, 0x4cc4ff);
    this._addRelic('fv_relic_2', 24, 0, 6, 0x9de6ff, 0x4cc4ff);
    this._addRelic('fv_relic_3', -22, 0, -42, 0x9de6ff, 0x4cc4ff);
  }

  // =========================================================================
  // WORLD 3: MISTWOOD – THE HIDDEN GLOW
  // =========================================================================
  _buildMistwood() {
    const forestFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 225),
      new THREE.MeshStandardMaterial({ color: 0x132621, roughness: 0.96 })
    );
    forestFloor.rotation.x = -Math.PI / 2;
    forestFloor.position.set(0, 0, -40);
    forestFloor.receiveShadow = true;
    this.root.add(forestFloor);

    // Winding teal stream across z = -12 and wooden bridge
    const stream = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 9.5),
      new THREE.MeshStandardMaterial({
        color: 0x145e5b,
        emissive: 0x0b2e2d,
        roughness: 0.18,
        metalness: 0.3
      })
    );
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(0, 0.03, -12);
    this.root.add(stream);
    this.animatedWater.push(stream);
    this.collision.addBox(-19.5, -12, 31, 9.5);
    this.collision.addBox(19.5, -12, 31, 9.5);

    const woodBridge = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.28, 11.2),
      new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.85 })
    );
    woodBridge.position.set(0, 0.14, -12);
    woodBridge.castShadow = true;
    this.root.add(woodBridge);

    // Stylized glowing waterfall on West cliff
    const cliff = this._addStoneWall(-29, -12, 4.5, 11, 7.5, 0x263834);
    const waterfall = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 7.0),
      new THREE.MeshStandardMaterial({ color: 0x45b8ad, emissive: 0x1f6e68, roughness: 0.2, transparent: true, opacity: 0.85 })
    );
    waterfall.rotation.y = Math.PI / 2;
    waterfall.position.set(-26.6, 3.6, -12);
    this.root.add(cliff, waterfall);

    // Forest Cottages & Ancient Courtyard Stones
    for (const [hx, hz, rot] of [
      [-13, 25, Math.PI / 2],
      [13, 23, -Math.PI / 2],
      [-14, -32, Math.PI / 2],
      [14, -32, -Math.PI / 2]
    ]) {
      const h = this.houseBuilder.createHouse({ width: 5.8, depth: 4.8, rotationY: rot, theme: 'mistwood', worldZ: hz });
      h.position.set(hx, 0, hz);
      this.root.add(h);
      this.collision.addBox(hx, hz, 6.0, 6.2);
    }

    // Ancient Forest Canopy Trees
    for (const [tx, tz, sc] of [
      [-18, 34, 1.15], [18, 34, 1.1], [-21, 8, 1.2], [21, 8, 1.05],
      [-19, -24, 1.15], [19, -24, 1.2], [-22, -45, 1.25], [22, -45, 1.15]
    ]) {
      this.root.add(this.treeBuilder.createShadeTree(tx, tz, sc, true));
      this.collision.addCircle(tx, tz, 0.72);
    }

    // Shelters
    this._addShelter(0, 14, 4.8, 4.2, 'mw_shelter_1', 'mistwood');
    this._addShelter(0, -34, 4.8, 4.2, 'mw_shelter_2', 'mistwood');

    // Secret glowing stepping stones revealed by Stage 2
    const secretGroup = new THREE.Group();
    const stepStoneMat = new THREE.MeshStandardMaterial({
      color: 0x5be8ba,
      emissive: 0x2aa882,
      emissiveIntensity: 0.6,
      roughness: 0.5
    });
    for (let z = -22; z >= -46; z -= 6) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.08, 12), stepStoneMat);
      disc.position.set(0, 0.04, z);
      secretGroup.add(disc);
    }
    secretGroup.visible = false;
    this.root.add(secretGroup);
    this.secretPaths.push({ tag: 'mw_spirit_path', group: secretGroup });

    // Perimeter & Sanctuary Gate
    this._addStoneWall(-33, -32, 1.4, 152, 2.4, 0x283b36);
    this._addStoneWall(33, -32, 1.4, 152, 2.4, 0x283b36);
    this._addStoneWall(0, 42, 66, 1.4, 2.0, 0x283b36);
    this._addStoneWall(0, -102, 66, 1.4, 2.6, 0x283b36);
    this._addStoneWall(-18, -50, 28, 1.4, 2.2, 0x283b36);
    this._addStoneWall(18, -50, 28, 1.4, 2.2, 0x283b36);
    this._addGate('gate_mw_sanctuary', 0, -50, 9.0, 0x1d544b, 0x4de0b8);

    this._addSummitAndBeacon({ z: -82, height: 3.8, rampStart: -53, rampEnd: -79, stoneHex: 0x3b4f48, flameHex: 0x73f2c4 });
    this._buildCelebrationFlames(0x88ffd2);

    // Stage 1-3 Mistwood restoration props (luminous forest blossoms & sanctuary stepping beacons)
    const blossomMat = new THREE.MeshStandardMaterial({ color: 0x7af5cc, emissive: 0x34d19f, emissiveIntensity: 1.3 });
    for (const [bx, bz, st] of [[-7, 20, 1], [7, 14, 1], [-8, -22, 2], [8, -28, 2]]) {
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), blossomMat);
      glow.position.set(bx, 0.45, bz);
      this.root.add(glow);
      this._registerStageProp(st, glow);
    }
    const mistGuideMat = new THREE.MeshBasicMaterial({ color: 0x9bffdc, transparent: true, opacity: 0.72 });
    for (let z = -53; z >= -76; z -= 5.5) {
      const marker = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), mistGuideMat);
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(0, this.getGroundY(z) + 0.08, z);
      this.root.add(marker);
      this._registerStageProp(3, marker);
    }

    // 12 Mistwood Lamps:
    // Puzzle 1 (mw_grove_reveal): mw_3 & mw_4 reveal hidden stream lanterns mw_5 & mw_6
    // Puzzle 2 (3-stage Spirit Cascade): mw_7, mw_8 -> reveal mw_9, mw_10 -> opens gate_mw_sanctuary + spirit path
    this._addLamp({ id: 'mw_1', levelId: 3, x: -3.5, z: 31 });
    this._addLamp({ id: 'mw_2', levelId: 3, x: 3.5, z: 26 });
    this._addLamp({ id: 'mw_3', levelId: 3, x: -7.5, z: 6, puzzleTag: 'mw_grove_hub', symbolColor: 0x62f2c3 });
    this._addLamp({ id: 'mw_4', levelId: 3, x: 7.5, z: 6, puzzleTag: 'mw_grove_hub', symbolColor: 0x62f2c3 });
    this._addLamp({ id: 'mw_5', levelId: 3, x: -4.5, z: -3, puzzleTag: 'mw_grove_hidden', symbolColor: 0xffd166, hiddenUntilReveal: true });
    this._addLamp({ id: 'mw_6', levelId: 3, x: 4.5, z: -3, puzzleTag: 'mw_grove_hidden', symbolColor: 0xffd166, hiddenUntilReveal: true });
    this._addLamp({ id: 'mw_7', levelId: 3, x: -11, z: -24, puzzleTag: 'mw_cascade_1', symbolColor: 0xffb347 });
    this._addLamp({ id: 'mw_8', levelId: 3, x: 11, z: -24, puzzleTag: 'mw_cascade_1', symbolColor: 0xffb347 });
    this._addLamp({ id: 'mw_9', levelId: 3, x: -7, z: -43, puzzleTag: 'mw_cascade_2', symbolColor: 0x60d5ff, hiddenUntilReveal: true });
    this._addLamp({ id: 'mw_10', levelId: 3, x: 7, z: -43, puzzleTag: 'mw_cascade_2', symbolColor: 0x60d5ff, hiddenUntilReveal: true });
    this._addLamp({ id: 'mw_11', levelId: 3, x: -4.0, y: 1.0, z: -60 });
    this._addLamp({ id: 'mw_12', levelId: 3, x: 4.0, y: 2.5, z: -71 });

    // 3 Forest Wisps
    this._addRelic('mw_relic_1', -24, 0, 18, 0x72ffd4, 0x25d9a3);
    this._addRelic('mw_relic_2', 24, 0, 18, 0x72ffd4, 0x25d9a3);
    this._addRelic('mw_relic_3', 22, 0, -34, 0x72ffd4, 0x25d9a3);
  }

  revealSecretPath(tag) {
    for (const p of this.secretPaths) {
      if (p.tag === tag) p.group.visible = true;
    }
  }

  igniteGrandBeacon(tierStage = 3) {
    if (!this.grandBeacon) return false;
    const wasLit = this.grandBeacon.lit;
    this.grandBeacon.lit = true;
    this.grandBeacon.flame.visible = true;
    if (tierStage >= 2) {
      for (const f of this.grandBeacon.tier2Flames || []) f.visible = true;
    }
    if (tierStage >= 3) {
      for (const f of this.grandBeacon.tier1Flames || []) f.visible = true;
      this.grandBeacon.lightPillar.visible = true;
      this.grandBeacon.pillarAlpha = 0.42;
      this.grandBeacon.waveRing.visible = true;
      this.grandBeacon.waveProgress = 0.01;
    }
    this.grandBeacon.light.intensity = 18;
    return !wasLit;
  }

  /**
   * Triggers a wide expanding golden light wave sweeping across the entire town after boss defeat.
   */
  triggerTownLightWave() {
    if (!this.grandBeacon) return;
    this.grandBeacon.waveRing.visible = true;
    this.grandBeacon.waveProgress = 0.01;
    this.grandBeacon.waveScaleMax = 115;
  }

  /**
   * Progressively illuminates lamps, festival flames, and house windows from north to south
   * as `waveFrontZ` sweeps from the Great Sacred Agal (-77) down through the town (+40).
   */
  applyWavefrontIllumination(waveFrontZ) {
    const startZ = this.grandBeacon ? this.grandBeacon.z : -77;
    const spanProgress = Math.max(0, Math.min(1, (waveFrontZ - startZ) / 118));

    if (this.celebrationFlames) {
      this.celebrationFlames.visible = spanProgress > 0.02;
      this.celebrationFlames.count = Math.floor(spanProgress * 140);
    }

    this.houseBuilder.setWavefrontWarmth(waveFrontZ, 2.05);

    for (const lamp of this.lamps) {
      if (lamp.z <= waveFrontZ) {
        if (!lamp.lit) lamp.ignite(false);
        lamp.flameMat.emissiveIntensity = 3.5;
        lamp.groundPool.scale.setScalar(1.35);
        lamp.groundPool.material.opacity = 0.44;
      }
    }
  }

  applyQuality(lampLightStep = 1) {
    for (let i = 0; i < this.lamps.length; i++) {
      const allowed = Number.isFinite(lampLightStep) ? i % lampLightStep === 0 : false;
      this.lamps[i].setLightAllowed(allowed);
    }
  }

  update(dt, windVector, windIntensity) {
    this._time += dt;
    this.treeBuilder.update(this._time, windVector, windIntensity);

    if (this.transferAnim && this.transferOrb) {
      this.transferAnim.t += dt;
      const p = Math.min(1, this.transferAnim.t / this.transferAnim.duration);
      this.transferOrb.position.lerpVectors(this.transferAnim.from, this.transferAnim.to, p);
      this.transferOrb.position.y += Math.sin(p * Math.PI) * 0.65;
      if (p >= 1) {
        this.transferOrb.visible = false;
        this.transferAnim = null;
      }
    }

    // Update upward/converging golden energy streams
    for (let i = this.energyStreams.length - 1; i >= 0; i--) {
      const s = this.energyStreams[i];
      s.t += dt;
      const p = Math.min(1, s.t / s.duration);
      s.mesh.position.lerpVectors(s.from, s.to, p);
      s.mesh.position.y += Math.sin(p * Math.PI) * s.arcHeight;
      if (p >= 1) {
        this.root.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        this.energyStreams.splice(i, 1);
        s.onArrive?.();
      }
    }

    for (const lamp of this.lamps) {
      lamp.update(dt, windIntensity);
    }

    for (const relic of this.relics) {
      if (!relic.collected) {
        relic.orb.rotation.y += dt * 1.8;
        relic.orb.position.y = 0.85 + Math.sin(this._time * 2.6) * 0.14;
      }
    }

    if (this.grandBeacon?.lit) {
      const pulse = 1 + Math.sin(this._time * 7) * 0.12;
      this.grandBeacon.flame.scale.set(1, pulse, 1);
      this.grandBeacon.light.intensity = 17 + Math.sin(this._time * 9) * 2.5;
      if (this.grandBeacon.lightPillar.visible) {
        this.grandBeacon.lightPillar.material.opacity =
          this.grandBeacon.pillarAlpha * (0.85 + Math.sin(this._time * 6) * 0.15);
      }
      if (this.grandBeacon.waveRing.visible && this.grandBeacon.waveProgress > 0) {
        this.grandBeacon.waveProgress += dt * 0.34;
        const wp = this.grandBeacon.waveProgress;
        const maxScale = this.grandBeacon.waveScaleMax || 48;
        this.grandBeacon.waveRing.scale.setScalar(1 + wp * maxScale);
        this.grandBeacon.waveRing.material.opacity = Math.max(0, 0.78 * (1 - wp));
        if (wp >= 1) {
          this.grandBeacon.waveRing.visible = false;
          this.grandBeacon.waveProgress = 0;
          this.grandBeacon.waveScaleMax = 48;
        }
      }
    }
  }
}
