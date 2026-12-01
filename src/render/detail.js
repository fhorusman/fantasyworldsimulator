// The one-kilometre world: street plans of every settlement, their notable
// buildings, farm plots and the small landmarks scattered between them.
import { RNG, hash01 } from '../core/rng.js';
import { B, WORLD_W, WORLD_H } from '../gen/constants.js';
import { coastValue, warpedCell } from '../gen/noisetex.js';
import { RACES, tierName } from '../sim/defs.js';

export const townRadius = (s) => 0.07 + Math.sqrt(Math.max(60, s.pop || (s.tier + 1) * 400)) * 0.0042;

const ROUND = new Set(['orc', 'fae', 'elf', 'merfolk', 'gnome', 'beastman', 'lizardfolk', 'birdman']);
const ROOFS = {
  human: ['#a8553a', '#8f4a34', '#b97a4a', '#7a6a5a'], dwarf: ['#7d776f', '#968c7e', '#6a625a'], elf: ['#4f8f5a', '#6aa66a', '#3f7a52'], orc: ['#9a6a40', '#7d5434', '#b08458'],
  fae: ['#c97ab8', '#9a7ad0', '#6fbfb0'], birdman: ['#b59a6a', '#8a7350', '#cdb68a'], lizardfolk: ['#8a8a4a', '#6f7a3a', '#a39a5a'], gnome: ['#7fa050', '#c88a3a', '#5f8a8a'],
  beastman: ['#8a603c', '#a87a4c', '#6e4a30'], merfolk: ['#e0a0a0', '#8fd0cc', '#c9b6e0'], undead: ['#4a3a55', '#352a40', '#5c5060'],
};
const WORKS = {
  human: ['Mill', 'Smithy', 'Tavern', 'Granary'], dwarf: ['Great Forge', 'Mine Mouth', 'Ale Hall', 'Rune Library'], elf: ['Moon Glade', 'Bowyer’s Bough', 'Hall of Songs', 'Healing Spring'],
  orc: ['Fighting Pit', 'War Drum', 'Meat Racks', 'Weapon Heap'], fae: ['Dream Pool', 'Dancing Ring', 'Whisper Tree'], birdman: ['Wind Dock', 'Fletchery', 'Story Perch'], lizardfolk: ['Egg House', 'Fish Weirs', 'Venom Hut'],
  gnome: ['Tinker Works', 'Curio Market', 'Experiment Shed', 'Cheese Cellar'], beastman: ['Hide Racks', 'Elder’s Fire', 'Hunters’ Lodge'], merfolk: ['Pearl Hall', 'Festival Gardens', 'Kelp Stores'], undead: ['Bone Kiln', 'Ossuary', 'Well of Whispers'],
};

const cache = new Map();

