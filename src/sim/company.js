// The people around a hero: companions met on the road, romance between adults (told only as the chronicle would),
// the bonds and quarrels between living heroes, parties, and retreat from the throne.
// All numbers are tuning choices. Draws from the sovereign's random stream (`sim.demonRng`).
import { affinity } from './abroad.js';
import { danger as hurt } from './body.js';
import { clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { newCharacter, fullName, kill } from './realms.js';
import * as mark from './herotraits.js';
import { omen } from './trials.js';

export const ADULT = 18; // nobody younger joins a hero or is courted, whatever a people calls adult
export const LOVE = 55;  // love at which two are sweethearts
export const HAREM = 3;  // sweethearts at once that make a harem
export const HEARTS = { sworn: 'Sworn', cordial: 'Cordial', rivals: 'Rivals in love' };
export const heartKey = (a, b) => (a.ch < b.ch ? `${a.ch}:${b.ch}` : `${b.ch}:${a.ch}`);
// a romancer, or anyone of rare charm, may hold more than one heart
const manyHearts = (h, c) => h.nature === 'romancer' || c.charisma >= 0.66;
export const inHarem = (h) => sweethearts(h).length >= HAREM;
const kinWord = (a, b) => (a.female && b.female ? 'sisters' : !a.female && !b.female ? 'brothers' : 'siblings');
export function hale(sim, c) {
  const [low, high] = RACES[c.race].life;
  if (c.deathAge < low) c.deathAge = sim.demonRng.int(low, high);
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const here = (h) => h.road[h.road.length - 1];

// who a companion is to the hero's cause, and what they cannot forgive
export const WHY = ['owes the hero a life', 'wants the songs', 'has nothing left to stay for', 'believes in the sign', 'is paid, for now', 'will not let the hero walk alone'];
const ROOM = { romancer: 6, cautious: 5, idealist: 4, chaotic: 4, ruthless: 2, avenger: 2, junkie: 2, reluctant: 3, liberator: 4, honour: 4 };
const FLEE = { cautious: 0.8, reluctant: 0.75, romancer: 0.6, chaotic: 0.5, ruthless: 0.5, liberator: 0.4, idealist: 0.35, junkie: 0.25, honour: 0.2, avenger: 0.12 };
export const STATES = { stranger: 'Strangers', rival: 'Rivals', friend: 'Friends', party: 'Party members', enemy: 'Enemies' };

export const withHero = (h) => (h.company || []).filter((m) => m.status === 'with');
export const sweethearts = (h) => withHero(h).filter((m) => m.lover);

function record(sim, h, api, sub, title, text, people = [], importance = 3) {
  const at = here(h);
  const id = sim.log({ cat: 'demon', sub, title, text, x: at.x, y: at.y, settlements: at.settlement != null ? [at.settlement] : [], realms: [h.realm], importance, causes: [h.events[0]] });
  h.events.push(id);
  for (const c of people) (c.record ||= []).push(id);
  api.tally(sim, sub);
  return id;
}

function part(sim, m, how) { m.status = how; m.ended = sim.year; m.lover = false; }

export function fallen(sim, h, m, api, how) {
  const c = sim.chars[m.ch], nm = fullName(sim.chars[h.ch]);
  kill(sim, c, how);
  const was = m.lover;
  part(sim, m, 'fell');
  omen(h, was ? 'late' : 'companion', { ch: c.id });
  record(sim, h, api, 'companion-fell', `${fullName(c)} falls beside ${nm}`, `${fullName(c)}, who ${m.why}, died: ${how}. ${was ? `They had been ${nm}'s sweetheart.` : `${nm} buried a companion and walked on.`}`, [c], 4);
}

// ---- joining --------------------------------------------------------------------------------------
export function meet(sim, S, h, place, api, saved = true) {
  const rng = sim.demonRng;
  if (!place || place.realm == null || withHero(h).length >= ROOM[h.nature] + mark.add(h, 'room')) return;
  const realm = sim.realms[place.realm];
  if (realm.race === 'undead' || realm.race === 'merfolk') return;
  const p = 0.14 + Math.min(0.2, h.renown * 0.008) + Math.min(0.15, (h.might / S.power) * 0.2) + (h.nature === 'romancer' ? 0.4 : manyHearts(h, sim.chars[h.ch]) ? 0.25 : 0) + sim.chars[h.ch].charisma * 0.15 + (saved ? 0.08 : 0);
  const asked = p * (1 + clamp((h.welcome ?? -0.07) + 0.07, -0.5, 0.5) * 0.3); // a warmer welcome than usual makes friends
  if (!rng.chance(sim.year < sim.demon.distrust ? asked * 0.75 : asked)) return;
  const adult = Math.max(ADULT, RACES[realm.race].adult);
  const c = newCharacter(sim, realm.race, { age: adult + rng.int(0, 12), realm: realm.id, role: 'companion' });
  const m = { ch: c.id, joined: sim.year, from: place.id, why: rng.pick(WHY), belief: rng.pick(['god', 'justice', 'glory', 'coin', 'freedom', 'kin']), bond: 20 + rng.int(0, 20), grievance: 0, love: 0, spark: rng.range(manyHearts(h, sim.chars[h.ch]) ? 0.4 : 0, 1), skill: rng.range(0.3, 1), lover: false, status: 'with', ended: null };
  hale(sim, c);
  c.companionOf = h.id;
  h.company.push(m);
  const nm = fullName(sim.chars[h.ch]);
  record(sim, h, api, 'companion', `${fullName(c)} joins ${nm}`, `At ${place.name}, ${fullName(c)} took up arms beside ${nm}. The newcomer ${m.why}.`, [c]);
}

// a danger shared: it binds those who come through it, and sometimes takes one of them
export function dared(sim, h, danger, api) {
  const rng = sim.demonRng;
  hurt(sim, sim.chars[h.ch], { got: danger >= 2 ? 'sovereign' : 'beast', chance: danger * 0.06 });
  for (const m of withHero(h)) {
    if (rng.chance(danger * 0.09)) { fallen(sim, h, m, api, 'killed in battle on the road'); continue; }
    hurt(sim, sim.chars[m.ch], { got: danger >= 2 ? 'sovereign' : 'beast', chance: danger * 0.04 });
    m.bond = Math.min(100, m.bond + danger * 7);
    m.love = Math.min(100, m.love + danger * 16 * m.spark * mark.mul(h, 'love'));
  }
}

// a deed that sits badly with some of the company
export function offend(h, beliefs, much) { for (const m of withHero(h)) m.grievance = Math.min(100, m.grievance + (beliefs.includes(m.belief) ? much : much / 3)); }

function companyYear(sim, h, api) {
  const rng = sim.demonRng, c = sim.chars[h.ch], nm = fullName(c);
  const courting = withHero(h).filter((m) => m.love > 30).length;
  for (const m of withHero(h)) {
    const o = sim.chars[m.ch];
    if (!o.alive || sim.age(o) >= o.deathAge) {
      if (o.alive) kill(sim, o, 'old age');
      part(sim, m, 'fell');
      record(sim, h, api, 'companion-death', `${fullName(o)}, companion of ${nm}, dies`, `${fullName(o)} died at the age of ${o.died - o.born}. Cause: ${o.cause}.`, [o]);
      continue;
    }
    // shared values bind; a companion of other ways strains the party or, with luck, enriches it
    const like = affinity(sim, c, o);
    m.bond = clamp(m.bond + (m.belief === h.belief ? 3 : 1.5) + mark.add(h, 'bond') + like * 0.8, 0, 100);
    m.grievance = clamp(m.grievance - 2 + (m.belief === h.belief ? 0 : rng.range(0, 12)) + (h.nature === 'ruthless' ? 5 : h.nature === 'chaotic' ? 3 : 0) + mark.add(h, 'grief') - like * 0.8, 0, 100);
    m.love = Math.min(100, m.love + ((h.nature === 'romancer' ? 22 : 10) * m.spark + (h.nature === 'romancer' ? 9 : c.charisma * 7)) * mark.mul(h, 'love') * (1 + like * 0.2));
    // more than one courted at once breeds jealousy; charm and great deeds soothe it
    const soothe = 1 - 0.55 * c.charisma - Math.min(0.3, h.renown / 120);
    if (courting > 1 && m.love > 30) m.grievance = Math.min(100, m.grievance + (h.nature === 'romancer' ? 2.5 : 6) * (courting - 1) * Math.max(0.15, soothe));
    if (!m.lover && m.love >= LOVE && m.bond >= (manyHearts(h, c) ? 30 : 45) && (manyHearts(h, c) || !sweethearts(h).length)) {
      m.lover = true;
      record(sim, h, api, 'romance', `${nm} and ${fullName(o)} become sweethearts`, `Somewhere between one danger and the next, ${nm} and ${fullName(o)} pledged themselves to each other.`, [c, o]);
    }
    if (m.child != null) continue; // a child of the throne in disguise has its own reckoning (src/sim/dynasty.js)
    // a hired blade, or a thin loyalty, can be bought without much of a quarrel
    const bought = !m.lover && m.bond < 60 && rng.chance(m.belief === 'coin' || m.why === 'is paid, for now' ? 0.02 : 0.004);
    if (bought || (m.grievance >= 40 && m.grievance > m.bond * 0.6 && rng.chance(0.35))) {
      if (bought || (m.grievance >= 42 && !m.lover && rng.chance(0.65))) {
        part(sim, m, 'betrayed'); h.might *= 0.9; h.doubts++;
        omen(h, 'knife', { ch: o.id });
        record(sim, h, api, 'betrayal', `${fullName(o)} betrays ${nm}`, `${fullName(o)} slipped away in the night with the maps and the war chest of ${nm}, and sold word of the road to the dark.`, [c, o], 4);
      } else {
        part(sim, m, 'left');
        record(sim, h, api, 'parting', `${fullName(o)} leaves ${nm}`, `${fullName(o)} would not go on. ${courting > 1 && m.love > 30 ? 'There were too many others by the same fire.' : 'The quarrels had grown too bitter.'}`, [c, o]);
      }
    }
  }
}

// how the sweethearts of one hero stand with each other, and whether they make a harem
function heartsYear(sim, h, api) {
  const rng = sim.demonRng, c = sim.chars[h.ch], nm = fullName(c);
  const loves = sweethearts(h);
  h.hearts ||= {};
  for (let i = 0; i < loves.length; i++) for (let j = i + 1; j < loves.length; j++) {
    const a = loves[i], b = loves[j], A = sim.chars[a.ch], B = sim.chars[b.ch];
    const t = (h.hearts[heartKey(a, b)] ||= { regard: Math.round(rng.gauss() * 18), state: 'cordial', since: sim.year });
    // shared beliefs, a shared people, the hero's charm and the dangers of the road
    t.regard = clamp(t.regard + (a.belief === b.belief ? 8 : -2) + (A.race === B.race ? 2 : 0) + (c.charisma - 0.45) * 14 + rng.gauss() * 17, -100, 100);
    const next = t.regard >= 35 ? 'sworn' : t.regard <= -25 ? 'rivals' : t.state === 'sworn' && t.regard > 15 ? 'sworn' : 'cordial';
    if (next !== t.state) {
      t.state = next; t.since = sim.year;
      if (next === 'sworn') record(sim, h, api, 'sworn-hearts', `${fullName(A)} and ${fullName(B)} swear to be ${kinWord(A, B)}`, `Both love ${nm}, and rather than quarrel over it, ${fullName(A)} and ${fullName(B)} swore to guard each other as ${kinWord(A, B)}.`, [A, B]);
      if (next === 'rivals') record(sim, h, api, 'heart-rivals', `${fullName(A)} and ${fullName(B)} quarrel over ${nm}`, `The fire is too small for both. ${fullName(A)} and ${fullName(B)} have become rivals for the heart of ${nm}.`, [A, B]);
    }
    if (t.state === 'sworn') for (const m of [a, b]) { m.grievance = Math.max(0, m.grievance - 8); m.bond = Math.min(100, m.bond + 2); }
    if (t.state === 'rivals') {
      for (const m of [a, b]) m.grievance = Math.min(100, m.grievance + 7);
      if (a.status === 'with' && b.status === 'with' && rng.chance(0.12)) {
        const [goes, stays] = a.bond < b.bond ? [a, b] : [b, a];
        part(sim, goes, 'left');
        record(sim, h, api, 'heart-split', `${fullName(sim.chars[goes.ch])} gives up ${nm}`, `After one quarrel too many with ${fullName(sim.chars[stays.ch])}, ${fullName(sim.chars[goes.ch])} left the company and did not look back.`, [c, sim.chars[goes.ch]]);
      }
    }
  }
  const now = sweethearts(h);
  if (!h.harem && now.length >= HAREM) {
    h.harem = sim.year;
    record(sim, h, api, 'harem', `${nm} gathers a harem`, `${now.map((m) => fullName(sim.chars[m.ch])).join(', ')} have all given their hearts to ${nm}, and each knows of the others. The songs call it a harem.`, [c, ...now.map((m) => sim.chars[m.ch])], 4);
  } else if (h.harem && now.length < 2) {
    h.harem = null;
    record(sim, h, api, 'harem-broken', `The harem of ${nm} is no more`, `Death and quarrels have thinned those who loved ${nm} until the songs stopped using the word.`, [c]);
  }
}

// ---- hero and hero ----------------------------------------------------------------------------------
export const pairKey = (a, b) => (a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`);
export const pairOf = (D, a, b) => D.pairs?.[pairKey(a, b)] || null;

// how two natures and beliefs sit together, from -3 to 3
export function accord(a, b) {
  let v = a.belief === b.belief ? (a.belief === 'glory' || a.belief === 'coin' ? -1 : 2) : 0;
  const has = (x, y) => (x.includes(a.nature) && y.includes(b.nature)) || (x.includes(b.nature) && y.includes(a.nature));
  if (has(['ruthless'], ['honour', 'idealist', 'liberator'])) v -= 3;
  if (has(['liberator', 'idealist', 'honour'], ['liberator', 'idealist', 'honour'])) v += 2;
  if (has(['junkie', 'avenger'], ['junkie', 'cautious', 'reluctant'])) v -= 2;
  if (has(['romancer'], ['honour', 'avenger'])) v -= 1;
  if (has(['romancer', 'cautious', 'reluctant'], ['idealist', 'liberator'])) v += 1;
  return clamp(v, -3, 3);
}

export const leaderOf = (D, h) => (h.party != null && D.heroes[h.party]?.status === 'rising' ? D.heroes[h.party] : null);
export const followers = (D, h) => D.heroes.filter((o) => o.status === 'rising' && o.party === h.id);

function setState(sim, a, b, p, state, api) {
  p.state = state; p.since = sim.year;
  const A = fullName(sim.chars[a.ch]), B = fullName(sim.chars[b.ch]);
  const text = {
    rival: [`${A} and ${B} become rivals`, `Each of ${A} and ${B} means to be the one the songs name. They now race for the same deeds.`],
    friend: [`${A} and ${B} become friends`, `${A} and ${B} shared a fire and found much to agree on. Word and help will pass between them.`],
    enemy: [`${A} and ${B} become enemies`, `Whatever was between ${A} and ${B} has turned to open hatred, though the same sign marks them both.`],
    party: [`${B} joins the party of ${A}`, `${A} and ${B} will walk one road from here and face the dark together.`],
  }[state];
  if (!text) return;
  const id = record(sim, a, api, `heroes-${state}`, text[0], text[1], [sim.chars[a.ch], sim.chars[b.ch]], 4);
  b.events.push(id);
}

function leaveParty(sim, D, f, lead, p, api, why) {
  f.party = null; p.state = 'friend'; p.since = sim.year;
  const id = record(sim, f, api, 'party-split', `${fullName(sim.chars[f.ch])} leaves the party of ${fullName(sim.chars[lead.ch])}`, `The party broke: ${why}. Each takes a separate road again.`, [sim.chars[f.ch], sim.chars[lead.ch]]);
  lead.events.push(id);
}

export const pairFor = (sim, D, a, b) => ((D.pairs ||= {})[pairKey(a, b)] ||= { regard: Math.round(sim.demonRng.gauss() * 12 + accord(a, b) * 4), state: 'stranger', since: sim.year, met: false });

function pairsYear(sim, D, api) {
  const rng = sim.demonRng;
  const walking = D.heroes.filter((h) => h.status === 'rising');
  // a party whose leader is gone is no party
  for (const h of walking) if (h.party != null && !leaderOf(D, h)) h.party = null;
  for (let i = 0; i < walking.length; i++) for (let j = i + 1; j < walking.length; j++) {
    const a = walking[i], b = walking[j];
    const p = pairFor(sim, D, a, b);
    const together = a.party === b.id || b.party === a.id || (a.party != null && a.party === b.party);
    const near = together || dist(here(a), here(b)) < 800;
    if (near && !p.met) {
      p.met = true;
      const A = fullName(sim.chars[a.ch]), B = fullName(sim.chars[b.ch]);
      b.events.push(record(sim, a, api, 'hero-meeting', `${A} meets ${B}`, `The roads of ${A} and ${B} crossed near ${here(a).name}. Two who carry the same sign took each other’s measure.`, [sim.chars[a.ch], sim.chars[b.ch]]));
    }
    if (!p.met && sim.year - a.called < 6 && sim.year - b.called < 6) continue; // word has not yet passed
    p.regard = clamp(p.regard + (accord(a, b) + (mark.add(a, 'accord') + mark.add(b, 'accord')) / 6) * (near ? 7 : 3) + rng.gauss() * (near ? 12 : 6), -100, 100);
    if (together) {
      const [f, lead] = a.party === b.id ? [a, b] : [b, a];
      if (f.party === lead.id) {
        if (p.regard < 12) leaveParty(sim, D, f, lead, p, api, 'the quarrels would not heal');
        else if (rng.chance(0.03)) { p.regard -= 35; leaveParty(sim, D, f, lead, p, api, 'they could not agree on what the war was for'); }
      }
      continue;
    }
    if (p.regard >= 28 && (near || p.met) && a.party == null && b.party == null) {
      const [lead, f] = a.renown >= b.renown ? [a, b] : [b, a];
      if (!followers(D, f).length && followers(D, lead).length < 3) { f.party = lead.id; setState(sim, lead, f, p, 'party', api); continue; }
    }
    const next = p.regard <= -40 ? 'enemy' : p.regard <= -12 ? 'rival' : p.regard >= 22 ? 'friend' : p.state === 'party' ? 'friend' : p.state;
    if (next !== p.state) setState(sim, a, b, p, next, api);
    if (p.state === 'rival') { const behind = a.might < b.might ? a : b; behind.might *= 1.012; }
    if (p.state === 'friend' && (a.weakness || b.weakness)) a.weakness = b.weakness = Math.max(a.weakness, b.weakness);
    if (p.state === 'enemy' && p.met && rng.chance(near ? 0.3 : 0.08)) {
      const [win, lose] = rng.chance(clamp(a.might / (a.might + b.might), 0.15, 0.85)) ? [a, b] : [b, a];
      const duel = rng.chance(0.5);
      lose.might *= duel ? 0.9 : 0.94; if (duel) win.renown += 1; else win.doubts++;
      const W = fullName(sim.chars[win.ch]), L = fullName(sim.chars[lose.ch]);
      const id = record(sim, win, api, duel ? 'hero-duel' : 'sabotage', duel ? `${W} beats ${L} in a duel` : `${W} spoils the road of ${L}`, duel ? `${W} and ${L} drew steel on each other. ${L} came off the worse.` : `Horses lamed, letters burned, allies warned off: ${W} saw to it that ${L} lost a season.`, [sim.chars[win.ch], sim.chars[lose.ch]]);
      lose.events.push(id);
    }
  }
}

// a friend or party member who can reach a hero in trouble
export const rescuer = (D, h) => D.heroes.find((o) => o !== h && o.status === 'rising' && ['friend', 'party'].includes(pairOf(D, h, o)?.state) && dist(here(h), here(o)) < 900) || null;

// ---- the strength a hero brings, and the way out --------------------------------------------------------
export function strengthBonus(D, h) {
  const own = Math.min(0.1, withHero(h).reduce((n, m) => n + m.skill * (0.01 + m.bond * 0.0003), 0));
  // a harem at peace fights as one house
  const peace = inHarem(h) && !Object.entries(h.hearts || {}).some(([k, t]) => t.state === 'rivals' && sweethearts(h).filter((m) => k.split(':').includes(String(m.ch))).length === 2);
  return own + (peace ? 0.04 : 0) + mark.add(h, 'throne');
}

export function fleeChance(D, h) {
  if (h.retreats >= 2) return 0;
  return clamp(FLEE[h.nature] + (rescuer(D, h) ? 0.2 : 0) + (sweethearts(h).length ? 0.1 : 0) - h.retreats * 0.2 + mark.add(h, 'flee'), 0, 0.9);
}

// getting away costs a companion, a town or fame; it teaches something of the enemy
export function payForFlight(sim, D, S, h, api) {
  const rng = sim.demonRng;
  const mates = withHero(h);
  const near = sim.aliveRealms().filter((r) => !r.dominion && r.race !== 'undead').flatMap((r) => sim.placesOf(r)).filter((s) => dist(s, S) < 700).sort((a, b) => dist(a, S) - dist(b, S))[0];
  const ways = [mates.length && 'companion', near && 'town', 'fame'].filter(Boolean);
  const cost = rng.weighted(ways, (k) => (k === 'companion' ? 2 : 1));
  h.retreats++; h.weakness = Math.min(3, h.weakness + 1); h.might *= 0.9; h.rest = sim.year + 3;
  api.tally(sim, `flight:${cost}`);
  if (cost === 'companion') {
    const m = mates.sort((a, b) => b.bond - a.bond)[0];
    fallen(sim, h, m, api, 'holding the way open while the hero got clear');
    return { cost, text: `${fullName(sim.chars[m.ch])} stayed behind to hold the way and did not come out` };
  }
  if (cost === 'town') {
    const dead = Math.round(near.pop * 0.18); near.pop -= dead; S.killed += dead; near.unrest = Math.min(100, near.unrest + 20);
    return { cost, text: `the pursuit fell on ${near.name}, where ${dead.toLocaleString('en-US')} died` };
  }
  h.renown *= 0.5; h.support = Math.max(0, h.support - 0.08);
  const lost = h.allies.pop();
  return { cost, text: lost != null ? `${sim.realms[lost].name} withdrew its backing in shame` : 'the songs turned to mockery' };
}

// the road ends: companions go their ways
export function disband(sim, D, h) {
  for (const m of withHero(h)) part(sim, m, 'parted');
  for (const f of followers(D, h)) f.party = null;
  h.party = null;
}

export function year(sim, D, api) {
  D.pairs ||= {};
  for (const h of D.heroes) if (h.status === 'rising') { companyYear(sim, h, api); heartsYear(sim, h, api); }
  pairsYear(sim, D, api);
}
