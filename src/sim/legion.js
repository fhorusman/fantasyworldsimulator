// Stage 13: the sovereign's legions. No treasury and no pay: every monster follows the sovereign's authority.
// The host is a reserve of creatures mustered from the dens in reach, split into fronts under generals. A front marches
// overland from a camp, builds new camps wherever it needs them, fights several battles a year, eats the people it
// beats (and its own weakest when hungry), and meets defenders who use the ordinary modifiers and their allies.
// Apex beasts that follow the sovereign are sent to raze cities. All chance comes from `sim.demonRng`.
import { facet } from './mind.js';
import { clamp } from '../core/rng.js';
import { CELL, GW, GH, N, B, isWaterBiome, kmToCell } from '../gen/constants.js';
const BIOME_NAME = []; for (const k of Object.keys(B)) BIOME_NAME[B[k]] = k;
import { RACES, SPECIES } from './defs.js';
import { level, grace, nearMana, TECH, FAITH, MAGIC } from './crafts.js';
import { soldiersOf, bleed } from './war.js';
import { stationed, musterPoint } from './frontiers.js';
import { campaign as marchCheck, travel, GROUND } from './logistics.js';
import { summon, mageName } from './mages.js';
import { fullName, kill } from './realms.js';
import { destroy } from './settlements.js';
import { startRampage } from './apex.js';
import { sinData, worth, share, HALF } from './sins.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const REACH = 650, PULL = 0.9, SEASON = 270, KM_DAY = 22;

// ---- kinds of creature -------------------------------------------------------------------------------------
const OWN = {
  brood: { name: 'Dark-born', pow: 1.3 }, thrall: { name: 'Thralls', pow: 1 },
  // the servants of the sins (src/sim/sins.js)
  ifrit: { name: 'Ifrits', pow: 2.6 }, sleeper: { name: 'Sleeping demons', pow: 3 }, incubus: { name: 'Succubi and incubi', pow: 1.8 }, leviathan: { name: 'Leviathans', pow: 3.2 },
  warbehemoth: { name: 'War behemoths', pow: 3.4 }, wendigo: { name: 'Wendigos', pow: 2.4 }, taotie: { name: 'Taotie', pow: 2.8 },
};
// creatures of the sea cannot march overland; they serve only against towns on the shore
export const isSea = (k) => k === 'leviathan' || !!SPECIES[k]?.sea;
export const powOf = (k) => OWN[k]?.pow ?? SPECIES[k]?.pow ?? 1;
export const nameOf = (k) => OWN[k]?.name ?? SPECIES[k]?.name ?? k;
export const strength = (comp) => Object.entries(comp).reduce((t, [k, n]) => t + n * powOf(k), 0);
const addTo = (comp, k, n) => { comp[k] = (comp[k] || 0) + n; };
const scale = (comp, f) => { for (const k of Object.keys(comp)) { comp[k] *= f; if (comp[k] < 0.5) delete comp[k]; } };
const copy = (comp) => ({ ...comp });
const listKinds = (comp, n = 3) => {
  const k = Object.entries(comp).sort((a, b) => b[1] * powOf(b[0]) - a[1] * powOf(a[0])).slice(0, n).map(([key]) => nameOf(key).toLowerCase());
  return k.length > 1 ? `${k.slice(0, -1).join(', ')} and ${k[k.length - 1]}` : k[0] || 'nameless horrors';
};
export const totalHost = (S) => strength(S.reserve || {}) + (S.fronts || []).reduce((t, f) => t + strength(f.army), 0);

export function ensure(S) {
  if (!S.reserve) { S.reserve = {}; addTo(S.reserve, 'brood', (S.host || 3000) / 1.3); S.fronts = []; S.lastHost = totalHost(S); S.host = S.lastHost; }
  return S;
}
// other parts of the simulation still add to or take from `S.host`; fold those changes into the reserve
function sync(S) {
  const now = totalHost(S), delta = S.host - S.lastHost;
  if (Math.abs(delta) > 1 && Math.abs(S.host - now) > 1) {
    if (delta > 0) addTo(S.reserve, 'thrall', delta);
    else hurt(S, -delta);
  }
  S.host = S.lastHost = totalHost(S);
}
export function hurt(S, amount) {
  const total = totalHost(S);
  if (total <= 0) return;
  const f = clamp(1 - Math.min(amount, total * 0.5) / total, 0.5, 1);
  scale(S.reserve, f);
  for (const fr of S.fronts) scale(fr.army, f);
  S.host = S.lastHost = totalHost(S);
}
export const addThralls = (S, n) => { addTo(S.reserve, 'thrall', Math.max(0, Math.min(n, S.power * 1.4 - totalHost(S)))); S.host = S.lastHost = totalHost(S); };

