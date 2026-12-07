// Stage 34: outer gods and the ages of the world. An outer god is outside the pantheon: it gives no blessing and has no side. It
// sleeps under a sea and sends signs (falling stars, shared nightmares, a drowned tower at low tide). Seers, named notables, read
// them. A cult may serve it and gain forbidden words at a cost (madness, blight, new beasts). When enough signs gather, the stars
// align: a calamity that can be delayed or sealed but not slain. The world is also divided into ages, each begun by a turning
// (a sovereign's rise or fall, a calamity, a long turn of the years) and remembered by the age that follows.
// Own streams `outer:<seed>` and `ages:<seed>`.
import { RNG } from '../core/rng.js';
import { N, isWaterBiome, cellCenterKm } from '../gen/constants.js';
import * as folk from './folk.js';
import { addBeast } from './monsters.js';
import { greatMages } from './mages.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const SYL = ['Yth', 'Ra', 'Zhu', 'Nul', 'Oth', 'Vaa', 'Cthel', 'Ixa', 'Mor', 'Ul', 'Ghaa', 'Shu'], TAIL = ['raxis', 'olath', 'ummu', 'eshor', 'ithos', 'agul', 'oun', 'zeth'];
const EPITHETS = ['the Sleeper Below', 'Who Waits Between Stars', 'the Unlit Tide', 'the Hollow Choir', 'the Pale Weight', 'the Drowned Lamp', 'the Slow Mouth'];
const WAR_AGES = ['the Age of Swords', 'the Age of Iron Crowns', 'the Age of Banners', 'the Age of Burning Towns'], PEACE_AGES = ['the Age of Harvests', 'the Age of Gold', 'the Age of Quiet Roads', 'the Age of Bells'];
const AFTER_SOV = ['the Age of Mending', 'the Age of Ash', 'the Age of Reckoning', 'the Age of Empty Thrones'];
const STAR_AGES = ['the Age of Falling Stars', 'the Age of Drowned Towers', 'the Age of Waking'];
const MIN_AGE = 70, MAX_AGE = 220;

export function initOuter(sim) {
  const rng = new RNG(`outer:${sim.world.seed}`);
  const gods = [];
  const n = rng.weighted([0, 1, 2], (k) => [2, 5, 3][k]);
  for (let g = 0; g < n; g++) {
    let cell = null;
    for (let t = 0; t < 600; t++) { const i = rng.int(0, N - 1); if (isWaterBiome(sim.world.biome[i])) { cell = i; break; } }
    if (cell == null) break;
    const [x, y] = cellCenterKm(cell);
    gods.push({ id: g, name: rng.pick(SYL) + rng.pick(TAIL), epithet: rng.pick(EPITHETS), cell, x, y, stir: rng.range(5, 20), state: 'asleep', signs: 0, seers: [], cult: null, sealedUntil: null, risen: null, scars: 0, spawn: [], history: [], lastEvent: null, tally: { signs: 0, sealed: 0, delayed: 0, failed: 0, blights: 0, mad: 0 } });
  }
  sim.outer = { rng, gods, tally: { signs: 0, cults: 0, crushed: 0, sealed: 0, delayed: 0, failed: 0, blights: 0, madness: 0, spawned: 0, calamities: 0, passed: 0 } };
  sim.ages = { rng: new RNG(`ages:${sim.world.seed}`), list: [{ id: 0, name: 'the Age of Beginnings', start: 0, end: null, cause: 'the first fires', event: null, history: [], stats: null }], seenSov: null, lastWar: 0 };
}

const F = (sim) => sim.folk, alive = (sim, p) => folk.isAlive(sim, p), nm = (p) => folk.fullName(p);
const nearest = (sim, g, towns = true) => sim.settlements.filter((s) => s.pop > 0 && (!towns || s.type === 'town')).sort((a, b) => dist(a, g) - dist(b, g))[0];
const realmOfTown = (sim, t) => (t && t.realm != null && sim.realms[t.realm]?.alive ? sim.realms[t.realm] : null);

function log(sim, g, { title, text, at, realms = [], importance = 2, fields = [], sub = 'outer' }) {
  const id = sim.log({ cat: 'religion', sub, title, text, x: at?.x, y: at?.y, realms: realms.filter((v) => v != null), settlements: at?.id != null && at.type ? [at.id] : [], importance, fields: [['Outer god', `${g.name} ${g.epithet}`], ...fields] });
  g.history.push(id); g.lastEvent = id;
  return id;
}
const seersOf = (sim, g) => g.seers.map((i) => F(sim).people[i]).filter((p) => p && alive(sim, p) && !p.mad);

