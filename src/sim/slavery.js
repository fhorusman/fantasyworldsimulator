// Stage 10, second part: slavery and its revolts.
// Captives taken in war (finance.js `enslave`) become lots held by a realm. People move between a town's
// population, a lot, a revolt and back; they are never made twice. Deaths, escapes and sales are tallied in
// `sim.slaveTally`. Revolts follow the conditions Genovese listed for the Americas and four historical
// outcomes: Spartacus (crushed), the Zanj (rebels hold land and may win), Palmares (a free settlement in
// the wilds) and the Mamluks (slave soldiers seize the throne).
import { clamp } from '../core/rng.js';
import { B } from '../gen/constants.js';
import { slaverChance, earn, spend, transferGold } from './finance.js';
import { atWar, activeWarsOf } from './war.js';
import { opinion, addOpinion } from './diplomacy.js';
import { fullName, titleFor, kill, crown, newCharacter } from './realms.js';
import { portsOf } from './logistics.js';
import { DUTIES } from './trade.js';
import { slaveBent } from './ways.js';
import { cover } from './frontiers.js';

export const LAWS = {
  banned: { label: 'Banned', text: 'No one may be held as a slave. Captives are not taken for sale and none are bought.' },
  tolerated: { label: 'Tolerated', text: 'Nobles and merchants may hold and trade slaves; the crown takes a share of each sale.' },
  state: { label: 'State-run', text: 'The crown holds the captives itself, sells them for profit and sets them to work. Slave soldiers may be trained.' },
};
export const REVOLTS = {
  spartacus: { label: 'Slave rising', model: 'Spartacus, 73-71 BC', text: 'A small rising grows fast while it is underrated, then a great army is sent to crush it.' },
  zanj: { label: 'Slave war', model: 'The Zanj, 869-883', text: 'Rebels seize a town and hold it for years. Soldiers may go over to them, and they may win their freedom.' },
  palmares: { label: 'Free settlement of escapees', model: 'Palmares, 17th century', text: 'Escapees found a free settlement in the wilds, raid their former owners and bargain by treaty. It may survive or fall.' },
  mamluk: { label: 'Slave soldiers seize the throne', model: 'The Mamluks, 1250', text: 'Trained slave soldiers turn on their master and take the crown.' },
};
// Genovese's conditions, adapted; weights add up to 1
export const CONDITIONS = [
  ['outnumber', 'The enslaved outnumber the free', 0.2],
  ['crowded', 'Many are held together in one place', 0.12],
  ['terrain', 'Wild country to escape into', 0.1],
  ['fresh', 'Newly taken captives outnumber those born to it', 0.14],
  ['absent', 'The owners are far away or at war', 0.08],
  ['divided', 'The ruling class is divided', 0.12],
  ['distress', 'Famine or economic distress', 0.14],
  ['leader', 'Room for leaders to arise', 0.1],
];
const ESCAPE = new Set([B.SWAMP, B.MANGROVE, B.JUNGLE, B.MOUNTAIN, B.HILLS, B.HIGHLAND, B.FOREST, B.TAIGA, B.CANYON, B.ANCIENT]);

const has = (c, k) => !!c?.traits?.includes(k);
const economic = (r) => r.alive && r.race !== 'undead';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const tally = (sim, k, v) => { sim.slaveTally ||= { died: 0, road: 0, escaped: 0, freed: 0, ransomed: 0, sold: 0, crushed: 0 }; sim.slaveTally[k] += v; };
export const lotsOf = (sim, realm) => (sim.slaves || []).filter((l) => l.n >= 1 && l.holder === realm.id);
export const heldBy = (sim, realm) => lotsOf(sim, realm).reduce((t, l) => t + l.n, 0);
export const revoltsOf = (sim) => (sim.revolts || []).filter((r) => r.state !== 'ended');

