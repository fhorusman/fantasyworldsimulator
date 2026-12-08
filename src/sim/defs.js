import { B } from '../gen/constants.js';

const H = (o) => { const a = new Float32Array(32); for (const [k, v] of Object.entries(o)) a[B[k]] = v; return a; };

// life: natural lifespan range. adult: age of majority. growth: yearly birth surplus.
// mob: share of people who can bear arms. q: soldier quality.
export const RACES = {
  human: {
    name: 'Humans', one: 'Human', color: '#b5432f', life: [54, 84], adult: 16, growth: 0.019, mob: 0.045, q: 1.0,
    aggression: 0.52, expansion: 0.9, diplomacy: 0.75, realms: [8, 11], size: [5, 9], reach: 46,
    habitat: H({ GRASS: 1, BASIN: 1, HILLS: 0.5, FOREST: 0.42, SAVANNA: 0.55, STEPPE: 0.4, TAIGA: 0.22, CANYON: 0.15, HIGHLAND: 0.22, JUNGLE: 0.12, DESERT: 0.07, TUNDRA: 0.07 }),
    govs: ['Kingdom', 'Kingdom', 'Kingdom', 'Republic', 'Duchy', 'Theocracy', 'Merchant League', 'Principality', 'Empire'],
    likes: 'plains, river valleys and coasts',
  },
  elf: {
    name: 'Elves', one: 'Elven', color: '#2f8f5b', life: [480, 900], adult: 90, growth: 0.007, mob: 0.045, q: 1.35,
    aggression: 0.12, expansion: 0.22, diplomacy: 0.6, realms: [3, 4], size: [3, 6], reach: 36,
    habitat: H({ ANCIENT: 1, ENCHANTED: 0.9, FOREST: 0.75, TAIGA: 0.3, JUNGLE: 0.2, RIFT: 0.25 }),
    govs: ['Elven Realm', 'Elder Court'],
    likes: 'ancient and enchanted forests',
  },
  dwarf: {
    name: 'Dwarves', one: 'Dwarven', color: '#c9822a', life: [190, 320], adult: 45, growth: 0.0085, mob: 0.065, q: 1.2,
    aggression: 0.38, expansion: 0.42, diplomacy: 0.45, realms: [3, 5], size: [3, 5], reach: 38,
    habitat: H({ MOUNTAIN: 1, CANYON: 0.9, HIGHLAND: 0.72, HILLS: 0.45, CRYSTAL: 0.5, PEAK: 0.35, VOLCANIC: 0.2 }),
    govs: ['Hold-Kingdom', 'Thanedom'],
    likes: 'mineral-rich mountains and deep canyons',
  },
  orc: {
    name: 'Orcs', one: 'Orcish', color: '#5e7a1f', life: [40, 64], adult: 13, growth: 0.0215, mob: 0.095, q: 1.05,
    aggression: 0.88, expansion: 0.68, diplomacy: 0.15, realms: [6, 9], size: [2, 4], reach: 42,
    habitat: H({ BADLANDS: 1, STEPPE: 0.85, HILLS: 0.65, WASTE: 0.5, HIGHLAND: 0.45, SAVANNA: 0.25, DESERT: 0.18, VOLCANIC: 0.25, TUNDRA: 0.18 }),
    govs: ['Clan'],
    likes: 'badlands, steppes and rugged hills',
  },
  fae: {
    name: 'Fae', one: 'Fae', color: '#c05fc0', life: [320, 720], adult: 50, growth: 0.0065, mob: 0.03, q: 1.4,
    aggression: 0.08, expansion: 0.14, diplomacy: 0.25, realms: [2, 3], size: [2, 3], reach: 28,
    habitat: H({ ENCHANTED: 1, RIFT: 0.95, ANCIENT: 0.35, CRYSTAL: 0.3, FOREST: 0.12 }),
    govs: ['Fae Court'],
    likes: 'mystic forests, ley-line rifts and floating isles',
  },
  beastman: {
    name: 'Beastmen', one: 'Beastfolk', color: '#8c4f22', life: [45, 70], adult: 14, growth: 0.019, mob: 0.075, q: 1.04,
    aggression: 0.6, expansion: 0.45, diplomacy: 0.3, realms: [4, 6], size: [2, 4], reach: 34,
    habitat: H({ JUNGLE: 1, SAVANNA: 0.9, TAIGA: 0.75, HIGHLAND: 0.55, ANCIENT: 0.2, STEPPE: 0.2, FOREST: 0.2 }),
    govs: ['Pack-Clan', 'Great Tribe'],
    likes: 'jungles, savannas, taiga and highlands',
  },
  birdman: {
    name: 'Birdmen', one: 'Skyfolk', color: '#2f7fb8', life: [62, 105], adult: 15, growth: 0.012, mob: 0.065, q: 1.18,
    aggression: 0.3, expansion: 0.35, diplomacy: 0.65, realms: [2, 4], size: [2, 3], reach: 80,
    habitat: H({ MOUNTAIN: 1, PEAK: 0.85, HIGHLAND: 0.45, CANYON: 0.4 }),
    govs: ['Aerie Flight'],
    likes: 'peaks and mountains',
  },
  lizardfolk: {
    name: 'Lizardfolk', one: 'Saurian', color: '#1f8f86', life: [70, 125], adult: 14, growth: 0.016, mob: 0.06, q: 1.08,
    aggression: 0.34, expansion: 0.4, diplomacy: 0.45, realms: [2, 4], size: [3, 5], reach: 36,
    habitat: H({ SWAMP: 1, MANGROVE: 1, BASIN: 0.3, JUNGLE: 0.28 }),
    govs: ['Mire Confederacy'],
    likes: 'swamps, river deltas and mangrove coasts',
  },
  gnome: {
    name: 'Gnomes', one: 'Gnomish', color: '#d1546d', life: [160, 290], adult: 35, growth: 0.011, mob: 0.028, q: 0.94,
    aggression: 0.08, expansion: 0.38, diplomacy: 0.92, realms: [2, 4], size: [3, 5], reach: 40,
    habitat: H({ HILLS: 1, CRYSTAL: 1, GRASS: 0.2, HIGHLAND: 0.3, BASIN: 0.25, FOREST: 0.15 }),
    govs: ['Guild Commonwealth'],
    likes: 'rolling hills, crystal caverns and archipelagos',
  },
  merfolk: {
    name: 'Merfolk', one: 'Tidefolk', color: '#3b55c4', life: [150, 300], adult: 30, growth: 0.011, mob: 0.045, q: 1.15,
    aggression: 0.18, expansion: 0.3, diplomacy: 0.6, realms: [2, 3], size: [3, 5], reach: 55,
    habitat: H({ REEF: 1, SHALLOW: 0.75, OCEAN: 0.3 }),
    govs: ['Tidal Kingdom'],
    likes: 'reefs and the deep sea',
  },
  undead: {
    name: 'Undead', one: 'Blighted', color: '#6b3d7a', life: [5000, 9000], adult: 0, growth: 0, mob: 0.35, q: 0.72,
    aggression: 1, expansion: 0.3, diplomacy: 0, realms: [0, 0], size: [1, 1], reach: 52,
    habitat: H({ GRASS: 0.5, WASTE: 1, SWAMP: 0.8, DESERT: 0.5, STEPPE: 0.5, BADLANDS: 0.6 }),
    govs: ['Blighted Dominion'],
    likes: 'old battlefields and plague pits',
  },
};