// ---- signs ---------------------------------------------------------------------------------------------------
function sign(sim, g) {
  const O = sim.outer, rng = O.rng, town = nearest(sim, g), realm = realmOfTown(sim, town);
  if (!town) return;
  const kind = rng.pick(['star', 'nightmare', 'tower']);
  g.signs++; g.tally.signs++; O.tally.signs++; g.stir += rng.range(2, 5);
  town.unrest = Math.min(100, town.unrest + 3);
  let title, text;
  if (kind === 'star') { title = `A star falls into the sea off ${town.name}`; text = `Fishermen of ${town.name} saw a green star fall into the sea at night, and the water did not close over it. The tide has run the wrong way since.`; }
  else if (kind === 'tower') { title = `A drowned tower is seen at low tide off ${town.name}`; text = `At the lowest tide of the year a black tower stood out of the sea off ${town.name}, with no door. By the next tide it was gone. The old charts do not show it.`; }
  else {
    title = `The people of ${town.name} share a nightmare`; text = `For nine nights the people of ${town.name} dreamed of the same drowned stair going down, and woke with salt on their lips.`;
    if (!seersOf(sim, g).length) {
      const s = folk.person(sim, { town, role: 'seer', faith: town.religion, bias: ['wise', 'idealist', 'cautious'] });
      if (s) { g.seers.push(s.id); text += ` ${folk.titleOf(s)} ${nm(s)} says it is no god of this world that dreams.`; s.sees = g.id; }
    }
  }
  const id = log(sim, g, { title, text, at: town, realms: [realm?.id], importance: 2, fields: [['Signs so far', String(g.signs)], ['Place', town.name]] });
  for (const i of g.seers) { const p = F(sim).people[i]; if (p && alive(sim, p)) folk.deed(sim, p, `Read the sign: ${title.toLowerCase()}.`, id); }
}

// ---- the cult ------------------------------------------------------------------------------------------------
function cult(sim, g) {
  const O = sim.outer, rng = O.rng;
  const town = nearest(sim, g), realm = realmOfTown(sim, town);
  if (!g.cult) {
    if (g.stir < 25 || !town || !rng.chance(0.03)) return;
    const leader = folk.person(sim, { town, role: 'cultleader', faith: town.religion, bias: ['cunning', 'ambitious'] });
    if (!leader) return;
    g.cult = { leader: leader.id, town: town.id, size: rng.int(6, 16), state: 'hidden', since: sim.year, mad: 0 }; O.tally.cults++;
    leader.outer = g.id;
    const id = log(sim, g, { title: `${nm(leader)} gathers the whisperers of ${g.name}`, at: town, realms: [realm?.id], importance: 3,
      text: `${folk.titleOf(leader)} ${nm(leader)} of ${town.name} has begun to teach a few who dream the drowned stair that something below the sea wants nothing from them, and that this is its gift. The words they use are not in any tongue of the realm.`,
      fields: [['Leader', nm(leader)], ['Place', town.name]] });
    folk.deed(sim, leader, `Gathered the whisperers of ${g.name}.`, id);
    return;
  }
  const c = g.cult, leader = F(sim).people[c.leader];
  if (!alive(sim, leader)) { g.cult = null; return; }
  const home = sim.settlements[c.town], hr = realmOfTown(sim, home);
  c.size = Math.min(2000, c.size + (rng.chance(0.3) ? rng.int(1, 5) : 0));
  g.stir += 0.07; // the cult wakes it faster
  // the costs of the forbidden words
  if (rng.chance(0.03)) { // madness: a member, or the seer, loses their mind
    const pool = [...seersOf(sim, g), leader].filter((p) => !p.mad);
    const p = pool.length ? rng.pick(pool) : null;
    if (p) {
      p.mad = sim.year; c.mad++; O.tally.madness++; g.tally.mad++;
      const id = log(sim, g, { title: `${nm(p)} loses ${p.female ? 'her' : 'his'} wits`, at: home, realms: [hr?.id], importance: 2, text: `${folk.titleOf(p)} ${nm(p)}, who had heard the words of ${g.name} too long, was found at the shore at dawn, talking to the water. ${p.female ? 'She' : 'He'} no longer knows ${p.female ? 'her' : 'his'} own name.`, fields: [['Lost wits', nm(p)]] });
      folk.deed(sim, p, 'Heard the words too long and lost ' + (p.female ? 'her' : 'his') + ' wits.', id);
    }
  }
  if (rng.chance(0.025)) { // blight: stores and soil spoil near the cult
    home.stores = Math.max(0, (home.stores || 0) * 0.7); home.unrest = Math.min(100, home.unrest + 8); O.tally.blights++; g.tally.blights++;
    log(sim, g, { title: `Blight spreads around ${home.name}`, at: home, realms: [hr?.id], importance: 2, text: `The stores of ${home.name} went grey and sour in a night, and the fields near the shore will not take seed. The whisperers say it is a small price.`, fields: [['Place', home.name]] });
  }
  if (g.stir > 70 && rng.chance(0.02)) { // something comes up out of the water
    const kind = 'kraken', power = rng.int(1700, 2600);
    const b = addBeast(sim, kind, g.cell, power, 0, rng);
    if (b) { b.outer = g.id; g.spawn.push(b.id); O.tally.spawned++; log(sim, g, { title: `${b.name} rises off the coast`, at: home, realms: [hr?.id], importance: 3, text: `A new horror, ${b.name}, came up out of the deep where ${g.name} sleeps. The whisperers of ${home.name} say they did not call it, and do not deny it.`, fields: [['Beast', b.name]] }); }
  }
  // the realm may find and crush the cult
  if (hr && rng.chance(0.012 + (hr.stability > 55 ? 0.02 : 0))) {
    O.tally.crushed++; g.stir = Math.max(0, g.stir - 10);
    const dead = alive(sim, leader) && rng.chance(0.6);
    if (dead) folk.killPerson(sim, leader, 'burned as the head of a cult');
    log(sim, g, { title: `The whisperers of ${g.name} are broken at ${home.name}`, at: home, realms: [hr.id], importance: 3, text: `${hr.name} found the whisperers in ${home.name} and broke them. ${dead ? `${nm(leader)} was burned.` : `${nm(leader)} was not found.`} The dreams did not stop.`, fields: [['By', hr.name]] });
    g.cult = null;
  }
}

