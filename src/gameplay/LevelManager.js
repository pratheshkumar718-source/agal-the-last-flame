import { LEVEL_DEFS } from '../utils/Constants.js';

export class LevelManager {
  constructor(gameState, lampManager, villageBuilder, houseBuilder, lightingSystem, windSystem, eventBus) {
    this.state = gameState;
    this.lamps = lampManager;
    this.village = villageBuilder;
    this.houses = houseBuilder;
    this.lighting = lightingSystem;
    this.wind = windSystem;
    this.eventBus = eventBus;
  }

  getCurrentLevelDef() {
    return LEVEL_DEFS.find((l) => l.id === this.state.currentLevelId) || LEVEL_DEFS[0];
  }

  getActiveBounds() {
    // Allow seamless walking through unlocked zones up to highest unlocked level
    const maxUnlocked = this.state.unlockedLevelId;
    const minZ = LEVEL_DEFS.find((l) => l.id === maxUnlocked)?.bounds.minZ ?? -8;
    return {
      minX: -36,
      maxX: 36,
      minZ,
      maxZ: 44
    };
  }

  evaluateProgress(playerZ) {
    // Level 1 completion check: all 10 Level 1 lamps lit & net1 solved
    const l1 = this.lamps.getLamp('l1_10');
    const l1Counts = this.lamps.getLevelCounts(1);
    if (l1Counts.lit >= l1Counts.total && !this.state.completedLevels.includes(1)) {
      this.state.completedLevels.push(1);
      this.state.unlockedLevelId = Math.max(this.state.unlockedLevelId, 2);
      this.village.openGate('gate_l1_l2');
      this.eventBus.emit('level:completed', {
        levelId: 1,
        message: 'Level 1 Complete! The Forgotten Street glows brightly. Proceed north!'
      });
    } else if (l1 && l1Counts.lit >= 10) {
      this.village.openGate('gate_l1_l2');
    }

    // Level 2 completion check: puzzle solved & >=6 lamps lit
    const l2Counts = this.lamps.getLevelCounts(2);
    if (
      this.state.solvedPuzzles.has('net2') &&
      l2Counts.lit >= 6 &&
      !this.state.completedLevels.includes(2)
    ) {
      this.state.completedLevels.push(2);
      this.state.unlockedLevelId = Math.max(this.state.unlockedLevelId, 3);
      this.village.openGate('gate_l2_l3');
      this.eventBus.emit('level:completed', {
        levelId: 2,
        message: 'Level 2 Complete! The courtyard is restored. Enter The Hidden Village!'
      });
    }

    // Level 3 completion check: net3 solved
    if (this.state.solvedPuzzles.has('net3') && !this.state.completedLevels.includes(3)) {
      this.state.completedLevels.push(3);
      this.state.unlockedLevelId = Math.max(this.state.unlockedLevelId, 4);
      this.village.openGate('gate_l3_final');
      this.eventBus.emit('level:completed', {
        levelId: 3,
        message: 'Level 3 Complete! Ascend the Sacred Hill to ignite the Mahadeepam!'
      });
    }

    // Update active zone based on player Z
    let zoneId = 1;
    if (playerZ < -115) zoneId = 4;
    else if (playerZ < -56) zoneId = 3;
    else if (playerZ < -7) zoneId = 2;

    if (zoneId !== this.state.currentLevelId) {
      this.state.currentLevelId = zoneId;
      this.state.discoveredAreas.add(zoneId);
      const def = this.getCurrentLevelDef();
      this.wind.setBaseIntensity(def.windBaseIntensity);
      this.state.checkpoint = { levelId: zoneId, x: def.spawn.x, z: def.spawn.z };
      this.eventBus.emit('level:entered', def);
    }

    // Progressive illumination across houses and global atmosphere
    for (const id of [1, 2, 3]) {
      const c = this.lamps.getLevelCounts(id);
      this.houses.setLevelWarmth(id, c.total ? c.lit / c.total : 0);
    }
    const totals = this.lamps.getTotalCounts();
    const overallRatio = totals.total ? totals.lit / totals.total : 0;
    this.lighting.setProgress(overallRatio, this.state.mode === 'victory');
  }
}
