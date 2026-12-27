import * as THREE from 'three';

/**
 * Reusable stylized trees across Emberfield (coconut palms), Frostvale (snowy pines),
 * and Mistwood (ancient mossy canopy trees) with gentle wind sway.
 */
export class TreeBuilder {
  constructor() {
    this.trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b35, roughness: 0.9 });
    this.frondMat = new THREE.MeshStandardMaterial({ color: 0x264b2c, roughness: 0.82 });
    this.canopyMat = new THREE.MeshStandardMaterial({ color: 0x24462c, roughness: 0.85 });
    this.pineMat = new THREE.MeshStandardMaterial({ color: 0x1e4238, roughness: 0.86 });
    this.snowCapMat = new THREE.MeshStandardMaterial({ color: 0xe6effa, roughness: 0.72 });
    this.mistCanopyMat = new THREE.MeshStandardMaterial({ color: 0x1b4c42, roughness: 0.84 });
    this.swayNodes = [];
  }

  clear() {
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

  createPineTree(x, z, scale = 1.0) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.8, 7), this.trunkMat);
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    group.add(trunk);

    const crown = new THREE.Group();
    crown.position.y = 1.7;
    const tiers = [
      { r: 1.55, h: 2.0, y: 0.8 },
      { r: 1.2, h: 1.75, y: 2.0 },
      { r: 0.82, h: 1.4, y: 3.05 }
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), this.pineMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      crown.add(cone);

      const snow = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.72, t.h * 0.45, 7), this.snowCapMat);
      snow.position.y = t.y + t.h * 0.28;
      crown.add(snow);
    }
    group.add(crown);
    this.swayNodes.push({ node: crown, phase: Math.random() * Math.PI * 2, strength: 0.04 });
    return group;
  }

  createShadeTree(x, z, scale = 1.0, misty = false) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.7, 8), this.trunkMat);
    trunk.position.y = 1.35;
    trunk.castShadow = true;
    group.add(trunk);

    const crown = new THREE.Group();
    crown.position.y = 2.8;
    const mat = misty ? this.mistCanopyMat : this.canopyMat;
    for (const [px, py, pz, r] of [
      [0, 0.3, 0, 1.55],
      [0.9, -0.1, 0.4, 1.1],
      [-0.85, 0, -0.45, 1.15],
      [0.15, 0.1, -0.85, 1.05]
    ]) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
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
