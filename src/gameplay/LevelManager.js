import { getTownDef } from '../world/WorldDefs.js';
import { TownRestorationManager } from './TownRestorationManager.js';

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
    this.restoration = new TownRestorationManager(gameState, eventBus);
    this.lastStatus = {
      stage: 0,
      stageName: 'Darkness',
      percent: 0,
      monsterStrength: 100,
      finalAgalReady: false
    };
  }

  getCurrentTownDef() {
    return getTownDef(this.state.currentTownId);
  }

  getActiveBounds() {
    return this.getCurrentTownDef().bounds;
  }

  evaluateProgress(silent = false) {
    const town = this.getCurrentTownDef();
    const totals = this.lamps.getTotalCounts();
    const hiddenLit = this.lamps.lamps.filter((l) => l.hiddenUntilReveal && l.lit).length;
    const ratio = totals.total ? totals.lit / totals.total : 0;

    // Award mid-town mission milestone once >= 50% of town lamps are illuminated
    if (totals.lit >= Math.ceil(totals.total * 0.5) && !this.state.completedMissions.has('halfway')) {
      this.state.completedMissions.add('halfway');
      this.economy?.awardMissionComplete(town.id, 'halfway');
    }

    // Checkpoint update once northern gate opens
    if (
      (town.id === 'emberfield' && this.state.solvedPuzzles.has('ef_net2')) ||
      (town.id === 'frostvale' && this.state.solvedPuzzles.has('fv_summit')) ||
      (town.id === 'mistwood' && this.state.solvedPuzzles.has('mw_cascade'))
    ) {
      this.state.checkpoint = { x: 0, z: -46 };
    }

    const status = this.restoration.evaluate({
      townDef: town,
      litLamps: totals.lit,
      totalLamps: totals.total,
      hiddenLampsLit: hiddenLit,
      solvedPuzzles: this.state.solvedPuzzles.size,
      beaconLit: Boolean(this.world.grandBeacon?.lit),
      silent
    });
    this.lastStatus = status;

    this.world.applyRestorationStage(status.stage);
    this.houses.setTownWarmth(ratio, status.stage);
    this.lighting.setProgress(status.percent / 100, this.state.mode === 'victory');
    // Monster storm weakens gradually with lamps, yet stays active (min ~0.22) until Final Agal!
    const stormScale = status.beaconLit ? 0.1 : Math.max(0.28, status.monsterStrength / 100);
    this.wind.setBaseIntensity(town.windBaseIntensity * stormScale + (status.beaconLit ? 0 : 0.08));
    return status;
  }
}
