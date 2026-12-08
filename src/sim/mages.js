// Great mages: magic is rare and mighty. There is no everyday magic; it acts through a handful of
// named people who are born, trained, travel, quarrel and die. The numbers are tuning choices.
import { mageEase } from './ways.js';
import { holds } from './wonders.js';
import { clamp } from '../core/rng.js';
import { CELL, GW, GH, N, kmToCell, isWaterBiome } from '../gen/constants.js';
import { RACES } from './defs.js';
import { newCharacter, fullName, kill, crown, titleFor } from './realms.js';
import { travel } from './logistics.js';
import { temperOf } from './rulers.js';
import { atWar, activeWarsOf } from './war.js';
import { grievance, addOpinion } from './diplomacy.js';
import { level, landOf, nearMana, loreCap, grace, FAITH, MAGIC } from './crafts.js';

export const MIN_GREAT = 3, MAX_GREAT = 8, MAX_PUPILS = 5;
const GIFT = { fae: 2.2, elf: 1.8, gnome: 1.1, human: 1, merfolk: 1, lizardfolk: 0.8, birdman: 0.8, dwarf: 0.5, beastman: 0.6, orc: 0.55 };
// each art and what its masters are called
const ARTS = { Storms: 'Stormcaller', Embers: 'Emberwright', Tides: 'Tidespeaker', Wards: 'Wardweaver', 'Far sight': 'Farseer', Stone: 'Stoneshaper', Growth: 'Greenhand', Mirrors: 'Mirrorwalker', Frost: 'Frostbinder', Stars: 'Starreader', Echoes: 'Echomancer', Thorns: 'Thornbinder', Iron: 'Ironsinger', Dreams: 'Dreamwalker' };
export const HOW_FAR = 45; // days a mage will travel to reach a battle or a lair

const living = (r) => r && r.alive && r.race !== 'undead';
export const powerWord = (p) => (p >= 0.8 ? 'Mighty' : p >= 0.6 ? 'Formidable' : p >= 0.4 ? 'Proven' : 'Untested');
export const loyaltyWord = (v) => (v >= 70 ? 'Devoted' : v >= 45 ? 'Loyal' : v >= 25 ? 'Restless' : 'Disaffected');
export const mageName = (c) => `${c.mage?.great ? `${ARTS[c.mage.art]} ` : ''}${fullName(c)}`;

// every record a mage appears in
export const noted = (c, id) => { if (id != null && !c.mage.history.includes(id)) c.mage.history.push(id); return id; };
export const allMages = (sim) => (sim.mages || []).map((i) => sim.chars[i]).filter((c) => c.alive);
export const greatMages = (sim) => allMages(sim).filter((c) => c.mage.great);
export const magesOf = (sim, realm) => allMages(sim).filter((c) => c.realm === realm.id);

const seatOf = (sim, realm) => sim.capital(realm) || sim.placesOf(realm)[0] || null;
// where a mage is now; one whose town is lost goes to the seat of the realm served
export function whereIs(sim, c) {
  const s = sim.settlements[c.mage.at];
  if (s && s.state === 'alive' && s.realm === c.realm) return s;
  const realm = sim.realms[c.realm];
  if (!realm?.alive) return null;
  const seat = seatOf(sim, realm);
  if (seat) c.mage.at = seat.id;
  return seat;
}

// the chance of finding a gifted child follows magic focus, mana and old lore
const promise = (sim, r) => {
  const land = landOf(sim, r);
  return land.places.length ? (r.focus?.[MAGIC] || 0.1) ** 2 * (1 + land.nodes * 1.2) * (GIFT[r.race] || 0.7) * (0.5 + level(r, MAGIC)) : 0;
};

