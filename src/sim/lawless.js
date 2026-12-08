// The hired and the lawless: desertion, bandit camps, pirate havens, patrols, captives,
// mercenary companies, escorts, privateers, titles, and (rarely) a realm founded by a captain.
//
// One pool of armed people: deserters, the desperate and the unpaid move between a realm's towns,
// its strays, and the bands (bandits, pirates, companies). Nobody is made or lost unrecorded:
// `people(sim)` counts every member and every captive, and `sim.lawLeak` is the yearly drift.
// All numbers are tuning choices, not historical figures.
import { clamp } from '../core/rng.js';
import { B, CELL, GW, GH, isWaterBiome, kmToCell } from '../gen/constants.js';
import { RACES } from './defs.js';
import { hands } from './demography.js';
import { cover, stationed, militia, OVERSTRETCHED } from './frontiers.js';
import { earn, spend, afford, prudence } from './finance.js';
import { grievance, opinion } from './diplomacy.js';
import { newCharacter, createRealm, realmFounded, kill, fullName } from './realms.js';
import { pickCapital, nameRealm, destroy } from './settlements.js';
import { atWar, activeWarsOf } from './war.js';
import { portsOf, hasNavy } from './logistics.js';

const economic = (r) => r.alive && r.race !== 'undead';
const has = (c, ...list) => !!c?.traits && list.some((k) => c.traits.includes(k));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// settlements by realm, built once a year (the lists are only read within the year)
function cache(sim) {
  if (sim._law?.year === sim.year) return sim._law;
  const by = sim.realms.map(() => []), all = [];
  for (const s of sim.settlements) if (s.state === 'alive') { by[s.realm].push(s); all.push(s); }
  return (sim._law = { year: sim.year, by, all });
}
const placesOf = (sim, r) => cache(sim).by[r.id].filter((s) => s.state === 'alive' && s.realm === r.id);
const tally = (sim, k, v = 1) => { const t = (sim.lawTally ||= {}); t[k] = (t[k] || 0) + v; };

export const KINDS = {
  bandit: { label: 'Bandits', word: 'bandit camp', reach: 75 },
  pirate: { label: 'Pirates', word: 'pirate haven', reach: 170 },
  company: { label: 'Mercenary company', word: 'company', reach: 0 },
};
export const WAGE = 0.045; // a hired sword's yearly pay, more than a levy man's 0.02
const MAX_BAND = 900;

// titles a captain, chief or pirate lord can earn, with what earns them (rank breaks ties; higher replaces lower)
export const TITLES = {
  bandit: [
    { rank: 1, names: ['the Footpad', 'the Cutpurse', 'the Highwayman'], why: 'robbing the roads', need: (b) => b.renown >= 6 },
    { rank: 2, names: ['the Wolf of the Road', 'the Red Hand', 'the Forest King'], why: 'a name feared on every road', need: (b) => b.renown >= 14 },
    { rank: 3, names: ['the Scourge of the Marches', 'the Terror of the Pass', 'the Ghost of the Hills'], why: 'years of raids no realm could end', need: (b) => b.renown >= 28 },
  ],
  pirate: [
    { rank: 1, names: ['the Sea Wolf', 'the Reefrat', 'the Tide-Cutter'], why: 'taking ships on the open sea', need: (b) => b.renown >= 6 },
    { rank: 2, names: ['the Black Tide', 'the Corsair', 'the Scourge of the Coast'], why: 'a fear that kept ships in harbour', need: (b) => b.renown >= 14 },
    { rank: 3, names: ['the Drowned King', 'the Lord of the Wrecks', 'the Storm-Reaver'], why: 'ruling the waters by terror', need: (b) => b.renown >= 28 },
  ],
  company: [
    { rank: 1, names: ['the Hired Blade', 'the Sell-Sword', 'the Iron Captain'], why: 'battles fought for pay', need: (b) => b.renown >= 6 },
    { rank: 2, names: ['the Golden Sword', 'the Free Captain', 'the Unbought'], why: 'contracts kept and won', need: (b) => b.renown >= 14 && !b.betrayed },
    { rank: 2, names: ['the Oathless', 'the Turncloak', 'the Faithless'], why: 'a contract broken for gold', need: (b) => b.betrayed >= 1 && b.renown >= 8 },
    { rank: 3, names: ['the Company King', 'the Great Captain', 'the Sword of Nations'], why: 'a company no court could do without', need: (b) => b.renown >= 28 },
  ],
};
const BAND_NAMES = {
  bandit: ['Reavers', 'Outlaws', 'Wolves', 'Cutthroats', 'Brotherhood', 'Marauders', 'Free Riders', 'Ravens'],
  pirate: ['Corsairs', 'Black Sails', 'Sea Wolves', 'Brethren of the Tide', 'Reavers', 'Rovers', 'Drowned Men'],
  company: ['Free Company', 'Ironclads', 'Grey Company', 'Sworn Swords', 'Banner of Gold', 'Spears', 'Lances'],
};

export const bandsOf = (sim) => (sim.bands || []).filter((b) => b.state === 'active');
export const bandPlace = (sim, b) => (b.holds != null ? sim.settlements[b.holds] : null);

// ---- everyone who is armed and outside a town: for the conservation check ---------------------------
export function people(sim) {
  let n = 0;
  for (const b of sim.bands || []) if (b.state === 'active') { n += b.n; for (const c of b.captives) n += c.n; }
  for (const r of sim.realms) n += r.strays || 0;
  return n;
}

// ---- the pressure to desert -------------------------------------------------------------------------
export function pressure(sim, realm) {
  const c = sim.ruler(realm);
  return (realm.broke ? 0.5 + Math.min(4, realm.broke) * 0.12 : 0)
    + (sim.recall(realm, 'defeat', 3) ? 0.3 : 0)
    + Math.max(0, 40 - realm.stability) / 50
    + (has(c, 'cruel', 'tyrant', 'incompetent') ? 0.15 : 0)
    + realm.exhaustion / 160
    + (realm.tax >= 3 ? 0.15 : 0)
    + ((realm.levy ?? 1) < 0.7 ? 0.2 : 0);
}

// where a band sets up: bandits in the wild near a troubled town, pirates at a hidden cove near a port
function placeFor(sim, kind, realm) {
  const { rng } = sim;
  const places = placesOf(sim, realm).filter((s) => s.type !== 'fort' && (kind === 'pirate' ? s.port : true));
  if (!places.length) return null;
  const s = rng.weighted(places, (p) => 10 + p.unrest + (kind === 'bandit' && p.type === 'post' ? 20 : 0));
  for (let i = 0; i < 10; i++) {
    const a = rng.range(0, Math.PI * 2), d = rng.range(kind === 'pirate' ? 6 : 20, kind === 'pirate' ? 30 : 55);
    const x = clamp(s.x + Math.cos(a) * d, CELL * 4, (GW - 4) * CELL), y = clamp(s.y + Math.sin(a) * d, CELL * 4, (GH - 4) * CELL);
    const cell = kmToCell(x, y), bio = sim.world.biome[cell];
    const water = isWaterBiome(bio);
    if (kind === 'pirate' ? (bio === B.SHALLOW || !water) : !water) {
      if (sim.settlements.some((o) => o.state === 'alive' && Math.hypot(o.x - x, o.y - y) < 8)) continue;
      return { x, y, cell, near: s.id, realm: realm.id };
    }
  }
  return null;
}

