// Technology, faith and magic: the three crafts of a realm (stage 9).
// Focus is where a realm's effort goes (three shares adding up to 1). Mastery is how far it has
// got in each (0 to 100): it grows with focus, decays when neglected, spreads and can be lost.
// The numbers are tuning choices, not historical figures.
import { holds } from './wonders.js';
import { clamp } from '../core/rng.js';
import { B, isForestBiome } from '../gen/constants.js';
import { RESOURCES } from '../gen/features.js';
import { RACES } from './defs.js';
import { makeReligion, schismName, domainOf } from './religion.js';
import { temperOf } from './rulers.js';
import { agesOf } from './demography.js';
import { startWar, activeWarsOf, atWar } from './war.js';
import { contacts, opinion } from './diplomacy.js';
import { refreshLand } from './settlements.js';
import { magesOf, wildSurge, weatherAt, banish } from './mages.js';
import { witchBent } from './ways.js';

export const TECH = 0, FAITH = 1, MAGIC = 2;
export const CORNERS = ['Technology', 'Faith', 'Magic'];
export const CORNER_COLORS = ['#d9822b', '#e8d24a', '#8b4fd6'];

// the soft bias of each people: a lean, never a lock
export const RACE_PULL = {
  human: [0.42, 0.4, 0.18], elf: [0.2, 0.3, 0.5], dwarf: [0.62, 0.27, 0.11], orc: [0.3, 0.55, 0.15], fae: [0.1, 0.22, 0.68],
  beastman: [0.2, 0.62, 0.18], birdman: [0.3, 0.45, 0.25], lizardfolk: [0.25, 0.55, 0.2], gnome: [0.66, 0.15, 0.19], merfolk: [0.22, 0.48, 0.3], undead: [0.1, 0.3, 0.6],
};

export const MIXES = {
  tech: { label: 'Builders', text: 'Effort goes mostly into tools, works and engines.' },
  faith: { label: 'The devout', text: 'Effort goes mostly into temples, clergy and the gods.' },
  magic: { label: 'Arcanists', text: 'Effort goes mostly into mages, lore and mana.' },
  techfaith: { label: 'Monastic engineers', text: 'Technology and faith together.' },
  techmagic: { label: 'Artificers', text: 'Technology and magic together.' },
  faithmagic: { label: 'Oracles and saints', text: 'Faith and magic together.' },
  balanced: { label: 'Balanced', text: 'Stable and rarely brilliant: no corner far ahead.' },
};
export function mixOf(focus) {
  const order = [0, 1, 2].sort((a, b) => focus[b] - focus[a]);
  const [a, b, c] = order.map((k) => focus[k]);
  if (a - c < 0.12) return MIXES.balanced;
  const key = ['tech', 'faith', 'magic'];
  if (a - b >= 0.14) return MIXES[key[order[0]]];
  return MIXES[[order[0], order[1]].sort().map((k) => key[k]).join('')];
}

const norm = (v) => { const t = v[0] + v[1] + v[2]; return v.map((x) => x / t); };
const gap = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const living = (r) => r && r.alive && r.race !== 'undead';

// mastery as a share, 0 to 1
export const level = (realm, k) => (realm?.mastery?.[k] || 0) / 100;
// the strength of a god's blessing on a realm that keeps that god: it grows with faith mastery
export const grace = (sim, realm, domain) => (domainOf(sim, realm) === domain ? 0.5 + level(realm, FAITH) : 0);

// what a new realm knows: a splinter takes its parent's learning with it
export function endow(sim, realm, parent = null) {
  const old = parent != null ? sim.realms[parent] : null;
  if (old?.mastery) { realm.focus = old.focus.slice(); realm.mastery = old.mastery.map((v) => v * 0.85); }
  else {
    realm.focus = norm(RACE_PULL[realm.race].slice());
    realm.mastery = realm.race === 'undead' ? [0, 0, 0] : realm.focus.map((f) => 8 + f * 30);
  }
  realm.trail = [];
  realm.wasFocus = realm.focus.slice();
}

export function initCrafts(sim) {
  sim.surges = [];
  sim.relics = []; // learning left behind in fallen seats, for a later stage to recover
  survey(sim);
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead') continue;
    r.focus = target(sim, r);
    r.mastery = r.focus.map((f) => Math.round(10 + f * 40));
    r.wasFocus = r.focus.slice();
    r.seat = r.capital;
    r.trail = [[sim.year, r.focus[0], r.focus[1]]];
  }
}