// ---- the law --------------------------------------------------------------------------------
export function lawFor(sim, realm) {
  const s = slaverChance(sim, realm) + slaveBent(sim, realm); // a ranked people holds slaves more readily than a merciful one
  return s >= 0.5 ? 'state' : s >= 0.2 ? 'tolerated' : 'banned';
}
function law(sim, realm) {
  const c = sim.ruler(realm);
  if (realm.slavery && realm.slaveRuler === realm.ruler && sim.year - (realm.slaveLaw ?? -99) < 30) return;
  const was = realm.slavery, target = lawFor(sim, realm);
  realm.slaveRuler = realm.ruler; realm.slaveLaw = sim.year;
  if (!was || !c) { realm.slavery = target; return; }
  // customs are slow to change: a new ruler moves the law one step, and only now and then
  const order = ['banned', 'tolerated', 'state'];
  const now = target === was || !sim.rng.chance(0.3) ? was : order[order.indexOf(was) + Math.sign(order.indexOf(target) - order.indexOf(was))];
  if (was === now) return;
  realm.slavery = now;
  const who = `${titleFor(realm, c)} ${fullName(c)}`;
  const held = heldBy(sim, realm);
  if (now === 'banned') {
    sim.log({ cat: 'trade', sub: 'abolition', title: `${realm.name} bans slavery`, text: `${who} declared that no one in ${realm.name} might be held as a slave.${held ? ` The ${fmt(held)} already in bondage are to be freed.` : ''}`, realms: [realm.id], importance: 3, fields: [['Law', `${LAWS[was].label} to ${LAWS[now].label}`], ['Ruler', who], ['Held in bondage', fmt(held)]] });
    realm.freeing = true;
  } else if (was === 'banned') {
    sim.log({ cat: 'trade', sub: 'law', title: `${realm.name} allows slavery`, text: `${who} lifted the old ban, and merchants of ${realm.name} may again buy and sell people.`, realms: [realm.id], importance: 2, fields: [['Law', `${LAWS[was].label} to ${LAWS[now].label}`], ['Ruler', who]] });
  }
}

// ---- labour and prices ------------------------------------------------------------------------
function want(sim, realm) {
  let mines = 0;
  for (const s of sim.placesOf(realm)) if (s.goods?.metals > 1) mines++;
  return (realm.mk?.pop ?? realm.population) * 0.011 * (1 + realm.losses * 2) + mines * 50;
}
const priceOf = (realm, held) => 0.05 * clamp(realm.labourWant / (held + realm.labourWant * 0.6 + 1), 0.5, 2.2);

// where a lot is kept: a mining or large town of its holder
function seat(sim, realm) {
  const places = sim.placesOf(realm).filter((s) => s.type !== 'fort');
  if (!places.length) return null;
  const mines = places.filter((s) => s.goods?.metals > 1);
  const pool = mines.length ? mines : places;
  return sim.rng.weighted(pool, (s) => s.pop + 200);
}
function town(sim, realm, from) {
  const places = sim.placesOf(realm).filter((s) => s.type !== 'fort');
  if (!places.length) return null;
  const x = from?.x ?? sim.capital(realm)?.x ?? places[0].x, y = from?.y ?? sim.capital(realm)?.y ?? places[0].y;
  return places.reduce((b, s) => (!b || Math.hypot(s.x - x, s.y - y) < Math.hypot(b.x - x, b.y - y) ? s : b), null);
}
function release(sim, lot, realm, n, kind) {
  const s = town(sim, realm, lot.at != null ? sim.settlements[lot.at] : null);
  n = Math.min(n, lot.n);
  lot.n -= n;
  if (s) s.pop += n; else tally(sim, 'died', n);
  tally(sim, kind, n);
  return s;
}

