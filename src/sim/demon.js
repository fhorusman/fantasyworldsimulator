// Stage 13: the demon sovereign. One at a time, born 100 years after the last one fell (the first at year 100).
// It corrupts rulers, turns realms into dominions that feed its host, and is answered by blessed heroes.
// All numbers are tuning choices. Everything here draws from its own random stream (`sim.demonRng`).
import { RNG, clamp } from '../core/rng.js';
import { N, CELL, isWaterBiome, cellCenterKm } from '../gen/constants.js';
import { RACES } from './defs.js';
import { level, FAITH } from './crafts.js';
import { addOpinion, grievance, leaveAlliance } from './diplomacy.js';
import { soldiersOf, bleed } from './war.js';
import { newCharacter, fullName, kill, crown, fallRealm, succession } from './realms.js';
import { setTrait } from './rulers.js';
import { destroy } from './settlements.js';
import { startRampage } from './apex.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const has = (c, ...list) => !!c?.traits && list.some((k) => c.traits.includes(k));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const REBIRTH = 100; // years between a sovereign's fall and the next birth; also the year of the first
export const EVIL = ['tyrant', 'bloodthirsty', 'cruel', 'bigot', 'greedy', 'paranoid', 'maniac', 'wrathful'];
export const GOOD = ['just', 'wise', 'pious', 'merciful', 'generous', 'temperate'];

const NAMES_F = ['Vael', 'Ashra', 'Nyxara', 'Morrigeth', 'Sythra', 'Ulvaine', 'Karissa', 'Zhaleth', 'Ombrel', 'Veshka', 'Irrathe', 'Draeneth', 'Malvessa', 'Xyrith', 'Oryndel', 'Hesperath', 'Ravenne', 'Thessaly'];
const NAMES_M = ['Malgor', 'Vorthak', 'Azrael', 'Kharzul', 'Nhedrak', 'Ulmoth', 'Baelrix', 'Szarnoth', 'Drevan', 'Morghul', 'Ashkaan', 'Vhor', 'Gorrath', 'Thaldrek', 'Ixmar', 'Zanthul', 'Orrimax', 'Kethrul'];
const BYNAMES = ['the Hollow Crown', 'Devourer of Realms', 'the Ashen Throne', 'Who Walks Under Black Stars', 'the Unlit', 'Mother of Ruin', 'the Pale Flame', 'Breaker of Oaths', 'the Endless Hunger', 'Lord of the Last Night', 'the Sundered Sun', 'Weaver of Dread'];
const HERO_BYNAMES = ['the Dawn-Marked', 'the Unbroken', 'Oathkeeper', 'Bright-Handed', 'the Lantern', 'Sunward', 'the Chosen of the Gods', 'Stormborn', 'the Last Hope', 'Pathfinder'];

export function init(sim) {
  sim.demonRng = new RNG(`demon:${sim.world.seed}`);
  sim.demon = {
    sovereign: null, nextBirth: REBIRTH, reigns: [], heroes: [], cults: [], heroAfter: 0, count: 0,
    tally: {}, lost: [], // `lost`: people taken from towns, so tests can check that none were created
  };
  return sim.demon;
}
export const tally = (sim, k, n = 1) => { const t = sim.demon.tally; t[k] = (t[k] || 0) + n; };

// where the sovereign's reach is felt: its seat and the capitals of its dominions
export function presence(sim, S) {
  const pts = [{ x: S.x, y: S.y, seat: true }];
  for (const id of S.dominions) {
    const r = sim.realms[id];
    const cap = r?.alive ? sim.capital(r) : null;
    if (cap) pts.push({ x: cap.x, y: cap.y, realm: id });
  }
  return pts;
}
const nearestTo = (sim, realm, pts) => {
  let best = 1e9, at = null;
  for (const s of sim.placesOf(realm)) for (const p of pts) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < best) { best = d; at = s; } }
  return { d: best, s: at };
};

// ---- the sovereign --------------------------------------------------------------------------------
function birth(sim, D) {
  const rng = sim.demonRng;
  const lairs = sim.beasts.filter((b) => b.alive && !b.sea);
  let x, y, cell;
  if (lairs.length) { const b = rng.pick(lairs); x = b.x; y = b.y; cell = b.cell; } else {
    for (let t = 0; t < 400; t++) { const i = rng.int(0, N - 1); if (!isWaterBiome(sim.world.biome[i])) { cell = i; break; } }
    [x, y] = cellCenterKm(cell);
  }
  const female = rng.chance(0.5);
  const name = rng.pick(female ? NAMES_F : NAMES_M);
  const S = {
    id: D.count++, name, by: rng.pick(BYNAMES), female, title: female ? 'Demon Queen' : 'Demon King', born: sim.year, x, y, cell,
    power: 6000, host: 4000, fame: 0, alive: true, died: null, slayer: null, generals: [], dominions: [], taken: 0, struck: 0, eaten: 0, enslaved: 0,
    killed: 0, events: [], assaults: 0, lastHero: -99,
  };
  D.sovereign = S;
  const where = sim.placeName(cell);
  const id = sim.log({
    cat: 'demon', sub: 'birth', title: `${S.title} ${S.name} is born in ${where}`, x, y, importance: 5,
    text: `In the wastes of ${where} a ${S.title.toLowerCase()} woke, ${S.name} ${S.by}. ${female ? 'She' : 'He'} wants every crown and every hearth under ${female ? 'her' : 'his'} hand and will not make peace until it is so. The monsters of the wild already turn their heads toward ${female ? 'her' : 'him'}. ${D.reigns.length ? `${fmt(REBIRTH)} years have passed since the last of the line fell.` : 'The world has known no such terror in living memory.'}`,
    fields: [['Sovereign', `${S.name} ${S.by}`], ['Title', S.title], ['Born', `Year ${sim.year}`], ['Seat', where], ['Aim', 'To rule the whole world']],
  });
  S.events.push(id); S.birthEvent = id;
  tally(sim, 'sovereigns');
  return S;
}

function evilOf(c) {
  const bad = EVIL.filter((k) => has(c, k)).length, good = GOOD.filter((k) => has(c, k)).length;
  return { bad, good, factor: clamp(1 + 0.55 * bad - 0.4 * good, 0.2, 3.2) };
}

function know(sim, S, x, y, km = 620) {
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead') continue;
    const cap = sim.capital(r);
    if (cap && Math.hypot(cap.x - x, cap.y - y) < km) r.demonKnown = sim.year;
  }
}

