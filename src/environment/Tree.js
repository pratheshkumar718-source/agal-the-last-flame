import * as THREE from 'three';

/**
 * Reusable stylized low-poly South Indian coconut palm and shade trees with wind sway.
 */
export class TreeBuilder {
  constructor() {
    this.trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b35, roughness: 0.9 });
    this.frondMat = new THREE.MeshStandardMaterial({ color: 0x264b2c, roughness: 0.82 });
    this.canopyMat = new THREE.MeshStandardMaterial({ color: 0x24462c, roughness: 0.85 });
    this.swayNodes = [];
  }

  createCoconutPalm(x, z, height = 5.4, lean = 0.16) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const segments = 5;
    let parent = group;
    for (let i = 0; i < segments; i++) {
      const segLen = height / segments;
      const rBot = 0.24 - i * 0.028;
      const rTop = 0.21 - i * 0.028;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segLen, 7), this.trunkMat);
      seg.position.y = i === 0 ? segLen / 2 : segLen;
      seg.rotation.z = lean * (i === 0 ? 0.4 : 0.25);
      seg.castShadow = true;
      parent.add(seg);
      parent = seg;
    }

    const crown = new THREE.Group();
    crown.position.y = (height / segments) * 0.55;
    for (let f = 0; f < 7; f++) {
      const angle = (f / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.35, 5), this.frondMat);
      frond.scale.set(0.55, 1, 0.2);
      frond.rotation.order = 'YXZ';
      frond.rotation.y = angle;
      frond.rotation.x = Math.PI * 0.36;
      frond.position.set(Math.sin(angle) * 0.95, 0.05, Math.cos(angle) * 0.95);
      frond.castShadow = true;
      crown.add(frond);
    }
    parent.add(crown);
    this.swayNodes.push({ node: crown, phase: Math.random() * Math.PI * 2, strength: 0.08 });
    return group;
  }

  createShadeTree(x, z, scale = 1.0) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.5, 8), this.trunkMat);
    trunk.position.y = 1.25;
    trunk.castShadow = true;
    group.add(trunk);

    const crown = new THREE.Group();
    crown.position.y = 2.6;
    const puffs = [
      [0, 0.3, 0, 1.55],
      [0.9, -0.1, 0.4, 1.1],
      [-0.85, 0, -0.45, 1.15],
      [0.15, 0.1, -0.85, 1.05]
    ];
    for (const [px, py, pz, r] of puffs) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), this.canopyMat);
      leaf.position.set(px, py, pz);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      crown.add(leaf);
    }
    group.add(crown);
    this.swayNodes.push({ node: crown, phase: Math.random() * Math.PI * 2, strength: 0.045 });
    return group;
  }

  update(time, windVector, windIntensity) {
    for (const item of this.swayNodes) {
      const wave = Math.sin(time * (1.8 + windIntensity * 3.0) + item.phase);
      const amp = item.strength * (0.4 + windIntensity * 1.8);
      item.node.rotation.z = -windVector.x * amp + wave * amp * 0.45;
      item.node.rotation.x = windVector.z * amp + wave * amp * 0.3;
    }
  }
}
