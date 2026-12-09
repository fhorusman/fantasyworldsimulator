// Stage 13: the demon sovereign. One at a time, born 100 years after the last one fell (the first at year 100).
// It corrupts rulers, turns realms into dominions that feed its host, and is answered by blessed heroes.
// All numbers are tuning choices. Everything here draws from its own random stream (`sim.demonRng`).
import { RNG, clamp } from '../core/rng.js';
import { N, CELL, isWaterBiome, cellCenterKm } from '../gen/constants.js';
import { RACES } from './defs.js';
import { level, FAITH } from './crafts.js';
import { addOpinion, grievance, leaveAlliance } from './diplomacy.js';
import { soldiersOf, bleed } from './war.js';
import { newCharacter, fullName, kill, crown, fallRealm, succession } from './realms.js';
import { setTrait } from './rulers.js';
import { destroy } from './settlements.js';
import * as legion from './legion.js';
import * as heroes from './heroes.js';
import * as heir from './succession.js';
import * as sins from './sins.js';
import * as dynasty from './dynasty.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const has = (c, ...list) => !!c?.traits && list.some((k) => c.traits.includes(k));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const REBIRTH = 100; // years between a sovereign's fall and the next birth; also the year of the first
export const EVIL = ['tyrant', 'bloodthirsty', 'cruel', 'bigot', 'greedy', 'paranoid', 'maniac', 'wrathful'];
export const GOOD = ['just', 'wise', 'pious', 'merciful', 'generous', 'temperate'];

const NAMES_F = ['Vael', 'Ashra', 'Nyxara', 'Morrigeth', 'Sythra', 'Ulvaine', 'Karissa', 'Zhaleth', 'Ombrel', 'Veshka', 'Irrathe', 'Draeneth', 'Malvessa', 'Xyrith', 'Oryndel', 'Hesperath', 'Ravenne', 'Thessaly'];
const NAMES_M = ['Malgor', 'Vorthak', 'Azrael', 'Kharzul', 'Nhedrak', 'Ulmoth', 'Baelrix', 'Szarnoth', 'Drevan', 'Morghul', 'Ashkaan', 'Vhor', 'Gorrath', 'Thaldrek', 'Ixmar', 'Zanthul', 'Orrimax', 'Kethrul'];
const BYNAMES = ['the Hollow Crown', 'Devourer of Realms', 'the Ashen Throne', 'Who Walks Under Black Stars', 'the Unlit', 'Mother of Ruin', 'the Pale Flame', 'Breaker of Oaths', 'the Endless Hunger', 'Lord of the Last Night', 'the Sundered Sun', 'Weaver of Dread'];

export function init(sim) {
  sim.demonRng = new RNG(`demon:${sim.world.seed}`);
  sim.demon = {
    sovereign: null, nextBirth: REBIRTH, reigns: [], heroes: [], cults: [], heroAfter: 0, count: 0,
    tally: {}, lost: [], // `lost`: people taken from towns, so tests can check that none were created
  };
  return sim.demon;
}
export const tally = (sim, k, n = 1) => { const t = sim.demon.tally; t[k] = (t[k] || 0) + n; };

// where the sovereign's reach is felt: its seat and the capitals of its dominions
export function presence(sim, S) {
  const pts = [{ x: S.x, y: S.y, cell: S.cell, seat: true }];
  for (const id of S.dominions) {
    const r = sim.realms[id];
    const cap = r?.alive ? sim.capital(r) : null;
    if (cap) pts.push({ x: cap.x, y: cap.y, cell: cap.cell, realm: id });
  }
  return pts;
}
const nearestTo = (sim, realm, pts) => {
  let best = 1e9, at = null;
  for (const s of sim.placesOf(realm)) for (const p of pts) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < best) { best = d; at = s; } }
  return { d: best, s: at };
};

