// Stage 38: cultures. One per realm; every town points to its own, so conquered and migrating towns keep what they had.
// A realm born from another starts as a copy of its origin and then parts from it: by its land, its life, its neighbours,
// its ruler and faith, and its own chance. Own random stream (`culture:<seed>`). This file only shapes cultures;
// what they do to war, law and minorities is in ways.js (stage 39).
import { RNG, clamp } from '../core/rng.js';
import { GW, GH, B } from '../gen/constants.js';
import { RACES } from './defs.js';
import { AXES, AXIS_KEYS, PEOPLE_AXES, LAND, SLOTS, CUSTOMS, SAYINGS } from './culture-data.js';

export { AXES, AXIS_KEYS, LAND, SLOTS, CUSTOMS, SAYINGS };

const A = Object.fromEntries(AXIS_KEYS.map((k, i) => [k, i]));
// how fast a people changes: long lives hold on to their ways, the dead hardly change at all
const PACE = { short: 1.35, normal: 1, long: 0.6, immortal: 0.4, undead: 0.05 };
const OWN_PULL = 0.008;     // a year's step toward what land and life ask for
const LAND_WEIGHT = 1.35;   // how strongly the country shapes the people living in it
const CONTACT_PULL = 0.005;  // the most a year of neighbours can move a culture
const PUSH_FADE = 90;       // years for the turning-away after a bitter break to fade
const APART_KM = 380, APART_YEARS = 120; // a far province forms its own ways after this long

// ---- distance and kinship ------------------------------------------------------
export function distance(a, b) {
  let d = 0;
  for (let i = 0; i < a.axes.length; i++) d += Math.abs(a.axes[i] - b.axes[i]);
  return d / a.axes.length;
}
export const likeness = (d) => (d < 0.04 ? 'all but the same' : d < 0.08 ? 'very close' : d < 0.13 ? 'recognisably alike' : d < 0.2 ? 'plainly different' : 'strangers to each other');
const chain = (C, c) => { const out = [c]; while (out[out.length - 1].parent != null) out.push(C.list[out[out.length - 1].parent]); return out; };
// the year two cultures of one family went separate ways, or null for no kinship
export function parted(sim, a, b) {
  const C = sim.culture;
  if (a === b || a.family !== b.family) return null;
  const mine = chain(C, a), theirs = chain(C, b);
  const common = mine.find((c) => theirs.includes(c));
  const split = (list) => (list[0] === common ? Infinity : list[list.indexOf(common) - 1].born);
  return Math.min(split(mine), split(theirs));
}
export const cultureOf = (sim, realmId) => { const C = sim.culture, id = C?.ofRealm[realmId]; return id == null ? null : C.list[id]; };
export const townCulture = (sim, townId) => { const C = sim.culture, id = C?.ofTown[townId]; return id == null ? null : C.list[id]; };
export const livingCultures = (sim) => sim.culture.list.filter((c) => c.lost == null);

