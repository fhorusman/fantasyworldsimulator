// Stage 27: the notable tier and the priesthood.
// Named people who are made only when something needs them (a high priest, a keeper of a holy place, a captain of the
// watch, a smith who forged a relic), kept once made, and not updated unless they hold a post. Their own random stream
// (`folk:<seed>`) and their own list (`sim.folk.people`, not `sim.chars`), so the rest of the history is untouched.
import { RNG } from '../core/rng.js';
import { Namer } from '../core/names.js';
import { RACES } from './defs.js';
import { TRAITS } from './traits.js';
import { earlyDeath } from './realms.js';
import { claimSet } from './holy.js';
import * as ties from './ties.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const CAP = 2000;
// [man, woman]
export const TITLES = {
  head: ['High Priest', 'High Priestess'], abbot: ['Abbot', 'Abbess'], oracle: ['Oracle', 'Oracle'], warden: ['Warden', 'Warden'],
  master: ['Master of the Order', 'Mistress of the Order'], knight: ['Holy Knight', 'Holy Knight'],
  priest: ['Priest', 'Priestess'], preacher: ['Preacher', 'Preacher'], elder: ['Elder', 'Elder'], captain: ['Captain of the watch', 'Captain of the watch'], smith: ['Smith', 'Smith'], reeve: ['Reeve', 'Reeve'], cultleader: ['Hierophant', 'Hierophant'], cultist: ['Initiate', 'Initiate'], seer: ['Seer', 'Seer'],
};
const CLERGY = ['wise', 'just', 'charismatic', 'merciful', 'patient', 'generous', 'pious', 'diligent', 'shrewd', 'cunning', 'ambitious', 'proud', 'stubborn', 'bigot', 'greedy', 'cruel', 'idealist', 'cautious'].filter((k) => TRAITS[k]);
const ZEALOUS = new Set(['pious', 'charismatic', 'idealist', 'bigot']), COOL = new Set(['cautious', 'greedy', 'shrewd']);
const SEAT_ROLE = { ley_nexus: 'oracle', crystal_cavern: 'oracle', floating_isle: 'oracle', waterfall: 'oracle', ancient_tree: 'warden', petrified_grove: 'warden', peak: 'abbot' };
const ORDER_NAMES = ['Knights', 'Brothers', 'Wardens', 'Hand', 'Lances', 'Keepers'];

export function initFolk(sim) {
  const rng = new RNG(`folk:${sim.world.seed}`);
  sim.folk = { rng, namer: new Namer(rng), people: [], heads: {}, officiants: {}, orders: [], tally: { made: 0, deaths: 0, successions: 0 }, started: false };
}

// ---- people --------------------------------------------------------------------------------------------------
export const titleOf = (p) => TITLES[p.role]?.[p.female ? 1 : 0] || p.role;

// a person's state now, computed and never stored, so a person nobody looks at costs nothing
export function stateOf(sim, p) {
  const age = sim.year - p.born;
  if (!p.alive) return { alive: false, age: p.died - p.born, died: p.died, cause: p.cause };
  if (age >= p.deathAge) { const at = p.born + p.deathAge; const q = { id: p.id, born: p.born, race: p.race }; return { alive: false, age: p.deathAge, died: at, cause: p.deathAge < RACES[p.race].life[0] ? earlyDeath({ year: at }, q) : 'old age' }; }
  return { alive: true, age };
}

export function person(sim, { town, role, faith = null, age = null, born = null, bias = null, house = null }) {
  const F = sim.folk;
  if (!town || F.people.length >= CAP) return null;
  const { rng, namer } = F;
  const race = RACES[town.race] ? town.race : 'human', def = RACES[race];
  const female = rng.chance(race === 'merfolk' || race === 'fae' ? 0.55 : 0.45);
  const a = age ?? rng.int(def.adult + Math.round(def.life[0] * 0.15), Math.round(def.life[0] * 0.7));
  let deathAge = rng.int(def.life[0], def.life[1]);
  if (rng.chance(0.12)) deathAge = rng.int(Math.max(2, Math.round(def.adult * 0.8)), Math.round(def.life[0] * 0.62));
  const b = born ?? sim.year - a;
  deathAge = Math.max(deathAge, sim.year - b + rng.int(1, 6));
  const traits = [];
  if (bias) traits.push(rng.pick(bias.filter((k) => TRAITS[k])));
  while (traits.length < (rng.chance(0.4) ? 3 : 2)) { const t = rng.pick(CLERGY); if (!traits.includes(t)) traits.push(t); }
  const p = {
    id: F.people.length, name: namer.personal(race, female), house: house || namer.house(race), race, female, born: b, deathAge, alive: true, died: null, cause: null,
    town: town.id, faith: faith ?? town.religion ?? null, role, traits, deeds: [], history: [], since: sim.year, fate: null,
  };
  F.people.push(p); F.tally.made++;
  return p;
}

