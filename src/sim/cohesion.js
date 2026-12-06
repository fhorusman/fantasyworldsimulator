// Cohesion: does a realm hold together as one connected piece, or lie scattered in spots?
// A realm's places are grouped into clusters: ground held in one piece, or joined by the realm's own
// roads, navigable rivers and port chains. The cluster with the capital is the core; the rest are
// detached. Scattered realms want union: they raise roads, and they go to war for the foreign town that
// stands in the way (link) or that sits ringed by their own lands (enclave).
import { clamp } from '../core/rng.js';
import { GW, GH, N, CELL } from '../gen/constants.js';
import { hasNavy, travel, net } from './logistics.js';
import { roadLinks, riverLinks } from './roads.js';

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const PORT_HOP = 240; // km between ports that still count as one chain
const SMALL = 700; // a piece of ground this small can be an enclave
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// ---- pieces of ground ----------------------------------------------------------
// every connected patch of one realm's ground gets a number; for small patches, who stands around them
function label(sim) {
  const { owner, world } = sim;
  const U = sim.union;
  const comp = U.comp;
  comp.fill(-1);
  const size = [], realm = [], stack = [];
  for (let i = 0; i < N; i++) {
    if (owner[i] < 0 || comp[i] >= 0) continue;
    const id = size.length, o = owner[i];
    let n = 0;
    comp[i] = id; stack.push(i);
    while (stack.length) {
      const c = stack.pop(); n++;
      const x = c % GW, y = (c / GW) | 0;
      for (let k = 0; k < 8; k++) {
        const nx = x + N8[k][0], ny = y + N8[k][1];
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx;
        if (comp[j] < 0 && owner[j] === o) { comp[j] = id; stack.push(j); }
      }
    }
    size.push(n); realm.push(o);
  }
  // who borders each small patch
  const edge = new Map();
  for (let i = 0; i < N; i++) {
    const c = comp[i];
    if (c < 0 || size[c] > SMALL) continue;
    const x = i % GW, y = (i / GW) | 0;
    for (let k = 0; k < 4; k++) {
      const nx = x + N4[k][0], ny = y + N4[k][1];
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (owner[j] === owner[i]) continue;
      const key = owner[j] >= 0 ? owner[j] : world.h[j] < 0 ? -2 : -1; // -2 sea, -1 open land
      let m = edge.get(c);
      if (!m) edge.set(c, m = new Map());
      m.set(key, (m.get(key) || 0) + 1);
    }
  }
  U.size = size; U.realmOf = realm; U.edge = edge; U.ownerVersion = sim.version.owner;
}

// ---- union-find over patches ------------------------------------------------------
const find = (p, a) => { while (p[a] !== a) { p[a] = p[p[a]]; a = p[a]; } return a; };
const join = (p, a, b) => { if (a < 0 || b < 0) return; a = find(p, a); b = find(p, b); if (a !== b) p[b] = a; };

export function init(sim) {
  sim.union = { comp: new Int32Array(N), size: [], realmOf: [], edge: new Map(), ownerVersion: -1, motives: new Map(), by: new Map(), links: { road: 0, river: 0, port: 0 }, tally: { link: 0, enclave: 0, roads: 0, tunnels: 0 } };
}

// ---- the yearly measure -----------------------------------------------------------
export function measure(sim) {
  if (!sim.union) init(sim);
  const U = sim.union;
  if (U.ownerVersion !== sim.version.owner) label(sim); // patches follow from ownership alone
  const parent = Array.from({ length: U.size.length }, (_, i) => i);
  const rivers = riverLinks(sim, U.comp), roads = roadLinks(sim);
  for (const [a, b] of rivers) join(parent, a, b);
  for (const [a, b] of roads) join(parent, U.comp[a.cell], U.comp[b.cell]);
  U.links.road = roads.length; U.links.river = rivers.length;
  const places = new Map();
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || s.realm < 0) continue;
    if (!places.has(s.realm)) places.set(s.realm, []);
    places.get(s.realm).push(s);
  }
  U.by.clear();
  let ports = 0;
  for (const realm of sim.aliveRealms()) {
    const mine = places.get(realm.id) || [];
    if (!mine.length) continue;
    // ports of one realm that lie within a hop of each other make a chain, if the realm has ships
    if (realm.race === 'merfolk' || hasNavy(realm)) {
      const pt = mine.filter((s) => s.port);
      for (let i = 0; i < pt.length; i++) for (let j = i + 1; j < pt.length; j++) {
        if (Math.hypot(pt[i].x - pt[j].x, pt[i].y - pt[j].y) <= PORT_HOP && find(parent, U.comp[pt[i].cell]) !== find(parent, U.comp[pt[j].cell])) { join(parent, U.comp[pt[i].cell], U.comp[pt[j].cell]); ports++; }
      }
    }
  }
  U.links.port = ports;
  for (const realm of sim.aliveRealms()) {
    const mine = places.get(realm.id) || [];
    if (!mine.length) continue;
    const cap = sim.settlements[realm.capital];
    const coreRoot = cap && cap.state === 'alive' && cap.realm === realm.id && U.comp[cap.cell] >= 0 ? find(parent, U.comp[cap.cell]) : -1;
    const groups = new Map();
    for (const s of mine) {
      const c = U.comp[s.cell];
      const root = c >= 0 ? find(parent, c) : -1000 - s.id;
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(s);
    }
    const clusters = [], pop = mine.reduce((t, s) => t + s.pop, 0) || 1;
    let detached = 0, detachedPop = 0;
    for (const [root, list] of groups) {
      const core = root === coreRoot;
      const p = list.reduce((t, s) => t + s.pop, 0);
      for (const s of list) {
        if (core || mine.length < 2) s.detached = 0; else { s.detached = (s.detached || 0) + 1; detached++; detachedPop += s.pop; }
      }
      clusters.push({ root, core, places: list.map((s) => s.id), pop: p, years: core ? 0 : Math.max(...list.map((s) => s.detached || 0)) });
    }
    U.by.set(realm.id, { clusters, detached, share: detachedPop / pop, scattered: clusters.length > 1 });
    realm.scatter = { pieces: clusters.length, detached, share: detachedPop / pop };
  }
}

