import * as THREE from 'three';
import { ANIM_STATES } from '../utils/Constants.js';

/**
 * Choreographs both:
 *   1. The 4-Scene Opening Story Cinematic (Lit Town & Celebrating Villagers -> Grounded Wind Monster
 *      Revealed Behind Great Sacred Agal -> Town-Wide Gale & Fleeing Villagers -> Grandfather Handover)
 *   2. The 5-Phase Final Boss Encounter & Great Sacred Agal Destruction Sequence
 *      (Final Threat -> Last Flame Convergence -> Giant Agal Ignition -> Golden Destruction -> Restored Town)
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
    this.climaxDuration = 18.6;
    this._lastWallMs = 0;

    this._roar1Done = false;
    this._blastStarted = false;
    this._extinguishStep = 0;
    this._scene4CutDone = false;
    this._handoverDone = false;
    this._roar2Done = false;

    this._climaxPhase = 0;
    this._climaxStreamsFired = false;
    this._climaxTier1Done = false;
    this._climaxTier2Done = false;
    this._climaxTier3Done = false;
    this._climaxDefeatFired = false;

    this.grandpa = null;
    this.grandpaLantern = null;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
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

    // Scene 1 setup: Warm festive village with glowing lamps and celebrating villagers
    const dais = this.world.bossDaisAnchor;
    this.monster.setAnchor(dais.x, dais.y, dais.z);
    this.wind.setSourcePosition(new THREE.Vector3(dais.x, dais.y + 7.2, dais.z + 2.0));

    this.lighting.setProgress(1.0, true);
    this.wind.setWeather('wind', 0.10);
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

    // Villagers gather & celebrate in the illuminated streets
    this.npcs.updateVisibility(3, true);
    this.npcs.setAllAnimMode('celebrate');
    this.grandpa = this.npcs.npcs.find((n) => n.id === 'ef_elder') || this.npcs.npcs[0];
    if (this.grandpa) {
      this.grandpa.visible = true;
      this.grandpa.mesh.visible = true;
      this.grandpa.animMode = 'hold_lantern';
      this.grandpa.mesh.position.set(-1.6, 0, 34.6);
      this.grandpa.mesh.rotation.y = Math.atan2(0.5 - -1.6, 34.0 - 34.6);
      this.grandpaLantern = this._buildGrandpaLantern();
      this.grandpaLantern.group.position.set(-0.24, 1.05, 0.28);
      this.grandpa.mesh.add(this.grandpaLantern.group);
    }

    this._applyOpeningShot(0);
  }

  _applyOpeningShot(t) {
    const dais = this.world.bossDaisAnchor;
    const beacon = this.world.grandBeacon;

    // SCENE 1 (0 - 6.5s): Lit town festival, lamps gleaming, villagers celebrating
    if (t < 6.5) {
      const p = t / 6.5;
      this._camPos.set(-9.5 + p * 11, 13.5 - p * 3.5, 38 - p * 32);
      this._camLook.set(0, 1.6, 20 - p * 20);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'scene1',
        speaker: '',
        subtitle: 'On festival night, villagers celebrated beneath thousands of glowing Agal lamps.',
        fadeOpacity: Math.max(0, 1 - t / 1.4),
        showTitle: false
      });
      return;
    }

    // SCENE 2 (6.5 - 12.5s): Towering Wind Monster stands behind the unlit Great Sacred Agal & opens its jaw
    if (t < 12.5) {
      const p = (t - 6.5) / 6.0;
      this.lighting.setProgress(Math.max(0.08, 1.0 - p * 0.9), false);
      this.wind.setBaseIntensity(0.22 + p * 0.72);
      this.monster.setAnchor(dais.x, dais.y, dais.z);
      if (!this.monster.root.visible) this.monster.show();
      this.monster.triggerGather();
      if (!this._roar1Done && p > 0.32) {
        this._roar1Done = true;
        this.audio?.playMonsterRoar();
      }

      // Frame the Great Sacred Agal in the foreground with the colossal Wind Monster towering right behind it
      const bz = beacon ? beacon.z : -77;
      this._camPos.set(6.5 - p * 4.5, (beacon?.y || 3.8) + 4.8 + p * 1.4, bz + 16.5 - p * 3.5);
      this._camLook.set(0, dais.y + 5.2, dais.z + 1.5);
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'scene2',
        speaker: '',
        subtitle: 'At the far end of the town, behind the Great Sacred Agal, the Wind Monster awakened.',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // SCENE 3 (12.5 - 20.5s): Monster blasts gale straight across town; lamps go dark & villagers flee!
    if (t < 20.5) {
      const p = (t - 12.5) / 8.0;
      this.wind.setBaseIntensity(0.95);
      this.wind.triggerGustPulse(0.65);
      this.monster.setAnchor(dais.x, dais.y, dais.z);
      if (!this._blastStarted) {
        this._blastStarted = true;
        this.audio?.playMonsterRoar();
        this.monster.triggerBlast(new THREE.Vector3(0, 1, 34), 7.8);
        this.npcs.setAllAnimMode('flee', 'ef_elder');
      }

      const streetLamps = this.world.lamps.filter((l) => !l.hiddenUntilReveal);
      const targetExtinguishCount = Math.floor(p * (streetLamps.length + 1));
      while (this._extinguishStep < targetExtinguishCount && this._extinguishStep < streetLamps.length) {
        const sorted = [...streetLamps].sort((a, b) => a.z - b.z);
        sorted[this._extinguishStep]?.extinguish();
        this._extinguishStep++;
      }

      if (this.world.celebrationFlames && p > 0.25) {
        this.world.celebrationFlames.visible = false;
      }
      this.world.houseBuilder.setTownWarmth(Math.max(0, 1 - p * 1.25), 0);
      this.lighting.setProgress(Math.max(0, 0.1 - p * 0.1), false);

      // Fleeing villagers scatter southward toward shelter as lamps go out
      for (const npc of this.npcs.npcs) {
        if (npc.id === 'ef_elder') continue;
        if (p < 0.65) {
          npc.mesh.position.z = Math.min(38, npc.originZ + p * 8.5);
          npc.mesh.rotation.y = 0;
        } else {
          npc.animMode = 'shelter';
        }
      }
      if (p > 0.72) {
        this.npcs.updateVisibility(0, false);
        if (this.grandpa) {
          this.grandpa.visible = true;
          this.grandpa.mesh.visible = true;
        }
      }

      // Sweep south down the main street while looking toward the monster/extinguishing lamps
      this._camPos.set(8.2, 8.6, THREE.MathUtils.lerp(-58, 36, p));
      this._camLook.set(0, 3.2, THREE.MathUtils.lerp(-78, 12, p));
      this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
      this._onShotUpdate?.({
        phase: 'scene3',
        speaker: '',
        subtitle: 'Its roaring gale tore down every street, snuffing out the town’s lamps one by one!',
        fadeOpacity: 0,
        showTitle: false
      });
      return;
    }

    // SCENE 4 (20.5 - 28.0s): Grandfather shields the last Agal, gazes north, passes it to Arivan
    if (t < 28.0) {
      const p = (t - 20.5) / 7.5;
      this.lighting.setProgress(0, false);
      this.wind.setBaseIntensity(0.45);
      this.monster.setAnchor(dais.x, dais.y, dais.z);
      if (this.monster.state === 'blast') {
        this.monster.blastBeam.visible = false;
        this.monster.state = 'lurk';
      }

      if (this.grandpa) {
        const gx = THREE.MathUtils.lerp(-1.6, -0.55, Math.min(1, p * 1.4));
        const gz = THREE.MathUtils.lerp(34.6, 34.3, Math.min(1, p * 1.4));
        this.grandpa.mesh.position.set(gx, 0, gz);
        if (p < 0.28) {
          this.grandpa.animMode = 'protect_flame';
          this.grandpa.mesh.rotation.y = Math.atan2(0.5 - gx, 34.0 - gz);
        } else if (p < 0.45) {
          this.grandpa.animMode = 'look_monster';
          this.grandpa.mesh.rotation.y = Math.PI; // gaze north toward the Wind Monster
        } else {
          this.grandpa.animMode = this._handoverDone ? 'farewell' : 'hold_lantern';
          this.grandpa.mesh.rotation.y = Math.atan2(0.5 - gx, 34.0 - gz);
        }
      }

      if (!this._handoverDone && p > 0.46) {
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
        this._camLook.set(0.0, 0.95, 34.2);
      } else {
        this.arivan.animator?.setState(ANIM_STATES.IDLE, false);
        this.player.facingYaw = Math.PI; // Arivan gazes resolutely north down the dark street
        this.arivan.group.rotation.y = Math.PI;
        this._camPos.set(2.4 - (p - 0.5) * 1.0, 1.95, 37.4);
        this._camLook.set(0.3, 1.15, 22.0);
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

    // CLOSING (28.0 - 32.0s): Distant Wind Monster roar + Promise Title Card
    const p = (t - 28.0) / 4.0;
    if (!this._roar2Done) {
      this._roar2Done = true;
      this.audio?.playMonsterRoar();
      this.monster.triggerGather();
    }
    this._camPos.set(1.2 + p * 3.5, 3.2 + p * 6.5, 38 + p * 6);
    this._camLook.set(0, 3.5, -18);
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
   * 5-Phase Final Boss Encounter & Great Sacred Agal Destruction Sequence:
   *   Phase 1 (0.0 - 2.0s): The Final Threat (Monster behind Sacred Agal unleashes final blast; Arivan protects flame)
   *   Phase 2 (2.0 - 4.0s): The Last Flame (Arivan raises lantern; restored town lamps stream golden light into it)
   *   Phase 3 (4.0 - 5.6s): Lighting the Giant Agal (Transfer flame -> Central & tiered spouts ignite brilliantly)
   *   Phase 4 (5.6 - 8.6s): The Monster's Destruction (Golden wave reverses wind; golden rings & 1,650 embers disintegrate boss)
   *   Phase 5 (8.6 - 10.8s): The Town Returns to Light (Houses warm, lamps shine, villagers emerge cheering, storm gone)
   */
  startFinalClimax({ townDef, onShotUpdate, onFinish }) {
    this.active = true;
    this.mode = 'climax';
    this.elapsed = 0;
    this._lastWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._climaxPhase = 0;
    this._climaxStreamsFired = false;
    this._climaxTier1Done = false;
    this._climaxTier2Done = false;
    this._climaxTier3Done = false;
    this._climaxDefeatFired = false;
    this._townDef = townDef;
    this._onShotUpdate = onShotUpdate;
    this._onFinish = onFinish;

    const beacon = this.world.grandBeacon;
    const dais = this.world.bossDaisAnchor;

    // Position Arivan at base of Great Sacred Agal facing the Giant Agal + Wind Monster directly behind it
    this.player.setPosition(0, beacon.z + 3.8, Math.PI);
    this.arivan.animator?.setState(ANIM_STATES.PROTECT, true);

    this.monster.setAnchor(dais.x, dais.y, dais.z);
    this.monster.show();
    this.monster.triggerBlast(new THREE.Vector3(beacon.x, beacon.y + 1.4, beacon.z + 4), 2.2);
    this.wind.triggerGustPulse(0.85);
    this.audio?.playMonsterRoar();

    this._onShotUpdate?.({
      phase: 'climax1',
      speaker: 'Phase 1 • The Final Threat',
      subtitle: 'The Wind Monster unleashes its final gale from behind the Great Sacred Agal!',
      fadeOpacity: 0,
      showTitle: false
    });
  }

  _applyClimaxStep(t) {
    const beacon = this.world.grandBeacon;
    const dais = this.world.bossDaisAnchor;
    if (!beacon) return;

    // PHASE 2 (2.0 - 4.0s): Arivan raises lantern; golden energy from restored lamps converges into his flame
    if (t >= 2.0 && !this._climaxStreamsFired) {
      this._climaxStreamsFired = true;
      this.arivan.animator?.setState(ANIM_STATES.VICTORY, true);
      const heroLanternPos = new THREE.Vector3(
        this.player.position.x,
        this.player.position.y + 1.55,
        this.player.position.z - 0.3
      );
      for (const lamp of this.world.lamps) {
        if (!lamp.lit) continue;
        this.world.spawnEnergyStream(
          new THREE.Vector3(lamp.x, lamp.y + 0.9, lamp.z),
          heroLanternPos,
          { duration: 1.45, color: 0xffe488, arcHeight: 3.2 }
        );
      }
      this._onShotUpdate?.({
        phase: 'climax2',
        speaker: 'Phase 2 • The Last Flame',
        subtitle: 'Every restored Agal across the town pours its light into Arivan’s lantern!',
        fadeOpacity: 0,
        showTitle: false
      });
    }

    // PHASE 3 (4.0 - 5.6s): Arivan lights the Giant Sacred Agal tier by tier
    if (t >= 4.0 && !this._climaxTier1Done) {
      this._climaxTier1Done = true;
      this.player.setPosition(0, beacon.z + 3.2, Math.PI);
      this.arivan.animator?.setState(ANIM_STATES.LIGHT_LAMP, true);
      this.world.igniteGrandBeacon(1);
      this.audio?.playLampIgnite();
      this._onShotUpdate?.({
        phase: 'climax3',
        speaker: 'Phase 3 • The Sacred Agal',
        subtitle: 'Arivan transfers the united flame into the Great Sacred Agal!',
        fadeOpacity: 0,
        showTitle: false
      });
    }
    if (t >= 4.7 && !this._climaxTier2Done) {
      this._climaxTier2Done = true;
      this.world.igniteGrandBeacon(2);
      this.audio?.playPuzzleSolved();
      this.arivan.animator?.setState(ANIM_STATES.VICTORY, true);
    }
    if (t >= 5.3 && !this._climaxTier3Done) {
      this._climaxTier3Done = true;
      this.world.igniteGrandBeacon(3);
      this.audio?.playFinalBeacon();
    }

    // PHASE 4 (5.6 - 8.6s): Expanding Golden Light reverses the wind & completely disintegrates the Wind Monster!
    if (t >= 5.6 && !this._climaxDefeatFired) {
      this._climaxDefeatFired = true;
      this.wind.triggerReverseScatter();
      this.monster.setStrength(0);
      this.monster.triggerDefeat();
      this.audio?.playMonsterHit();
      this.audio?.playMonsterRoar();
      this._onShotUpdate?.({
        phase: 'climax4',
        speaker: 'Phase 4 • Darkness Shattered',
        subtitle: 'Golden light overwhelms the storm and shatters the Wind Monster forever!',
        fadeOpacity: 0,
        showTitle: false
      });
    }

    // Post-destruction illumination & celebration milestones (8.6s - 18.6s => 10s celebration)
    if (t >= 8.6 && this._climaxPhase < 5) {
      this._climaxPhase = 5;
      this.world.triggerTownLightWave();
      this.wind.setBaseIntensity(0.01);
      this.wind.reversed = false;
      this.audio?.playLevelComplete();
      this._onShotUpdate?.({
        phase: 'climax_wave',
        speaker: '',
        subtitle: '',
        fadeOpacity: 0,
        showTitle: false
      });
    }

    // 8.6 - 11.6s (0-3s post-destruction): Golden light wave progressively illuminates lamps, houses & sky
    if (t >= 8.6 && t < 11.6) {
      const p = (t - 8.6) / 3.0;
      const waveFrontZ = THREE.MathUtils.lerp(beacon.z, 42, p);
      this.world.applyWavefrontIllumination(waveFrontZ);
      this.world.setStarsVisibility(p);
      this.lighting.setProgress(0.65 + p * 0.35, true);
    }

    // 11.6s+ (3s+ post-destruction): Town is fully illuminated; villagers emerge & celebrate along lit streets
    if (t >= 11.6 && this._climaxPhase < 6) {
      this._climaxPhase = 6;
      this.monster.hide();
      this.world.applyWavefrontIllumination(48);
      this.world.setStarsVisibility(1.0);
      this.lighting.setProgress(1, true);
      this.wind.setBaseIntensity(0.01);
      this.npcs.startTownCelebration(beacon.z);
    }

    // 15.6 - 18.6s (7-10s post-destruction): Final wide frame & celebration title overlay over bright town
    if (t >= 15.6 && t < 17.1) {
      this._onShotUpdate?.({
        phase: 'climax_title_1',
        showTitle: true,
        victoryBanner: true,
        titleHeading: 'THE LIGHT HAS RETURNED',
        titleSub: '',
        fadeOpacity: 0
      });
    } else if (t >= 17.1) {
      this._onShotUpdate?.({
        phase: 'climax_title_2',
        showTitle: true,
        victoryBanner: true,
        titleHeading: 'AGAL – THE LAST FLAME',
        titleSub: 'ONE FLAME. A THOUSAND LIGHTS. ONE PROMISE.',
        fadeOpacity: 0
      });
    }

    // Smooth camera choreography from Final Threat -> Giant Agal -> Boss Destruction -> Wide Illuminated Town
    if (t < 2.0) {
      const p = t / 2.0;
      this._camPos.set(6.2 - p * 2.5, beacon.y + 4.8, beacon.z + 12.0);
      this._camLook.set(0, dais.y + 4.4, dais.z + 2.0);
    } else if (t < 4.0) {
      const p = (t - 2.0) / 2.0;
      this._camPos.set(2.4 - p * 0.8, beacon.y + 2.2, beacon.z + 7.2);
      this._camLook.set(0, beacon.y + 1.5, beacon.z + 3.2);
    } else if (t < 5.6) {
      const p = (t - 4.0) / 1.6;
      this._camPos.set(5.2 - p * 1.4, beacon.y + 4.5 + p * 1.8, beacon.z + 9.2);
      this._camLook.set(0, beacon.y + 3.2, beacon.z);
    } else if (t < 8.6) {
      const p = (t - 5.6) / 3.0;
      this._camPos.set(7.5 * (1 - p * 0.4), dais.y + 6.0 + p * 2.2, beacon.z + 10.5 + p * 4.5);
      this._camLook.set(0, dais.y + 4.2, dais.z);
    } else if (t < 11.6) {
      // 0-3s post-destruction: pull away smoothly following the expanding wave of golden light across the street
      const p = (t - 8.6) / 3.0;
      this._camPos.set(THREE.MathUtils.lerp(4.2, 8.5, p), THREE.MathUtils.lerp(beacon.y + 6.5, 14.5, p), THREE.MathUtils.lerp(beacon.z + 12, -26, p));
      this._camLook.set(0, THREE.MathUtils.lerp(beacon.y + 2.5, 2.2, p), THREE.MathUtils.lerp(beacon.z + 14, 10, p));
    } else if (t < 15.6) {
      // 3-7s post-destruction: aerial sweep ascending above the lit courtyard & Great Sacred Agal
      const p = (t - 11.6) / 4.0;
      this._camPos.set(THREE.MathUtils.lerp(8.5, 11.5, p), THREE.MathUtils.lerp(14.5, 17.5, p), THREE.MathUtils.lerp(-26, 22, p));
      this._camLook.set(0, THREE.MathUtils.lerp(2.2, 4.4, p), THREE.MathUtils.lerp(10, -34, p));
    } else {
      // 7-10s post-destruction: hold serene wide aerial shot showcasing the lit Giant Agal, whole shining town, and celebrating villagers
      const p = (t - 15.6) / (this.climaxDuration - 15.6);
      this._camPos.set(11.5 - p * 4.5, 17.5 + p * 1.5, 22 + p * 7.0);
      this._camLook.set(0, 4.4, -34 - p * 6.0);
    }
    this.sceneMgr.setCinematicCamera(this._camPos, this._camLook);
  }

  skipClimax() {
    if (!this.active || this.mode !== 'climax') return;
    this.world.igniteGrandBeacon(3);
    this.world.applyWavefrontIllumination(48);
    this.world.setStarsVisibility(1.0);
    this.lighting.setProgress(1, true);
    this.wind.setBaseIntensity(0.01);
    this.npcs.startTownCelebration(this.world.grandBeacon?.z ?? -77);
    this.monster.setStrength(0);
    this.monster.hide();
    this.stop();
    this._onFinish?.();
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
      this.world.update(wallDt, this.wind.vector, this.wind.intensity);
      this.monster.update(wallDt, this.player.position);
      this.npcs.update(wallDt, this.player.position, this.elapsed >= 11.6);
      this.arivan.updateVisuals(dt, 100, this.elapsed < 2.0, this.wind.vector, 0);

      if (this.elapsed >= this.climaxDuration) {
        this.stop();
        this._onFinish?.();
      }
    }
  }

  stop() {
    this.active = false;
    this.arivan.setLanternVisible(true);
    if (this.grandpa && this.grandpaLantern) {
      this.grandpa.mesh.remove(this.grandpaLantern.group);
      this.grandpaLantern = null;
    }
    if (this.mode !== 'climax') {
      this.npcs.setAllAnimMode('idle');
    }
    this.sceneMgr.clearCinematicCamera();
  }
}
