// Stage 10, first part: goods, trade between realms, tariffs, grain sales and guilds.
// A town makes goods from its land, its workers and the three crafts (`output` in crafts.js).
// Each realm adds them up, keeps what it needs and sells the rest along routes to realms that lack them.
// People are not moved here; the slave trade lives in slavery.js.
import { clamp } from '../core/rng.js';
import { B, isWaterBiome } from '../gen/constants.js';
import { RESOURCES } from '../gen/features.js';
import { temperOf } from './rulers.js';
import { atWar } from './war.js';
import { opinion, addOpinion, grievance } from './diplomacy.js';
import { envoy } from './logistics.js';
import { fullName, titleFor } from './realms.js';
import { level, grace, FAITH } from './crafts.js';
import { aroundCell } from './settlements.js';
import { riskOf, loot } from './lawless.js';
import { horrorLoss } from './apex.js';
import { earn, spend, TAXES, prudence } from './finance.js';

// base: crowns a unit fetches at a fair price; need: units a person uses in a year
export const GOODS = {
  grain: { name: 'Grain', base: 0.3, need: 0, text: 'The staple. Only the surplus left in the granaries is sold; famine makes it dear.' },
  fish: { name: 'Fish', base: 0.21, need: 0.004, text: 'Sea fish need a coast and a port or fishing village; river and lake fish make a smaller catch.' },
  salt: { name: 'Salt', base: 0.48, need: 0.0035, text: 'Keeps food. Comes from the sea shore or from salt mines. Without it granaries spoil.' },
  timber: { name: 'Timber', base: 0.18, need: 0.007, text: 'From forests, which can be felled bare.' },
  hides: { name: 'Hides and wool', base: 0.24, need: 0.011, text: 'From herds on grassland, steppe, hills and cold country; furs from the north.' },
  horses: { name: 'Horses', base: 0.9, need: 0.0018, text: 'Bred on open plains. Armies and carts need them.' },
  metals: { name: 'Metals', base: 0.6, need: 0.0005, text: 'From the mines a realm works. A realm that keeps many soldiers needs more.' },
  luxuries: { name: 'Luxuries', base: 1.5, need: 0.0012, text: 'Spice, pearls, amber, gems and herbs. Light and valuable, they travel far.' },
};
export const GOOD_KEYS = Object.keys(GOODS).filter((k) => k !== 'grain');
export const DUTIES = [
  { key: 'free', label: 'Free', rate: 0, text: 'No tariff: goods flow freely.' },
  { key: 'low', label: 'Low', rate: 0.05, text: 'A small charge on goods entering the realm.' },
  { key: 'high', label: 'High', rate: 0.11, text: 'A heavy charge: fewer loads come, and some are smuggled.' },
  { key: 'bar', label: 'Prohibitive', rate: 0.2, text: 'Meant to keep foreign goods out. Traffic falls hard and smuggling thrives.' },
];

const GRAIN = 0.03; // crowns for a load of grain at a fair price
const has = (c, k) => !!c?.traits?.includes(k);
const economic = (r) => r.alive && r.race !== 'undead';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const MINERAL = new Set(['iron', 'copper', 'silver', 'gold', 'mithril', 'coal', 'obsidian', 'marble']);
const LUXURY = new Set(['spice', 'pearls', 'amber', 'herbs', 'gems']);
const SEA = (b) => b === B.DEEP || b === B.OCEAN || b === B.SHALLOW || b === B.REEF;

// ---- what a place is next to (worked out once) -----------------------------------
function setting(sim, s) {
  if (s.set) return s.set;
  if (!sim._rivers) { sim._rivers = new Set(); for (const r of sim.feat.rivers) for (const c of r.cells) sim._rivers.add(c); }
  const b = sim.world.biome;
  const f = {}; let n = 0, sea = 0, fresh = 0;
  aroundCell(s.cell, 2, (i) => {
    n++; f[b[i]] = (f[b[i]] || 0) + 1;
    if (SEA(b[i])) sea++; else if (b[i] === B.LAKE || sim._rivers.has(i)) fresh++;
  });
  const share = (...ks) => ks.reduce((t, k) => t + (f[k] || 0), 0) / n;
  s.set = {
    coast: sea > 0 || !!s.port, fresh: fresh > 0,
    herd: share(B.GRASS, B.STEPPE, B.SAVANNA, B.HIGHLAND) + share(B.HILLS) * 0.7 + share(B.TAIGA, B.TUNDRA) * 0.4,
    horse: share(B.STEPPE) + share(B.GRASS) * 0.4 + share(B.SAVANNA) * 0.6,
    wood: share(B.FOREST, B.TAIGA, B.JUNGLE, B.ANCIENT) + share(B.ENCHANTED) * 0.5 + share(B.MANGROVE) * 0.3,
    lush: share(B.JUNGLE, B.MANGROVE) * 0.12 + share(B.ENCHANTED) * 0.08,
  };
  return s.set;
}