// ---- what scattered and ringed realms want ----------------------------------------
export function motives(sim) {
  const U = sim.union;
  U.motives.clear();
  const g = net(sim);
  const add = (A, m) => { if (!U.motives.has(A)) U.motives.set(A, []); U.motives.get(A).push(m); };
  const seen = new Set();
  // link: a foreign town stands between a realm's core and a piece of it
  for (const [aid, info] of U.by) {
    if (!info.scattered) continue;
    const A = sim.realms[aid];
    if (!A.alive || A.race === 'merfolk' || A.race === 'undead' || A.dominion) continue;
    const core = info.clusters.find((c) => c.core);
    if (!core) continue;
    const corePlaces = core.places.map((i) => sim.settlements[i]);
    for (const c of info.clusters) {
      if (c.core || !c.places.length) continue;
      const mine = c.places.map((i) => sim.settlements[i]).sort((a, b) => b.pop - a.pop);
      const q = mine[0];
      let p = null, d = 1e9;
      for (const s of corePlaces) { const v = Math.hypot(s.x - q.x, s.y - q.y); if (v < d) { d = v; p = s; } }
      if (!p || d > 900) continue;
      const way = travel(sim, A, p, q);
      if (!way || way.mode !== 'march') continue;
      // count the foreign towns whose ground the road would cross
      const tally = new Map();
      let foreign = 0;
      for (const i of way.nodes.slice(1, -1)) {
        const nd = g.nodes[i];
        const cell = Math.min(GH - 1, Math.floor(nd.y / CELL)) * GW + Math.min(GW - 1, Math.floor(nd.x / CELL));
        const o = sim.owner[cell];
        if (o < 0 || o === aid) continue;
        foreign++;
        const sid = sim.cellSettlement[cell];
        const s = sid >= 0 ? sim.settlements[sid] : null;
        if (s && s.state === 'alive' && s.realm === o) tally.set(s.id, (tally.get(s.id) || 0) + 1);
      }
      if (!foreign || foreign > 4 || !tally.size) continue;
      const best = [...tally.entries()].sort((a, b) => b[1] - a[1] || sim.settlements[b[0]].pop - sim.settlements[a[0]].pop || a[0] - b[0])[0][0];
      const t = sim.settlements[best];
      if (t.capital || sim.realms[t.realm].race === 'undead') continue;
      const key = `${aid}:${t.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      add(aid, { kind: 'link', D: t.realm, place: t.id, w: clamp(0.34 + info.share * 1.6 + Math.min(0.2, c.pop / 20000), 0.34, 0.9), cb: `to take ${t.name}, the town that lies between its core and ${listOf(mine.slice(0, 2).map((s) => s.name))}`, via: c.root });
    }
  }
  // enclave: a foreign patch of ground, ringed by one realm's lands
  for (const [c, m] of U.edge) {
    const D = U.realmOf[c];
    if (D == null || !sim.realms[D]?.alive) continue;
    let total = 0, top = null;
    for (const [k, v] of m) { total += v; if (k >= 0 && (!top || v > top[1])) top = [k, v]; }
    if (!top || total < 6 || top[1] / total < 0.7 || top[0] === D) continue;
    const A = sim.realms[top[0]];
    if (!A.alive || A.race === 'merfolk' || A.race === 'undead' || A.dominion) continue;
    const inside = sim.settlements.filter((s) => s.state === 'alive' && s.realm === D && U.comp[s.cell] === c).sort((a, b) => b.pop - a.pop);
    if (!inside.length) continue;
    const t = inside[0];
    if (t.type !== 'town' && t.type !== 'fort' && t.type !== 'village') continue;
    const key = `${A.id}:${t.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    add(A.id, { kind: 'enclave', D, place: t.id, w: clamp(0.62 + 0.3 * (top[1] / total - 0.7) / 0.3, 0.62, 0.92), cb: `to take ${t.name}, a foreign town ringed by its own lands`, via: c });
  }
}

// ---- the penalty for lying apart ----------------------------------------------------
export function strain(sim) {
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || !(s.detached >= 3)) continue;
    s.unrest = clamp(s.unrest + clamp((s.detached - 2) * 0.22, 0, 2.2), 0, 100);
  }
}

export function year(sim) {
  measure(sim);
  if (sim.year % 3 === 0 || !sim.union.motiveYear) { motives(sim); sim.union.motiveYear = sim.year; }
  strain(sim);
}

// how long a piece has lain apart, for the cards
export const apart = (s) => s.detached || 0;
