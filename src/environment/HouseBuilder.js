import * as THREE from 'three';

/**
 * Generates traditional Tamil village tiled-roof houses with warm terracotta roofs,
 * limestone/ochre walls, wooden veranda pillars (thinnai), wooden doors, and windows
 * that glow warmly once the surrounding lamps/village are restored.
 */
export class HouseBuilder {
  constructor() {
    this.wallMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb4, roughness: 0.88 });
    this.ochreMat = new THREE.MeshStandardMaterial({ color: 0xc59b6d, roughness: 0.86 });
    this.roofMat = new THREE.MeshStandardMaterial({ color: 0xa6492e, roughness: 0.78 });
    this.woodMat = new THREE.MeshStandardMaterial({ color: 0x4f301d, roughness: 0.82 });
    this.stoneMat = new THREE.MeshStandardMaterial({ color: 0x565468, roughness: 0.92 });
    this.windowOffMat = new THREE.MeshStandardMaterial({
      color: 0x1e2138,
      emissive: 0xffa638,
      emissiveIntensity: 0.05,
      roughness: 0.5
    });
    this.houseGlowMaterials = [];
  }

  createHouse({ width = 6, depth = 5, height = 3.2, rotationY = 0, porch = true, levelId = 1 }) {
    const group = new THREE.Group();

    // Stone plinth / thinnai base
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.4, depth + (porch ? 1.4 : 0.4)), this.stoneMat);
    plinth.position.set(0, 0.2, porch ? 0.5 : 0);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    group.add(plinth);

    // Main walls
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), this.wallMat);
    wall.position.set(0, 0.4 + height / 2, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Traditional terracotta base band
    const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.65, depth + 0.04), this.ochreMat);
    band.position.set(0, 0.72, 0);
    group.add(band);

    // Sloped Tamil terracotta roof (gable prism via 4-sided cylinder/extrude)
    const roofGeo = new THREE.ConeGeometry(Math.max(width, depth) * 0.78, 1.9, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, this.roofMat);
    roof.scale.set(width / Math.max(width, depth) * 1.05, 1, depth / Math.max(width, depth) * 1.08);
    roof.position.set(0, 0.4 + height + 0.9, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    // Wooden carved front door
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.95, 0.12), this.woodMat);
    door.position.set(0, 1.38, depth / 2 + 0.04);
    group.add(door);

    // Windows that illuminate progressively
    const winMat = this.windowOffMat.clone();
    this.houseGlowMaterials.push({ mat: winMat, levelId });

    const winLeft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.12), winMat);
    winLeft.position.set(-width * 0.28, 2.05, depth / 2 + 0.04);
    const winRight = winLeft.clone();
    winRight.position.x = width * 0.28;
    group.add(winLeft, winRight);

    // Front veranda (thinnai) overhang & carved wooden pillars
    if (porch) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.14, 1.45), this.roofMat);
      eave.position.set(0, 2.65, depth / 2 + 0.68);
      eave.rotation.x = 0.14;
      eave.castShadow = true;
      group.add(eave);

      const pillarOffsets = [-width * 0.42, width * 0.42];
      for (const px of pillarOffsets) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 8), this.woodMat);
        pillar.position.set(px, 1.5, depth / 2 + 1.1);
        pillar.castShadow = true;
        group.add(pillar);
      }
    }

    group.rotation.y = rotationY;
    return group;
  }

  /**
   * Brightens village house windows based on per-level restoration ratio (0..1).
   */
  setLevelWarmth(levelId, ratio) {
    for (const entry of this.houseGlowMaterials) {
      if (entry.levelId === levelId) {
        entry.mat.emissiveIntensity = 0.05 + ratio * 1.45;
        entry.mat.color.setHex(ratio > 0.4 ? 0xffe2a0 : 0x1e2138);
      }
    }
  }
}
