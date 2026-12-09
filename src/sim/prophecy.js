// Stage 33: prophecies and sacred beasts. A named prophet foretells something that can be checked: a ruler's fall, a realm's
// ruin, a long peace, or the fate of a beast. The prophecy names a person, a realm or a beast, and a doubter among the notables
// says it will not happen. It is judged at its date against what really happened: a true god may lean on the world to make it so,
// a false one never does. A faith may also hold a living beast sacred and its realms will not hunt it. Own stream `prophecy:<seed>`.
import { RNG } from '../core/rng.js';
import * as folk from './folk.js';
import { fullName as charName } from './realms.js';
import { grievance } from './diplomacy.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const MAX_ACTIVE = 8, MAX_SACRED = 6;
const SEER = ['pious', 'wise', 'charismatic', 'idealist', 'patient'];
export const KINDS = {
  fall: { label: 'a ruler’s fall', w: 3 },
  doom: { label: 'a realm’s ruin', w: 2 },
  peace: { label: 'a long peace', w: 2 },
  beast: { label: 'the fate of a sacred beast', w: 1 },
};

export function initProphecy(sim) {
  sim.prophecy = { rng: new RNG(`prophecy:${sim.world.seed}`), list: [], sacred: [], tally: { spoken: 0, true: 0, false: 0, pushed: 0, punished: 0, sacred: 0, sacrilege: 0, shielded: 0 } };
}
const F = (sim) => sim.folk, alive = (sim, p) => folk.isAlive(sim, p), nm = (p) => folk.fullName(p);
const townOf = (sim, p) => sim.settlements[p.town];
const realmOfTown = (sim, t) => (t && t.realm != null && sim.realms[t.realm]?.alive ? sim.realms[t.realm] : null);
const active = (sim) => sim.prophecy.list.filter((x) => x.state === 'pending');
const godReal = (sim, faith) => faith != null && sim.gods[sim.religions[faith].god].real !== false;

function log(sim, x, { title, text, at, realms = [], importance = 2, fields = [], sub = 'prophecy' }) {
  const faith = x.faith != null ? sim.religions[x.faith] : null;
  const id = sim.log({ cat: 'religion', sub, title, text, x: at?.x, y: at?.y, realms: realms.filter((v) => v != null), settlements: at?.id != null && at.type ? [at.id] : [], importance, fields: [...(faith ? [['Faith', faith.name]] : []), ...fields] });
  x.history.push(id); x.lastEvent = id;
  return id;
}

// ---- who speaks ----------------------------------------------------------------------------------------------
function prophetFor(sim) {
  const rng = sim.prophecy.rng, P = F(sim).people;
  // a living vision preacher, or a pious servant of a faith that has no prophet at present
  const pool = P.filter((p) => alive(sim, p) && p.faith != null && !p.disgraced && p.cult == null && p.prophet == null && ['oracle', 'preacher', 'priest', 'abbot', 'head'].includes(p.role) && p.traits.some((t) => SEER.includes(t)) && sim.religions[p.faith].followers > 1500);
  if (pool.length) return rng.pick(pool);
  const rel = rng.pick(sim.religions.filter((r) => r.followers > 3000));
  if (!rel) return null;
  const towns = sim.settlements.filter((s) => s.type === 'town' && s.religion === rel.id && s.pop > 200);
  if (!towns.length) return null;
  return folk.person(sim, { town: rng.pick(towns), role: 'oracle', faith: rel.id, bias: SEER });
}
function doubterFor(sim, prophet) {
  const rng = sim.prophecy.rng, P = F(sim).people, T = sim.ties;
  // a rival of the prophet is the natural doubter
  if (T) for (const id of prophet.ties || []) { const t = T.list[id]; if (t.kind === 'rivalry' && t.state === 'active') { const q = P[t.a === prophet.id ? t.b : t.a]; if (q && alive(sim, q)) return q; } }
  const near = P.filter((q) => q.id !== prophet.id && alive(sim, q) && q.faith === prophet.faith && q.doubts == null && dist(townOf(sim, q), townOf(sim, prophet)) < 300 && ['priest', 'abbot', 'elder', 'reeve', 'captain'].includes(q.role));
  if (near.length) return rng.pick(near);
  return folk.person(sim, { town: townOf(sim, prophet), role: 'priest', faith: prophet.faith, bias: ['shrewd', 'cautious'] });
}

