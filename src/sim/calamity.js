// Stage 13: calamities. Rare great disasters (heatwave, everlasting winter, great hurricane, mega earthquake with a
// tsunami) and fires that grow out of neglect (a forest fire nobody fights burns the forest, then the smoke kills
// people over the years). Each draws from its own random stream (`sim.calamityRng`).
import { RNG, clamp } from '../core/rng.js';
import { GW, GH, N, CELL, B, isForestBiome, isWaterBiome, cellCenterKm, kmToCell } from '../gen/constants.js';
import { RACES } from './defs.js';
import { afford, spend } from './finance.js';
import { strike, disasterEvent, ignite } from './nature.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const has = (c, ...list) => !!c?.traits && list.some((k) => c.traits.includes(k));
const GREAT_CHANCE = 0.011; // a year without one of the great calamities in a century is the usual
const GREAT_GAP = 35; // years between great calamities

export function init(sim) {
  sim.calamityRng = new RNG(`calamity:${sim.world.seed}`);
  sim.calamity = { fires: [], smoke: [], great: [], last: -99, tally: {}, burnt: 0 };
  return sim.calamity;
}
const tally = (C, k, n = 1) => { C.tally[k] = (C.tally[k] || 0) + n; };

const hot = (sim, cell) => sim.world.temp[cell] > 0.5;

function pickCell(sim, rng, test) {
  for (let t = 0; t < 400; t++) {
    const i = rng.int(0, N - 1);
    if (!isWaterBiome(sim.world.biome[i]) && test(i)) return i;
  }
  return null;
}

// ---- great calamities -------------------------------------------------------------------------------
function great(sim, C) {
  const rng = sim.calamityRng;
  if (sim.year - C.last < GREAT_GAP || sim.year < 15 || !rng.chance(GREAT_CHANCE)) return;
  const kind = rng.weighted(['heatwave', 'winter', 'hurricane', 'quake', 'tsunami'], (k) => ({ heatwave: 1, winter: 1, hurricane: 1.1, quake: 1.2, tsunami: 0.7 }[k]));
  const made = { heatwave, winter, hurricane, quake, tsunami }[kind](sim, C, rng);
  if (made) { C.last = sim.year; tally(C, kind); }
}

function populated(sim, x, y, r) { return sim.settlementsNear(x, y, r, (s) => s.race !== 'merfolk' && s.race !== 'undead').length; }

function heatwave(sim, C, rng) {
  const c = pickCell(sim, rng, (i) => hot(sim, i) && sim.owner[i] >= 0);
  if (c == null) return false;
  const [x, y] = cellCenterKm(c), r = rng.range(600, 900), dur = rng.int(3, 5);
  if (populated(sim, x, y, r) < 6) return false;
  const w = { type: 'heatwave', x, y, r, harvest: -0.38, until: sim.year + dur - 1, event: null, cell: c };
  sim.weather.push(w);
  const where = sim.placeName(c);
  const id = sim.log({ cat: 'disaster', sub: 'heatwave', title: `A great heatwave settles over ${where}`, x, y, importance: 4,
    text: `The summer did not end. For ${dur} years the sun stood hard over ${where} and the lands around, ${fmt(r)} kilometres across. Wells failed, fields burned, the old and the young were the first to die, and the forests stood dry as tinder.`,
    fields: [['Disaster', 'Great heatwave'], ['Lasts', `${dur} years`], ['Reach', `${fmt(r)} km`]] });
  w.event = id;
  C.great.push({ kind: 'heatwave', x, y, r, start: sim.year, end: sim.year + dur - 1, event: id, dead: 0, w, before: popOf(sim, x, y, r), name: where });
  return true;
}

