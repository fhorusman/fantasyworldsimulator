// Distance, terrain, supply and fleets: what an army, an envoy or a settler can actually reach.
//
// Basis: a lean pre-modern army makes about 20 km a day and far less when large; it carries about two
// weeks of food and otherwise lives off settled land or off supply by water; fleets are slow to gather.
import { GW, GH, N, CELL, B } from '../gen/constants.js';
import { level, TECH } from './crafts.js';
import { RACES } from './defs.js';
import { spend } from './finance.js';

const K = 4; // a travel block is 4 x 4 cells (40 km)
const MARCH = 20, SAIL = 110, SWIM = 60, ENVOY = 2.2; // km a day; envoys travel light
const EMBARK = 15; // days to gather ships and wait for wind
export const BERTHS = 14; // soldiers carried per ship
const CARRIED = 14; // days of food that march with the army

// how slow, how well fed and how deadly each kind of ground is: [march factor, forage, harshness]
export const GROUND = {
  GRASS: [1, 0.9, 1], BASIN: [1, 1.2, 1], STEPPE: [1, 0.45, 1.1], SAVANNA: [1.1, 0.55, 1.2], HILLS: [1.5, 0.6, 1.1], FOREST: [1.7, 0.45, 1.1], ANCIENT: [2.2, 0.35, 1.3], ENCHANTED: [2.1, 0.4, 1.3],
  TAIGA: [1.8, 0.25, 1.5], JUNGLE: [2.6, 0.3, 2], DESERT: [1.8, 0.06, 2.6], BADLANDS: [1.7, 0.15, 1.8], TUNDRA: [1.8, 0.1, 2], HIGHLAND: [2, 0.3, 1.4], MOUNTAIN: [3.2, 0.15, 1.9], PEAK: [5, 0.03, 3],
  CANYON: [2.8, 0.15, 1.7], SWAMP: [2.8, 0.25, 2], MANGROVE: [2.8, 0.3, 2], ICE: [3.5, 0.02, 3], VOLCANIC: [2.6, 0.1, 2.2], CALDERA: [4, 0.02, 2.5], WASTE: [1.8, 0.05, 2], LAKE: [2.4, 0.6, 1],
};
const WORD = {
  HILLS: 'hills', FOREST: 'forest', ANCIENT: 'ancient forest', ENCHANTED: 'enchanted forest', TAIGA: 'taiga', JUNGLE: 'jungle', DESERT: 'desert', BADLANDS: 'badlands', TUNDRA: 'tundra', HIGHLAND: 'highlands',
  MOUNTAIN: 'mountains', PEAK: 'mountains', CANYON: 'canyons', SWAMP: 'swamp', MANGROVE: 'swamp', ICE: 'ice', VOLCANIC: 'volcanic land', CALDERA: 'volcanic land', WASTE: 'wasteland',
};

// peoples at home in a landscape cross it faster and suffer less there
export const PROFILES = {
  foot: {},
  dwarf: { MOUNTAIN: 0.5, PEAK: 0.55, HIGHLAND: 0.55, CANYON: 0.55, HILLS: 0.65 },
  wood: { FOREST: 0.6, ANCIENT: 0.5, ENCHANTED: 0.5, TAIGA: 0.65, JUNGLE: 0.55 },
  steppe: { STEPPE: 0.7, BADLANDS: 0.65, SAVANNA: 0.75, HILLS: 0.75, GRASS: 0.8, DESERT: 0.8 },
  marsh: { SWAMP: 0.4, MANGROVE: 0.4, LAKE: 0.4, JUNGLE: 0.75 },
};
export const profileOf = (race) => (race === 'dwarf' ? 'dwarf' : race === 'elf' || race === 'fae' || race === 'beastman' ? 'wood' : race === 'orc' ? 'steppe' : race === 'lizardfolk' ? 'marsh' : race === 'birdman' ? 'air' : race === 'merfolk' ? 'swim' : 'foot');

