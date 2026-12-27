import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { SaveManager } from '../src/core/SaveManager.js';
import { EventBus } from '../src/utils/EventBus.js';
import { calculateFlameDelta, FlameController } from '../src/player/FlameController.js';
import { CollisionSystem } from '../src/environment/CollisionSystem.js';
import { InputManager } from '../src/core/InputManager.js';
import { PerformanceManager } from '../src/core/PerformanceManager.js';
import { FLAME_CONFIG } from '../src/utils/Constants.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

test('Flame stability: sheltered regenerates, exposed wind drains, protect greatly reduces drain', () => {
  const shelterDelta = calculateFlameDelta({
    dt: 1,
    windIntensity: 0.9,
    isProtecting: false,
    isSheltered: true,
    nearLitLamp: false
  });
  assert.ok(shelterDelta > 0, 'Sheltered area should stabilize/regenerate flame');

  const exposedDrain = calculateFlameDelta({
    dt: 1,
    windIntensity: 0.85,
    isProtecting: false,
    isSheltered: false,
    nearLitLamp: false
  });
  const protectedDrain = calculateFlameDelta({
    dt: 1,
    windIntensity: 0.85,
    isProtecting: true,
    isSheltered: false,
    nearLitLamp: false
  });
  assert.ok(exposedDrain < 0, 'Heavy storm should drain flame');
  assert.ok(
    Math.abs(protectedDrain) < Math.abs(exposedDrain) * 0.25,
    'Protective mode should greatly reduce flame drain'
  );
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

test('SaveManager persists, restores, and safely handles corrupted data', () => {
  const storage = createMemoryStorage();
  const saveMgr = new SaveManager(storage);
  assert.equal(saveMgr.hasSave(), false);

  const state = new GameState();
  state.currentLevelId = 2;
  state.unlockedLevelId = 2;
  state.completedLevels = [1];
  state.litLampIds.add('l1_1');
  state.solvedPuzzles.add('net1');
  state.collectedRelics.add('relic_1');
  state.flameStability = 74;

  assert.equal(saveMgr.saveProgress(state), true);
  assert.equal(saveMgr.hasSave(), true);

  const loaded = saveMgr.loadProgress();
  const restored = new GameState();
  assert.equal(restored.fromSaveData(loaded), true);
  assert.equal(restored.currentLevelId, 2);
  assert.equal(restored.unlockedLevelId, 2);
  assert.ok(restored.litLampIds.has('l1_1'));
  assert.ok(restored.solvedPuzzles.has('net1'));
  assert.ok(restored.collectedRelics.has('relic_1'));

  // Corrupted JSON safety
  storage.setItem('agal_last_flame_save_v1', '{broken-json');
  assert.equal(saveMgr.loadProgress(), null);
  assert.equal(saveMgr.hasSave(), false);
});

test('CollisionSystem blocks walls, respects bounds, and detects shelter zones', () => {
  const col = new CollisionSystem();
  col.addBox(0, 0, 4, 4, 'house');
  col.addShelter(10, 10, 4, 4, 'mandapam');

  // Cannot walk into box center
  const res = col.resolveMovement(0, 2.6, 0, -1.5, 0.5, { minX: -20, maxX: 20, minZ: -20, maxZ: 20 });
  assert.ok(res.z >= 2.49, `Expected z >= 2.49 outside house, got ${res.z}`);

  // Deactivating obstacle lets player pass
  col.setObstacleActive('house', false);
  const resOpen = col.resolveMovement(0, 2.6, 0, -1.5, 0.5, { minX: -20, maxX: 20, minZ: -20, maxZ: 20 });
  assert.ok(resOpen.z < 1.5);

  assert.equal(col.isInsideShelter(10, 10), true);
  assert.equal(col.isInsideShelter(0, 0), false);
});

test('InputManager supports mobile joystick vector, sprint, protect, and resetAll', () => {
  const bus = new EventBus();
  const input = new InputManager(bus);

  input.setMobileVector(0.7, -0.7);
  input.setMobileSprint(true);
  input.setMobileProtect(true);

  const mv = input.getMoveVector();
  assert.ok(mv.x > 0.65 && mv.z < -0.65);
  assert.equal(input.isSprinting(), true);
  assert.equal(input.isProtecting(), true);

  input.resetAll();
  const after = input.getMoveVector();
  assert.equal(after.x, 0);
  assert.equal(after.z, 0);
  assert.equal(input.isSprinting(), false);
  assert.equal(input.isProtecting(), false);
  input.dispose();
});

test('PerformanceManager scales shadows, particles, and lamp point lights by quality', () => {
  const perf = new PerformanceManager('low');
  assert.equal(perf.getShadowMapEnabled(), false);
  assert.equal(perf.getParticleMultiplier(), 0.35);
  assert.equal(perf.getLampLightStep(), Infinity);

  perf.setQuality('medium');
  assert.equal(perf.getShadowMapEnabled(), true);
  assert.equal(perf.getLampLightStep(), 2);

  perf.setQuality('high');
  assert.equal(perf.getLampLightStep(), 1);
  assert.equal(perf.getParticleMultiplier(), 1.0);
});
