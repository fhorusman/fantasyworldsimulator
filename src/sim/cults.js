// Stage 31: demon cults. A cult starts in a named leader in a place where people have reason to turn: famine, an uprising
// put down, a plague, corruption at court, a feud that left kin dead. Its recruits are named people, each with the reason
// they joined read from their own record (a disgrace, an exile, a dead kinsman) or from the land's (famine, taxes).
// A cult hides, may be exposed, tolerated or crushed, and a large one in a weak realm can take it. Own stream `cults:<seed>`.
import { RNG } from '../core/rng.js';
import { RACES } from './defs.js';
import * as folk from './folk.js';
import { SIN } from './sins.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const MAX_ACTIVE = 5, MAX_NAMED = 8, TAKE_SIZE = 150;
// the face each sin shows the world, and who it recruits
export const FACES = {
  pride: { face: 'secret noble order', rite: 'a crowning in the dark', tell: 'forged lineages', bias: ['proud', 'ambitious'] },
  greed: { face: 'counting-house circle', rite: 'a sealed bargain', tell: 'sudden fortunes', bias: ['greedy', 'shrewd'] },
  wrath: { face: 'blood brotherhood', rite: 'a vow of vengeance', tell: 'feuds', bias: ['cruel', 'stubborn'] },
  envy: { face: 'whisper society', rite: 'an effigy of a rival', tell: 'sabotage', bias: ['cunning', 'ambitious'] },
  lust: { face: 'masked salon', rite: 'a devotion revel', tell: 'scandalous marriages', bias: ['charismatic', 'cunning'] },
  gluttony: { face: 'hunger feast', rite: 'the endless table', tell: 'vanishing stores', bias: ['greedy', 'cruel'] },
  sloth: { face: 'dream sleepers', rite: 'the long sleep', tell: 'idle fields', bias: ['cautious', 'patient'] },
};
export const SIN_KEYS = Object.keys(FACES);
// why a land breeds a cult of this sin
const BY_REASON = { famine: ['gluttony', 'sloth'], injustice: ['wrath', 'envy'], plague: ['sloth', 'lust'], taxes: ['greed', 'envy'], corruption: ['pride', 'greed', 'lust'], grief: ['wrath', 'sloth'] };

export function initCults(sim) {
  sim.cults = { rng: new RNG(`cults:${sim.world.seed}`), list: [], tally: { founded: 0, recruits: 0, exposed: 0, tolerated: 0, crushed: 0, scattered: 0, takeovers: 0, overthrown: 0, herald: 0 }, why: {} };
}

const F = (sim) => sim.folk, alive = (sim, p) => folk.isAlive(sim, p), nm = (p) => folk.fullName(p);
const townOf = (sim, p) => sim.settlements[p.town];
const realmOfTown = (sim, t) => (t && t.realm != null && sim.realms[t.realm]?.alive ? sim.realms[t.realm] : null);
const active = (sim) => sim.cults.list.filter((c) => c.state !== 'ended');

function log(sim, c, { title, text, at, realms = [], importance = 2, fields = [] }) {
  const id = sim.log({ cat: 'religion', sub: 'cult', title, text, x: at?.x, y: at?.y, realms: realms.filter((v) => v != null), settlements: at?.id != null && at.type ? [at.id] : [], importance, fields: [['Sin', SIN[c.sin].name], ...fields] });
  c.history.push(id); c.lastEvent = id;
  return id;
}

// the land's reasons to join, read from what has happened there
function landReasons(sim, realm, town) {
  const out = [];
  if (sim.recall(realm, 'famine', 15)) out.push('famine');
  if (sim.recall(realm, 'uprising', 20)) out.push('injustice');
  if (sim.recall(realm, 'plague', 15)) out.push('plague');
  if ((realm.tax ?? 1) > 1.3) out.push('taxes');
  if (realm.corruption > 50) out.push('corruption');
  if (town && town.unrest > 55) out.push('injustice');
  return out;
}
const WORDS = {
  famine: 'after the famine', injustice: 'after the uprising was put down', plague: 'after the plague', taxes: 'under the heavy taxes', corruption: 'sickened by the corrupt court', grief: 'in grief for a murdered kinsman',
  cast: 'after being cast out of a post', exile: 'driven from home', debt: 'after a debt was broken', want: 'from want',
};
// a person's own reason, from their own life: grief for a feud death, a disgrace, an exile, a broken debt
function ownReason(sim, p) {
  const P = F(sim).people;
  if ((p.kin || []).some((k) => { const q = P[k.id]; return q && !q.alive && /feud/.test(q.cause || ''); })) return 'grief';
  if (p.disgraced) return 'cast';
  if (p.exile != null) return 'exile';
  if (sim.ties && (p.ties || []).some((id) => { const t = sim.ties.list[id]; return t.kind === 'rivalry' && t.how === undefined && t.why?.includes('debt'); })) return 'debt';
  return null;
}

