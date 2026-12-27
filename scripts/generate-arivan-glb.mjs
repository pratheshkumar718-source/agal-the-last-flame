/**
 * Generates the official rigged & animated 3D GLB character model for Arivan (அறிவன்)
 * using Three.js SkinnedMesh, Skeleton, PBR materials, and 6 skeletal AnimationClips,
 * then exports it to public/assets/models/arivan.glb.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Polyfill minimal FileReader for Node.js so GLTFExporter binary:true works cleanly
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../public/assets/models/arivan.glb');

function makeBone(name, x, y, z) {
  const b = new THREE.Bone();
  b.name = name;
  b.position.set(x, y, z);
  return b;
}

/**
 * Create a single merged geometry from weighted parts, assigning skinIndex & skinWeight
 * per-vertex based on bone index (up to 4 influences).
 */
function buildWeightedGeometry(parts) {
  const processed = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    if (part.scale) g.scale(part.scale[0], part.scale[1], part.scale[2]);
    if (part.rot) {
      const m = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(part.rot[0], part.rot[1], part.rot[2])
      );
      g.applyMatrix4(m);
    }
    if (part.pos) g.translate(part.pos[0], part.pos[1], part.pos[2]);
    g.computeVertexNormals();

    const count = g.attributes.position.count;
    const skinIndices = new Float32Array(count * 4);
    const skinWeights = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      if (part.blendFn) {
        const vy = g.attributes.position.getY(i);
        const vx = g.attributes.position.getX(i);
        const [idx, w] = part.blendFn(vx, vy);
        for (let k = 0; k < 4; k++) {
          skinIndices[i * 4 + k] = idx[k] ?? 0;
          skinWeights[i * 4 + k] = w[k] ?? 0;
        }
      } else {
        const w = part.weights || [[part.bone, 1]];
        for (let k = 0; k < 4; k++) {
          skinIndices[i * 4 + k] = w[k] ? w[k][0] : 0;
          skinWeights[i * 4 + k] = w[k] ? w[k][1] : 0;
        }
      }
    }

    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    // Remove UVs if inconsistent across primitives
    if (g.attributes.uv) g.deleteAttribute('uv');
    processed.push(g);
  }
  return mergeGeometries(processed, false);
}

function createBodyPartMesh(name, parts, material, skeleton) {
  const geo = buildWeightedGeometry(parts);
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.bind(skeleton);
  return mesh;
}

function qFromEuler(rx = 0, ry = 0, rz = 0) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
}