function enrol(sim, realm, { great = false, master = null, age = null, quiet = false, how = null } = {}) {
  const { rng } = sim;
  const adult = RACES[realm.race].adult;
  const c = newCharacter(sim, realm.race, { realm: realm.id, role: 'mage', age: age ?? (great ? rng.int(adult + 10, Math.round(RACES[realm.race].life[0] * 0.55) + 10) : adult + rng.int(0, 4)) });
  c.deathAge = Math.max(sim.age(c) + 8, c.deathAge + Math.round(RACES[realm.race].life[0] * 0.2));
  c.mage = {
    great, power: clamp(rng.range(0.35, 0.8) + (realm.race === 'fae' || realm.race === 'elf' ? 0.08 : 0), 0.3, 0.95),
    art: master ? master.mage.art : rng.pick(Object.keys(ARTS)), loyalty: rng.int(55, 85), at: seatOf(sim, realm)?.id ?? null, master: master?.id ?? null, pupil: null,
    since: sim.year, trained: great ? sim.year : null, until: great ? null : sim.year + rng.int(8, 18), fought: -1, workings: 0, history: [],
  };
  if (!great) c.mage.power *= 0.75;
  sim.mages.push(c.id);
  if (master) master.mage.pupil = c.id;
  if (!quiet) {
    const seat = sim.settlements[c.mage.at];
    c.mage.event = sim.log({
      cat: 'craft', sub: great ? 'mage-rises' : 'pupil', title: great ? `A great mage appears: ${mageName(c)}` : `${fullName(c)} begins to study ${c.mage.art.toLowerCase()}`,
      text: how || (great ? `Without master or school, ${fullName(c)} of ${realm.name} showed a command of ${c.mage.art.toLowerCase()} that no living soul had taught.` : master ? `${mageName(master)} took ${fullName(c)} as apprentice at ${seat?.name}.` : `A rare gift was found in ${fullName(c)} of ${seat?.name}. The court of ${realm.name} has paid for the training.`),
      settlements: seat ? [seat.id] : [], realms: [realm.id], importance: great ? 4 : 1,
      fields: [['Mage', fullName(c)], ['Art', c.mage.art], ['Realm', realm.name], ...(master ? [['Master', mageName(master)]] : []), ...(great ? [['Power', powerWord(c.mage.power)]] : [['Training ends', `About year ${c.mage.until}`]])],
    });
    noted(c, c.mage.event);
    if (master) noted(master, c.mage.event);
  } else c.mage.event = null;
  return c;
}

function graduate(sim, c, why) {
  const realm = sim.realms[c.realm];
  c.mage.great = true; c.mage.trained = sim.year; c.mage.until = null;
  c.mage.power = clamp(c.mage.power + 0.14, 0, 0.95);
  const master = c.mage.master != null ? sim.chars[c.mage.master] : null;
  if (master?.mage.pupil === c.id) master.mage.pupil = null;
  const seat = whereIs(sim, c);
  c.mage.event = sim.log({
    cat: 'craft', sub: 'mage-rises', title: `A great mage appears: ${mageName(c)}`,
    text: why || `After long study, ${fullName(c)} of ${realm.name} is acknowledged as a great mage.`,
    settlements: seat ? [seat.id] : [], realms: [realm.id], importance: 3, causes: [master?.alive ? master.mage.event : master?.mage.fate],
    fields: [['Mage', fullName(c)], ['Art', c.mage.art], ['Realm', realm.name], ['Power', powerWord(c.mage.power)], ...(master ? [['Taught by', mageName(master)]] : [])],
  });
  noted(c, c.mage.event);
}

export function initMages(sim) {
  sim.mages = [];
  const realms = sim.aliveRealms().filter(living);
  const want = sim.rng.int(MIN_GREAT, 5);
  for (let k = 0; k < want; k++) {
    const r = sim.rng.weighted(realms, (q) => promise(sim, q) / (1 + magesOf(sim, q).length * 3));
    if (r) { enrol(sim, r, { great: true, quiet: true }); r.mastery[MAGIC] = Math.min(loreCap(sim, r), r.mastery[MAGIC] + 22); }
  }
}