// ---- production of one town ---------------------------------------------------------
export function produce(sim, s, realm) {
  const k = setting(sim, s), out = s.output || 0;
  const wrecked = clamp(1 - sim.blight[s.cell] * 0.8 - sim.scorch[s.cell] * 0.35 - (s.damage || 0), 0.15, 1);
  const base = out * wrecked * (s.market ?? 1);
  const g = { fish: 0, salt: 0, timber: 0, hides: 0, horses: 0, metals: 0, luxuries: 0 };
  const sea = realm.race === 'merfolk';
  if (k.coast || sea) {
    g.fish = base * (s.port || sea ? 0.36 : 0.18) * (1 + 0.1 * grace(sim, realm, 'sea'));
    g.salt = s.pop * GOODS.salt.need * 3; // sea salt is a shore trade
  } else if (k.fresh) g.fish = base * 0.08;
  g.timber = base * 1.1 * k.wood * (1 - (s.cut || 0)) * (1 + 0.06 * grace(sim, realm, 'nature'));
  g.hides = base * 0.72 * k.herd * (1 + 0.06 * grace(sim, realm, 'nature'));
  g.horses = base * 0.24 * k.horse;
  g.luxuries = base * k.lush * 3;
  if (realm.race !== 'elf' && realm.race !== 'fae') {
    aroundCell(s.cell, 3, (i) => {
      const r = sim.resourceByCell.get(i);
      if (!r || r.amount <= 0 || sim.owner[i] !== s.realm) return;
      if (MINERAL.has(r.kind)) g.metals += 55 * (1 + 0.1 * grace(sim, realm, 'forge'));
      else if (r.kind === 'salt') g.salt += 70;
      else if (LUXURY.has(r.kind)) g.luxuries += r.kind === 'gems' ? 18 : 24;
      else if (r.kind === 'furs') g.hides += 12;
      else if (r.kind === 'horses') g.horses += 9;
      else if (r.kind === 'timber') g.timber += 8;
      else if (r.kind === 'fish' && k.coast) g.fish += 9;
    });
  }
  return g;
}

// ---- tariffs, by the ruler -----------------------------------------------------------
function dutyFor(sim, realm) {
  const c = sim.ruler(realm), t = temperOf(sim, realm);
  let d = 1;
  if (t.trade >= 1.3 || has(c, 'shrewd')) d = 0;
  else if (t.trade < 0.9 || has(c, 'bigot')) d = 2;
  if (has(c, 'greedy') || has(c, 'tyrant')) d = Math.max(d, 2);
  if (realm.broke && prudence(sim, realm) >= 0.4) d = Math.min(3, d + 1);
  if (realm.guildPeace > 0.12) d = Math.max(0, d - 1);
  return d;
}

// ---- trade routes between realms, refreshed every few years ------------------------------
function routes(sim) {
  if (sim.routes && sim.year % 5 !== 0) {
    sim.routes = sim.routes.filter((r) => economic(sim.realms[r.a]) && economic(sim.realms[r.b]));
    return sim.routes;
  }
  const live = sim.aliveRealms().filter(economic);
  const list = [], seen = new Set();
  for (const A of live) {
    const ca = sim.capital(A) || sim.placesOf(A)[0];
    if (!ca) continue;
    const near = live.filter((B2) => B2 !== A).map((B2) => { const c = sim.capital(B2) || sim.placesOf(B2)[0]; return [B2, c ? Math.hypot(c.x - ca.x, c.y - ca.y) : 1e9]; })
      .filter((p) => p[1] < 1500).sort((p, q) => p[1] - q[1] || p[0].id - q[0].id).slice(0, 4);
    for (const [B2] of near) {
      const key = A.id < B2.id ? A.id * 4096 + B2.id : B2.id * 4096 + A.id;
      if (seen.has(key)) continue;
      seen.add(key);
      const e = envoy(sim, A, B2);
      if (e && e.days <= 110) list.push({ a: Math.min(A.id, B2.id), b: Math.max(A.id, B2.id), days: e.days, mode: e.mode, path: e.path, volume: 0, value: 0 });
    }
  }
  sim.routes = list.sort((p, q) => p.days - q.days || p.a - q.a || p.b - q.b);
  return sim.routes;
}