function leaderFor(sim, race, renown = 0) {
  const c = newCharacter(sim, race, { role: 'outlaw', age: undefined });
  c.martial = clamp(c.martial + 0.2, 0, 1); c.ambition = clamp(c.ambition + 0.15, 0, 1);
  c.renown = renown;
  return c;
}

function found(sim, kind, realm, n, extra = {}) {
  const at = extra.at || placeFor(sim, kind, realm);
  if (!at) return null;
  const leader = leaderFor(sim, realm.race);
  const name = `${leader.name}'s ${sim.rng.pick(BAND_NAMES[kind])}`;
  const b = {
    id: sim.bands.length, kind, name, race: realm.race, n, purse: extra.purse || 0, leader: leader.id, x: at.x, y: at.y, cell: at.cell, near: at.near ?? null,
    realm: at.realm ?? realm.id, home: realm.id, since: sim.year, state: 'active', renown: 0, rank: 0, title: null, captives: [], loyalty: 70, owed: 0, contract: null,
    holds: null, holdSince: null, raids: 0, loot: 0, betrayed: 0, history: [], hit: 0,
  };
  sim.bands.push(b);
  return b;
}

const bandText = (b) => `${KINDS[b.kind].label.toLowerCase()} ${b.name}`;

// ---- desertion and the strays ------------------------------------------------------------------------
function desert(sim) {
  const { rng } = sim;
  for (const realm of sim.aliveRealms()) {
    if (!economic(realm) || realm.horde) continue;
    const P = pressure(sim, realm);
    realm.pressure = P;
    if (P <= 0.12 || !(realm.soldiers > 40)) continue;
    let n = Math.round(realm.soldiers * clamp(P * 0.011, 0, 0.05) * rng.range(0.6, 1.4));
    const places = placesOf(sim, realm).filter((s) => s.pop > 150);
    let took = 0;
    while (n > 0 && places.length) {
      const s = rng.weighted(places, (p) => hands(p) * (10 + p.unrest));
      const t = Math.min(n, Math.floor(s.pop * 0.04), Math.max(1, Math.floor(s.pop - 120)));
      if (t < 1) { places.splice(places.indexOf(s), 1); continue; }
      s.pop -= t; took += t; n -= t;
      if (took > 4 && rng.chance(0.4)) break;
    }
    if (took) { realm.strays = (realm.strays || 0) + took; tally(sim, 'deserted', took); }
  }
}

function drift(sim, realm, n) { // strays who give up and go home
  const s = placesOf(sim, realm).filter((p) => p.type !== 'fort').sort((a, b) => b.pop - a.pop)[0];
  if (s) s.pop += n; else tally(sim, 'died', n);
  tally(sim, 'returned', n);
}

const capFor = (sim) => 4 + Math.round(sim.aliveRealms().length * 0.5); // camps and havens at once; the brake on banditry feeding on itself
function gather(sim) {
  const { rng } = sim;
  const live = bandsOf(sim).filter((b) => b.kind !== 'company');
  const cap = capFor(sim);
  for (const realm of sim.aliveRealms()) {
    let n = realm.strays || 0;
    if (n < 1) continue;
    const c0 = sim.capital(realm);
    // a camp or a haven nearby takes them in
    const camp = c0 && live.find((b) => b.n + n <= MAX_BAND && b.race === realm.race && dist(b, c0) < 260 && rng.chance(0.55));
    if (camp) { camp.n += n; realm.strays = 0; tally(sim, 'joined', n); continue; }
    const wars = sim.wars.some((w) => w.active);
    const stable = pressure(sim, realm) < 0.2;
    if (n >= 55 && !stable && rng.chance(0.35)) {
      const sea = portsOf(sim, realm).length > 0;
      let kind = sea && rng.chance(0.65 / (1 + (realm.ships || 0) / 8)) ? 'pirate' : 'bandit';
      if (wars && rng.chance(0.15)) kind = 'company';
      const b = kind !== 'company' && live.length >= cap ? null : found(sim, kind === 'company' ? 'bandit' : kind, realm, Math.round(n = Math.min(n, 400)), {});
      if (b) {
        if (kind === 'company') { b.kind = 'company'; b.x = (sim.capital(realm) || b).x; b.y = (sim.capital(realm) || b).y; b.cell = kmToCell(b.x, b.y); b.purse = n * 0.05; }
        realm.strays -= n; tally(sim, 'formed', n); tally(sim, `formed_${b.kind}`, 1);
        const who = sim.chars[b.leader];
        if (b.n >= 80 || b.kind === 'company') b.born = sim.log({
          cat: 'lawless', sub: 'rise', title: kind === 'company' ? `A free company is raised from the soldiers of ${realm.name}` : `${b.name} take to ${kind === 'pirate' ? 'the sea' : 'the wilds'}`,
          text: kind === 'company'
            ? `Soldiers unpaid or cast off by ${realm.name} gathered under ${fullName(who)} and sold their swords to any court that would pay.`
            : `${fmt(b.n)} deserters from ${realm.name}, ${realm.broke ? 'unpaid and hungry' : 'weary of a harsh and unsteady rule'}, chose ${fullName(who)} as their leader and ${kind === 'pirate' ? 'seized boats and set up a haven on the coast' : 'built a camp in the wilds'}.`,
          x: b.x, y: b.y, realms: [realm.id], importance: 1,
          fields: [['Leader', fullName(who)], ['Kind', KINDS[b.kind].label], ['Members', fmt(b.n)], ['Came from', realm.name], ['Why', realm.broke ? 'Unpaid wages' : 'Low stability']],
        });
        if (b.born != null) b.history.push(b.born);
        continue;
      }
    }
    // the rest drift home within a few years
    const go = Math.max(1, Math.round(n * 0.22));
    realm.strays -= go; drift(sim, realm, go);
  }
}

// ---- patrols ------------------------------------------------------------------------------------------
function patrols(sim) {
  for (const realm of sim.aliveRealms()) {
    realm.patrol = 0;
    if (!economic(realm) || realm.horde || realm.stability < 52 || (realm.stretch || 0) > OVERSTRETCHED || (realm.broke || 0) > 0) continue;
    const bases = placesOf(sim, realm).filter((s) => s.type !== 'fort' && s.pop > 1500).sort((a, b) => b.pop - a.pop).slice(0, 4);
    const k = Math.min(bases.length, 1 + Math.floor(placesOf(sim, realm).length / 8));
    const cost = k * 0.45;
    if (!k || !afford(sim, realm, cost)) continue;
    spend(sim, realm, 'patrol', cost, { borrow: false });
    realm.patrol = k;
    for (const base of bases.slice(0, k)) {
      base.patrolYear = sim.year;
      for (const s of placesOf(sim, realm)) if (dist(s, base) < 95) s.patrol = sim.year;
    }
  }
}
export const patrolled = (sim, s) => s.patrol === sim.year;

