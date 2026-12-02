// Frontiers: where each realm's soldiers stand, the claims it stakes on open land, the pioneers who
// fill them, and the fights that break out when two peoples reach for the same ground.
import { clamp } from '../core/rng.js';
import { nearMana, manaNodes, MAGIC } from './crafts.js';
import { GW, GH, CELL, B, isForestBiome } from '../gen/constants.js';
import { RESOURCES } from '../gen/features.js';
import { RACES, raceFood, brawn } from './defs.js';
import { hands } from './demography.js';
import { temperOf } from './rulers.js';
import { soldiersOf, activeWarsOf, atWar } from './war.js';
import { suitability, spacingOk, foundColony, capacity, destroy, transfer, aroundCell, MAX_SETTLEMENTS } from './settlements.js';
import { canSettle, campaign } from './logistics.js';
import { afford, spend } from './finance.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const ROOT_POP = 900; // a frontier post this size has taken root and becomes a village
export const ROOT_YEARS = 15;
const FIELD_SHARE = 0.3; // part of the army that marches with the banners in wartime

// ---- where a place stands ------------------------------------------------------
export const STANDS = {
  hostile: 'Hostile border', border: 'Border', frontier: 'Frontier post', wild: 'Wild frontier', heart: 'Heartland',
};
// two rings of sample points, 50 and 100 km out
const RING = [5, 10].flatMap((r) => Array.from({ length: 12 }, (_, i) => [Math.round(Math.cos((i + (r > 5 ? 0.5 : 0)) * Math.PI / 6) * r), Math.round(Math.sin((i + (r > 5 ? 0.5 : 0)) * Math.PI / 6) * r)]));

export function lookAround(sim, s) {
  const { world, owner, danger } = sim;
  const x = s.cell % GW, y = (s.cell / GW) | 0, sea = s.race === 'merfolk';
  const foreign = new Map();
  let wild = danger[s.cell] * 3, open = 0;
  for (const [dx, dy] of RING) {
    const X = x + dx, Y = y + dy;
    if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
    const i = Y * GW + X;
    if (sea !== (world.h[i] < 0)) continue; // armies do not threaten across the water's edge in the same way
    const o = owner[i];
    if (o >= 0 && o !== s.realm) foreign.set(o, (foreign.get(o) || 0) + 1);
    else if (o < 0) { open++; wild += danger[i] * 0.5; }
  }
  let foe = null, n = 0;
  for (const [id, k] of foreign) if (k > n || (k === n && id < foe)) { foe = id; n = k; }
  const facing = [...foreign.values()].reduce((a, b) => a + b, 0);
  return { foe: facing >= 2 ? foe : null, foreign: [...foreign.keys()], wild: clamp(wild / 4, 0, 1), open };
}

function standing(sim, realm, s) {
  const seen = lookAround(sim, s);
  const hostile = seen.foreign.find((id) => { const o = sim.realms[id]; return o.alive && (atWar(sim, realm, o) || sim.opinion(realm, o) < -32); });
  if (hostile != null) return { stand: 'hostile', foe: hostile, wild: seen.wild };
  if (s.type === 'post') return { stand: 'frontier', foe: seen.foe, wild: seen.wild };
  if (seen.foe != null) return { stand: 'border', foe: seen.foe, wild: seen.wild };
  return { stand: seen.wild > 0.12 ? 'wild' : 'heart', foe: null, wild: seen.wild };
}

// ---- garrisons -----------------------------------------------------------------
const ranks = (race) => clamp(RACES[race].mob / 0.055, 0.55, 1.5);
export const militia = (s) => hands(s) * RACES[s.race].mob * 0.25; // townsfolk of working age who snatch up arms
export const stationed = (s) => s.garrison ?? hands(s) * RACES[s.race].mob * 0.5;
export const cover = (s) => (s.need ? stationed(s) / s.need : 1);
export const coverWord = (c) => (c >= 1.1 ? 'Well held' : c >= 0.85 ? 'Held' : c >= 0.6 ? 'Thinly held' : 'Barely held');
export const stretchWord = (v) => (v <= 0.9 ? 'Soldiers to spare' : v <= 1.15 ? 'Fully committed' : v <= 1.5 ? 'Over-stretched' : 'Badly over-stretched');
export const OVERSTRETCHED = 1.15;

