export const PLAYABLE_TOWNS = [
  {
    id: 'emberfield',
    order: 1,
    name: 'Emberfield',
    subtitle: 'The Forgotten Flame',
    climate: 'Warm Tropical Dusk',
    weatherType: 'wind',
    description:
      'A warm coastal village of tiled-roof homes, palm groves, and quiet stone courtyards shrouded in sudden storm gusts.',
    objectivesSummary: [
      'Illuminate 14 street and courtyard oil lamps',
      'Discover 2 hidden courtyard lamps and solve 2 lamp networks',
      'Ignite the Emberfield Grand Beacon'
    ],
    beaconName: 'Emberfield Grand Beacon',
    relicName: 'Golden Ember',
    totalLamps: 14,
    totalPuzzles: 2,
    mapPos: { x: 0.24, y: 0.70 },
    accentColor: '#ffb338',
    skyDark: 0x0b0f24,
    skyWarm: 0x2a1b2b,
    hemiDark: 0x4c5d9a,
    hemiWarm: 0xffc170,
    fogDensityDark: 0.0115,
    fogDensityWarm: 0.0085,
    spawn: { x: 0, z: 34 },
    bounds: { minX: -32, maxX: 32, minZ: -80, maxZ: 42 },
    windBaseIntensity: 0.24,
    coldDrainMultiplier: 1.0
  },
  {
    id: 'frostvale',
    order: 2,
    name: 'Frostvale',
    subtitle: 'The Frozen Lights',
    climate: 'Snowy Alpine Valley',
    weatherType: 'snow',
    description:
      'A snow-blanketed mountain town of pine ridges, icy bridges, and a frozen lake swept by bitter alpine gales.',
    objectivesSummary: [
      'Light 12 frostbound lanterns along snowy paths and bridges',
      'Solve the Ice-Crystal Beacon puzzle to melt the frozen gate',
      'Kindle the Frostvale Spire Beacon'
    ],
    beaconName: 'Frostvale Spire Beacon',
    relicName: 'Frost Shard',
    totalLamps: 12,
    totalPuzzles: 2,
    mapPos: { x: 0.50, y: 0.34 },
    accentColor: '#7cd4ff',
    skyDark: 0x0c172e,
    skyWarm: 0x1a2845,
    hemiDark: 0x6ea6e6,
    hemiWarm: 0xffe0a8,
    fogDensityDark: 0.013,
    fogDensityWarm: 0.0095,
    spawn: { x: 0, z: 34 },
    bounds: { minX: -34, maxX: 34, minZ: -84, maxZ: 42 },
    windBaseIntensity: 0.52,
    coldDrainMultiplier: 1.35
  },
  {
    id: 'mistwood',
    order: 3,
    name: 'Mistwood',
    subtitle: 'The Hidden Glow',
    climate: 'Misty Forest Sanctuary',
    weatherType: 'rain',
    description:
      'An ancient forest settlement of mossy stone shrines, wooden stream bridges, waterfalls, and deep emerald mist.',
    objectivesSummary: [
      'Part the forest fog by lighting 12 ancient lanterns',
      'Complete the 3-stage Spirit Grove Cascade to uncover hidden paths',
      'Awaken the Mistwood Sanctuary Beacon'
    ],
    beaconName: 'Mistwood Sanctuary Beacon',
    relicName: 'Forest Wisp',
    totalLamps: 12,
    totalPuzzles: 2,
    mapPos: { x: 0.74, y: 0.58 },
    accentColor: '#5de2b8',
    skyDark: 0x071a1a,
    skyWarm: 0x142c28,
    hemiDark: 0x3b7870,
    hemiWarm: 0xffd28a,
    fogDensityDark: 0.0165,
    fogDensityWarm: 0.010,
    spawn: { x: 0, z: 34 },
    bounds: { minX: -34, maxX: 34, minZ: -86, maxZ: 42 },
    windBaseIntensity: 0.42,
    coldDrainMultiplier: 1.15
  }
];

export const LOCKED_TOWNS = [
  {
    id: 'sunscar',
    name: 'Sunscar',
    subtitle: 'Desert of Embers',
    climate: 'Scorching Canyon Dunes',
    description:
      'Sunken sandstone temples and wind-carved dunes where ancient sun braziers wait beneath shifting desert storms.',
    mapPos: { x: 0.16, y: 0.36 },
    accentColor: '#f58b42',
    statusLabel: 'IN DEVELOPMENT'
  },
  {
    id: 'tidehaven',
    name: 'Tidehaven',
    subtitle: 'Shores of Light',
    climate: 'Bioluminescent Harbor',
    description:
      'A cliffside fishing harbor linked by lantern piers and sea caves that awaken when the lighthouse shines.',
    mapPos: { x: 0.42, y: 0.80 },
    accentColor: '#50b8e7',
    statusLabel: 'IN DEVELOPMENT'
  },
  {
    id: 'skyreach',
    name: 'Skyreach',
    subtitle: 'The Cloud Kingdom',
    climate: 'High-Altitude Floating Terraces',
    description:
      'Wind-swept stone arches suspended above the clouds where sky lanterns guide travelers between peaks.',
    mapPos: { x: 0.70, y: 0.20 },
    accentColor: '#c3a6ff',
    statusLabel: 'IN DEVELOPMENT'
  },
  {
    id: 'ashencrest',
    name: 'Ashencrest',
    subtitle: 'The Volcanic Frontier',
    climate: 'Obsidian Ridge & Caldera',
    description:
      'A dramatic basalt ridge lit by glowing fissures where the oldest forge-keepers guarded the primeval flame.',
    mapPos: { x: 0.86, y: 0.80 },
    accentColor: '#ff5d47',
    statusLabel: 'IN DEVELOPMENT'
  }
];

export function getTownDef(townId) {
  return PLAYABLE_TOWNS.find((t) => t.id === townId) || PLAYABLE_TOWNS[0];
}
