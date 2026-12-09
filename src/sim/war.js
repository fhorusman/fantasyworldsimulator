// Wars: declarations, raids, battles on land, sea and air, sieges and treaties.
import { commandOf, following, afterBattle, inCaptivity, danger } from './body.js';
import { lift } from './song.js';
import { clamp } from '../core/rng.js';
import { B, isForestBiome } from '../gen/constants.js';
import { campaign, approach, travel, routeText, fleetPower, loseShips, hasNavy, portsOf, BERTHS } from './logistics.js';
import { shortName } from './realmnames.js';
import { ADJ } from '../core/names.js';
import { RACES, tierName, brawn, stealth, hardiness } from './defs.js';
import { hands, bury } from './demography.js';
import { grace, level, seize, nearMana, TECH, FAITH, MAGIC } from './crafts.js';
import { summon, assassinate, battleRisk, mageName, noted } from './mages.js';
import { opinion, addOpinion, grievance, leaveAlliance, reasonText, contacts } from './diplomacy.js';
import { titleFor, fullName, kill, succession, fallRealm, addGeneral, newCharacter, crown } from './realms.js';
import { transfer, destroy } from './settlements.js';
import { ignite } from './nature.js';
import { temperOf, motives as rulerMotives, warNotes, restraint } from './rulers.js';
import { warBent, motives as wayMotives } from './ways.js';
import { warCauses, griefKind, CAUSES } from './causes.js';
import { earn, spend, transferGold, plunder, enslave, capture, warPurse } from './finance.js';
import { musterPoint, available, draw, stationed, militia, cover, coverWord, settleDamp } from './frontiers.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function soldiersOf(sim, realm) {
  if (!realm.alive) return 0;
  let n = 0;
  const mob = RACES[realm.race].mob;
  for (const s of sim.placesIndex().get(realm.id) ?? []) n += s.type === 'fort' ? s.pop * 0.55 : hands(s) * mob; // the working age fills the ranks
  if (realm.race === 'undead') return Math.round(n + (realm.risen || 0));
  n *= (0.72 + realm.stability / 320) * (1 - Math.min(0.75, realm.losses)) * (realm.levy ?? 1); // the levy: how many the treasury keeps under arms
  n += realm.hired || 0; // hired companies (stage 11) fight beside the levy
  if (realm.horde) n *= 1.4;
  return Math.max(0, Math.round(n));
}

export const activeWarsOf = (sim, r) => sim.wars.filter((w) => w.active && (w.att.includes(r.id) || w.def.includes(r.id)));
export const atWar = (sim, a, b) => sim.wars.some((w) => w.active && ((w.att.includes(a.id) && w.def.includes(b.id)) || (w.def.includes(a.id) && w.att.includes(b.id))));
export const enemies = (sim, r) => {
  const out = new Set();
  for (const w of activeWarsOf(sim, r)) for (const id of w.att.includes(r.id) ? w.def : w.att) out.add(id);
  return [...out];
};

const rulerLine = (sim, r) => sim.rulerTitle(r);
const drawnText = (list) => (list?.length ? list.slice(0, 3).map((s) => s.name).join(', ') : '—');
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
// the share of a realm's army that can be brought to a distant front, from where its soldiers stand
function muster(sim, realm, theatre, kind, share = 0.45) {
  return march(sim, realm, theatre, Math.max(40, Math.round(soldiersOf(sim, realm) * share)), { kind });
}
// march from the muster point; when no road leads from there, try the nearest holding
function march(sim, realm, to, men, opts) {
  const from = musterPoint(sim, realm, to);
  const c = campaign(sim, realm, from, to, men, opts);
  const near = nearestOwn(sim, realm, to, to).from;
  if (c.ok || !near || near === from) return { ...c, from };
  return { ...campaign(sim, realm, near, to, men, opts), from: near };
}
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

function warName(sim, type, A, D, great) {
  const { rng } = sim;
  let name;
  if (type === 'crusade') name = `War of the Living against ${shortName(D)}`;
  else if (type === 'civil') name = `${shortName(A)} Civil War`;
  else if (type === 'independence') name = `${shortName(D)} War of Independence`;
  else if (type === 'succession') name = `War of the ${shortName(D)} Succession`;
  else if (great) name = rng.pick([`Great War of the ${rng.pick(ADJ)} ${rng.pick(['Crown', 'Banners', 'Oath', 'Throne', 'Alliances', 'Realms', 'Succession', 'Peoples', 'Powers', 'Faiths'])}`, `The ${rng.pick(ADJ)} Great War`]);
  else if (type === 'holy') name = `Holy War of ${sim.gods[sim.religions[A.religion].god].name} against ${shortName(D)}`;
  else name = rng.pick([`${shortName(A)}–${shortName(D)} War`, `War of the ${rng.pick(ADJ)} ${rng.pick(['Field', 'Ford', 'Crown', 'March', 'Banner', 'Gate', 'Pass', 'Bridge', 'Harvest', 'Shield', 'Tower', 'Valley', 'Winter', 'Spear', 'Road', 'Shore', 'Hill', 'Standard'])}`, `${shortName(D)} War`]);
  let n = name, k = 2;
  while (sim.wars.some((w) => w.name === n)) n = `${['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'][k] || `${k}th`} ${name.replace(/^The /, '')}`, k++;
  return n;
}

export function startWar(sim, A, D, { type = 'conquest', cb = 'ambition', cause = null, causes = [], extraAtt = [], notes = null, saviour = null, aim = null } = {}) {
  const { rng } = sim;
  if (!A.alive || !D.alive || A === D || atWar(sim, A, D)) return null;
  if (!sim.placesOf(A).length || !sim.placesOf(D).length) return null;
  if (A.alliance != null && A.alliance === D.alliance) leaveAlliance(sim, A, `it chose war upon ${D.name}`, causes);
  if (A.overlord === D.id) A.overlord = null;
  if (D.overlord === A.id) D.overlord = null;
  const internal = type === 'civil' || type === 'independence';
  const kind = type === 'crusade' ? 'crusade' : 'normal';
  // no war without a means to wage it
  let front = approach(sim, A, D, { kind });
  let theatre = front.target;
  if (!front.ok && internal) { const back = approach(sim, D, A, { kind }); if (back.ok) theatre = back.from; }
  if (!theatre || (!front.ok && !internal)) return null;
  const att = [A.id], def = [D.id];
  const free = (o) => o.alive && !att.includes(o.id) && !def.includes(o.id) && o.race !== 'undead';
  const betrayals = [], absent = [], marches = {};
  const join = (side, o) => {
    const m = muster(sim, o, theatre, kind);
    if (!m.ok) { if (!absent.some((q) => q.id === o.id)) absent.push({ id: o.id, why: m.why, side: side === att ? 'Attacker' : 'Defender' }); return false; }
    marches[o.id] = m; side.push(o.id); return true;
  };
  for (const o of extraAtt) if (free(o)) join(att, o);
  for (const o of sim.aliveRealms()) {
    if (o.overlord === D.id && free(o)) join(def, o);
    else if (o.overlord === A.id && free(o)) join(att, o);
  }
  if (D.alliance != null && type !== 'crusade') {
    for (const id of sim.alliances[D.alliance].members.slice()) {
      const o = sim.realms[id];
      if (o === D || !free(o) || o.alliance === A.alliance && A.alliance != null) continue;
      const willing = D.race === 'undead' ? false : opinion(sim, o, A) < 20 && opinion(sim, o, D) > -2 && o.exhaustion < 34 && !atWar(sim, o, D) && rng.chance(clamp(0.86 * temperOf(sim, o).loyal, 0, 0.98));
      if (willing) join(def, o);
      else if (muster(sim, o, theatre, kind).ok) betrayals.push(o); // those who cannot come are not blamed
      else absent.push({ id: o.id, why: muster(sim, o, theatre, kind).why, side: 'Defender' });
    }
  }
  if (!internal && type !== 'crusade' && A.alliance != null) {
    for (const id of sim.alliances[A.alliance].members) {
      const o = sim.realms[id];
      if (o === A || !free(o)) continue;
      if (opinion(sim, o, D) < -6 && o.exhaustion < 20 && RACES[o.race].aggression > 0.15 && !atWar(sim, o, A) && rng.chance(0.65)) join(att, o);
    }
  }
  // winged mercenaries sell their spears
  const mercs = [];
  if (!internal && type !== 'crusade') {
    for (const [side, payer] of [[att, A], [def, D]]) {
      if (payer.treasury < 420 || payer.race === 'undead' || !rng.chance(0.3)) continue;
      const m = sim.aliveRealms().find((o) => o.race === 'birdman' && free(o) && o.exhaustion < 10 && !activeWarsOf(sim, o).length && opinion(sim, o, payer) > -5);
      if (m && join(side, m)) { spend(sim, payer, 'mercs', 220); earn(sim, m, 'hire', 220); mercs.push(`${m.name} (hired by ${payer.name})`); }
    }
  }
  const all = [...att, ...def];
  const great = all.length >= 4 || (att.length >= 2 && def.length >= 2);
  const war = {
    id: sim.wars.length, name: warName(sim, type, A, D, great), type, cb, cause: cause || (type === 'civil' ? 'secession' : type === 'independence' ? 'oath' : type === 'holy' ? 'faith' : type === 'crusade' ? 'faith' : type === 'succession' ? 'succession' : 'ambition'), att, def, start: sim.year, end: null, active: true, great,
    aim, battles: [], captured: [], dead: {}, initial: {}, score: 0, exhaustion: [0, 0], beachhead: {}, event: null, saviour,
  };
  for (const id of all) {
    const r = sim.realms[id];
    const soldiers = soldiersOf(sim, r);
    const m = marches[id];
    war.initial[id] = {
      soldiers, ruler: rulerLine(sim, r), side: att.includes(id) ? 0 : 1,
      journey: id === D.id ? 'Defends its own land' : id === A.id ? (front.ok ? front.text : 'No road to the enemy') : m.text,
      fields: id === D.id ? soldiers : id === A.id ? (front.ok ? front.arrive : 0) : m.arrive,
    };
    war.dead[id] = 0;
    for (const other of att.includes(id) ? def : att) { r.trade.delete(other); r.ties.delete(other); }
  }
  sim.wars.push(war);
  const rows = all.map((id) => [att.includes(id) ? 'Attacker' : 'Defender', sim.realms[id].name, war.initial[id].ruler, fmt(war.initial[id].soldiers), fmt(war.initial[id].fields)]);
  const sum = (side) => side.reduce((t, id) => t + war.initial[id].soldiers, 0);
  const target = theatre.realm === D.id || theatre.realm === A.id ? theatre : sim.capital(D) || sim.placesOf(D)[0];
  war.event = sim.log({
    route: front.ok ? front.travel.path : null,
    cat: 'war', sub: great ? 'great' : type, title: `${great ? 'Great War declared' : 'War declared'}: ${war.name}`,
    voice: { cause: war.cause, actor: A.id, foe: D.id },
    text: `${rulerLine(sim, A)} of ${A.name} declared war upon ${D.name}. The cause: ${cb}.${notes?.text || ''}${att.length > 1 || def.length > 1 ? ` ${listOf(att.map((i) => sim.realms[i].name))} now ${att.length > 1 ? 'stand' : 'stands'} against ${listOf(def.map((i) => sim.realms[i].name))}.` : ''}`,
    settlements: target ? [target.id] : [], realms: all, causes, importance: great ? 5 : 4,
    fields: [['War', war.name], ['Cause', cb], ['Kind of cause', CAUSES[war.cause].label], ['Front', target.name], ...(front.ok ? [['Road to the front', front.text], ['Supply', front.supply]] : []), ['Attacking host', fmt(sum(att))], ['Defending host', fmt(sum(def))], ...(mercs.length ? [['Mercenaries', mercs.join(', ')]] : []), ...(notes?.fields || [])],
    tables: [{ title: 'Participants', head: ['Side', 'Realm', 'Ruler', 'Soldiers', 'Can field'], rows }, { title: 'The roads to war', head: ['Realm', 'Journey to the front'], rows: all.map((id) => [sim.realms[id].name, war.initial[id].journey]) }, ...(absent.length ? [{ title: 'Called but unable to come', head: ['Side', 'Realm', 'Why'], rows: absent.map((q) => [q.side, sim.realms[q.id].name, cap(q.why)]) }] : [])],
  });
  for (const id of all) sim.remember(sim.realms[id], 'war', war.event);
  // a war with no lawful cause makes every court nearby warier of the attacker
  if (!CAUSES[war.cause].just) for (const o of contacts(sim, A)) if (!all.includes(o.id)) addOpinion(sim, o, A, -3);
  for (const o of betrayals) {
    grievance(sim, D, o, 25, 'insult');
    leaveAlliance(sim, o, `it refused the call to arms when ${D.name} was attacked`, [war.event]);
  }
  return war;
}

