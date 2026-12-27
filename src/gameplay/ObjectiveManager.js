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
      if (!this.state.solvedPuzzles.has('ef_net2') || counts.lit < counts.total) {
        return {
          title: `${town.name} – ${town.subtitle}`,
          detail: `Light all lamps (${counts.lit}/${counts.total}) & solve networks to weaken the Wind Monster`
        };
      }
      return {
        title: 'THE FINAL LIGHT',
        detail: `All lamps shared their light — ignite the ${town.beaconName}!`
      };
    }

    if (town.id === 'frostvale') {
      if (!this.state.solvedPuzzles.has('fv_bridge')) {
        return {
          title: `${town.name} – ${town.subtitle}`,
          detail: `Thaw the frozen bridge crystals (${counts.lit}/${counts.total} lamps)`
        };
      }
      if (!this.state.solvedPuzzles.has('fv_summit') || counts.lit < counts.total) {
        return {
          title: `${town.name} – ${town.subtitle}`,
          detail: `Light all lamps & Alpine Stars (${counts.lit}/${counts.total}) to weaken the Wind Monster`
        };
      }
      return {
        title: 'THE FINAL LIGHT',
        detail: `Only the final Agal remains — kindle the ${town.beaconName}!`
      };
    }

    // Mistwood
    if (!this.state.solvedPuzzles.has('mw_cascade') || counts.lit < counts.total) {
      return {
        title: `${town.name} – ${town.subtitle}`,
        detail: `Light all lamps & Spirit Cascade (${counts.lit}/${counts.total}) to weaken the Wind Monster`
      };
    }
    return {
      title: 'THE FINAL LIGHT',
      detail: `All lamps shared their light — awaken the ${town.beaconName}!`
    };
  }
}