// ---- the yearly round --------------------------------------------------------------------------
// everyone who is a townsman, a bondsman or a rebel; used to check that nobody is made or lost unrecorded
export function people(sim) {
  let n = 0;
  for (const s of sim.settlements) if (s.state === 'alive') n += s.pop;
  for (const l of sim.slaves || []) n += l.n;
  for (const r of sim.revolts || []) if (r.state !== 'ended') n += r.n;
  return n;
}
export function year(sim) {
  sim.slaves ||= []; sim.revolts ||= [];
  const before = people(sim), gone = (sim.slaveTally?.died || 0) + (sim.slaveTally?.road || 0);
  step(sim);
  const left = (sim.slaveTally?.died || 0) + (sim.slaveTally?.road || 0) - gone;
  sim.slaveLeak = (sim.slaveLeak || 0) + (people(sim) - before + left);
}
function step(sim) {
  const live = sim.aliveRealms().filter(economic);
  for (const realm of live) { law(sim, realm); realm.labourWant = want(sim, realm); }
  const lots = sim.slaves.filter((l) => l.n >= 1);
  const held = new Map(live.map((r) => [r.id, 0]));
  for (const l of lots) if (held.has(l.holder)) held.set(l.holder, held.get(l.holder) + l.n);
  for (const l of lots) {
    const realm = sim.realms[l.holder];
    if (!economic(realm)) { orphan(sim, l); continue; }
    if (l.at == null || sim.settlements[l.at]?.state !== 'alive' || sim.settlements[l.at].realm !== realm.id) l.at = seat(sim, realm)?.id ?? null;
    if (l.revolt != null && sim.revolts[l.revolt]?.state !== 'ended') continue; // in the hands of the rebels
    lifeOf(sim, l, realm, held);
  }
  for (const realm of live) {
    const mine = lotsOf(sim, realm);
    realm.slaves = mine.reduce((t, l) => t + l.n, 0);
    if (realm.slaves) earn(sim, realm, 'slaves', realm.slaves * (realm.slavery === 'state' ? 0.012 : 0.004));
    if (realm.freeing) { for (const l of mine) release(sim, l, realm, l.n * 0.3 + 1, 'freed'); if (!realm.slaves || realm.slaves < 20) realm.freeing = false; }
  }
  rising(sim, live);
  revolts(sim);
  for (const l of sim.slaves) if (l.n > 0 && l.n < 1 && !(l.revolt != null && sim.revolts[l.revolt]?.state !== 'ended')) { tally(sim, 'died', l.n); l.n = 0; }
  sim.slaves = sim.slaves.filter((l) => l.n >= 1 || (l.revolt != null && sim.revolts[l.revolt]?.state !== 'ended'));
  sim.slaves.forEach((l, i) => { for (const r of sim.revolts) if (r.lot === l.id) r.lot = i; l.id = i; });
}
function orphan(sim, l) { // the holder fell: the captives walk free where they stand
  const s = sim.nearestSettlement((sim.settlements[l.at] || sim.settlements[l.from])?.x ?? 0, (sim.settlements[l.at] || sim.settlements[l.from])?.y ?? 0, (t) => t.race !== 'undead');
  if (s) s.pop += l.n; else tally(sim, 'died', l.n);
  tally(sim, 'freed', l.n); l.n = 0;
}

function lifeOf(sim, l, realm, held) {
  const { rng } = sim;
  const here = sim.settlements[l.at];
  const harsh = realm.slavery === 'state' ? 0.02 : 0.01;
  const dead = Math.min(l.n, Math.round(l.n * (0.035 + harsh + (realm.broke ? 0.015 : 0)) + (l.n > 5 && rng.chance(0.3) ? 1 : 0)));
  l.n -= dead; tally(sim, 'died', dead);
  const wild = here ? ESCAPE.has(sim.world.biome[here.cell]) : false;
  const runaway = Math.round(l.n * (0.01 + (wild ? 0.025 : 0) + (realm.stability < 40 ? 0.01 : 0)));
  if (runaway > 0) {
    const home = sim.realms[l.home];
    const to = home && economic(home) && !atWar(sim, home, realm) ? town(sim, home, here) : null;
    const s = to || town(sim, realm, here);
    if (s) { s.pop += runaway; l.n -= runaway; tally(sim, 'escaped', runaway); }
  }
  const custom = Math.round(l.n * (realm.slavery === 'state' ? 0.005 : 0.01));
  if (custom > 0) release(sim, l, realm, custom, 'freed');
  if (l.fresh && sim.year - l.taken > 8) l.fresh = false;
  if (l.n < 1) return;
  // the home realm may buy its people back
  const home = sim.realms[l.home];
  if (home && economic(home) && home.id !== realm.id && !atWar(sim, home, realm) && rng.chance(0.04) && opinion(sim, home, realm) > -45 && home.treasury > 120) {
    const n = Math.min(l.n, Math.floor(home.treasury * 0.35 / 0.2));
    if (n >= 20) {
      const paid = transferGold(sim, home, realm, n * 0.2, 'ransom');
      const got = Math.min(n, Math.floor(paid / 0.2));
      const s = town(sim, home, here);
      if (s && got > 0) {
        s.pop += got; l.n -= got; tally(sim, 'ransomed', got);
        addOpinion(sim, realm, home, 3);
        if (got >= 250) sim.log({ cat: 'trade', sub: 'ransom', title: `${home.name} buys its people home`, text: `${home.name} paid ${realm.name} ${fmt(paid)} crowns and brought ${fmt(got)} of its own people home from bondage.`, realms: [home.id, realm.id], importance: 2, fields: [['Ransomed', `${fmt(got)} people`], ['Paid', `${fmt(paid)} crowns`], ['Held by', realm.name]] });
      }
    }
  }
  if (l.n < 1 || realm.slavery === 'banned') return;
  // sale
  const surplus = (held.get(realm.id) ?? 0) > realm.labourWant * 0.8;
  let p = (realm.slavery === 'state' ? 0.45 : 0.25) * (realm.broke ? 2 : 1) * (surplus ? 1.8 : 0.7) * (l.fresh ? 1.3 : 1);
  if (!rng.chance(clamp(p, 0, 0.9))) return;
  sell(sim, l, realm, held);
}