// ---- the land a realm holds -----------------------------------------------------
export const manaNodes = (sim) => (sim._nodes ||= sim.feat.resources.filter((r) => r.kind === 'mana'));
export const nearMana = (sim, x, y, km = 70) => manaNodes(sim).find((r) => r.amount > r.max * 0.15 && Math.hypot(r.x - x, r.y - y) <= km) || null;

function survey(sim) {
  const land = new Map();
  const of = (id) => { let v = land.get(id); if (!v) land.set(id, (v = { ore: 0, nodes: 0, towns: 0, places: [] })); return v; };
  for (const res of sim.feat.resources) {
    if (res.amount <= 0) continue;
    const o = sim.owner[res.cell];
    if (o < 0) continue;
    if (res.kind === 'mana') of(o).nodes += clamp(res.amount / res.max, 0, 1);
    else if (RESOURCES[res.kind].mineral) of(o).ore++;
  }
  for (const s of sim.settlements) {
    if (s.state !== 'alive') continue;
    const v = of(s.realm);
    v.places.push(s);
    if (s.tier >= 2) v.towns++;
  }
  sim.craftLand = land;
}
export const landOf = (sim, realm) => sim.craftLand?.get(realm.id) || { ore: 0, nodes: 0, towns: 0, places: [] };

const hardship = (sim, r) => !!(sim.recall(r, 'famine', 3) || sim.recall(r, 'plague', 3) || sim.recall(r, 'disaster', 2));

// where rulers, peoples, land and events are pulling a realm
export function target(sim, realm) {
  const v = RACE_PULL[realm.race].slice();
  const land = landOf(sim, realm);
  const t = temperOf(sim, realm);
  const rel = sim.religions[realm.religion];
  v[TECH] += 0.02 + Math.min(0.17, land.ore * 0.025) + Math.min(0.14, land.towns * 0.035) + Math.min(0.08, realm.trade.size * 0.018);
  v[FAITH] += rel.zeal * 0.04 + (hardship(sim, realm) ? 0.04 : 0);
  v[MAGIC] += Math.min(0.3, land.nodes * 0.12) + (magesOf(sim, realm).length ? 0.07 : 0);
  if (sim.recall(realm, 'defeat', 4)) v[TECH] += 0.07;
  const god = sim.gods[rel.god].domain;
  if (god === 'forge' || god === 'knowledge') v[TECH] += 0.08;
  else if (god === 'moon' || god === 'trickery') v[MAGIC] += 0.07;
  else if (god === 'sun' || god === 'death' || god === 'war' || god === 'harvest') v[FAITH] += 0.05;
  v[TECH] += t.pt; v[FAITH] += t.pf; v[MAGIC] += t.pm;
  return norm(norm(v.map((x) => Math.max(0.04, x))).map((x) => x ** 1.6)); // courts commit to what they favour
}

// how well a corner is fed this year
function feeding(sim, realm, k) {
  const land = landOf(sim, realm);
  if (k === TECH) return 0.55 + Math.min(0.35, land.ore * 0.05) + Math.min(0.3, land.towns * 0.06) + Math.min(0.2, realm.trade.size * 0.04);
  const rel = sim.religions[realm.religion];
  return 0.5 + rel.zeal * 0.3 + (hardship(sim, realm) ? 0.18 : 0) + Math.min(0.15, (realm.temples || 0) * 0.02);
}

// magic mastery rests on living mages and preserved lore
export function loreCap(sim, realm) {
  const mine = magesOf(sim, realm);
  const great = mine.filter((c) => c.mage.great).length, pupils = mine.length - great;
  const nodes = landOf(sim, realm).nodes;
  const books = holds(sim, realm, 'library') ? 15 : 0;
  if (great) return Math.min(98, 48 + great * 20 + pupils * 8 + nodes * 4 + books);
  return books + (pupils ? 36 + nodes * 4 : 14 + Math.min(12, nodes * 4));
}