// how many soldiers a place needs to feel safe
function need(sim, realm, s, at, cap) {
  const mob = RACES[s.race].mob, k = ranks(s.race);
  const base = s.type === 'post' ? 38 : s.type === 'fort' ? 55 : at.stand === 'heart' ? 8 : 14;
  const share = { hostile: 0.86, border: 0.62, frontier: 0.6, wild: 0.52, heart: 0.34 }[at.stand];
  let n = base * k * (1 + at.wild * 1.4) + hands(s) * mob * (share + at.wild * 0.28);
  if (s.type === 'fort') n += s.pop * 0.3;
  if (s.capital) n += s.pop * mob * 0.18;
  // places far from the seat of power are slow to reinforce
  if (cap && at.stand !== 'heart') n *= 1 + Math.min(0.25, dist(s, cap) / 2200);
  return Math.max(8, n);
}
// forts, cities and troubled borders are manned first
const priority = (s, stand) => (s.type === 'fort' ? 1.35 : 1) * (s.capital ? 1.25 : s.tier === 3 ? 1.15 : 1) * ({ hostile: 1.3, border: 1.1, frontier: 0.95, wild: 0.95, heart: 0.75 }[stand]);

// station every realm's army: the soldiers in the field plus the garrisons always make up the whole
export function garrisons(sim) {
  const places = sim.realms.map(() => []);
  for (const s of sim.settlements) if (s.state === 'alive') places[s.realm].push(s);
  for (const realm of sim.realms) {
    const mine = places[realm.id];
    if (!realm.alive || !mine.length) { realm.field = 0; realm.stretch = 0; continue; }
    const army = realm.soldiers;
    realm.field = activeWarsOf(sim, realm).length ? Math.round(army * FIELD_SHARE) : 0;
    const home = army - realm.field;
    const cap = sim.capital(realm);
    let wanted = 0, weight = 0;
    const rows = mine.map((s) => {
      const at = standing(sim, realm, s);
      s.stand = at.stand; s.foe = at.foe;
      s.need = Math.round(need(sim, realm, s, at, cap));
      const w = s.need * priority(s, at.stand);
      wanted += s.need; weight += w;
      return { s, w };
    });
    let given = 0;
    for (const q of rows) { const exact = (home * q.w) / weight; q.s.garrison = Math.floor(exact); q.rest = exact - q.s.garrison; given += q.s.garrison; }
    rows.sort((a, b) => b.rest - a.rest || a.s.id - b.s.id);
    for (let k = 0; given < home; k++, given++) rows[k % rows.length].s.garrison++;
    realm.stretch = (wanted + (realm.guardDuty || 0)) / Math.max(1, home); // soldiers promised to guard another realm's places (stage 12) are wanted elsewhere
  }
}

// where an army gathers before it marches on `to`: close by, and where soldiers already are
export function musterPoint(sim, realm, to) {
  let from = null, top = -1;
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || s.realm !== realm.id || s === to) continue;
    const v = (stationed(s) + 25) / (1 + dist(s, to) / 90) ** 2;
    if (v > top) { top = v; from = s; }
  }
  return from;
}
// soldiers who can be gathered there: the field army and whatever the garrisons nearby can send
export function available(sim, realm, from) {
  if (realm.race === 'undead' || !from) return soldiersOf(sim, realm);
  let n = (realm.field || 0) + militia(from);
  for (const s of sim.settlements) if (s.state === 'alive' && s.realm === realm.id) n += stationed(s) * clamp(1 - dist(s, from) / 700, 0.2, 0.85);
  return n;
}
// marching men leave their posts for the rest of the year
export function draw(sim, realm, from, men, except = null) {
  let left = men - (realm.field || 0);
  realm.field = Math.max(0, (realm.field || 0) - men);
  if (left <= 0) return [];
  const near = sim.placesOf(realm).filter((s) => s !== except).sort((a, b) => dist(a, from) - dist(b, from) || a.id - b.id);
  const sent = [];
  for (const s of near) {
    if (left <= 0) break;
    const take = Math.min(left, Math.floor((s.garrison || 0) * 0.6));
    if (take < 1) continue;
    s.garrison -= take; left -= take; sent.push(s);
  }
  return sent;
}

