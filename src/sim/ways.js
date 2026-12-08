// Stage 39: what culture does. It bends a realm's temper beside the ruler's traits, sets a ruler against their people,
// warms or sours relations, keeps minorities (who are absorbed, pressed, or break away), and meets law: inheritance,
// slavery, strangers, burial and magic. Choices here draw on their own stream (`ways:<seed>`), so the culture's own
// drift (culture.js) is untouched. Every effect is a bounded factor around the world's average, so the total of war,
// trade and unrest stays near what it was: culture moves them between realms.
import { unfit } from './body.js';
import { RNG, clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { AXIS_KEYS, distance, cultureOf, townCulture, note } from './culture.js';
import { temperOf } from './rulers.js';
import { createRealm, newCharacter, realmFounded, fullName, titleFor } from './realms.js';
import { pickCapital, nameRealm } from './settlements.js';
import { splitFleet } from './logistics.js';
import { startWar, atWar } from './war.js';

const A = Object.fromEntries(AXIS_KEYS.map((k, i) => [k, i]));
const PACE = { short: 1.35, normal: 1, long: 0.6, immortal: 0.4, undead: 0.05 };
export const SAME_WAYS = 0.04; // closer than this, two cultures are all but one
export const POLICIES = {
  bear: { label: 'Let be', text: 'Towns that keep other ways are left to keep them.' },
  absorb: { label: 'Drawn in', text: 'Towns that keep other ways are expected to take up the realm’s in time.' },
  press: { label: 'Pressed', text: 'The crown works against other ways: faster change, more anger and a risk of revolt.' },
};
const ABSORB = { bear: 0.55, absorb: 1, press: 1.7 };

export function initWays(sim) {
  sim.ways = { rng: new RNG(`ways:${sim.world.seed}`), mean: AXIS_KEYS.map(() => 0.5), tally: { absorbed: 0, forbidden: 0, brokeAway: 0, against: 0, shared: 0, passedOver: 0, sheltered: 0 } };
  weigh(sim);
}

// the world's average culture this year, which every effect is measured from
function weigh(sim) {
  const sum = AXIS_KEYS.map(() => 0);
  let n = 0;
  for (const r of sim.realms) {
    const c = r.alive && r.race !== 'undead' ? cultureOf(sim, r.id) : null;
    if (!c) continue;
    n++;
    for (let i = 0; i < sum.length; i++) sum[i] += c.axes[i];
  }
  if (n) sim.ways.mean = sum.map((v) => v / n);
}

// how far a realm leans from the rest of the world on one axis; the dead have no such temper
export function lean(sim, realm, key) {
  const c = sim.ways && realm && realm.race !== 'undead' ? cultureOf(sim, realm.id) : null;
  return c ? c.axes[A[key]] - sim.ways.mean[A[key]] : 0;
}
export const warBent = (sim, r) => clamp(1 + lean(sim, r, 'honour') * 0.7 - lean(sim, r, 'mercy') * 0.5, 0.75, 1.3);
export const envoyBent = (sim, r) => clamp(1 + lean(sim, r, 'welcome') * 0.6 + lean(sim, r, 'commerce') * 0.3, 0.8, 1.25);
export const slaveBent = (sim, r) => clamp(lean(sim, r, 'hierarchy') * 0.18 - lean(sim, r, 'mercy') * 0.22, -0.1, 0.1);
export const witchBent = (sim, r) => clamp(1 - lean(sim, r, 'magic') * 1.8, 0.4, 1.7);
export const mageEase = (sim, r) => clamp(lean(sim, r, 'magic') * 26, -9, 9);
export const welcomes = (sim, townId) => (townCulture(sim, townId)?.axes[A.welcome] ?? 0) >= 0.6;

// like ways warm two courts and strange ways cool them; cousins start with goodwill
export function goodwill(sim, a, b) {
  const p = sim.ways ? cultureOf(sim, a.id) : null, q = p ? cultureOf(sim, b.id) : null;
  if (!p || !q) return 0;
  let v = clamp((0.08 - distance(p, q)) * 55, -8, 4);
  if (p.family === q.family && !(p.hostile && p.parent === q.id) && !(q.hostile && q.parent === p.id)) v += 2;
  return v;
}

// the dead lie quieter where they are burned, and less quietly where they are kept
export function restless(sim, x, y) {
  const s = sim.ways ? sim.nearestSettlement(x, y, () => true, 260) : null;
  const burial = s ? townCulture(sim, s.id)?.customs.burial : null;
  return burial === 'pyre' ? 0.75 : burial === 'seagift' || burial === 'skyrite' ? 0.9 : burial === 'barrow' || burial === 'ossuary' ? 1.12 : 1;
}

// ---- inheritance ---------------------------------------------------------------
export const houseCustom = (sim, realm) => (sim.ways ? cultureOf(sim, realm.id)?.customs.succession ?? null : null);
const worth = (c) => c.martial + c.wisdom + c.charisma;
// the heir the custom picks among grown children, listed eldest first
export function heirOf(sim, realm, children) {
  const whole = children.filter((c) => !unfit(sim, realm, c)), adults = whole.length ? whole : children;
  if (houseCustom(sim, realm) !== 'worthiest' || adults.length < 2) return adults[0];
  const best = adults.reduce((a, c) => (worth(c) > worth(a) + 0.25 ? c : a), adults[0]);
  if (best !== adults[0]) sim.ways.tally.passedOver++;
  return best;
}
// where a house is divided among the children, a large realm may part peacefully
export function shares(sim, realm, adults, places) {
  return houseCustom(sim, realm) === 'shared' && adults.length >= 2 && places >= 4 && sim.ways.rng.chance(0.45);
}

// ---- a ruler against the ways of their people ----------------------------------
function against(sim, realm, c, ways) {
  const t = temperOf(sim, realm);
  if (t !== c.temper) return { v: 0, why: [] };
  const x = (k) => ways.axes[A[k]];
  const has = (...list) => list.some((k) => c.traits.includes(k));
  const why = [];
  let v = 0;
  const add = (w, text) => { v += w; why.push(text); };
  if (x('honour') > 0.66 && t.war < 0.7 && sim.year - (realm.memory.war?.year ?? realm.founded) > 15) add(1, 'keeps a long peace among a people who find honour in war');
  if ((x('honour') < 0.36 || x('mercy') > 0.66) && t.war > 1.35) add(1, 'reaches for war among a people who would rather not');
  if (x('mercy') > 0.62 && has('cruel', 'tyrant', 'bloodthirsty')) add(0.75, 'rules harshly a people who prize mercy');
  if (x('tradition') > 0.7 && has('idealist', 'maniac')) add(0.6, 'would remake what the people hold to be settled');
  if (x('welcome') > 0.62 && has('reclusive', 'paranoid', 'bigot')) add(0.6, 'bars the doors a people like to hold open');
  if (x('ritual') > 0.7 && c.piety < 0.25) add(0.6, 'neglects the rites the people live by');
  return { v: Math.min(1.5, v), why };
}
export const strainFrom = (c) => (c.gap || 0) * 4;
export const legitimacyFrom = (sim, realm) => -5 * (sim.ruler(realm)?.gap || 0);
export const unrestFrom = (sim, realm) => 0.2 * (sim.ruler(realm)?.gap || 0);

function rulers(sim, realm, ways) {
  const c = sim.ruler(realm);
  if (!c?.traits) return;
  const g = against(sim, realm, c, ways);
  c.gap = g.v;
  c.gapWhy = g.why;
  if (g.v >= 1 && !c.gapTold && sim.year - c.crowned >= 3 && sim.ways.rng.chance(0.15)) {
    c.gapTold = true;
    sim.ways.tally.against++;
    const who = `${titleFor(realm, c)} ${fullName(c)}`;
    const id = sim.log({ cat: 'politics', sub: 'against-ways', title: `${fullName(c)} is at odds with the ways of ${realm.name}`, text: `It is said openly that ${who} ${g.why.join(', and ')}.`, realms: [realm.id], importance: 2, fields: [['Ruler', who], ['Complaint', g.why.join('; ')], ['Effect', 'Weaker claim, uneasier towns, more strain on the ruler']] });
    sim.remember(realm, 'against-ways', id);
  }
}

// ---- minorities ----------------------------------------------------------------
export function policyOf(sim, realm) {
  const ways = cultureOf(sim, realm.id);
  if (!ways) return 'absorb';
  const c = sim.ruler(realm);
  const has = (...list) => !!c && temperOf(sim, realm) === c.temper && list.some((k) => c.traits.includes(k));
  const open = ways.axes[A.welcome] + ways.axes[A.mercy] * 0.5;
  const hard = (has('bigot') ? 2 : 0) + (has('tyrant', 'cruel') ? 1 : 0) + (ways.axes[A.welcome] < 0.3 ? 1 : 0) + (ways.axes[A.hierarchy] > 0.72 ? 1 : 0);
  const soft = (has('merciful', 'just', 'idealist', 'generous') ? 2 : 0) + (open > 0.9 ? 1 : 0) + (open > 1.05 ? 1 : 0);
  return hard - soft >= 2 ? 'press' : soft - hard >= 2 ? 'bear' : 'absorb';
}

// towns that keep ways other than their ruler's, grouped by culture
export function minorities(sim, realm) {
  const ways = cultureOf(sim, realm.id), by = new Map();
  if (!ways) return by;
  for (const s of sim.placesOf(realm)) {
    const c = townCulture(sim, s.id);
    if (!c || c === ways) continue;
    let list = by.get(c);
    if (!list) by.set(c, (list = []));
    list.push(s);
  }
  return by;
}

function towns(sim, realm, ways) {
  const { rng, tally } = sim.ways, K = sim.culture;
  const policy = realm.policy = policyOf(sim, realm);
  const groups = minorities(sim, realm);
  for (const s of sim.placesOf(realm)) if (townCulture(sim, s.id) === ways) s.foreign = null;
  for (const [c, list] of groups) {
    const d = distance(ways, c);
    const taken = [];
    for (const s of list) {
      // years under this crown while keeping other ways
      if (s.foreign?.realm !== realm.id) s.foreign = { realm: realm.id, since: sim.year };
      const years = sim.year - s.foreign.since;
      if (s.race !== 'undead') {
        // the anger of being ruled by strangers is sharpest in the first lifetimes
        const fresh = years < 60 ? 1 : 0.4;
        s.unrest = clamp(s.unrest + (policy === 'press' ? 0.5 + d * 2.5 : policy === 'absorb' ? d * 1.5 : d * 0.3) * fresh, 0, 100);
      }
      if (years < 15 && d >= SAME_WAYS) continue;
      const pressed = s.pressed != null && sim.year - s.pressed < 15;
      const odds = 0.008 * ABSORB[policy] * (pressed ? 2 : 1) * (1.3 - c.axes[A.tradition]) * PACE[RACES[c.people].lifespan]
        * (c.people === ways.people ? 1.4 : 0.45) * (d < SAME_WAYS ? 3 : 1) * (s.id === realm.capital ? 3 : 1);
      if (rng.chance(odds)) taken.push(s);
    }
    if (!taken.length) continue;
    for (const s of taken) { K.ofTown[s.id] = ways.id; s.foreign = null; s.pressed = null; tally.absorbed++; }
    if (taken.length === list.length && list.length >= 2 && d >= SAME_WAYS && !sim.recall(realm, 'absorbed', 20)) {
      const old = c.name.replace(/^Ways/, 'ways');
      const id = sim.log({ cat: 'politics', sub: 'absorbed', title: `The ${old} fade from ${realm.name}`, text: `${taken[0].name} was the last town of ${realm.name} to give up the ${old}. Its children keep the customs of their rulers.`, settlements: taken.map((s) => s.id), realms: [realm.id], importance: 1, fields: [['Taken up', ways.name], ['Left behind', c.name]] });
      sim.remember(realm, 'absorbed', id);
      note(sim, c, `Lost its last town in ${realm.name}.`);
    }
  }
  if (policy === 'press') forbid(sim, realm, ways, groups);
  rising(sim, realm, ways, groups, policy);
}

// the crown forbids a custom of those who keep other ways
function forbid(sim, realm, ways, groups) {
  const { rng, tally } = sim.ways;
  if (!groups.size || sim.recall(realm, 'forbidding', 40) || !rng.chance(0.03)) return;
  const folk = (list) => list.reduce((n, s) => n + s.pop, 0);
  const [c, list] = [...groups].filter(([o]) => distance(ways, o) >= SAME_WAYS).sort((a, b) => folk(b[1]) - folk(a[1]))[0] || [];
  const ruler = sim.ruler(realm);
  if (!c || !ruler) return;
  const chief = list.reduce((a, s) => (s.pop > a.pop ? s : a));
  const slot = Object.keys(c.customs).find((k) => c.customs[k] !== ways.customs[k]) || null;
  const what = { burial: 'their burial rites', marriage: 'their marriage rites', succession: 'their law of inheritance', hospitality: 'their guest law', feast: 'their great feast', greeting: 'their greeting', taboo: 'their household vows', pride: 'their craft guilds' }[slot] || 'their old observances';
  const converted = [];
  for (const s of list) {
    s.pressed = sim.year;
    s.unrest = Math.min(100, s.unrest + 14);
    if (s.religion !== realm.religion && rng.chance(0.3)) { s.religion = realm.religion; s.unrest = Math.min(100, s.unrest + 8); converted.push(s); }
  }
  tally.forbidden++;
  const who = `${titleFor(realm, ruler)} ${fullName(ruler)}`;
  const id = sim.log({ cat: 'politics', sub: 'forbidding', title: `${realm.name} forbids ${what} at ${chief.name}`, text: `${who} outlawed ${what} among those who keep the ${c.name.replace(/^Ways/, 'ways')}.${converted.length ? ` At ${converted[0].name} the shrines were given over to the faith of the crown.` : ''}`, settlements: list.map((s) => s.id).slice(0, 6), realms: [realm.id], importance: 3, fields: [['Ruler', who], ['Against', c.name], ['Settlements', String(list.length)], ...(converted.length ? [['Forced to convert', String(converted.length)]] : [])] });
  sim.remember(realm, 'forbidding', id);
  note(sim, c, `${realm.name} forbade ${what}.`);
  const home = c.realm != null ? sim.realms[c.realm] : null;
  if (home?.alive && home !== realm) sim.grievance(home, realm, 18, 'ways', id);
}

// towns of one culture, close together and angry, break away to keep it
function rising(sim, realm, ways, groups, policy) {
  const { rng, tally } = sim.ways;
  if (realm.stability >= 52 || sim.recall(realm, 'uprising', 14) || sim.recall(realm, 'ways-rising', 30)) return;
  const all = sim.placesOf(realm);
  const odds = { press: 0.024, absorb: 0.006, bear: 0.001 }[policy];
  for (const [c, list] of groups) {
    const free = list.filter((s) => s.id !== realm.capital && s.race !== 'undead');
    if (free.length < 2 || distance(ways, c) < 0.07) continue;
    const chief = free.reduce((a, s) => (s.pop > a.pop ? s : a));
    const near = free.filter((s) => Math.hypot(s.x - chief.x, s.y - chief.y) <= 220);
    if (near.length < 2 || near.length * 2 > all.length) continue;
    if (near.reduce((a, s) => a + s.unrest, 0) / near.length < 30) continue;
    if (!rng.chance(odds * (0.5 + c.axes[A.tradition]))) continue;
    const leader = newCharacter(sim, chief.race, { realm: realm.id, role: 'rebel' });
    const old = c.name.replace(/^Ways/, 'ways');
    const id = sim.log({ cat: 'politics', sub: 'uprising', title: `${chief.name} rises for its old ways`, text: `Led by ${fullName(leader)}, ${near.length} settlements that keep the ${old} took up arms against ${realm.name}.`, settlements: near.map((s) => s.id), realms: [realm.id], causes: sim.causesOf(realm, ['forbidding', 'defeat', 'famine'], 20), importance: 3, fields: [['Leader', fullName(leader)], ['Culture', c.name], ['Grievance', policy === 'press' ? 'Their ways forbidden' : 'Rule by strangers']] });
    sim.remember(realm, 'uprising', id);
    sim.remember(realm, 'ways-rising', id);
    // humans found a duchy or a free city; others take one of their own people's usual forms
    const gov = chief.race === 'human' ? (near.length > 2 ? 'Duchy' : 'Free City') : null;
    const nr = createRealm(sim, { race: chief.race, gov, religion: chief.religion, parent: realm.id, ruler: leader });
    leader.realm = nr.id;
    for (const s of near) { s.realm = nr.id; s.capital = false; s.unrest = 8; s.foreign = null; }
    nr.born = 'uprising';
    nr.keptWays = true; // they rose to keep what they had, so they do not turn from it (culture.js)
    pickCapital(sim, nr);
    splitFleet(sim, realm, nr);
    nr.name = nameRealm(sim, nr, sim.settlements[nr.capital]);
    nr.stability = 62;
    realm.stability -= 8; realm.legitimacy -= 6;
    const rid = realmFounded(sim, nr, { causes: [id], founder: leader, text: `${fullName(leader)} proclaimed ${nr.name}, where the ${old} would be kept.` });
    sim.grievance(realm, nr, 40, 'secession', rid);
    sim.territoryDirty = true;
    tally.brokeAway++;
    if (rng.chance(0.55) && !atWar(sim, realm, nr)) startWar(sim, realm, nr, { type: 'independence', cb: `${realm.name} moves to bring ${chief.name} back under its law`, causes: [rid] });
    return;
  }
}

// a court may fight for towns abroad that keep its ways
export function motives(sim, Ar, D, places) {
  const mine = sim.ways ? cultureOf(sim, Ar.id) : null, theirs = mine ? cultureOf(sim, D.id) : null;
  if (!mine || !theirs || distance(mine, theirs) < 0.08) return [];
  const held = places(D).filter((s) => townCulture(sim, s.id) === mine);
  if (!held.length) return [];
  const pressed = held.some((s) => s.pressed != null && sim.year - s.pressed < 25);
  if (!pressed && mine.axes[A.kin] < 0.58) return [];
  const chief = held.reduce((a, s) => (s.pop > a.pop ? s : a));
  return [{ w: 0.5 + Math.min(held.length, 4) * 0.12 + (pressed ? 0.5 : 0), type: 'conquest', kind: 'ways', cb: `to free those at ${chief.name} who keep the ways of ${Ar.name}`, event: pressed ? sim.recall(D, 'forbidding', 25)?.event ?? null : null }];
}

export function year(sim) {
  if (!sim.ways) return;
  weigh(sim);
  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead' || realm.dominion) continue;
    const ways = cultureOf(sim, realm.id);
    if (!ways) continue;
    rulers(sim, realm, ways);
    towns(sim, realm, ways);
  }
}