function grow(sim, realm) {
  const f = realm.focus, m = realm.mastery;
  const broke = realm.broke ? 0.45 : 1; // nothing is learnt on an empty treasury
  for (let k = 0; k < 3; k++) {
    const decay = 0.007 * m[k] * (0.5 + Math.max(0, 0.34 - f[k]) * 2.5);
    if (k === MAGIC) {
      const cap = loreCap(sim, realm);
      if (m[k] < cap) m[k] += 3 * f[k] * (1 - m[k] / cap) * broke;
      else m[k] -= (m[k] - cap) * 0.02;
      m[k] -= decay * 0.5;
    } else m[k] += 1.4 * f[k] * feeding(sim, realm, k) * (1 - m[k] / 100) * broke - decay;
    if (k !== FAITH) {
      if (holds(sim, realm, 'library')) m[k] += 0.6 * (1 - m[k] / (k === MAGIC ? loreCap(sim, realm) + 4 : 100));
      if (k === TECH && holds(sim, realm, 'golem')) m[k] += 0.3 * (1 - m[k] / 100);
    }
    m[k] = clamp(m[k], 0, 100);
  }
}

// ideas travel: faith crosses the map quickly, technology follows the roads of trade, magic stays home
function spread(sim, realms) {
  const bestFaith = new Map();
  for (const r of realms) bestFaith.set(r.religion, Math.max(bestFaith.get(r.religion) || 0, r.mastery[FAITH]));
  const before = new Map(realms.map((r) => [r.id, r.mastery.slice()]));
  for (const r of realms) {
    const m = r.mastery, mine = before.get(r.id);
    let tech = 0, faith = Math.max(0, bestFaith.get(r.religion) - mine[FAITH]) * 0.02;
    for (const id of r.trade) { const o = before.get(id); if (o) tech = Math.max(tech, (o[TECH] - mine[TECH]) * 0.014); }
    for (const id of sim.adj.get(r.id)?.keys() || []) {
      const o = before.get(id);
      if (!o) continue;
      tech = Math.max(tech, (o[TECH] - mine[TECH]) * 0.004);
      faith = Math.max(faith, (o[FAITH] - mine[FAITH]) * 0.008);
    }
    m[TECH] = Math.min(100, m[TECH] + tech);
    m[FAITH] = Math.min(100, m[FAITH] + faith);
  }
}

// a captured town gives up its workshops and craftsmen
export function seize(sim, winner, loser) {
  if (!winner.mastery || !loser.mastery) return 0;
  const gain = Math.max(0, loser.mastery[TECH] - winner.mastery[TECH]) * 0.09;
  winner.mastery[TECH] += gain;
  return gain;
}

// the seat of a realm falls: libraries burn, temples are stripped and lore is scattered
function seatLost(sim, realm) {
  const old = sim.settlements[realm.seat];
  realm.seat = realm.capital;
  if (!old || (old.state === 'alive' && old.realm === realm.id)) return;
  const best = [0, 1, 2].sort((a, b) => realm.mastery[b] - realm.mastery[a])[0];
  const had = realm.mastery[best];
  realm.mastery = realm.mastery.map((v) => v * 0.7);
  if (had < 50) return;
  const id = sim.log({
    cat: 'craft', sub: 'darkage', title: `The learning of ${realm.name} is scattered`,
    text: `With the loss of ${old.name}, the ${['workshops and archives', 'temples and holy books', 'towers and sealed libraries'][best]} that made ${realm.name} great were lost. What was known there now lies with its stones.`,
    settlements: [old.id], realms: [realm.id], causes: [old.lastHarm?.event], importance: 3,
    fields: [['Greatest craft', `${CORNERS[best]}, ${Math.round(had)} of 100`], ['Now', `${Math.round(realm.mastery[best])} of 100`], ['Lost with', old.name]],
  });
  sim.relics.push({ year: sim.year, settlement: old.id, corner: best, level: Math.round(had), event: id });
}

// a sudden turn from one craft to another unsettles the towns
function swing(sim, realm) {
  if ((sim.year + realm.id) % 10) return;
  const moved = gap(realm.focus, realm.wasFocus) / 2;
  const from = realm.wasFocus;
  realm.wasFocus = realm.focus.slice();
  if (moved < 0.11) return;
  const to = [0, 1, 2].sort((a, b) => (realm.focus[b] - from[b]) - (realm.focus[a] - from[a]))[0];
  for (const s of landOf(sim, realm).places) s.unrest = Math.min(100, s.unrest + moved * 55);
  realm.stability -= moved * 18;
  if (sim.recall(realm, 'swing', 50)) return;
  const id = sim.log({
    cat: 'craft', sub: 'swing', title: `${realm.name} turns toward ${CORNERS[to].toLowerCase()}`,
    text: `Within a few years the court of ${realm.name} moved its favour and its money toward ${CORNERS[to].toLowerCase()}. Those who lost by it grumbled in every market.`,
    realms: [realm.id], importance: 1, fields: [['Technology', pct(from[0], realm.focus[0])], ['Faith', pct(from[1], realm.focus[1])], ['Magic', pct(from[2], realm.focus[2])], ['Effect', 'Unrest in the towns']],
  });
  sim.remember(realm, 'swing', id);
}
const pct = (a, b) => `${Math.round(a * 100)}% to ${Math.round(b * 100)}%`;

