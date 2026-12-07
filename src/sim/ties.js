// Stage 30: kin, marriage, rivalry, vendetta, shelter and debt, friendship, between the named people of src/sim/folk.js.
// Ties are written into things the rest of the simulation already reads: a killing leaves a grievance between realms
// (the war code reads it), a feud raises unrest in two towns (the uprising code reads it), a marriage warms two realms,
// and a person ruined by a rival may turn heretic (src/sim/creed.js). Own random stream (`ties:<seed>`).
import { RNG } from '../core/rng.js';
import { RACES } from './defs.js';
import { grievance } from './diplomacy.js';
import * as folk from './folk.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const PUSHY = ['ambitious', 'proud', 'cunning', 'greedy', 'stubborn'];
const KIN_BACK = { parent: 'child', child: 'parent', sibling: 'sibling', cousin: 'cousin', spouse: 'spouse' };
export const KIN_WORD = { parent: 'parent', child: 'child', sibling: 'sibling', cousin: 'cousin', spouse: 'spouse' };
const WHY = {
  clergy: ['over who speaks for the temple', 'over the keys of a holy place', 'over a sermon each thought the other had stolen'],
  other: ['over a quarrel at a feast', 'over a debt of honour', 'over a slight that neither would forgive'],
};

export function initTies(sim) {
  sim.ties = { rng: new RNG(`ties:${sim.world.seed}`), list: [], seen: 0, tally: { kin: 0, marriages: 0, rivalries: 0, duels: 0, killings: 0, denounced: 0, peace: 0, shelters: 0, repaid: 0, broken: 0, friends: 0, inherited: 0 } };
}

const F = (sim) => sim.folk, alive = (sim, p) => folk.isAlive(sim, p), nm = (p) => folk.fullName(p);
const townOf = (sim, p) => sim.settlements[p.town];
const realmOf = (sim, p) => { const t = townOf(sim, p); const r = t && t.realm != null ? sim.realms[t.realm] : null; return r && r.alive ? r : null; };
const adult = (sim, p) => sim.year - p.born >= RACES[p.race].adult;
const kinOf = (p, rels) => (p.kin || []).filter((k) => !rels || rels.includes(k.rel));
const isKin = (p, q) => (p.kin || []).some((k) => k.id === q.id) || p.house === q.house;
const live = (sim, id) => { const p = F(sim).people[id]; return p && alive(sim, p) ? p : null; };

function addKin(a, b, rel) {
  (a.kin ||= []).push({ id: b.id, rel }); (b.kin ||= []).push({ id: a.id, rel: KIN_BACK[rel] });
}
function newTie(sim, kind, a, b, why, extra = {}) {
  const T = sim.ties, t = { id: T.list.length, kind, a: a.id, b: b.id, since: sim.year, state: 'active', end: null, why, history: [], notes: [], killings: 0, ...extra };
  T.list.push(t); (a.ties ||= []).push(t.id); (b.ties ||= []).push(t.id);
  return t;
}
const end = (sim, t, how) => { t.state = 'ended'; t.end = sim.year; t.how = how; };
const activeBetween = (sim, kind, a, b) => sim.ties.list.some((t) => t.kind === kind && t.state === 'active' && ((t.a === a.id && t.b === b.id) || (t.a === b.id && t.b === a.id)));

function logTie(sim, t, { title, text, at, realms = [], importance = 2, fields = [], people = [] }) {
  const id = sim.log({ cat: 'religion', sub: 'tie', title, text, x: at?.x, y: at?.y, realms: realms.filter((v) => v != null), settlements: at?.id != null && at.type ? [at.id] : [], importance, fields });
  if (t) t.history.push(id);
  for (const [p, line] of people) folk.deed(sim, p, line, id);
  return id;
}