function sell(sim, l, realm, held) {
  let best = null;
  for (const r of sim.routes || []) {
    if (r.a !== realm.id && r.b !== realm.id) continue;
    const B2 = sim.realms[r.a === realm.id ? r.b : r.a];
    if (!economic(B2) || B2.slavery === 'banned' || atWar(sim, realm, B2) || (sim.embargoes?.get(r.a * 4096 + r.b) ?? 0) > sim.year) continue;
    if (l.race === 'merfolk' && B2.race !== 'merfolk' && !portsOf(sim, B2).length) continue; // sea folk cannot be taken inland
    const room = B2.labourWant - (held.get(B2.id) ?? 0);
    if (room < 25) continue;
    const price = priceOf(B2, held.get(B2.id) ?? 0);
    const n = Math.min(l.n, Math.round(room), 600);
    const bid = n * price;
    if (B2.slavery === 'state' && B2.treasury < bid + 30) continue;
    if (!best || bid > best.bid) best = { B2, r, n, price, bid };
  }
  if (!best || best.n < 20) return;
  const { B2, r, n, price } = best;
  const road = clamp(0.03 + r.days * 0.0006 + (r.mode === 'sea' ? 0.03 : 0), 0.02, 0.12);
  const lost = Math.round(n * road), arrive = n - lost;
  l.n -= n; tally(sim, 'road', lost); tally(sim, 'sold', arrive);
  const worth = arrive * price;
  const share = realm.slavery === 'state' ? 0.9 : 0.4;
  earn(sim, realm, 'slaves', worth * share);
  if (B2.slavery === 'state') spend(sim, B2, 'slaves', worth, { borrow: false });
  earn(sim, B2, 'tariffs', worth * DUTIES[B2.duty ?? 1].rate);
  const dest = seat(sim, B2);
  sim.slaves.push({ id: sim.slaves.length, n: arrive, race: l.race, home: l.home, holder: B2.id, at: dest?.id ?? null, taken: l.taken, fresh: false, from: l.from, leader: false, resold: (l.resold || 0) + 1 });
  held.set(B2.id, (held.get(B2.id) ?? 0) + arrive); held.set(realm.id, (held.get(realm.id) ?? 0) - n);
  if (arrive >= 300) {
    const home = sim.realms[l.home];
    sim.log({ cat: 'trade', sub: 'slavetrade', title: `Slavers carry ${fmt(arrive)} captives to ${B2.name}`, text: `Merchants bought ${fmt(n)} captives from ${realm.name} and carried them to ${B2.name}, where labour was short. ${fmt(lost)} died on the road.${home && home.alive ? ` They were taken from ${home.name}.` : ''}`, realms: [realm.id, B2.id], importance: 2, fields: [['Seller', realm.name], ['Buyer', B2.name], ['Taken from', home?.name ?? 'a fallen realm'], ['Delivered', fmt(arrive)], ['Died on the road', fmt(lost)], ['Price', `${fmt(worth)} crowns`]] });
  }
}

