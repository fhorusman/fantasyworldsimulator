// Settlements: where each people can live, how they grow, claim land, and fall to ruin.
import { births, room } from './wonders.js';
import { temperOf } from './rulers.js';
import { clamp } from '../core/rng.js';
import { GW, GH, N, CELL, B, N8, isWaterBiome, isForestBiome, kmToCell } from '../gen/constants.js';
import { coastValue } from '../gen/noisetex.js';
import { RESOURCES } from '../gen/features.js';
import { RACES, raceFood, TIER_POP, tierName } from './defs.js';
import { age, hands } from './demography.js';
import { REALM_NAMES } from './realmnames.js';
import { createRealm, realmFounded } from './realms.js';
import { grace, level, output, TECH } from './crafts.js';
import { weatherAt } from './mages.js';
import { canSettle } from './logistics.js';
import { earn, spend, afford } from './finance.js';

export const MAX_SETTLEMENTS = 820;

function aroundCell(cell, r, fn) {
  const cx = cell % GW, cy = (cell / GW) | 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, y = cy + dy;
    if (x < 0 || y < 0 || x >= GW || y >= GH || dx * dx + dy * dy > r * r + 1) continue;
    fn(y * GW + x, Math.hypot(dx, dy));
  }
}
export { aroundCell };

export function canLive(sim, race, cell) {
  const b = sim.world.biome[cell];
  if (race === 'merfolk') return (b === B.SHALLOW || b === B.REEF || b === B.OCEAN) && sim.world.ocean[cell] === 1;
  return !isWaterBiome(b) && b !== B.CALDERA && sim.blight[cell] < (race === 'undead' ? 2 : 0.35);
}

export function suitability(sim, race, cell) {
  if (!canLive(sim, race, cell)) return -1;
  const { world } = sim;
  const x = cell % GW, y = (cell / GW) | 0;
  if (x < 3 || y < 3 || x > GW - 4 || y > GH - 4) return -1;
  let food = 0, n = 0, coast = false, minerals = 0, other = 0;
  aroundCell(cell, 2, (i) => {
    food += raceFood(race, world.biome[i], world.ley[i]); n++;
    if (world.ocean[i]) coast = true;
    const r = sim.resourceByCell.get(i);
    if (r && r.amount > 0) { if (RESOURCES[r.kind].mineral) minerals += RESOURCES[r.kind].value; else other += RESOURCES[r.kind].value; }
  });
  const h = RACES[race].habitat[world.biome[cell]];
  let s = (food / n) * 1.1 + h * 0.9;
  if (race !== 'merfolk') {
    if (world.dRiver[cell] < 2.5) s += race === 'human' ? 0.45 : race === 'lizardfolk' ? 0.35 : 0.18;
    if (coast) s += race === 'human' ? 0.28 : race === 'lizardfolk' || race === 'gnome' ? 0.22 : 0.06;
  }
  s += Math.min(0.5, minerals * (race === 'dwarf' ? 0.06 : 0.012) + other * 0.015);
  s -= sim.danger[cell] * (race === 'orc' || race === 'beastman' ? 0.5 : 1.1);
  return s;
}

export function spacingOk(sim, cell, minCells) {
  const x = (cell % GW + 0.5) * CELL, y = (((cell / GW) | 0) + 0.5) * CELL;
  return !sim.settlements.some((s) => s.state === 'alive' && Math.hypot(s.x - x, s.y - y) < minCells * CELL);
}

export function refreshLand(sim, s) {
  const { world } = sim;
  let k = 0, forest = [], coast = false;
  aroundCell(s.cell, 3, (i) => {
    let f = raceFood(s.race, world.biome[i], world.ley[i]);
    const r = sim.resourceByCell.get(i);
    if (r && (r.kind === 'basin' || r.kind === 'fish')) f += 0.5;
    k += f;
    if (isForestBiome(world.biome[i])) forest.push(i);
  });
  aroundCell(s.cell, 2, (i) => { if (world.ocean[i]) coast = true; });
  s.baseK = Math.max(220, k * 400);
  if (s.race !== 'merfolk' && world.dRiver[s.cell] < 2.5) s.baseK *= 1.18;
  s.forest = forest;
  s.port = coast && s.race !== 'merfolk';
  // ore close by feeds miners even where the fields are poor
  let ore = 0;
  aroundCell(s.cell, 3, (i) => { const r = sim.resourceByCell.get(i); if (r && r.amount > 0 && RESOURCES[r.kind].mineral) ore++; });
  if (ore && s.race !== 'elf' && s.race !== 'fae') s.baseK += Math.min(500, ore * 200);
}