// ---- claims --------------------------------------------------------------------
// which peoples dig, and how much they care for what lies under the ground
const MINERS = { dwarf: 1.6, gnome: 1.3, human: 1, orc: 0.7, beastman: 0.4, lizardfolk: 0.4, birdman: 0.6 };

function mineralsAt(sim, cell) {
  let value = 0, best = null;
  aroundCell(cell, 3, (i) => {
    const r = sim.resourceByCell.get(i);
    if (!r || r.amount <= 0 || !RESOURCES[r.kind].mineral || sim.owner[i] >= 0) return;
    value += RESOURCES[r.kind].value;
    if (!best || RESOURCES[r.kind].value > RESOURCES[best.kind].value) best = r;
  });
  return { value, best };
}
// ---- settler peoples (stage 15) ------------------------------------------------
// claim: how often the people stake claims (x the base chance); gentle: how little the stretch brake bites (1 = as before);
// far: how many cells pioneers range; damp: how far open ground within reach cools the wish for a war of conquest (1 = not at all);
// any: a flat wish for any open land; love: biomes they prize (weight 0-1 of the cell's surroundings), bonus: its worth, why: the words
const FOREST = (b) => isForestBiome(b);
const HIGH = (b) => b === B.MOUNTAIN || b === B.HILLS || b === B.HIGHLAND || b === B.CANYON || b === B.PEAK;
const MARSH = (b) => b === B.SWAMP || b === B.MANGROVE;
const SHALLOWS = (b) => b === B.SHALLOW || b === B.REEF;
export const SETTLER = {
  human: { claim: 1.35, gentle: 0.65, far: 24, damp: 0.5, any: 0.3, why: 'open land beside its towns' },
  gnome: { claim: 1.3, gentle: 0.65, far: 23, damp: 0.55, any: 0.22, why: 'open land beside its towns' },
  elf: { claim: 1.4, gentle: 0.85, far: 23, damp: 0.7, love: FOREST, bonus: 0.5, why: 'its forest' },
  fae: { claim: 1.7, gentle: 0.8, far: 22, damp: 0.75, love: FOREST, bonus: 0.7, why: 'its forest' },
  dwarf: { claim: 1.4, gentle: 0.85, far: 24, damp: 0.7, love: HIGH, bonus: 0.45, why: 'its mountains and hills' },
  lizardfolk: { claim: 1.7, gentle: 0.8, far: 23, damp: 0.75, love: MARSH, bonus: 0.7, water: 0.25, why: 'its marsh and fresh water' },
  merfolk: { claim: 1.7, gentle: 0.8, far: 30, damp: 0.8, love: SHALLOWS, bonus: 0.8, why: 'its sunlit shallows' },
  birdman: { claim: 1, gentle: 1, far: 28, damp: 0.85 },
  // raiders and takers: little wish to claim, and they settle only when driven by hunger, a crowded town or defeat
  orc: { claim: 0.7, gentle: 1, far: 18, damp: 1, driven: true },
  beastman: { claim: 0.7, gentle: 1, far: 18, damp: 1, driven: true },
};
// what a people prizes about a patch of ground: a bonus and the words for it
export function love(sim, race, cell) {
  const st = SETTLER[race];
  if (!st) return { bonus: 0, why: null };
  let bonus = st.any || 0, why = null;
  if (st.love) {
    let hit = 0, n = 0;
    aroundCell(cell, 2, (i) => { n++; if (st.love(sim.world.biome[i])) hit++; });
    const share = hit / Math.max(1, n);
    bonus += st.bonus * share;
    if (share >= 0.4) why = st.why;
    if (st.water && sim.world.dRiver[cell] < 2.5 && share > 0) { bonus += st.water; why = why || st.why; }
  } else if (st.any) why = st.why;
  return { bonus, why };
}
// how much open, habitable ground lies within a realm's pioneer reach (0 to 1); a plain count over a fixed grid, so it draws no random numbers
export function openRoom(sim, realm) {
  const st = SETTLER[realm.race];
  if (!st || st.damp >= 1) return 0;
  if (realm.roomYear != null && sim.year - realm.roomYear < 3) return realm.room;
  const cap = sim.capital(realm);
  let open = 0, seen = 0;
  if (cap) {
    const cx = cap.cell % GW, cy = (cap.cell / GW) | 0;
    for (let dy = -st.far; dy <= st.far; dy += 4) for (let dx = -st.far; dx <= st.far; dx += 4) {
      const x = cx + dx, y = cy + dy;
      if (x < 3 || y < 3 || x >= GW - 3 || y >= GH - 3) continue;
      const c = y * GW + x;
      if (suitability(sim, realm.race, c) < 0.95) continue;
      seen++;
      if (sim.owner[c] < 0) open++;
    }
  }
  realm.roomYear = sim.year;
  realm.room = seen ? clamp(open / Math.max(6, seen * 0.5), 0, 1) : 0;
  return realm.room;
}
// settler peoples weigh the cheaper choice: a war of conquest is wanted less while open ground lies in reach
export function settleDamp(sim, realm) {
  const st = SETTLER[realm.race];
  if (!st || st.damp >= 1) return 1;
  return 1 - openRoom(sim, realm) * (1 - st.damp);
}