// ---- founding ------------------------------------------------------------------------------------------------
function found(sim) {
  const C = sim.cults, rng = C.rng;
  if (active(sim).length >= MAX_ACTIVE || !sim.folk?.started) return;
  const rs = sim.aliveRealms().filter((r) => r.race !== 'undead');
  for (let k = 0; k < 3; k++) {
    const realm = rng.pick(rs);
    if (!realm || active(sim).some((c) => c.realm === realm.id)) continue;
    const places = sim.placesOf(realm).filter((s) => s.pop > 150);
    if (!places.length) continue;
    const town = places.reduce((b, s) => (s.unrest > b.unrest ? s : b), places[0]);
    const reasons = landReasons(sim, realm, town);
    if (!reasons.length || !rng.chance(0.004 * reasons.length)) continue;
    const why = rng.pick(reasons);
    // a living sovereign's sin draws the cult to it
    const S = sim.demon?.sovereign, herald = S && S.sin && rng.chance(0.5);
    const sin = herald ? S.sin : rng.pick(BY_REASON[why]);
    const leader = folk.person(sim, { town, role: 'cultleader', faith: town.religion, bias: FACES[sin].bias, age: null });
    if (!leader) continue;
    const c = { id: C.list.length, sin, leader: leader.id, seat: town.id, realm: realm.id, founded: sim.year, state: 'hidden', size: rng.int(5, 14), members: [], why, history: [], lastEvent: null, ended: null, how: null, herald: !!herald, rule: null };
    C.list.push(c); C.tally.founded++; if (herald) C.tally.herald++; C.why[why] = (C.why[why] || 0) + 1;
    leader.cult = c.id;
    const f = FACES[sin];
    const id = log(sim, c, { title: `${nm(leader)} gathers a ${f.face} in ${town.name}`, at: town, realms: [realm.id], importance: 2,
      text: `${folk.titleOf(leader)} ${nm(leader)} began to meet in secret with a few of the discontented of ${town.name}, ${WORDS[why]}. They keep ${f.rite} and swear to say nothing.${herald ? ` They speak of the ${S.title.toLowerCase()} of ${SIN[sin].name} as their coming master.` : ''}`,
      fields: [['Leader', nm(leader)], ['Seat', town.name], ['Reason', WORDS[why]], ['Rite', f.rite]] });
    folk.deed(sim, leader, `Gathered a ${f.face} in ${town.name}.`, id);
    return;
  }
}

// ---- recruits ------------------------------------------------------------------------------------------------
function recruit(sim, c) {
  const C = sim.cults, rng = C.rng, seat = sim.settlements[c.seat], leader = F(sim).people[c.leader];
  if (c.members.length >= MAX_NAMED) return;
  const realm = sim.realms[c.realm];
  const taken = new Set([c.leader, ...c.members.map((m) => m.id)]);
  let pick = null, why = null;
  // a person already in the record who has cause to turn
  for (const p of F(sim).people) {
    if (taken.has(p.id) || p.cult != null || !alive(sim, p) || dist(townOf(sim, p), seat) > 260) continue;
    const r = ownReason(sim, p);
    if (r && rng.chance(0.5)) { pick = p; why = r; break; }
  }
  if (!pick) {
    const rs = landReasons(sim, realm, seat);
    why = rs.length ? rng.pick(rs) : 'want';
    pick = folk.person(sim, { town: seat, role: 'cultist', faith: seat.religion, bias: FACES[c.sin].bias });
    if (!pick) return;
  }
  pick.cult = c.id; c.members.push({ id: pick.id, why, year: sim.year }); C.tally.recruits++; C.why[why] = (C.why[why] || 0) + 1;
  c.size += rng.int(4, 18);
  const id = log(sim, c, { title: `${nm(pick)} joins the ${FACES[c.sin].face} of ${nm(leader)}`, at: townOf(sim, pick), realms: [realm.id], importance: 1,
    text: `${nm(pick)} of ${townOf(sim, pick).name} joined the secret ${FACES[c.sin].face} of ${nm(leader)}, ${WORDS[why]}.`,
    fields: [['Joined', nm(pick)], ['Reason', WORDS[why]], ['Circle', `${FACES[c.sin].face} of ${nm(leader)}`]] });
  folk.deed(sim, pick, `Joined the ${FACES[c.sin].face} of ${nm(leader)} ${WORDS[why]}.`, id);
}

