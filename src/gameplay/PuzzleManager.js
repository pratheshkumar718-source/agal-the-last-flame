/**
 * Manages town-specific interconnected lamp-network puzzles across:
 * - Emberfield: Network 1 (Hub -> Twin Hidden Wings) & Network 2 (Gold -> Cyan -> Emerald sequence)
 * - Frostvale: Frozen Bridge Crystals (thaw bridge + reveal snow path) & Alpine Star Sequence
 * - Mistwood: Twin Grove Lanterns (reveal hidden stream lamps) & 3-Stage Spirit Cascade
 */
export class PuzzleManager {
  constructor(lampManager, worldBuilder, gameState, eventBus) {
    this.lamps = lampManager;
    this.world = worldBuilder;
    this.state = gameState;
    this.eventBus = eventBus;
    this.seqByPrefix = new Map();
  }

  reset() {
    this.seqByPrefix.clear();
  }

  onLampLit(lamp) {
    const tag = lamp.puzzleTag;
    if (!tag) return;

    // --- EMBERFIELD ---
    if (tag === 'ef_net1_hub') {
      for (const w of this.lamps.getLampsByTag('ef_net1_wing')) w.reveal();
      this.eventBus.emit('ui:toast', 'Two hidden courtyard lamps shimmer into view!');
    } else if (tag === 'ef_net1_wing') {
      const wings = this.lamps.getLampsByTag('ef_net1_wing');
      if (wings.every((w) => w.lit) && !this.state.solvedPuzzles.has('ef_net1')) {
        this.state.solvedPuzzles.add('ef_net1');
        this.eventBus.emit('puzzle:solved', {
          id: 'ef_net1',
          message: 'Courtyard Network Restored! Light fills Emberfield.'
        });
      }
    } else if (tag.startsWith('ef_seq_')) {
      this._handleSequence(
        lamp,
        'ef_seq_',
        'ef_net2',
        'gate_ef_north',
        'Summit Sequence Solved! The Northern Gate opens.',
        'Out of order! Light Gold (East) -> Cyan (West) -> Emerald (North).'
      );
    }

    // --- FROSTVALE ---
    if (tag === 'fv_bridge_crystal') {
      const crystals = this.lamps.getLampsByTag('fv_bridge_crystal');
      if (crystals.every((c) => c.lit) && !this.state.solvedPuzzles.has('fv_bridge')) {
        this.state.solvedPuzzles.add('fv_bridge');
        this.world.openGate('gate_fv_bridge');
        for (const p of this.lamps.getLampsByTag('fv_snow_path')) p.reveal();
        this.eventBus.emit('puzzle:solved', {
          id: 'fv_bridge',
          message: 'Frozen Bridge Thawed! Safe path lanterns glow ahead.'
        });
      }
    } else if (tag.startsWith('fv_seq_')) {
      this._handleSequence(
        lamp,
        'fv_seq_',
        'fv_summit',
        'gate_fv_summit',
        'Alpine Star Sequence Complete! The Frostvale Spire awaits.',
        'Out of order! Light Ice Blue (West) -> Gold (East) -> Emerald (North).'
      );
    }

    // --- MISTWOOD ---
    if (tag === 'mw_grove_hub') {
      const hubs = this.lamps.getLampsByTag('mw_grove_hub');
      if (hubs.every((h) => h.lit)) {
        for (const h of this.lamps.getLampsByTag('mw_grove_hidden')) h.reveal();
        this.eventBus.emit('ui:toast', 'Hidden stream lanterns appear along the misty bank!');
      }
    } else if (tag === 'mw_grove_hidden') {
      const hid = this.lamps.getLampsByTag('mw_grove_hidden');
      if (hid.every((h) => h.lit) && !this.state.solvedPuzzles.has('mw_grove')) {
        this.state.solvedPuzzles.add('mw_grove');
        this.eventBus.emit('puzzle:solved', {
          id: 'mw_grove',
          message: 'Grove Lamps Connected! The forest mist parts.'
        });
      }
    } else if (tag === 'mw_cascade_1') {
      const s1 = this.lamps.getLampsByTag('mw_cascade_1');
      if (s1.every((l) => l.lit)) {
        for (const l of this.lamps.getLampsByTag('mw_cascade_2')) l.reveal();
        this.world.revealSecretPath('mw_spirit_path');
        this.eventBus.emit('ui:toast', 'Stage 1 aligned! Glowing stepping stones reveal inner lanterns.');
      }
    } else if (tag === 'mw_cascade_2') {
      const s2 = this.lamps.getLampsByTag('mw_cascade_2');
      if (s2.every((l) => l.lit) && !this.state.solvedPuzzles.has('mw_cascade')) {
        this.state.solvedPuzzles.add('mw_cascade');
        this.world.openGate('gate_mw_sanctuary');
        this.eventBus.emit('puzzle:solved', {
          id: 'mw_cascade',
          message: 'Spirit Cascade Awakened! The Sanctuary Gate is open.'
        });
      }
    }
  }

