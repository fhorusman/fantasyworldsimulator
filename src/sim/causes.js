// Why realms go to war. Medieval writers held a war just when a lawful ruler fought to recover what
// was taken, to right an injury, or to defend; in practice dynastic claims were the commonest pretext.
// Every motive a ruler weighs carries a kind from CAUSES, so the variety can be measured and explained.
import { claimSet } from './holy.js';
import { feudBetween } from './ties.js';
import { cultRuling, FACES } from './cults.js';
import { shrineHeldBy } from './saints.js';
import { clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { RESOURCES } from '../gen/features.js';

// just: a cause the world accepts as lawful; the rest make neighbours wary of the attacker
export const CAUSES = {
  ambition: { label: 'Plain ambition', just: false, text: 'A ruler wants more land, gold or glory. No law stands behind it, so neighbouring courts think worse of the attacker.' },
  ruler: { label: 'The ruler’s nature', just: false, text: 'The war comes from the ruler’s own character: blood-lust, envy, pride, scorn or madness.' },
  hunger: { label: 'Hunger', just: false, text: 'Famine at home drives a realm to seize a neighbour’s fields and granaries.' },
  sea: { label: 'Fouled waters', just: true, text: 'The sea folk fight the harbours whose keels and nets foul their waters.' },
  vengeance: { label: 'Vengeance', just: true, text: 'Paying back raids, burned forests or conquered towns.' },
  honour: { label: 'Honour', just: true, text: 'An insult, a broken call to arms or expelled merchants that the court will not let pass.' },
  border: { label: 'Border dispute', just: true, text: 'Clashes, settlers or mines on land both realms call their own.' },
  oath: { label: 'Broken oath', just: true, text: 'Unpaid tribute or a vassal that threw off its lord.' },
  reclaim: { label: 'Lost lands', just: true, text: 'Taking back towns the realm held before an enemy captured them. Old losses count for less as the years pass.' },
  kin: { label: 'Kin under foreign rule', just: true, text: 'Freeing towns of the attacker’s own people, or of its faith, ruled by another realm.' },
  saint: { label: 'Saint’s shrine', just: true, text: 'A faith wants the shrine of its saint back from a realm that does not hold the faith. Pilgrims turned away and bones in strange hands harden the wish.' },
  cultwar: { label: 'Cult-ridden realm', just: true, text: 'A demon cult that has taken a neighbour’s throne and been laid bare. Rulers go to cast it down, and the faithful call it holy.' },
  feud: { label: 'Blood feud', just: true, text: 'A feud between two named families, one in each realm, has left the dead on both sides. The realm of the dead man holds a grievance and a ruler may take it up.' },
  shrine: { label: 'Holy place', just: true, text: 'A faith that holds a place holy wants it back from the realm that keeps it, whatever that realm believes. Pilgrims turned away and a shrine in strange hands harden the wish.' },
  faith: { label: 'Holy war', just: true, text: 'A zealous faith fights the followers of a rival god, or avenges its martyrs.' },
  succession: { label: 'Claim to a throne', just: true, text: 'A ruler presses a claim to a neighbour’s throne, won through a royal marriage or offered by an empty or disputed seat.' },
  ally: { label: 'Defence of an ally', just: true, text: 'A realm joins the fight against whoever has attacked its ally or vassal and is winning.' },
  threat: { label: 'Growing threat', just: true, text: 'A strike against a neighbour that is getting too strong and has been conquering others, before it is too late.' },
  usurper: { label: 'Unlawful realm', just: true, text: 'A realm founded by a captain, chief or pirate lord, whom neighbours and the old owner call a usurper and a brigand.' },
  riches: { label: 'Riches across the border', just: false, text: 'Mines of precious ore held by a neighbour close to the border.' },
  brigands: { label: 'Masked raiders', just: true, text: 'Revenge on a realm caught paying bandits or pirates to rob the attacker’s roads and ships.' },
  wrath: { label: 'Beast set loose', just: true, text: 'Revenge on a realm that goaded or provoked a great beast into ravaging the attacker’s lands, by a failed hunt or on purpose.' },
  link: { label: 'The town in the way', just: false, text: 'A realm whose lands lie scattered goes to war for the foreign town that stands between its core and the piece cut off from it.' },
  enclave: { label: 'Enclave', just: true, text: 'A foreign town ringed by one realm’s lands, which the ringing realm will not leave standing in its midst.' },
  dead: { label: 'Hunger of the dead', just: false, text: 'The risen dead march on the living. They need no other cause.' },
  ways: { label: 'Those who keep our ways', just: true, text: 'Freeing towns abroad that keep the attacker’s culture, above all where their ways have been forbidden.' },
  secession: { label: 'Secession', just: true, text: 'A realm will not let its own lands break away, or the breakaway fights for its claim.' },
};

const GRIEF = { ways: 'ways', brigands: 'brigands', provoked: 'wrath', enslaved: 'vengeance', captive: 'vengeance', raid: 'vengeance', forest: 'vengeance', conquest: 'reclaim', insult: 'honour', clash: 'border', land: 'border', hunting: 'border', claim: 'border', mining: 'border', tribute: 'oath', secession: 'secession', faith: 'faith' };
export const griefKind = (reason) => GRIEF[reason] || 'vengeance';

const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const near = (list, p, km) => list.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < km);

