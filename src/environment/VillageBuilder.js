import * as THREE from 'three';
import { HouseBuilder } from './HouseBuilder.js';
import { TreeBuilder } from './Tree.js';
import { AgalLamp } from './Lamp.js';

/**
 * Builds the continuous low-poly 3D Tamil village world across all 3 stages + Sacred Hill:
 * - Level 1: The Forgotten Street
 * - Level 2: The Wind's Trial
 * - Level 3: The Hidden Village
 * - Final Sequence: The Sacred Hill & Mahadeepam Beacon
 */
export class VillageBuilder {
  constructor(scene, collisionSystem) {
    this.scene = scene;
    this.collision = collisionSystem;
    this.houseBuilder = new HouseBuilder();
    this.treeBuilder = new TreeBuilder();

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.lamps = [];
    this.gates = new Map(); // id -> { mesh, barrierId }
    this.relics = []; // { id, mesh, x, y, z, collected }
    this.secretPaths = []; // { tag, group }
    this.clueStones = [];
    this.mahadeepam = null;
    this.celebrationFlames = null;
    this.pondWater = null;
    this._time = 0;

    this._buildTerrainAndPaths();
    this._buildLevel1Street();
    this._buildLevel2Courtyard();
    this._buildLevel3HiddenVillage();
    this._buildSacredHill();
    this._buildCelebrationLights();
  }

