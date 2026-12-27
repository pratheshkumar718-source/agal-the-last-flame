import * as THREE from 'three';
import { dist2D } from '../utils/Helpers.js';

/**
 * Stylized low-poly NPCs (Grandfather, Potter, Elderly Woman, Village Child, Villagers)
 * with subtle idle breathing/sway and progressive emergence as the village lights return.
 */
export class NPCManager {
  constructor(scene) {
    this.scene = scene;
    this.npcs = [];
    this._time = 0;
    this._buildNPCs();
  }

  _createCharacterMesh({ skinColor = 0x8a5438, clothColor = 0xd8cdb8, shawlColor = 0x7c3b2b, scale = 1.0 }) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
    const clothMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.85 });
    const shawlMat = new THREE.MeshStandardMaterial({ color: shawlColor, roughness: 0.8 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x221d24, roughness: 0.88 });

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.74, 10), clothMat);
    lower.position.y = 0.37;
    lower.castShadow = true;
    group.add(lower);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.48, 10), shawlMat);
    torso.position.y = 0.98;
    torso.castShadow = true;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skinMat);
    head.position.y = 1.38;
    head.castShadow = true;
    group.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 8), hairMat);
    hair.position.set(0, 1.42, -0.015);
    group.add(hair);

    group.scale.setScalar(scale);
    return group;
  }

  _buildNPCs() {
    const defs = [
      {
        id: 'grandfather',
        name: 'Grandfather (Thatha)',
        x: -3.8,
        z: 36.2,
        levelId: 1,
        unlockAtLamps: 0,
        clothColor: 0xe6decb,
        shawlColor: 0x5c3624,
        scale: 0.98,
        lines: [
          'Walk carefully, Arivan. Hold SPACE whenever the storm gusts threaten your lantern.',
          'Light the street lamps and the central courtyard lamp — every flame awakens another.'
        ]
      },
      {
        id: 'potter',
        name: 'Velan the Potter',
        x: 6.2,
        z: 20.5,
        levelId: 1,
        unlockAtLamps: 0,
        clothColor: 0xd9c2a3,
        shawlColor: 0xa6502d,
        scale: 1.0,
        lines: [
          'These clay Agal Vilakku lamps were shaped by our whole street for Karthigai Deepam.',
          'When you light the central courtyard lamp, watch the stone pedestals to its left and right!'
        ]
      },
      {
        id: 'elderly_woman',
        name: 'Paati (Village Elder)',
        x: -9.5,
        z: -19,
        levelId: 2,
        unlockAtLamps: 0,
        clothColor: 0x993441,
        shawlColor: 0xd8a84e,
        scale: 0.94,
        lines: [
          'The storm barrier ahead obeys the ancient Wind-Stone order: Sun, then Breeze, then Leaf.',
          'Light Gold (East), then Cyan (West), then Emerald (North). Rest under mandapam roofs!'
        ]
      },
      {
        id: 'child',
        name: 'Kavin (Village Child)',
        x: 7.2,
        z: -62,
        levelId: 3,
        unlockAtLamps: 0,
        clothColor: 0x3b6fa3,
        shawlColor: 0xe6b445,
        scale: 0.74,
        lines: [
          'I spotted three golden Brass Relics hidden along the old village edges!',
          'Light the two outer amber lamps first — they awaken the deeper grove lamps in three stages.'
        ]
      },
      {
        id: 'villager_1',
        name: 'Meenakshi',
        x: -6.2,
        z: 27,
        levelId: 1,
        unlockAtLamps: 5,
        clothColor: 0x2e6f5c,
        shawlColor: 0xe0aa46,
        scale: 0.96,
        lines: [
          'Our street is glowing again! Thank you for carrying the flame, Arivan.'
        ]
      },
      {
        id: 'villager_2',
        name: 'Senthil',
        x: 7.2,
        z: -28,
        levelId: 2,
        unlockAtLamps: 14,
        clothColor: 0xede3cf,
        shawlColor: 0x283b75,
        scale: 1.0,
        lines: [
          'Look how the courtyard warms as the lamps join together!'
        ]
      }
    ];

    for (const d of defs) {
      const mesh = this._createCharacterMesh(d);
      mesh.position.set(d.x, 0, d.z);
      mesh.visible = d.unlockAtLamps === 0;
      this.scene.add(mesh);
      this.npcs.push({
        ...d,
        mesh,
        visible: d.unlockAtLamps === 0,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  getNearestNPC(x, z, maxDist = 2.8) {
    let best = null;
    let bestDist = maxDist;
    for (const npc of this.npcs) {
      if (!npc.visible) continue;
      const d = dist2D(x, z, npc.x, npc.z);
      if (d <= bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    return best;
  }

  updateVisibility(totalLitLamps, victory = false) {
    for (const npc of this.npcs) {
      const shouldShow = victory || totalLitLamps >= npc.unlockAtLamps;
      npc.visible = shouldShow;
      npc.mesh.visible = shouldShow;
    }
  }

  update(dt, playerPos, victory = false) {
    this._time += dt;
    for (const npc of this.npcs) {
      if (!npc.visible) continue;
      const bob = victory
        ? Math.abs(Math.sin(this._time * 5 + npc.phase)) * 0.14
        : Math.sin(this._time * 2.1 + npc.phase) * 0.025;
      npc.mesh.position.y = bob;

      // Gently turn toward Arivan when nearby
      const d = dist2D(playerPos.x, playerPos.z, npc.x, npc.z);
      if (d < 6) {
        npc.mesh.rotation.y = Math.atan2(playerPos.x - npc.x, playerPos.z - npc.z);
      }
    }
  }
}