export const traitText = (p) => p.traits.map((k) => TRAITS[k].label.toLowerCase()).join(' and ');
// "a proud and merciful", "an idealist and cautious"
export const aTraits = (p) => { const t = traitText(p); return `${/^([aeiou]|hon)/.test(t) ? 'an' : 'a'} ${t}`; };
export const fullName = (p) => `${p.name} ${p.house}`;

// a deed in a person's life: a line on their card and a link to the chronicle record
export function deed(sim, p, text, eventId = null) {
  if (!p) return;
  p.deeds.push({ year: sim.year, text, event: eventId });
  if (eventId != null) p.history.push(eventId);
}
export function addToEvent(sim, id, sentence) {
  const e = sim.events[id];
  if (!e || !sentence) return;
  if (e.plain && e.text.includes(e.plain)) { const was = e.plain; e.plain = `${was} ${sentence}`; e.text = e.text.replace(was, e.plain); } // the voice wraps the plain text
  else e.text = `${e.text} ${sentence}`;
}
function die(sim, p, cause) {
  if (!p.alive) return;
  p.alive = false; p.died = sim.year; p.cause = cause; sim.folk.tally.deaths++;
}
function settle(sim, p) { // bring a person's recorded life up to now (only for those who hold a post)
  const s = stateOf(sim, p);
  if (p.alive && !s.alive) { p.alive = false; p.died = s.died; p.cause = s.cause; sim.folk.tally.deaths++; }
  return p.alive;
}

// the place a faith is strongest: the town with most of its followers
function seatOf(sim, rel) {
  let best = null;
  for (const s of sim.settlements) if (s.type === 'town' && s.religion === rel.id && s.pop > 0 && (!best || s.pop > best.pop)) best = s;
  return best;
}
const townOf = (sim, p) => sim.settlements[p.town];

// ---- posts ---------------------------------------------------------------------------------------------------
export function keeperOf(sim, site, silent = true) {
  const F = sim.folk;
  let k = site.keeper != null ? F.people[site.keeper] : null;
  if (k && settle(sim, k)) return k;
  if (k) { site.notes.push({ year: sim.year, text: `${titleOf(k)} ${fullName(k)} died${k.cause ? ` of ${k.cause}` : ''}.` }); site.keeper = null; }
  const holder = site.holder != null ? sim.realms[site.holder] : null, town = site.town != null ? sim.settlements[site.town] : null;
  if (!holder || !town || !claimSet(sim, site).has(holder.religion)) return null;
  k = person(sim, { town, role: SEAT_ROLE[site.type] || 'warden', faith: holder.religion });
  if (!k) return null;
  site.keeper = k.id;
  if (F.started) site.notes.push({ year: sim.year, text: `${titleOf(k)} ${fullName(k)} took the keys.` });
  deed(sim, k, `Took the keys of ${site.name}${F.started ? '' : ' (before the record begins)'}.`);
  return k;
}

function headOf(sim, rel) {
  const F = sim.folk;
  let h = F.heads[rel.id] != null ? F.people[F.heads[rel.id]] : null;
  return h && h.alive ? h : null;
}
export const headFor = (sim, faith) => (sim.folk ? headOf(sim, sim.religions[faith]) : null);