const embargoed = (sim, a, b) => (sim.embargoes?.get(a < b ? a * 4096 + b : b * 4096 + a) ?? 0) > sim.year;

// ---- the yearly round -----------------------------------------------------------------
export function year(sim) {
  const live = sim.aliveRealms().filter(economic);
  sim.tradeLedger = { moved: 0, lost: 0, received: 0, smuggled: 0 };
  for (const realm of live) market(sim, realm);
  for (const r of routes(sim)) { r.volume = 0; r.value = 0; }
  flows(sim);
  for (const realm of live) { wholesale(sim, realm); settleUp(sim, realm); }
  guilds(sim, live);
  embargoes(sim, live);
}

function market(sim, realm) {
  const mk = { prod: {}, need: {}, price: {}, imp: {}, exp: {}, in: 0, out: 0, margin: 0, grainIn: 0, grainOut: 0 };
  for (const k of GOOD_KEYS) { mk.prod[k] = 0; mk.imp[k] = 0; mk.exp[k] = 0; }
  const places = sim.placesOf(realm);
  let pop = 0;
  for (const s of places) {
    pop += s.pop;
    s.goods = produce(sim, s, realm);
    for (const k of GOOD_KEYS) mk.prod[k] += s.goods[k];
  }
  const army = (realm.soldiers || 0) + 0;
  for (const k of GOOD_KEYS) mk.need[k] = pop * GOODS[k].need + (k === 'metals' ? army * 0.008 : k === 'horses' ? army * 0.004 : 0) + (k === 'luxuries' ? places.filter((s) => s.tier >= 2).length * 3 : 0);
  if (realm.race === 'merfolk') mk.need.salt = 0;
  for (const k of GOOD_KEYS) mk.price[k] = GOODS[k].base * clamp(Math.pow((mk.need[k] + 1) / (mk.prod[k] + 1), 0.8), 0.55, 2.8);
  mk.pop = pop;
  // grain: what stands in granaries above the reserve, and what hungry towns lack
  const reserve = 0.55 + 0.3 * prudence(sim, realm);
  mk.reserve = reserve; mk.grainSurplus = 0; mk.grainWant = 0;
  for (const s of places) {
    if (s.type === 'fort') continue;
    if (s.stores > reserve + 0.1) mk.grainSurplus += (s.stores - reserve) * s.pop * 0.5;
    else if (s.stores < 0.35) mk.grainWant += (0.5 - s.stores) * s.pop * 0.5;
  }
  mk.price.grain = GOODS.grain.base * clamp(1.5 - (places.reduce((t, s) => t + s.stores * s.pop, 0) / (pop || 1)) * 1.2, 0.6, 2.6);
  realm.mk = mk;
  realm.duty = realm.duty == null || (sim.year + realm.id) % 5 === 0 ? dutyFor(sim, realm) : realm.duty;
}