// a mage is gone: if no pupil was ready to carry on, much of the lore goes too
function mourn(sim, c) {
  const realm = sim.realms[c.realm];
  const pupil = c.mage.pupil != null ? sim.chars[c.mage.pupil] : null;
  const ready = pupil?.alive && !pupil.mage.great && sim.year - pupil.mage.since >= 5;
  const heirs = realm?.alive ? magesOf(sim, realm).filter((o) => o.mage.great) : [];
  const seat = realm?.alive ? seatOf(sim, realm) : null;
  let lost = 0;
  if (c.mage.great && realm?.mastery && !ready && !heirs.length) { lost = realm.mastery[MAGIC] * 0.5; realm.mastery[MAGIC] -= lost; }
  c.mage.fate = sim.log({
    cat: 'craft', sub: 'mage-dies', title: `${c.mage.great ? mageName(c) : `The apprentice ${fullName(c)}`} is dead`,
    text: `${fullName(c)} died of ${c.cause}.${ready ? ` ${fullName(pupil)} had learnt enough to carry the art on.` : c.mage.great ? heirs.length ? ' Others at court keep part of the lore.' : ' No apprentice was ready, and much that was known died too.' : ''}`,
    realms: realm?.alive ? [realm.id] : [], settlements: seat ? [seat.id] : [], x: seat?.x, y: seat?.y, causes: [c.mage.event, c.mage.deathBy], importance: c.mage.great ? 3 : 1,
    fields: [['Mage', mageName(c)], ['Cause', c.cause], ['Great workings', String(c.mage.workings)], ...(ready ? [['Heir to the art', fullName(pupil)]] : []), ...(lost > 8 ? [['Lore lost', `Magic mastery down by ${Math.round(lost)}`]] : [])],
  });
  noted(c, c.mage.fate);
  if (ready) noted(pupil, c.mage.fate);
  if (ready) { pupil.mage.master = c.id; pupil.mage.power = clamp(pupil.mage.power - 0.05, 0.25, 1); pupil.mage.heir = true; }
}

const slay = (sim, c, cause, event = null) => { c.mage.deathBy = event; kill(sim, c, cause); };

// ---- travelling between patrons -----------------------------------------------------
function move(sim, c, to, { sub, title, text, importance = 3, causes = [] }) {
  const from = sim.realms[c.realm];
  const seat = seatOf(sim, to);
  if (!seat) return null;
  const old = whereIs(sim, c);
  const way = old ? travel(sim, to, old, seat) : null;
  c.realm = to.id; c.mage.at = seat.id; c.mage.loyalty = sim.rng.int(52, 78); c.mage.moved = sim.year;
  if (c.mage.pupil != null) { sim.chars[c.mage.pupil].mage.master = null; c.mage.pupil = null; }
  const id = sim.log({
    cat: 'craft', sub, title, text, settlements: [seat.id], realms: [to.id, ...(from && from !== to ? [from.id] : [])], importance, causes: [c.mage.event, ...causes], route: way?.path,
    fields: [['Mage', mageName(c)], ['From', from?.name || 'Nowhere'], ['To', to.name]],
  });
  c.mage.event = id;
  return noted(c, id);
}
// courts within reach that would welcome a mage
function havens(sim, c) {
  const realm = sim.realms[c.realm], from = whereIs(sim, c) || sim.settlements[c.mage.at];
  if (!from) return [];
  return sim.aliveRealms().filter((o) => living(o) && o.id !== c.realm && o.focus?.[FAITH] < 0.5 && magesOf(sim, o).length < 2).map((o) => ({ o, seat: seatOf(sim, o) }))
    .filter((q) => q.seat && Math.hypot(q.seat.x - from.x, q.seat.y - from.y) < 1400)
    .filter((q) => { const t = travel(sim, realm?.alive ? realm : q.o, from, q.seat); return t && t.days < 120; }).map((q) => q.o);
}

// the clergy hunts the gifted: the mage flees, or burns
export function banish(sim, realm, c) {
  const rel = sim.religions[realm.religion];
  const refuge = sim.rng.chance(0.72) ? sim.rng.weighted(havens(sim, c), (o) => (o.focus?.[MAGIC] || 0.1)) : null;
  if (refuge) {
    return move(sim, c, refuge, { sub: 'witchhunt', title: `${mageName(c)} flees the witch hunters of ${realm.name}`, text: `Priests of the ${rel.name} named ${fullName(c)} a servant of darkness. The mage escaped by night and was taken in by ${refuge.name}.` });
  }
  const seat = whereIs(sim, c);
  const id = sim.log({
    cat: 'craft', sub: 'witchhunt', title: `The ${rel.name} burns ${fullName(c)}`,
    text: `Priests of the ${rel.name} named ${fullName(c)} a servant of darkness, and the crowd at ${seat?.name} did the rest.`,
    settlements: seat ? [seat.id] : [], realms: [realm.id], importance: 3, causes: [c.mage.event], fields: [['Mage', mageName(c)], ['Charge', 'Sorcery against heaven']],
  });
  noted(c, id);
  slay(sim, c, 'the pyre', id);
  return id;
}

