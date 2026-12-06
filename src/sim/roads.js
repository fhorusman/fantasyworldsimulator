// Roads, hubs and rivers. A realm whose lands lie scattered raises a road between its core and the
// piece cut off from it, if open or empty ground lies between. The road costs money and years; what it
// costs follows the ground and the people who build it (a people at home on mountains, forest or marsh
// builds there for half). Dwarves cut tunnels through the rock. Rivers are roads that already exist:
// the navigable stretches join the pieces of a realm that stand on one, and they speed travel
// downstream (see `riverLayer` in logistics.js).
import { clamp } from '../core/rng.js';
import { GW, GH, CELL } from '../gen/constants.js';
import { level, TECH } from './crafts.js';
import { afford, spend, earn } from './finance.js';
import { atWar } from './war.js';
import { temperOf } from './rulers.js';
import { PROFILES, profileOf, net, forgetWays } from './logistics.js';

export const UNIT = 9; // crowns for one block of plain road (a block is 40 km)
const WORK = 2.4; // years of plain-road work a crew finishes in one year, before skill
const DEAR = 8; // a road dearer than this many years of revenue is not started
const UPKEEP = 0.012; // yearly share of the cost
const TOLL = 0.025; // yearly share of a road's cost that a new owner of part of it takes in tolls, in peace

// what a block of each kind of ground costs and takes, against open plain = 1
export const ROAD_COST = { GRASS: 1, BASIN: 1, STEPPE: 1, SAVANNA: 1.1, HILLS: 2, FOREST: 1.6, ANCIENT: 2.2, ENCHANTED: 2.2, TAIGA: 1.8, JUNGLE: 2.5, DESERT: 1.6, BADLANDS: 1.8, TUNDRA: 1.8, HIGHLAND: 2.6, MOUNTAIN: 6, CANYON: 3, SWAMP: 2.5, MANGROVE: 2.5, VOLCANIC: 3, WASTE: 1.8, PEAK: 9, ICE: 9, CALDERA: 9, LAKE: 9 };
export const ROAD_TIME = { GRASS: 1, BASIN: 1, STEPPE: 1, SAVANNA: 1.1, HILLS: 1.8, FOREST: 1.5, ANCIENT: 2, ENCHANTED: 2, TAIGA: 1.6, JUNGLE: 2.5, DESERT: 1.5, BADLANDS: 1.6, TUNDRA: 1.6, HIGHLAND: 2.4, MOUNTAIN: 5, CANYON: 3, SWAMP: 2.5, MANGROVE: 2.5, VOLCANIC: 3, WASTE: 1.6, PEAK: 8, ICE: 8, CALDERA: 8, LAKE: 8 };
const HARD = new Set(['PEAK', 'ICE', 'CALDERA', 'LAKE']); // no road over these, tunnel at most
const ROCK = new Set(['MOUNTAIN', 'PEAK', 'HIGHLAND', 'CANYON']); // ground a tunnel can go under
export const TUNNEL = { dwarf: [1.2, 0.8], other: [12, 10] }; // [cost, time] per block
const TUNNEL_TECH = 0.7; // only the very learned can bore through rock without dwarves

const cellOf = (nd) => Math.min(GH - 1, Math.floor(nd.y / CELL)) * GW + Math.min(GW - 1, Math.floor(nd.x / CELL));
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// cost, time and kind of one block for a given people: null where nothing can be built
export function blockWork(nd, race, tech = 0) {
  if (nd.sea) return null;
  const pf = PROFILES[profileOf(race)] || {};
  let c = 0, t = 0, n = 0, hard = 0, rock = 0;
  for (const k in nd.ground) {
    const w = nd.ground[k], m = pf[k] ?? 1;
    n += w;
    if (HARD.has(k)) hard += w;
    if (ROCK.has(k)) rock += w;
    c += w * (ROAD_COST[k] ?? 2) * m; t += w * (ROAD_TIME[k] ?? 2) * m;
  }
  if (!n) return null;
  c /= n; t /= n;
  let kind = 'road';
  if (hard / n > 0.5) { c = Infinity; t = Infinity; }
  if (rock / n >= 0.45) {
    const [tc, tt] = race === 'dwarf' ? TUNNEL.dwarf : TUNNEL.other;
    if ((race === 'dwarf' || tech >= TUNNEL_TECH) && tc + 0.5 * tt < c + 0.5 * t) { c = tc; t = tt; kind = 'tunnel'; }
  }
  if (!isFinite(c)) return null;
  if (nd.river) c += 0.3; // a bridge
  return { c, t, kind };
}