// family colour: one hue per family, each branch a shade of it
export function colour(c) {
  const hue = (c.family * 137.508 + 12) % 360;
  const sat = 58 - (c.branch % 3) * 8, light = 38 + ((c.branch * 17) % 34);
  const f = (n) => {
    const k = (n + hue / 30) % 12, a = (sat / 100) * Math.min(light / 100, 1 - light / 100);
    return Math.round(255 * (light / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

// ---- the land a town stands in -------------------------------------------------
const KIND_OF = [];
for (const [kind, list] of Object.entries({
  cold: ['TUNDRA', 'TAIGA', 'ICE'], poor: ['STEPPE', 'BADLANDS', 'WASTE', 'CANYON', 'VOLCANIC', 'CALDERA'], desert: ['DESERT'], coast: ['SHALLOW', 'REEF', 'OCEAN', 'DEEP'],
  forest: ['FOREST', 'JUNGLE', 'ANCIENT', 'PETRIFIED'], mountain: ['MOUNTAIN', 'PEAK', 'HILLS', 'HIGHLAND'], rich: ['GRASS', 'BASIN', 'SAVANNA'], marsh: ['SWAMP', 'MANGROVE'], wild: ['ENCHANTED', 'CRYSTAL', 'RIFT'],
})) for (const name of list) KIND_OF[B[name]] = kind;
const LAND_KEYS = Object.keys(LAND);

export function landOf(sim, s) {
  const C = sim.culture;
  if (C.land[s.id]) return C.land[s.id];
  const share = Object.fromEntries(LAND_KEYS.map((k) => [k, 0]));
  const cx = s.cell % GW, cy = (s.cell / GW) | 0, R = 4;
  let n = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const x = cx + dx, y = cy + dy;
    if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
    const kind = KIND_OF[sim.world.biome[y * GW + x]];
    n++;
    if (kind) share[kind]++;
  }
  for (const k of LAND_KEYS) share[k] /= n;
  // a shore is a thin line on the map, so it counts for more than its area; merfolk live in the sea itself
  share.coast = s.race === 'merfolk' ? 0.5 : Math.min(1, share.coast * 2.5);
  return (C.land[s.id] = share);
}

function landMix(sim, towns) {
  const mix = Object.fromEntries(LAND_KEYS.map((k) => [k, 0]));
  let total = 0;
  for (const s of towns) {
    const w = Math.sqrt(s.pop + 50), share = landOf(sim, s);
    total += w;
    for (const k of LAND_KEYS) mix[k] += share[k] * w;
  }
  if (total) for (const k of LAND_KEYS) mix[k] /= total;
  return mix;
}

// ---- customs and sayings -------------------------------------------------------
const fit = (axes, key) => Object.entries(CUSTOMS[key][2]).reduce((v, [k, sign]) => v + (axes[A[k]] - 0.5) * sign, 0) / Object.keys(CUSTOMS[key][2]).length;
function pickCustom(rng, axes, slot) {
  return rng.weighted(Object.keys(CUSTOMS).filter((k) => CUSTOMS[k][0] === slot), (k) => Math.exp(fit(axes, k) * 6));
}
// a saying speaks for an axis where the culture leans hardest
function pickSaying(rng, axes, have) {
  const pool = Object.keys(SAYINGS).filter((k) => !have.includes(k) && !have.some((h) => SAYINGS[h][0] === SAYINGS[k][0]));
  return rng.weighted(pool, (k) => { const [i, hi] = SAYINGS[k], lean = hi ? axes[i] - 0.5 : 0.5 - axes[i]; return lean > 0 ? lean * lean + 0.004 : 0.001; });
}

export const note = (sim, c, text) => { c.notes.push([sim.year, text]); if (c.notes.length > 14) c.notes.splice(1, 1); };

// ---- making a culture ----------------------------------------------------------
function blank(sim, fields) {
  const C = sim.culture, id = C.list.length;
  const c = { id, realm: null, born: sim.year, parent: null, family: 0, branch: 0, hostile: false, push: null, influences: {}, songs: [], coined: [], notes: [], lost: null, bent: AXIS_KEYS.map(() => 0), ...fields };
  if (c.parent == null) c.family = C.families++;
  else {
    const p = C.list[c.parent];
    c.family = p.family;
    c.branch = ++C.branches[p.family] || (C.branches[p.family] = 1);
  }
  C.list.push(c);
  return c;
}

// a realm with no origin: its people, then its land, then small differences of its founders
function fresh(sim, realm, towns) {
  const { rng } = sim.culture;
  const bent = AXIS_KEYS.map(() => rng.range(-0.08, 0.08));
  const mix = landMix(sim, towns);
  const axes = PEOPLE_AXES[realm.race].map((v, i) => clamp(v + LAND_KEYS.reduce((a, k) => a + mix[k] * (LAND[k].pull[AXIS_KEYS[i]] || 0), 0) * 0.7 * LAND_WEIGHT + bent[i], 0.02, 0.98));
  const customs = {};
  for (const slot of rng.sample(Object.keys(SLOTS), rng.int(3, 6))) customs[slot] = pickCustom(rng, axes, slot);
  const sayings = [];
  const n = rng.int(3, 5);
  for (let k = 0; k < n; k++) sayings.push(pickSaying(rng, axes, sayings));
  const c = blank(sim, { name: `Ways of ${realm.name}`, people: realm.race, axes, customs, sayings, bent });
  note(sim, c, `Took shape among the ${RACES[realm.race].name.toLowerCase()} of ${realm.name}.`);
  return c;
}

// a daughter begins as a copy: the same leanings, customs and sayings; the songs follow when the year's songs are settled (stage 43)
function inherit(sim, origin, name) {
  const { rng } = sim.culture;
  const c = blank(sim, {
    name, parent: origin.id, people: origin.people, axes: origin.axes.slice(), customs: { ...origin.customs }, sayings: origin.sayings.slice(), songs: [], coined: origin.coined.slice(),
    bent: origin.bent.map((v) => v * 0.4 + rng.range(-0.08, 0.08)),
  });
  note(sim, c, `Parted from the ${origin.name.replace(/^Ways/, 'ways')}.`);
  note(sim, origin, `A branch parted: the ${name.replace(/^Ways/, 'ways')}.`);
  return c;
}

// a bitter break: "we are not them". The daughter leans away for some generations and takes up opposite ways.
function turnAway(sim, c) {
  const { rng } = sim.culture, parent = sim.culture.list[c.parent];
  c.hostile = true;
  const turned = rng.sample(AXIS_KEYS.map((_, i) => i), 4);
  c.push = { year: sim.year, by: AXIS_KEYS.map((_, i) => (turned.includes(i) ? (parent.axes[i] > 0.5 ? -0.3 : 0.3) : 0)) };
  const slots = rng.shuffle(Object.keys(c.customs));
  if (slots.length) { c.customs[slots[0]] = CUSTOMS[c.customs[slots[0]]][3]; }
  if (slots.length > 3 && rng.chance(0.5)) delete c.customs[slots[1]];
  if (c.sayings.length) {
    const i = rng.int(0, c.sayings.length - 1), [axis, hi] = SAYINGS[c.sayings[i]];
    c.sayings[i] = rng.pick(Object.keys(SAYINGS).filter((k) => SAYINGS[k][0] === axis && SAYINGS[k][1] === 1 - hi));
  }
  note(sim, c, 'Broke away in anger, and began to do things the other way.');
}

// the culture most of these people hold
function majority(sim, towns, fallback) {
  const by = new Map();
  for (const s of towns) {
    const id = sim.culture.ofTown[s.id] ?? fallback;
    if (id != null) by.set(id, (by.get(id) || 0) + s.pop + 1);
  }
  let best = fallback ?? null, n = -1;
  for (const [id, v] of by) if (v > n) { best = id; n = v; }
  return best;
}

// Called whenever a realm is proclaimed (realms.js). Does nothing for a realm that already has its ways.
export function realmBorn(sim, realm) {
  const C = sim.culture;
  if (!C || C.ofRealm[realm.id] != null) return;
  const towns = sim.placesOf(realm);
  const parentWays = realm.parent != null ? C.ofRealm[realm.parent] : null;
  let originId = null;
  if (realm.bandHome != null && C.ofRealm[realm.bandHome] != null) originId = C.ofRealm[realm.bandHome]; // a band brings its home with it
  else if (realm.born === 'succession' && parentWays != null) originId = parentWays;                    // an heir keeps the dynasty's ways
  else if (realm.parent != null) originId = majority(sim, towns, parentWays);                           // a province takes its own towns' ways
  const c = originId == null ? fresh(sim, realm, towns) : inherit(sim, C.list[originId], `Ways of ${realm.name}`);
  c.realm = realm.id;
  C.ofRealm[realm.id] = c.id;
  // towns that held the origin's ways now share the daughter's; those that held others keep them
  for (const s of towns) {
    const had = C.ofTown[s.id];
    if (had == null || had === originId || (originId != null && had === parentWays && realm.born === 'succession')) C.ofTown[s.id] = c.id;
  }
  if (originId != null) C.newborn.push(c.id);
}

export function initCulture(sim) {
  sim.culture = { rng: new RNG(`culture:${sim.world.seed}`), list: [], ofRealm: [], ofTown: [], land: [], apart: [], newborn: [], families: 0, branches: [] };
  for (const r of sim.realms) if (r.alive) realmBorn(sim, r);
}

// ---- one year ------------------------------------------------------------------
// towns learn their ways, and ruins lose theirs
function settle(sim) {
  const C = sim.culture;
  for (const r of sim.realms) if (r.alive && C.ofRealm[r.id] == null) realmBorn(sim, r);
  for (const s of sim.settlements) {
    if (s.state !== 'alive') { C.ofTown[s.id] = null; continue; }
    if (C.ofTown[s.id] == null) C.ofTown[s.id] = C.ofRealm[s.realm];
  }
}

function breaks(sim) {
  const C = sim.culture;
  for (const id of C.newborn) {
    const c = C.list[id], r = sim.realms[c.realm];
    if (r.parent == null) continue;
    const war = sim.wars.some((w) => w.start === sim.year && ((w.att.includes(r.id) && w.def.includes(r.parent)) || (w.def.includes(r.id) && w.att.includes(r.parent))));
    // only a break from the very ways it copied turns it away; towns that rose to keep their own do not turn from them
    if (r.keptWays || c.parent !== C.ofRealm[r.parent]) continue;
    if (war || r.born === 'uprising' || r.bandHome != null || r.demonblood) turnAway(sim, c);
  }
  C.newborn.length = 0;
}

// what the land, the life, the ruler and the faith of a culture ask of it
function wanted(sim, c, towns, realm) {
  const mix = landMix(sim, towns);
  const T = PEOPLE_AXES[c.people].map((v, i) => v + c.bent[i]);
  const add = (k, v) => { T[A[k]] += v; };
  for (const k of LAND_KEYS) if (mix[k]) for (const [axis, v] of Object.entries(LAND[k].pull)) add(axis, v * mix[k] * LAND_WEIGHT);
  if (realm) {
    const wars = sim.wars.filter((w) => w.active && (w.att.includes(realm.id) || w.def.includes(realm.id))).length;
    if (wars) { add('honour', 0.16); add('mercy', -0.14); add('welcome', -0.06); }
    const trade = Math.min(1, realm.trade.size / 5);
    add('commerce', trade * 0.18 - 0.05); add('welcome', trade * 0.14 - 0.04);
    if (sim.recall(realm, 'famine', 8)) { add('ritual', 0.15); add('kin', 0.1); }
    if (sim.recall(realm, 'disaster', 10) || sim.recall(realm, 'beast', 10)) { add('ritual', 0.1); add('kin', 0.08); }
    if (sim.recall(realm, 'demon', 25)) { add('kin', 0.12); add('ritual', 0.1); add('welcome', -0.15); add('magic', -0.08); }
    if (sim.recall(realm, 'witchhunt', 20) || sim.recall(realm, 'curse', 20)) add('magic', -0.25);
    if (sim.recall(realm, 'working', 20) || sim.recall(realm, 'ward', 20)) add('magic', 0.18);
    const r = sim.ruler(realm);
    if (r?.traits) {
      const has = (...list) => list.some((t) => r.traits.includes(t));
      if (has('bloodthirsty', 'brave', 'wrathful')) { add('honour', 0.07); add('mercy', -0.07); }
      if (has('merciful', 'just', 'generous')) add('mercy', 0.09);
      if (has('shrewd', 'thrifty', 'greedy')) add('commerce', 0.07);
      if (has('pious')) add('ritual', 0.12);
      if (has('tyrant', 'proud', 'cruel')) add('hierarchy', 0.09);
      if (has('idealist', 'charismatic')) add('tradition', -0.07);
      if (has('reclusive', 'paranoid', 'bigot')) add('welcome', -0.1);
    }
    const domain = sim.gods[sim.religions[realm.religion]?.god]?.domain;
    const creed = { war: 'honour', nature: 'harmony', hunt: 'harmony', knowledge: 'magic', moon: 'magic', death: 'ritual', sun: 'ritual', harvest: 'kin', love: 'mercy', sea: 'welcome', forge: 'tradition', trickery: 'commerce' }[domain];
    if (creed) { add(creed, 0.08); add('ritual', 0.04); }
  }
  // the turning-away after a bitter break, strongest in the first generations
  if (c.push) { const k = Math.exp(-(sim.year - c.push.year) / PUSH_FADE); for (let i = 0; i < T.length; i++) T[i] += c.push.by[i] * k; }
  return T.map((v) => clamp(v, 0.02, 0.98));
}

// who touches whom this year: [other culture, weight]
function contacts(sim, c, realm, towns, held) {
  const C = sim.culture, out = [];
  const add = (id, w) => { if (id != null && id !== c.id && w > 0) out.push([C.list[id], w]); };
  if (realm) {
    if (realm.overlord != null) add(C.ofRealm[realm.overlord], 1.4); // a vassal is pulled toward its overlord
    const home = sim.settlements[realm.capital];
    const met = new Set([...(sim.adj.get(realm.id)?.keys() || []), ...realm.trade, ...realm.ties]);
    for (const id of met) {
      const o = sim.realms[id];
      if (!o.alive || !home) continue;
      const seat = sim.settlements[o.capital];
      const near = seat ? Math.exp(-Math.hypot(home.x - seat.x, home.y - seat.y) / 900) : 0;
      const w = ((sim.adj.get(realm.id)?.has(id) ? 0.35 : 0) + (realm.trade.has(id) ? 0.3 : 0) + (realm.ties.has(id) ? 0.25 : 0) + (o.religion === realm.religion ? 0.15 : 0)) * near;
      add(C.ofRealm[id], w);
    }
    // towns of other ways under this crown leave their mark on it
    const mine = sim.placesOf(realm), total = mine.reduce((a, s) => a + s.pop, 0) || 1;
    for (const s of mine) add(C.ofTown[s.id], (s.pop / total) * 1.2);
  } else {
    // ways without a crown of their own bend toward whoever rules their towns
    const total = towns.reduce((a, s) => a + s.pop, 0) || 1;
    for (const s of towns) add(C.ofRealm[s.realm], (s.pop / total) * 0.8);
  }
  for (const id of held) add(id, 0.1);
  return out;
}

function drift(sim) {
  const C = sim.culture, { rng } = C;
  const towns = new Map();
  for (const s of sim.settlements) {
    const id = s.state === 'alive' ? C.ofTown[s.id] : null;
    if (id == null) continue;
    let list = towns.get(id); if (!list) towns.set(id, (list = []));
    list.push(s);
  }
  const before = C.list.map((c) => c.axes.slice()); // all move from where they stood, so the order does not matter
  for (const c of C.list) {
    if (c.lost != null) continue;
    const realm = c.realm != null && sim.realms[c.realm].alive ? sim.realms[c.realm] : null;
    const mine = towns.get(c.id) || [];
    if (!realm && !mine.length) { c.lost = sim.year; note(sim, c, 'The last town that kept these ways is gone.'); continue; }
    // its own towns, or the realm's seat when every town of the realm keeps other ways
    const ground = mine.length ? mine : sim.placesOf(realm);
    const pace = PACE[RACES[c.people].lifespan] * (1.3 - 0.6 * c.axes[A.tradition]);
    const T = wanted(sim, c, ground, realm);
    const seen = contacts(sim, c, realm, mine, []);
    let weight = 0;
    const pull = AXIS_KEYS.map(() => 0);
    for (const [o, w0] of seen) {
      const w = w0 * (o.people === c.people ? 1 : 0.45);
      weight += w;
      for (let i = 0; i < pull.length; i++) pull[i] += (before[o.id][i] - before[c.id][i]) * w;
      c.influences[o.id] = (c.influences[o.id] || 0) + w;
    }
    // a proud and traditional people resists what it learns from others
    const open = weight ? (CONTACT_PULL * pace * Math.min(1, weight) * (1 - 0.5 * c.axes[A.tradition])) / weight : 0;
    for (let i = 0; i < c.axes.length; i++) {
      c.bent[i] = clamp(c.bent[i] * 0.998 + rng.gauss() * 0.006 * Math.sqrt(pace), -0.2, 0.2);
      c.axes[i] = clamp(c.axes[i] + (T[i] - c.axes[i]) * OWN_PULL * pace + pull[i] * open, 0.02, 0.98);
    }
    habits(sim, c, pace);
  }
}

// customs and sayings are kept at first, then lost, replaced or newly taken up
function habits(sim, c, pace) {
  const { rng } = sim.culture;
  if (rng.chance(0.006 * pace)) {
    const have = Object.keys(c.customs);
    const slot = rng.weighted(have, (s) => Math.max(0.05, 0.3 - fit(c.axes, c.customs[s])));
    const roll = rng.next();
    if (roll < 0.2 && have.length > 3) { note(sim, c, `A custom lapsed: it no longer ${CUSTOMS[c.customs[slot]][1]}.`); delete c.customs[slot]; }
    else if (roll < 0.4 && have.length < 6) {
      const s = rng.pick(Object.keys(SLOTS).filter((k) => !c.customs[k]));
      c.customs[s] = pickCustom(rng, c.axes, s);
      note(sim, c, `New custom: it now ${CUSTOMS[c.customs[s]][1]}.`);
    } else {
      const next = pickCustom(rng, c.axes, slot);
      if (next !== c.customs[slot]) { c.customs[slot] = next; note(sim, c, `Custom changed: it now ${CUSTOMS[next][1]}.`); }
    }
  }
  if (rng.chance(0.005 * pace)) {
    const i = rng.int(0, c.sayings.length - 1);
    const next = pickSaying(rng, c.axes, c.sayings.filter((_, n) => n !== i));
    if (next) c.sayings[i] = next;
  }
}

// a province that lives far from its capital for generations grows ways of its own, as a daughter does
function farProvinces(sim) {
  const C = sim.culture;
  for (const realm of sim.realms) {
    if (!realm.alive || realm.race === 'undead') continue;
    const id = C.ofRealm[realm.id], seat = sim.settlements[realm.capital];
    // a capital that keeps other ways (a conquered town) is no measure of how far the heartland lies
    if (id == null || !seat || C.ofTown[seat.id] !== id) continue;
    const c = C.list[id], slow = 1 / Math.sqrt(PACE[RACES[c.people].lifespan]);
    const far = sim.placesOf(realm).filter((s) => {
      const away = C.ofTown[s.id] === id && Math.hypot(s.x - seat.x, s.y - seat.y) > APART_KM;
      C.apart[s.id] = away ? (C.apart[s.id] || 0) + 10 : 0;
      return away && C.apart[s.id] >= APART_YEARS * slow;
    });
    if (far.length < 2) continue;
    const chief = far.reduce((a, s) => (s.pop > a.pop ? s : a));
    const near = far.filter((s) => Math.hypot(s.x - chief.x, s.y - chief.y) <= 450);
    if (near.length < 2) continue;
    // the smaller part is the one that parts: a heartland does not split away from its own outposts
    const folk = (list) => list.reduce((n, s) => n + s.pop, 0);
    if (folk(near) * 2 > folk(sim.placesOf(realm).filter((s) => C.ofTown[s.id] === id))) continue;
    const d = inherit(sim, c, `Ways of the ${chief.name} country`);
    for (const s of near) { C.ofTown[s.id] = d.id; C.apart[s.id] = 0; }
  }
}

export function year(sim) {
  if (!sim.culture) return;
  settle(sim);
  breaks(sim);
  drift(sim);
  if (sim.year % 10 === 0) farProvinces(sim);
}