// ---- kin: a new notable sometimes has a named relative nearby (silent; shown on the card) -----------------------
function kinPass(sim) {
  const T = sim.ties, rng = T.rng, people = F(sim).people;
  const upto = people.length;
  for (let i = T.seen; i < upto; i++) {
    const p = people[i];
    if (p.relative || p.kin?.length || !rng.chance(0.35)) continue;
    const town = townOf(sim, p), def = RACES[p.race];
    if (!town) continue;
    const rel = rng.pick(['parent', 'sibling', 'sibling', 'cousin']), age = sim.year - p.born;
    const a = rel === 'parent' ? age + def.adult + rng.int(2, 18) : Math.max(def.adult, age + rng.int(-8, 8));
    const r = folk.person(sim, { town, role: rng.pick(['elder', 'reeve', 'captain', 'smith', 'priest']), faith: p.faith, age: Math.max(def.adult, Math.min(a, Math.round(def.life[0] * 0.85))), house: p.house });
    if (!r) continue;
    r.relative = true; addKin(p, r, rel); T.tally.kin++;
  }
  T.seen = F(sim).people.length;
}

// ---- marriage ------------------------------------------------------------------------------------------------
function marriages(sim) {
  const T = sim.ties, rng = T.rng, people = F(sim).people;
  if (!rng.chance(0.14)) return;
  const pool = people.filter((p) => !p.spouse && alive(sim, p) && adult(sim, p));
  if (pool.length < 2) return;
  const p = rng.pick(pool);
  const cand = pool.filter((q) => q.id !== p.id && q.female !== p.female && !isKin(p, q) && dist(townOf(sim, p), townOf(sim, q)) < 250).sort((x, y) => dist(townOf(sim, p), townOf(sim, x)) - dist(townOf(sim, p), townOf(sim, y)))[0];
  if (!cand) return;
  const ra = realmOf(sim, p), rb = realmOf(sim, cand), cross = ra && rb && ra.id !== rb.id;
  p.spouse = cand.id; cand.spouse = p.id; addKin(p, cand, 'spouse');
  const t = newTie(sim, 'marriage', p, cand, 'a marriage'); T.tally.marriages++;
  if (cross) { sim.addOpinion(ra, rb, 6); sim.addOpinion(rb, ra, 6); }
  const ta = townOf(sim, p), tb = townOf(sim, cand);
  logTie(sim, t, {
    title: `${nm(p)} weds ${nm(cand)}`, at: ta, realms: [ra?.id, rb?.id], importance: cross ? 2 : 1,
    text: `${folk.titleOf(p)} ${nm(p)} of ${ta.name} and ${folk.titleOf(cand)} ${nm(cand)} of ${tb.name} were wed${p.faith !== cand.faith ? ', across the divide of their faiths' : ''}.${cross ? ` The match warmed ${ra.name} and ${rb.name} towards each other.` : ''}`,
    fields: [['Bride and groom', `${nm(p)} and ${nm(cand)}`], ['Houses', `${p.house} and ${cand.house}`], ['Realms', cross ? `${ra.name} and ${rb.name}` : (ra || rb)?.name || '']],
    people: [[p, `Wed ${nm(cand)}.`], [cand, `Wed ${nm(p)}.`]],
  });
}

