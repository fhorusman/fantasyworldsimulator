// Stage 42: every principal has one life aim, chosen from temperament, values and culture. It is judged year by year:
// reaching it brings calm, losing it brings bitterness, and most are still unfinished at death. A mage's aim is a work,
// and the obsessed push their experiments further. Each choice rolls from the person's own stream, and the yearly
// chances from `aim:<seed>`, so looking at a card never changes anything.
import { RNG, clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { fullName } from './realms.js';
import * as mind from './mind.js';
import { woundsOf } from './body.js';
import * as song from './song.js';
import { AIMS, SIN_AIM, WORKS } from './aim-data.js';

export function initAims(sim) {
  sim.aim = { rng: new RNG(`aim:${sim.world.seed}`), open: [], tally: { made: 0, done: 0, lost: 0, unfinished: 0, obsessed: 0, abandoned: 0 }, byKey: {} };
  assignAll(sim);
}

const up = (m, k) => (mind.facet(m, k) - 50) / 50;
const holds = (m, k) => (mind.value(m, k) - 50) / 50;
const weight = (v) => Math.max(0.05, v);

const places = (sim, r) => sim.placesOf(r).length;
const people = (sim, r) => sim.placesOf(r).reduce((t, s) => t + s.pop, 0);
const adultAge = (c) => RACES[c.race].adult;
const kids = (sim, c) => (c.children || []).map((i) => sim.chars[i]).filter(Boolean);
const coastal = (sim, id) => id != null && !!sim.settlements[id]?.port;
const heroOf = (sim, c) => {
  const i = c.hero ?? c.companionOf;
  return i != null ? sim.demon?.heroes[i] : null;
};

// the realm a person has most reason to hate
function foeOf(c) {
  const t = c.mind?.thoughts.filter((q) => q.w < 0 && q.foe != null).sort((a, b) => a.w - b.w)[0];
  return t ? t.foe : null;
}

// ---- choosing ---------------------------------------------------------------------------------------------
function choices(sim, c, m, role) {
  const realm = sim.realms[c.realm], foe = foeOf(c);
  const grown = kids(sim, c).some((k) => k.alive && sim.year - k.born >= adultAge(k));
  const base = { remembered: weight(0.5 + up(m, 'vanity') + holds(m, 'honour') * 0.5), line: grown || role !== 'ruler' ? 0 : weight(0.5 + holds(m, 'family')) * 0.6 };
  const avenge = foe != null && sim.realms[foe]?.alive && foe !== c.realm ? { avenge: weight(0.4 + up(m, 'grudge') + holds(m, 'vengeance')) * 1.6 } : {};
  if (role === 'ruler' && realm) return {
    ...base, ...avenge, enlarge: weight(0.5 + up(m, 'ambition') + holds(m, 'power')), peace: weight(0.5 - up(m, 'ambition') * 0.5 + up(m, 'altruism') * 0.6),
    fill: weight(0.3 + up(m, 'greed') + holds(m, 'wealth') * 0.6), lift: weight(0.6 + up(m, 'altruism') * 0.6 + holds(m, 'family') * 0.4),
  };
  if (role === 'general') return { ...base, remembered: base.remembered * 0.4, ...avenge, glory: weight(0.8 + up(m, 'bravery') + holds(m, 'honour') * 0.6), rise: weight(up(m, 'ambition') + holds(m, 'power') * 0.5) * 0.5, old: weight(0.6 - up(m, 'bravery') * 0.6 + holds(m, 'family') * 0.4) * 0.5 };
  if (role === 'hero' || role === 'companion') {
    const h = heroOf(sim, c);
    if (!h) return {};
    return {
      slay: role === 'hero' ? weight(1 + holds(m, 'honour')) : weight(0.3 + holds(m, 'loyalty') * 0.4),
      love: weight(0.4 + up(m, 'lust') * 0.6 + up(m, 'sociability') * 0.4), sea: h.visits && Object.keys(h.visits).some((id) => coastal(sim, +id)) ? 0 : 0.35 + holds(m, 'freedom') * 0.3,
      home: weight(0.5 + holds(m, 'family') + up(m, 'anxiety') * 0.4), deeds: weight(0.4 + up(m, 'vanity') * 0.6 + holds(m, 'honour') * 0.4),
      learn: weight(0.3 + up(m, 'curiosity') + holds(m, 'knowledge') * 0.4),
    };
  }
  if (role === 'mage') {
    const rival = (sim.mages || []).some((i) => i !== c.id && sim.chars[i].mage?.great);
    return {
      spell: weight(0.7 + up(m, 'ambition') * 0.6), lost: weight(0.5 + up(m, 'curiosity') + holds(m, 'knowledge') * 0.5), cure: weight(0.3 + up(m, 'altruism') + holds(m, 'family') * 0.3),
      undying: RACES[c.race].lifespan === 'immortal' ? 0 : weight(0.2 + up(m, 'anxiety') * 0.5 + holds(m, 'power') * 0.4), rival: rival ? weight(up(m, 'pride') * 0.7 + up(m, 'grudge') * 0.7) : 0,
      heir: weight(0.4 + holds(m, 'loyalty') * 0.5 + up(m, 'sociability') * 0.4),
    };
  }
  // the sovereign's generals
  return { ...avenge, glory: weight(0.8 + up(m, 'bravery')), rise: weight(0.3 + up(m, 'ambition')), remembered: base.remembered };
}

function begin(sim, c, role) {
  const m = mind.mindOf(sim, c);
  if (!m || c.race === 'undead' || sim.year - c.born < adultAge(c)) return;
  const w = choices(sim, c, m, role), keys = Object.keys(w).filter((k) => w[k] > 0);
  if (!keys.length) return;
  const rng = new RNG(`aim:${sim.world.seed}:${c.id}`);
  const key = rng.weighted(keys, (k) => w[k]);
  const realm = sim.realms[c.realm], h = heroOf(sim, c);
  const a = { key, role, year: sim.year, state: 'open', progress: 0, ended: null, count: 0, bad: 0 };
  if (realm) a.base = key === 'enlarge' ? places(sim, realm) : key === 'fill' ? Math.max(0, realm.treasury) : key === 'lift' ? people(sim, realm) : null;
  if (key === 'avenge') a.foe = foeOf(c);
  if (key === 'glory') a.base = c.body?.won || 0;
  if (key === 'deeds') a.base = h?.feats.length || 0;
  if (key === 'rival') {
    const others = (sim.mages || []).map((i) => sim.chars[i]).filter((o) => o.id !== c.id && o.mage?.great);
    if (others.length) a.rival = rng.pick(others).id;
  }
  c.aim = a;
  sim.aim.open.push(c.id);
  sim.aim.tally.made++;
}

function assignAll(sim) {
  for (const { c, role } of mind.principals(sim).values()) if (!c.aim && (role !== 'mage' || c.mage.great)) begin(sim, c, role);
}

// ---- judging -----------------------------------------------------------------------------------------------
// returns 'done', 'lost' or null, and moves `progress`
function judge(sim, c, a) {
  const realm = sim.realms[c.realm], h = heroOf(sim, c), age = sim.year - c.born, rng = sim.aim.rng;
  const reigns = realm?.alive && realm.ruler === c.id;
  const at = (v) => { a.progress = clamp(v, 0, 1); return a.progress >= 1 ? 'done' : null; };
  switch (a.key) {
    case 'enlarge': {
      if (!reigns) return c.alive ? 'lost' : null;
      const n = places(sim, realm), need = Math.max(2, Math.round(a.base * 0.3));
      return at((n - a.base) / need) || (n <= a.base - 2 ? 'lost' : null);
    }
    case 'peace': {
      if (!reigns) return c.alive ? 'lost' : null;
      const war = sim.wars.some((w) => w.active && (w.att.includes(realm.id) || w.def.includes(realm.id)));
      if (war) { a.count = 0; a.bad++; } else a.count++;
      return at(a.count / 11) || (a.bad > 12 ? 'lost' : null);
    }
    case 'fill': {
      if (!reigns) return c.alive ? 'lost' : null;
      const goal = Math.max(a.base * 2, a.base + places(sim, realm) * 40 + 120);
      return at((realm.treasury - a.base) / (goal - a.base)) || (realm.broke ? (++a.bad > 3 ? 'lost' : null) : null);
    }
    case 'lift': {
      if (!reigns) return c.alive ? 'lost' : null;
      const n = people(sim, realm);
      return at((n - a.base) / (a.base * 0.25 || 1)) || (n < a.base * 0.65 ? 'lost' : null);
    }
    case 'line': {
      const k = kids(sim, c);
      if (k.some((q) => q.alive && sim.year - q.born >= adultAge(q)) && sim.year - a.year >= 2) return at(1);
      a.progress = k.some((q) => q.alive) ? 0.5 : 0;
      return k.length >= 2 && !k.some((q) => q.alive) ? 'lost' : null;
    }
    case 'remembered': return at((c.epithet?.rank || 0) / 2 + (c.deeds?.length || 0) / 5 + (c.body?.won || 0) / 3);
    case 'avenge': {
      const foe = sim.realms[a.foe];
      if (!foe?.alive) return at(1);
      const beat = sim.wars.some((w) => !w.active && w.end >= a.year && ((w.winner === 0 && w.att.includes(c.realm) && w.def.includes(a.foe)) || (w.winner === 1 && w.def.includes(c.realm) && w.att.includes(a.foe))));
      return beat ? at(1) : sim.year - a.year > 40 ? 'lost' : null;
    }
    case 'glory': return at(((c.body?.won || 0) - a.base) / 2);
    case 'rise': return sim.realms.some((r) => r.alive && r.ruler === c.id) ? at(1) : null;
    case 'old': {
      const grey = RACES[c.race].life[0] * 0.88, started = a.year - c.born;
      return at((age - started) / Math.max(1, grey - started));
    }
    case 'slay': {
      if (!h) return null;
      if (h.status === 'victor' || h.end === 'shared') return at(1);
      const gone = !sim.demon.sovereign || sim.demon.sovereign.id !== h.sovereign;
      return gone ? 'done' : h.status !== 'rising' ? 'lost' : null;
    }
    case 'love': {
      if (!h) return null;
      const m = h.company?.find((q) => q.ch === c.id);
      const loved = c.married || (c.hero != null ? h.company?.some((q) => q.lover) : m?.lover);
      return loved ? at(1) : h.status !== 'rising' ? 'lost' : null;
    }
    case 'sea': {
      if (!h) return null;
      return Object.keys(h.visits || {}).some((id) => coastal(sim, +id)) ? at(1) : h.status !== 'rising' ? 'lost' : null;
    }
    case 'home': {
      if (!h) return null;
      const mate = h.company?.find((q) => q.ch === c.id);
      const over = h.status !== 'rising' || (c.hero == null && mate && mate.status !== 'with');
      if (!over) return null;
      return c.alive && h.status !== 'captive' && h.status !== 'fallen' ? at(1) : 'lost';
    }
    case 'deeds': {
      if (!h) return null;
      return at((h.feats.length - a.base) / 9) || (h.status !== 'rising' ? 'lost' : null);
    }
    case 'learn': {
      if (!h) return null;
      return at((h.met?.length || 0) / 6) || (h.status !== 'rising' ? 'lost' : null);
    }
    default: break;
  }
  if (!WORKS.includes(a.key) || !c.mage) return null;
  if (a.key === 'heir') {
    const pupils = (sim.mages || []).filter((i) => sim.chars[i].mage?.master === c.id && sim.chars[i].mage.great);
    a.progress = c.mage.pupil != null ? 0.5 : a.progress;
    return pupils.length ? at(1) : null;
  }
  if (a.key === 'rival') {
    const o = sim.chars[a.rival];
    if (!o) return null;
    if (!o.alive) return at(1);
    if (o.mage && o.mage.power < c.mage.power - 0.2) return at(1);
  }
  return pursue(sim, c, a, rng);
}

// a work goes forward by skill and drive. The obsessed go faster and risk more; the careful stop when it costs them.
function pursue(sim, c, a, rng) {
  const m = c.mind, q = c.mage;
  if (a.key === 'rival') return null;
  const drive = (mind.facet(m, 'ambition') + mind.facet(m, 'curiosity') + mind.facet(m, 'perseverance')) / 3;
  const care = (mind.facet(m, 'discipline') + mind.facet(m, 'anxiety')) / 2;
  if (!q.obsessed && drive > 52 && care < 62 && rng.chance(0.1)) {
    q.obsessed = sim.year; sim.aim.tally.obsessed++;
    mind.think(sim, m, { key: 'obsessed', text: 'the one more working that will do it', w: 10, about: 'knowledge', years: 12 });
    record(sim, c, 'obsessed', `${fullName(c)} will think of nothing else`, `${fullName(c)} had wanted ${AIMS[a.key].wants}. Now there is nothing else: meals go cold and the lamp burns until morning.`, 1);
  }
  const hurt = woundsOf(c).some((w) => w.change && w.year >= a.year && w.sev >= 2);
  if (hurt && !q.obsessed && care > 58 && rng.chance(0.2)) { sim.aim.tally.abandoned++; return 'lost'; }
  const hard = a.key === 'undying' ? 0.5 : a.key === 'cure' ? 0.8 : 1;
  a.progress = clamp(a.progress + (0.004 + q.power * 0.016) * (0.5 + drive / 100) * (q.obsessed ? 1.6 : 1) * hard * rng.range(0.4, 1.6), 0, 1);
  return a.progress >= 1 ? 'done' : null;
}

function record(sim, c, kind, title, text, importance) {
  const realm = sim.realms[c.realm];
  const id = sim.log({
    cat: c.mage ? 'craft' : 'court', sub: `aim-${kind}`, title, text, realms: realm ? [realm.id] : [], importance,
    fields: [['Who', fullName(c)], ['Wanted', AIMS[c.aim.key].wants]],
  });
  (c.record ||= []).push(id);
  if (c.mage) c.mage.history.push(id);
  return id;
}

function settle(sim, c, a, how) {
  const A = AIMS[a.key], m = c.mind;
  a.state = how; a.ended = sim.year;
  sim.aim.tally[how === 'done' ? 'done' : how]++;
  (sim.aim.byKey[a.key] ||= { done: 0, lost: 0, unfinished: 0 })[how]++;
  if (c.mage) c.mage.obsessed = null;
  if (how === 'unfinished' || !c.alive || !m) return;
  const good = how === 'done';
  // a captain’s private hopes stay in the captain’s own mind
  const told = a.role !== 'general' && a.role !== 'dark general';
  const event = !told ? null : record(sim, c, good ? 'done' : 'lost', good ? `${fullName(c)} ${A.done}` : `${fullName(c)} ${A.lost}`,
    good ? `It was the thing ${c.female ? 'she' : 'he'} had wanted most: ${A.wants}. ${fullName(c)} ${A.done}.` : `${fullName(c)} had wanted ${A.wants}, and ${A.lost}.`,
    good && c.mage ? 3 : 1);
  a.event = event;
  mind.think(sim, m, { key: 'aim', text: `${good ? 'the dream come true' : 'the dream that failed'}: ${A.wants}`, w: good ? 24 : -20, about: A.about, years: good ? 20 : 14, event });
  m.stress = Math.round(clamp(m.stress + (good ? -30 : 14), 0, 150));
  // a work brought off is a work the realm keeps
  if (good && c.mage) {
    c.mage.workings++;
    c.mage.works = [...(c.mage.works || []), { key: a.key, year: sim.year }];
    song.work(sim, c, a);
    if (a.key === 'undying') c.deathAge = Math.round(c.deathAge * 1.15);
  }
}

// ---- the sovereign's aim --------------------------------------------------------------------------------------
function sovereignAim(sim) {
  const D = sim.demon;
  for (const r of D?.reigns || []) if (r.aim?.state === 'open') { r.aim.state = r.redeemed ? 'lost' : r.aim.progress >= 1 ? 'done' : 'lost'; r.aim.ended = r.died; }
  const S = D?.sovereign;
  if (!S?.sin) return;
  const a = (S.aim ||= { key: SIN_AIM[S.sin], year: sim.year, state: 'open', progress: 0, ended: null, count: 0, doms: 0, taken: S.taken });
  const doms = S.dominions.length;
  // a long war without a win makes it rash, easy wins make it careless
  if (S.taken > (a.taken ?? 0)) { a.wins = [...(a.wins || []).filter((y) => y > sim.year - 6), sim.year]; a.taken = S.taken; a.lastWin = sim.year; }
  S.temper = (a.wins || []).filter((y) => y > sim.year - 6).length >= 3 ? 'careless' : sim.year - (a.lastWin ?? S.born) >= 10 ? 'rash' : null;
  if (a.state !== 'open') return;
  a.count = doms >= a.doms ? a.count + 1 : 0;
  a.doms = doms;
  const F = S.family;
  const value = {
    acknowledged: S.taken / 18, hoard: S.enslaved / 110000, covet: S.taken / 14, consorts: F?.wanted && sim.year - S.born >= 18 ? F.consorts / F.wanted : 0, rest: a.count / 30, victim: (S.victories || 0) / 9, more: S.eaten / 260000,
  }[a.key];
  a.progress = clamp(Math.max(a.progress, value || 0), 0, 1);
  if (a.progress >= 1) {
    a.state = 'done'; a.ended = sim.year;
    mind.think(sim, mind.sovereignMind(sim, S), { key: 'aim', text: `having what it wanted: ${AIMS[a.key].label.toLowerCase()}`, w: 25, about: AIMS[a.key].about, years: 20 });
  }
}

export function year(sim) {
  if (!sim.aim) return;
  const still = [];
  for (const id of sim.aim.open) {
    const c = sim.chars[id], a = c.aim;
    // what was reached in the last year of a life still counts
    const how = judge(sim, c, a);
    if (how === 'done' || (how === 'lost' && c.alive)) settle(sim, c, a, how);
    else if (!c.alive) settle(sim, c, a, 'unfinished');
    else still.push(id);
  }
  sim.aim.open = still;
  assignAll(sim);
  sovereignAim(sim);
}