// ---- what is in reach: the dens and great beasts near the seat and the dominions ------------------------------
function monstersIn(sim, pts) {
  const near = (o) => pts.some((p) => dist(o, p) < REACH);
  const dens = sim.dens.filter((d) => d.alive && d.pop > d.cap * 0.15 && near(d));
  const beasts = sim.beasts.filter((b) => b.alive && !b.rampage && near(b));
  const capacity = dens.reduce((t, d) => t + d.pop * powOf(d.key) * PULL, 0) + beasts.reduce((t, b) => t + b.power * 0.5, 0);
  return { dens, beasts, capacity };
}
function muster(sim, S, api) {
  const m = monstersIn(sim, api.presence(sim, S));
  S.reach = m.capacity;
  const need = (Math.min(S.power * 1.3, m.capacity) - totalHost(S)) * 0.25;
  if (need > 0) {
    const pool = m.dens.reduce((t, d) => t + Math.max(0, d.pop - d.cap * 0.15) * powOf(d.key) * PULL, 0);
    const take = Math.min(need, pool);
    if (take > 0) {
      const phi = take / pool;
      for (const d of m.dens) { const free = Math.max(0, d.pop - d.cap * 0.15), n = free * PULL * phi; d.pop -= n; addTo(S.reserve, d.key, n); }
    }
    // great beasts in reach lend a part of their might as dark-born spawn, without dying
    const lent = Math.min(need - take, m.beasts.reduce((t, b) => t + b.power * 0.5, 0) * 0.14);
    if (lent > 0) addTo(S.reserve, 'brood', lent / powOf('brood'));
  }
  addTo(S.reserve, 'brood', 20 + 35 * S.victories + 45 * S.dominions.length); // the dark breeds faster with every war won
  return m;
}