const SEAFARING = { human: 1, gnome: 1.2, elf: 0.7, lizardfolk: 0.7, undead: 0.5, dwarf: 0.45, orc: 0.35, beastman: 0.25, birdman: 0.2, fae: 0.15, merfolk: 0 };
const SEAMANSHIP = { human: 1, gnome: 1.15, elf: 1.1, lizardfolk: 0.95, undead: 0.9, dwarf: 0.9, orc: 0.85, birdman: 0.85, beastman: 0.7, fae: 0.8, merfolk: 1.2 };

const fmt = (n) => Math.round(n).toLocaleString('en-US');

// ---- the travel network -------------------------------------------------------
function buildNetwork(world) {
  const node = new Int32Array(N).fill(-1);
  const nodes = [];
  const NAME = Object.keys(B);
  const nameOf = []; for (const k of NAME) nameOf[B[k]] = k;
  const isSea = (i) => world.h[i] < 0 && world.biome[i] !== B.LAKE && world.biome[i] !== B.ICE;
  const stack = [];
  // one node for each connected patch of land or water inside a block, so straits and isthmuses survive
  for (let by = 0; by < GH; by += K) for (let bx = 0; bx < GW; bx += K) {
    for (let y = by; y < Math.min(GH, by + K); y++) for (let x = bx; x < Math.min(GW, bx + K); x++) {
      const start = y * GW + x;
      if (node[start] >= 0) continue;
      const sea = isSea(start), id = nodes.length, cells = [];
      node[start] = id; stack.push(start);
      while (stack.length) {
        const i = stack.pop();
        cells.push(i);
        const cx = i % GW, cy = (i / GW) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < bx || ny < by || nx >= bx + K || ny >= by + K || nx >= GW || ny >= GH) continue;
          const j = ny * GW + nx;
          if (node[j] < 0 && isSea(j) === sea) { node[j] = id; stack.push(j); }
        }
      }
      let sx = 0, sy = 0, river = 0, forage = 0, harsh = 0, ice = 0;
      const ground = {};
      for (const i of cells) {
        sx += i % GW; sy += (i / GW) | 0;
        if (sea) { if (world.biome[i] === B.SEAICE) ice++; continue; }
        const g = nameOf[world.biome[i]];
        const info = GROUND[g] || [2, 0.2, 1.5];
        ground[g] = (ground[g] || 0) + 1;
        forage += info[1]; harsh += info[2];
        if (world.river[i]) river++;
      }
      const n = cells.length;
      nodes.push({ id, sea, x: (sx / n + 0.5) * CELL, y: (sy / n + 0.5) * CELL, ground, n, forage: sea ? 0 : forage / n + (river ? 0.2 : 0), harsh: sea ? 1 : harsh / n, river: river > 0, ice: ice / n, edges: [], shore: [] });
    }
  }
  const seen = new Set(), coasts = new Set();
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, a = node[i];
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= GW || ny >= GH) continue;
      const b = node[ny * GW + nx];
      if (a === b) continue;
      const key = a < b ? a * 65536 + b : b * 65536 + a;
      if (nodes[a].sea === nodes[b].sea) {
        if (seen.has(key)) continue;
        seen.add(key);
        const km = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y) || CELL;
        nodes[a].edges.push([b, km]); nodes[b].edges.push([a, km]);
      } else if (!coasts.has(key)) {
        coasts.add(key);
        const [land, sea] = nodes[a].sea ? [b, a] : [a, b];
        nodes[land].shore.push(sea);
      }
    }
  }
  for (const p of nodes) if (!p.sea) { if (p.shore.length) p.forage += 0.1; p.factor = {}; for (const [name, mods] of Object.entries(PROFILES)) { let f = 0; for (const g in p.ground) f += (GROUND[g]?.[0] ?? 2) * (mods[g] ?? 1) * p.ground[g]; p.factor[name] = (f / p.n) * (p.river ? 0.85 : 1); } }
  return { node, nodes, ...riverLayer(world, node, nodes) };
}