// corruption: the longer a ruler lives near the sovereign's reach, the likelier it takes hold
function exposure(sim, D, S) {
  const rng = sim.demonRng;
  const pts = presence(sim, S);
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead' || r.race === 'merfolk' || r.dominion) continue;
    const c = sim.ruler(r);
    if (!c?.traits || !c.alive) continue;
    const { d } = nearestTo(sim, r, pts);
    const f = clamp(1 - d / 650, 0, 1);
    c.exposure = (c.exposure || 0) * (f > 0 ? 0.985 : 0.9) + f;
    r.exposure = c.exposure;
    if (f > 0.15) r.demonKnown = sim.year;
    if (c.exposure < 3) continue;
    const e = evilOf(c);
    const p = c.exposure * 0.0035 * e.factor * (1 - 0.45 * level(r, FAITH));
    if (rng.chance(p)) corrupt(sim, D, S, r, c, { willing: e.bad >= 2 || (e.bad >= 1 && e.good === 0), how: 'exposure' });
  }
  // outlaw captains and fallen champions drift to the banner too
  if (sim.year % 3 === 0) {
    for (const c of sim.chars) {
      if (!c.alive || c.role !== 'outlaw' || c.demon || !rng.chance(0.012)) continue;
      c.demon = { year: sim.year, free: true }; S.generals.push(c.id); S.power += 150;
      const id = sim.log({ cat: 'demon', sub: 'general', title: `${fullName(c)} swears to ${S.name}`, text: `The outlaw ${fullName(c)} took the oath of the ${S.title.toLowerCase()} and rides as a general of its host.`, importance: 3 });
      S.events.push(id); tally(sim, 'outlawGenerals');
    }
  }
}

function corrupt(sim, D, S, realm, c, { willing, how, by = null }) {
  setTrait(c, 'corrupted', true);
  c.demon = { year: sim.year, realm: realm.id, willing };
  S.generals.push(c.id);
  realm.dominion = { year: sim.year, general: c.id, willing, how, slaves: 0, eaten: 0, died: 0, returned: 0, drained: 0 };
  S.dominions.push(realm.id); S.power += 600; S.fame += 3; S.taken++;
  leaveAlliance(sim, realm, `its ruler swore to the ${S.title.toLowerCase()}`, []);
  realm.trade.clear(); realm.overlord = null;
  for (const o of sim.realms) o.trade.delete(realm.id);
  const cap = sim.capital(realm);
  const text = how === 'exposure'
    ? `Year after year ${fullName(c)} sat close to the shadow of ${S.name}, and the whispers found a willing ear. ${realm.name} now answers to the ${S.title.toLowerCase()}, and its ruler rides as a general of the host.`
    : how === 'submit' ? `Facing the host of ${S.name}, ${fullName(c)} did not wait for the first battle: ${realm.name} bent the knee and its ruler took a general's oath.`
    : `The host of ${S.name} broke the defence of ${realm.name}. ${fullName(c)} was set over the ruins as a general, and the realm answers to the ${S.title.toLowerCase()}.`;
  const id = sim.log({
    cat: 'demon', sub: 'corruption', title: how === 'exposure' ? `${fullName(c)} of ${realm.name} is corrupted` : `${realm.name} falls under ${S.name}`, text, x: cap?.x, y: cap?.y, realms: [realm.id], settlements: cap ? [cap.id] : [], importance: 4,
    causes: [S.events[S.events.length - 1]], fields: [['Realm', realm.name], ['General', fullName(c)], ['How', how === 'exposure' ? 'Years of exposure' : how === 'submit' ? 'Submitted before the battle' : 'Broken in battle'], ['Joined', willing ? 'Willingly' : 'Against its will'], ['Sovereign', `${S.name} ${S.by}`]],
  });
  S.events.push(id); realm.dominion.event = id;
  sim.remember(realm, 'demon', id);
  know(sim, S, cap?.x ?? S.x, cap?.y ?? S.y);
  tally(sim, how === 'exposure' ? 'corrupted' : 'conquered'); if (willing) tally(sim, 'willing');
  return id;
}