// ---- who attacks whom ---------------------------------------------------------
export function declarations(sim) {
  const { rng } = sim;
  const limit = 8;
  const running = sim.wars.filter((w) => w.active);
  // a quiet world breeds bold rulers: compare the wars of the last ten years with what its warlike peoples would usually start
  const warlike = sim.aliveRealms().reduce((t, r) => t + (r.race === 'undead' ? 0 : RACES[r.race].aggression), 0);
  const recent = sim.wars.filter((w) => w.start > sim.year - 10 && w.type !== 'crusade').length;
  sim.tension = sim.year < 20 ? 1 : clamp((warlike * 0.55) / (recent + 1), 0.6, 2.6);
  const might = new Map(), strength = (r) => { if (!might.has(r.id)) might.set(r.id, soldiersOf(sim, r) + (r.alliance != null ? sim.alliances[r.alliance].members.filter((m) => m !== r.id).reduce((t, m) => t + soldiersOf(sim, sim.realms[m]) * 0.5, 0) : 0)); return might.get(r.id); };
  const memo = new Map(), places = (r) => { if (!memo.has(r.id)) memo.set(r.id, sim.placesOf(r)); return memo.get(r.id); };
  for (const A of rng.shuffle(sim.aliveRealms().slice())) {
    if (!A.alive || A.race === 'undead' || A.dominion) continue;
    const def = RACES[A.race];
    const ruler = sim.ruler(A);
    if (!ruler) continue;
    const others = contacts(sim, A);
    const temper = temperOf(sim, A);
    const bent = warBent(sim, A); // what the culture asks, beside what the ruler wants
    // a thinly watched border invites the warlike
    if (def.aggression > 0.28 && rng.chance(def.aggression * 0.06 * temper.war * bent)) {
      const thin = others.filter((o) => o.race !== 'undead' && o.alliance !== (A.alliance ?? -1) && o.overlord !== A.id && A.overlord !== o.id && (A.truce[o.id] || 0) <= sim.year && opinion(sim, A, o) < 8 && !atWar(sim, A, o))
        .flatMap((o) => sim.placesOf(o)).filter((s) => cover(s) < 0.95 && nearestOwn(sim, A, s).d < 330);
      const t = rng.weighted(thin, (s) => (1.05 - cover(s)) ** 2 * (s.type === 'post' ? 1.6 : 1));
      if (t && rng.chance(clamp((1.05 - cover(t)) * 1.5, 0.05, 1))) raid(sim, A, sim.realms[t.realm], null, t);
    }
    // raiders strike neighbours weakened by hunger, disaster or revolt
    if (def.aggression > 0.45 && rng.chance(def.aggression * 0.09 * (0.5 + temper.war * 0.5) * bent)) {
      const prey = others.filter((o) => o.race !== 'undead' && o.alliance !== (A.alliance ?? -1) && o.overlord !== A.id && A.overlord !== o.id && opinion(sim, A, o) < 12)
        .map((o) => ({ o, m: [sim.recall(o, 'famine', 2), sim.recall(o, 'disaster', 2), sim.recall(o, 'uprising', 2), sim.recall(o, 'plague', 2)].find((m) => m && hurt(sim, m.event)) })).filter((p) => p.m);
      if (prey.length) { const p = rng.pick(prey); raid(sim, A, p.o, p.m.event); }
    }
    const active = sim.wars.filter((w) => w.active && w.type !== 'crusade').length;
    if (active >= limit) continue;
    if (activeWarsOf(sim, A).length >= (A.horde ? 2 : 1) || A.exhaustion > 9 || A.stability < 30) continue;
    let best = null, held = null;
    // a long peace breeds restless captains and forgotten fears of war
    const purse = warPurse(sim, A); // can the treasury pay for it, if the ruler cares to ask
    const cheaper = settleDamp(sim, A); // settler peoples weigh open ground within reach against a war of conquest
    const restless = 1 + clamp((sim.year - (A.memory.war?.year ?? A.founded) - 12) / 40, 0, 1.3);
    for (const D of others) {
      if (D.race === 'undead' || (A.truce[D.id] || 0) > sim.year) continue;
      if ((A.alliance != null && A.alliance === D.alliance) || A.overlord === D.id || D.overlord === A.id) continue;
      if (D.overlord != null && D.overlord === A.overlord) continue;
      const op = opinion(sim, A, D);
      const g = A.grievances[D.id];
      const own = rulerMotives(sim, A, D, op); // what this ruler in particular would fight for
      const rs = strength(A) / (strength(D) + 60);
      const lawful = warCauses(sim, A, D, { rs, places, active: running });
      // peaceable peoples fight only for a grievance, a free cause, or a lawful claim
      if (def.aggression < 0.2 && !(g && g.value > 18) && !(A.race === 'merfolk' && (D.ships || 0) > 40) && !own.some((m) => m.free) && !lawful.some((m) => m.w > 0.3 && CAUSES[m.kind].just)) continue;
      const motives = [...own.map((m) => ({ kind: 'ruler', ...m })), ...lawful, ...wayMotives(sim, A, D, places)];
      if (g && g.value > 10) motives.push({ w: g.value / 30, type: 'conquest', kind: griefKind(g.reason), cb: reasonText(g.reason), event: sim.year - (g.year ?? sim.year) <= 40 ? g.event : null });
      const rel = sim.religions[A.religion];
      if (A.religion !== D.religion && rel.zeal > 0.58 && sim.gods[rel.god].rivals.includes(sim.religions[D.religion].god)) motives.push({ w: rel.zeal * 0.55, type: 'holy', kind: 'faith', cb: `a holy war for ${sim.gods[rel.god].name} against the ${sim.religions[D.religion].name}`, event: sim.recall(A, 'conversion', 60)?.event });
      const hunger = sim.recall(A, 'famine', 2);
      if (hunger) motives.push({ w: 0.55, type: 'conquest', kind: 'hunger', cb: 'hunger at home and full granaries across the border', event: hunger.event });
      if (ruler.ambition * (0.4 + def.aggression) > 0.45 && rs > 1.2) motives.push({ w: (ruler.ambition * def.aggression) * 0.9, type: 'conquest', kind: 'ambition', cb: A.race === 'orc' || A.race === 'beastman' ? 'glory, plunder and the proving of warriors' : A.race === 'dwarf' ? 'a claim upon the riches under the stone' : 'the ruler’s hunger for new lands', event: null });
      // the sea folk resent keels and nets, and send hosts against the harbours above them
      if (A.race === 'merfolk' && D.race !== 'merfolk' && portsOf(sim, D).length) motives.push({ w: 0.3 + Math.min(0.6, (D.ships || 0) / 250), type: 'conquest', kind: 'sea', cb: 'keels and nets that foul their waters', event: null });
      if (!motives.length) continue;
      const m = motives.sort((x, y) => y.w * (CAUSES[y.kind]?.just ? 1.35 : 1) - x.w * (CAUSES[x.kind]?.just ? 1.35 : 1))[0];
      const hostility = Math.max(0, -op) / 55 + m.w;
      const elusive = { fae: 0.1, birdman: 0.45, gnome: 0.5, elf: 0.65 }[D.race] ?? 1;
      // rulers judge the odds as their nature lets them; a cause held to be holy forgives bad ones
      const zeal = m.free ? 0.35 : 0;
      const want = (share) => (def.aggression + 0.12 + (m.free ? 0.2 : 0)) * (0.45 + ruler.ambition) * hostility * clamp(rs * share * temper.bold * Math.sqrt(sim.tension) - 0.55, zeal, 1.3) * (op > 32 && !m.free ? (CAUSES[m.kind]?.just ? 0.45 : 0.15) : 1) * (g && g.value > 30 ? 1 : elusive) * temper.war * bent * restless * sim.tension * (m.free || CAUSES[m.kind]?.just ? 1 : 0.6) * purse * (m.type === 'conquest' && !m.free && !CAUSES[m.kind]?.just && m.kind !== 'hunger' ? cheaper : 1);
      if (temper.war < 0.65 && (!held || want(1) / temper.war > held.desire) && want(1) / temper.war > 0.45) held = { D, desire: want(1) / temper.war };
      if (want(1) * (1 + temper.whim) <= Math.max(0.2, best?.desire || 0)) continue;
      // only now ask the marshals whether an army could get there
      const front = approach(sim, A, D);
      if (!front.ok || front.share < 0.15) continue;
      const mood = Math.max(0.1, 1 + (temper.whim ? rng.gauss() * temper.whim * 0.8 : 0)); // not every choice is the best one
      const desire = want(Math.min(1, front.share * 1.15)) * clamp(1.15 - front.days / 90, 0.15, 1) * mood;
      if (!best || desire > best.desire) best = { D, desire, m, odds: rs * front.share };
    }
    if (best && best.desire > 0.2 && rng.chance(best.m.aim != null ? Math.min(0.4, best.desire * 0.3) : Math.min(0.22, best.desire * 0.12))) {
      if (best.m.grudge) sim.mind.grudgeWars++;
      startWar(sim, A, best.D, { type: best.m.type, cb: best.m.cb, cause: best.m.kind, causes: [best.m.event], notes: warNotes(sim, A, best.m, best.odds), saviour: best.m.saving ? A.ruler : null, aim: best.m.aim ?? null });
    } else if (held && !best && rng.chance(0.03)) restraint(sim, A, held.D);
  }
}

