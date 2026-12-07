// The realm's purse: taxes, upkeep, debts, the ruler's way with money, and the darker ways a court
// fills its coffers (plunder, ransom, slaves and raiders in disguise).
// Every crown that moves through `earn` or `spend` lands in the year's ledger (`realm.book`).
import { clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { hands } from './demography.js';
import { temperOf } from './rulers.js';
import { activeWarsOf, atWar } from './war.js';
import { grievance, addOpinion, opinion } from './diplomacy.js';
import { fullName, titleFor, kill } from './realms.js';
import { grace, level, TECH, FAITH } from './crafts.js';
import { magesOf } from './mages.js';
import { portsOf, hasNavy } from './logistics.js';

export const MAX_TREASURY = 4000;
const TAX0 = 0.0028; // crowns a year from each pair of working hands at a fair rate
const PAY = 0.02; // a soldier's yearly pay
const CHEST = 0.03; // what each soldier costs a year on campaign
const HULL = 0.25; // a ship's yearly upkeep

// unrest: added to each town every year (unrest eases by a tenth a year, so it settles near ten times this)
export const TAXES = [
  { key: 'light', label: 'Light', rate: 0.65, unrest: -0.5, stores: 0, text: 'Low dues: content towns, a thin treasury.' },
  { key: 'fair', label: 'Fair', rate: 1, unrest: 0, stores: 0, text: 'The customary dues.' },
  { key: 'heavy', label: 'Heavy', rate: 1.35, unrest: 1.5, stores: 0.02, text: 'A third more than custom: grumbling towns and thinner granaries.' },
  { key: 'crushing', label: 'Crushing', rate: 1.75, unrest: 3.8, stores: 0.06, text: 'Nearly double the custom: angry towns, empty granaries and the risk of revolt.' },
];

export const INCOME = { rites: 'Rite offerings', pilgrims: 'Pilgrims’ offerings', tax: 'Taxes', tolls: 'Road tolls', trade: 'Trade taxes', tariffs: 'Tariffs', grain: 'Grain sold', levies: 'Guild levies and fines', mines: 'Mines', tribute: 'Tribute and reparations', plunder: 'Plunder', ransom: 'Ransoms', slaves: 'Slaves sold', brigands: 'Masked raiders', hire: 'Hired out', loans: 'Borrowed', other: 'Other' };
export const OUTGO = { rites: 'Rites and feasts', relic: 'Buying back relics', army: 'Soldiers’ pay', war: 'War chest', levy: 'Recruiting', navy: 'Fleet', posts: 'Frontier posts', forts: 'Forts and walls', court: 'Court', works: 'Public works', festivals: 'Festivals', gifts: 'Gifts and relief', roads: 'Roads and tunnels', tribute: 'Tribute and reparations', grain: 'Grain bought', slaves: 'Slaves bought', ransom: 'Ransoms', mercs: 'Hired swords', patrol: 'Patrols', craft: 'Workshops, lore and mages', interest: 'Interest', repay: 'Debts repaid', plundered: 'Lost to plunder', other: 'Other' };

// public works, one more level each time a court pays for one
export const WORKS = ['Granaries', 'Paved roads and bridges', 'Market hall', 'Aqueduct and cisterns', 'Schools and hospices'];
export const worksOf = (s) => WORKS.slice(0, s.works || 0);
const maxWorks = (s) => Math.min(WORKS.length, s.tier + 1 + (s.capital ? 1 : 0));

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const has = (c, k) => !!c?.traits?.includes(k);
const sumOf = (c, table) => (c?.traits || []).reduce((t, k) => t + (table[k] || 0), 0);
const economic = (r) => r.alive && r.race !== 'undead';
const tally = (c, k) => { if (c?.tally) c.tally[k] = (c.tally[k] || 0) + 1; };

// ---- the ledger ------------------------------------------------------------------------
function book(sim, realm) {
  if (!realm.book || realm.book.year !== sim.year) realm.book = { year: sim.year, in: {}, out: {} };
  return realm.book;
}
export function earn(sim, realm, kind, v) {
  if (!(v > 0)) return 0;
  const b = book(sim, realm);
  b.in[kind] = (b.in[kind] || 0) + v;
  realm.treasury = Math.min(MAX_TREASURY, realm.treasury + v);
  return v;
}
// pays from the coffers, borrows what is missing if lenders allow, and notes what went unpaid
export function spend(sim, realm, kind, v, { borrow = true } = {}) {
  if (!(v > 0)) return 0;
  const b = book(sim, realm);
  b.out[kind] = (b.out[kind] || 0) + v;
  const cash = Math.min(Math.max(0, realm.treasury), v);
  realm.treasury -= cash;
  let rest = v - cash;
  if (rest > 0 && borrow) {
    const loan = Math.min(rest, creditRoom(realm));
    if (loan > 0) { realm.debt = (realm.debt || 0) + loan; b.in.loans = (b.in.loans || 0) + loan; rest -= loan; }
  }
  if (rest > 0) { b.unpaid = (b.unpaid || 0) + rest; b.out[kind] -= rest; }
  return v - rest;
}
// hands money from one realm to another (tribute, ransom, gifts)
export function transferGold(sim, from, to, v, kindOut, kindIn = kindOut) {
  const paid = spend(sim, from, kindOut, v, { borrow: kindOut === 'ransom' });
  earn(sim, to, kindIn, paid);
  return paid;
}

// ---- the ruler's way with money ------------------------------------------------------------
const SAVE = { thrifty: 0.25, shrewd: 0.12, diligent: 0.1, cautious: 0.1, wise: 0.1, temperate: 0.08, just: 0.04, spendthrift: -0.42, maniac: -0.3, incompetent: -0.2, alcoholic: -0.12, gullible: -0.12, slothful: -0.08, proud: -0.05, doddering: -0.15 };
const LAVISH = { spendthrift: 0.55, generous: 0.25, proud: 0.15, ambitious: 0.08, philanderer: 0.1, alcoholic: 0.1, idealist: 0.08, thrifty: -0.25, greedy: -0.2, cautious: -0.08 };
// how carefully the court keeps its accounts, 0 (reckless) to 1 (careful)
export function prudence(sim, realm) {
  const c = sim.ruler(realm);
  if (!c?.traits) return 0.5;
  const t = temperOf(sim, realm);
  if (c.council || t !== c.temper) return 0.62; // a council or a regency keeps the purse closed
  return clamp(0.15 + c.wisdom * 0.7 + sumOf(c, SAVE), 0, 1);
}
// how freely it spends once the bills are paid, 0 (stingy) to 1 (lavish)
export function lavishness(sim, realm) {
  const c = sim.ruler(realm);
  if (!c?.traits) return 0.3;
  const t = temperOf(sim, realm);
  if (c.council || t !== c.temper) return 0.2;
  return clamp(0.25 + (0.5 - c.greed) * 0.3 + sumOf(c, LAVISH) + (c.mood === 'builder' ? 0.15 : c.mood === 'revel' ? 0.3 : 0), 0, 1);
}
export const prudenceWord = (p) => (p >= 0.7 ? 'Careful' : p >= 0.5 ? 'Steady' : p >= 0.3 ? 'Careless' : 'Reckless');
export const lavishWord = (l) => (l >= 0.7 ? 'Lavish' : l >= 0.45 ? 'Open-handed' : l >= 0.22 ? 'Measured' : 'Stingy');

// lenders judge a court by its revenue, its legitimacy and whether it paid them before
export function creditLimit(realm) {
  if (realm.race === 'undead' || (realm.defaulted != null && realm.defaulted > (realm.bookYear ?? 0) - 30)) return 0;
  return Math.max(0, (realm.revenue || 0) * 3 * clamp((realm.legitimacy ?? 60) / 70, 0.3, 1.2) * (realm.stability < 25 ? 0.5 : 1) + (realm.guildCredit || 0));
}
export const creditRoom = (realm) => Math.max(0, creditLimit(realm) - (realm.debt || 0));
const interestRate = (sim, realm) => 0.08 + Math.max(0, 60 - realm.legitimacy) * 0.0015 + (has(sim.ruler(realm), 'shrewd') ? -0.02 : 0);

// can the court pay for something without breaking its own rule of thumb?
export function afford(sim, realm, cost) {
  if (!economic(realm)) return realm.treasury >= cost;
  const P = prudence(sim, realm);
  if (realm.treasury - cost >= (realm.upkeep || 0) * P * 1.5) return true;
  // the careless borrow for what they want
  return P < 0.35 && cost <= realm.treasury + creditRoom(realm) * 0.6;
}

// ---- the yearly budget -------------------------------------------------------------------
export function budget(sim) {
  for (const realm of sim.aliveRealms()) {
    if (!economic(realm)) continue;
    realm.tax ??= 1; realm.levy ??= 1; realm.debt ??= 0; realm.broke ??= 0;
    realm.bookYear = sim.year;
    const places = sim.placesOf(realm);
    if (!places.length) continue;
    book(sim, realm);
    const t = temperOf(sim, realm);
    const wars = activeWarsOf(sim, realm).length;
    // prices climb when granaries are bare, when the coin is debased and in wartime
    let stores = 0, pop = 0, base = 0;
    for (const s of places) { stores += s.stores * s.pop; pop += s.pop; base += hands(s) * (1 + 0.04 * (s.works || 0)) * (1 - Math.min(0.3, (s.detached || 0) * 0.02)); } // a place long cut off sends less to the crown
    stores /= pop || 1;
    realm.price = clamp(1 + Math.max(0, 0.35 - stores) * 1.2 + ((realm.debased || 0) > sim.year ? 0.3 : 0) + (wars ? 0.08 : 0), 0.85, 2.2);
    realm.taxBase = base;

    // income
    const skim = 1 - realm.corruption / 220;
    const tithe = 1 - 0.09 * level(realm, FAITH); // the clergy takes its share before the crown sees it
    earn(sim, realm, 'tax', base * TAX0 * TAXES[realm.tax].rate * skim * t.income * tithe);
    earn(sim, realm, 'trade', realm.trade.size * 3 * (1 + 0.4 * grace(sim, realm, 'sky')) * ((realm.debased || 0) > sim.year ? 0.7 : 1));
    for (const s of places) {
      s.unrest = clamp(s.unrest + TAXES[realm.tax].unrest - (s.works || 0) * 0.25, 0, 100);
      s.stores = clamp(s.stores - TAXES[realm.tax].stores + (s.works ? 0.01 : 0), 0, 1);
    }

    // upkeep, owed whatever the ruler would rather do
    const price = realm.price;
    const ports = realm.race === 'merfolk' ? 0 : realm.ships || 0;
    const posts = places.filter((s) => s.type === 'post').length, forts = places.filter((s) => s.type === 'fort').length;
    const lavish = lavishness(sim, realm);
    const thrift = 1.05 - 0.16 * level(realm, TECH); // good tools make soldiers and walls cheaper to keep
    const gifted = magesOf(sim, realm);
    const bills = [
      ['army', (realm.soldiers || 0) * PAY * price * thrift * (realm.horde ? 0.5 : 1)],
      ['war', wars ? (realm.soldiers || 0) * CHEST * price * Math.min(2, wars) : 0],
      ['navy', ports * HULL * price],
      ['posts', (posts * 2 + forts * 3) * price * thrift],
      ['craft', (places.length * 0.9 * level(realm, TECH) + gifted.reduce((n, c) => n + (c.mage.great ? 7 : 3), 0)) * price * (1 + (realm.craftDrag || 0))],
      ['court', (4 + places.length * 0.8) * price * (1 + realm.corruption / 100 + lavish * 0.6) - Math.min(0, t.gold)],
      ['interest', realm.debt * interestRate(sim, realm)],
    ];
    realm.upkeep = bills.reduce((a, b) => a + b[1], 0);
    for (const [k, v] of bills) spend(sim, realm, k, v);
    const b = realm.book;
    realm.revenue = (b.in.tax || 0) + (b.in.trade || 0) + (b.in.tariffs || 0) + (b.in.grain || 0) + (realm.mined || 0);
    realm.mined = 0;

    // empty coffers: the soldiers go unpaid and the realm suffers for it
    const short = (b.unpaid || 0) / Math.max(1, realm.upkeep);
    if (b.unpaid > 0.5) {
      realm.broke++; tally(sim.ruler(realm), 'broke');
      realm.levy = Math.max(0.4, realm.levy - 0.15 * Math.min(1, short) - 0.03); // unpaid soldiers desert
      realm.stability -= 8 * Math.min(1, short) + 1; realm.legitimacy -= 5 * Math.min(1, short);
      if (wars) realm.exhaustion = Math.min(60, realm.exhaustion + 4 + 10 * Math.min(1, short));
      for (const s of places) if (s.works && sim.rng.chance(0.08 * Math.min(1, short))) s.works--;
      if (realm.broke === 1 && !sim.recall(realm, 'bankrupt', 15)) bankrupt(sim, realm, short);
    } else if (realm.broke) {
      if (realm.broke >= 3 && sim.recall(realm, 'bankrupt', 40)) recovered(sim, realm);
      realm.broke = 0;
    }
    taxPolicy(sim, realm);
    if (realm.broke >= 2) crisis(sim, realm);
    army(sim, realm, wars);
    spending(sim, realm, places);
  }
  ransoms(sim);
  brigands(sim);
}

const cite = (sim, realm) => sim.causesOf(realm, ['war', 'defeat', 'festival', 'famine', 'plague', 'disaster', 'tax'], 15);
function bankrupt(sim, realm, short) {
  const c = sim.ruler(realm);
  const wars = activeWarsOf(sim, realm);
  const why = wars.length ? `the cost of the ${wars[0].name}` : realm.debt > (realm.revenue || 1) * 2 ? 'debts that had outgrown the revenue' : (realm.book.out.festivals || 0) + (realm.book.out.works || 0) > 0 || has(c, 'spendthrift') ? 'a court that spent beyond its means' : 'revenue too small for the soldiers it keeps';
  const id = sim.log({
    cat: 'economy', sub: 'bankrupt', title: `The treasury of ${realm.name} is empty`,
    text: `The coffers of ${realm.name} ran dry and the lenders would give no more, brought low by ${why}. Soldiers went unpaid and began to desert.`,
    realms: [realm.id], causes: cite(sim, realm), importance: 3,
    fields: [['Unpaid', `${Math.round(Math.min(1, short) * 100)}% of the year’s bills`], ['Debts', `${fmt(realm.debt)} crowns`], ['Taxes', TAXES[realm.tax].label], ['Ruler', c ? `${titleFor(realm, c)} ${fullName(c)}` : 'None'], ['Keeps the purse', `${prudenceWord(prudence(sim, realm))}, ${lavishWord(lavishness(sim, realm)).toLowerCase()}`]],
  });
  sim.remember(realm, 'bankrupt', id);
}
function recovered(sim, realm) {
  sim.log({ cat: 'economy', sub: 'recovery', title: `${realm.name} pays its way again`, text: `After ${realm.broke} lean years ${realm.name} can again pay its soldiers and its creditors.`, realms: [realm.id], causes: [sim.recall(realm, 'bankrupt', 20)?.event], importance: 1, fields: [['Debts', `${fmt(realm.debt)} crowns`], ['Taxes', TAXES[realm.tax].label]] });
}

// ---- taxes: the wise adjust early and a little, the foolish late and too much -------------------
function taxPolicy(sim, realm) {
  const c = sim.ruler(realm);
  if (!c?.traits) return;
  const P = prudence(sim, realm);
  const up = realm.upkeep || 1;
  const income = realm.revenue || 0;
  const net = income - up;
  const wars = activeWarsOf(sim, realm).length > 0;
  const harsh = has(c, 'greedy') || has(c, 'tyrant') || c.greed > 0.78;
  const kind = has(c, 'generous') || has(c, 'merciful') || has(c, 'just');
  const floor = harsh ? (has(c, 'greedy') ? 2 : 1) : 0;
  const ceiling = kind && !realm.broke ? 2 : 3;
  let want = realm.tax;
  if (P >= 0.45) {
    if (net < 0 && realm.treasury < up * (1 + 2 * P)) want = Math.min(realm.tax + 1, wars || realm.broke ? 3 : 2);
    else if (net > up * 0.25 && realm.treasury > up * (1.5 + 3 * P)) want = realm.tax - 1;
    if (realm.tax === 3 && !wars && !realm.broke && net > 0) want = Math.min(want, 2); // crushing dues are for emergencies only
    if (realm.unrest > 34 && realm.tax >= 2 && !realm.broke) want = Math.min(want, realm.tax - 1);
    if (kind && realm.tax > 1 && realm.treasury > up * 2) want = Math.min(want, realm.tax - 1);
  } else {
    // the careless notice only when the coffers are already bare, then overreact
    if (realm.broke || (realm.treasury < up * 0.5 && net < up * 0.1)) want = realm.tax + (P < 0.25 || harsh ? 2 : 1);
    else if (net > up * 0.5 && realm.treasury > up * 3 && sim.rng.chance(0.08 + P * 0.25)) want = realm.tax - 1;
  }
  if (harsh && realm.treasury < MAX_TREASURY * 0.9) want = Math.max(want, floor);
  want = clamp(Math.round(want), 0, ceiling);
  if (want === realm.tax || (!realm.broke && sim.year - (realm.taxSet ?? -9) < 3)) return;
  const was = realm.tax;
  realm.tax = want; realm.taxSet = sim.year;
  const rose = want > was;
  if (!(rose ? want === 3 : was === 3)) return; // the chronicle notes only crushing taxes and their end
  const who = `${titleFor(realm, c)} ${fullName(c)}`;
  const why = realm.broke ? 'with the coffers empty' : wars ? 'to pay for the war' : rose ? (harsh ? 'because there is never enough' : 'to balance the accounts') : 'as the treasury filled again';
  const id = sim.log({
    cat: 'economy', sub: rose ? 'tax' : 'relief', title: rose ? `${realm.name} raises ${TAXES[want].label.toLowerCase()} taxes` : `${realm.name} eases its taxes`,
    text: rose ? `${who} raised the dues of every town ${why}. Taxes are now ${TAXES[want].label.toLowerCase()}.${want === 3 ? ' The commoners will not bear it for long.' : ''}` : `${who} lowered the dues ${why}. Taxes are now ${TAXES[want].label.toLowerCase()}.`,
    realms: [realm.id], causes: rose ? [sim.recall(realm, 'bankrupt', 20)?.event, ...activeWarsOf(sim, realm).map((w) => w.event)].filter((e) => e != null).slice(0, 2) : [], importance: rose ? 2 : 1,
    fields: [['Taxes', `${TAXES[was].label} to ${TAXES[want].label}`], ['Treasury', `${fmt(realm.treasury)} crowns`], ['Debts', `${fmt(realm.debt)} crowns`], ['Keeps the purse', prudenceWord(P)]],
  });
  if (rose) sim.remember(realm, 'tax', id);
}

// ---- when the money runs out for good: debase the coin or refuse the lenders ------------------
function crisis(sim, realm) {
  const c = sim.ruler(realm);
  if (!c?.traits) return;
  const P = prudence(sim, realm);
  const who = `${titleFor(realm, c)} ${fullName(c)}`;
  if ((realm.debased || 0) <= sim.year && (P < 0.4 || has(c, 'greedy') || has(c, 'incompetent')) && sim.rng.chance(0.3)) {
    realm.debased = sim.year + 15;
    const gain = earn(sim, realm, 'other', (realm.taxBase || 0) * TAX0 * 0.6);
    realm.corruption = Math.min(100, realm.corruption + 5);
    sim.log({ cat: 'economy', sub: 'debase', title: `${realm.name} debases its coin`, text: `${who} had the mints mix lead into the silver. The crown paid its debts in bad coin, and prices began to climb.`, realms: [realm.id], causes: [sim.recall(realm, 'bankrupt', 20)?.event], importance: 2, fields: [['Gained at once', `${fmt(gain)} crowns`], ['Effect', 'Prices up for 15 years; trade earns less']] });
    return;
  }
  if (realm.debt > creditLimit(realm) * 0.9 && realm.debt > 30 && (has(c, 'tyrant') || has(c, 'cruel') || has(c, 'greedy') || has(c, 'proud') || realm.broke >= 4) && sim.rng.chance(0.3)) {
    const debt = realm.debt;
    realm.debt = 0; realm.defaulted = sim.year; realm.legitimacy -= 10; realm.stability -= 6;
    sim.log({ cat: 'economy', sub: 'default', title: `${realm.name} refuses to pay its debts`, text: `${who} declared the crown’s debts void and had the chief lenders thrown out of the capital. No banker will lend to ${realm.name} for a generation.`, realms: [realm.id], causes: [sim.recall(realm, 'bankrupt', 20)?.event], importance: 2, fields: [['Debts cancelled', `${fmt(debt)} crowns`], ['Effect', 'No loans for 30 years; legitimacy falls']] });
  }
}

// ---- soldiers kept under arms: more in danger and war, fewer when they cannot be paid -------------
function army(sim, realm, wars) {
  const t = temperOf(sim, realm);
  const neigh = sim.adj.get(realm.id);
  const hostile = neigh && [...neigh.keys()].some((id) => sim.realms[id].alive && opinion(sim, realm, sim.realms[id]) < -25);
  const P = prudence(sim, realm);
  let target = clamp((wars ? 1.15 : hostile ? 1.06 : 1) * (0.9 + 0.1 * Math.min(1.6, t.war)), 0.7, 1.25);
  if (realm.broke || (realm.treasury < (realm.upkeep || 0) && P > 0.5 && (realm.revenue || 0) < (realm.upkeep || 0))) target *= 0.85; // a careful court cuts before it must
  if (realm.levy > target + 0.02) { realm.levy = Math.max(target, realm.levy - 0.05); return; }
  if (realm.levy >= target - 0.02) return;
  const step = Math.min(0.06, target - realm.levy);
  const cost = (realm.soldiers || 0) / realm.levy * step * 0.5 * realm.price;
  if (afford(sim, realm, cost) || (wars && realm.treasury > cost)) { spend(sim, realm, 'levy', cost); realm.levy += step; }
}

// ---- spending what is left: public works, festivals and paying off debts -----------------------
function spending(sim, realm, places) {
  const { rng } = sim;
  const P = prudence(sim, realm), L = lavishness(sim, realm);
  const t = temperOf(sim, realm);
  const up = realm.upkeep || 1;
  const reckless = L > 0.7 || P < 0.25;
  let spare = reckless ? realm.treasury - up * 0.3 + (has(sim.ruler(realm), 'spendthrift') ? creditRoom(realm) * 0.4 : 0) : realm.treasury - up * (0.8 + 3 * P);
  if (realm.debt > 0 && P > 0.45 && realm.treasury > up * 2) {
    const repay = Math.min(realm.debt, (realm.treasury - up * 2) * P * 0.5);
    spend(sim, realm, 'repay', repay, { borrow: false }); realm.debt -= repay; spare -= repay;
  }
  if (spare <= 5) return;
  let purse = spare * (0.05 + 0.38 * L + 0.08 * P); // the wise invest steadily
  for (let k = 0; k < 2 && purse > 5; k++) {
    const towns = places.filter((s) => s.type === 'town' && (s.works || 0) < maxWorks(s));
    const options = [
      { kind: 'works', w: towns.length ? t.build * (0.5 + 1.2 * P) : 0 },
      { kind: 'festival', w: (sim.year - (realm.feted ?? -99) >= 4 ? 1 : 0) * (L * 1.3 + (realm.stability < 45 ? 0.6 : 0) + (sim.ruler(realm)?.mood === 'revel' ? 1 : 0) + 0.1) * (1.3 - P) },
    ];
    const pick = rng.weighted(options, (o) => o.w);
    if (!pick || pick.w <= 0) return;
    if (pick.kind === 'works') {
      const s = rng.weighted(towns, (q) => (q.pop * (q.capital ? 1.5 : 1)) / ((q.works || 0) + 1) ** 2);
      const cost = 30 * ((s.works || 0) + 1) ** 1.5 * (1 + s.tier * 0.3) * realm.price;
      if (cost > purse * 1.6 && !reckless) return;
      spend(sim, realm, 'works', cost); purse -= cost;
      s.works = (s.works || 0) + 1; sim.version.places++; tally(sim.ruler(realm), 'works');
      if (s.works === WORKS.length || (s.capital && s.works >= 3)) {
        const c = sim.ruler(realm);
        sim.log({ cat: 'economy', sub: 'works', title: `${WORKS[s.works - 1]} for ${s.name}`, text: `${c ? `${titleFor(realm, c)} ${fullName(c)}` : `The court of ${realm.name}`} paid for ${WORKS[s.works - 1].toLowerCase()} at ${s.name}. The town can feed more people and pays more in tax.`, settlements: [s.id], realms: [realm.id], importance: 1, fields: [['Cost', `${fmt(cost)} crowns`], ['Public works', worksOf(s).join(', ')]] });
      }
    } else {
      const cost = (8 + realm.population * 0.0005) * realm.price * (1 + 2 * L);
      if (cost > purse * 2 && !reckless) return;
      spend(sim, realm, 'festivals', cost); purse -= cost;
      realm.feted = sim.year;
      realm.stability = Math.min(100, realm.stability + 2 + 3 * L); realm.legitimacy = Math.min(100, realm.legitimacy + 2);
      for (const s of places) s.unrest *= 0.88;
      const c = sim.ruler(realm);
      if (c?.stress) c.stress = Math.max(0, c.stress - 8);
      if (cost > 60 && !sim.recall(realm, 'festival', 12)) {
        const id = sim.log({ cat: 'economy', sub: 'festival', title: `A great festival in ${realm.name}`, text: `${c ? `${titleFor(realm, c)} ${fullName(c)}` : 'The court'} held ${rng.pick(['a midsummer fair with free bread and ale', 'a festival of the harvest gods', 'games and races in the capital', 'a jubilee with tournaments and fireworks', 'a feast for every town'])}. ${cost > realm.treasury ? 'The bill was left for later.' : 'The people cheered.'}`, realms: [realm.id], settlements: [realm.capital], importance: 1, fields: [['Cost', `${fmt(cost)} crowns`], ['Effect', 'Stability and legitimacy up; towns calmer']] });
        sim.remember(realm, 'festival', id);
      }
    }
  }
}

// ---- spoils of war --------------------------------------------------------------------------
// what a raid, a capture or a sack brings home; part comes out of the loser's treasury
export function plunder(sim, A, D, t, kind) {
  if (!economic(A)) return 0;
  const rich = 1 + (t.works || 0) * 0.15 + t.tier * (kind === 'sack' ? 0.4 : 0.3);
  const town = t.pop * (kind === 'sack' ? 0.012 : kind === 'take' ? 0.004 : 0.0025) * rich;
  const vault = economic(D) ? Math.min(D.treasury, kind === 'raid' ? Math.min(25, D.treasury * 0.03) : t.capital ? D.treasury * (kind === 'sack' ? 0.35 : 0.25) : D.treasury * 0.05) : 0;
  if (vault > 0) spend(sim, D, 'plundered', vault, { borrow: false });
  if (kind === 'sack') { t.stores *= 0.4; if (t.works) t.works--; }
  return Math.round(earn(sim, A, 'plunder', town + vault));
}

// some peoples and rulers sell the captured; the merciful and just will not
const SLAVING = { orc: 0.75, beastman: 0.4, lizardfolk: 0.55, human: 0.3, dwarf: 0.15, gnome: 0.1, elf: 0.08, fae: 0.05, birdman: 0.2, merfolk: 0.25, undead: 0 };
export function slaverChance(sim, A) {
  const c = sim.ruler(A);
  if (!economic(A)) return 0;
  const k = c?.traits ? 0.4 + c.cruelty * 0.8 + c.greed * 0.5 : 1;
  const soft = has(c, 'merciful') || has(c, 'just') ? 0.15 : 1;
  return clamp((SLAVING[A.race] ?? 0.2) * k * soft * (A.broke ? 1.5 : 1), 0, 0.95);
}
// carries off part of a town; the captives become a lot held by the captor (see slavery.js), and the crown
// is paid a bounty at once. Returns what was taken, or null.
export function enslave(sim, A, D, t, share) {
  if ((A.slavery ?? 'tolerated') === 'banned' || !sim.rng.chance(slaverChance(sim, A)) || t.race === 'undead') return null;
  if (t.race === 'merfolk' && A.race !== 'merfolk' && !portsOf(sim, A).length) return null; // sea folk cannot be held inland
  const n = Math.round(Math.min(t.pop - 20, t.pop * share));
  if (n < 10) return null;
  t.pop -= n;
  const gold = earn(sim, A, 'slaves', n * 0.012);
  A.enslaved = (A.enslaved || 0) + n;
  sim.slavesSold = (sim.slavesSold || 0) + n;
  (sim.slaves ||= []).push({ id: sim.slaves.length, n, race: t.race, home: D.id, holder: A.id, at: null, taken: sim.year, fresh: true, from: t.id, leader: sim.rng.chance(0.18) });
  if (D.alive) { const g = grievance(sim, D, A, 10 + Math.min(20, n / 200), 'enslaved'); g.year = sim.year; }
  return { n, gold: Math.round(gold) };
}

// ---- prisoners of rank, held for ransom --------------------------------------------------------
export function capture(sim, ch, from, by, eventId) {
  ch.captive = { by: by.id, from: from.id, year: sim.year, event: eventId };
  if (from.ruler === ch.id) tally(ch, 'captive');
  if (from.generals) from.generals = from.generals.filter((i) => i !== ch.id);
  (sim.captives ||= []).push(ch.id);
}
const ransomOf = (sim, ch) => {
  const from = sim.realms[ch.captive.from];
  return Math.round(from.ruler === ch.id ? 150 + from.population * 0.004 + from.treasury * 0.3 : 40 + ch.martial * 80 + (from.population || 0) * 0.0006);
};
function ransoms(sim) {
  if (!sim.captives?.length) return;
  const { rng } = sim;
  sim.captives = sim.captives.filter((id) => {
    const ch = sim.chars[id];
    const q = ch.captive;
    if (!q) return false;
    const from = sim.realms[q.from], by = sim.realms[q.by];
    if (!ch.alive || !from.alive || !by.alive) { ch.captive = null; return false; }
    if (sim.age(ch) >= ch.deathAge) { kill(sim, ch, `old age, a prisoner of ${by.name}`); ch.captive = null; return false; }
    const ruler = from.ruler === ch.id;
    const ask = ransomOf(sim, ch);
    const payer = sim.ruler(from);
    // a crown pays for its own head; a general is ransomed if the court values the commander more than the gold
    const will = ruler ? 0.75 : clamp(0.45 * (has(payer, 'paranoid') || has(payer, 'insecure') ? 0.3 : 1) * (has(payer, 'greedy') || has(payer, 'thrifty') ? 0.5 : 1) * (has(payer, 'generous') ? 1.5 : 1), 0.05, 0.9);
    const years = sim.year - q.year;
    const free = (how) => {
      ch.captive = null;
      if (!ruler && ch.role !== 'ruler') { from.generals = from.generals || []; if (!from.generals.includes(id)) from.generals.push(id); }
      return how;
    };
    const who = `${ruler ? titleFor(from, ch) : 'General'} ${fullName(ch)}`;
    if (years >= 1 && (from.treasury + creditRoom(from) >= ask || (ruler && from.treasury >= ask * 0.6)) && rng.chance(will)) {
      const paid = transferGold(sim, from, by, ask, 'ransom');
      free();
      sim.log({ cat: 'economy', sub: 'ransom', title: `${from.name} ransoms ${who}`, text: `${by.name} released ${who}, taken in battle in year ${q.year}, for ${fmt(paid)} crowns.${paid > from.revenue ? ` It was more than ${from.name} earns in a year.` : ''}`, realms: [by.id, from.id], causes: [q.event], importance: ruler ? 3 : 2, fields: [['Captive', who], ['Held by', by.name], ['Ransom', `${fmt(paid)} crowns`], ['Years held', String(years)]] });
      return false;
    }
    if (years >= 4 && rng.chance(0.35)) {
      const keeper = sim.ruler(by);
      if ((keeper?.cruelty ?? 0.5) > 0.72 || has(keeper, 'bloodthirsty')) {
        kill(sim, ch, `execution by ${by.name}, the ransom unpaid`); ch.captive = null;
        const id = sim.log({ cat: 'economy', sub: 'captive', title: `${by.name} puts ${who} to death`, text: `No ransom came from ${from.name}, and ${keeper ? fullName(keeper) : by.name} had the prisoner executed.`, realms: [by.id, from.id], causes: [q.event], importance: ruler ? 3 : 2, fields: [['Captive', who], ['Years held', String(years)]] });
        const g = grievance(sim, from, by, 30, 'captive'); g.event = id; g.year = sim.year;
        return false;
      }
      free();
      sim.log({ cat: 'economy', sub: 'captive', title: `${by.name} frees ${who} without ransom`, text: `Tired of feeding a prisoner no one would pay for, ${by.name} sent ${who} home.`, realms: [by.id, from.id], causes: [q.event], importance: 1, fields: [['Captive', who], ['Years held', String(years)]] });
      addOpinion(sim, from, by, 6);
      return false;
    }
    return true;
  });
}

// ---- bandits and pirates in a ruler's secret pay ------------------------------------------------
function brigands(sim) {
  const { rng } = sim;
  for (const A of sim.aliveRealms()) {
    if (!economic(A) || A.horde) continue;
    const c = sim.ruler(A);
    if (!c?.traits || c.council) continue;
    const motive = (A.broke ? 1 : 0) + (has(c, 'greedy') ? 0.5 : 0) + (c.greed > 0.72 ? 0.4 : 0) + (c.cruelty > 0.72 ? 0.25 : 0) - (has(c, 'just') || has(c, 'merciful') ? 0.6 : 0);
    if (motive <= 0.3 || !rng.chance(0.02 * motive)) continue;
    const neigh = sim.adj.get(A.id);
    const sea = hasNavy(A) && portsOf(sim, A).length > 0;
    const pool = sim.aliveRealms().filter((V) => V !== A && economic(V) && (neigh?.has(V.id) || (sea && portsOf(sim, V).length && V.trade.size)) && !atWar(sim, A, V)
      && (A.alliance == null || A.alliance !== V.alliance) && V.overlord !== A.id && A.overlord !== V.id && opinion(sim, A, V) < 15 && V.treasury > 60);
    const V = rng.weighted(pool, (o) => o.treasury + o.trade.size * 80);
    if (!V) continue;
    const pirates = sea && portsOf(sim, V).length > 0 && (!neigh?.has(V.id) || rng.chance(0.5));
    const take = Math.min(150, V.treasury * 0.06 + V.trade.size * 6 + 10);
    spend(sim, V, 'plundered', take, { borrow: false });
    const got = Math.round(earn(sim, A, 'brigands', take * 0.8));
    for (const s of sim.placesOf(V)) if (s.foe === A.id || s.port) s.unrest = Math.min(100, s.unrest + 3);
    A.masked = (A.masked || 0) + 1;
    const vr = sim.ruler(V);
    const exposed = rng.chance(clamp(0.22 + (has(vr, 'shrewd') || has(vr, 'paranoid') ? 0.2 : 0) + ((V.sightUntil || 0) > sim.year ? 0.3 : 0) - (has(c, 'shrewd') ? 0.1 : 0) + A.masked * 0.05, 0.05, 0.8));
    const who = pirates ? 'pirates' : 'bandits';
    const id = sim.log({
      cat: 'economy', sub: 'brigands',
      title: exposed ? `${A.name} is caught paying ${who} to rob ${V.name}` : `${who[0].toUpperCase()}${who.slice(1)} plague ${pirates ? 'the sea lanes of' : 'the roads of'} ${V.name}`,
      text: exposed ? `The ${who} who robbed the ${pirates ? 'ships' : 'merchants'} of ${V.name} turned out to be soldiers of ${A.name} in disguise. ${vr ? fullName(vr) : V.name} swore revenge.` : `Masked ${who} robbed the ${pirates ? 'ships' : 'caravans'} of ${V.name} of ${fmt(take)} crowns. No one in ${V.name} knew that ${titleFor(A, c)} ${fullName(c)} had sent them.`,
      realms: [V.id, A.id], importance: exposed ? 2 : 1,
      fields: [['Taken', `${fmt(take)} crowns`], ['In the pay of', `${A.name}${exposed ? '' : ` (unknown to ${V.name})`}`], ['Why', A.broke ? 'An empty treasury' : 'Greed']],
    });
    if (exposed) { const g = grievance(sim, V, A, 30, 'brigands'); g.event = id; g.year = sim.year; addOpinion(sim, V, A, -15); }
  }
}

// ---- war, weighed against the purse --------------------------------------------------------------
// a careful court will not start a war it cannot pay for; a reckless one does not ask
export function warPurse(sim, realm) {
  if (!economic(realm)) return 1;
  const need = (realm.soldiers || 0) * CHEST * (realm.price || 1) * 3 + 30;
  const chest = Math.max(0, realm.treasury) + creditRoom(realm);
  const P = prudence(sim, realm);
  return clamp(1 - P * 0.5 * (1 - Math.min(1, chest / need)), 0.5, 1) * (realm.broke && P >= 0.4 ? 0.75 : 1) * (1 - (realm.guildPeace || 0));
}