// A settlement tells the world when its owner or its state changes, so lists of a realm's places can be kept
// ready instead of searched for on every call. The two fields live behind setters; everything else is plain.
export const placesClock = { n: 0 };
class Settlement {
  constructor(fields) {
    Object.defineProperty(this, '_r', { value: null, writable: true, enumerable: false });
    Object.defineProperty(this, '_s', { value: null, writable: true, enumerable: false });
    Object.assign(this, fields);
  }
  get realm() { return this._r; }
  set realm(v) { if (v !== this._r) { this._r = v; placesClock.n++; } }
  get state() { return this._s; }
  set state(v) { if (v !== this._s) { this._s = v; placesClock.n++; } }
  toJSON() { return { ...this, realm: this._r, state: this._s }; }
}

export function createSettlement(sim, { cell, race, realm, pop, type = 'town', name, founder }) {
  const { rng, world } = sim;
  const cx = (cell % GW + 0.5) * CELL, cy = (((cell / GW) | 0) + 0.5) * CELL;
  let x = cx, y = cy;
  for (let t = 0; t < 6; t++) {
    const px = cx + rng.range(-3, 3), py = cy + rng.range(-3, 3);
    const v = coastValue(world, px, py);
    if (race === 'merfolk' ? v < -0.012 : v > 0.012) { x = px; y = py; break; }
  }
  const s = new Settlement({
    id: sim.settlements.length, name: name || sim.namer.place(race), race, realm: realm.id, x, y, cell, pop, type, tier: 0,
    founded: sim.year, founder: founder || null, state: 'alive', stateYear: sim.year, cause: null, walls: 0, unrest: 4, stores: 0.4, damage: 0,
    religion: realm.religion, history: [], wonders: [], lastHarm: null, capital: false, cityAt: null,
  });
  s.tier = tierFor(pop);
  if (type === 'fort') s.walls = 2;
  else if (s.tier >= 2) s.walls = s.tier - 1;
  sim.settlements.push(s);
  refreshLand(sim, s);
  sim.version.places++;
  sim.territoryDirty = true;
  return s;
}

export const tierFor = (pop) => (pop >= TIER_POP[3] ? 3 : pop >= TIER_POP[2] ? 2 : pop >= TIER_POP[1] ? 1 : 0);

export function initRealms(sim) {
  const { rng, world } = sim;
  const capitals = [];
  const order = ['merfolk', 'fae', 'elf', 'dwarf', 'birdman', 'lizardfolk', 'gnome', 'beastman', 'orc', 'human'];
  const candidates = {};
  for (const race of order) {
    const hab = RACES[race].habitat;
    let list = [];
    for (let i = 0; i < N; i += 1) if (hab[world.biome[i]] >= 0.45 && ((i * 7919) % 5 === 0 || race === 'fae' || race === 'birdman' || race === 'lizardfolk')) list.push(i);
    if (list.length < 60) { list = []; for (let i = 0; i < N; i += 2) if (hab[world.biome[i]] > 0.05) list.push(i); }
    candidates[race] = rng.sample(list, 700).map((c) => ({ c, s: suitability(sim, race, c) })).filter((o) => o.s > 0)
      .map((o) => ({ ...o, s: o.s + rng.range(0, 0.35) })).sort((a, b) => b.s - a.s || a.c - b.c);
  }
  for (const race of order) {
    const def = RACES[race];
    const want = rng.int(def.realms[0], def.realms[1]);
    let made = 0;
    for (const gapCells of [30, 20, 13]) {
      for (const { c } of candidates[race]) {
        if (made >= want || (gapCells < 30 && made >= Math.max(2, def.realms[0]))) break;
        const x = c % GW, y = (c / GW) | 0;
        if (capitals.some((o) => Math.hypot((o % GW) - x, ((o / GW) | 0) - y) < gapCells)) continue;
        if (!spacingOk(sim, c, 6)) continue;
        capitals.push(c);
        made++;
        foundStartingRealm(sim, race, c);
      }
    }
  }
}