// ---- speaking ------------------------------------------------------------------------------------------------
function speak(sim) {
  const C = sim.prophecy, rng = C.rng;
  if (!sim.folk?.started || active(sim).length >= MAX_ACTIVE || !rng.chance(0.045)) return;
  const prophet = prophetFor(sim);
  if (!prophet) return;
  const town = townOf(sim, prophet), home = realmOfTown(sim, town), rel = sim.religions[prophet.faith];
  const kind = rng.weighted(Object.keys(KINDS), (k) => KINDS[k].w);
  let subject = null, text = '', test = {}, window = 0, title = '';
  const realms = sim.aliveRealms().filter((r) => r.race !== 'undead' && sim.capital(r));
  if (kind === 'fall') {
    const near = realms.filter((r) => sim.ruler(r) && sim.ruler(r).alive !== false && sim.capital(r) && dist(sim.capital(r), town) < 600);
    const r = near.length ? rng.pick(near) : null;
    if (!r) return;
    const ru = sim.ruler(r); window = rng.int(8, 25);
    subject = { realm: r.id, ruler: ru.id, rulerName: charName(ru) };
    text = `that ${sim.rulerTitle(r, ru)} ${charName(ru)} of ${r.name} will not hold the crown past year ${sim.year + window}`;
    title = `${nm(prophet)} foretells the fall of ${charName(ru)}`;
  } else if (kind === 'doom') {
    const weak = realms.filter((r) => sim.placesOf(r).length >= 3 && dist(sim.capital(r), town) < 700);
    const r = weak.length ? rng.pick(weak) : null;
    if (!r) return;
    window = rng.int(25, 60);
    subject = { realm: r.id, towns: sim.placesOf(r).length, capital: sim.capital(r).id };
    text = `that ${r.name} will be broken, its capital lost or its towns halved, before year ${sim.year + window}`;
    title = `${nm(prophet)} foretells the ruin of ${r.name}`;
  } else if (kind === 'peace') {
    const r = home && sim.capital(home) ? home : null;
    if (!r) return;
    window = rng.int(15, 30);
    subject = { realm: r.id };
    text = `that ${r.name} will see no war for ${window} years`;
    title = `${nm(prophet)} foretells ${window} years of peace for ${r.name}`;
  } else {
    const b = C.sacred.map((s) => sim.beasts[s.beast]).find((x) => x && x.alive);
    if (!b) return;
    window = rng.int(15, 40);
    subject = { beast: b.id, beastName: b.name };
    const doom = rng.chance(0.5);
    subject.doom = doom;
    text = doom ? `that ${b.name} will be slain before year ${sim.year + window}` : `that ${b.name} will outlive every king now alive`;
    title = doom ? `${nm(prophet)} foretells the death of ${b.name}` : `${nm(prophet)} foretells that ${b.name} will outlive the kings`;
  }
  if (!subject) return;
  const doubter = doubterFor(sim, prophet);
  const x = { id: C.list.length, kind, prophet: prophet.id, doubter: doubter?.id ?? null, faith: prophet.faith, town: town.id, realm: home?.id ?? null, subject, made: sim.year, due: sim.year + window, state: 'pending', text, history: [], lastEvent: null, how: null, pushed: false };
  C.list.push(x); C.tally.spoken++; prophet.prophet = x.id; if (doubter) doubter.doubts = x.id;
  const real = godReal(sim, prophet.faith);
  const id = log(sim, x, { title, at: town, realms: [home?.id, subject.realm], importance: 3,
    text: `${folk.titleOf(prophet)} ${nm(prophet)} of ${town.name}, a servant of the ${rel.name}, told a hushed crowd ${text}.${doubter ? ` ${folk.titleOf(doubter)} ${nm(doubter)} says it is the work of a tired mind.` : ''}`,
    fields: [['Prophet', nm(prophet)], ['Foretells', text], ['Due', `Year ${x.due}`], ...(doubter ? [['Doubter', nm(doubter)]] : []), ['Truth', real ? 'a true god listens' : 'No god listens (viewer only)']] });
  folk.deed(sim, prophet, `Foretold ${text}.`, id);
  if (doubter) folk.deed(sim, doubter, `Doubted the prophecy of ${nm(prophet)}.`, id);
  // a prophecy against the crown costs the ruler: legitimacy falls, and some rulers silence the prophet
  if (kind === 'fall') {
    const r = sim.realms[subject.realm];
    r.legitimacy = Math.max(5, (r.legitimacy || 50) - 3);
    const ru = sim.ruler(r);
    if (ru && (ru.traits.includes('tyrant') || ru.traits.includes('paranoid') || ru.traits.includes('cruel')) && rng.chance(0.25)) {
      folk.killPerson(sim, prophet, 'put to death for prophesying against the crown'); C.tally.punished++;
      folk.deed(sim, prophet, `Put to death by ${charName(ru)}.`, id);
      log(sim, x, { title: `${nm(prophet)} is put to death for the prophecy`, at: town, realms: [r.id], importance: 3, text: `${charName(ru)} of ${r.name} had ${nm(prophet)} put to death for the words. The prophecy was not unsaid.`, fields: [['Killed by order of', charName(ru)]] });
    }
  }
}