// ---- the sovereign --------------------------------------------------------------------------------
function birth(sim, D) {
  const rng = sim.demonRng;
  const lairs = sim.beasts.filter((b) => b.alive && !b.sea);
  let x, y, cell;
  // not on some lonely isle: its host walks, so most capitals must be within reach on foot
  const caps = sim.aliveRealms().filter((r) => r.race !== 'undead' && r.race !== 'merfolk').map((r) => sim.capital(r)).filter(Boolean);
  const mainland = (b) => caps.filter((c) => { const t = legion.landRoute(sim, b, c); return t && t.km < 1900; }).length >= caps.length * 0.35;
  let seat = null;
  for (let t = 0; t < 8 && lairs.length && !seat; t++) { const b = lairs.splice(rng.int(0, lairs.length - 1), 1)[0]; if (mainland(b)) seat = b; else if (t === 7 || !lairs.length) seat = b; }
  if (seat) { const b = seat; x = b.x; y = b.y; cell = b.cell; } else {
    for (let t = 0; t < 400; t++) { const i = rng.int(0, N - 1); if (!isWaterBiome(sim.world.biome[i])) { cell = i; break; } }
    [x, y] = cellCenterKm(cell);
  }
  const female = rng.chance(0.5);
  const name = rng.pick(female ? NAMES_F : NAMES_M);
  const S = {
    id: D.count++, name, by: rng.pick(BYNAMES), female, title: female ? 'Demon Queen' : 'Demon King', born: sim.year, x, y, cell,
    power: 6000, host: 1500, fame: 0, alive: true, died: null, slayer: null, generals: [], dominions: [], taken: 0, struck: 0, eaten: 0, enslaved: 0,
    killed: 0, events: [], assaults: 0, lastHero: -99,
  };
  legion.ensure(S);
  sins.setup(sim, D, S);
  dynasty.setup(sim, S);
  D.sovereign = S;
  const where = sim.placeName(cell);
  const id = sim.log({
    cat: 'demon', sub: 'birth', title: `${S.title} ${S.name} is born in ${where}`, x, y, importance: 5,
    text: `In the wastes of ${where} a ${S.title.toLowerCase()} woke, ${S.name} ${S.by}. ${female ? 'She' : 'He'} wants every crown and every hearth under ${female ? 'her' : 'his'} hand and will not make peace until it is so. Its sin will show itself in time. The monsters of the wild already turn their heads toward ${female ? 'her' : 'him'}. ${D.reigns.length ? `${fmt(REBIRTH)} years have passed since the last of the line fell.` : 'The world has known no such terror in living memory.'}`,
    fields: [['Sovereign', `${S.name} ${S.by}`], ['Title', S.title], ['Born', `Year ${sim.year}`], ['Seat', where], ['Aim', 'To rule the whole world']],
  });
  S.events.push(id); S.birthEvent = id;
  tally(sim, 'sovereigns');
  return S;
}

function evilOf(c) {
  const bad = EVIL.filter((k) => has(c, k)).length, good = GOOD.filter((k) => has(c, k)).length;
  return { bad, good, factor: clamp(1 + 0.55 * bad - 0.4 * good, 0.2, 3.2) };
}

function know(sim, S, x, y, km = 620) {
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead') continue;
    const cap = sim.capital(r);
    if (cap && Math.hypot(cap.x - x, cap.y - y) < km) r.demonKnown = sim.year;
  }
}