// ---- one crisis for each corner: the higher the mastery, the likelier ---------------
export const CRISIS_FROM = 48, CRISIS_REST = 70;
function crises(sim, realm) {
  for (let k = 0; k < 3; k++) {
    const over = realm.mastery[k] - (k === MAGIC ? CRISIS_FROM - 10 : CRISIS_FROM);
    if (over <= 0 || sim.recall(realm, `crisis${k}`, CRISIS_REST) || !sim.rng.chance(over * (k === MAGIC ? 0.0007 : 0.0004))) continue;
    const id = k === TECH ? exhaustion(sim, realm) : k === FAITH ? religiousCrisis(sim, realm) : wildSurge(sim, realm);
    if (id != null) sim.remember(realm, `crisis${k}`, id);
  }
}

// technology: the mines and forests run out
function exhaustion(sim, realm) {
  const places = landOf(sim, realm).places.filter((s) => s.type === 'town');
  if (!places.length) return null;
  const veins = sim.feat.resources.filter((r) => r.amount > 0 && RESOURCES[r.kind].mineral && sim.owner[r.cell] === realm.id);
  for (const r of veins) r.amount *= sim.rng.range(0.25, 0.6);
  let felled = 0;
  const struck = sim.rng.sample(places, Math.ceil(places.length * 0.6));
  for (const s of struck) {
    const trees = (s.forest || []).filter((i) => isForestBiome(sim.world.biome[i]) && sim.world.biome[i] !== B.ANCIENT && sim.world.biome[i] !== B.ENCHANTED);
    for (const i of sim.rng.sample(trees, Math.min(4, trees.length))) { sim.cleared[i] = 1; sim.world.biome[i] = sim.world.temp[i] > 0.7 ? B.SAVANNA : B.GRASS; felled++; }
    if (trees.length) refreshLand(sim, s);
    s.damage = Math.min(0.45, s.damage + 0.16); s.unrest = Math.min(100, s.unrest + 14);
  }
  if (felled) sim.version.terrain++;
  const had = realm.mastery[TECH];
  realm.mastery[TECH] *= 0.72;
  realm.stability -= 8;
  const at = struck[0];
  return sim.log({
    cat: 'craft', sub: 'exhaustion', title: `The furnaces of ${realm.name} go cold`,
    text: `Years of hungry forges caught up with ${realm.name}. Shafts ran thin, the near woods were gone and the soil tired. Workshops closed at ${at.name} and beyond.`,
    settlements: struck.slice(0, 5).map((s) => s.id), realms: [realm.id], importance: 3,
    fields: [['Crisis', 'Technology: mines and forests run out'], ['Technology', `${Math.round(had)} to ${Math.round(realm.mastery[TECH])}`], ['Deposits drained', String(veins.length)], ['Forest felled', `${felled * 100} km²`]],
  });
}