// ---- revolts ---------------------------------------------------------------------------------
export function pressure(sim, realm, lot) {
  const c = sim.ruler(realm);
  const here = sim.settlements[lot.at];
  const slaves = realm.slaves ?? heldBy(sim, realm), pop = realm.population || 1;
  const places = sim.placesOf(realm);
  const wild = places.length ? places.filter((s) => ESCAPE.has(sim.world.biome[s.cell])).length / places.length : 0;
  const wars = activeWarsOf(sim, realm).length > 0;
  const far = here && sim.capital(realm) && Math.hypot(here.x - sim.capital(realm).x, here.y - sim.capital(realm).y) > 220;
  const stores = places.reduce((t, s) => t + s.stores * s.pop, 0) / (pop || 1);
  const myLots = lotsOf(sim, realm);
  const fresh = myLots.reduce((t, l) => t + (l.fresh ? l.n : 0), 0) / (slaves || 1);
  const home = sim.realms[lot.home];
  const v = {
    outnumber: clamp((slaves / (slaves + pop)) * 5, 0, 1),
    crowded: clamp(lot.n / 1500, 0, 1),
    terrain: clamp(wild * 1.2 + (here && ESCAPE.has(sim.world.biome[here.cell]) ? 0.3 : 0), 0, 1),
    fresh: clamp(fresh, 0, 1),
    absent: wars ? 0.8 : far ? 0.6 : 0.1,
    divided: clamp((realm.legitimacy < 45 ? 0.5 : 0) + (realm.stability < 35 ? 0.3 : 0) + (sim.recall(realm, 'succession', 6) ? 0.4 : 0) + (has(c, 'incompetent') || has(c, 'doddering') ? 0.2 : 0), 0, 1),
    distress: clamp((realm.broke ? 0.5 : 0) + (stores < 0.3 ? 0.4 : 0) + (sim.recall(realm, 'famine', 3) ? 0.4 : 0), 0, 1),
    leader: lot.leader ? 1 : home?.alive && opinion(sim, home, realm) < -20 ? 0.6 : 0.15,
  };
  let P = 0;
  for (const [k, , w] of CONDITIONS) P += v[k] * w;
  P += (realm.slavery === 'state' ? 0.05 : 0) + (has(c, 'cruel') || has(c, 'tyrant') ? 0.05 : 0) + clamp(1 - cover(here || { need: 0 }), 0, 1) * 0.06;
  return { P: clamp(P, 0, 1), v };
}

function rising(sim, live) {
  for (const realm of live) {
    if (!realm.slaves || realm.slaves < 120) continue;
    for (const lot of lotsOf(sim, realm)) {
      if (lot.n < 120 || lot.revolt != null && sim.revolts[lot.revolt]?.state !== 'ended') continue;
      const { P, v } = pressure(sim, realm, lot);
      lot.P = P;
      const start = sim.rng.chance(0.0012 + 0.075 * P * P);
      (sim.revoltLog ||= []).push([P, start ? 1 : 0]);
      if (!start) continue;
      begin(sim, realm, lot, P, v);
      break;
    }
  }
}

function kindOf(sim, realm, lot, P, v) {
  const { rng } = sim;
  if (realm.slavery === 'state' && lot.n >= 300 && (realm.legitimacy < 55 || P > 0.5) && rng.chance(0.35)) return 'mamluk';
  if (v.terrain >= 0.35 && rng.chance(0.5)) return 'palmares';
  if (lot.n >= 450 && P > 0.4 && (realm.legitimacy < 60 || realm.stability < 45 || activeWarsOf(sim, realm).length) && rng.chance(0.5)) return 'zanj';
  return 'spartacus';
}