// ---- the cheapest way between two places over open or own ground ---------------------
class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) { a[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
    return top;
  }
  get size() { return this.a.length; }
}

export function planRoad(sim, realm, from, to) {
  const g = net(sim);
  const a = g.node[from.cell], b = g.node[to.cell];
  if (g.nodes[a].sea || g.nodes[b].sea) return null;
  const tech = level(realm, TECH);
  const work = new Map(), own = new Map();
  const info = (i) => {
    if (!work.has(i)) work.set(i, blockWork(g.nodes[i], realm.race, tech));
    return work.get(i);
  };
  const free = (i) => {
    if (i === a || i === b) return true;
    if (!own.has(i)) { const o = sim.owner[cellOf(g.nodes[i])]; own.set(i, o < 0 || o === realm.id); }
    return own.get(i);
  };
  const dist = new Map([[a, 0]]), prev = new Map();
  const h = new Heap(); h.push(0, a);
  while (h.size) {
    const [d, i] = h.pop();
    if (d > dist.get(i)) continue;
    if (i === b) break;
    for (const [j, km] of g.nodes[i].edges) {
      const nj = g.nodes[j];
      if (nj.sea || !free(j)) continue;
      const w = info(j);
      if (!w) continue;
      const built = g.roadNodes.has(i) && g.roadNodes.has(j);
      const step = (km / 40) * (built ? 0.05 : w.c + 0.5 * w.t); // ground already roaded costs almost nothing
      const nd = d + step;
      if (nd < (dist.get(j) ?? Infinity)) { dist.set(j, nd); prev.set(j, i); h.push(nd, j); }
    }
  }
  if (!dist.has(b)) return null;
  const nodes = [];
  for (let i = b; i !== undefined; i = prev.get(i)) { nodes.push(i); if (i === a) break; }
  nodes.reverse();
  const steps = nodes.slice(1).map((i, k) => {
    const built = g.roadNodes.has(nodes[k]) && g.roadNodes.has(i), w = info(i);
    return built ? { i, c: 0, t: 0, kind: 'road', old: true } : { i, c: w.c, t: w.t, kind: w.kind };
  });
  const cost = steps.reduce((s, x) => s + x.c, 0) * UNIT, time = steps.reduce((s, x) => s + x.t, 0);
  return { nodes, steps, cost, time, tunnels: steps.filter((x) => x.kind === 'tunnel').length };
}

// ---- the stock of roads ---------------------------------------------------------------
const roads = (sim) => sim.roads || (sim.roads = []);
export const liveRoads = (sim) => roads(sim).filter((r) => r.state === 'open' || r.state === 'cut');

// pairs of places that an open road joins
export function roadLinks(sim) {
  const out = [];
  for (const r of roads(sim)) {
    if (r.state !== 'open') continue;
    const a = sim.settlements[r.a], b = sim.settlements[r.b];
    if (a.state === 'alive' && b.state === 'alive' && a.realm === r.realm && b.realm === r.realm) out.push([a, b]);
  }
  return out;
}