// ---- sealing and the calamity --------------------------------------------------------------------------------
function seal(sim, g) {
  const O = sim.outer, rng = O.rng;
  if (g.state !== 'asleep' || g.stir < 40 || !rng.chance(0.1)) return;
  const seers = seersOf(sim, g);
  if (!seers.length) return;
  const p = rng.pick(seers), town = sim.settlements[p.town], realm = realmOfTown(sim, town);
  const odds = 0.45 + 0.1 * Math.min(3, seers.length) + (greatMages(sim).length ? 0.08 : 0) + (g.cult ? -0.1 : 0);
  const roll = rng.range(0, 1);
  if (roll < odds * 0.55) {
    g.state = 'sealed'; g.stir = 5; g.sealedUntil = sim.year + rng.int(60, 150); O.tally.sealed++; g.tally.sealed++;
    if (g.cult) g.cult = null;
    const id = log(sim, g, { title: `${g.name} is sealed`, at: town, realms: [realm?.id], importance: 4, text: `${folk.titleOf(p)} ${nm(p)}${seers.length > 1 ? ` and ${seers.length - 1} other seer${seers.length > 2 ? 's' : ''}` : ''} sang the old closing over the water of ${town.name} for nine nights, and on the ninth the dreams stopped. It is sealed, not dead, until about year ${g.sealedUntil}.`, fields: [['Sealed by', nm(p)], ['Until about', `Year ${g.sealedUntil}`]] });
    folk.deed(sim, p, `Sealed ${g.name}.`, id);
  } else if (roll < odds) {
    g.stir = Math.max(0, g.stir - 25); O.tally.delayed++; g.tally.delayed++;
    const id = log(sim, g, { title: `${g.name} is delayed`, at: town, realms: [realm?.id], importance: 3, text: `${folk.titleOf(p)} ${nm(p)} sang the closing over ${town.name}, and the dreams grew faint, but did not stop. It is delayed, not sealed.`, fields: [['By', nm(p)]] });
    folk.deed(sim, p, `Delayed ${g.name}.`, id);
  } else {
    O.tally.failed++; g.tally.failed++;
    const dies = rng.chance(0.5);
    if (dies) folk.killPerson(sim, p, 'drowned at the shore'); else p.mad = sim.year;
    const id = log(sim, g, { title: `The closing fails at ${town.name}`, at: town, realms: [realm?.id], importance: 3, text: `${folk.titleOf(p)} ${nm(p)} sang the closing over ${town.name}, and the water answered. ${dies ? `${nm(p)} was found drowned on the shore.` : `${nm(p)} never spoke sensibly again.`}`, fields: [['Seer', nm(p)]] });
    folk.deed(sim, p, 'The closing failed.', id);
  }
}
function calamity(sim, g) {
  const O = sim.outer, rng = O.rng;
  if (g.state === 'asleep' && g.stir >= 100) {
    g.state = 'risen'; g.risen = sim.year; g.until = sim.year + rng.int(12, 20); O.tally.calamities++;
    const near = sim.aliveRealms().filter((r) => sim.capital(r) && dist(sim.capital(r), g) < 800);
    const town = nearest(sim, g);
    log(sim, g, { title: `The stars align over ${g.name}`, at: town, realms: near.map((r) => r.id), importance: 5,
      text: `The stars stood over the water where ${g.name} ${g.epithet} sleeps, and it woke. For ${g.until - sim.year} years the realms near the sea will know it: ${near.length ? near.slice(0, 4).map((r) => r.name).join(', ') + (near.length > 4 ? ' and others' : '') : 'no realm lies near'}.`,
      fields: [['Until about', `Year ${g.until}`], ['Realms near', String(near.length)]] });
    for (let i = 0; i < rng.int(1, 3); i++) { const b = addBeast(sim, 'kraken', g.cell, rng.int(1900, 3000), 0, rng); if (b) { b.outer = g.id; g.spawn.push(b.id); O.tally.spawned++; } }
    return;
  }
  if (g.state === 'risen') {
    for (const r of sim.aliveRealms()) { if (!sim.capital(r) || dist(sim.capital(r), g) > 800) continue; r.stability = Math.max(0, r.stability - 2); r.corruption = Math.min(90, r.corruption + 0.5); }
    if (sim.year >= g.until) {
      g.state = 'asleep'; g.stir = 0; g.scars++; O.tally.passed++; g.risen = null;
      log(sim, g, { title: `The stars pass over ${g.name}`, at: nearest(sim, g), importance: 4, text: `The stars drew apart, and ${g.name} ${g.epithet} slept again. It cannot be slain. The coast will carry the scar of these years and the new horrors in its waters.`, fields: [['Scars on the world', String(g.scars)]] });
    }
  }
}

