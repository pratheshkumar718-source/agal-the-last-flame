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
  vibration: true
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
  SHELTER_REGEN_RATE: 4.5, // gentle warmth recovery inside shelter/near lit lamp
  LIT_LAMP_WARMTH_RATE: 2.2,
  LIGHT_WIND_DRAIN: 2.4,
  STRONG_WIND_DRAIN: 6.2,
  HEAVY_STORM_DRAIN: 11.5,
  LAMP_IGNITION_BOOST: 12
};

export const LEVEL_DEFS = [
  {
    id: 1,
    key: 'level1',
    name: 'Level 1: The Forgotten Street',
    subtitle: 'Reclaim the first lights of the village',
    requiredLamps: 10,
    windBaseIntensity: 0.18,
    spawn: { x: 0, z: 36 },
    bounds: { minX: -28, maxX: 28, minZ: -8, maxZ: 44 }
  },
  {
    id: 2,
    key: 'level2',
    name: "Level 2: The Wind's Trial",
    subtitle: 'Shield the flame across the gusting courtyard',
    requiredLamps: 8,
    windBaseIntensity: 0.62,
    spawn: { x: 0, z: -12 },
    bounds: { minX: -34, maxX: 34, minZ: -58, maxZ: -4 }
  },
  {
    id: 3,
    key: 'level3',
    name: 'Level 3: The Hidden Village',
    subtitle: 'Awaken the ancient lamp network',
    requiredLamps: 8,
    windBaseIntensity: 0.45,
    spawn: { x: 0, z: -64 },
    bounds: { minX: -36, maxX: 36, minZ: -116, maxZ: -56 }
  },
  {
    id: 4,
    key: 'final',
    name: 'Final Sequence: The Sacred Hill',
    subtitle: 'Ignite the Mahadeepam at the summit',
    requiredLamps: 4,
    windBaseIntensity: 0.85,
    spawn: { x: 0, z: -122 },
    bounds: { minX: -26, maxX: 26, minZ: -172, maxZ: -114 }
  }
];