// the zeal a high priest lends his people's pilgrimages: 0.88 to 1.2
export function priestFactor(sim, faith) {
  const h = sim.folk && headOf(sim, sim.religions[faith]);
  if (!h) return 1;
  let f = 1; for (const t of h.traits) f += ZEALOUS.has(t) ? 0.08 : COOL.has(t) ? -0.06 : 0;
  return Math.min(1.2, Math.max(0.88, f));
}
// an order guarding the place makes a theft much rarer
export function guardFactor(sim, site) {
  const o = sim.folk?.orders.find((x) => x.active && x.seat === site.id);
  return o && site.holder != null && sim.religions[sim.realms[site.holder].religion].id === o.faith ? 0.35 : 1;
}

function logClergy(sim, { title, text, at, realms = [], importance = 2, fields = [], faith }) {
  return sim.log({ cat: 'religion', sub: 'clergy', title, text, x: at?.x, y: at?.y, realms: realms.filter((v) => v != null), settlements: at?.id != null && at.type ? [at.id] : [], importance, fields: [['Faith', sim.religions[faith].name], ...fields] });
}

function heads(sim) {
  const F = sim.folk;
  for (const rel of sim.religions) {
    if (!(rel.followers > 2000)) continue;
    let h = F.heads[rel.id] != null ? F.people[F.heads[rel.id]] : null;
    if (h && settle(sim, h)) continue;
    const town = seatOf(sim, rel);
    if (!town) continue;
    const n = person(sim, { town, role: 'head', faith: rel.id });
    if (!n) continue;
    F.heads[rel.id] = n.id;
    if (!F.started) { deed(sim, n, `Led ${rel.name} when the record begins.`); continue; }
    if (!h) { deed(sim, n, `Became the first ${titleOf(n)} of ${rel.name}.`); continue; }
    F.tally.successions++;
    const big = rel.followers > 40000;
    const id = logClergy(sim, {
      title: `${rel.name} chooses a new ${titleOf(n).toLowerCase()}`,
      text: `${titleOf(h)} ${fullName(h)} of ${rel.name} died ${h.cause === 'old age' ? 'of old age' : `of ${h.cause}`}, aged ${h.died - h.born}, after ${sim.year - h.since} years at the head of the faith. The priests chose ${fullName(n)}, ${aTraits(n)} ${RACES[n.race].one.toLowerCase()} of ${townOf(sim, n).name}, to follow ${h.female ? 'her' : 'him'}.`,
      at: townOf(sim, n), importance: big ? 2 : 1, faith: rel.id,
      fields: [['Died', `${titleOf(h)} ${fullName(h)}`], ['Chosen', `${titleOf(n)} ${fullName(n)}`], ['Followers', rel.followers.toLocaleString('en')]],
    });
    rel.lastSucc = sim.year;
    deed(sim, h, `Died after ${sim.year - h.since} years as ${titleOf(h)} of ${rel.name}.`, id);
    deed(sim, n, `Chosen ${titleOf(n)} of ${rel.name}.`, id);
    if (sim.ties) ties.rivalAfterSuccession(sim, n, rel);
  }
}