// corruption: the longer a ruler lives near the sovereign's reach, the likelier it takes hold
function exposure(sim, D, S) {
  const rng = sim.demonRng;
  const pts = presence(sim, S);
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead' || r.race === 'merfolk' || r.dominion) continue;
    const c = sim.ruler(r);
    if (!c?.traits || !c.alive) continue;
    const { d } = nearestTo(sim, r, pts);
    const f = clamp(1 - d / 650, 0, 1);
    c.exposure = (c.exposure || 0) * (f > 0 ? 0.985 : 0.9) + f;
    r.exposure = c.exposure;
    if (f > 0.15) r.demonKnown = sim.year;
    if (c.exposure < 3 || sins.share(sim) >= sins.HALF) continue;
    const e = evilOf(c);
    const p = c.exposure * 0.005 * e.factor * (1 - 0.45 * level(r, FAITH)) * sins.sinData(S).corrupt;
    if (rng.chance(p)) corrupt(sim, D, S, r, c, { willing: e.bad >= 2 || (e.bad >= 1 && e.good === 0), how: 'exposure' });
  }
  // outlaw captains and fallen champions drift to the banner too
  if (sim.year % 3 === 0) {
    for (const c of sim.chars) {
      if (!c.alive || c.role !== 'outlaw' || c.demon || !rng.chance(0.012)) continue;
      c.demon = { year: sim.year, free: true }; S.generals.push(c.id); S.power += 150;
      const id = sim.log({ cat: 'demon', sub: 'general', title: `${fullName(c)} swears to ${S.name}`, text: `The outlaw ${fullName(c)} took the oath of the ${S.title.toLowerCase()} and rides as a general of its host.`, importance: 3 });
      S.events.push(id); tally(sim, 'outlawGenerals');
    }
  }
}

function corrupt(sim, D, S, realm, c, { willing, how, by = null }) {
  setTrait(c, 'corrupted', true);
  c.demon = { year: sim.year, realm: realm.id, willing };
  S.generals.push(c.id);
  realm.dominion = { year: sim.year, general: c.id, willing, how, slaves: 0, eaten: 0, died: 0, returned: 0, drained: 0 };
  S.dominions.push(realm.id); S.power += 600; S.fame += 3; S.taken++;
  leaveAlliance(sim, realm, `its ruler swore to the ${S.title.toLowerCase()}`, []);
  realm.trade.clear(); realm.overlord = null;
  for (const o of sim.realms) o.trade.delete(realm.id);
  const cap = sim.capital(realm);
  const text = how === 'exposure'
    ? `Year after year ${fullName(c)} sat close to the shadow of ${S.name}, and the whispers found a willing ear. ${realm.name} now answers to the ${S.title.toLowerCase()}, and its ruler rides as a general of the host.`
    : how === 'submit' ? `Facing the host of ${S.name}, ${fullName(c)} did not wait for the first battle: ${realm.name} bent the knee and its ruler took a general's oath.`
    : `The host of ${S.name} broke the defence of ${realm.name}. ${fullName(c)} was set over the ruins as a general, and the realm answers to the ${S.title.toLowerCase()}.`;
  const id = sim.log({
    cat: 'demon', sub: 'corruption', title: how === 'exposure' ? `${fullName(c)} of ${realm.name} is corrupted` : `${realm.name} falls under ${S.name}`, text, x: cap?.x, y: cap?.y, realms: [realm.id], settlements: cap ? [cap.id] : [], importance: 4,
    causes: [S.fronts.find((f) => f.realm === realm.id)?.event ?? sim.recall(realm, 'demon', 10)?.event ?? null], fields: [['Realm', realm.name], ['General', fullName(c)], ['How', how === 'exposure' ? 'Years of exposure' : how === 'submit' ? 'Submitted before the battle' : 'Broken in battle'], ['Joined', willing ? 'Willingly' : 'Against its will'], ['Sovereign', `${S.name} ${S.by}`]],
  });
  S.events.push(id); realm.dominion.event = id;
  sim.remember(realm, 'demon', id);
  know(sim, S, cap?.x ?? S.x, cap?.y ?? S.y);
  tally(sim, how === 'exposure' ? 'corrupted' : 'conquered'); if (willing) tally(sim, 'willing');
  return id;
}