// mages have wills of their own: they stay, leave for a rival, or seize power
function ambitions(sim, c) {
  const { rng } = sim;
  const realm = sim.realms[c.realm];
  if (realm.ruler === c.id) return;
  const t = temperOf(sim, realm);
  const ruler = sim.ruler(realm);
  // how content this mage could be here: favour, money, the temper of the court and the mage's own hunger
  const content = 72 + (realm.focus[MAGIC] - 0.25) * 90 - (realm.broke ? 25 : 0) - (realm.focus[FAITH] > 0.45 ? 16 : 0) + t.pm * 80 + mageEase(sim, realm) - (ruler?.cruelty > 0.75 ? 14 : 0) - c.ambition * 48;
  c.mage.loyalty = clamp(c.mage.loyalty + (clamp(content, 0, 100) - c.mage.loyalty) * 0.1 + rng.range(-5, 5), 0, 100);
  if (!c.mage.great || sim.year - (c.mage.moved ?? -99) < 15 || c.mage.loyalty > 30) return;
  if (c.ambition > 0.66 && realm.legitimacy < 58 && ruler && ruler.alive && !realm.horde && rng.chance(0.08)) return usurp(sim, realm, c, ruler);
  if (!rng.chance(0.09)) return;
  const options = havens(sim, c);
  const to = rng.weighted(options, (o) => (o.focus[MAGIC] + 0.05) ** 2 * (atWar(sim, o, realm) ? 1.6 : 1));
  if (!to) return;
  const id = move(sim, c, to, { sub: 'defect', title: `${mageName(c)} leaves ${realm.name} for ${to.name}`, text: `Slighted and ill rewarded, ${fullName(c)} walked out of the court of ${realm.name} and now serves ${to.name}.` });
  if (id != null) { const g = grievance(sim, realm, to, 14, 'mage'); g.event = id; g.year = sim.year; }
}

function usurp(sim, realm, c, ruler) {
  const was = `${titleFor(realm, ruler)} ${fullName(ruler)}`;
  const win = sim.rng.chance(clamp(0.3 + c.mage.power * 0.55 - realm.legitimacy / 260, 0.15, 0.75));
  const seat = whereIs(sim, c);
  if (!win) {
    const id = sim.log({ cat: 'craft', sub: 'mage-plot', title: `${fullName(c)} fails to seize ${realm.name}`, text: `${mageName(c)} moved against ${was} and was overcome by the palace guard.`, settlements: seat ? [seat.id] : [], realms: [realm.id], importance: 3, causes: [c.mage.event], fields: [['Mage', mageName(c)], ['Against', was], ['Outcome', 'The mage was put to death']] });
    noted(c, id);
    slay(sim, c, 'the headsman', id);
    realm.stability -= 5;
    return;
  }
  ruler.role = 'deposed';
  crown(sim, realm, c);
  realm.legitimacy = 34; realm.stability -= 12;
  c.mage.loyalty = 100;
  c.mage.event = sim.log({ cat: 'craft', sub: 'mage-throne', title: `${mageName(c)} seizes the throne of ${realm.name}`, text: `Sorcery did what no army had tried: ${was} was cast down, and ${fullName(c)} now rules ${realm.name}.`, settlements: seat ? [seat.id] : [], realms: [realm.id], importance: 4, causes: [c.mage.event], fields: [['Mage', mageName(c)], ['Deposed', was]] });
  noted(c, c.mage.event);
  sim.remember(realm, 'mage-throne', c.mage.event);
}

// ---- great workings and the wild surge -----------------------------------------------
function paint(sim, x, y, radius, strength) {
  const cells = [];
  const c = kmToCell(x, y), cx = c % GW, cy = (c / GW) | 0;
  for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
    const X = cx + dx, Y = cy + dy, d = Math.hypot(dx, dy) / radius;
    if (X < 0 || Y < 0 || X >= GW || Y >= GH || d > 1) continue;
    const i = Y * GW + X;
    if (i >= N || isWaterBiome(sim.world.biome[i])) continue;
    const v = strength * (1 - d * d * 0.7);
    if (v > sim.blight[i]) { sim.blight[i] = v; cells.push(i); }
  }
  return cells;
}

