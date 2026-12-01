// Named regions, natural landmarks and resources placed by geological rules.
import { RNG, clamp } from '../core/rng.js';
import { Namer, ADJ } from '../core/names.js';
import { GW, GH, N, CELL, B, N8, BIOMES, metres, isWaterBiome } from './constants.js';
import { components, distanceField } from './terrain.js';
import { coastValue } from './noisetex.js';

export const RESOURCES = {
  iron: { name: 'Iron', unit: 'kt', mineral: true, color: '#6d6a70', glyph: 'vein', value: 3 },
  copper: { name: 'Copper', unit: 'kt', mineral: true, color: '#b06a3b', glyph: 'vein', value: 2 },
  silver: { name: 'Silver', unit: 't', mineral: true, color: '#aab3bd', glyph: 'vein', value: 5 },
  gold: { name: 'Gold', unit: 't', mineral: true, color: '#d0a22c', glyph: 'vein', value: 7 },
  mithril: { name: 'Mithril', unit: 't', mineral: true, color: '#8fd0e0', glyph: 'vein', value: 12 },
  gems: { name: 'Gemstones', unit: 'chests', mineral: true, color: '#a8408a', glyph: 'gem', value: 6 },
  coal: { name: 'Coal', unit: 'kt', mineral: true, color: '#33302f', glyph: 'vein', value: 2 },
  marble: { name: 'Marble', unit: 'kt', mineral: true, color: '#d8d2c4', glyph: 'stone', value: 3 },
  obsidian: { name: 'Obsidian', unit: 'kt', mineral: true, color: '#2c2233', glyph: 'gem', value: 4 },
  salt: { name: 'Salt', unit: 'kt', mineral: true, color: '#eceadf', glyph: 'stone', value: 2 },
  peat: { name: 'Peat', unit: 'kt', color: '#5d4a33', glyph: 'stone', value: 1 },
  timber: { name: 'Fine Timber', unit: 'groves', color: '#4d6b2f', glyph: 'timber', value: 2 },
  fish: { name: 'Fishing Grounds', unit: 'shoals', color: '#3d7d8f', glyph: 'fish', value: 2 },
  pearls: { name: 'Pearl Beds', unit: 'beds', color: '#e8c9d4', glyph: 'gem', value: 5 },
  furs: { name: 'Furs', unit: 'herds', color: '#8a6a4a', glyph: 'beast', value: 3 },
  spice: { name: 'Spices', unit: 'groves', color: '#c4542e', glyph: 'herb', value: 5 },
  horses: { name: 'Wild Horses', unit: 'herds', color: '#7c5a36', glyph: 'beast', value: 3 },
  amber: { name: 'Amber', unit: 'chests', color: '#e19a2b', glyph: 'gem', value: 4 },
  herbs: { name: 'Healing Herbs', unit: 'meadows', color: '#6c9a5a', glyph: 'herb', value: 3 },
  basin: { name: 'Fertile Soil', unit: 'fields', color: '#97a83b', glyph: 'grain', value: 3 },
  mana: { name: 'Mana Node', unit: 'motes', color: '#8e5bd1', glyph: 'mana', value: 9 },
};

