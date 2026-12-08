// Heroes' summits, where every walking hero meets, and the shared assault on the throne.
// All numbers are tuning choices. Draws from the sovereign's random stream (`sim.demonRng`).
import { pace } from './body.js';
import { clamp } from '../core/rng.js';
import { fullName } from './realms.js';
import * as company from './company.js';

export const SUMMIT_GAP = 7;    // least years between summits
const OATH_YEARS = 10;          // how long a sworn alliance holds
export const OUTCOMES = { alliance: 'Sworn alliance', pact: 'Pact of the roads', rift: 'The company divides', blood: 'Blood at the table' };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const here = (h) => h.road[h.road.length - 1];

// how far a hero can still go this year: about 25 km a day over a long season; legs at sea count for less
export const YEAR_KM = 3000;
export const travelLeft = (sim, h) => YEAR_KM * pace(sim.chars[h.ch]) - (h.kmYear === sim.year ? h.km || 0 : 0);
export function spendTravel(sim, h, km) {
  if (h.kmYear !== sim.year) { h.kmYear = sim.year; h.km = 0; }
  h.km += km;
}

export const swornTo = (sim, D, a, b) => (D.oath && D.oath.until >= sim.year && D.oath.ids.includes(a.id) && D.oath.ids.includes(b.id));

// who else comes to the throne when `h` dares it
export function answerers(sim, D, h) {
  const rng = sim.demonRng;
  return D.heroes.filter((o) => {
    if (o === h || o.status !== 'rising') return false;
    if (o.party === h.id) return true;
    if (sim.year < o.rest) return false;
    const sworn = swornTo(sim, D, h, o);
    if (dist(here(h), here(o)) > travelLeft(sim, o)) return false; // too far to come this year, sworn or not
    const state = company.pairOf(D, h, o)?.state || 'stranger';
    const base = sworn ? 0.95 : { party: 0.95, friend: 0.85, rival: 0.45, stranger: 0.45, enemy: 0.08 }[state];
    return rng.chance(clamp(base + (['honour', 'junkie', 'idealist'].includes(o.nature) ? 0.1 : 0) - (['cautious', 'reluctant'].includes(o.nature) ? 0.1 : 0), 0, 1));
  });
}

// the strength the others add to the one who leads the assault
export const jointBonus = (D, h, helpers) => Math.min(0.5, helpers.reduce((n, o) => n + (['enemy', 'rival'].includes(company.pairOf(D, h, o)?.state) ? 0.1 : 0.16) * Math.min(1.2, o.might / Math.max(1, h.might)), 0));

