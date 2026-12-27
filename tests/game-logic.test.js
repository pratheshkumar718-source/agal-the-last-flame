import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { SaveManager } from '../src/core/SaveManager.js';
import { EventBus } from '../src/utils/EventBus.js';
import { calculateFlameDelta, FlameController } from '../src/player/FlameController.js';
import { CollisionSystem } from '../src/environment/CollisionSystem.js';
import { InputManager } from '../src/core/InputManager.js';
import { PerformanceManager } from '../src/core/PerformanceManager.js';
import { EconomyManager } from '../src/gameplay/EconomyManager.js';
import { TownRestorationManager } from '../src/gameplay/TownRestorationManager.js';
import { COIN_REWARDS, FLAME_CONFIG } from '../src/utils/Constants.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

test('Flame stability: sheltered regenerates, exposed cold/wind drains, protect shields', () => {
  const shelterDelta = calculateFlameDelta({
    dt: 1,
    windIntensity: 0.9,
    isProtecting: false,
    isSheltered: true,
    nearLitLamp: false,
    coldMultiplier: 1.35
  });
  assert.ok(shelterDelta > 0);

  const frostExposed = calculateFlameDelta({
    dt: 1,
    windIntensity: 0.65,
    isProtecting: false,
    isSheltered: false,
    nearLitLamp: false,
    coldMultiplier: 1.35
  });
  const warmExposed = calculateFlameDelta({
    dt: 1,
    windIntensity: 0.65,
    isProtecting: false,
    isSheltered: false,
    nearLitLamp: false,
    coldMultiplier: 1.0
  });
  assert.ok(frostExposed < warmExposed, 'Frostvale cold multiplier should increase drain');

  const protectedDrain = calculateFlameDelta({
    dt: 1,
    windIntensity: 0.85,
    isProtecting: true,
    isSheltered: false,
    nearLitLamp: false
  });
  assert.ok(Math.abs(protectedDrain) < 3, 'Protect mode should strongly reduce drain');
});

test('FlameController emits critical and extinguished states accurately', () => {
  const bus = new EventBus();
  const state = new GameState();
  state.mode = 'playing';
  state.flameStability = 30;

  let criticalFired = false;
  let extinguishedFired = false;
  bus.on('flame:critical', (flag) => {
    if (flag) criticalFired = true;
  });
  bus.on('flame:extinguished', () => {
    extinguishedFired = true;
  });

  const controller = new FlameController(state, bus);
  controller.update(1.5, {
    windIntensity: 0.9,
    isProtecting: false,
    isSheltered: false,
    nearLitLamp: false
  });
  assert.equal(criticalFired, true);
  assert.ok(state.flameStability <= FLAME_CONFIG.CRITICAL_THRESHOLD);

  for (let i = 0; i < 10; i++) {
    controller.update(1.0, {
      windIntensity: 0.95,
      isProtecting: false,
      isSheltered: false,
      nearLitLamp: false
    });
  }
  assert.equal(state.flameStability, 0);
  assert.equal(state.mode, 'extinguished');
  assert.equal(extinguishedFired, true);
});

test('EconomyManager awards Light Coins once per achievement and unlocks characters safely', () => {
  const bus = new EventBus();
  const state = new GameState();
  const eco = new EconomyManager(state, bus);

  // Regular lamp (+10) vs repeat attempt (+0)
  eco.awardLampLit('emberfield', 'ef_1', false);
  eco.awardLampLit('emberfield', 'ef_1', false);
  assert.equal(state.lightCoins, COIN_REWARDS.LAMP);

  // Hidden lamp (+25), Puzzle (+50), Mission (+100), Town (+200), Hidden Challenge (+50)
  eco.awardLampLit('emberfield', 'ef_6', true);
  eco.awardPuzzleSolved('emberfield', 'ef_net1');
  eco.awardMissionComplete('emberfield', 'halfway');
  eco.awardTownComplete('emberfield');
  eco.awardHiddenChallenge('emberfield');

  const expected =
    COIN_REWARDS.LAMP +
    COIN_REWARDS.HIDDEN_LAMP +
    COIN_REWARDS.PUZZLE +
    COIN_REWARDS.MISSION +
    COIN_REWARDS.TOWN_COMPLETE +
    COIN_REWARDS.HIDDEN_CHALLENGE;
  assert.equal(state.lightCoins, expected); // 435

  // Cannot unlock Ilaveni (500) yet
  const failRes = eco.unlockCharacter('ilaveni');
  assert.equal(failRes.ok, false);

  // Earn 75 more coins (510) -> unlock Ilaveni
  eco.awardPuzzleSolved('frostvale', 'fv_bridge');
  eco.awardLampLit('frostvale', 'fv_6', true);
  const okRes = eco.unlockCharacter('ilaveni');
  assert.equal(okRes.ok, true);
  assert.equal(state.lightCoins, 10);
  assert.ok(state.unlockedCharacters.has('ilaveni'));
  assert.equal(state.selectedCharacterId, 'ilaveni');
});

