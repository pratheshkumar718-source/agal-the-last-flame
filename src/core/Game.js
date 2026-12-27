import * as THREE from 'three';
import { ANIM_STATES } from '../utils/Constants.js';
import { EventBus } from '../utils/EventBus.js';
import { dist2D, isTouchDevice, triggerHaptic } from '../utils/Helpers.js';
import { getTownDef, PLAYABLE_TOWNS } from '../world/WorldDefs.js';
import { WorldBuilder } from '../world/WorldBuilder.js';
import { getCharacterDef } from '../player/CharacterRegistry.js';
import { GameState } from './GameState.js';
import { SaveManager } from './SaveManager.js';
import { AudioManager } from './AudioManager.js';
import { InputManager } from './InputManager.js';
import { PerformanceManager } from './PerformanceManager.js';
import { SceneManager } from './SceneManager.js';
import { CinematicDirector } from './CinematicDirector.js';
import { Arivan } from '../player/Arivan.js';
import { PlayerController } from '../player/PlayerController.js';
import { FlameController } from '../player/FlameController.js';
import { CollisionSystem } from '../environment/CollisionSystem.js';
import { LightingSystem } from '../environment/LightingSystem.js';
import { WindSystem } from '../environment/WindSystem.js';
import { LampManager } from '../gameplay/LampManager.js';
import { PuzzleManager } from '../gameplay/PuzzleManager.js';
import { ObjectiveManager } from '../gameplay/ObjectiveManager.js';
import { NPCManager } from '../gameplay/NPCManager.js';
import { LevelManager } from '../gameplay/LevelManager.js';
import { EconomyManager } from '../gameplay/EconomyManager.js';
import { MainMenu } from '../ui/MainMenu.js';
import { StoryIntro } from '../ui/StoryIntro.js';
import { HUD } from '../ui/HUD.js';
import { DialogueBox } from '../ui/DialogueBox.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { SettingsMenu } from '../ui/SettingsMenu.js';
import { MapUI } from '../ui/MapUI.js';
import { WorldMapUI } from '../ui/WorldMapUI.js';
import { CharacterSelectUI } from '../ui/CharacterSelectUI.js';
import { ExtinguishedOverlay, VictoryScreen } from '../ui/VictoryScreen.js';

export class Game {
  constructor(canvas, uiRoot) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.eventBus = new EventBus();
    this.saveManager = new SaveManager();
    this.settings = this.saveManager.loadSettings();
    this.state = new GameState();

    // Hydrate persistent profile (Light Coins, unlocked characters, town progress) on startup
    const saved = this.saveManager.loadProgress();
    if (saved) {
      this.state.fromSaveData(saved);
    }

    this.perf = new PerformanceManager(this.settings.quality);
    this.sceneMgr = new SceneManager(this.canvas, this.perf);
    this.audio = new AudioManager(this.settings);
    this.input = new InputManager(this.eventBus);

    this.collision = new CollisionSystem();
    this.lighting = new LightingSystem(this.sceneMgr.scene, this.perf);
    this.wind = new WindSystem(this.sceneMgr.scene, this.perf);
    this.world = new WorldBuilder(this.sceneMgr.scene, this.collision);

    this.arivan = new Arivan();
    this.sceneMgr.scene.add(this.arivan.group);

    this.player = new PlayerController(this.arivan, this.input, this.collision, this.audio);
    this.flame = new FlameController(this.state, this.eventBus);
    this.economy = new EconomyManager(this.state, this.eventBus);

    this.lampMgr = new LampManager([], this.state, this.eventBus);
    this.puzzles = new PuzzleManager(this.lampMgr, this.world, this.state, this.eventBus);
    this.objectives = new ObjectiveManager(this.state, this.lampMgr);
    this.npcs = new NPCManager(this.sceneMgr.scene);
    this.levels = new LevelManager(
      this.state,
      this.lampMgr,
      this.world,
      this.world.houseBuilder,
      this.lighting,
      this.wind,
      this.economy,
      this.eventBus
    );

    this._nearestTarget = null;
    this._lastFrameTime = performance.now();
    this._menuAngle = 0;
    this._victoryTimer = null;
    this._settingsReturnTarget = 'menu';
    this._introReturnMode = 'gameplay'; // 'gameplay' | 'menu'
    this._fromVec = new THREE.Vector3();
    this._toVec = new THREE.Vector3();

    this.cinematic = new CinematicDirector({
      sceneMgr: this.sceneMgr,
      world: this.world,
      player: this.player,
      arivan: this.arivan,
      npcs: this.npcs,
      lighting: this.lighting,
      wind: this.wind
    });

