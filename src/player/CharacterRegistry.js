export const CHARACTER_DEFS = [
  {
    id: 'arivan',
    name: 'Arivan',
    role: 'The Flame Keeper',
    cost: 0,
    modelUrl: './assets/models/arivan.glb',
    palette: ['#1d2b6b', '#f4eee0', '#ffb338'],
    accentHex: '#ffb338',
    description:
      'A brave and compassionate young flame keeper who carried the village’s final surviving spark through the storm.',
    traits: ['Classic Brass Lantern', 'Deep Indigo Shoulder Cloth', 'Balanced Explorer']
  },
  {
    id: 'ilaveni',
    name: 'Ilaveni',
    role: 'The Light Seeker',
    cost: 500,
    modelUrl: './assets/models/ilaveni.glb',
    palette: ['#1c7d82', '#3bc2ba', '#e5b94c'],
    accentHex: '#3bc2ba',
    description:
      'A quick-thinking explorer with a keen eye for concealed pathways, ancient markings, and forgotten oil lamps.',
    traits: ['Ornate Domed Lantern', 'Turquoise Layered Drape', 'Explorer Satchel']
  },
  {
    id: 'kavin',
    name: 'Kavin',
    role: 'The Guardian',
    cost: 1000,
    modelUrl: './assets/models/kavin.glb',
    palette: ['#225a3c', '#6b4b32', '#e6dbc5'],
    accentHex: '#5ee08e',
    description:
      'A dependable protector who braves fierce mountain gusts and guides travelers safely from shelter to shelter.',
    traits: ['Reinforced Guardian Lantern', 'Forest-Green Shoulder Cloth', 'Leather Belt & Wraps']
  },
  {
    id: 'maravan',
    name: 'Maravan',
    role: 'The Lamp Master',
    cost: 1500,
    modelUrl: './assets/models/maravan.glb',
    palette: ['#6f1f30', '#e8decb', '#c28a38'],
    accentHex: '#e67e6e',
    description:
      'A wise elder artisan who spent decades crafting heirloom brass lanterns and teaching the secrets of connected light.',
    traits: ['Tiered Masterwork Lantern', 'Burgundy Artisan Shawl', 'Lamp-Maker Tool Pouch']
  }
];

export const COSMETIC_DEFS = [
  {
    id: 'classic',
    name: 'Classic Amber Flame',
    cost: 0,
    flameHex: 0xff9c1c,
    lightHex: 0xffa938,
    brassHex: null,
    description: 'Traditional warm golden-amber flame and heirloom brass finish.'
  },
  {
    id: 'frost_silver',
    name: 'Frostlight Aura',
    cost: 150,
    flameHex: 0x9ce3ff,
    lightHex: 0x8fd6ff,
    brassHex: 0xb7c6db,
    description: 'A serene glacial-blue shimmer inspired by Frostvale’s ice crystals.'
  },
  {
    id: 'emerald_jade',
    name: 'Mistwood Jade Glow',
    cost: 250,
    flameHex: 0x6ef2bd,
    lightHex: 0x63e8b5,
    brassHex: 0xd4b65d,
    description: 'A luminous forest-emerald tint echoing Mistwood’s ancient spirits.'
  }
];

export function getCharacterDef(id) {
  return CHARACTER_DEFS.find((c) => c.id === id) || CHARACTER_DEFS[0];
}

export function getCosmeticDef(id) {
  return COSMETIC_DEFS.find((c) => c.id === id) || COSMETIC_DEFS[0];
}