// a great working fails, or old magic breaks loose: blight, monsters and the restless dead
export function wildSurge(sim, realm, mage = null, cause = null) {
  const { rng } = sim;
  const c = mage || rng.pick(magesOf(sim, realm));
  const at = c ? whereIs(sim, c) : seatOf(sim, realm);
  if (!at) return null;
  const power = c ? c.mage.power : level(realm, MAGIC);
  const node = nearMana(sim, at.x, at.y, 140);
  const x = node ? node.x : at.x + rng.range(-30, 30), y = node ? node.y : at.y + rng.range(-30, 30);
  const radius = Math.round(4 + power * 4);
  const cells = paint(sim, x, y, radius, 0.75);
  if (cells.length) sim.surges.push({ x, y, year: sim.year, cells });
  sim.version.terrain++;
  const hit = sim.settlementsNear(x, y, radius * CELL * 1.2, (s) => s.race !== 'merfolk' && s.race !== 'undead');
  let dead = 0;
  for (const s of hit) { const d = s.pop * rng.range(0.04, 0.14) * (0.6 + power * 0.6); s.pop -= d; dead += d; s.damage = Math.min(0.45, s.damage + 0.22); s.unrest = Math.min(100, s.unrest + 20); }
  let swollen = 0;
  for (const d of sim.dens) if (d.alive && Math.hypot(d.x - x, d.y - y) < 190) { d.pop = Math.min(d.cap * 1.5, d.pop * rng.range(1.25, 1.7)); swollen++; }
  const had = realm.mastery?.[MAGIC] || 0;
  if (realm.mastery) realm.mastery[MAGIC] *= 0.78;
  realm.stability -= 7;
  const id = sim.log({
    cat: 'craft', sub: 'surge', title: `Wild surge near ${at.name}`,
    text: `${c ? `A working of ${mageName(c)} broke apart` : `Old magic broke loose in ${realm.name}`}. The ground sickened for leagues, ${Math.round(dead).toLocaleString('en-US')} died${swollen ? ' and the beasts of the wild grew bold' : ''}.`,
    x, y, settlements: hit.slice(0, 6).map((s) => s.id), realms: [...new Set([realm.id, ...hit.map((s) => s.realm)])], causes: [cause, c?.mage.event], importance: 4,
    fields: [['Crisis', 'Magic: wild surge'], ...(c ? [['Mage', mageName(c)]] : []), ['Victims', Math.round(dead).toLocaleString('en-US')], ['Land blighted', `${(cells.length * CELL * CELL).toLocaleString('en-US')} km²`], ['Monster dens swollen', String(swollen)], ['Magic', `${Math.round(had)} to ${Math.round(realm.mastery?.[MAGIC] || 0)}`]],
  });
  for (const s of hit) s.lastHarm = { event: id, year: sim.year };
  sim.remember(realm, 'disaster', id);
  if (dead > 80) sim.deathSites.push({ x, y, dead: dead * 1.5, year: sim.year, event: id });
  if (c) noted(c, id);
  if (c && rng.chance(0.3)) slay(sim, c, 'a working that broke loose', id);
  return id;
}

function workingFor(sim, c) {
  const realm = sim.realms[c.realm];
  const at = whereIs(sim, c);
  if (!at) return null;
  if (sim.recall(realm, 'famine', 1)) return 'harvest';
  if (sim.recall(realm, 'plague', 1)) return 'healing';
  if (activeWarsOf(sim, realm).length && !sim.recall(realm, 'working', 8) && (realm.wardUntil || 0) <= sim.year) return 'wards';
  if (sim.recall(realm, 'overrun', 3)) return 'wards';
  return (realm.sightUntil || 0) <= sim.year && sim.rng.chance(0.2 + c.ambition * 0.3) ? 'sight' : null;
}

