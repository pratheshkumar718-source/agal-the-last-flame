import { dist2D } from '../utils/Helpers.js';

export class LampManager {
  constructor(lamps, gameState, eventBus) {
    this.lamps = lamps;
    this.state = gameState;
    this.eventBus = eventBus;
    this.lampMap = new Map(lamps.map((l) => [l.id, l]));
  }

  getLamp(id) {
    return this.lampMap.get(id) || null;
  }

  getLampsByLevel(levelId) {
    return this.lamps.filter((l) => l.levelId === levelId);
  }

  getLampsByTag(tag) {
    return this.lamps.filter((l) => l.puzzleTag === tag);
  }

  getNearestUnlitLamp(x, z, maxDist = 2.6) {
    let best = null;
    let bestDist = maxDist;
    for (const lamp of this.lamps) {
      if (!lamp.revealed || lamp.lit) continue;
      const d = dist2D(x, z, lamp.x, lamp.z);
      if (d <= bestDist) {
        bestDist = d;
        best = lamp;
      }
    }
    return best;
  }

  isNearLitLamp(x, z, radius = 3.2) {
    for (const lamp of this.lamps) {
      if (!lamp.lit) continue;
      if (dist2D(x, z, lamp.x, lamp.z) <= radius) return true;
    }
    return false;
  }

  igniteLamp(lampId) {
    const lamp = this.lampMap.get(lampId);
    if (!lamp || lamp.lit) return false;

    const ignited = lamp.ignite();
    if (!ignited) return false;

    this.state.litLampIds.add(lamp.id);
    this.eventBus.emit('lamp:lit', lamp);
    return true;
  }

  restoreLitLamps(ids) {
    for (const id of ids) {
      const lamp = this.lampMap.get(id);
      if (lamp) {
        lamp.ignite();
      }
    }
  }

  getLevelCounts(levelId) {
    const list = this.getLampsByLevel(levelId);
    const lit = list.filter((l) => l.lit).length;
    return { lit, total: list.length };
  }

  getTotalCounts() {
    const lit = this.lamps.filter((l) => l.lit).length;
    return { lit, total: this.lamps.length };
  }
}