// ---- the nature of each people (stage 7) -------------------------------------------
// lifespan: short, normal, long, immortal or undead. body: strong, tough, lithe, aquatic, flight, normal, weak.
// diet: carnivore, vegetarian, omnivore, mana (feeds on ley energy) or none. brood: high, normal or low yield.
// supremacy: how firmly the people believes it is above all others (every people does, some more).
export const NATURE = {
  human: { lifespan: 'normal', body: ['normal'], diet: 'omnivore', brood: 'high', supremacy: 0.75, creed: 'The world was left unfinished for humans to master; the other peoples are drafts the gods threw away.' },
  elf: { lifespan: 'immortal', body: ['lithe'], diet: 'vegetarian', brood: 'low', supremacy: 0.85, creed: 'The elves are the first-born; every other people is a clumsy echo that withers too soon.' },
  dwarf: { lifespan: 'long', body: ['tough', 'strong'], diet: 'omnivore', brood: 'low', supremacy: 0.8, creed: 'Dwarves were carved from the heart of the mountain; the rest are soft clay.' },
  orc: { lifespan: 'short', body: ['strong'], diet: 'carnivore', brood: 'high', supremacy: 0.9, creed: 'Only the strong deserve the earth, and none are stronger than the orcs.' },
  fae: { lifespan: 'immortal', body: ['weak', 'flight'], diet: 'mana', brood: 'low', supremacy: 0.8, creed: 'The fae are dreams made flesh; mortals are a passing season.' },
  beastman: { lifespan: 'short', body: ['strong', 'lithe'], diet: 'carnivore', brood: 'high', supremacy: 0.75, creed: 'The blood of the pack is the true blood; the smooth-skinned are prey that learned to talk.' },
  birdman: { lifespan: 'normal', body: ['flight'], diet: 'carnivore', brood: 'low', supremacy: 0.8, creed: 'The sky-born look down on every other people, as the gods intended.' },
  lizardfolk: { lifespan: 'normal', body: ['tough', 'aquatic'], diet: 'carnivore', brood: 'normal', supremacy: 0.7, creed: 'The saurians are the oldest blood; the warm-blooded are a fever the world will sweat out.' },
  gnome: { lifespan: 'long', body: ['weak'], diet: 'omnivore', brood: 'normal', supremacy: 0.65, creed: 'Gnomes are the clever ones; the other peoples are muscle that needs directing.' },
  merfolk: { lifespan: 'long', body: ['aquatic'], diet: 'carnivore', brood: 'normal', supremacy: 0.75, creed: 'The sea is the world; the dry folk are castaways clinging to its rocks.' },
  undead: { lifespan: 'undead', body: ['tough'], diet: 'none', brood: 'none', supremacy: 1, creed: 'All that lives will one day serve the dead.' },
};
// yearly birth surplus: the lifespan sets the pace, the brood scales it
export const GROWTH_BASE = { short: 0.0175, normal: 0.017, long: 0.0105, immortal: 0.0075, undead: 0 };
export const BROOD_RATE = { high: 1.22, normal: 1, low: 0.78, none: 0 };
for (const [k, n] of Object.entries(NATURE)) Object.assign(RACES[k], n, { growth: GROWTH_BASE[n.lifespan] * BROOD_RATE[n.brood] });
export const hasBody = (race, k) => RACES[race].body.includes(k);
// strong and weak bodies tell in battle; lithe and winged ones make better raiders
export const brawn = (race) => (hasBody(race, 'strong') ? 1.1 : 1) * (hasBody(race, 'weak') ? 0.9 : 1);
export const stealth = (race) => (hasBody(race, 'lithe') ? 1.2 : 1) * (hasBody(race, 'flight') ? 1.25 : 1);
export const hardiness = (race) => (hasBody(race, 'tough') ? 0.8 : 1); // share of losses a tough people suffers

// what each diet makes of the land
const SET = (names) => new Set(names.map((n) => B[n]));
const GAME = SET(['GRASS', 'STEPPE', 'SAVANNA', 'TAIGA', 'TUNDRA', 'FOREST', 'JUNGLE', 'HILLS', 'HIGHLAND', 'SWAMP', 'MANGROVE', 'ANCIENT', 'BADLANDS']);
const TILLED = SET(['BASIN']);
const GREEN = SET(['FOREST', 'ANCIENT', 'ENCHANTED', 'JUNGLE', 'BASIN', 'GRASS', 'MANGROVE']);
const BARE = SET(['STEPPE', 'TUNDRA', 'DESERT', 'BADLANDS', 'WASTE', 'VOLCANIC', 'CANYON']);
export const dietFood = (diet, biome, ley) => {
  if (diet === 'carnivore') return GAME.has(biome) ? 1.12 : TILLED.has(biome) ? 0.85 : 1;
  if (diet === 'vegetarian') return GREEN.has(biome) ? 1.12 : BARE.has(biome) ? 0.72 : 1;
  if (diet === 'mana') return 0.7 + ley * 0.9;
  return 1;
};