function flows(sim) {
  const L = sim.tradeLedger;
  for (const route of sim.routes) {
    const A = sim.realms[route.a], B2 = sim.realms[route.b];
    if (!economic(A) || !economic(B2) || atWar(sim, A, B2) || embargoed(sim, A.id, B2.id)) continue;
    const speed = (route.mode === 'sea' ? 1.45 : 1) * 70 / (route.days + 25);
    const danger = riskOf(sim, route); // bandits and pirates take a share of what travels the route (stage 11)
    const loss = clamp(0.012 + route.days * 0.0004 + (route.mode === 'sea' ? 0.012 : 0), 0.01, 0.08) + danger + horrorLoss(sim, route);
    for (const [S, D] of [[A, B2], [B2, A]]) {
      const traffic = clamp(1 - 1.4 * DUTIES[D.duty].rate - 0.8 * (DUTIES[S.duty].rate * 0.5), 0.3, 1) * clamp(0.6 + opinion(sim, S, D) / 60, 0.5, 1.15);
      const smuggleShare = D.duty >= 2 ? 0.28 : 0;
      for (const k of GOOD_KEYS) {
        if (S.mk.exp[k] >= S.mk.prod[k]) continue;
        const spare = S.mk.prod[k] - S.mk.need[k] * 1.05 - S.mk.exp[k];
        const lack = D.mk.need[k] * 0.95 - D.mk.prod[k] - D.mk.imp[k];
        if (spare <= 1 || lack <= 1) continue;
        const room = 160 * speed;
        let v = Math.min(spare, lack, room * traffic);
        const cut = Math.min(spare, lack, room) - v;
        let smug = Math.min(cut * smuggleShare, spare - v, lack - v);
        if (!(v > 0.5)) continue;
        const sent = v + smug;
        const got = sent * (1 - loss);
        const price = (S.mk.price[k] + D.mk.price[k]) / 2;
        const worth = v * price, dark = smug * price;
        S.mk.exp[k] += sent; D.mk.imp[k] += got;
        S.mk.out += worth; D.mk.in += worth;
        S.mk.margin += Math.max(0, D.mk.price[k] - S.mk.price[k]) * got * 0.5 + worth * 0.04;
        D.smuggled = (D.smuggled || 0) + dark;
        L.moved += sent; L.received += got; L.lost += sent - got; L.smuggled += smug;
        if (danger > 0) loot(sim, route, sent * danger * price);
        route.volume += sent; route.value += worth + dark;
        // the crown's share: a trade tax on both ends, and a tariff on what comes in
        earn(sim, S, 'trade', worth * 0.03 * TAXES[S.tax ?? 1].rate);
        earn(sim, D, 'trade', worth * 0.03 * TAXES[D.tax ?? 1].rate);
        earn(sim, D, 'tariffs', worth * DUTIES[D.duty].rate);
        if (k === 'timber') for (const s of sim.placesOf(S)) if (s.goods?.timber > 1) s.cut = Math.min(0.8, (s.cut || 0) + (sent / Math.max(1, S.mk.prod.timber)) * 0.01 * (s.goods.timber / 40));
      }
    }
    grain(sim, A, B2, route, speed, loss);
  }
}

// a good harvest is sold, and hungry realms with money buy it
function grain(sim, A, B2, route, speed, loss) {
  const L = sim.tradeLedger;
  for (const [S, D] of [[A, B2], [B2, A]]) {
    if (S.mk.grainSurplus < 5 || D.mk.grainWant < 5) continue;
    const price = (S.mk.price.grain + D.mk.price.grain) / 2;
    const cap = 260 * speed;
    const loads = Math.min(S.mk.grainSurplus, D.mk.grainWant, cap, Math.max(0, D.treasury - 20) / (price * GRAIN * 3));
    if (loads < 5) continue;
    const cost = loads * GRAIN * price * 3; // hungry buyers pay dear
    spend(sim, D, 'grain', cost, { borrow: false });
    earn(sim, S, 'grain', cost * 0.93); // merchants keep the rest
    S.mk.margin += cost * 0.07;
    // lower the stores of the sellers, raise the hungriest towns of the buyer
    take(sim, S, loads); const got = loads * (1 - loss);
    give(sim, D, got);
    S.mk.grainSurplus -= loads; D.mk.grainWant -= got;
    S.mk.grainOut += loads; D.mk.grainIn += got; S.mk.out += cost; D.mk.in += cost;
    L.moved += loads; L.received += got; L.lost += loads - got;
    route.volume += loads; route.value += cost;
    if (got > 400 && D.mk.grainIn === got && !sim.recall(D, 'grainhelp', 12)) {
      sim.log({ cat: 'trade', sub: 'grain', title: `${S.name} feeds ${D.name}`, text: `Merchants carried ${fmt(got)} loads of grain from the full granaries of ${S.name} to the hungry towns of ${D.name}, which paid ${fmt(cost)} crowns for it.`, realms: [S.id, D.id], importance: 1, fields: [['Seller', S.name], ['Buyer', D.name], ['Price', `${fmt(cost)} crowns`], ['Route', `${Math.round(route.days)} days${route.mode === 'sea' ? ' by sea' : ''}`]] });
      sim.remember(D, 'grainhelp', sim.events.length - 1);
      addOpinion(sim, S, D, 2);
    }
  }
}
function take(sim, realm, loads) {
  let left = loads;
  const towns = sim.placesOf(realm).filter((s) => s.type !== 'fort' && s.stores > realm.mk.reserve + 0.1).sort((a, b) => b.stores - a.stores || a.id - b.id);
  for (const s of towns) {
    const f = Math.min(s.stores - realm.mk.reserve, left / (s.pop * 0.5 + 1));
    s.stores -= f; left -= f * (s.pop * 0.5);
    if (left <= 1) break;
  }
}
function give(sim, realm, loads) {
  let left = loads;
  const towns = sim.placesOf(realm).filter((s) => s.type !== 'fort' && s.stores < 0.5).sort((a, b) => a.stores - b.stores || a.id - b.id);
  for (const s of towns) {
    const f = Math.min(0.5 - s.stores, left / (s.pop * 0.5 + 1));
    s.stores += f; left -= f * (s.pop * 0.5);
    if (left <= 1) break;
  }
}

