// Stage 22: the seven sins. A sovereign's sin shapes whom it attacks, how it moves, how it corrupts, which monsters
// serve it, what castle it raises and what opening it leaves to heroes. All numbers are tuning choices.
// Everything draws from `sim.demonRng`.
import { clamp } from '../core/rng.js';
import { N, isWaterBiome, cellCenterKm } from '../gen/constants.js';
import { soldiersOf } from './war.js';
import { landRoute } from './legion.js';

export const WAR_MIN = 20, WAR_MAX = 50; // no sovereign falls sooner; by the last year an alliance of the whole world ends it
export const HALF = 0.44;              // no new war starts past this, so with those under way a sovereign ends near half; the most of the world's settled places one sovereign can hold
export const DECADE = 8;               // no longer than this between attacks on the sovereign
export const GUARDS = 3;                 // named servants that stand between a hero and the throne

export const SIN = {
  pride: { name: 'Pride', servant: 'ifrit', servants: 'Ifrits', pow: 2.6, castle: 'Towering Palace', move: 0.5, goes: 'goes in procession to the greatest cities', target: 'capital', corrupt: 1, front: 0, exploit: 0.14, opening: 'it accepts every duel and underrates the weak', how: 'rank and honours', fate: 'trophy' },
  sloth: { name: 'Sloth', servant: 'sleeper', servants: 'Sleeping demons', pow: 3, castle: 'Slumbering Keep', move: 0.04, goes: 'hardly ever stirs from its keep', target: 'near', corrupt: 1.15, front: -1, exploit: 0.14, opening: 'it is slow to react', how: 'the promise that all struggle may end', fate: 'crystal' },
  lust: { name: 'Lust', servant: 'incubus', servants: 'Succubi and incubi', pow: 1.8, castle: 'Court of Delights', move: 0.4, goes: 'travels in disguise from court to court', target: 'near', corrupt: 1.5, front: 0, exploit: 0.1, opening: 'true bonds resist it', how: 'infatuation', fate: 'enslaved' },
  envy: { name: 'Envy', servant: 'leviathan', servants: 'Leviathans', pow: 3.2, castle: 'Watching Fortress', move: 0.45, goes: 'shadows the greatest city of the world', target: 'rich', corrupt: 1.1, front: 0, exploit: 0.12, opening: 'it can be baited', how: 'resentment', fate: 'enslaved' },
  wrath: { name: 'Wrath', servant: 'warbehemoth', servants: 'War behemoths', pow: 3.4, castle: 'War Citadel', move: 0.85, goes: 'leads its armies from the front', target: 'strong', corrupt: 0.75, front: 1, exploit: 0.12, opening: 'it can be lured into the open', how: 'the promise of revenge', fate: 'tortured' },
  greed: { name: 'Greed', servant: 'wendigo', servants: 'Wendigos', pow: 2.4, castle: 'Vault Fortress', move: 0.4, goes: 'follows the wealth', target: 'rich', corrupt: 1.2, front: 0, exploit: 0.12, opening: 'its generals can be bought', how: 'bargains', fate: 'crystal' },
  gluttony: { name: 'Gluttony', servant: 'taotie', servants: 'Taotie', pow: 2.8, castle: 'Great Feasting Hall', move: 0.75, goes: 'strips a land bare and must move on', target: 'full', corrupt: 0.9, front: 0, exploit: 0.1, opening: 'a stripped land starves it', how: 'feeding the starving', fate: 'devoured' },
};
export const KEYS = Object.keys(SIN);
export const sinData = (S) => SIN[S?.sin] || null;

