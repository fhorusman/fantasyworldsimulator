// Realms and the people who rule them: succession, coups, uprisings, hordes, rise and fall.
import { lingering, legitimacyFrom as bodyLegitimacy, wound } from './body.js';
import { legit as songLegit } from './song.js';
import { bodyWays } from './culture-data.js';
import { cultureOf } from './culture.js';
import { plotting } from './mind.js';
import { realmBorn } from './culture.js';
import { heirOf, shares, legitimacyFrom, unrestFrom } from './ways.js';
import { clamp } from '../core/rng.js';
import { N } from '../gen/constants.js';
import { RACES, GOVS, TITLE_VARIANTS, REALM_COLORS } from './defs.js';
import { roman } from '../core/names.js';
import { religionFor } from './religion.js';

import { transfer, pickCapital, createSettlement, suitability, spacingOk, nameRealm } from './settlements.js';
import { startWar, dropFromWars, soldiersOf } from './war.js';
import { travel, envoy, approach, splitFleet } from './logistics.js';
import { leaveAlliance } from './diplomacy.js';
import { awaken, temperOf, cripple } from './rulers.js';
import { elders } from './tribal.js';
import { endow, grace } from './crafts.js';

// two realms in five use the plain title of their government; the rest have a style of their own
export function titleFor(realm, ch) {
  const own = TITLE_VARIANTS[realm.gov];
  const roll = realm.titleRoll ?? 0;
  const pair = own && roll % 5 >= 2 ? own[((roll / 5) | 0) % own.length] : GOVS[realm.gov].titles;
  return pair[ch.female ? 1 : 0];
}
export const fullName = (ch) => `${ch.name}${ch.reign?.shown ? ` ${roman(ch.reign.n)}` : ''} ${ch.epithet ? ch.epithet.text : ch.house}`;

// crowned heads are numbered: lines that pass by blood, and the heads of a theocracy
export const numbered = (realm) => !!GOVS[realm.gov].hereditary || realm.gov === 'Theocracy';

// families and sacred offices reuse the names of those who ruled before
function dynasticName(sim, c, realm) {
  if (!realm || !numbered(realm) || (c.role !== 'heir' && c.role !== 'noble')) return;
  const parent = c.parent != null ? sim.chars[c.parent] : null;
  const taken = new Set((parent?.children || []).map((id) => sim.chars[id]).filter((k) => k.alive).map((k) => k.name));
  const pool = [...realm.rulers.map((id) => sim.chars[id]), ...(parent ? [parent] : [])].filter((k) => k.female === c.female && k.race === c.race && !taken.has(k.name));
  if (pool.length && sim.rng.chance(c.role === 'heir' || realm.gov === 'Theocracy' ? 0.6 : 0.35)) c.name = sim.rng.pick(pool).name;
}

export function newCharacter(sim, race, { age, role = 'noble', realm = null, house, parent = null } = {}) {
  const { rng } = sim;
  const def = RACES[race];
  const female = rng.chance(race === 'merfolk' || race === 'fae' ? 0.55 : 0.42);
  const a = age ?? rng.int(def.adult + 4, Math.round(def.life[0] * 0.65) + 5);
  let deathAge = rng.int(def.life[0], def.life[1]);
  if (rng.chance(0.15)) deathAge = rng.int(Math.max(2, Math.round(def.adult * 0.6)), Math.round(def.life[0] * 0.62));
  deathAge = Math.max(deathAge, a + rng.int(1, 6));
  const t = () => clamp(0.5 + rng.gauss() * 0.22, 0, 1);
  const c = {
    id: sim.chars.length, name: sim.namer.personal(race, female), house: house || sim.namer.house(race), race, female, born: sim.year - a, deathAge,
    alive: true, died: null, cause: null, realm, role, martial: t(), ambition: t(), wisdom: t(), greed: t(), piety: t(), charisma: t(), cruelty: t(), children: [], parent, since: null, deeds: [],
  };
  if (race === 'orc') { c.martial = clamp(c.martial + 0.12, 0, 1); c.ambition = clamp(c.ambition + 0.1, 0, 1); }
  dynasticName(sim, c, sim.realms[realm]);
  sim.chars.push(c);
  return c;
}

// "Old age" is only for those past their people's prime (the start of its natural span). Earlier, something else took
// them. The pick draws no random numbers, so it never changes the course of a history.
const SICKNESS = ['a sudden fever', 'a wasting sickness', 'a winter lung sickness', 'the bloody flux', 'a festering wound', 'a failing heart'];
const ACCIDENT = ['a fall from the saddle', 'a hunting accident', 'drowning at a river crossing', 'the fall of a rotten roof', 'a fire in the night', 'a bad fall on a mountain path'];
const CHILDHOOD = ['a childhood fever', 'the spotted pox', 'drowning at play', 'a bad fall'];

export function earlyDeath(sim, ch) {
  const age = sim.year - ch.born, mix = Math.imul(ch.id + 1, 2654435761) >>> 8;
  const list = age < RACES[ch.race].adult ? CHILDHOOD : (mix + sim.year) % 3 ? SICKNESS : ACCIDENT;
  return list[(mix + age) % list.length];
}

export function kill(sim, ch, cause) {
  if (!ch.alive) return;
  if (cause?.startsWith('old age') && sim.year - ch.born < RACES[ch.race].life[0]) cause = cause.replace('old age', earlyDeath(sim, ch));
  if (cause === 'old age' && RACES[ch.race].lifespan === 'immortal') cause = 'weariness of the world: they faded';
  cause = lingering(sim, ch, cause); // an old wound may be what carries them off
  ch.alive = false; ch.died = sim.year; ch.cause = cause;
}