// ---- raids by bandits and pirates ---------------------------------------------------------------------
function raids(sim) {
  const { rng } = sim;
  for (const b of bandsOf(sim)) {
    if (b.kind === 'company' && !(b.contract?.kind === 'privateer')) continue;
    const reach = KINDS[b.kind === 'company' ? 'pirate' : b.kind].reach;
    const pirate = b.kind === 'pirate' || b.contract?.kind === 'privateer';
    const foe = b.contract?.kind === 'privateer' ? b.contract.foe : null;
    const prey = cache(sim).all.filter((s) => s.state === 'alive' && s.type !== 'fort' && s.race !== 'undead' && s.hit !== sim.year
      && dist(s, b) < reach && (!pirate || s.port) && (foe == null || s.realm === foe) && economic(sim.realms[s.realm]) && !(b.contract?.kind === 'war' && s.realm === b.contract.realm));
    if (!prey.length) continue;
    const times = b.n > 260 && rng.chance(0.5) ? 2 : 1;
    for (let k = 0; k < times; k++) {
      const p = clamp(0.12 + b.n / 900, 0.12, 0.5);
      if (!rng.chance(p)) continue;
      const r = (s) => sim.realms[s.realm];
      const navy = (s) => (pirate ? 1 / (1 + (r(s).ships || 0) / 12) : 1);
      const s = rng.weighted(prey, (t) => Math.sqrt(t.pop) * clamp(1.35 - cover(t), 0.1, 1.35) * (patrolled(sim, t) ? 0.3 : 1) * navy(t) / (1 + t.pop / 2500) + 0.01);
      if (s) strike(sim, b, s, pirate);
    }
  }
}

function strike(sim, b, s, pirate) {
  const { rng } = sim;
  const realm = sim.realms[s.realm];
  s.hit = sim.year;
  const force = b.n * 0.55 * rng.range(0.7, 1.3);
  const guard = (stationed(s) + militia(s) * 0.5) * (patrolled(sim, s) ? 1.4 : 1);
  b.raids++;
  if (!rng.chance(clamp(force / (force + guard * 0.8), 0.08, 0.92))) { // thrown back
    const dead = Math.round(b.n * rng.range(0.08, 0.2));
    b.n -= dead; tally(sim, 'slain', dead); tally(sim, 'repulsed');
    b.renown = Math.max(0, b.renown - 1);
    if (b.rank >= 1 && s.pop >= 1500) sim.log({ cat: 'lawless', sub: 'raid', title: `${s.name} beats off ${b.name}`, text: `The ${pirate ? 'pirates' : 'bandits'} of ${b.name} struck at ${s.name} and were driven off with the loss of ${fmt(dead)}.`, settlements: [s.id], realms: [realm.id], importance: 1, fields: [['Raiders', b.name], ['Killed', fmt(dead)]] });
    return;
  }
  const killed = Math.round(Math.min(s.pop * rng.range(0.005, 0.02), s.pop - 60, 90));
  let held = Math.round(Math.min(s.pop * rng.range(0.015, 0.05), s.pop - killed - 40, 140));
  if (s.race === 'merfolk' && !pirate) held = 0;
  const gone = Math.max(0, killed) + Math.max(0, held);
  s.pop -= gone; tally(sim, 'slain_villagers', Math.max(0, killed)); tally(sim, 'died', 0);
  const loot = clamp(s.pop * 0.02, 5, 90);
  spend(sim, realm, 'plundered', loot * 0.3, { borrow: false });
  b.purse += loot; b.loot += loot;
  if (held >= 5) b.captives.push({ n: held, race: s.race, home: s.realm, from: s.id, taken: sim.year });
  b.renown += 1 + held / 80;
  s.unrest = Math.min(100, s.unrest + 6); realm.stability = Math.max(0, realm.stability - 0.25);
  tally(sim, 'raids'); tally(sim, pirate ? 'raids_sea' : 'raids_land'); tally(sim, 'taken', Math.max(0, held));
  if (b.contract?.kind === 'privateer') {
    const lic = sim.realms[b.contract.realm];
    if (lic?.alive) { const cut = loot * 0.2; b.purse -= cut; earn(sim, lic, 'hire', cut); if (rng.chance(0.2)) grievance(sim, realm, lic, 6, 'brigands'); }
  }
  let emptied = false;
  if (s.pop < 70 && s.type !== 'town' && rng.chance(0.6)) {
    const flee = s.pop;
    const to = sim.nearestSettlement(s.x, s.y, (t) => t.realm === s.realm && t !== s && t.type !== 'fort', 200);
    if (to) { to.pop += flee; s.pop = 0; tally(sim, 'fled', flee); } else tally(sim, 'died', flee), (s.pop = 0);
    destroy(sim, s, { cause: pirate ? 'raiders from the sea' : 'bandits' }); emptied = true; tally(sim, 'emptied');
  }
  if (emptied || (b.rank >= 1 && (held >= 100 || s.pop > 3000))) {
    const id = sim.log({
      cat: 'lawless', sub: 'raid', title: emptied ? `${s.name} is emptied by ${pirate ? 'pirates' : 'bandits'}` : `${b.name} ${pirate ? 'raid' : 'sack'} ${s.name}`,
      text: `${b.name} fell on ${s.name}${pirate ? ' from the sea' : ''} and ${emptied ? 'left it empty; the last survivors fled' : 'rode off with the stores'}. ${fmt(Math.max(0, killed))} died and ${fmt(Math.max(0, held))} were carried off to be sold.`,
      settlements: [s.id], realms: [realm.id], x: s.x, y: s.y, importance: emptied ? 2 : 1,
      fields: [['Raiders', b.name], ['Killed', fmt(Math.max(0, killed))], ['Carried off', fmt(Math.max(0, held))], ['Loot', `${fmt(loot)} crowns`], ['Held by guards', coverLabel(guard, force)]],
    });
    b.history.push(id);
  }
}
const coverLabel = (g, f) => (g > f * 0.7 ? 'A weak watch' : g > f * 0.3 ? 'A thin watch' : 'Almost none');

// ---- patrols and clearing: camps worn down -----------------------------------------------------------
function suppress(sim) {
  const { rng } = sim;
  for (const b of bandsOf(sim)) {
    if (b.kind === 'company') continue;
    const realm = sim.realms[b.realm];
    const near = (cache(sim).patrolBases ||= cache(sim).all.filter((q) => q.patrolYear === sim.year)).some((q) => dist(q, b) < 100);
    if (near && rng.chance(0.28)) {
      const dead = Math.max(1, Math.round(b.n * rng.range(0.05, 0.14)));
      b.n -= dead; tally(sim, 'slain', dead); tally(sim, 'patrol_kills', dead);
      b.renown = Math.max(0, b.renown - 0.5);
      if (b.captives.length && rng.chance(0.3)) freeCaptives(sim, b, 'freed by a patrol');
    }
    // brakes: little to rob, or villages raise militias
    if (b.purse > b.n * 0.2) { b.purse -= b.n * 0.05; }
    const poor = b.loot < b.n * 0.15 && sim.year - b.since > 6;
    const attrition = (b.holds == null ? 0.015 : 0) + (poor ? 0.05 : 0);
    const a = Math.round(b.n * attrition + (rng.chance(b.n * attrition % 1) ? 1 : 0));
    if (a > 0) { const back = Math.ceil(a * 0.6); b.n -= a - back; tally(sim, 'slain', a - back); settleBack(sim, b, back, 'drifted'); }
    if (realm?.alive && (realm.stability ?? 50) > 60 && b.n > 40 && rng.chance(0.03 * (b.holds == null ? 1 : 0))) amnesty(sim, b, realm);
  }
}