function winter(sim, C, rng) {
  const c = pickCell(sim, rng, (i) => sim.world.temp[i] < 0.5 && sim.owner[i] >= 0);
  if (c == null) return false;
  const [x, y] = cellCenterKm(c), r = rng.range(800, 1100), dur = rng.int(8, 14);
  if (populated(sim, x, y, r) < 5) return false;
  const w = { type: 'winter', x, y, r, harvest: -0.42, until: sim.year + dur - 1, event: null, cell: c };
  sim.weather.push(w);
  const where = sim.placeName(c);
  const id = sim.log({ cat: 'disaster', sub: 'winter', title: `The everlasting winter begins in ${where}`, x, y, importance: 5,
    text: `The snow did not melt. Spring never came to ${where} and the lands about it, and the cold lay across ${fmt(r)} kilometres for years. Stores ran out, rivers froze to the bed and wolves came down from the hills. The old songs say it will end as suddenly as it began.`,
    fields: [['Disaster', 'Everlasting winter'], ['Lasts', `${dur} years`], ['Reach', `${fmt(r)} km`]] });
  w.event = id;
  C.great.push({ kind: 'winter', x, y, r, start: sim.year, end: sim.year + dur - 1, event: id, dead: 0, w, before: popOf(sim, x, y, r), name: where });
  return true;
}

function hurricane(sim, C, rng) {
  const ports = sim.aliveSettlements().filter((s) => s.port && sim.world.temp[s.cell] > 0.55);
  if (!ports.length) return false;
  const eye = rng.pick(ports), r = rng.range(300, 420);
  const hits = sim.settlementsNear(eye.x, eye.y, r, (s) => s.race !== 'merfolk').map((s) => ({ s, frac: 0.17 * (1 - Math.hypot(s.x - eye.x, s.y - eye.y) / r) * rng.range(0.6, 1.4) * (s.port ? 1.3 : 0.7) })).filter((h) => h.frac > 0.01);
  if (hits.length < 3) return false;
  const t = strike(sim, hits, 'a great hurricane', { obliterate: true });
  for (const id of new Set(hits.map((h) => h.s.realm))) { const r2 = sim.realms[id]; if (r2.ships) r2.ships = Math.round(r2.ships * 0.75); }
  const name = `${rng.pick(['Black', 'Crimson', 'Howling', 'Widow', 'Iron', 'Last'])} ${rng.pick(['Gale', 'Eye', 'Maw', 'Tempest'])}`;
  const id = disasterEvent(sim, { sub: 'hurricane', title: `The great storm “${name}” strikes ${eye.name}`, text: `A storm the sailors had no word for, ${name}, came out of the warm sea and went inland farther than any before it. Harbours were torn out and fleets lost.`, x: eye.x, y: eye.y, hits, tally: t, scale: 'Catastrophic', importance: 5, extra: [['Disaster', 'Great hurricane'], ['Reach', `${fmt(r)} km`]] });
  C.great.push({ kind: 'hurricane', x: eye.x, y: eye.y, r, start: sim.year, end: sim.year, event: id, dead: t.victims, before: 0, name: eye.name });
  return true;
}