function orders(sim) {
  const F = sim.folk, rng = F.rng;
  for (const o of F.orders) {
    if (!o.active) continue;
    const site = sim.holy.sites[o.seat], holder = site.holder != null ? sim.realms[site.holder] : null;
    const kept = holder && holder.religion === o.faith;
    o.lost = kept ? 0 : o.lost + 1;
    const m = F.people[o.master];
    if (!settle(sim, m)) {
      const town = site.town != null ? sim.settlements[site.town] : null;
      const n = kept && town ? person(sim, { town, role: 'master', faith: o.faith }) : null;
      o.notes.push({ year: sim.year, text: `${titleOf(m)} ${fullName(m)} died${n ? `; ${fullName(n)} was chosen` : ''}.` });
      if (n) { o.master = n.id; n.order = o.id; deed(sim, n, `Chosen ${titleOf(n)} of ${o.name}.`, o.history.at(-1)); }
    }
    if (o.lost >= 25 || sim.religions[o.faith].followers < 3000) {
      o.active = false; o.ended = sim.year;
      const id = logClergy(sim, { title: `${o.name} is scattered`, text: `Without ${site.name} to guard, and with the faithful thinned, ${o.name} broke up. Its knights went home, took service with other lords, or took to the road.`, at: site, faith: o.faith, importance: 2, fields: [['Order', o.name], ['Seat', site.name]] });
      o.history.push(id); site.history.push(id);
    }
  }
  if (sim.year < 30 || !rng.chance(0.03)) return;
  for (const rel of sim.religions) {
    if (rel.zeal < 0.5 || rel.followers < 15000 || F.orders.some((o) => o.active && o.faith === rel.id)) continue;
    const seats = sim.holy.sites.filter((s) => s.holder != null && sim.realms[s.holder].religion === rel.id && claimSet(sim, s).has(rel.id) && s.town != null && !F.orders.some((o) => o.active && o.seat === s.id)).sort((a, b) => b.pilgrims - a.pilgrims);
    const site = seats[0];
    if (!site) continue;
    const town = sim.settlements[site.town], god = sim.gods[rel.god];
    const master = person(sim, { town, role: 'master', faith: rel.id, age: undefined });
    if (!master) continue;
    const o = { id: F.orders.length, name: `The ${rng.pick(ORDER_NAMES)} of ${god.name}`, faith: rel.id, seat: site.id, founded: sim.year, master: master.id, active: true, ended: null, lost: 0, history: [], notes: [] };
    master.order = o.id;
    F.orders.push(o);
    const holder = sim.realms[site.holder];
    const id = logClergy(sim, {
      title: `${o.name} are sworn at ${site.name}`,
      text: `${fullName(master)}, ${aTraits(master)} ${RACES[master.race].one.toLowerCase()} of ${town.name}, gathered the zealous of ${rel.name} at ${site.name} and swore them to its defence. ${holder.name} gave them the keep, and the pilgrims go in safer for it.`,
      at: site, realms: [holder.id], faith: rel.id, importance: 3, fields: [['Order', o.name], ['Master', `${titleOf(master)} ${fullName(master)}`], ['Seat', site.name]],
    });
    o.history.push(id); site.history.push(id); deed(sim, master, `Founded ${o.name} at ${site.name}.`, id);
    break; // one order a year at most
  }
}

export function initYear(sim) { // quiet creation of the first holders, at year 0
  heads(sim);
  for (const site of sim.holy.sites) keeperOf(sim, site);
  sim.folk.started = true;
}

export function year(sim) {
  if (!sim.folk) return;
  if (!sim.folk.started) { initYear(sim); return; }
  heads(sim);
  for (const site of sim.holy.sites) if (site.holder != null) keeperOf(sim, site);
  orders(sim);
}