// what a patch of open ground is worth to a people: good soil first, then what can be dug from it
export function worth(sim, race, cell, craving = 0) {
  const s = suitability(sim, race, cell);
  if (s < 0) return null;
  let food = 0, n = 0;
  aroundCell(cell, 2, (i) => { food += raceFood(race, sim.world.biome[i], sim.world.ley[i]); n++; });
  food /= n;
  const m = MINERS[race] ? mineralsAt(sim, cell) : { value: 0, best: null };
  const ore = Math.min(1.2, m.value * 0.12 * (MINERS[race] || 0));
  // a court that seeks magic prizes the places where mana gathers
  const [wx, wy] = [((cell % GW) + 0.5) * CELL, (((cell / GW) | 0) + 0.5) * CELL];
  const node = nearMana(sim, wx, wy, 30);
  const mana = node && sim.owner[node.cell] < 0 ? clamp((craving - 0.08) * 2.4, 0, 0.9) : 0;
  const lv = love(sim, race, cell);
  const score = s + food * 0.9 + ore + mana + lv.bonus;
  const why = mana > 0.2 ? 'the mana that gathers there' : ore > 0.3 && ore > food * 0.4 ? `the ${(m.best.vein || RESOURCES[m.best.kind].name).replace(/^The /, '')}` : lv.why && lv.bonus > 0.2 && (SETTLER[race].love || food <= 0.62) ? lv.why : food > 0.62 ? 'its rich soil' : food > 0.42 ? 'good land to farm' : 'room to grow';
  return { score, food, ore, why, resource: mana > 0.2 ? node : ore > 0.3 ? m.best : null };
}

function claimEvent(sim, realm, s, src, n, why, where) {
  const leader = sim.namer.personal(realm.race, sim.rng.chance(0.5));
  s.founder = leader;
  return sim.log({
    cat: 'settlement', sub: 'post', title: `${realm.name} stakes a claim at ${s.name}`,
    text: `${leader} led ${fmt(n)} pioneers out of ${src.name} to raise a frontier post at ${s.name} in ${where}, for ${why}.`,
    settlements: [s.id, src.id], realms: [realm.id], importance: 1,
    fields: [['Founder', leader], ['Pioneers', fmt(n)], ['Set out from', src.name], ['Claimed for', why[0].toUpperCase() + why.slice(1)], ['Region', where], ['Escort', `${fmt(s.garrison)} soldiers`]],
  });
}

// raise a post on a cell: pioneers leave the source town, and a few of its soldiers go with them
export function raisePost(sim, realm, src, cell, why, pioneers = Math.round(clamp(src.pop * 0.07, 60, 200))) {
  const s = foundColony(sim, realm, src, cell, pioneers, 'post');
  s.postAt = sim.year; s.home = src.id; s.came = pioneers; s.claim = why;
  const escort = Math.floor(Math.min((src.garrison || 0) * 0.35, 90));
  s.garrison = escort; if (src.garrison) src.garrison -= escort;
  return s;
}

