import { FLAME_CONFIG } from '../utils/Constants.js';

export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.mode = 'menu'; // 'menu' | 'intro' | 'playing' | 'paused' | 'extinguished' | 'victory'
    this.currentLevelId = 1;
    this.unlockedLevelId = 1;
    this.completedLevels = [];
    this.litLampIds = new Set();
    this.solvedPuzzles = new Set();
    this.collectedRelics = new Set();
    this.discoveredAreas = new Set([1]);
    this.flameStability = FLAME_CONFIG.MAX_STABILITY;
    this.elapsedSeconds = 0;
    this.score = 0;
    this.isProtecting = false;
    this.isSheltered = false;
    this.checkpoint = { levelId: 1, x: 0, z: 36 };
  }

  toSaveData() {
    return {
      version: 1,
      currentLevelId: this.currentLevelId,
      unlockedLevelId: this.unlockedLevelId,
      completedLevels: [...this.completedLevels],
      litLampIds: [...this.litLampIds],
      solvedPuzzles: [...this.solvedPuzzles],
      collectedRelics: [...this.collectedRelics],
      discoveredAreas: [...this.discoveredAreas],
      flameStability: Math.max(35, Math.round(this.flameStability)),
      elapsedSeconds: Math.round(this.elapsedSeconds),
      score: this.score,
      checkpoint: { ...this.checkpoint },
      savedAt: Date.now()
    };
  }

  fromSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    this.reset();
    const validLevel = Number.isInteger(data.currentLevelId) && data.currentLevelId >= 1 && data.currentLevelId <= 4;
    this.currentLevelId = validLevel ? data.currentLevelId : 1;
    this.unlockedLevelId = Number.isInteger(data.unlockedLevelId)
      ? Math.max(this.currentLevelId, Math.min(4, data.unlockedLevelId))
      : this.currentLevelId;
    if (Array.isArray(data.completedLevels)) {
      this.completedLevels = data.completedLevels.filter((n) => Number.isInteger(n));
    }
    if (Array.isArray(data.litLampIds)) {
      this.litLampIds = new Set(data.litLampIds.filter((s) => typeof s === 'string'));
    }
    if (Array.isArray(data.solvedPuzzles)) {
      this.solvedPuzzles = new Set(data.solvedPuzzles.filter((s) => typeof s === 'string'));
    }
    if (Array.isArray(data.collectedRelics)) {
      this.collectedRelics = new Set(data.collectedRelics.filter((s) => typeof s === 'string'));
    }
    if (Array.isArray(data.discoveredAreas)) {
      this.discoveredAreas = new Set(data.discoveredAreas.filter((n) => Number.isInteger(n)));
    }
    this.discoveredAreas.add(this.currentLevelId);
    if (typeof data.flameStability === 'number' && Number.isFinite(data.flameStability)) {
      this.flameStability = Math.max(25, Math.min(100, data.flameStability));
    }
    if (typeof data.elapsedSeconds === 'number' && data.elapsedSeconds >= 0) {
      this.elapsedSeconds = data.elapsedSeconds;
    }
    if (typeof data.score === 'number' && data.score >= 0) {
      this.score = data.score;
    }
    if (data.checkpoint && typeof data.checkpoint.x === 'number' && typeof data.checkpoint.z === 'number') {
      this.checkpoint = {
        levelId: Number.isInteger(data.checkpoint.levelId) ? data.checkpoint.levelId : this.currentLevelId,
        x: data.checkpoint.x,
        z: data.checkpoint.z
      };
    }
    return true;
  }
}