// food a cell yields before race adaptation
export const FOOD = (() => {
  const a = H({
    BASIN: 1.05, GRASS: 0.85, SAVANNA: 0.58, FOREST: 0.52, HILLS: 0.52, ENCHANTED: 0.55, ANCIENT: 0.48, JUNGLE: 0.44, MANGROVE: 0.45, STEPPE: 0.42, SWAMP: 0.32, HIGHLAND: 0.3,
    TAIGA: 0.28, RIFT: 0.3, CRYSTAL: 0.24, CANYON: 0.22, MOUNTAIN: 0.18, BADLANDS: 0.17, VOLCANIC: 0.15, TUNDRA: 0.11, DESERT: 0.05, WASTE: 0.04, PEAK: 0.03, ICE: 0.01,
    REEF: 0.8, SHALLOW: 0.55, OCEAN: 0.28, DEEP: 0.1, LAKE: 0.35,
  });
  return a;
})();

export const raceFood = (race, biome, ley = 0) => {
  const h = RACES[race].habitat[biome];
  if (race === 'merfolk') return h > 0 ? FOOD[biome] * 0.4 + h * 0.6 : 0;
  return (FOOD[biome] * 0.55 + h * 0.62) * dietFood(RACES[race].diet, biome, ley);
};

export const AFFINITY = {
  'human|human': 0, 'human|elf': 0, 'human|dwarf': 6, 'human|orc': -28, 'human|fae': -10, 'human|beastman': -14, 'human|birdman': 4, 'human|lizardfolk': -6, 'human|gnome': 14, 'human|merfolk': 2,
  'elf|elf': 20, 'elf|dwarf': -16, 'elf|orc': -42, 'elf|fae': 24, 'elf|beastman': -2, 'elf|birdman': 6, 'elf|lizardfolk': -4, 'elf|gnome': 8, 'elf|merfolk': 6,
  'dwarf|dwarf': 14, 'dwarf|orc': -48, 'dwarf|fae': -12, 'dwarf|beastman': -10, 'dwarf|birdman': 0, 'dwarf|lizardfolk': -4, 'dwarf|gnome': 24, 'dwarf|merfolk': 0,
  'orc|orc': -8, 'orc|fae': -22, 'orc|beastman': -6, 'orc|birdman': -18, 'orc|lizardfolk': -12, 'orc|gnome': -24, 'orc|merfolk': -10,
  'fae|fae': 18, 'fae|beastman': -6, 'fae|birdman': -4, 'fae|lizardfolk': -6, 'fae|gnome': 4, 'fae|merfolk': 4,
  'beastman|beastman': -4, 'beastman|birdman': 2, 'beastman|lizardfolk': 0, 'beastman|gnome': -6, 'beastman|merfolk': 0,
  'birdman|birdman': 12, 'birdman|lizardfolk': -2, 'birdman|gnome': 12, 'birdman|merfolk': 6,
  'lizardfolk|lizardfolk': 8, 'lizardfolk|gnome': 0, 'lizardfolk|merfolk': -4,
  'gnome|gnome': 22, 'gnome|merfolk': 10,
  'merfolk|merfolk': 20,
};
export const affinity = (a, b) => (a === 'undead' || b === 'undead' ? (a === b ? 0 : -100) : AFFINITY[`${a}|${b}`] ?? AFFINITY[`${b}|${a}`] ?? 0);

export const GOVS = {
  Kingdom: { titles: ['King', 'Queen'], hereditary: true },
  Empire: { titles: ['Emperor', 'Empress'], hereditary: true },
  Duchy: { titles: ['Duke', 'Duchess'], hereditary: true },
  Principality: { titles: ['Prince', 'Princess'], hereditary: true },
  Republic: { titles: ['Chancellor', 'Chancellor'], elected: 8 },
  Theocracy: { titles: ['Hierarch', 'Hierarch'], elected: 99 },
  'Merchant League': { titles: ['Doge', 'Dogaressa'], elected: 12 },
  'Free City': { titles: ['Lord Mayor', 'Lady Mayor'], elected: 7 },
  'Elven Realm': { titles: ['High King', 'High Queen'], hereditary: true },
  'Elder Court': { titles: ['Speaker', 'Speaker'], elected: 120 },
  'Hold-Kingdom': { titles: ['High King', 'High Queen'], hereditary: true },
  Thanedom: { titles: ['High Thane', 'High Thane'], hereditary: true },
  Clan: { titles: ['Chieftain', 'Chieftess'], trial: true },
  Horde: { titles: ['Warlord', 'Warlady'], trial: true },
  'Fae Court': { titles: ['Lord of the Court', 'Lady of the Court'], hereditary: true },
  'Pack-Clan': { titles: ['Packlord', 'Packmother'], trial: true },
  'Great Tribe': { titles: ['Great Hunter', 'Great Huntress'], hereditary: true },
  'Aerie Flight': { titles: ['Skylord', 'Skylady'], hereditary: true },
  'Mire Confederacy': { titles: ['Elder', 'Brood-Mother'], elected: 25 },
  'Guild Commonwealth': { titles: ['Guildmaster', 'Guildmistress'], elected: 20 },
  'Tidal Kingdom': { titles: ['Tide King', 'Tide Queen'], hereditary: true },
  'Blighted Dominion': { titles: ['Lich-King', 'Lich-Queen'] },
};