// navigable stretches of river: boats run downstream fast and upstream a little faster than walking; a
// waterfall or a trickle ends a stretch (goods and armies portage). Static, so it never needs refreshing.
export const ROAD_MUL = 0.55; // days on a built road, against open ground
const NAV_FLOW = 120, FALL = 0.07, DOWN = 0.4, UP = 0.85;
function riverLayer(world, node, nodes) {
  const runs = [], riverEdge = new Map();
  for (const r of world.rivers) {
    const c = r.cells, n = c.length, ok = new Uint8Array(n);
    for (let k = 0; k < n; k++) ok[k] = world.lake[c[k]] || world.ocean[c[k]] || r.flow[k] >= NAV_FLOW ? 1 : 0;
    for (let k = 0; k < n - 2; k++) if (world.h[c[k]] > 0.2 && world.h[c[k]] - Math.max(0, world.h[c[k + 2]]) > FALL) ok[k + 1] = 0; // rapids and falls
    let cur = [];
    for (let k = 0; k < n; k++) {
      if (ok[k]) cur.push(c[k]);
      else { if (cur.length >= 3) runs.push(cur); cur = []; }
    }
    if (cur.length >= 3) runs.push(cur);
  }
  for (const run of runs) for (let k = 1; k < run.length; k++) {
    const a = node[run[k - 1]], b = node[run[k]];
    if (a === b || nodes[a].sea || nodes[b].sea) continue;
    const kd = a * 65536 + b, ku = b * 65536 + a;
    riverEdge.set(kd, Math.min(riverEdge.get(kd) ?? 9, DOWN));
    riverEdge.set(ku, Math.min(riverEdge.get(ku) ?? 9, UP));
  }
  return { runs, riverEdge, roadNodes: new Map() };
}

// forget every cached way of travelling (a road opened or was lost)
// (ways at sea do not depend on roads or rivers, so the sea graph and fields from the open sea are kept)
export function forgetWays(sim) {
  const g = net(sim);
  for (const k of [...g.graphs.keys()]) if (k !== 'sea') g.graphs.delete(k);
  for (const k of [...g.fields.keys()]) if (!k.startsWith('sea:')) g.fields.delete(k);
  g.landings.clear(); g.envoys.clear(); g.envoyYear = -1; g.ways.clear();
}
export const net = (sim) => sim.net || (sim.net = Object.assign(buildNetwork(sim.world), { graphs: new Map(), fields: new Map(), harbours: new Map(), landings: new Map(), envoys: new Map(), envoyYear: -1, ways: new Map() }));

// edge costs are worked out once per way of travelling and kept in flat arrays
function graph(g, profile) {
  let G = g.graphs.get(profile);
  if (G) return G;
  const sea = profile === 'sea', unit = sea ? 0.25 : 20; // quarters of a km at sea, twentieths of a day on land
  const start = new Int32Array(g.nodes.length + 1);
  for (const p of g.nodes) start[p.id + 1] = start[p.id] + (p.sea === sea ? p.edges.length : 0);
  const to = new Uint16Array(start[g.nodes.length]), step = new Uint16Array(to.length);
  for (const p of g.nodes) {
    if (p.sea !== sea) continue;
    let k = start[p.id];
    for (const [j, km] of p.edges) {
      const q = g.nodes[j];
      to[k] = j;
      const lane = sea ? 1 : (g.riverEdge.get(p.id * 65536 + j) ?? 1) * (g.roadNodes.has(p.id) && g.roadNodes.has(j) ? ROAD_MUL : 1);
      step[k++] = Math.min(60000, Math.max(1, Math.round((sea ? km * (1 + q.ice * 3) : (km / MARCH) * (p.factor[profile] + q.factor[profile]) / 2 * lane) * unit)));
    }
  }
  G = { start, to, step, unit };
  g.graphs.set(profile, G);
  return G;
}