// ---- rivalry -------------------------------------------------------------------------------------------------
function whyFor(sim, a, b) {
  const rng = sim.ties.rng, clergy = ['priest', 'head', 'abbot', 'oracle', 'warden', 'preacher', 'master'].includes(a.role) && ['priest', 'head', 'abbot', 'oracle', 'warden', 'preacher', 'master'].includes(b.role);
  return rng.pick(clergy ? WHY.clergy : WHY.other);
}
function rivalries(sim) {
  const T = sim.ties, rng = T.rng, people = F(sim).people;
  if (!rng.chance(0.16)) return;
  const pool = people.filter((p) => alive(sim, p) && adult(sim, p) && p.traits.some((x) => PUSHY.includes(x)));
  if (!pool.length) return;
  const p = rng.pick(pool);
  const far = rng.chance(0.85), rp = realmOf(sim, p);
  const cand = people.filter((q) => q.id !== p.id && q.faith === p.faith && alive(sim, q) && adult(sim, q) && !isKin(p, q) && dist(townOf(sim, p), townOf(sim, q)) < 520 && (!far || (realmOf(sim, q) && realmOf(sim, q) !== rp)) && !activeBetween(sim, 'rivalry', p, q)).sort((x, y) => dist(townOf(sim, p), townOf(sim, x)) - dist(townOf(sim, p), townOf(sim, y)))[0];
  if (!cand) return;
  const t = newTie(sim, 'rivalry', p, cand, whyFor(sim, p, cand)); T.tally.rivalries++;
  t.notes.push({ year: sim.year, text: `${nm(p)} and ${nm(cand)} fell out ${t.why}.` });
}
// a priest passed over for the staff of the faith
export function rivalAfterSuccession(sim, head, rel) {
  const T = sim.ties;
  if (!T || !T.rng.chance(0.4)) return;
  const cand = F(sim).people.filter((q) => q.id !== head.id && q.faith === rel.id && ['priest', 'abbot', 'oracle', 'warden', 'master'].includes(q.role) && alive(sim, q) && adult(sim, q) && !isKin(head, q) && dist(townOf(sim, head), townOf(sim, q)) < 400)[0];
  if (!cand || activeBetween(sim, 'rivalry', cand, head)) return;
  const t = newTie(sim, 'rivalry', cand, head, `having been passed over for the staff of the ${rel.name}`); T.tally.rivalries++;
  t.notes.push({ year: sim.year, text: `${nm(cand)} was passed over when ${nm(head)} was chosen.` });
}

function ensureKin(sim, p) {
  if (kinOf(p, ['sibling', 'parent', 'cousin']).some((k) => live(sim, k.id))) return;
  const town = townOf(sim, p), def = RACES[p.race], rng = sim.ties.rng;
  if (!town) return;
  const age = Math.max(def.adult, Math.min(sim.year - p.born + rng.int(-8, 8), Math.round(def.life[0] * 0.85)));
  const r = folk.person(sim, { town, role: rng.pick(['elder', 'reeve', 'captain', 'smith']), faith: p.faith, age, house: p.house });
  if (!r) return;
  r.relative = true; addKin(p, r, 'sibling'); sim.ties.tally.kin++;
}
function killOf(sim, target, cause) { folk.killPerson(sim, target, cause); }
function victimFor(sim, side) { // the kin of a principal, if any, else the principal
  const kin = kinOf(side, ['sibling', 'parent', 'cousin']).map((k) => live(sim, k.id)).filter(Boolean);
  return kin.length ? kin[0] : side;
}

