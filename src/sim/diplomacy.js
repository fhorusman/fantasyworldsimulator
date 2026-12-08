// Opinions, grievances, trade, marriages, alliances and the older kinds of revenge.
import { clamp } from '../core/rng.js';
import { CELL, B, isForestBiome } from '../gen/constants.js';
import { RACES, GOVS, affinity } from './defs.js';
import { ADJ } from '../core/names.js';
import { relation, domainOf } from './religion.js';
import { soldiersOf, atWar, enemies } from './war.js';
import { titleFor, fullName } from './realms.js';
import { envoy, approach } from './logistics.js';
import { RESOURCES } from '../gen/features.js';
import { temperOf } from './rulers.js';
import { goodwill, envoyBent } from './ways.js';
import { earn, spend, transferGold } from './finance.js';

export function opinion(sim, a, b) {
  if (a.id === b.id) return 100;
  if (a.race === 'undead' || b.race === 'undead') return a.race === b.race ? 0 : -100;
  let v = affinity(a.race, b.race) + relation(sim, a.religion, b.religion);
  v += a.op[b.id] || 0;
  v += goodwill(sim, a, b);
  v -= a.grievances[b.id]?.value || 0;
  if (a.trade.has(b.id)) v += 11;
  if (a.ties.has(b.id)) v += 18;
  if (a.alliance != null && a.alliance === b.alliance) v += 30;
  if (a.overlord === b.id) v -= 4;
  if (a.race !== b.race) v -= temperOf(sim, a).scorn + RACES[a.race].supremacy * 8;
  const border = sim.adj.get(a.id)?.get(b.id) || 0;
  if (border) v -= Math.min(16, border / 7) * (0.3 + RACES[a.race].aggression);
  if (a.race === 'human' && b.race === 'human' && (a.gov === 'Republic') !== (b.gov === 'Republic')) v -= 7;
  return clamp(v, -100, 100);
}

export function addOpinion(sim, a, b, v) {
  a.op[b.id] = clamp((a.op[b.id] || 0) + v, -60, 60);
  b.op[a.id] = clamp((b.op[a.id] || 0) + v * 0.6, -60, 60);
}

// the grudge keeps the event of its current reason only: a new reason never inherits an old quarrel's record
export function grievance(sim, a, b, value, reason, event = null) {
  let g = a.grievances[b.id];
  if (!g) g = a.grievances[b.id] = { value: 0, reason, event: null, year: sim.year };
  if (value >= g.value * 0.5 && reason !== g.reason) { g.reason = reason; g.event = event; g.year = sim.year; }
  else if (reason === g.reason && event != null) { g.event = event; g.year = sim.year; }
  g.value = Math.min(75, g.value + value);
  return g;
}

export function leaveAlliance(sim, realm, why, causes = []) {
  if (realm.alliance == null) return null;
  const al = sim.alliances[realm.alliance];
  realm.alliance = null;
  al.members = al.members.filter((m) => m !== realm.id);
  let id = null;
  if (why) id = sim.log({ cat: 'diplomacy', sub: 'broken', title: `${realm.name} breaks with the ${al.name}`, text: `${realm.name} withdrew from the ${al.name}: ${why}.`, realms: [realm.id, ...al.members], causes: [al.event, ...causes], importance: 3, fields: [['Alliance', al.name], ['Departing', realm.name], ['Reason', why]] });
  if (al.members.length < 2) {
    for (const m of al.members) sim.realms[m].alliance = null;
    if (al.active && why) sim.log({ cat: 'diplomacy', sub: 'broken', title: `The ${al.name} is dissolved`, text: `With too few members remaining, the ${al.name} came to an end after ${sim.year - al.founded} years.`, realms: al.members.slice(), causes: [id], importance: 2, fields: [['Alliance', al.name], ['Lasted', `${sim.year - al.founded} years`]] });
    al.members = []; al.active = false; al.ended = sim.year;
  }
  return id;
}

