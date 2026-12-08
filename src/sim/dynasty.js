// Stage 24: the demon dynasty. A sovereign whose war lasts takes consorts and has children. Grown children serve as
// princes and princesses; rarely one walks beside a hero in disguise, to kill the hero or, once close enough, to turn
// on the parent. After the fall each consort and child meets a fate. Nobody under 18 is courted, married or given a
// name here: the young are only counted. All numbers are tuning choices. Draws from `sim.demonRng`.
import { clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { newCharacter, createRealm, realmFounded, fullName, kill } from './realms.js';
import { pickCapital, nameRealm } from './settlements.js';
import * as company from './company.js';

export const AFTER = 3;        // years of war before the first child is likely
export const LUST_MATURE = 10; // children of Lust are ready for war duty at this age; all others at 18
export const GROWN = company.ADULT;
export const CHILDREN = { lust: [100, 200], sloth: [1, 2], other: [10, 20] };
const SPOUSES = { lust: [14, 30], sloth: [1, 1], other: [1, 3] };
const NAMED = { lust: [0.07, 12], sloth: [1, 2], other: [0.55, 9] }; // chance a grown child is notable, and the most named
export const FATES = {
  revenge: 'Sought revenge', hide: 'Went into hiding', shunned: 'Shunned as demon-born', found: 'Helped found a kingdom',
  killed: 'Killed in revenge', executed: 'Executed', married: 'Married the hero', fled: 'Fled from guilt', grief: 'Took their own life from guilt',
};
export const STATUS = { serving: 'Serves the throne', infiltrator: 'Walks beside a hero in disguise', turned: 'Turned against the parent', dead: 'Dead', free: 'The throne is gone' };
const bySin = (t, sin) => t[sin] || t.other;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const here = (h) => h.road[h.road.length - 1];
const word = (c) => (c.female ? 'princess' : 'prince');
const kid = (c) => (c.female ? 'daughter' : 'son');

export function setup(sim, S) {
  const rng = sim.demonRng;
  S.family = { total: rng.int(...bySin(CHILDREN, S.sin)), born: 0, due: 0, wanted: rng.int(...bySin(SPOUSES, S.sin)), consorts: 0, spouses: [], children: [], cohorts: [], ready: 0, grown: 0, lost: 0 };
}

function record(sim, S, api, sub, title, text, { people = [], hero = null, fields = [], importance = 3, at = S, realms = [] } = {}) {
  const id = sim.log({ cat: 'demon', sub, title, text, fields, importance, x: at.x, y: at.y, realms: hero ? [hero.realm] : realms, causes: [S.events[S.events.length - 1]] });
  if (S.alive) S.events.push(id);
  if (hero) hero.events.push(id);
  for (const c of people) (c.record ||= []).push(id);
  api.tally(sim, sub);
  return id;
}

// a person of the dynasty, always grown
function person(sim, race, role, extra = {}) {
  const c = newCharacter(sim, race, { age: GROWN + sim.demonRng.int(0, extra.older || 0), role, realm: null, house: extra.house });
  company.hale(sim, c);
  (sim.demon.line ||= []).push(c.id);
  return c;
}
// peoples whose own grown age is no later than 18, so that a grown child of the throne is grown by any measure
const stock = (sim) => {
  const seen = sim.aliveRealms().filter((r) => r.race !== 'undead' && r.race !== 'merfolk' && RACES[r.race].adult <= GROWN).map((r) => r.race);
  return seen.length ? sim.demonRng.pick(seen) : 'human';
};

function wed(sim, S, api) {
  const rng = sim.demonRng, F = S.family;
  if (F.consorts >= F.wanted) return;
  const first = !F.consorts;
  if (first ? sim.year - S.born < 1 || !rng.chance(0.55) : !rng.chance(S.sin === 'lust' ? 0.8 : 0.06)) return;
  const n = S.sin === 'lust' && !first ? Math.min(F.wanted - F.consorts, rng.int(1, 3)) : 1;
  F.consorts += n;
  if (F.spouses.length >= (S.sin === 'lust' ? 6 : 3)) return;
  const willing = rng.chance(S.sin === 'lust' ? 0.65 : 0.45);
  const c = person(sim, stock(sim), 'consort', { older: 12 });
  c.consort = { sovereign: S.id, year: sim.year, willing, fate: null };
  F.spouses.push({ ch: c.id, since: sim.year, willing, alive: true });
  record(sim, S, api, 'consort', `${fullName(c)} is taken as consort by ${S.name}`,
    `${S.name} ${S.by} took ${fullName(c)} as consort. ${willing ? `${c.female ? 'She' : 'He'} went to the ${S.castle.kind} by choice.` : `${c.female ? 'She' : 'He'} was not asked.`}`,
    { people: [c], fields: [['Consort', fullName(c)], ['Sovereign', `${S.name} ${S.by}`], ['Came', willing ? 'Willingly' : 'Against their will']] });
}

function births(sim, S, api) {
  const rng = sim.demonRng, F = S.family;
  if (!F.consorts || sim.year - S.born < AFTER || F.born >= F.total) return;
  F.due += (F.total / (S.sin === 'sloth' ? 14 : 28)) * rng.range(0.4, 1.6) * Math.min(1, 0.35 + F.consorts / F.wanted);
  const n = Math.min(F.total - F.born, Math.floor(F.due));
  if (!n) return;
  F.due -= n;
  const first = !F.born;
  F.born += n;
  F.cohorts.push({ born: sim.year, n, ready: false, grown: false });
  if (first) record(sim, S, api, 'dynasty', `An heir is born to ${S.name}`, `Word came out of the ${S.castle.kind}: ${S.name} ${S.by} has offspring. The throne counts them as it counts spears.`, { fields: [['Sovereign', `${S.name} ${S.by}`]], importance: 4 });
}

function majority(sim, S, api) {
  const rng = sim.demonRng, F = S.family;
  for (const k of F.cohorts) {
    const age = sim.year - k.born;
    // children of Lust are mustered early; they are only ever a count until grown
    if (!k.ready && age >= (S.sin === 'lust' ? LUST_MATURE : GROWN)) { k.ready = true; F.ready += k.n; S.power += k.n * (S.sin === 'lust' ? 5 : 40); }
    if (k.grown || age < GROWN) continue;
    k.grown = true; F.grown += k.n;
    const [p, most] = bySin(NAMED, S.sin);
    for (let i = 0; i < k.n; i++) {
      if (F.children.length >= most || !rng.chance(p)) continue;
      const parent = F.spouses.length ? sim.chars[rng.pick(F.spouses).ch] : null;
      const c = person(sim, parent?.race || stock(sim), 'demonborn', { house: S.name });
      c.born = sim.year - GROWN;
      c.martial = clamp(c.martial + 0.2, 0, 1);
      c.demonborn = { sovereign: S.id, year: k.born, parent: parent?.id ?? null, loyalty: Math.round(clamp(30 + rng.range(0, 55) + (S.sin === 'pride' ? 8 : S.sin === 'sloth' ? -10 : 0), 5, 95)), status: 'serving', hero: null, fate: null, due: null };
      F.children.push(c.id); S.power += 220;
      if (parent) (parent.children ||= []).push(c.id);
      record(sim, S, api, 'prince', `${fullName(c)}, ${word(c)} of ${S.name}, takes the field`,
        `Grown now, ${fullName(c)}, ${kid(c)} of ${S.name} ${S.by}${parent ? ` and ${fullName(parent)}` : ''}, was handed a command. No one at the throne asked what the ${word(c)} wanted.`,
        { people: parent ? [c, parent] : [c], fields: [[c.female ? 'Princess' : 'Prince', fullName(c)], ['Sovereign', `${S.name} ${S.by}`]] });
    }
  }
}

function court(sim, S, api) {
  const rng = sim.demonRng, F = S.family;
  for (const id of F.children) {
    const c = sim.chars[id], d = c.demonborn;
    if (!c.alive) { d.status = 'dead'; continue; }
    if (sim.age(c) >= c.deathAge) { kill(sim, c, 'old age'); d.status = 'dead'; continue; }
    if (d.status !== 'serving') continue;
    d.loyalty = clamp(d.loyalty - rng.range(0, 1.4), 0, 100); // a poor parent
    if (rng.chance(0.012)) {
      const spent = rng.chance(0.4);
      kill(sim, c, spent ? `spent by ${S.name} to cover a retreat` : 'killed leading the host'); d.status = 'dead'; F.lost++; S.power = Math.max(3000, S.power - 150);
      record(sim, S, api, 'prince-fell', `${fullName(c)}, ${word(c)} of ${S.name}, falls`, `${fullName(c)} was ${spent ? 'left behind to hold a road, and was not mourned at the throne' : 'killed at the head of a column of the host'}.`, { people: [c] });
    }
  }
}

// a grown child joins a hero under another face
function disguise(sim, D, S, api) {
  const rng = sim.demonRng, F = S.family;
  if ((F.infiltrations || 0) >= 3 || !rng.chance(0.14)) return;
  const free = F.children.map((i) => sim.chars[i]).filter((c) => c.alive && c.demonborn.status === 'serving');
  const marks = D.heroes.filter((h) => h.status === 'rising' && h.sovereign === S.id && h.renown >= 3 && sim.age(sim.chars[h.ch]) >= GROWN && !company.withHero(h).some((m) => m.child != null));
  if (!free.length || !marks.length) return;
  const c = rng.weighted(free, (q) => 10 + q.demonborn.loyalty), h = rng.weighted(marks, (q) => 1 + q.renown), n = fullName(sim.chars[h.ch]);
  F.infiltrations = (F.infiltrations || 0) + 1;
  Object.assign(c.demonborn, { status: 'infiltrator', hero: h.id, since: sim.year });
  c.companionOf = h.id; c.realm = h.realm;
  (h.company ||= []).push({ ch: c.id, joined: sim.year, from: here(h).settlement ?? h.home, why: 'says there is nowhere else to go', belief: 'kin', bond: 25 + rng.int(0, 15), grievance: 0, love: 0, spark: rng.range(0.3, 1), skill: rng.range(0.7, 1), lover: false, status: 'with', ended: null, child: S.id });
  record(sim, S, api, 'disguise', `A stranger joins ${n}`, `${n} took in a stranger near ${here(h).name}. The stranger is ${fullName(c)}, ${word(c)} of ${S.name}, sent to get close. The hero does not know.`, { people: [c], hero: h, at: here(h), fields: [['Hero', n], ['In disguise', fullName(c)]] });
}

// each year in disguise: strike, be found out, or change sides. Returns a hero who was killed.
function infiltrators(sim, D, S, api) {
  const rng = sim.demonRng;
  for (const id of S.family.children) {
    const c = sim.chars[id], d = c.demonborn;
    if (!c.alive || d.status !== 'infiltrator') continue;
    const h = D.heroes[d.hero], m = h.company.find((x) => x.ch === c.id), n = fullName(sim.chars[h.ch]), nm = fullName(c);
    if (h.status !== 'rising' || m.status !== 'with') { d.status = 'serving'; c.companionOf = null; continue; }
    if (sim.year <= d.since) continue;
    d.loyalty = clamp(d.loyalty - m.bond / 14 - (m.lover ? 6 : 0), 0, 100);
    if (m.bond >= 55 && d.loyalty < (m.lover ? 55 : 35) && rng.chance(0.4)) {
      d.status = 'turned'; d.turned = sim.year; m.why = 'chose the hero over a parent';
      const g = S.guards.find((x) => x.alive);
      if (g) { g.alive = false; g.down = sim.year; } else S.wounds = Math.min(3, S.wounds + 1);
      h.weakness = Math.min(3, h.weakness + 1);
      record(sim, S, api, 'child-turns', `${nm} turns against ${S.name}`, `${nm} told ${n} the truth, all of it, and did not go back. ${g ? `With what the ${word(c)} knew, the guard ${g.name} was broken.` : `With what the ${word(c)} knew, ${S.name} was wounded.`}`, { people: [c, sim.chars[h.ch]], hero: h, at: here(h), importance: 4, fields: [['Hero', n], ['Child of the throne', nm]] });
      continue;
    }
    if (d.loyalty < 30 || !rng.chance(0.26)) continue;
    const seen = rng.chance(clamp(0.35 + 0.03 * company.withHero(h).length + (S.known != null ? 0.08 : 0) - (m.lover ? 0.15 : 0), 0.2, 0.75));
    m.status = 'betrayed'; m.ended = sim.year; m.lover = false; c.companionOf = h.id;
    if (seen) {
      const dies = rng.chance(0.45);
      if (dies) { kill(sim, c, `killed trying to murder ${n}`); d.status = 'dead'; } else { d.status = 'serving'; c.realm = null; }
      record(sim, S, api, 'unmasked', `${nm} is unmasked beside ${n}`, `${n} woke in time. The companion was ${nm}, ${word(c)} of ${S.name}, who ${dies ? 'died there' : 'fled back into the dark'}.`, { people: [c], hero: h, at: here(h), importance: 4 });
    } else {
      d.status = 'serving'; c.realm = null;
      record(sim, S, api, 'child-strikes', `${nm} murders ${n}`, `The one ${n} had trusted was ${nm}, ${word(c)} of ${S.name}. The blow came at night, near ${here(h).name}.`, { people: [c, sim.chars[h.ch]], hero: h, at: here(h), importance: 5 });
      kill(sim, sim.chars[h.ch], `murdered by ${nm}, who walked beside the hero`);
      return h;
    }
  }
  return null;
}

// ---- after the fall -------------------------------------------------------------------------------------
export function fallen(sim, D, S, hero, api, redeemed = false) {
  const rng = sim.demonRng, F = S.family;
  if (!F || !F.consorts) return;
  const due = () => sim.year + rng.int(1, 4);
  D.kin ||= [];
  const base = { sovereign: S.id, name: S.name, by: S.by, hero: hero.id, x: S.castle.x, y: S.castle.y, redeemed, event: S.events[S.events.length - 1] };
  for (const p of F.spouses) { const c = sim.chars[p.ch]; if (c.alive) D.kin.push({ ...base, kind: 'consort', ch: c.id, due: due() }); }
  const found = sim.year + rng.int(3, 6); // those who would found a realm gather first
  for (const id of F.children) {
    const c = sim.chars[id], d = c.demonborn;
    if (!c.alive) continue;
    if (d.status === 'infiltrator') c.companionOf = null;
    if (d.status !== 'turned') d.status = 'free';
    D.kin.push({ ...base, kind: 'child', ch: c.id, due: d.status === 'turned' ? sim.year + 1 : due(), gather: found });
  }
  const young = F.cohorts.filter((k) => !k.grown);
  const n = young.reduce((t, k) => t + k.n, 0);
  const grownUnnamed = Math.max(0, F.grown - F.children.length);
  if (!n && !grownUnnamed) return;
  const hidden = Math.round(n * rng.range(0.35, 0.6)), fostered = Math.round((n - hidden) * rng.range(0.3, 0.7)), shunned = n - hidden - fostered;
  F.after = { young: n, hidden, fostered, shunned, scattered: grownUnnamed };
  if (hidden) (D.hidden ||= []).push({ ...base, n: hidden, due: Math.max(sim.year + 2, young[0].born + GROWN) });
  record(sim, S, api, 'brood-after', `What becomes of the brood of ${S.name}`,
    `${n ? `${n} of the sovereign’s children were still young. ${hidden} were hidden away, ${fostered} taken in under other names, and ${shunned} turned from every door.` : ''}${grownUnnamed ? ` ${grownUnnamed} grown ones scattered into the wilds.` : ''}`.trim(),
    { at: { x: base.x, y: base.y }, fields: [['Sovereign', `${S.name} ${S.by}`], ['Young', String(n)], ['Grown and scattered', String(grownUnnamed)]] });
}

function settle(sim, D, k, c, fate, text, api, others = []) {
  const slot = c.demonborn || c.consort;
  slot.fate = fate; slot.year = slot.year ?? sim.year; slot.fated = sim.year;
  const id = sim.log({ cat: 'demon', sub: `fate-${fate}`, title: { revenge: `${fullName(c)} comes for revenge`, hide: `${fullName(c)} goes into hiding`, shunned: `${fullName(c)} is shunned`, killed: `${fullName(c)} is killed in revenge`, executed: `${fullName(c)} is executed`, married: `${fullName(c)} marries a hero`, fled: `${fullName(c)} flees`, grief: `${fullName(c)} dies of guilt`, found: `${fullName(c)} founds a realm` }[fate],
    text, importance: fate === 'married' || fate === 'revenge' ? 4 : 2, x: k.x, y: k.y, causes: [k.event], realms: [], fields: [['Of the house of', `${k.name} ${k.by}`], ['Fate', FATES[fate]]] });
  for (const p of [c, ...others]) (p.record ||= []).push(id);
  api.tally(sim, `kin:${fate}`);
  return id;
}

// who may be killed in vengeance, who hides, who avenges
function choose(sim, D, k, c, api) {
  const rng = sim.demonRng, d = c.demonborn, p = c.consort, n = fullName(c);
  const h = D.heroes[k.hero], hc = sim.chars[h.ch];
  const reachable = !k.redeemed && hc.alive && h.status !== 'sovereign';
  if (d?.status === 'turned') {
    const beloved = D.heroes[d.hero], bc = sim.chars[beloved.ch], m = beloved.company.find((x) => x.ch === c.id);
    const free = bc.alive && beloved.status !== 'sovereign' && !bc.married && !c.married && m.love >= company.LOVE;
    const w = { married: free ? 7 : 0, fled: 2.5, grief: 0.3, hide: free ? 0.5 : 2 };
    const f = rng.weighted(Object.keys(w).filter((x) => w[x]), (x) => w[x]);
    if (f === 'married') { c.married = true; bc.married = true; c.spouse = bc.id; bc.spouse = c.id; c.role = 'noble'; return settle(sim, D, k, c, f, `${n} and ${fullName(bc)} married, and lived long enough in peace for the neighbours to stop whispering.`, api, [bc]); }
    if (f === 'grief') { settle(sim, D, k, c, f, `${n} could not bear the guilt, and took their own life.`, api); return kill(sim, c, 'grief and guilt'); }
    c.role = 'exile';
    return settle(sim, D, k, c, f, f === 'fled' ? `${n} had helped to end a parent, and could not stay to be thanked for it.` : `${n} took another name and was not looked for.`, api);
  }
  const loyal = d ? d.loyalty : p.willing ? 55 : 8;
  const w = {
    revenge: reachable && loyal >= 35 ? loyal / 45 : 0,
    hide: 2.2,
    shunned: 1.6,
    found: d ? 1.1 + c.ambition * 1.5 : 0,
    killed: 0.5 + loyal / 120,
    executed: loyal / 110,
  };
  const f = rng.weighted(Object.keys(w).filter((x) => w[x]), (x) => w[x]);
  if (f === 'found') { D.kin.push({ ...k, kind: 'founder', due: Math.max(sim.year + 1, k.gather) }); return null; }
  if (f === 'revenge') {
    if (rng.chance(0.25)) { settle(sim, D, k, c, f, `${n} waited for ${fullName(hc)} on a quiet road, and the one who ended ${k.name} did not walk away.`, api, [hc]); kill(sim, hc, `killed by ${n} in revenge for ${k.name}`); return api.tally(sim, 'avenged'); }
    settle(sim, D, k, c, f, `${n} came for ${fullName(hc)} in the name of ${k.name}, and died in the attempt.`, api, [hc]); return kill(sim, c, `killed trying to avenge ${k.name}`);
  }
  if (f === 'killed' || f === 'executed') {
    settle(sim, D, k, c, f, f === 'killed' ? `Those who had lost kin to the throne found ${n}. There was no trial.` : `${n} was tried by those who had suffered, and executed.`, api);
    return kill(sim, c, f === 'killed' ? `killed in revenge for the deeds of ${k.name}` : `executed as kin of ${k.name}`);
  }
  c.role = 'exile';
  return settle(sim, D, k, c, f, f === 'hide' ? `${n} slipped away from the ruin of the house of ${k.name} and gave no name to anyone.` : `Every door that learned whose ${d ? 'child' : 'consort'} ${n} was closed again.`, api);
}

// grown children who gather take a town near the old castle and raise their own banner
function realmOf(sim, D, band, api) {
  const rng = sim.demonRng, k = band[0];
  const folk = band.map((x) => sim.chars[x.ch]).sort((a, b) => b.charisma + b.ambition - a.charisma - a.ambition);
  const lead = folk[0];
  const seat = sim.aliveRealms().filter((r) => r.race !== 'undead' && r.race !== 'merfolk' && !r.dominion && sim.placesOf(r).length >= 3)
    .flatMap((r) => sim.placesOf(r).filter((s) => !s.capital && s.type === 'town' && s.state === 'alive'))
    .filter((s) => dist(s, k) < 900).sort((a, b) => dist(a, k) - dist(b, k) || a.id - b.id)[0];
  if (!seat) {
    for (const c of folk) { c.role = 'exile'; settle(sim, D, k, c, 'hide', `${fullName(c)} found no town that would open its gates, and went to ground.`, api); }
    return;
  }
  const former = sim.realms[seat.realm];
  const gov = rng.pick(RACES[lead.race].govs.filter((g) => g !== 'Empire' && g !== 'Theocracy').concat(['Kingdom']));
  const nr = createRealm(sim, { race: lead.race, gov, religion: seat.religion, parent: former.id, ruler: lead });
  seat.realm = nr.id; seat.capital = false; seat.unrest *= 0.5; lead.realm = nr.id;
  pickCapital(sim, nr); pickCapital(sim, former);
  nr.name = nameRealm(sim, nr, seat);
  nr.treasury = Math.round(Math.max(0, former.treasury) * 0.2); former.treasury -= nr.treasury;
  nr.stability = 50; nr.legitimacy = 28; nr.demonblood = { sovereign: k.sovereign, year: sim.year };
  sim.territoryDirty = true;
  const ev = realmFounded(sim, nr, { causes: [k.event], founder: lead, title: `The children of ${k.name} raise a banner`, text: `${folk.map((c) => fullName(c)).join(', ')}, born to the throne of ${k.name} ${k.by}, took ${seat.name} out of ${former.name} and proclaimed ${nr.name}. The neighbours have not forgotten whose children they are.` });
  nr.stigma = { year: sim.year, heavy: true, value: 1.1, by: k.sovereign, event: ev };
  sim.grievance(former, nr, 45, 'secession', ev);
  for (const c of folk) { if (c !== lead) { c.role = 'noble'; c.realm = nr.id; } c.demonborn.fate = 'found'; c.demonborn.fated = sim.year; c.demonborn.realm = nr.id; (c.record ||= []).push(ev); api.tally(sim, 'kin:found'); }
  api.tally(sim, 'demonRealms');
}

function aftermath(sim, D, api) {
  const rng = sim.demonRng;
  const bands = new Map();
  for (const k of [...(D.kin || [])]) {
    if (sim.year < k.due) continue;
    D.kin.splice(D.kin.indexOf(k), 1);
    const c = sim.chars[k.ch];
    if (!c.alive) continue;
    if (k.kind === 'founder') { if (!bands.has(k.sovereign)) bands.set(k.sovereign, []); bands.get(k.sovereign).push(k); continue; }
    choose(sim, D, k, c, api);
  }
  for (const band of bands.values()) realmOf(sim, D, band, api);
  // a hidden child, grown at last, may step out under a true name
  for (const q of [...(D.hidden || [])]) {
    if (sim.year < q.due) continue;
    D.hidden.splice(D.hidden.indexOf(q), 1);
    if (!rng.chance(Math.min(0.9, 0.25 + q.n * 0.02))) continue;
    const c = person(sim, stock(sim), 'demonborn', { house: q.name });
    c.demonborn = { sovereign: q.sovereign, year: sim.year - GROWN, parent: null, loyalty: rng.int(10, 70), status: 'free', hero: null, fate: null, hidden: true };
    const id = sim.log({ cat: 'demon', sub: 'surfaced', title: `A hidden child of ${q.name} comes of age`, text: `${fullName(c)}, hidden since the fall of ${q.name} ${q.by}, is grown and has stopped hiding.`, importance: 3, x: q.x, y: q.y, causes: [q.event] });
    (c.record ||= []).push(id); api.tally(sim, 'surfaced');
    (D.kin ||= []).push({ ...q, kind: 'child', ch: c.id, due: sim.year + rng.int(1, 4), gather: sim.year + 4, event: id });
  }
}

// the yearly pass. Returns a hero killed by a child in disguise, if any.
export function year(sim, D, api) {
  // consorts and children grow old like anyone, wherever their fate took them (a crowned one is the realm's concern)
  for (const i of D.line || []) { const c = sim.chars[i]; if (c.alive && c.role !== 'ruler' && sim.age(c) >= c.deathAge) { kill(sim, c, 'old age'); if (c.demonborn && !c.demonborn.fate) c.demonborn.status = 'dead'; } }
  aftermath(sim, D, api);
  const S = D.sovereign;
  if (!S || !S.alive || !S.family) return null;
  wed(sim, S, api); births(sim, S, api); majority(sim, S, api); court(sim, S, api);
  const dead = infiltrators(sim, D, S, api);
  if (!dead) disguise(sim, D, S, api);
  return dead;
}