export function claims(sim) {
  const { rng } = sim;
  let total = sim.aliveSettlements().length;
  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead' || total >= MAX_SETTLEMENTS) continue;
    const def = RACES[realm.race];
    if (realm.stability < 24 || realm.exhaustion > 45) continue;
    const places = sim.placesOf(realm);
    const sources = places.filter((s) => s.type === 'town' && s.pop > 420 && s.pop > capacity(sim, s) * 0.25);
    if (!sources.length) continue;
    if (places.filter((s) => s.type === 'post').length > places.length / 3) continue; // see the last claims settled first
    const temper = temperOf(sim, realm);
    // a court weighs whether it can guard what it takes; bold ones weigh it less
    const daring = clamp((temper.bold - 1) * 1.4 + (temper.whim || 0) * 0.5, -0.4, 0.6);
    const st = SETTLER[realm.race] || { claim: 1, gentle: 1, far: 21 };
    // hunger or crowded towns push pioneers out first; raiders (orcs, beastmen) go only when driven to it
    const crowd = sources.filter((t) => t.pop > capacity(sim, t) * 0.85).length / sources.length;
    const push = (sim.recall(realm, 'famine', 3) ? 0.5 : 0) + crowd * 0.8 + (sim.recall(realm, 'overrun', 8) ? 0.2 : 0);
    let brake = clamp(1 - ((realm.stretch || 1) - 0.95) * (1.9 - daring * 1.6) * st.gentle, 0.05, 1.2);
    brake /= 1 + Math.max(0, places.length - 11) * 0.09; // wide realms have enough to look after
    if (sim.recall(realm, 'overrun', 8)) brake *= 0.6 + Math.max(0, daring) * 0.5;
    // nearly every people wants more ground, the restless ones more often
    const wish = st.driven ? st.claim + push * 0.9 : st.claim * (1 + push * 0.6);
    if (!rng.chance((def.expansion * 0.7 + 0.18) * temper.settle * 0.3 * brake * wish * clamp(1 - total / (MAX_SETTLEMENTS * 0.98), 0.04, 1))) continue;
    // pioneers need tools, seed and a stockade, paid by the crown
    const cost = 45 * (realm.price || 1);
    if (!afford(sim, realm, cost)) continue;
    const src = rng.pick(sources);
    const far = st.far;
    // open ground is sought first; a village inside the borders is the fallback
    let best = null, top = 0.92, home = null, homeTop = 1.05;
    const consider = (c, extra = 0) => {
      const x = c % GW, y = (c / GW) | 0;
      if (x < 3 || y < 3 || x >= GW - 3 || y >= GH - 3) return;
      const holder = sim.owner[c];
      if (holder >= 0 && holder !== realm.id) {
        // only bold peoples settle on a neighbour's land
        if (def.aggression < 0.5 || rng.next() > 0.18) return;
      }
      if (sim.danger[c] > 0.62 + daring * 0.2) return;
      const w = worth(sim, realm.race, c, realm.focus?.[MAGIC]);
      if (!w) return;
      // a site far beyond the reach of its mother town would stand alone, cut off from the realm (stage 16)
      const gap = Math.max(0, Math.hypot(x - (src.cell % GW), y - ((src.cell / GW) | 0)) - (src.type === 'town' ? 3.4 + 2.5 * Math.log2(1 + src.pop / 700) : 6.5) - 2);
      const v = w.score + extra + rng.range(0, 0.2) - Math.min(0.5, gap * 0.045), own = holder === realm.id;
      if (v > (own ? homeTop : top) && spacingOk(sim, c, 5) && canSettle(sim, realm, src, c)) {
        if (own) { homeTop = v; home = { c, w, holder }; } else { top = v; best = { c, w, holder }; }
      }
    };
    for (let t = 0; t < 110; t++) {
      const ang = rng.range(0, 6.283), d = rng.range(5, far);
      const x = Math.round((src.cell % GW) + Math.cos(ang) * d), y = Math.round(((src.cell / GW) | 0) + Math.sin(ang) * d);
      if (x >= 0 && y >= 0 && x < GW && y < GH) consider(y * GW + x);
    }
    // prospectors range farther than farmers
    if (MINERS[realm.race] && rng.chance(0.65)) {
      const ores = sim.feat.resources.filter((r) => r.amount > 0 && RESOURCES[r.kind].mineral && sim.owner[r.cell] < 0 && Math.hypot(r.x - src.x, r.y - src.y) < far * CELL * 1.5);
      for (let t = 0; t < 30 && ores.length; t++) {
        const r = rng.pick(ores);
        consider((r.cell + rng.int(-2, 2) + rng.int(-2, 2) * GW + sim.owner.length) % sim.owner.length, 0.22);
      }
    }
    // seekers of magic send pioneers toward unclaimed mana
    if ((realm.focus?.[MAGIC] || 0) > 0.22 && rng.chance(realm.focus[MAGIC])) {
      const nodes = manaNodes(sim).filter((r) => r.amount > 0 && sim.owner[r.cell] < 0 && Math.hypot(r.x - src.x, r.y - src.y) < far * CELL * 1.5);
      for (let t = 0; t < 20 && nodes.length; t++) {
        const r = rng.pick(nodes);
        consider((r.cell + rng.int(-2, 2) + rng.int(-2, 2) * GW + sim.owner.length) % sim.owner.length, 0.25);
      }
    }
    if (best ? home && rng.chance(0.06) : home && rng.chance(0.2)) best = home;
    if (!best) continue;
    const holder = best.holder >= 0 && best.holder !== realm.id ? sim.realms[best.holder] : null;
    const where = sim.placeName(best.c);
    let s, ev = null;
    if (best.holder === realm.id) {
      // ground already inside the borders needs no outpost: a village is simply laid out
      const colonists = Math.round(clamp(src.pop * 0.09, 110, 420));
      s = foundColony(sim, realm, src, best.c, colonists);
      if (s.founded === sim.year) {
        const leader = sim.namer.personal(realm.race, rng.chance(0.5));
        s.founder = leader;
        ev = sim.log({ cat: 'settlement', sub: 'founded', title: `${s.name} is founded`, text: `${leader} led ${colonists} settlers out of ${src.name} and founded ${s.name} in ${where}.`, settlements: [s.id, src.id], realms: [realm.id], importance: 1, fields: [['Founder', leader], ['Settlers', String(colonists)], ['Region', where]] });
      }
    } else {
      s = raisePost(sim, realm, src, best.c, best.w.why);
      if (s.founded === sim.year) ev = claimEvent(sim, realm, s, src, s.came, best.w.why, where);
    }
    spend(sim, realm, 'posts', cost);
    total++;
    if (holder && holder.alive) {
      const g = sim.grievance(holder, realm, holder.race === 'beastman' ? 30 : 16, holder.race === 'beastman' ? 'hunting' : 'land');
      g.event = ev ?? g.event; g.year = sim.year;
    }
  }
}