function work(sim, c) {
  const { rng } = sim;
  const realm = sim.realms[c.realm];
  const kind = workingFor(sim, c);
  if (!kind) return;
  c.mage.workings++;
  sim.remember(realm, 'working', null);
  const at = whereIs(sim, c);
  const near = nearMana(sim, at.x, at.y);
  const risk = clamp((1 - c.mage.power) * 0.3 - (near ? 0.05 : 0) + (kind === 'sight' ? 0.02 : 0), 0.03, 0.3);
  if (rng.chance(risk)) { sim.remember(realm, 'working', wildSurge(sim, realm, c)); return; }
  const places = sim.placesOf(realm);
  const spec = {
    harvest: () => { for (const s of places) { s.stores = Math.max(s.stores, 0.55 + c.mage.power * 0.35); s.unrest *= 0.7; } return [`${fullName(c)} calls the rain over ${realm.name}`, `While the fields of ${realm.name} stood bare, ${mageName(c)} turned the weather and filled the granaries again.`, 'Granaries refilled; towns calmer']; },
    healing: () => { for (const s of places) { s.stores = Math.max(s.stores, 0.4); s.unrest *= 0.75; s.damage *= 0.3; } realm.stability = Math.min(100, realm.stability + 9); return [`${fullName(c)} drives out the sickness`, `${mageName(c)} walked the stricken streets of ${realm.name} for forty nights, and the fever broke.`, 'Damage undone; stability restored']; },
    wards: () => { realm.wardUntil = Math.max(realm.wardUntil || 0, sim.year + Math.round(6 + c.mage.power * 12)); return [`${fullName(c)} raises wards around ${realm.name}`, `${mageName(c)} set wards along the walls and roads of ${realm.name}. Enemies find the way heavy.`, `Defences strengthened until year ${realm.wardUntil}`]; },
    sight: () => { realm.sightUntil = sim.year + Math.round(8 + c.mage.power * 15); realm.legitimacy = Math.min(100, realm.legitimacy + 5); return [`${fullName(c)} opens the far sight`, `In a still pool at ${at.name}, ${mageName(c)} learnt to watch distant courts. Secrets are harder to keep from ${realm.name}.`, `Spies and raiders are found out more often until year ${realm.sightUntil}`]; },
  }[kind]();
  const id = sim.log({ cat: 'craft', sub: 'working', title: spec[0], text: spec[1], settlements: [at.id], realms: [realm.id], importance: kind === 'sight' ? 2 : 3, causes: [c.mage.event], fields: [['Mage', mageName(c)], ['Working', { harvest: 'Weather', healing: 'Healing', wards: 'Wards', sight: 'Scrying' }[kind]], ['Effect', spec[2]]] });
  noted(c, id);
  sim.remember(realm, 'working', id);
}

// ---- the yearly life of mages ---------------------------------------------------------
export function year(sim) {
  const { rng } = sim;
  // the dead are mourned; those whose realm has fallen look for a new patron
  for (const id of sim.mages.slice()) {
    const c = sim.chars[id];
    if (c.alive && sim.age(c) >= c.deathAge) kill(sim, c, 'old age');
    if (c.alive && !living(sim.realms[c.realm])) {
      const to = rng.weighted(havens(sim, c), (o) => (o.focus[MAGIC] + 0.05) ** 2);
      if (to) move(sim, c, to, { sub: 'defect', title: `${mageName(c)} finds refuge in ${to.name}`, text: `With ${sim.realms[c.realm].name} gone, ${fullName(c)} carried the art to ${to.name}.`, importance: 2 });
      else kill(sim, c, 'wandering in the wild after the fall of the realm');
    }
    if (!c.alive) { mourn(sim, c); sim.mages.splice(sim.mages.indexOf(id), 1); }
  }
  for (const c of allMages(sim)) {
    const realm = sim.realms[c.realm];
    whereIs(sim, c);
    if (!c.mage.great) {
      const master = c.mage.master != null ? sim.chars[c.mage.master] : null;
      const heir = c.mage.heir && sim.year - c.mage.since >= 5;
      if (sim.year >= c.mage.until || heir) {
        // few who study ever become great, and fewer still while many already stand
        const great = greatMages(sim).length;
        if (great < MAX_GREAT && rng.chance(clamp((heir ? 1.2 : 0.95) - great * 0.13, 0.05, 1))) graduate(sim, c, heir && master ? `${fullName(c)} took up the art that ${mageName(master)} left behind.` : null);
        else if (sim.year - c.mage.since > 30) { sim.mages.splice(sim.mages.indexOf(c.id), 1); c.role = 'adept'; if (master?.mage.pupil === c.id) master.mage.pupil = null; }
        else { c.mage.until = sim.year + rng.int(5, 12); c.mage.heir = false; }
      }
      continue;
    }
    // drawing on mana wears a body down: great mages seldom die old
    if (rng.chance(0.007 + c.mage.workings * 0.001)) { kill(sim, c, 'the wasting that comes of drawing on mana'); continue; }
    ambitions(sim, c);
    if (!c.alive || c.realm !== realm.id) continue;
    if (rng.chance(0.045)) work(sim, c);
    if (!c.alive) continue;
    // a master looks for someone to carry the art on
    const pupils = allMages(sim).filter((o) => !o.mage.great).length;
    if (c.mage.pupil != null && !sim.chars[c.mage.pupil].alive) c.mage.pupil = null;
    if (c.mage.pupil == null && pupils < MAX_PUPILS && rng.chance((0.004 + realm.focus[MAGIC] * 0.04) * (1 - greatMages(sim).length / 10))) enrol(sim, realm, { master: c });
  }
  // a gift found with no master to teach it: more often where magic is sought
  const all = allMages(sim);
  if (all.filter((c) => !c.mage.great).length < MAX_PUPILS && greatMages(sim).length < MAX_GREAT) {
    const realms = sim.aliveRealms().filter(living);
    const r = rng.weighted(realms, (q) => promise(sim, q) / (1 + magesOf(sim, q).length * 2));
    if (r && rng.chance(Math.min(0.07, 0.008 + promise(sim, r) * 0.035) * (holds(sim, r, 'library') ? 1.8 : 1) * (1 - greatMages(sim).length / 10))) enrol(sim, r);
  }
}