function quake(sim, C, rng) {
  if (!sim.faults?.length) return false;
  const f = rng.pick(sim.faults.filter((q) => !q.sea).length ? sim.faults.filter((q) => !q.sea) : sim.faults);
  const [px, py] = rng.pick(f.pts);
  const cell = clamp(Math.round(py), 1, GH - 2) * GW + clamp(Math.round(px), 1, GW - 2);
  const [x, y] = cellCenterKm(cell);
  const mag = Math.round(rng.range(8.5, 9.3) * 10) / 10, radius = (mag - 5) * 150;
  const hits = sim.settlementsNear(x, y, radius, (s) => s.race !== 'merfolk' || f.sea).map((s) => {
    const d = Math.hypot(s.x - x, s.y - y) / radius;
    return { s, frac: ((mag - 6) ** 2) * 0.03 * (1 - d) * (s.race === 'dwarf' ? 0.55 : 1) * rng.range(0.7, 1.3) };
  }).filter((h) => h.frac > 0.006);
  if (hits.length < 3) return false;
  for (const h of hits) if (h.s.walls > 0 && rng.chance(0.6)) h.s.walls--;
  f.stress = rng.range(0, 0.1);
  const where = sim.placeName(cell);
  const t = strike(sim, hits, 'a mega earthquake');
  const id = disasterEvent(sim, { sub: 'earthquake', title: `The mega earthquake of ${where}`, text: `The ground along the old fault at ${where} gave way all at once. Magnitude ${mag} was the figure the scholars later chose. Whole valleys slid, roads vanished and cities came down in an afternoon.`, x, y, hits, tally: t, scale: 'Catastrophic', importance: 5, extra: [['Disaster', 'Mega earthquake'], ['Magnitude', String(mag)], ['Reach', `${fmt(radius)} km`]] });
  let dead = t.victims;
  for (const h of hits) for (const w of h.s.wonders) { const wd = sim.wonders[w]; if (wd.alive && rng.chance(0.3)) { wd.alive = false; wd.lostYear = sim.year; sim.log({ cat: 'legend', sub: 'wonder-lost', title: `The ${wd.name} collapses`, text: `The great earthquake brought the ${wd.name} down.`, x: h.s.x, y: h.s.y, settlements: [h.s.id], realms: [h.s.realm], importance: 4, causes: [id] }); } }
  // the sea answers
  if (sim.world.dOcean[cell] < 12 || f.sea) {
    const reach = Math.min(750, (mag - 5.5) * 220);
    const coast = sim.settlementsNear(x, y, reach, (s) => s.port).map((s) => ({ s, frac: clamp((mag - 6.8) * 0.18 * (1 - Math.hypot(s.x - x, s.y - y) / reach), 0.01, 0.6) })).filter((h) => h.frac > 0.015);
    if (coast.length) {
      const tt = strike(sim, coast, 'a tsunami', { obliterate: true });
      disasterEvent(sim, { sub: 'tsunami', title: `The sea rises after the earthquake of ${where}`, text: 'A wall of water followed the shaking and broke over the harbours, farther than any elder remembered.', x, y, hits: coast, tally: tt, scale: 'Catastrophic', importance: 5, causes: [id], extra: [['Disaster', 'Tsunami'], ['Reach', `${fmt(reach)} km`]] });
      dead += tt.victims;
    }
  }
  C.great.push({ kind: 'quake', x, y, r: radius, start: sim.year, end: sim.year, event: id, dead, before: 0, name: where });
  return true;
}

function tsunami(sim, C, rng) {
  const sea = (sim.faults || []).filter((q) => q.sea);
  const ports = sim.aliveSettlements().filter((s) => s.port);
  if (!ports.length) return false;
  const base = rng.pick(ports);
  const [x, y] = sea.length ? cellCenterKm(clamp(Math.round(rng.pick(rng.pick(sea).pts)[1]), 1, GH - 2) * GW + clamp(Math.round(rng.pick(rng.pick(sea).pts)[0]), 1, GW - 2)) : [base.x, base.y];
  const reach = rng.range(450, 750), mag = Math.round(rng.range(8.3, 9.1) * 10) / 10;
  const hits = sim.settlementsNear(x, y, reach, (s) => s.port).map((s) => ({ s, frac: clamp((mag - 6.8) * 0.2 * (1 - Math.hypot(s.x - x, s.y - y) / reach), 0.01, 0.65) })).filter((h) => h.frac > 0.015);
  if (hits.length < 2) return false;
  const t = strike(sim, hits, 'a great tsunami', { obliterate: true });
  const id = disasterEvent(sim, { sub: 'tsunami', title: `A great wave strikes the coasts near ${base.name}`, text: `Far out at sea the bed of the ocean tore open. An hour later the water drew back from the harbours and then came back as a wall.`, x, y, hits, tally: t, scale: 'Catastrophic', importance: 5, extra: [['Disaster', 'Great tsunami'], ['Reach', `${fmt(reach)} km`]] });
  C.great.push({ kind: 'tsunami', x, y, r: reach, start: sim.year, end: sim.year, event: id, dead: t.victims, before: 0, name: base.name });
  return true;
}