// every walking hero comes to one table; what is said there sets how they stand with each other
export function summit(sim, D, S, api, move) {
  const rng = sim.demonRng;
  const all = D.heroes.filter((h) => h.status === 'rising');
  if (all.length < 2 || sim.year - (D.lastSummit ?? -99) < SUMMIT_GAP || !rng.chance(0.4)) return;
  const mid = { x: all.reduce((n, h) => n + here(h).x, 0) / all.length, y: all.reduce((n, h) => n + here(h).y, 0) / all.length };
  const site = sim.aliveRealms().filter((r) => !r.dominion && r.race !== 'undead' && r.race !== 'merfolk').flatMap((r) => sim.placesOf(r)).sort((a, b) => dist(a, mid) - dist(b, mid))[0];
  if (!site) return;
  D.lastSummit = sim.year;
  for (const h of all) { h.party = null; move(sim, h, site); h.summits = (h.summits || 0) + 1; }
  const pairs = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], p = company.pairFor(sim, D, a, b);
    p.met = true;
    // old feeling, natures and beliefs, the shared danger, and how the talk happens to go
    p.regard = clamp(p.regard + company.accord(a, b) * 8 + rng.gauss() * 20 + 6 + Math.min(10, S.dominions.length * 2), -100, 100);
    pairs.push({ a, b, p });
  }
  const mean = pairs.reduce((n, x) => n + x.p.regard, 0) / pairs.length;
  const worst = pairs.reduce((m, x) => (x.p.regard < m.p.regard ? x : m));
  const kind = worst.p.regard <= -35 && rng.chance(0.6) ? 'blood' : mean >= 14 ? 'alliance' : mean >= -6 ? 'pact' : 'rift';
  const lead = [...all].sort((a, b) => (b.renown + b.might / 500) - (a.renown + a.might / 500))[0];
  const name = (h) => fullName(sim.chars[h.ch]);
  let next;
  D.oath = null;
  const stand = (x) => { x.p.state = x.p.regard <= -40 ? 'enemy' : x.p.regard <= -12 ? 'rival' : x.p.regard >= 22 ? 'friend' : 'stranger'; x.p.since = sim.year; };
  pairs.forEach(stand);
  const join = (f, l) => { const p = company.pairOf(D, f, l); f.party = l.id; p.state = 'party'; p.since = sim.year; };
  const share = (list) => { const w = Math.max(...list.map((h) => h.weakness)); for (const h of list) h.weakness = w; };
  if (kind === 'alliance') {
    const sworn = all.filter((h) => h === lead || company.pairOf(D, h, lead).regard > -12);
    D.oath = { year: sim.year, until: sim.year + OATH_YEARS, ids: sworn.map((h) => h.id), leader: lead.id };
    for (const h of sworn) if (h !== lead && company.pairOf(D, h, lead).regard >= 10 && company.followers(D, lead).length < 3) join(h, lead);
    share(sworn);
    for (const h of sworn) h.support = Math.min(0.5, h.support + 0.06);
    next = `${sworn.length} heroes swore to answer one another’s call to the throne, and ${name(lead)} was named first among them.`;
  } else if (kind === 'pact') {
    share(all);
    for (const h of all) h.might += S.power * 0.04;
    D.oath = { year: sim.year, until: sim.year + 5, ids: all.map((h) => h.id), leader: lead.id };
    next = 'They would not walk one road, but divided the work between them, traded what they knew of the enemy, and promised to come if called.';
  } else if (kind === 'rift') {
    const friends = pairs.filter((x) => x.p.state === 'friend').sort((x, y) => y.p.regard - x.p.regard)[0];
    if (friends) { const [l, f] = friends.a.renown >= friends.b.renown ? [friends.a, friends.b] : [friends.b, friends.a]; join(f, l); }
    for (const h of all) h.might += S.power * 0.025;
    next = friends ? `The table split. ${name(friends.a)} and ${name(friends.b)} left together; the others went off to outdo them.` : 'The table split, and each left meaning to reach the throne before the others.';
  } else {
    const [w, l] = rng.chance(clamp(worst.a.might / (worst.a.might + worst.b.might), 0.15, 0.85)) ? [worst.a, worst.b] : [worst.b, worst.a];
    worst.p.state = 'enemy'; worst.p.regard = Math.min(worst.p.regard, -60);
    l.might *= 0.85; w.doubts++; S.fame += 3;
    const dies = rng.chance(0.15);
    next = `Words turned to steel. ${name(w)} cut down ${name(l)}${dies ? ', who did not rise again' : ', who was carried out bleeding'}.`;
    if (dies) { l.slain = name(w); api.tally(sim, 'summitDeaths'); }
  }
  const stateName = (p) => company.STATES[p.state];
  const id = sim.log({
    cat: 'demon', sub: 'summit', title: `The summit of heroes at ${site.name}`, x: site.x, y: site.y, settlements: [site.id], realms: [site.realm], importance: 5, causes: [S.events[S.events.length - 1]],
    text: `Every hero then walking came to ${site.name} to settle how ${S.name} should be faced: ${all.map(name).join(', ')}. ${next}`,
    fields: [['Outcome', OUTCOMES[kind]], ['Heroes', String(all.length)], ...pairs.map((x) => [`${name(x.a)} and ${name(x.b)}`, stateName(x.p)])],
  });
  S.events.push(id);
  for (const h of all) { h.events.push(id); (sim.chars[h.ch].record ||= []).push(id); h.feats.push({ year: sim.year, text: `In year ${sim.year}, ${name(h)} sat at the summit of heroes at ${site.name}.`, event: id, settlement: site.id }); here(h).feats.push(h.feats.length - 1); }
  (D.summits ||= []).push({ year: sim.year, event: id, kind, heroes: all.map((h) => h.id), sovereign: S.id });
  api.tally(sim, 'summits'); api.tally(sim, `summit:${kind}`);
  return all;
}