// ---- war on the world ------------------------------------------------------------------------------
// ---- war on the world: the legions (src/sim/legion.js) ---------------------------------------------------
function breakRealm(sim, D, S, r, ruler, ratio, submit) {
  const rng = sim.demonRng;
  const e = ruler ? evilOf(ruler) : { bad: 0, good: 0, factor: 1 };
  for (const s of sim.placesOf(r)) { const dead = Math.round(s.pop * (submit ? 0.02 : 0.1)); s.pop -= dead; S.killed += dead; }
  S.power += 1500 - (submit ? 700 : 0); S.fame += 4;
  if (ruler && (submit || (e.bad >= 1 && rng.chance(0.4)))) { corrupt(sim, D, S, r, ruler, { willing: submit, how: submit ? 'submit' : 'conquest' }); return; }
  // a general is set over the realm
  if (ruler?.alive) kill(sim, ruler, `slain when the host of ${S.name} took ${r.name}`);
  const g = newCharacter(sim, r.race, { realm: r.id, role: 'general' });
  g.martial = clamp(g.martial + 0.2, 0, 1); g.cruelty = clamp(g.cruelty + 0.25, 0, 1);
  crown(sim, r, g);
  corrupt(sim, D, S, r, g, { willing: false, how: 'conquest' });
}
const API = { presence, nearestTo: (...a) => nearestTo(...a), evilOf, know, tally, breakRealm: (...a) => breakRealm(...a), liberate: (...a) => liberate(...a), sovereignFalls: (...a) => sovereignFalls(...a), succeed: (...a) => succeed(...a), depthOf: (...a) => depthOf(...a), redeemed: (...a) => redeemed(...a) };
function sovereignYear(sim, D, S) {
  const rng = sim.demonRng;
  S.power = clamp(S.power * 1.004 + 15 + 25 * S.dominions.length, 3000, 90000);
  S.fame += 0.02;
  sins.year(sim, D, S, API);
  exposure(sim, D, S);
  legion.year(sim, D, S, API);
  // generals who rule no realm can be killed by anyone
  for (const gid of [...S.generals]) {
    const g = sim.chars[gid];
    if (!g?.alive) { S.generals = S.generals.filter((x) => x !== gid); continue; }
    if (g.role !== 'ruler' && rng.chance(0.012)) { kill(sim, g, 'run down by those it had wronged'); S.generals = S.generals.filter((x) => x !== gid); tally(sim, 'generalsKilled'); }
  }
}

// ---- dominions: slaves and food ----------------------------------------------------------------------
function dominions(sim, D, S) {
  const rng = sim.demonRng;
  for (const id of S ? [...S.dominions] : []) {
    const realm = sim.realms[id], dom = realm.dominion;
    if (!realm.alive || !dom) { S.dominions = S.dominions.filter((x) => x !== id); continue; }
    const places = sim.placesOf(realm);
    if (!places.length) { S.dominions = S.dominions.filter((x) => x !== id); realm.dominion = null; if (realm.alive) fallRealm(sim, realm, `Its last places were devoured by the host of ${S.name}.`, dom.event); continue; }
    // the heir of a general is bound the same way
    const ruler = sim.ruler(realm);
    if (ruler && ruler.id !== dom.general) { setTrait(ruler, 'corrupted', true); ruler.demon = { year: sim.year, realm: realm.id, willing: dom.willing }; dom.general = ruler.id; S.generals.push(ruler.id); }
    const gen = sim.chars[dom.general];
    if (!gen?.alive) { liberate(sim, D, S, realm, 'its general is dead', 'general'); continue; }
    let eat = 0, slave = 0;
    for (const s of places) {
      const e = s.pop * 0.012, sl = s.pop * 0.008;
      s.pop -= e + sl; s.unrest = Math.min(100, s.unrest + 2); eat += e; slave += sl;
    }
    const died = dom.slaves * 0.06;
    dom.slaves += slave - died; dom.died += died; dom.eaten += eat; dom.drained += eat + slave;
    S.eaten += eat; S.enslaved += slave;
    tally(sim, 'eaten', eat); tally(sim, 'enslaved', slave); tally(sim, 'slaveDied', died);
    // the eaten fatten the dens nearest the realm, and its soldiers march with the host
    const cap0 = sim.capital(realm);
    if (cap0) for (const d of sim.dens.filter((o) => o.alive).sort((a, b) => dist(a, cap0) - dist(b, cap0)).slice(0, 3)) d.pop = Math.min(d.cap * 1.5, d.pop + eat * 0.004);
    legion.addThralls(S, 0.03 * soldiersOf(sim, realm));
    S.power += eat * 0.004;
    realm.stability = Math.max(8, realm.stability - 2);
    const pressure = 0.004 + (realm.stability < 25 ? 0.025 : 0) + (dom.willing ? -0.006 : 0.004);
    if (rng.chance(Math.max(0.002, pressure))) liberate(sim, D, S, realm, 'the people rose against the general', 'revolt');
  }
}