// valuable veins by owner, worked out once a year
function veins(sim) {
  if (sim._veins?.year === sim.year) return sim._veins.by;
  const by = new Map();
  for (const r of sim.feat.resources) {
    if (r.amount <= 0 || !RESOURCES[r.kind].mineral || RESOURCES[r.kind].value < 5) continue;
    const o = sim.owner[r.cell];
    if (o < 0) continue;
    if (!by.has(o)) by.set(o, []);
    by.get(o).push(r);
  }
  sim._veins = { year: sim.year, by };
  return by;
}

// the lawful and less lawful reasons A might give for attacking D
export function warCauses(sim, A, D, { rs, places = (r) => sim.placesOf(r), active = sim.wars.filter((w) => w.active) }) {
  const out = [];
  const add = (w, kind, cb, event = null, more = {}) => out.push({ w, kind, type: 'conquest', cb, event, ...more });
  const placesD = places(D), placesA = places(A);

  // towns taken from A within living memory
  const lost = placesD.filter((s) => s.lost?.realm === A.id && sim.year - s.lost.year < 150);
  if (lost.length) {
    const fresh = Math.max(...lost.map((s) => 1 - (sim.year - s.lost.year) / 150));
    add(clamp(0.22 + lost.length * 0.12, 0.25, 0.8) * (0.4 + fresh * 0.6), 'reclaim', `to win back ${listOf(lost.slice(0, 3).map((s) => s.name))}, taken from it in year ${lost[0].lost.year}`, lost[0].lost.event ?? null);
  }
  // its own people, or its own faithful, ruled by strangers
  if (A.race !== D.race && A.race !== 'merfolk') {
    const kin = placesD.filter((s) => s.race === A.race && s.type === 'town' && near(placesA, s, 320));
    if (kin.length) add(0.2 + Math.min(0.4, kin.length * 0.1), 'kin', `to free the ${RACES[A.race].name.toLowerCase()} of ${listOf(kin.slice(0, 3).map((s) => s.name))}`, null);
  }
  if (A.religion !== D.religion && sim.religions[A.religion].zeal > 0.45) {
    const flock = placesD.filter((s) => s.religion === A.religion && s.unrest > 30 && near(placesA, s, 320));
    if (flock.length) add(0.18 + Math.min(0.35, flock.length * 0.09), 'kin', `to protect the faithful of the ${sim.religions[A.religion].name} in ${listOf(flock.slice(0, 2).map((s) => s.name))}`, sim.recall(D, 'persecution', 30)?.event ?? null);
  }
  // a place holy to its own god, in the hands of strangers
  if (sim.holy && sim.religions[A.religion].zeal > 0.3) {
    for (const site of sim.holy.sites) {
      if (site.holder !== D.id || !claimSet(sim, site).has(A.religion) || D.religion === A.religion || !site.town || !near(placesA, sim.settlements[site.town], 400)) continue;
      add(0.2 + Math.min(0.3, sim.religions[A.religion].zeal * 0.35), 'shrine', `to win ${site.name}, holy to ${sim.gods[site.god].name}, from ${D.name}`, site.lastEvent ?? null, { aim: site.town });
      break;
    }
  }
  // a saint's shrine in the hands of a realm of another faith (stage 32)
  const sh = shrineHeldBy(sim, D, A);
  if (sh) add(0.2 + Math.min(0.3, sh.c.fame / 300), 'saint', `to win back the shrine of ${sim.folk.people[sh.c.person].name} at ${sh.t.name}, held by ${D.name}`, sh.c.lastEvent ?? null, { aim: sh.t.id });
  // a realm openly held by a demon cult (stage 31)
  const cult = cultRuling(sim, D);
  if (cult) add(0.45 + Math.min(0.3, (sim.year - cult.rule.open) * 0.02), 'cultwar', `to cast down the ${FACES[cult.sin].face} that holds ${D.name}`, cult.history.at(-1) ?? null);
  // a blood feud between named families of the two realms (stage 30)
  const feud = feudBetween(sim, A, D);
  if (feud) add(0.5 + Math.min(0.4, feud.tie.killings * 0.1), 'feud', `over the blood feud between the house of ${feud.a.house} and the house of ${feud.b.house}, ${feud.tie.killings} dead`, feud.tie.history.at(-1) ?? null);
  // an empty or disputed throne invites claims; a royal marriage makes one
  const seat = sim.recall(D, 'succession', 4);
  if (seat && D.race === A.race) {
    const e = sim.events[seat.event];
    const shaky = e && (e.sub === 'crisis' || e.sub === 'regency' || /takes|claimant/.test(e.title)) && D.legitimacy < 60;
    if (A.ties.has(D.id) && shaky) add(0.75, 'succession', `the claim of ${sim.rulerTitle(A)} to the throne of ${D.name}, by right of marriage`, seat.event, { type: 'succession' });
    else if (shaky) add(0.32, 'succession', `to put its own candidate on the disputed throne of ${D.name}`, seat.event);
  }
  // an ally or vassal under attack, and losing
  for (const w of active) {
    if (w.type === 'crusade') continue;
    const dSide = w.att.includes(D.id) ? w.att : w.def.includes(D.id) ? w.def : null;
    if (!dSide) continue;
    const other = dSide === w.att ? w.def : w.att;
    const friend = other.map((i) => sim.realms[i]).find((o) => o.alive && ((A.alliance != null && o.alliance === A.alliance) || o.overlord === A.id || A.ties.has(o.id)));
    if (!friend) continue;
    const losing = (dSide === w.att ? w.score : -w.score) > 5;
    add(losing ? 0.7 : 0.35, 'ally', `to stand by ${friend.name} against ${D.name}`, w.event);
    break;
  }
  // a neighbour that keeps swallowing others
  const won = sim.recall(D, 'victory', 30);
  if (won && rs < 1.2 && rs > 0.4 && D.places >= 5 && D.places > placesA.length * 1.3) add(0.42, 'threat', `to check the growing might of ${D.name} before it is too late`, won.event);
  // a realm founded by a captain, chief or pirate lord is called a usurper (stage 11)
  if (D.usurper && sim.year - D.usurper < 40) {
    const owner = D.parent === A.id, neighbour = sim.adj.get(A.id)?.has(D.id);
    if (owner || neighbour) add(owner ? 0.5 : 0.18, 'usurper', owner ? `to crush ${D.name}, raised out of its own lands by a brigand captain` : `against ${D.name}, a realm founded by ${D.foundedBy === 'pirate' ? 'pirates' : D.foundedBy === 'company' ? 'sell-swords' : 'bandits'}`, null);
  }
  // a foreign town in the way of a scattered realm, or ringed by its lands (stage 16)
  for (const m of sim.union?.motives.get(A.id) || []) if (m.D === D.id) add(m.w, m.kind, m.cb, null, { aim: m.place });
  // precious veins just across the border
  const ore = (veins(sim).get(D.id) || []).filter((r) => near(placesA, r, 140));
  if (ore.length && RACES[A.race].aggression > 0.2) {
    const best = ore.sort((a, b) => RESOURCES[b.kind].value - RESOURCES[a.kind].value)[0];
    add(0.22 + RESOURCES[best.kind].value * 0.025, 'riches', `the ${best.vein || RESOURCES[best.kind].name.toLowerCase()} beyond the border`, null);
  }
  return out;
}