// pairs of patches of ground that stand on the same navigable stretch of river and nothing foreign lies between
export function riverLinks(sim, comp) {
  const g = net(sim), out = [];
  const { owner } = sim;
  for (const run of g.runs) {
    let cur = -1, set = new Set();
    const close = () => { if (set.size > 1) { const l = [...set]; for (let k = 1; k < l.length; k++) out.push([l[0], l[k]]); } set = new Set(); };
    for (const c of run) {
      const o = owner[c];
      if (o < 0) continue;
      if (cur >= 0 && o !== cur) { close(); }
      cur = o;
      if (comp[c] >= 0) set.add(comp[c]);
    }
    close();
  }
  return out;
}

// ---- the years of a realm's roads ----------------------------------------------------------
function begin(sim, realm, from, to, plan, share) {
  const p = {
    id: roads(sim).length, realm: realm.id, a: from.id, b: to.id, steps: plan.steps, nodes: plan.nodes, cost: plan.cost, time: plan.time, tunnels: plan.tunnels,
    done: 0, left: plan.steps[0]?.t ?? 0, spent: 0, state: 'building', start: sim.year, stalled: 0, neglect: 0, hub: [], share,
  };
  roads(sim).push(p);
  const bits = [`${fmt(plan.nodes.length * 40)} km`, `${fmt(plan.cost)} crowns`, `about ${Math.max(1, Math.round(plan.time / WORK))} years of work`];
  const id = sim.log({
    cat: 'economy', sub: 'road', title: `${realm.name} begins a road from ${from.name} to ${to.name}`,
    text: `${sim.rulerTitle(realm)} set crews to join ${to.name}, cut off from the rest of the realm, to ${from.name}. ${plan.tunnels ? `The way runs through ${plan.tunnels} tunnel${plan.tunnels > 1 ? 's' : ''} under the rock. ` : ''}The works are reckoned at ${bits[1]}.`,
    realms: [realm.id], settlements: [from.id, to.id], importance: 2,
    fields: [['Road', `${from.name} to ${to.name}`], ['Length', bits[0]], ['Cost', bits[1]], ['Work', bits[2]], ['Tunnels', String(plan.tunnels)]],
  });
  p.event = id;
  sim.remember(realm, 'road', id);
  return p;
}

function hubs(sim, realm, p) {
  const g = net(sim);
  const on = new Set(p.nodes);
  const mid = p.nodes[Math.floor(p.nodes.length / 2)];
  let best = null, d = 1e9;
  for (const s of sim.placesOf(realm)) {
    if (s.type !== 'town') continue;
    const k = g.node[s.cell];
    if (!on.has(k)) { const m = Math.hypot(g.nodes[k].x - g.nodes[mid].x, g.nodes[k].y - g.nodes[mid].y); if (m > 60) continue; }
    const v = Math.hypot(s.x - g.nodes[mid].x, s.y - g.nodes[mid].y);
    if (v < d) { d = v; best = s; }
  }
  const ids = [p.a, best?.id, p.b].filter((x, i, l) => x != null && l.indexOf(x) === i);
  for (const i of ids) {
    const s = sim.settlements[i];
    if (s.state !== 'alive') continue;
    if (!s.hub) s.works = Math.min(5, (s.works || 0) + 1); // a hub gets its way-stations, market and paved streets
    s.hub = sim.year;
  }
  p.hub = ids;
}

function sync(sim) {
  const g = net(sim);
  const before = g.roadNodes;
  g.roadNodes = new Map();
  for (const r of roads(sim)) {
    if (r.state === 'lost') continue;
    for (let k = 0; k < r.done; k++) {
      const i = r.steps[k].i;
      if (r.shut?.length && r.shut.includes(sim.owner[cellOf(g.nodes[i])])) continue; // shut by the owner of that ground
      g.roadNodes.set(i, r.realm);
    }
    if (r.done > 0) g.roadNodes.set(r.nodes[0], r.realm);
  }
  // ways are only forgotten when the roads really changed
  let same = before.size === g.roadNodes.size;
  if (same) for (const [k, v] of g.roadNodes) if (before.get(k) !== v) { same = false; break; }
  if (!same) forgetWays(sim);
}