// faith: schism, purge or holy war
function religiousCrisis(sim, realm) {
  const { rng } = sim;
  const places = landOf(sim, realm).places;
  if (!places.length) return null;
  const rel = sim.religions[realm.religion], god = sim.gods[rel.god];
  const others = places.filter((s) => s.religion !== realm.religion);
  const foes = contacts(sim, realm).filter((o) => o.race !== 'undead' && o.religion !== realm.religion && o.alliance !== (realm.alliance ?? -1) && o.overlord !== realm.id && realm.overlord !== o.id && !atWar(sim, realm, o) && (realm.truce[o.id] || 0) <= sim.year && opinion(sim, realm, o) < 15);
  const kinds = [
    ['schism', places.length >= 4 && sim.religions.length < 40 ? 1 : 0],
    ['purge', others.length ? 0.5 + (1 - rel.tolerance) * 1.5 : 0],
    ['holy', foes.length && !activeWarsOf(sim, realm).length && RACES[realm.race].aggression > 0.2 ? rel.zeal * 1.4 : 0],
  ];
  const pick = rng.weighted(kinds, (k) => k[1]);
  if (!pick) return null;
  if (pick[0] === 'holy') {
    const foe = rng.weighted(foes, (o) => Math.max(1, 20 - opinion(sim, realm, o)));
    const war = startWar(sim, realm, foe, { type: 'holy', cause: 'faith', cb: `a holy war preached by the clergy of the ${rel.name}` });
    return war ? war.event : null;
  }
  if (pick[0] === 'schism') {
    const reformed = makeReligion(sim, god, { parent: rel.id, zeal: clamp(rel.zeal + 0.15, 0, 1), tolerance: clamp(rel.tolerance - 0.15, 0, 1), name: schismName(sim, rel.name) });
    const converts = rng.sample(places.filter((s) => !s.capital), Math.ceil(places.length * 0.4));
    for (const s of converts) { s.religion = reformed.id; s.unrest = Math.min(100, s.unrest + 30); }
    realm.stability -= 12; realm.mastery[FAITH] *= 0.75;
    return sim.log({
      cat: 'religion', sub: 'schism', title: `The clergy splits: the ${reformed.name}`,
      text: `The temples of ${realm.name} had grown rich and certain, and certainty broke them. A party of preachers declared the ${reformed.name} and took whole towns with them.`,
      settlements: converts.map((s) => s.id), realms: [realm.id], importance: 3,
      fields: [['Crisis', 'Faith: schism'], ['Parent faith', rel.name], ['New faith', reformed.name], ['Settlements converted', String(converts.length)]],
    });
  }
  let dead = 0;
  for (const s of others) { const d = s.pop * rng.range(0.03, 0.1); s.pop -= d; dead += d; s.unrest = Math.min(100, s.unrest + 18); if (rng.chance(0.7)) s.religion = realm.religion; }
  realm.stability -= 7; realm.legitimacy -= 5; realm.mastery[FAITH] *= 0.85;
  return sim.log({
    cat: 'religion', sub: 'purge', title: `The ${rel.name} purges ${realm.name}`,
    text: `Inquisitors of the ${rel.name} swept the towns of ${realm.name} for unbelievers. ${Math.round(dead).toLocaleString('en-US')} were killed or driven into the wild.`,
    settlements: others.slice(0, 6).map((s) => s.id), realms: [realm.id], importance: dead > 1500 ? 3 : 2,
    fields: [['Crisis', 'Faith: purge'], ['Dead or fled', Math.round(dead).toLocaleString('en-US')], ['Towns searched', String(others.length)]],
  });
}

// ---- tensions between the corners -------------------------------------------------
function tensions(sim, realm) {
  const mine = magesOf(sim, realm);
  const rel = sim.religions[realm.religion];
  // a powerful clergy turns on the gifted
  if (mine.length && realm.focus[FAITH] > 0.38 && realm.mastery[FAITH] > 35 && rel.zeal > 0.4 && !sim.recall(realm, 'witchhunt', 60) && sim.rng.chance(0.045 * (1.2 - rel.tolerance) * witchBent(sim, realm))) {
    const c = sim.rng.pick(mine.filter((q) => q.id !== realm.ruler));
    if (c) sim.remember(realm, 'witchhunt', banish(sim, realm, c));
  }
  // deep workings foul the places where mana gathers
  if (realm.mastery[TECH] > 38 && landOf(sim, realm).nodes > 0 && !sim.recall(realm, 'delving', 80) && sim.rng.chance(0.025)) {
    const node = manaNodes(sim).find((r) => r.amount > r.max * 0.2 && sim.owner[r.cell] === realm.id && sim.feat.resources.some((o) => o.kind !== 'mana' && RESOURCES[o.kind].mineral && o.worked === realm.id && Math.hypot(o.x - r.x, o.y - r.y) < 220));
    if (!node) return;
    node.amount *= 0.55;
    for (const c of mine) c.mage.loyalty = Math.max(0, c.mage.loyalty - 22);
    const near = sim.nearestSettlement(node.x, node.y, (s) => s.realm === realm.id);
    const id = sim.log({
      cat: 'craft', sub: 'node-damaged', title: `Delving wounds the mana of ${near ? near.name : realm.name}`,
      text: `Shafts and slag from the mines of ${realm.name} reached a place where mana gathers. The glow there is fainter now, and those who draw on it are furious.`,
      x: node.x, y: node.y, realms: [realm.id], settlements: near ? [near.id] : [], importance: 2,
      fields: [['Mana node', `${Math.round((node.amount / node.max) * 100)}% of its old strength`], ['Cause', 'Mining close by']],
    });
    sim.remember(realm, 'delving', id);
  }
}

