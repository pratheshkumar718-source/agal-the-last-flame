import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { EventBus } from '../src/utils/EventBus.js';
import { LampManager } from '../src/gameplay/LampManager.js';
import { PuzzleManager } from '../src/gameplay/PuzzleManager.js';
import { LevelManager } from '../src/gameplay/LevelManager.js';

function createMockLamp(id, levelId, puzzleTag = null, hiddenUntilReveal = false) {
  return {
    id,
    levelId,
    x: 0,
    z: 0,
    puzzleTag,
    hiddenUntilReveal,
    revealed: !hiddenUntilReveal,
    lit: false,
    reveal() {
      this.revealed = true;
    },
    ignite() {
      if (this.lit) return false;
      this.lit = true;
      this.revealed = true;
      return true;
    },
    extinguish() {
      this.lit = false;
    }
  };
}

function createMockVillage() {
  return {
    openGates: [],
    revealedPaths: [],
    openGate(id) {
      this.openGates.push(id);
    },
    revealSecretPath(tag) {
      this.revealedPaths.push(tag);
    }
  };
}

test('LampManager prevents double-lighting the same lamp', () => {
  const state = new GameState();
  const bus = new EventBus();
  const l1 = createMockLamp('l1_1', 1);
  const mgr = new LampManager([l1], state, bus);

  let litEvents = 0;
  bus.on('lamp:lit', () => litEvents++);

  assert.equal(mgr.igniteLamp('l1_1'), true);
  assert.equal(mgr.igniteLamp('l1_1'), false);
  assert.equal(litEvents, 1);
  assert.equal(state.litLampIds.size, 1);
});

test('Network 1 & Network 2 & Network 3 puzzles unlock properly and reject out-of-order Network 2', () => {
  const state = new GameState();
  const bus = new EventBus();
  const village = createMockVillage();

  const lamps = [
    createMockLamp('l1_5', 1, 'net1_hub'),
    createMockLamp('l1_6', 1, 'net1_wing', true),
    createMockLamp('l1_7', 1, 'net1_wing', true),
    createMockLamp('l2_3', 2, 'net2_step1'),
    createMockLamp('l2_4', 2, 'net2_step2'),
    createMockLamp('l2_5', 2, 'net2_step3'),
    createMockLamp('l3_1', 3, 'net3_s1'),
    createMockLamp('l3_2', 3, 'net3_s1'),
    createMockLamp('l3_3', 3, 'net3_s2', true),
    createMockLamp('l3_4', 3, 'net3_s2', true),
    createMockLamp('l3_5', 3, 'net3_s3', true),
    createMockLamp('l3_6', 3, 'net3_s3', true)
  ];

  const lampMgr = new LampManager(lamps, state, bus);
  const puzzles = new PuzzleManager(lampMgr, village, state, bus);
  bus.on('lamp:lit', (lamp) => puzzles.onLampLit(lamp));

  // Network 1: hub reveals wings, lighting both solves net1
  assert.equal(lampMgr.getLamp('l1_6').revealed, false);
  lampMgr.igniteLamp('l1_5');
  assert.equal(lampMgr.getLamp('l1_6').revealed, true);
  assert.equal(lampMgr.getLamp('l1_7').revealed, true);
  lampMgr.igniteLamp('l1_6');
  lampMgr.igniteLamp('l1_7');
  assert.ok(state.solvedPuzzles.has('net1'));

  // Network 2: wrong order resets
  lampMgr.igniteLamp('l2_4'); // step2 before step1!
  assert.equal(lampMgr.getLamp('l2_4').lit, false);
  assert.equal(state.solvedPuzzles.has('net2'), false);

  // Correct order solves net2 and opens gate_l2_l3
  lampMgr.igniteLamp('l2_3');
  lampMgr.igniteLamp('l2_4');
  lampMgr.igniteLamp('l2_5');
  assert.ok(state.solvedPuzzles.has('net2'));
  assert.ok(village.openGates.includes('gate_l2_l3'));

  // Network 3: 3-stage cascade reveals stages, secret path, and opens gate_l3_final
  lampMgr.igniteLamp('l3_1');
  assert.equal(lampMgr.getLamp('l3_3').revealed, false);
  lampMgr.igniteLamp('l3_2');
  assert.equal(lampMgr.getLamp('l3_3').revealed, true);
  lampMgr.igniteLamp('l3_3');
  lampMgr.igniteLamp('l3_4');
  assert.ok(village.revealedPaths.includes('net3_path'));
  assert.equal(lampMgr.getLamp('l3_5').revealed, true);
  lampMgr.igniteLamp('l3_5');
  lampMgr.igniteLamp('l3_6');
  assert.ok(state.solvedPuzzles.has('net3'));
  assert.ok(village.openGates.includes('gate_l3_final'));
});

test('LevelManager unlocks Level 2 when all 10 Level 1 lamps are lit', () => {
  const state = new GameState();
  const bus = new EventBus();
  const village = createMockVillage();
  const lamps = Array.from({ length: 10 }, (_, i) => createMockLamp(`l1_${i + 1}`, 1));
  const lampMgr = new LampManager(lamps, state, bus);

  const mockHouses = { setLevelWarmth() {} };
  const mockLighting = { setProgress() {} };
  const mockWind = { setBaseIntensity() {} };

  const levelMgr = new LevelManager(state, lampMgr, village, mockHouses, mockLighting, mockWind, bus);
  for (const l of lamps) lampMgr.igniteLamp(l.id);

  levelMgr.evaluateProgress(0);
  assert.ok(state.completedLevels.includes(1));
  assert.equal(state.unlockedLevelId, 2);
  assert.ok(village.openGates.includes('gate_l1_l2'));
});