// ---- war on the world ------------------------------------------------------------------------------
// The sovereign's war: its host is made of monsters called from the dens and lairs near its seat and its dominions.
// A war against one realm runs for years, a battle at a time, until the realm falls under the sovereign or the host is spent.
// What the sovereign can call on: the dens and great beasts within reach of its seat and its dominions.
// A den is worth its creatures times their fighting weight; a great beast is worth half its might.
const REACH = 650, MUSTER = 0.9;
function monstersIn(sim, pts) {
  const near = (o) => pts.some((p) => Math.hypot(o.x - p.x, o.y - p.y) < REACH);
  const dens = sim.dens.filter((d) => d.alive && d.pop > d.cap * 0.15 && near(d));
  const beasts = sim.beasts.filter((b) => b.alive && !b.rampage && near(b));
  const capacity = dens.reduce((t, d) => t + d.pop * d.species.pow * MUSTER, 0) + beasts.reduce((t, b) => t + b.power * 0.5, 0);
  return { dens, beasts, capacity };
}
// every year the host fills toward what is in reach; the creatures it takes leave their dens
function muster(sim, S) {
  const m = monstersIn(sim, presence(sim, S));
  S.reach = m.capacity;
  const want = Math.min(S.power * 1.3, m.capacity);
  const need = (want - S.host) * 0.25;
  if (need > 0) {
    const pool = m.dens.reduce((t, d) => t + Math.max(0, d.pop - d.cap * 0.15) * d.species.pow * MUSTER, 0);
    const take = Math.min(need, pool);
    if (take > 0) for (const d of m.dens) { const free = Math.max(0, d.pop - d.cap * 0.15); d.pop -= free * (take / pool); }
    // great beasts in reach join without dying: they lend a fraction of their might
    const lent = Math.min(need - take, m.beasts.reduce((t, b) => t + b.power * 0.5, 0) * 0.14);
    S.host += take + lent;
    S.mustered = (S.mustered || 0) + take;
  }
  return m;
}
function hordeOf(sim, S, pts) {
  const m = monstersIn(sim, pts);
  const dens = m.dens.sort((a, b) => b.pop * b.species.pow - a.pop * a.species.pow).slice(0, 6);
  const beasts = m.beasts.slice(0, 2);
  const kinds = [...new Set(dens.map((d) => d.species.name.toLowerCase()))].slice(0, 3);
  const words = [...kinds, ...beasts.map((b) => b.name)];
  const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] || 'nameless horrors';
  return { dens, beasts, list };
}
function breakRealm(sim, D, S, r, ruler, ratio, submit) {
  const rng = sim.demonRng;
  const e = ruler ? evilOf(ruler) : { bad: 0, good: 0, factor: 1 };
  for (const s of sim.placesOf(r)) { const dead = Math.round(s.pop * (submit ? 0.02 : 0.1)); s.pop -= dead; S.killed += dead; }
  S.power += 1500 - (submit ? 700 : 0); S.fame += 4;
  if (ruler && (submit || (e.bad >= 1 && rng.chance(0.4)))) { corrupt(sim, D, S, r, ruler, { willing: submit, how: submit ? 'submit' : 'conquest' }); return; }
  // a general is set over the realm
  if (ruler?.alive) kill(sim, ruler, `slain when the host of ${S.name} took ${r.name}`);
  const g = newCharacter(sim, r.race, { realm: r.id, role: 'general' });
  g.martial = clamp(g.martial + 0.2, 0, 1); g.cruelty = clamp(g.cruelty + 0.25, 0, 1);
  crown(sim, r, g);
  corrupt(sim, D, S, r, g, { willing: false, how: 'conquest' });
}
function endCampaign(sim, S, how, text) {
  const W = S.war; if (!W) return;
  const r = sim.realms[W.realm];
  const id = sim.log({
    cat: 'demon', sub: how === 'won' ? 'war-won' : 'repelled', title: how === 'won' ? `The war on ${r.name} is won` : `${r.name} outlasts the host of ${S.name}`, importance: 3,
    text, x: W.x, y: W.y, realms: [r.id], causes: [W.event],
    fields: [['Realm', r.name], ['Battles', `${W.won} won, ${W.lost} lost, ${W.drawn} drawn`], ['Years of war', String(sim.year - W.start + 1)], ['Killed', fmt(W.killed)]],
  });
  S.events.push(id); sim.remember(r, 'demon', id);
  S.war = null;
}
function campaign(sim, D, S) {
  const rng = sim.demonRng;
  const pts = presence(sim, S);
  if (!S.war) {
    const cands = [];
    for (const r of sim.aliveRealms()) {
      if (r.dominion || r.race === 'undead' || r.race === 'merfolk') continue;
      const n = nearestTo(sim, r, pts);
      if (n.s && n.d <= 700) cands.push({ r, ...n });
    }
    if (!cands.length) return;
    const T = rng.weighted(cands, (c) => 1 / (c.d + 80));
    const r = T.r, ruler = sim.ruler(r), horde = hordeOf(sim, S, pts);
    const e = ruler ? evilOf(ruler) : { bad: 0, good: 0, factor: 1 };
    const def0 = Math.max(120, soldiersOf(sim, r)) * (1 + 0.12 * (T.s.walls || 0));
    know(sim, S, T.s.x, T.s.y);
    S.assaults++; tally(sim, 'assaults');
    if (ruler && e.factor >= 1.3 && S.host / def0 >= 1.0) { breakRealm(sim, D, S, r, ruler, 1, true); return; }
    const id = sim.log({
      cat: 'demon', sub: 'war', title: `${S.name} marches on ${r.name}`, importance: 4, x: T.s.x, y: T.s.y, realms: [r.id], settlements: [T.s.id], causes: [S.events[S.events.length - 1]],
      text: `${r.name} would not bend the knee, so the ${S.title.toLowerCase()} sent its host against it: ${horde.list} came down out of the dark as one army. The war will not end until ${r.name} is taken or the host is spent.`,
      fields: [['Realm', r.name], ['Host', horde.list], ['Host against defenders', `${fmt(S.host)} to ${fmt(def0)}`]],
    });
    S.events.push(id); sim.remember(r, 'demon', id);
    S.war = { realm: r.id, start: sim.year, event: id, x: T.s.x, y: T.s.y, won: 0, lost: 0, drawn: 0, killed: 0, held: [], battles: 0 };
    return;
  }
  const W = S.war, r = sim.realms[W.realm];
  if (!r?.alive || r.dominion) { S.war = null; return; }
  const places = sim.placesOf(r);
  if (!places.length) { breakRealm(sim, D, S, r, sim.ruler(r), 2, false); endCampaign(sim, S, 'won', `Nothing was left of ${r.name} to defend.`); return; }
  const horde = hordeOf(sim, S, pts);
  const open = places.filter((s) => !W.held.includes(s.id));
  const from = nearestTo(sim, r, pts).s;
  const T = (open.length ? open : places).sort((a, b) => dist(a, from) - dist(b, from))[0];
  const ruler = sim.ruler(r);
  const aware = r.demonKnown && sim.year - r.demonKnown < 40 ? 1.25 : 1;
  const def = Math.max(120, soldiersOf(sim, r)) * aware * (1 + 0.12 * (T.walls || 0));
  const atk = S.host * rng.range(0.75, 1.3);
  const ratio = atk / def;
  W.battles++; W.x = T.x; W.y = T.y;
  know(sim, S, T.x, T.y);
  const head = { cat: 'demon', x: T.x, y: T.y, realms: [r.id], settlements: [T.id], causes: [W.event], importance: 3 };
  const fields = [['Place', T.name], ['Host', horde.list], ['Host against defenders', `${fmt(atk)} to ${fmt(def)}`]];
  if (ratio >= 1.0) {
    const dead = Math.round(T.pop * clamp(0.15 + 0.2 * ratio, 0.2, 0.7));
    T.pop -= dead; T.unrest = Math.min(100, T.unrest + 30); T.damage = Math.min(0.5, (T.damage || 0) + 0.3);
    const lost = Math.round(def * 0.6);
    bleed(sim, r, lost); S.host = Math.max(S.power * 0.12, S.host - def * 0.3);
    W.won++; W.killed += dead + lost; S.killed += dead + lost; S.struck++; S.fame += 1.2; W.held.push(T.id);
    const heldAll = W.held.length >= Math.max(1, Math.ceil(places.length * 0.5)) || T.capital;
    const id = sim.log({ ...head, sub: 'battle', title: `${horde.list.split(',')[0].replace(/^./, (c) => c.toUpperCase())} take ${T.name} from ${r.name}`,
      text: `${S.name}'s monsters fell on ${T.name}, and the soldiers of ${r.name} broke. ${fmt(dead)} townsfolk and ${fmt(lost)} soldiers died. ${heldAll ? `With ${T.capital ? 'its capital' : 'half its lands'} gone, the realm cannot stand.` : 'The horde moves on to the next place.'}`,
      fields: [...fields, ['Killed', `${fmt(dead + lost)}`]] });
    S.events.push(id); sim.remember(r, 'demon', id); tally(sim, 'strikes');
    if (heldAll) { breakRealm(sim, D, S, r, ruler, ratio, false); endCampaign(sim, S, 'won', `${r.name} fell to the host of ${S.name} after ${W.battles} battle${W.battles === 1 ? '' : 's'} in ${sim.year - W.start + 1} year${sim.year === W.start ? '' : 's'}. Its lands now answer to the ${S.title.toLowerCase()}.`); }
    return;
  }
  if (ratio >= 0.6) {
    const dead = Math.round(T.pop * clamp(rng.range(0.1, 0.25) * ratio, 0.05, 0.4));
    T.pop -= dead; T.unrest = Math.min(100, T.unrest + 15); T.damage = Math.min(0.45, (T.damage || 0) + 0.2);
    const lost = Math.round(def * 0.3);
    bleed(sim, r, lost); S.host = Math.max(S.power * 0.1, S.host - def * 0.4);
    W.drawn++; W.killed += dead + lost; S.killed += dead + lost; S.fame += 0.4; r.stability = Math.max(5, r.stability - 5);
    const id = sim.log({ ...head, sub: 'battle', title: `Battle of ${T.name}: ${r.name} holds, barely`,
      text: `The monsters of ${S.name} were thrown back from ${T.name} at great cost to both sides. The defenders still hold the walls, but the host is still in the field.`,
      fields: [...fields, ['Killed', `${fmt(dead + lost)}`]] });
    S.events.push(id); sim.remember(r, 'demon', id);
  } else {
    S.host = Math.max(S.power * 0.1, S.host - def * 0.5);
    r.stability = Math.min(100, r.stability + 2); r.legitimacy = Math.min(100, (r.legitimacy || 50) + 2);
    W.lost++;
    const id = sim.log({ ...head, sub: 'battle', title: `${r.name} beats back the host of ${S.name} at ${T.name}`,
      text: `The soldiers of ${r.name} held the line at ${T.name} and sent the horde back with great losses. The word travels far.`, fields });
    S.events.push(id); sim.remember(r, 'demon', id); tally(sim, 'repelled');
  }
  if (S.host < S.power * 0.3 || W.battles >= 14) endCampaign(sim, S, 'lost', `The host of ${S.name} was spent and withdrew into the dark after ${W.battles} battles. ${r.name} still stands.`);
}