export function createRealm(sim, { race, gov, religion, color, parent = null, ruler = null, name = null }) {
  const { rng } = sim;
  const g = gov || rng.pick(RACES[race].govs);
  const used = new Set(sim.realms.filter((r) => r.alive).map((r) => r.color));
  const free = REALM_COLORS.filter((c) => !used.has(c));
  const realm = {
    id: sim.realms.length, name: name || 'Unnamed', race, gov: g, titleRoll: rng.int(0, 999999), color: color || (free.length ? rng.pick(free) : shade(rng.pick(REALM_COLORS), rng.range(-0.25, 0.3))),
    capital: -1, ruler: null, religion: religion ?? religionFor(sim, race), stability: rng.int(55, 78), legitimacy: rng.int(58, 82), corruption: rng.int(5, 32), treasury: rng.int(60, 260), prestige: 10, exhaustion: 0, losses: 0,
    alive: true, founded: sim.year, fallen: null, fallReason: null, trade: new Set(), ties: new Set(), op: {}, grievances: {}, truce: {}, memory: {}, history: [], rulers: [], generals: [], alliance: null, overlord: null, horde: null, parent, population: 0, soldiers: 0, area: 0, places: 0,
  };
  sim.realms.push(realm);
  endow(sim, realm, parent);
  crown(sim, realm, ruler || newCharacter(sim, race, { realm: realm.id, role: 'ruler' }));
  for (let k = 0; k < 2; k++) addGeneral(sim, realm);
  return realm;
}

