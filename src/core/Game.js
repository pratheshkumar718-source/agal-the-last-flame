import * as THREE from 'three';
import { ANIM_STATES, LEVEL_DEFS } from '../utils/Constants.js';
import { EventBus } from '../utils/EventBus.js';
import { dist2D, isTouchDevice, triggerHaptic } from '../utils/Helpers.js';
import { GameState } from './GameState.js';
import { SaveManager } from './SaveManager.js';
import { AudioManager } from './AudioManager.js';
import { InputManager } from './InputManager.js';
import { PerformanceManager } from './PerformanceManager.js';
import { SceneManager } from './SceneManager.js';
import { Arivan } from '../player/Arivan.js';
import { PlayerController } from '../player/PlayerController.js';
import { FlameController } from '../player/FlameController.js';
import { CollisionSystem } from '../environment/CollisionSystem.js';
import { LightingSystem } from '../environment/LightingSystem.js';
import { WindSystem } from '../environment/WindSystem.js';
import { VillageBuilder } from '../environment/VillageBuilder.js';
import { LampManager } from '../gameplay/LampManager.js';
import { PuzzleManager } from '../gameplay/PuzzleManager.js';
import { ObjectiveManager } from '../gameplay/ObjectiveManager.js';
import { NPCManager } from '../gameplay/NPCManager.js';
import { LevelManager } from '../gameplay/LevelManager.js';
import { ScoreManager } from '../gameplay/ScoreManager.js';
import { MainMenu } from '../ui/MainMenu.js';
import { StoryIntro } from '../ui/StoryIntro.js';
import { HUD } from '../ui/HUD.js';
import { DialogueBox } from '../ui/DialogueBox.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { SettingsMenu } from '../ui/SettingsMenu.js';
import { MapUI } from '../ui/MapUI.js';
import { ExtinguishedOverlay, VictoryScreen } from '../ui/VictoryScreen.js';

export class Game {
  constructor(canvas, uiRoot) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.eventBus = new EventBus();
    this.saveManager = new SaveManager();
    this.settings = this.saveManager.loadSettings();
    this.state = new GameState();

    this.perf = new PerformanceManager(this.settings.quality);
    this.sceneMgr = new SceneManager(this.canvas, this.perf);
    this.audio = new AudioManager(this.settings);
    this.input = new InputManager(this.eventBus);

    this.collision = new CollisionSystem();
    this.lighting = new LightingSystem(this.sceneMgr.scene, this.perf);
    this.wind = new WindSystem(this.sceneMgr.scene, this.perf);
    this.village = new VillageBuilder(this.sceneMgr.scene, this.collision);

    this.arivan = new Arivan();
    this.sceneMgr.scene.add(this.arivan.group);

    this.player = new PlayerController(this.arivan, this.input, this.collision, this.audio);
    this.flame = new FlameController(this.state, this.eventBus);

    this.lampMgr = new LampManager(this.village.lamps, this.state, this.eventBus);
    this.puzzles = new PuzzleManager(this.lampMgr, this.village, this.state, this.eventBus);
    this.objectives = new ObjectiveManager(this.state, this.lampMgr);
    this.npcs = new NPCManager(this.sceneMgr.scene);
    this.levels = new LevelManager(
      this.state,
      this.lampMgr,
      this.village,
      this.village.houseBuilder,
      this.lighting,
      this.wind,
      this.eventBus
    );

    this._nearestTarget = null;
    this._lastFrameTime = performance.now();
    this._menuAngle = 0;
    this._victoryTimer = null;
    this._settingsReturnTarget = 'menu';

