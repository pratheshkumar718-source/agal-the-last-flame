import { LEVEL_DEFS } from '../utils/Constants.js';

export class ObjectiveManager {
  constructor(gameState, lampManager) {
    this.state = gameState;
    this.lamps = lampManager;
  }

  getCurrentObjective() {
    const level = LEVEL_DEFS.find((l) => l.id === this.state.currentLevelId) || LEVEL_DEFS[0];
    const counts = this.lamps.getLevelCounts(level.id);

    if (level.id === 1) {
      const netDone = this.state.solvedPuzzles.has('net1');
      if (counts.lit < counts.total) {
        return {
          title: level.name,
          detail: `Light Agal lamps along the street (${counts.lit}/${counts.total})${
            netDone ? '' : ' & solve the Courtyard Network'
          }`
        };
      }
      return {
        title: level.name,
        detail: 'Walk north through the opened gate to enter The Wind\'s Trial'
      };
    }

    if (level.id === 2) {
      if (!this.state.solvedPuzzles.has('net2')) {
        return {
          title: level.name,
          detail: `Hold SPACE in gusts; light Wind-Stones in order (${counts.lit}/${counts.total} lamps)`
        };
      }
      return {
        title: level.name,
        detail: 'Pass north into The Hidden Village'
      };
    }

    if (level.id === 3) {
      if (!this.state.solvedPuzzles.has('net3')) {
        return {
          title: level.name,
          detail: `Awaken the 3-stage ancient lamp network (${counts.lit}/${counts.total} lamps)`
        };
      }
      return {
        title: level.name,
        detail: 'Ascend north toward the Sacred Hill'
      };
    }

    return {
      title: level.name,
      detail: 'Climb the Sacred Hill and ignite the Mahadeepam Beacon'
    };
  }
}
