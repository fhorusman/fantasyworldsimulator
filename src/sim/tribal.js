// Rule by strength (clans, pack-clans and hordes). Every five years the tribes hold a great gathering:
// their renowned champions fight one another for the right to challenge the leader, and beating the
// leader is the rightful way to take the seat. If a leader dies between gatherings, a council of elders
// rules for a short while: it names the successor when one champion clearly stands above the rest, and
// otherwise calls an emergency gathering. A leader with crippling faults can be challenged at any time.
// Loosely after Gaelic tanistry, where kin elected a successor and the choice was often settled by combat.
import { danger } from './body.js';
import { clamp } from '../core/rng.js';
import { RACES, GOVS } from './defs.js';
import { TRAITS } from './traits.js';
import { newCharacter, crown, kill, titleFor, fullName } from './realms.js';
import { cripple } from './rulers.js';

export const GATHER_EVERY = 5;
export const ruledByStrength = (realm) => !!GOVS[realm.gov].trial && realm.race !== 'undead';

const has = (c, ...list) => !!c.traits && list.some((k) => c.traits.includes(k));
const noted = (c, id) => { (c.record ||= []).push(id); return id; };
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const championName = (c) => `${fullName(c)}${c.tribe ? ` of ${c.tribe}` : ''}`;

// how hard someone fights: skill, the vigour of their age, renown, and faults that weaken them
export function might(sim, c) {
  const a = (sim.year - c.born) / RACES[c.race].life[0];
  const vigour = a < 0.16 ? 0.7 : a < 0.5 ? 1 : Math.max(0.3, 1 - (a - 0.5) * 1.7);
  let m = (0.35 + c.martial * 0.65) * vigour * (1 + Math.min(0.3, (c.renown || 0) * 0.06));
  if (has(c, 'brave')) m *= 1.08;
  if (has(c, 'timid', 'doddering')) m *= 0.85;
  if (c.traits) m *= clamp(1 - Math.max(0, cripple(c)) * 0.04, 0.6, 1.1);
  return m;
}

// the renowned warriors of the realm's tribes, topped up as they die or grow old
export function champions(sim, realm) {
  const { rng } = sim;
  const def = RACES[realm.race];
  const towns = sim.placesOf(realm).filter((s) => s.type === 'town');
  realm.champions = (realm.champions || []).filter((id) => {
    const c = sim.chars[id];
    if (c.alive && sim.age(c) >= c.deathAge) kill(sim, c, 'old age');
    return c.alive && c.realm === realm.id && c.role === 'champion';
  });
  const want = clamp(2 + Math.floor(towns.length / 3), 3, 7);
  while (realm.champions.length < want) {
    const c = newCharacter(sim, realm.race, { realm: realm.id, role: 'champion', age: rng.int(def.adult + 2, Math.max(def.adult + 3, Math.round(def.life[0] * 0.45))) });
    c.martial = clamp(c.martial + 0.12, 0, 1); c.renown = 0;
    c.tribe = towns.length ? rng.pick(towns).name : null;
    realm.champions.push(c.id);
  }
  const generals = realm.generals.map((i) => sim.chars[i]).filter((g) => g.alive);
  return [...realm.champions.map((i) => sim.chars[i]), ...generals].filter((c) => c.id !== realm.ruler);
}

function bout(sim, a, b) {
  const ma = might(sim, a) ** 2, mb = might(sim, b) ** 2;
  const w = sim.rng.chance(ma / (ma + mb)) ? a : b, l = w === a ? b : a;
  w.renown = (w.renown || 0) + 1;
  const died = sim.rng.chance(0.1);
  if (died) kill(sim, l, `wounds taken at the great gathering`);
  else danger(sim, l, { got: 'duel', chance: 0.12 });
  return { w, l, died };
}

// champions fight in pairs, strongest against weakest, until one stands
function tournament(sim, fighters) {
  let field = fighters.slice().sort((a, b) => might(sim, b) - might(sim, a)).slice(0, 8);
  const rows = [];
  let round = 1;
  while (field.length > 1) {
    const next = [];
    if (field.length % 2) next.push(field.shift()); // the strongest waits a round
    while (field.length) {
      const a = field.shift(), b = field.pop();
      const r = bout(sim, a, b);
      rows.push([`Round ${round}`, `${championName(a)} against ${championName(b)}`, fullName(r.w), r.died ? 'Killed' : 'Yielded']);
      next.push(r.w);
    }
    field = next.sort((a, b) => might(sim, b) - might(sim, a)); round++;
  }
  return { winner: field[0], rows };
}