function foundStartingRealm(sim, race, cell) {
  const { rng } = sim;
  const def = RACES[race];
  const realm = createRealm(sim, { race });
  const capPop = race === 'human' ? rng.int(9000, 19000) : race === 'fae' ? rng.int(2200, 5000) : rng.int(3500, 10000);
  const cap = createSettlement(sim, { cell, race, realm, pop: capPop });
  cap.capital = true; cap.walls = Math.max(cap.walls, race === 'fae' ? 0 : 2);
  realm.capital = cap.id;
  const size = rng.int(def.size[0], def.size[1]);
  const mine = [cap];
  for (let k = 0; k < size; k++) {
    const from = rng.pick(mine);
    let best = -1, bs = 0.35;
    for (let t = 0; t < 90; t++) {
      const ang = rng.range(0, 6.283), d = rng.range(5, 13);
      const x = Math.round((from.cell % GW) + Math.cos(ang) * d), y = Math.round(((from.cell / GW) | 0) + Math.sin(ang) * d);
      if (x < 3 || y < 3 || x >= GW - 3 || y >= GH - 3) continue;
      const c = y * GW + x;
      const s = suitability(sim, race, c) + rng.range(0, 0.25);
      if (s > bs && spacingOk(sim, c, 5)) { bs = s; best = c; }
    }
    if (best < 0) continue;
    const roll = rng.next();
    const pop = roll < 0.4 ? rng.int(120, 480) : roll < 0.78 ? rng.int(520, 2300) : rng.int(2700, 7000);
    mine.push(createSettlement(sim, { cell: best, race, realm, pop }));
  }
  realm.name = nameRealm(sim, realm, cap);
  realmFounded(sim, realm, { initial: true });
}

export function nameRealm(sim, realm, cap) {
  const { rng, namer } = sim;
  const base = cap ? cap.name.replace(/^(New|Old|High|Far|Lower|Upper) /, '') : namer.place(realm.race);
  const word = () => namer.place(realm.race);
  const g = realm.gov;
  let place = rng.chance(0.5) ? word() : base;
  const choices = () => {
    if (g === 'Clan' || g === 'Pack-Clan') {
      const folk = sim.namer.house(g === 'Clan' ? 'orc' : 'beastman');
      return REALM_NAMES[g].map((p) => p.replace('%', p.startsWith('% ') ? folk : place));
    }
    return (REALM_NAMES[g] || ['Realm of %']).map((p) => p.replace('%', g === 'Free City' ? base : place));
  };
  let name = rng.pick(choices());
  // a name once used is never used again, even by a realm long dead
  for (let t = 0; sim.realms.some((r) => r !== realm && r.name === name); t++) {
    place = word();
    name = rng.pick(choices());
    if (t > 12) name = `${place} ${name}`;
  }
  return name;
}

// ---- ownership and destruction ----------------------------------------------
export function pickCapital(sim, realm) {
  const places = sim.placesOf(realm);
  if (!places.length) return null;
  const rank = { town: 0, post: 1, fort: 2 };
  places.sort((a, b) => rank[a.type] - rank[b.type] || b.pop - a.pop || a.id - b.id);
  for (const p of places) p.capital = false;
  places[0].capital = true;
  realm.capital = places[0].id;
  sim.version.places++;
  return places[0];
}

export function transfer(sim, s, to) {
  const from = sim.realms[s.realm];
  const wasCap = s.capital;
  s.realm = to.id;
  if (s.lost?.realm === to.id) s.lost = null; // back with its old masters
  s.capital = false;
  s.garrison = 0; // newly taken places stand almost empty until soldiers are sent
  s.unrest = Math.min(100, s.unrest + (to.race === s.race ? 22 : 40));
  if (to.race === 'undead' && s.race !== 'undead') {
    s.race = 'undead'; s.pop = Math.max(80, s.pop * 0.5); s.religion = to.religion; s.unrest = 0; refreshLand(sim, s);
  }
  if (wasCap && from.id !== to.id) pickCapital(sim, from);
  if (!sim.capital(to)) pickCapital(sim, to);
  sim.territoryDirty = true;
  sim.version.places++;
}

// obliterate: wiped off the face of the map. Otherwise ruins remain for a time.
export function destroy(sim, s, { cause, event = null, obliterate = false } = {}) {
  if (s.state !== 'alive') return;
  const realm = sim.realms[s.realm];
  s.state = obliterate ? 'gone' : 'ruin';
  s.stateYear = sim.year;
  s.cause = cause || 'abandonment';
  s.ruinFor = sim.rng.int(70, 220);
  const lost = Math.round(s.pop);
  s.pop = 0;
  s.garrison = 0; s.need = 0;
  if (s.capital) { s.capital = false; s.wasCapital = true; pickCapital(sim, realm); }
  for (const w of s.wonders) {
    const wonder = sim.wonders[w];
    if (wonder.alive) {
      wonder.alive = false; wonder.lostYear = sim.year;
      sim.log({ cat: 'legend', sub: 'wonder-lost', title: `The ${wonder.name} is lost`, text: `With the end of ${s.name}, the ${wonder.name} raised by ${wonder.builderName} was thrown down.`, settlements: [s.id], realms: [realm.id], causes: [event], importance: 4, fields: [['Wonder', wonder.name], ['Stood since', `Year ${wonder.year}`], ['Fate', cause || 'destroyed']] });
    }
  }
  realm.memory.lastLoss = { event, year: sim.year, reason: cause || 'abandonment' };
  sim.territoryDirty = true;
  sim.version.places++;
  return lost;
}