// a woe worth a raid: it truly hurt (a stampede turned back with a few dead does not)
const WOE_KM = 320;
function hurt(sim, eventId) {
  const e = sim.events[eventId];
  if (!e) return false;
  if (e.cat === 'stampede' && /broken/.test(e.title)) return false;
  const dead = Number((e.text.match(/([\d,]+) (?:people )?(?:died|perished)/) || [])[1]?.replace(/,/g, '') || NaN);
  return !(dead < 200);
}
// the stricken towns of a realm: those the woe touched, or that lie near where it struck
function stricken(sim, D, eventId) {
  const e = sim.events[eventId], places = sim.placesOf(D);
  if (!e) return places;
  const hit = new Set(e.settlements);
  return places.filter((s) => hit.has(s.id) || (e.x != null && Math.hypot(s.x - e.x, s.y - e.y) < WOE_KM));
}

// a raid on a place chosen for its thin watch, or on whatever lies nearest of the stricken part of a realm
function raid(sim, A, D, cause, target = null) {
  const { rng } = sim;
  const pool = target ? [target] : cause != null ? stricken(sim, D, cause) : sim.placesOf(D);
  const near = target ? [target] : pool.map((s) => ({ s, d: nearestOwn(sim, A, s).d })).filter((o) => o.d < 700 && cover(o.s) < 1.15).sort((a, b) => a.d * (0.5 + cover(a.s)) - b.d * (0.5 + cover(b.s))).slice(0, 4).map((o) => o.s);
  if (!near.length) return;
  const party = Math.max(30, Math.round(soldiersOf(sim, A) * rng.range(0.05, 0.14)));
  let t = null, road = null;
  for (const s of near) { const c = march(sim, A, s, party, { kind: 'raid' }); if (c.ok) { t = s; road = c; break; } }
  if (!t) return;
  const raiders = road.arrive;
  const watch = cover(t);
  const guard = (militia(t) + stationed(t) * 0.75) * (0.75 + t.walls * 0.4);
  const win = raiders * RACES[A.race].q * brawn(A.race) * stealth(A.race) * rng.range(0.7, 1.4) > guard * RACES[t.race].q * brawn(t.race);
  const dead = Math.round(win ? Math.min(t.pop * 0.12, raiders * 0.7) : raiders * 0.12);
  const lost = Math.round(raiders * (win ? 0.08 : 0.3));
  const burned = win && t.type === 'post' && raiders > guard * 1.8 && rng.chance(0.5);
  const sent = draw(sim, A, road.from, party);
  if (win) { t.pop -= dead; t.damage = Math.min(0.4, t.damage + 0.2); t.unrest += 12; t.garrison = Math.round(stationed(t) * 0.65); }
  const loot = win ? plunder(sim, A, D, t, 'raid') : 0;
  const slaves = win ? enslave(sim, A, D, t, 0.02) : null;
  A.losses = Math.min(0.8, A.losses + lost / (soldiersOf(sim, A) + 200));
  const how = cause == null ? `finding ${t.name} thinly watched` : `while ${D.name} was still reeling`;
  const id = sim.log({
    cat: 'battle', sub: 'raid', title: A.name.includes(t.name) ? `${A.name} raids its lost namesake, ${t.name} of ${D.name}` : `${A.name} raids ${t.name}`,
    text: win ? `Raiders from ${A.name} fell upon ${t.name}, ${how}, carrying off grain and silver and leaving ${fmt(dead)} dead.${slaves ? ` They dragged ${fmt(slaves.n)} captives away in chains.` : ''}${burned ? ' The post was put to the torch.' : ''}` : `Raiders from ${A.name} tried ${t.name}, ${how}, but its defenders drove them off.`,
    settlements: [t.id], realms: [A.id, D.id], causes: [cause], importance: burned ? 2 : cause == null ? 1 : 2, route: road.travel.path,
    fields: [['Kind', cause == null ? 'Raid on a thin border' : 'Opportunistic raid'], ['Journey', road.text], ['Watch', `${coverWord(watch)} (${fmt(watch * 100)}% of the soldiers it needs)`], ...(sent.length ? [['Raiders drawn from', sent.slice(0, 3).map((s) => s.name).join(', ')]] : []), ['Result', burned ? `${t.name} burned` : win ? `${A.name} plundered ${t.name}` : `${t.name} held`], ...(loot ? [['Plunder', `${fmt(loot)} crowns`]] : []), ...(slaves ? [['Carried off as slaves', `${fmt(slaves.n)} people; the crown paid a bounty of ${fmt(slaves.gold)} crowns`]] : [])],
    tables: [{ title: 'Forces', head: ['', A.name, t.name], rows: [['Fighters', fmt(raiders), fmt(guard)], ['Losses', fmt(lost), fmt(dead)]] }],
  });
  const g = grievance(sim, D, A, cause == null ? 12 : 18, 'raid'); g.event = id; g.year = sim.year;
  t.lastHarm = { event: id, year: sim.year };
  sim.remember(D, 'overrun', id);
  if (burned) destroy(sim, t, { cause: `a raid from ${A.name}`, event: id });
}