export function formAlliance(sim, members, reason, causes = []) {
  const { rng } = sim;
  const first = sim.realms[members[0]];
  const al = { id: sim.alliances.length, name: '', members: [...members], founded: sim.year, active: true, event: null };
  al.name = rng.pick([`${sim.placeName(sim.settlements[first.capital].cell).replace(/^The /, '')} Pact`, `League of the ${rng.pick(['Silver Oath', 'Shared Hearth', 'Seven Banners', 'Open Hand', 'Iron Vow', 'Dawn', 'Far Shore', 'Old Roads', 'Twin Crowns', 'Unbroken Chain', 'Common Shield', 'Evening Star', 'Free Harbours', 'Long Peace', 'Three Rivers', 'Sworn Table', 'Northern Watch', 'Golden Road'])}`, `${sim.namer.place(first.race)} Accord`, `${rng.pick(ADJ)} ${rng.pick(['Compact', 'Covenant', 'Entente', 'Concord'])}`]);
  sim.alliances.push(al);
  for (const m of members) { sim.realms[m].alliance = al.id; sim.realms[m].allianceSince = sim.year; }
  al.event = sim.log({ cat: 'diplomacy', sub: 'alliance', title: `The ${al.name} is sworn`, text: `${members.map((m) => sim.realms[m].name).join(' and ')} bound themselves in the ${al.name} ${reason}.`, realms: [...members], causes, importance: 3, fields: [['Alliance', al.name], ['Members', members.map((m) => sim.realms[m].name).join(', ')], ['Purpose', reason]] });
  return al;
}

export function initDiplomacy(sim) {
  const { rng } = sim;
  for (const a of sim.aliveRealms()) {
    const neigh = sim.adj.get(a.id);
    if (!neigh) continue;
    for (const id of neigh.keys()) {
      const b = sim.realms[id];
      if (b.id > a.id && opinion(sim, a, b) > 8 && envoy(sim, a, b) && rng.chance(0.4)) { a.trade.add(b.id); b.trade.add(a.id); }
    }
  }
}

// who a court actually deals with: neighbours, and others whose lands an embassy can reach in a season
export function contacts(sim, a) {
  const near = new Set(sim.adj.get(a.id)?.keys() || []);
  const home = sim.settlements[a.capital];
  const out = [];
  for (const b of sim.aliveRealms()) {
    if (b === a || !home) continue;
    const seat = sim.settlements[b.capital];
    const km = seat ? Math.hypot(home.x - seat.x, home.y - seat.y) : 1e9;
    if (!near.has(b.id) && km > Math.min(1800, Math.max(700, RACES[a.race].reach * 1.5 * CELL))) continue;
    const e = envoy(sim, a, b);
    if (e && e.days <= 90) out.push(b);
  }
  return out;
}

// could each of two courts march or sail to the other's aid?
const canAid = (sim, a, b) => { const e = envoy(sim, a, b); return !!e && e.days <= 45 && approach(sim, a, b).ok && approach(sim, b, a).ok; };