// ---- territory -----------------------------------------------------------------
const MAXR = 320;
// Territory spreads from every place over the ground, cheapest first. The queue is kept in plain typed arrays,
// each bucket first in, first out, so ties fall exactly as they always did.
let tq = { next: new Int32Array(1), cell: new Int32Array(1) };
const tHead = new Int32Array(MAXR + 1), tTail = new Int32Array(MAXR + 1);
let tHome = null;
export function computeTerritory(sim) {
  const { world, owner } = sim;
  const biome = world.biome, danger = sim.danger, sets = sim.settlements;
  const dist = sim.tDist || (sim.tDist = new Int16Array(N));
  const by = sim.cellSettlement || (sim.cellSettlement = new Int32Array(N));
  dist.fill(32000); by.fill(-1);
  if (!tHome) tHome = new Uint8Array(N);
  const home = tHome; // a neighbour, however mighty, never swallows the ground a settlement stands on
  const homes = [];
  tHead.fill(0); tTail.fill(0);
  let used = 1;
  const push = (d, c) => {
    if (used >= tq.cell.length) {
      const n = Math.max(1024, tq.cell.length * 2), nx = new Int32Array(n), nc = new Int32Array(n);
      nx.set(tq.next); nc.set(tq.cell); tq = { next: nx, cell: nc };
    }
    tq.cell[used] = c; tq.next[used] = 0;
    if (tTail[d]) tq.next[tTail[d]] = used; else tHead[d] = used;
    tTail[d] = used++;
  };
  // what each place's spread costs, worked out once per place rather than once per step
  const kind = new Int8Array(sets.length), habOf = new Array(sets.length);
  for (const s of sets) {
    if (s.state !== 'alive') continue;
    let r = 3.4 + 2.5 * Math.log2(1 + s.pop / 700);
    if (s.capital) r += 3.5;
    if (s.type === 'fort') r = Math.max(r, 7);
    if (s.type === 'post') r = Math.max(r, 6.5); // a claim reaches beyond the few who hold it
    if (s.race === 'merfolk') r *= 1.1;
    if (s.race === 'fae' || s.race === 'elf') r *= 0.95;
    const start = Math.max(0, Math.round(MAXR - Math.min(31, r) * 10));
    if (!home[s.cell]) { home[s.cell] = 1; homes.push(s.cell); }
    kind[s.id] = s.race === 'merfolk' ? 1 : s.race === 'dwarf' || s.race === 'birdman' ? 2 : 0;
    habOf[s.id] = RACES[s.race].habitat;
    if (start < dist[s.cell]) { dist[s.cell] = start; by[s.cell] = s.id; push(start, s.cell); }
  }
  for (let d = 0; d <= MAXR; d++) {
    for (let e = tHead[d]; e; e = tq.next[e]) {
      const c = tq.cell[e];
      if (dist[c] !== d) continue;
      const sid = by[c], kd = kind[sid], mer = kd === 1, hab = habOf[sid];
      const x = c % GW, y = (c / GW) | 0;
      for (let n = 0; n < 8; n++) {
        const nx = x + N8[n][0], ny = y + N8[n][1];
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx;
        const b = biome[j];
        const wet = isWaterBiome(b) && b !== B.LAKE;
        if (mer ? !wet : wet) continue;
        let cost = mer ? (b === B.DEEP ? 22 : b === B.OCEAN ? 13 : 9) : hab[b] > 0.5 ? 9 : 14;
        if (!mer && (b === B.MOUNTAIN || b === B.PEAK) && kd !== 2) cost = 24;
        if (!mer && (b === B.ICE || b === B.DESERT) && hab[b] < 0.3) cost = 19;
        if (danger[j] > 0.7) cost += 9;
        if (n >= 4) cost = (cost * 14) / 10;
        const nd = d + (cost | 0);
        if (nd <= MAXR && nd < dist[j] && !home[j]) { dist[j] = nd; by[j] = sid; push(nd, j); }
      }
    }
  }
  for (const c of homes) home[c] = 0;
  finishTerritory(sim);
}