function nearestOwn(sim, realm, target, except = null) {
  let d = 1e9, from = null;
  for (const s of sim.placesIndex().get(realm.id) ?? []) {
    if (s === except) continue;
    const v = Math.hypot(s.x - target.x, s.y - target.y);
    if (v < d) { d = v; from = s; }
  }
  return { d, from };
}

function theme(sim, target, A, c) {
  const b = sim.world.biome[target.cell];
  if (target.race === 'merfolk') return 'Undersea battle';
  if (A.race === 'birdman' || target.race === 'birdman') return 'Aerial battle';
  if (c.travel.mode === 'sea' || c.travel.mode === 'swim') return 'Coastal landing';
  if (target.type === 'fort') return 'Fortress siege';
  if (b === B.MOUNTAIN || b === B.PEAK || b === B.HIGHLAND || b === B.CANYON) return 'Mountain battle';
  if (target.walls >= 1 && target.tier >= 2 && sim.rng.chance(0.55)) return 'Siege';
  if (isForestBiome(b)) return 'Forest battle';
  if (b === B.SWAMP) return 'Marsh battle';
  if (b === B.DESERT || b === B.BADLANDS) return 'Desert battle';
  if (b === B.TUNDRA || b === B.ICE) return 'Snow battle';
  if (sim.world.dRiver[target.cell] < 1.5) return 'River crossing';
  return 'Land battle';
}

// enemy fleets close enough to a target to bar the way to it
function guardFleets(sim, foes, t) {
  const near = (r) => (r.race === 'merfolk' ? sim.placesOf(r) : portsOf(sim, r)).some((p) => Math.hypot(p.x - t.x, p.y - t.y) < 650);
  return foes.filter((r) => hasNavy(r) && fleetPower(sim, r) >= 3 && near(r));
}

// a battle on the water; the winner commands the sea lanes
function seaBattle(sim, war, side, A, t, voyage, defenders, surface) {
  const { rng } = sim;
  const D = defenders.slice().sort((a, b) => fleetPower(sim, b) - fleetPower(sim, a))[0];
  const hulls = (r, k) => Math.max(2, Math.round((r.race === 'merfolk' ? soldiersOf(sim, r) / BERTHS : r.ships || 0) * k));
  const aboard = Math.max(20, voyage.arrive);
  const sa = A.race === 'merfolk' ? hulls(A, 0.35) : Math.min(A.ships, Math.ceil(voyage.send / BERTHS) + Math.round(A.ships * 0.15));
  const dParts = defenders.map((r) => ({ r, ships: hulls(r, r === D ? 0.7 : 0.35) }));
  const sd = dParts.reduce((s, p) => s + p.ships, 0);
  const gA = chooseGeneral(sim, A, war), gD = chooseGeneral(sim, D, war);
  const skill = (r, n) => n * (1 + 0.08 * Math.max(grace(sim, r, 'sea'), grace(sim, r, 'storm'))) * (fleetPower(sim, r) / Math.max(1, r.race === 'merfolk' ? r.population * RACES.merfolk.mob / BERTHS : r.ships || 1));
  const pa = skill(A, sa) * (1 + commandOf(sim, gA) * 0.5) * following(sim, gA) * lift(sim, gA) * Math.exp(rng.gauss() * 0.22);
  const pd = dParts.reduce((s, p) => s + skill(p.r, p.ships), 0) * (1 + commandOf(sim, gD) * 0.5) * following(sim, gD) * lift(sim, gD) * Math.exp(rng.gauss() * 0.22);
  const ratio = pa / pd, attWins = ratio > 1, edge = clamp(Math.max(ratio, 1 / ratio) - 1, 0, 1.5);
  const bad = clamp(0.24 + edge * 0.22 + rng.range(-0.05, 0.08), 0.1, 0.7), good = clamp(bad * 0.5 / (1 + edge), 0.02, 0.35);
  const lostA = Math.round(sa * (attWins ? good : bad)), lostD = dParts.map((p) => Math.round(p.ships * (attWins ? bad : good)));
  const drownedA = Math.round(aboard * (attWins ? good * 0.4 : bad * 0.8));
  let drownedD = 0;
  loseShips(A, lostA);
  if (A.race === 'merfolk') { bleed(sim, A, lostA * BERTHS); war.dead[A.id] = (war.dead[A.id] || 0) + lostA * BERTHS; } else { bleed(sim, A, drownedA); war.dead[A.id] = (war.dead[A.id] || 0) + drownedA; }
  dParts.forEach((p, i) => {
    loseShips(p.r, lostD[i]);
    const men = lostD[i] * (p.r.race === 'merfolk' ? BERTHS * 0.7 : 7);
    bleed(sim, p.r, men); war.dead[p.r.id] = (war.dead[p.r.id] || 0) + Math.round(men); drownedD += men;
  });
  const winner = attWins ? A : D, loser = attWins ? D : A;
  const winSide = attWins ? side : 1 - side;
  const outcome = surface
    ? (attWins ? `${A.name} drove the deep host from the surface waters.` : `The sea folk dragged ships under and held their waters.`)
    : (attWins ? `${A.name} won command of the sea and can now land near ${t.name}.` : `${D.name} kept command of the sea and no army came ashore.`);
  if (attWins && !surface) war.beachhead[t.id] = sim.year;
  war.score += (winSide === 0 ? 1 : -1) * (4 + edge * 4);
  war.exhaustion[side] += (attWins ? good : bad) * 14;
  war.exhaustion[1 - side] += (attWins ? bad : good) * 14;
  const path = voyage.travel.path, mid = path[Math.floor(path.length * 0.7)] || [t.x, t.y];
  const label = (r, g) => `${r.ruler === g.id ? titleFor(r, g) : 'Admiral'} ${fullName(g)}`;
  const earlier = war.battles.filter((i) => sim.events[i].sub === 'Sea battle' && sim.events[i].settlements[0] === t.id).length;
  const title = `${earlier ? `${['Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'][earlier - 1] || 'Another'} s` : 'S'}ea battle off ${t.name}`;
  const unit = (r) => (r.race === 'merfolk' ? 'war pods' : 'ships');
  const id = sim.log({
    cat: 'battle', sub: 'Sea battle', title: title.replace(/^s/, 'S'),
    voice: { winner: winner.id, loser: loser.id },
    text: `Off ${t.name}, ${label(A, gA)} of ${A.name} met ${label(D, gD)} of ${D.name} with ${fmt(sa)} ${unit(A)} against ${fmt(sd)}. ${outcome}`,
    x: mid[0], y: mid[1], settlements: [t.id], realms: [...new Set([A.id, ...defenders.map((r) => r.id)])], causes: [war.event], importance: sa + sd > 300 ? 4 : 2, route: path,
    fields: [['War', war.name], ['Theme', 'Sea battle'], ['Victor', winner.name], ['Result', outcome], ['Voyage', voyage.text]],
    tables: [{ title: 'The fleets', head: ['', 'Attacker', 'Defender'], rows: [['Realms', A.name, defenders.map((r) => r.name).join(', ')], ['Commander', label(A, gA), label(D, gD)], ['Ships', fmt(sa), fmt(sd)], ['Ships lost', fmt(lostA), fmt(lostD.reduce((a, b) => a + b, 0))], ['Soldiers aboard', fmt(aboard), fmt(sd * 7)], ['Dead', fmt(A.race === 'merfolk' ? lostA * BERTHS : drownedA), fmt(drownedD)]] }],
  });
  war.battles.push(id);
  sim.remember(winner, 'victory', id); sim.remember(loser, 'defeat', id);
  winner.prestige += 3; loser.stability -= 3;
  sim.deathSites.push({ x: mid[0], y: mid[1], dead: drownedA + drownedD, year: sim.year, event: id, sea: true });
  return true;
}

// one commander leads a realm's armies through a war, until death, capture, a bad wound or the court's choice
function chooseGeneral(sim, realm, war = null) {
  const held = war?.command?.[realm.id] != null ? sim.chars[war.command[realm.id]] : null;
  const fit = held?.alive && !held.captive && (realm.ruler === held.id || realm.generals.includes(held.id)) && !(held.body?.wounds || []).some((w) => w.state === 'fresh' && w.sev > 1);
  if (fit && sim.rng.chance(0.75)) return held;
  const c = pickGeneral(sim, realm);
  if (war) (war.command ||= {})[realm.id] = c.id;
  return c;
}
function pickGeneral(sim, realm) {
  const ruler = sim.ruler(realm);
  const gens = realm.generals.map((i) => sim.chars[i]).filter((g) => g.alive && !g.captive);
  if (!gens.length) gens.push(addGeneral(sim, realm));
  const lead = temperOf(sim, realm).lead;
  if (ruler && ruler.alive && !ruler.council && !ruler.captive && ruler.martial > (lead > 1 ? 0.45 : 0.62) && sim.age(ruler) >= RACES[realm.race].adult && sim.rng.chance(clamp(0.4 * lead, 0, 0.8))) return ruler;
  return sim.rng.weighted(gens, (g) => 0.2 + commandOf(sim, g));
}