const SERVANT_NAMES = ['Azhur', 'Belisk', 'Corvane', 'Dhaal', 'Ephrix', 'Ghazra', 'Imrith', 'Jaskul', 'Lamashe', 'Nerzah', 'Oruth', 'Pazrael', 'Quoreth', 'Samiel', 'Tiamoth', 'Uzza', 'Vetis', 'Xaphan', 'Yrsha', 'Zepar'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// give a new sovereign its sin, servants and castle. `old` is the sovereign it inherits from, if any.
export function setup(sim, D, S, old = null) {
  const rng = sim.demonRng;
  if (!S.sin) { S.sin = rng.pick(KEYS.filter((k) => k !== D.lastSin)); }
  D.lastSin = S.sin;
  const k = SIN[S.sin];
  S.mighty = rng.chance(0.14); // about one in seven is exceptionally strong: only these tend to see a war near its limit
  S.lastAttack = sim.year; S.victories = 0; S.share = 0; S.peak = 0;
  if (S.mighty) S.power *= 1.3;
  S.known = null; S.wounds = 0; S.trail = [{ year: sim.year, x: S.x, y: S.y, cell: S.cell, name: sim.placeName(S.cell), feats: [], path: null }];
  const used = new Set();
  S.guards = Array.from({ length: GUARDS }, () => { const n = rng.pick(SERVANT_NAMES.filter((x) => !used.has(x))); used.add(n); return { name: n, alive: true, down: null }; });
  S.castle = old?.castle ? { ...old.castle, kind: k.castle, done: old.castle.done, ruin: false, owner: S.id } : { x: S.x, y: S.y, cell: S.cell, kind: k.castle, place: sim.placeName(S.cell), progress: 0, done: null, ruin: false, owner: S.id };
  S.reserve ||= {};
}

function say(sim, S, sub, title, text, importance = 3, fields = [], at = S) {
  const id = sim.log({ cat: 'demon', sub, title, text, importance, x: at.x, y: at.y, fields, causes: [S.events[S.events.length - 1]] });
  S.events.push(id);
  return id;
}

function build(sim, S, api) {
  const C = S.castle;
  if (C.done != null) return;
  C.progress = Math.min(1, C.progress + 0.12 + 0.03 * Math.min(4, S.dominions.length));
  if (C.progress < 1) return;
  C.done = sim.year; S.power += 700; S.fame += 3; api.tally(sim, 'castles');
  C.event = say(sim, S, 'castle', `The ${C.kind} of ${S.name} stands finished`, `In ${C.place} the last stone was set on the ${C.kind} of ${S.name} ${S.by}. Its ${SIN[S.sin].servants.toLowerCase()} hold the gates.`, 4,
    [['Sovereign', `${S.name} ${S.by}`], ['Castle', C.kind], ['Begun', `Year ${S.born}`], ['Finished', `Year ${sim.year}`]]);
}

// where the sin wants to be
function lure(sim, S) {
  const k = SIN[S.sin], seen = [];
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead' || r.race === 'merfolk') continue;
    for (const s of sim.placesOf(r)) {
      const d = dist(s, S);
      if (d > 1100 || d < 40) continue;
      const w = k.target === 'capital' ? (s.capital ? s.pop : 0) : k.target === 'rich' ? s.pop * (s.tier + 1) : k.target === 'full' ? s.pop : k.target === 'strong' ? (s.capital ? soldiersOf(sim, r) : 0) : 1;
      if (w > 0) seen.push({ s, w: w / (d + 150) });
    }
  }
  return seen.length ? sim.demonRng.weighted(seen, (o) => o.w).s : null;
}

function go(sim, S, to, why) {
  const route = landRoute(sim, S, to);
  if (!route || route.km > 1600) return false;
  S.x = to.x; S.y = to.y; S.cell = to.cell;
  const name = to.name || sim.placeName(to.cell);
  S.trail.push({ year: sim.year, x: to.x, y: to.y, cell: to.cell, name, feats: [], path: route.pts, mode: 'land' });
  if (S.trail.length > 60) S.trail.splice(1, 1);
  const home = to.cell === S.castle.cell;
  if (home || sim.year - (S.toldMove || 0) >= 5) { S.toldMove = sim.year; say(sim, S, 'move', home ? `${S.name} returns to the ${S.castle.kind}` : `${S.name} moves to ${name}`, `${S.name} ${S.by} ${why}.`, 2); }
  return true;
}