// who owns each cell follows from the place that holds it; then the borders between realms
function finishTerritory(sim) {
  const owner = sim.owner, by = sim.cellSettlement, sets = sim.settlements;
  let changed = false;
  for (let i = 0; i < N; i++) {
    const o = by[i] >= 0 ? sets[by[i]].realm : -1;
    if (owner[i] !== o) { owner[i] = o; changed = true; }
  }
  // borders between realms
  const adj = new Map();
  const touch = (a, b) => {
    let m = adj.get(a);
    if (!m) adj.set(a, (m = new Map()));
    m.set(b, (m.get(b) || 0) + 1);
  };
  for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) {
    const i = y * GW + x, a = owner[i];
    if (a < 0) continue;
    const b1 = owner[i + 1], b2 = owner[i + GW];
    if (b1 >= 0 && a !== b1) { touch(a, b1); touch(b1, a); }
    if (b2 >= 0 && a !== b2) { touch(a, b2); touch(b2, a); }
  }
  sim.adj = adj;
  sim.territoryDirty = false;
  if (changed) sim.version.owner++;
}

// ---- yearly life -------------------------------------------------------------
export function refreshCache(sim) {
  const alive = sim.aliveSettlements();
  const grid = new Map();
  for (const s of alive) {
    const k = ((s.x / 80) | 0) + ((s.y / 80) | 0) * 100;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(s);
  }
  for (const s of alive) {
    let crowd = 0;
    const gx = (s.x / 80) | 0, gy = (s.y / 80) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      for (const o of grid.get(gx + dx + (gy + dy) * 100) || []) if (o !== s && Math.hypot(o.x - s.x, o.y - s.y) < 70) crowd++;
    }
    s.crowd = Math.pow(0.9, Math.min(crowd, 6));
  }
}

export function capacity(sim, s) {
  const realm = sim.realms[s.realm];
  let k = s.baseK * (s.crowd || 1);
  if (s.capital) k *= 1.65;
  if (s.port) k *= 1.14;
  if (s.type === 'fort') k *= 0.12;
  k *= 1 + 0.04 * (s.works || 0); // granaries, roads, markets and aqueducts
  if (realm.race !== 'undead') k *= 1 + 0.16 * (level(realm, TECH) - 0.3); // better tools and seed
  for (const w of s.wonders) if (sim.wonders[w].alive && !sim.wonders[w].damaged) k *= 1.22;
  k *= room(sim, realm);
  k *= 1 + Math.min(600, sim.year) * 0.00055;
  k *= 0.85 + (realm.stability / 100) * 0.3;
  return k;
}

