export const RESTORATION_STAGES = [
  {
    stage: 0,
    threshold: 0,
    name: 'Darkness',
    notification: null
  },
  {
    stage: 1,
    threshold: 0.25,
    name: 'First Spark',
    notification: 'THE FIRST LIGHTS RETURN.'
  },
  {
    stage: 2,
    threshold: 0.50,
    name: 'Light Returns',
    notification: 'THE TOWN IS BEGINNING TO SHINE.'
  },
  {
    stage: 3,
    threshold: 0.75,
    name: 'Hope Restored',
    notification: 'THE LIGHT IS SPREADING.'
  },
  {
    stage: 4,
    threshold: 1.0,
    name: 'The Beacon Awakens',
    notification: 'THE TOWN SHINES AGAIN.'
  }
];

/**
 * Reusable progression tracker for dynamic 4-stage world restoration AND Wind Monster weakening.
 * Monster strength scales from 100% down to 15% as lamps are restored, and drops to 0% ONLY when
 * the player personally ignites the Great Sacred Agal.
 */
export class TownRestorationManager {
  constructor(gameState, eventBus) {
    this.state = gameState;
    this.eventBus = eventBus;
  }

  evaluate({ townDef, litLamps, totalLamps, hiddenLampsLit, solvedPuzzles, beaconLit, silent = false }) {
    const reqLamps = Math.max(1, totalLamps || townDef.totalLamps);
    const reqPuzzles = Math.max(1, townDef.totalPuzzles || 1);

    const lampRatio = Math.min(1, litLamps / reqLamps);
    const puzzleRatio = Math.min(1, solvedPuzzles / reqPuzzles);
    const rawPercent = beaconLit
      ? 100
      : Math.min(95, Math.round((lampRatio * 0.75 + puzzleRatio * 0.20) * 100));

    // Wind Monster strength: 100% -> 15% across lamps, only reaches 0% upon final Sacred Agal ignition!
    const monsterStrength = beaconLit ? 0 : Math.max(15, Math.round(100 - lampRatio * 85));
    const finalAgalReady = litLamps >= reqLamps && solvedPuzzles >= reqPuzzles;

    let stageDef = RESTORATION_STAGES[0];
    if (beaconLit) {
      stageDef = RESTORATION_STAGES[4];
    } else if (lampRatio >= RESTORATION_STAGES[3].threshold) {
      stageDef = RESTORATION_STAGES[3];
    } else if (lampRatio >= RESTORATION_STAGES[2].threshold) {
      stageDef = RESTORATION_STAGES[2];
    } else if (lampRatio >= RESTORATION_STAGES[1].threshold) {
      stageDef = RESTORATION_STAGES[1];
    }

    const prog = this.state.townProgress[townDef.id];
    const prevStage = prog ? prog.restorationStageReached || 0 : 0;

    if (prog && stageDef.stage > prevStage) {
      prog.restorationStageReached = stageDef.stage;
      if (!silent && stageDef.notification) {
        this.eventBus.emit('restoration:stage', {
          townId: townDef.id,
          stage: stageDef.stage,
          stageName: stageDef.name,
          notification: stageDef.notification,
          percent: rawPercent
        });
      }
    }

    return {
      townId: townDef.id,
      totalRequiredLamps: reqLamps,
      litLamps,
      hiddenLampsLit,
      solvedPuzzles,
      stage: stageDef.stage,
      stageName: stageDef.name,
      percent: rawPercent,
      monsterStrength,
      finalAgalReady,
      beaconLit: Boolean(beaconLit)
    };
  }
}