export function diplomacy(sim) {
  const { rng } = sim;
  const alive = sim.aliveRealms();
  for (const a of alive) {
    for (const k in a.grievances) { const g = a.grievances[k]; g.value *= 0.94; if (g.value < 1) delete a.grievances[k]; }
    for (const k in a.op) a.op[k] *= 0.95;
    for (const k of a.trade) {
      const o = sim.realms[k];
      if (!o.alive || atWar(sim, a, o)) { a.trade.delete(k); continue; }
      if ((sim.year + a.id) % 5 === 0) { const e = envoy(sim, a, o); if (!e || e.days > 100) { a.trade.delete(k); o.trade.delete(a.id); } } // the road is lost
    }
  }
  for (const a of rng.shuffle(alive.slice())) {
    if (a.race === 'undead' || !a.alive) continue;
    const def = RACES[a.race];
    const t = temperOf(sim, a);
    if (!rng.chance((0.06 + def.diplomacy * 0.17) * t.envoy * envoyBent(sim, a))) continue;
    const others = contacts(sim, a).filter((b) => b.race !== 'undead' && !atWar(sim, a, b));
    if (!others.length) continue;
    const b = rng.weighted(others, (o) => 1 / (1 + envoy(sim, a, o).days / 20));
    const way = envoy(sim, a, b), days = way.days;
    const far = ['Distance', way.text];
    const op = opinion(sim, a, b), opb = opinion(sim, b, a);
    const ra = sim.ruler(a), rb = sim.ruler(b);
    const options = [];
    const foreign = a.race !== b.race && t.scorn >= 10 ? 0.2 : 1; // little dealing with those one despises
    if (op > 2 && opb > 2 && days <= 90 && !a.trade.has(b.id)) options.push(['trade', 3.2 * t.trade * foreign]);
    if (op > -6 && opb > -6 && days <= 60 && !a.ties.has(b.id) && GOVS[a.gov].hereditary && GOVS[b.gov].hereditary && a.race === b.race) options.push(['marriage', 3 * t.marry]);
    if (op > 12 && opb > 12 && (a.alliance == null || b.alliance == null) && a.alliance !== b.alliance && canAid(sim, a, b)) options.push(['alliance', 1.3 * t.ally * foreign]);
    if (op > -22 && op < 15 && rng.chance(Math.min(1, t.gift))) options.push(['gift', 0.25 * def.diplomacy * t.gift]);
    if (op < 2 && soldiersOf(sim, a) > soldiersOf(sim, b) * 1.9 && (def.aggression > 0.3 || (t.demand > 1.5 && def.aggression > 0.1)) && (() => { const f = approach(sim, a, b); return f.ok && f.days < 45; })()) options.push(['tribute', 1.6 * def.aggression * t.demand]);
    if (op < -20 && rng.chance(Math.min(0.9, 0.25 * t.insult))) options.push(['insult', 0.4 * t.insult]);
    if (a.overlord == null && b.overlord == null && op > -4 && opb > -4 && soldiersOf(sim, b) > soldiersOf(sim, a) * 3.2 && a.places <= 3 && !sim.realms.some((r) => r.alive && r.overlord === a.id) && approach(sim, b, a).ok) options.push(['vassal', 0.5]);
    if (a.religion !== b.religion && sim.religions[a.religion].zeal > 0.6 && op > -15 && days <= 70) options.push(['mission', 0.22 * t.mission]);
    if (!options.length) continue;
    const act = rng.weighted(options, (o) => o[1])[0];
    if (act === 'trade') {
      a.trade.add(b.id); b.trade.add(a.id); addOpinion(sim, a, b, 6);
      const goods = tradeGoods(sim, a);
      sim.log({ cat: 'diplomacy', sub: 'trade', title: `Trade pact: ${a.name} and ${b.name}`, text: `Caravans and ships now pass freely between ${a.name} and ${b.name}, carrying ${goods}.`, realms: [a.id, b.id], importance: 1, fields: [['Between', `${a.name} and ${b.name}`], ['Goods', goods], far], route: way.path });
    } else if (act === 'marriage') {
      const bride = eligible(sim, a, true), groom = eligible(sim, b, false);
      if (!bride || !groom) continue;
      bride.married = true; groom.married = true;
      a.ties.add(b.id); b.ties.add(a.id); addOpinion(sim, a, b, 12);
      const who = (c) => `${c.female ? 'Princess' : 'Prince'} ${fullName(c)}`;
      const id = sim.log({ cat: 'diplomacy', sub: 'marriage', title: `A royal wedding joins ${a.name} and ${b.name}`, text: `${who(bride)} of ${a.name} wed ${who(groom)} of ${b.name} amid a week of feasting.`, realms: [a.id, b.id], importance: 2, fields: [[a.name, who(bride)], [b.name, who(groom)], ['Hosts', rb ? `${titleFor(b, rb)} ${fullName(rb)}` : b.name], far], route: way.path });
      sim.remember(a, 'marriage', id); sim.remember(b, 'marriage', id);
    } else if (act === 'alliance') {
      const threat = sharedThreat(sim, a, b);
      if (!threat && !rng.chance(0.25)) continue;
      const why = threat ? `against the ambitions of ${threat.name}` : 'for mutual defence';
      if (a.alliance == null && b.alliance == null) formAlliance(sim, [a.id, b.id], why, [threat ? sim.recall(threat, 'victory', 20)?.event : null]);
      else {
        const [host, joiner] = a.alliance != null ? [a, b] : [b, a];
        const al = sim.alliances[host.alliance];
        if (al.members.length >= 5 || al.members.some((m) => opinion(sim, joiner, sim.realms[m]) < -5 || !canAid(sim, joiner, sim.realms[m]))) continue;
        al.members.push(joiner.id); joiner.alliance = al.id; joiner.allianceSince = sim.year;
        sim.log({ cat: 'diplomacy', sub: 'alliance', title: `${joiner.name} joins the ${al.name}`, text: `${joiner.name} was welcomed into the ${al.name} ${why}.`, realms: [joiner.id, ...al.members], causes: [al.event], importance: 2, fields: [['Alliance', al.name], ['Members', al.members.map((m) => sim.realms[m].name).join(', ')]] });
      }
    } else if (act === 'gift') {
      if (a.treasury < 40) continue;
      transferGold(sim, a, b, 25, 'gifts', 'other'); addOpinion(sim, b, a, 10);
      const gift = rng.pick(['a pair of white hounds', 'chests of spice', 'a song composed for the occasion', 'fine horses', 'a relic returned after many years', 'a masterwork clock', 'pearls and amber']);
      sim.log({ cat: 'diplomacy', sub: 'gift', title: `Envoys of ${a.name} visit ${b.name}`, text: `An embassy from ${a.name} presented ${gift} to the court of ${b.name}.`, realms: [a.id, b.id], importance: 1, fields: [['Gift', gift], far], route: way.path });
    } else if (act === 'tribute') {
      if (b.treasury < 30) continue;
      const nerve = clamp(1 - temperOf(sim, b).yield, 0.55, 1.8); // the timid give way sooner
      const submits = soldiersOf(sim, a) > soldiersOf(sim, b) * (rb && rb.martial > 0.6 ? 3.6 : 2.4) * nerve;
      if (submits) {
        const sum = Math.round(b.treasury * 0.4);
        transferGold(sim, b, a, sum, 'tribute'); grievance(sim, b, a, 14, 'tribute');
        const id = sim.log({ cat: 'diplomacy', sub: 'tribute', title: `${b.name} pays tribute to ${a.name}`, text: `Under threat of arms, ${b.name} sent ${sum} crowns of tribute to ${a.name}.`, realms: [a.id, b.id], importance: 2, fields: [['Demanded by', a.name], ['Paid', `${sum} crowns`], ['Answer', 'Accepted'], far], route: way.path });
        b.grievances[a.id].event = id;
      } else {
        const id = sim.log({ cat: 'diplomacy', sub: 'tribute', title: `${b.name} refuses the demands of ${a.name}`, text: `${a.name} demanded tribute. ${rb ? `${titleFor(b, rb)} ${fullName(rb)}` : b.name} sent the envoys home with empty hands.`, realms: [a.id, b.id], importance: 2, fields: [['Demanded by', a.name], ['Answer', 'Refused'], far], route: way.path });
        const g = grievance(sim, a, b, 22, 'tribute'); g.event = id;
      }
    } else if (act === 'insult') {
      const id = sim.log({ cat: 'diplomacy', sub: 'insult', title: `Envoys humiliated: ${b.name} insults ${a.name}`, text: `At a feast in ${b.name}, the ambassadors of ${a.name} were mocked and sent home shaven.`, realms: [a.id, b.id], importance: 1, fields: [['Offended', a.name], ['Offender', b.name], far], route: way.path });
      const g = grievance(sim, a, b, 12, 'insult'); g.event = id;
    } else if (act === 'vassal') {
      a.overlord = b.id; addOpinion(sim, a, b, 12);
      leaveAlliance(sim, a, null);
      const id = sim.log({ cat: 'diplomacy', sub: 'vassal', title: `${a.name} swears fealty to ${b.name}`, text: `Too small to stand alone, ${a.name} accepted the protection of ${b.name} in exchange for yearly tribute.`, realms: [a.id, b.id], importance: 2, fields: [['Vassal', a.name], ['Overlord', b.name], far], route: way.path });
      sim.remember(a, 'vassal', id);
    } else if (act === 'mission') {
      const places = sim.placesOf(b).filter((s) => s.religion !== a.religion);
      if (!places.length) continue;
      const s = rng.pick(places);
      const rel = sim.religions[a.religion];
      if (rng.chance(0.55 * sim.religions[b.religion].tolerance + 0.1)) {
        s.religion = a.religion;
        sim.log({ cat: 'religion', sub: 'mission', title: `${s.name} embraces the ${rel.name}`, text: `Missionaries from ${a.name} preached in ${s.name} until its shrines were rededicated.`, settlements: [s.id], realms: [a.id, b.id], importance: 1, fields: [['Faith', rel.name], ['Sent by', a.name]] });
      } else {
        const id = sim.log({ cat: 'religion', sub: 'martyr', title: `Missionaries martyred at ${s.name}`, text: `The people of ${s.name} drove out the preachers of the ${rel.name}, killing several.`, settlements: [s.id], realms: [a.id, b.id], importance: 2, fields: [['Faith', rel.name], ['Offender', b.name]] });
        const g = grievance(sim, a, b, 16, 'faith'); g.event = id;
      }
    }
  }
  alliancesDrift(sim);
  allianceForThreats(sim);
  vassalTribute(sim);
  if (sim.year % 5 === 0) naturalFriction(sim);
  wardsAndCurses(sim);
  gnomeCaravans(sim);
}