export function harvest(sim) {
  const { rng, world } = sim;
  const byRealm = new Map();
  for (const s of sim.settlements) {
    if (s.state !== 'alive') continue;
    const realm = sim.realms[s.realm];
    if (s.race === 'undead') continue;
    const before = s.pop;
    let blight = 0, scorch = 0, flood = 0, n = 0;
    aroundCell(s.cell, 2, (i) => { blight += sim.blight[i]; scorch += sim.scorch[i]; flood += sim.flood[i]; n++; });
    blight /= n; scorch /= n; flood /= n;
    let H = 1.04 + (s.race === 'merfolk' ? 0 : sim.climateAt(s.x, s.y).harvest);
    const causes = [];
    const cl = sim.climateAt(s.x, s.y);
    if (cl.harvest < -0.15 && cl.event != null) causes.push(cl.event);
    H -= blight * 0.75 + scorch * (s.race === 'elf' || s.race === 'fae' ? 0.55 : 0.3) + flood * 0.25 + s.damage;
    if (s.lastHarm && sim.year - s.lastHarm.year <= 2) causes.push(s.lastHarm.event);
    H += 0.07 * grace(sim, realm, 'harvest');
    if (H < 0.9) H += 0.08 * grace(sim, realm, 'serpent');
    // storm gods calm the skies, sea gods fill the nets and nature gods mend scarred woods
    if (cl.harvest < 0) H += -cl.harvest * 0.3 * Math.min(1, grace(sim, realm, 'storm'));
    if (s.port || s.race === 'merfolk') H += 0.035 * grace(sim, realm, 'sea');
    if (scorch > 0) H += scorch * 0.18 * Math.min(1, grace(sim, realm, 'nature'));
    if (H < 0.95) H += weatherAt(sim, s); // a mage nearby turns the weather
    if (realm.curse && realm.curse.until > sim.year) { H -= 0.22; causes.push(realm.curse.event); }
    const food = capacity(sim, s) * clamp(H, 0.2, 1.2);
    s.output = output(sim, s).total;
    s.damage *= 0.55;
    const g = RACES[s.race].growth * (0.75 + realm.stability / 200) * births(sim, realm) * (1 + 0.1 * grace(sim, realm, 'love'));
    if (s.pop > food) {
      const deficit = (s.pop - food) / s.pop;
      if (H < 0.82 && deficit > 0.06) {
        const covered = Math.min(deficit, s.stores * 0.4);
        s.stores = Math.max(0, s.stores - covered * 2);
        const dead = Math.round(s.pop * Math.min(0.28, (deficit - covered) * 0.42));
        if (dead > 0) {
          s.pop -= dead;
          s.unrest = Math.min(100, s.unrest + (dead / (s.pop + dead)) * 190);
          const f = byRealm.get(realm.id) || { dead: 0, places: [], causes: [] };
          f.dead += dead; f.places.push({ s, dead }); f.causes.push(...causes);
          byRealm.set(realm.id, f);
        }
      } else s.pop -= s.pop * Math.min(0.02, deficit * 0.05);
    } else {
      s.pop += s.pop * g * (1 - s.pop / food) * 1.5 + (s.pop < 400 ? rng.int(0, 3) : 0);
      if (H > 1.0) s.stores = Math.min(1, s.stores + 0.12);
    }
    age(sim, s, before);
    // every people believes itself above the rest: those ruled by another people chafe
    if (s.race !== realm.race && realm.race !== 'undead') s.unrest = Math.min(100, s.unrest + 2.5 * RACES[realm.race].supremacy);
    s.unrest *= 0.9;
  }
  for (const [rid, f] of byRealm) {
    const realm = sim.realms[rid];
    realm.stability -= Math.min(14, (f.dead / (realm.population + 1)) * 160);
    if (f.dead < Math.max(180, realm.population * 0.015) || sim.recall(realm, 'famine', 3)) continue;
    f.places.sort((a, b) => b.dead - a.dead);
    const at = f.places[0].s;
    const causes = [...new Set(f.causes)].slice(0, 4);
    const why = causes.length ? ` It followed ${causes.slice(0, 2).map((c) => `“${sim.events[c].title}”`).join(' and ')}.` : ' The granaries had been left thin and the fields could not feed so many mouths.';
    const id = sim.log({
      cat: 'disaster', sub: 'famine', title: `Famine in ${realm.name}`,
      text: `Hunger gripped ${realm.name}. Some ${f.dead.toLocaleString('en-US')} perished, worst of all at ${at.name}.${why}`,
      settlements: f.places.slice(0, 5).map((p) => p.s.id), realms: [rid], causes, importance: f.dead > 3000 ? 4 : 3,
      fields: [['Disaster', 'Famine'], ['Scale', f.dead > 6000 ? 'Catastrophic' : f.dead > 2000 ? 'Severe' : 'Serious'], ['Victims', f.dead.toLocaleString('en-US')], ['Settlements stricken', String(f.places.length)], ['Worst hit', at.name]],
    });
    sim.remember(realm, 'famine', id, { dead: f.dead });
    for (const p of f.places) p.s.lastHarm = { event: id, year: sim.year };
  }
}