// the sovereign sends monsters on rampages, whatever realm lies near them
function commandMonsters(sim, D, S) {
  const rng = sim.demonRng;
  if (!rng.chance(0.3) || S.host < S.power * 0.25) return;
  const near = sim.beasts.filter((b) => b.alive && !b.rampage && dist(b, S) < 600 || b.alive && !b.rampage && S.dominions.some((id) => { const c = sim.capital(sim.realms[id]); return c && dist(b, c) < 300; }));
  if (!near.length) return;
  const b = rng.pick(near);
  if (startRampage(sim, b, { kind: 'demon', text: `${b.name} answered the call of ${S.name} and fell on the lands around its lair, nearest first.` })) {
    b.rampage.queue = b.rampage.queue.filter((id) => !sim.realms[sim.settlements[id].realm]?.dominion);
    S.fame += 0.5; tally(sim, 'sent');
  }
}

function sovereignYear(sim, D, S) {
  const rng = sim.demonRng;
  S.power = clamp(S.power * 1.004 + 15, 3000, 45000);
  muster(sim, S);
  S.host += 25; // what is born of the dark itself
  S.fame += 0.02;
  exposure(sim, D, S);
  if (S.war ? S.host > S.power * 0.15 : S.host > S.power * 0.35 && rng.chance(0.55)) campaign(sim, D, S);
  commandMonsters(sim, D, S);
  // generals who rule no realm can be killed by anyone
  for (const gid of [...S.generals]) {
    const g = sim.chars[gid];
    if (!g?.alive) { S.generals = S.generals.filter((x) => x !== gid); continue; }
    if (g.role !== 'ruler' && rng.chance(0.012)) { kill(sim, g, 'run down by those it had wronged'); S.generals = S.generals.filter((x) => x !== gid); tally(sim, 'generalsKilled'); }
  }
}

// ---- dominions: slaves and food ----------------------------------------------------------------------
function dominions(sim, D, S) {
  const rng = sim.demonRng;
  for (const id of S ? [...S.dominions] : []) {
    const realm = sim.realms[id], dom = realm.dominion;
    if (!realm.alive || !dom) { S.dominions = S.dominions.filter((x) => x !== id); continue; }
    const places = sim.placesOf(realm);
    if (!places.length) { S.dominions = S.dominions.filter((x) => x !== id); realm.dominion = null; if (realm.alive) fallRealm(sim, realm, `Its last places were devoured by the host of ${S.name}.`, dom.event); continue; }
    // the heir of a general is bound the same way
    const ruler = sim.ruler(realm);
    if (ruler && ruler.id !== dom.general) { setTrait(ruler, 'corrupted', true); ruler.demon = { year: sim.year, realm: realm.id, willing: dom.willing }; dom.general = ruler.id; S.generals.push(ruler.id); }
    const gen = sim.chars[dom.general];
    if (!gen?.alive) { liberate(sim, D, S, realm, 'its general is dead', 'general'); continue; }
    let eat = 0, slave = 0;
    for (const s of places) {
      const e = s.pop * 0.012, sl = s.pop * 0.008;
      s.pop -= e + sl; s.unrest = Math.min(100, s.unrest + 2); eat += e; slave += sl;
    }
    const died = dom.slaves * 0.06;
    dom.slaves += slave - died; dom.died += died; dom.eaten += eat; dom.drained += eat + slave;
    S.eaten += eat; S.enslaved += slave;
    tally(sim, 'eaten', eat); tally(sim, 'enslaved', slave); tally(sim, 'slaveDied', died);
    // the eaten fatten the dens nearest the realm, and its soldiers march with the host
    const cap0 = sim.capital(realm);
    if (cap0) for (const d of sim.dens.filter((o) => o.alive).sort((a, b) => dist(a, cap0) - dist(b, cap0)).slice(0, 3)) d.pop = Math.min(d.cap * 1.5, d.pop + eat * 0.004);
    S.host = Math.min(S.power * 1.3, S.host + 0.03 * soldiersOf(sim, realm));
    S.power += eat * 0.004;
    realm.stability = Math.max(8, realm.stability - 2);
    const pressure = 0.01 + (realm.stability < 25 ? 0.025 : 0) + (dom.willing ? -0.006 : 0.004);
    if (rng.chance(Math.max(0.002, pressure))) liberate(sim, D, S, realm, 'the people rose against the general', 'revolt');
  }
}