// other styles a realm may give its rulers: [man, woman]. Each realm keeps one style for its whole life.
export const TITLE_VARIANTS = {
  Kingdom: [['Overking', 'Overqueen'], ['Lord Sovereign', 'Lady Sovereign'], ['Crown Regnant', 'Crown Regnant'], ['Lord Protector', 'Lady Protector'], ['Margrave-King', 'Margravine-Queen']],
  Empire: [['Kaisar', 'Kaisara'], ['Autocrat', 'Autocratrix'], ['Imperator', 'Imperatrix'], ['Padishah', 'Padishahbanu'], ['Tsar', 'Tsarina']],
  Duchy: [['Archduke', 'Archduchess'], ['Margrave', 'Margravine'], ['Grand Duke', 'Grand Duchess'], ['Count Palatine', 'Countess Palatine'], ['Jarl', 'Jarlkona']],
  Principality: [['Sovereign Prince', 'Sovereign Princess'], ['Despot', 'Despoina'], ['Landgrave', 'Landgravine'], ['Emir', 'Emira'], ['Voivode', 'Voivodess']],
  Republic: [['Consul', 'Consul'], ['First Citizen', 'First Citizen'], ['Archon', 'Archontissa'], ['Tribune', 'Tribune'], ['Lord President', 'Lady President']],
  Theocracy: [['Patriarch', 'Matriarch'], ['High Priest', 'High Priestess'], ['Pontiff', 'Pontiffa'], ['Prelate', 'Prelatess'], ['Holy Father', 'Holy Mother']],
  'Merchant League': [['Master of Coin', 'Mistress of Coin'], ['Grand Factor', 'Grand Factrix'], ['Syndic', 'Syndica'], ['Merchant Prince', 'Merchant Princess'], ['High Treasurer', 'High Treasurer']],
  'Free City': [['Burgomaster', 'Burgomistress'], ['Podesta', 'Podestessa'], ['Lord Provost', 'Lady Provost'], ['City Reeve', 'City Reeve'], ['Alderman', 'Alderwoman']],
  'Elven Realm': [['Star-King', 'Star-Queen'], ['Leaf Lord', 'Leaf Lady'], ['Evenlord', 'Evenlady'], ['Bough King', 'Bough Queen'], ['Warden-King', 'Warden-Queen']],
  'Elder Court': [['First Elder', 'First Elder'], ['Voice of the Court', 'Voice of the Court'], ['Loremaster', 'Loremistress'], ['Eldest', 'Eldest'], ['Seat-Warden', 'Seat-Warden']],
  'Hold-Kingdom': [['Under-King', 'Under-Queen'], ['Deep Lord', 'Deep Lady'], ['Hold-Father', 'Hold-Mother'], ['Anvil King', 'Anvil Queen'], ['Stone King', 'Stone Queen']],
  Thanedom: [['Iron Thane', 'Iron Thane'], ['Hearth-Lord', 'Hearth-Lady'], ['Ring-Giver', 'Ring-Giver'], ['Forge-Jarl', 'Forge-Jarless'], ['Mountain Reeve', 'Mountain Reeve']],
  Clan: [['Headman', 'Headwoman'], ['Clan Father', 'Clan Mother'], ['War Chief', 'War Chief'], ['Bone Chief', 'Bone Chief'], ['Hearth Chief', 'Hearth Chief']],
  Horde: [['Great Khan', 'Great Khatun'], ['Overlord', 'Overlady'], ['Doom Chief', 'Doom Chief'], ['War King', 'War Queen'], ['Scourge Lord', 'Scourge Lady']],
  'Fae Court': [['Twilight King', 'Twilight Queen'], ['Thorn Lord', 'Thorn Lady'], ['Dream Prince', 'Dream Princess'], ['Archfey Lord', 'Archfey Lady'], ['Master of Revels', 'Mistress of Revels']],
  'Pack-Clan': [['Alpha', 'Alpha'], ['Pack Father', 'Pack Mother'], ['First Fang', 'First Fang'], ['Howl-Lord', 'Howl-Lady'], ['Den Master', 'Den Mistress']],
  'Great Tribe': [['Great Chief', 'Great Chieftess'], ['Herd King', 'Herd Queen'], ['Elder Hunter', 'Elder Huntress'], ['Totem Father', 'Totem Mother'], ['Spear Lord', 'Spear Lady']],
  'Aerie Flight': [['Wind King', 'Wind Queen'], ['Talon Lord', 'Talon Lady'], ['High Wing', 'High Wing'], ['Cloud Prince', 'Cloud Princess'], ['Eyrie Master', 'Eyrie Mistress']],
  'Mire Confederacy': [['Mire Speaker', 'Mire Speaker'], ['Brood-Father', 'Egg-Warden'], ['Old Scale', 'Old Scale'], ['Sun-Basker', 'Sun-Basker'], ['Fen Lord', 'Fen Lady']],
  'Guild Commonwealth': [['Master Artificer', 'Mistress Artificer'], ['Grand Warden', 'Grand Warden'], ['Chief Tinker', 'Chief Tinker'], ['First Journeyman', 'First Journeywoman'], ['Gear Master', 'Gear Mistress']],
  'Tidal Kingdom': [['Pearl King', 'Pearl Queen'], ['Reef Lord', 'Reef Lady'], ['Abyssal Sovereign', 'Abyssal Sovereign'], ['Current King', 'Current Queen'], ['Coral Prince', 'Coral Princess']],
  'Blighted Dominion': [['Dread King', 'Dread Queen'], ['Bone Emperor', 'Bone Empress'], ['Grave Lord', 'Grave Lady'], ['Pale Tyrant', 'Pale Tyrant'], ['Death Pontiff', 'Death Pontiffa']],
};

export const TIERS = ['Hamlet', 'Village', 'Town', 'City'];
export const TIER_POP = [0, 500, 2600, 12000];
export function tierName(s) {
  if (s.type === 'post') return { dwarf: 'Prospect Camp', orc: 'Outrider Camp', elf: 'Wayglade', fae: 'Outer Ring', birdman: 'Far Roost', merfolk: 'Reef Outpost', lizardfolk: 'Stilt Outpost', gnome: 'Survey Camp', beastman: 'Far Camp' }[s.race] || 'Frontier Post';
  if (s.type === 'fort') return { dwarf: 'Bastion', orc: 'War Fort', elf: 'Ward-Tower', birdman: 'Eyrie Watch', merfolk: 'Reef Bastion', undead: 'Bone Fort' }[s.race] || 'Fortress';
  const t = s.tier;
  const special = {
    dwarf: ['Delve', 'Mine Village', 'Hold', 'Great Hold'],
    orc: ['Camp', 'War Camp', 'Stronghold', 'Great Stronghold'],
    elf: ['Glade', 'Grove Village', 'Tree Town', 'Great Grove'],
    fae: ['Faerie Ring', 'Hollow', 'Court Town', 'Dream City'],
    birdman: ['Roost', 'Aerie', 'High Aerie', 'Sky City'],
    merfolk: ['Reef Hamlet', 'Coral Village', 'Coral Town', 'Deep City'],
    undead: ['Charnel Pit', 'Grave Village', 'Necropolis', 'Great Necropolis'],
    lizardfolk: ['Hatchery', 'Stilt Village', 'Mire Town', 'Temple City'],
    gnome: ['Burrow', 'Warren Village', 'Workshop Town', 'Gearworks City'],
    beastman: ['Den', 'Lodge Village', 'Totem Town', 'Great Lodge'],
  };
  return (special[s.race] || TIERS)[t];
}

