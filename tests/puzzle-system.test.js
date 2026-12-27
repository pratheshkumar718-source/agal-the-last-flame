import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/core/GameState.js';
import { EventBus } from '../src/utils/EventBus.js';
import { LampManager } from '../src/gameplay/LampManager.js';
import { PuzzleManager } from '../src/gameplay/PuzzleManager.js';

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

function createMockWorld() {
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
  const l1 = createMockLamp('ef_1', 1);
  const mgr = new LampManager([l1], state, bus);

  let litEvents = 0;
  bus.on('lamp:lit', () => litEvents++);

  assert.equal(mgr.igniteLamp('ef_1'), true);
  assert.equal(mgr.igniteLamp('ef_1'), false);
  assert.equal(litEvents, 1);
});

test('Emberfield, Frostvale, and Mistwood puzzles solve, reveal paths, and open gates', () => {
  const state = new GameState();
  const bus = new EventBus();
  const world = createMockWorld();

  const lamps = [
    // Emberfield
    createMockLamp('ef_5', 1, 'ef_net1_hub'),
    createMockLamp('ef_6', 1, 'ef_net1_wing', true),
    createMockLamp('ef_7', 1, 'ef_net1_wing', true),
    createMockLamp('ef_9', 1, 'ef_seq_1'),
    createMockLamp('ef_10', 1, 'ef_seq_2'),
    createMockLamp('ef_11', 1, 'ef_seq_3'),
    // Frostvale
    createMockLamp('fv_4', 2, 'fv_bridge_crystal'),
    createMockLamp('fv_5', 2, 'fv_bridge_crystal'),
    createMockLamp('fv_6', 2, 'fv_snow_path', true),
    createMockLamp('fv_7', 2, 'fv_snow_path', true),
    createMockLamp('fv_8', 2, 'fv_seq_1'),
    createMockLamp('fv_9', 2, 'fv_seq_2'),
    createMockLamp('fv_10', 2, 'fv_seq_3'),
    // Mistwood
    createMockLamp('mw_3', 3, 'mw_grove_hub'),
    createMockLamp('mw_4', 3, 'mw_grove_hub'),
    createMockLamp('mw_5', 3, 'mw_grove_hidden', true),
    createMockLamp('mw_6', 3, 'mw_grove_hidden', true),
    createMockLamp('mw_7', 3, 'mw_cascade_1'),
    createMockLamp('mw_8', 3, 'mw_cascade_1'),
    createMockLamp('mw_9', 3, 'mw_cascade_2', true),
    createMockLamp('mw_10', 3, 'mw_cascade_2', true)
  ];

  const lampMgr = new LampManager(lamps, state, bus);
  const puzzles = new PuzzleManager(lampMgr, world, state, bus);
  bus.on('lamp:lit', (lamp) => puzzles.onLampLit(lamp));

  // Emberfield hub + sequence
  lampMgr.igniteLamp('ef_5');
  assert.equal(lampMgr.getLamp('ef_6').revealed, true);
  lampMgr.igniteLamp('ef_6');
  lampMgr.igniteLamp('ef_7');
  assert.ok(state.solvedPuzzles.has('ef_net1'));

  lampMgr.igniteLamp('ef_10'); // out of order resets
  assert.equal(lampMgr.getLamp('ef_10').lit, false);
  lampMgr.igniteLamp('ef_9');
  lampMgr.igniteLamp('ef_10');
  lampMgr.igniteLamp('ef_11');
  assert.ok(state.solvedPuzzles.has('ef_net2'));
  assert.ok(world.openGates.includes('gate_ef_north'));

  // Frostvale bridge thaw + snow path reveal + alpine sequence
  lampMgr.igniteLamp('fv_4');
  lampMgr.igniteLamp('fv_5');
  assert.ok(state.solvedPuzzles.has('fv_bridge'));
  assert.ok(world.openGates.includes('gate_fv_bridge'));
  assert.equal(lampMgr.getLamp('fv_6').revealed, true);

  lampMgr.igniteLamp('fv_8');
  lampMgr.igniteLamp('fv_9');
  lampMgr.igniteLamp('fv_10');
  assert.ok(state.solvedPuzzles.has('fv_summit'));
  assert.ok(world.openGates.includes('gate_fv_summit'));

  // Mistwood grove + 3-stage cascade
  lampMgr.igniteLamp('mw_3');
  lampMgr.igniteLamp('mw_4');
  assert.equal(lampMgr.getLamp('mw_5').revealed, true);
  lampMgr.igniteLamp('mw_5');
  lampMgr.igniteLamp('mw_6');
  assert.ok(state.solvedPuzzles.has('mw_grove'));

  lampMgr.igniteLamp('mw_7');
  lampMgr.igniteLamp('mw_8');
  assert.ok(world.revealedPaths.includes('mw_spirit_path'));
  assert.equal(lampMgr.getLamp('mw_9').revealed, true);
  lampMgr.igniteLamp('mw_9');
  lampMgr.igniteLamp('mw_10');
  assert.ok(state.solvedPuzzles.has('mw_cascade'));
  assert.ok(world.openGates.includes('gate_mw_sanctuary'));
});
