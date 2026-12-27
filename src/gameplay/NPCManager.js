import * as THREE from 'three';
import { dist2D } from '../utils/Helpers.js';

/**
 * Town-specific English-only NPCs (Grandfather, elders, adult men & women, and children)
 * built with articulated stylized 3D bodies, expressive eyes, hairstyles, layered traditional garments,
 * and state-driven animations (idle, walk, talk, celebrate, flee, shelter, protect_flame, look_monster, farewell).
 */
export class NPCManager {
  constructor(scene) {
    this.scene = scene;
    this.npcs = [];
    this._time = 0;
  }

  clear() {
    for (const npc of this.npcs) {
      npc.mesh.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
      this.scene.remove(npc.mesh);
    }
    this.npcs = [];
  }

  _createCharacterMesh({
    archetype = 'adult_m', // 'elder_m' | 'elder_f' | 'adult_m' | 'adult_f' | 'child'
    skinColor = 0x8a5438,
    clothColor = 0xd8cdb8,
    shawlColor = 0x7c3b2b,
    hairColor = 0x1e1922,
    hasBeard = false,
    hasPot = false,
    scale = 1.0
  }) {
    const group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68 });
    const clothMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.85 });
    const shawlMat = new THREE.MeshStandardMaterial({ color: shawlColor, roughness: 0.78 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.86 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.3 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x1b110d, roughness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xdba844, roughness: 0.45, metalness: 0.3 });

    const isChild = archetype === 'child';
    const isFemale = archetype === 'adult_f' || archetype === 'elder_f';
    const isElder = archetype === 'elder_m' || archetype === 'elder_f';

    // Articulated Legs + Barefoot/Sandal Feet
    const leftLeg = new THREE.Group();
    leftLeg.position.set(0.09, 0.56, 0);
    const rightLeg = new THREE.Group();
    rightLeg.position.set(-0.09, 0.56, 0);
    for (const leg of [leftLeg, rightLeg]) {
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.48, 8), skinMat);
      shin.position.y = -0.24;
      shin.castShadow = true;
      leg.add(shin);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.14), skinMat);
      foot.position.set(0, -0.51, 0.03);
      leg.add(foot);
      group.add(leg);
    }

    // Layered Lower Garment (Veshti / Pavadai)
    const lowerSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.165 : 0.155, isFemale ? 0.26 : 0.21, 0.58, 12),
      clothMat
    );
    lowerSkirt.position.y = 0.48;
    lowerSkirt.castShadow = true;
    lowerSkirt.receiveShadow = true;
    group.add(lowerSkirt);

    // Decorative hem border
    const hemBorder = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.258 : 0.208, isFemale ? 0.266 : 0.214, 0.06, 12),
      trimMat
    );
    hemBorder.position.y = 0.21;
    group.add(hemBorder);

    // Upper Body Pivot (for breathing, bowing, looking at monster)
    const upperBody = new THREE.Group();
    upperBody.position.y = 0.78;
    group.add(upperBody);

    const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.158, 0.08, 12), trimMat);
    waistBand.position.y = 0.02;
    upperBody.add(waistBand);

    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.15 : 0.175, 0.145, 0.44, 12),
      isFemale ? shawlMat : clothMat
    );
    chest.position.y = 0.26;
    chest.castShadow = true;
    upperBody.add(chest);

    // Layered Draped Shoulder Cloth / Shawl
    if (isFemale) {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.28), clothMat);
      drape.position.set(0.04, 0.27, 0.02);
      drape.rotation.z = 0.48;
      upperBody.add(drape);
    } else {
      const shoulderCloth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.50, 0.30), shawlMat);
      shoulderCloth.position.set(-0.04, 0.26, 0.01);
      shoulderCloth.rotation.z = -0.45;
      upperBody.add(shoulderCloth);
    }

    // Neck + Articulated Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.54, 0);
    upperBody.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.09, 8), skinMat);
    neck.position.y = 0.02;
    headGroup.add(neck);

    const headR = isChild ? 0.145 : 0.135;
    const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 14, 12), skinMat);
    head.scale.set(0.95, 1.06, 1.0);
    head.position.y = 0.14;
    head.castShadow = true;
    headGroup.add(head);

    // Nose + Expressive Eyes & Eyebrows
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 5), skinMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.135, headR * 0.98);
    headGroup.add(nose);

    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), eyeWhiteMat);
      sclera.scale.set(1.15, 0.85, 0.6);
      sclera.position.set(side * 0.048, 0.155, headR * 0.88);
      headGroup.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), irisMat);
      iris.position.set(side * 0.048, 0.155, headR * 0.95);
      headGroup.add(iris);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.011, 0.015), hairMat);
      brow.position.set(side * 0.048, 0.185, headR * 0.9);
      brow.rotation.z = side * (isElder ? -0.12 : 0.08);
      headGroup.add(brow);
    }

    // Distinct Hairstyles per archetype
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.05, 12, 10), hairMat);
    hairCap.scale.set(1.02, 0.92, 1.04);
    hairCap.position.set(0, 0.175, -0.02);
    headGroup.add(hairCap);

    if (isFemale) {
      // Braided coil + floral ornament
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), hairMat);
      bun.position.set(0, 0.11, -headR * 1.02);
      headGroup.add(bun);

      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.018, 0.28, 8), hairMat);
      braid.position.set(0, -0.02, -headR * 0.96);
      braid.rotation.x = 0.18;
      headGroup.add(braid);

      const flowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 6, 12), trimMat);
      flowerRing.position.set(0, 0.11, -headR * 0.95);
      headGroup.add(flowerRing);
    } else if (isElder) {
      // Tidy elder knot at back + silver-grey facial hair
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), hairMat);
      knot.position.set(0, 0.12, -headR * 0.95);
      headGroup.add(knot);
    } else {
      // Youthful thick forelock crop
      const forelock = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.72, 8, 8), hairMat);
      forelock.scale.set(1.2, 0.55, 0.8);
      forelock.position.set(0, 0.24, 0.04);
      headGroup.add(forelock);
    }

    if (hasBeard) {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.16, 8), hairMat);
      beard.rotation.x = Math.PI;
      beard.position.set(0, 0.015, headR * 0.58);
      headGroup.add(beard);

      const moustache = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.03), hairMat);
      moustache.position.set(0, 0.095, headR * 0.92);
      headGroup.add(moustache);
    }

    // Articulated Left & Right Arms
    const leftArm = new THREE.Group();
    leftArm.position.set(0.20, 0.43, 0);
    const rightArm = new THREE.Group();
    rightArm.position.set(-0.20, 0.43, 0);

    for (const arm of [leftArm, rightArm]) {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.16, 8), isFemale ? shawlMat : clothMat);
      sleeve.position.y = -0.08;
      arm.add(sleeve);

      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.28, 8), skinMat);
      limb.position.y = -0.26;
      limb.castShadow = true;
      arm.add(limb);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), skinMat);
      hand.position.y = -0.41;
      arm.add(hand);

      upperBody.add(arm);
    }

    // Optional traditional clay pot or festival prop held by artisan/villager
    if (hasPot) {
      const pot = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xb45c39, roughness: 0.78 })
      );
      pot.scale.set(1, 0.85, 1);
      pot.position.set(0.05, -0.35, 0.12);
      leftArm.add(pot);
    }

    group.scale.setScalar(scale);
    return {
      group,
      rig: { upperBody, headGroup, leftArm, rightArm, leftLeg, rightLeg }
    };
  }

  loadTownNPCs(townId) {
    this.clear();

    const byTown = {
      emberfield: [
        {
          id: 'ef_elder',
          name: 'Grandfather (Elder Bran)',
          archetype: 'elder_m',
          skinColor: 0x88563c,
          hairColor: 0xbfc4cf,
          hasBeard: true,
          x: -4.2,
          z: 34.5,
          unlockAtStage: 0,
          patrolRadius: 0,
          clothColor: 0xf1e8d6,
          shawlColor: 0x6b2628,
          scale: 0.98,
          lines: [
            'Look north, Arivan — the Wind Monster stands right behind the Great Sacred Agal, blowing darkness down our street.',
            'Guard that flame carefully! Hold SPACE or SHIELD when its gusts strike, and restore our street lamps to weaken it.'
          ]
        },
        {
          id: 'ef_potter',
          name: 'Velan the Potter',
          archetype: 'adult_m',
          skinColor: 0x7d4c32,
          hairColor: 0x1a151c,
          hasPot: true,
          x: 6.4,
          z: 18.5,
          unlockAtStage: 1,
          patrolRadius: 0.9,
          clothColor: 0xe3ccb0,
          shawlColor: 0xa64a28,
          scale: 1.0,
          lines: [
            'The first lights are returning to Emberfield! Every clay Agal lamp along this street was crafted by our neighbors.',
            'Beyond the courtyard, light Gold (East), then Cyan (West), then Emerald (North) to open the summit gate!'
          ]
        },
        {
          id: 'ef_mira',
          name: 'Mira',
          archetype: 'adult_f',
          skinColor: 0x8e583b,
          hairColor: 0x18131a,
          x: -6.2,
          z: 24,
          unlockAtStage: 1,
          patrolRadius: 1.2,
          clothColor: 0xf0ca65,
          shawlColor: 0x246b5e,
          scale: 0.95,
          lines: [
            'Even in the storm, seeing the lamps relight gives everyone courage. Look for 3 Golden Embers hidden in the corners!'
          ]
        },
        {
          id: 'ef_arun',
          name: 'Arun',
          archetype: 'child',
          skinColor: 0x945c3f,
          hairColor: 0x19141b,
          x: -5.4,
          z: 30.5,
          unlockAtStage: 2,
          patrolRadius: 1.4,
          clothColor: 0xf2e6cc,
          shawlColor: 0x3b6fa3,
          scale: 0.74,
          lines: [
            'Watch the northern gate! Once all three colored star lamps glow in order, the barrier vanishes!'
          ]
        },
        {
          id: 'ef_kamala',
          name: 'Elder Kamala',
          archetype: 'elder_f',
          skinColor: 0x845238,
          hairColor: 0xc8ccd6,
          x: 6.2,
          z: 9.5,
          unlockAtStage: 2,
          patrolRadius: 0.6,
          clothColor: 0xe6d4a8,
          shawlColor: 0x733245,
          scale: 0.94,
          lines: [
            'Each lamp sends a spark straight toward that Wind Monster behind the summit lamp. It weakens, yet only the Great Sacred Agal can destroy it!'
          ]
        },
        {
          id: 'ef_devan',
          name: 'Devan',
          archetype: 'adult_m',
          skinColor: 0x75472f,
          hairColor: 0x1b161e,
          x: -6.0,
          z: -4.0,
          unlockAtStage: 2,
          patrolRadius: 1.0,
          clothColor: 0xeadfc7,
          shawlColor: 0x2d5e3e,
          scale: 1.02,
          lines: [
            'The wind blows straight down the main road from the northern dais. Use the covered stone shelters whenever your flame flickers!'
          ]
        },
        {
          id: 'ef_tara',
          name: 'Tara',
          archetype: 'adult_f',
          skinColor: 0x8a5438,
          hairColor: 0x18131a,
          x: 5.5,
          z: -16,
          unlockAtStage: 3,
          patrolRadius: 1.1,
          clothColor: 0xf4c45c,
          shawlColor: 0x5c367a,
          scale: 0.95,
          lines: [
            'The summit markers are glowing! Climb north, ignite the Great Sacred Agal, and end the Wind Monster forever!'
          ]
        },
        {
          id: 'ef_kavya',
          name: 'Kavya',
          archetype: 'child',
          skinColor: 0x925b3f,
          hairColor: 0x1c161e,
          x: 5.2,
          z: 27,
          unlockAtStage: 3,
          patrolRadius: 1.3,
          clothColor: 0xffd27a,
          shawlColor: 0xb83c54,
          scale: 0.72,
          lines: [
            'Look! Almost every home is shining again!'
          ]
        }
      ],
      frostvale: [
        {
          id: 'fv_mountaineer',
          name: 'Soren the Mountaineer',
          archetype: 'elder_m',
          skinColor: 0xc29278,
          hairColor: 0xd0d6e0,
          hasBeard: true,
          x: -4.2,
          z: 33.8,
          unlockAtStage: 0,
          patrolRadius: 0,
          clothColor: 0x455873,
          shawlColor: 0xd9e4f2,
          scale: 1.02,
          lines: [
            'Frostvale’s icy gales pour straight from the monster behind the northern Spire. Rest inside heated shelters whenever needed!',
            'Light both shoreline crystal lamps to thaw the frozen lake bridge.'
          ]
        },
        {
          id: 'fv_lina',
          name: 'Lina',
          archetype: 'child',
          skinColor: 0xc99c84,
          hairColor: 0x4d3428,
          x: -6.5,
          z: 21,
          unlockAtStage: 1,
          patrolRadius: 1.0,
          clothColor: 0x3b6fa3,
          shawlColor: 0xf0d699,
          scale: 0.78,
          lines: [
            'Look! Those first golden lamps are already warming the snow along the street.'
          ]
        },
        {
          id: 'fv_hearth',
          name: 'Freya the Hearthkeeper',
          archetype: 'adult_f',
          skinColor: 0xbd8d74,
          hairColor: 0x5c3324,
          x: 5.5,
          z: -32,
          unlockAtStage: 2,
          patrolRadius: 1.0,
          clothColor: 0xe8b954,
          shawlColor: 0x7a2e45,
          scale: 0.95,
          lines: [
            'Light the Alpine Stars in order: Ice Blue (West), Gold (East), then Emerald (North).'
          ]
        },
        {
          id: 'fv_erik',
          name: 'Erik',
          archetype: 'adult_m',
          skinColor: 0xb6866e,
          hairColor: 0x382820,
          x: -6.5,
          z: -38,
          unlockAtStage: 3,
          patrolRadius: 1.1,
          clothColor: 0x2c4b6e,
          shawlColor: 0xe8c77b,
          scale: 1.0,
          lines: [
            'Hope is spreading across the mountain! Climb the ridge to ignite the Frostvale Spire and destroy the Wind Monster!'
          ]
        }
      ],
      mistwood: [
        {
          id: 'mw_forester',
          name: 'Rowan the Forester',
          archetype: 'elder_m',
          skinColor: 0x9b6b4c,
          hairColor: 0xc5ccd1,
          hasBeard: true,
          x: -4.2,
          z: 33.8,
          unlockAtStage: 0,
          patrolRadius: 0,
          clothColor: 0x2d5444,
          shawlColor: 0x8f6b40,
          scale: 1.0,
          lines: [
            'Even through the forest mist, the Wind Monster blows down from the Sanctuary Beacon.',
            'Light the Twin Grove Lanterns before the wooden bridge to reveal the hidden stream lamps.'
          ]
        },
        {
          id: 'mw_wayfinder',
          name: 'Sylvi the Wayfinder',
          archetype: 'adult_f',
          skinColor: 0xa17052,
          hairColor: 0x231b24,
          x: -6.0,
          z: 16,
          unlockAtStage: 1,
          patrolRadius: 0.9,
          clothColor: 0x99f0ce,
          shawlColor: 0x1d6b66,
          scale: 0.96,
          lines: [
            'The first lights are parting the forest mist! Gather 3 Forest Wisps along the outer banks for a bonus reward.'
          ]
        },
        {
          id: 'mw_scout',
          name: 'Pip the Scout',
          archetype: 'child',
          skinColor: 0xa87758,
          hairColor: 0x3b271c,
          x: 5.8,
          z: -19,
          unlockAtStage: 2,
          patrolRadius: 1.1,
          clothColor: 0x3b6fa3,
          shawlColor: 0xe6b445,
          scale: 0.76,
          lines: [
            'Beyond the bridge, light the two amber Spirit Lamps first — they reveal the glowing stepping stones and inner teal lamps!'
          ]
        },
        {
          id: 'mw_warden',
          name: 'Warden Lyra',
          archetype: 'adult_f',
          skinColor: 0x936245,
          hairColor: 0x1a151d,
          x: -6.2,
          z: -36,
          unlockAtStage: 3,
          patrolRadius: 1.0,
          clothColor: 0x7ef2c8,
          shawlColor: 0x1b473d,
          scale: 0.97,
          lines: [
            'The Sanctuary pathway glows clearly! Head north and shatter the Wind Monster with the Sanctuary Beacon.'
          ]
        }
      ]
    };

    const defs = byTown[townId] || byTown.emberfield;
    for (const d of defs) {
      const { group, rig } = this._createCharacterMesh(d);
      group.position.set(d.x, 0, d.z);
      group.visible = d.unlockAtStage === 0;
      this.scene.add(group);
      this.npcs.push({
        ...d,
        originX: d.x,
        originZ: d.z,
        mesh: group,
        rig,
        animMode: 'idle', // 'idle'|'walk'|'talk'|'celebrate'|'flee'|'shelter'|'hold_lantern'|'protect_flame'|'look_monster'|'farewell'
        visible: d.unlockAtStage === 0,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  setAnimMode(npcId, mode) {
    const npc = this.npcs.find((n) => n.id === npcId);
    if (npc) npc.animMode = mode;
  }

  setAllAnimMode(mode, excludeId = null) {
    for (const npc of this.npcs) {
      if (excludeId && npc.id === excludeId) continue;
      npc.animMode = mode;
    }
  }

  getNearestNPC(x, z, maxDist = 2.8) {
    let best = null;
    let bestDist = maxDist;
    for (const npc of this.npcs) {
      if (!npc.visible) continue;
      const d = dist2D(x, z, npc.mesh.position.x, npc.mesh.position.z);
      if (d <= bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    return best;
  }

  updateVisibility(restorationStage = 0, victory = false) {
    for (const npc of this.npcs) {
      const shouldShow = victory || restorationStage >= npc.unlockAtStage;
      npc.visible = shouldShow;
      npc.mesh.visible = shouldShow;
      if (!victory && (npc.animMode === 'flee' || npc.animMode === 'shelter')) {
        npc.animMode = 'idle';
      }
    }
  }

  /**
   * Positions villagers along the restored streets and around lamps with varied
   * celebration animations (cheering, clapping, admiring the Great Sacred Agal, and joyful running children).
   */
  startTownCelebration(beaconZ = -77) {
    const celebModes = ['celebrate', 'cheer_clap', 'admire'];
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      npc.visible = true;
      npc.mesh.visible = true;
      if (npc.archetype === 'child') {
        npc.animMode = 'run_joy';
        npc.celebOriginX = i % 2 === 0 ? -1.8 : 1.8;
        npc.celebOriginZ = 14 - i * 2.5;
        npc.mesh.position.set(npc.celebOriginX, 0, npc.celebOriginZ);
      } else {
        const assigned = celebModes[i % celebModes.length];
        npc.animMode = assigned;
        // Gather warmly along the main illuminated avenue & courtyard looking north toward the Giant Agal
        const side = i % 2 === 0 ? -1 : 1;
        const laneZ = i < 2 ? -24 + i * 8 : -8 + (i - 2) * 8.5;
        npc.mesh.position.set(side * (2.6 + (i % 3) * 1.4), 0, laneZ);
        npc.mesh.rotation.y =
          assigned === 'admire'
            ? Math.atan2(0 - npc.mesh.position.x, beaconZ - npc.mesh.position.z)
            : Math.atan2(0 - npc.mesh.position.x, 12 - npc.mesh.position.z);
      }
    }
  }

  _animateRig(npc, t, isMoving) {
    const r = npc.rig;
    if (!r) return;
    const p = t + npc.phase;
    const mode = npc.animMode;

    let bodyX = 0;
    let headY = 0;
    let headX = 0;
    let lArmX = Math.sin(p * 2) * 0.04;
    let rArmX = -Math.sin(p * 2) * 0.04;
    let lArmZ = 0.08;
    let rArmZ = -0.08;
    let lLegX = 0;
    let rLegX = 0;

    if (mode === 'celebrate') {
      npc.mesh.position.y = Math.abs(Math.sin(p * 5.2)) * 0.16;
      lArmX = -2.3 + Math.sin(p * 8) * 0.25;
      rArmX = -2.3 - Math.sin(p * 8) * 0.25;
      lArmZ = 0.35;
      rArmZ = -0.35;
      lLegX = Math.sin(p * 5.2) * 0.18;
      rLegX = -Math.sin(p * 5.2) * 0.18;
    } else if (mode === 'cheer_clap') {
      npc.mesh.position.y = Math.abs(Math.sin(p * 4.0)) * 0.04;
      bodyX = -0.05;
      headY = Math.sin(p * 2.5) * 0.18;
      lArmX = -1.15;
      rArmX = -1.15;
      lArmZ = -0.28 + Math.abs(Math.sin(p * 9.5)) * 0.22;
      rArmZ = 0.28 - Math.abs(Math.sin(p * 9.5)) * 0.22;
    } else if (mode === 'admire') {
      npc.mesh.position.y = Math.sin(p * 2.4) * 0.025;
      headX = -0.26;
      lArmX = -0.95 + Math.sin(p * 3.0) * 0.12;
      rArmX = -1.85 + Math.cos(p * 3.0) * 0.15;
      lArmZ = 0.15;
      rArmZ = -0.22;
    } else if (mode === 'run_joy') {
      const ang = this._time * 1.45 + npc.phase;
      const cx = (npc.celebOriginX ?? npc.originX) + Math.cos(ang) * 3.4;
      const cz = (npc.celebOriginZ ?? npc.originZ) + Math.sin(ang) * 4.6;
      npc.mesh.position.x = cx;
      npc.mesh.position.z = cz;
      npc.mesh.position.y = Math.abs(Math.cos(p * 11)) * 0.08;
      npc.mesh.rotation.y = Math.atan2(-Math.sin(ang) * 3.4, Math.cos(ang) * 4.6);
      bodyX = 0.16;
      lLegX = Math.sin(p * 11) * 0.72;
      rLegX = -Math.sin(p * 11) * 0.72;
      lArmX = -Math.sin(p * 11) * 0.58 - 0.35;
      rArmX = Math.sin(p * 11) * 0.58 - 0.35;
      lArmZ = 0.24;
      rArmZ = -0.24;
    } else if (mode === 'flee') {
      npc.mesh.position.y = Math.abs(Math.cos(p * 11)) * 0.07;
      bodyX = 0.24;
      lArmX = -1.6 + Math.sin(p * 11) * 0.35;
      rArmX = -1.6 - Math.sin(p * 11) * 0.35;
      lLegX = Math.sin(p * 11) * 0.7;
      rLegX = -Math.sin(p * 11) * 0.7;
    } else if (mode === 'shelter') {
      npc.mesh.position.y = -0.14;
      bodyX = 0.38;
      headX = -0.25;
      lArmX = -1.25;
      rArmX = -1.25;
      lArmZ = -0.35;
      rArmZ = 0.35;
    } else if (mode === 'protect_flame') {
      npc.mesh.position.y = -0.04;
      bodyX = 0.25;
      lArmX = -1.05;
      lArmZ = -0.45;
      rArmX = -0.85;
      rArmZ = 0.22;
    } else if (mode === 'hold_lantern') {
      npc.mesh.position.y = Math.sin(p * 2.0) * 0.015;
      rArmX = -0.78;
      lArmX = 0.05;
    } else if (mode === 'look_monster') {
      npc.mesh.position.y = 0;
      headX = -0.22;
      bodyX = -0.05;
      lArmX = -0.25;
      rArmX = -0.72;
    } else if (mode === 'farewell') {
      npc.mesh.position.y = 0;
      lArmX = -2.1 + Math.sin(p * 6.5) * 0.35;
      lArmZ = 0.4;
      rArmX = -0.15;
    } else if (mode === 'talk') {
      npc.mesh.position.y = Math.sin(p * 3) * 0.015;
      lArmX = -0.65 + Math.sin(p * 6) * 0.28;
      rArmX = -0.45 + Math.cos(p * 5) * 0.24;
      headY = Math.sin(p * 3) * 0.12;
    } else if (isMoving || mode === 'walk') {
      npc.mesh.position.y = Math.abs(Math.cos(p * 6.5)) * 0.03;
      bodyX = 0.06;
      lLegX = Math.sin(p * 6.5) * 0.42;
      rLegX = -Math.sin(p * 6.5) * 0.42;
      lArmX = -Math.sin(p * 6.5) * 0.32;
      rArmX = Math.sin(p * 6.5) * 0.32;
    } else {
      npc.mesh.position.y = Math.sin(p * 2.1) * 0.02;
      headY = Math.sin(p * 0.8) * 0.14;
    }

    r.upperBody.rotation.x = THREE.MathUtils.lerp(r.upperBody.rotation.x, bodyX, 0.2);
    r.headGroup.rotation.y = THREE.MathUtils.lerp(r.headGroup.rotation.y, headY, 0.2);
    r.headGroup.rotation.x = THREE.MathUtils.lerp(r.headGroup.rotation.x, headX, 0.2);
    r.leftArm.rotation.x = THREE.MathUtils.lerp(r.leftArm.rotation.x, lArmX, 0.2);
    r.leftArm.rotation.z = THREE.MathUtils.lerp(r.leftArm.rotation.z, lArmZ, 0.2);
    r.rightArm.rotation.x = THREE.MathUtils.lerp(r.rightArm.rotation.x, rArmX, 0.2);
    r.rightArm.rotation.z = THREE.MathUtils.lerp(r.rightArm.rotation.z, rArmZ, 0.2);
    r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, lLegX, 0.2);
    r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, rLegX, 0.2);
  }

  update(dt, playerPos, victory = false) {
    this._time += dt;
    for (const npc of this.npcs) {
      if (!npc.visible) continue;

      let isMoving = false;
      const isSpecialAnim = ['flee', 'shelter', 'talk', 'hold_lantern', 'protect_flame', 'look_monster', 'farewell', 'celebrate', 'cheer_clap', 'admire', 'run_joy'].includes(npc.animMode);
      if (npc.patrolRadius > 0 && !victory && !isSpecialAnim) {
        npc.mesh.position.x = npc.originX + Math.sin(this._time * 0.7 + npc.phase) * npc.patrolRadius;
        isMoving = true;
      }

      if (victory && !['celebrate', 'cheer_clap', 'admire', 'run_joy'].includes(npc.animMode)) {
        npc.animMode = npc.archetype === 'child' ? 'run_joy' : 'celebrate';
      }
      this._animateRig(npc, this._time, isMoving);

      const d = dist2D(playerPos.x, playerPos.z, npc.mesh.position.x, npc.mesh.position.z);
      if (d < 4.5 && !isSpecialAnim) {
        npc.mesh.rotation.y = Math.atan2(playerPos.x - npc.mesh.position.x, playerPos.z - npc.mesh.position.z);
      }
    }
  }
}