  _handleSequence(lamp, prefix, puzzleId, gateId, successMsg, resetMsg) {
    if (this.state.solvedPuzzles.has(puzzleId)) return;
    const progress = this.seqByPrefix.get(prefix) || 0;
    const expectedTag = `${prefix}${progress + 1}`;
    if (lamp.puzzleTag === expectedTag) {
      const next = progress + 1;
      this.seqByPrefix.set(prefix, next);
      if (next === 3) {
        this.state.solvedPuzzles.add(puzzleId);
        this.world.openGate(gateId);
        this.eventBus.emit('puzzle:solved', { id: puzzleId, message: successMsg });
      } else {
        this.eventBus.emit('ui:toast', `Sequence aligned (${next}/3)!`);
      }
    } else {
      const seqLamps = [`${prefix}1`, `${prefix}2`, `${prefix}3`].flatMap((t) =>
        this.lamps.getLampsByTag(t)
      );
      for (const sl of seqLamps) {
        sl.extinguish();
        this.state.litLampIds.delete(sl.id);
      }
      this.seqByPrefix.set(prefix, 0);
      this.eventBus.emit('ui:toast', resetMsg);
    }
  }

  restoreSavedState(townId) {
    this.seqByPrefix.clear();
    if (townId === 'emberfield') {
      if (this.lamps.getLamp('ef_5')?.lit) {
        for (const w of this.lamps.getLampsByTag('ef_net1_wing')) w.reveal();
      }
      if (this.state.solvedPuzzles.has('ef_net2')) {
        this.seqByPrefix.set('ef_seq_', 3);
        this.world.openGate('gate_ef_north');
      }
    } else if (townId === 'frostvale') {
      if (this.state.solvedPuzzles.has('fv_bridge')) {
        this.world.openGate('gate_fv_bridge');
        for (const p of this.lamps.getLampsByTag('fv_snow_path')) p.reveal();
      }
      if (this.state.solvedPuzzles.has('fv_summit')) {
        this.seqByPrefix.set('fv_seq_', 3);
        this.world.openGate('gate_fv_summit');
      }
    } else if (townId === 'mistwood') {
      if (this.lamps.getLampsByTag('mw_grove_hub').every((l) => l.lit)) {
        for (const h of this.lamps.getLampsByTag('mw_grove_hidden')) h.reveal();
      }
      if (this.lamps.getLampsByTag('mw_cascade_1').every((l) => l.lit)) {
        for (const l of this.lamps.getLampsByTag('mw_cascade_2')) l.reveal();
        this.world.revealSecretPath('mw_spirit_path');
      }
      if (this.state.solvedPuzzles.has('mw_cascade')) {
        this.world.openGate('gate_mw_sanctuary');
      }
    }
  }
}