// a great mage can decide a battle, most of all beside a mana node; faith and knives answer
function mageAid(sim, war, A, D, t, c) {
  const { rng } = sim;
  const node = nearMana(sim, t.x, t.y, 80);
  const out = { att: 1, def: 1, list: [], fields: [] };
  const sides = [[0, A, D], [1, D, A]].map(([side, r, foe]) => ({ side, r, foe, q: summon(sim, r, t) }));
  for (const s of sides) {
    if (!s.q || !s.q.c.alive) continue;
    const m = s.q.c;
    // the other side may send knives before the armies meet
    if (s.foe.race !== 'undead' && rng.chance(0.025 + 0.03 * grace(sim, s.foe, 'trickery'))) {
      assassinate(sim, m, s.foe, war.event);
      out.fields.push([s.side ? 'Defending mage' : 'Attacking mage', `${mageName(m)}, murdered before the battle`]);
      continue;
    }
    let boost = (0.25 + 0.6 * m.mage.power + (node ? 0.75 * m.mage.power : 0)) * (0.7 + 0.65 * level(s.r, MAGIC));
    if (!node && c.days > 25) boost *= 0.75; // far from home and far from mana the art tires
    // a champion blessed by the gods can stand against sorcery
    const F = level(s.foe, FAITH);
    const blessed = F > 0.45 && rng.chance((F - 0.35) * 0.8);
    if (blessed) boost *= 0.45;
    if (s.side) out.def += boost; else out.att += boost;
    out.list.push({ c: m, side: s.side });
    out.fields.push([s.side ? 'Defending mage' : 'Attacking mage', `${mageName(m)}: strength up ${Math.round(boost * 100)}%${node ? ', drawing on nearby mana' : ''}${blessed ? ', held back by a blessed champion' : ''}`]);
  }
  return out;
}

export function bleed(sim, realm, dead) {
  if (dead <= 0) return;
  const before = soldiersOf(sim, realm);
  if (realm.race === 'undead') {
    const fromRisen = Math.min(realm.risen || 0, dead);
    realm.risen = (realm.risen || 0) - fromRisen;
    let left = dead - fromRisen;
    for (const s of sim.placesOf(realm)) { const d = Math.min(s.pop * 0.5, left); s.pop -= d; left -= d; if (left <= 0) break; }
    return;
  }
  realm.losses = Math.min(0.8, realm.losses + dead / (before + 150) * 0.75);
  const places = sim.placesOf(realm);
  const total = places.reduce((t, s) => t + s.pop, 0) || 1;
  for (const s of places) s.pop = Math.max(20, s.pop - dead * (s.pop / total));
}