// shortest ways from one node to all others of the same kind, filled bucket by bucket
const head = new Int32Array(65536);
let link = new Int32Array(1), item = new Int32Array(1);
function field(sim, from, profile) {
  const g = net(sim);
  const key = `${profile}:${from}`;
  let f = g.fields.get(key);
  if (f) { g.fields.delete(key); g.fields.set(key, f); return f; }
  const { start, to, step, unit } = graph(g, g.nodes[from].sea ? 'sea' : profile);
  const cost = new Uint16Array(g.nodes.length).fill(65535), parent = new Uint16Array(g.nodes.length);
  if (link.length <= to.length + 1) { link = new Int32Array(to.length + 2); item = new Int32Array(to.length + 2); }
  head.fill(0);
  cost[from] = 0; parent[from] = from; head[0] = 1; item[1] = from; link[1] = 0;
  let used = 2, pending = 1;
  for (let c = 0; pending > 0 && c < 65000; c++) {
    for (let e = head[c]; e; e = link[e]) {
      const i = item[e];
      pending--;
      if (cost[i] !== c) continue;
      for (let k = start[i], end = start[i + 1]; k < end; k++) {
        const j = to[k], d = c + step[k];
        if (d < cost[j] && d < 65000) { cost[j] = d; parent[j] = i; item[used] = j; link[used] = head[d]; head[d] = used++; pending++; }
      }
    }
  }
  f = { cost, parent, unit };
  g.fields.set(key, f);
  if (g.fields.size > 500) g.fields.delete(g.fields.keys().next().value); // each field holds about 45 KB
  return f;
}
const valueOf = (f, j) => (f.cost[j] === 65535 ? Infinity : f.cost[j] / f.unit);
const trace = (f, to) => { const out = [to]; let i = to; for (let k = 0; k < 4000 && f.parent[i] !== i; k++) { i = f.parent[i]; out.push(i); } return out.reverse(); };

// the stretch of open water in front of a coastal place
function harbour(sim, cell) {
  const g = net(sim);
  let h = g.harbours.get(cell);
  if (h !== undefined) return h;
  h = -1;
  const x = cell % GW, y = (cell / GW) | 0;
  for (let r = 0; r <= 3 && h < 0; r++) for (let dy = -r; dy <= r && h < 0; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
    const n = g.node[ny * GW + nx];
    if (g.nodes[n].sea) { h = n; break; }
  }
  g.harbours.set(cell, h);
  return h;
}

// beaches within reach of a target: [sea node, days inland, land node]
function landings(sim, to, profile) {
  const g = net(sim);
  const key = `${profile}:${to}`;
  let l = g.landings.get(key);
  if (l) return l;
  const f = field(sim, to, profile);
  l = [];
  for (const p of g.nodes) {
    if (p.sea || !p.shore.length) continue;
    const d = valueOf(f, p.id);
    if (d <= 45) for (const s of p.shore) l.push([s, d + 1, p.id]);
  }
  l.sort((a, b) => a[1] - b[1]);
  if (l.length > 90) l = l.filter((_, i) => i < 30 || i % Math.ceil((l.length - 30) / 60) === 0);
  g.landings.set(key, l);
  if (g.landings.size > 900) g.landings.delete(g.landings.keys().next().value);
  return l;
}

const point = (sim, id) => { const p = net(sim).nodes[id]; return [p.x, p.y]; };

// ---- navies -------------------------------------------------------------------
export const portsOf = (sim, realm) => sim.placesOf(realm).filter((s) => s.port);
const dockTarget = (realm, ports) => Math.round(ports.reduce((t, s) => t + s.pop, 0) * SEAFARING[realm.race] / 110);
export const hasNavy = (realm) => realm.race === 'merfolk' || (realm.ships || 0) >= 6;
export const fleetPower = (sim, realm) => (realm.race === 'merfolk' ? realm.population * RACES.merfolk.mob / BERTHS : realm.ships || 0) * SEAMANSHIP[realm.race] * (0.92 + 0.28 * level(realm, TECH)); // better hulls and rigging

export function initNavies(sim) {
  for (const r of sim.aliveRealms()) r.ships = dockTarget(r, portsOf(sim, r));
}