export function liberate(sim, D, S, realm, why, how) {
  const dom = realm.dominion;
  if (!dom) return;
  const ruler = sim.ruler(realm), c = sim.chars[dom.general];
  S.dominions = S.dominions.filter((x) => x !== realm.id);
  S.generals = S.generals.filter((x) => x !== dom.general);
  returnSlaves(sim, realm);
  realm.dominion = null;
  if (c?.traits && how !== 'deep' && how !== 'medium') { setTrait(c, 'corrupted', false); if (c.alive) c.demon = null; }
  realm.stigma = { year: sim.year, heavy: !!dom.willing, value: dom.willing ? 1.2 : 0.8, by: S.id };
  const cap = sim.capital(realm);
  const id = sim.log({
    cat: 'demon', sub: 'freed', title: `${realm.name} is free of the ${S.title.toLowerCase()}`, x: cap?.x, y: cap?.y, realms: [realm.id], importance: 4, causes: [dom.event],
    text: `${realm.name} threw off the rule of ${S.name} because ${why}. ${fmt(dom.returned)} of those carried off came home. ${dom.willing ? 'The realm had joined of its own will, and its neighbours will not forget it soon.' : 'The realm was taken against its will, but the stain still clings to its name.'}`,
    fields: [['Realm', realm.name], ['Under the sovereign', `${sim.year - dom.year} years`], ['Eaten by the host', fmt(dom.eaten)], ['Enslaved and returned', fmt(dom.returned)], ['Stigma', dom.willing ? 'Heavy (joined willingly)' : 'Light (taken by force)']],
  });
  S.events.push(id); realm.stigma.event = id;
  // a general slain on the throne leaves the seat empty: the realm crowns someone at once
  if (realm.alive && !sim.ruler(realm)?.alive) succession(sim, realm, sim.ruler(realm), id);
  blame(sim, D, S, realm, dom.willing);
  tally(sim, 'freed');
}

function returnSlaves(sim, realm) {
  const dom = realm.dominion, places = sim.placesOf(realm);
  const back = places.length ? Math.round(dom.slaves * 0.8) : 0;
  if (back > 0) for (const s of places) s.pop += back / places.length;
  dom.returned = back; dom.died += dom.slaves - back; dom.slaves = 0; // a fifth do not live to see the road home
  tally(sim, 'returned', back);
}

// realms that suffered keep a grievance against those who served
function blame(sim, D, S, realm, willing) {
  for (const o of sim.aliveRealms()) {
    if (o === realm || o.dominion || o.race === 'undead') continue;
    const m = o.memory?.demon;
    if (!m || sim.year - m.year > 80) continue;
    grievance(sim, o, realm, willing ? 24 : 6, 'demon');
  }
}