function battle(sim, war, side) {
  const { rng } = sim;
  const own = (side === 0 ? war.att : war.def).map((i) => sim.realms[i]).filter((r) => r.alive);
  const foe = (side === 0 ? war.def : war.att).map((i) => sim.realms[i]).filter((r) => r.alive);
  if (!own.length || !foe.length) return false;
  const kind0 = war.type === 'crusade' ? 'crusade' : 'normal';
  const options = [];
  const targets = foe.flatMap((f) => sim.placesOf(f));
  for (const A of own) {
    const strength = soldiersOf(sim, A);
    if (strength < 25) continue;
    const men = Math.round(strength * 0.45);
    const near = targets.map((t) => ({ t, ...nearestOwn(sim, A, t) })).filter((o) => o.from).sort((a, b) => a.d - b.d || a.t.id - b.t.id);
    const pick = near.slice(0, 6);
    for (const o of near) if (o.t.capital && !pick.includes(o)) { pick.push(o); break; }
    for (const { t } of pick) {
      let c = march(sim, A, t, men, { kind: kind0 }), surface = false;
      const from = c.from;
      if (!c.ok && c.deep && hasNavy(A)) {
        // land folk cannot storm the deeps, but their ships can hunt the sea folk above them
        const way = travel(sim, A, from, t);
        if (way && way.days < 110) { surface = true; c = { ok: true, travel: way, days: way.days, send: Math.min(men, (A.ships || 0) * BERTHS), arrive: Math.min(men, (A.ships || 0) * BERTHS), text: routeText(sim, way) }; }
      }
      if (!c.ok) continue;
      // no captain throws a handful against a whole town
      if (!surface && c.arrive < (militia(t) + stationed(t) * 0.55) * 0.35) continue;
      options.push({ A, t, from, c, surface, w: (c.arrive / (1 + (c.days / 22) ** 2)) * (surface ? 0.35 : 1) * (t.capital ? (Math.abs(war.score) > 20 ? 1.2 : 0.55) : 1) * (war.aim != null && t.id === war.aim && side === 0 ? 4 : 1) });
    }
  }
  if (!options.length) return false;
  options.sort((a, b) => b.w - a.w || a.t.id - b.t.id);
  const chosen = rng.weighted(options.slice(0, 6), (o) => o.w);
  const { A, t, from, c, surface } = chosen;
  const D = sim.realms[t.realm];
  if (surface) return seaBattle(sim, war, side, A, t, c, [D], true);
  const overseas = c.travel.mode === 'sea';
  if ((overseas || (c.travel.mode === 'swim' && rng.chance(0.35))) && (war.beachhead[t.id] || -9) < sim.year - 2) {
    const guards = guardFleets(sim, foe, t);
    const threat = guards.reduce((s, r) => s + fleetPower(sim, r), 0);
    if (guards.length && threat >= Math.max(5, fleetPower(sim, A) * 0.2)) return seaBattle(sim, war, side, A, t, c, guards, false);
  }
  // storms on the crossing
  let storm = 0;
  if (overseas && rng.chance(0.06 * (1 - 0.4 * Math.max(grace(sim, A, 'sea'), grace(sim, A, 'storm'))))) { storm = rng.range(0.12, 0.35); loseShips(A, A.ships * storm * 0.6); }
  const kind = theme(sim, t, A, c);
  const logistics = new Map(), drawn = new Map();
  // each host is limited by what could actually be marched, shipped and fed on the way
  const host = (lead, allies, attacking) => {
    const parts = [];
    for (const r of [lead, ...allies.filter((q) => q !== lead)]) {
      const isLead = r === lead;
      let m = null;
      if (isLead && attacking) m = c;
      else {
        m = march(sim, r, t, Math.round(soldiersOf(sim, r) * (isLead ? 0.45 : 0.25)), { kind: isLead && !attacking ? 'relief' : kind0 });
      }
      if (!m || !m.ok) { if (isLead) parts.push({ r, n: 0, lost: 0 }); continue; }
      const from = m.from || chosen.from;
      let n = Math.min(soldiersOf(sim, r) * (isLead ? rng.range(0.28, 0.48) : rng.range(0.1, 0.24)), m.send, Math.max(20, available(sim, r, from)));
      if (war.type === 'crusade' && r.race !== 'undead' && !isLead) n *= 0.55;
      const lost = Math.round(n * Math.min(0.6, m.attrition + (isLead && attacking ? storm : 0)));
      logistics.set(r.id, m);
      if (r.race !== 'undead') {
        const sent = draw(sim, r, from, n, t);
        if (isLead) drawn.set(r.id, sent.length ? sent : [from]);
      }
      parts.push({ r, n: n - lost, lost });
    }
    for (const p of parts) if (p.lost > 0) { bleed(sim, p.r, p.lost); war.dead[p.r.id] = (war.dead[p.r.id] || 0) + p.lost; }
    return parts;
  };
  const aParts = host(A, own, true), dParts = host(D, foe, false);
  // those stationed at the place, with its townsfolk beside them
  const posted = stationed(t);
  let garrison = militia(t) + posted * (t.type === 'fort' ? 0.8 : 0.55);
  const nA = Math.max(20, Math.round(aParts.reduce((s, p) => s + p.n, 0)));
  const nD = Math.max(20, Math.round(dParts.reduce((s, p) => s + p.n, 0) + garrison));
  const gA = chooseGeneral(sim, A, war), gD = chooseGeneral(sim, D, war);
  const b = sim.world.biome[t.cell];
  const quality = (parts) => parts.reduce((s, p) => s + p.n * RACES[p.r.race].q * brawn(p.r.race) * (1 + 0.08 * grace(sim, p.r, 'war')) * (war.type === 'crusade' ? 1 + 0.16 * level(p.r, FAITH) : 1) * (p.r.horde ? 1.12 : 1) * (sim.artifacts.some((x) => x.realm === p.r.id && !x.lost) ? 1.07 : 1), 0) / (parts.reduce((s, p) => s + p.n, 0) || 1);
  const wonderGuard = t.wonders.some((w) => sim.wonders[w].alive && !sim.wonders[w].damaged && /Gate|Wall|Labyrinth|Sanctum|Fortress|Golem/.test(sim.wonders[w].name)) ? 0.35 : 0;
  let defMod = 1.08 + RACES[D.race].habitat[b] * 0.28 + t.walls * 0.17 + wonderGuard;
  if ((D.wardUntil || 0) > sim.year) defMod += 0.35;
  if (D.race === 'fae') defMod += 0.9;
  if (D.race === 'birdman') defMod += 0.45;
  if (D.race === 'gnome') defMod += 0.25;
  if (D.race === 'undead') defMod += 0.5;
  if (D.race === 'dwarf' && kind === 'Mountain battle') defMod += 0.2;
  let atkMod = 1;
  if (A.race === 'birdman' && kind === 'Aerial battle') atkMod += 0.2;
  if (A.race === 'merfolk' && t.race !== 'merfolk') atkMod *= 0.6; // gills and fins make poor infantry
  if (t.race === 'merfolk' && A.race !== 'merfolk') atkMod *= 0.5; // fighting while holding one's breath
  if (c.supply === 'Starved of supply') atkMod *= 0.85;
  // technology: engines against walls, and better walls to meet them
  if (t.walls >= 1) { atkMod += 0.24 * Math.max(0, level(A, TECH) - 0.25); defMod += t.walls * 0.09 * Math.max(0, level(D, TECH) - 0.25); }
  // faith: holy ground is held fiercely, and the devout stand longer
  const holy = (t.capital || t.wonders.length > 0 || (t.tier >= 2 && t.religion === D.religion)) && D.race !== 'undead';
  defMod += (holy ? 0.24 : 0.07) * level(D, FAITH);
  atkMod += 0.05 * grace(sim, A, 'storm');
  if (D.race === 'fae' || D.race === 'elf') defMod += 0.1 * grace(sim, D, 'moon');
  if (kind === 'Forest battle') defMod += 0.14 * grace(sim, D, 'nature');
  let pA = nA * quality(aParts) * (1 + commandOf(sim, gA) * 0.55) * following(sim, gA) * lift(sim, gA) * atkMod * Math.exp(rng.gauss() * 0.2);
  let pD = nD * quality(dParts) * (1 + commandOf(sim, gD) * 0.55) * following(sim, gD) * lift(sim, gD) * defMod * Math.exp(rng.gauss() * 0.2);
  const without = pA / pD;
  const sorcery = mageAid(sim, war, A, D, t, c);
  pA *= sorcery.att; pD *= sorcery.def;
  const ratio = pA / pD;
  const turned = sorcery.list.length && (without > 1) !== (ratio > 1) ? sorcery.list.find((q) => q.side === (ratio > 1 ? 0 : 1)) : null;
  const attWins = ratio > 1;
  const edge = clamp(Math.max(ratio, 1 / ratio) - 1, 0, 1.5);
  const loserFrac = clamp(0.17 + edge * 0.24 + rng.range(-0.04, 0.07), 0.08, 0.65);
  const winnerFrac = clamp(loserFrac * 0.62 / (1 + edge) + rng.range(-0.01, 0.03), 0.02, 0.45);
  const healed = (r) => hardiness(r.race) * (1 - 0.18 * level(r, FAITH)); // healers save some of the wounded
  const lossA = Math.round(nA * (attWins ? winnerFrac : loserFrac) * healed(A));
  const lossD = Math.round(nD * (attWins ? loserFrac : winnerFrac) * healed(D));
  const spread = (parts, loss, n) => { for (const p of parts) { const d = Math.round(loss * p.n / n); bleed(sim, p.r, d); war.dead[p.r.id] = (war.dead[p.r.id] || 0) + d; } };
  spread(aParts, lossA, aParts.reduce((s, p) => s + p.n, 0));
  spread(dParts, lossD, nD);
  if (garrison > 0) { const fell = Math.min(t.pop - 20, lossD * (garrison / nD)); t.pop = Math.max(20, t.pop - lossD * (garrison / nD)); bury(t, fell); t.garrison = Math.max(0, Math.round(posted * (1 - Math.min(1, lossD / nD)))); }

  const x = t.x + rng.range(-9, 9), y = t.y + rng.range(-9, 9);
  const place = t.name;
  const winner = attWins ? A : D, loser = attWins ? D : A;
  const winSide = attWins ? side : 1 - side;
  let outcome = '';
  let captured = false, razed = false, submit = null, spoils = 0, sold = null;
  war.exhaustion[side] += (lossA / (soldiersOf(sim, A) + nA + 1)) * 55;
  war.exhaustion[1 - side] += (lossD / (soldiersOf(sim, D) + nD + 1)) * 55;
  if (attWins) {
    const walled = t.walls >= 2 && ratio < 1.28;
    if (walled) { t.walls = Math.max(0, t.walls - 1); outcome = `The field was won, but the walls of ${t.name} held.`; }
    else {
      const seaMismatch = (t.race === 'merfolk') !== (A.race === 'merfolk');
      const cruel = A.race === 'orc' || (sim.ruler(A)?.cruelty ?? 0) > 0.8;
      const grasping = A.broke > 0 || sim.ruler(A)?.traits?.includes('greedy') || (sim.ruler(A)?.greed ?? 0) > 0.8;
      if (A.race === 'undead') { transfer(sim, t, A); t.lost = { realm: D.id, year: sim.year, event: war.event }; A.risen = (A.risen || 0) + lossD * 0.55; captured = true; outcome = `${t.name} fell, and its dead rose to serve ${A.name}.`; }
      else if (D.race === 'undead') { if (t.pop < 900 || rng.chance(0.6)) { razed = true; outcome = `The necropolis of ${t.name} was put to the torch.`; } else { transfer(sim, t, A); t.race = A.race; t.religion = A.religion; captured = true; outcome = `${t.name} was cleansed and claimed by ${A.name}.`; } }
      else if (seaMismatch || (cruel && rng.chance(0.4)) || (grasping && rng.chance(0.3))) {
        spoils = plunder(sim, A, D, t, 'sack'); sold = enslave(sim, A, D, t, 0.08); (war.sacked ||= []).push({ s: t.id, by: A.id });
        const slain = t.pop * rng.range(0.18, 0.4); t.pop -= slain; t.damage = 0.4; t.walls = Math.max(0, t.walls - 1);
        if (t.pop < 450) { razed = true; outcome = `${t.name} was sacked and razed.`; } else outcome = `${t.name} was sacked; ${fmt(slain)} townsfolk perished.`;
      } else {
        const sworn = D.places === 1 || sim.placesOf(D).length === 1;
        if (sworn && !submit && war.type !== 'civil' && A.overlord == null && rng.chance(D.race === 'orc' ? 0.4 : 0.75)) {
          submit = D;
          outcome = `The gates of ${t.name} were opened and ${D.name} bent the knee to ${A.name}.`;
        } else {
        spoils = plunder(sim, A, D, t, 'take'); sold = enslave(sim, A, D, t, 0.03);
        war.captured.push({ s: t.id, from: D.id, to: A.id });
        seize(sim, A, D); transfer(sim, t, A); t.lost = { realm: D.id, year: sim.year, event: war.event }; captured = true; t.walls = Math.max(0, t.walls - 1); t.damage = 0.15;
        outcome = `${t.name} was taken by ${A.name}.`;
        }
      }
    }
  } else outcome = `The assault on ${t.name} was thrown back.`;

  war.score += (winSide === 0 ? 1 : -1) * (6 + (captured || razed ? (t.capital || t.wasCapital ? 18 : 10) : 0) + edge * 4);
  const deaths = [];
  const taken = [];
  const fallen = (g, p, realm) => {
    if (!g.alive || g.captive) return;
    if (rng.chance(p)) { const wasRuler = realm.ruler === g.id; kill(sim, g, `wounds taken at ${t.name}`); deaths.push({ g, realm, wasRuler }); }
    // a beaten commander may be taken alive and held for ransom
    else if (realm === loser && realm.race !== 'undead' && winner.race !== 'undead' && rng.chance((realm.ruler === g.id ? 0.06 : 0.1) * (1 + edge * 0.5))) taken.push({ g, realm });
  };
  fallen(attWins ? gD : gA, gD === gA ? 0 : ((attWins ? gD : gA).role === 'ruler' ? 0.09 : 0.11), loser);
  fallen(attWins ? gA : gD, 0.025, winner);

  const label = (r, g) => `${r.ruler === g.id ? titleFor(r, g) : 'General'} ${fullName(g)}`;
  const names = (parts) => parts.map((p) => p.r.name).join(', ');
  const noun = kind === 'Siege' || kind === 'Fortress siege' ? 'Siege' : 'Battle';
  const dm = logistics.get(D.id);
  const aLost = aParts.reduce((s, p) => s + p.lost, 0), dLost = dParts.reduce((s, p) => s + p.lost, 0);
  const earlier = war.battles.filter((i) => sim.events[i].settlements[0] === t.id && sim.events[i].title.includes(`${noun} of `)).length;
  const title = `${earlier ? `${['Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'][earlier - 1] || 'Another'} ` : ''}${noun} of ${t.name}`;
  const id = sim.log({
    cat: 'battle', sub: kind, title,
    voice: { winner: winner.id, loser: loser.id, general: (attWins ? gA : gD)?.id, host: attWins ? nA : nD },
    text: `At ${place}, ${label(A, gA)} led ${fmt(nA)} warriors against ${fmt(nD)} defenders under ${label(D, gD)}. ${winner.name} carried the day.${turned ? ` The sorcery of ${mageName(turned.c)} decided it.` : ''} ${outcome}${deaths.length ? ` ${deaths.map((q) => `${label(q.realm, q.g)} was slain`).join(' and ')}.` : ''}${taken.length ? ` ${taken.map((q) => `${label(q.realm, q.g)} was taken captive`).join(' and ')}.` : ''}`,
    x, y, settlements: [t.id], realms: [...new Set([...aParts, ...dParts].map((p) => p.r.id))], causes: [war.event], importance: nA + nD > 9000 || captured && t.wasCapital ? 4 : 2, route: c.travel.path,
    fields: [['War', war.name], ['Theme', kind], ['Victor', winner.name], ['Result', outcome], ...sorcery.fields, ...(turned ? [['Decided by', mageName(turned.c)]] : []), ...(storm ? [['Storm', 'The attacking fleet was scattered on the crossing']] : []), ...(spoils ? [['Plunder', `${fmt(spoils)} crowns`]] : []), ...(sold ? [['Carried off as slaves', `${fmt(sold.n)} people; the crown paid a bounty of ${fmt(sold.gold)} crowns`]] : []), ...(taken.length ? [['Held for ransom', taken.map((q) => label(q.realm, q.g)).join(', ')]] : [])],
    tables: [{ title: 'The armies', head: ['', 'Attacker', 'Defender'], rows: [['Realms', names(aParts), names(dParts)], ['Commander', label(A, gA), label(D, gD)], ['Stationed there', '—', fmt(posted)], ['Marched from', drawnText(drawn.get(A.id)), drawnText(drawn.get(D.id))], ['Journey', c.text, dm ? dm.text : 'Garrison only'], ['Supply', c.supply, dm ? dm.supply : 'Behind its own walls'], ['Lost on the way', fmt(aLost), fmt(dLost)], ['Soldiers', fmt(nA), fmt(nD)], ['Losses', fmt(lossA), fmt(lossD)], ['Survivors', fmt(nA - lossA), fmt(nD - lossD)]] }],
  });
  war.battles.push(id);
  for (const q of sorcery.list) {
    q.c.mage.fought = sim.year;
    noted(q.c, id);
    if (t.realm === q.c.realm) q.c.mage.at = t.id;
    battleRisk(sim, q.c, (q.side === 0) !== attWins, id);
    danger(sim, q.c, { got: 'battle', where: t.name, event: id, chance: (q.side === 0) !== attWins ? 0.1 : 0.03 });
  }
  for (const q of taken) { capture(sim, q.g, q.realm, winner, id); inCaptivity(sim, q.g, winner, t.name, id); }
  // those who commanded and came through it carry the day with them; losing a commander tells on the war
  for (const [g, won] of gA === gD ? [[gA, attWins]] : [[gA, attWins], [gD, !attWins]]) {
    if (g.alive && !g.captive) afterBattle(sim, g, { won, where: t.name, event: id, foe: (won ? loser : winner).name });
    else if (!g.alive) war.score += g === gA ? -3 : 3;
  }
  t.lastHarm = { event: id, year: sim.year };
  sim.remember(winner, 'victory', id); sim.remember(loser, 'defeat', id);
  winner.prestige += 3; loser.stability -= 4; loser.legitimacy -= 3; winner.legitimacy += 1.5;
  if (razed) destroy(sim, t, { cause: `the war with ${A.name}`, event: id, obliterate: false });
  else if (captured) t.lastHarm = { event: id, year: sim.year };
  sim.deathSites.push({ x, y, dead: lossA + lossD, year: sim.year, event: id, sea: t.race === 'merfolk' });
  if (attWins && A.race !== 'elf' && A.race !== 'fae' && sim.world.biome[t.cell] !== B.SHALLOW && t.forest?.length && rng.chance(D.race === 'elf' || D.race === 'fae' ? 0.4 : 0.14)) {
    const burning = t.forest.filter((i) => isForestBiome(sim.world.biome[i]));
    if (burning.length >= 3) {
      const fire = ignite(sim, rng.pick(burning), { size: rng.int(8, 50), cause: `war camps and fire-arrows of ${A.name}`, causes: [id], culprit: A });
      if (fire != null && (D.race === 'elf' || D.race === 'fae')) { const g = grievance(sim, D, A, 30, 'forest'); g.event = fire; }
    }
  }
  if (submit && war.active && submit.alive) {
    submit.overlord = A.id;
    const idx = war.att.includes(submit.id) ? 0 : 1;
    if ((idx === 0 ? war.att[0] : war.def[0]) === submit.id) endWar(sim, war, 1 - idx, 'surrender', id);
    else { (idx === 0 ? war.att : war.def).splice((idx === 0 ? war.att : war.def).indexOf(submit.id), 1); (war.left || (war.left = [])).push({ id: submit.id, side: idx }); }
    for (const o of sim.aliveRealms()) if (o !== A) submit.truce[o.id] = sim.year + 8;
    submit.truce[A.id] = sim.year + 25; A.truce[submit.id] = sim.year + 25;
    submit.overlord = A.id;
  }
  for (const q of deaths) {
    if (!q.wasRuler) continue;
    const idx = war.att.includes(q.realm.id) ? 0 : 1;
    const isLeader = (idx === 0 ? war.att[0] : war.def[0]) === q.realm.id;
    succession(sim, q.realm, q.g, id);
    if (isLeader && war.active && war.type !== 'crusade') {
      const winning = (idx === 0 ? war.score : -war.score) > 28;
      endWar(sim, war, winning ? null : 1 - idx, `the death of ${fullName(q.g)} in battle`, id);
    }
  }
  return true;
}