export function navies(sim) {
  for (const r of sim.aliveRealms()) {
    if (r.race === 'merfolk') continue;
    const ports = portsOf(sim, r);
    r.ships = r.ships || 0;
    if (!ports.length) { r.ships = Math.floor(r.ships * 0.5); continue; }
    const want = dockTarget(r, ports);
    const had = r.ships >= 6;
    if (r.ships < want) {
      const hull = 1.5 * (r.price || 1); // shipwrights are paid from the treasury
      const build = Math.min(want - r.ships, Math.max(1, Math.ceil(want * 0.14)), Math.floor(Math.max(0, r.treasury) * 0.4 / hull));
      if (build > 0) { r.ships += build; spend(sim, r, 'navy', build * hull); }
    } else if (r.ships > want * 1.3) r.ships = Math.ceil(r.ships * 0.95); // hulls rot without crews
    if (!had && r.ships >= 6 && sim.year > 5 && !r.sailed) {
      r.sailed = sim.year;
      sim.log({ cat: 'diplomacy', sub: 'navy', title: `${r.name} puts a fleet to sea`, text: `Shipwrights of ${ports[0].name} have given ${r.name} its first true fleet. Far shores are now within its reach.`, settlements: [ports[0].id], realms: [r.id], importance: 2, fields: [['Fleet', `${r.ships} ships`], ['Can carry', `${fmt(r.ships * BERTHS)} soldiers`]] });
    }
  }
}

// a realm that breaks away takes the ships of its own harbours with it
export function splitFleet(sim, from, to) {
  const weigh = (r) => portsOf(sim, r).reduce((t, s) => t + s.pop, 0);
  const mine = weigh(to), rest = weigh(from);
  const n = mine ? Math.round((from.ships || 0) * (mine / (mine + rest))) : 0;
  from.ships = (from.ships || 0) - n; to.ships = n;
}

export function loseShips(realm, n) { if (realm.race !== 'merfolk') realm.ships = Math.max(0, Math.round((realm.ships || 0) - n)); }