// ---- the sovereign falls -----------------------------------------------------------------------------
// write down a reign that has ended
function close(sim, D, S, hero, back = false) {
  const c = sim.chars[hero.ch];
  S.alive = false; S.died = sim.year; S.slayer = back ? null : hero.id;
  if (S.ch != null && !back) kill(sim, sim.chars[S.ch], `slain as ${S.title.toLowerCase()} by ${fullName(c)}`);
  const reign = { id: S.id, name: S.name, by: S.by, title: S.title, born: S.born, died: sim.year, slayer: S.slayer, redeemed: back, taken: S.taken, eaten: Math.round(S.eaten), enslaved: Math.round(S.enslaved), killed: Math.round(S.killed), fame: Math.round(S.fame), power: Math.round(S.power), seat: sim.placeName(S.cell), x: S.x, y: S.y, events: S.events, female: S.female, dominions: S.dominions.length, assaults: S.assaults, formerHero: S.formerHero, ch: S.ch, heirOf: S.heirOf, sin: S.sin, mind: S.mind, marks: S.marks, aim: S.aim, knives: S.knives, heir: null, mighty: S.mighty, peak: S.peak, victories: S.victories, castle: S.castle, trail: S.trail, guards: S.guards, known: S.known, family: S.family };
  D.reigns.push(reign);
  tally(sim, back ? 'sovereignsRedeemed' : 'sovereignsSlain');
  dynasty.fallen(sim, D, S, hero, API, back);
  return reign;
}

// the one who killed it takes its place: no aftermath and no quiet century
function succeed(sim, D, S, hero) {
  const reign = close(sim, D, S, hero);
  const id = sim.log({ cat: 'demon', sub: 'fall', title: `${S.title} ${S.name} is slain`, x: S.x, y: S.y, importance: 5, causes: [S.events[S.events.length - 1]],
    text: `${S.name} ${S.by}, ${S.title.toLowerCase()} for ${sim.year - S.born} years, is dead at the hand of ${fullName(sim.chars[hero.ch])}. The host does not scatter.`,
    fields: [['Sovereign', `${S.name} ${S.by}`], ['Reign', `${sim.year - S.born} years`], ['Slain by', fullName(sim.chars[hero.ch])]] });
  S.events.push(id); S.fallEvent = id;
  const r = heir.rise(sim, D, S, hero, API);
  reign.heir = r.N.id;
  return r;
}

// the rare way back: the one on the throne is reached, and lays it down
function redeemed(sim, D, S, h, by) {
  const c = sim.chars[h.ch];
  sovereignFalls(sim, D, S, h, by);
  h.status = 'redeemed'; h.endYear = sim.year;
  c.role = 'exile'; c.sovereign = null; c.deathAge = sim.age(c) + sim.demonRng.int(3, 25);
  const text = `${fullName(by)} would not give up, and in the end ${fullName(c)} laid the throne down and came out of it.`;
  h.fate = { key: 'redeemed', cls: 'normal', tone: sim.demonRng.pick(['hopeful', 'bleak', 'romantic']), year: sim.year, text };
  h.epic += ` ${text}`; h.events.push(S.fallEvent); (by.record ||= []).push(S.fallEvent);
}

function sovereignFalls(sim, D, S, hero, by = null) {
  const c = sim.chars[hero.ch];
  legion.disband(sim, S);
  sins.fallen(S);
  close(sim, D, S, hero, !!by);
  D.nextBirth = sim.year + REBIRTH; D.sovereign = null; D.heroAfter = 0;
  const id = sim.log({ cat: 'demon', sub: 'fall', title: by ? `${S.title} ${S.name} lays down the throne` : `${S.title} ${S.name} is slain`, x: S.x, y: S.y, importance: 5, causes: [S.events[S.events.length - 1]],
    text: `${S.name} ${S.by}, ${S.title.toLowerCase()} for ${sim.year - S.born} years, ${by ? `was reached by ${fullName(by)} and is ${fullName(c)} again` : `is dead at the hand of ${fullName(c)}`}. The host scatters, the generals lose what the dark gave them, and ${S.dominions.length} realm${S.dominions.length === 1 ? '' : 's'} wake from its rule. Another will be born in ${REBIRTH} years.`,
    fields: [['Sovereign', `${S.name} ${S.by}`], ['Reign', `${sim.year - S.born} years`], [by ? 'Brought back by' : 'Slain by', fullName(by || c)], ['Dominions at the end', String(S.dominions.length)], ['People eaten by the host', fmt(S.eaten)], ['People carried into bondage', fmt(S.enslaved)]] });
  S.events.push(id); S.fallEvent = id;
  aftermath(sim, D, S);
}

