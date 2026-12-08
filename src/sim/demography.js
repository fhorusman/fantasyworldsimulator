// Age groups. Every settlement keeps the share of its people who are young, of working age and elders.
// The working age does the work and fills the ranks, so a town full of children or of the old
// earns less and raises fewer soldiers than one of the same size in its prime.
// Births follow the town's growth; the young come of age, workers grow old, elders die or fade.
// Hunger takes the young and old first. Working-age people also leave crowded or troubled towns
// for places with room in the same realm.
import { welcomes } from './ways.js';
import { atWar } from './war.js';
import { RACES } from './defs.js';
import { capacity } from './settlements.js';

export const GROUPS = ['Young', 'Working age', 'Elders'];
export const WORK0 = 0.47; // the working share at which a town earns and musters as it always did

// years spent in each stage of life; immortals grow weary instead of old, and withdraw for longer
export function span(race) {
  const r = RACES[race];
  const imm = r.lifespan === 'immortal';
  const old = r.life[0] * (imm ? 0.9 : 0.8);
  return { adult: Math.max(1, r.adult), work: Math.max(4, old - r.adult), elder: r.life[0] * (imm ? 0.5 : 0.28) };
}

// a fresh town starts with a growing people's shape
export function seedAges(s) {
  if (s.race === 'undead') return (s.ages = [0, 1, 0]);
  const p = span(s.race);
  const y = p.adult * 1.15, w = p.work, o = p.elder * 0.8, t = y + w + o;
  return (s.ages = [y / t, w / t, o / t]);
}
export const agesOf = (s) => s.ages || seedAges(s);
// working-age people, scaled so that a usual town counts as its whole population did before
export const hands = (s) => s.pop * agesOf(s)[1] / WORK0;

// a year of births, coming of age, growing old and dying, after the town's size has changed from `before`
export function age(sim, s, before) {
  if (s.race === 'undead' || before <= 0 || s.pop <= 0) return;
  const p = span(s.race);
  const [y, w, o] = agesOf(s);
  let Y = before * y, W = before * w, O = before * o;
  const mature = Y / p.adult, retire = W / p.work, fade = O / p.elder, lostY = Y * 0.12 / p.adult, lostW = W * 0.08 / p.work; // about one child in eight, and one worker in twelve, dies before the next stage
  const births = s.pop - before + fade + lostY + lostW;
  Y += -mature - lostY; W += mature - retire - lostW; O += retire - fade;
  if (births >= 0) Y += births;
  else {
    // hunger and hardship take the weakest first
    const wY = Y * 1.4, wW = W * 0.7, wO = O * 1.8, t = wY + wW + wO || 1;
    Y -= -births * wY / t; W -= -births * wW / t; O -= -births * wO / t;
  }
  Y = Math.max(0, Y); W = Math.max(0, W); O = Math.max(0, O);
  const t = Y + W + O;
  if (t <= 0) { seedAges(s); return; }
  s.ages = [Y / t, W / t, O / t];
}

// soldiers lost from a town come out of its working age
export function bury(s, dead) {
  if (s.race === 'undead' || dead <= 0 || s.pop <= 0) return;
  const [y, w, o] = agesOf(s);
  const n = s.pop + dead;
  const W = Math.max(0, n * w - dead);
  const t = n * y + W + n * o;
  if (t > 0) s.ages = [n * y / t, W / t, n * o / t];
}

// those who move are of working age; their families follow in later years as births
function move(from, to, n) {
  const [y, w, o] = agesOf(from), [y2, w2, o2] = agesOf(to);
  const a = from.pop, b = to.pop;
  const W = Math.max(0, a * w - n), t = a * y + W + a * o;
  from.pop = Math.max(1, a - n);
  if (t > 0) from.ages = [a * y / t, W / t, a * o / t];
  const t2 = b + n;
  to.pop = b + n;
  to.ages = [b * y2 / t2, (b * w2 + n) / t2, b * o2 / t2];
}

// within each realm, crowded or troubled towns send working people to towns with room
// the nearest town of the same people in a neighbouring realm at peace, if its ways welcome strangers
function haven(sim, realm, from, by) {
  let best = null, bd = 300;
  for (const id of sim.adj.get(realm.id)?.keys() || []) {
    const host = sim.realms[id];
    if (!host.alive || atWar(sim, realm, host)) continue;
    for (const s of by.get(id) || []) {
      const dist = Math.hypot(s.x - from.x, s.y - from.y);
      if (dist >= bd || s.race !== from.race || !welcomes(sim, s.id)) continue;
      const k = capacity(sim, s);
      if (s.pop <= k * 0.75) { bd = dist; best = { s, k }; }
    }
  }
  return best;
}

export function migrate(sim) {
  const by = new Map();
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || s.type !== 'town' || s.race === 'undead') continue;
    if (!by.has(s.realm)) by.set(s.realm, []);
    by.get(s.realm).push(s);
  }
  for (const [rid, towns] of by) {
    const realm = sim.realms[rid];
    realm.moved = 0;
    if (towns.length < 2) continue;
    const room = towns.map((s) => ({ s, k: capacity(sim, s) }));
    const donors = room.filter((q) => q.s.pop > q.k * 0.97 || q.s.unrest > 55);
    if (!donors.length) continue;
    for (const d of donors) {
      // the nearest place with room, among those of the same people (others are not welcome)
      let best = null, bd = 450;
      for (const q of room) {
        if (q === d || q.s.race !== d.s.race || q.s.pop > q.k * 0.75) continue;
        const dist = Math.hypot(q.s.x - d.s.x, q.s.y - d.s.y);
        if (dist < bd) { bd = dist; best = q; }
      }
      // with no room at home, the angry cross a border to a town that keeps its doors open
      const abroad = !best && d.s.unrest > 55;
      if (abroad) best = haven(sim, realm, d.s, by);
      if (!best) continue;
      const n = Math.round(Math.min(d.s.pop * agesOf(d.s)[1] * 0.04, best.k * 0.85 - best.s.pop));
      if (n < 10) continue;
      move(d.s, best.s, n);
      realm.moved += n;
      if (abroad) { const host = sim.realms[best.s.realm]; host.sheltered = (host.sheltered || 0) + n; if (sim.ways) sim.ways.tally.sheltered += n; }
    }
  }
}
