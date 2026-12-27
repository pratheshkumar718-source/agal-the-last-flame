import * as THREE from 'three';
import { ANIM_STATES } from '../utils/Constants.js';

/**
 * Orchestrates the 27-second 3D Cinematic Opening Sequence using the existing Emberfield village,
 * Arivan's rigged character model, and Grandfather protecting & handing over the brass lantern.
 */
export class CinematicDirector {
  constructor({ sceneMgr, world, player, arivan, npcs, lighting, wind }) {
    this.sceneMgr = sceneMgr;
    this.world = world;
    this.player = player;
    this.arivan = arivan;
    this.npcs = npcs;
    this.lighting = lighting;
    this.wind = wind;

    this.active = false;
    this.elapsed = 0;
    this.totalDuration = 27.0;
    this.handoverDone = false;

    this.grandpa = null;
    this.grandpaLantern = null;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._onFinish = null;
    this._onShotUpdate = null;
  }

  _buildGrandpaLantern() {
    const group = new THREE.Group();
    const brass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.055, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0xd19a38, metalness: 0.8, roughness: 0.3 })
    );
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.09, 8),
      new THREE.MeshStandardMaterial({ color: 0xffaa24, emissive: 0xff7b00, emissiveIntensity: 2.8 })
    );
    flame.position.y = 0.02;
    const light = new THREE.PointLight(0xffa938, 4.8, 12, 1.5);
    group.add(brass, flame, light);
    return { group, light };
  }

  start({ onShotUpdate, onFinish }) {
    this.active = true;
    this.elapsed = 0;
    this._lastWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.handoverDone = false;
    this._onShotUpdate = onShotUpdate;
    this._onFinish = onFinish;

    // Put village in quiet Stage 0 Darkness with gentle wind
    this.lighting.setProgress(0, false);
    this.wind.setWeather('wind', 0.28);

    // Position Arivan waiting near village entrance without lantern yet
    this.player.setPosition(0.5, 34.0, -Math.PI * 0.25);
    this.arivan.setLanternVisible(false);
    this.arivan.animator?.setState(ANIM_STATES.IDLE, true);

    // Position Grandfather (first NPC in Emberfield) with the last surviving lantern
    this.npcs.updateVisibility(0, false);
    this.grandpa = this.npcs.npcs.find((n) => n.id === 'ef_elder') || this.npcs.npcs[0];
    if (this.grandpa) {
      this.grandpa.visible = true;
      this.grandpa.mesh.visible = true;
      this.grandpa.mesh.position.set(-2.4, 0, 35.2);
      this.grandpa.mesh.rotation.y = Math.atan2(0.5 - -2.4, 34.0 - 35.2);

      this.grandpaLantern = this._buildGrandpaLantern();
      this.grandpaLantern.group.position.set(0.24, 0.96, 0.24);
      this.grandpa.mesh.add(this.grandpaLantern.group);
    }

    this._applyShot(0);
  }

  _applyShot(t) {
    // Shot 1 (0 - 5.5s): Distant view of dark village & gentle wind sweep
    if (t < 5.5) {
      const p = t / 5.5;
      this._camPos.set(-8 + p * 6, 12.5 - p * 4.5, 50 - p * 10);
      this._camLook.set(0, 1.4, 24 + p * 8);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'shot1',
        speaker: '',
        subtitle: 'A quiet night settled over the darkened village...',
        fadeOpacity: Math.max(0, 1 - t / 1.8),
        showTitle: false
      });
      return;
    }

    // Shot 2 (5.5 - 11.5s): Grandfather shielding the final flame & approaching Arivan
    if (t < 11.5) {
      const p = (t - 5.5) / 6.0;
      if (this.grandpa) {
        const gx = THREE.MathUtils.lerp(-2.4, -0.55, Math.min(1, p * 1.15));
        const gz = THREE.MathUtils.lerp(35.2, 34.4, Math.min(1, p * 1.15));
        this.grandpa.mesh.position.set(gx, Math.abs(Math.sin(t * 5)) * 0.03, gz);
        this.grandpa.mesh.rotation.y = Math.atan2(0.5 - gx, 34.0 - gz);
      }
      this._camPos.set(-3.2 + p * 1.6, 2.9, 39.2 - p * 1.5);
      this._camLook.set(-0.4, 1.15, 34.4);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'shot2',
        speaker: 'Grandfather',
        subtitle: '"A flame is never just a flame, Arivan. It carries hope."',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // Shot 3 (11.5 - 17.5s): Close-up on the glowing flame + lantern handover to Arivan
    if (t < 17.5) {
      const p = (t - 11.5) / 6.0;
      if (!this.handoverDone && p > 0.5) {
        this.handoverDone = true;
        if (this.grandpa && this.grandpaLantern) {
          this.grandpa.mesh.remove(this.grandpaLantern.group);
          this.grandpaLantern = null;
        }
        this.arivan.setLanternVisible(true);
        this.arivan.animator?.setState(ANIM_STATES.PROTECT, true);
      } else if (this.grandpaLantern) {
        // Extend lantern forward toward Arivan
        this.grandpaLantern.group.position.set(0.26, 0.98, 0.28 + p * 0.28);
        this.grandpaLantern.light.intensity = 5.2 + Math.sin(t * 10) * 0.5;
      }

      this._camPos.set(0.9 - p * 0.4, 1.45, 36.3 - p * 0.5);
      this._camLook.set(0.05, 1.02, 34.15);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'shot3',
        speaker: 'Grandfather',
        subtitle: '"As long as one light remains, darkness has not won."',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // Shot 4 (17.5 - 22.5s): Arivan holding the lantern warmly
    if (t < 22.5) {
      const p = (t - 17.5) / 5.0;
      this.arivan.animator?.setState(ANIM_STATES.IDLE, false);
      this._camPos.set(1.8 - p * 0.6, 1.75 + p * 0.35, 36.8 - p * 0.4);
      this._camLook.set(0.45, 1.25, 34.0);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'shot4',
        speaker: 'Arivan',
        subtitle: '"Then I will bring the light back."',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // Shot 5 (22.5 - 27.0s): Sweep up over the village + Title promise
    const p = (t - 22.5) / 4.5;
    this._camPos.set(0.5 + p * 4, 3.0 + p * 9.5, 38 + p * 8);
    this._camLook.set(0, 1.4, 24);
    this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
    this._onShotUpdate?.({
      phase: 'shot5',
      speaker: '',
      subtitle: '',
      fadeOpacity: Math.max(0, (p - 0.68) / 0.32),
      showTitle: true
    });
  }

  update(dt) {
    if (!this.active) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const wallDt = this._lastWallMs ? Math.min(0.25, Math.max(0.001, (nowMs - this._lastWallMs) / 1000)) : dt;
    this._lastWallMs = nowMs;
    this.elapsed += wallDt;
    this._applyShot(this.elapsed);
    this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
    this.wind.update(dt, this.player.position);
    this.world.update(dt, this.wind.vector, this.wind.intensity);
    this.arivan.updateVisuals(dt, 96, this.elapsed >= 14.5 && this.elapsed < 18.0, this.wind.vector, 0);

    if (this.elapsed >= this.totalDuration) {
      this.stop();
      this._onFinish?.();
    }
  }

  stop() {
    this.active = false;
    if (this.grandpa && this.grandpaLantern) {
      this.grandpa.mesh.remove(this.grandpaLantern.group);
      this.grandpaLantern = null;
    }
    if (this.grandpa) {
      this.grandpa.mesh.position.set(this.grandpa.originX, 0, this.grandpa.originZ);
    }
    this.arivan.setLanternVisible(true);
    this.arivan.animator?.setState(ANIM_STATES.IDLE, true);
  }
}
