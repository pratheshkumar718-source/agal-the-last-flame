export const GAME_TITLE = 'AGAL – THE LAST FLAME';
export const GAME_TAGLINE = 'One flame. A thousand lights. One promise.';

export const STORAGE_KEYS = {
  SAVE: 'agal_last_flame_save_v1',
  SETTINGS: 'agal_last_flame_settings_v1'
};

export const DEFAULT_SETTINGS = {
  masterVolume: 0.75,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  quality: null, // auto-detected on first launch ('low' | 'medium' | 'high')
  cameraSensitivity: 1.0,
  muted: false,
  vibration: true,
  highContrastHUD: false
};

export const ANIM_STATES = {
  IDLE: 'IDLE',
  WALK: 'WALK',
  RUN: 'RUN',
  PROTECT: 'PROTECT',
  LIGHT_LAMP: 'LIGHT_LAMP',
  VICTORY: 'VICTORY'
};

export const FLAME_CONFIG = {
  MAX_STABILITY: 100,
  MIN_STABILITY: 0,
  CRITICAL_THRESHOLD: 25,
  LOW_THRESHOLD: 50,
  PROTECT_DRAIN_MULTIPLIER: 0.18,
  SHELTER_REGEN_RATE: 4.5,
  LIT_LAMP_WARMTH_RATE: 2.2,
  LIGHT_WIND_DRAIN: 2.4,
  STRONG_WIND_DRAIN: 6.2,
  HEAVY_STORM_DRAIN: 11.5,
  LAMP_IGNITION_BOOST: 12
};

export const COIN_REWARDS = {
  LAMP: 10,
  HIDDEN_LAMP: 25,
  PUZZLE: 50,
  MISSION: 100,
  TOWN_COMPLETE: 200,
  HIDDEN_CHALLENGE: 50
};