// ---- exposure and answers ------------------------------------------------------------------------------------
function expose(sim, c) {
  const C = sim.cults, rng = C.rng, realm = sim.realms[c.realm], leader = F(sim).people[c.leader], seat = sim.settlements[c.seat];
  c.state = 'exposed'; c.exposed = sim.year; C.tally.exposed++;
  log(sim, c, { title: `The ${FACES[c.sin].face} of ${nm(leader)} is exposed`, at: seat, realms: [realm.id], importance: 3,
    text: `Word reached the court of ${realm.name} that ${folk.titleOf(leader)} ${nm(leader)} leads a secret ${FACES[c.sin].face} of about ${c.size} in ${seat.name}, with ${c.members.length} known by name. The tell was ${FACES[c.sin].tell}.`,
    fields: [['Leader', nm(leader)], ['Followers', String(c.size)], ['Named members', String(c.members.length)], ['Tell', FACES[c.sin].tell]] });
  c.answerAt = sim.year + rng.int(1, 4);
}
function answer(sim, c) {
  const C = sim.cults, rng = C.rng, realm = sim.realms[c.realm], ruler = sim.ruler(realm), leader = F(sim).people[c.leader], seat = sim.settlements[c.seat];
  const lenient = ruler && (ruler.traits.includes('greedy') || ruler.traits.includes('merciful'));
  const weak = realm.stability < 35;
  if (weak || (lenient && rng.chance(0.5))) {
    c.state = 'tolerated'; C.tally.tolerated++;
    log(sim, c, { title: `The court of ${realm.name} shelters the ${FACES[c.sin].face}`, at: seat, realms: [realm.id], importance: 2,
      text: `${weak ? `The court of ${realm.name} was too shaken to act against` : `${lenient && ruler.traits.includes('greedy') ? 'Gifts reached' : 'The ruler of'} ${realm.name} looked away from`} the ${FACES[c.sin].face} of ${nm(leader)}. It grows in the open dark.`, fields: [['Leader', nm(leader)], ['Followers', String(c.size)]] });
    return;
  }
  // an inquisition: members die, the leader is taken or slips away
  const named = c.members.map((m) => F(sim).people[m.id]).filter((p) => alive(sim, p));
  let dead = 0;
  for (const p of named) if (rng.chance(0.45)) { folk.killPerson(sim, p, 'put to death as a cultist'); dead++; }
  const taken = rng.chance(0.55) && alive(sim, leader);
  if (taken) folk.killPerson(sim, leader, 'burned as the head of a cult');
  c.size = Math.round(c.size * (taken ? 0.15 : 0.45));
  if (taken || c.size < 8) { c.state = 'ended'; c.ended = sim.year; c.how = 'crushed'; C.tally.crushed++; }
  else { c.state = 'hidden'; C.tally.scattered++; c.members = c.members.filter((m) => alive(sim, F(sim).people[m.id])); }
  log(sim, c, { title: c.state === 'ended' ? `The ${FACES[c.sin].face} of ${nm(leader)} is crushed` : `The ${FACES[c.sin].face} of ${nm(leader)} scatters`, at: seat, realms: [realm.id], importance: 3,
    text: `${realm.name} set its inquisitors on the ${FACES[c.sin].face} in ${seat.name}. ${dead} named members were put to death${taken ? `, and ${nm(leader)} was burned` : `, but ${nm(leader)} slipped away with the rest`}.${c.state === 'ended' ? ' The circle is no more.' : ' It will meet again.'}${dead + (taken ? 1 : 0) ? '' : ''}`,
    fields: [['Put to death', String(dead + (taken ? 1 : 0))], ['Followers left', String(c.size)]] });
  if (c.state === 'ended') for (const m of c.members) { const p = F(sim).people[m.id]; if (p) p.cult = null; }
}

