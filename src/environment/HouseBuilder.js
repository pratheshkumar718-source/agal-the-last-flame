import * as THREE from 'three';

/**
 * Generates traditional village tiled-roof homes, snow-capped alpine cabins,
 * and mossy forest cottages with windows that warm up as lamps are lit.
 */
export class HouseBuilder {
  constructor() {
    this.wallMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb4, roughness: 0.88 });
    this.ochreMat = new THREE.MeshStandardMaterial({ color: 0xc59b6d, roughness: 0.86 });
    this.roofTerracotta = new THREE.MeshStandardMaterial({ color: 0xa6492e, roughness: 0.78 });
    this.roofSnow = new THREE.MeshStandardMaterial({ color: 0xdce7f5, roughness: 0.72 });
    this.roofMoss = new THREE.MeshStandardMaterial({ color: 0x2f5446, roughness: 0.86 });
    this.woodMat = new THREE.MeshStandardMaterial({ color: 0x4f301d, roughness: 0.82 });
    this.stoneMat = new THREE.MeshStandardMaterial({ color: 0x565468, roughness: 0.92 });
    this.snowWallMat = new THREE.MeshStandardMaterial({ color: 0x9aa6bd, roughness: 0.86 });
    this.forestWallMat = new THREE.MeshStandardMaterial({ color: 0x7a7b6d, roughness: 0.9 });
    this.windowOffMat = new THREE.MeshStandardMaterial({
      color: 0x1e2138,
      emissive: 0xffa638,
      emissiveIntensity: 0.05,
      roughness: 0.5
    });
    this.houseGlowMaterials = [];
    this.houseGlowRecords = [];
  }

  clear() {
    this.houseGlowMaterials = [];
    this.houseGlowRecords = [];
  }

  createHouse({ width = 6, depth = 5, height = 3.2, rotationY = 0, porch = true, theme = 'emberfield', worldZ = 0 }) {
    const group = new THREE.Group();

    const wallMat =
      theme === 'frostvale' ? this.snowWallMat : theme === 'mistwood' ? this.forestWallMat : this.wallMat;
    const roofMat =
      theme === 'frostvale' ? this.roofSnow : theme === 'mistwood' ? this.roofMoss : this.roofTerracotta;

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.5, 0.4, depth + (porch ? 1.4 : 0.4)),
      this.stoneMat
    );
    plinth.position.set(0, 0.2, porch ? 0.5 : 0);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    group.add(plinth);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
    wall.position.set(0, 0.4 + height / 2, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    if (theme === 'emberfield') {
      const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.65, depth + 0.04), this.ochreMat);
      band.position.set(0, 0.72, 0);
      group.add(band);
    }

    const roofGeo = new THREE.ConeGeometry(Math.max(width, depth) * 0.78, 1.9, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.scale.set((width / Math.max(width, depth)) * 1.05, 1, (depth / Math.max(width, depth)) * 1.08);
    roof.position.set(0, 0.4 + height + 0.9, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.95, 0.12), this.woodMat);
    door.position.set(0, 1.38, depth / 2 + 0.04);
    group.add(door);

    const winMat = this.windowOffMat.clone();
    this.houseGlowMaterials.push(winMat);
    this.houseGlowRecords.push({ mat: winMat, z: worldZ });

    const winLeft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.12), winMat);
    winLeft.position.set(-width * 0.28, 2.05, depth / 2 + 0.04);
    const winRight = winLeft.clone();
    winRight.position.x = width * 0.28;
    group.add(winLeft, winRight);

    if (porch) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.14, 1.45), roofMat);
      eave.position.set(0, 2.65, depth / 2 + 0.68);
      eave.rotation.x = 0.14;
      eave.castShadow = true;
      group.add(eave);

      for (const px of [-width * 0.42, width * 0.42]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 8), this.woodMat);
        pillar.position.set(px, 1.5, depth / 2 + 1.1);
        pillar.castShadow = true;
        group.add(pillar);
      }
    }

    group.rotation.y = rotationY;
    return group;
  }

  setTownWarmth(ratio, restorationStage = 0) {
    const r = Math.max(0, Math.min(1, ratio));
    const stageBoost = restorationStage >= 3 ? 0.45 : restorationStage >= 2 ? 0.25 : restorationStage >= 1 ? 0.1 : 0;
    const intensity = 0.04 + r * 1.3 + stageBoost;
    for (let i = 0; i < this.houseGlowMaterials.length; i++) {
      const mat = this.houseGlowMaterials[i];
      // Stage 1 warms half the homes, Stage 2+ warms all homes progressively
      const activeFactor = restorationStage === 0 ? r * 0.4 : restorationStage === 1 && i % 2 === 1 ? 0.35 : 1.0;
      mat.emissiveIntensity = intensity * activeFactor;
      mat.color.setHex(intensity * activeFactor > 0.32 ? 0xffe2a0 : 0x1e2138);
    }
  }

  /**
   * Progressively illuminates house windows from north to south as the golden light wavefront passes.
   */
  setWavefrontWarmth(waveFrontZ, targetIntensity = 2.05) {
    for (const rec of this.houseGlowRecords) {
      if (rec.z <= waveFrontZ) {
        const passedDist = Math.min(1, (waveFrontZ - rec.z) / 14);
        const val = 0.35 + passedDist * (targetIntensity - 0.35);
        rec.mat.emissiveIntensity = val;
        rec.mat.color.setHex(0xffe5a8);
      }
    }
  }
}