// ---- travel -------------------------------------------------------------------
// the quickest way from a settlement to another place for this realm; null when there is none
// no party moves faster than this, whatever the grid says: short hops inside one travel block, roads and fast
// envoys stack up otherwise. km a day: [army, envoy]
const TOP = { march: [36, 60], swim: [60, 80], air: [50, 95], sea: [110, 130] };
// Ways are remembered until a road opens or closes. A way depends only on the traveller's kind, its fleet, its
// ports (when it may sail), the two ends and the network, so the key holds exactly those.
const endKey = (sim, p) => (p.id != null && sim.settlements[p.id] === p ? p.id : `${p.x},${p.y},${p.cell},${p.port ? 1 : 0}`);
export const wayStats = { calls: 0, hits: 0 };
export function travel(sim, realm, from, to, opts = {}) {
  const g = net(sim);
  const sail = opts.sail ?? hasNavy(realm);
  let key = `${profileOf(realm.race)}|${sail ? 1 : 0}|${opts.envoy ? 1 : 0}|${opts.quick ? 1 : 0}|${endKey(sim, from)}|${endKey(sim, to)}`;
  if (sail) key += '|' + portsOf(sim, realm).map((p) => p.id).join(',');
  wayStats.calls++;
  if (g.ways.has(key)) { wayStats.hits++; const w = g.ways.get(key); return w && { ...w }; }
  const t = routeCapped(sim, realm, from, to, { ...opts, sail });
  g.ways.set(key, t);
  if (g.ways.size > 20000) g.ways.clear();
  return t && { ...t };
}
function routeCapped(sim, realm, from, to, opts) {
  const t = route(sim, realm, from, to, opts);
  if (t) {
    const top = (TOP[t.mode] || TOP.march)[opts.envoy ? 1 : 0];
    if (t.km / t.days > top) { const k = (t.km / top) / t.days; t.days *= k; t.landDays *= k; }
  }
  return t;
}
function route(sim, realm, from, to, { sail = hasNavy(realm), envoy = false, quick = false } = {}) {
  const g = net(sim);
  const profile = profileOf(realm.race);
  const a = g.node[from.cell], b = g.node[to.cell];
  const straight = Math.hypot(from.x - to.x, from.y - to.y);
  const pace = envoy ? ENVOY : 1;

  if (profile === 'air') {
    // wings cross any ground, but only narrow water without a fleet to rest upon
    let wet = 0, longest = 0;
    const steps = Math.max(2, Math.ceil(straight / 40));
    for (let k = 1; k < steps; k++) {
      const x = from.x + ((to.x - from.x) * k) / steps, y = from.y + ((to.y - from.y) * k) / steps;
      const n = g.nodes[g.node[Math.min(GH - 1, Math.floor(y / CELL)) * GW + Math.min(GW - 1, Math.floor(x / CELL))]];
      wet = n.sea ? wet + straight / steps : 0; longest = Math.max(longest, wet);
    }
    if (longest > 170 && !sail) return null;
    const days = straight / (MARCH * 2.2 * pace);
    return { days, km: straight, landDays: days, seaKm: longest, mode: 'air', nodes: [], path: [[from.x, from.y], [to.x, to.y]] };
  }

  if (profile === 'swim') {
    const start = g.nodes[a].sea ? a : harbour(sim, from.cell);
    if (start < 0) return null;
    const f = field(sim, start, 'sea');
    if (g.nodes[b].sea) {
      const km = valueOf(f, b);
      if (!isFinite(km)) return null;
      const days = km / (SWIM * pace);
      const nodes = trace(f, b);
      return { days, km, landDays: 0, seaKm: km, mode: 'swim', nodes, path: [[from.x, from.y], ...nodes.map((i) => point(sim, i)), [to.x, to.y]] };
    }
    let best = null;
    for (const [s, inland, ln] of landings(sim, b, 'foot')) {
      if (inland > 5) break; // the sea folk cannot march far from water
      const km = valueOf(f, s);
      if (!isFinite(km)) continue;
      const days = km / (SWIM * pace) + inland / pace;
      if (!best || days < best.days) best = { days, km: km + inland * MARCH * 0.7, seaKm: km, landDays: inland, s, ln };
    }
    if (!best) return null;
    const nodes = trace(f, best.s);
    return { ...best, mode: 'swim', nodes, path: [[from.x, from.y], ...nodes.map((i) => point(sim, i)), point(sim, best.ln), [to.x, to.y]] };
  }

  const wetTarget = g.nodes[b].sea;
  let land = null;
  if (!wetTarget && !g.nodes[a].sea) {
    const f = field(sim, a, profile);
    const d = a === b ? straight / MARCH : valueOf(f, b);
    if (isFinite(d)) land = { days: d / pace, km: 0, landDays: d / pace, seaKm: 0, mode: 'march', f };
  }
  let sea = null;
  // sail when there is no road, or when the road is long enough for the sea to be worth trying
  if (sail && (!land || land.days > 22 / pace)) {
    const ports = (from.port ? [from] : []).concat(portsOf(sim, realm).filter((p) => p !== from).sort((p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y)).slice(0, 2));
    const beaches = wetTarget ? [[b, 0, b]] : landings(sim, b, profile);
    for (const port of ports) {
      const start = harbour(sim, port.cell);
      if (start < 0) continue;
      const toPort = port === from ? 0 : valueOf(field(sim, a, profile), g.node[port.cell]);
      if (!isFinite(toPort) || toPort > 40) continue;
      const f = field(sim, start, 'sea');
      for (const [s, inland, ln] of beaches) {
        const km = valueOf(f, s);
        if (!isFinite(km) || km < 30 && !wetTarget) continue;
        const days = (toPort + km / SAIL + (quick ? 4 : EMBARK) + inland) / pace; // a raiding party takes to its boats at once
        if (!sea || days < sea.days) sea = { days, landDays: (toPort + inland) / pace, seaKm: km, mode: 'sea', port, s, ln, f };
      }
    }
  }
  if (sea && (!land || sea.days < land.days * 0.85)) {
    const nodes = trace(sea.f, sea.s);
    const path = [[from.x, from.y], [sea.port.x, sea.port.y], ...nodes.map((i) => point(sim, i)), ...(wetTarget ? [] : [point(sim, sea.ln)]), [to.x, to.y]];
    return { days: sea.days, km: sea.seaKm + sea.landDays * pace * MARCH * 0.7, landDays: sea.landDays, seaKm: sea.seaKm, mode: 'sea', port: sea.port, nodes, path };
  }
  if (!land) return null;
  const nodes = a === b ? [a] : trace(land.f, b);
  const path = [[from.x, from.y], ...nodes.slice(1, -1).map((i) => point(sim, i)), [to.x, to.y]];
  let km = 0; for (let i = 1; i < path.length; i++) km += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return { days: land.days, km: Math.max(km, straight), landDays: land.landDays, seaKm: 0, mode: 'march', nodes, path };
}