export function townLayout(world, sim, s) {
  const key = `${world.seed}:${s.id}:${s.state}:${s.tier}:${Math.round(s.pop / 400)}:${s.capital ? 1 : 0}:${s.walls}:${s.wonders.length}:${s.race}:${s.religion}`;
  let L = cache.get(key);
  if (L) return L;
  const rng = new RNG(`town:${world.seed}:${s.id}`);
  const R = s.state === 'ruin' ? 0.07 + (s.id % 5) * 0.03 + 0.12 : townRadius(s);
  const sea = s.race === 'merfolk';
  const dry = (x, y) => (sea ? true : coastValue(world, x, y) > 0.0015);
  const streets = [], buildings = [], fields = [], notable = [];
  const nStreets = 3 + s.tier + (s.id % 2);
  const base = rng.range(0, 6.28);
  for (let i = 0; i < nStreets; i++) {
    let a = base + (i * Math.PI * 2) / nStreets + rng.range(-0.25, 0.25);
    const pts = [[s.x, s.y]];
    let x = s.x, y = s.y;
    for (let k = 1; k <= 6; k++) {
      a += rng.range(-0.22, 0.22);
      x += Math.cos(a) * R * 0.2; y += Math.sin(a) * R * 0.2;
      if (!dry(x, y)) break;
      pts.push([x, y]);
    }
    if (pts.length > 1) streets.push(pts);
  }
  const rings = s.tier >= 2 ? s.tier - 1 : 0;
  for (let r = 1; r <= rings; r++) {
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const a = (k / 24) * Math.PI * 2, q = R * (0.38 * r + 0.06) * (1 + Math.sin(a * 3 + s.id) * 0.07);
      const x = s.x + Math.cos(a) * q, y = s.y + Math.sin(a) * q;
      if (dry(x, y)) pts.push([x, y]); else if (pts.length > 1) { streets.push(pts.splice(0)); }
    }
    if (pts.length > 1) streets.push(pts);
  }
  const taken = [];
  const free = (x, y, r) => dry(x, y) && !taken.some((t) => (t[0] - x) ** 2 + (t[1] - y) ** 2 < (t[2] + r) ** 2);
  const put = (name, desc, sym, dist, size) => {
    for (let t = 0; t < 60; t++) {
      const a = rng.range(0, 6.28), d = R * dist * rng.range(0.7, 1.25) + t * R * 0.006;
      const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
      if (!free(x, y, size)) continue;
      taken.push([x, y, size]);
      notable.push({ id: `${s.id}:${notable.length}`, name, desc, sym, x, y, size, town: s.id });
      return;
    }
  };
  const faith = sim.religions[s.religion];
  const god = faith ? sim.gods[faith.god] : null;
  if (s.state === 'alive') {
    taken.push([s.x, s.y, R * 0.09]);
    notable.push({ id: `${s.id}:sq`, name: `${s.name} Market Square`, desc: `The crossroads of ${s.name}, where news is traded as eagerly as goods.`, sym: 'landmark', x: s.x, y: s.y, size: R * 0.09, town: s.id });
    for (const i of s.wonders) { const w = sim.wonders[i]; if (w.alive) put(w.name, `A wonder of the world, raised by ${w.builderName}. It is said ${w.effect}.`, 'wonder', 0.42, R * 0.17); }
    if (s.capital) put(s.race === 'orc' ? 'Chieftain’s Hall' : s.race === 'undead' ? 'Throne of Bone' : 'Ruler’s Palace', `Seat of government of ${sim.realms[s.realm].name}.`, 'wonder', 0.24, R * 0.13);
    if (god && (s.tier >= 1 || s.capital)) put(`Temple of ${god.name}`, `The ${faith.name} worships ${god.name} ${god.title} here.`, 'shrine', 0.3, R * 0.085);
    if (s.type === 'fort') put('Garrison Keep', 'Soldiers watch the frontier from these walls.', 'standing_stones', 0.15, R * 0.14);
    if (s.type === 'post') {
      put('Watch Tower', 'A timber tower where the escort keeps watch over the new fields.', 'standing_stones', 0.2, R * 0.1);
      put('Pioneers’ Longhouse', 'Newcomers sleep here until their own roofs are raised.', 'hermit', 0.35, R * 0.09);
    }
    if (s.port) put('Harbour', 'Hulls, nets and the smell of tar.', 'wreck', 0.82, R * 0.07);
    const works = rng.sample(WORKS[s.race] || WORKS.human, Math.min(1 + s.tier, 4));
    for (const w of works) put(w, `${w} of ${s.name}.`, 'hermit', 0.55, R * 0.055);
  } else {
    put(`Ruins of ${s.name}`, `Destroyed by ${s.cause}.`, 'barrow', 0.1, R * 0.1);
  }
  const roofs = ROOFS[s.race] || ROOFS.human;
  const count = s.state === 'ruin' ? 40 : Math.min(640, Math.round(12 + s.pop / 22));
  for (let i = 0, tries = 0; i < count && tries < count * 8; tries++) {
    const street = streets.length ? rng.pick(streets) : null;
    let x, y, a;
    if (street && rng.chance(0.8)) {
      const k = rng.int(0, street.length - 2), t = rng.next();
      const [x0, y0] = street[k], [x1, y1] = street[k + 1];
      a = Math.atan2(y1 - y0, x1 - x0);
      const side = rng.chance(0.5) ? 1 : -1, off = rng.range(0.019, 0.048);
      x = x0 + (x1 - x0) * t - Math.sin(a) * side * off; y = y0 + (y1 - y0) * t + Math.cos(a) * side * off;
    } else {
      const q = Math.sqrt(rng.next()) * R, th = rng.range(0, 6.28);
      x = s.x + Math.cos(th) * q; y = s.y + Math.sin(th) * q; a = rng.range(0, 3.14);
    }
    const w = rng.range(0.013, 0.026), h = w * rng.range(0.55, 0.85);
    if (Math.hypot(x - s.x, y - s.y) > R * 1.02 || !free(x, y, w * 0.55)) continue;
    taken.push([x, y, w * 0.55]);
    buildings.push({ x, y, w, h, a, c: rng.pick(roofs), round: ROUND.has(s.race), broken: s.state === 'ruin' });
    i++;
  }
  buildings.sort((a, b) => a.y - b.y);
  if (s.state === 'alive' && ['human', 'gnome', 'beastman', 'lizardfolk'].includes(s.race)) {
    for (let i = 0; i < 26 + s.tier * 14; i++) {
      const a = rng.range(0, 6.28), d = R * rng.range(1.12, 2.1);
      const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
      const w = rng.range(0.05, 0.12), h = w * rng.range(0.5, 0.8);
      if (!dry(x, y) || fields.some((f) => Math.hypot(f.x - x, f.y - y) < (f.w + w) * 0.5)) continue;
      fields.push({ x, y, w, h, a: Math.round(a * 2.5) / 2.5, c: rng.pick(['#d9c46c', '#b8bd5e', '#cda95a', '#9fb356', '#c9b57a']) });
    }
  }
  let wallPts = null;
  if (s.walls > 0 && s.state === 'alive') {
    wallPts = [];
    const sides = s.race === 'human' || s.race === 'dwarf' ? 11 : 28;
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2 + base, q = R * 1.07 * (1 + hash01(k % sides, s.id, 3) * 0.08);
      wallPts.push([s.x + Math.cos(a) * q, s.y + Math.sin(a) * q]);
    }
  }
  L = { R, streets, buildings, fields, notable, wall: wallPts, race: s.race, label: tierName(s), sea, dry, raceName: RACES[s.race].name };
  if (cache.size > 220) cache.clear();
  cache.set(key, L);
  return L;
}