const LOCAL_TYPES = [
  { t: 'standing_stones', name: ['Standing Stones', 'Stone Ring', 'Menhirs'], where: (b) => b === B.GRASS || b === B.HILLS || b === B.STEPPE || b === B.HIGHLAND || b === B.TUNDRA, text: 'Weathered monoliths raised by a people no chronicle names.' },
  { t: 'shrine', name: ['Wayside Shrine', 'Roadside Altar', 'Votive Cairn'], where: (b) => !isWaterBiome(b) && b !== B.ICE, text: 'Travellers leave bread and copper here for safe passage.' },
  { t: 'cave', name: ['Cave', 'Grotto', 'Sinkhole'], where: (b) => b === B.MOUNTAIN || b === B.HILLS || b === B.HIGHLAND || b === B.CANYON, text: 'A dark mouth in the rock. Locals disagree about how deep it runs.' },
  { t: 'hot_spring', name: ['Hot Springs', 'Steaming Pools'], where: (b) => b === B.VOLCANIC || b === B.HIGHLAND || b === B.TAIGA, text: 'Mineral water rises warm from the deep earth.' },
  { t: 'obelisk', name: ['Sunken Obelisk', 'Black Needle', 'Sand Pillar'], where: (b) => b === B.DESERT || b === B.BADLANDS || b === B.WASTE, text: 'Carved with a script that shifts when nobody is looking.' },
  { t: 'barrow', name: ['Barrow', 'Burial Mound', 'Old Tomb'], where: (b) => b === B.GRASS || b === B.STEPPE || b === B.SWAMP || b === B.TUNDRA, text: 'Grave of a forgotten chieftain. Wise folk do not dig.' },
  { t: 'sacred_tree', name: ['Sacred Tree', 'Hollow Oak', 'Mother Banyan'], where: (b) => b === B.FOREST || b === B.ENCHANTED || b === B.ANCIENT || b === B.JUNGLE, text: 'Ribbons hang from branches older than any kingdom.' },
  { t: 'hermit', name: ['Hermitage', 'Lone Tower', 'Seer’s Hut'], where: (b) => b === B.HILLS || b === B.FOREST || b === B.SWAMP || b === B.MOUNTAIN || b === B.TAIGA, text: 'Someone lives here who prefers not to be found.' },
  { t: 'oasis', name: ['Oasis', 'Palm Well'], where: (b) => b === B.DESERT, text: 'Sweet water and date palms amid the sands.' },
  { t: 'wreck', name: ['Shipwreck', 'Drowned Galleon'], where: (b) => b === B.SHALLOW || b === B.REEF, text: 'Ribs of a great ship break the surface at low tide.' },
  { t: 'camp', name: ['Hunters’ Camp', 'Trappers’ Lodge'], where: (b) => b === B.TAIGA || b === B.SAVANNA || b === B.JUNGLE || b === B.FOREST || b === B.STEPPE, text: 'Smoke, drying hides and wary eyes.' },
  { t: 'ice_arch', name: ['Ice Arch', 'Frozen Falls'], where: (b) => b === B.ICE || b === B.SEAICE, text: 'Blue ice shaped by wind into a cathedral door.' },
];

function pca(cells) {
  let mx = 0, my = 0;
  for (const c of cells) { mx += c % GW; my += (c / GW) | 0; }
  mx /= cells.length; my /= cells.length;
  let xx = 0, yy = 0, xy = 0;
  for (const c of cells) {
    const dx = (c % GW) - mx, dy = ((c / GW) | 0) - my;
    xx += dx * dx; yy += dy * dy; xy += dx * dy;
  }
  xx /= cells.length; yy /= cells.length; xy /= cells.length;
  let angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  const l1 = (xx + yy) / 2 + Math.hypot((xx - yy) / 2, xy);
  if (angle > Math.PI / 2) angle -= Math.PI;
  if (angle < -Math.PI / 2) angle += Math.PI;
  const len = Math.sqrt(Math.max(l1, 1)) * 3.1;
  // snap the label to a member cell so it never floats outside an odd shape
  let best = cells[0], bd = 1e18;
  for (const c of cells) {
    const d = ((c % GW) - mx) ** 2 + (((c / GW) | 0) - my) ** 2;
    if (d < bd) { bd = d; best = c; }
  }
  if (Math.sqrt(bd) > 3) { mx = best % GW; my = (best / GW) | 0; }
  const tilt = clamp(angle, -0.75, 0.75);
  return { x: (mx + 0.5) * CELL, y: (my + 0.5) * CELL, angle: Math.abs(angle) > 1.15 ? clamp(angle, -1.35, 1.35) : tilt, len: len * CELL };
}

