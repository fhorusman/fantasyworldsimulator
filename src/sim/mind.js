// Stage 40: the minds of the principals (rulers, generals, heroes and companions, mages, the demon sovereign and its
// generals). Facets are temperament, values are what a person holds dear, needs decay and are fed by events, and a short
// ring of thoughts remembers what happened to them. Traits stay the effect layer: a mind only bends chances by bounded
// factors. Each mind rolls from its own stream (`mind:<seed>:<id>`), so it never depends on who was looked at first.
import { RNG, clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { AXIS_KEYS, cultureOf, townCulture } from './culture.js';
import { fullName } from './realms.js';
import { FACET_KEYS, VALUE_KEYS, NEED_KEYS, FACET_FROM, TRAIT_FACETS, SIN_FACETS, COPING, GRIEVED, WRONGS } from './mind-data.js';

export const KEPT = 12; // thoughts a mind holds at once
export const BREAK = 100; // stress at which a person breaks
const REST_LOAD = -0.9;
const F = Object.fromEntries(FACET_KEYS.map((k, i) => [k, i]));
const V = Object.fromEntries(VALUE_KEYS.map((k, i) => [k, i]));
const NEED = Object.fromEntries(NEED_KEYS.map((k, i) => [k, i]));
const A = Object.fromEntries(AXIS_KEYS.map((k, i) => [k, i]));

export const facet = (m, k) => m.facets[F[k]];
export const value = (m, k) => m.values[V[k]];
export const need = (m, k) => m.needs[NEED[k]];
// -1..1 around the middle of the scale
const lean = (m, k) => (m.facets[F[k]] - 50) / 50;
const held = (m, k) => (m.values[V[k]] - 50) / 50;

const bound = (v) => Math.round(clamp(v, 2, 98));

// ---- the making of a mind ----------------------------------------------------
const cultureFor = (sim, c, realm) => {
  const town = c.mage?.at != null ? townCulture(sim, c.mage.at) : null;
  return town || (realm != null ? cultureOf(sim, realm) : null);
};

function valuesFrom(m, axes, race, rng) {
  const x = (k) => (axes ? axes[A[k]] : 0.5), f = (k) => m.facets[F[k]] / 100;
  const raw = {
    law: x('hierarchy') * 0.5 + x('tradition') * 0.2 + f('discipline') * 0.3,
    loyalty: x('kin') * 0.4 + x('honour') * 0.3 + f('trust') * 0.3,
    family: x('kin') * 0.65 + f('altruism') * 0.2 + (1 - f('ambition')) * 0.15,
    power: x('hierarchy') * 0.3 + f('ambition') * 0.55 + f('pride') * 0.15,
    honour: x('honour') * 0.65 + f('bravery') * 0.2 + f('pride') * 0.15,
    knowledge: (1 - x('tradition')) * 0.2 + x('magic') * 0.2 + f('curiosity') * 0.6,
    craft: x('tradition') * 0.25 + x('commerce') * 0.15 + f('perseverance') * 0.35 + (race === 'dwarf' || race === 'gnome' ? 0.35 : 0.1),
    nature: x('harmony') * 0.85 + (1 - f('greed')) * 0.15,
    faith: x('ritual') * 0.45 + f('devotion') * 0.55,
    wealth: x('commerce') * 0.4 + f('greed') * 0.6,
    freedom: (1 - x('hierarchy')) * 0.5 + (1 - f('discipline')) * 0.2 + f('curiosity') * 0.15 + 0.1,
    vengeance: (1 - x('mercy')) * 0.55 + f('grudge') * 0.45,
  };
  return VALUE_KEYS.map((k) => bound(raw[k] * 100 + rng.gauss() * 9));
}

function make(sim, who, { race, realm, rng, sin = null }) {
  const facets = FACET_KEYS.map((k) => {
    let v = 50 + rng.gauss() * 13;
    for (const [attr, weight] of FACET_FROM[k] || []) v += ((who?.[attr] ?? 0.5) - 0.5) * weight;
    for (const t of who?.traits || []) v += TRAIT_FACETS[t]?.[k] || 0;
    if (sin) v += SIN_FACETS[sin]?.[k] || 0;
    return bound(v);
  });
  const culture = who ? cultureFor(sim, who, realm) : null;
  const m = { fitted: !!who?.traits, facets, values: null, needs: NEED_KEYS.map(() => 60), thoughts: [], stress: 0, calm: 60, since: sim.year, culture: culture?.id ?? null, breaks: 0, coping: null };
  m.values = valuesFrom(m, culture?.axes, race, rng);
  return m;
}

// the mind of a person, made the first time it is wanted
export function mindOf(sim, c) {
  if (!c || !sim.mind) return null;
  c.mind ||= make(sim, c, { race: c.race, realm: c.realm, rng: new RNG(`mind:${sim.world.seed}:${c.id}`) });
  return c.mind;
}

export function sovereignMind(sim, S) {
  if (!S || !sim.mind) return null;
  const c = S.ch != null ? sim.chars[S.ch] : null;
  S.mind ||= make(sim, c, { race: c?.race || 'demon', realm: null, rng: new RNG(`mind:${sim.world.seed}:sovereign:${S.id}`), sin: S.sin });
  return S.mind;
}

export function initMinds(sim) {
  // rest: the load of an ordinary year, measured over many worlds; only what is above or below it moves the strain
  sim.mind = { breaks: 0, thoughts: 0, grudgeWars: 0, minds: 0, rest: REST_LOAD };
  for (const { c } of principals(sim).values()) mindOf(sim, c);
}

// temperament and traits move together: a trait gained or lost in life pushes the facets it speaks of
export function shaped(c, trait, gain = true, by = 0.5) {
  const m = c.mind;
  if (!m) return;
  for (const [k, v] of Object.entries(TRAIT_FACETS[trait] || {})) m.facets[F[k]] = bound(m.facets[F[k]] + (gain ? v : -v) * by);
}

// experience moves a facet or a value a little
export function nudge(m, key, by, which = 'facets') {
  if (!m) return;
  const i = (which === 'values' ? V : F)[key];
  m[which][i] = bound(m[which][i] + by);
}

// ---- thoughts ------------------------------------------------------------------
// w is how it felt before the person's values weigh it: below zero hurts, above zero pleases
export function think(sim, m, { key, text, w, about = null, years = 6, foe = null, who = null, event = null }) {
  if (!m) return;
  const weight = Math.round(clamp(w * (about ? 0.5 + m.values[V[about]] / 100 : 1), -60, 60));
  if (!weight) return;
  const t = { year: sim.year, key, text, w: weight, about, until: sim.year + Math.max(1, Math.round(years * (weight < 0 ? 0.7 + facet(m, 'grudge') / 160 : 1))), foe, who, event };
  const i = m.thoughts.findIndex((q) => q.key === key && q.foe === foe && q.who === who);
  if (i >= 0) m.thoughts.splice(i, 1);
  m.thoughts.push(t);
  if (m.thoughts.length > KEPT) {
    let drop = 0;
    for (let k = 1; k < m.thoughts.length - 1; k++) if (Math.abs(m.thoughts[k].w) < Math.abs(m.thoughts[drop].w)) drop = k;
    m.thoughts.splice(drop, 1);
  }
  sim.mind.thoughts++;
}

const faded = (sim, m) => { m.thoughts = m.thoughts.filter((t) => t.until > sim.year); };
export const worst = (m) => m.thoughts.reduce((a, t) => (t.w < (a?.w ?? 0) ? t : a), null);
export const best = (m) => m.thoughts.reduce((a, t) => (t.w > (a?.w ?? 0) ? t : a), null);

// ---- needs ------------------------------------------------------------------------
// how much each need matters to this person, about 0.4 to 1.6
export function caresFor(m) {
  const up = (a, b) => clamp(1 + a * 0.4 + b * 0.3, 0.35, 1.7);
  return [
    up(lean(m, 'pride'), lean(m, 'vanity')),
    up(lean(m, 'ambition'), held(m, 'power')),
    up(lean(m, 'anxiety'), -lean(m, 'bravery')),
    up(held(m, 'family'), lean(m, 'altruism')),
    up(lean(m, 'devotion'), held(m, 'faith')),
    up(held(m, 'freedom'), -lean(m, 'discipline')),
    up(lean(m, 'grudge'), held(m, 'vengeance')),
    up(lean(m, 'vanity'), held(m, 'honour')),
  ];
}

const feed = (m, k, by) => { const i = NEED[k]; m.needs[i] = Math.round(clamp(m.needs[i] + by, 0, 100)); };

// needs drift back toward a resting level: some run dry unless fed
const REST = { respect: 45, command: 45, safety: 70, kin: 60, piety: 40, freedom: 55, vengeance: 75, glory: 35 };
function settle(m) {
  for (let i = 0; i < NEED_KEYS.length; i++) m.needs[i] = Math.round(m.needs[i] + (REST[NEED_KEYS[i]] - m.needs[i]) * 0.2);
}

// how heavy the year lies: unmet needs and hurts, less what pleased. About zero for an ordinary life.
export function weigh(m) {
  const cares = caresFor(m);
  let unmet = 0, met = 0, sum = 0;
  for (let i = 0; i < cares.length; i++) {
    const gap = m.needs[i] - 50;
    if (gap < 0) unmet -= gap * cares[i]; else met += gap * cares[i];
    sum += cares[i];
  }
  const felt = m.thoughts.reduce((t, q) => t + q.w, 0);
  m.calm = Math.round(clamp(50 + (met - unmet) / sum + felt / 3, 0, 100));
  return (unmet - met * 0.6) / sum / 3 - felt / 18;
}

// ---- what a year brings --------------------------------------------------------
// kin lost or born, and the fortunes of the realm one serves
function shared(sim, c, m, realm) {
  const lost = [...(c.children || []), c.parent, c.spouse].filter((i) => i != null).map((i) => sim.chars[i]).filter((k) => k && !k.alive && k.died === sim.year);
  for (const k of lost) {
    const kin = k.parent === c.id ? (k.female ? 'daughter' : 'son') : k.id === c.parent ? (k.female ? 'mother' : 'father') : (k.female ? 'wife' : 'husband');
    think(sim, m, { key: 'kin', who: k.id, text: `the death of ${c.female ? 'her' : 'his'} ${kin} ${fullName(k)}`, w: kin === 'son' || kin === 'daughter' ? -30 : -18, about: 'family', years: 12 });
    feed(m, 'kin', kin === 'son' || kin === 'daughter' ? -55 : -30);
  }
  if (!lost.length && (c.children || []).some((i) => sim.chars[i]?.alive)) feed(m, 'kin', 5);
  if (!realm) return;
  if (!realm.alive && realm.fallen === sim.year) {
    think(sim, m, { key: 'fall', text: `the end of ${realm.name}`, w: -34, about: 'loyalty', years: 15 });
    feed(m, 'safety', -50); feed(m, 'respect', -20);
  }
  const now = (k) => realm.memory[k]?.year === sim.year && realm.memory[k];
  for (const [k, g] of Object.entries(GRIEVED)) {
    const mem = now(k);
    if (!mem) continue;
    think(sim, m, { key: k, text: g.text(realm), w: g.w, about: g.about, years: g.years, event: mem.event });
    for (const [n, by] of g.needs) feed(m, n, by);
  }
}

// wrongs between realms are remembered by those who rule and fight for them
function wrongs(sim, c, m, realm) {
  for (const [id, g] of Object.entries(realm.grievances)) {
    if (g.year !== sim.year || g.value < 12) continue;
    const foe = sim.realms[id];
    if (!foe) continue;
    const what = (WRONGS[g.reason] || ((n) => `the wrong done by ${n}`))(foe.name);
    const sting = g.reason === 'insult' ? 1 + lean(m, 'pride') * 0.4 : 1;
    think(sim, m, { key: 'wrong', foe: foe.id, text: what, w: -Math.min(24, 8 + g.value / 4) * sting, about: 'vengeance', years: 10, event: g.event });
    feed(m, 'vengeance', -Math.min(45, g.value * (0.6 + facet(m, 'grudge') / 160)));
    if (g.reason === 'insult') feed(m, 'respect', -22);
  }
  // a grudge is answered when the one who gave it is beaten
  for (const war of sim.wars) {
    if (war.end !== sim.year || war.winner == null) continue;
    const winners = war.winner === 0 ? war.att : war.def, losers = war.winner === 0 ? war.def : war.att;
    if (!winners.includes(realm.id)) continue;
    const i = m.thoughts.findIndex((t) => t.key === 'wrong' && losers.includes(t.foe));
    if (i < 0) continue;
    const foe = sim.realms[m.thoughts[i].foe];
    m.thoughts.splice(i, 1);
    think(sim, m, { key: 'repaid', foe: foe.id, text: `the score settled with ${foe.name}`, w: 18, about: 'vengeance', years: 8, event: war.endEvent });
    feed(m, 'vengeance', 40);
  }
}

// ---- rulers ----------------------------------------------------------------------
// called from the reign, with what happened to the realm this year; returns what the mind adds to the crown's strain
export function ruling(sim, realm, c, got) {
  const m = mindOf(sim, c);
  if (!m) return 0;
  // one crowned after the mind was made brings the traits of the throne to it
  if (!m.fitted && c.traits) { m.fitted = true; for (const t of c.traits) shaped(c, t, true, 0.8); }
  faded(sim, m); settle(m);
  shared(sim, c, m, realm);
  wrongs(sim, c, m, realm);
  feed(m, 'command', c.council ? -35 : c.captive ? -45 : realm.overlord != null ? -12 : 8 + (realm.stability - 55) / 8);
  feed(m, 'respect', (realm.legitimacy - 58) / 5);
  feed(m, 'safety', got.atWar ? -12 : 6);
  feed(m, 'freedom', c.captive ? -40 : c.council ? -15 : 4);
  feed(m, 'piety', c.piety > 0.55 || c.mood === 'devout' ? 9 : 2);
  if ('declared' in got) feed(m, 'glory', 8 + lean(m, 'bravery') * 6);
  if ('founded' in got) feed(m, 'glory', 10);
  if ('beasts' in got) { feed(m, 'glory', 14); feed(m, 'safety', 10); }
  if ('miracles' in got) { think(sim, m, { key: 'miracle', text: 'the miracle', w: 14, about: 'faith', years: 8, event: got.miracles }); feed(m, 'piety', 35); }
  if ('tribute' in got) { think(sim, m, { key: 'knelt', text: 'the day the realm knelt and paid', w: -20, about: 'honour', years: 9, event: got.tribute }); feed(m, 'respect', -30); }
  if (c.gap > 0.6) think(sim, m, { key: 'against', text: 'the grumbling that the old ways are broken', w: -8, about: 'law', years: 2 });
  if (c.crowned === sim.year) think(sim, m, { key: 'crown', text: 'the day of the crowning', w: 16, about: 'power', years: 5 });
  const load = weigh(m);
  m.stress = c.stress;
  return clamp((load - sim.mind.rest) * 0.2, -5, 2.5);
}

// traits are learned and lost; temperament says how readily
export function readiness(c, trait, gain = true) {
  const m = c.mind, want = TRAIT_FACETS[trait];
  if (!m || !want) return 1;
  let s = 0, n = 0;
  for (const [k, v] of Object.entries(want)) { s += lean(m, k) * Math.sign(v); n++; }
  const fit = n ? s / n : 0;
  return clamp(1 + (gain ? fit : -fit) * 0.6, 0.6, 1.4);
}

// how a ruler's temperament and values bend the choices made at court
const CHOICE = {
  purge: (m) => lean(m, 'anxiety') * 0.35 - lean(m, 'trust') * 0.45,
  persecute: (m) => lean(m, 'cruelty') * 0.4 - lean(m, 'altruism') * 0.3,
  tax: (m) => lean(m, 'greed') * 0.5 + held(m, 'wealth') * 0.3,
  largesse: (m) => lean(m, 'altruism') * 0.5 - lean(m, 'greed') * 0.35,
  reform: (m) => lean(m, 'discipline') * 0.4 + held(m, 'law') * 0.4,
  pilgrimage: (m) => lean(m, 'devotion') * 0.45 + held(m, 'faith') * 0.35,
  feast: (m) => lean(m, 'vanity') * 0.35 + lean(m, 'sociability') * 0.2 - lean(m, 'discipline') * 0.3,
  decree: (m) => lean(m, 'curiosity') * 0.3 + lean(m, 'anxiety') * 0.3,
  affair: (m) => lean(m, 'lust') * 0.6 - held(m, 'family') * 0.25,
  walls: (m) => lean(m, 'anxiety') * 0.5 - lean(m, 'bravery') * 0.3,
  amnesty: (m) => lean(m, 'altruism') * 0.4 - held(m, 'vengeance') * 0.35,
  executions: (m) => lean(m, 'cruelty') * 0.5 + held(m, 'vengeance') * 0.25,
  relief: (m) => lean(m, 'altruism') * 0.55 - lean(m, 'greed') * 0.25,
  quarrel: (m) => lean(m, 'anger') * 0.5 + lean(m, 'pride') * 0.3 - lean(m, 'humour') * 0.25,
  neglect: (m) => -lean(m, 'discipline') * 0.45 - lean(m, 'perseverance') * 0.35,
};
export const choiceBent = (c, key) => (c.mind && CHOICE[key] ? clamp(1 + CHOICE[key](c.mind), 0.4, 1.8) : 1);

// an old hurt can be reason enough for war
export function motives(sim, Ar, D) {
  const c = sim.ruler(Ar), m = c?.mind;
  if (!m || facet(m, 'grudge') < 52) return [];
  const t = m.thoughts.find((q) => q.key === 'wrong' && q.foe === D.id && q.year < sim.year);
  if (!t) return [];
  return [{ w: 0.2 + Math.max(0, lean(m, 'grudge')) * 0.5 + Math.max(0, held(m, 'vengeance')) * 0.2, type: 'conquest', kind: 'vengeance', grudge: true, cb: `the ruler has not forgotten ${t.text}`, event: t.event }];
}

// ---- breaking --------------------------------------------------------------------
export function coping(m, rng) {
  return rng.weighted(Object.keys(COPING), (k) => COPING[k].weight(m, lean, held));
}
// a ruler's vices, weighted by the way this mind is apt to cope
export function vice(c, trait) {
  const m = c.mind;
  if (!m) return 1;
  const way = Object.keys(COPING).find((k) => COPING[k].vices.includes(trait));
  return way ? clamp(COPING[way].weight(m, lean, held) * 1.4, 0.35, 2.4) : 1;
}
export function broke(sim, m, way) {
  m.breaks++; m.coping = { way, year: sim.year }; m.stress = 35; sim.mind.breaks++;
}
export const wayOf = (trait) => Object.keys(COPING).find((k) => COPING[k].vices.includes(trait)) || 'retreat';

// ---- bounded effects on others -----------------------------------------------------
// a general's readiness to move against the throne
export function plotting(sim, general) {
  const m = mindOf(sim, general);
  if (!m) return 1;
  const sore = m.thoughts.some((t) => t.w <= -18) ? 0.12 : 0;
  return clamp(1 + lean(m, 'ambition') * 0.3 + held(m, 'power') * 0.15 - held(m, 'loyalty') * 0.3 - held(m, 'law') * 0.1 + sore, 0.55, 1.55);
}
// how a hero tends to give way
const HERO_BREAK = {
  haunted: (m) => 1 + lean(m, 'anxiety') * 0.7,
  despairing: (m) => 1 - lean(m, 'perseverance') * 0.5 - lean(m, 'humour') * 0.3,
  paranoid: (m) => 1 - lean(m, 'trust') * 0.8,
  broken: (m) => 1 - lean(m, 'bravery') * 0.4 - lean(m, 'perseverance') * 0.4,
  cynical: (m) => 1 - lean(m, 'devotion') * 0.4 - lean(m, 'altruism') * 0.4,
};
export const heroBreak = (sim, c, key) => { const m = mindOf(sim, c); return m && HERO_BREAK[key] ? clamp(HERO_BREAK[key](m), 0.2, 2) : 1; };

// ---- everyone else ------------------------------------------------------------------
export function principals(sim) {
  const out = new Map();
  const add = (id, role, ref = null) => { const c = sim.chars[id]; if (c?.alive && !out.has(id)) out.set(id, { c, role, ref }); };
  for (const r of sim.aliveRealms()) if (r.ruler != null) add(r.ruler, 'ruler', r);
  const D = sim.demon;
  for (const h of D?.heroes || []) if (h.status === 'rising') add(h.ch, 'hero', h);
  for (const h of D?.heroes || []) if (h.status === 'rising') for (const q of h.company || []) if (q.status === 'with') add(q.ch, 'companion', { h, q });
  for (const id of sim.mages || []) add(id, 'mage');
  for (const r of sim.aliveRealms()) for (const id of r.generals) add(id, 'general', r);
  for (const id of D?.sovereign?.generals || []) add(id, 'dark general', D.sovereign);
  return out;
}

const BROKE_TEXT = {
  drink: 'now drinks from morning to night', piety: 'has given every waking hour to the gods', cruelty: 'has turned hard and cruel', retreat: 'shut the door on the world', rage: 'now flies into rages at a word', madness: 'speaks to people who are not there',
};

function strain(sim, c, m, role) {
  if (sim.year - c.born < RACES[c.race].adult) return;
  const load = weigh(m);
  m.stress = Math.round(clamp(m.stress + (load - sim.mind.rest) * 1.3 - 2.2 + (facet(m, 'anxiety') - 50) / 25, 0, 150));
  if (m.stress < BREAK) return;
  const rng = new RNG(`mind:${sim.world.seed}:break:${c.id}:${sim.year}`);
  const way = coping(m, rng), hurt = worst(m);
  broke(sim, m, way);
  const what = role === 'mage' ? 'mage' : role === 'hero' ? 'hero' : role === 'companion' ? 'companion' : 'general';
  const realm = sim.realms[c.realm];
  const id = sim.log({
    cat: 'court', sub: 'mind-break', title: `${fullName(c)} breaks under the strain`, realms: realm ? [realm.id] : [], importance: 1,
    text: `${fullName(c)}, ${what}${realm ? ` of ${realm.name}` : ''}, gave way and ${BROKE_TEXT[way]}.${hurt ? ` Those close by blame ${hurt.text}.` : ''}`,
    causes: hurt?.event != null ? [hurt.event] : [], fields: [['Who', fullName(c)], ['How it shows', COPING[way].label]],
  });
  if (c.mage && id != null) c.mage.history.push(id);
}

function asGeneral(sim, c, m, realm) {
  const war = sim.wars.some((w) => w.end == null && (w.att.includes(realm.id) || w.def.includes(realm.id)));
  feed(m, 'command', war ? 14 : 2);
  feed(m, 'glory', war ? 8 : -2);
  feed(m, 'safety', war ? -10 : 5);
  feed(m, 'respect', (realm.legitimacy - 58) / 8 + 3);
  feed(m, 'piety', c.piety > 0.55 ? 8 : 2);
  feed(m, 'freedom', 3);
}

function asMage(sim, c, m) {
  const q = c.mage, realm = sim.realms[c.realm];
  feed(m, 'respect', (q.loyalty - 55) / 4 + (q.great ? 6 : 0));
  feed(m, 'command', q.great ? 4 : -4);
  feed(m, 'freedom', q.loyalty < 35 ? -20 : 5);
  feed(m, 'safety', realm?.alive ? 5 : -20);
  feed(m, 'piety', c.piety > 0.55 ? 8 : 2);
  if (q.fought === sim.year) { feed(m, 'glory', 16); think(sim, m, { key: 'fought', text: 'the battle won by spellcraft', w: 8, about: 'knowledge', years: 4 }); }
  if (q.workings > (m.workings || 0)) { m.workings = q.workings; feed(m, 'glory', 30); think(sim, m, { key: 'working', text: 'a great working that held', w: 22, about: 'knowledge', years: 10 }); }
  if (q.pupil != null && m.pupil !== q.pupil) { m.pupil = q.pupil; think(sim, m, { key: 'pupil', who: q.pupil, text: `taking ${fullName(sim.chars[q.pupil])} as apprentice`, w: 10, about: 'knowledge', years: 6 }); }
  const master = q.master != null ? sim.chars[q.master] : null;
  if (master && !master.alive && master.died === sim.year) think(sim, m, { key: 'master', who: master.id, text: `the death of ${master.female ? 'a beloved teacher' : 'an old master'}, ${fullName(master)}`, w: -18, about: 'loyalty', years: 9 });
  // a contented mage stays the more loyal, a wretched one drifts
  const drift = m.calm > 70 ? 0.4 : m.calm < 30 ? -0.6 : 0;
  if (drift) q.loyalty = clamp(q.loyalty + drift, 0, 100);
}

function onRoad(sim, c, m, h, own) {
  feed(m, 'freedom', 14); feed(m, 'safety', -16); feed(m, 'piety', 5);
  const feats = h.feats.length;
  if (feats > (m.feats ?? 0)) { m.feats = feats; feed(m, 'glory', 30); think(sim, m, { key: 'feat', text: 'a deed the road will remember', w: 14, about: 'honour', years: 5 }); }
  for (const q of h.company || []) {
    if (q.ended !== sim.year || q.ch === c.id) continue;
    const o = sim.chars[q.ch];
    if (o.alive) continue;
    think(sim, m, { key: 'friend', who: o.id, text: `the loss of ${fullName(o)} on the road`, w: -24, about: 'loyalty', years: 14 });
    feed(m, 'kin', -35);
  }
  if (own && h.retreats > (m.retreats || 0)) { m.retreats = h.retreats; think(sim, m, { key: 'fled', text: 'the flight from the dark throne', w: -22, about: 'honour', years: 12 }); feed(m, 'respect', -30); }
}

function sovereign(sim) {
  const S = sim.demon?.sovereign;
  if (!S) return;
  const m = sovereignMind(sim, S);
  faded(sim, m); settle(m);
  const wounds = S.wounds || 0;
  if (wounds > (m.wounds || 0)) { think(sim, m, { key: 'wounded', text: 'the wound a mortal dared to give', w: -30, about: 'vengeance', years: 20 }); feed(m, 'respect', -35); feed(m, 'vengeance', -40); }
  m.wounds = wounds;
  const doms = S.dominions.length;
  if (doms > (m.dominions || 0)) { think(sim, m, { key: 'taken', text: 'another crown laid at its feet', w: 16, about: 'power', years: 6 }); feed(m, 'command', 30); feed(m, 'glory', 25); }
  if (doms < (m.dominions || 0)) { think(sim, m, { key: 'lost', text: 'a dominion torn from its grip', w: -20, about: 'power', years: 8 }); feed(m, 'command', -25); }
  m.dominions = doms;
  weigh(m);
}

export function year(sim) {
  if (!sim.mind) return;
  const all = principals(sim);
  for (const { c, role, ref } of all.values()) {
    const m = mindOf(sim, c);
    if (role === 'ruler' || c.race === 'undead') continue; // the reign weighs a ruler; the dead do not change
    faded(sim, m); settle(m);
    const realm = sim.realms[c.realm];
    shared(sim, c, m, realm);
    if (role === 'general') { wrongs(sim, c, m, ref); asGeneral(sim, c, m, ref); }
    else if (role === 'mage') asMage(sim, c, m);
    else if (role === 'hero') onRoad(sim, c, m, ref, true);
    else if (role === 'companion') onRoad(sim, c, m, ref.h, false);
    else { feed(m, 'command', 8); feed(m, 'freedom', -12); feed(m, 'safety', 4); }
    strain(sim, c, m, role);
  }
  sovereign(sim);
  sim.mind.minds = all.size + (sim.demon?.sovereign ? 1 : 0);
}

export { COPING, FACET_KEYS, VALUE_KEYS, NEED_KEYS };
