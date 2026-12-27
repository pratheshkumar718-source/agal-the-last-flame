import { getTownDef } from '../world/WorldDefs.js';

export class LevelManager {
  constructor(gameState, lampManager, worldBuilder, houseBuilder, lightingSystem, windSystem, economy, eventBus) {
    this.state = gameState;
    this.lamps = lampManager;
    this.world = worldBuilder;
    this.houses = houseBuilder;
    this.lighting = lightingSystem;
    this.wind = windSystem;
    this.economy = economy;
    this.eventBus = eventBus;
  }

  getCurrentTownDef() {
    return getTownDef(this.state.currentTownId);
  }

  getActiveBounds() {
    return this.getCurrentTownDef().bounds;
  }

  evaluateProgress() {
    const town = this.getCurrentTownDef();
    const totals = this.lamps.getTotalCounts();
    const ratio = totals.total ? totals.lit / totals.total : 0;

    // Award mid-town mission milestone once >= 50% of town lamps are illuminated
    if (totals.lit >= Math.ceil(totals.total * 0.5) && !this.state.completedMissions.has('halfway')) {
      this.state.completedMissions.add('halfway');
      this.economy?.awardMissionComplete(town.id, 'halfway');
      this.eventBus.emit('ui:toast', `${town.name} Milestone Complete! +100 Light Coins`);
    }

    // Checkpoint update once northern gate opens
    if (
      (town.id === 'emberfield' && this.state.solvedPuzzles.has('ef_net2')) ||
      (town.id === 'frostvale' && this.state.solvedPuzzles.has('fv_summit')) ||
      (town.id === 'mistwood' && this.state.solvedPuzzles.has('mw_cascade'))
    ) {
      this.state.checkpoint = { x: 0, z: -46 };
    }

    this.houses.setTownWarmth(ratio);
    this.lighting.setProgress(ratio, this.state.mode === 'victory');
  }
}