// depth of the corruption decides what becomes of those who served
export function depthOf(sim, c, dom) {
  const e = evilOf(c);
  const score = (sim.year - (dom.year || sim.year)) / 40 + 0.35 * e.bad - 0.3 * e.good + (dom.willing ? 0.4 : 0);
  return { score, depth: score < 0.9 ? 'shallow' : score < 1.8 ? 'medium' : 'deep' };
}

function aftermath(sim, D, S) {
  const rng = sim.demonRng;
  for (const id of [...S.dominions]) {
    const realm = sim.realms[id], dom = realm.dominion;
    if (!realm.alive || !dom) continue;
    const c = sim.chars[dom.general];
    const { depth, score } = depthOf(sim, c || {}, dom);
    const cap = sim.capital(realm);
    const head = { cat: 'demon', x: cap?.x, y: cap?.y, realms: [realm.id], importance: 4, causes: [S.fallEvent] };
    if (depth === 'deep' && c?.alive) {
      liberate(sim, D, S, realm, 'its master is dead, but its ruler will not let the old oath go', 'deep');
      realm.renegade = { year: sim.year, ruler: c.id };
      c.demon = { ...(c.demon || {}), renegade: true };
      realm.stigma.value = Math.max(realm.stigma.value, 1.3); realm.stigma.heavy = true;
      sim.log({ ...head, sub: 'renegade', title: `${fullName(c)} keeps faith with the dead sovereign`, text: `${fullName(c)} of ${realm.name} did not wake. The ruler keeps the old oath and the realm stays under a dark hand, now with no master to restrain it. The neighbours arm themselves.`, fields: [['Ruler', fullName(c)], ['Depth of corruption', 'Deep']] });
      tally(sim, 'deep');
    } else if (depth === 'medium' && c?.alive) {
      liberate(sim, D, S, realm, 'the dark withdrew from it', 'medium');
      realm.fading = { until: sim.year + 10, ruler: c.id };
      sim.log({ ...head, sub: 'fading', title: `The hold fades slowly in ${realm.name}`, text: `${fullName(c)} of ${realm.name} stirred as if from a long fever. The hold of ${S.name} thins year by year, but the court still whispers, and few trust the ruler.`, fields: [['Ruler', fullName(c)], ['Depth of corruption', 'Medium'], ['The hold ends', `Year ${sim.year + 10}`]] });
      tally(sim, 'medium');
    } else {
      liberate(sim, D, S, realm, 'its master is dead and the hold broke at once', 'shallow');
      if (c?.alive) {
        c.demon = null;
        if ((c.epithet?.rank || 0) < 4) { if (c.epithet) (c.formerly ||= []).push(c.epithet.text); c.epithet = { text: 'the Tainted', rank: 4, year: sim.year, why: 'the years they served the demon' }; }
        realm.legitimacy = Math.max(5, (realm.legitimacy || 50) - 12);
      }
      tally(sim, 'shallow');
    }
    void score;
  }
  // generals who ruled no realm
  for (const gid of [...S.generals]) {
    const g = sim.chars[gid];
    if (!g?.demon || !g.alive || g.realm != null && sim.realms[g.realm]?.ruler === g.id) continue;
    const years = sim.year - g.demon.year, score = years / 35 + (g.cruelty - 0.5) - (g.demon.fallen ? 0.3 : 0);
    const depth = score < 0.6 ? 'shallow' : score < 1.2 ? 'medium' : 'deep';
    if (depth === 'deep') {
      D.cults.push({ ch: g.id, year: sim.year, sovereign: S.id, alive: true });
      sim.log({ cat: 'demon', sub: 'cult', title: `${fullName(g)} gathers a cult of the dead sovereign`, text: `${fullName(g)}, a general of ${S.name}, vanished into the wilds and now teaches that the ${S.title.toLowerCase()} will return. Anyone can kill a cult leader, but few know where to look.`, importance: 3, causes: [S.fallEvent] });
      tally(sim, 'cults');
    } else if (depth === 'medium') {
      g.demon = null; g.role = 'exile';
      if (rng.chance(0.4)) kill(sim, g, 'hunted down after the fall of the sovereign');
    } else g.demon = null;
  }
  S.generals = [];
}