function begin(sim, realm, lot, P, v) {
  const { rng } = sim;
  const kind = kindOf(sim, realm, lot, P, v);
  const female = rng.chance(0.3);
  let chief = null;
  if (kind === 'mamluk') chief = newCharacter(sim, lot.race, { age: rng.int(26, 44), role: 'ruler', realm: realm.id, house: 'the Purchased' });
  const leader = chief ? { name: chief.name, house: chief.house, race: lot.race, female: chief.female } : { name: sim.namer.personal(lot.race, female), house: kind === 'palmares' ? 'the Free' : sim.namer.house(lot.race), race: lot.race, female };
  const at = sim.settlements[lot.at] || town(sim, realm, null);
  const home = sim.realms[lot.home];
  const backer = home && home.alive && home.id !== realm.id && opinion(sim, home, realm) < -20 ? home : null;
  const top = CONDITIONS.map(([k, label, w]) => [label, v[k] * w]).sort((a, b) => b[1] - a[1]).slice(0, 3).filter((x) => x[1] > 0.03).map((x) => x[0].toLowerCase());
  const cause = sim.causesOf(realm, ['war', 'famine', 'defeat', 'tax', 'bankrupt'], 10);
  const rv = { id: sim.revolts.length, realm: realm.id, lot: lot.id, kind, state: 'rising', n: kind === 'palmares' ? Math.round(lot.n * 0.6) : Math.round(lot.n * 0.8), start: sim.year, at: at?.id ?? null, leader, home: lot.home, backer: backer?.id ?? null, P, age: 0, strength: 0, event: null, peak: 0 };
  rv.peak = rv.n; rv.strength = rv.n * 0.35 * (lot.leader ? 1.3 : 1);
  const label = REVOLTS[kind].label;
  const text = {
    spartacus: `${fmt(lot.n)} bondsmen near ${at?.name ?? realm.name} broke their chains under ${leader.name} ${leader.house}, a captive of ${home?.name ?? 'a lost land'}. The overseers were few, and the rising spread.`,
    zanj: `${leader.name} ${leader.house} led the enslaved of ${at?.name ?? realm.name} against their masters. Whole gangs from the fields and mines followed, and the town fell to them.`,
    palmares: `${fmt(rv.n)} bondsmen slipped away from ${at?.name ?? realm.name} into the wild country under ${leader.name} ${leader.house}, and began to raise a free settlement beyond the reach of ${realm.name}.`,
    mamluk: `The purchased soldiers of ${realm.name}, trained for the crown and never freed, turned on their masters under ${leader.name} ${leader.house}.`,
  }[kind];
  const id = sim.log({
    cat: 'trade', sub: 'revolt', title: `${label} in ${realm.name}`, text: `${text}${backer ? ` ${backer.name}, no friend of ${realm.name}, sent them word and weapons.` : ''}`,
    settlements: at ? [at.id] : [], realms: [realm.id, ...(backer ? [backer.id] : [])], causes: cause, importance: kind === 'spartacus' ? 2 : 3,
    fields: [['Kind', `${label} (like ${REVOLTS[kind].model})`], ['Leader', `${leader.name} ${leader.house}`], ['Rebels', fmt(rv.n)], ['Pressure', `${Math.round(P * 100)}%`], ['Mainly because', top.join('; ') || 'a harsh master'], ['Taken from', home?.name ?? 'a fallen realm']],
  });
  rv.event = id; rv.events = [id];
  sim.revolts.push(rv);
  sim.remember(realm, 'revolt', id);
  realm.stability -= 4; realm.legitimacy -= 2;
  lot.revolt = rv.id;
  if (kind === 'mamluk') mamluk(sim, realm, lot, rv, chief);
  else lot.n -= rv.n;
}

// rebels grow by drawing in other bondsmen and the poor of the town; nobody appears from nowhere
function recruit(sim, rv, realm, want) {
  let got = 0;
  for (const l of lotsOf(sim, realm)) {
    if (l.id === rv.lot || got >= want) continue;
    const take = Math.min(l.n, want - got); l.n -= take; got += take;
  }
  const at = sim.settlements[rv.at];
  if (got < want && at?.state === 'alive') { const take = Math.min(want - got, at.pop * 0.03); at.pop -= take; got += take; }
  rv.n += got; rv.peak = Math.max(rv.peak, rv.n);
  return got;
}
// a town of the realm near the rebels, where freed people settle
function haven(sim, rv, realm) {
  const at = sim.settlements[rv.at];
  return town(sim, realm, at) || (at?.state === 'alive' ? at : null);
}
function finish(sim, rv, text) {
  const at = sim.settlements[rv.at];
  const s = sim.nearestSettlement(at?.x ?? 0, at?.y ?? 0, (t) => t.race !== 'undead');
  if (s) s.pop += rv.n; else tally(sim, 'died', rv.n);
  tally(sim, 'freed', rv.n);
  const lot = sim.slaves[rv.lot]; if (lot) lot.revolt = null;
  rv.n = 0;
  end(sim, rv, 'ended', 'Left to themselves', text);
}

// townsfolk killed in the fighting are counted among the dead
function harm(sim, s, n) { const d = Math.max(0, Math.min(n, s.pop - 40)); s.pop -= d; tally(sim, 'died', d); }

