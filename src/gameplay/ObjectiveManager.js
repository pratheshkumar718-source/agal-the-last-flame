import { getTownDef } from '../world/WorldDefs.js';

export class ObjectiveManager {
  constructor(gameState, lampManager) {
    this.state = gameState;
    this.lamps = lampManager;
  }

  getCurrentObjective() {
    const town = getTownDef(this.state.currentTownId);
    const counts = this.lamps.getTotalCounts();

    if (town.id === 'emberfield') {
      if (!this.state.solvedPuzzles.has('ef_net2')) {
        return {
          title: `${town.name} – ${town.subtitle}`,
          detail: `Light lamps (${counts.lit}/${counts.total}) & solve courtyard + northern sequence`
        };
      }
      return {
        title: `${town.name} – ${town.subtitle}`,
        detail: `Ascend north and ignite the ${town.beaconName}`
      };
    }

    if (town.id === 'frostvale') {
      if (!this.state.solvedPuzzles.has('fv_bridge')) {
        return {
          title: `${town.name} – ${town.subtitle}`,
          detail: `Thaw the frozen bridge crystals (${counts.lit}/${counts.total} lamps)`
        };
      }
      if (!this.state.solvedPuzzles.has('fv_summit')) {
        return {
          title: `${town.name} – ${town.subtitle}`,
          detail: `Light Alpine Stars in order (Blue → Gold → Emerald) (${counts.lit}/${counts.total})`
        };
      }
      return {
        title: `${town.name} – ${town.subtitle}`,
        detail: `Climb the snowy ridge to kindle the ${town.beaconName}`
      };
    }

    // Mistwood
    if (!this.state.solvedPuzzles.has('mw_cascade')) {
      return {
        title: `${town.name} – ${town.subtitle}`,
        detail: `Part the forest fog & awaken Spirit Cascade (${counts.lit}/${counts.total} lamps)`
      };
    }
    return {
      title: `${town.name} – ${town.subtitle}`,
      detail: `Walk north to awaken the ${town.beaconName}`
    };
  }
}