function settleBack(sim, b, n, kind) { // members who go home to a town
  if (n <= 0) return;
  const home = sim.realms[b.home]?.alive ? sim.realms[b.home] : sim.realms[b.realm];
  const t = home?.alive ? placesOf(sim, home).filter((s) => s.type !== 'fort').sort((x, y) => dist(x, b) - dist(y, b))[0] : sim.nearestSettlement(b.x, b.y, (s) => s.race !== 'undead');
  if (t) t.pop += n; else tally(sim, 'died', n);
  tally(sim, kind === 'pardoned' ? 'pardoned' : 'returned', n);
  b.n -= n;
}
function amnesty(sim, b, realm) {
  const n = Math.round(b.n * 0.7);
  if (n < 10) return;
  const c = sim.ruler(realm);
  if (!(has(c, 'merciful', 'wise', 'just', 'timid', 'generous') || sim.rng.chance(0.3))) return;
  settleBack(sim, b, n, 'pardoned');
  b.renown = Math.max(0, b.renown - 4);
  tally(sim, 'amnesty');
  sim.log({ cat: 'lawless', sub: 'amnesty', title: `${realm.name} pardons the men of ${b.name}`, text: `${fullName(c)} offered amnesty to any who laid down their arms. ${fmt(n)} came home to their fields.`, realms: [realm.id], x: b.x, y: b.y, importance: 1, fields: [['Pardoned', fmt(n)]] });
}

function freeCaptives(sim, b, why) {
  for (const c of b.captives) {
    const home = sim.realms[c.home];
    const t = home?.alive ? placesOf(sim, home).filter((s) => s.type !== 'fort').sort((x, y) => dist(x, b) - dist(y, b))[0] : sim.nearestSettlement(b.x, b.y, (s) => s.race !== 'undead');
    if (t) t.pop += c.n; else tally(sim, 'died', c.n);
    tally(sim, 'freed', c.n);
  }
  b.captives = [];
  b.freed = (b.freed || 0) + 1;
}

// ---- captives: held, ransomed, sold, escaped ---------------------------------------------------------
function captives(sim) {
  const { rng } = sim;
  for (const b of bandsOf(sim)) {
    const keep = [];
    for (const c of b.captives) {
      const dead = Math.min(c.n, Math.round(c.n * 0.04));
      c.n -= dead; tally(sim, 'died', dead);
      const home = sim.realms[c.home];
      const hometown = () => (home?.alive ? placesOf(sim, home).filter((s) => s.type !== 'fort').sort((x, y) => dist(x, b) - dist(y, b))[0] : null) || sim.nearestSettlement(b.x, b.y, (s) => s.race !== 'undead');
      const run = Math.round(c.n * 0.03);
      if (run > 0) { const t = hometown(); if (t) { t.pop += run; c.n -= run; tally(sim, 'escaped_band', run); } }
      if (c.n < 1) { if (c.n > 0) { tally(sim, 'died', c.n); } continue; }
      // the home realm may pay
      if (home?.alive && economic(home) && home.treasury > 60 && !atWar(sim, home, sim.realms[b.realm] || home) && rng.chance(0.07) && c.n >= 20) {
        const pay = Math.min(c.n * 0.15, home.treasury * 0.3);
        const got = Math.min(c.n, Math.floor(spend(sim, home, 'ransom', pay, { borrow: false }) / 0.15));
        if (got >= 10) { b.purse += got * 0.15; const t = hometown(); if (t) t.pop += got; else tally(sim, 'died', got); c.n -= got; tally(sim, 'ransomed_band', got); b.renown += 0.5; }
      }
      if (c.n < 1) continue;
      if (sim.year - c.taken >= 1 && rng.chance(0.55)) {
        const sold = saleOf(sim, b, c);
        if (sold) continue;
      }
      if (sim.year - c.taken > 6) { const t = hometown(); if (t) { t.pop += c.n; tally(sim, 'freed', c.n); } else tally(sim, 'died', c.n); continue; }
      keep.push(c);
    }
    b.captives = keep;
  }
}
// the nearest realm where the law allows and labour is wanted (banned realms buy none)
function saleOf(sim, b, c) {
  const buyers = sim.aliveRealms().filter((r) => economic(r) && r.slavery !== 'banned' && (r.labourWant || 0) - (r.slaves || 0) >= 25 && !(c.race === 'merfolk' && r.race !== 'merfolk' && !portsOf(sim, r).length) && r.id !== c.home)
    .map((r) => [r, Math.min(...placesOf(sim, r).map((s) => dist(s, b)).concat([1e9]))]).filter((p) => p[1] < 420).sort((p, q) => p[1] - q[1]);
  const pick = buyers[0]?.[0];
  if (!pick) return false;
  const n = Math.min(c.n, Math.round(pick.labourWant - (pick.slaves || 0)), 500);
  const lost = Math.round(n * 0.05), arrive = n - lost;
  if (arrive < 10) return false;
  const price = 0.05 * 0.8;
  if (pick.slavery === 'state') spend(sim, pick, 'slaves', arrive * price, { borrow: false });
  b.purse += arrive * price * 0.9;
  c.n -= n; tally(sim, 'died', lost); tally(sim, 'sold_band', arrive);
  const places = placesOf(sim, pick).filter((s) => s.type !== 'fort');
  const dest = places.sort((x, y) => dist(x, b) - dist(y, b))[0];
  (sim.slaves ||= []).push({ id: sim.slaves.length, n: arrive, race: c.race, home: c.home, holder: pick.id, at: dest?.id ?? null, taken: c.taken, fresh: true, from: c.from, leader: rng2(sim, 0.12), bandit: b.id });
  pick.slaves = (pick.slaves || 0) + arrive;
  if (c.n > 0 && c.n < 1) { tally(sim, 'died', c.n); c.n = 0; }
  if (arrive >= 260) sim.log({ cat: 'lawless', sub: 'captives', title: `${b.name} sell ${fmt(arrive)} captives to ${pick.name}`, text: `${b.name} marched their captives to ${pick.name}, where labour was wanted and the law allowed the trade. ${fmt(lost)} died on the road.`, realms: [pick.id, c.home], x: b.x, y: b.y, importance: 1, fields: [['Sold by', b.name], ['Buyer', pick.name], ['Taken from', sim.realms[c.home]?.name ?? 'a fallen realm'], ['Delivered', fmt(arrive)]] });
  return c.n < 1;
}
const rng2 = (sim, p) => sim.rng.chance(p);