export function wage(sim) {
  const { rng } = sim;
  for (const r of sim.aliveRealms()) {
    r.losses *= 0.86;
    if (!activeWarsOf(sim, r).length) r.exhaustion = Math.max(0, r.exhaustion - 3.5);
  }
  for (const war of sim.wars.slice()) {
    if (!war.active || war.start === sim.year && rng.chance(0.25)) continue;
    const n = war.type === 'crusade' ? 1 + (rng.chance(0.4) ? 1 : 0) : 1 + (war.great ? 1 : 0) + (rng.chance(0.25) ? 1 : 0);
    let fought = 0;
    for (let k = 0; k < n && war.active; k++) {
      if (!checkSides(sim, war)) break;
      const power = (side) => side.reduce((t, i) => t + soldiersOf(sim, sim.realms[i]), 0);
      const a = power(war.att), d = power(war.def);
      const p = clamp(a / (a + d + 1), 0.22, 0.78);
      const side = rng.chance(p) ? 0 : 1;
      if (battle(sim, war, side) || (war.active && battle(sim, war, 1 - side))) fought++;
      if (war.active) checkSides(sim, war);
    }
    if (!war.active) continue;
    // a war for one town ends when it falls, or when it is razed
    if (war.aim != null) {
      const q = sim.settlements[war.aim];
      if (q.state !== 'alive') { endWar(sim, war, null, 'the town it was fought for is no more'); continue; }
      if (war.att.includes(q.realm)) { endWar(sim, war, 0, 'the town it came for was taken'); continue; }
    }
    war.quiet = fought ? 0 : (war.quiet || 0) + 1;
    war.exhaustion[0] += 3.4; war.exhaustion[1] += 3;
    for (const id of war.att) { const r = sim.realms[id]; r.exhaustion = Math.min(60, r.exhaustion + 3.6); } // the war chest is paid in finance.js
    for (const id of war.def) { const r = sim.realms[id]; r.exhaustion = Math.min(60, r.exhaustion + 3); }
    if (war.type === 'crusade') {
      if (war.quiet >= 6) endWar(sim, war, null, 'the armies of the living could not reach the dead');
      continue;
    }
    const years = sim.year - war.start;
    const [ea, ed] = war.exhaustion;
    // how long a side holds out depends on who leads it
    const grit = (side) => (sim.realms[side[0]] ? temperOf(sim, sim.realms[side[0]]).hold : 0);
    if (war.score > 22 && (ed > 38 + grit(war.def) || war.score > 62)) endWar(sim, war, 0, 'surrender');
    else if (war.score < -22 && (ea > 36 + grit(war.att) || war.score < -58)) endWar(sim, war, 1, 'surrender');
    else if ((ea > 52 && ed > 52) || years >= 11 || war.quiet >= 3) endWar(sim, war, null, war.quiet >= 3 ? 'neither side could bring an army to bear' : 'mutual exhaustion');
  }
}

function checkSides(sim, war) {
  if (!war.active) return false;
  for (const side of [war.att, war.def]) {
    for (const id of side.slice()) {
      const r = sim.realms[id];
      if (r.alive && !sim.placesOf(r).length) {
        // conquered in this war: the war is the cause, not whatever last burned one of its towns long ago
        const m = sim.recall(r, 'lastLoss', 3);
        const victor = sim.realms[(side === war.att ? war.def : war.att)[0]];
        r.memory.defeat = sim.recall(r, 'defeat', 3) || { event: m?.event ?? war.event, year: sim.year };
        fallRealm(sim, r, `It was conquered in the ${war.name}${victor ? ` by ${victor.name} and its allies` : ''}.`, m?.event ?? war.event);
        if (!war.active) return false;
      }
    }
  }
  return war.active;
}