export function routeText(sim, t) {
  const g = net(sim);
  const days = Math.max(1, Math.round(t.days));
  const head = `${fmt(t.km)} km, ${days} day${days === 1 ? '' : 's'}`;
  if (t.mode === 'air') return `${head} on the wing`;
  if (t.mode === 'swim') return `${head} through the sea${t.landDays > 0 ? ', then ashore' : ''}`;
  if (t.mode === 'sea') return `${head}: ${fmt(t.seaKm)} km by ship from ${t.port.name}${t.landDays > 2 ? ` and ${Math.round(t.landDays)} days on foot` : ''}`;
  const tally = {};
  for (const i of t.nodes) { const p = g.nodes[i]; for (const k in p.ground) if (WORD[k]) tally[WORD[k]] = (tally[WORD[k]] || 0) + p.ground[k]; }
  const total = t.nodes.reduce((s, i) => s + g.nodes[i].n, 0) || 1;
  const hard = Object.entries(tally).filter(([, v]) => v / total > 0.18).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
  return `${head} overland${hard.length ? ` through ${hard.join(' and ')}` : ''}`;
}

// ---- campaigns ----------------------------------------------------------------
const SEASON = { normal: 75, nomad: 110, crusade: 160, undead: 240, relief: 75, raid: 32 };

// Can this realm bring `men` from `from` to fight at `to`, and how many would arrive?
export function campaign(sim, realm, from, to, men, { kind = 'normal' } = {}) {
  if (!from || !to) return { ok: false, why: 'it has nowhere to march from' };
  const mer = realm.race === 'merfolk', deep = to.race === 'merfolk';
  // under the waves only amphibious or arcane peoples can follow, and only into the shallows
  const divers = realm.race === 'lizardfolk' || realm.race === 'gnome' || realm.race === 'fae';
  if (deep && !mer && !(divers && sim.world.h[to.cell] > -0.1 && hasNavy(realm))) return { ok: false, why: 'it has no way to fight beneath the sea', deep: true };
  const t = travel(sim, realm, from, to, { quick: kind === 'raid' });
  if (!t) return { ok: false, why: mer ? 'it lies too far from any water' : hasNavy(realm) ? 'no road or sea lane leads there' : 'the sea lies between and it has no navy' };
  const season = SEASON[realm.race === 'undead' ? 'undead' : kind === 'normal' && (realm.horde || realm.race === 'orc') ? 'nomad' : kind];
  const skill = realm.race === 'undead' ? 0.3 : level(realm, TECH); // wagons, road-craft and siege trains
  if (t.days > season * (0.93 + 0.23 * skill)) return { ok: false, why: `${Math.round(t.days)} days away, longer than a campaign can last`, travel: t };
  const g = net(sim);
  let forage = 0, harsh = 0, n = 0;
  if (t.mode === 'march') for (const i of t.nodes) { forage += g.nodes[i].forage; harsh += g.nodes[i].harsh; n++; }
  forage = n ? forage / n : t.mode === 'march' ? 0.6 : 0.65;
  harsh = n ? harsh / n : 1.1;
  if (t.mode === 'march' && (profileOf(realm.race) === 'steppe' || realm.race === 'dwarf' || realm.race === 'beastman')) harsh = 1 + (harsh - 1) * 0.5;
  const beyond = Math.max(0, t.landDays - CARRIED);
  const dead = realm.race === 'undead';
  let capacity = dead ? 1e7 : (2500 + 22000 * Math.min(1.2, forage) + Math.min(2500, realm.treasury) * 5) * (0.88 + 0.4 * skill) / (1 + beyond / 18);
  if (t.mode === 'sea') capacity = Math.min(capacity * 1.3, (realm.ships || 0) * BERTHS);
  const send = Math.max(0, Math.min(men, Math.round(capacity)));
  const attrition = dead ? t.days * 0.0003 : 1 - Math.exp(-(t.landDays * 0.0018 * harsh + (t.seaKm / SAIL) * 0.002 + beyond * 0.004 * Math.max(0.1, 1 - forage)) * (1.12 - 0.4 * skill));
  const arrive = Math.round(send * (1 - attrition));
  const supply = dead ? 'Needs none' : t.landDays <= CARRIED ? 'Well supplied' : send < men * 0.6 ? 'Starved of supply' : forage > 0.55 ? 'Living off the land' : 'Strained';
  const ok = arrive >= 20 && (send >= men * 0.08 || send >= 150);
  return { ok, why: ok ? '' : t.mode === 'sea' && (realm.ships || 0) * BERTHS < 150 ? 'its fleet is too small to carry an army' : 'an army could not be fed on that road', travel: t, days: t.days, send, arrive, lost: send - arrive, attrition, supply, text: routeText(sim, t) };
}