// ---- hooks used by the holy places ---------------------------------------------------------------------------
// the keeper of a place that has just fallen to unbelievers: a sentence for the record
export function keeperFalls(sim, site, now, id) {
  const F = sim.folk, rng = F.rng, k = site.keeper != null ? F.people[site.keeper] : null;
  if (!k || !settle(sim, k)) return;
  const roll = rng.range(0, 1), name = `${titleOf(k)} ${fullName(k)}`;
  let line;
  if (roll < 0.3) { die(sim, k, 'killed at the altar'); line = `${name} was cut down at the altar.`; }
  else if (roll < 0.65) { k.exile = site.id; site.exiled = k.id; line = `${name} fled with the lamps to the faithful, and is not forgotten.`; }
  else if (roll < 0.85) { k.serving = now.id; line = `${name} stayed on, a servant of the new rulers, and keeps the stones swept.`; }
  else { k.captive = sim.year; line = `${name} was taken away in chains.`; }
  deed(sim, k, line, id);
  addToEvent(sim, id, line);
  site.notes.push({ year: sim.year, text: line });
  site.keeper = null;
}
// a restored place may take back the keeper who fled
export function keeperReturns(sim, site, id) {
  const F = sim.folk, k = site.exiled != null ? F.people[site.exiled] : null;
  if (!k || !settle(sim, k) || !k.exile) return;
  delete k.exile; delete k.captive; delete k.serving; site.exiled = null; site.keeper = k.id;
  const line = `${titleOf(k)} ${fullName(k)}, who left in the dark days, came home to the keys.`;
  deed(sim, k, line, id); addToEvent(sim, id, line); site.notes.push({ year: sim.year, text: line });
}
// theft: the captain of the watch answers for it
export function watchAnswers(sim, site, id) {
  const town = site.town != null ? sim.settlements[site.town] : null;
  if (!town) return;
  const F = sim.folk, c = person(sim, { town, role: 'captain', faith: town.religion });
  if (!c) return;
  const roll = F.rng.range(0, 1), name = `${titleOf(c)} ${fullName(c)}`;
  let line;
  if (roll < 0.35) line = `${name} was dismissed in disgrace.`;
  else if (roll < 0.5) { die(sim, c, 'the rope'); line = `${name} was hanged for it.`; }
  else line = `${name} swore to bring the thieves to justice.`;
  deed(sim, c, `The relic was stolen on ${c.female ? 'her' : 'his'} watch at ${site.name}. ${line}`, id); addToEvent(sim, id, line);
}
// a fake relic had a maker
export function forger(sim, rel, where) {
  const town = where.id != null && where.type ? where : sim.settlements.filter((s) => s.type === 'town').sort((a, b) => dist(a, where) - dist(b, where))[0];
  if (!town) return null;
  const F = sim.folk, ago = Math.min(F.rng.int(25, 140), Math.max(10, (RACES[town.race]?.life[1] ?? 80) - 55)); // a short-lived people's forger cannot have worked long ago
  const s = person(sim, { town, role: 'smith', faith: town.religion, age: F.rng.int(26, 50), born: sim.year - ago - 35 });
  if (!s) return null;
  s.born = sim.year - ago - F.rng.int(26, 50); s.deathAge = Math.max(s.deathAge, ago + 5);
  rel.maker = s.id; s.made = rel.id;
  return { smith: s, ago };
}
export function elderFinds(sim, rel, where, id) {
  const town = sim.settlements.filter((s) => s.pop > 0).sort((a, b) => dist(a, where) - dist(b, where))[0];
  if (!town) return;
  const e = person(sim, { town, role: 'elder', faith: town.religion });
  if (!e) return;
  const line = `${titleOf(e)} ${fullName(e)} of ${town.name} knew the casket for what it was.`;
  deed(sim, e, `Recognised ${rel.name} when it was dug up.`, id); addToEvent(sim, id, line);
}
// the great pilgrimage is walked behind the high priest of the largest faith among the pilgrims
export function leadsPilgrims(sim, site, from, id) {
  const r = from[0];
  if (!r) return;
  const h = headFor(sim, r.religion);
  if (!h) return;
  const line = `${titleOf(h)} ${fullName(h)} walked at the head of them.`;
  deed(sim, h, `Led the great pilgrimage to ${site.name}.`, id); addToEvent(sim, id, line);
}
export function peopleOfSite(sim, site) { return site.keeper != null ? [sim.folk.people[site.keeper]] : []; }
export function exposeForger(sim, rel, where, id) {
  const f = forger(sim, rel, where);
  if (!f) return;
  const line = `The forger was ${fullName(f.smith)}, a smith of ${townOf(sim, f.smith).name}, who made it about ${f.ago} years ago and sold it as the gift of a god.`;
  deed(sim, f.smith, `Made ${rel.name}, which was sold as a gift of the god and shown to be a forgery ${f.ago} years later.`, id);
  addToEvent(sim, id, line);
}

// the priest who leads a realm's rites: made when first needed, replaced when he dies or is driven out
export function officiantOf(sim, realm) {
  const F = sim.folk;
  let p = F.officiants[realm.id] != null ? F.people[F.officiants[realm.id]] : null;
  if (p && settle(sim, p) && !p.disgraced) return p;
  const town = sim.capital(realm) || sim.placesOf(realm)[0];
  const n = town ? person(sim, { town, role: 'priest', faith: realm.religion }) : null;
  if (n) F.officiants[realm.id] = n.id;
  return n;
}
export const killPerson = (sim, p, cause) => die(sim, p, cause);
export const isAlive = (sim, p) => settle(sim, p);
// a founder or a missionary named for a record that already exists (used by older schisms and conversions)
export function preacherAt(sim, town, faith, bias) { return person(sim, { town, role: 'preacher', faith, bias }); }