function popOf(sim, x, y, r) { return sim.settlementsNear(x, y, r, (s) => s.race !== 'merfolk').reduce((t, s) => t + s.pop, 0); }

// the long calamities hurt every year until they end
function ongoing(sim, C) {
  const rng = sim.calamityRng;
  for (const g of C.great) {
    if (g.done) continue;
    if (g.kind !== 'heatwave' && g.kind !== 'winter') { g.done = true; g.recoverAt = sim.year + 60; continue; }
    if (sim.year <= g.end) {
      if (g.kind === 'winter') g.w.harvest = sim.year - g.start < (g.end - g.start) / 2 ? -0.42 : -0.26;
      const cold = g.kind === 'winter';
      const hits = sim.settlementsNear(g.x, g.y, g.r * 0.85, (s) => s.race !== 'merfolk' && s.race !== 'undead' && (cold ? sim.world.temp[s.cell] < 0.55 : sim.world.temp[s.cell] > 0.38))
        .map((s) => ({ s, frac: rng.range(cold ? 0.004 : 0.006, cold ? 0.013 : 0.02) * (cold && s.race === 'dwarf' ? 0.4 : 1) * (1 - Math.hypot(s.x - g.x, s.y - g.y) / (g.r * 1.1)) }))
        .filter((h) => h.frac > 0.001);
      if (hits.length) { const t = strike(sim, hits, cold ? 'the everlasting winter' : 'the great heat'); t.finish(g.event); g.dead += t.victims; }
      if (!cold && rng.chance(0.4)) startFire(sim, C, rng, { near: g, cause: 'the great heat and dry lightning' });
    }
    if (sim.year >= g.end) {
      g.done = true; g.recoverAt = sim.year + (g.kind === 'winter' ? 40 : 25);
      const id = sim.log({ cat: 'disaster', sub: g.kind === 'winter' ? 'thaw' : 'heat-end', title: g.kind === 'winter' ? `The everlasting winter ends in ${g.name}` : `The great heatwave breaks over ${g.name}`, x: g.x, y: g.y, importance: 4, causes: [g.event],
        text: `After ${g.end - g.start + 1} years ${g.kind === 'winter' ? 'the snow finally let go of' : 'the rains came back to'} ${g.name}. ${fmt(g.dead)} people were lost in all. The land will take a generation to heal.`,
        fields: [['Disaster', g.kind === 'winter' ? 'Everlasting winter' : 'Great heatwave'], ['Lasted', `${g.end - g.start + 1} years`], ['Lost', fmt(g.dead)]] });
      g.endEvent = id;
    }
  }
  for (const g of C.great) if (g.done && g.recoverAt === sim.year && g.before) g.after = popOf(sim, g.x, g.y, g.r);
}

// ---- fires from neglect --------------------------------------------------------------------------------
const STAGES = ['a spark in the forest', 'a forest fire', 'a wildfire', 'a firestorm'];
const SIZE = [10, 36, 80, 150];

function startFire(sim, C, rng, { near = null, cause = 'a lightning strike' } = {}) {
  const c = pickCell(sim, rng, (i) => isForestBiome(sim.world.biome[i]) && sim.owner[i] >= 0 && sim.scorch[i] < 0.4 && (!near || Math.hypot(...cellCenterKm(i).map((v, k) => v - (k ? near.y : near.x))) < near.r));
  if (c == null) return null;
  const [x, y] = cellCenterKm(c);
  const owner = sim.realms[sim.owner[c]];
  if (!owner?.alive) return null;
  const f = { id: C.fires.length, cell: c, x, y, realm: owner.id, start: sim.year, stage: 0, burned: 0, cause, events: [], out: false, handled: false, neglect: 0, smoke: false };
  const where = sim.placeName(c);
  const id = sim.log({ cat: 'disaster', sub: 'fire-start', title: `A fire starts in the forests near ${where}`, x, y, realms: [owner.id], importance: 2,
    text: `${cause[0].toUpperCase() + cause.slice(1)} set the trees alight near ${where}, in the lands of ${owner.name}. Whether it stays small depends on who goes out to meet it.`,
    fields: [['Cause', cause], ['Lands of', owner.name]] });
  f.events.push(id); C.fires.push(f); tally(C, 'fires');
  return f;
}