// each year more families follow the first pioneers, as long as the road and the post seem safe
export function pioneers(sim) {
  const { rng } = sim;
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || s.type !== 'post') continue;
    const realm = sim.realms[s.realm];
    let src = sim.settlements[s.home];
    if (!src || src.state !== 'alive' || src.realm !== realm.id || src.pop < 500) {
      src = sim.nearestSettlement(s.x, s.y, (o) => o !== s && o.realm === realm.id && o.type === 'town' && o.pop > 600, 600);
      if (src) s.home = src.id;
    }
    const fear = s.lastHarm && sim.year - s.lastHarm.year < 3 ? 0.25 : 1;
    if (src && realm.race !== 'undead' && s.pop < capacity(sim, s) * 1.15) {
      const n = Math.round(Math.min(src.pop * 0.012, 34) * clamp(cover(s), 0.35, 1.2) * fear * rng.range(0.4, 1.3));
      if (n > 0) { src.pop -= n; s.pop += n; s.came = (s.came || 0) + n; }
    }
    if (s.pop >= ROOT_POP && sim.year - (s.postAt ?? s.founded) >= ROOT_YEARS) {
      s.type = 'town'; s.rootedAt = sim.year;
      sim.version.places++;
      sim.log({
        cat: 'settlement', sub: 'founded', title: `${s.name} takes root`,
        text: `What began as a frontier post is now a village: ${fmt(s.pop)} people of ${realm.name} call ${s.name} home.`,
        settlements: [s.id], realms: [realm.id], importance: 1,
        fields: [['Founder', s.founder || 'Unrecorded'], ['Pioneers who came', fmt(s.came || s.pop)], ['Years as a post', String(sim.year - (s.postAt ?? s.founded))]],
      });
    }
  }
}

