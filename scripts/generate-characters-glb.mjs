/**
 * Generates all 4 official rigged & animated 3D GLB character models for AGAL – The Last Flame:
 *   1. arivan.glb  (Arivan – The Flame Keeper)
 *   2. ilaveni.glb (Ilaveni – The Light Seeker)
 *   3. kavin.glb   (Kavin – The Guardian)
 *   4. maravan.glb (Maravan – The Lamp Master)
 *
 * Each model uses distinct sculpted proportions, hairstyles, layered clothing,
 * accessories, and custom brass lanterns while sharing a compatible 21-bone rig
 * and 6 skeletal AnimationClips (IDLE, WALK, RUN, PROTECT, LIGHT_LAMP, VICTORY).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
const OUT_DIR = path.resolve(__dirname, '../public/assets/models');

function makeBone(name, x, y, z) {
  const b = new THREE.Bone();
  b.name = name;
  b.position.set(x, y, z);
  return b;
}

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

function buildAnimations(tempo = 1.0, crouchOffset = 0) {
  const idleDur = 2.4 / tempo;
  const idle = new THREE.AnimationClip('IDLE', idleDur, [
    makePosTrack('Hips', [0, idleDur / 2, idleDur], [[0, 0.90, 0], [0, 0.916, 0], [0, 0.90, 0]]),
    makeQuatTrack('Spine', [0, idleDur / 2, idleDur], [[crouchOffset, 0, 0], [crouchOffset + 0.02, 0, 0], [crouchOffset, 0, 0]]),
    makeQuatTrack('Chest', [0, idleDur / 2, idleDur], [[0.02, 0, 0], [-0.03, 0.025, 0], [0.02, 0, 0]]),
    makeQuatTrack('Head', [0, idleDur / 2, idleDur], [[0.03, -0.04, 0], [-0.02, 0.05, 0], [0.03, -0.04, 0]]),
    makeQuatTrack('LeftArm', [0, idleDur / 2, idleDur], [[0.06, 0, 0.15], [-0.04, 0, 0.18], [0.06, 0, 0.15]]),
    makeQuatTrack('LeftForeArm', [0, idleDur / 2, idleDur], [[-0.2, 0, 0], [-0.28, 0, 0], [-0.2, 0, 0]]),
    makeQuatTrack('RightArm', [0, idleDur / 2, idleDur], [[-0.55, 0.1, -0.14], [-0.62, 0.1, -0.12], [-0.55, 0.1, -0.14]]),
    makeQuatTrack('RightForeArm', [0, idleDur / 2, idleDur], [[-0.65, 0, 0], [-0.58, 0, 0], [-0.65, 0, 0]])
  ]);

  const walkDur = 0.8 / tempo;
  const wt = [0, walkDur * 0.25, walkDur * 0.5, walkDur * 0.75, walkDur];
  const walk = new THREE.AnimationClip('WALK', walkDur, [
    makePosTrack('Hips', wt, [[0, 0.89, 0], [0, 0.925, 0], [0, 0.89, 0], [0, 0.925, 0], [0, 0.89, 0]]),
    makeQuatTrack('Hips', wt, [[0.04, -0.06, 0], [0.04, 0, 0], [0.04, 0.06, 0], [0.04, 0, 0], [0.04, -0.06, 0]]),
    makeQuatTrack('Chest', wt, [[0.05 + crouchOffset, 0.07, 0], [0.05 + crouchOffset, 0, 0], [0.05 + crouchOffset, -0.07, 0], [0.05 + crouchOffset, 0, 0], [0.05 + crouchOffset, 0.07, 0]]),
    makeQuatTrack('LeftUpLeg', wt, [[-0.45, 0, 0], [0.05, 0, 0], [0.42, 0, 0], [0.1, 0, 0], [-0.45, 0, 0]]),
    makeQuatTrack('LeftLeg', wt, [[0.15, 0, 0], [0.42, 0, 0], [0.08, 0, 0], [0.55, 0, 0], [0.15, 0, 0]]),
    makeQuatTrack('RightUpLeg', wt, [[0.42, 0, 0], [0.1, 0, 0], [-0.45, 0, 0], [0.05, 0, 0], [0.42, 0, 0]]),
    makeQuatTrack('RightLeg', wt, [[0.08, 0, 0], [0.55, 0, 0], [0.15, 0, 0], [0.42, 0, 0], [0.08, 0, 0]]),
    makeQuatTrack('LeftArm', wt, [[0.35, 0, 0.14], [0, 0, 0.14], [-0.36, 0, 0.14], [0, 0, 0.14], [0.35, 0, 0.14]]),
    makeQuatTrack('LeftForeArm', wt, [[-0.35, 0, 0], [-0.25, 0, 0], [-0.45, 0, 0], [-0.25, 0, 0], [-0.35, 0, 0]]),
    makeQuatTrack('RightArm', wt, [[-0.65, 0.08, -0.15], [-0.72, 0.08, -0.15], [-0.65, 0.08, -0.15], [-0.6, 0.08, -0.15], [-0.65, 0.08, -0.15]]),
    makeQuatTrack('RightForeArm', wt, [[-0.65, 0, 0], [-0.6, 0, 0], [-0.65, 0, 0], [-0.7, 0, 0], [-0.65, 0, 0]])
  ]);

  const runDur = 0.52 / tempo;
  const rt = [0, runDur * 0.25, runDur * 0.5, runDur * 0.75, runDur];
  const run = new THREE.AnimationClip('RUN', runDur, [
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

function createSkeleton() {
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
  return { root, bones, B };
}

function buildLanternParts(B, style = 'classic') {
  const LX = -0.21;
  const LY = 0.80;
  const LZ = 0.08;
  const scale = style === 'guardian' ? 1.24 : style === 'master' ? 1.15 : style === 'seeker' ? 0.94 : 1.0;

  const brassParts = [
    { geo: new THREE.TorusGeometry(0.036 * scale, 0.008, 8, 14), pos: [LX, LY + 0.16 * scale, LZ], bone: B.LanternMount },
    { geo: new THREE.ConeGeometry(0.088 * scale, 0.07 * scale, style === 'guardian' ? 8 : 10), pos: [LX, LY + 0.105 * scale, LZ], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.082 * scale, 0.082 * scale, 0.018, 10), pos: [LX, LY + 0.065 * scale, LZ], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.078 * scale, 0.052 * scale, 0.06 * scale, 10), pos: [LX, LY - 0.075 * scale, LZ], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13 * scale, 6), pos: [LX + 0.066 * scale, LY, LZ], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13 * scale, 6), pos: [LX - 0.066 * scale, LY, LZ], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13 * scale, 6), pos: [LX, LY, LZ + 0.066 * scale], bone: B.LanternMount },
    { geo: new THREE.CylinderGeometry(0.007, 0.007, 0.13 * scale, 6), pos: [LX, LY, LZ - 0.066 * scale], bone: B.LanternMount }
  ];

  if (style === 'seeker') {
    brassParts.push({ geo: new THREE.SphereGeometry(0.022, 8, 8), pos: [LX, LY + 0.17 * scale, LZ], bone: B.LanternMount });
  } else if (style === 'master') {
    brassParts.push(
      { geo: new THREE.TorusGeometry(0.092, 0.009, 6, 14), pos: [LX, LY, LZ], rot: [Math.PI / 2, 0, 0], bone: B.LanternMount },
      { geo: new THREE.ConeGeometry(0.042, 0.055, 8), pos: [LX, LY + 0.16, LZ], bone: B.LanternMount }
    );
  }

  return {
    brassParts,
    glassParts: [{ geo: new THREE.CylinderGeometry(0.064 * scale, 0.058 * scale, 0.115 * scale, 10), pos: [LX, LY, LZ], bone: B.LanternMount }],
    outerFlameParts: [{ geo: new THREE.ConeGeometry(0.028 * scale, 0.075 * scale, 8), pos: [LX, LY - 0.01, LZ], bone: B.LanternMount }],
    coreFlameParts: [{ geo: new THREE.ConeGeometry(0.016 * scale, 0.045 * scale, 8), pos: [LX, LY - 0.018, LZ], bone: B.LanternMount }]
  };
}

function makeCommonMaterials(skinHex, hairHex, brassHex = 0xd19a38) {
  return {
    skin: new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.66, metalness: 0.04 }),
    hair: new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85, metalness: 0.06 }),
    eyeWhite: new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.35 }),
    eyeIris: new THREE.MeshStandardMaterial({ color: 0x1a0f0a, roughness: 0.25 }),
    brass: new THREE.MeshStandardMaterial({ color: brassHex, roughness: 0.3, metalness: 0.82 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xffdf99,
      emissive: 0xff9b24,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      transparent: true,
      opacity: 0.48
    }),
    flameOuter: new THREE.MeshStandardMaterial({ color: 0xff9c1c, emissive: 0xff7700, emissiveIntensity: 2.2, roughness: 0.2 }),
    flameCore: new THREE.MeshStandardMaterial({ color: 0xfff5be, emissive: 0xffdf78, emissiveIntensity: 3.0, roughness: 0.1 })
  };
}

function buildCharacter(def) {
  const { root, bones, B } = createSkeleton();
  const group = new THREE.Group();
  group.name = def.name;
  group.add(root);
  group.updateMatrixWorld(true);

  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();

  const m = makeCommonMaterials(def.skinHex, def.hairHex, def.brassHex);
  const chestW = def.chestWidth ?? 1.18;
  const armThick = def.armThick ?? 1.0;

  // Base face + eyes + limbs
  const skinParts = [
    { geo: new THREE.SphereGeometry(0.138, 16, 14), pos: [0, 1.71, 0.01], scale: [0.94, 1.08, 0.98], bone: B.Head },
    { geo: new THREE.ConeGeometry(0.022, 0.055, 6), pos: [0, 1.69, 0.145], rot: [Math.PI * 0.45, 0, 0], bone: B.Head },
    { geo: new THREE.SphereGeometry(0.028, 8, 8), pos: [0.132, 1.70, 0], scale: [0.55, 1.1, 0.8], bone: B.Head },
    { geo: new THREE.SphereGeometry(0.028, 8, 8), pos: [-0.132, 1.70, 0], scale: [0.55, 1.1, 0.8], bone: B.Head },
    { geo: new THREE.CylinderGeometry(0.052, 0.06, 0.12, 10), pos: [0, 1.54, 0], bone: B.Neck },
    // Arms
    { geo: new THREE.SphereGeometry(0.054 * armThick, 10, 8), pos: [0.21, 1.42, 0], bone: B.LeftArm },
    { geo: new THREE.CylinderGeometry(0.046 * armThick, 0.038 * armThick, 0.25, 10), pos: [0.21, 1.29, 0], bone: B.LeftArm },
    { geo: new THREE.CylinderGeometry(0.038 * armThick, 0.031 * armThick, 0.23, 10), pos: [0.21, 1.05, 0], bone: B.LeftForeArm },
    { geo: new THREE.SphereGeometry(0.038, 10, 8), pos: [0.21, 0.92, 0.01], scale: [0.85, 1.2, 0.75], bone: B.LeftHand },
    { geo: new THREE.SphereGeometry(0.054 * armThick, 10, 8), pos: [-0.21, 1.42, 0], bone: B.RightArm },
    { geo: new THREE.CylinderGeometry(0.046 * armThick, 0.038 * armThick, 0.25, 10), pos: [-0.21, 1.29, 0], bone: B.RightArm },
    { geo: new THREE.CylinderGeometry(0.038 * armThick, 0.031 * armThick, 0.23, 10), pos: [-0.21, 1.05, 0], bone: B.RightForeArm },
    { geo: new THREE.SphereGeometry(0.038, 10, 8), pos: [-0.21, 0.92, 0.01], scale: [0.85, 1.2, 0.75], bone: B.RightHand },
    // Calves & feet
    { geo: new THREE.CylinderGeometry(0.046, 0.036, 0.22, 10), pos: [0.10, 0.16, 0], bone: B.LeftLeg },
    { geo: new THREE.CylinderGeometry(0.046, 0.036, 0.22, 10), pos: [-0.10, 0.16, 0], bone: B.RightLeg },
    { geo: new THREE.BoxGeometry(0.078, 0.045, 0.175), pos: [0.10, 0.024, 0.042], bone: B.LeftFoot },
    { geo: new THREE.BoxGeometry(0.078, 0.045, 0.175), pos: [-0.10, 0.024, 0.042], bone: B.RightFoot }
  ];

  // If character wears an upper tunic vs bare upper torso
  if (!def.tunicHex) {
    skinParts.push(
      { geo: new THREE.CylinderGeometry(0.165, 0.135, 0.26, 12), pos: [0, 1.36, 0], scale: [chestW, 1, 0.78], bone: B.Chest },
      { geo: new THREE.CylinderGeometry(0.135, 0.128, 0.18, 12), pos: [0, 1.15, 0], scale: [chestW * 0.95, 1, 0.78], bone: B.Spine }
    );
  }

  const eyeWhites = [
    { geo: new THREE.SphereGeometry(0.021, 8, 8), pos: [0.048, 1.72, 0.122], scale: [1.1, 0.85, 0.55], bone: B.Head },
    { geo: new THREE.SphereGeometry(0.021, 8, 8), pos: [-0.048, 1.72, 0.122], scale: [1.1, 0.85, 0.55], bone: B.Head }
  ];
  const eyeIrises = [
    { geo: new THREE.SphereGeometry(0.013, 8, 8), pos: [0.048, 1.72, 0.131], scale: [1, 1, 0.6], bone: B.Head },
    { geo: new THREE.SphereGeometry(0.013, 8, 8), pos: [-0.048, 1.72, 0.131], scale: [1, 1, 0.6], bone: B.Head },
    { geo: new THREE.BoxGeometry(0.042, 0.011, 0.016), pos: [0.048, 1.752, 0.128], rot: [0, 0, -0.08], bone: B.Head },
    { geo: new THREE.BoxGeometry(0.042, 0.011, 0.016), pos: [-0.048, 1.752, 0.128], rot: [0, 0, 0.08], bone: B.Head }
  ];

  group.add(
    createBodyPartMesh('Skin', skinParts, m.skin, skeleton),
    createBodyPartMesh('EyeWhites', eyeWhites, m.eyeWhite, skeleton),
    createBodyPartMesh('EyeIrises', eyeIrises, m.eyeIris, skeleton),
    createBodyPartMesh('Hair', def.buildHair(B), m.hair, skeleton)
  );

  if (def.tunicHex) {
    const tunicMat = new THREE.MeshStandardMaterial({ color: def.tunicHex, roughness: 0.78 });
    group.add(
      createBodyPartMesh(
        'Tunic',
        [
          { geo: new THREE.CylinderGeometry(0.168, 0.14, 0.27, 14), pos: [0, 1.36, 0], scale: [chestW, 1, 0.82], bone: B.Chest },
          { geo: new THREE.CylinderGeometry(0.14, 0.145, 0.19, 14), pos: [0, 1.15, 0], scale: [chestW * 0.96, 1, 0.82], bone: B.Spine }
        ],
        tunicMat,
        skeleton
      )
    );
  }

  // Lower garment blended cleanly across hips & thighs
  const lowerMat = new THREE.MeshStandardMaterial({ color: def.lowerHex, roughness: 0.84 });
  const skirtFlare = def.skirtFlare ?? 0.215;
  const lowerGeo = new THREE.CylinderGeometry(0.155, skirtFlare, 0.72, 18, 8);
  const lowerParts = [
    {
      geo: lowerGeo,
      pos: [0, 0.61, 0],
      scale: [1.06, 1, 0.94],
      blendFn: (vx, vy) => {
        const t = THREE.MathUtils.clamp((0.97 - vy) / 0.72, 0, 1);
        const legWeight = t * 0.78;
        const hipWeight = 1 - legWeight;
        if (vx >= 0.025) return [[B.Hips, B.LeftUpLeg, 0, 0], [hipWeight, legWeight, 0, 0]];
        if (vx <= -0.025) return [[B.Hips, B.RightUpLeg, 0, 0], [hipWeight, legWeight, 0, 0]];
        return [[B.Hips, B.LeftUpLeg, B.RightUpLeg, 0], [hipWeight, legWeight * 0.5, legWeight * 0.5, 0]];
      }
    },
    { geo: new THREE.BoxGeometry(0.075, 0.68, 0.035), pos: [0, 0.60, 0.165], bone: B.Hips }
  ];
  group.add(createBodyPartMesh('LowerGarment', lowerParts, lowerMat, skeleton));

  // Accent shawl / sash / garment trim / accessories
  for (const extra of def.buildExtras(B, m)) {
    group.add(createBodyPartMesh(extra.name, extra.parts, extra.mat, skeleton));
  }

  // Custom Lantern
  const lantern = buildLanternParts(B, def.lanternStyle);
  group.add(
    createBodyPartMesh('LanternBrass', lantern.brassParts, m.brass, skeleton),
    createBodyPartMesh('LanternGlass', lantern.glassParts, m.glass, skeleton),
    createBodyPartMesh('LanternFlameOuter', lantern.outerFlameParts, m.flameOuter, skeleton),
    createBodyPartMesh('LanternFlameCore', lantern.coreFlameParts, m.flameCore, skeleton)
  );

  const animations = buildAnimations(def.tempo ?? 1.0, def.crouchOffset ?? 0);
  return { group, animations };
}

const CHARACTER_SPECS = [
  {
    file: 'arivan.glb',
    name: 'Arivan',
    skinHex: 0x8e5638,
    hairHex: 0x17131c,
    brassHex: 0xd19a38,
    tunicHex: 0xf4eee0,
    lowerHex: 0xebe0c9,
    chestWidth: 1.15,
    armThick: 1.0,
    lanternStyle: 'classic',
    tempo: 1.0,
    buildHair: (B) => [
      { geo: new THREE.SphereGeometry(0.148, 16, 12), pos: [0, 1.745, -0.018], scale: [1.0, 1.02, 1.04], bone: B.Head },
      { geo: new THREE.ConeGeometry(0.065, 0.11, 7), pos: [0.03, 1.83, 0.08], rot: [0.85, 0.2, -0.35], bone: B.Head },
      { geo: new THREE.ConeGeometry(0.06, 0.10, 7), pos: [-0.04, 1.825, 0.085], rot: [0.9, -0.25, 0.3], bone: B.Head },
      { geo: new THREE.ConeGeometry(0.07, 0.12, 7), pos: [0, 1.86, 0.01], rot: [0.2, 0, 0], bone: B.Head },
      { geo: new THREE.SphereGeometry(0.125, 12, 10), pos: [0, 1.70, -0.065], scale: [1.02, 1.05, 0.85], bone: B.Head }
    ],
    buildExtras: (B) => {
      const indigo = new THREE.MeshStandardMaterial({ color: 0x1d2b6b, roughness: 0.8 });
      const gold = new THREE.MeshStandardMaterial({ color: 0xd4a13c, roughness: 0.5, metalness: 0.4 });
      const cord = new THREE.MeshStandardMaterial({ color: 0x3b2519, roughness: 0.9 });
      const thread = new THREE.MeshStandardMaterial({ color: 0xc93d28, roughness: 0.75 });
      return [
        {
          name: 'ShoulderCloth',
          mat: indigo,
          parts: [
            { geo: new THREE.CylinderGeometry(0.095, 0.11, 0.18, 10), pos: [0.135, 1.46, 0], rot: [0.15, 0, -0.35], scale: [1.1, 1, 1.15], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.11, 0.42, 0.045), pos: [0.02, 1.29, 0.13], rot: [0.06, 0.08, -0.58], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.115, 0.44, 0.045), pos: [0.02, 1.29, -0.125], rot: [-0.06, -0.08, -0.58], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.12, 0.26, 0.05), pos: [-0.12, 1.03, -0.05], rot: [0.12, 0.15, 0.15], bone: B.Spine }
          ]
        },
        {
          name: 'GoldTrim',
          mat: gold,
          parts: [{ geo: new THREE.TorusGeometry(0.205, 0.014, 6, 18), pos: [0, 0.265, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.92, 1], bone: B.Hips }]
        },
        {
          name: 'WaistCord',
          mat: cord,
          parts: [{ geo: new THREE.TorusGeometry(0.156, 0.016, 6, 18), pos: [0, 0.97, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.88, 1], bone: B.Hips }]
        },
        {
          name: 'ThreadBracelet',
          mat: thread,
          parts: [{ geo: new THREE.TorusGeometry(0.036, 0.008, 6, 12), pos: [0.21, 0.96, 0], rot: [Math.PI / 2, 0, 0], bone: B.LeftForeArm }]
        }
      ];
    }
  },
  {
    file: 'ilaveni.glb',
    name: 'Ilaveni',
    skinHex: 0x995e3e,
    hairHex: 0x16111a,
    brassHex: 0xe3b146,
    tunicHex: 0x1c7d82,
    lowerHex: 0x144e6e,
    chestWidth: 1.02,
    armThick: 0.86,
    skirtFlare: 0.275,
    lanternStyle: 'seeker',
    tempo: 1.08,
    buildHair: (B) => [
      { geo: new THREE.SphereGeometry(0.146, 16, 12), pos: [0, 1.74, -0.015], scale: [0.98, 1.02, 1.04], bone: B.Head },
      // Sleek parted locks
      { geo: new THREE.SphereGeometry(0.09, 10, 10), pos: [0.075, 1.75, 0.03], scale: [0.7, 1.1, 0.9], bone: B.Head },
      { geo: new THREE.SphereGeometry(0.09, 10, 10), pos: [-0.075, 1.75, 0.03], scale: [0.7, 1.1, 0.9], bone: B.Head },
      // Long braided hair cascading down back
      { geo: new THREE.CylinderGeometry(0.048, 0.038, 0.26, 8), pos: [0, 1.56, -0.14], rot: [0.2, 0, 0], bone: B.Head },
      { geo: new THREE.CylinderGeometry(0.038, 0.025, 0.28, 8), pos: [0, 1.32, -0.17], rot: [0.1, 0, 0], bone: B.Chest },
      { geo: new THREE.SphereGeometry(0.036, 8, 8), pos: [0, 1.18, -0.18], bone: B.Chest }
    ],
    buildExtras: (B, m) => {
      const turquoise = new THREE.MeshStandardMaterial({ color: 0x3bc2ba, roughness: 0.72 });
      const gold = new THREE.MeshStandardMaterial({ color: 0xe5b94c, roughness: 0.38, metalness: 0.65 });
      const pouch = new THREE.MeshStandardMaterial({ color: 0x734427, roughness: 0.85 });
      return [
        {
          name: 'DrapeStole',
          mat: turquoise,
          parts: [
            { geo: new THREE.BoxGeometry(0.11, 0.44, 0.045), pos: [-0.02, 1.29, 0.125], rot: [0.05, -0.06, 0.56], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.12, 0.48, 0.045), pos: [-0.02, 1.28, -0.125], rot: [-0.05, 0.06, 0.56], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.13, 0.32, 0.05), pos: [0.12, 1.0, -0.06], rot: [0.12, -0.12, -0.15], bone: B.Spine }
          ]
        },
        {
          name: 'GoldBordersAndBangles',
          mat: gold,
          parts: [
            { geo: new THREE.TorusGeometry(0.265, 0.014, 6, 20), pos: [0, 0.265, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.94, 1], bone: B.Hips },
            { geo: new THREE.TorusGeometry(0.155, 0.015, 6, 18), pos: [0, 0.96, 0], rot: [Math.PI / 2, 0, 0], scale: [1.02, 0.86, 1], bone: B.Hips },
            { geo: new THREE.TorusGeometry(0.036, 0.008, 6, 12), pos: [0.21, 0.97, 0], rot: [Math.PI / 2, 0, 0], bone: B.LeftForeArm },
            { geo: new THREE.TorusGeometry(0.036, 0.008, 6, 12), pos: [-0.21, 0.97, 0], rot: [Math.PI / 2, 0, 0], bone: B.RightForeArm },
            // Hair clasp
            { geo: new THREE.SphereGeometry(0.028, 8, 8), pos: [0, 1.66, -0.13], bone: B.Head }
          ]
        },
        {
          name: 'ExplorationPouch',
          mat: pouch,
          parts: [{ geo: new THREE.BoxGeometry(0.09, 0.13, 0.11), pos: [0.175, 0.96, 0.02], bone: B.Hips }]
        }
      ];
    }
  },
  {
    file: 'kavin.glb',
    name: 'Kavin',
    skinHex: 0x74442b,
    hairHex: 0x131016,
    brassHex: 0xc98f32,
    tunicHex: 0x6b4b32,
    lowerHex: 0xe6dbc5,
    chestWidth: 1.32,
    armThick: 1.15,
    skirtFlare: 0.225,
    lanternStyle: 'guardian',
    tempo: 0.96,
    buildHair: (B) => [
      // Short textured cropped silhouette
      { geo: new THREE.SphereGeometry(0.149, 14, 10), pos: [0, 1.745, -0.01], scale: [1.02, 0.96, 1.02], bone: B.Head },
      { geo: new THREE.BoxGeometry(0.24, 0.07, 0.22), pos: [0, 1.825, 0.01], bone: B.Head },
      { geo: new THREE.ConeGeometry(0.06, 0.07, 6), pos: [0, 1.86, 0.07], rot: [0.4, 0, 0], bone: B.Head }
    ],
    buildExtras: (B) => {
      const forestGreen = new THREE.MeshStandardMaterial({ color: 0x225a3c, roughness: 0.8 });
      const leather = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.88 });
      const antiqueGold = new THREE.MeshStandardMaterial({ color: 0xb88635, roughness: 0.45, metalness: 0.55 });
      return [
        {
          name: 'ForestShoulderCloth',
          mat: forestGreen,
          parts: [
            { geo: new THREE.CylinderGeometry(0.11, 0.125, 0.2, 10), pos: [0.15, 1.46, 0], rot: [0.15, 0, -0.35], scale: [1.15, 1, 1.2], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.135, 0.45, 0.05), pos: [0.02, 1.29, 0.14], rot: [0.06, 0.08, -0.56], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.135, 0.45, 0.05), pos: [0.02, 1.29, -0.135], rot: [-0.06, -0.08, -0.56], bone: B.Chest }
          ]
        },
        {
          name: 'LeatherBeltAndWraps',
          mat: leather,
          parts: [
            { geo: new THREE.CylinderGeometry(0.175, 0.175, 0.07, 16), pos: [0, 0.98, 0], scale: [1.12, 1, 0.88], bone: B.Hips },
            { geo: new THREE.CylinderGeometry(0.044, 0.042, 0.08, 10), pos: [0.21, 0.99, 0], bone: B.LeftForeArm },
            { geo: new THREE.CylinderGeometry(0.044, 0.042, 0.08, 10), pos: [-0.21, 0.99, 0], bone: B.RightForeArm }
          ]
        },
        {
          name: 'BeltBuckle',
          mat: antiqueGold,
          parts: [{ geo: new THREE.BoxGeometry(0.065, 0.055, 0.03), pos: [0, 0.98, 0.155], bone: B.Hips }]
        }
      ];
    }
  },
  {
    file: 'maravan.glb',
    name: 'Maravan',
    skinHex: 0x8a583b,
    hairHex: 0xb7b9c2,
    brassHex: 0xc28a38,
    tunicHex: 0xe8decb,
    lowerHex: 0xe4d7bf,
    chestWidth: 1.14,
    armThick: 0.96,
    lanternStyle: 'master',
    tempo: 0.88,
    crouchOffset: 0.06,
    buildHair: (B) => [
      // Silver-grey swept hair + full beard & moustache
      { geo: new THREE.SphereGeometry(0.146, 16, 12), pos: [0, 1.745, -0.022], scale: [1.0, 1.0, 1.04], bone: B.Head },
      { geo: new THREE.SphereGeometry(0.122, 12, 10), pos: [0, 1.70, -0.07], scale: [1.02, 1.0, 0.82], bone: B.Head },
      // Beard
      { geo: new THREE.ConeGeometry(0.092, 0.145, 10), pos: [0, 1.59, 0.072], rot: [Math.PI, 0, 0], scale: [1.0, 1, 0.78], bone: B.Head },
      // Moustache
      { geo: new THREE.BoxGeometry(0.10, 0.026, 0.036), pos: [0, 1.655, 0.132], bone: B.Head }
    ],
    buildExtras: (B) => {
      const burgundy = new THREE.MeshStandardMaterial({ color: 0x6f1f30, roughness: 0.78 });
      const bronze = new THREE.MeshStandardMaterial({ color: 0x9c6d39, roughness: 0.42, metalness: 0.65 });
      return [
        {
          name: 'BurgundyShawl',
          mat: burgundy,
          parts: [
            // Draped across both shoulders like a master artisan shawl
            { geo: new THREE.CylinderGeometry(0.175, 0.19, 0.16, 14), pos: [0, 1.44, 0], scale: [1.22, 1, 0.86], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.12, 0.46, 0.045), pos: [0.07, 1.24, 0.135], rot: [0.04, 0, -0.18], bone: B.Chest },
            { geo: new THREE.BoxGeometry(0.14, 0.42, 0.05), pos: [0, 1.24, -0.13], bone: B.Chest }
          ]
        },
        {
          name: 'BronzeBeltAndToolPouch',
          mat: bronze,
          parts: [
            { geo: new THREE.TorusGeometry(0.16, 0.017, 6, 18), pos: [0, 0.96, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 0.88, 1], bone: B.Hips },
            { geo: new THREE.TorusGeometry(0.205, 0.013, 6, 18), pos: [0, 0.265, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 0.94, 1], bone: B.Hips },
            { geo: new THREE.BoxGeometry(0.085, 0.13, 0.10), pos: [0.17, 0.94, -0.02], bone: B.Hips },
            { geo: new THREE.TorusGeometry(0.036, 0.008, 6, 12), pos: [0.21, 0.96, 0], rot: [Math.PI / 2, 0, 0], bone: B.LeftForeArm }
          ]
        }
      ];
    }
  }
];

async function generateAll() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const exporter = new GLTFExporter();

  for (const spec of CHARACTER_SPECS) {
    const { group, animations } = buildCharacter(spec);
    const glbBuffer = await new Promise((resolve, reject) => {
      exporter.parse(
        group,
        (res) => resolve(Buffer.from(res)),
        (err) => reject(err),
        { binary: true, animations }
      );
    });
    const outPath = path.join(OUT_DIR, spec.file);
    fs.writeFileSync(outPath, glbBuffer);
    console.log(`Generated ${spec.name} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB) -> ${outPath}`);
  }
}

generateAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