export function liberate(sim, D, S, realm, why, how) {
  const dom = realm.dominion;
  if (!dom) return;
  const ruler = sim.ruler(realm), c = sim.chars[dom.general];
  S.dominions = S.dominions.filter((x) => x !== realm.id);
  S.generals = S.generals.filter((x) => x !== dom.general);
  returnSlaves(sim, realm);
  realm.dominion = null;
  if (c?.traits && how !== 'deep' && how !== 'medium') { setTrait(c, 'corrupted', false); if (c.alive) c.demon = null; }
  realm.stigma = { year: sim.year, heavy: !!dom.willing, value: dom.willing ? 1.2 : 0.8, by: S.id };
  const cap = sim.capital(realm);
  const id = sim.log({
    cat: 'demon', sub: 'freed', title: `${realm.name} is free of the ${S.title.toLowerCase()}`, x: cap?.x, y: cap?.y, realms: [realm.id], importance: 4, causes: [dom.event],
    text: `${realm.name} threw off the rule of ${S.name} because ${why}. ${fmt(dom.returned)} of those carried off came home. ${dom.willing ? 'The realm had joined of its own will, and its neighbours will not forget it soon.' : 'The realm was taken against its will, but the stain still clings to its name.'}`,
    fields: [['Realm', realm.name], ['Under the sovereign', `${sim.year - dom.year} years`], ['Eaten by the host', fmt(dom.eaten)], ['Enslaved and returned', fmt(dom.returned)], ['Stigma', dom.willing ? 'Heavy (joined willingly)' : 'Light (taken by force)']],
  });
  S.events.push(id); realm.stigma.event = id;
  blame(sim, D, S, realm, dom.willing);
  tally(sim, 'freed');
}

function returnSlaves(sim, realm) {
  const dom = realm.dominion, places = sim.placesOf(realm);
  const back = places.length ? Math.round(dom.slaves * 0.8) : 0;
  if (back > 0) for (const s of places) s.pop += back / places.length;
  dom.returned = back; dom.died += dom.slaves - back; dom.slaves = 0; // a fifth do not live to see the road home
  tally(sim, 'returned', back);
}

// realms that suffered keep a grievance against those who served
function blame(sim, D, S, realm, willing) {
  for (const o of sim.aliveRealms()) {
    if (o === realm || o.dominion || o.race === 'undead') continue;
    const m = o.memory?.demon;
    if (!m || sim.year - m.year > 80) continue;
    grievance(sim, o, realm, willing ? 24 : 6, 'demon');
  }
}

// ---- heroes ----------------------------------------------------------------------------------------
function chooseGod(sim, realm, rng) {
  const gods = sim.gods.filter((g) => ['sun', 'war', 'hunt', 'storm', 'moon', 'forge', 'harvest', 'nature'].includes(g.domain));
  return rng.pick(gods.length ? gods : sim.gods);
}

function spawnHero(sim, D, S) {
  const rng = sim.demonRng;
  const pts = presence(sim, S);
  const pool = sim.aliveRealms().filter((r) => !r.dominion && r.race !== 'undead' && r.race !== 'merfolk' && sim.placesOf(r).length);
  if (!pool.length) return;
  const realm = rng.weighted(pool, (r) => 1 / (nearestTo(sim, r, pts).d + 150) + 0.0004);
  const places = sim.placesOf(realm), home = rng.pick(places);
  const def = RACES[realm.race];
  const c = newCharacter(sim, realm.race, { age: def.adult + rng.int(0, 3), realm: realm.id, role: 'hero' });
  c.martial = clamp(0.85 + rng.range(0, 0.15), 0, 1); c.piety = clamp(c.piety + 0.2, 0, 1); c.cruelty = clamp(c.cruelty - 0.2, 0, 1);
  c.epithet = { text: rng.pick(HERO_BYNAMES), rank: 4, year: sim.year, why: 'the gods’ choice against the dark' };
  const god = chooseGod(sim, realm, rng);
  const h = {
    id: D.heroes.length, ch: c.id, realm: realm.id, home: home.id, race: realm.race, god: god.id, called: sim.year, might: 180 + rng.int(0, 60), support: 0, allies: [],
    status: 'rising', feats: [], events: [], end: null, endYear: null, epic: null, renown: 0, sovereign: S.id, doubts: 0,
  };
  c.hero = h.id;
  D.heroes.push(h);
  const id = sim.log({
    cat: 'demon', sub: 'hero-called', title: `${fullName(c)} is marked by ${god.name}`, x: home.x, y: home.y, settlements: [home.id], realms: [realm.id], importance: 4, causes: [S.events[S.events.length - 1]],
    text: `As the fame of ${S.name} spread, ${god.name} ${god.title} set a sign on ${fullName(c)} of ${home.name} in ${realm.name}. A blessed child of the gods now walks out to answer the ${S.title.toLowerCase()}. Only such a hero can kill it.`,
    fields: [['Hero', fullName(c)], ['Home', `${home.name}, ${realm.name}`], ['Blessed by', `${god.name} ${god.title}`], ['Against', `${S.name} ${S.by}`]],
  });
  h.events.push(id); S.lastHero = sim.year; tally(sim, 'heroes');
}

const FEAT_SAVE = [
  (n, s) => `drove a band of raiders from ${s.name} with a borrowed spear`, (n, s) => `carried the sick of ${s.name} through the winter snows`,
  (n, s) => `stood alone at the gate of ${s.name} until help came`, (n, s) => `led the people of ${s.name} out of a burning house of stone`,
];