// ---- wayside landmarks, visible only up close ----------------------------------
const MICRO = {
  any: [['landmark', 'Boundary Stone', 'A weathered marker whose lettering no one can still read.'], ['camp', 'Cold Campsite', 'Ashes and trampled ground. Somebody left in a hurry.'], ['barrow', 'Wayside Cairn', 'Travellers add a stone for luck.'], ['shrine', 'Roadside Shrine', 'A small shelf of offerings to a half-forgotten spirit.']],
  [B.GRASS]: [['hermit', 'Shepherd’s Hut', 'A low roof and a dog that barks at strangers.'], ['hot_spring', 'Old Well', 'Sweet water drawn by generations.'], ['standing_stones', 'Lone Menhir', 'It leans a little further every century.']],
  [B.BASIN]: [['hermit', 'Farmstead', 'A family works these rich acres.'], ['hot_spring', 'Irrigation Spring', 'The water here never fails.']],
  [B.FOREST]: [['sacred_tree', 'Hollow Oak', 'Large enough to shelter a whole patrol.'], ['hermit', 'Charcoal Burner’s Hut', 'Blue smoke curls between the trunks.'], ['camp', 'Hunter’s Blind', 'A platform of woven branches.']],
  [B.ANCIENT]: [['sacred_tree', 'Elder Root', 'The bark bears the faces of sleepers.'], ['standing_stones', 'Moss-Eaten Statue', 'Older than the trees around it.']],
  [B.ENCHANTED]: [['ley_nexus', 'Wisp Hollow', 'Lights drift here without flame.'], ['sacred_tree', 'Singing Birch', 'It hums when the moon rises.']],
  [B.MOUNTAIN]: [['cave', 'Goat Cave', 'Dry, narrow and smelling of animals.'], ['landmark', 'Balanced Boulder', 'It has teetered for a thousand years.']],
  [B.HILLS]: [['barrow', 'Grass Barrow', 'The door-stone is still in place.'], ['cave', 'Fox Holes', 'A warren riddles the slope.']],
  [B.DESERT]: [['barrow', 'Buried Waymark', 'Only the capstone shows above the sand.'], ['wreck', 'Lost Caravan', 'Bleached wagon ribs and empty jars.']],
  [B.SWAMP]: [['wreck', 'Sunken Punt', 'A flat boat rotting among the reeds.'], ['hot_spring', 'Bubbling Pool', 'The gas that rises can be set alight.']],
  [B.TUNDRA]: [['ice_arch', 'Frost Heave', 'The frozen ground has pushed up a dome.']],
  [B.TAIGA]: [['camp', 'Trapper’s Camp', 'Pelts stretched on frames.'], ['landmark', 'Antler Pile', 'Offerings, or a warning.']],
  [B.VOLCANIC]: [['hot_spring', 'Steam Vent', 'The ground is warm underfoot.']],
  [B.CRYSTAL]: [['crystal_cavern', 'Singing Shard', 'A spire of quartz that rings in the wind.']],
  [B.JUNGLE]: [['obelisk', 'Vine-Choked Idol', 'Something carved this, long ago.']],
};
const TILE = 1.4;

export function microFeatures(world, x0, y0, x1, y1) {
  const out = [];
  for (let ty = Math.floor(Math.max(0, y0) / TILE); ty <= Math.floor(Math.min(WORLD_H - 0.01, y1) / TILE); ty++) {
    for (let tx = Math.floor(Math.max(0, x0) / TILE); tx <= Math.floor(Math.min(WORLD_W - 0.01, x1) / TILE); tx++) {
      for (let k = 0; k < 2; k++) {
        if (hash01(tx, ty, 900 + k + (world.seed >>> 0)) > 0.6) continue;
        const x = (tx + hash01(tx, ty, 911 + k)) * TILE, y = (ty + hash01(tx, ty, 923 + k)) * TILE;
        if (coastValue(world, x, y) < 0.004) continue;
        const biome = world.biome[warpedCell(world, x, y)];
        const list = [...(MICRO[biome] || []), ...(MICRO[biome] || []), ...MICRO.any];
        const [sym, name, desc] = list[Math.floor(hash01(tx, ty, 937 + k) * list.length)];
        out.push({ id: `m${tx}:${ty}:${k}`, sym, name, desc, x, y, biome });
      }
    }
  }
  return out;
}