function respond(sim, C, f, owner) {
  const ruler = sim.ruler(owner);
  const cost = 40 * (f.stage + 1);
  let p = 0.34 - 0.1 * f.stage;
  if (owner.treasury > 150) p += 0.2;
  if (owner.stability > 50) p += 0.1; else if (owner.stability < 30) p -= 0.15;
  if (has(ruler, 'diligent')) p += 0.15;
  if (has(ruler, 'slothful', 'incompetent', 'melancholic')) p -= 0.25;
  if (has(ruler, 'timid')) p -= 0.05;
  if (owner.dominion) p = 0;
  if (owner.race === 'elf' || owner.race === 'fae') p += 0.1;
  const can = afford(sim, owner, cost);
  if (!can) p -= 0.2;
  const ok = sim.calamityRng.chance(clamp(p, 0.03, 0.88));
  if (ok && can) spend(sim, owner, 'works', cost, { borrow: false });
  return ok;
}

function fires(sim, C) {
  const rng = sim.calamityRng;
  if (rng.chance(0.03)) startFire(sim, C, rng);
  for (const f of C.fires) {
    if (f.out) continue;
    const owner = sim.realms[sim.owner[f.cell]] || sim.realms[f.realm];
    f.realm = owner?.id ?? f.realm;
    const age = sim.year - f.start;
    if (age > 8) { f.out = true; finish(sim, C, f, 'it burned itself out'); continue; }
    if (owner?.alive && respond(sim, C, f, owner)) {
      f.out = true; f.handled = true; tally(C, 'contained');
      const id = sim.log({ cat: 'disaster', sub: 'fire-out', title: `${owner.name} brings the forest fire under control`, x: f.x, y: f.y, realms: [owner.id], importance: 2, causes: [f.events[f.events.length - 1]],
        text: `Soldiers, woodcutters and villagers of ${owner.name} cut a firebreak and beat the flames back after ${f.burned ? `${fmt(f.burned * CELL * CELL)} square kilometres had burned` : 'only a little forest was lost'}.`,
        fields: [['Fire', STAGES[f.stage]], ['Forest burned', `${fmt(f.burned * CELL * CELL)} km²`]] });
      f.events.push(id); continue;
    }
    // nobody stopped it: it grows
    f.neglect++;
    if (f.neglect === 1 && owner?.alive) {
      const id = sim.log({ cat: 'disaster', sub: 'fire-neglect', title: `The fire near ${sim.placeName(f.cell)} is left to burn`, x: f.x, y: f.y, realms: [owner.id], importance: 3, causes: [f.events[f.events.length - 1]],
        text: `${owner.name} did not send anyone against the fire${owner.treasury < 40 ? ', for the treasury was empty' : owner.stability < 30 ? ', for the realm had troubles enough' : ''}. The wind turned toward the great forest.`,
        fields: [['Realm', owner.name], ['Stage', STAGES[f.stage]]] });
      f.events.push(id); tally(C, 'neglected');
    }
    let id = ignite(sim, f.cell, { size: SIZE[f.stage], cause: f.cause + ', and no one to fight it', causes: [f.events[f.events.length - 1]] });
    let tries = 0;
    while (id == null && tries < 8) { // look for unburned forest nearby
      const [x, y] = [f.x + rng.range(-5, 5) * CELL, f.y + rng.range(-5, 5) * CELL];
      const c2 = kmToCell(x, y);
      if (c2 >= 0 && c2 < N && isForestBiome(sim.world.biome[c2]) && sim.scorch[c2] < 0.4) { f.cell = c2; [f.x, f.y] = cellCenterKm(c2); id = ignite(sim, c2, { size: SIZE[f.stage], cause: f.cause + ', and no one to fight it', causes: [f.events[f.events.length - 1]] }); }
      tries++;
    }
    if (id == null) { f.out = true; finish(sim, C, f, 'there was no more forest to burn'); continue; }
    f.burned += SIZE[f.stage]; f.events.push(id); C.burnt += SIZE[f.stage];
    const next = sim.events[id];
    if (next?.x != null) { f.x = next.x; f.y = next.y; f.cell = kmToCell(next.x, next.y); }
    f.stage = Math.min(3, f.stage + 1);
    if (f.burned >= 150 && !f.smoke) smoke(sim, C, f);
  }
}