export function shade(hex, k) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${c.map((v) => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

export function crown(sim, realm, ch) {
  ch.role = 'ruler'; ch.realm = realm.id; ch.since = sim.year;
  realm.ruler = ch.id;
  if (!ch.reign && numbered(realm) && !realm.rulers.includes(ch.id)) {
    // the number counts those of the same name who held this crown before; a first of the name is only "I" once a second comes
    const same = realm.rulers.map((id) => sim.chars[id]).filter((k) => k.name === ch.name && k.reign?.realm === realm.id);
    ch.reign = { realm: realm.id, n: same.length + 1, shown: same.length > 0 };
    if (same.length) same[0].reign.shown = true;
  }
  realm.rulers.push(ch.id);
  realm.generals = realm.generals.filter((id) => id !== ch.id);
  awaken(sim, realm, ch);
}

export function addGeneral(sim, realm, ch) {
  const g = ch || newCharacter(sim, realm.race, { realm: realm.id, role: 'general' });
  if (!ch) g.martial = clamp(g.martial + 0.15, 0, 1);
  g.role = 'general'; g.realm = realm.id;
  realm.generals.push(g.id);
  return g;
}

export function realmFounded(sim, realm, { initial = false, causes = [], founder = null, text = null, title = null, sub = null } = {}) {
  const cap = sim.settlements[realm.capital];
  const places = sim.placesOf(realm);
  const who = founder || sim.ruler(realm);
  const pop = Math.round(places.reduce((a, s) => a + s.pop, 0));
  const rel = sim.religions[realm.religion];
  const id = sim.log({
    cat: 'rise', sub, title: title || (initial ? `${realm.name} stands at the dawn of the chronicle` : `The rise of ${realm.name}`),
    text: text || (initial
      ? `When the chronicle opens, ${realm.name} already holds ${places.length} settlement${places.length === 1 ? '' : 's'} around ${cap.name}. ${sim.rulerTitle(realm)} rules ${an(RACES[realm.race].one.toLowerCase())} people who keep the ${rel.name}.`
      : `${fullNameOr(who)} proclaimed ${realm.name} at ${cap.name}.`),
    settlements: [cap.id, ...places.filter((p) => p !== cap).slice(0, 5).map((p) => p.id)], realms: [realm.id], causes, importance: initial ? 3 : 4,
    fields: [['Name', realm.name], ['Founder', who ? fullName(who) : 'Unknown'], ['Year', `Year ${sim.year}`], ['People', RACES[realm.race].name], ['Government', realm.gov], ['Capital', cap.name], ['Settlements', String(places.length)], ['Population', pop.toLocaleString('en-US')], ['Faith', rel.name]],
  });
  realm.foundingEvent = id;
  realm.founder = who ? who.id : null;
  realmBorn(sim, realm); // its ways: a copy of its origin's, or new ones (culture.js)
  return id;
}
const an = (w) => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;
const fullNameOr = (c) => (c ? fullName(c) : 'The people');

export function fallRealm(sim, realm, reason, causeEvent = null, extra = {}) {
  if (!realm.alive) return null;
  const ruler = sim.ruler(realm);
  const last = ruler ? `${titleFor(realm, ruler)} ${fullName(ruler)}` : 'No ruler';
  realm.alive = false; realm.fallen = sim.year; realm.fallReason = reason;
  const places = sim.placesOf(realm);
  for (const s of places) {
    const heir = extra.heir && extra.heir.alive ? extra.heir : null;
    if (heir) transfer(sim, s, heir);
  }
  leaveAlliance(sim, realm, null);
  for (const o of sim.realms) {
    if (o.overlord === realm.id) o.overlord = null;
    o.trade.delete(realm.id); o.ties.delete(realm.id);
  }
  const lastSeat = sim.settlements[realm.capital];
  const id = sim.log({
    cat: 'fall', title: `The fall of ${realm.name}`,
    text: `${realm.name}, founded in year ${realm.founded}, is no more. ${reason} Its last ruler was ${last}.`,
    x: lastSeat?.x, y: lastSeat?.y, realms: [realm.id, ...(extra.heir ? [extra.heir.id] : [])], causes: [causeEvent, sim.recall(realm, 'lastLoss', 25)?.event, sim.recall(realm, 'defeat', 25)?.event], importance: 4,
    fields: [['Name', realm.name], ['Founded', `Year ${realm.founded}`], ['Lasted', `${sim.year - realm.founded} years`], ['Last ruler', last], ['Reason', reason], ['Rulers in all', String(realm.rulers.length)]],
  });
  dropFromWars(sim, realm, id);
  realm.fallEvent = id;
  sim.territoryDirty = true;
  return id;
}

const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// ---- births, deaths and succession -------------------------------------------
export function characters(sim) {
  const { rng } = sim;
  for (const realm of sim.aliveRealms()) {
    const def = RACES[realm.race];
    // generals
    realm.generals = realm.generals.filter((id) => {
      const g = sim.chars[id];
      if (g.alive && sim.age(g) >= g.deathAge) kill(sim, g, 'old age');
      return g.alive;
    });
    const wantGenerals = realm.places > 8 ? 3 : 2;
    if (realm.generals.length < wantGenerals && rng.chance(0.5)) addGeneral(sim, realm);

    const ruler = sim.ruler(realm);
    if (!ruler || !ruler.alive) { succession(sim, realm, ruler, null); continue; }
    // heirs
    const age = sim.age(ruler);
    const gov = GOVS[realm.gov];
    if (gov.hereditary && age >= def.adult && age < def.life[0] * 0.7 && ruler.children.filter((c) => sim.chars[c].alive).length < 4) {
      const p = Math.min(0.2, 5.5 / def.life[0] + 0.015);
      if (rng.chance(p)) {
        const child = newCharacter(sim, realm.race, { age: 0, role: 'heir', realm: realm.id, house: ruler.house, parent: ruler.id });
        ruler.children.push(child.id);
      }
    }
    for (const cid of ruler.children) {
      const c = sim.chars[cid];
      if (c.alive && sim.age(c) >= c.deathAge) kill(sim, c, 'illness');
    }
    if (age >= ruler.deathAge && realm.race !== 'undead') {
      const young = age < def.life[0] * 0.72;
      kill(sim, ruler, young ? rng.pick(['a sudden fever', 'a hunting accident', 'a wasting sickness', 'a fall from the saddle', 'poison, some whisper']) : 'old age');
      succession(sim, realm, ruler, null);
      continue;
    }
    // elections
    if (gov.elected && sim.year - ruler.since >= gov.elected) {
      // electors are slow to renew the term of a ruler with crippling faults
      if (rng.chance(clamp((realm.stability - 30) / 120 - Math.max(0, cripple(ruler)) * 0.06, 0.02, 0.45))) { ruler.since = sim.year; continue; }
      const next = newCharacter(sim, realm.race, { realm: realm.id });
      ruler.role = 'former ruler';
      crown(sim, realm, next);
      realm.legitimacy = clamp(70 - realm.corruption * 0.2, 35, 85);
      realm.corruption *= 0.75;
      sim.log({ cat: 'politics', sub: 'election', title: `${fullName(next)} is chosen to lead ${realm.name}`, text: `${realm.name} raised ${titleFor(realm, next)} ${fullName(next)} to office, ending the term of ${fullName(ruler)}.`, realms: [realm.id], importance: 1, fields: [['New ruler', fullName(next)], ['Predecessor', fullName(ruler)]] });
    }
  }
}

export function succession(sim, realm, old, causeEvent) {
  const { rng } = sim;
  if (!realm.alive) return;
  const def = RACES[realm.race];
  const gov = GOVS[realm.gov];
  const places = sim.placesOf(realm);
  const oldName = old ? `${titleFor(realm, old)} ${fullName(old)}` : 'The ruler';
  const how = old?.cause || 'unknown causes';
  const oldAge = old ? sim.age(old) : 0;
  const young = old && oldAge < def.life[0] * 0.72;
  const causes = [causeEvent];

  if (realm.horde) { disbandHorde(sim, realm, old, causeEvent); return; }
  if (realm.race === 'undead') {
    const next = newCharacter(sim, 'undead', { realm: realm.id });
    crown(sim, realm, next);
    sim.log({ cat: 'politics', sub: 'succession', title: `A new master rises over ${realm.name}`, text: `With ${oldName} destroyed, ${fullName(next)} seized the strings that bind the dead.`, realms: [realm.id], causes, importance: 3, fields: [['Fell', oldName], ['New master', fullName(next)]] });
    return;
  }
  const adults = old ? old.children.map((c) => sim.chars[c]).filter((c) => c.alive && !c.kidnapped && sim.age(c) >= def.adult).sort((a, b) => a.born - b.born) : [];
  const minors = old ? old.children.map((c) => sim.chars[c]).filter((c) => c.alive && !c.kidnapped && sim.age(c) < def.adult).sort((a, b) => a.born - b.born) : [];

  if (gov.trial) { elders(sim, realm, old, causes); return; }
  if (gov.elected) {
    const next = newCharacter(sim, realm.race, { realm: realm.id });
    crown(sim, realm, next);
    realm.legitimacy = 62;
    sim.log({ cat: 'politics', sub: 'succession', title: `${realm.name} mourns and elects anew`, text: `${oldName} died of ${how}. The electors chose ${fullName(next)} to succeed.`, realms: [realm.id], causes, importance: 2, fields: [['Died', oldName], ['Cause', how], ['Successor', fullName(next)]] });
    return;
  }
  if (adults.length) {
    const heir = heirOf(sim, realm, adults), passed = heir !== adults[0];
    crown(sim, realm, heir);
    realm.legitimacy = clamp(58 + heir.charisma * 30, 40, 92);
    const id = sim.log({ cat: 'politics', sub: 'succession', title: `${fullName(heir)} succeeds in ${realm.name}`, text: `${oldName} died of ${how} at the age of ${oldAge}. ${passed ? `By custom the worthiest child inherits: ${fullName(adults[0])}, the eldest, was passed over and ${fullName(heir)} took the seat.` : `${heir.female ? 'Daughter' : 'Son'} and heir ${fullName(heir)} took the seat.`}`, realms: [realm.id], causes, importance: 2, fields: [['Died', oldName], ['Age', String(oldAge)], ['Cause', how], ['Heir', fullName(heir)]] });
    sim.remember(realm, 'succession', id);
    // an ambitious sibling may contest a weak claim
    const others = adults.filter((c) => c !== heir);
    const rivalHeir = others.find((c) => c.ambition > 0.74);
    if (rivalHeir && places.length >= 4 && realm.stability < 52) splinter(sim, realm, [rivalHeir], id, 'a disputed inheritance', { kind: 'succession' });
    else if (shares(sim, realm, adults, places.length)) {
      // a house divided by custom parts in peace
      for (const nr of splinter(sim, realm, [others[0]], id, 'the custom of dividing a house among its children', { kind: 'succession', war: false })) {
        delete realm.grievances[nr.id]; delete nr.grievances[realm.id];
        sim.ways.tally.shared++;
      }
    }
    return;
  }
  if (minors.length) {
    const heir = minors[0];
    crown(sim, realm, heir);
    realm.legitimacy = 40; realm.stability -= 8;
    const id = sim.log({ cat: 'politics', sub: 'regency', title: `A child inherits ${realm.name}`, text: `${oldName} died of ${how}, leaving ${fullName(heir)}, aged ${sim.age(heir)}, to inherit. Regents rule in the child’s name and ambitious eyes are watching.`, realms: [realm.id], causes, importance: 3, fields: [['Died', oldName], ['Heir', fullName(heir)], ['Heir’s age', String(sim.age(heir))]] });
    sim.remember(realm, 'succession', id);
    // a great captain may think the crown better on a grown head than a child's
    const strong = realm.generals.map((i) => sim.chars[i]).filter((g) => g.alive && g.martial > 0.7 && g.ambition > 0.68)[0];
    if (strong && places.length >= 4 && realm.stability < 58 && rng.chance(0.5)) {
      realm.generals = realm.generals.filter((i) => i !== strong.id);
      splinter(sim, realm, [strong], id, 'the quarrel over a child’s crown', { kind: 'succession' });
    }
    return;
  }
  // no heir at all: kin by marriage may claim the crown, by agreement or by war
  const claims = [...realm.ties].map((id) => sim.realms[id]).filter((o) => o.alive && o.race === realm.race && sim.placesOf(o).length).sort((a, b) => soldiersOf(sim, b) - soldiersOf(sim, a));
  const kin = [...realm.ties].map((id) => sim.realms[id]).filter((o) => o.alive && o.race === realm.race && o.places > places.length && o.stability > 48 && !sim.wars.some((w) => w.active && (w.att.includes(realm.id) || w.def.includes(realm.id))));
  if (kin.length && rng.chance(0.4)) {
    const heirRealm = rng.pick(kin);
    const marriage = sim.recall(realm, 'marriage', 400);
    const id = sim.log({ cat: 'diplomacy', sub: 'union', title: `${realm.name} passes to ${heirRealm.name}`, text: `${oldName} died of ${how} without an heir. By the terms of a royal marriage, the crown passed peacefully to ${sim.rulerTitle(heirRealm)}.`, realms: [realm.id, heirRealm.id], causes: [marriage?.event, causeEvent], importance: 4, fields: [['Died', oldName], ['Inheritor', heirRealm.name], ['Settlements inherited', String(places.length)]] });
    fallRealm(sim, realm, `It was united with ${heirRealm.name} through a royal marriage.`, id, { heir: heirRealm });
    return;
  }
  if (claims.length && places.length >= 2 && rng.chance(claims.length > 1 ? 0.7 : 0.45)) {
    // the great houses crown one of their own and refuse the foreign claim
    const lord = newCharacter(sim, realm.race, { realm: realm.id });
    crown(sim, realm, lord);
    realm.legitimacy = 40; realm.stability -= 10;
    const id = sim.log({ cat: 'politics', sub: 'claim', title: `The crown of ${realm.name} is disputed`, text: `${oldName} died of ${how} without an heir. ${listOf(claims.slice(0, 3).map((o) => sim.rulerTitle(o)))} claimed the throne by right of marriage, but the lords of ${realm.name} crowned ${fullName(lord)} instead.`, realms: [realm.id, ...claims.map((o) => o.id)], causes, importance: 4, fields: [['Died', oldName], ['Crowned by the lords', fullName(lord)], ['Foreign claimants', claims.slice(0, 3).map((o) => o.name).join(', ')]] });
    sim.remember(realm, 'succession', id);
    for (const o of claims.slice(0, 2)) {
      if (!o.alive || !realm.alive || o.exhaustion > 12) continue;
      startWar(sim, o, realm, { type: 'succession', cause: 'succession', cb: `the claim of ${sim.rulerTitle(o)} to the throne of ${realm.name}, by right of marriage`, causes: [id] });
    }
    return;
  }
  const weak = realm.stability + realm.legitimacy < 142;
  const crisis = places.length >= 3 && (young || weak) && rng.chance(young ? 0.8 : 0.55);
  if (crisis) {
    const id = sim.log({ cat: 'politics', sub: 'crisis', title: `Succession crisis in ${realm.name}`, text: `${oldName} died ${young ? 'young, ' : ''}of ${how}, and left no heir. The great houses refused to agree on a successor.`, realms: [realm.id], causes, importance: 4, fields: [['Died', oldName], ['Age', String(oldAge)], ['Heirs', 'None'], ['Stability', `${Math.round(realm.stability)} of 100`]] });
    sim.remember(realm, 'succession', id);
    const first = newCharacter(sim, realm.race, { realm: realm.id });
    crown(sim, realm, first);
    realm.legitimacy = 36; realm.stability -= 18;
    const claimants = [newCharacter(sim, realm.race, { realm: realm.id })];
    if (places.length >= 8 && rng.chance(0.5)) claimants.push(newCharacter(sim, realm.race, { realm: realm.id }));
    splinter(sim, realm, claimants, id, 'the succession crisis', { kind: 'succession' });
    return;
  }
  const cousin = newCharacter(sim, realm.race, { realm: realm.id });
  crown(sim, realm, cousin);
  realm.legitimacy = 44; realm.stability -= 6;
  const id = sim.log({ cat: 'politics', sub: 'succession', title: `House ${cousin.house.replace(/^of /, '')} takes ${realm.name}`, text: `${oldName} died of ${how} without an heir. A distant claimant, ${fullName(cousin)}, was crowned after anxious bargaining.`, realms: [realm.id], causes, importance: 3, fields: [['Died', oldName], ['New dynasty', cousin.house], ['Successor', fullName(cousin)]] });
  sim.remember(realm, 'succession', id);
}

// carve rival states out of a realm; returns the new realms
export function splinter(sim, realm, claimants, causeEvent, why, { war = true, kind = 'secession' } = {}) {
  const { rng } = sim;
  const places = sim.placesOf(realm);
  if (places.length < 2) return [];
  const cap = sim.capital(realm) || places[0];
  const others = places.filter((s) => s !== cap).sort((a, b) => Math.hypot(b.x - cap.x, b.y - cap.y) - Math.hypot(a.x - cap.x, a.y - cap.y));
  const share = Math.max(1, Math.floor(places.length / (claimants.length + 1)));
  const created = [];
  const pool = new Set(others);
  for (const claimant of claimants) {
    if (!pool.size) break;
    const seat = [...pool][0];
    const mine = [...pool].sort((a, b) => Math.hypot(a.x - seat.x, a.y - seat.y) - Math.hypot(b.x - seat.x, b.y - seat.y)).slice(0, share);
    mine.forEach((s) => pool.delete(s));
    const gov = realm.race === 'human' ? (mine.length > 3 ? rng.pick(['Kingdom', 'Duchy', 'Principality', 'Republic']) : rng.pick(['Duchy', 'Principality', 'Free City'])) : realm.gov === 'Empire' ? 'Kingdom' : realm.gov;
    const nr = createRealm(sim, { race: realm.race, gov, religion: seat.religion, parent: realm.id, ruler: claimant });
    claimant.realm = nr.id;
    nr.born = kind;
    for (const s of mine) { s.realm = nr.id; s.capital = false; s.unrest *= 0.4; }
    pickCapital(sim, nr);
    splitFleet(sim, realm, nr);
    nr.name = nameRealm(sim, nr, sim.settlements[nr.capital]);
    nr.treasury = realm.treasury * 0.3; realm.treasury *= 0.7;
    sim.territoryDirty = true;
    const rid = realmFounded(sim, nr, { causes: [causeEvent], founder: claimant, text: `Amid ${why}, ${fullName(claimant)} led ${mine.length} settlement${mine.length > 1 ? 's' : ''} out of ${realm.name} and proclaimed ${nr.name}.` });
    sim.grievance(realm, nr, 45, 'secession', rid);
    sim.grievance(nr, realm, 30, 'claim', rid);
    created.push({ realm: nr, event: rid });
  }
  pickCapital(sim, realm);
  if (war && created.length) {
    const c = created[0];
    if (rng.chance(0.78)) startWar(sim, realm, c.realm, { type: 'civil', cause: kind, cb: `${realm.name} will not accept the secession of ${c.realm.name}`, causes: [c.event, causeEvent] });
  }
  if (created.length > 1 && war && rng.chance(0.5)) startWar(sim, created[1].realm, created[0].realm, { type: 'civil', cause: 'succession', cb: 'rival claims to the same inheritance', causes: [created[1].event, causeEvent] });
  return created.map((c) => c.realm);
}

// ---- unrest, corruption, coups and uprisings ----------------------------------
export function internalPolitics(sim) {
  const { rng } = sim;
  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead') { realm.stability = 100; continue; }
    const places = sim.placesOf(realm);
    if (!places.length) continue;
    const ruler = sim.ruler(realm);
    let unrest = 0;
    const seat = sim.capital(realm);
    for (const s of places) {
      // a throne many weeks away is obeyed less
      if (seat && s !== seat) {
        if (s.remoteFrom !== seat.id || (sim.year + s.id) % 8 === 0) { const t = travel(sim, realm, seat, s); s.remoteFrom = seat.id; s.remote = t ? t.days : 99; }
        s.unrest = clamp(s.unrest + clamp((s.remote - 15) / 40, 0, 1.5), 0, 100);
      } else s.remote = 0;
      s.unrest = clamp(s.unrest + temperOf(sim, realm).unrest * 0.6 + Math.max(0, realm.corruption - 46) * 0.11 + realm.exhaustion * 0.035 + unrestFrom(sim, realm) - 0.4 * Math.max(grace(sim, realm, 'knowledge'), grace(sim, realm, 'sun')), 0, 100);
      unrest += s.unrest;
    }
    unrest /= places.length;
    realm.unrest = unrest;
    const wonders = sim.wonders.filter((w) => w.alive && sim.settlements[w.settlement].realm === realm.id).length;
    const target = clamp(64 + (realm.legitimacy - 60) * 0.25 - realm.corruption * 0.24 - realm.exhaustion * 0.32 - unrest * 0.35 + ((ruler?.wisdom ?? 0.5) - 0.5) * 24 + temperOf(sim, realm).stab + 1 + wonders * 7 - Math.max(0, places.length - 16) * 1.1, 4, 96);
    realm.stability = clamp(realm.stability + (target - realm.stability) * 0.14, 0, 100);
    const legTarget = 58 + bodyLegitimacy(sim, realm) + songLegit(sim, realm) + ((ruler?.charisma ?? 0.5) - 0.5) * 40 + temperOf(sim, realm).leg + wonders * 5 - Math.max(0, realm.corruption - 50) * 0.35 - realm.exhaustion * 0.2 + 8 * grace(sim, realm, 'sun') + legitimacyFrom(sim, realm);
    realm.legitimacy = clamp(realm.legitimacy + (legTarget - realm.legitimacy) * 0.07, 0, 100);
    realm.prestige = clamp(realm.prestige * 0.985 + wonders * 0.4 + places.length * 0.03, 0, 200);
    if (!ruler) continue;

    // corruption comes to light
    if (realm.corruption > 62 && !sim.recall(realm, 'scandal', 18) && rng.chance(0.08)) {
      const id = sim.log({ cat: 'politics', sub: 'corruption', title: `Corruption festers in ${realm.name}`, text: `Tax collectors sell offices and the court of ${titleFor(realm, ruler)} ${fullName(ruler)} looks away. In market squares the commoners speak openly of it.`, realms: [realm.id], importance: 2, fields: [['Ruler', fullName(ruler)], ['Corruption', `${Math.round(realm.corruption)} of 100`]] });
      sim.remember(realm, 'scandal', id);
      realm.legitimacy -= 8;
      for (const s of places) s.unrest = Math.min(100, s.unrest + 10);
    }

    // commoners rise
    const angry = places.filter((s) => s.unrest > 38 && s.type === 'town').sort((a, b) => b.unrest - a.unrest || a.id - b.id);
    const spark = Math.max(0, realm.corruption - 45) / 260 + (sim.recall(realm, 'famine', 2) ? 0.1 : 0) + Math.max(0, unrest - 40) / 400 + Math.max(0, (realm.tax ?? 1) - 1) * 0.025 + (realm.broke ? 0.03 : 0);
    if (angry.length && places.length >= 2 && !sim.recall(realm, 'uprising', 14) && rng.chance(spark)) { uprising(sim, realm, angry); continue; }

    // ambitious generals move against a ruler who has lost legitimacy
    if (realm.legitimacy < 44 && realm.stability < 55 && !sim.recall(realm, 'coup', 20) && GOVS[realm.gov].titles) {
      const general = realm.generals.map((id) => sim.chars[id]).filter((g) => g.alive && g.ambition > 0.58).sort((a, b) => b.ambition + b.martial - a.ambition - a.martial)[0];
      if (general && rng.chance((0.05 + (44 - realm.legitimacy) / 220 + 0.04 * grace(sim, realm, 'trickery')) * plotting(sim, general))) coup(sim, realm, ruler, general);
    }
  }
}

function uprising(sim, realm, angry) {
  const { rng } = sim;
  const heart = angry[0];
  const cap = sim.capital(realm);
  const rebels = angry.filter((s) => s !== cap && Math.hypot(s.x - heart.x, s.y - heart.y) < 140).slice(0, Math.max(1, Math.floor(sim.placesOf(realm).length / 2)));
  // woes bound to a place count only where they touched the rebels; the grievance named on the card comes first
  const near = (id) => { const e = sim.events[id]; if (!e) return false; const hit = new Set(e.settlements); return [heart, ...rebels].some((s) => hit.has(s.id) || (e.x != null && Math.hypot(s.x - e.x, s.y - e.y) < 320)); };
  const first = realm.tax >= 2 ? ['tax'] : realm.broke ? ['bankrupt'] : realm.corruption > 55 ? ['scandal'] : ['famine'];
  const causes = [...new Set(sim.causesOf(realm, [...first, 'tax', 'bankrupt', 'scandal', 'famine', 'defeat', 'disaster', 'plague', 'succession'], 12)
    .filter((id) => !['disaster', 'stampede'].includes(sim.events[id]?.cat) && !/famine|plague/.test(sim.events[id]?.sub || '') || near(id)))].slice(0, 3);
  const ruler = sim.ruler(realm);
  if (heart === cap && realm.corruption > 66 && realm.race === 'human' && realm.gov !== 'Republic') {
    // the capital itself rises: revolution
    kill(sim, ruler, 'the headsman of the revolution');
    const old = realm.gov, oldName = realm.name;
    realm.gov = 'Republic';
    crown(sim, realm, newCharacter(sim, realm.race, { realm: realm.id }));
    realm.name = nameRealm(sim, realm, cap);
    realm.corruption = 18; realm.stability = 40; realm.legitimacy = 60;
    for (const s of sim.placesOf(realm)) s.unrest *= 0.35;
    const id = sim.log({ cat: 'politics', sub: 'revolution', title: `Revolution in ${cap.name}: ${oldName} becomes ${realm.name}`, text: `The commoners of ${cap.name} stormed the palace, put ${fullName(ruler)} to death and swept away the ${old.toLowerCase()}.`, settlements: [cap.id], realms: [realm.id], causes, importance: 4, fields: [['Old government', old], ['New government', 'Republic'], ['First chancellor', fullName(sim.ruler(realm))]] });
    sim.remember(realm, 'uprising', id);
    return;
  }
  if (!rebels.length) return;
  const strength = rebels.reduce((a, s) => a + s.pop * (RACES[s.race].mob * 1.5) * (0.5 + s.unrest / 100), 0);
  const crownPower = soldiersOf(sim, realm) * (0.28 + realm.stability / 260) * (realm.exhaustion > 25 ? 0.7 : 1);
  const odds = strength * rng.range(0.7, 1.5) / (crownPower + 1);
  const leader = newCharacter(sim, realm.race, { realm: realm.id, role: 'rebel' });
  const id = sim.log({ cat: 'politics', sub: 'uprising', title: `The commoners of ${heart.name} rise up`, text: `Led by ${fullName(leader)}, ${rebels.length > 1 ? `${rebels.length} settlements` : heart.name} took up arms against ${titleFor(realm, ruler)} ${fullName(ruler)}.`, settlements: rebels.map((s) => s.id), realms: [realm.id], causes, importance: 3, fields: [['Leader', fullName(leader)], ['Rebel strength', Math.round(strength).toLocaleString('en-US')], ['Crown forces', Math.round(crownPower).toLocaleString('en-US')], ['Grievance', realm.tax >= 3 ? 'Crushing taxes' : realm.broke ? 'Unpaid soldiers and an empty treasury' : realm.tax >= 2 && sim.recall(realm, 'tax', 12) ? 'Heavy taxes' : realm.corruption > 55 ? 'Corrupt rule' : sim.recall(realm, 'famine', 3) ? 'Hunger' : 'War and hardship']] });
  sim.remember(realm, 'uprising', id);
  if (odds > 0.85) {
    const gov = realm.race === 'human' ? (rebels.length > 2 ? 'Republic' : 'Free City') : realm.gov === 'Empire' ? 'Kingdom' : realm.gov;
    const nr = createRealm(sim, { race: realm.race, gov, religion: heart.religion, parent: realm.id, ruler: leader });
    for (const s of rebels) { s.realm = nr.id; s.capital = false; s.unrest = 8; }
    nr.born = 'uprising';
    pickCapital(sim, nr);
    splitFleet(sim, realm, nr);
    nr.name = nameRealm(sim, nr, sim.settlements[nr.capital]);
    nr.corruption = 5; nr.stability = 62;
    realm.stability -= 12; realm.legitimacy -= 10;
    const rid = realmFounded(sim, nr, { causes: [id], founder: leader, text: `The rebels held. ${fullName(leader)} declared the independence of ${nr.name} from ${realm.name}.` });
    sim.grievance(realm, nr, 40, 'secession', rid);
    sim.territoryDirty = true;
    if (rng.chance(0.55)) startWar(sim, realm, nr, { type: 'independence', cb: `${realm.name} moves to crush the independence of ${nr.name}`, causes: [rid] });
  } else {
    let dead = 0;
    for (const s of rebels) { const d = Math.round(s.pop * rng.range(0.03, 0.1)); s.pop -= d; dead += d; s.unrest *= 0.3; }
    kill(sim, leader, 'execution');
    realm.stability -= 5; realm.corruption = Math.max(0, realm.corruption - 8);
    sim.log({ cat: 'politics', sub: 'crushed', title: `The rising at ${heart.name} is crushed`, text: `Soldiers of ${realm.name} broke the rebellion. ${fullName(leader)} was executed, and ${dead.toLocaleString('en-US')} died.`, settlements: rebels.map((s) => s.id), realms: [realm.id], causes: [id], importance: 2, fields: [['Dead', dead.toLocaleString('en-US')]] });
  }
}

function coup(sim, realm, ruler, general) {
  const { rng } = sim;
  const causes = sim.causesOf(realm, ['defeat', 'uprising', 'famine', 'scandal', 'succession', 'plague'], 14);
  const p = 0.28 + general.martial * 0.38 + (44 - realm.legitimacy) / 110;
  if (rng.chance(p)) {
    const oldTitle = `${titleFor(realm, ruler)} ${fullName(ruler)}`;
    const killed = rng.chance(0.5 + (general.cruelty - 0.5) * 0.4);
    if (killed) kill(sim, ruler, 'a coup'); else {
      ruler.role = 'exile';
      // where a ruler must be whole, a rival may be maimed so that the claim dies with the sight
      const own = cultureOf(sim, realm.id);
      if (own && bodyWays(own.axes).ruler === 'unblemished' && sim.body.rng.chance(0.4)) wound(sim, ruler, { got: 'punishment', sev: 3, region: 'eyes', where: sim.capital(realm)?.name });
    }
    crown(sim, realm, general);
    realm.legitimacy = 46; realm.stability = clamp(realm.stability - 6, 0, 100); realm.corruption *= 0.65;
    const id = sim.log({ cat: 'politics', sub: 'coup', title: `Coup d’état in ${realm.name}`, text: `General ${fullName(general)} marched on the court. ${oldTitle} was ${killed ? 'slain' : 'driven into exile'}, and the general took power.`, realms: [realm.id], causes, importance: 4, fields: [['General', fullName(general)], ['Deposed', oldTitle], ['Fate', killed ? 'Executed' : 'Exiled']] });
    sim.remember(realm, 'coup', id);
    return;
  }
  const places = sim.placesOf(realm);
  if (places.length >= 4 && rng.chance(0.55)) {
    const id = sim.log({ cat: 'politics', sub: 'civilwar', title: `General ${fullName(general)} raises the banner of civil war`, text: `The coup failed at the palace gates, but ${fullName(general)} escaped with loyal regiments and divided ${realm.name}.`, realms: [realm.id], causes, importance: 4, fields: [['Rebel general', fullName(general)], ['Ruler', fullName(ruler)]] });
    sim.remember(realm, 'coup', id);
    realm.generals = realm.generals.filter((g) => g !== general.id);
    splinter(sim, realm, [general], id, 'the civil war');
  } else {
    kill(sim, general, 'execution for treason');
    realm.generals = realm.generals.filter((g) => g !== general.id);
    const id = sim.log({ cat: 'politics', sub: 'coup', title: `Plot foiled in ${realm.name}`, text: `General ${fullName(general)} plotted to seize power, was betrayed, and went to the block.`, realms: [realm.id], causes, importance: 2, fields: [['General', fullName(general)], ['Outcome', 'Executed']] });
    sim.remember(realm, 'coup', id);
    realm.legitimacy += 8;
  }
}

// ---- orc hordes ----------------------------------------------------------------
export function hordes(sim) {
  const { rng } = sim;
  if (sim.aliveRealms().some((r) => r.horde) || sim.year - (sim.lastHordeEnd ?? -20) < 35) return;
  const clans = sim.aliveRealms().filter((r) => r.race === 'orc' && r.gov === 'Clan');
  if (clans.length < 2) return;
  for (const chief of rng.shuffle(clans.slice())) {
    const w = sim.ruler(chief);
    if (!w || sim.age(w) < 17 || w.martial < 0.6 || w.ambition < 0.55) continue;
    const home = sim.capital(chief);
    if (!home) continue;
    const near = clans.filter((o) => o !== chief && sim.capital(o) && Math.hypot(sim.capital(o).x - home.x, sim.capital(o).y - home.y) < 700 && envoy(sim, chief, o)?.days <= 40 && !sim.wars.some((q) => q.active && (q.att.includes(o.id) || q.def.includes(o.id))));
    if (!near.length || !rng.chance(0.07 * (w.martial + w.ambition))) continue;
    const members = near.sort((a, b) => Math.hypot(sim.capital(a).x - home.x, sim.capital(a).y - home.y) - Math.hypot(sim.capital(b).x - home.x, sim.capital(b).y - home.y)).slice(0, 4);
    const oldName = chief.name;
    const horde = { since: sim.year, baseName: oldName, members: [] };
    for (const m of members) {
      const places = sim.placesOf(m);
      horde.members.push({ realm: m.id, places: places.map((p) => p.id), capital: m.capital });
      for (const s of places) { transfer(sim, s, chief); s.unrest = 0; }
      m.alive = false; m.fallen = sim.year; m.fallReason = `Swore itself to the Horde of ${fullName(w)}.`;
      leaveAlliance(sim, m, null);
      dropFromWars(sim, m, null);
    }
    chief.horde = horde; chief.gov = 'Horde'; chief.name = `Horde of ${fullName(w)}`;
    chief.stability = 82; chief.legitimacy = 90; chief.treasury += 300; chief.exhaustion = 0;
    const id = realmFounded(sim, chief, { sub: 'horde', founder: w, title: `${fullName(w)} unites the clans into a Horde`, text: `For the first time in a generation the orc clans march as one. ${members.map((m) => m.name).join(', ')} knelt to Warlord ${fullName(w)} of ${oldName}. The neighbouring realms bar their gates.` });
    horde.event = id;
    for (const o of sim.aliveRealms()) if (o.race !== 'orc' && o.race !== 'undead') sim.addOpinion(o, chief, -22);
    return;
  }
}

export function disbandHorde(sim, realm, old, causeEvent) {
  const { rng } = sim;
  const horde = realm.horde;
  realm.horde = null;
  realm.gov = 'Clan';
  const hordeName = realm.name;
  realm.name = horde.baseName;
  const revived = [];
  for (const m of horde.members) {
    const clan = sim.realms[m.realm];
    const back = m.places.map((i) => sim.settlements[i]).filter((s) => s.state === 'alive' && s.realm === realm.id);
    if (!back.length) continue;
    clan.alive = true; clan.fallen = null; clan.fallReason = null; clan.stability = 50; clan.legitimacy = 55; clan.exhaustion = 15;
    for (const s of back) { s.realm = clan.id; s.capital = false; }
    pickCapital(sim, clan);
    crown(sim, clan, newCharacter(sim, 'orc', { realm: clan.id }));
    clan.generals = clan.generals.filter((g) => sim.chars[g].alive);
    revived.push(clan);
  }
  crown(sim, realm, newCharacter(sim, 'orc', { realm: realm.id }));
  pickCapital(sim, realm);
  realm.stability = 45;
  sim.lastHordeEnd = sim.year;
  sim.territoryDirty = true;
  sim.log({
    cat: 'fall', sub: 'horde', title: `The ${hordeName} breaks apart`,
    text: `With ${old ? fullName(old) : 'the Warlord'} dead of ${old?.cause || 'unknown causes'}, no orc could hold the clans together. ${revived.length ? `${revived.map((c) => c.name).join(', ')} rode home to old feuds.` : 'What remained returned to old feuds.'}`,
    realms: [realm.id, ...revived.map((c) => c.id)], causes: [horde.event, causeEvent], importance: 4,
    fields: [['Name', hordeName], ['Founded', `Year ${horde.since}`], ['Last ruler', old ? `Warlord ${fullName(old)}` : 'Unknown'], ['Reason', 'Death of the Warlord'], ['Clans restored', String(revived.length)]],
  });
}

// ---- the long arc: collapse, empire, vassals and new peoples -------------------
export function lifecycle(sim) {
  const { rng } = sim;
  for (const realm of sim.aliveRealms()) {
    const places = sim.placesOf(realm);
    if (!places.length) {
      const m = sim.recall(realm, 'lastLoss', 5);
      fallRealm(sim, realm, m ? `Its last stronghold was lost to ${m.reason}.` : 'Its people scattered.', m?.event);
      continue;
    }
    if (!sim.capital(realm)) pickCapital(sim, realm);
    if (realm.race === 'human' && realm.gov === 'Kingdom' && places.length >= 14 && realm.stability > 55) {
      const ruler = sim.ruler(realm);
      if (ruler && ruler.ambition > 0.55 && rng.chance(0.12)) {
        const old = realm.name;
        realm.gov = 'Empire';
        const root = old.replace(/^Kingdom of /, '').replace(/ \d+$/, '');
        realm.name = sim.realms.some((r) => r.name === `${root} Empire`) ? `Empire of New ${root}` : `${root} Empire`;
        realm.prestige += 30; realm.legitimacy = Math.min(100, realm.legitimacy + 15);
        const cap = sim.capital(realm);
        sim.log({ cat: 'rise', sub: 'empire', title: `The ${realm.name} is proclaimed`, text: `In ${cap.name}, ${fullName(ruler)} set aside a king’s crown for an emperor’s. ${old} is now the ${realm.name}.`, settlements: [cap.id], realms: [realm.id], importance: 5, causes: [sim.recall(realm, "victory", 20)?.event], fields: [['Name', realm.name], ['Founder', fullName(ruler)], ['Year', `Year ${sim.year}`], ['Settlements', String(places.length)], ['Population', Math.round(realm.population).toLocaleString('en-US')]] });
      }
    }
    // vassals slip away from weakened masters
    if (realm.overlord != null) {
      const lord = sim.realms[realm.overlord];
      if (!lord.alive) { realm.overlord = null; continue; }
      const cutOff = (sim.year + realm.id) % 4 === 0 && !approach(sim, lord, realm).ok; // no army could come to compel them
      const weak = cutOff || lord.stability < 38 || lord.exhaustion > 26 || lord.losses > 0.3 || soldiersOf(sim, lord) < soldiersOf(sim, realm) * 1.5;
      if (weak && rng.chance(0.16) && !sim.wars.some((w) => w.active && (w.att.includes(realm.id) || w.def.includes(realm.id)))) {
        realm.overlord = null;
        const id = sim.log({ cat: 'politics', sub: 'independence', title: `${realm.name} throws off ${lord.name}`, text: `Seeing ${lord.name} weakened, ${sim.rulerTitle(realm)} ceased to send tribute and declared ${realm.name} free.`, realms: [realm.id, lord.id], causes: sim.causesOf(lord, ['defeat', 'war', 'uprising', 'succession', 'famine'], 20), importance: 3, fields: [['Former overlord', lord.name], ['Vassal', realm.name]] });
        sim.grievance(lord, realm, 35, 'secession', id);
        sim.remember(lord, 'revolt', id);
        if (lord.stability > 25 && soldiersOf(sim, lord) > soldiersOf(sim, realm) * 0.9 && rng.chance(0.35)) startWar(sim, lord, realm, { type: 'independence', cb: `to bring the rebellious ${realm.name} back to obedience`, causes: [id] });
      }
    }
  }
  // peoples return to empty lands
  const alive = sim.aliveRealms();
  const byRace = {};
  for (const r of alive) byRace[r.race] = (byRace[r.race] || 0) + 1;
  if (rng.chance(alive.length < 26 ? 0.12 : 0.035) && sim.aliveSettlements().length < 760) {
    const races = Object.keys(RACES).filter((r) => r !== 'undead');
    const race = rng.weighted(races, (r) => ((byRace[r] || 0) < RACES[r].realms[0] ? (byRace[r] ? 3 : 8) : 0.25));
    for (let t = 0; t < 600; t++) {
      const cell = rng.int(0, N - 1);
      if (sim.owner[cell] >= 0 || sim.danger[cell] > 0.45 || RACES[race].habitat[sim.world.biome[cell]] < 0.4) continue;
      if (suitability(sim, race, cell) < 1.0 || !spacingOk(sim, cell, 9)) continue;
      const realm = createRealm(sim, { race, gov: race === 'human' ? rng.pick(['Kingdom', 'Free City', 'Principality', 'Republic']) : undefined });
      const cap = createSettlement(sim, { cell, race, realm, pop: rng.int(600, 1600) });
      cap.capital = true; realm.capital = cap.id;
      realm.name = nameRealm(sim, realm, cap);
      const who = sim.ruler(realm);
      cap.founder = fullName(who);
      realmFounded(sim, realm, { founder: who, text: `Out of the empty country of ${sim.placeName(cell)}, ${fullName(who)} gathered wanderers at ${cap.name} and founded ${realm.name}.` });
      break;
    }
  }
}