export const DOMAINS = {
  love: { titles: ['the Rose Mother', 'Lady of Cradles', 'the Warm Hearth', 'Mistress of Vows', 'the Heart’s Desire', 'Mother of the Newborn', 'the Blossoming One', 'Lady of Doves', 'the Ever-Beloved', 'Keeper of the Marriage Fire', 'the Fruitful Queen'], symbol: '♥', blessing: 'Marriages are fruitful and more children are born.', nature: 'benevolent', races: ['human', 'fae', 'lizardfolk'] },
  sun: { titles: ['the Dawnfather', 'the Unblinking', 'the Golden Judge', 'the Bright King', 'Lord of Noon', 'the Burning Crown', 'Bringer of Morning', 'the Sworn Flame', 'Mother of Light', 'the All-Seeing', 'Keeper of Oaths'], symbol: '☀', blessing: 'Rulers who keep the sun-oaths hold firmer legitimacy.', nature: 'benevolent', races: ['human', 'birdman'] },
  harvest: { titles: ['the Grain Mother', 'the Open Hand', 'Keeper of Seasons', 'the Full Basket', 'Father of Furrows', 'the Ripening One', 'Lady of Sheaves', 'the Bread Giver', 'the Patient Sower', 'Warden of Orchards', 'the Kind Rain'], symbol: '⚘', blessing: 'Fields of the faithful yield richer harvests.', nature: 'benevolent', races: ['human', 'gnome'] },
  war: { titles: ['the Red Banner', 'Breaker of Shields', 'the Blood Father', 'the Iron Tyrant', 'Lady of Spears', 'the Drum That Wakes', 'Master of Banners', 'the Unbeaten', 'Mother of Blades', 'the Last Standard', 'Lord of the Breach'], symbol: '⚔', blessing: 'Faithful warriors fight harder.', nature: 'neutral', races: ['orc', 'human', 'beastman'] },
  sea: { titles: ['the Tide Sovereign', 'Mother of Waves', 'the Fathomless', 'Lord of the Deep', 'the Salt Queen', 'Keeper of Drowned Bells', 'the Wave Father', 'the Restless', 'Lady of Pearls', 'Master of Currents', 'the Blue Abyss'], symbol: '⚓', blessing: 'The faithful suffer less from storm and wave.', nature: 'neutral', races: ['merfolk', 'human', 'lizardfolk'] },
  death: { titles: ['the Pale Usher', 'Lord of the Last Door', 'the Hungry Silence', 'the Quiet Ferryman', 'Mother of Dust', 'the Grey Judge', 'Keeper of Bones', 'the Final Guest', 'Lady of Shrouds', 'the Endless Night', 'Lord of Ashes'], symbol: '☠', blessing: 'Keeps secrets of the grave, and sometimes opens it.', nature: 'dark', races: ['undead', 'human'] },
  forge: { titles: ['the Anvil King', 'First Smith', 'the Ember Hand', 'the Hammer Father', 'Lady of the Bellows', 'the Master Wright', 'Keeper of the Deep Fire', 'the Iron Mother', 'the Maker', 'Lord of Rivets', 'the White Heat'], symbol: '⚒', blessing: 'Wonders rise faster and masterworks are more common.', nature: 'benevolent', races: ['dwarf', 'gnome'] },
  nature: { titles: ['the Green Warden', 'Mother of Roots', 'the Antlered One', 'Lady of Thorns', 'the Old Root', 'Father of Beasts', 'the Wild Heart', 'Keeper of the Grove', 'the Moss King', 'Mother of Springs', 'the Unfelled'], symbol: '☙', blessing: 'Forests regrow swiftly and defend their own.', nature: 'benevolent', races: ['elf', 'fae', 'beastman'] },
  trickery: { titles: ['the Laughing Mask', 'the Nine-Faced', 'Mistress of Veils', 'the Smiling Thief', 'Lord of Dice', 'the Whisperer', 'Lady of Foxes', 'the Unnamed Guest', 'Father of Riddles', 'the Second Shadow', 'the Merry Liar'], symbol: '☾', blessing: 'Plots flourish and illusions run deep.', nature: 'neutral', races: ['fae', 'human', 'gnome'] },
  knowledge: { titles: ['the Open Eye', 'Keeper of the Last Library', 'the Quill', 'the Patient Scholar', 'Mother of Letters', 'the Lantern Bearer', 'Lord of Questions', 'the Unforgetting', 'Lady of Maps', 'the Silent Tutor', 'Reckoner of Stars'], symbol: '✧', blessing: 'The faithful govern with more wisdom and invent more.', nature: 'benevolent', races: ['gnome', 'human', 'elf'] },
  storm: { titles: ['the Thunder Crown', 'Rider of Gales', 'the Sky Hammer', 'the Roaring Lord', 'Lady of Lightning', 'the Black Cloud', 'Father of Hail', 'the Wild Rider', 'Mother of Squalls', 'the Sky Breaker', 'Drummer of Heaven'], symbol: '⚡', blessing: 'Calms skies for the devout and rouses them in war.', nature: 'neutral', races: ['birdman', 'orc', 'merfolk'] },
  moon: { titles: ['the Silver Dreamer', 'Lady of Tides and Sleep', 'the Waning Eye', 'the Pale Mother', 'Lord of Dreams', 'the Night Lantern', 'Keeper of Secrets', 'the Silver Bow', 'Father of Sleep', 'the Hidden Face', 'Mistress of Dew'], symbol: '☽', blessing: 'Strengthens wards, dreams and fae glamours.', nature: 'neutral', races: ['fae', 'elf'] },
  hunt: { titles: ['the Long Fang', 'the Patient Arrow', 'Master of the Chase', 'the Silent Stalker', 'Lady of Hounds', 'the Keen Eye', 'Father of Trails', 'the Horned Hunter', 'the Swift Spear', 'Mother of Wolves', 'Lord of the Kill'], symbol: '➳', blessing: 'Hunters thin the monster packs more readily.', nature: 'neutral', races: ['beastman', 'orc', 'elf'] },
  serpent: { titles: ['the Coiled Elder', 'Mother of Eggs', 'the Mire That Remembers', 'the Old Scale', 'Father of Fens', 'the Endless Coil', 'Lady of Venom', 'the Shedding One', 'Keeper of Warm Waters', 'the Slow Hunger', 'the Green Fang'], symbol: '∞', blessing: 'The faithful endure flood and famine.', nature: 'neutral', races: ['lizardfolk'] },
  sky: { titles: ['the Boundless', 'Father of Winds', 'the High Wanderer', 'the Cloud Shepherd', 'Lady of the Zenith', 'the Far Wing', 'Lord of Horizons', 'the Open Air', 'Mother of Roads', 'the Blue Vault', 'Keeper of the Four Winds'], symbol: '✲', blessing: 'Roads are kind to travellers and traders.', nature: 'benevolent', races: ['birdman'] },
};
export const GOD_RIVALS = [['sun', 'death'], ['sun', 'trickery'], ['nature', 'forge'], ['harvest', 'war'], ['sea', 'storm'], ['knowledge', 'trickery'], ['nature', 'death'], ['moon', 'sun'], ['harvest', 'death'], ['hunt', 'harvest']];