function seat(sim, realm, c, legit) {
  realm.champions = (realm.champions || []).filter((i) => i !== c.id);
  crown(sim, realm, c);
  realm.legitimacy = clamp(legit, 30, 96);
  realm.nextGathering = sim.year + GATHER_EVERY;
}

// the leader against the champion; returns true when the champion wins
function duel(sim, realm, leader, champ) {
  // the leader chooses the ground and the champion comes worn from the bouts
  const ml = (might(sim, leader) * 1.15) ** 2, mc = (might(sim, champ) * 0.92) ** 2;
  const won = sim.rng.chance(mc / (mc + ml));
  const loser = won ? leader : champ;
  const fate = sim.rng.chance(won ? 0.45 : 0.25) ? 'killed' : 'yielded';
  if (fate === 'killed') kill(sim, loser, won ? `the challenge of ${fullName(champ)}` : `the challenge against ${fullName(leader)}`);
  else danger(sim, loser, { got: 'duel', chance: 0.25 });
  return { won, fate };
}

function settle(sim, realm, leader, champ, r) {
  if (r.won) {
    if (leader.alive) leader.role = 'former ruler';
    seat(sim, realm, champ, 72 + might(sim, champ) * 20);
    realm.stability = clamp(realm.stability + 3, 0, 100);
  } else {
    leader.renown = (leader.renown || 0) + 1;
    realm.legitimacy = clamp(realm.legitimacy + 8, 0, 100); realm.stability = clamp(realm.stability + 2, 0, 100);
  }
}

// the great gathering, every five years or at the elders' call when the seat is empty
export function gathering(sim, realm, { emergency = false, causes = [] } = {}) {
  const leader = emergency ? null : sim.ruler(realm);
  let fighters = champions(sim, realm);
  if (!fighters.length) fighters = [newCharacter(sim, realm.race, { realm: realm.id, role: 'champion' })];
  const t = tournament(sim, fighters);
  const champ = t.winner;
  const head = { cat: 'politics', sub: 'gathering', realms: [realm.id], causes };
  const table = { title: 'Bouts', head: ['Round', 'Fight', 'Winner', 'Loser'], rows: t.rows };
  realm.nextGathering = sim.year + GATHER_EVERY;
  if (!leader) {
    seat(sim, realm, champ, 66 + might(sim, champ) * 24);
    const id = sim.log({ ...head, importance: 3, title: `${fullName(champ)} wins the emergency gathering of ${realm.name}`, text: `The tribes of ${realm.name} met in haste with no one in the leader’s seat. ${fighters.length} champions fought, and ${championName(champ)} stood last and was hailed as ${titleFor(realm, champ)}.`, fields: [['Gathering', 'Emergency, called by the elders'], ['Champions', String(Math.min(8, fighters.length))], ['New leader', championName(champ)]], tables: [table] });
    sim.remember(realm, 'succession', id);
    return id;
  }
  const r = duel(sim, realm, leader, champ);
  const old = `${titleFor(realm, leader)} ${fullName(leader)}`;
  settle(sim, realm, leader, champ, r);
  const id = sim.log({ ...head, importance: r.won ? 3 : 1,
    title: r.won ? `${fullName(champ)} defeats ${fullName(leader)} at the great gathering` : `${fullName(leader)} holds the seat of ${realm.name}`,
    text: `At the great gathering of ${realm.name}, ${Math.min(8, fighters.length)} champions of the tribes fought for the right to challenge ${old}. ${championName(champ)} won through${r.won ? `, then beat the leader, who ${r.fate === 'killed' ? 'died of the wounds' : 'yielded and lived'}. By the old law the seat is now theirs.` : `, but the leader proved the stronger and ${r.fate === 'killed' ? 'the challenger died' : 'the challenger yielded'}.`}`,
    fields: [['Gathering', `Held every ${GATHER_EVERY} years`], ['Leader', old], ['Challenger', championName(champ)], ['Outcome', r.won ? 'The challenger takes the seat' : 'The leader keeps the seat'], ['Next gathering', `Year ${realm.nextGathering}`]],
    tables: [table, { title: 'The challenge', head: ['Fighter', 'Role', 'Result'], rows: [[fullName(leader), 'Leader', r.won ? (r.fate === 'killed' ? 'Killed' : 'Yielded') : 'Won'], [fullName(champ), 'Challenger', r.won ? 'Won' : r.fate === 'killed' ? 'Killed' : 'Yielded']] }] });
  if (r.won) { sim.remember(realm, 'succession', id); noted(leader, id); } else noted(leader, id);
  return id;
}