// ---- routes: danger and guards ------------------------------------------------------------------------
const routeKey = (r) => r.a * 4096 + r.b;
function segDist(p, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy || 1;
  const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / L, 0, 1);
  return Math.hypot(p.x - (a.x + vx * t), p.y - (a.y + vy * t));
}
function risks(sim) {
  const map = new Map();
  const bands = bandsOf(sim).filter((b) => (b.kind === 'bandit' || b.kind === 'pirate') && !b.contract);
  for (const r of sim.routes || []) {
    const A = sim.realms[r.a], B2 = sim.realms[r.b];
    const ca = sim.capital(A), cb = sim.capital(B2);
    if (!ca || !cb) continue;
    let p = 0, top = null, tv = 0;
    for (const b of bands) {
      if ((r.mode === 'sea') !== (b.kind === 'pirate')) continue;
      const d = segDist(b, ca, cb), R = KINDS[b.kind].reach * 0.9;
      if (d > R) continue;
      const v = (b.n / (b.n + 150)) * 0.06 * (1 - d / R);
      p += v; if (v > tv) { tv = v; top = b; }
    }
    const guard = (sim.escorts?.get(routeKey(r)) || 0) > sim.year;
    if (p > 0 || guard) map.set(routeKey(r), { p: clamp(p, 0, 0.15), band: top ? top.id : null, guard });
  }
  sim.routeRisk = map;
}
// read by trade.flows: extra loss on a route, and who takes it
export function riskOf(sim, route) {
  const k = sim.routeRisk?.get(routeKey(route));
  if (!k) return 0;
  return k.guard ? k.p * 0.2 : k.p;
}
export function loot(sim, route, value) {
  const k = sim.routeRisk?.get(routeKey(route));
  const b = k?.band != null ? sim.bands[k.band] : null;
  if (!b || b.state !== 'active') return;
  b.purse += value * 0.5; b.loot += value * 0.5; b.renown += Math.min(2, value / 120);
  tally(sim, 'cargo', value);
}
export const guarded = (sim, route) => (sim.escorts?.get(routeKey(route)) || 0) > sim.year;

// ---- mercenary companies -------------------------------------------------------------------------------
function companyPay(sim) {
  const { rng } = sim;
  for (const r of sim.aliveRealms()) r.hired = 0;
  for (const b of bandsOf(sim)) {
    const k = b.contract;
    if (!k) continue;
    const employer = sim.realms[k.realm];
    if (!employer?.alive || sim.year > k.until || (k.kind === 'war' && !activeWarsOf(sim, employer).length)) { endContract(sim, b, employer?.alive ? 'ended' : 'lapsed'); continue; }
    if (k.kind === 'clear' && (sim.bands[k.target]?.state !== 'active')) { endContract(sim, b, 'done'); continue; }
    if (k.kind === 'escort' || k.kind === 'privateer') { b.loyalty = clamp(b.loyalty + 1, 0, 100); continue; }
    const wage = b.n * WAGE;
    const paid = spend(sim, employer, 'mercs', wage, { borrow: prudence(sim, employer) < 0.4 }); // a careful court does not borrow for hired swords
    b.purse += paid;
    const short = wage - paid;
    b.owed = short > 0.01 ? b.owed + 1 : 0;
    const losing = sim.recall(employer, 'defeat', 2) || employer.exhaustion > 30;
    b.loyalty = clamp(b.loyalty + (b.owed ? -14 : 3) + (losing ? -5 : 0) + (k.kind === 'war' && !losing ? 1 : 0), 0, 100);
    if (k.kind === 'war') {
      employer.hired = (employer.hired || 0) + b.n;
      const dead = Math.round(b.n * rng.range(0.03, 0.09));
      b.n -= dead; tally(sim, 'slain', dead); tally(sim, 'merc_dead', dead);
      b.renown += 0.8;
    }
    if (k.kind === 'clear') clear(sim, b, employer, sim.bands[k.target]);
    if (k.kind === 'war' && rng.chance(0.025 + (losing ? 0.12 : 0) + (b.loyalty < 50 ? 0.05 : 0))) { turn(sim, b, employer); continue; }
    if (b.loyalty < 25 && rng.chance(0.45)) turn(sim, b, employer);
  }
  // companies without work or pay may turn bandit or pirate; they recruit and fall back on what they have
  for (const b of bandsOf(sim)) {
    if (b.kind !== 'company') continue;
    if (!b.contract) {
      b.idle = (b.idle || 0) + 1;
      const wage = b.n * WAGE * 0.4; b.purse -= wage;
      if (b.purse < 0) { b.purse = 0; settleBack(sim, b, Math.round(b.n * 0.12), 'drifted'); }
      if (b.idle > 6 && b.purse < b.n * 0.08 && rng.chance(0.25)) {
        if (bandsOf(sim).filter((o) => o.kind !== 'company').length >= capFor(sim)) { dissolve(sim, b, 'its money ran out'); continue; }
        const home = sim.realms[b.home];
        b.kind = home && portsOf(sim, home).length && rng.chance(0.4) ? 'pirate' : 'bandit';
        b.reformed = sim.year;
        const pt = b.kind === 'pirate' && home ? placeFor(sim, 'pirate', home) : placeFor(sim, 'bandit', home?.alive ? home : sim.realms[b.realm]);
        if (pt) { b.x = pt.x; b.y = pt.y; b.cell = pt.cell; }
        if (b.n >= 90) sim.log({ cat: 'lawless', sub: 'turn', title: `${b.name} turn ${b.kind === 'pirate' ? 'pirate' : 'bandit'}`, text: `With no contract and an empty purse, the free company ${b.name} took to ${b.kind === 'pirate' ? 'the sea' : 'the roads'}.`, x: b.x, y: b.y, importance: 1, fields: [['Members', fmt(b.n)]] });
        tally(sim, 'turned');
        if (b.n < 90) { /* small crews turn without a record */ }
      }
    } else b.idle = 0;
    if (b.n < 8) dissolve(sim, b, 'its ranks thinned away');
  }
  // recruits: purse pays for new hands from nearby towns
  for (const b of bandsOf(sim)) {
    if (b.purse > b.n * 0.12 && b.n < MAX_BAND && b.holds == null) {
      const want = Math.min(Math.round(b.n * 0.06) + 1, MAX_BAND - b.n);
      const t = sim.nearestSettlement(b.x, b.y, (s) => s.race === b.race && s.pop > 600 && s.type !== 'fort', 150);
      if (t && want > 0) { const take = Math.min(want, Math.floor(t.pop * 0.02)); if (take > 0) { t.pop -= take; b.n += take; b.purse -= take * 0.05; tally(sim, 'recruited', take); } }
    }
  }
}
function endContract(sim, b, how) {
  const k = b.contract; if (!k) return;
  b.contract = null; b.idle = 0;
  if (k.kind === 'privateer' && how !== 'lapsed') {
    const foe = sim.realms[k.foe];
    if (sim.rng.chance(0.35) && foe?.alive) {
      b.kind = 'pirate'; b.renown += 1;
      sim.log({ cat: 'lawless', sub: 'turn', title: `${b.name} keep raiding after the peace`, text: `The licence of ${sim.realms[k.realm]?.name ?? 'their patron'} ran out, but ${b.name} kept taking the ships and harbours of ${foe.name}.`, realms: [foe.id], x: b.x, y: b.y, importance: 1, fields: [['Privateer of', sim.realms[k.realm]?.name ?? 'unknown']] });
      grievance(sim, foe, sim.realms[k.realm] || foe, 8, 'brigands');
      tally(sim, 'rogue_privateers');
    }
  }
  if (k.kind === 'privateer' && b.kind === 'company') b.kind = 'pirate';
}
function turn(sim, b, employer) {
  const { rng } = sim;
  const k = b.contract;
  const foes = [];
  for (const w of activeWarsOf(sim, employer)) for (const id of (w.att.includes(employer.id) ? w.def : w.att)) { const o = sim.realms[id]; if (economic(o) && o.treasury > 150) foes.push(o); }
  const places = placesOf(sim, employer).filter((s) => s.type === 'town' && !s.capital && s.pop < 4000 && cover(s) < 0.8);
  const choice = rng.pick(['flee', 'flee', 'side', 'rob', 'seize']);
  b.betrayed = (b.betrayed || 0) + (choice === 'flee' ? 0 : 1);
  let text, title;
  if (choice === 'seize' && b.n >= 200 && places.length && b.holds == null && !(b.renown < 8)) {
    const s = rng.pick(places);
    seize(sim, b, s, employer);
    return;
  }
  if (choice === 'side' && foes.length) {
    const o = foes[0];
    b.contract = { kind: 'war', realm: o.id, until: sim.year + 4, foe: employer.id };
    b.loyalty = 60; b.owed = 0;
    b.renown += 3; tally(sim, 'switched');
    title = `${b.name} change sides`; text = `Unpaid and facing defeat, ${b.name} deserted ${employer.name} and took the gold of ${o.name}.`;
    sim.log({ cat: 'lawless', sub: 'betrayal', title, text, realms: [employer.id, o.id], x: b.x, y: b.y, importance: 2, fields: [['Company', b.name], ['Left', employer.name], ['Joined', o.name], ['Members', fmt(b.n)]] });
    return;
  }
  if (choice === 'rob') {
    const take = Math.min(employer.treasury * 0.1, b.n * 0.3);
    const got = spend(sim, employer, 'plundered', take, { borrow: false });
    b.purse += got; b.renown += 2; tally(sim, 'robbed_employer');
    b.contract = null; b.idle = 0;
    title = `${b.name} rob their own employer`; text = `Months behind on their pay, ${b.name} took ${fmt(got)} crowns from the coffers of ${employer.name} and rode away.`;
    sim.log({ cat: 'lawless', sub: 'betrayal', title, text, realms: [employer.id], x: b.x, y: b.y, importance: 2, fields: [['Company', b.name], ['Taken', `${fmt(got)} crowns`]] });
    return;
  }
  b.contract = null; b.idle = 0; tally(sim, 'fled');
  sim.log({ cat: 'lawless', sub: 'betrayal', title: `${b.name} abandon ${employer.name}`, text: `${b.name} broke their contract with ${employer.name}${employer.broke ? ' after months without pay' : ' when the odds turned'} and marched off.`, realms: [employer.id], x: b.x, y: b.y, importance: 1, fields: [['Company', b.name], ['Members', fmt(b.n)]] });
}