// habitat: biome ids; cap: typical den size; pow: soldiers one creature is worth
export const SPECIES = {
  goblin: { name: 'Goblins', hab: ['HILLS', 'FOREST', 'BADLANDS', 'CANYON'], cap: 700, pow: 0.55, g: 0.2, dens: 24 },
  wolf: { name: 'Dire Wolves', hab: ['TAIGA', 'TUNDRA', 'FOREST', 'STEPPE'], cap: 190, pow: 1.9, g: 0.16, dens: 22 },
  troll: { name: 'Trolls', hab: ['SWAMP', 'MOUNTAIN', 'TAIGA', 'HIGHLAND'], cap: 34, pow: 11, g: 0.09, dens: 14 },
  ogre: { name: 'Ogres', hab: ['HILLS', 'BADLANDS', 'HIGHLAND'], cap: 55, pow: 7, g: 0.09, dens: 12 },
  spider: { name: 'Giant Spiders', hab: ['FOREST', 'JUNGLE', 'ANCIENT', 'ENCHANTED'], cap: 220, pow: 1.7, g: 0.19, dens: 15 },
  wyvern: { name: 'Wyverns', hab: ['MOUNTAIN', 'PEAK', 'CANYON'], cap: 24, pow: 17, g: 0.07, dens: 11 },
  harpy: { name: 'Harpies', hab: ['CANYON', 'HIGHLAND', 'MOUNTAIN', 'BADLANDS'], cap: 150, pow: 2.3, g: 0.14, dens: 9 },
  basilisk: { name: 'Basilisks', hab: ['DESERT', 'BADLANDS', 'PETRIFIED'], cap: 22, pow: 16, g: 0.08, dens: 10 },
  sandworm: { name: 'Sand Wyrms', hab: ['DESERT'], cap: 7, pow: 62, g: 0.05, dens: 8 },
  giant: { name: 'Frost Giants', hab: ['ICE', 'TUNDRA', 'PEAK'], cap: 20, pow: 22, g: 0.05, dens: 10 },
  mammoth: { name: 'Tusked Behemoths', hab: ['TUNDRA', 'STEPPE', 'SAVANNA'], cap: 48, pow: 8.5, g: 0.07, dens: 9 },
  serpent: { name: 'Sea Serpents', hab: ['OCEAN', 'REEF', 'DEEP'], cap: 10, pow: 40, g: 0.06, dens: 11, sea: true },
  hydra: { name: 'Bog Hydras', hab: ['SWAMP', 'MANGROVE'], cap: 7, pow: 60, g: 0.05, dens: 8 },
  manticore: { name: 'Manticores', hab: ['SAVANNA', 'STEPPE', 'BADLANDS'], cap: 26, pow: 15, g: 0.08, dens: 8 },
  ooze: { name: 'Crystal Oozes', hab: ['CRYSTAL', 'RIFT', 'CANYON', 'WASTE'], cap: 280, pow: 1.3, g: 0.17, dens: 7 },
  salamander: { name: 'Salamanders', hab: ['VOLCANIC', 'CALDERA'], cap: 70, pow: 6, g: 0.11, dens: 8 },
  treant: { name: 'Wrathwood Treants', hab: ['ANCIENT', 'ENCHANTED'], cap: 22, pow: 20, g: 0.04, dens: 6, guardian: true },
  kobold: { name: 'Kobolds', hab: ['MOUNTAIN', 'CANYON', 'HILLS', 'JUNGLE'], cap: 600, pow: 0.55, g: 0.22, dens: 12 },
};

export const APEX = {
  dragon: { label: 'Dragon', hab: ['MOUNTAIN', 'PEAK', 'VOLCANIC', 'CALDERA'], count: [3, 4], power: [1500, 3200], radius: 26, titles: ['the Ember Tyrant', 'the Sky Devourer', 'the Gilded Terror', 'the Ashen Queen', 'the Old Hunger', 'the Night Flame', 'the Hoard-Mother', 'the Sunscorcher', 'the Red Ruin', 'the Last Flame', 'the Cinder King', 'the Night Mother', 'the Bone Roaster', 'the Cloud Burner'] },
  frostwyrm: { label: 'Frost Wyrm', hab: ['ICE', 'TUNDRA'], count: [1, 1], power: [1400, 2400], radius: 22, titles: ['the Winter Maw', 'the Pale Coil', 'the White Hunger', 'the Rime Mother', 'the Long Winter', 'the Glacier King'] },
  kraken: { label: 'Kraken', hab: ['DEEP', 'OCEAN'], count: [1, 2], power: [1700, 3000], radius: 30, sea: true, titles: ['the Ship-Breaker', 'the Abyssal Arm', 'the Drowned God', 'the Thousand Mouths', 'the Black Tide', 'the Harbour Eater'] },
  behemoth: { label: 'Behemoth', hab: ['SAVANNA', 'JUNGLE', 'STEPPE'], count: [1, 1], power: [1300, 2400], radius: 18, titles: ['the Walking Hill', 'the Earth-Shaker', 'the Ground Breaker', 'the Old Mountain', 'the Trampler', 'the Forest Flattener'] },
  tyrant: { label: 'Sand Tyrant', hab: ['DESERT'], count: [1, 1], power: [1200, 2200], radius: 22, titles: ['the Dune Emperor', 'the Thirsting King', 'the Buried Maw', 'the Salt Despot', 'the Sun-Eater', 'the Glass Lord'] },
  hydra: { label: 'Elder Hydra', hab: ['SWAMP', 'MANGROVE'], count: [0, 1], power: [1100, 2000], radius: 16, titles: ['the Hundred-Fold', 'the Mire Queen', 'the Many-Necked', 'the Rot Mother', 'the Green Death', 'the Bog Sovereign'] },
};