export function year(sim) {
  const g = net(sim);
  let dirty = false;
  const U = sim.union;
  // work on the roads under way, and keep the open ones
  for (const p of roads(sim)) {
    const realm = sim.realms[p.realm];
    if (p.state === 'lost') continue;
    const a = sim.settlements[p.a], b = sim.settlements[p.b];
    if (!realm.alive || a.state !== 'alive' || b.state !== 'alive' || a.realm !== p.realm || b.realm !== p.realm) {
      if (p.state === 'building') { p.state = 'lost'; sim.log({ cat: 'economy', sub: 'road', title: `The road from ${a.name} to ${b.name} is given up`, text: `The works were abandoned when ${a.realm !== p.realm || b.realm !== p.realm ? 'one end passed to another realm' : 'a town was lost'}.`, realms: [p.realm], settlements: [p.a, p.b], importance: 1 }); dirty = true; }
      if (p.shut?.length) { p.shut = []; dirty = true; } // nobody is at war with a realm that is gone
      continue;
    }
    if (p.state === 'building') {
      // work out what a year's crews would do, and pay for it before it is done
      let hours = WORK * (0.8 + 0.5 * level(realm, TECH)) * (realm.race === 'dwarf' ? 1.2 : 1), money = 0, done = p.done, left = p.left;
      while (hours > 1e-6 && done < p.steps.length) {
        const st = p.steps[done];
        if (st.t === 0) { done++; left = p.steps[done]?.t ?? 0; continue; }
        const use = Math.min(hours, left);
        money += (st.c * UNIT / st.t) * use;
        hours -= use; left -= use;
        if (left <= 1e-6) { done++; left = p.steps[done]?.t ?? 0; }
      }
      if (!afford(sim, realm, money)) {
        // the coffers cannot bear it this year: the crews wait
        p.stalled++;
        if (p.stalled >= 8) {
          p.state = 'lost';
          sim.log({ cat: 'economy', sub: 'road', title: `${realm.name} abandons the road to ${b.name}`, text: `The treasury could not carry the works, and the crews were sent home with the road unfinished.`, realms: [p.realm], settlements: [p.a, p.b], importance: 2 });
          dirty = true;
        }
        continue;
      }
      p.stalled = 0;
      p.spent += spend(sim, realm, 'roads', money);
      if (done !== p.done) sim._roadsDirty = true;
      p.done = done; p.left = left;
      if (p.done >= p.steps.length) {
        p.state = 'open'; p.end = sim.year;
        hubs(sim, realm, p);
        if (U) { U.tally.roads++; U.tally.tunnels += p.tunnels; }
        const id = sim.log({
          cat: 'economy', sub: 'road', title: `The road from ${a.name} to ${b.name} is open`,
          text: `After ${sim.year - p.start} years and ${fmt(p.spent)} crowns, ${a.name} and ${b.name} are joined by a road${p.tunnels ? ` with ${p.tunnels} tunnel${p.tunnels > 1 ? 's' : ''}` : ''}. ${sim.settlements[p.hub[1] ?? p.hub[0]].name} grows into a hub along it.`,
          realms: [p.realm], settlements: p.hub, causes: [p.event], importance: 3,
          fields: [['Road', `${a.name} to ${b.name}`], ['Years', String(sim.year - p.start)], ['Cost', `${fmt(p.spent)} crowns`], ['Hubs', p.hub.map((i) => sim.settlements[i].name).join(', ')]],
        });
        sim.remember(realm, 'road', id);
        realm.roadWait = sim.year + 8; // let it prove itself
        dirty = true;
      }
    } else {
      // upkeep: unpaid roads decay; a road cut by another realm's ground stops linking
      const fee = p.cost * UPKEEP;
      const paid = spend(sim, realm, 'roads', fee, { borrow: false });
      p.neglect = paid >= fee * 0.99 ? Math.max(0, p.neglect - 1) : p.neglect + 1;
      if (p.neglect >= 6) {
        p.state = 'lost'; p.shut = []; p.toll = 0;
        sim.log({ cat: 'economy', sub: 'road', title: `The road from ${a.name} to ${b.name} falls to ruin`, text: `No coin was spent on it for years, and the paving sank into mud and weeds.`, realms: [p.realm], settlements: [p.a, p.b], importance: 2 });
        dirty = true;
        continue;
      }
      const mid = p.nodes.slice(1, -1), held = new Map();
      for (const i of mid) { const o = sim.owner[cellOf(g.nodes[i])]; if (o >= 0 && o !== p.realm) held.set(o, (held.get(o) || 0) + 1); }
      const cut = held.size > 0;
      if (cut && p.state === 'open') p.state = 'cut';
      else if (!cut && p.state === 'cut') p.state = 'open';
      // the new owner of a stretch taxes the traffic in peace and shuts its stretch in war; it never tears the road up
      const shut = []; p.toll = 0;
      for (const [o, n] of held) {
        const owner = sim.realms[o];
        if (!owner?.alive) continue;
        if (atWar(sim, owner, realm)) shut.push(o);
        else { const v = p.cost * TOLL * (n / mid.length); p.toll += v; earn(sim, owner, 'tolls', v); }
      }
      if (shut.join() !== (p.shut || []).join()) { p.shut = shut; sim._roadsDirty = true; }
    }
  }
  // the cached ways of travelling are dropped only now and then: a new road is walked on from the next sweep
  if (dirty) sim._roadsDirty = true;
  if (sim._roadsDirty && sim.year % 10 === 0) { sync(sim); sim._roadsDirty = false; }

  // new works: scattered realms plan a road to the piece cut off from them
  if (!U) return;
  const { rng } = sim;
  for (const [id, info] of U.by) {
    if (!info.scattered || info.share <= 0) continue;
    const realm = sim.realms[id];
    if (!realm.alive || realm.race === 'merfolk' || realm.race === 'undead' || realm.dominion) continue;
    if (roads(sim).some((r) => r.realm === id && r.state === 'building')) continue;
    if ((realm.roadWait || -99) > sim.year) continue;
    const T = temperOf(sim, realm);
    const want = clamp(0.05 + info.share * 0.7, 0.05, 0.4) * (T.build ?? 1) * (realm.race === 'birdman' ? 0.15 : 1);
    if (!rng.chance(want)) continue;
    const core = info.clusters.find((c) => c.core);
    if (!core) continue;
    const corePlaces = core.places.map((i) => sim.settlements[i]);
    const pieces = info.clusters.filter((c) => !c.core).sort((x, y) => y.pop - x.pop);
    let started = false;
    for (const c of pieces.slice(0, 2)) {
      const q = c.places.map((i) => sim.settlements[i]).sort((x, y) => y.pop - x.pop)[0];
      let from = null, d = 1e9;
      for (const s of corePlaces) { if (s.type === 'post') continue; const v = Math.hypot(s.x - q.x, s.y - q.y); if (v < d) { d = v; from = s; } }
      if (!from || d > 1200) continue;
      const plan = planRoad(sim, realm, from, q);
      if (!plan) continue;
      if (plan.cost > DEAR * Math.max(60, realm.revenue || 0)) { realm.roadWait = sim.year + 12; continue; } // too dear: the court looks for another way
      if (!afford(sim, realm, plan.cost * 0.1)) continue;
      begin(sim, realm, from, q, plan, info.share);
      started = true;
      break;
    }
    if (!started && !(realm.roadWait > sim.year)) realm.roadWait = sim.year + 4;
  }
}

export const roadWord = (r) => (r.state === 'cut' ? (r.shut?.length ? 'Closed by the new owner of the ground' : 'Cut, and tolled by the new owner of the ground') : { building: 'Under construction', open: 'Open', lost: 'Lost' }[r.state] || r.state);
