import * as THREE from 'three';
import { dist2D } from '../utils/Helpers.js';

/**
 * Town-specific English-only NPCs whose visibility and activity respond directly
 * to the 4 Dynamic World Restoration stages (Darkness -> First Spark -> Light Returns -> Hope Restored -> Celebration).
 */
export class NPCManager {
  constructor(scene) {
    this.scene = scene;
    this.npcs = [];
    this._time = 0;
  }

  clear() {
    for (const npc of this.npcs) {
      this.scene.remove(npc.mesh);
    }
    this.npcs = [];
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

  loadTownNPCs(townId) {
    this.clear();

    const byTown = {
      emberfield: [
        {
          id: 'ef_elder',
          name: 'Grandfather (Elder Bran)',
          x: -4.2,
          z: 34.5,
          unlockAtStage: 0,
          patrolRadius: 0,
          clothColor: 0xe6decb,
          shawlColor: 0x5c3624,
          scale: 0.98,
          lines: [
            'Guard that flame carefully! Hold SPACE or SHIELD whenever strong gusts sweep across the street.',
            'Light the central courtyard lamp first — its golden ring awakens two hidden wing lamps nearby.'
          ]
        },
        {
          id: 'ef_potter',
          name: 'Velan the Potter',
          x: 6.4,
          z: 18.5,
          unlockAtStage: 1,
          patrolRadius: 0.9,
          clothColor: 0xd9c2a3,
          shawlColor: 0xa6502d,
          scale: 1.0,
          lines: [
            'The first lights are returning to Emberfield! Every clay lamp along this street was crafted by our neighbors.',
            'Beyond the courtyard, light Gold (East), then Cyan (West), then Emerald (North) to open the summit gate!'
          ]
        },
        {
          id: 'ef_mira',
          name: 'Mira',
          x: -6.2,
          z: 24,
          unlockAtStage: 2,
          patrolRadius: 1.2,
          clothColor: 0x2e6f5c,
          shawlColor: 0xe0aa46,
          scale: 0.96,
          lines: [
            'Emberfield is beginning to shine again! Check the outer corners for 3 hidden Golden Embers.'
          ]
        },
        {
          id: 'ef_tara',
          name: 'Tara',
          x: 5.5,
          z: -16,
          unlockAtStage: 3,
          patrolRadius: 1.1,
          clothColor: 0x593a78,
          shawlColor: 0xf0be59,
          scale: 0.94,
          lines: [
            'The summit path markers are glowing! Climb north and ignite the Emberfield Grand Beacon!'
          ]
        }
      ],
      frostvale: [
        {
          id: 'fv_mountaineer',
          name: 'Soren the Mountaineer',
          x: -4.2,
          z: 33.8,
          unlockAtStage: 0,
          patrolRadius: 0,
          clothColor: 0x455873,
          shawlColor: 0xd9e4f2,
          scale: 1.02,
          lines: [
            'Frostvale’s icy winds drain lanterns rapidly. Rest inside heated stone shelters whenever you run low!',
            'Light both shoreline crystal lamps to thaw the frozen lake bridge.'
          ]
        },
        {
          id: 'fv_lina',
          name: 'Lina',
          x: -6.5,
          z: 21,
          unlockAtStage: 1,
          patrolRadius: 0.9,
          clothColor: 0x3b6fa3,
          shawlColor: 0xf0d699,
          scale: 0.82,
          lines: [
            'Look! Those first golden lamps are already warming the snow along the street.'
          ]
        },
        {
          id: 'fv_hearth',
          name: 'Freya the Hearthkeeper',
          x: 5.5,
          z: -32,
          unlockAtStage: 2,
          patrolRadius: 1.0,
          clothColor: 0x7a2e45,
          shawlColor: 0xe8b954,
          scale: 0.95,
          lines: [
            'To unlock the summit path, light the Alpine Stars in order: Ice Blue (West), Gold (East), then Emerald (North).'
          ]
        },
        {
          id: 'fv_erik',
          name: 'Erik',
          x: -6.5,
          z: -38,
          unlockAtStage: 3,
          patrolRadius: 1.1,
          clothColor: 0x2c4b6e,
          shawlColor: 0xe8c77b,
          scale: 1.0,
          lines: [
            'Hope is spreading across the mountain! The ridge torches now guide you to the Frostvale Spire.'
          ]
        }
      ],
      mistwood: [
        {
          id: 'mw_forester',
          name: 'Rowan the Forester',
          x: -4.2,
          z: 33.8,
          unlockAtStage: 0,
          patrolRadius: 0,
          clothColor: 0x2d5444,
          shawlColor: 0x8f6b40,
          scale: 1.0,
          lines: [
            'The forest mist hides everything beyond your lantern’s reach, yet every lamp you ignite pushes the fog back.',
            'Light the Twin Grove Lanterns before the wooden bridge to reveal the hidden stream lamps.'
          ]
        },
        {
          id: 'mw_wayfinder',
          name: 'Sylvi the Wayfinder',
          x: -6.0,
          z: 16,
          unlockAtStage: 1,
          patrolRadius: 0.9,
          clothColor: 0x1d6b66,
          shawlColor: 0x99f0ce,
          scale: 0.96,
          lines: [
            'The first lights are parting the forest mist! Gather 3 Forest Wisps along the outer banks for a bonus reward.'
          ]
        },
        {
          id: 'mw_scout',
          name: 'Pip the Scout',
          x: 5.8,
          z: -19,
          unlockAtStage: 2,
          patrolRadius: 1.1,
          clothColor: 0x3b6fa3,
          shawlColor: 0xe6b445,
          scale: 0.78,
          lines: [
            'Beyond the bridge, light the two amber Spirit Lamps first — they reveal the glowing stepping stones and inner teal lamps!'
          ]
        },
        {
          id: 'mw_warden',
          name: 'Warden Lyra',
          x: -6.2,
          z: -36,
          unlockAtStage: 3,
          patrolRadius: 1.0,
          clothColor: 0x1b473d,
          shawlColor: 0x7ef2c8,
          scale: 0.97,
          lines: [
            'The Sanctuary pathway glows clearly! Head north to awaken the Mistwood Sanctuary Beacon.'
          ]
        }
      ]
    };

    const defs = byTown[townId] || byTown.emberfield;
    for (const d of defs) {
      const mesh = this._createCharacterMesh(d);
      mesh.position.set(d.x, 0, d.z);
      mesh.visible = d.unlockAtStage === 0;
      this.scene.add(mesh);
      this.npcs.push({
        ...d,
        originX: d.x,
        originZ: d.z,
        mesh,
        visible: d.unlockAtStage === 0,
        phase: Math.random() * Math.PI * 2
      });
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
    }
  }

  update(dt, playerPos, victory = false) {
    this._time += dt;
    for (const npc of this.npcs) {
      if (!npc.visible) continue;

      if (npc.patrolRadius > 0 && !victory) {
        npc.mesh.position.x = npc.originX + Math.sin(this._time * 0.7 + npc.phase) * npc.patrolRadius;
      }
      const bob = victory
        ? Math.abs(Math.sin(this._time * 5.2 + npc.phase)) * 0.16
        : Math.sin(this._time * 2.1 + npc.phase) * 0.025;
      npc.mesh.position.y = bob;

      const d = dist2D(playerPos.x, playerPos.z, npc.mesh.position.x, npc.mesh.position.z);
      if (d < 6) {
        npc.mesh.rotation.y = Math.atan2(playerPos.x - npc.mesh.position.x, playerPos.z - npc.mesh.position.z);
      }
    }
  }
}