// grain nobody asked for after the routes are served goes to merchants at a wholesale price
function wholesale(sim, realm) {
  const mk = realm.mk;
  const loads = mk.grainSurplus * 0.5;
  if (loads < 5) return;
  take(sim, realm, loads);
  const pay = loads * GRAIN * mk.price.grain * 0.6;
  earn(sim, realm, 'grain', pay);
  mk.grainOut += loads; mk.out += pay; mk.grainSurplus -= loads;
}

// salt keeps the granaries; a realm without it sees food spoil
function settleUp(sim, realm) {
  const mk = realm.mk;
  const have = (k) => mk.prod[k] + mk.imp[k] - mk.exp[k];
  mk.short = {};
  for (const k of GOOD_KEYS) if (mk.need[k] > 1) mk.short[k] = clamp(1 - have(k) / mk.need[k], 0, 1);
  realm.saltShort = mk.short.salt || 0;
  if (realm.saltShort > 0.2) {
    const loss = 0.05 * realm.saltShort;
    for (const s of sim.placesOf(realm)) if (s.type !== 'fort') s.stores = Math.max(0, s.stores - loss);
    realm.stability -= 0.8 * realm.saltShort;
    if (realm.saltShort > 0.75 && !sim.recall(realm, 'salt', 150)) {
      const id = sim.log({ cat: 'trade', sub: 'salt', title: `${realm.name} runs short of salt`, text: `With no salt works of its own and no merchants bringing it, the stores of ${realm.name} began to spoil. Meat and fish rotted in the granaries and the people grumbled.`, realms: [realm.id], importance: 2, fields: [['Salt supply', `${Math.round((1 - realm.saltShort) * 100)}% of need`], ['Remedy', 'Trade with a coastal realm or take a salt mine']] });
      sim.remember(realm, 'salt', id);
    }
  }
  // ordinary goods that are short lower the realm's wealth a little; luxuries make the court content
  if ((mk.short.metals || 0) > 0.4) realm.craftDrag = 0.1; else realm.craftDrag = 0;
  const lux = clamp(1 - (mk.short.luxuries ?? 0), 0, 1);
  realm.stability += (lux - 0.5) * 0.25;
  realm.mkValue = mk.in + mk.out;
}