export function economy(sim) {
  const { rng, world } = sim;
  const pops = sim.aliveRealms();
  for (const realm of pops) {
    if (realm.race === 'undead') continue;
    const ruler = sim.ruler(realm);
    const temper = temperOf(sim, realm); // taxes, upkeep and spending are in finance.js
    if (ruler) {
      const drift = (ruler.greed - 0.5) * 4.2 - (ruler.wisdom - 0.5) * 2.6 + (realm.places > 10 ? 0.35 : -0.2) + temper.cor * 0.45 - 0.22 - 0.5 * grace(sim, realm, 'knowledge');
      realm.corruption = clamp(realm.corruption + drift, 0, 100);
    }
  }
  // mines are worked until the veins run dry
  for (const res of sim.feat.resources) {
    if (res.amount <= 0 || !RESOURCES[res.kind].mineral) continue;
    const o = sim.owner[res.cell];
    if (o < 0) continue;
    const realm = sim.realms[o];
    if (!realm.alive || realm.race === 'undead' || realm.race === 'fae' || realm.race === 'elf') continue;
    const rate = (realm.race === 'dwarf' ? 0.0075 : 0.0032) * (realm.race === 'gnome' ? 1.2 : 1);
    const taken = Math.max(0.15, res.max * rate);
    res.amount = Math.max(0, res.amount - taken);
    res.worked = realm.id;
    realm.mined = (realm.mined || 0) + earn(sim, realm, 'mines', (taken / res.max) * RESOURCES[res.kind].value * 22);
    if (res.amount <= 0 && RESOURCES[res.kind].value >= 5) {
      const near = sim.nearestSettlement(res.x, res.y, (s) => s.realm === o);
      sim.log({ cat: 'settlement', sub: 'depleted', title: `The ${res.vein || RESOURCES[res.kind].name} is exhausted`, text: `After years of digging, the miners of ${realm.name}${near ? ` at ${near.name}` : ''} brought up nothing but bare rock. The ${RESOURCES[res.kind].name.toLowerCase()} is gone.`, x: res.x, y: res.y, realms: [o], importance: 2, fields: [['Resource', RESOURCES[res.kind].name], ['Total extracted', `${res.max} ${RESOURCES[res.kind].unit}`]] });
    }
  }
  // woodcutters push back the forests around large towns
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || s.tier < 2 || !s.forest.length) continue;
    if (s.race !== 'human' && s.race !== 'orc' && s.race !== 'dwarf') continue;
    if (!rng.chance(0.035 * s.tier)) continue;
    const targets = s.forest.filter((i) => isForestBiome(world.biome[i]) && world.biome[i] !== B.ANCIENT && world.biome[i] !== B.ENCHANTED);
    if (!targets.length) continue;
    const cut = rng.sample(targets, rng.int(1, 3));
    for (const i of cut) { sim.cleared[i] = 1; world.biome[i] = world.temp[i] > 0.7 ? B.SAVANNA : B.GRASS; }
    sim.version.terrain++;
    refreshLand(sim, s);
    const offender = sim.realms[s.realm];
    const victim = sim.nearestSettlement(s.x, s.y, (o) => (o.race === 'elf' || o.race === 'fae') && o.realm !== s.realm, 150);
    if (victim) {
      const vr = sim.realms[victim.realm];
      const g = sim.grievance(vr, offender, 5, 'forest');
      if (g.value > 14 && (g.event == null || sim.year - g.year > 25)) {
        const id = sim.log({ cat: 'diplomacy', sub: 'protest', title: `${vr.name} condemns the felling near ${s.name}`, text: `The woodsmen of ${s.name} have been clearing old forest. Envoys of ${vr.name} warned ${offender.name} that the axes must stop.`, settlements: [s.id, victim.id], realms: [vr.id, offender.id], importance: 2, fields: [['Complaint', 'Forest clearing'], ['From', vr.name], ['Against', offender.name]] });
        g.event = id; g.year = sim.year;
      }
    }
  }
}

export function foundColony(sim, realm, source, cell, colonists, type = 'town') {
  source.pop = Math.max(60, source.pop - colonists);
  const ruin = sim.settlements.find((o) => o.state === 'ruin' && Math.hypot(o.x - (cell % GW + 0.5) * CELL, o.y - (((cell / GW) | 0) + 0.5) * CELL) < 32 && o.race !== 'undead');
  if (ruin && canLive(sim, realm.race, ruin.cell) && type !== 'fort' && spacingOk(sim, ruin.cell, 3)) {
    ruin.state = 'alive'; ruin.stateYear = sim.year; ruin.race = realm.race; ruin.realm = realm.id; ruin.pop = colonists; ruin.tier = 0; ruin.religion = realm.religion; ruin.unrest = 5; ruin.walls = 0; ruin.damage = 0; ruin.capital = false; ruin.wonders = []; ruin.type = type; ruin.garrison = 0; ruin.rootedAt = null; ruin.lastHarm = null;
    refreshLand(sim, ruin);
    sim.territoryDirty = true; sim.version.places++;
    sim.log({ cat: 'settlement', sub: 'resettled', title: `${ruin.name} rises from its ruins`, text: `Settlers from ${source.name} cleared the fallen stones of ${ruin.name} and lit its hearths again under the banner of ${realm.name}.`, settlements: [ruin.id, source.id], realms: [realm.id], importance: 2, fields: [['Settlers', String(colonists)], ['Fallen because of', ruin.cause || 'unknown']] });
    return ruin;
  }
  const s = createSettlement(sim, { cell, race: realm.race, realm, pop: colonists, type });
  return s;
}