function escalate(sim, t) {
  const T = sim.ties, rng = T.rng, a = F(sim).people[t.a], b = F(sim).people[t.b];
  if (!alive(sim, a) || !alive(sim, b)) { end(sim, t, 'a death'); return; }
  const ta = townOf(sim, a), tb = townOf(sim, b), ra = realmOf(sim, a), rb = realmOf(sim, b);
  const roll = rng.range(0, 1);
  if (roll < 0.18) { // reconciled: friends, in time
    end(sim, t, 'reconciled'); T.tally.peace++;
    const f = newTie(sim, 'friend', a, b, 'after an old quarrel'); T.tally.friends++;
    logTie(sim, f, { title: `${nm(a)} and ${nm(b)} are reconciled`, at: ta, realms: [ra?.id, rb?.id], importance: 1, text: `After years of quarrelling ${t.why}, ${folk.titleOf(a)} ${nm(a)} and ${folk.titleOf(b)} ${nm(b)} clasped hands before the altar and let it go.`, fields: [['Reconciled', `${nm(a)} and ${nm(b)}`], ['Quarrel', t.why]], people: [[a, `Made peace with ${nm(b)}.`], [b, `Made peace with ${nm(a)}.`]] });
  } else if (roll < 0.32) { // a brawl: nothing comes of it
    t.notes.push({ year: sim.year, text: 'A brawl in the street, and nothing more.' });
  } else if (roll < 0.46) { // a duel
    const win = a.traits.includes('brave') === b.traits.includes('brave') ? (rng.chance(0.5) ? a : b) : a.traits.includes('brave') ? a : b, lose = win === a ? b : a;
    killOf(sim, lose, 'killed in a duel'); end(sim, t, 'a duel'); T.tally.duels++;
    const id = logTie(sim, t, { title: `${nm(a)} and ${nm(b)} fight a duel`, at: ta, realms: [ra?.id, rb?.id], importance: 2, text: `${folk.titleOf(win)} ${nm(win)} killed ${folk.titleOf(lose)} ${nm(lose)} in a duel at dawn, the end of a quarrel ${t.why}.`, fields: [['Duel', `${nm(a)} and ${nm(b)}`], ['Dead', nm(lose)], ['Quarrel', t.why]], people: [[win, `Killed ${nm(lose)} in a duel.`], [lose, `Killed in a duel by ${nm(win)}.`]] });
    if (kinOf(lose, ['sibling', 'parent', 'cousin']).some((k) => live(sim, k.id))) openVendetta(sim, win, lose, id, ra, rb);
  } else if (roll < 0.82) { // a blood feud begins with an honour killing
    openVendetta(sim, a, b, null, ra, rb, t);
  } else { // a denunciation ruins one of them
    const ruin = rng.chance(0.5) ? b : a, by = ruin === a ? b : a;
    ruin.disgraced = true; ruin.denounced = by.id; end(sim, t, 'a denunciation'); T.tally.denounced++;
    logTie(sim, t, { title: `${nm(by)} denounces ${nm(ruin)}`, at: townOf(sim, ruin), realms: [realmOf(sim, ruin)?.id], importance: 2, text: `${folk.titleOf(by)} ${nm(by)} laid charges against ${folk.titleOf(ruin)} ${nm(ruin)} before the court, and ${nm(ruin)} was disgraced and put out of ${ruin.female ? 'her' : 'his'} post.`, fields: [['Denounced', nm(ruin)], ['By', nm(by)], ['Quarrel', t.why]], people: [[by, `Denounced ${nm(ruin)}.`], [ruin, `Denounced by ${nm(by)}, and disgraced.`]] });
  }
}

