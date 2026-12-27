/**
 * Manages the 3 interconnected lamp-network puzzles:
 * - Network 1 (Level 1): Lighting the Courtyard Hub lamp reveals the twin wing lamps; lighting both completes Network 1.
 * - Network 2 (Level 2): Sequence puzzle — ignite Sun (Gold) -> Breeze (Cyan) -> Leaf (Emerald) in order to clear the storm barrier.
 * - Network 3 (Level 3): Three-stage progressive lamp cascade (Outer Shrines -> Inner Grove -> Bridge Keepers) revealing the Sacred Hill path.
 */
export class PuzzleManager {
  constructor(lampManager, villageBuilder, gameState, eventBus) {
    this.lamps = lampManager;
    this.village = villageBuilder;
    this.state = gameState;
    this.eventBus = eventBus;

    this.net2Progress = 0; // 0, 1, 2, 3
  }

  onLampLit(lamp) {
    const tag = lamp.puzzleTag;
    if (!tag) return;

    // --- NETWORK 1 (Level 1) ---
    if (tag === 'net1_hub') {
      const wings = this.lamps.getLampsByTag('net1_wing');
      for (const w of wings) w.reveal();
      this.eventBus.emit('ui:toast', 'Two hidden courtyard lamps shimmer into view!');
    } else if (tag === 'net1_wing') {
      const wings = this.lamps.getLampsByTag('net1_wing');
      if (wings.every((w) => w.lit) && !this.state.solvedPuzzles.has('net1')) {
        this.state.solvedPuzzles.add('net1');
        this.eventBus.emit('puzzle:solved', {
          id: 'net1',
          message: 'Courtyard Network Restored! Light fills the Forgotten Street.'
        });
      }
    }

    // --- NETWORK 2 (Level 2 Sequence: net2_step1 -> net2_step2 -> net2_step3) ---
    if (tag.startsWith('net2_step')) {
      this._handleNet2Step(lamp);
    }

    // --- NETWORK 3 (Level 3 3-Stage Cascade) ---
    if (tag === 'net3_s1') {
      const s1 = this.lamps.getLampsByTag('net3_s1');
      if (s1.every((l) => l.lit)) {
        for (const l of this.lamps.getLampsByTag('net3_s2')) l.reveal();
        this.eventBus.emit('ui:toast', 'Stage 1 aligned! The Inner Grove lamps awaken.');
      }
    } else if (tag === 'net3_s2') {
      const s2 = this.lamps.getLampsByTag('net3_s2');
      if (s2.every((l) => l.lit)) {
        for (const l of this.lamps.getLampsByTag('net3_s3')) l.reveal();
        this.village.revealSecretPath('net3_path');
        this.eventBus.emit('ui:toast', 'Stage 2 aligned! Golden stepping stones reveal the hidden path.');
      }
    } else if (tag === 'net3_s3') {
      const s3 = this.lamps.getLampsByTag('net3_s3');
      if (s3.every((l) => l.lit) && !this.state.solvedPuzzles.has('net3')) {
        this.state.solvedPuzzles.add('net3');
        this.village.openGate('gate_l3_final');
        this.eventBus.emit('puzzle:solved', {
          id: 'net3',
          message: 'Ancient Network Awakened! The way to the Sacred Hill is open!'
        });
      }
    }
  }

  _handleNet2Step(lamp) {
    if (this.state.solvedPuzzles.has('net2')) return;
    const expectedTag = `net2_step${this.net2Progress + 1}`;

    if (lamp.puzzleTag === expectedTag) {
      this.net2Progress++;
      if (this.net2Progress === 3) {
        this.state.solvedPuzzles.add('net2');
        this.village.openGate('gate_l2_l3');
        this.eventBus.emit('puzzle:solved', {
          id: 'net2',
          message: 'Wind-Stone Sequence Solved! The Northern Storm Barrier dissolves.'
        });
      } else {
        this.eventBus.emit('ui:toast', `Wind-Stone aligned (${this.net2Progress}/3)!`);
      }
    } else {
      // Wrong order: gently reset sequence lamps so the player can solve it cleanly
      const seqLamps = ['net2_step1', 'net2_step2', 'net2_step3'].flatMap((t) =>
        this.lamps.getLampsByTag(t)
      );
      for (const sl of seqLamps) {
        sl.extinguish();
        this.state.litLampIds.delete(sl.id);
      }
      this.net2Progress = 0;
      this.eventBus.emit(
        'ui:toast',
        'Out of order! Light Sun (Gold, East) -> Breeze (Cyan, West) -> Leaf (Emerald, North).'
      );
    }
  }

  restoreSavedState() {
    if (this.lamps.getLamp('l1_5')?.lit) {
      for (const w of this.lamps.getLampsByTag('net1_wing')) w.reveal();
    }
    if (this.state.solvedPuzzles.has('net2')) {
      this.net2Progress = 3;
      this.village.openGate('gate_l2_l3');
    }
    if (this.lamps.getLampsByTag('net3_s1').every((l) => l.lit)) {
      for (const l of this.lamps.getLampsByTag('net3_s2')) l.reveal();
    }
    if (this.lamps.getLampsByTag('net3_s2').every((l) => l.lit)) {
      for (const l of this.lamps.getLampsByTag('net3_s3')) l.reveal();
      this.village.revealSecretPath('net3_path');
    }
    if (this.state.solvedPuzzles.has('net3')) {
      this.village.openGate('gate_l3_final');
    }
  }
}