// ---- judging -------------------------------------------------------------------------------------------------
function holds(sim, x) {
  const s = x.subject;
  if (x.kind === 'fall') { const r = sim.realms[s.realm]; return !r.alive || sim.ruler(r)?.id !== s.ruler || sim.chars[s.ruler]?.alive === false; }
  if (x.kind === 'doom') { const r = sim.realms[s.realm]; return !r.alive || sim.capital(r)?.id !== s.capital || sim.placesOf(r).length <= s.towns / 2; }
  if (x.kind === 'peace') { const r = sim.realms[s.realm]; return r.alive && !(x.warred); }
  const b = sim.beasts[s.beast];
  return s.doom ? !b.alive : b.alive;
}
function push(sim, x) { // a true god leans on the world
  const s = x.subject, C = sim.prophecy;
  if (x.pushed || !godReal(sim, x.faith)) return;
  x.pushed = true; C.tally.pushed++;
  const r = s.realm != null ? sim.realms[s.realm] : null;
  if (x.kind === 'fall' && r?.alive) { r.stability = Math.max(0, r.stability - 18); r.legitimacy = Math.max(5, (r.legitimacy || 50) - 12); }
  else if (x.kind === 'doom' && r?.alive) { r.stability = Math.max(0, r.stability - 15); }
  else if (x.kind === 'peace' && r?.alive) { r.stability = Math.min(100, r.stability + 8); r.exhaustion = Math.max(0, (r.exhaustion || 0) - 1); }
}
function judge(sim, x, how) {
  const C = sim.prophecy, rng = C.rng, prophet = F(sim).people[x.prophet], doubter = x.doubter != null ? F(sim).people[x.doubter] : null;
  const town = sim.settlements[x.town], rel = sim.religions[x.faith], home = realmOfTown(sim, town);
  const ok = how === 'true';
  x.state = ok ? 'fulfilled' : 'failed'; x.ended = sim.year; C.tally[ok ? 'true' : 'false']++; rel.zeal = Math.max(0, Math.min(1, rel.zeal + (ok ? 0.03 : -0.02)));
  if (prophet) prophet.prophet = null;
  if (doubter) doubter.doubts = null;
  const pa = prophet && alive(sim, prophet), da = doubter && alive(sim, doubter);
  if (ok) {
    if (prophet) prophet.prophecies = (prophet.prophecies || 0) + 1;
    const id = log(sim, x, { title: `The prophecy of ${prophet ? nm(prophet) : 'the seer'} comes true`, at: town, realms: [home?.id, x.subject.realm], importance: 3,
      text: `It was foretold in year ${x.made} ${x.text}, and so it came to pass. ${pa ? `${nm(prophet)} is called blessed.` : `${prophet ? nm(prophet) : 'The seer'} did not live to see it.`}${da ? ` ${nm(doubter)} has been seen at the temple door.` : ''}`,
      fields: [['Foretold', x.text], ['Years later', String(sim.year - x.made)], ['Prophet', prophet ? nm(prophet) : ''], ...(doubter ? [['Doubter', nm(doubter)]] : [])] });
    if (prophet) folk.deed(sim, prophet, `The prophecy that ${x.text} came true.`, id);
    if (da) folk.deed(sim, doubter, `Was proved wrong when the prophecy of ${nm(prophet)} came true.`, id);
    if (home) home.legitimacy = Math.min(100, (home.legitimacy || 50) + (x.kind === 'peace' ? 2 : 0));
  } else {
    const ruin = pa && rng.chance(0.5);
    if (ruin) prophet.disgraced = true;
    const id = log(sim, x, { title: `The prophecy of ${prophet ? nm(prophet) : 'the seer'} comes to nothing`, at: town, realms: [home?.id, x.subject.realm], importance: 2,
      text: `It was foretold in year ${x.made} ${x.text}, and it did not happen.${ruin ? ` ${nm(prophet)} was driven from the temple.` : pa ? ` ${nm(prophet)} says the sign was misread.` : ''}${da ? ` ${nm(doubter)} has been waiting for this day.` : ''}`,
      fields: [['Foretold', x.text], ['Years later', String(sim.year - x.made)], ['Prophet', prophet ? nm(prophet) : ''], ...(doubter ? [['Doubter', nm(doubter)]] : [])] });
    if (prophet) folk.deed(sim, prophet, `The prophecy that ${x.text} came to nothing${ruin ? '; driven from the temple' : ''}.`, id);
    if (da) folk.deed(sim, doubter, `Was proved right when the prophecy of ${nm(prophet)} failed.`, id);
  }
}
function judgeAll(sim) {
  for (const x of sim.prophecy.list) {
    if (x.state !== 'pending') continue;
    if (x.kind === 'peace') { const r = sim.realms[x.subject.realm]; if (r.alive && sim.wars.some((w) => w.active && (w.att.includes(r.id) || w.def.includes(r.id)))) x.warred = true; if (x.warred) { judge(sim, x, 'false'); continue; } }
    if (sim.year >= x.due - Math.round((x.due - x.made) * 0.3) && !x.pushed) push(sim, x);
    if (x.kind !== 'peace' && x.kind !== 'beast' && holds(sim, x)) { judge(sim, x, 'true'); continue; }
    if (x.kind === 'beast' && x.subject.doom && !sim.beasts[x.subject.beast].alive) { judge(sim, x, 'true'); continue; }
    if (sim.year >= x.due) judge(sim, x, holds(sim, x) ? 'true' : 'false');
  }
}