  _createKolamTexture(variant = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(246, 238, 220, 0.85)';
    ctx.lineWidth = 4;
    ctx.translate(128, 128);

    const petals = variant === 0 ? 8 : 6;
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(34, -56, 0, -98);
      ctx.quadraticCurveTo(-34, -56, 0, -18);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(255, 198, 92, 0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    for (let r = 0; r < petals; r++) {
      const a = (r * Math.PI * 2) / petals;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 62, Math.sin(a) * 62, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _addKolam(x, z, size = 2.6, variant = 0) {
    const mat = new THREE.MeshBasicMaterial({
      map: this._createKolamTexture(variant),
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.025, z);
    this.root.add(mesh);
  }

  _addShelterPavilion(x, z, width = 5.4, depth = 4.6, id = 'shelter') {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.16, depth),
      new THREE.MeshStandardMaterial({ color: 0x625a6c, roughness: 0.9 })
    );
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    group.add(floor);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.74, 1.4, 4),
      new THREE.MeshStandardMaterial({ color: 0xa44b30, roughness: 0.78 })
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

    // Warm sanctuary glow indicator on floor
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.7, 24),
      new THREE.MeshBasicMaterial({
        color: 0x7ae2b3,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.17;
    group.add(ring);

    this.root.add(group);
    this.collision.addShelter(x, z, width - 0.3, depth - 0.3, id);
  }

  _addStoneWall(x, z, w, d, h = 1.4, id = null) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: 0x4c4a5e, roughness: 0.92 })
    );
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    this.collision.addBox(x, z, w, d, id, true);
    return mesh;
  }

  _addGate(id, x, z, width = 8.5) {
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

    // Translucent dark-indigo wind/stone barrier that lowers/dissolves when unlocked
    const barrier = new THREE.Mesh(
      new THREE.BoxGeometry(width, 2.6, 0.55),
      new THREE.MeshStandardMaterial({
        color: 0x263268,
        emissive: 0x3b58b8,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.72,
        roughness: 0.4
      })
    );
    barrier.position.set(0, 1.3, 0);
    group.add(barrier);

    const barrierId = `barrier_${id}`;
    this.collision.addBox(x, z, width, 0.8, barrierId, true);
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

  _addRelic(id, x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe27a,
        emissive: 0xffaa22,
        emissiveIntensity: 1.8,
        metalness: 0.5,
        roughness: 0.25
      })
    );
    orb.position.y = 0.85;
    group.add(orb);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.52, 20),
      new THREE.MeshBasicMaterial({
        color: 0xffcf60,
        transparent: true,
        opacity: 0.45,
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

  _buildTerrainAndPaths() {
    // Rich dark earthy village ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 260),
      new THREE.MeshStandardMaterial({ color: 0x1e1d28, roughness: 0.96 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -64);
    ground.receiveShadow = true;
    this.root.add(ground);

    // Main village stone-sand pathway from South Gate (z=+42) to Sacred Hill base (z=-126)
    const pathMat = new THREE.MeshStandardMaterial({ color: 0x3b3337, roughness: 0.92 });
    const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 170), pathMat);
    mainRoad.position.set(0, 0.02, -41);
    mainRoad.receiveShadow = true;
    this.root.add(mainRoad);

    // Level 1 courtyard plaza
    const plaza1 = new THREE.Mesh(new THREE.CircleGeometry(7.2, 24), pathMat);
    plaza1.rotation.x = -Math.PI / 2;
    plaza1.position.set(0, 0.025, 14);
    plaza1.receiveShadow = true;
    this.root.add(plaza1);

    // Level 2 courtyard circle
    const plaza2 = new THREE.Mesh(new THREE.BoxGeometry(36, 0.04, 30), pathMat);
    plaza2.position.set(0, 0.02, -31);
    plaza2.receiveShadow = true;
    this.root.add(plaza2);

    // Level 3 central stone court
    const plaza3 = new THREE.Mesh(new THREE.BoxGeometry(28, 0.04, 34), pathMat);
    plaza3.position.set(0, 0.02, -85);
    plaza3.receiveShadow = true;
    this.root.add(plaza3);

    // Distant scenic hills in the background
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x16192c, roughness: 0.95 });
    for (const [hx, hz, hr, hh] of [
      [-48, -155, 28, 16],
      [46, -158, 30, 18],
      [-55, -75, 24, 11],
      [56, -42, 26, 12]
    ]) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 7), hillMat);
      hill.position.set(hx, hh / 2 - 0.5, hz);
      this.root.add(hill);
    }
  }

  _buildLevel1Street() {
    // Traditional Tamil tiled-roof houses along Forgotten Street
    const houseConfigs = [
      { x: -12, z: 32, w: 6.5, d: 5.2, rot: Math.PI / 2 },
      { x: 12, z: 30, w: 6.2, d: 5.0, rot: -Math.PI / 2 },
      { x: -12.5, z: 16, w: 6.4, d: 5.2, rot: Math.PI / 2 },
      { x: 12.5, z: 6, w: 6.2, d: 5.2, rot: -Math.PI / 2 },
      { x: -12, z: 2, w: 6.0, d: 5.0, rot: Math.PI / 2 }
    ];

    for (const hc of houseConfigs) {
      const h = this.houseBuilder.createHouse({
        width: hc.w,
        depth: hc.d,
        rotationY: hc.rot,
        levelId: 1
      });
      h.position.set(hc.x, 0, hc.z);
      this.root.add(h);
      this.collision.addBox(hc.x, hc.z, hc.d + 1.2, hc.w + 0.6);
    }

    // Kolam floor art in front of homes & courtyard
    this._addKolam(-6.2, 32, 2.5, 0);
    this._addKolam(6.2, 30, 2.5, 1);
    this._addKolam(0, 14, 3.8, 0);
    this._addKolam(-6.2, 2, 2.4, 1);

    // Village Water Tank / Temple Pond (East of courtyard)
    const pondGroup = new THREE.Group();
    pondGroup.position.set(16, 0, 18);
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.45, 8.4),
      new THREE.MeshStandardMaterial({ color: 0x57546a, roughness: 0.9 })
    );
    rim.position.y = 0.22;
    pondGroup.add(rim);

    this.pondWater = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 7.0),
      new THREE.MeshStandardMaterial({
        color: 0x16385c,
        emissive: 0x0b1f38,
        roughness: 0.18,
        metalness: 0.35
      })
    );
    this.pondWater.rotation.x = -Math.PI / 2;
    this.pondWater.position.y = 0.46;
    pondGroup.add(this.pondWater);
    this.root.add(pondGroup);
    this.collision.addBox(16, 18, 8.4, 8.4);

    // Entrance Thoranam decorative arch near spawn
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, 39);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3922, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6833, roughness: 0.75 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 8), woodMat);
    p1.position.set(-4.2, 1.9, 0);
    const p2 = p1.clone();
    p2.position.x = 4.2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 0.32), woodMat);
    beam.position.set(0, 3.7, 0);
    archGroup.add(p1, p2, beam);
    for (let i = -3.2; i <= 3.2; i += 0.8) {
      const festoon = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 5), leafMat);
      festoon.rotation.x = Math.PI;
      festoon.position.set(i, 3.35, 0);
      archGroup.add(festoon);
    }
    this.root.add(archGroup);
    this.collision.addCircle(-4.2, 39, 0.3);
    this.collision.addCircle(4.2, 39, 0.3);

    // Coconut palms & shade trees
    for (const [tx, tz] of [
      [-19, 36],
      [19, 35],
      [-21, 10],
      [21, 10],
      [-18, -2]
    ]) {
      this.root.add(this.treeBuilder.createCoconutPalm(tx, tz, 5.6, tx < 0 ? 0.14 : -0.14));
      this.collision.addCircle(tx, tz, 0.45);
    }

    // Shelters in Level 1
    this._addShelterPavilion(-6.8, 24, 4.6, 4.0, 'shelter_l1_south');
    this._addShelterPavilion(6.8, 0, 4.6, 4.0, 'shelter_l1_north');

    // Perimeter stone walls for Level 1
    this._addStoneWall(-27, 18, 1.2, 54);
    this._addStoneWall(27, 18, 1.2, 54);
    this._addStoneWall(0, 44, 54, 1.2);
    this._addStoneWall(-16.5, -7, 22, 1.2);
    this._addStoneWall(16.5, -7, 22, 1.2);
    this._addGate('gate_l1_l2', 0, -7, 10.5);

    // 10 Level 1 Lamps (includes Network 1 Puzzle: Central Hub l1_5 reveals hidden twin wing lamps l1_6 & l1_7)
    this._addLamp({ id: 'l1_1', levelId: 1, x: -3.5, z: 34 });
    this._addLamp({ id: 'l1_2', levelId: 1, x: 3.5, z: 31 });
    this._addLamp({ id: 'l1_3', levelId: 1, x: -4.2, z: 24 });
    this._addLamp({ id: 'l1_4', levelId: 1, x: 9.8, z: 18 });
    this._addLamp({
      id: 'l1_5',
      levelId: 1,
      x: 0,
      z: 14,
      puzzleTag: 'net1_hub',
      symbolColor: 0xffc857
    });
    this._addLamp({
      id: 'l1_6',
      levelId: 1,
      x: -5.5,
      z: 14,
      puzzleTag: 'net1_wing',
      symbolColor: 0xffc857,
      hiddenUntilReveal: true
    });
    this._addLamp({
      id: 'l1_7',
      levelId: 1,
      x: 5.5,
      z: 14,
      puzzleTag: 'net1_wing',
      symbolColor: 0xffc857,
      hiddenUntilReveal: true
    });
    this._addLamp({ id: 'l1_8', levelId: 1, x: -4.5, z: 4 });
    this._addLamp({ id: 'l1_9', levelId: 1, x: 4.5, z: 1 });
    this._addLamp({ id: 'l1_10', levelId: 1, x: 0, z: -3.5 });
  }

  _buildLevel2Courtyard() {
    // Open windy courtyard houses along outer edges
    for (const [hx, hz, rot] of [
      [-24, -22, Math.PI / 2],
      [24, -22, -Math.PI / 2],
      [-24, -40, Math.PI / 2],
      [24, -40, -Math.PI / 2]
    ]) {
      const h = this.houseBuilder.createHouse({ width: 6.0, depth: 4.8, rotationY: rot, levelId: 2 });
      h.position.set(hx, 0, hz);
      this.root.add(h);
      this.collision.addBox(hx, hz, 6.0, 6.5);
    }

    // Safe Shelter Mandapams across windy courtyard
    this._addShelterPavilion(-12, -20, 5.0, 4.4, 'shelter_l2_sw');
    this._addShelterPavilion(12, -31, 5.0, 4.4, 'shelter_l2_e');
    this._addShelterPavilion(-11, -44, 5.0, 4.4, 'shelter_l2_nw');

    // Wind-bent coconut palms
    for (const [tx, tz] of [
      [-17, -14],
      [18, -15],
      [-18, -32],
      [19, -46],
      [0, -31]
    ]) {
      if (tx === 0 && tz === -31) {
        // Central sacred neem tree in Level 2 courtyard
        this.root.add(this.treeBuilder.createShadeTree(0, -31, 1.15));
        this.collision.addCircle(0, -31, 0.75);
      } else {
        this.root.add(this.treeBuilder.createCoconutPalm(tx, tz, 6.1, 0.22));
        this.collision.addCircle(tx, tz, 0.45);
      }
    }

    this._addKolam(0, -24, 3.2, 1);
    this._addKolam(0, -38, 3.2, 0);

    // Level 2 perimeter & North Gate
    this._addStoneWall(-33, -31, 1.2, 50);
    this._addStoneWall(33, -31, 1.2, 50);
    this._addStoneWall(-19, -56, 28, 1.2);
    this._addStoneWall(19, -56, 28, 1.2);
    this._addGate('gate_l2_l3', 0, -56, 10);

    // 8 Level 2 Lamps
    // Includes Network 2 Sequence Puzzle: Sun (Gold, East) -> Breeze (Cyan, West) -> Leaf (Emerald, North)
    this._addLamp({ id: 'l2_1', levelId: 2, x: -5, z: -14 });
    this._addLamp({ id: 'l2_2', levelId: 2, x: 5, z: -14 });
    this._addLamp({
      id: 'l2_3',
      levelId: 2,
      x: 15,
      z: -24,
      puzzleTag: 'net2_step1',
      symbolColor: 0xffb830 // 1st: Sun (Gold)
    });
    this._addLamp({
      id: 'l2_4',
      levelId: 2,
      x: -15,
      z: -31,
      puzzleTag: 'net2_step2',
      symbolColor: 0x60d5ff // 2nd: Breeze (Cyan)
    });
    this._addLamp({
      id: 'l2_5',
      levelId: 2,
      x: 0,
      z: -44,
      puzzleTag: 'net2_step3',
      symbolColor: 0x69e08a // 3rd: Leaf (Emerald)
    });
    this._addLamp({ id: 'l2_6', levelId: 2, x: -12, z: -48 });
    this._addLamp({ id: 'l2_7', levelId: 2, x: 12, z: -48 });
    this._addLamp({ id: 'l2_8', levelId: 2, x: 0, z: -52 });
  }

  _buildLevel3HiddenVillage() {
    // Ancient stone houses & moss-draped ruins
    for (const [hx, hz, rot] of [
      [-23, -72, Math.PI / 2],
      [23, -72, -Math.PI / 2],
      [-23, -96, Math.PI / 2],
      [23, -96, -Math.PI / 2]
    ]) {
      const h = this.houseBuilder.createHouse({ width: 5.8, depth: 4.8, rotationY: rot, levelId: 3 });
      h.position.set(hx, 0, hz);
      this.root.add(h);
      this.collision.addBox(hx, hz, 6.0, 6.4);
    }

    // Shelter sanctuaries
    this._addShelterPavilion(0, -76, 4.8, 4.2, 'shelter_l3_south');
    this._addShelterPavilion(0, -98, 4.8, 4.2, 'shelter_l3_north');

    // Old banyan / shade trees
    for (const [tx, tz] of [
      [-15, -66],
      [15, -66],
      [-16, -86],
      [16, -86],
      [-15, -104],
      [15, -104]
    ]) {
      this.root.add(this.treeBuilder.createShadeTree(tx, tz, 1.05));
      this.collision.addCircle(tx, tz, 0.72);
    }

    // Hidden glow stepping stones revealed when Network 3 advances
    const secretGroup = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      emissive: 0xffa732,
      emissiveIntensity: 0.45,
      roughness: 0.6
    });
    for (let z = -80; z >= -110; z -= 5) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.08, 12), stoneMat);
      disc.position.set(0, 0.04, z);
      secretGroup.add(disc);
    }
    secretGroup.visible = false;
    this.root.add(secretGroup);
    this.secretPaths.push({ tag: 'net3_path', group: secretGroup });

    // Level 3 perimeter & Gate to Sacred Hill
    this._addStoneWall(-35, -86, 1.2, 58);
    this._addStoneWall(35, -86, 1.2, 58);
    this._addStoneWall(-20, -115, 30, 1.2);
    this._addStoneWall(20, -115, 30, 1.2);
    this._addGate('gate_l3_final', 0, -115, 10);

    // 8 Level 3 Lamps forming 3-Stage Network 3 Puzzle
    // Stage 1: Outer Shrines (l3_1, l3_2) -> reveals Stage 2 Inner Grove Lamps (l3_3, l3_4)
    // Stage 2: Inner Grove Lamps -> reveals Stage 3 Bridge Keepers (l3_5, l3_6) + secret path
    // Stage 3: Bridge Keepers -> unlocks Sacred Hill Gate + final pair (l3_7, l3_8)
    this._addLamp({ id: 'l3_1', levelId: 3, x: -11, z: -69, puzzleTag: 'net3_s1', symbolColor: 0xffb347 });
    this._addLamp({ id: 'l3_2', levelId: 3, x: 11, z: -69, puzzleTag: 'net3_s1', symbolColor: 0xffb347 });
    this._addLamp({
      id: 'l3_3',
      levelId: 3,
      x: -11,
      z: -86,
      puzzleTag: 'net3_s2',
      symbolColor: 0x76d6ff,
      hiddenUntilReveal: true
    });
    this._addLamp({
      id: 'l3_4',
      levelId: 3,
      x: 11,
      z: -86,
      puzzleTag: 'net3_s2',
      symbolColor: 0x76d6ff,
      hiddenUntilReveal: true
    });
    this._addLamp({
      id: 'l3_5',
      levelId: 3,
      x: -6,
      z: -105,
      puzzleTag: 'net3_s3',
      symbolColor: 0xffdf6b,
      hiddenUntilReveal: true
    });
    this._addLamp({
      id: 'l3_6',
      levelId: 3,
      x: 6,
      z: -105,
      puzzleTag: 'net3_s3',
      symbolColor: 0xffdf6b,
      hiddenUntilReveal: true
    });
    this._addLamp({ id: 'l3_7', levelId: 3, x: -4.2, z: -111 });
    this._addLamp({ id: 'l3_8', levelId: 3, x: 4.2, z: -111 });

    // 3 Collectible Brass Oil Relics in Level 3 alcoves
    this._addRelic('relic_1', -26, 0, -84);
    this._addRelic('relic_2', 26, 0, -84);
    this._addRelic('relic_3', 0, 0, -108);
  }

  _buildSacredHill() {
    // Ascending stepped stone ramp from z=-126 (y=0) to z=-162 (y=4.5)
    const stepMat = new THREE.MeshStandardMaterial({ color: 0x565166, roughness: 0.88 });
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const z = -126 - t * 36;
      const y = t * 4.5;
      const step = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 2.5), stepMat);
      step.position.set(0, y - 0.15, z);
      step.receiveShadow = true;
      step.castShadow = true;
      this.root.add(step);
    }

    // Summit platform at (0, 4.5, -165)
    const summit = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 14, 4.8, 12), stepMat);
    summit.position.set(0, 2.1, -164);
    summit.receiveShadow = true;
    this.root.add(summit);

    // Side boundaries for Sacred Hill
    this._addStoneWall(-22, -144, 1.2, 58);
    this._addStoneWall(22, -144, 1.2, 58);
    this._addStoneWall(0, -173, 44, 1.2);

    // 4 Sacred Hill Approach Lamps
    this._addLamp({ id: 'l4_1', levelId: 4, x: -4.2, y: 0.6, z: -131 });
    this._addLamp({ id: 'l4_2', levelId: 4, x: 4.2, y: 1.7, z: -140 });
    this._addLamp({ id: 'l4_3', levelId: 4, x: -4.2, y: 2.9, z: -149 });
    this._addLamp({ id: 'l4_4', levelId: 4, x: 4.2, y: 4.0, z: -158 });

    // Grand Mahadeepam Beacon at (0, 4.5, -165)
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0, 4.5, -165);

    const baseTier = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.7, 0.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x675f78, roughness: 0.85 })
    );
    baseTier.position.y = 0.4;
    beaconGroup.add(baseTier);

    const brassBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 0.95, 1.05, 16),
      new THREE.MeshStandardMaterial({ color: 0xd9a13b, metalness: 0.78, roughness: 0.28 })
    );
    brassBowl.position.y = 1.25;
    brassBowl.castShadow = true;
    beaconGroup.add(brassBowl);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 2.4, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffb324,
        emissive: 0xff7700,
        emissiveIntensity: 3.2,
        roughness: 0.15
      })
    );
    flame.position.y = 2.65;
    flame.visible = false;
    beaconGroup.add(flame);

    const beaconLight = new THREE.PointLight(0xffad38, 0, 48, 1.2);
    beaconLight.position.set(0, 3.6, 0);
    beaconGroup.add(beaconLight);

    this.root.add(beaconGroup);
    this.collision.addCircle(0, -165, 2.2);
    this.mahadeepam = { group: beaconGroup, flame, light: beaconLight, lit: false, x: 0, y: 4.5, z: -165 };
  }

  _buildCelebrationLights() {
    // 180 instanced tiny celebratory Agal flames along roofs, paths, and courtyards — unlocked at Victory!
    const count = 180;
    const geo = new THREE.ConeGeometry(0.11, 0.34, 6);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffc84d });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.visible = false;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 40 - (i / count) * 195;
      const x = side * (3.6 + (i % 7) * 1.4);
      const y = z < -126 ? Math.min(4.5, ((-126 - z) / 36) * 4.5) + 0.35 : 0.35 + (i % 3 === 0 ? 3.2 : 0);
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.root.add(inst);
    this.celebrationFlames = inst;
  }

  revealSecretPath(tag) {
    for (const p of this.secretPaths) {
      if (p.tag === tag) p.group.visible = true;
    }
  }

  applyQuality(lampLightStep = 1) {
    for (let i = 0; i < this.lamps.length; i++) {
      const allowed = Number.isFinite(lampLightStep) ? i % lampLightStep === 0 : false;
      this.lamps[i].setLightAllowed(allowed);
    }
  }

  igniteMahadeepam() {
    if (!this.mahadeepam || this.mahadeepam.lit) return false;
    this.mahadeepam.lit = true;
    this.mahadeepam.flame.visible = true;
    this.mahadeepam.light.intensity = 16;
    if (this.celebrationFlames) {
      this.celebrationFlames.visible = true;
    }
    return true;
  }

  update(dt, windVector, windIntensity) {
    this._time += dt;
    this.treeBuilder.update(this._time, windVector, windIntensity);

    for (const lamp of this.lamps) {
      lamp.update(dt, windIntensity);
    }

    for (const relic of this.relics) {
      if (!relic.collected) {
        relic.orb.rotation.y += dt * 1.8;
        relic.orb.position.y = 0.85 + Math.sin(this._time * 2.6) * 0.14;
      }
    }

    if (this.mahadeepam?.lit) {
      const pulse = 1 + Math.sin(this._time * 7) * 0.12;
      this.mahadeepam.flame.scale.set(1, pulse, 1);
      this.mahadeepam.light.intensity = 15 + Math.sin(this._time * 9) * 2.2;
    }
  }
}