function heroYear(sim, D, S, h) {
  const rng = sim.demonRng, c = sim.chars[h.ch], realm = sim.realms[h.realm];
  if (!c.alive || sim.age(c) >= c.deathAge) { if (c.alive) kill(sim, c, 'old age'); endHero(sim, D, S, h, 'faded'); return; }
  if (!S) { endHero(sim, D, S, h, 'peace'); return; }
  const target = S.power * 1.04;
  h.might += (target - h.might) * 0.2 + 25;
  h.renown += 0.4;
  const ratio = h.might / S.power;
  // the rare fall
  if (rng.chance(0.0035 + (realm.dominion ? 0.004 : 0))) { fallHero(sim, D, S, h); return; }
  const near = sim.placesOf(realm);
  if (ratio < 0.35 && rng.chance(0.45) && near.length) {
    const s = rng.pick(near), line = rng.pick(FEAT_SAVE)(fullName(c), s);
    feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} ${line}.`, s, `${fullName(c)} saves ${s.name}`, `${fullName(c)} ${line}. The tale reaches the next valley by evening.`);
    s.unrest = Math.max(0, s.unrest - 15); realm.stability = Math.min(100, realm.stability + 1); h.renown += 1.5; tally(sim, 'deeds');
  } else if (ratio >= 0.25 && rng.chance(0.28)) {
    const gens = S.dominions.map((id) => sim.realms[id]).filter((r) => r?.alive && r.dominion && dist(sim.capital(r) || S, sim.capital(realm) || S) < 900);
    if (gens.length) {
      const dr = rng.pick(gens), g = sim.chars[dr.dominion.general];
      const gm = S.power * (0.1 + 0.25 * (g?.martial || 0.5));
      if (g?.alive && h.might * (1 + h.support * 0.5) >= gm) {
        kill(sim, g, `slain by ${fullName(c)}`);
        S.host = Math.max(S.power * 0.1, S.host - S.power * 0.05);
        feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} slew ${fullName(g)}, general of ${dr.name}, and freed the realm.`, sim.capital(dr), `${fullName(c)} slays ${fullName(g)}`, `${fullName(c)} entered ${dr.name} and cut down its general ${fullName(g)}. The people there rose behind the blade.`);
        h.renown += 5; tally(sim, 'generalsSlain');
        liberate(sim, D, S, dr, `${fullName(c)} slew its general`, 'general');
      } else if (g?.alive && rng.chance(0.35)) {
        feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} met ${fullName(g)} in ${dr.name} and was driven back.`, sim.capital(dr), `${fullName(c)} is driven back from ${dr.name}`, `${fullName(c)} faced ${fullName(g)} in ${dr.name} and was not yet strong enough. The hero escaped with the sign of the gods still unbroken.`);
        h.might *= 0.97;
      }
    } else if (rng.chance(0.5)) {
      S.host = Math.max(S.power * 0.1, S.host - S.power * 0.03);
      const s = near.length ? rng.pick(near) : null;
      feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} broke a column of the sovereign's monsters near ${s?.name || realm.name}.`, s, `${fullName(c)} breaks a column of monsters`, `${fullName(c)} caught a column of the sovereign's monsters in a narrow pass and broke it.`);
      h.renown += 2; tally(sim, 'deeds');
    }
  }
  if (ratio >= 0.35 && ratio < 0.85 && h.allies.length < 6 && rng.chance(0.2)) {
    const asked = sim.aliveRealms().filter((r) => !r.dominion && r.id !== realm.id && !h.allies.includes(r.id) && r.demonKnown && r.race !== 'undead' && r.stability > 25 && sim.capital(r) && dist(sim.capital(r), S) < 1100);
    if (asked.length) {
      const a = rng.pick(asked); h.allies.push(a.id); h.support = Math.min(0.5, h.support + 0.08);
      feat(sim, h, c, `In year ${sim.year}, ${a.name} sent soldiers and gold to ${fullName(c)}.`, sim.capital(a), `${a.name} backs ${fullName(c)}`, `${a.name} heard the tale of ${fullName(c)} and opened its purse and its ranks to the hero's cause.`);
      tally(sim, 'allies');
    }
  }
  const journey = sim.year - h.called;
  if (ratio >= 0.85 || journey >= 28 || (ratio >= 0.6 && rng.chance(0.04))) challenge(sim, D, S, h, c);
}

function feat(sim, h, c, line, at, title, text) {
  const id = sim.log({ cat: 'demon', sub: 'hero-deed', title, text, settlements: at?.id != null ? [at.id] : [], realms: at?.realm != null ? [at.realm] : [], x: at?.x, y: at?.y, importance: 3, causes: [h.events[0]] });
  h.events.push(id); h.feats.push({ year: sim.year, text: line, event: id });
}

function fallHero(sim, D, S, h) {
  const c = sim.chars[h.ch];
  h.status = 'fallen'; h.endYear = sim.year; h.end = 'corruption';
  c.hero = h.id; c.demon = { year: sim.year, free: true, fallen: true }; S.generals.push(c.id); S.power += 500; S.fame += 4;
  D.heroAfter = sim.year + sim.demonRng.int(2, 5);
  tally(sim, 'fallenHeroes');
  h.epic = epicText(sim, D, S, h, 'fallen');
  const id = sim.log({ cat: 'demon', sub: 'hero-fall', title: `${fullName(c)} falls to the dark`, importance: 5, causes: [h.events[0]], realms: [h.realm],
    text: `${fullName(c)}, whom ${sim.gods[h.god].name} had marked, listened too long to the whispers of ${S.name}. The blessing left them. They ride now at the head of the host, and the gods will choose another.`,
    fields: [['Hero', fullName(c)], ['Years as a hero', String(sim.year - h.called)], ['Blessing', 'Lost']] });
  h.events.push(id);
  epicEvent(sim, h, c);
}

function challenge(sim, D, S, h, c) {
  const rng = sim.demonRng;
  const blessed = 1.12;
  const M = h.might * (1 + h.support * 0.5) * blessed;
  const x = M / S.power;
  const win = rng.chance(clamp(0.5 + (x - 1) * 1.3, 0.05, 0.95));
  const where = sim.placeName(S.cell);
  if (win) {
    const lives = rng.chance(0.55);
    h.events.push(sim.log({ cat: 'demon', sub: 'duel', title: `${fullName(c)} meets ${S.name} in ${where}`, x: S.x, y: S.y, importance: 5, causes: [h.events[0]],
      text: `After ${sim.year - h.called} years of road and battle, ${fullName(c)} came to ${where} with ${h.allies.length} realm${h.allies.length === 1 ? '' : 's'} behind and the blessing of ${sim.gods[h.god].name}. The sword of the hero found the heart of the ${S.title.toLowerCase()}.`,
      fields: [['Hero', fullName(c)], ['Sovereign', `${S.name} ${S.by}`], ['Outcome', 'The sovereign is slain']] }));
    h.status = 'victor'; h.end = lives ? 'victory' : 'victory-death'; h.endYear = sim.year;
    if (!lives) kill(sim, c, `wounds taken in the last duel with ${S.name}`);
    sovereignFalls(sim, D, S, h);
    h.epic = epicText(sim, D, S, h, lives ? 'victory' : 'victory-death');
    epicEvent(sim, h, c);
  } else {
    const dies = rng.chance(0.8);
    h.events.push(sim.log({ cat: 'demon', sub: 'duel', title: `${fullName(c)} is beaten by ${S.name}`, x: S.x, y: S.y, importance: 5, causes: [h.events[0]],
      text: `${fullName(c)} came to ${where} and did not return. ${S.name} ${S.by} stood over the hero ${dies ? 'and the blessing went out with the breath' : 'and let the broken hero crawl away, a warning to others'}.`,
      fields: [['Hero', fullName(c)], ['Sovereign', `${S.name} ${S.by}`], ['Outcome', dies ? 'The hero is slain' : 'The hero is broken']] }));
    S.fame += 6; S.power += 400;
    h.status = dies ? 'slain' : 'broken'; h.end = dies ? 'defeat' : 'broken'; h.endYear = sim.year;
    if (dies) kill(sim, c, `slain in a duel with ${S.name}`);
    D.heroAfter = sim.year + rng.int(2, 6);
    h.epic = epicText(sim, D, S, h, dies ? 'defeat' : 'broken');
    epicEvent(sim, h, c);
    tally(sim, 'heroesLost');
  }
}