function eligible(sim, realm, female) {
  const r = sim.ruler(realm);
  if (!r) return null;
  const def = RACES[realm.race];
  let c = r.children.map((id) => sim.chars[id]).find((k) => k.alive && !k.married && k.female === female && sim.age(k) >= def.adult);
  if (!c && !r.married && r.female === female && sim.age(r) < def.life[0] * 0.6) c = r;
  return c || null;
}

function tradeGoods(sim, a) {
  const kinds = new Set();
  for (const res of sim.feat.resources) if (sim.owner[res.cell] === a.id && res.amount > 0) kinds.add(RESOURCES[res.kind].name.toLowerCase());
  const base = { merfolk: 'pearls', dwarf: 'wrought iron', elf: 'bows and healing draughts', gnome: 'clockwork', birdman: 'news and featherwork', orc: 'hides', fae: 'dreamsilk', lizardfolk: 'dyes', beastman: 'furs', human: 'grain' }[a.race];
  const list = [...kinds].sort();
  return list.length ? [base, ...sim.rng.sample(list, 2)].join(', ') : base;
}

function sharedThreat(sim, a, b) {
  return sim.aliveRealms().find((c) => c !== a && c !== b && opinion(sim, a, c) < -12 && opinion(sim, b, c) < -12 && soldiersOf(sim, c) > soldiersOf(sim, a) * 0.9 && (sim.adj.get(a.id)?.has(c.id) || sim.adj.get(b.id)?.has(c.id)));
}