// ---- vendetta ------------------------------------------------------------------------------------------------
function openVendetta(sim, killer, target, eventId, ra, rb, rivalry) {
  const T = sim.ties;
  if (T.list.filter((t) => t.kind === 'vendetta' && t.state === 'active').length >= 6) { if (rivalry) rivalry.notes.push({ year: sim.year, text: 'Blood was threatened, and cooler heads held it back.' }); return; }
  if (rivalry) end(sim, rivalry, 'a blood feud');
  ensureKin(sim, killer); ensureKin(sim, target);
  const t = newTie(sim, 'vendetta', killer, target, rivalry?.why || 'a killing'); t.opened = true;
  killing(sim, t, killer, target, true, eventId);
}
function killing(sim, t, killer, target, first, eventId = null) {
  const T = sim.ties; ensureKin(sim, target); const v = victimFor(sim, target);
  if (!live(sim, v.id)) return;
  const tv = townOf(sim, v), tk = townOf(sim, killer), rv = realmOf(sim, v), rk = realmOf(sim, killer);
  killOf(sim, v, 'killed in a blood feud'); t.killings++; T.tally.killings++;
  const cross = rv && rk && rv.id !== rk.id;
  const id = logTie(sim, t, {
    title: `${nm(v)} is killed in a blood feud`, at: tv, realms: [rv?.id, rk?.id], importance: cross ? 3 : 2,
    text: `${folk.titleOf(v)} ${nm(v)} of ${tv.name} was killed by men of the house of ${killer.house}${v.id !== target.id ? `, in revenge on ${nm(target)}` : ''}. ${first ? `This is the first blood of a feud ${t.why}.` : `It is the ${t.killings === 2 ? 'second' : t.killings === 3 ? 'third' : t.killings + 'th'} death of the feud between the houses of ${killer.house} and ${target.house}.`}${cross ? ` ${rv.name} blames ${rk.name}.` : ''}`,
    fields: [['Killed', nm(v)], ['Houses', `${killer.house} and ${target.house}`], ['Deaths in the feud', String(t.killings)], ['Killers from', tk.name]],
    people: [[v, `Killed in the feud of ${killer.house} and ${target.house}.`], [killer, `Their house killed ${nm(v)} in the feud.`]],
  });
  // the realm of the dead man holds a grievance against the killers' realm; both towns grow restless
  if (cross) grievance(sim, rv, rk, 24, 'insult', id);
  tv.unrest = Math.min(100, tv.unrest + 4); tk.unrest = Math.min(100, tk.unrest + 3);
  t.lastKill = sim.year;
}
function vendettas(sim) {
  const T = sim.ties, rng = T.rng;
  for (const t of T.list) {
    if (t.kind !== 'vendetta' || t.state !== 'active') continue;
    let a = F(sim).people[t.a], b = F(sim).people[t.b];
    // the feud passes to kin when a principal dies
    for (const side of ['a', 'b']) {
      const p = F(sim).people[t[side]];
      if (alive(sim, p)) continue;
      const heir = kinOf(p, ['child', 'sibling', 'cousin']).map((k) => live(sim, k.id)).find((q) => q && adult(sim, q)) || F(sim).people.find((q) => q.house === p.house && q.id !== p.id && alive(sim, q) && adult(sim, q));
      if (heir && rng.chance(0.8)) { t[side] = heir.id; (heir.ties ||= []).push(t.id); t.notes.push({ year: sim.year, text: `${nm(heir)} took up the feud for ${nm(p)}.` }); T.tally.inherited++; }
      else { end(sim, t, 'the principals died out'); break; }
    }
    if (t.state !== 'active') continue;
    a = F(sim).people[t.a]; b = F(sim).people[t.b];
    const ta = townOf(sim, a), tb = townOf(sim, b);
    ta.unrest = Math.min(100, ta.unrest + 0.4); tb.unrest = Math.min(100, tb.unrest + 0.4);
    if (rng.chance(0.09)) { const [k, v] = rng.chance(0.5) ? [a, b] : [b, a]; killing(sim, t, k, v, false); }
    else if (rng.chance(0.03) && !(sim.year - t.lastKill < 3)) { // the houses make peace
      end(sim, t, 'peace'); T.tally.peace++;
      const f = newTie(sim, 'friend', a, b, 'after a blood feud'); T.tally.friends++;
      logTie(sim, f, { title: `The houses of ${a.house} and ${b.house} make peace`, at: ta, realms: [realmOf(sim, a)?.id, realmOf(sim, b)?.id], importance: 2, text: `After ${t.killings} deaths, ${nm(a)} and ${nm(b)} met at a neutral shrine and swore the feud ended. The priests wrote down the names of the dead on both sides.`, fields: [['Houses', `${a.house} and ${b.house}`], ['Deaths in the feud', String(t.killings)]], people: [[a, `Made peace with ${nm(b)}.`], [b, `Made peace with ${nm(a)}.`]] });
    }
  }
}
// a blood feud between persons of two realms: used by the war code as a cause
export function feudBetween(sim, A, D) {
  if (!sim.ties) return null;
  for (const t of sim.ties.list) {
    if (t.kind !== 'vendetta' || t.state !== 'active' || t.killings < 1 || sim.year - (t.lastKill ?? -99) > 40) continue;
    const a = F(sim).people[t.a], b = F(sim).people[t.b], ra = realmOf(sim, a), rb = realmOf(sim, b);
    if (ra && rb && ((ra.id === A.id && rb.id === D.id) || (ra.id === D.id && rb.id === A.id))) return { tie: t, a, b };
  }
  return null;
}