function endHero(sim, D, S, h, how) {
  if (h.status !== 'rising') return;
  const c = sim.chars[h.ch];
  h.status = how === 'peace' ? 'faded' : 'faded'; h.end = how; h.endYear = sim.year;
  D.heroAfter = sim.year + sim.demonRng.int(2, 6);
  h.epic = epicText(sim, D, S, h, how);
  epicEvent(sim, h, c);
}

function epicText(sim, D, S, h, how) {
  const c = sim.chars[h.ch], home = sim.settlements[h.home], god = sim.gods[h.god];
  const sov = D.reigns.find((r) => r.id === h.sovereign) || S || { name: 'the sovereign', title: 'demon' };
  const nm = fullName(c);
  const open = `${nm}, born in ${home.name}, was marked by ${god.name} ${god.title} in year ${h.called}, when ${sov.name} ${sov.by || ''} began to be feared.`.replace('  ', ' ');
  const feats = h.feats.slice(0, 5).map((f) => f.text);
  const mid = feats.length ? feats.join(' ') : 'Few of the early deeds were written down.';
  const end = {
    victory: `In year ${sim.year}, ${nm} cut down ${sov.name} and lived to see the dominions freed.`,
    'victory-death': `In year ${sim.year}, ${nm} cut down ${sov.name} and died of the wounds, and the tale of the last duel is told wherever the realms remember.`,
    defeat: `In year ${sim.year}, ${nm} faced ${sov.name} and was slain; the gods lit a new sign elsewhere.`,
    broken: `In year ${sim.year}, ${nm} was beaten by ${sov.name} and let go, to carry the warning home.`,
    fallen: `In year ${sim.year}, ${nm} listened too long to the dark and was lost to it; the blessing passed away.`,
    faded: `${nm} died with the sovereign still unbeaten, and the gods looked for another.`,
    peace: `The ${sov.title.toLowerCase()} fell by another hand, and ${nm} laid down the sword.`,
  }[how] || '';
  return `${open} ${mid} ${end}`;
}

function epicEvent(sim, h, c) {
  const id = sim.log({ cat: 'demon', sub: 'epic', title: `The Song of ${fullName(c)}`, text: h.epic, importance: 4, causes: [h.events[0]], realms: [h.realm],
    fields: [['Hero', fullName(c)], ['Called', `Year ${h.called}`], ['Ended', `Year ${h.endYear}`], ['Outcome', { victory: 'Victory', 'victory-death': 'Victory, at the cost of life', defeat: 'Slain by the sovereign', broken: 'Broken by the sovereign', corruption: 'Fell to corruption', fallen: 'Fell to corruption', faded: 'Died unfulfilled', peace: 'The sovereign fell to another' }[h.end] || h.end], ['Deeds', String(h.feats.length)]] });
  h.events.push(id); h.epicEvent = id;
}

function heroes(sim, D, S) {
  for (const h of D.heroes) if (h.status === 'rising') heroYear(sim, D, S, h);
  if (S && S.alive && S.fame >= 14 && sim.year >= D.heroAfter && !D.heroes.some((h) => h.status === 'rising') ) spawnHero(sim, D, S);
}

// ---- the sovereign falls -----------------------------------------------------------------------------
function sovereignFalls(sim, D, S, hero) {
  const c = sim.chars[hero.ch];
  S.alive = false; S.died = sim.year; S.slayer = hero.id;
  D.reigns.push({ id: S.id, name: S.name, by: S.by, title: S.title, born: S.born, died: sim.year, slayer: hero.id, taken: S.taken, eaten: Math.round(S.eaten), enslaved: Math.round(S.enslaved), killed: Math.round(S.killed), fame: Math.round(S.fame), power: Math.round(S.power), seat: sim.placeName(S.cell), x: S.x, y: S.y, events: S.events, female: S.female, dominions: S.dominions.length, assaults: S.assaults });
  D.nextBirth = sim.year + REBIRTH; D.sovereign = null; D.heroAfter = 0;
  const id = sim.log({ cat: 'demon', sub: 'fall', title: `${S.title} ${S.name} is slain`, x: S.x, y: S.y, importance: 5, causes: [S.events[S.events.length - 1]],
    text: `${S.name} ${S.by}, ${S.title.toLowerCase()} for ${sim.year - S.born} years, is dead at the hand of ${fullName(c)}. The host scatters, the generals lose what the dark gave them, and ${S.dominions.length} realm${S.dominions.length === 1 ? '' : 's'} wake from its rule. Another will be born in ${REBIRTH} years.`,
    fields: [['Sovereign', `${S.name} ${S.by}`], ['Reign', `${sim.year - S.born} years`], ['Slain by', fullName(c)], ['Dominions at the end', String(S.dominions.length)], ['People eaten by the host', fmt(S.eaten)], ['People carried into bondage', fmt(S.enslaved)]] });
  S.events.push(id); S.fallEvent = id;
  tally(sim, 'sovereignsSlain');
  aftermath(sim, D, S);
}

// depth of the corruption decides what becomes of those who served
export function depthOf(sim, c, dom) {
  const e = evilOf(c);
  const score = (sim.year - (dom.year || sim.year)) / 40 + 0.35 * e.bad - 0.3 * e.good + (dom.willing ? 0.4 : 0);
  return { score, depth: score < 0.9 ? 'shallow' : score < 1.8 ? 'medium' : 'deep' };
}