function makeQuatTrack(boneName, times, eulers) {
  const values = [];
  for (const [rx, ry, rz] of eulers) {
    const q = qFromEuler(rx, ry, rz);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function makePosTrack(boneName, times, positions) {
  const values = [];
  for (const [x, y, z] of positions) values.push(x, y, z);
  return new THREE.VectorKeyframeTrack(`${boneName}.position`, times, values);
}

function buildAnimations() {
  // 1. IDLE (2.4s loop)
  const idle = new THREE.AnimationClip('IDLE', 2.4, [
    makePosTrack('Hips', [0, 1.2, 2.4], [[0, 0.90, 0], [0, 0.915, 0], [0, 0.90, 0]]),
    makeQuatTrack('Chest', [0, 1.2, 2.4], [[0.02, 0, 0], [-0.03, 0.02, 0], [0.02, 0, 0]]),
    makeQuatTrack('Head', [0, 1.2, 2.4], [[0.03, -0.04, 0], [-0.02, 0.05, 0], [0.03, -0.04, 0]]),
    makeQuatTrack('LeftArm', [0, 1.2, 2.4], [[0.06, 0, 0.14], [-0.04, 0, 0.17], [0.06, 0, 0.14]]),
    makeQuatTrack('LeftForeArm', [0, 1.2, 2.4], [[-0.2, 0, 0], [-0.28, 0, 0], [-0.2, 0, 0]]),
    makeQuatTrack('RightArm', [0, 1.2, 2.4], [[-0.55, 0.1, -0.14], [-0.62, 0.1, -0.12], [-0.55, 0.1, -0.14]]),
    makeQuatTrack('RightForeArm', [0, 1.2, 2.4], [[-0.65, 0, 0], [-0.58, 0, 0], [-0.65, 0, 0]])
  ]);

  // 2. WALK (0.8s loop)
  const wt = [0, 0.2, 0.4, 0.6, 0.8];
  const walk = new THREE.AnimationClip('WALK', 0.8, [
    makePosTrack('Hips', wt, [[0, 0.89, 0], [0, 0.925, 0], [0, 0.89, 0], [0, 0.925, 0], [0, 0.89, 0]]),
    makeQuatTrack('Hips', wt, [[0.04, -0.06, 0], [0.04, 0, 0], [0.04, 0.06, 0], [0.04, 0, 0], [0.04, -0.06, 0]]),
    makeQuatTrack('Chest', wt, [[0.05, 0.07, 0], [0.05, 0, 0], [0.05, -0.07, 0], [0.05, 0, 0], [0.05, 0.07, 0]]),
    makeQuatTrack('LeftUpLeg', wt, [[-0.45, 0, 0], [0.05, 0, 0], [0.42, 0, 0], [0.1, 0, 0], [-0.45, 0, 0]]),
    makeQuatTrack('LeftLeg', wt, [[0.15, 0, 0], [0.42, 0, 0], [0.08, 0, 0], [0.55, 0, 0], [0.15, 0, 0]]),
    makeQuatTrack('RightUpLeg', wt, [[0.42, 0, 0], [0.1, 0, 0], [-0.45, 0, 0], [0.05, 0, 0], [0.42, 0, 0]]),
    makeQuatTrack('RightLeg', wt, [[0.08, 0, 0], [0.55, 0, 0], [0.15, 0, 0], [0.42, 0, 0], [0.08, 0, 0]]),
    makeQuatTrack('LeftArm', wt, [[0.35, 0, 0.14], [0, 0, 0.14], [-0.36, 0, 0.14], [0, 0, 0.14], [0.35, 0, 0.14]]),
    makeQuatTrack('LeftForeArm', wt, [[-0.35, 0, 0], [-0.25, 0, 0], [-0.45, 0, 0], [-0.25, 0, 0], [-0.35, 0, 0]]),
    makeQuatTrack('RightArm', wt, [[-0.65, 0.08, -0.15], [-0.72, 0.08, -0.15], [-0.65, 0.08, -0.15], [-0.6, 0.08, -0.15], [-0.65, 0.08, -0.15]]),
    makeQuatTrack('RightForeArm', wt, [[-0.65, 0, 0], [-0.6, 0, 0], [-0.65, 0, 0], [-0.7, 0, 0], [-0.65, 0, 0]])
  ]);

  // 3. RUN (0.52s loop)
  const rt = [0, 0.13, 0.26, 0.39, 0.52];
  const run = new THREE.AnimationClip('RUN', 0.52, [
    makePosTrack('Hips', rt, [[0, 0.87, 0], [0, 0.93, 0], [0, 0.87, 0], [0, 0.93, 0], [0, 0.87, 0]]),
    makeQuatTrack('Hips', rt, [[0.12, -0.09, 0], [0.12, 0, 0], [0.12, 0.09, 0], [0.12, 0, 0], [0.12, -0.09, 0]]),
    makeQuatTrack('Chest', rt, [[0.16, 0.1, 0], [0.16, 0, 0], [0.16, -0.1, 0], [0.16, 0, 0], [0.16, 0.1, 0]]),
    makeQuatTrack('LeftUpLeg', rt, [[-0.78, 0, 0], [0.12, 0, 0], [0.68, 0, 0], [0.18, 0, 0], [-0.78, 0, 0]]),
    makeQuatTrack('LeftLeg', rt, [[0.22, 0, 0], [0.75, 0, 0], [0.14, 0, 0], [0.95, 0, 0], [0.22, 0, 0]]),
    makeQuatTrack('RightUpLeg', rt, [[0.68, 0, 0], [0.18, 0, 0], [-0.78, 0, 0], [0.12, 0, 0], [0.68, 0, 0]]),
    makeQuatTrack('RightLeg', rt, [[0.14, 0, 0], [0.95, 0, 0], [0.22, 0, 0], [0.75, 0, 0], [0.14, 0, 0]]),
    makeQuatTrack('LeftArm', rt, [[0.68, 0, 0.18], [0, 0, 0.18], [-0.72, 0, 0.18], [0, 0, 0.18], [0.68, 0, 0.18]]),
    makeQuatTrack('LeftForeArm', rt, [[-0.9, 0, 0], [-0.75, 0, 0], [-0.95, 0, 0], [-0.75, 0, 0], [-0.9, 0, 0]]),
    makeQuatTrack('RightArm', rt, [[-0.75, 0.12, -0.15], [-0.82, 0.12, -0.15], [-0.75, 0.12, -0.15], [-0.7, 0.12, -0.15], [-0.75, 0.12, -0.15]]),
    makeQuatTrack('RightForeArm', rt, [[-0.85, 0, 0], [-0.8, 0, 0], [-0.85, 0, 0], [-0.9, 0, 0], [-0.85, 0, 0]])
  ]);

  // 4. PROTECT (1.2s loop) - hunched slightly forward, left hand cupped around lantern near chest
  const pt = [0, 0.6, 1.2];
  const protect = new THREE.AnimationClip('PROTECT', 1.2, [
    makePosTrack('Hips', pt, [[0, 0.85, 0], [0, 0.84, 0], [0, 0.85, 0]]),
    makeQuatTrack('Spine', pt, [[0.18, 0, 0], [0.21, 0, 0], [0.18, 0, 0]]),
    makeQuatTrack('Chest', pt, [[0.24, -0.14, 0], [0.26, -0.12, 0], [0.24, -0.14, 0]]),
    makeQuatTrack('Head', pt, [[-0.18, 0.12, 0], [-0.2, 0.12, 0], [-0.18, 0.12, 0]]),
    makeQuatTrack('RightArm', pt, [[-0.55, 0.45, 0.18], [-0.58, 0.45, 0.18], [-0.55, 0.45, 0.18]]),
    makeQuatTrack('RightForeArm', pt, [[-1.05, 0.15, 0], [-1.08, 0.15, 0], [-1.05, 0.15, 0]]),
    makeQuatTrack('LeftArm', pt, [[-0.85, -0.58, -0.22], [-0.88, -0.60, -0.22], [-0.85, -0.58, -0.22]]),
    makeQuatTrack('LeftForeArm', pt, [[-1.12, -0.32, 0], [-1.15, -0.34, 0], [-1.12, -0.32, 0]]),
    makeQuatTrack('LeftUpLeg', pt, [[-0.18, 0, 0.05], [-0.2, 0, 0.05], [-0.18, 0, 0.05]]),
    makeQuatTrack('LeftLeg', pt, [[0.32, 0, 0], [0.35, 0, 0], [0.32, 0, 0]]),
    makeQuatTrack('RightUpLeg', pt, [[-0.18, 0, -0.05], [-0.2, 0, -0.05], [-0.18, 0, -0.05]]),
    makeQuatTrack('RightLeg', pt, [[0.32, 0, 0], [0.35, 0, 0], [0.32, 0, 0]])
  ]);

  // 5. LIGHT_LAMP (1.0s action) - leans forward, extends right arm with lantern toward agal lamp
  const lt = [0, 0.35, 0.65, 1.0];
  const lightLamp = new THREE.AnimationClip('LIGHT_LAMP', 1.0, [
    makePosTrack('Hips', lt, [[0, 0.9, 0], [0, 0.82, 0.05], [0, 0.81, 0.06], [0, 0.9, 0]]),
    makeQuatTrack('Spine', lt, [[0.04, 0, 0], [0.32, -0.1, 0], [0.36, -0.12, 0], [0.04, 0, 0]]),
    makeQuatTrack('Chest', lt, [[0.04, 0, 0], [0.22, -0.12, 0], [0.25, -0.12, 0], [0.04, 0, 0]]),
    makeQuatTrack('RightArm', lt, [[-0.55, 0.1, -0.14], [-1.05, 0.05, -0.05], [-1.12, 0.05, -0.05], [-0.55, 0.1, -0.14]]),
    makeQuatTrack('RightForeArm', lt, [[-0.65, 0, 0], [-0.22, 0, 0], [-0.18, 0, 0], [-0.65, 0, 0]]),
    makeQuatTrack('LeftArm', lt, [[0.06, 0, 0.14], [0.35, 0, 0.25], [0.38, 0, 0.25], [0.06, 0, 0.14]]),
    makeQuatTrack('LeftUpLeg', lt, [[0, 0, 0], [-0.25, 0, 0], [-0.28, 0, 0], [0, 0, 0]]),
    makeQuatTrack('LeftLeg', lt, [[0, 0, 0], [0.42, 0, 0], [0.45, 0, 0], [0, 0, 0]])
  ]);

  // 6. VICTORY (1.8s loop) - raises lantern proudly skyward
  const vt = [0, 0.45, 0.9, 1.35, 1.8];
  const victory = new THREE.AnimationClip('VICTORY', 1.8, [
    makePosTrack('Hips', vt, [[0, 0.90, 0], [0, 0.94, 0], [0, 0.91, 0], [0, 0.94, 0], [0, 0.90, 0]]),
    makeQuatTrack('Chest', vt, [[-0.08, 0, 0], [-0.12, 0.06, 0], [-0.08, 0, 0], [-0.12, -0.06, 0], [-0.08, 0, 0]]),
    makeQuatTrack('Head', vt, [[-0.14, 0, 0], [-0.18, 0.08, 0], [-0.14, 0, 0], [-0.18, -0.08, 0], [-0.14, 0, 0]]),
    makeQuatTrack('RightArm', vt, [[-2.35, 0.15, -0.22], [-2.52, 0.15, -0.28], [-2.35, 0.15, -0.22], [-2.5, 0.15, -0.25], [-2.35, 0.15, -0.22]]),
    makeQuatTrack('RightForeArm', vt, [[-0.3, 0, 0], [-0.22, 0, 0], [-0.3, 0, 0], [-0.22, 0, 0], [-0.3, 0, 0]]),
    makeQuatTrack('LeftArm', vt, [[-0.6, 0, 0.45], [-0.85, 0, 0.55], [-0.6, 0, 0.45], [-0.85, 0, 0.55], [-0.6, 0, 0.45]]),
    makeQuatTrack('LeftForeArm', vt, [[-0.45, 0, 0], [-0.35, 0, 0], [-0.45, 0, 0], [-0.35, 0, 0], [-0.45, 0, 0]])
  ]);

  return [idle, walk, run, protect, lightLamp, victory];
}

async function generate() {
  const scene = new THREE.Scene();
  const root = makeBone('Root', 0, 0, 0);
  const hips = makeBone('Hips', 0, 0.90, 0);
  const spine = makeBone('Spine', 0, 0.14, 0);
  const chest = makeBone('Chest', 0, 0.22, 0);
  const neck = makeBone('Neck', 0, 0.22, 0);
  const head = makeBone('Head', 0, 0.12, 0);

  const lShoulder = makeBone('LeftShoulder', 0.12, 0.17, 0);
  const lArm = makeBone('LeftArm', 0.09, -0.02, 0);
  const lForeArm = makeBone('LeftForeArm', 0, -0.26, 0);
  const lHand = makeBone('LeftHand', 0, -0.23, 0);

  const rShoulder = makeBone('RightShoulder', -0.12, 0.17, 0);
  const rArm = makeBone('RightArm', -0.09, -0.02, 0);
  const rForeArm = makeBone('RightForeArm', 0, -0.26, 0);
  const rHand = makeBone('RightHand', 0, -0.23, 0);
  const lanternMount = makeBone('LanternMount', 0, -0.05, 0.08);

  const lUpLeg = makeBone('LeftUpLeg', 0.10, -0.04, 0);
  const lLeg = makeBone('LeftLeg', 0, -0.43, 0);
  const lFoot = makeBone('LeftFoot', 0, -0.41, 0);

  const rUpLeg = makeBone('RightUpLeg', -0.10, -0.04, 0);
  const rLeg = makeBone('RightLeg', 0, -0.43, 0);
  const rFoot = makeBone('RightFoot', 0, -0.41, 0);

  root.add(hips);
  hips.add(spine, lUpLeg, rUpLeg);
  spine.add(chest);
  chest.add(neck, lShoulder, rShoulder);
  neck.add(head);
  lShoulder.add(lArm); lArm.add(lForeArm); lForeArm.add(lHand);
  rShoulder.add(rArm); rArm.add(rForeArm); rForeArm.add(rHand); rHand.add(lanternMount);
  lUpLeg.add(lLeg); lLeg.add(lFoot);
  rUpLeg.add(rLeg); rLeg.add(rFoot);

  const bones = [
    root, hips, spine, chest, neck, head,
    lShoulder, lArm, lForeArm, lHand,
    rShoulder, rArm, rForeArm, rHand, lanternMount,
    lUpLeg, lLeg, lFoot,
    rUpLeg, rLeg, rFoot
  ];
  const B = Object.fromEntries(bones.map((b, i) => [b.name, i]));

  const arivanGroup = new THREE.Group();
  arivanGroup.name = 'Arivan';
  arivanGroup.add(root);
  arivanGroup.updateMatrixWorld(true);

  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();

  // Materials
  const matSkin = new THREE.MeshStandardMaterial({ color: 0x8e5638, roughness: 0.68, metalness: 0.04 });
  const matHair = new THREE.MeshStandardMaterial({ color: 0x17131c, roughness: 0.86, metalness: 0.05 });
  const matEyeWhite = new THREE.MeshStandardMaterial({ color: 0xf2e9dc, roughness: 0.4 });
  const matEyeIris = new THREE.MeshStandardMaterial({ color: 0x1a0f0a, roughness: 0.3 });
  const matVeshti = new THREE.MeshStandardMaterial({ color: 0xf0e8d6, roughness: 0.86, metalness: 0.02 });
  const matIndigo = new THREE.MeshStandardMaterial({ color: 0x1d2b6b, roughness: 0.82, metalness: 0.05 });
  const matGoldTrim = new THREE.MeshStandardMaterial({ color: 0xd4a13c, roughness: 0.55, metalness: 0.35 });
  const matCord = new THREE.MeshStandardMaterial({ color: 0x3b2519, roughness: 0.9 });
  const matThread = new THREE.MeshStandardMaterial({ color: 0xc93d28, roughness: 0.75 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xd19a38, roughness: 0.32, metalness: 0.8 });
  const matLanternGlass = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xff9b24,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    transparent: true,
    opacity: 0.48
  });
  const matFlameOuter = new THREE.MeshStandardMaterial({
    color: 0xff9c1c,
    emissive: 0xff7700,
    emissiveIntensity: 2.2,
    roughness: 0.2
  });
  const matFlameCore = new THREE.MeshStandardMaterial({
    color: 0xfff5be,
    emissive: 0xffdf78,
    emissiveIntensity: 3.0,
    roughness: 0.1
  });

  // 1. Skin parts (head, neck, torso, arms, hands, ankles, barefoot feet)
  const skinMesh = createBodyPartMesh('ArivanSkin', [
    // Head
    { geo: new THREE.SphereGeometry(0.138, 16, 14), pos: [0, 1.71, 0.01], scale: [0.94, 1.08, 0.98], bone: B.Head },
    // Nose bridge
    { geo: new THREE.ConeGeometry(0.022, 0.055, 6), pos: [0, 1.69, 0.145], rot: [Math.PI * 0.45, 0, 0], bone: B.Head },
    // Ears
    { geo: new THREE.SphereGeometry(0.028, 8, 8), pos: [0.132, 1.70, 0], scale: [0.55, 1.1, 0.8], bone: B.Head },
    { geo: new THREE.SphereGeometry(0.028, 8, 8), pos: [-0.132, 1.70, 0], scale: [0.55, 1.1, 0.8], bone: B.Head },
    // Neck
    { geo: new THREE.CylinderGeometry(0.052, 0.06, 0.12, 10), pos: [0, 1.54, 0], bone: B.Neck },
    // Slim athletic chest & abdomen
    { geo: new THREE.CylinderGeometry(0.165, 0.135, 0.26, 12), pos: [0, 1.36, 0], scale: [1.18, 1, 0.78], bone: B.Chest },
    { geo: new THREE.CylinderGeometry(0.135, 0.128, 0.18, 12), pos: [0, 1.15, 0], scale: [1.12, 1, 0.78], bone: B.Spine },
    // Left Arm + Forearm + Hand
    { geo: new THREE.SphereGeometry(0.054, 10, 8), pos: [0.21, 1.42, 0], bone: B.LeftArm },
    { geo: new THREE.CylinderGeometry(0.046, 0.038, 0.25, 10), pos: [0.21, 1.29, 0], bone: B.LeftArm },
    { geo: new THREE.CylinderGeometry(0.038, 0.031, 0.23, 10), pos: [0.21, 1.05, 0], bone: B.LeftForeArm },
    { geo: new THREE.SphereGeometry(0.038, 10, 8), pos: [0.21, 0.92, 0.01], scale: [0.85, 1.2, 0.75], bone: B.LeftHand },
    // Right Arm + Forearm + Hand
    { geo: new THREE.SphereGeometry(0.054, 10, 8), pos: [-0.21, 1.42, 0], bone: B.RightArm },
    { geo: new THREE.CylinderGeometry(0.046, 0.038, 0.25, 10), pos: [-0.21, 1.29, 0], bone: B.RightArm },
    { geo: new THREE.CylinderGeometry(0.038, 0.031, 0.23, 10), pos: [-0.21, 1.05, 0], bone: B.RightForeArm },
    { geo: new THREE.SphereGeometry(0.038, 10, 8), pos: [-0.21, 0.92, 0.01], scale: [0.85, 1.2, 0.75], bone: B.RightHand },
    // Lower calves & ankles (visible below veshti)
    { geo: new THREE.CylinderGeometry(0.046, 0.036, 0.22, 10), pos: [0.10, 0.16, 0], bone: B.LeftLeg },
    { geo: new THREE.CylinderGeometry(0.046, 0.036, 0.22, 10), pos: [-0.10, 0.16, 0], bone: B.RightLeg },
    // Barefoot feet
    { geo: new THREE.BoxGeometry(0.078, 0.045, 0.175), pos: [0.10, 0.024, 0.042], bone: B.LeftFoot },
    { geo: new THREE.BoxGeometry(0.078, 0.045, 0.175), pos: [-0.10, 0.024, 0.042], bone: B.RightFoot }
  ], matSkin, skeleton);

  // 2. Hair (thick textured dark hair prominent from top-down camera)
  const hairMesh = createBodyPartMesh('ArivanHair', [
    { geo: new THREE.SphereGeometry(0.148, 16, 12), pos: [0, 1.745, -0.018], scale: [1.0, 1.02, 1.04], bone: B.Head },
    // Front swept locks
    { geo: new THREE.ConeGeometry(0.065, 0.11, 7), pos: [0.03, 1.83, 0.08], rot: [0.85, 0.2, -0.35], bone: B.Head },
    { geo: new THREE.ConeGeometry(0.06, 0.10, 7), pos: [-0.04, 1.825, 0.085], rot: [0.9, -0.25, 0.3], bone: B.Head },
    { geo: new THREE.ConeGeometry(0.07, 0.12, 7), pos: [0, 1.86, 0.01], rot: [0.2, 0, 0], bone: B.Head },
    // Back fullness
    { geo: new THREE.SphereGeometry(0.125, 12, 10), pos: [0, 1.70, -0.065], scale: [1.02, 1.05, 0.85], bone: B.Head }
  ], matHair, skeleton);

  // 3. Eyes
  const eyeWhiteMesh = createBodyPartMesh('ArivanEyeWhites', [
    { geo: new THREE.SphereGeometry(0.02, 8, 8), pos: [0.048, 1.72, 0.122], scale: [1.1, 0.8, 0.55], bone: B.Head },
    { geo: new THREE.SphereGeometry(0.02, 8, 8), pos: [-0.048, 1.72, 0.122], scale: [1.1, 0.8, 0.55], bone: B.Head }
  ], matEyeWhite, skeleton);

  const eyeIrisMesh = createBodyPartMesh('ArivanEyeIris', [
    { geo: new THREE.SphereGeometry(0.013, 8, 8), pos: [0.048, 1.72, 0.130], scale: [1, 1, 0.6], bone: B.Head },
    { geo: new THREE.SphereGeometry(0.013, 8, 8), pos: [-0.048, 1.72, 0.130], scale: [1, 1, 0.6], bone: B.Head },
    // Expressive eyebrows
    { geo: new THREE.BoxGeometry(0.042, 0.011, 0.016), pos: [0.048, 1.752, 0.128], rot: [0, 0, -0.08], bone: B.Head },
    { geo: new THREE.BoxGeometry(0.042, 0.011, 0.016), pos: [-0.048, 1.752, 0.128], rot: [0, 0, 0.08], bone: B.Head }
  ], matEyeIris, skeleton);

  // 4. Off-white traditional Veshti (blended between Hips and Left/Right legs so stride looks natural!)
  const veshtiGeo = new THREE.CylinderGeometry(0.155, 0.215, 0.72, 18, 8);
  const veshtiMesh = createBodyPartMesh('ArivanVeshti', [
    {
      geo: veshtiGeo,
      pos: [0, 0.61, 0],
      scale: [1.06, 1, 0.92],
      blendFn: (vx, vy) => {
        // vy ranges roughly from 0.25 (hem) to 0.97 (waist)
        const t = THREE.MathUtils.clamp((0.97 - vy) / 0.72, 0, 1);
        const legWeight = t * 0.78;
        const hipWeight = 1 - legWeight;
        if (vx >= 0.025) return [[B.Hips, B.LeftUpLeg, 0, 0], [hipWeight, legWeight, 0, 0]];
        if (vx <= -0.025) return [[B.Hips, B.RightUpLeg, 0, 0], [hipWeight, legWeight, 0, 0]];
        return [[B.Hips, B.LeftUpLeg, B.RightUpLeg, 0], [hipWeight, legWeight * 0.5, legWeight * 0.5, 0]];
      }
    },
    // Center pleat fold on front of veshti
    { geo: new THREE.BoxGeometry(0.075, 0.68, 0.035), pos: [0, 0.60, 0.165], bone: B.Hips }
  ], matVeshti, skeleton);

  // 5. Gold Veshti Border + Waist Cord + Thread Bracelet
  const trimMesh = createBodyPartMesh('ArivanTrim', [
    { geo: new THREE.TorusGeometry(0.205, 0.014, 6, 18), pos: [0, 0.265, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.92, 1], bone: B.Hips }
  ], matGoldTrim, skeleton);

  const cordMesh = createBodyPartMesh('ArivanWaistCord', [
    { geo: new THREE.TorusGeometry(0.156, 0.016, 6, 18), pos: [0, 0.97, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.88, 1], bone: B.Hips }
  ], matCord, skeleton);

  const braceletMesh = createBodyPartMesh('ArivanBracelet', [
    { geo: new THREE.TorusGeometry(0.036, 0.008, 6, 12), pos: [0.21, 0.96, 0], rot: [Math.PI / 2, 0, 0], bone: B.LeftForeArm }
  ], matThread, skeleton);

  // 6. Deep Indigo-Blue Shoulder Cloth (Angavastram) draped diagonally for strong top-down contrast
  const indigoMesh = createBodyPartMesh('ArivanShoulderCloth', [
    // Over left shoulder cap
    { geo: new THREE.CylinderGeometry(0.095, 0.11, 0.18, 10), pos: [0.135, 1.46, 0], rot: [0.15, 0, -0.35], scale: [1.1, 1, 1.15], bone: B.Chest },
    // Diagonal sash across chest
    { geo: new THREE.BoxGeometry(0.11, 0.42, 0.045), pos: [0.02, 1.29, 0.13], rot: [0.06, 0.08, -0.58], bone: B.Chest },
    // Diagonal sash across back
    { geo: new THREE.BoxGeometry(0.115, 0.44, 0.045), pos: [0.02, 1.29, -0.125], rot: [-0.06, -0.08, -0.58], bone: B.Chest },
    // Flowing cloth tail near right hip
    { geo: new THREE.BoxGeometry(0.12, 0.26, 0.05), pos: [-0.12, 1.03, -0.05], rot: [0.12, 0.15, 0.15], bone: B.Spine }
  ], matIndigo, skeleton);

  // 7. Traditional Brass Lantern attached to LanternMount bone!
  // World position of LanternMount at bind pose is (-0.21, 0.87, 0.08)
  const LX = -0.21;
  const LY = 0.80;
  const LZ = 0.08;
  const lanternBrass = createBodyPartMesh('ArivanLanternBrass', [
    // Hanging ring handle
    { geo: new THREE.TorusGeometry(0.036, 0.008, 8, 14), pos: [LX, LY + 0.16, LZ], bone: B.LanternMount },
    // Dome cap
    { geo: new THREE.ConeGeometry(0.088, 0.07, 10), pos: [LX, LY + 0.105, LZ], bone: B.LanternMount },
    // Top rim
    { geo: new THREE.CylinderGeometry(0.082, 0.082, 0.018, 10), pos: [LX, LY + 0.065, LZ], bone: B.LanternMount },
    // Base oil bowl
    { geo: new THREE.CylinderGeometry(0.078, 0.052, 0.06, 10), pos: [LX, LY - 0.075, LZ], bone: B.LanternMount },
    // 4 protective brass struts
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13, 6), pos: [LX + 0.066, LY, LZ], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13, 6), pos: [LX - 0.066, LY, LZ], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13, 6), pos: [LX, LY, LZ + 0.066], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13, 6), pos: [LX, LY, LZ - 0.066], bone: B.LanternMount }
  ], matBrass, skeleton);

  const lanternGlass = createBodyPartMesh('ArivanLanternGlass', [
    { geo: new THREE.CylinderGeometry(0.064, 0.058, 0.115, 10), pos: [LX, LY, LZ], bone: B.LanternMount }
  ], matLanternGlass, skeleton);

  const lanternFlameOuter = createBodyPartMesh('ArivanLanternFlameOuter', [
    { geo: new THREE.ConeGeometry(0.028, 0.075, 8), pos: [LX, LY - 0.01, LZ], bone: B.LanternMount }
  ], matFlameOuter, skeleton);

  const lanternFlameCore = createBodyPartMesh('ArivanLanternFlameCore', [
    { geo: new THREE.ConeGeometry(0.016, 0.045, 8), pos: [LX, LY - 0.018, LZ], bone: B.LanternMount }
  ], matFlameCore, skeleton);

  arivanGroup.add(
    skinMesh,
    hairMesh,
    eyeWhiteMesh,
    eyeIrisMesh,
    veshtiMesh,
    trimMesh,
    cordMesh,
    braceletMesh,
    indigoMesh,
    lanternBrass,
    lanternGlass,
    lanternFlameOuter,
    lanternFlameCore
  );

  scene.add(arivanGroup);
  const animations = buildAnimations();

  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      arivanGroup,
      (res) => resolve(Buffer.from(res)),
      (err) => reject(err),
      { binary: true, animations }
    );
  });

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, glbBuffer);
  console.log(`Generated Arivan GLB (${(glbBuffer.byteLength / 1024).toFixed(1)} KB) at ${OUT_PATH}`);
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