// ---- stage 12: what each great beast wants, how it behaves, and the kinds added from myth ------------------
// draw: how readily a world picks the kind; max: how many may share a world at the start.
// desire: the deeds that feed its growth; nature: the weights of its four temperaments.
export const DEEDS = {
  kill: 'people killed', gold: 'gold taken', repel: 'hunters beaten', burn: 'places burned', carry: 'people carried off',
  lore: 'new knowledge', crown: 'crowns brought down', drive: 'intruders driven off', relic: 'relics hoarded', feast: 'feasts', crew: 'ships’ crews taken',
};
export const NATURES = {
  devourer: { label: 'Devourer', text: 'Hunts people for food. Its raids kill more and take little gold.' },
  hoarder: { label: 'Hoarder', text: 'Robs gold for its lair, as Smaug did. It picks the richest places and takes far more.' },
  abductor: { label: 'Abductor', text: 'Carries off the princes and princesses of the realms it raids and keeps them in its lair.' },
  cursebringer: { label: 'Cursebringer', text: 'Lays curses on royal houses, which waste away until the beast is slain.' },
};
const EXTRA = {
  dragon: { draw: 3, max: 3, desire: ['gold', 'burn'], nature: { hoarder: 5, devourer: 2, abductor: 3, cursebringer: 1 }, wants: 'Gold for its hoard, and burning cities' },
  frostwyrm: { draw: 1, max: 1, desire: ['kill', 'burn'], nature: { devourer: 4, cursebringer: 3, hoarder: 1, abductor: 1 }, wants: 'The deaths of the warm-blooded' },
  kraken: { draw: 2, max: 2, desire: ['crew', 'kill'], nature: { devourer: 5, hoarder: 2, cursebringer: 1, abductor: 0 }, wants: 'The crews of ships' },
  behemoth: { draw: 1, max: 1, desire: ['kill', 'drive'], nature: { devourer: 4, hoarder: 0.5, cursebringer: 0.5, abductor: 0 }, wants: 'Open ground free of walls and people' },
  tyrant: { draw: 1, max: 1, desire: ['gold', 'kill'], nature: { hoarder: 3, devourer: 3, cursebringer: 2, abductor: 0.5 }, wants: 'Caravans, treasure and prey' },
  hydra: { draw: 1, max: 1, desire: ['kill', 'repel'], nature: { devourer: 4, cursebringer: 2, abductor: 1, hoarder: 0.5 }, wants: 'Prey, and every challenger beaten', returns: 0.4 },
};
for (const [k, v] of Object.entries(EXTRA)) Object.assign(APEX[k], v);
Object.assign(APEX, {
  wolf: { label: 'Great Wolf', hab: ['TAIGA', 'TUNDRA'], count: [0, 1], power: [1000, 1900], radius: 20, draw: 1.2, max: 1, desire: ['kill'], nature: { devourer: 6, hoarder: 0.5, abductor: 1, cursebringer: 0.5 }, wants: 'Devouring everything that moves', breeds: true, inspired: 'Fenrir, Norse myth',
    titles: ['the Moon-Swallower', 'the Chain-Breaker', 'the Winter Howl', 'the Long Hunger', 'the Grey Death', 'the Pack-Father'] },
  lion: { label: 'Iron-hide Lion', hab: ['HILLS', 'STEPPE'], count: [0, 1], power: [1000, 1900], radius: 16, draw: 1.2, max: 1, desire: ['repel', 'kill'], nature: { devourer: 5, hoarder: 1, abductor: 1, cursebringer: 0.5 }, wants: 'Ruling its range; no challenger left standing', inspired: 'The Nemean lion, Greek myth',
    titles: ['the Unpierced', 'the Golden Maw', 'the Hill King', 'the Shield-Breaker', 'the Stone-Pelt', 'the Mane of Bronze'] },
  phoenix: { label: 'Phoenix', hab: ['VOLCANIC', 'DESERT'], count: [0, 1], power: [1400, 2400], radius: 22, draw: 0.9, max: 1, desire: ['burn'], nature: { cursebringer: 4, hoarder: 2, devourer: 1, abductor: 0.5 }, wants: 'Burning and renewal', returns: 1, inspired: 'The phoenix, Greek and Egyptian tradition',
    titles: ['the Undying Flame', 'the Ash-Mother', 'the Bright Return', 'the Cinder Sun', 'the Twice-Born', 'the Pyre-Wing'] },
  roc: { label: 'Roc', hab: ['PEAK', 'HIGHLAND'], count: [0, 1], power: [1200, 2200], radius: 40, draw: 1, max: 1, desire: ['carry'], nature: { devourer: 3, abductor: 5, hoarder: 1, cursebringer: 0.5 }, wants: 'Carrying off prey to its eyrie', breeds: true, inspired: 'The roc of Arabian tales',
    titles: ['the Cloud-Shadow', 'the Elephant-Taker', 'the Egg of Night', 'the Sky Lord', 'the Mountain Wing', 'the Great Talon'] },
  sphinx: { label: 'Sphinx', hab: ['DESERT', 'BADLANDS'], count: [0, 1], power: [1200, 2200], radius: 14, draw: 0.9, max: 1, desire: ['lore'], nature: { cursebringer: 4, abductor: 2, hoarder: 1, devourer: 1 }, wants: 'New knowledge, and the riddles no one can answer', riddle: true, inspired: 'The Sphinx, Greek and Egyptian myth',
    titles: ['the Riddle-Keeper', 'the Strangler of Roads', 'the Question in the Sand', 'the Veiled Lion', 'the Patient Stone', 'the Unanswered'] },
  fox: { label: 'Nine-Tailed Fox', hab: ['FOREST', 'ENCHANTED'], count: [0, 1], power: [900, 1700], radius: 24, draw: 1, max: 1, desire: ['crown'], nature: { cursebringer: 4, abductor: 3, hoarder: 1, devourer: 0.5 }, wants: 'Bringing down crowns', bewitches: true, inspired: 'The kitsune and huli jing, Japanese and Chinese lore',
    titles: ['the Lady of Nine Tails', 'the Court Whisperer', 'the Bright-Eyed Ruin', 'the Silk Fox', 'the Throne-Eater', 'the Smiling Fall'] },
  warden: { label: 'Forest Warden', hab: ['ANCIENT'], count: [0, 1], power: [1300, 2300], radius: 14, draw: 0.9, max: 1, desire: ['drive'], nature: { devourer: 4, cursebringer: 2, abductor: 0.5, hoarder: 0.5 }, wants: 'Driving every intruder out of its forest', sleeper: true, inspired: 'Humbaba, Mesopotamian myth',
    titles: ['the Root-Father', 'the Seven-Terror', 'the Cedar Guardian', 'the Green Maw', 'the Elder Gate', 'the Many-Eyed Bark'] },
  stormbird: { label: 'Storm Bird', hab: ['MOUNTAIN', 'CANYON'], count: [0, 1], power: [1100, 2000], radius: 28, draw: 1, max: 1, desire: ['relic'], nature: { hoarder: 6, devourer: 1, abductor: 0.5, cursebringer: 1 }, wants: 'Relics and artifacts to hoard', steals: true, inspired: 'Anzu, Mesopotamian myth',
    titles: ['the Tablet-Thief', 'the Thunder Wing', 'the Lion-Headed', 'the Cloud Burglar', 'the Rain Taker', 'the Dark Storm'] },
  nian: { label: 'Nian', hab: ['DEEP', 'MOUNTAIN'], count: [0, 1], power: [1200, 2200], radius: 24, draw: 0.9, max: 1, desire: ['feast'], nature: { devourer: 6, hoarder: 0.5, abductor: 1, cursebringer: 0.5 }, wants: 'The feast of the turning year', seasonal: true, inspired: 'The Nian, Chinese folklore',
    titles: ['the Year-Beast', 'the Turning Hunger', 'the Winter Gate-Biter', 'the Horned Feast', 'the Fear of Red', 'the Last Night'] },
  horror: { label: 'Strait Horror', hab: 'strait', count: [0, 1], power: [1300, 2300], radius: 12, sea: true, draw: 1, max: 1, desire: ['crew'], nature: { devourer: 6, hoarder: 1, abductor: 0.5, cursebringer: 0.5 }, wants: 'The crews of ships forced through its strait', inspired: 'Scylla, Greek myth',
    titles: ['the Six-Headed', 'the Narrow Death', 'the Barking Deep', 'the Rock-Mother', 'the Gate of Teeth', 'the Strait Maw'] },
});