// ---- roads and paths ---------------------------------------------------------------------------------------
// the host walks any land; where the target realm has a road network it may use that when it is faster
export function landRoute(sim, a, b) {
  const from = a.cell ?? (Math.floor(a.y / CELL) * GW + Math.floor(a.x / CELL)), to = b.cell ?? (Math.floor(b.y / CELL) * GW + Math.floor(b.x / CELL));
  const land = (i) => !isWaterBiome(sim.world.biome[i]);
  if (!land(from) || !land(to)) return null;
  const prev = new Int32Array(N).fill(-2), queue = new Int32Array(N);
  let h = 0, t = 0; queue[t++] = from; prev[from] = -1;
  const dx = [1, -1, 0, 0, 1, 1, -1, -1], dy = [0, 0, 1, -1, 1, -1, 1, -1];
  let found = false;
  while (h < t && !found) {
    const c = queue[h++], cx = c % GW, cy = (c / GW) | 0;
    for (let k = 0; k < 8; k++) {
      const x = cx + dx[k], y = cy + dy[k];
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      const i = y * GW + x;
      if (prev[i] !== -2 || !land(i)) continue;
      prev[i] = c; queue[t++] = i;
      if (i === to) { found = true; break; }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let c = to; c !== -1; c = prev[c]) cells.push(c);
  cells.reverse();
  let km = 0, slow = 0; const pts = [];
  cells.forEach((c, i) => {
    const x = (c % GW) * CELL + CELL / 2, y = ((c / GW) | 0) * CELL + CELL / 2;
    if (i) {
      const p = cells[i - 1], step = Math.hypot(((c % GW) - (p % GW)) * CELL, (((c / GW) | 0) - ((p / GW) | 0)) * CELL);
      // monsters care less for rough ground than soldiers do, but mountains and swamps still slow a host
      km += step; slow += step * (1 + ((GROUND[BIOME_NAME[sim.world.biome[c]]]?.[0] ?? 2) - 1) * 0.45);
    }
    if (i % 6 === 0 || i === cells.length - 1) pts.push([x, y]);
  });
  return { km, days: slow / KM_DAY, pts, how: 'a path of its own across the land' };
}
function roadRoute(sim, realm, origin, to) {
  if (!origin?.cell || !origin.tier) return null; // only from a settlement
  try {
    const t = travel(sim, realm, origin, to, { sail: false });
    if (t && t.mode === 'march' && t.days) return { km: Math.max(t.km || 0, dist(origin, to)), days: t.days, how: `the roads of ${realm.name}` };
  } catch { /* no network there */ }
  return null;
}

// ---- generals --------------------------------------------------------------------------------------------
const WARLORD = ['Gruk', 'Mazog', 'Throg', 'Skarn', 'Vorg', 'Ulmak', 'Drazh', 'Nargul', 'Krell', 'Bhaal', 'Orzuk', 'Hesk', 'Zarn', 'Morgat', 'Ghul', 'Rakh', 'Urdak', 'Szeth', 'Brul', 'Kazog'];
const EPI = ['the Gorger', 'the Pale', 'Bonegrinder', 'the Burner', 'Skullsplitter', 'the Unfed', 'Rotjaw', 'the Black Tide', 'Ironhide', 'the Hollow'];
function pickGeneral(sim, S, rng) {
  const busy = new Set(S.fronts.map((f) => f.general.char).filter((x) => x != null));
  const led = new Set(S.fronts.map((f) => f.general.name));
  const guard = S.guards.find((g) => g.alive && !led.has(`${g.name} of the ${sinData(S).servants}`));
  if (guard && rng.chance(0.3)) return { char: null, name: `${guard.name} of the ${sinData(S).servants}`, martial: clamp(rng.range(0.6, 0.9), 0, 1), servant: true };
  const free = S.generals.map((id) => sim.chars[id]).filter((c) => c?.alive && !busy.has(c.id) && !c.captive);
  if (free.length && rng.chance(0.65)) { const c = free.sort((a, b) => b.martial - a.martial)[0]; return { char: c.id, name: fullName(c), martial: c.martial }; }
  return { char: null, name: `${rng.pick(WARLORD)} ${rng.pick(EPI)}`, martial: clamp(rng.range(0.35, 0.85), 0, 1), warlord: true };
}

// ---- defenders: the ordinary modifiers ---------------------------------------------------------------------
function defenceMod(sim, D, t) {
  const b = sim.world.biome[t.cell];
  const wonderGuard = t.wonders.some((w) => sim.wonders[w].alive && !sim.wonders[w].damaged && /Gate|Wall|Labyrinth|Sanctum|Fortress|Golem/.test(sim.wonders[w].name)) ? 0.35 : 0;
  let mod = 1.08 + RACES[D.race].habitat[b] * 0.28 + t.walls * 0.17 + wonderGuard;
  if ((D.wardUntil || 0) > sim.year) mod += 0.35;
  if (D.race === 'fae') mod += 0.9;
  if (D.race === 'birdman') mod += 0.45;
  if (D.race === 'gnome') mod += 0.25;
  if (t.walls >= 1) mod += t.walls * 0.09 * Math.max(0, level(D, TECH) - 0.25);
  const holy = (t.capital || t.wonders.length > 0 || (t.tier >= 2 && t.religion === D.religion)) && D.race !== 'undead';
  mod += (holy ? 0.24 : 0.07) * level(D, FAITH);
  if (D.race === 'fae' || D.race === 'elf') mod += 0.1 * grace(sim, D, 'moon');
  return mod;
}
function commanderOf(sim, realm) {
  const ruler = sim.ruler(realm);
  const gens = realm.generals.map((i) => sim.chars[i]).filter((g) => g?.alive && !g.captive);
  if (ruler?.alive && !ruler.captive && ruler.martial > 0.62) gens.push(ruler);
  const best = gens.sort((a, b) => b.martial - a.martial)[0];
  return best ? { name: fullName(best), martial: best.martial } : { name: 'its captains', martial: 0.35 };
}
// realms bound to the target by alliance, vassalage or overlordship answer the call when they can reach the place
function alliesAnswer(sim, D, t, rng) {
  const out = [];
  for (const o of sim.aliveRealms()) {
    if (o === D || o.dominion || o.race === 'undead') continue;
    const bound = (D.alliance != null && o.alliance === D.alliance) || o.overlord === D.id || D.overlord === o.id;
    if (!bound || !rng.chance(0.75)) continue;
    const men = Math.round(soldiersOf(sim, o) * 0.3);
    if (men < 30) continue;
    const from = musterPoint(sim, o, t);
    const c = marchCheck(sim, o, from, t, men, { kind: 'normal' });
    if (c.ok && c.arrive > 20) out.push({ r: o, n: Math.round(c.arrive), days: Math.round(c.days || 0) });
  }
  return out.slice(0, 4);
}

// ---- fronts ------------------------------------------------------------------------------------------------
const campNear = (sim, T, from) => {
  const d = Math.max(1, dist(T, from));
  for (const off of [38, 24, 12]) {
    const x = T.x + ((from.x - T.x) / d) * off, y = T.y + ((from.y - T.y) / d) * off;
    const i = Math.floor(y / CELL) * GW + Math.floor(x / CELL);
    if (i >= 0 && i < N && !isWaterBiome(sim.world.biome[i])) return { x, y };
  }
  return { x: T.x, y: T.y };
};
const compTable = (title, comp, before = null) => ({
  title, head: before ? ['Kind', 'Creatures', 'Strength', 'Fell'] : ['Kind', 'Creatures', 'Strength'],
  rows: Object.entries(before || comp).sort((a, b) => b[1] * powOf(b[0]) - a[1] * powOf(a[0])).map(([k, n]) => (before
    ? [nameOf(k), fmt(n), fmt(n * powOf(k)), fmt(Math.max(0, n - (comp[k] || 0)))] : [nameOf(k), fmt(comp[k]), fmt(comp[k] * powOf(k))])),
});

function launch(sim, D, S, api) {
  const rng = sim.demonRng;
  const maxFronts = clamp(1 + Math.floor(S.power / 5000) + (S.dominions.length >= 2 ? 1 : 0) + sinData(S).front + Math.floor(S.dominions.length / 4), 1, 7);
  if (S.fronts.length >= maxFronts) return;
  const reserveStr = strength(S.reserve);
  // no new war once half the world is held
  if (share(sim) >= HALF || reserveStr < S.power * 0.12 || !rng.chance(0.95 * (S.wounds ? 0.4 : 1))) return;
  const pts = api.presence(sim, S), taken = new Set(S.fronts.map((f) => f.realm));
  const cands = [];
  for (const r of sim.aliveRealms()) {
    if (r.dominion || r.race === 'undead' || r.race === 'merfolk' || taken.has(r.id)) continue;
    let best = 1e9, at = null, from = null;
    for (const s of sim.placesOf(r)) for (const p of pts) { const d = dist(s, p); if (d < best) { best = d; at = s; from = p; } }
    if (!at || best > 700 + 90 * S.dominions.length) continue;
    const def = Math.max(120, soldiersOf(sim, r)) * (1 + 0.12 * (at.walls || 0));
    const odds = (reserveStr * 0.6) / def;
    if (odds >= 0.3) cands.push({ r, d: best, s: at, from, odds }); // hopeless fights are not started; weaker prey is likelier
  }
  if (!cands.length) return;
  const T = rng.weighted(cands, (c) => clamp(c.odds, 0.3, 2) * worth(S, c.r, sim) * remembers(sim, S, c.r) / (c.d + 80));
  const r = T.r, ruler = sim.ruler(r);
  const def0 = Math.max(120, soldiersOf(sim, r)) * (1 + 0.12 * (T.s.walls || 0));
  const e = ruler ? api.evilOf(ruler) : { factor: 1 };
  api.know(sim, S, T.s.x, T.s.y);
  S.assaults++; api.tally(sim, 'assaults');
  if (ruler && e.factor >= 1.3 && reserveStr / def0 >= terms(S)) { api.breakRealm(sim, D, S, r, ruler, 1, true); return; }
  const route = landRoute(sim, T.from, T.s);
  if (!route || route.km > 1900 + 120 * S.dominions.length) return;
  const origin = T.from.realm != null ? sim.capital(sim.realms[T.from.realm]) : null;
  const road = origin ? roadRoute(sim, r, origin, T.s) : null;
  if (road && road.days < route.days) { route.days = road.days; route.how = road.how; if (road.km) route.km = road.km; if (road.pts) route.pts = road.pts; }
  // the army the general takes: enough to beat the defenders, never more than most of the reserve
  const coastal = !!T.s.port;
  const usable = coastal ? reserveStr : strength(Object.fromEntries(Object.entries(S.reserve).filter(([k]) => !isSea(k))));
  if (usable < def0 * (S.temper === 'rash' ? 0.34 : 0.4)) return;
  const want = clamp(def0 * (S.temper === 'careless' ? 1.15 : 1.3), usable * 0.25, usable * 0.6), phi = want / usable, army = {};
  for (const k of Object.keys(S.reserve)) { if (!coastal && isSea(k)) continue; const n = S.reserve[k] * phi; if (n >= 0.5) { addTo(army, k, n); S.reserve[k] -= n; } }
  const general = pickGeneral(sim, S, rng);
  D.frontSeq = (D.frontSeq || 0) + 1;
  const f = { id: D.frontSeq, sov: S.id, realm: r.id, general, army, size0: strength(army), want: def0 * 1.3, start: sim.year, route, progress: 0, state: 'marching', camp: null,
    x: T.from.x, y: T.from.y, target: T.s.id, battles: 0, won: 0, lost: 0, drawn: 0, killed: 0, eaten: 0, held: [], food: 25, razed: 0, ate: 0 };
  const id = sim.log({
    cat: 'demon', sub: 'war', title: `${general.name} marches on ${r.name}`, importance: 4, x: T.s.x, y: T.s.y, realms: [r.id], settlements: [T.s.id], causes: [sim.recall(r, 'demon', 15)?.event ?? (T.from.realm != null ? sim.realms[T.from.realm].dominion?.event : null) ?? null],
    text: `${r.name} would not bend the knee, so ${S.name} gave ${general.name} ${listKinds(army)} and sent them against it. They break camp at ${T.from.realm != null && sim.capital(sim.realms[T.from.realm]) ? sim.capital(sim.realms[T.from.realm]).name : sim.placeName(T.from.cell ?? kmToCell(T.from.x, T.from.y))} and go ${fmt(route.km)} km by ${route.how}, about ${Math.max(1, Math.round(route.days))} days.`,
    fields: [['Realm', r.name], ['Commander', general.name], ['Host', `${fmt(strength(army))} strength`], ['Journey', `${fmt(route.km)} km, ${Math.max(1, Math.round(route.days))} days by ${route.how}`], ['Defenders', fmt(def0)]],
    tables: [compTable('The host that marches', army)],
  });
  f.event = id; S.events.push(id); sim.remember(r, 'demon', id);
  S.fronts.push(f);
}

// it does not forget the people of one who wounded it
const remembers = (sim, S, r) => (S.marks?.some((m) => sim.chars[m.ch]?.realm === r.id) ? 1.8 : 1);
// how much stronger it must be before terms are offered in place of war: the cruel would sooner have the war
const terms = (S) => 1.5 + (S.mind ? (facet(S.mind, 'cruelty') - 70) / 200 : 0);

function feed(sim, S, f, api) {
  const A = strength(f.army);
  f.food -= A * 0.06 * (f.state === 'marching' ? 0.5 : 1);
  f.starved = false;
  if (f.food >= 0) return;
  const eatenBy = (from) => { S.eaten += from; f.eaten += from; api.tally(sim, 'eaten', from); };
  // first the people of the lands around the camp
  const near = sim.settlementsNear(f.camp?.x ?? f.x, f.camp?.y ?? f.y, 90, (s) => s.state === 'alive' && s.race !== 'undead').sort((a, b) => b.pop - a.pop).slice(0, 3);
  for (const s of near) {
    const take = Math.min(s.pop * 0.02, -f.food);
    if (take <= 0) break;
    s.pop -= take; s.unrest = Math.min(100, s.unrest + 4); f.food += take; eatenBy(take);
    if (f.food >= 0) return;
  }
  // then, hungry, the host eats its own weakest
  let short = -f.food, lost = 0;
  const kinds = Object.keys(f.army).sort((a, b) => powOf(a) - powOf(b));
  for (const k of kinds) {
    const n = Math.min(f.army[k] * 0.12, short / powOf(k));
    if (n <= 0) continue;
    f.army[k] -= n; short -= n * powOf(k); lost += n * powOf(k);
    if (short <= 0) break;
  }
  f.food = 0; f.starved = true; f.ate += lost;
  if (lost >= A * 0.04 && !f.ateLogged?.[sim.year]) {
    (f.ateLogged ||= {})[sim.year] = 1;
    const weak = nameOf(kinds[0]).toLowerCase();
    const id = sim.log({
      cat: 'demon', sub: 'cannibal', title: `The host of ${f.general.name} eats its own`, importance: 3, x: f.camp?.x ?? f.x, y: f.camp?.y ?? f.y, realms: [f.realm], causes: [f.event],
      text: `With no folk left to eat near the camp, the host turned on its weakest: ${weak} fell to the stronger kinds of the same army. ${fmt(lost)} strength was lost to the cookpots and the host fights worse for it.`,
      fields: [['Commander', f.general.name], ['Eaten', `${fmt(lost)} strength of ${weak}`], ['Host left', fmt(strength(f.army))]],
    });
    S.events.push(id);
  }
}

function endFront(sim, S, f, how, text) {
  const r = sim.realms[f.realm];
  if (how === 'won') {
    // the beaten swell the host
    S.victories++; S.power = Math.min(90000, S.power + 900);
    addTo(S.reserve, 'thrall', 600 + 0.3 * f.killed ** 0.8);
  }
  for (const [k, n] of Object.entries(f.army)) addTo(S.reserve, k, n);
  S.fronts = S.fronts.filter((x) => x !== f);
  const id = sim.log({
    cat: 'demon', sub: how === 'won' ? 'war-won' : 'repelled', title: how === 'won' ? `The war on ${r.name} is won` : `${r.name} outlasts the host of ${f.general.name}`, importance: 3, text,
    x: f.camp?.x ?? f.x, y: f.camp?.y ?? f.y, realms: [r.id], causes: [f.event],
    fields: [['Realm', r.name], ['Commander', f.general.name], ['Battles', `${f.won} won, ${f.lost} lost, ${f.drawn} drawn`], ['Years', String(sim.year - f.start + 1)], ['Killed', fmt(f.killed)], ['People eaten', fmt(f.eaten)]],
  });
  S.events.push(id); sim.remember(r, 'demon', id);
}

function fight(sim, D, S, f, api) {
  const rng = sim.demonRng, r = sim.realms[f.realm];
  const places = sim.placesOf(r);
  if (!places.length) { api.breakRealm(sim, D, S, r, sim.ruler(r), 2, false); endFront(sim, S, f, 'won', `Nothing was left of ${r.name} to defend.`); return false; }
  const open = places.filter((s) => !f.held.includes(s.id));
  const from = f.camp || { x: f.x, y: f.y };
  const T = (open.length ? open : places).sort((a, b) => dist(a, from) - dist(b, from))[0];
  f.target = T.id;
  if (!f.camp || dist(f.camp, T) > 60) f.camp = campNear(sim, T, from);
  const before = copy(f.army), A = strength(f.army);
  const aware = r.demonKnown && sim.year - r.demonKnown < 40 ? 1.1 : 1;
  const gD = commanderOf(sim, r);
  const nD = Math.max(20, Math.round(soldiersOf(sim, r) * 0.45 + stationed(T) * 0.55));
  const allies = alliesAnswer(sim, r, T, rng);
  const nAll = allies.reduce((t, a) => t + a.n, 0);
  let defMod = defenceMod(sim, r, T) * aware;
  // a great mage of the defenders may stand against the host once a year
  let mage = null;
  const q = summon(sim, r, T);
  if (q?.c?.alive && q.c.mage.fought !== sim.year) {
    const m = q.c, node = nearMana(sim, T.x, T.y, 80);
    const boost = (0.25 + 0.6 * m.mage.power + (node ? 0.75 * m.mage.power : 0)) * (0.7 + 0.65 * level(r, MAGIC));
    m.mage.fought = sim.year; defMod *= 1 + boost; mage = `${mageName(m)}: strength up ${Math.round(boost * 100)}%`;
  }
  const fed = f.starved ? 0.85 : 1;
  const dread = 1 + 0.006 * Math.min(30, S.fame);
  const pA = A * (1 + f.general.martial * 0.5) * (1 + 0.05 * Math.min(12, S.victories + S.dominions.length)) * fed * dread * (f.rage || 1) * Math.exp(rng.gauss() * 0.2);
  const q0 = RACES[r.race].q || 1;
  const pD = (nD * q0 + allies.reduce((t, a) => t + a.n * (RACES[a.r.race].q || 1), 0)) * (1 + gD.martial * 0.55) * defMod * Math.exp(rng.gauss() * 0.2);
  const ratio = pA / pD, win = ratio > 1;
  const edge = clamp(Math.max(ratio, 1 / ratio) - 1, 0, 1.5);
  const loserFrac = clamp(0.17 + edge * 0.24 + rng.range(-0.04, 0.07), 0.08, 0.65);
  const winnerFrac = clamp(loserFrac * 0.62 / (1 + edge) + rng.range(-0.01, 0.03), 0.02, 0.45);
  // the weak die first
  const lossA = win ? winnerFrac : loserFrac;
  for (const k of Object.keys(f.army)) f.army[k] *= 1 - clamp(lossA * (powOf(k) < 2 ? 1.25 : 0.8), 0, 0.8);
  scale(f.army, 1);
  const lossD = Math.round((nD + nAll) * (win ? loserFrac : winnerFrac));
  const shareOwn = lossD * (nD / (nD + nAll));
  bleed(sim, r, shareOwn);
  for (const a of allies) bleed(sim, a.r, lossD * (a.n / (nD + nAll)));
  f.battles++; f.killed += lossD; S.killed += lossD; api.know(sim, S, T.x, T.y);
  const head = { cat: 'demon', sub: 'battle', x: T.x, y: T.y, realms: [r.id, ...allies.map((a) => a.r.id)], settlements: [T.id], causes: [f.event], importance: 3 };
  const fields = [['Place', T.name], ['Commander', f.general.name], ['Defending commander', gD.name], ['Host against defenders', `${fmt(A)} to ${fmt(nD + nAll)}`], ...(allies.length ? [['Allies came', allies.map((a) => `${a.r.name} (${fmt(a.n)})`).join(', ')]] : []), ...(mage ? [['Defending mage', mage]] : []), ...(f.starved ? [['Host', 'Hungry and fighting poorly']] : [])];
  const tables = (comp) => [compTable('The sovereign’s host', comp, before), { title: 'The defenders', head: ['Realm', 'Soldiers', 'Commander'], rows: [[r.name, fmt(nD), gD.name], ...allies.map((a) => [a.r.name, fmt(a.n), 'allied'])] }];
  if (win) {
    const walled = T.walls >= 2 && ratio < 1.15;
    if (walled) {
      T.walls = Math.max(0, T.walls - 1); f.drawn++; f.rage = 1;
      const id = sim.log({ ...head, title: `${T.name} holds its walls against ${listKinds(before, 2)}`, text: `${f.general.name}'s host won the field before ${T.name} but could not carry the walls.`, fields, tables: tables(f.army) });
      S.events.push(id); sim.remember(r, 'demon', id);
    } else {
      const dead = Math.round(T.pop * clamp(0.25 + 0.3 * edge, 0.2, 0.75));
      T.pop -= dead; T.unrest = Math.min(100, T.unrest + 30); T.damage = Math.min(0.5, (T.damage || 0) + 0.3);
      const eaten = dead * 0.6;
      f.food += eaten; f.eaten += eaten; S.eaten += eaten; api.tally(sim, 'eaten', eaten);
      f.won++; f.held.push(T.id); T.demonStruck = sim.year; f.rage = 1.08; S.struck++; S.fame += 1.2; S.killed += dead; f.killed += dead;
      const wholeRealm = f.held.length >= Math.max(1, Math.ceil(places.length * 0.5)) || T.capital;
      const razing = T.pop < 150;
      const id = sim.log({ ...head, title: `${listKinds(before, 1).replace(/^./, (c) => c.toUpperCase())} take ${T.name} from ${r.name}`,
        text: `${f.general.name}'s host fell on ${T.name}. ${fmt(dead)} townsfolk died, ${fmt(eaten)} of them in the cookpots, and ${fmt(lossD)} soldiers fell. ${wholeRealm ? `With ${T.capital ? 'its capital' : 'half its lands'} gone, the realm cannot stand.` : razing ? 'The place was left a ruin.' : 'The host makes a new camp and looks to the next place.'}`,
        fields: [...fields, ['Townsfolk killed', fmt(dead)], ['Eaten by the host', fmt(eaten)]], tables: tables(f.army) });
      S.events.push(id); sim.remember(r, 'demon', id); api.tally(sim, 'strikes');
      if (razing) destroy(sim, T, { cause: `the host of ${S.name}`, event: id, obliterate: T.tier <= 1 });
      f.camp = null;
      if (wholeRealm) {
        api.breakRealm(sim, D, S, r, sim.ruler(r), ratio, false);
        endFront(sim, S, f, 'won', `${r.name} fell to ${f.general.name} after ${f.battles} battle${f.battles === 1 ? '' : 's'} over ${sim.year - f.start + 1} year${sim.year === f.start ? '' : 's'}. Its lands now answer to the ${S.title.toLowerCase()}.`);
        return false;
      }
    }
  } else {
    f.lost++; f.rage = 1;
    r.stability = Math.min(100, r.stability + 2); r.legitimacy = Math.min(100, (r.legitimacy || 50) + 2);
    api.tally(sim, 'repelled');
    let slain = '';
    if (rng.chance(0.3)) {
      if (f.general.char != null && sim.chars[f.general.char]?.alive) { kill(sim, sim.chars[f.general.char], `slain leading the host of ${S.name} at ${T.name}`); S.generals = S.generals.filter((x) => x !== f.general.char); api.tally(sim, 'generalsKilled'); }
      slain = ` ${f.general.name} fell in the rout.`;
      f.general = pickGeneral(sim, S, rng); f.general.char = f.general.char ?? null;
    }
    const id = sim.log({ ...head, title: `${r.name} beats back ${listKinds(before, 2)} at ${T.name}`, text: `The defenders of ${T.name}${allies.length ? ` and their allies` : ''} held the line and the host broke.${slain}`, fields, tables: tables(f.army) });
    S.events.push(id); sim.remember(r, 'demon', id);
  }
  if (strength(f.army) < f.size0 * 0.2 || f.battles >= 18) {
    endFront(sim, S, f, 'lost', `The host of ${f.general.name} was spent after ${f.battles} battles and crawled back into the dark. ${r.name} still stands.`);
    return false;
  }
  return true;
}

function frontYear(sim, D, S, f, api) {
  const rng = sim.demonRng, r = sim.realms[f.realm];
  if (share(sim) >= HALF) { endFront(sim, S, f, 'lost', `${S.name} holds half the world, and called the host of ${f.general.name} home to guard it.`); return; }
  if (!r?.alive || r.dominion) { endFront(sim, S, f, 'lost', 'The realm it marched on was no longer there to take.'); return; }
  // reinforcement from the reserve
  if (strength(f.army) < f.want * 0.7 && strength(S.reserve) > 0) {
    const pull = clamp(strength(S.reserve) * 0.2, 0, f.want - strength(f.army)), phi = pull / strength(S.reserve);
    for (const k of Object.keys(S.reserve)) { const n = S.reserve[k] * phi; addTo(f.army, k, n); S.reserve[k] -= n; }
  }
  let days = SEASON;
  if (f.state === 'marching') {
    const left = f.route.days - f.progress;
    if (left > days) {
      f.progress += days;
      const at = f.progress / f.route.days, pts = f.route.pts, k = Math.min(pts.length - 1, Math.floor(at * (pts.length - 1)));
      f.x = pts[k][0]; f.y = pts[k][1];
      feed(sim, S, f, api);
      return;
    }
    days -= left; f.progress = f.route.days;
    const T = sim.settlements[f.target], last = f.route.pts[f.route.pts.length - 1];
    f.camp = campNear(sim, T, { x: last[0], y: last[1] }); f.x = f.camp.x; f.y = f.camp.y; f.state = 'camped';
    const id = sim.log({ cat: 'demon', sub: 'camp', title: `${f.general.name} makes camp before ${T.name}`, importance: 2, x: f.camp.x, y: f.camp.y, realms: [r.id], settlements: [T.id], causes: [f.event],
      text: `After ${Math.round(f.route.days)} days on the march the host of ${f.general.name} dug in ${Math.round(dist(f.camp, T))} km from ${T.name}. ${listKinds(f.army)} ${strength(f.army) > 1 ? 'fill' : 'fills'} the camp.`,
      fields: [['Commander', f.general.name], ['Host', `${fmt(strength(f.army))} strength`], ['Marched', `${fmt(f.route.km)} km by ${f.route.how}`]], tables: [compTable('The host in camp', f.army)] });
    S.events.push(id);
  }
  // several battles a year: each takes about a month, and a new camp a few days more
  const n = clamp(Math.floor(days / 38), 0, 3);
  for (let k = 0; k < n; k++) {
    if (!S.fronts.includes(f)) return;
    if (k > 0 && !rng.chance(k === 1 ? 0.7 : 0.4)) break;
    if (!fight(sim, D, S, f, api)) return;
  }
  if (S.fronts.includes(f)) { if (f.camp) { f.x = f.camp.x; f.y = f.camp.y; } feed(sim, S, f, api); }
}

// ---- apex beasts that follow the sovereign raze cities -------------------------------------------------------
function sendBeasts(sim, D, S, m, api) {
  const rng = sim.demonRng;
  if (!rng.chance(0.3) || totalHost(S) < S.power * 0.2) return;
  const fronts = S.fronts;
  const pool = m.beasts.filter((b) => b.alive && !b.rampage);
  if (!pool.length) return;
  const b = rng.pick(pool);
  // a beast is sent only against a front within its reach; otherwise it ravages the lands around its lair
  const near = fronts.filter((f) => sim.placesOf(sim.realms[f.realm]).some((s) => dist(s, b) < 900));
  const front = near.length ? rng.pick(near) : null;
  const target = front ? sim.realms[front.realm] : null;
  if (!startRampage(sim, b, { kind: 'demon', cause: front?.event ?? null, text: target ? `${b.name} answered the call of ${S.name} and set out to raze the cities of ${target.name}.` : `${b.name} answered the call of ${S.name} and fell on the lands around its lair, nearest first.` })) return;
  if (target) {
    const n = b.rampage.queue.length;
    b.rampage.queue = sim.placesOf(target).filter((p) => dist(p, b) < 900).sort((p, q) => dist(p, b) - dist(q, b)).slice(0, Math.max(2, Math.min(8, n))).map((s) => s.id);
  } else b.rampage.queue = b.rampage.queue.filter((id) => !sim.realms[sim.settlements[id].realm]?.dominion);
  S.fame += 0.5; api.tally(sim, 'sent');
  if (target) api.tally(sim, 'razed');
}

// ---- the year ---------------------------------------------------------------------------------------------
export function year(sim, D, S, api) {
  ensure(S);
  sync(S);
  const m = muster(sim, S, api);
  launch(sim, D, S, api);
  if (S.victories >= 1 || S.mighty || sim.year - S.born < 12) launch(sim, D, S, api); // a rising host opens wars faster
  for (const f of [...S.fronts]) if (S.fronts.includes(f)) frontYear(sim, D, S, f, api);
  sendBeasts(sim, D, S, m, api);
  const cap = S.power * 1.4;
  if (totalHost(S) > cap) hurt(S, totalHost(S) - cap); // what cannot be fed or led wanders off
  S.host = S.lastHost = totalHost(S);
}

// when the sovereign falls the monsters go back to their lairs
export function disband(sim, S) {
  if (!S.reserve) return;
  const all = { ...S.reserve };
  for (const f of S.fronts || []) for (const [k, n] of Object.entries(f.army)) addTo(all, k, n);
  for (const [k, n] of Object.entries(all)) {
    const dens = sim.dens.filter((d) => d.alive && d.key === k).sort((a, b) => dist(a, S) - dist(b, S));
    if (dens.length) dens[0].pop = Math.min(dens[0].cap * 1.3, dens[0].pop + n);
  }
  S.reserve = {}; S.fronts = []; S.host = S.lastHost = 0;
}

export const frontsOf = (S) => S.fronts || [];
export const compOf = (f) => f.army;