// ---- shelter and debt ----------------------------------------------------------------------------------------
function shelters(sim) {
  const T = sim.ties, rng = T.rng, people = F(sim).people;
  for (const p of people) {
    if (p.exile == null || p.sheltered != null || !alive(sim, p)) continue;
    if (!rng.chance(0.15)) { if (sim.year - (p.exiledSince ??= sim.year) > 15) p.sheltered = -1; continue; }
    const home = realmOf(sim, p), tp = townOf(sim, p);
    const q = people.filter((x) => x.id !== p.id && alive(sim, x) && adult(sim, x) && realmOf(sim, x) && realmOf(sim, x) !== home && dist(townOf(sim, x), tp) < 500).sort((x, y) => dist(townOf(sim, x), tp) - dist(townOf(sim, y), tp))[0];
    if (!q) { p.sheltered = -1; continue; }
    p.sheltered = q.id;
    const t = newTie(sim, 'debt', p, q, 'a debt for shelter in exile', { due: sim.year + rng.int(5, 20) }); T.tally.shelters++;
    const tq = townOf(sim, q);
    logTie(sim, t, { title: `${nm(q)} shelters ${nm(p)}`, at: tq, realms: [realmOf(sim, q)?.id, home?.id], importance: 2, text: `${folk.titleOf(q)} ${nm(q)} of ${tq.name} took in ${folk.titleOf(p)} ${nm(p)}, who had been driven out, and swore to say nothing of where ${p.female ? 'she' : 'he'} was. ${nm(p)} owes ${q.female ? 'her' : 'him'} a debt.`, fields: [['Sheltered', nm(p)], ['By', nm(q)], ['Town', tq.name]], people: [[p, `Sheltered in exile by ${nm(q)}.`], [q, `Sheltered ${nm(p)} in exile.`]] });
  }
}
function debts(sim) {
  const T = sim.ties, rng = T.rng;
  for (const t of T.list) {
    if (t.kind !== 'debt' || t.state !== 'active' || sim.year < t.due) continue;
    const a = F(sim).people[t.a], b = F(sim).people[t.b];
    if (!alive(sim, a) || !alive(sim, b)) { end(sim, t, 'a death'); continue; }
    const ra = realmOf(sim, a), rb = realmOf(sim, b), tb = townOf(sim, b);
    if (rng.chance(0.7)) {
      end(sim, t, 'repaid'); T.tally.repaid++;
      if (ra && rb && ra.id !== rb.id) { sim.addOpinion(ra, rb, 4); sim.addOpinion(rb, ra, 4); }
      const f = newTie(sim, 'friend', a, b, 'after a debt repaid'); T.tally.friends++;
      logTie(sim, f, { title: `${nm(a)} repays a debt to ${nm(b)}`, at: tb, realms: [ra?.id, rb?.id], importance: 1, text: `${folk.titleOf(a)} ${nm(a)} sent ${folk.titleOf(b)} ${nm(b)} a gift of silver and a letter of thanks for the shelter ${b.female ? 'she' : 'he'} gave in the hard years. The two are friends now.`, fields: [['Repaid', nm(a)], ['To', nm(b)]], people: [[a, `Repaid the debt to ${nm(b)}.`], [b, `Was repaid by ${nm(a)}.`]] });
    } else {
      end(sim, t, 'broken'); T.tally.broken++;
      const r = newTie(sim, 'rivalry', b, a, 'because a debt was never paid'); T.tally.rivalries++;
      logTie(sim, r, { title: `${nm(a)} breaks faith with ${nm(b)}`, at: tb, realms: [ra?.id, rb?.id], importance: 1, text: `${folk.titleOf(a)} ${nm(a)} never repaid ${nm(b)} for the shelter given in exile, and would not answer ${b.female ? 'her' : 'his'} letters. ${nm(b)} has not forgotten.`, fields: [['Broke faith', nm(a)], ['With', nm(b)]], people: [[a, `Never repaid ${nm(b)}.`], [b, `Was not repaid by ${nm(a)}.`]] });
    }
  }
}

export function year(sim) {
  if (!sim.ties || !sim.folk?.started) return;
  const T = sim.ties;
  kinPass(sim);
  marriages(sim);
  rivalries(sim);
  for (const t of T.list) if (t.kind === 'rivalry' && t.state === 'active' && T.rng.chance(0.06)) escalate(sim, t);
  vendettas(sim);
  shelters(sim);
  debts(sim);
}
