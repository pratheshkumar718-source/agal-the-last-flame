import * as THREE from 'three';
import { ANIM_STATES } from '../utils/Constants.js';

/**
 * Choreographs both the 4-Scene Opening Story Cinematic (Town of Light -> Wind Monster Appears ->
 * Monster Blasts & Extinguishes Lamps -> Arivan & Grandfather Last Surviving Agal) AND the
 * Climax / Victory sequence when lighting the Great Sacred Agal.
 */
export class CinematicDirector {
  constructor({ sceneMgr, world, monster, player, arivan, npcs, lighting, wind, audio }) {
    this.sceneMgr = sceneMgr;
    this.world = world;
    this.monster = monster;
    this.player = player;
    this.arivan = arivan;
    this.npcs = npcs;
    this.lighting = lighting;
    this.wind = wind;
    this.audio = audio;

    this.active = false;
    this.mode = 'opening'; // 'opening' | 'climax'
    this.elapsed = 0;
    this.openingDuration = 32.0;
    this.climaxDuration = 7.5;
    this._lastWallMs = 0;

    this._roar1Done = false;
    this._blastStarted = false;
    this._extinguishStep = 0;
    this._scene4CutDone = false;
    this._handoverDone = false;
    this._roar2Done = false;

    this._climaxStage = 0;
    this._climaxStreamsFired = false;
    this._climaxDefeatFired = false;

    this.grandpa = null;
    this.grandpaLantern = null;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._windBlastPos = new THREE.Vector3(0, 1.5, -24);
    this._onShotUpdate = null;
    this._onFinish = null;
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

  startOpening({ onShotUpdate, onFinish }) {
    this.active = true;
    this.mode = 'opening';
    this.elapsed = 0;
    this._lastWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._roar1Done = false;
    this._blastStarted = false;
    this._extinguishStep = 0;
    this._scene4CutDone = false;
    this._handoverDone = false;
    this._roar2Done = false;
    this._onShotUpdate = onShotUpdate;
    this._onFinish = onFinish;

    // Scene 1 setup: Town full of golden light, celebrating villagers, Arivan & Grandfather
    this.lighting.setProgress(1.0, true);
    this.wind.setWeather('wind', 0.12);
    for (const lamp of this.world.lamps) {
      if (!lamp.hiddenUntilReveal) lamp.ignite(true);
    }
    this.world.houseBuilder.setTownWarmth(1.0, 3);
    if (this.world.celebrationFlames) this.world.celebrationFlames.visible = true;
    this.monster.hide();
    this.monster.setStrength(100);

    this.player.setPosition(0.5, 34.0, -Math.PI * 0.25);
    this.arivan.setLanternVisible(false);
    this.arivan.animator?.setState(ANIM_STATES.IDLE, true);

    this.npcs.updateVisibility(3, true);
    this.grandpa = this.npcs.npcs.find((n) => n.id === 'ef_elder') || this.npcs.npcs[0];
    if (this.grandpa) {
      this.grandpa.visible = true;
      this.grandpa.mesh.visible = true;
      this.grandpa.mesh.position.set(-1.8, 0, 34.6);
      this.grandpa.mesh.rotation.y = Math.atan2(0.5 - -1.8, 34.0 - 34.6);
      this.grandpaLantern = this._buildGrandpaLantern();
      this.grandpaLantern.group.position.set(0.24, 0.96, 0.24);
      this.grandpa.mesh.add(this.grandpaLantern.group);
    }

    this._applyOpeningShot(0);
  }

  _applyOpeningShot(t) {
    // SCENE 1 (0 - 6.5s): A Town Full of Light (aerial sweep over glowing houses & lamps)
    if (t < 6.5) {
      const p = t / 6.5;
      this._camPos.set(-10 + p * 12, 16 - p * 4, -18 + p * 36);
      this._camLook.set(0, 1.6, -2 + p * 22);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'scene1',
        speaker: '',
        subtitle: 'On the festival night, every street in the town glowed with warm golden Agal lamps.',
        fadeOpacity: Math.max(0, 1 - t / 1.4),
        showTitle: false
      });
      return;
    }

