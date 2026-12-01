export const GW = 512;
export const GH = 320;
export const N = GW * GH;
export const CELL = 10; // km per cell
export const WORLD_W = GW * CELL;
export const WORLD_H = GH * CELL;
export const COAST_GAP = 0.04;

export const B = {
  DEEP: 0, OCEAN: 1, SHALLOW: 2, REEF: 3, LAKE: 4, ICE: 5, SEAICE: 6, TUNDRA: 7, TAIGA: 8, GRASS: 9,
  FOREST: 10, JUNGLE: 11, SAVANNA: 12, DESERT: 13, STEPPE: 14, BADLANDS: 15, SWAMP: 16, MANGROVE: 17,
  HILLS: 18, HIGHLAND: 19, MOUNTAIN: 20, PEAK: 21, CANYON: 22, WASTE: 23, ENCHANTED: 24, PETRIFIED: 25,
  CRYSTAL: 26, VOLCANIC: 27, CALDERA: 28, BASIN: 29, ANCIENT: 30, RIFT: 31,
};

// colour is the cartographic wash used by the map shader
export const BIOMES = [
  { name: 'Deep Ocean', color: '#4f8491' },
  { name: 'Ocean', color: '#64999f' },
  { name: 'Coastal Shallows', color: '#8fbdb4' },
  { name: 'Coral Reef', color: '#9fc9b0' },
  { name: 'Lake', color: '#86b2b4' },
  { name: 'Ice Cap', color: '#eef0ec' },
  { name: 'Sea Ice', color: '#d7e1df' },
  { name: 'Tundra', color: '#b9b7a0' },
  { name: 'Taiga', color: '#76865f' },
  { name: 'Grassland', color: '#b3b574' },
  { name: 'Forest', color: '#7c8d4c' },
  { name: 'Rainforest', color: '#586f35' },
  { name: 'Savanna', color: '#c6b36b' },
  { name: 'Desert', color: '#e2cd96' },
  { name: 'Steppe', color: '#bcae78' },
  { name: 'Badlands', color: '#b98a5c' },
  { name: 'Swamp', color: '#6f7a56' },
  { name: 'Mangrove', color: '#5f7d5a' },
  { name: 'Hills', color: '#a3995f' },
  { name: 'Highland', color: '#9e9270' },
  { name: 'Mountains', color: '#938674' },
  { name: 'High Peaks', color: '#b9b2a8' },
  { name: 'Canyon', color: '#a66f4a' },
  { name: 'Wasteland', color: '#8f8172' },
  { name: 'Enchanted Forest', color: '#4f8f78' },
  { name: 'Petrified Grove', color: '#9a9488' },
  { name: 'Crystal Fields', color: '#a8a6c4' },
  { name: 'Volcanic Waste', color: '#6b5b55' },
  { name: 'Volcanic Caldera', color: '#8a3f2c' },
  { name: 'Fertile Basin', color: '#a6b85e' },
  { name: 'Ancient Forest', color: '#4a6b3a' },
  { name: 'Ley-Line Rift', color: '#8b6f9e' },
];

export const isWaterBiome = (b) => b <= B.LAKE || b === B.SEAICE;
export const isForestBiome = (b) => b === B.FOREST || b === B.TAIGA || b === B.JUNGLE || b === B.ENCHANTED || b === B.ANCIENT || b === B.MANGROVE;

export const idx = (x, y) => y * GW + x;
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH;
export const cellX = (i) => i % GW;
export const cellY = (i) => (i / GW) | 0;
export const cellCenterKm = (i) => [(i % GW + 0.5) * CELL, (((i / GW) | 0) + 0.5) * CELL];
export const kmToCell = (x, y) => {
  const cx = Math.max(0, Math.min(GW - 1, Math.floor(x / CELL)));
  const cy = Math.max(0, Math.min(GH - 1, Math.floor(y / CELL)));
  return cy * GW + cx;
};
export const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
export const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// elevation in metres from normalised land height
export const metres = (h) => (h >= 0 ? Math.round(h * h * 6200 + h * 1800) : Math.round(h * 5200));