function clear(sim, b, employer, target) {
  if (!target || target.state !== 'active') return;
  const { rng } = sim;
  const mine = b.n * rng.range(0.7, 1.2), theirs = target.n * rng.range(0.7, 1.2);
  const lossA = Math.round(b.n * 0.04), lossB = Math.round(target.n * clamp(mine / (theirs + mine) * 0.7, 0.1, 0.8));
  b.n -= lossA; tally(sim, 'slain', lossA + lossB);
  target.n -= lossB;
  b.renown += 1.5; tally(sim, 'cleared_attacks');
  if (target.n < 15 || lossB >= target.n * 0.5) {
    if (target.captives.length) freeCaptives(sim, target, 'freed by hired swords');
    const left = Math.max(0, target.n);
    sim.log({ cat: 'lawless', sub: 'cleared', title: `${b.name} destroy ${target.name}`, text: `Hired by ${employer.name}, ${b.name} hunted down ${target.name} and broke the ${KINDS[target.kind].word}.`, realms: [employer.id], x: target.x, y: target.y, importance: 2, fields: [['Hired by', employer.name], ['Destroyed', target.name], ['Killed', fmt(lossB)]] });
    target.n = left;
    dissolve(sim, target, 'its camp was destroyed', true);
    tally(sim, 'camps_cleared'); b.renown += 3;
  }
}

function dissolve(sim, b, why, hostile = false) {
  if (b.state !== 'active') return;
  if (b.captives.length) freeCaptives(sim, b, why);
  const n = b.n;
  const leader = sim.chars[b.leader];
  if (hostile) { const dead = Math.round(n * 0.6); tally(sim, 'slain', dead); b.n -= dead; }
  settleBack(sim, b, b.n, 'returned');
  b.n = 0; b.state = 'ended'; b.ended = sim.year; b.endWhy = why;
  if (b.purse > 0) tally(sim, 'purse_lost', b.purse);
  if (leader?.alive && hostile && sim.rng.chance(0.7)) kill(sim, leader, 'killed when their camp was destroyed');
  if (b.holds != null) { const s = sim.settlements[b.holds]; if (s) s.occupied = null; b.holds = null; }
}