function lateYear(sim, D) {
  const rng = sim.demonRng;
  // medium: the hold fades and may end in a coup
  for (const r of sim.aliveRealms()) {
    if (r.fading) {
      const c = sim.chars[r.fading.ruler];
      if (!c?.alive || r.ruler !== c.id) { r.fading = null; continue; }
      if (rng.chance(0.15)) {
        const id = sim.log({ cat: 'demon', sub: 'coup', title: `${fullName(c)} is cast down in ${r.name}`, realms: [r.id], importance: 3, text: `Those who remembered the years under ${'the dead sovereign'} cast ${fullName(c)} out of the palace of ${r.name} before the hold could end.` });
        setTrait(c, 'corrupted', false); kill(sim, c, 'cast down by those who remembered the demon');
        r.fading = null; succession(sim, r, c, id); tally(sim, 'coups');
      } else if (sim.year >= r.fading.until) {
        setTrait(c, 'corrupted', false); c.demon = null; r.fading = null;
        sim.log({ cat: 'demon', sub: 'woke', title: `The last hold breaks in ${fullName(c)}`, realms: [r.id], importance: 3, text: `At last the ruler of ${r.name} was free of the dark. The memory remains.` });
        tally(sim, 'woke');
      }
    }
    if (r.renegade) {
      const c = sim.chars[r.renegade.ruler];
      if (!c?.alive || r.ruler !== c.id) { r.renegade = null; }
    }
  }
  // cults: leaders can be hunted down by anyone
  for (const k of D.cults) {
    if (!k.alive) continue;
    const g = sim.chars[k.ch];
    if (!g.alive) { k.alive = false; continue; }
    if (rng.chance(0.03)) { kill(sim, g, 'run to ground by those they had hurt'); k.alive = false; tally(sim, 'cultsEnded'); }
  }
  // stigma: it fades slowly, and the neighbours remember
  for (const r of sim.aliveRealms()) {
    const st = r.stigma;
    if (!st) continue;
    st.value *= st.heavy ? 0.9955 : 0.989;
    if (st.value < 0.05) { r.stigma = null; continue; }
    const cap = sim.capital(r);
    if (!cap) continue;
    for (const o of sim.aliveRealms()) {
      if (o === r || o.race === 'undead') continue;
      const c2 = sim.capital(o);
      if (c2 && dist(c2, cap) < 420) addOpinion(sim, o, r, -0.35 * st.value);
    }
  }
}

// ---- the yearly pass ---------------------------------------------------------------------------------
export function year(sim) {
  const D = sim.demon || init(sim);
  let S = D.sovereign;
  if (!S && sim.year >= D.nextBirth) S = birth(sim, D);
  else if (S) sovereignYear(sim, D, S);
  dominions(sim, D, S);
  heroes.year(sim, D, API);
  // a throne weakened late in the year (a hero who has just taken it) cannot hold a host sized for the old might
  const T = D.sovereign;
  if (T?.reserve) { const over = legion.totalHost(T) - T.power * 1.4; if (over > 0) legion.hurt(T, over); }
  lateYear(sim, D);
}

export const demonOf = (sim) => sim.demon?.sovereign || null;
export const heroOf = (sim, c) => (c?.hero != null ? sim.demon?.heroes[c.hero] : null);