export const WONDERS = {
  human: [['Colossus', 'its shadow awes rivals and swells trade'], ['Cathedral of Ages', 'pilgrims bring coin and calm unrest'], ['Great Lighthouse', 'it guides fleets home and enriches the port']],
  elf: [['World-Tree Sanctum', 'its roots ward the forest against fire and axe'], ['Moonwell Spire', 'it renews the land and lengthens already long memories']],
  dwarf: [['Deep Forge', 'its fires temper the finest arms in the world'], ['Mountain Gate', 'no army has ever forced such a door'], ['Hall of Ancestors', 'the clans stand united beneath its thousand statues']],
  orc: [['Skull Throne', 'every clan that sees it learns fear'], ['Great Totem of War', 'warriors beneath it fight without flinching']],
  fae: [['Mirror Labyrinth', 'intruders wander it until they forget why they came'], ['Dreaming Arch', 'it folds the court into deeper glamour']],
  beastman: [['Moot of Horns', 'the packs gather there and forget old feuds']],
  birdman: [['Sky Spire', 'it commands the winds that carry traders'], ['Roost of a Thousand Banners', 'travellers of every aerie share news there']],
  lizardfolk: [['Egg Ziggurat', 'its warmth blesses every clutch'], ['Great Sluice', 'it tames the floods of the delta']],
  gnome: [['Clockwork Orrery', 'it predicts seasons and doubles ingenuity'], ['Crystal Observatory', 'its lenses see weather days before it arrives']],
  merfolk: [['Coral Cathedral', 'its festivals bind every reef to the throne'], ['Pearl Palace', 'its glow draws traders down to the deep']],
  undead: [['Bone Obelisk', 'it drinks life from the soil and returns it as servants']],
};

export const CATS = {
  war: { label: 'Wars', color: '#a8271c' },
  battle: { label: 'Battles', color: '#d2601a' },
  peace: { label: 'War endings', color: '#2f7d6b' },
  disaster: { label: 'Disasters', color: '#7a5a1e' },
  stampede: { label: 'Stampedes', color: '#6d7a14' },
  monster: { label: 'Monsters', color: '#4f6b2c' },
  diplomacy: { label: 'Diplomacy', color: '#2563a8' },
  legend: { label: 'Legends & wonders', color: '#a87a00' },
  rise: { label: 'Rise of realms', color: '#1f8a3b' },
  fall: { label: 'Fall of realms', color: '#4a3f55' },
  politics: { label: 'Politics', color: '#8a2f6b' },
  court: { label: 'Court', color: '#a0522d' },
  religion: { label: 'Faith', color: '#5b45a8' },
  settlement: { label: 'Settlements', color: '#6b6257' },
  economy: { label: 'Treasury', color: '#9a7410' },
  craft: { label: 'Craft & magic', color: '#7c3aa8' },
  trade: { label: 'Trade & slavery', color: '#0f7b8a' },
  lawless: { label: 'Bandits, pirates & hired swords', color: '#7a4a2a' },
  demon: { label: 'The demon sovereign', color: '#6b1030' },
  hero: { label: 'Heroes', color: '#a87a00' },
  echo: { label: 'Aftermath', color: '#6f6a85' },
};

export const REALM_COLORS = ['#c0392b', '#2e6fb7', '#2f9e54', '#d98a1f', '#8e44ad', '#16a4a0', '#c2527a', '#7f8c2d', '#b0572a', '#4655b8', '#d4b11f', '#5d8f9e', '#9b3553', '#3f7f46', '#a86fbf', '#cc6a4a', '#2c8bc9', '#7a6a4f', '#e0702e', '#54a37c', '#b23a8a', '#6a8fd0', '#8f9b4a', '#c24343', '#4aa6b8', '#a98028', '#6f5aa8', '#58963a', '#d06c8f', '#35706f'];