// ---- sacred beasts -------------------------------------------------------------------------------------------
function sacredBeasts(sim) {
  const C = sim.prophecy, rng = C.rng;
  // a faith takes a living beast near its seat for the god's own
  if (C.sacred.filter((s) => s.state === 'kept').length < MAX_SACRED && rng.chance(0.02)) {
    const rel = rng.pick(sim.religions.filter((r) => r.followers > 3000 && !C.sacred.some((s) => s.faith === r.id && s.state === 'kept')));
    if (rel) {
      let seat = null;
      for (const s of sim.settlements) if (s.type === 'town' && s.religion === rel.id && s.pop > 0 && (!seat || s.pop > seat.pop)) seat = s;
      const bs = seat && sim.beasts.filter((b) => b.alive && !C.sacred.some((s) => s.beast === b.id && s.state === 'kept') && dist(b, seat) < 800);
      if (bs && bs.length) {
        const b = rng.pick(bs), why = rng.pick(['it was seen on the night the god’s name was last sworn', 'its first sighting matched a line of the old hymns', 'it spared a pilgrim column that every other beast would have taken', 'its lair lies on the road of the god’s first prophet']);
        const keeper = folk.person(sim, { town: seat, role: 'warden', faith: rel.id, bias: ['pious', 'patient'] });
        const s = { id: C.sacred.length, beast: b.id, faith: rel.id, seat: seat.id, keeper: keeper?.id ?? null, since: sim.year, state: 'kept', history: [], lastEvent: null };
        C.sacred.push(s); C.tally.sacred++; b.sacred = s.id;
        const id = log(sim, s, { title: `The ${rel.name} hold ${b.name} sacred`, sub: 'sacred', at: seat, realms: [seat.realm], importance: 3,
          text: `The priests of the ${rel.name} at ${seat.name} declared that ${b.name} is the servant of ${sim.gods[rel.god].name}, because ${why}. Realms of the faith will not hunt it${keeper ? `, and ${folk.titleOf(keeper)} ${nm(keeper)} keeps the old rite at its lair` : ''}.`,
          fields: [['Beast', b.name], ['Because', why], ...(keeper ? [['Keeper', nm(keeper)]] : [])] });
        if (keeper) folk.deed(sim, keeper, `Keeper of the rite of ${b.name}.`, id);
      }
    }
  }
  // a sacred beast that has died: the faith asks who did it
  for (const s of C.sacred) {
    if (s.state !== 'kept') continue;
    const b = sim.beasts[s.beast];
    if (b.alive) continue;
    s.state = 'slain'; s.ended = sim.year; C.tally.sacrilege++;
    const rel = sim.religions[s.faith], ev = b.lastEvent != null ? sim.events[b.lastEvent] : null;
    const culprit = ev && sim.year - ev.year <= 2 ? (ev.realms || []).map((i) => sim.realms[i]).find((r) => r && r.alive && r.religion !== s.faith) : null;
    rel.zeal = Math.max(0, rel.zeal - 0.02);
    log(sim, s, { title: `${b.name}, sacred to the ${rel.name}, is slain`, sub: 'sacred', at: sim.settlements[s.seat], realms: [culprit?.id], importance: 3,
      text: `${b.name}, held sacred by the ${rel.name}, is dead${culprit ? ` at the hands of ${culprit.name}, which does not share the faith` : ''}. ${culprit ? 'The faithful call it sacrilege.' : 'The faithful mourn.'}`,
      fields: [['Beast', b.name], ...(culprit ? [['Slain by', culprit.name]] : [])] });
    if (culprit) for (const r of sim.aliveRealms().filter((q) => q.religion === s.faith && q.id !== culprit.id && sim.capital(q) && sim.capital(culprit)).sort((a, c) => dist(sim.capital(a), sim.capital(culprit)) - dist(sim.capital(c), sim.capital(culprit))).slice(0, 3)) grievance(sim, r, culprit, 14, 'faith', s.lastEvent);
  }
}
// a realm of the faith will not hunt a beast its faith holds sacred (read by apex.hunters)
export function shielded(sim, b, realm) {
  if (b.sacred == null || !sim.prophecy) return false;
  const s = sim.prophecy.sacred[b.sacred];
  if (!s || s.state !== 'kept' || realm.religion !== s.faith) return false;
  sim.prophecy.tally.shielded++;
  return true;
}

export function year(sim) {
  if (!sim.prophecy) return;
  speak(sim); judgeAll(sim); sacredBeasts(sim);
}
