import { FLAME_CONFIG } from '../utils/Constants.js';
import { getTownDef, PLAYABLE_TOWNS } from '../world/WorldDefs.js';

function createEmptyTownProgress() {
  return {
    litLampIds: [],
    solvedPuzzles: [],
    collectedRelics: [],
    completedMissions: [],
    restorationStageReached: 0,
    completed: false,
    bestTimeSeconds: null,
    checkpoint: null
  };
}

export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.mode = 'menu'; // 'menu' | 'world_map' | 'characters' | 'playing' | 'paused' | 'extinguished' | 'victory'
    this.currentTownId = 'emberfield';
    this.completedTowns = new Set();
    this.townProgress = {};
    for (const t of PLAYABLE_TOWNS) {
      this.townProgress[t.id] = createEmptyTownProgress();
    }

    // Active town runtime state
    this.litLampIds = new Set();
    this.solvedPuzzles = new Set();
    this.collectedRelics = new Set();
    this.completedMissions = new Set();
    this.flameStability = FLAME_CONFIG.MAX_STABILITY;
    this.elapsedSeconds = 0;
    this.score = 0;
    this.sessionCoinsEarned = 0;
    this.isProtecting = false;
    this.isSheltered = false;
    this.checkpoint = { x: 0, z: 34 };

    // Persistent profile economy & characters
    this.lightCoins = 0;
    this.awardedRewards = new Set();
    this.unlockedCharacters = new Set(['arivan']);
    this.selectedCharacterId = 'arivan';
    this.unlockedCosmetics = new Set(['classic']);
    this.selectedCosmeticId = 'classic';
    this.introSeen = false;
  }

  syncActiveTownIntoProgress() {
    const p = this.townProgress[this.currentTownId] || createEmptyTownProgress();
    p.litLampIds = [...this.litLampIds];
    p.solvedPuzzles = [...this.solvedPuzzles];
    p.collectedRelics = [...this.collectedRelics];
    p.completedMissions = [...this.completedMissions];
    p.completed = this.completedTowns.has(this.currentTownId);
    p.checkpoint = { ...this.checkpoint };
    this.townProgress[this.currentTownId] = p;
  }

  loadTownProgressIntoRuntime(townId, freshRun = false) {
    this.currentTownId = getTownDef(townId).id;
    const def = getTownDef(this.currentTownId);
    const p = this.townProgress[this.currentTownId] || createEmptyTownProgress();

    if (freshRun) {
      this.litLampIds = new Set();
      this.solvedPuzzles = new Set();
      this.collectedRelics = new Set();
      this.completedMissions = new Set();
      this.checkpoint = { ...def.spawn };
    } else {
      this.litLampIds = new Set(p.litLampIds || []);
      this.solvedPuzzles = new Set(p.solvedPuzzles || []);
      this.collectedRelics = new Set(p.collectedRelics || []);
      this.completedMissions = new Set(p.completedMissions || []);
      this.checkpoint = p.checkpoint ? { ...p.checkpoint } : { ...def.spawn };
    }

    this.flameStability = FLAME_CONFIG.MAX_STABILITY;
    this.elapsedSeconds = 0;
    this.sessionCoinsEarned = 0;
    this.isProtecting = false;
    this.isSheltered = false;
  }

  getTownCompletionPercent(townId) {
    const def = getTownDef(townId);
    const p = this.townProgress[townId];
    if (!p) return 0;
    if (p.completed || this.completedTowns.has(townId)) return 100;
    const lampPct = Math.min(1, (p.litLampIds?.length || 0) / def.totalLamps);
    const puzPct = Math.min(1, (p.solvedPuzzles?.length || 0) / def.totalPuzzles);
    return Math.round((lampPct * 0.7 + puzPct * 0.3) * 95);
  }

  toSaveData() {
    this.syncActiveTownIntoProgress();
    return {
      version: 2,
      currentTownId: this.currentTownId,
      completedTowns: [...this.completedTowns],
      townProgress: this.townProgress,
      lightCoins: this.lightCoins,
      awardedRewards: [...this.awardedRewards],
      unlockedCharacters: [...this.unlockedCharacters],
      selectedCharacterId: this.selectedCharacterId,
      unlockedCosmetics: [...this.unlockedCosmetics],
      selectedCosmeticId: this.selectedCosmeticId,
      introSeen: this.introSeen,
      flameStability: Math.max(35, Math.round(this.flameStability)),
      savedAt: Date.now()
    };
  }

  fromSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    this.reset();

    // Safe migration from v1 single-village save format
    if (!data.version || data.version === 1) {
      const legacyLamps = Array.isArray(data.litLampIds) ? data.litLampIds : [];
      this.townProgress.emberfield.litLampIds = legacyLamps.filter((s) => typeof s === 'string');
      this.townProgress.emberfield.solvedPuzzles = Array.isArray(data.solvedPuzzles) ? data.solvedPuzzles : [];
      this.townProgress.emberfield.collectedRelics = Array.isArray(data.collectedRelics) ? data.collectedRelics : [];
      if (Array.isArray(data.completedLevels) && data.completedLevels.includes(3)) {
        this.completedTowns.add('emberfield');
        this.townProgress.emberfield.completed = true;
      }
      this.lightCoins = legacyLamps.length * 10;
      this.loadTownProgressIntoRuntime('emberfield', false);
      return true;
    }

    if (typeof data.currentTownId === 'string') {
      this.currentTownId = getTownDef(data.currentTownId).id;
    }
    if (Array.isArray(data.completedTowns)) {
      this.completedTowns = new Set(data.completedTowns.filter((s) => typeof s === 'string'));
    }
    if (data.townProgress && typeof data.townProgress === 'object') {
      for (const t of PLAYABLE_TOWNS) {
        const src = data.townProgress[t.id];
        if (src && typeof src === 'object') {
          this.townProgress[t.id] = {
            litLampIds: Array.isArray(src.litLampIds) ? src.litLampIds : [],
            solvedPuzzles: Array.isArray(src.solvedPuzzles) ? src.solvedPuzzles : [],
            collectedRelics: Array.isArray(src.collectedRelics) ? src.collectedRelics : [],
            completedMissions: Array.isArray(src.completedMissions) ? src.completedMissions : [],
            restorationStageReached:
              typeof src.restorationStageReached === 'number' ? src.restorationStageReached : 0,
            completed: Boolean(src.completed),
            bestTimeSeconds: typeof src.bestTimeSeconds === 'number' ? src.bestTimeSeconds : null,
            checkpoint: src.checkpoint && typeof src.checkpoint.x === 'number' ? src.checkpoint : null
          };
        }
      }
    }
    if (typeof data.lightCoins === 'number' && data.lightCoins >= 0) {
      this.lightCoins = Math.floor(data.lightCoins);
    }
    if (Array.isArray(data.awardedRewards)) {
      this.awardedRewards = new Set(data.awardedRewards.filter((s) => typeof s === 'string'));
    }
    if (Array.isArray(data.unlockedCharacters)) {
      this.unlockedCharacters = new Set(['arivan', ...data.unlockedCharacters.filter((s) => typeof s === 'string')]);
    }
    if (typeof data.selectedCharacterId === 'string' && this.unlockedCharacters.has(data.selectedCharacterId)) {
      this.selectedCharacterId = data.selectedCharacterId;
    }
    if (Array.isArray(data.unlockedCosmetics)) {
      this.unlockedCosmetics = new Set(['classic', ...data.unlockedCosmetics.filter((s) => typeof s === 'string')]);
    }
    if (typeof data.selectedCosmeticId === 'string' && this.unlockedCosmetics.has(data.selectedCosmeticId)) {
      this.selectedCosmeticId = data.selectedCosmeticId;
    }
    if (typeof data.introSeen === 'boolean') {
      this.introSeen = data.introSeen;
    }

    this.loadTownProgressIntoRuntime(this.currentTownId, false);
    if (typeof data.flameStability === 'number' && Number.isFinite(data.flameStability)) {
      this.flameStability = Math.max(30, Math.min(100, data.flameStability));
    }
    return true;
  }
}