function finish(sim, C, f, why) {
  if (f.burned >= 40 || f.smoke) {
    sim.log({ cat: 'disaster', sub: 'fire-end', title: `The great fire near ${sim.placeName(f.cell)} dies out`, x: f.x, y: f.y, importance: 3, causes: [f.events[f.events.length - 1]],
      text: `${why[0].toUpperCase() + why.slice(1)}. In all ${fmt(f.burned * CELL * CELL)} square kilometres of forest were lost. The ash will take decades to turn back to wood.`,
      fields: [['Forest burned', `${fmt(f.burned * CELL * CELL)} km²`], ['Years', String(sim.year - f.start + 1)]] });
  }
}

function smoke(sim, C, f) {
  const rng = sim.calamityRng;
  f.smoke = true;
  const r = clamp(220 + f.burned * 1.4, 260, 640), dur = 6 + rng.int(0, 5), density = clamp(f.burned / 200, 0.7, 1.6);
  const where = sim.placeName(f.cell);
  const id = sim.log({ cat: 'disaster', sub: 'smoke', title: `A pall of smoke from the burned forests lies over ${where}`, x: f.x, y: f.y, importance: 4, causes: [f.events[f.events.length - 1]],
    text: `The forest fire that nobody fought has become a pall of smoke ${fmt(r)} kilometres across. It dims the sun, ruins the harvest and settles in the lungs of the old and the young. The physicians expect it to kill for years.`,
    fields: [['Disaster', 'Smoke pall'], ['Reach', `${fmt(r)} km`], ['Expected to last', `${dur} years`], ['Started as', f.cause]] });
  const w = { type: 'smoke', x: f.x, y: f.y, r, harvest: -0.1 * density, until: sim.year + dur - 1, event: id, cell: f.cell };
  sim.weather.push(w);
  C.smoke.push({ x: f.x, y: f.y, r, density, start: sim.year, until: sim.year + dur - 1, dead: 0, event: id, fire: f.id, name: where, w });
  tally(C, 'smokes');
}

function smokes(sim, C) {
  const rng = sim.calamityRng;
  for (const m of C.smoke) {
    if (m.done) continue;
    if (sim.year <= m.until) {
      const hits = sim.settlementsNear(m.x, m.y, m.r, (s) => s.race !== 'merfolk' && s.race !== 'undead')
        .map((s) => ({ s, frac: 0.0045 * m.density * (1 - Math.hypot(s.x - m.x, s.y - m.y) / m.r) * rng.range(0.6, 1.4) })).filter((h) => h.frac > 0.0004);
      if (hits.length) { const t = strike(sim, hits, 'smoke'); t.finish(m.event); m.dead += t.victims; }
    }
    if (sim.year >= m.until) {
      m.done = true;
      sim.log({ cat: 'disaster', sub: 'smoke-end', title: `The smoke clears over ${m.name}`, x: m.x, y: m.y, importance: 3, causes: [m.event],
        text: `After ${m.until - m.start + 1} years the sky was blue again. The smoke of a fire that nobody fought had killed ${fmt(m.dead)} people.`,
        fields: [['Disaster', 'Smoke pall'], ['Died of the smoke', fmt(m.dead)], ['Lasted', `${m.until - m.start + 1} years`]] });
    }
  }
}

// ---- the yearly pass -----------------------------------------------------------------------------------
export function year(sim) {
  const C = sim.calamity || init(sim);
  great(sim, C);
  ongoing(sim, C);
  fires(sim, C);
  smokes(sim, C);
}

export { RACES, B };