    this._initUI();
    this._bindEvents();
  }

  _initUI() {
    this.mainMenu = new MainMenu(this.uiRoot, {
      onStartAdventure: () => {
        this.audio.unlock();
        if (this.saveManager.hasSave()) {
          this.startTown(this.state.currentTownId, false, false);
        } else {
          this.startTown('emberfield', true, !this.state.introSeen);
        }
      },
      onWorldMap: () => {
        this.audio.unlock();
        this.mainMenu.hide();
        this.worldMapUI.show(this.state);
      },
      onCharacters: () => {
        this.audio.unlock();
        this.mainMenu.hide();
        this.charSelectUI.show(this.state);
      },
      onReplayIntro: () => {
        this.audio.unlock();
        this.playOpeningCinematic('menu');
      },
      onSettings: () => {
        this.audio.unlock();
        this._settingsReturnTarget = 'menu';
        this.settingsMenu.show();
      }
    });

    this.worldMapUI = new WorldMapUI(this.uiRoot, {
      onPlayTown: (townId, freshRun) => {
        this.audio.unlock();
        const showPrologue = freshRun && townId === 'emberfield' && this.state.awardedRewards.size === 0;
        this.startTown(townId, freshRun, showPrologue);
      },
      onClose: () => {
        this.refreshMenuSummary();
        this.mainMenu.show();
      }
    });

    this.charSelectUI = new CharacterSelectUI(this.uiRoot, {
      onUnlock: (charId) => {
        const res = this.economy.unlockCharacter(charId);
        if (res.ok) {
          this.saveManager.saveProgress(this.state);
          this.arivan.load(this.state.selectedCharacterId, this.state.selectedCosmeticId);
          this.charSelectUI.update(this.state);
        }
        return res;
      },
      onSelect: (charId) => {
        const ok = this.economy.selectCharacter(charId);
        if (ok) {
          this.saveManager.saveProgress(this.state);
          this.arivan.load(this.state.selectedCharacterId, this.state.selectedCosmeticId);
          this.charSelectUI.update(this.state);
        }
        return ok;
      },
      onCosmetic: (cosId) => {
        const res = this.economy.unlockOrSelectCosmetic(cosId);
        if (res.ok) {
          this.saveManager.saveProgress(this.state);
          this.arivan.applyCosmetic(this.state.selectedCosmeticId);
          this.charSelectUI.update(this.state);
        }
        return res;
      },
      onClose: () => {
        this.refreshMenuSummary();
        this.mainMenu.show();
      }
    });

    this.storyIntro = new StoryIntro(this.uiRoot, {
      onComplete: () => this._finishOpeningCinematic()
    });

    this.hud = new HUD(this.uiRoot, this.input, {
      onPause: () => this.togglePause(),
      onMap: () => this.toggleMap()
    });
    this.hud.setHighContrast(this.settings.highContrastHUD);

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
        this.world.applyQuality(this.perf.getLampLightStep());
        this.hud.setHighContrast(next.highContrastHUD);
      },
      onResetProgress: () => {
        this.saveManager.clearProgress();
        this.state.reset();
        this.arivan.load('arivan', 'classic');
        this.refreshMenuSummary();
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
      onNextTown: () => {
        this.victoryScreen.hide();
        const curDef = getTownDef(this.state.currentTownId);
        const nextTown = PLAYABLE_TOWNS.find((t) => t.order === curDef.order + 1);
        if (nextTown) {
          this.startTown(nextTown.id, true, false);
        } else {
          this.returnToMainMenu();
        }
      },
      onWorldMap: () => {
        this.victoryScreen.hide();
        this.hud.hide();
        this.worldMapUI.show(this.state);
      },
      onPlayAgain: () => {
        this.victoryScreen.hide();
        this.startTown(this.state.currentTownId, true, false);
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
      if (this.dialogue.isOpen()) {
        this.dialogue.advance();
      }
    });

    this.eventBus.on('lamp:lit', (lamp) => {
      this.audio.playLampIgnite();
      triggerHaptic(this.settings.vibration, 28);
      this.flame.boost();
      this.economy.awardLampLit(this.state.currentTownId, lamp.id, lamp.hiddenUntilReveal);
      this.puzzles.onLampLit(lamp);
      const status = this.levels.evaluateProgress(false);
      this.npcs.updateVisibility(status.stage, false);
      this.saveManager.saveProgress(this.state);
      this.refreshMenuSummary();
    });

    this.eventBus.on('restoration:stage', ({ stageName, notification }) => {
      this.audio.playRestorationStage();
      this.hud.showRestorationBanner(stageName, notification);
      this.saveManager.saveProgress(this.state);
    });

    this.eventBus.on('puzzle:solved', ({ id, message }) => {
      this.audio.playPuzzleSolved();
      triggerHaptic(this.settings.vibration, [35, 45, 65]);
      this.economy.awardPuzzleSolved(this.state.currentTownId, id);
      this.hud.showToast(message, 4200);
      this.saveManager.saveProgress(this.state);
    });

    this.eventBus.on('coins:earned', ({ amount, reason }) => {
      this.audio.playCoinReward();
      this.hud.showCoinToast(amount, reason);
    });

    this.eventBus.on('flame:critical', (critical) => {
      if (critical) triggerHaptic(this.settings.vibration, [40, 60, 40]);
    });

    this.eventBus.on('ui:toast', (msg) => this.hud.showToast(msg));

    this.eventBus.on('flame:extinguished', () => {
      this.audio.playExtinguish();
      this.player.locked = true;
      this.extinguishedOverlay.show();
    });
  }

  refreshMenuSummary() {
    const hero = getCharacterDef(this.state.selectedCharacterId);
    this.mainMenu.updateSummary({
      hasSave: this.saveManager.hasSave(),
      lightCoins: this.state.lightCoins,
      heroName: hero.name
    });
  }

  async init() {
    await this.arivan.load(this.state.selectedCharacterId, this.state.selectedCosmeticId);
    this._loadTownScene(this.state.currentTownId, false);
    this._setupMenuPreviewScene();
    this.refreshMenuSummary();

    if (typeof window !== 'undefined') {
      window.__AGAL_DEBUG__ = {
        state: this.state,
        arivan: this.arivan,
        player: this.player,
        lamps: this.lampMgr,
        puzzles: this.puzzles,
        world: this.world,
        economy: this.economy,
        perf: this.perf,
        settings: this.settings,
        game: this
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

  _loadTownScene(townId, freshRun = false) {
    const town = getTownDef(townId);
    this.state.loadTownProgressIntoRuntime(town.id, freshRun);

    this.world.loadTown(town.id);
    this.world.applyQuality(this.perf.getLampLightStep());
    this.lighting.setTownTheme(town);
    this.wind.setWeather(town.weatherType, town.windBaseIntensity);

    this.lampMgr.setLamps(this.world.lamps);
    this.puzzles.reset();
    this.npcs.loadTownNPCs(town.id);

    if (!freshRun) {
      this.lampMgr.restoreLitLamps(this.state.litLampIds);
      this.puzzles.restoreSavedState(town.id);
      for (const r of this.world.relics) {
        if (this.state.collectedRelics.has(r.id)) {
          r.collected = true;
          r.group.visible = false;
        }
      }
    }

    const cp = this.state.checkpoint;
    this.player.setPosition(cp.x, cp.z, Math.PI);
    const status = this.levels.evaluateProgress(true);
    this.npcs.updateVisibility(status.stage, false);
  }

  playOpeningCinematic(returnMode = 'menu') {
    this._introReturnMode = returnMode;
    this.mainMenu.hide();
    this.worldMapUI.hide();
    this.charSelectUI.hide();
    this.hud.hide();
    if (this.state.currentTownId !== 'emberfield' || this.world.currentTownId !== 'emberfield') {
      this._loadTownScene('emberfield', true);
    } else {
      for (const lamp of this.world.lamps) lamp.extinguish();
    }
    this.state.mode = 'intro';
    this.storyIntro.start();
    this.cinematic.start({
      onShotUpdate: (shot) => this.storyIntro.updateShot(shot),
      onFinish: () => this._finishOpeningCinematic()
    });
  }

  _finishOpeningCinematic() {
    this.cinematic.stop();
    this.state.introSeen = true;
    this.saveManager.saveProgress(this.state);

    if (this._introReturnMode === 'gameplay') {
      this._loadTownScene('emberfield', true);
      this.beginGameplay();
    } else {
      this.returnToMainMenu();
    }
  }

  _setupMenuPreviewScene() {
    this.state.mode = 'menu';
    this.lighting.setProgress(0.22, false);
    this.world.lamps[0]?.ignite();
    this.world.lamps[1]?.ignite();
  }

  startTown(townId = 'emberfield', freshRun = false, showPrologue = false) {
    if (this._victoryTimer) clearTimeout(this._victoryTimer);
    this.mainMenu.hide();
    this.worldMapUI.hide();
    this.charSelectUI.hide();
    this.hud.hide();
    this.pauseMenu.hide();
    this.extinguishedOverlay.hide();
    this.victoryScreen.hide();

    if (showPrologue) {
      this.playOpeningCinematic('gameplay');
    } else {
      this._loadTownScene(townId, freshRun);
      this.saveManager.saveProgress(this.state);
      this.beginGameplay();
    }
  }

  beginGameplay() {
    this.sceneMgr.clearCinematicCamera();
    this.state.mode = 'playing';
    this.player.locked = false;
    const town = getTownDef(this.state.currentTownId);
    this.wind.setWeather(town.weatherType, town.windBaseIntensity);
    const status = this.levels.evaluateProgress(true);
    this.npcs.updateVisibility(status.stage, false);
    this.sceneMgr.updateCamera(this.player.position, 1, 1, true);
    this.hud.show();
    this.hud.showToast(
      isTouchDevice()
        ? `Entered ${town.name} — Use Joystick, LIGHT, and SHIELD`
        : `Entered ${town.name} — WASD to move, E to light, SPACE to shield`,
      3800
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
      townId: this.state.currentTownId,
      playerPos: this.player.position,
      lamps: this.world.lamps,
      beaconPos: this.world.grandBeacon,
      beaconLit: Boolean(this.world.grandBeacon?.lit)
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
    this.cinematic.stop();
    this.sceneMgr.clearCinematicCamera();
    this.hud.hide();
    this.pauseMenu.hide();
    this.dialogue.close();
    this.mapUI.hide();
    this.worldMapUI.hide();
    this.charSelectUI.hide();
    this.extinguishedOverlay.hide();
    this.victoryScreen.hide();
    this.player.locked = false;
    this.refreshMenuSummary();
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
      const lamp = target.item;
      this.player.facingYaw = Math.atan2(
        lamp.x - this.player.position.x,
        lamp.z - this.player.position.z
      );
      this.arivan.group.rotation.y = this.player.facingYaw;
      this.arivan.animator?.triggerLightLamp();
      this._fromVec.set(this.player.position.x, this.player.position.y + 0.95, this.player.position.z);
      this._toVec.set(lamp.x, lamp.y + 0.85, lamp.z);
      this.world.triggerFlameTransfer(this._fromVec, this._toVec);
      this.lampMgr.igniteLamp(lamp.id);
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

    const town = getTownDef(this.state.currentTownId);
    this.world.igniteGrandBeacon();
    const status = this.levels.evaluateProgress(false);
    this.lighting.setProgress(1, true);
    this.wind.setBaseIntensity(0.08);
    this.npcs.updateVisibility(status.stage, true);
    this.arivan.animator?.setState(ANIM_STATES.VICTORY, true);
    this.audio.playFinalBeacon();
    triggerHaptic(this.settings.vibration, [50, 60, 100]);

    this.state.completedTowns.add(town.id);
    this.economy.awardTownComplete(town.id);

    const prog = this.state.townProgress[town.id];
    const runTime = Math.round(this.state.elapsedSeconds);
    if (prog.bestTimeSeconds === null || runTime < prog.bestTimeSeconds) {
      prog.bestTimeSeconds = runTime;
    }
    this.saveManager.saveProgress(this.state);

    this.sceneMgr.setCinematicCamera(
      new THREE.Vector3(10, 14, town.bounds.minZ + 2),
      new THREE.Vector3(0, 3.5, town.bounds.minZ + 32)
    );

    const totals = this.lampMgr.getTotalCounts();
    const nextTown = PLAYABLE_TOWNS.find((t) => t.order === town.order + 1);
    const achievements = [
      `${town.name} Restored`,
      this.state.solvedPuzzles.size >= town.totalPuzzles ? 'All Networks Solved' : 'Beacon Ignited',
      this.state.collectedRelics.size >= this.world.relics.length ? `All ${town.relicName}s Found` : null
    ].filter(Boolean);

    this._victoryTimer = setTimeout(() => {
      this.hud.hide();
      this.victoryScreen.show({
        townName: town.name,
        townSubtitle: town.subtitle,
        coinsEarned: this.state.sessionCoinsEarned,
        totalCoins: this.state.lightCoins,
        litLamps: totals.lit,
        totalLamps: totals.total,
        puzzlesSolved: this.state.solvedPuzzles.size,
        totalPuzzles: town.totalPuzzles,
        restorationPercent: 100,
        elapsedSeconds: this.state.elapsedSeconds,
        collectibles: this.state.collectedRelics.size,
        totalCollectibles: this.world.relics.length,
        achievements,
        nextTownName: nextTown ? nextTown.name : null
      });
    }, 2400);
  }

  _findNearestInteractive() {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const town = getTownDef(this.state.currentTownId);

    const beacon = this.world.grandBeacon;
    if (beacon && !beacon.lit && dist2D(px, pz, beacon.x, beacon.z) <= 3.8) {
      return { type: 'beacon', item: beacon, prompt: `Press E to Ignite ${town.beaconName}!` };
    }

    const lamp = this.lampMgr.getNearestUnlitLamp(px, pz, 2.7);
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
    const town = getTownDef(this.state.currentTownId);
    for (const r of this.world.relics) {
      if (r.collected) continue;
      if (dist2D(this.player.position.x, this.player.position.z, r.x, r.z) <= 1.75) {
        r.collected = true;
        r.group.visible = false;
        this.state.collectedRelics.add(r.id);
        this.audio.playPuzzleSolved();
        triggerHaptic(this.settings.vibration, 40);
        this.hud.showToast(
          `Found ${town.relicName} (${this.state.collectedRelics.size}/${this.world.relics.length})!`,
          3400
        );
        if (this.state.collectedRelics.size >= this.world.relics.length) {
          this.economy.awardHiddenChallenge(town.id);
        }
        this.saveManager.saveProgress(this.state);
      }
    }
  }

  update(dt) {
    this.perf.update(dt);

    if (this.state.mode === 'menu') {
      this._menuAngle += dt * 0.22;
      const camPos = new THREE.Vector3(Math.sin(this._menuAngle) * 14, 10.5, 22 + Math.cos(this._menuAngle) * 8);
      this.sceneMgr.setCinematicCamera(camPos, new THREE.Vector3(0, 1.4, 22));
      this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
      this.wind.update(dt, this.player.position);
      this.world.update(dt, this.wind.vector, this.wind.intensity);
      this.arivan.updateVisuals(dt, 100, false, this.wind.vector, 0);
      return;
    }

    if (this.state.mode === 'intro') {
      this.cinematic.update(dt);
      return;
    }

    if (this.state.mode === 'paused' || this.state.mode === 'extinguished') {
      return;
    }

    if (this.state.mode === 'victory') {
      this.sceneMgr.updateCamera(this.player.position, dt, 1.0);
      this.wind.update(dt, this.player.position);
      this.world.update(dt, this.wind.vector, this.wind.intensity);
      this.npcs.update(dt, this.player.position, true);
      this.arivan.updateVisuals(dt, 100, false, this.wind.vector, 0);
      return;
    }

    // Active Gameplay ('playing')
    const town = getTownDef(this.state.currentTownId);
    this.state.elapsedSeconds += dt;
    const { isProtecting, moveRatio } = this.player.update(
      dt,
      this.levels.getActiveBounds(),
      (z) => this.world.getGroundY(z)
    );
    this.wind.update(dt, this.player.position);

    const sheltered = this.collision.isInsideShelter(this.player.position.x, this.player.position.z);
    const nearLitLamp = this.lampMgr.isNearLitLamp(this.player.position.x, this.player.position.z, 3.2);

    this.flame.update(dt, {
      windIntensity: this.wind.intensity,
      isProtecting,
      isSheltered: sheltered,
      nearLitLamp,
      coldMultiplier: town.coldDrainMultiplier
    });

    this.audio.updateEnvironment(this.wind.intensity, this.state.flameStability, dt);
    this.world.update(dt, this.wind.vector, this.wind.intensity);
    this.npcs.update(dt, this.player.position, false);
    this.arivan.updateVisuals(dt, this.state.flameStability, isProtecting, this.wind.vector, moveRatio);

    this.lighting.updateFollow(this.player.position);
    this.sceneMgr.updateCamera(this.player.position, dt, this.settings.cameraSensitivity);
    const status = this.levels.evaluateProgress(false);
    this._checkRelics();

    this._nearestTarget = this._findNearestInteractive();
    const totals = this.lampMgr.getTotalCounts();
    this.hud.update({
      flameStability: this.state.flameStability,
      litLamps: totals.lit,
      totalLamps: totals.total,
      restorationPercent: status.percent,
      restorationStageName: status.stageName,
      lightCoins: this.state.lightCoins,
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