test('SaveManager persists v2 multi-town progress, migrates v1 saves, and handles corruption', () => {
  const storage = createMemoryStorage();
  const saveMgr = new SaveManager(storage);
  assert.equal(saveMgr.hasSave(), false);

  const state = new GameState();
  state.currentTownId = 'frostvale';
  state.lightCoins = 640;
  state.unlockedCharacters.add('ilaveni');
  state.selectedCharacterId = 'ilaveni';
  state.litLampIds.add('fv_1');
  state.solvedPuzzles.add('fv_bridge');
  state.completedTowns.add('emberfield');

  assert.equal(saveMgr.saveProgress(state), true);
  assert.equal(saveMgr.hasSave(), true);

  const restored = new GameState();
  assert.equal(restored.fromSaveData(saveMgr.loadProgress()), true);
  assert.equal(restored.currentTownId, 'frostvale');
  assert.equal(restored.lightCoins, 640);
  assert.ok(restored.unlockedCharacters.has('ilaveni'));
  assert.equal(restored.selectedCharacterId, 'ilaveni');
  assert.ok(restored.completedTowns.has('emberfield'));
  assert.ok(restored.litLampIds.has('fv_1'));

  // Legacy v1 migration
  const migrated = new GameState();
  migrated.fromSaveData({
    version: 1,
    currentLevelId: 2,
    litLampIds: ['l1_1', 'l1_2'],
    solvedPuzzles: ['net1']
  });
  assert.equal(migrated.currentTownId, 'emberfield');
  assert.equal(migrated.lightCoins, 20);
  assert.ok(migrated.litLampIds.has('l1_1'));

  // Corrupted JSON safety
  storage.setItem('agal_last_flame_save_v1', '{broken-json');
  assert.equal(saveMgr.loadProgress(), null);
  assert.equal(saveMgr.hasSave(), false);
});

test('CollisionSystem, InputManager, and PerformanceManager behave as specified', () => {
  const col = new CollisionSystem();
  col.addBox(0, 0, 4, 4, 'house');
  col.addShelter(10, 10, 4, 4, 'shelter');
  const res = col.resolveMovement(0, 2.6, 0, -1.5, 0.5, { minX: -20, maxX: 20, minZ: -20, maxZ: 20 });
  assert.ok(res.z >= 2.49);
  assert.equal(col.isInsideShelter(10, 10), true);

  const bus = new EventBus();
  const input = new InputManager(bus);
  input.setMobileVector(0.7, -0.7);
  input.setMobileSprint(true);
  input.setMobileProtect(true);
  assert.equal(input.isSprinting(), true);
  assert.equal(input.isProtecting(), true);
  input.resetAll();
  assert.equal(input.getMoveVector().magnitude, 0);
  input.dispose();

  const perf = new PerformanceManager('low');
  assert.equal(perf.getShadowMapEnabled(), false);
  assert.equal(perf.getLampLightStep(), Infinity);
});

test('TownRestorationManager triggers Stages 1-4 once each and persists across reload', () => {
  const bus = new EventBus();
  const state = new GameState();
  const mgr = new TownRestorationManager(state, bus);
  const events = [];
  bus.on('restoration:stage', (ev) => events.push(ev));

  const townDef = { id: 'emberfield', totalLamps: 12, totalPuzzles: 2 };

  // Stage 0 (0/12) -> Monster at 100%, final Agal locked
  let s = mgr.evaluate({ townDef, litLamps: 0, totalLamps: 12, hiddenLampsLit: 0, solvedPuzzles: 0, beaconLit: false });
  assert.equal(s.stage, 0);
  assert.equal(s.monsterStrength, 100);
  assert.equal(s.finalAgalReady, false);
  assert.equal(events.length, 0);

  // Stage 1 (3/12 = 25%) -> Monster weakens smoothly
  s = mgr.evaluate({ townDef, litLamps: 3, totalLamps: 12, hiddenLampsLit: 0, solvedPuzzles: 0, beaconLit: false });
  assert.equal(s.stage, 1);
  assert.ok(s.monsterStrength < 100 && s.monsterStrength > 50);
  assert.equal(events[0].notification, 'THE FIRST LIGHTS RETURN.');

  // Repeat Stage 1 check does NOT duplicate event
  s = mgr.evaluate({ townDef, litLamps: 4, totalLamps: 12, hiddenLampsLit: 0, solvedPuzzles: 0, beaconLit: false });
  assert.equal(events.length, 1);

  // Stage 2 (6/12 = 50%)
  s = mgr.evaluate({ townDef, litLamps: 6, totalLamps: 12, hiddenLampsLit: 1, solvedPuzzles: 1, beaconLit: false });
  assert.equal(s.stage, 2);
  assert.equal(events[1].notification, 'THE TOWN IS BEGINNING TO SHINE.');

  // Stage 3 (9/12 = 75%)
  s = mgr.evaluate({ townDef, litLamps: 9, totalLamps: 12, hiddenLampsLit: 2, solvedPuzzles: 2, beaconLit: false });
  assert.equal(s.stage, 3);
  assert.equal(events[2].notification, 'THE LIGHT IS SPREADING.');

  // 100% lamps & puzzles -> Monster still at 15% until Final Sacred Agal is personally lit!
  s = mgr.evaluate({ townDef, litLamps: 12, totalLamps: 12, hiddenLampsLit: 2, solvedPuzzles: 2, beaconLit: false });
  assert.equal(s.monsterStrength, 15);
  assert.equal(s.finalAgalReady, true);

  // Stage 4 (Final Sacred Agal lit -> 100% restored, Monster Strength drops to 0%)
  s = mgr.evaluate({ townDef, litLamps: 12, totalLamps: 12, hiddenLampsLit: 2, solvedPuzzles: 2, beaconLit: true });
  assert.equal(s.stage, 4);
  assert.equal(s.percent, 100);
  assert.equal(s.monsterStrength, 0);
  assert.equal(events[3].notification, 'THE TOWN SHINES AGAIN.');
  assert.equal(state.townProgress.emberfield.restorationStageReached, 4);
});