// fortresses raised against hostile neighbours (claims on open land are staked in frontiers.js)
export function fortify(sim) {
  const { rng } = sim;
  let total = sim.aliveSettlements().length;
  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead' || total >= MAX_SETTLEMENTS) continue;
    if (realm.stability < 32 || realm.exhaustion > 40) continue;
    const places = sim.placesOf(realm);
    const temper = temperOf(sim, realm);
    // border forts against hostile neighbours
    if (afford(sim, realm, 180 * (realm.price || 1)) && total < MAX_SETTLEMENTS && rng.chance(0.025 * temper.fort) && places.filter((p) => p.type === 'fort').length < Math.ceil(places.length / 5)) {
      const neigh = sim.adj.get(realm.id);
      if (!neigh) continue;
      const foe = [...neigh.keys()].map((id) => sim.realms[id]).filter((o) => o.alive && sim.opinion(realm, o) < -18);
      if (!foe.length) continue;
      const target = sim.capital(rng.pick(foe));
      if (!target) continue;
      const src = places.filter((p) => p.type === 'town').sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))[0];
      if (!src || src.pop < 700) continue;
      let best = -1, bd = 1e9;
      for (let t = 0; t < 60; t++) {
        const x = Math.round((src.cell % GW) + rng.range(-10, 10)), y = Math.round(((src.cell / GW) | 0) + rng.range(-10, 10));
        if (x < 3 || y < 3 || x >= GW - 3 || y >= GH - 3) continue;
        const c = y * GW + x;
        if (sim.owner[c] !== realm.id || !canLive(sim, realm.race, c) || !spacingOk(sim, c, 4)) continue;
        const d = Math.hypot((x + 0.5) * CELL - target.x, (y + 0.5) * CELL - target.y);
        if (d < bd) { bd = d; best = c; }
      }
      if (best >= 0) {
        const f = createSettlement(sim, { cell: best, race: realm.race, realm, pop: 220, type: 'fort' });
        src.pop -= 220; spend(sim, realm, 'forts', 180 * (realm.price || 1)); total++;
        sim.log({ cat: 'settlement', sub: 'fort', title: `${realm.name} raises the fortress of ${f.name}`, text: `Wary of ${sim.realms[target.realm].name}, ${realm.name} garrisoned a new fortress at ${f.name}.`, settlements: [f.id], realms: [realm.id], importance: 1, fields: [['Garrison', '220'], ['Watching', sim.realms[target.realm].name]] });
      }
    }
  }
}

export function lifecycle(sim) {
  const { rng } = sim;
  for (const s of sim.settlements) {
    if (s.state === 'ruin') {
      if (sim.year - s.stateYear > s.ruinFor) { s.state = 'gone'; sim.version.places++; }
      continue;
    }
    if (s.state !== 'alive') continue;
    if (s.pop < 40) {
      const realm = sim.realms[s.realm];
      const cause = s.lastHarm && sim.year - s.lastHarm.year < 15 ? s.lastHarm.event : null;
      const id = sim.log({ cat: 'settlement', sub: 'abandoned', title: `${s.name} is abandoned`, text: `The last families left ${s.name}. Its roofs are falling in and the wild is creeping back.`, settlements: [s.id], realms: [realm.id], causes: [cause], importance: 2, fields: [['Founded', `Year ${s.founded}`]] });
      destroy(sim, s, { cause: 'abandonment', event: id });
      continue;
    }
    if (s.type !== 'town') continue;
    // tiers rise with growth and only fall after a real collapse
    let t = s.tier;
    while (t < 3 && s.pop >= TIER_POP[t + 1]) t++;
    while (t > 0 && s.pop < TIER_POP[t] * 0.72) t--;
    if (t !== s.tier) {
      const up = t > s.tier;
      s.tier = t;
      sim.version.places++;
      if (up && t >= 2) {
        s.walls = Math.max(s.walls, t - 1);
        if (t === 3 && s.cityAt == null) {
          s.cityAt = sim.year;
          sim.log({ cat: 'settlement', sub: 'city', title: `${s.name} grows into a ${tierName(s).toLowerCase()}`, text: `With more than ${Math.round(s.pop).toLocaleString('en-US')} souls within its bounds, ${s.name} now ranks among the great places of the world.`, settlements: [s.id], realms: [s.realm], importance: 2, fields: [['Population', Math.round(s.pop).toLocaleString('en-US')], ['Founded', `Year ${s.founded}`]] });
        }
      }
    }
    if (s.walls < s.tier - 1 && rng.chance(0.08)) s.walls++;
  }
}