// the best way for realm A to get at realm D at all: tries the nearest enemy places and the capital
export function approach(sim, A, D, { kind = 'normal', men = null, targets = 4 } = {}) {
  const mine = sim.placesOf(A), theirs = sim.placesOf(D);
  if (!mine.length || !theirs.length) return { ok: false, why: 'there is no one to fight' };
  const army = men ?? Math.max(60, Math.round((A.soldiers ?? A.population * (RACES[A.race].mob || 0.05)) * 0.45));
  const pairs = [];
  for (const t of theirs) {
    let from = null, d = 1e9;
    for (const s of mine) { const v = Math.hypot(s.x - t.x, s.y - t.y); if (v < d) { d = v; from = s; } }
    pairs.push({ t, from, d });
  }
  pairs.sort((a, b) => a.d - b.d || a.t.id - b.t.id);
  const pick = pairs.slice(0, targets);
  const cap = pairs.find((p) => p.t.id === D.capital);
  if (cap && !pick.includes(cap)) pick.push(cap);
  if (pick[0].d > 3600) return { ok: false, why: 'it is half a world away' };
  let best = null, why = null;
  for (const p of pick) {
    const c = campaign(sim, A, p.from, p.t, army, { kind });
    if (!c.ok) { why = why || c.why; continue; }
    const score = c.arrive / (1 + c.days / 30);
    if (!best || score > best.score) best = { ...c, score, from: p.from, target: p.t, share: c.arrive / army };
  }
  return best || { ok: false, why: why || 'no road leads there' };
}

// how long an embassy or caravan needs between two capitals; null when neither side can make the trip
export function envoy(sim, a, b) {
  const g = net(sim);
  if (g.envoyYear !== sim.year) { g.envoys.clear(); g.envoyYear = sim.year; }
  const key = a.id < b.id ? a.id * 4096 + b.id : b.id * 4096 + a.id;
  if (g.envoys.has(key)) return g.envoys.get(key);
  const [p, q] = a.id < b.id ? [a, b] : [b, a];
  const P = sim.capital(p) || sim.placesOf(p)[0], Q = sim.capital(q) || sim.placesOf(q)[0];
  let best = null;
  if (P && Q && Math.hypot(P.x - Q.x, P.y - Q.y) < 3600) {
    const one = travel(sim, p, P, Q, { envoy: true });
    const two = !one || hasNavy(q) !== hasNavy(p) ? travel(sim, q, Q, P, { envoy: true }) : null;
    const t = one && two ? (one.days <= two.days ? one : two) : one || two;
    if (t) best = { days: t.days, km: t.km, mode: t.mode, text: routeText(sim, t), path: t.path };
  }
  g.envoys.set(key, best);
  return best;
}

// can a party from this settlement walk, or sail, to a patch of ground?
export function canSettle(sim, realm, from, cell) {
  const g = net(sim);
  const a = g.node[from.cell], b = g.node[cell];
  if (realm.race === 'merfolk') return g.nodes[b].sea;
  if (g.nodes[b].sea) return false;
  if (sim.world.landmass.id[from.cell] === sim.world.landmass.id[cell]) return true;
  const t = travel(sim, realm, from, { cell, x: (cell % GW + 0.5) * CELL, y: (((cell / GW) | 0) + 0.5) * CELL });
  return !!t && t.days < 90;
}