function allianceForThreats(sim) {
  const { rng } = sim;
  for (const a of rng.shuffle(sim.aliveRealms().slice())) {
    if (a.alliance != null || a.race === 'undead' || !rng.chance(0.03)) continue;
    const str = soldiersOf(sim, a);
    const threat = [...(sim.adj.get(a.id)?.keys() || [])].map((i) => sim.realms[i]).find((c) => c.alive && opinion(sim, a, c) < -15 && soldiersOf(sim, c) > str * 1.25);
    if (!threat) continue;
    const friend = contacts(sim, a).find((b) => b !== threat && b.alliance == null && b.race !== 'undead' && opinion(sim, a, b) > -2 && opinion(sim, b, a) > -2 && opinion(sim, b, threat) < -6 && !atWar(sim, a, b) && canAid(sim, a, b));
    if (friend) formAlliance(sim, [a.id, friend.id], `against the ambitions of ${threat.name}`, [a.grievances[threat.id]?.event]);
  }
}

function alliancesDrift(sim) {
  const { rng } = sim;
  for (const al of sim.alliances) {
    if (!al.active || al.holy) continue;
    for (const id of al.members.slice()) {
      if (!al.members.includes(id)) continue;
      const a = sim.realms[id];
      const cut = (sim.year + id) % 5 === 0 && al.members.filter((m) => m !== id).every((m) => !canAid(sim, a, sim.realms[m]));
      if (cut) { leaveAlliance(sim, a, 'it can no longer send help to its allies, nor receive it'); continue; }
      const sour = al.members.filter((m) => m !== id).map((m) => sim.realms[m]).find((b) => opinion(sim, a, b) < -4);
      if (sour && rng.chance(0.3)) leaveAlliance(sim, a, `relations with ${sour.name} had soured beyond repair`, [a.grievances[sour.id]?.event]);
      else if (sim.year - al.founded > 25 && sim.year - (a.allianceSince ?? al.founded) > 25 && rng.chance(0.012)) leaveAlliance(sim, a, 'a new generation saw no reason to die for old promises');
    }
  }
}