// ---- clashes without a war -----------------------------------------------------
const young = (sim, s) => s.type === 'post' || (s.rootedAt != null && sim.year - s.rootedAt < 15) || (s.founded > 0 && sim.year - s.founded < 20);
const pairKey = (a, b) => (a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`);

function eagerness(sim, a, b) {
  const t = temperOf(sim, a), c = sim.ruler(a), op = sim.opinion(a, b);
  return (RACES[a.race].aggression + 0.08) * t.war * (0.6 + (c?.ambition ?? 0.5) * 0.8) * (op < 0 ? 1 + Math.min(1, -op / 70) : op > 25 ? 0.2 : 0.7);
}

// soldiers a realm can rush to a quarrel on its frontier
function rally(sim, realm, at, except = null) {
  const out = [];
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || s.realm !== realm.id || s === except) continue;
    const d = dist(s, at);
    if (d < 260) out.push({ s, n: stationed(s) * (d < 120 ? 0.4 : 0.2) });
  }
  return out;
}

export function clashes(sim) {
  const { rng } = sim;
  sim.clashed ||= new Map();
  const fresh = sim.settlements.filter((s) => s.state === 'alive' && s.race !== 'undead' && young(sim, s));
  const seen = new Set();
  for (const p of fresh) {
    const B = sim.realms[p.realm];
    const rival = sim.nearestSettlement(p.x, p.y, (o) => o.realm !== B.id && o.race !== 'undead' && (o.race === 'merfolk') === (p.race === 'merfolk'), 190);
    if (!rival) continue;
    const A = sim.realms[rival.realm];
    const key = pairKey(A, B);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!A.alive || !B.alive || atWar(sim, A, B) || (A.alliance != null && A.alliance === B.alliance) || A.overlord === B.id || B.overlord === A.id) continue;
    if ((A.truce[B.id] || 0) > sim.year || sim.year - (sim.clashed.get(key) ?? -99) < 7) continue;
    // the keener side moves against the other's newest holding
    const ea = eagerness(sim, A, B), eb = eagerness(sim, B, A);
    const att = ea >= eb ? A : B, def = att === A ? B : A;
    const target = att === A ? p : rival;
    const prize = nearMana(sim, target.x, target.y, 60) ? 1 + (att.focus?.[MAGIC] || 0) * 2.5 : 1; // mana is worth blood
    if (!rng.chance(clamp(Math.max(ea, eb) * 0.075 * prize, 0, 0.24))) continue;
    clash(sim, att, def, target);
    sim.clashed.set(key, sim.year);
  }
}

export function clash(sim, A, D, target) {
  const { rng } = sim;
  const start = musterPoint(sim, A, target);
  if (!start || dist(start, target) > 320 || (D.race === 'merfolk') !== (A.race === 'merfolk')) return null;
  const ours = rally(sim, A, target), theirs = rally(sim, D, target, target);
  const nA = Math.round(ours.reduce((t, q) => t + q.n, 0));
  const local = stationed(target) + militia(target);
  const nD = Math.round(local + theirs.reduce((t, q) => t + q.n * 0.7, 0));
  const temper = temperOf(sim, A);
  if (nA < 25 || nD < 5 || nA < nD * (0.7 / clamp(temper.bold, 0.6, 1.6))) return null; // they glower and go home
  const road = campaign(sim, A, start, target, nA, { kind: 'raid' });
  if (!road.ok) return null; // no way to reach the quarrel
  const pa = nA * RACES[A.race].q * brawn(A.race) * Math.exp(rng.gauss() * 0.25);
  const pd = nD * RACES[D.race].q * brawn(D.race) * (1.12 + target.walls * 0.15) * Math.exp(rng.gauss() * 0.25);
  const won = pa > pd;
  const lostA = Math.round(nA * rng.range(...(won ? [0.04, 0.12] : [0.14, 0.3])));
  const lostD = Math.round(nD * rng.range(...(won ? [0.14, 0.3] : [0.04, 0.12])));
  const spend = (list, lost, n) => { for (const q of list) q.s.garrison = Math.max(0, Math.round(stationed(q.s) - (lost * q.n) / Math.max(1, n))); };
  spend(ours, lostA, nA); spend(theirs, lostD * (1 - local / nD), nD - local);
  target.garrison = Math.max(0, Math.round(stationed(target) - lostD * (local / nD)));
  for (const [r, lost] of [[A, lostA], [D, lostD]]) r.losses = Math.min(0.8, r.losses + (lost / (soldiersOf(sim, r) + 150)) * 0.6);

  let outcome, fate = 'held', civil = 0;
  if (won) {
    const roll = rng.next();
    const lastPlace = sim.placesOf(D).length < 2;
    if (target.type === 'post' && roll < 0.4 && !lastPlace) { fate = 'burned'; civil = Math.round(target.pop * rng.range(0.1, 0.3)); outcome = `The post at ${target.name} was burned and its pioneers scattered.`; }
    else if (roll < (target.type === 'post' ? 0.75 : 0.25) && !lastPlace && !target.capital) { fate = 'taken'; civil = Math.round(target.pop * rng.range(0.02, 0.08)); outcome = `${A.name} seized ${target.name} and raised its own banner there.`; }
    else { fate = 'driven'; civil = Math.round(target.pop * rng.range(0.05, 0.14)); outcome = `The people of ${target.name} were driven off their fields.`; }
    target.pop = Math.max(30, target.pop - civil);
  } else outcome = `The raiders of ${A.name} were thrown back from ${target.name}.`;

  const where = sim.placeName(target.cell);
  const earlier = target.history.filter((i) => sim.events[i].sub === 'clash').length;
  const id = sim.log({
    cat: 'battle', sub: 'clash', title: `${earlier ? `${['Second', 'Third', 'Fourth', 'Fifth', 'Sixth'][earlier - 1] || 'Another'} border` : 'Border'} clash at ${target.name}`,
    text: `No war had been declared, but ${A.name} and ${D.name} both claimed the ${nearMana(sim, target.x, target.y, 60) ? 'mana-rich ' : ''}country around ${target.name}, and their soldiers came to blows. ${outcome} ${fmt(lostA + lostD)} soldiers fell${civil ? `, and ${fmt(civil)} settlers with them` : ''}.`,
    settlements: [target.id], realms: [A.id, D.id], route: road.travel.path, importance: fate === 'held' || fate === 'driven' ? 2 : 3,
    fields: [['Kind', 'Border clash, no war declared'], ['Quarrel', `Rival claims in ${where}`], ['Journey', road.text], ['Victor', (won ? A : D).name], ['Result', outcome]],
    tables: [{ title: 'The fighting', head: ['', A.name, D.name], rows: [['Soldiers', fmt(nA), fmt(nD)], ['Fallen', fmt(lostA), fmt(lostD)]] }],
  });
  target.lastHarm = { event: id, year: sim.year };
  const wrong = sim.grievance(won ? D : A, won ? A : D, fate === 'held' ? 12 : 24, 'clash');
  wrong.event = id; wrong.year = sim.year;
  sim.addOpinion(A, D, -8);
  sim.remember(won ? A : D, 'victory', id); sim.remember(won ? D : A, 'clash', id);
  sim.remember(won ? A : D, 'clash', id);
  if (fate === 'burned') destroy(sim, target, { cause: `a border clash with ${A.name}`, event: id });
  else if (fate === 'taken') { transfer(sim, target, A); target.home = start.id; }
  return id;
}

// ---- reading the frontier ------------------------------------------------------
// the army of a realm by where it stands, for the records
export function postings(sim, realm) {
  const out = { field: realm.field || 0, fort: 0, border: 0, frontier: 0, city: 0, heart: 0 };
  for (const s of sim.placesOf(realm)) {
    const g = s.garrison || 0;
    if (s.type === 'fort') out.fort += g;
    else if (s.stand === 'frontier' || s.stand === 'wild') out.frontier += g;
    else if (s.stand === 'border' || s.stand === 'hostile') out.border += g;
    else if (s.tier === 3 || s.capital) out.city += g;
    else out.heart += g;
  }
  return out;
}