// ---- the ages ------------------------------------------------------------------------------------------------
function ageOf(sim) { const L = sim.ages.list; return L[L.length - 1]; }
function turn(sim, name, cause, importance = 3) {
  const A = sim.ages, old = ageOf(sim), len = sim.year - old.start;
  const wars = sim.wars.filter((w) => w.start >= old.start && w.start < sim.year).length;
  const top = sim.events.filter((e) => e.year >= old.start && e.year < sim.year).sort((a, b) => (b.importance || 0) - (a.importance || 0)).slice(0, 3);
  old.end = sim.year; old.stats = { years: len, wars, topIds: top.map((e) => e.id) }; old.history = top.map((e) => e.id);
  const greatest = top[0];
  const id = sim.log({ cat: 'religion', sub: 'age', title: `A new age begins: ${name}`, importance,
    text: `${cause[0].toUpperCase()}${cause.slice(1)}, and the chroniclers closed ${old.name}, which lasted ${len} years and saw ${wars} war${wars === 1 ? '' : 's'}${greatest ? `. They remember it most for ${greatest.title.charAt(0).toLowerCase()}${greatest.title.slice(1)}` : ''}. The elders say that ${name} will not be like it.`,
    fields: [['New age', name], ['Ended', old.name], ['Lasted', `${len} years`], ['Wars in it', String(wars)]] });
  const a = { id: A.list.length, name, start: sim.year, end: null, cause, event: id, history: [id], stats: null };
  A.list.push(a); old.next = a.id; A.lastWar = wars;
  return a;
}
function ages(sim) {
  const A = sim.ages, rng = A.rng, cur = ageOf(sim), len = sim.year - cur.start;
  if (sim.year < 20) return;
  const sov = sim.demon?.sovereign?.id ?? null;
  if (A.seenSov !== sov) {
    const was = A.seenSov; A.seenSov = sov;
    if (sov != null && len >= 20) { turn(sim, `the Dark Age of ${sim.demon.sovereign.name}`, `${sim.demon.sovereign.name} ${sim.demon.sovereign.by} rose`, 4); return; }
    if (sov == null && was != null && len >= 10) { turn(sim, rng.pick(AFTER_SOV), 'the sovereign fell', 4); return; }
  }
  const risen = sim.outer?.gods.find((g) => g.state === 'risen' && sim.year === g.risen);
  if (risen && len >= 20) { turn(sim, rng.pick(STAR_AGES), `the stars aligned over ${risen.name}`, 4); return; }
  if (len >= MAX_AGE || (len >= MIN_AGE * 2 && rng.chance(0.004))) {
    const wars = sim.wars.filter((w) => w.start >= cur.start).length, per = wars / Math.max(1, len) * 100;
    turn(sim, per > 75 ? rng.pick(WAR_AGES) : rng.pick(PEACE_AGES), per > 75 ? 'war had been the common weather of the years' : 'the years had been kinder than most', 3);
  }
}
export const currentAge = (sim) => (sim.ages ? ageOf(sim) : null);

export function year(sim) {
  if (!sim.outer || !sim.folk?.started) return;
  const O = sim.outer, rng = O.rng;
  for (const g of O.gods) {
    if (g.state === 'sealed') { if (sim.year >= g.sealedUntil) { g.state = 'asleep'; g.stir = 8; } continue; }
    if (g.state === 'asleep') {
      g.stir += rng.range(0, 0.25);
      if (rng.chance(0.012 + g.stir / 2500)) sign(sim, g);
      cult(sim, g); seal(sim, g);
    }
    calamity(sim, g);
  }
  ages(sim);
}
