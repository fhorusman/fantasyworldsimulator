// Stage 10 checks: goods, trade, tariffs, grain, guilds, slavery and revolts. node test/trade.mjs [seeds] [years]
// Inland realms make no sea fish and get salt only from mines; goods and people are conserved; tax, tariffs and
// grain show in treasuries; slaves are traded between realms; revolts occur and rise with their conditions.
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { GW } from '../src/gen/constants.js';

const seeds = (process.argv[2] || '7,42,99').split(',').map(Number), years = Number(process.argv[3] || 300);
let fails = 0;
const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) fails++; };
const total = { moved: 0, lost: 0, received: 0 }, income = { trade: 0, tariffs: 0, grain: 0, slaves: 0, levies: 0 };
const subs = {}, kinds = {}, laws = {}, fish = { bad: 0, towns: 0 }, salt = { bad: 0, towns: 0 };
const shortYears = { inland: [0, 0], coastal: [0, 0] };
const ledgerGap = [];
let leak = 0, people = 0, held = 0, resold = 0, tally = { died: 0, road: 0, escaped: 0, freed: 0, ransomed: 0, sold: 0, crushed: 0 };
let badRace = 0, lots = 0, revoltLog = [], rev = 0, ended = 0, outcomes = {};
let hashes = [];

const run = (seed, yrs, deep) => {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < yrs; y++) {
    sim.tick();
    const L = sim.tradeLedger;
    if (deep) {
      total.moved += L.moved; total.lost += L.lost; total.received += L.received;
      ledgerGap.push(Math.abs(L.moved - L.lost - L.received));
      for (const r of sim.aliveRealms()) {
        if (r.race === 'undead' || !r.book) continue;
        for (const k of Object.keys(income)) income[k] += r.book.in[k] || 0;
        if (sim.year % 10 === 0 && r.mk && r.race !== 'merfolk') {
          const places = sim.placesOf(r);
          const inland = places.every((s) => !s.set?.coast);
          shortYears[inland ? 'inland' : 'coastal'][0] += (r.saltShort || 0) > 0.2 ? 1 : 0; shortYears[inland ? 'inland' : 'coastal'][1]++;
        }
      }
      if (sim.year % 25 === 0) for (const s of sim.aliveSettlements()) {
        if (!s.goods || s.race === 'undead' || sim.realms[s.realm].race === 'merfolk') continue;
        fish.towns++; salt.towns++;
        if (!s.set.coast && !s.set.fresh && s.goods.fish > 0) fish.bad++; // sea fish inland
        if (!s.set.coast && s.goods.salt > 0) { // salt inland only from a mine
          let mine = false;
          for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
            const c = s.cell + dy * GW + dx, r = sim.resourceByCell.get(c);
            if (r?.kind === 'salt') mine = true; // goods are made early in the year, so a mine may since have run dry or changed hands
          }
          if (!mine) salt.bad++;
        }
      }
    }
  }
  return sim;
};

for (const seed of seeds) {
  const t0 = Date.now();
  const sim = run(seed, years, true);
  console.log(`seed ${seed}: ${sim.events.length} records, ${((Date.now() - t0) / years).toFixed(0)} ms a year`);
  for (const e of sim.events) if (e.cat === 'trade') subs[e.sub] = (subs[e.sub] || 0) + 1;
  leak += Math.abs(sim.slaveLeak || 0);
  for (const k of Object.keys(tally)) tally[k] += sim.slaveTally?.[k] || 0;
  for (const l of sim.slaves || []) { lots++; held += l.n; if (l.resold) resold++; if (l.race === 'undead') badRace++; const h = sim.realms[l.holder]; if (l.race === 'merfolk' && h.race !== 'merfolk' && !(sim.placesOf(h).some((s) => s.port))) badRace++; }
  for (const r of sim.aliveRealms()) if (r.race !== 'undead') laws[r.slavery] = (laws[r.slavery] || 0) + 1;
  for (const r of sim.revolts || []) { rev++; kinds[r.kind] = (kinds[r.kind] || 0) + 1; if (r.state === 'ended') { ended++; outcomes[r.outcome] = (outcomes[r.outcome] || 0) + 1; } }
  revoltLog.push(...(sim.revoltLog || []));
  people += (sim.history.at(-1)?.living || 0);
}

check(Math.max(...ledgerGap) < 1e-6, `goods are conserved in transit: ${Math.round(total.moved)} sent, ${Math.round(total.lost)} lost on the road, ${Math.round(total.received)} received`);
check(fish.bad === 0, `no sea fish inland (${fish.towns} towns sampled)`);
check(salt.bad === 0, `inland towns get local salt only from mines (${salt.towns} towns sampled)`);
const rate = (a) => (a[1] ? a[0] / a[1] : 0);
check(rate(shortYears.inland) > rate(shortYears.coastal), `salt is short more often inland (${(rate(shortYears.inland) * 100).toFixed(0)}% of realm-decades) than on the coast (${(rate(shortYears.coastal) * 100).toFixed(0)}%)`);
check(income.trade > 0 && income.tariffs > 0 && income.grain > 0, `trade tax, tariffs and grain sales reach treasuries (last-year samples: ${Math.round(income.trade)}, ${Math.round(income.tariffs)}, ${Math.round(income.grain)} crowns)`);
check(income.slaves > 0, `slave sales and labour pay the crown (${Math.round(income.slaves)} crowns)`);
check(leak < 1 + 0.001 * people, `people are conserved by the slave trade (net drift ${leak.toFixed(2)} among about ${Math.round(people / seeds.length)} living)`);
check(tally.sold > 0 && resold > 0, `slaves are traded between realms (${Math.round(tally.sold)} delivered, ${resold} lots changed hands)`);
check(tally.died > 0 && tally.escaped > 0 && tally.freed > 0 && tally.ransomed > 0, `deaths, escapes, freedom and ransom occur (${Object.entries(tally).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')})`);
check(badRace === 0, 'no undead are enslaved and no sea folk are held inland');
check(Object.keys(laws).length >= 2, `slavery laws differ across realms (${JSON.stringify(laws)})`);
check(rev >= 1, `slave revolts occur (${rev}; ${JSON.stringify(kinds)}; ended ${ended}: ${JSON.stringify(outcomes)})`);
const bucket = (lo, hi) => { const b = revoltLog.filter(([p]) => p >= lo && p < hi); return [b.reduce((t, x) => t + x[1], 0), b.length]; };
const low = bucket(0, 0.3), high = bucket(0.3, 2);
check(high[1] > 0 && rate(high) > rate(low), `revolts are likelier where more conditions hold (${(rate(high) * 1000).toFixed(1)} per 1000 lot-years against ${(rate(low) * 1000).toFixed(1)}; ${high[1]} and ${low[1]} lot-years)`);
for (const k of ['guild', 'crush', 'heresy', 'embargo', 'grain', 'slavetrade', 'abolition', 'revolt']) check((subs[k] || 0) > 0, `record kind "${k}" occurs (${subs[k] || 0})`);

// the same seed gives the same history
const a = run(5, 80, false), b = run(5, 80, false);
const sig = (s) => `${s.events.length}|${Math.round(s.realms.reduce((t, r) => t + r.treasury, 0))}|${Math.round(s.slaveTally?.sold || 0)}|${Math.round(s.tradeLedger.moved)}`;
check(sig(a) === sig(b), `same seed, same history (${sig(a)})`);
console.log(`records by kind: ${JSON.stringify(subs)}`);
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