// ---- guilds ------------------------------------------------------------------------------
const GUILD_NAMES = ['Weavers', 'Salters', 'Shipwrights', 'Vintners', 'Smiths', 'Spicers', 'Carters', 'Furriers', 'Masons', 'Brewers', 'Dyers', 'Chandlers', 'Coopers', 'Mercers', 'Glassmakers'];
function guilds(sim, live) {
  const { rng } = sim;
  for (const realm of live) {
    const mk = realm.mk, places = sim.placesOf(realm);
    const c = sim.ruler(realm);
    const homes = places.filter((s) => s.guild);
    // new guilds in large, rich towns on a road or a coast
    if (homes.length < Math.max(1, Math.floor(places.length / 3)) && (mk.in + mk.out > 40 || places.some((s) => s.port))) {
      const cand = places.filter((s) => !s.guild && s.tier >= 2 && (s.port || s.capital || mk.in + mk.out > 120) && !(s.banned && sim.year - s.banned < 25));
      if (cand.length && rng.chance(0.035)) {
        const s = rng.pick(cand);
        s.guild = { name: `${rng.pick(GUILD_NAMES)} of ${s.name}`, wealth: 30, power: 0.1, founded: sim.year, stance: 0 };
        sim.log({ cat: 'trade', sub: 'guild', title: `The ${s.guild.name} is founded`, text: `Merchants and craftsmen of ${s.name} bound themselves into a guild to hold prices, train apprentices and lend to the crown.`, settlements: [s.id], realms: [realm.id], importance: 1, fields: [['Town', s.name], ['Realm', realm.name]] });
      }
    }
    // the year's trade profit lands with the guilds of the realm, by size
    const gs = places.filter((s) => s.guild);
    const totalPop = gs.reduce((t, s) => t + s.pop, 0) || 1;
    let credit = 0, peace = 0;
    for (const s of gs) {
      const g = s.guild;
      const gain = (mk.margin * 0.4 * s.pop) / totalPop + (s.port ? 3 : 1) + s.pop * 0.0003;
      g.wealth = g.wealth * 0.93 + gain;
      earn(sim, realm, 'trade', gain * 0.05); // dues
      g.power = clamp(g.wealth / 500, 0, 1.6);
      // how the ruler treats it
      const kind = has(c, 'shrewd') || has(c, 'wise') || has(c, 'just') || has(c, 'generous') ? 1 : 0;
      const hard = has(c, 'greedy') || has(c, 'tyrant') || realm.broke ? 1 : 0;
      g.stance = hard ? -1 : kind ? 1 : 0;
      if (g.stance === 1) { g.wealth *= 1.03; realm.corruption = Math.min(100, realm.corruption + 0.12); }
      if (g.stance === -1 && g.wealth > 80 && rng.chance(0.12)) { // squeezed for a loan that is not repaid
        const take2 = g.wealth * 0.22; g.wealth -= take2; earn(sim, realm, 'levies', take2); s.unrest = Math.min(100, s.unrest + 3);
      }
      const crush = (has(c, 'tyrant') || has(c, 'paranoid') || has(c, 'proud')) && g.power > 0.9 && rng.chance(0.012);
      const faithful = level(realm, FAITH) > 0.45 && (has(c, 'pious') || temperOf(sim, realm).mission > 1.3) && g.power > 0.45 && rng.chance(0.03 * level(realm, FAITH));
      if (crush || faithful) {
        const seized = g.wealth * (crush ? 0.7 : 0.4);
        earn(sim, realm, 'levies', seized);
        const who = c ? `${titleFor(realm, c)} ${fullName(c)}` : realm.name;
        sim.log({
          cat: 'trade', sub: crush ? 'crush' : 'heresy', title: crush ? `${realm.name} crushes the ${g.name}` : `Heresy trial against the ${g.name}`,
          text: crush ? `${who} grew afraid of the wealth and voice of the ${g.name} and had its masters arrested and its coffers seized. Trade in ${s.name} withered.` : `The clergy of ${realm.name} accused the masters of the ${g.name} of usury and idolatry. ${who} let the trial go ahead; the guild was fined and cowed.`,
          settlements: [s.id], realms: [realm.id], importance: 2, fields: [['Seized', `${fmt(seized)} crowns`], ['Town', s.name], ['Guild left', crush ? 'None: dissolved' : 'Humbled']],
        });
        s.unrest = Math.min(100, s.unrest + 12);
        if (crush) { s.market = 0.8; s.banned = sim.year; delete s.guild; continue; }
        g.wealth *= 0.45; g.power = clamp(g.wealth / 500, 0, 1.6);
      }
      credit += g.wealth * 0.4; peace += g.power * 0.07;
    }
    realm.guildCredit = credit; realm.guildPeace = clamp(peace, 0, 0.25);
    for (const s of places) if (s.market != null && s.market < 1) s.market = Math.min(1, s.market + 0.02);
    for (const s of places) if (s.cut) s.cut = Math.max(0, s.cut - 0.01);
  }
}

// ---- embargoes -------------------------------------------------------------------------------
function embargoes(sim, live) {
  sim.embargoes ??= new Map();
  for (const [k, until] of sim.embargoes) if (until <= sim.year) sim.embargoes.delete(k);
  for (const route of sim.routes) {
    const A = sim.realms[route.a], B2 = sim.realms[route.b];
    if (!economic(A) || !economic(B2) || embargoed(sim, A.id, B2.id) || atWar(sim, A, B2)) continue;
    for (const [S, V] of [[A, B2], [B2, A]]) {
      if (opinion(sim, S, V) > -35 || route.value < 15 || !sim.rng.chance(0.005)) continue;
      const c = sim.ruler(S);
      if (has(c, 'merciful') || has(c, 'just') || has(c, 'timid')) continue;
      sim.embargoes.set(route.a * 4096 + route.b, sim.year + 8 + sim.rng.int(0, 8));
      const g = grievance(sim, V, S, 7, 'embargo'); g.year = sim.year;
      const id = sim.log({ cat: 'trade', sub: 'embargo', title: `${S.name} bars its ports to ${V.name}`, text: `Relations had soured so far that ${S.name} forbade its merchants to deal with ${V.name}. Caravans and ships turned back and both treasuries felt it.`, realms: [S.id, V.id], importance: 2, fields: [['Embargo by', S.name], ['Against', V.name], ['Trade lost', `${fmt(route.value)} crowns a year`]] });
      sim.remember(V, 'embargo', id);
      break;
    }
  }
}