function vassalTribute(sim) {
  for (const a of sim.aliveRealms()) {
    if (a.overlord == null) continue;
    const lord = sim.realms[a.overlord];
    if (!lord.alive) { a.overlord = null; continue; }
    transferGold(sim, a, lord, Math.max(0, a.treasury) * 0.08, 'tribute');
  }
}

// elves and fae resent those who dig up the hills beside them
function naturalFriction(sim) {
  const { rng } = sim;
  for (const res of sim.feat.resources) {
    if (res.worked == null || res.amount <= 0 || !RESOURCES[res.kind].mineral) continue;
    const owner = sim.owner[res.cell];
    if (owner < 0 || owner !== res.worked) continue;
    const victim = sim.nearestSettlement(res.x, res.y, (s) => (s.race === 'elf' || s.race === 'fae') && s.realm !== owner, 130);
    if (!victim) continue;
    const a = sim.realms[victim.realm], b = sim.realms[owner];
    const g = grievance(sim, a, b, 7, 'mining');
    if (g.value > 16 && (g.event == null || sim.year - g.year > 30) && rng.chance(0.5)) {
      g.event = sim.log({ cat: 'diplomacy', sub: 'protest', title: `Mines of ${b.name} anger ${a.name}`, text: `The delving at the ${res.vein || RESOURCES[res.kind].name} has fouled streams near ${victim.name}. ${a.name} has sent a warning that will not be repeated.`, x: res.x, y: res.y, settlements: [victim.id], realms: [a.id, b.id], importance: 2, fields: [['Complaint', 'Over-mining'], ['Mine', res.vein || RESOURCES[res.kind].name]] });
      g.year = sim.year;
    }
  }
}