function revolts(sim) {
  for (const rv of sim.revolts) {
    if (rv.state === 'ended') continue;
    const realm = sim.realms[rv.realm];
    if (!economic(realm)) { finish(sim, rv, 'The realm fell, and the rebels were left to themselves.'); continue; }
    rv.age++;
    const at = sim.settlements[rv.at];
    const army = Math.max(10, (realm.soldiers || 0) * 0.22 * (realm.levy ?? 1));
    const backed = rv.backer != null && sim.realms[rv.backer]?.alive ? 1.15 : 1;
    if (rv.kind === 'spartacus') {
      const thin = at ? cover(at) : 1;
      if (rv.age <= 2 && thin < 0.8) recruit(sim, rv, realm, rv.n * (0.5 + (1 - thin) * 0.5));
      rv.strength = rv.n * 0.35 * backed;
      if (at?.state === 'alive') { at.stores = Math.max(0, at.stores - 0.15); harm(sim, at, rv.n * 0.01); at.unrest = Math.min(100, at.unrest + 8); }
      if (rv.age >= 2 && sim.rng.chance(clamp(0.3 + (army / (army + rv.strength)) * 0.55, 0.3, 0.9))) crush(sim, rv, realm, 0.62, `A great army of ${realm.name} caught the rebels in open country and cut them down.`);
    } else if (rv.kind === 'zanj') {
      rv.strength = rv.n * 0.4 * backed;
      if (at) { at.unrest = 100; at.market = 0.3; at.garrison = 0; }
      realm.stability = Math.max(0, realm.stability - 2); realm.legitimacy = Math.max(0, realm.legitimacy - 1.5);
      if (rv.age === 2 && !rv.turned && sim.rng.chance(0.4)) { rv.turned = true; recruit(sim, rv, realm, army * 0.1); realm.soldiers *= 0.97; rv.events.push(sim.log({ cat: 'trade', sub: 'revolt-turn', title: `Soldiers go over to the rebels of ${at?.name ?? realm.name}`, text: `Men sent to put down the rising at ${at?.name ?? realm.name} threw down their spears and joined it.`, settlements: at ? [at.id] : [], realms: [realm.id], importance: 2, fields: [['Rebels', fmt(rv.n)]] })); }
      const crushed = rv.age >= 3 && sim.rng.chance(clamp(0.1 + (army / (army + rv.strength * 1.4)) * 0.3, 0.08, 0.4));
      const won = rv.age >= 5 && (sim.rng.chance(0.12 + (rv.strength / (army + rv.strength)) * 0.12) || rv.age >= 12);
      if (crushed) crush(sim, rv, realm, 0.7, `After years of siege the army of ${realm.name} retook ${at?.name ?? realm.name} street by street.`);
      else if (won) win(sim, rv, realm);
    } else if (rv.kind === 'palmares') {
      rv.strength = rv.n * 0.3;
      const near = at ? sim.settlementsNear(at.x, at.y, 160, (s) => s.realm === realm.id) : [];
      for (const s of near.slice(0, 3)) { s.stores = Math.max(0, s.stores - 0.025); harm(sim, s, s.pop * 0.002); s.unrest = Math.min(100, s.unrest + 1); }
      recruit(sim, rv, realm, rv.n * 0.02);
      if (rv.age >= 3 && sim.rng.chance(0.03 + (army / (army + rv.strength * 3)) * 0.06)) crush(sim, rv, realm, 0.55, `Expeditions of ${realm.name} burned the stockades and hunted the people down.`);
      else if (rv.age >= 8 && !realm.broke && sim.rng.chance(0.05)) settle(sim, rv, realm, `${realm.name} came to terms with the free settlement, granting it its land in return for peace and the return of future runaways.`);
      else if (rv.age >= 40) settle(sim, rv, realm, 'The free settlement outlasted three generations of its neighbours and was at last counted among the common towns.');
    }
  }
}