function move(sim, S, api) {
  const rng = sim.demonRng, k = SIN[S.sin], C = S.castle;
  const home = S.cell === C.cell;
  if (S.wounds > 0) {
    if (!home) { if (go(sim, S, { x: C.x, y: C.y, cell: C.cell, name: C.place }, 'drew back, wounded, to heal behind its guards')) api.tally(sim, 'withdrawals'); return; }
    if (rng.chance(0.35)) S.wounds--;
    return;
  }
  if (C.done == null && S.sin !== 'wrath') return; // it oversees the building
  if (!rng.chance(k.move)) return;
  if (!home && rng.chance(S.sin === 'gluttony' ? 0.05 : 0.45)) { go(sim, S, { x: C.x, y: C.y, cell: C.cell, name: C.place }, 'came home to rest between campaigns'); return; }
  const to = lure(sim, S);
  if (to && go(sim, S, to, k.goes)) api.tally(sim, 'moves');
}

// word of the sin: it takes witnesses
function learn(sim, S, api) {
  if (S.known != null) return;
  if (S.assaults + S.dominions.length + (sim.year - S.born) / 4 < 5) return;
  S.known = sim.year; api.tally(sim, 'sinKnown');
  const k = SIN[S.sin];
  say(sim, S, 'sin-known', `The sin of ${S.name} is named: ${k.name}`, `Enough witnesses have lived to compare their tales. ${S.name} ${S.by} is ruled by ${k.name.toLowerCase()}: it ${k.goes}, corrupts by ${k.how}, and ${k.opening}.`, 4, [['Sin', k.name], ['Servants', k.servants], ['Opening', k.opening]]);
}

function servants(sim, S) {
  const k = SIN[S.sin], cap = S.power * (S.castle.done != null ? 0.16 : 0.08);
  const have = (S.reserve[k.servant] || 0) * k.pow;
  if (have < cap) S.reserve[k.servant] = (S.reserve[k.servant] || 0) + Math.min(cap - have, S.power * 0.015) / k.pow;
  // a fallen guard is replaced only slowly
  const gone = S.guards.find((g) => !g.alive && sim.year - g.down >= (S.mighty ? 9 : 40));
  if (gone && S.cell === S.castle.cell) { gone.alive = true; gone.down = null; }
}

// the part of the world's settled places that answers to the sovereign
export function share(sim) {
  let all = 0, held = 0;
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead' || r.race === 'merfolk') continue;
    const n = sim.placesOf(r).length;
    all += n; if (r.dominion) held += n;
  }
  return all ? held / all : 0;
}

export function year(sim, D, S, api) {
  S.share = share(sim); S.peak = Math.max(S.peak, S.share);
  build(sim, S, api); servants(sim, S); learn(sim, S, api); move(sim, S, api);
}

export const guardsLeft = (S) => S.guards.filter((g) => g.alive).length;
export const worth = (S, r, sim) => {
  const k = SIN[S.sin];
  if (k.target === 'strong') return clamp(soldiersOf(sim, r) / 3000, 0.5, 2);
  if (k.target === 'rich') return clamp(Math.max(0, r.treasury || 0) / 600, 0.5, 2);
  if (k.target === 'full' || k.target === 'capital') return clamp(sim.placesOf(r).reduce((t, s) => t + s.pop, 0) / 30000, 0.5, 2);
  return 1;
};

// the throne is empty: the castle is left as a ruin
export function fallen(S) { if (S.castle) S.castle.ruin = true; }
export function anyLand(sim) { for (let t = 0; t < 400; t++) { const i = sim.demonRng.int(0, N - 1); if (!isWaterBiome(sim.world.biome[i])) { const [x, y] = cellCenterKm(i); return { x, y, cell: i }; } } return null; }