// ---- hiring ---------------------------------------------------------------------------------------------
function hiring(sim) {
  const { rng } = sim;
  const free = () => bandsOf(sim).filter((b) => b.kind === 'company' && !b.contract && b.holds == null);
  // courts at war buy swords
  for (const w of sim.wars.filter((x) => x.active)) {
    for (const id of [...w.att, ...w.def]) {
      const r = sim.realms[id];
      if (!economic(r) || r.treasury < 200 || !rng.chance(0.3)) continue;
      const c = sim.ruler(r);
      if (has(c, 'greedy', 'thrifty') && rng.chance(0.5)) continue;
      const cap = sim.capital(r);
      const pick = free().filter((b) => cap && dist(b, cap) < 700 && b.race !== 'undead').sort((p, q) => q.n - p.n)[0];
      if (!pick || !afford(sim, r, pick.n * WAGE) || r.treasury < pick.n * WAGE * (2 + 4 * prudence(sim, r))) continue;
      pick.contract = { kind: 'war', realm: r.id, until: sim.year + rng.int(2, 5), foe: null };
      pick.loyalty = clamp(pick.loyalty, 55, 85); pick.owed = 0;
      const adv = spend(sim, r, 'mercs', pick.n * WAGE * 0.4, { borrow: false }); pick.purse += adv;
      tally(sim, 'hired');
      sim.log({ cat: 'lawless', sub: 'hire', title: `${r.name} hires ${pick.name}`, text: `${fullName(sim.chars[pick.leader])} and ${fmt(pick.n)} sell swords marched to the banner of ${r.name} for a yearly wage of ${fmt(pick.n * WAGE)} crowns.`, realms: [r.id], x: pick.x, y: pick.y, importance: 1, fields: [['Company', pick.name], ['Members', fmt(pick.n)], ['Wage a year', `${fmt(pick.n * WAGE)} crowns`], ['Contract', `until year ${pick.contract.until}`]] });
    }
  }
  // realms that suffer bandits hire swords to clear the camps
  if (sim.year % 2 === 0) for (const r of sim.aliveRealms()) {
    if (!economic(r) || r.treasury < 200 || !rng.chance(0.18)) continue;
    const targets = bandsOf(sim).filter((b) => b.kind !== 'company' && b.holds == null && placesOf(sim, r).some((s) => dist(s, b) < 90) && b.n >= 20);
    if (!targets.length) continue;
    const cap = sim.capital(r);
    const t = targets.sort((p, q) => q.n - p.n)[0];
    const pick = free().filter((b) => cap && dist(b, cap) < 500 && b.n >= t.n * 0.5).sort((p, q) => q.n - p.n)[0];
    if (!pick || !afford(sim, r, pick.n * WAGE * 0.5)) continue;
    pick.contract = { kind: 'clear', realm: r.id, until: sim.year + 3, target: t.id };
    pick.owed = 0; pick.loyalty = 75; tally(sim, 'hired_clear');
  }
  // traders and guilds hire guards for dangerous routes
  if (sim.routeRisk) for (const route of sim.routes || []) {
    const k = routeKey(route), v = sim.routeRisk.get(k);
    if (!v || v.guard || v.p < 0.02 || route.value < 60) continue;
    const A = sim.realms[route.a], B2 = sim.realms[route.b];
    const payer = (A.treasury > B2.treasury ? A : B2);
    if (!economic(payer) || !rng.chance(0.35)) continue;
    const cap = sim.capital(payer);
    const pick = free().filter((b) => cap && dist(b, cap) < 500 && b.n >= 30).sort((p, q) => q.n - p.n)[0];
    if (!pick) continue;
    const fee = Math.max(4, route.value * v.p * 0.5);
    const paid = spend(sim, payer, 'mercs', fee, { borrow: false });
    if (paid < fee * 0.9) continue;
    pick.purse += paid; pick.renown += 1;
    (sim.escorts ||= new Map()).set(k, sim.year + 3);
    pick.contract = { kind: 'escort', realm: payer.id, until: sim.year + 3, route: k };
    pick.owed = 0; pick.loyalty = 75; tally(sim, 'escorts');
  }
  // a realm at war licenses pirates against its enemy
  for (const w of sim.wars.filter((x) => x.active)) {
    for (const id of w.att) {
      const A = sim.realms[id];
      if (!economic(A) || !rng.chance(0.06)) continue;
      const D = sim.realms[w.def[0]];
      if (!economic(D) || !portsOf(sim, D).length) continue;
      const cap = portsOf(sim, D)[0];
      const pir = bandsOf(sim).filter((b) => b.kind === 'pirate' && !b.contract && dist(b, cap) < 300 && b.n >= 25)[0];
      if (!pir) continue;
      pir.contract = { kind: 'privateer', realm: A.id, foe: D.id, until: sim.year + 6 };
      pir.owed = 0; pir.loyalty = 70; tally(sim, 'privateers');
      sim.log({ cat: 'lawless', sub: 'hire', title: `${A.name} licenses ${pir.name} against ${D.name}`, text: `${A.name} granted ${pir.name} a letter of marque to prey on the ships and harbours of ${D.name}.`, realms: [A.id, D.id], x: pir.x, y: pir.y, importance: 1, fields: [['Pirates', pir.name], ['Licensed by', A.name], ['Against', D.name]] });
    }
  }
  // escorts whose route no longer needs them
  for (const b of bandsOf(sim)) if (b.contract?.kind === 'escort' && sim.year > b.contract.until) endContract(sim, b, 'ended');
}

// ---- seizing a town and founding a realm --------------------------------------------------------------------
function seize(sim, b, s, former) {
  const id = sim.log({
    cat: 'lawless', sub: 'seize', title: `${b.name} seize ${s.name}`, text: `${fullName(sim.chars[b.leader])} and ${fmt(b.n)} swords turned on ${former.name}, drove out its officers and took ${s.name} for themselves.`,
    settlements: [s.id], realms: [former.id], x: s.x, y: s.y, importance: 3, fields: [['Company', b.name], ['Town', s.name], ['Taken from', former.name], ['Members', fmt(b.n)]],
  });
  b.holds = s.id; b.holdSince = sim.year; b.contract = null; b.idle = 0; b.x = s.x; b.y = s.y; b.cell = s.cell;
  s.occupied = b.id; b.history.push(id); b.seizedFrom = former.id;
  s.unrest = Math.min(100, s.unrest + 10);
  tally(sim, 'seized');
}
const seizeable = (sim, b) => {
  if (b.holds != null || b.n < 110 || b.renown < 8) return null;
  const realm = sim.realms[b.realm];
  const pool = sim.settlements.filter((s) => s.state === 'alive' && s.type === 'town' && !s.capital && s.pop < 3500 && !s.occupied && dist(s, b) < 120 && economic(sim.realms[s.realm])
    && (sim.realms[s.realm].stability < 38 || cover(s) < 0.45 || sim.realms[s.realm].broke >= 2));
  return pool.length ? sim.rng.pick(pool) : null;
};

function holds(sim) {
  const { rng } = sim;
  for (const b of bandsOf(sim)) {
    // bandit chiefs and pirate lords may take a weakly held town
    if (b.holds == null && b.kind !== 'company' && rng.chance(0.03)) { const s = seizeable(sim, b); if (s) seize(sim, b, s, sim.realms[s.realm]); }
    if (b.holds == null) continue;
    const s = sim.settlements[b.holds];
    if (!s || s.state !== 'alive') { b.holds = null; continue; }
    const owner = sim.realms[s.realm];
    // the old owner tries to win it back
    const odds = owner?.alive ? clamp((owner.soldiers || 0) / (b.n * 14) * (owner.stability / 60) * 0.12, 0, 0.35) : 0;
    s.unrest = Math.min(100, s.unrest + 1);
    b.purse += hands(s) * 0.0012;
    if (rng.chance(odds)) {
      const dead = Math.round(b.n * rng.range(0.4, 0.8));
      b.n -= dead; tally(sim, 'slain', dead);
      sim.log({ cat: 'lawless', sub: 'retaken', title: `${owner.name} retakes ${s.name}`, text: `After ${sim.year - b.holdSince} years, ${owner.name} drove ${b.name} out of ${s.name}.`, settlements: [s.id], realms: [owner.id], importance: 2, fields: [['Held for', `${sim.year - b.holdSince} years`], ['Killed', fmt(dead)]] });
      s.occupied = null; b.holds = null; b.renown += 1; tally(sim, 'retaken');
      if (b.n < 30) dissolve(sim, b, 'it lost its town', true);
      continue;
    }
    // after years of holding, a titled captain with a large and loyal band proclaims a realm
    const weak = !owner?.alive || owner.stability < 50 || (owner.soldiers || 0) < b.n * 12;
    if (sim.year - b.holdSince >= 8 && b.rank >= 2 && b.n >= 300 && b.loyalty >= 55 && weak && rng.chance(0.2)) proclaim(sim, b, s, owner);
  }
}