function wardsAndCurses(sim) {
  const { rng } = sim;
  for (const a of sim.aliveRealms()) {
    if (a.race !== 'fae' && a.race !== 'elf') continue;
    for (const k in a.grievances) {
      const g = a.grievances[k], b = sim.realms[k];
      if (!b.alive || b.race === 'undead' || g.value < 22) continue;
      if (a.race === 'fae' && !sim.recall(a, 'curse', 28) && rng.chance(0.16)) {
        const kind = rng.pick([['the Withering', 'crops blacken in the furrow'], ['the Waking Sleep', 'whole villages cannot wake'], ['the Hollow Luck', 'every cart breaks and every well sours'], ['the Changeling Moon', 'cradles are found filled with leaves']]);
        const target = sim.capital(b);
        const id = sim.log({ cat: 'legend', sub: 'curse', title: `${a.name} lays ${kind[0]} upon ${b.name}`, text: `Disturbed once too often, the fae answered without an army. Across ${b.name}, ${kind[1]}.`, settlements: target ? [target.id] : [], realms: [a.id, b.id], causes: [g.event], importance: 3, fields: [['Curse', kind[0]], ['Cause', reasonText(g.reason)], ['Lasts', 'Six years']] });
        b.curse = { until: sim.year + 6, event: id };
        const r = sim.ruler(b);
        if (r && rng.chance(0.25)) r.deathAge = Math.min(r.deathAge, sim.age(r) + rng.int(1, 4));
        sim.remember(a, 'curse', id);
        g.value *= 0.6;
      }
      if (a.race === 'elf' && g.reason === 'forest' && !sim.recall(a, 'ward', 30) && rng.chance(0.2)) {
        const id = sim.log({ cat: 'legend', sub: 'ward', title: `${a.name} wakes the forest wards`, text: `Singers of ${a.name} walked the borders for forty nights. Axes now turn in the hand and paths lead intruders astray.`, realms: [a.id, b.id], causes: [g.event], importance: 2, fields: [['Cause', reasonText(g.reason)], ['Effect', 'Defence of the forest greatly strengthened']] });
        a.wardUntil = sim.year + 30;
        sim.remember(a, 'ward', id);
      }
    }
  }
}

function gnomeCaravans(sim) {
  const { rng } = sim;
  for (const a of sim.aliveRealms()) {
    if ((a.race !== 'gnome' && a.race !== 'birdman') || !rng.chance(0.03) || a.trade.size < 1) continue;
    const partners = [...a.trade].sort((x, y) => x - y).map((i) => sim.realms[i]);
    for (const p of partners) { earn(sim, p, 'trade', 60); addOpinion(sim, p, a, 5); }
    earn(sim, a, 'trade', 40 * partners.length);
    const what = a.race === 'gnome' ? 'Grand Fair of Contraptions' : 'Great Sky Caravan';
    const cap = sim.capital(a);
    sim.log({ cat: 'diplomacy', sub: 'fair', title: `${what} of ${a.name}`, text: `${a.name} hosted traders from ${partners.map((p) => p.name).join(', ')}, and coin flowed in every direction.`, settlements: cap ? [cap.id] : [], realms: [a.id, ...partners.map((p) => p.id)], importance: 1, fields: [['Host', a.name], ['Partners', String(partners.length)]] });
  }
}

export const reasonText = (r) => ({
  forest: 'the burning and felling of forests', ways: 'the mistreatment of those who keep its ways', mining: 'over-mining on its borders', clash: 'blood spilled in border clashes', raid: 'raids on its people', insult: 'an insult that demands blood', hunting: 'settlers on sacred hunting grounds', land: 'settlers on its land', secession: 'the secession of its own lands', claim: 'rival claims to the same lands', tribute: 'a quarrel over tribute', faith: 'the blood of martyrs', conquest: 'the memory of conquered towns', brigands: 'bandits and pirates in its pay', provoked: 'a great beast it goaded or provoked into ravaging their lands', enslaved: 'its people carried off and sold as slaves', captive: 'a captive put to death for an unpaid ransom',
}[r] || 'old hatreds');

export { enemies, isForestBiome, B, domainOf };