export function dropFromWars(sim, realm, eventId) {
  for (const war of sim.wars) {
    if (!war.active) continue;
    for (const [i, side] of [war.att, war.def].entries()) {
      const k = side.indexOf(realm.id);
      if (k < 0) continue;
      side.splice(k, 1);
      (war.left || (war.left = [])).push({ id: realm.id, side: i });
      if (!side.length) endWar(sim, war, 1 - i, realm.alive ? `${realm.name} abandoned the field` : 'total conquest', eventId, realm);
    }
  }
}

export function endWar(sim, war, winSide, how, causeEvent = null, vanished = null) {
  const { rng } = sim;
  if (!war.active) return;
  war.active = false; war.end = sim.year; war.winner = winSide;
  const winners = winSide == null ? [] : (winSide === 0 ? war.att : war.def).map((i) => sim.realms[i]);
  let losers = winSide == null ? [] : (winSide === 0 ? war.def : war.att).map((i) => sim.realms[i]);
  if (winSide != null && !losers.length) losers = (war.left || []).filter((q) => q.side !== winSide).map((q) => sim.realms[q.id]);
  if (vanished && !losers.includes(vanished)) losers.unshift(vanished);
  const W = winners[0], L = losers[0];
  const gains = [], losses = [];
  if (winSide == null) {
    let returned = 0;
    for (const c of war.captured) {
      const s = sim.settlements[c.s], from = sim.realms[c.from];
      if (s.state === 'alive' && s.realm === c.to && from.alive && rng.chance(0.6)) { transfer(sim, s, from); s.unrest = 5; returned++; }
    }
    gains.push('Nothing was gained'); losses.push(returned ? `${returned} captured settlement${returned > 1 ? 's were' : ' was'} handed back` : 'Only the dead were lost');
  } else if (W && L) {
    // the loser hands back what it took
    for (const c of war.captured) {
      const s = sim.settlements[c.s];
      if (s.state === 'alive' && s.realm === c.to && losers.some((r) => r.id === c.to) && sim.realms[c.from].alive) { transfer(sim, s, sim.realms[c.from]); s.unrest = 5; }
    }
    const taken = war.captured.map((c) => sim.settlements[c.s]).filter((s) => s.state === 'alive' && winners.some((r) => r.id === s.realm));
    if (taken.length) { gains.push(`Keeps ${[...new Set(taken.map((s) => s.name))].join(', ')}`); losses.push(`Loses ${[...new Set(taken.map((s) => s.name))].join(', ')}`); }
    if (L.alive) {
      const internal = war.type === 'civil' || war.type === 'independence';
      const rebelCrushed = internal && W.id === war.att[0] && winSide === 0 && (war.type === 'independence' || war.score > 30);
      if (rebelCrushed && L.race === W.race) {
        const n = sim.placesOf(L).length;
        gains.push(`Reabsorbs all ${n} rebel settlement${n === 1 ? '' : 's'}`); losses.push('Ceases to exist');
        fallRealm(sim, L, `Its rebellion was put down by ${W.name}.`, war.event, { heir: W });
      } else if (war.type === 'succession' && W.id === war.att[0] && L.id === war.def[0] && L.race === W.race && L.race !== 'undead') {
        // the claimant has won: the crown passes to it, or its candidate rules as a vassal
        const nL = sim.placesOf(L).length, nW = sim.placesOf(W).length;
        if (nL <= Math.max(2, nW * 0.5)) {
          gains.push(`Wins the crown of ${L.name} and all ${nL} of its settlements`); losses.push('Its crown passes to the victor');
          fallRealm(sim, L, `Its crown passed to ${W.name} after the ${war.name}.`, war.event, { heir: W });
        } else {
          const puppet = newCharacter(sim, L.race, { realm: L.id, house: sim.ruler(W)?.house });
          const old = sim.ruler(L);
          if (old && old.alive) old.role = 'deposed';
          crown(sim, L, puppet); L.legitimacy = 45; L.overlord = W.id; leaveAlliance(sim, L, null);
          gains.push(`Seats ${fullName(puppet)} on the throne of ${L.name} as a vassal`); losses.push(`Its ruler is replaced by ${fullName(puppet)}, a kinsman of the victor`);
        }
      } else if (!internal) {
        const margin = Math.abs(war.score);
        const places = sim.placesOf(L);
        const cap = sim.capital(W);
        if (margin > 30 && cap && places.length > 1 && L.race !== 'undead') {
          // only land the victor can actually hold: same element, and within a short campaign
          const sameSea = (L.race === 'merfolk') === (W.race === 'merfolk');
          const cede = places.filter((s) => !s.capital && sameSea).map((s) => ({ s, ...nearestOwn(sim, W, s) })).filter((o) => o.d < 700).sort((a, b) => a.d - b.d).slice(0, 6)
            .filter((o) => { const m = campaign(sim, W, o.from, o.s, 200); return m.ok && m.days < 45; }).slice(0, margin > 55 ? 3 : 1);
          if (cede.length) {
            for (const o of cede) { transfer(sim, o.s, W); o.s.lost = { realm: L.id, year: sim.year, event: war.event }; }
            gains.push(`Is ceded ${cede.map((o) => o.s.name).join(', ')}`); losses.push(`Cedes ${cede.map((o) => o.s.name).join(', ')}`);
          }
        }
        const tribute = Math.round(L.treasury * clamp(0.25 + margin / 150, 0.25, 0.75));
        if (tribute > 5) { transferGold(sim, L, W, tribute, 'tribute'); gains.push(`Receives ${tribute} crowns in reparations`); losses.push(`Pays ${tribute} crowns in reparations`); }
        if (margin > 24 && L.overlord == null && W.overlord !== L.id && soldiersOf(sim, L) < soldiersOf(sim, W) * 0.55 && L.race !== 'undead' && rng.chance(0.4)) {
          L.overlord = W.id; leaveAlliance(sim, L, null);
          gains.push(`Takes ${L.name} as a vassal`); losses.push('Becomes a vassal');
        }
      } else { gains.push(war.type === 'independence' && winSide === 1 ? 'Independence is recognised' : 'Its claim stands'); losses.push('Abandons its claim'); }
      if (L.alive) { L.stability -= 12; L.legitimacy -= 14; grievance(sim, L, W, 20, 'conquest'); }
    } else { gains.push(`${L.name} is destroyed`); losses.push('Ceases to exist'); }
    W.prestige += 12; W.stability = Math.min(100, W.stability + 7); W.legitimacy = Math.min(100, W.legitimacy + 10);
  } else if (W) { gains.push('Holds the field'); losses.push('The enemy is gone'); }
  for (const a of war.att) for (const d of war.def) {
    sim.realms[a].truce[d] = sim.year + 12; sim.realms[d].truce[a] = sim.year + 12;
    addOpinion(sim, sim.realms[a], sim.realms[d], -6);
  }
  const everyone = [...new Set([...war.att, ...war.def, ...(war.left || []).map((q) => q.id)])];
  const totalDead = Object.values(war.dead).reduce((a, b) => a + b, 0);
  const crusadeWon = war.type === 'crusade' && winSide != null;
  const text = winSide == null
    ? `The ${war.name} ended without a victor, by ${how}. ${fmt(totalDead)} soldiers had died.`
    : `The ${war.name} ended in ${how}. ${W ? W.name : 'The victors'} triumphed over ${L ? L.name : 'their foes'}.${crusadeWon && war.att.includes(W?.id) ? ' The dead lie quiet once more.' : ''} ${fmt(totalDead)} soldiers had died.`;
  const id = sim.log({
    cat: 'peace', sub: winSide == null ? 'white' : 'victory', title: `End of the ${war.name}`, text,
    voice: { winner: W?.id, loser: L?.id },
    x: sim.events[war.event].x, y: sim.events[war.event].y, realms: everyone, causes: [war.event, causeEvent, war.battles[war.battles.length - 1]], importance: war.great ? 5 : 4,
    fields: [['War', war.name], ['Lasted', `${sim.year - war.start} year${sim.year - war.start === 1 ? '' : 's'}`], ['Ended by', how], ['Victor', winSide == null ? 'None' : winners.map((r) => r.name).join(', ') || 'None'], ['Defeated', winSide == null ? 'None' : losers.map((r) => r.name).join(', ') || 'None'], ['Victor gains', gains.join('; ') || 'Honour alone'], ['Loser forfeits', losses.join('; ') || 'Honour alone'], ['Battles fought', String(war.battles.length)], ['Soldiers dead', fmt(totalDead)]],
    tables: [{ title: 'Casualties', head: ['Realm', 'Soldiers at outbreak', 'Dead'], rows: Object.keys(war.initial).map((i) => [sim.realms[i].name, fmt(war.initial[i].soldiers), fmt(war.dead[i] || 0)]) }],
  });
  war.endEvent = id;
  for (const r of losers) if (r.alive) sim.remember(r, 'defeat', id);
  for (const r of winners) sim.remember(r, 'victory', id);
}