function proclaim(sim, b, s, former) {
  const { rng } = sim;
  const leader = sim.chars[b.leader];
  if (!leader?.alive) { dissolve(sim, b, 'its leader died'); return; }
  const race = b.race;
  const gov = rng.pick(RACES[race].govs.filter((g) => g !== 'Empire' && g !== 'Theocracy').concat(['Kingdom']));
  const nr = createRealm(sim, { race, gov, religion: s.religion, parent: former?.id ?? null, ruler: leader });
  s.realm = nr.id; s.capital = false; s.occupied = null; s.lost = { realm: former?.id ?? -1, year: sim.year, event: null };
  if (b.captives.length) freeCaptives(sim, b, 'freed');
  const keep = b.n;
  s.pop += keep; tally(sim, 'settled', keep); b.n = 0;
  leader.realm = nr.id;
  pickCapital(sim, nr);
  nr.name = nameRealm(sim, nr, s);
  nr.treasury = Math.min(600, Math.max(30, b.purse)); nr.usurper = sim.year; nr.foundedBy = b.kind; nr.bandHome = b.home;
  nr.stability = 48; nr.legitimacy = 30;
  // the banner draws a few weakly held places nearby, and the neighbours wait to see whether it lasts
  let drawn = 0;
  if (former?.alive) for (const q of placesOf(sim, former).filter((x) => x !== s && x.type === 'town' && !x.capital && x.state === 'alive' && dist(x, s) < 110 && cover(x) < 0.85).sort((p, q2) => dist(p, s) - dist(q2, s)).slice(0, 3)) {
    q.realm = nr.id; q.capital = false; q.unrest *= 0.5; q.lost = { realm: former.id, year: sim.year, event: null }; drawn++;
  }
  if (former?.alive) { former.stability = Math.max(0, former.stability - 8); former.truce[nr.id] = sim.year + 9; nr.truce[former.id] = sim.year + 9; }
  for (const o of sim.aliveRealms()) if (o !== nr && o !== former) { o.truce[nr.id] = Math.max(o.truce[nr.id] || 0, sim.year + 5); }
  sim.territoryDirty = true;
  const rid = realmFounded(sim, nr, { causes: b.history.slice(-2), founder: leader, text: `After ${sim.year - b.holdSince} years in ${s.name}, ${fullName(leader)}, once ${b.kind === 'company' ? 'captain of the' : b.kind === 'pirate' ? 'pirate lord of the' : 'chief of the'} ${b.name}, proclaimed the realm of ${nr.name}${drawn ? `, and ${drawn} more place${drawn > 1 ? 's' : ''} rallied to the banner` : ''}.` });
  if (former?.alive) { sim.grievance(former, nr, 45, 'secession', rid); sim.grievance(nr, former, 20, 'claim', rid); }
  b.state = 'ended'; b.ended = sim.year; b.endWhy = `it became the realm of ${nr.name}`; b.realmId = nr.id; b.holds = null;
  tally(sim, 'founded'); tally(sim, `founded_${b.kind}`);
  b.history.push(rid);
}

// ---- titles, leaders and the end of a band -----------------------------------------------------------------
function titles(sim) {
  const { rng } = sim;
  for (const b of bandsOf(sim)) {
    const leader = sim.chars[b.leader];
    if (leader && leader.alive && sim.age(leader) >= leader.deathAge) {
      kill(sim, leader, 'old age');
    }
    if (!leader?.alive) {
      if (b.n >= 50 && rng.chance(0.7)) { const nl = leaderFor(sim, b.race, 0); b.leader = nl.id; b.renown *= 0.6; b.rank = 0; b.title = null; } else { dissolve(sim, b, 'its leader died'); continue; }
    }
    // raids and battles end in death sometimes
    const L = sim.chars[b.leader];
    if (b.renown >= 6 && L.alive && rng.chance(0.012 + (b.n < 60 ? 0.02 : 0))) { kill(sim, L, 'killed in a skirmish'); continue; }
    const list = TITLES[b.kind] || [];
    const best = list.filter((t) => t.rank > b.rank && t.need(b)).sort((p, q) => q.rank - p.rank)[0];
    if (best && rng.chance(0.4)) {
      const taken = new Set(sim.bands.filter((o) => o.title).map((o) => o.title));
      const free = best.names.filter((n) => !taken.has(n));
      if (!free.length) continue;
      const text = rng.pick(free);
      const before = fullName(L);
      L.epithet = { text, rank: 4, year: sim.year, why: best.why, outlaw: b.kind };
      b.title = text; b.rank = best.rank;
      tally(sim, 'titles');
      const id = sim.log({ cat: 'lawless', sub: 'title', title: `${before} is known as “${text}”`, text: `For ${best.why}, ${before}, leader of ${b.name}, is now called “${text}” in every tavern.`, realms: [b.realm], x: b.x, y: b.y, importance: best.rank >= 3 ? 3 : 2, fields: [['Known from now as', fullName(L)], ['Leads', b.name], ['Earned by', best.why[0].toUpperCase() + best.why.slice(1)]] });
      b.history.push(id);
    }
    if (b.n <= 0) dissolve(sim, b, 'nobody was left');
    else if (b.n < 8 && b.kind !== 'company') dissolve(sim, b, 'it dwindled away');
  }
}

// ---- the yearly round ----------------------------------------------------------------------------------------
export function year(sim) {
  sim.bands ||= [];
  const before = people(sim) + slaveSum(sim) + townSum(sim);
  const gone0 = (sim.lawTally?.died || 0) + (sim.lawTally?.slain || 0) + (sim.lawTally?.slain_villagers || 0) + (sim.slaveTally?.died || 0) + (sim.slaveTally?.road || 0);
  patrols(sim);
  desert(sim);
  gather(sim);
  companyPay(sim);
  hiring(sim);
  raids(sim);
  suppress(sim);
  captives(sim);
  holds(sim);
  titles(sim);
  risks(sim);
  const gone1 = (sim.lawTally?.died || 0) + (sim.lawTally?.slain || 0) + (sim.lawTally?.slain_villagers || 0) + (sim.slaveTally?.died || 0) + (sim.slaveTally?.road || 0);
  sim.lawLeak = (sim.lawLeak || 0) + (people(sim) + slaveSum(sim) + townSum(sim) - before + (gone1 - gone0));
  for (const r of sim.realms) if (!r.alive && r.strays) { tally(sim, 'died', r.strays); r.strays = 0; }
}
const townSum = (sim) => { let n = 0; for (const s of sim.settlements) if (s.state === 'alive') n += s.pop; return n; };
const slaveSum = (sim) => { let n = 0; for (const l of sim.slaves || []) n += l.n; for (const r of sim.revolts || []) if (r.state !== 'ended') n += r.n; return n; };