// ---- takeover and rule ---------------------------------------------------------------------------------------
function takeover(sim, c) {
  const C = sim.cults, rng = C.rng, realm = sim.realms[c.realm], leader = F(sim).people[c.leader], seat = sim.settlements[c.seat];
  if (sim.cults.list.some((x) => x.state === 'ruling' && x.realm === c.realm)) return;
  const route = realm.stability < 30 ? 'a rising in the hungry towns' : realm.legitimacy < 45 ? 'a coup in the palace' : 'a corrupted court';
  c.state = 'ruling'; c.rule = { since: sim.year, open: sim.year + rng.int(5, 15), route }; C.tally.takeovers++;
  realm.cultRule = c.id;
  const cap = sim.capital(realm);
  log(sim, c, { title: `The ${FACES[c.sin].face} of ${nm(leader)} takes ${realm.name}`, at: cap || seat, realms: [realm.id], importance: 5,
    text: `By ${route}, the ${FACES[c.sin].face} of ${folk.titleOf(leader)} ${nm(leader)} now holds ${realm.name}. The court looks as it did. The laws begin to follow ${SIN[c.sin].name.toLowerCase()}.${c.herald ? ' The cult calls itself the herald of the sovereign.' : ''}`,
    fields: [['Leader', nm(leader)], ['By', route], ['Followers', String(c.size)], ['Realm', realm.name]] });
}
function rule(sim, c) {
  const C = sim.cults, rng = C.rng, realm = sim.realms[c.realm];
  if (!realm.alive) { c.state = 'ended'; c.ended = sim.year; c.how = 'the realm fell'; realm.cultRule = null; return; }
  realm.corruption = Math.min(90, realm.corruption + 0.8);
  if (c.sin === 'wrath') realm.exhaustion = Math.min(10, (realm.exhaustion || 0) + 0.02);
  if (c.sin === 'sloth') realm.stability = Math.max(0, realm.stability - 0.15);
  const leader = F(sim).people[c.leader], seat = sim.settlements[c.seat];
  if (c.rule.open === sim.year) { // the secret rule ends: neighbours learn of it
    c.rule.opened = true;
    const cap = sim.capital(realm);
    for (const r of sim.aliveRealms()) if (r.id !== realm.id && cap && sim.capital(r) && dist(cap, sim.capital(r)) < 600) sim.addOpinion(r, realm, -10);
    log(sim, c, { title: `The rule of the ${FACES[c.sin].face} over ${realm.name} is laid bare`, at: cap || seat, realms: [realm.id], importance: 4,
      text: `After ${sim.year - c.rule.since} years of secret rule, ${realm.name} stands exposed as the seat of a ${FACES[c.sin].face}. Neighbours speak of a cleansing.`, fields: [['Leader', nm(leader)], ['Years of secret rule', String(sim.year - c.rule.since)]] });
  }
  const odds = 0.012 + (c.rule.opened ? 0.025 : 0) + Math.max(0, 50 - realm.stability) / 600;
  if (rng.chance(odds)) {
    c.state = 'ended'; c.ended = sim.year; c.how = 'overthrown'; C.tally.overthrown++; realm.cultRule = null;
    realm.stigma = { year: sim.year, cult: c.id };
    realm.corruption *= 0.6; realm.legitimacy = Math.max(10, (realm.legitimacy || 50) - 8);
    if (alive(sim, leader)) folk.killPerson(sim, leader, 'cast down with the cult');
    log(sim, c, { title: `The ${FACES[c.sin].face} in ${realm.name} is overthrown`, at: sim.capital(realm) || seat, realms: [realm.id], importance: 4,
      text: `After ${sim.year - c.rule.since} years the ${FACES[c.sin].face} fell from ${realm.name}, ${c.rule.opened ? 'cast down by neighbours and its own people' : 'undone from within'}. ${nm(leader)} died with it. The realm will carry the stain.`, fields: [['Years of rule', String(sim.year - c.rule.since)]] });
    for (const m of c.members) { const p = F(sim).people[m.id]; if (p) p.cult = null; }
  }
}
// a realm held by an open cult: neighbours may take it as a cause of war (read by causes.js)
export function cultRuling(sim, D) {
  if (!sim.cults || D.cultRule == null) return null;
  const c = sim.cults.list[D.cultRule];
  return c && c.state === 'ruling' && c.rule.opened ? c : null;
}

export function year(sim) {
  if (!sim.cults || !sim.folk?.started) return;
  const C = sim.cults, rng = C.rng;
  found(sim);
  for (const c of C.list) {
    if (c.state === 'ended') continue;
    const realm = sim.realms[c.realm], leader = F(sim).people[c.leader];
    if (!realm.alive) { c.state = 'ended'; c.ended = sim.year; c.how = 'the realm fell'; continue; }
    if (!alive(sim, leader)) { // the leader dies: the circle scatters unless it rules
      if (c.state !== 'ruling') { c.state = 'ended'; c.ended = sim.year; c.how = 'its leader died'; C.tally.scattered++; continue; }
    }
    if (c.state === 'ruling') { rule(sim, c); continue; }
    if (rng.chance(c.state === 'tolerated' ? 0.3 : 0.2)) recruit(sim, c);
    if (rng.chance(0.2)) c.size = Math.min(3000, Math.round(c.size * (c.state === 'tolerated' ? 1.06 : 1.03)) + 1);
    if (c.state === 'hidden' && rng.chance(0.012 + c.size / 5000)) expose(sim, c);
    else if (c.state === 'exposed' && sim.year >= c.answerAt) answer(sim, c);
    // a large circle in a weak realm may take it
    if ((c.state === 'hidden' || c.state === 'tolerated') && c.size >= TAKE_SIZE && c.members.length >= 3 && sim.year - c.founded >= 15 && (realm.stability < 45 || realm.legitimacy < 45) && rng.chance(0.02)) takeover(sim, c);
    // a dying faith in the land feeds it; a circle with no one left fades
    if (c.size < 4) { c.state = 'ended'; c.ended = sim.year; c.how = 'faded'; }
  }
}