    // SCENE 2 (6.5 - 12.5s): The Wind Monster Appears from dark storm clouds
    if (t < 12.5) {
      const p = (t - 6.5) / 6.0;
      this.lighting.setProgress(Math.max(0.1, 1.0 - p * 0.88), false);
      this.wind.setBaseIntensity(0.2 + p * 0.72);
      this.monster.setAnchor(0, 13.5 - p * 1.5, -18);
      if (!this.monster.root.visible) this.monster.show();
      this.monster.triggerGather();
      if (!this._roar1Done && p > 0.35) {
        this._roar1Done = true;
        this.audio?.playMonsterRoar();
      }

      this._camPos.set(6 - p * 4, 8.5 + p * 2.5, 16 - p * 4);
      this._camLook.set(0, 12.5, -16);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'scene2',
        speaker: '',
        subtitle: 'Suddenly, storm clouds swirled overhead as a monstrous tempest awakened.',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // SCENE 3 (12.5 - 20.5s): The Monster Extinguishes Every Lamp one street after another
    if (t < 20.5) {
      const p = (t - 12.5) / 8.0;
      this.wind.setBaseIntensity(0.95);
      this.monster.setAnchor(0, 12.5, -16);
      if (!this._blastStarted) {
        this._blastStarted = true;
        this.audio?.playMonsterRoar();
        this.monster.triggerBlast(new THREE.Vector3(0, 1, 24), 7.5);
      }

      // Sweep visible wind blast wave south through the town streets while monster remains in sky
      this._windBlastPos.set(0, 1.2, THREE.MathUtils.lerp(-22, 34, p));
      const streetLamps = this.world.lamps.filter((l) => !l.hiddenUntilReveal);
      const targetExtinguishCount = Math.floor(p * (streetLamps.length + 1));
      while (this._extinguishStep < targetExtinguishCount && this._extinguishStep < streetLamps.length) {
        // Extinguish north-to-south along the blast path
        const sorted = [...streetLamps].sort((a, b) => a.z - b.z);
        sorted[this._extinguishStep]?.extinguish();
        this._extinguishStep++;
      }

      if (this.world.celebrationFlames && p > 0.25) {
        this.world.celebrationFlames.visible = false;
      }
      const warmth = Math.max(0, 1 - p * 1.25);
      this.world.houseBuilder.setTownWarmth(warmth, 0);
      this.lighting.setProgress(Math.max(0, 0.12 - p * 0.12), false);

      // Villagers scurry indoors as darkness falls
      if (p > 0.45) {
        this.npcs.updateVisibility(0, false);
        if (this.grandpa) {
          this.grandpa.visible = true;
          this.grandpa.mesh.visible = true;
        }
      }

      // Keep both the Wind Monster in the upper sky AND the extinguishing street in frame
      this._camPos.set(7.5, 9.2, THREE.MathUtils.lerp(4, 38, p));
      this._camLook.set(0, 4.2, THREE.MathUtils.lerp(-14, 18, p));
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'scene3',
        speaker: '',
        subtitle: 'A violent gale tore through the streets, snuffing out every lamp in the town!',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // SCENE 4 (20.5 - 28.0s): Arivan & Grandfather shielding the last surviving Agal
    if (t < 28.0) {
      const p = (t - 20.5) / 7.5;
      this.lighting.setProgress(0, false);
      this.wind.setBaseIntensity(0.45);
      this.monster.setAnchor(0, 14, -18);
      if (this.monster.state === 'blast') {
        this.monster.blastBeam.visible = false;
        this.monster.state = 'lurk';
      }

      if (this.grandpa) {
        const gx = THREE.MathUtils.lerp(-1.8, -0.55, Math.min(1, p * 1.4));
        const gz = THREE.MathUtils.lerp(34.6, 34.3, Math.min(1, p * 1.4));
        this.grandpa.mesh.position.set(gx, 0, gz);
        this.grandpa.mesh.rotation.y = Math.atan2(0.5 - gx, 34.0 - gz);
      }

      if (!this._handoverDone && p > 0.42) {
        this._handoverDone = true;
        if (this.grandpa && this.grandpaLantern) {
          this.grandpa.mesh.remove(this.grandpaLantern.group);
          this.grandpaLantern = null;
        }
        this.arivan.setLanternVisible(true);
        this.arivan.animator?.setState(ANIM_STATES.PROTECT, true);
      }

      if (p < 0.5) {
        this._camPos.set(2.4, 2.25, 38.2);
        this._camLook.set(0.0, 0.85, 34.2);
      } else {
        this.arivan.animator?.setState(ANIM_STATES.IDLE, false);
        this._camPos.set(2.5 - (p - 0.5) * 0.9, 2.05, 37.6);
        this._camLook.set(0.4, 1.05, 34.0);
      }
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      if (!this._scene4CutDone) {
        this._scene4CutDone = true;
        this.sceneMgr.updateCamera(this.player.position, 1, 1, true);
      }

      const secondLine = p > 0.52;
      this._onShotUpdate?.({
        phase: 'scene4',
        speaker: secondLine ? 'Arivan' : 'Grandfather',
        subtitle: secondLine
          ? '"I will bring the light back."'
          : '"Arivan, this is the last light remaining."',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // CLOSING (28.0 - 32.0s): Distant Monster roar + Title Promise card
    const p = (t - 28.0) / 4.0;
    if (!this._roar2Done) {
      this._roar2Done = true;
      this.audio?.playMonsterRoar();
      this.monster.triggerGather();
    }
    this._camPos.set(1.2 + p * 3.5, 3.2 + p * 7.5, 38 + p * 8);
    this._camLook.set(0, 3.5, 12);
    this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
    this._onShotUpdate?.({
      phase: 'title',
      speaker: '',
      subtitle: '',
      fadeOpacity: Math.max(0, (p - 0.72) / 0.28),
      showTitle: true
    });
  }

  /**
   * 7.5s Climax Sequence when Arivan lights the Great Sacred Agal:
   * 1. Accumulated golden light streams from restored lamps into Arivan's lantern
   * 2. Tiers of the Great Sacred Agal ignite progressively + Light Pillar + Shockwave
   * 3. Monster blasts one last time, light overwhelms it, storm breaks, town shines!
   */
  startFinalClimax({ townDef, onShotUpdate, onFinish }) {
    this.active = true;
    this.mode = 'climax';
    this.elapsed = 0;
    this._lastWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._climaxStage = 0;
    this._climaxStreamsFired = false;
    this._climaxDefeatFired = false;
    this._onShotUpdate = onShotUpdate;
    this._onFinish = onFinish;

    const beacon = this.world.grandBeacon;
    this.player.setPosition(0, beacon.z + 3.4, Math.PI);
    this.arivan.animator?.setState(ANIM_STATES.LIGHT_LAMP, true);

    this.monster.setAnchor(0, beacon.y + 11.5, beacon.z - 8);
    this.monster.show();
    this.monster.triggerBlast(new THREE.Vector3(beacon.x, beacon.y + 2, beacon.z), 3.4);
    this.audio?.playMonsterRoar();

    // Converge golden light streams from all restored lamps into Arivan's raised lantern
    const heroPos = new THREE.Vector3(this.player.position.x, this.player.position.y + 1.4, this.player.position.z);
    for (const lamp of this.world.lamps) {
      if (!lamp.lit) continue;
      this.world.spawnEnergyStream(
        new THREE.Vector3(lamp.x, lamp.y + 0.9, lamp.z),
        heroPos,
        { duration: 1.25, color: 0xffe488, arcHeight: 2.8 }
      );
    }

    this._onShotUpdate?.({
      phase: 'climax1',
      speaker: 'The Final Light',
      subtitle: 'All the restored lamps pour their golden power into the Great Sacred Agal!',
      fadeOpacity: 0,
      showTitle: false
    });
    this._townDef = townDef;
  }

  _applyClimaxStep(t) {
    const beacon = this.world.grandBeacon;
    if (!beacon) return;

    if (t >= 1.2 && this._climaxStage < 1) {
      this._climaxStage = 1;
      this.world.igniteGrandBeacon(1);
      this.audio?.playLampIgnite();
      this.arivan.animator?.setState(ANIM_STATES.VICTORY, true);
    }
    if (t >= 2.1 && this._climaxStage < 2) {
      this._climaxStage = 2;
      this.world.igniteGrandBeacon(2);
      this.audio?.playPuzzleSolved();
    }
    if (t >= 3.0 && this._climaxStage < 3) {
      this._climaxStage = 3;
      this.world.igniteGrandBeacon(3);
      this.audio?.playFinalBeacon();
      this.lighting.setProgress(1, true);
      this.wind.setBaseIntensity(0.06);
      this.world.houseBuilder.setTownWarmth(1.0, 4);
      this.npcs.updateVisibility(4, true);
    }
    if (t >= 3.6 && !this._climaxDefeatFired) {
      this._climaxDefeatFired = true;
      this.monster.setStrength(0);
      this.monster.triggerDefeat();
      this.audio?.playMonsterHit();
      this._onShotUpdate?.({
        phase: 'climax_victory',
        speaker: '',
        subtitle: 'THE WIND HAS FALLEN. THE LIGHT HAS RETURNED.',
        fadeOpacity: 0,
        showTitle: false
      });
    }

    // Orbit & pull back dramatically to reveal the whole illuminated town
    if (t < 3.6) {
      const p = t / 3.6;
      this._camPos.set(6.5 - p * 4, beacon.y + 5.5 + p * 3.5, beacon.z + 11.5);
      this._camLook.set(0, beacon.y + 3.2, beacon.z - 2);
    } else {
      const p = (t - 3.6) / (this.climaxDuration - 3.6);
      this._camPos.set(2.5 + p * 9, beacon.y + 9 + p * 11, beacon.z + 12 + p * 30);
      this._camLook.set(0, 2.5, beacon.z + 24);
    }
    this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
  }

  update(dt) {
    if (!this.active) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const wallDt = this._lastWallMs ? Math.min(0.25, Math.max(0.001, (nowMs - this._lastWallMs) / 1000)) : dt;
    this._lastWallMs = nowMs;
    this.elapsed += wallDt;

    if (this.mode === 'opening') {
      this._applyOpeningShot(this.elapsed);
      this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
      this.wind.update(dt, this.player.position);
      this.world.update(dt, this.wind.vector, this.wind.intensity);
      this.monster.update(dt, this.player.position);
      this.npcs.update(dt, this.player.position, this.elapsed < 12.5);
      this.arivan.updateVisuals(dt, 96, this.elapsed >= 23.0 && this.elapsed < 26.0, this.wind.vector, 0);

      if (this.elapsed >= this.openingDuration) {
        this.stop();
        this._onFinish?.();
      }
    } else if (this.mode === 'climax') {
      this._applyClimaxStep(this.elapsed);
      this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
      this.wind.update(dt, this.player.position);
      this.world.update(dt, this.wind.vector, this.wind.intensity);
      this.monster.update(dt, this.player.position);
      this.npcs.update(dt, this.player.position, this.elapsed >= 3.0);
      this.arivan.updateVisuals(dt, 100, false, this.wind.vector, 0);

      if (this.elapsed >= this.climaxDuration) {
        this.active = false;
        this._onFinish?.();
      }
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