// the world is never wholly without great mages: end of year
export function replenish(sim) {
  let great = greatMages(sim).length;
  while (great < MIN_GREAT) {
    const pupil = allMages(sim).filter((c) => !c.mage.great && living(sim.realms[c.realm])).sort((a, b) => a.mage.since - b.mage.since || a.id - b.id)[0];
    if (pupil) graduate(sim, pupil, `Pressed before the studies were done, ${fullName(pupil)} proved equal to the title of great mage.`);
    else {
      const realms = sim.aliveRealms().filter(living);
      const r = sim.rng.weighted(realms, (q) => promise(sim, q) / (1 + magesOf(sim, q).length * 3)) || sim.rng.pick(realms);
      if (!r) return;
      enrol(sim, r, { great: true });
    }
    great++;
  }
}

// ---- what a mage does for those nearby ------------------------------------------------
const nearby = (sim, x, y, km, test) => {
  let best = 0;
  for (const c of allMages(sim)) {
    if (!c.mage.great || !test(c)) continue;
    const s = sim.settlements[c.mage.at];
    if (s && Math.hypot(s.x - x, s.y - y) <= km) best = Math.max(best, c.mage.power);
  }
  return best;
};
// weather turned for the fields around a mage
export const weatherAt = (sim, s) => (sim.mages?.length ? nearby(sim, s.x, s.y, 130, (c) => c.realm === s.realm) * 0.16 : 0);
// wards against monsters around a mage, strengthened by a moon god
export function wardAt(sim, s) {
  if (!sim.mages?.length) return 0;
  const p = nearby(sim, s.x, s.y, 120, (c) => c.realm === s.realm);
  return p * (0.35 + grace(sim, sim.realms[s.realm], 'moon') * 0.12);
}

// the mage who can come to a battle or a lair this year
export function summon(sim, realm, to) {
  let best = null, bd = HOW_FAR, road = null;
  for (const c of magesOf(sim, realm)) {
    if (!c.mage.great || c.mage.fought === sim.year || c.captive) continue;
    const from = whereIs(sim, c);
    if (!from) continue;
    const days = from.cell === to.cell || Math.hypot(from.x - to.x, from.y - to.y) < 60 ? 3 : travel(sim, realm, from, to)?.days;
    if (days != null && days <= bd) { bd = days; best = c; road = days; }
  }
  return best ? { c: best, days: road } : null;
}

export function assassinate(sim, c, by, event = null) {
  const realm = sim.realms[c.realm];
  const seat = whereIs(sim, c);
  const id = sim.log({
    cat: 'craft', sub: 'assassination', title: `Assassins strike down ${mageName(c)}`,
    text: `Before the armies met, knives sent by ${by.name} found ${fullName(c)} in the camp of ${realm.name}.`,
    settlements: seat ? [seat.id] : [], realms: [realm.id, by.id], importance: 3, causes: [event, c.mage.event], fields: [['Mage', mageName(c)], ['Sent by', by.name]],
  });
  noted(c, id);
  slay(sim, c, `assassins of ${by.name}`, id);
  const g = grievance(sim, realm, by, 18, 'mage'); g.event = id; g.year = sim.year;
  addOpinion(sim, realm, by, -10);
  return id;
}

// a mage may die when the side served is beaten
export function battleRisk(sim, c, lost, event) {
  if (c.alive && sim.rng.chance(lost ? 0.07 : 0.012)) slay(sim, c, 'wounds taken in battle', event);
}