// the leader died early: the elders name a clear successor, or call the tribes together
export function elders(sim, realm, old, causes = []) {
  const fighters = champions(sim, realm).sort((a, b) => might(sim, b) - might(sim, a));
  const oldName = old ? `${titleFor(realm, old)} ${fullName(old)}` : 'The leader';
  const how = old?.cause || 'unknown causes';
  const [top, next] = fighters;
  const clear = top && (!next || might(sim, top) >= might(sim, next) * 1.2);
  if (clear) {
    seat(sim, realm, top, 58 + might(sim, top) * 22);
    const id = sim.log({ cat: 'politics', sub: 'elders', importance: 2, realms: [realm.id], causes, title: `The elders of ${realm.name} name ${fullName(top)}`, text: `${oldName} died of ${how} before the next gathering. The elders ruled for a season, and since no champion could match ${championName(top)}, they named them ${titleFor(realm, top)} without a fight.`, fields: [['Died', oldName], ['Cause', how], ['Named by the elders', championName(top)], ['Next gathering', `Year ${realm.nextGathering}`]] });
    sim.remember(realm, 'succession', id);
    return;
  }
  const id = sim.log({ cat: 'politics', sub: 'elders', importance: 2, realms: [realm.id], causes, title: `The elders of ${realm.name} call an emergency gathering`, text: `${oldName} died of ${how} before the next gathering. The elders took the seat in trust, but ${fighters.length > 1 ? `${listOf(fighters.slice(0, 3).map(championName))} were too evenly matched` : 'no champion stood out'} to name one, so they called the tribes together.`, fields: [['Died', oldName], ['Cause', how], ['Candidates', String(fighters.length)]] });
  gathering(sim, realm, { emergency: true, causes: [id] });
}

// a leader with crippling faults is challenged at once by the strongest champion
export function challenge(sim, realm, c) {
  const fighters = champions(sim, realm).sort((a, b) => might(sim, b) - might(sim, a));
  const champ = fighters[0];
  if (!champ) return false;
  c.challenged = sim.year;
  const faults = (c.traits || []).filter((k) => TRAITS[k].cripple >= 0.7).map((k) => TRAITS[k].label.toLowerCase());
  const old = `${titleFor(realm, c)} ${fullName(c)}`;
  const r = duel(sim, realm, c, champ);
  settle(sim, realm, c, champ, r);
  const id = sim.log({ cat: 'politics', sub: 'challenge', importance: 3, realms: [realm.id], causes: sim.causesOf(realm, ['defeat', 'uprising', 'famine'], 8),
    title: r.won ? `${fullName(champ)} unseats ${fullName(c)} by challenge` : `${fullName(c)} beats a challenger`,
    text: `The tribes of ${realm.name} would not wait for the gathering to be rid of ${old}${faults.length ? `, whom they called ${listOf(faults)}` : ''}. ${championName(champ)} invoked the right of challenge, ${r.won ? `won, and took the seat; the old leader ${r.fate === 'killed' ? 'did not survive' : 'yielded and lived'}.` : `but lost${r.fate === 'killed' ? ' and died' : ''}, and the leader’s hold grew firmer.`}`,
    fields: [['Leader', old], ['Complaint', faults.join(', ') || 'Unfit to lead'], ['Challenger', championName(champ)], ['Outcome', r.won ? 'The challenger takes the seat' : 'The leader keeps the seat']] });
  noted(c, id);
  if (r.won) sim.remember(realm, 'succession', id);
  return r.won;
}

// the yearly check: is it time for the great gathering?
export function gatherings(sim) {
  for (const realm of sim.aliveRealms()) {
    if (!ruledByStrength(realm) || realm.horde) continue;
    const c = sim.ruler(realm);
    if (!c || !c.alive) continue;
    if (realm.nextGathering == null) { realm.nextGathering = sim.year + sim.rng.int(1, GATHER_EVERY); continue; }
    if (sim.year >= realm.nextGathering) gathering(sim, realm);
  }
}
