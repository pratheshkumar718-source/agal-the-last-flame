import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../utils/Constants.js';
import { detectRecommendedQuality } from '../utils/Helpers.js';

export class SaveManager {
  constructor(storage = typeof window !== 'undefined' ? window.localStorage : null) {
    this.storage = storage;
  }

  _safeRead(key) {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  _safeWrite(key, value) {
    if (!this.storage) return false;
    try {
      this.storage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  hasSave() {
    const data = this._safeRead(STORAGE_KEYS.SAVE);
    return Boolean(
      data &&
        typeof data === 'object' &&
        (typeof data.currentTownId === 'string' || Number.isInteger(data.currentLevelId))
    );
  }

  loadProgress() {
    const data = this._safeRead(STORAGE_KEYS.SAVE);
    if (!data || typeof data !== 'object') return null;
    return data;
  }

  saveProgress(gameState) {
    return this._safeWrite(STORAGE_KEYS.SAVE, gameState.toSaveData());
  }

  clearProgress() {
    if (!this.storage) return;
    try {
      this.storage.removeItem(STORAGE_KEYS.SAVE);
    } catch {
      // ignore storage errors
    }
  }

  loadSettings() {
    const autoQuality = detectRecommendedQuality();
    const data = this._safeRead(STORAGE_KEYS.SETTINGS);
    if (!data || typeof data !== 'object') {
      return { ...DEFAULT_SETTINGS, quality: autoQuality };
    }
    return {
      masterVolume: typeof data.masterVolume === 'number' ? data.masterVolume : DEFAULT_SETTINGS.masterVolume,
      musicVolume: typeof data.musicVolume === 'number' ? data.musicVolume : DEFAULT_SETTINGS.musicVolume,
      sfxVolume: typeof data.sfxVolume === 'number' ? data.sfxVolume : DEFAULT_SETTINGS.sfxVolume,
      quality: ['low', 'medium', 'high'].includes(data.quality) ? data.quality : autoQuality,
      cameraSensitivity:
        typeof data.cameraSensitivity === 'number' ? data.cameraSensitivity : DEFAULT_SETTINGS.cameraSensitivity,
      muted: Boolean(data.muted),
      vibration: typeof data.vibration === 'boolean' ? data.vibration : DEFAULT_SETTINGS.vibration,
      highContrastHUD: Boolean(data.highContrastHUD),
      bestTimeSeconds: typeof data.bestTimeSeconds === 'number' ? data.bestTimeSeconds : null
    };
  }

  saveSettings(settings) {
    return this._safeWrite(STORAGE_KEYS.SETTINGS, settings);
  }

  recordBestTime(seconds) {
    const settings = this.loadSettings();
    if (settings.bestTimeSeconds === null || seconds < settings.bestTimeSeconds) {
      settings.bestTimeSeconds = Math.round(seconds);
      this.saveSettings(settings);
      return true;
    }
    return false;
  }
}