function end(sim, rv, state, label, text, extra = []) {
  rv.state = 'ended'; rv.end = sim.year; rv.outcome = label;
  const realm = sim.realms[rv.realm], at = sim.settlements[rv.at];
  rv.events.push(sim.log({ cat: 'trade', sub: 'revolt-end', title: `${REVOLTS[rv.kind].label} in ${realm.name} ends`, text, settlements: at ? [at.id] : [], realms: [realm.id], causes: [rv.event], importance: 3, fields: [['Outcome', label], ['Lasted', `${Math.max(1, rv.age)} years`], ['Leader', `${rv.leader.name} ${rv.leader.house}`], ['Most rebels at once', fmt(rv.peak)], ...extra] }));
}
function crush(sim, rv, realm, share, text) {
  const dead = Math.round(rv.n * share), back = rv.n - dead;
  const lot = sim.slaves[rv.lot];
  tally(sim, 'died', dead); tally(sim, 'crushed', dead);
  if (lot && lot.holder === realm.id) lot.n += back;
  else if (back > 0) sim.slaves.push({ id: sim.slaves.length, n: back, race: sim.slaves[rv.lot]?.race ?? 'human', home: rv.home, holder: realm.id, at: rv.at, taken: sim.year, fresh: false, from: rv.at, leader: false });
  if (lot) lot.revolt = null;
  const at = sim.settlements[rv.at]; if (at) { at.market = 1; at.unrest = Math.min(100, at.unrest); }
  realm.stability = Math.min(100, realm.stability + 4); realm.legitimacy += 3;
  rv.n = 0;
  end(sim, rv, 'ended', 'Crushed', `${text} ${fmt(dead)} rebels died; the rest went back to the yoke.`, [['Rebels killed', fmt(dead)], ['Returned to bondage', fmt(back)]]);
}
function win(sim, rv, realm) {
  const lot = sim.slaves[rv.lot];
  const at = haven(sim, rv, realm);
  const freed = rv.n;
  if (at) at.pop += freed; else tally(sim, 'died', freed);
  tally(sim, 'freed', freed);
  if (lot) lot.revolt = null;
  rv.n = 0;
  const all = lotsOf(sim, realm); let more = 0;
  for (const l of all) { const g = Math.round(l.n * 0.6); if (g > 0 && at) { l.n -= g; at.pop += g; more += g; tally(sim, 'freed', g); } }
  realm.legitimacy = Math.max(0, realm.legitimacy - 12);
  if (sim.rng.chance(0.5)) { realm.slavery = 'banned'; realm.slaveLaw = sim.year; realm.freeing = true; } else if (realm.slavery === 'state') { realm.slavery = 'tolerated'; realm.slaveLaw = sim.year; }
  const at2 = sim.settlements[rv.at]; if (at2) { at2.market = 1; at2.unrest = 30; }
  end(sim, rv, 'ended', 'Won freedom', `${rv.leader.name} ${rv.leader.house} held ${at?.name ?? realm.name} until ${realm.name} was forced to bargain. The rebels were freed and given leave to stay.${realm.slavery === 'banned' ? ` The court banned slavery.` : ''}`, [['Freed', fmt(freed + more)], ['Law afterwards', LAWS[realm.slavery].label]]);
}
function settle(sim, rv, realm, text) {
  const at = haven(sim, rv, realm);
  if (at) at.pop += rv.n; else tally(sim, 'died', rv.n);
  tally(sim, 'freed', rv.n);
  const n = rv.n; rv.n = 0;
  const lot = sim.slaves[rv.lot]; if (lot) lot.revolt = null;
  end(sim, rv, 'ended', 'Survived by treaty', text, [['Free people', fmt(n)]]);
}
function mamluk(sim, realm, lot, rv, leader) {
  const c = sim.ruler(realm);
  const old = c ? `${titleFor(realm, c)} ${fullName(c)}` : 'the throne';
  if (c) { if (sim.rng.chance(0.6)) kill(sim, c, 'slave soldiers'); else c.role = 'exile'; }
  crown(sim, realm, leader);
  realm.legitimacy = 40; realm.stability = clamp(realm.stability - 10, 0, 100);
  const freed = rv.n; const s = town(sim, realm, sim.capital(realm));
  if (s) s.pop += freed; else tally(sim, 'died', freed);
  tally(sim, 'freed', freed); lot.n -= freed; lot.revolt = null; rv.n = 0;
  end(sim, rv, 'ended', 'Seized the throne', `The slave soldiers ${rv.leader.name} had led seized the palace of ${realm.name}. ${old} was cast down and ${fullName(leader)}, once a captive, was crowned.`, [['Deposed', old], ['New ruler', fullName(leader)]]);
}