    this._initUI();
    this._bindEvents();
  }

  _initUI() {
    this.mainMenu = new MainMenu(this.uiRoot, {
      hasSave: this.saveManager.hasSave(),
      onStart: () => {
        this.audio.unlock();
        this.startNewJourney();
      },
      onContinue: () => {
        this.audio.unlock();
        this.continueJourney();
      },
      onSettings: () => {
        this.audio.unlock();
        this._settingsReturnTarget = 'menu';
        this.settingsMenu.show();
      }
    });

    this.storyIntro = new StoryIntro(this.uiRoot, {
      onAdvanceSound: () => this.audio.playDialogueBlip(),
      onComplete: () => this.beginGameplay()
    });

    this.hud = new HUD(this.uiRoot, this.input, {
      onPause: () => this.togglePause(),
      onMap: () => this.toggleMap()
    });

    this.dialogue = new DialogueBox(this.uiRoot, {
      onNextSound: () => this.audio.playDialogueBlip(),
      onClose: () => {
        this.player.locked = false;
      }
    });

    this.pauseMenu = new PauseMenu(this.uiRoot, {
      onResume: () => this.resumeGame(),
      onRestartCheckpoint: () => this.restartCheckpoint(),
      onSettings: () => {
        this.pauseMenu.hide();
        this._settingsReturnTarget = 'pause';
        this.settingsMenu.show();
      },
      onMainMenu: () => this.returnToMainMenu()
    });

    this.settingsMenu = new SettingsMenu(this.uiRoot, this.settings, {
      onChange: (next) => {
        this.settings = next;
        this.saveManager.saveSettings(next);
        this.audio.applySettings(next);
        this.perf.setQuality(next.quality);
        this.sceneMgr.applyQuality();
        this.lighting.applyQuality();
        this.village.applyQuality(this.perf.getLampLightStep());
      },
      onResetProgress: () => {
        this.saveManager.clearProgress();
        this.mainMenu.setHasSave(false);
      },
      onClose: () => {
        if (this._settingsReturnTarget === 'pause') {
          this.pauseMenu.show();
        }
      }
    });

    this.mapUI = new MapUI(this.uiRoot, {
      onClose: () => {
        if (this.state.mode === 'paused') {
          this.state.mode = 'playing';
        }
      }
    });

    this.victoryScreen = new VictoryScreen(this.uiRoot, {
      onPlayAgain: () => {
        this.victoryScreen.hide();
        this.startNewJourney();
      },
      onMainMenu: () => {
        this.victoryScreen.hide();
        this.returnToMainMenu();
      }
    });

    this.extinguishedOverlay = new ExtinguishedOverlay(this.uiRoot, {
      onRestartCheckpoint: () => this.restartCheckpoint(),
      onMainMenu: () => this.returnToMainMenu()
    });
  }

  _bindEvents() {
    this.eventBus.on('input:interact', () => this._handleInteract());
    this.eventBus.on('input:pause', () => {
      if (this.settingsMenu.isOpen()) {
        this.settingsMenu.hide();
        if (this._settingsReturnTarget === 'pause') this.pauseMenu.show();
        return;
      }
      if (this.mapUI.isOpen()) {
        this.mapUI.hide();
        if (this.state.mode === 'paused') this.state.mode = 'playing';
        return;
      }
      if (this.state.mode === 'playing' || this.state.mode === 'paused') {
        this.togglePause();
      }
    });

    this.eventBus.on('input:map', () => {
      if (this.state.mode === 'playing' || this.mapUI.isOpen()) {
        this.toggleMap();
      }
    });

    this.eventBus.on('input:advanceDialogue', () => {
      if (this.storyIntro.isVisible()) {
        this.storyIntro.next();
      } else if (this.dialogue.isOpen()) {
        this.dialogue.advance();
      }
    });

    this.eventBus.on('lamp:lit', (lamp) => {
      this.audio.playLampIgnite();
      triggerHaptic(this.settings.vibration, 28);
      this.flame.boost();
      this.puzzles.onLampLit(lamp);
      this.levels.evaluateProgress(this.player.position.z);
      this.npcs.updateVisibility(this.state.litLampIds.size, false);
      this.saveManager.saveProgress(this.state);
      this.mainMenu.setHasSave(true);
    });

    this.eventBus.on('puzzle:solved', ({ message }) => {
      this.audio.playPuzzleSolved();
      triggerHaptic(this.settings.vibration, [35, 45, 65]);
      this.hud.showToast(message, 4200);
      this.saveManager.saveProgress(this.state);
    });

    this.eventBus.on('flame:critical', (critical) => {
      if (critical) triggerHaptic(this.settings.vibration, [40, 60, 40]);
    });

    this.eventBus.on('level:completed', ({ message }) => {
      this.audio.playLevelComplete();
      this.hud.showToast(message, 4500);
      this.saveManager.saveProgress(this.state);
    });

    this.eventBus.on('level:entered', (def) => {
      this.hud.showToast(`Entered ${def.name}`, 3200);
      this.saveManager.saveProgress(this.state);
    });

    this.eventBus.on('ui:toast', (msg) => this.hud.showToast(msg));

    this.eventBus.on('flame:extinguished', () => {
      this.audio.playExtinguish();
      this.player.locked = true;
      this.extinguishedOverlay.show();
    });
  }

  async init() {
    await this.arivan.load('./assets/models/arivan.glb');
    this.village.applyQuality(this.perf.getLampLightStep());
    this.player.setPosition(0, 36, Math.PI);
    this._setupMenuPreviewScene();

    if (typeof window !== 'undefined') {
      window.__AGAL_DEBUG__ = {
        state: this.state,
        arivan: this.arivan,
        player: this.player,
        lamps: this.lampMgr,
        puzzles: this.puzzles,
        village: this.village,
        perf: this.perf,
        settings: this.settings
      };
    }

    this._lastFrameTime = performance.now();
    const tick = (now) => {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrameTime) / 1000));
      this._lastFrameTime = now;
      this.update(dt);
      this.sceneMgr.render();
    };
    requestAnimationFrame(tick);
  }

  _setupMenuPreviewScene() {
    this.state.mode = 'menu';
    this.lighting.setProgress(0.18, false);
    this.wind.setBaseIntensity(0.15);
    // Light first 2 entrance lamps purely for main-menu ambiance (reset on New Journey)
    this.village.lamps[0]?.ignite();
    this.village.lamps[1]?.ignite();
  }

  _resetWorldObjects() {
    for (const lamp of this.village.lamps) {
      lamp.extinguish();
      if (lamp.hiddenUntilReveal) {
        lamp.revealed = false;
        lamp.group.visible = false;
      }
    }
    for (const [, gate] of this.village.gates) {
      gate.open = false;
      gate.barrier.visible = true;
      this.collision.setObstacleActive(gate.barrierId, true);
    }
    for (const p of this.village.secretPaths) {
      p.group.visible = false;
    }
    for (const r of this.village.relics) {
      r.collected = false;
      r.group.visible = true;
    }
    if (this.village.mahadeepam) {
      this.village.mahadeepam.lit = false;
      this.village.mahadeepam.flame.visible = false;
      this.village.mahadeepam.light.intensity = 0;
    }
    if (this.village.celebrationFlames) {
      this.village.celebrationFlames.visible = false;
    }
    this.puzzles.net2Progress = 0;
  }

  startNewJourney() {
    if (this._victoryTimer) clearTimeout(this._victoryTimer);
    this.state.reset();
    this._resetWorldObjects();
    this.saveManager.clearProgress();
    this.mainMenu.setHasSave(false);

    this.mainMenu.hide();
    this.hud.hide();
    this.pauseMenu.hide();
    this.extinguishedOverlay.hide();
    this.victoryScreen.hide();

    this.state.mode = 'intro';
    this.player.setPosition(0, 36.8, -Math.PI * 0.6);
    this.lighting.setProgress(0, false);
    this.wind.setBaseIntensity(0.75);
    this.npcs.updateVisibility(0, false);

    // Frame Grandfather and Arivan during prologue storm
    this.sceneMgr.setCinematicCamera(new THREE.Vector3(2.8, 3.4, 41.8), new THREE.Vector3(-1.8, 1.0, 36.4));
    this.sceneMgr.updateCamera(this.player.position, 1, 1, true);
    this.storyIntro.start();
  }

  continueJourney() {
    const saved = this.saveManager.loadProgress();
    if (!saved) {
      this.startNewJourney();
      return;
    }
    this._resetWorldObjects();
    this.state.fromSaveData(saved);
    this.lampMgr.restoreLitLamps(this.state.litLampIds);
    this.puzzles.restoreSavedState();
    for (const r of this.village.relics) {
      if (this.state.collectedRelics.has(r.id)) {
        r.collected = true;
        r.group.visible = false;
      }
    }
    if (this.state.unlockedLevelId >= 2) this.village.openGate('gate_l1_l2');
    if (this.state.unlockedLevelId >= 3) this.village.openGate('gate_l2_l3');
    if (this.state.unlockedLevelId >= 4) this.village.openGate('gate_l3_final');

    this.mainMenu.hide();
    const cp = this.state.checkpoint;
    this.player.setPosition(cp.x, cp.z, Math.PI);
    this.beginGameplay();
  }

  beginGameplay() {
    this.sceneMgr.clearCinematicCamera();
    this.state.mode = 'playing';
    this.player.locked = false;
    const def = this.levels.getCurrentLevelDef();
    this.wind.setBaseIntensity(def.windBaseIntensity);
    this.levels.evaluateProgress(this.player.position.z);
    this.npcs.updateVisibility(this.state.litLampIds.size, false);
    this.sceneMgr.updateCamera(this.player.position, 1, 1, true);
    this.hud.show();
    this.hud.showToast(
      isTouchDevice()
        ? 'Use Joystick to move, LIGHT to ignite lamps, hold SHIELD in wind'
        : 'Use WASD/Arrows to move, E to light lamps, SPACE to shield flame',
      4200
    );
  }

  togglePause() {
    if (this.state.mode === 'playing') {
      this.state.mode = 'paused';
      this.pauseMenu.show();
    } else if (this.state.mode === 'paused') {
      this.resumeGame();
    }
  }

  resumeGame() {
    this.pauseMenu.hide();
    this.settingsMenu.hide();
    this.mapUI.hide();
    this.state.mode = 'playing';
  }

  toggleMap() {
    if (this.mapUI.isOpen()) {
      this.mapUI.hide();
      if (this.state.mode === 'paused') this.state.mode = 'playing';
      return;
    }
    if (this.state.mode !== 'playing') return;
    this.state.mode = 'paused';
    this.mapUI.show({
      playerPos: this.player.position,
      lamps: this.village.lamps,
      unlockedLevelId: this.state.unlockedLevelId,
      discoveredAreas: this.state.discoveredAreas,
      beaconPos: this.village.mahadeepam,
      beaconLit: Boolean(this.village.mahadeepam?.lit)
    });
  }

  restartCheckpoint() {
    this.extinguishedOverlay.hide();
    this.pauseMenu.hide();
    const cp = this.state.checkpoint;
    this.player.setPosition(cp.x, cp.z, Math.PI);
    this.player.locked = false;
    this.flame.restoreFull();
    this.state.mode = 'playing';
    this.sceneMgr.updateCamera(this.player.position, 1, 1, true);
  }

  returnToMainMenu() {
    if (this._victoryTimer) clearTimeout(this._victoryTimer);
    this.sceneMgr.clearCinematicCamera();
    this.hud.hide();
    this.pauseMenu.hide();
    this.dialogue.close();
    this.mapUI.hide();
    this.extinguishedOverlay.hide();
    this.victoryScreen.hide();
    this.player.locked = false;
    this.mainMenu.setHasSave(this.saveManager.hasSave());
    this.mainMenu.show();
    this._setupMenuPreviewScene();
  }

  _handleInteract() {
    if (this.dialogue.isOpen()) {
      this.dialogue.advance();
      return;
    }
    if (this.state.mode !== 'playing' || this.player.locked) return;

    const target = this._nearestTarget;
    if (!target) return;

    if (target.type === 'lamp') {
      const ok = this.lampMgr.igniteLamp(target.item.id);
      if (ok) {
        this.arivan.animator?.triggerLightLamp();
      }
    } else if (target.type === 'beacon') {
      this._triggerVictorySequence();
    } else if (target.type === 'npc') {
      this.player.locked = true;
      this.audio.playDialogueBlip();
      this.dialogue.open(target.item.name, target.item.lines);
    }
  }

  _triggerVictorySequence() {
    if (this.state.mode === 'victory') return;
    this.state.mode = 'victory';
    this.player.locked = true;
    this.village.igniteMahadeepam();
    this.lighting.setProgress(1, true);
    this.wind.setBaseIntensity(0.08);
    this.npcs.updateVisibility(this.state.litLampIds.size, true);
    this.arivan.animator?.setState(ANIM_STATES.VICTORY, true);
    this.audio.playFinalBeacon();

    // Sweeping elevated overview framing Arivan, Mahadeepam, and the illuminated village
    this.sceneMgr.setCinematicCamera(new THREE.Vector3(9, 13.5, -175), new THREE.Vector3(0, 4.5, -145));

    const totals = this.lampMgr.getTotalCounts();
    const score = ScoreManager.calculateScore({
      litLamps: totals.lit,
      collectibles: this.state.collectedRelics.size,
      elapsedSeconds: this.state.elapsedSeconds,
      flameStability: this.state.flameStability
    });
    this.state.score = score;
    this.saveManager.recordBestTime(this.state.elapsedSeconds);
    this.saveManager.saveProgress(this.state);

    this._victoryTimer = setTimeout(() => {
      this.hud.hide();
      this.victoryScreen.show({
        litLamps: totals.lit,
        totalLamps: totals.total,
        elapsedSeconds: this.state.elapsedSeconds,
        collectibles: this.state.collectedRelics.size,
        totalCollectibles: this.village.relics.length,
        score
      });
    }, 3200);
  }

  _findNearestInteractive() {
    const px = this.player.position.x;
    const pz = this.player.position.z;

    const beacon = this.village.mahadeepam;
    if (beacon && !beacon.lit && dist2D(px, pz, beacon.x, beacon.z) <= 3.6) {
      return { type: 'beacon', item: beacon, prompt: 'Press E to Ignite Mahadeepam!' };
    }

    const lamp = this.lampMgr.getNearestUnlitLamp(px, pz, 2.6);
    if (lamp) {
      return { type: 'lamp', item: lamp, prompt: 'Press E to Light' };
    }

    const npc = this.npcs.getNearestNPC(px, pz, 2.8);
    if (npc) {
      return { type: 'npc', item: npc, prompt: `Press E to Talk (${npc.name})` };
    }

    return null;
  }

  _checkRelics() {
    for (const r of this.village.relics) {
      if (r.collected) continue;
      if (dist2D(this.player.position.x, this.player.position.z, r.x, r.z) <= 1.65) {
        r.collected = true;
        r.group.visible = false;
        this.state.collectedRelics.add(r.id);
        this.audio.playPuzzleSolved();
        this.hud.showToast(
          `Found Brass Oil Relic (${this.state.collectedRelics.size}/${this.village.relics.length})!`,
          3400
        );
        this.saveManager.saveProgress(this.state);
      }
    }
  }

  update(dt) {
    this.perf.update(dt);

    if (this.state.mode === 'menu') {
      this._menuAngle += dt * 0.22;
      const camPos = new THREE.Vector3(Math.sin(this._menuAngle) * 14, 10.5, 22 + Math.cos(this._menuAngle) * 8);
      this.sceneMgr.setCinematicCamera(camPos, new THREE.Vector3(0, 1.4, 24));
      this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
      this.wind.update(dt, this.player.position);
      this.village.update(dt, this.wind.vector, this.wind.intensity);
      this.arivan.updateVisuals(dt, 100, false, this.wind.vector, 0);
      return;
    }

    if (this.state.mode === 'intro') {
      this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
      this.wind.update(dt, this.player.position);
      this.village.update(dt, this.wind.vector, this.wind.intensity);
      this.npcs.update(dt, this.player.position, false);
      this.arivan.updateVisuals(dt, 90, true, this.wind.vector, 0);
      return;
    }

    if (this.state.mode === 'paused' || this.state.mode === 'extinguished') {
      return;
    }

    if (this.state.mode === 'victory') {
      this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
      this.wind.update(dt, this.player.position);
      this.village.update(dt, this.wind.vector, this.wind.intensity);
      this.npcs.update(dt, this.player.position, true);
      this.arivan.updateVisuals(dt, 100, false, this.wind.vector, 0);
      return;
    }

    // Active Gameplay ('playing')
    this.state.elapsedSeconds += dt;
    const { isProtecting, moveRatio } = this.player.update(dt, this.levels.getActiveBounds());
    this.wind.update(dt, this.player.position);

    const sheltered = this.collision.isInsideShelter(this.player.position.x, this.player.position.z);
    const nearLitLamp = this.lampMgr.isNearLitLamp(this.player.position.x, this.player.position.z, 3.2);

    this.flame.update(dt, {
      windIntensity: this.wind.intensity,
      isProtecting,
      isSheltered: sheltered,
      nearLitLamp
    });

    this.audio.updateEnvironment(this.wind.intensity, this.state.flameStability, dt);
    this.village.update(dt, this.wind.vector, this.wind.intensity);
    this.npcs.update(dt, this.player.position, false);
    this.arivan.updateVisuals(dt, this.state.flameStability, isProtecting, this.wind.vector, moveRatio);

    this.lighting.updateFollow(this.player.position);
    this.sceneMgr.updateCamera(this.player.position, dt, this.settings.cameraSensitivity);
    this.levels.evaluateProgress(this.player.position.z);
    this._checkRelics();

    this._nearestTarget = this._findNearestInteractive();
    const totals = this.lampMgr.getTotalCounts();
    this.hud.update({
      flameStability: this.state.flameStability,
      litLamps: totals.lit,
      totalLamps: totals.total,
      elapsedSeconds: this.state.elapsedSeconds,
      objective: this.objectives.getCurrentObjective(),
      windAngle: this.wind.angle,
      windLabel: this.wind.getIntensityLabel(),
      isProtecting,
      isSheltered: sheltered,
      promptText: this._nearestTarget?.prompt || null
    });
  }
}