export function generateFeatures(world, progress = () => {}) {
  progress('Naming seas and mountains');
  const rng = new RNG(`features:${world.seed}`);
  const namer = new Namer(rng);
  const { biome, h } = world;
  const regions = [];
  const regionOf = new Int32Array(N).fill(-1);
  const area = (cells) => Math.round(cells.length * CELL * CELL);
  const adj = () => rng.pick(ADJ);

  const addRegion = (type, name, cells, extra = {}) => {
    const r = { id: regions.length, type, name, size: cells.length, area: area(cells), ...pca(cells), ...extra };
    regions.push(r);
    if (type !== 'continent' && type !== 'island' && type !== 'ocean') for (const c of cells) regionOf[c] = r.id;
    return r;
  };

  // landmasses
  const mass = world.landmass.list.map((cells, k) => ({ cells, k })).sort((a, b) => b.cells.length - a.cells.length);
  const landRegion = new Int32Array(N).fill(-1);
  for (const { cells } of mass) {
    let r = null;
    if (cells.length > 2600) r = addRegion('continent', namer.unique(() => namer.region() + rng.pick(['ia', 'a', 'or', 'and', 'eth'])), cells);
    else if (cells.length > 70) r = addRegion('island', namer.unique(() => rng.chance(0.5) ? `Isle of ${namer.region()}` : `${namer.region()} Island`), cells);
    else if (cells.length > 14) r = addRegion('island', namer.unique(() => `${namer.region()} Rock`), cells, { minor: true });
    if (r) for (const c of cells) landRegion[c] = r.id;
  }

  // seas: partition open water around far-apart centres
  {
    const water = (i) => h[i] < 0 && !world.lake[i];
    const dl = world.shoreDist;
    const cand = [];
    for (let y = 6; y < GH - 6; y += 4) for (let x = 6; x < GW - 6; x += 4) {
      const i = y * GW + x;
      if (water(i) && dl[i] > 5) cand.push({ i, x, y, d: dl[i] });
    }
    cand.sort((a, b) => b.d - a.d || a.i - b.i);
    const centres = [];
    for (const c of cand) {
      if (centres.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > 88)) centres.push(c);
      if (centres.length >= 12) break;
    }
    const buckets = centres.map(() => []);
    for (let i = 0; i < N; i += 1) {
      if (!water(i)) continue;
      const x = i % GW, y = (i / GW) | 0;
      let best = 0, bd = 1e18;
      for (let k = 0; k < centres.length; k++) {
        const d = (centres[k].x - x) ** 2 + (centres[k].y - y) ** 2;
        if (d < bd) { bd = d; best = k; }
      }
      buckets[best].push(i);
    }
    centres.forEach((c, k) => {
      if (buckets[k].length < 200) return;
      const edge = c.x < 80 || c.x > GW - 80;
      const big = edge || buckets[k].length > 11000;
      const name = namer.unique(() => big ? `The ${adj()} Ocean` : rng.pick([`${adj()} Sea`, `Sea of ${namer.region()}`, `${namer.region()} Sea`, `Gulf of ${namer.region()}`]));
      const r = { id: regions.length, type: 'ocean', name, size: buckets[k].length, area: area(buckets[k]), x: (c.x + 0.5) * CELL, y: (c.y + 0.5) * CELL, angle: rng.range(-0.28, 0.28), len: Math.min(1100, Math.sqrt(buckets[k].length) * CELL * 0.75), big };
      regions.push(r);
      for (const i of buckets[k]) regionOf[i] = r.id;
    });
  }

  const groups = [
    { type: 'range', min: 40, test: (b) => b === B.MOUNTAIN || b === B.PEAK, name: () => rng.pick([`${namer.region()} Mountains`, `The ${adj()} Peaks`, `${namer.region()} Range`, `Spine of ${namer.region()}`, `${namer.region()} Crags`, `${namer.region()} Fells`, `Teeth of ${namer.region()}`, `The ${adj()} Heights`]) },
    { type: 'forest', min: 70, test: (b) => b === B.FOREST, name: () => rng.pick([`${namer.region()} Forest`, `The ${adj()}wood`, `${namer.region()} Woods`, `${namer.region()} Weald`, `Greenwood of ${namer.region()}`, `The ${adj()} Thickets`]) },
    { type: 'taiga', min: 90, test: (b) => b === B.TAIGA, name: () => rng.pick([`${namer.region()} Taiga`, `The ${adj()} Pines`, `${namer.region()} Pinewood`, `The ${adj()} Firs`, `Needlewood of ${namer.region()}`]) },
    { type: 'jungle', min: 60, test: (b) => b === B.JUNGLE, name: () => rng.pick([`${namer.region()} Jungle`, `The ${adj()} Canopy`, `${namer.region()} Rainwood`, `The ${adj()} Tangle`, `Wilds of ${namer.region()}`]) },
    { type: 'ancient', min: 12, test: (b) => b === B.ANCIENT, name: () => rng.pick([`Eldwood of ${namer.region()}`, `The ${adj()} Eldwood`]) },
    { type: 'enchanted', min: 14, test: (b) => b === B.ENCHANTED, name: () => rng.pick([`${namer.region()} Feywild`, `The ${adj()} Glamourwood`]) },
    { type: 'desert', min: 90, test: (b) => b === B.DESERT, name: () => rng.pick([`${namer.region()} Desert`, `The ${adj()} Sands`, `Sea of ${adj()} Dunes`, `${namer.region()} Waste`, `Dunes of ${namer.region()}`, `The ${adj()} Erg`]) },
    { type: 'grass', min: 220, test: (b) => b === B.GRASS, name: () => rng.pick([`${namer.region()} Plains`, `The ${adj()} Fields`, `${namer.region()} Lowlands`, `${namer.region()} Meadows`, `Greens of ${namer.region()}`, `The ${adj()} Prairie`]) },
    { type: 'savanna', min: 110, test: (b) => b === B.SAVANNA, name: () => rng.pick([`${namer.region()} Savanna`, `The ${adj()} Veldt`, `${namer.region()} Grasslands`, `The ${adj()} Bush`]) },
    { type: 'steppe', min: 120, test: (b) => b === B.STEPPE, name: () => rng.pick([`${namer.region()} Steppes`, `The ${adj()} Steppe`, `The ${adj()} Expanse`, `Wolds of ${namer.region()}`]) },
    { type: 'badlands', min: 35, test: (b) => b === B.BADLANDS, name: () => rng.pick([`${namer.region()} Badlands`, `The ${adj()} Breaks`, `The ${adj()} Gullies`, `Broken Lands of ${namer.region()}`]) },
    { type: 'swamp', min: 18, test: (b) => b === B.SWAMP || b === B.MANGROVE, name: () => rng.pick([`${namer.region()} Marsh`, `The ${adj()} Fen`, `${namer.region()} Mire`, `${namer.region()} Bog`, `${namer.region()} Fens`, `The ${adj()} Quag`]) },
    { type: 'tundra', min: 150, test: (b) => b === B.TUNDRA, name: () => rng.pick([`${namer.region()} Tundra`, `The ${adj()} Barrens`, `${namer.region()} Frostlands`, `The ${adj()} Moors`]) },
    { type: 'ice', min: 150, test: (b) => b === B.ICE, name: () => rng.pick([`The ${adj()} Ice`, `${namer.region()} Glacier`, 'The Frozen Eternity']) },
    { type: 'hills', min: 70, test: (b) => b === B.HILLS || b === B.HIGHLAND, name: () => rng.pick([`${namer.region()} Hills`, `${namer.region()} Highlands`, `The ${adj()} Downs`, `${namer.region()} Wolds`, `${namer.region()} Uplands`, `The ${adj()} Tors`]) },
    { type: 'lake', min: 3, test: (b) => b === B.LAKE, name: () => rng.pick([`Lake ${namer.region()}`, `${namer.region()} Mere`, `Loch ${namer.region()}`, `The ${adj()} Pool`, `${namer.region()} Water`, `${adj()} Lake`, `Tarn of ${namer.region()}`]) },
    { type: 'canyon', min: 8, test: (b) => b === B.CANYON, name: () => rng.pick([`${namer.region()} Gorge`, `The ${adj()} Canyon`, `${namer.region()} Chasm`]) },
    { type: 'waste', min: 20, test: (b) => b === B.WASTE, name: () => rng.pick([`The ${adj()} Wastes`, `Scar of ${namer.region()}`, `${namer.region()} Blight`, `The ${adj()} Desolation`]) },
    { type: 'volcanic', min: 8, test: (b) => b === B.VOLCANIC || b === B.CALDERA, name: () => rng.pick([`${namer.region()} Ashlands`, `The ${adj()} Cinders`, `${namer.region()} Firelands`, `The ${adj()} Forge`]) },
    { type: 'reef', min: 20, test: (b) => b === B.REEF, name: () => rng.pick([`${namer.region()} Reef`, `The ${adj()} Shoals`, `${namer.region()} Banks`, `Corals of ${namer.region()}`]) },
    { type: 'basin', min: 18, test: (b) => b === B.BASIN, name: () => `${namer.region()} Vale` },
  ];
  for (const g of groups) {
    const comp = components((i) => g.test(biome[i]));
    for (const cells of comp.list) if (cells.length >= g.min) addRegion(g.type, namer.unique(g.name), cells);
  }

  // ---- point features --------------------------------------------------------
  progress('Charting landmarks');
  const pois = [];
  const addPoi = (type, cell, name, desc, extra = {}) => {
    const x = extra.x ?? (cell % GW + 0.5) * CELL + rng.range(-2.5, 2.5);
    const y = extra.y ?? (((cell / GW) | 0) + 0.5) * CELL + rng.range(-2.5, 2.5);
    const p = { id: `p${pois.length}`, type, cell, name, desc, ...extra, x, y };
    pois.push(p);
    return p;
  };

  // peaks
  {
    const peaks = [];
    const cand = [];
    for (let i = 0; i < N; i++) {
      if (biome[i] !== B.PEAK && biome[i] !== B.MOUNTAIN) continue;
      const x = i % GW, y = (i / GW) | 0;
      if (x < 1 || y < 1 || x >= GW - 1 || y >= GH - 1) continue;
      if (N8.every(([dx, dy]) => h[i] >= h[i + dy * GW + dx])) cand.push(i);
    }
    cand.sort((a, b) => h[b] - h[a] || a - b);
    for (const c of cand) {
      if (peaks.every((p) => Math.hypot((p % GW) - (c % GW), ((p / GW) | 0) - ((c / GW) | 0)) > 18)) peaks.push(c);
      if (peaks.length >= 26) break;
    }
    peaks.forEach((c, k) => {
      const name = namer.unique(() => rng.pick([`Mount ${namer.region()}`, `${namer.region()} Peak`, `The ${adj()} Horn`, `${adj()}crown`]));
      addPoi('peak', c, name, k < 3 ? 'One of the highest summits in the known world.' : 'A summit that guides travellers from many leagues away.', { elevation: metres(h[c]), major: k < 5 });
    });
  }
  for (const v of world.volcanoes) {
    const name = namer.unique(() => rng.pick([`Mount ${namer.region()}`, `The ${adj()} Maw`, `${namer.region()} Cone`]));
    addPoi(v.big ? 'caldera' : 'volcano', v.i, v.big ? `${name} Caldera` : name, v.big ? 'A collapsed titan of fire cradling a lake of molten rock.' : 'A smoking mountain that has not finished speaking.', { elevation: metres(h[v.i]), major: true, pressure: rng.range(0, 0.7), eruptions: 0 });
  }
  for (const f of world.features) {
    if (f.type === 'floating_isle') addPoi('floating_isle', f.i, namer.unique(() => rng.pick([`Skyshard of ${namer.region()}`, `The ${adj()} Isle Aloft`, `${namer.region()} Floating Isles`])), 'Slabs of stone hang in the air above a ley-line knot, trailing waterfalls into nothing.', { major: true, altitude: rng.int(300, 1800) });
    if (f.type === 'ley_rift') addPoi('ley_rift', f.i, namer.unique(() => `${namer.region()} Rift`), 'Ley lines cross and tear here. Colours are wrong and compasses spin.', { major: true });
    if (f.type === 'crystal_cavern') addPoi('crystal_cavern', f.i, namer.unique(() => rng.pick([`${namer.region()} Crystal Caverns`, `The ${adj()} Geode`])), 'Halls of singing crystal that drink and release raw magic.', { major: true });
    if (f.type === 'petrified_grove') addPoi('petrified_grove', f.i, namer.unique(() => rng.pick([`Stonewood of ${namer.region()}`, `The ${adj()} Petrified Grove`])), 'A forest turned to stone in a single night, birds and all.', { major: true });
    if (f.type === 'ancient_forest' && biome[f.i] === B.ANCIENT) addPoi('ancient_tree', f.i, namer.unique(() => rng.pick([`Heartwood of ${namer.region()}`, `The ${adj()} Eldertree`])), 'The oldest tree in an old forest. Its roots remember the first spring.', {});
    if (f.type === 'canyon') addPoi('canyon', f.i, namer.unique(() => `${namer.region()} Gorge Mouth`), 'A river has spent an age sawing this wound into the highlands.', { length: Math.round(f.length) });
    if (f.type === 'wasteland') addPoi('crater', f.i, namer.unique(() => rng.pick([`${namer.region()} Crater`, `The ${adj()} Scar`])), 'Remnant of a cataclysm from before written memory. Little grows.', {});
  }
  world.nexus.forEach((n) => {
    addPoi('ley_nexus', n.i, namer.unique(() => `${namer.region()} Nexus`), 'A knot where ley lines meet. Mages and fae are drawn to it.', {});
  });

  // rivers
  const rivers = world.rivers.map((r) => {
    let len = 0;
    for (let k = 1; k < r.cells.length; k++) len += Math.hypot((r.cells[k] % GW) - (r.cells[k - 1] % GW), ((r.cells[k] / GW) | 0) - ((r.cells[k - 1] / GW) | 0)) * CELL * 1.08;
    return { ...r, length: Math.round(len) };
  });
  rivers.slice().sort((a, b) => b.length - a.length).slice(0, 30).forEach((r) => {
    r.name = namer.unique(() => rng.pick([`${namer.region()} River`, `River ${namer.region()}`, `The ${adj()} Water`, `${namer.region()} Run`]));
    const mid = r.cells[Math.floor(r.cells.length * 0.55)];
    const maxFlow = Math.max(...r.flow);
    r.poi = addPoi('river', mid, r.name, 'A river that feeds the farms and carries the boats of the lands it crosses.', { length: r.length, flow: Math.round(maxFlow), x: (mid % GW + 0.5) * CELL, y: (((mid / GW) | 0) + 0.5) * CELL });
  });
  // waterfalls: steepest drops along sizeable rivers
  {
    const falls = [];
    for (const r of rivers) for (let k = 0; k < r.cells.length - 2; k++) {
      const a = r.cells[k], b = r.cells[k + 2];
      const drop = h[a] - Math.max(0, h[b]);
      if (drop > 0.07 && h[a] > 0.2) falls.push({ c: r.cells[k + 1], drop, r });
    }
    falls.sort((a, b) => b.drop - a.drop || a.c - b.c);
    const chosen = [];
    for (const f of falls) {
      if (chosen.every((o) => Math.hypot((o.c % GW) - (f.c % GW), ((o.c / GW) | 0) - ((f.c / GW) | 0)) > 16)) chosen.push(f);
      if (chosen.length >= 14) break;
    }
    for (const f of chosen) addPoi('waterfall', f.c, namer.unique(() => `${namer.region()} Falls`), `White water plunges from the high country${f.r.name ? ` along the ${f.r.name.replace(/^The /, '')}` : ''}.`, { height: Math.round(40 + f.drop * 900), x: (f.c % GW + 0.5) * CELL, y: (((f.c / GW) | 0) + 0.5) * CELL });
  }
  for (const r of regions) {
    const cell = Math.floor(r.y / CELL) * GW + Math.floor(r.x / CELL);
    if (r.type === 'lake' && r.size >= 6) addPoi('lake', cell, r.name, 'Still, deep water ringed by reed and stone.', { area: r.area, x: r.x, y: r.y });
    if (r.type === 'reef') addPoi('atoll', cell, r.name, 'Coral rings and turquoise shallows, rich and treacherous.', { area: r.area, x: r.x, y: r.y });
  }

  // ---- resources -------------------------------------------------------------
  progress('Seeding mineral veins');
  const resources = [];
  const resGrid = new Map();
  const nearRes = (x, y, d) => {
    for (let gy = -2; gy <= 2; gy++) for (let gx = -2; gx <= 2; gx++) {
      const list = resGrid.get(((x >> 3) + gx) + ((y >> 3) + gy) * 1000);
      if (list && list.some((r) => Math.hypot(r.cx - x, r.cy - y) < d)) return true;
    }
    return false;
  };
  const addRes = (kind, i, vein = null) => {
    const cx = i % GW, cy = (i / GW) | 0;
    const def = RESOURCES[kind];
    const amount = def.mineral ? Math.round(rng.range(60, 900) / Math.sqrt(def.value) + 30) : Math.round(rng.range(4, 40));
    const r = { id: `r${resources.length}`, kind, cell: i, cx, cy, x: (cx + 0.5) * CELL + rng.range(-3, 3), y: (cy + 0.5) * CELL + rng.range(-3, 3), amount, max: amount, vein };
    resources.push(r);
    const key = (cx >> 3) + (cy >> 3) * 1000;
    if (!resGrid.has(key)) resGrid.set(key, []);
    resGrid.get(key).push(r);
    return r;
  };
  // veins follow rock structures
  const veinSpec = [
    { kind: 'iron', veins: 22, host: [B.MOUNTAIN, B.HILLS, B.HIGHLAND, B.PEAK] },
    { kind: 'copper', veins: 16, host: [B.HILLS, B.HIGHLAND, B.CANYON, B.BADLANDS] },
    { kind: 'silver', veins: 10, host: [B.MOUNTAIN, B.HIGHLAND, B.PEAK] },
    { kind: 'gold', veins: 9, host: [B.MOUNTAIN, B.CANYON, B.HIGHLAND, B.BADLANDS] },
    { kind: 'coal', veins: 12, host: [B.HILLS, B.HIGHLAND, B.TAIGA, B.SWAMP] },
    { kind: 'gems', veins: 8, host: [B.MOUNTAIN, B.VOLCANIC, B.CRYSTAL, B.CANYON] },
    { kind: 'mithril', veins: 4, host: [B.MOUNTAIN, B.PEAK, B.CRYSTAL] },
    { kind: 'marble', veins: 6, host: [B.HILLS, B.HIGHLAND] },
  ];
  for (const spec of veinSpec) {
    const hosts = new Set(spec.host);
    const cand = [];
    for (let i = 0; i < N; i++) {
      if (!hosts.has(biome[i])) continue;
      if (spec.kind === 'mithril' && world.ley[i] < 0.05 && rng.next() > 0.12) continue;
      cand.push(i);
    }
    let made = 0;
    for (let tries = 0; tries < spec.veins * 14 && made < spec.veins && cand.length; tries++) {
      const start = rng.pick(cand);
      let x = start % GW, y = (start / GW) | 0;
      if (nearRes(x, y, 7)) continue;
      const veinName = namer.unique(() => `${namer.region()} ${RESOURCES[spec.kind].name} Vein`);
      let ang = rng.range(0, 6.28);
      const len = rng.int(1, spec.kind === 'mithril' ? 2 : 4);
      for (let k = 0; k < len; k++) {
        const i = y * GW + x;
        if (hosts.has(biome[i])) addRes(spec.kind, i, veinName);
        x = clamp(Math.round(x + Math.cos(ang) * rng.range(2.5, 5)), 1, GW - 2);
        y = clamp(Math.round(y + Math.sin(ang) * rng.range(2.5, 5)), 1, GH - 2);
        ang += rng.range(-0.5, 0.5);
      }
      made++;
    }
  }
  const scatter = (kind, count, test, spacing = 9) => {
    let made = 0;
    for (let tries = 0; tries < count * 500 && made < count; tries++) {
      const x = rng.int(2, GW - 3), y = rng.int(2, GH - 3), i = y * GW + x;
      if (!test(i, biome[i]) || nearRes(x, y, spacing)) continue;
      addRes(kind, i);
      made++;
    }
  };
  scatter('obsidian', 8, (i, b) => b === B.VOLCANIC, 4);
  scatter('salt', 9, (i, b) => b === B.DESERT || (b === B.BADLANDS && h[i] < 0.2));
  scatter('peat', 7, (i, b) => b === B.SWAMP);
  scatter('timber', 22, (i, b) => b === B.FOREST || b === B.TAIGA || b === B.JUNGLE, 14);
  scatter('fish', 34, (i, b) => b === B.SHALLOW, 14);
  scatter('pearls', 8, (i, b) => b === B.REEF || (b === B.SHALLOW && world.temp[i] > 0.75), 10);
  scatter('furs', 12, (i, b) => b === B.TAIGA || b === B.TUNDRA, 14);
  scatter('spice', 9, (i, b) => b === B.JUNGLE, 10);
  scatter('horses', 10, (i, b) => b === B.STEPPE || b === B.GRASS, 18);
  scatter('amber', 5, (i, b) => (b === B.TAIGA || b === B.TUNDRA) && world.dOcean[i] < 5, 10);
  scatter('herbs', 10, (i, b) => b === B.ENCHANTED || b === B.ANCIENT || b === B.HIGHLAND, 8);
  scatter('basin', 24, (i, b) => b === B.BASIN, 10);
  for (const n of world.nexus) addRes('mana', n.i);
  scatter('mana', 14, (i) => world.ley[i] > 0.62, 14);

  // ---- local points of interest (seen only up close) -------------------------
  progress('Hiding small wonders');
  {
    let made = 0;
    const taken = new Set();
    for (let tries = 0; tries < 60000 && made < 2600; tries++) {
      const x = rng.int(1, GW - 2), y = rng.int(1, GH - 2), i = y * GW + x;
      const b = biome[i];
      if (taken.has(i)) continue;
      const opts = LOCAL_TYPES.filter((t) => t.where(b));
      if (!opts.length || (isWaterBiome(b) && rng.next() > 0.18)) continue;
      const t = rng.pick(opts);
      const px = (x + rng.range(0.15, 0.85)) * CELL, py = (y + rng.range(0.15, 0.85)) * CELL;
      const wet = coastValue(world, px, py) <= 0;
      const wantsWet = t.t === 'wreck' || t.t === 'ice_arch';
      if (wet !== (t.t === 'wreck' || (wantsWet && isWaterBiome(b)))) continue;
      taken.add(i);
      const word = namer.word(rng.pick(['human', 'elf', 'dwarf', 'orc', 'beastman', 'gnome']));
      addPoi(t.t, i, `${word} ${rng.pick(t.name)}`, t.text, { x: px, y: py, local: true });
      made++;
    }
  }

  const peakPois = pois.filter((p) => p.type === 'peak');
  return { regions, regionOf, landRegion, pois, resources, rivers, namer, highest: peakPois[0] };
}

export function describeCell(world, i) {
  const b = world.biome[i];
  return {
    biome: BIOMES[b].name,
    elevation: metres(world.h[i]),
    temperature: Math.round(world.temp[i] * 52 - 20),
    rainfall: world.h[i] < 0 ? null : Math.round(80 + world.moist[i] * 2400),
    ley: world.ley[i],
  };
}
export { distanceField };