export function year(sim) {
  survey(sim);
  const realms = sim.aliveRealms().filter(living);
  for (const realm of realms) {
    if (!realm.mastery) endow(sim, realm);
    if (realm.seat == null) realm.seat = realm.capital;
    else if (realm.seat !== realm.capital) seatLost(sim, realm);
    const places = landOf(sim, realm).places;
    realm.temples = places.filter((s) => s.religion === realm.religion && s.tier >= 1).length;
    if (sim.forceCorner != null) realm.focus = [0.1, 0.1, 0.1].map((v, k) => (k === sim.forceCorner ? 0.8 : v));
    else {
      const to = target(sim, realm);
      realm.focus = norm(realm.focus.map((v, k) => v + (to[k] - v) * 0.07));
      swing(sim, realm);
    }
    grow(sim, realm);
  }
  spread(sim, realms);
  for (const realm of realms) {
    if (!realm.alive) continue;
    // faith steadies a realm and sanctifies its crown; a powerful clergy skims it (paid in finance.js)
    const F = level(realm, FAITH);
    realm.stability = clamp(realm.stability + (F - 0.4) * 1.6, 0, 100);
    realm.legitimacy = clamp(realm.legitimacy + (F - 0.4) * 1.4, 0, 100);
    for (const s of landOf(sim, realm).places) if (F > 0.4) s.unrest = Math.max(0, s.unrest - (F - 0.4) * 2.4);
    crises(sim, realm);
    if (realm.alive) tensions(sim, realm);
    if (sim.year % 20 === 0) { realm.trail.push([sim.year, realm.focus[0], realm.focus[1]]); if (realm.trail.length > 60) realm.trail.splice(0, realm.trail.length - 60); }
  }
  // surges fade, and forests under a nature god heal quickly
  sim.surges = sim.surges.filter((q) => {
    let left = false;
    for (const i of q.cells) { if (sim.blight[i] > 0) { sim.blight[i] = Math.max(0, sim.blight[i] - 0.035); if (sim.blight[i] > 0) left = true; } }
    if (sim.year % 4 === 0) sim.version.terrain++;
    return left;
  });
  regrow(sim);
}

function regrow(sim) {
  const heal = new Map();
  for (const r of sim.aliveRealms()) { const g = grace(sim, r, 'nature'); if (g) heal.set(r.id, g); }
  if (!heal.size) return;
  let changed = false;
  for (let i = 0; i < sim.scorch.length; i++) {
    if (!(sim.scorch[i] > 0)) continue;
    const g = heal.get(sim.owner[i]);
    if (!g) continue;
    const before = sim.scorch[i];
    sim.scorch[i] = Math.max(0, before - 0.045 * g);
    if ((before * 4 | 0) !== (sim.scorch[i] * 4 | 0)) changed = true;
  }
  if (changed) sim.version.terrain++;
}

// ---- what the crafts give --------------------------------------------------------
// what a place produces in a year, from its land, its workers and the three crafts.
// Stage 10 splits this into separate goods.
export function output(sim, s) {
  const realm = sim.realms[s.realm];
  const land = s.baseK / 400; // fields worth of good ground
  const workers = Math.round(s.pop * agesOf(s)[1]); // people of working age
  const tech = 1 + 0.2 * (level(realm, TECH) - 0.3);
  const faith = 1 + 0.05 * grace(sim, realm, 'harvest') + (s.port ? 0.05 * grace(sim, realm, 'sea') : 0);
  const magic = 1 + weatherAt(sim, s) * 0.5;
  // too few hands leave fields idle; too many add little
  const worked = Math.min(1, workers / Math.max(80, s.baseK * 0.28));
  return { land, workers, tech, faith, magic, total: Math.round(land * (0.35 + 0.65 * worked) * tech * faith * magic * 10) };
}