function aftermath(sim, D, S) {
  const rng = sim.demonRng;
  for (const id of [...S.dominions]) {
    const realm = sim.realms[id], dom = realm.dominion;
    if (!realm.alive || !dom) continue;
    const c = sim.chars[dom.general];
    const { depth, score } = depthOf(sim, c || {}, dom);
    const cap = sim.capital(realm);
    const head = { cat: 'demon', x: cap?.x, y: cap?.y, realms: [realm.id], importance: 4, causes: [S.fallEvent] };
    if (depth === 'deep' && c?.alive) {
      liberate(sim, D, S, realm, 'its master is dead, but its ruler will not let the old oath go', 'deep');
      realm.renegade = { year: sim.year, ruler: c.id };
      c.demon = { ...(c.demon || {}), renegade: true };
      realm.stigma.value = Math.max(realm.stigma.value, 1.3); realm.stigma.heavy = true;
      sim.log({ ...head, sub: 'renegade', title: `${fullName(c)} keeps faith with the dead sovereign`, text: `${fullName(c)} of ${realm.name} did not wake. The ruler keeps the old oath and the realm stays under a dark hand, now with no master to restrain it. The neighbours arm themselves.`, fields: [['Ruler', fullName(c)], ['Depth of corruption', 'Deep']] });
      tally(sim, 'deep');
    } else if (depth === 'medium' && c?.alive) {
      liberate(sim, D, S, realm, 'the dark withdrew from it', 'medium');
      realm.fading = { until: sim.year + 10, ruler: c.id };
      sim.log({ ...head, sub: 'fading', title: `The hold fades slowly in ${realm.name}`, text: `${fullName(c)} of ${realm.name} stirred as if from a long fever. The hold of ${S.name} thins year by year, but the court still whispers, and few trust the ruler.`, fields: [['Ruler', fullName(c)], ['Depth of corruption', 'Medium'], ['The hold ends', `Year ${sim.year + 10}`]] });
      tally(sim, 'medium');
    } else {
      liberate(sim, D, S, realm, 'its master is dead and the hold broke at once', 'shallow');
      if (c?.alive) {
        c.demon = null;
        if ((c.epithet?.rank || 0) < 4) { if (c.epithet) (c.formerly ||= []).push(c.epithet.text); c.epithet = { text: 'the Tainted', rank: 4, year: sim.year, why: 'the years they served the demon' }; }
        realm.legitimacy = Math.max(5, (realm.legitimacy || 50) - 12);
      }
      tally(sim, 'shallow');
    }
    void score;
  }
  // generals who ruled no realm
  for (const gid of [...S.generals]) {
    const g = sim.chars[gid];
    if (!g?.demon || !g.alive || g.realm != null && sim.realms[g.realm]?.ruler === g.id) continue;
    const years = sim.year - g.demon.year, score = years / 35 + (g.cruelty - 0.5) - (g.demon.fallen ? 0.3 : 0);
    const depth = score < 0.6 ? 'shallow' : score < 1.2 ? 'medium' : 'deep';
    if (depth === 'deep') {
      D.cults.push({ ch: g.id, year: sim.year, sovereign: S.id, alive: true });
      sim.log({ cat: 'demon', sub: 'cult', title: `${fullName(g)} gathers a cult of the dead sovereign`, text: `${fullName(g)}, a general of ${S.name}, vanished into the wilds and now teaches that the ${S.title.toLowerCase()} will return. Anyone can kill a cult leader, but few know where to look.`, importance: 3, causes: [S.fallEvent] });
      tally(sim, 'cults');
    } else if (depth === 'medium') {
      g.demon = null; g.role = 'exile';
      if (rng.chance(0.4)) kill(sim, g, 'hunted down after the fall of the sovereign');
    } else g.demon = null;
  }
  S.generals = [];
}

function lateYear(sim, D) {
  const rng = sim.demonRng;
  // medium: the hold fades and may end in a coup
  for (const r of sim.aliveRealms()) {
    if (r.fading) {
      const c = sim.chars[r.fading.ruler];
      if (!c?.alive || r.ruler !== c.id) { r.fading = null; continue; }
      if (rng.chance(0.15)) {
        const id = sim.log({ cat: 'demon', sub: 'coup', title: `${fullName(c)} is cast down in ${r.name}`, realms: [r.id], importance: 3, text: `Those who remembered the years under ${'the dead sovereign'} cast ${fullName(c)} out of the palace of ${r.name} before the hold could end.` });
        setTrait(c, 'corrupted', false); kill(sim, c, 'cast down by those who remembered the demon');
        r.fading = null; succession(sim, r, c, id); tally(sim, 'coups');
      } else if (sim.year >= r.fading.until) {
        setTrait(c, 'corrupted', false); c.demon = null; r.fading = null;
        sim.log({ cat: 'demon', sub: 'woke', title: `The last hold breaks in ${fullName(c)}`, realms: [r.id], importance: 3, text: `At last the ruler of ${r.name} was free of the dark. The memory remains.` });
        tally(sim, 'woke');
      }
    }
    if (r.renegade) {
      const c = sim.chars[r.renegade.ruler];
      if (!c?.alive || r.ruler !== c.id) { r.renegade = null; }
    }
  }
  // cults: leaders can be hunted down by anyone
  for (const k of D.cults) {
    if (!k.alive) continue;
    const g = sim.chars[k.ch];
    if (!g.alive) { k.alive = false; continue; }
    if (rng.chance(0.03)) { kill(sim, g, 'run to ground by those they had hurt'); k.alive = false; tally(sim, 'cultsEnded'); }
  }
  // stigma: it fades slowly, and the neighbours remember
  for (const r of sim.aliveRealms()) {
    const st = r.stigma;
    if (!st) continue;
    st.value *= st.heavy ? 0.9955 : 0.989;
    if (st.value < 0.05) { r.stigma = null; continue; }
    const cap = sim.capital(r);
    if (!cap) continue;
    for (const o of sim.aliveRealms()) {
      if (o === r || o.race === 'undead') continue;
      const c2 = sim.capital(o);
      if (c2 && dist(c2, cap) < 420) addOpinion(sim, o, r, -0.35 * st.value);
    }
  }
}

// ---- the yearly pass ---------------------------------------------------------------------------------
export function year(sim) {
  const D = sim.demon || init(sim);
  let S = D.sovereign;
  if (!S && sim.year >= D.nextBirth) S = birth(sim, D);
  else if (S) sovereignYear(sim, D, S);
  dominions(sim, D, S);
  heroes(sim, D, D.sovereign);
  lateYear(sim, D);
}

export const demonOf = (sim) => sim.demon?.sovereign || null;
export const heroOf = (sim, c) => (c?.hero != null ? sim.demon?.heroes[c.hero] : null);
