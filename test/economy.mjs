// Stage 8 checks: the purse follows the ruler. node test/economy.mjs [seeds] [years]
// Careless courts go broke more often than careful ones, lavish ones more than stingy ones,
// stingy ones build less, crushing taxes breed revolts, and the dark incomes all occur.
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { prudence, lavishness, TAXES } from '../src/sim/finance.js';

const seeds = (process.argv[2] || '1,2,3').split(',').map(Number), years = Number(process.argv[3] || 400);
const bucket = () => ({ n: 0, broke: 0, works: 0, tax: 0, crushing: 0 });
const byP = { careful: bucket(), steady: bucket(), careless: bucket() };
const byL = { stingy: bucket(), measured: bucket(), lavish: bucket() };
const byTax = TAXES.map(() => ({ n: 0, risings: 0 }));
const subs = {};
let fails = 0, slaves = 0, plunderEvents = 0, negative = 0;
const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) fails++; };

for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  const t0 = Date.now();
  for (let y = 0; y < years; y++) {
    const before = new Map(sim.aliveRealms().map((r) => [r.id, sim.placesOf(r).reduce((a, s) => a + (s.works || 0), 0)]));
    sim.tick();
    const risen = new Set();
    for (let i = sim.yearStart; i < sim.events.length; i++) {
      const e = sim.events[i];
      if (e.sub === 'uprising') risen.add(e.realms[0]);
      if (e.cat === 'economy') subs[e.sub] = (subs[e.sub] || 0) + 1;
      if (e.fields.some((f) => f[0] === 'Plunder')) plunderEvents++;
    }
    for (const r of sim.aliveRealms()) {
      if (r.race === 'undead' || !r.book) continue;
      if (r.treasury < -1e-6 || r.debt < -1e-6) negative++;
      const c = sim.ruler(r);
      if (!c?.traits || c.council || sim.year - c.crowned < 3) continue;
      const p = prudence(sim, r), l = lavishness(sim, r);
      const built = Math.max(0, sim.placesOf(r).reduce((a, s) => a + (s.works || 0), 0) - (before.get(r.id) || 0));
      for (const b of [byP[p >= 0.6 ? 'careful' : p >= 0.35 ? 'steady' : 'careless'], byL[l < 0.22 ? 'stingy' : l < 0.6 ? 'measured' : 'lavish']]) {
        b.n++; b.broke += r.broke ? 1 : 0; b.works += built; b.tax += r.tax; b.crushing += r.tax === 3 ? 1 : 0;
      }
      byTax[r.tax].n++; if (risen.has(r.id)) byTax[r.tax].risings++;
    }
  }
  slaves += sim.slavesSold || 0;
  console.log(`seed ${seed}: ${years} years in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${sim.events.length} records, ${sim.aliveRealms().length} realms`);
}

const pct = (a, b) => (b ? (100 * a) / b : 0);
const show = (name, t) => { for (const [k, b] of Object.entries(t)) console.log(`  ${name} ${k.padEnd(9)} realm-years ${String(b.n).padStart(6)}  broke ${pct(b.broke, b.n).toFixed(1).padStart(5)}%  crushing ${pct(b.crushing, b.n).toFixed(1).padStart(5)}%  mean tax ${(b.tax / (b.n || 1)).toFixed(2)}  works per 100 years ${(pct(b.works, b.n)).toFixed(1)}`); };
show('purse', byP); show('spending', byL);
for (const [k, t] of byTax.entries()) console.log(`  tax ${TAXES[k].label.padEnd(9)} realm-years ${String(t.n).padStart(6)}  uprisings per 100 years ${pct(t.risings, t.n).toFixed(2)}`);
console.log('  economy records', JSON.stringify(subs), `| sold as slaves ${slaves} | records with plunder ${plunderEvents}`);

const rate = (b) => b.broke / (b.n || 1);
check(negative === 0, 'treasury and debts never fall below zero');
check(rate(byP.careless) > rate(byP.careful) * 1.5, 'careless courts go broke far more often than careful ones');
check(rate(byL.lavish) > rate(byL.stingy), 'lavish courts go broke more often than stingy ones');
check(byL.stingy.works / (byL.stingy.n || 1) < byL.measured.works / (byL.measured.n || 1), 'stingy courts build fewer public works (slow development)');
check(byP.careless.crushing / (byP.careless.n || 1) > byP.careful.crushing / (byP.careful.n || 1), 'careless courts end up with crushing taxes more often');
const rise = (k) => byTax[k].risings / (byTax[k].n || 1);
check(rise(3) > Math.max(rise(0), rise(1)) * 1.5, 'crushing taxes bring more uprisings than light or fair ones');
for (const k of ['bankrupt', 'ransom', 'brigands', 'festival', 'tax']) check((subs[k] || 0) > 0, `records of kind “${k}” occur`);
check((subs.debase || 0) + (subs.default || 0) > 0, 'courts in crisis debase the coin or refuse their debts');
check(slaves > 0 && plunderEvents > 0, 'plunder and slave sales occur');

// the same seed tells the same story
const run = () => { const w = generateTerrain(5), s = createSim(w, generateFeatures(w)); for (let y = 0; y < 80; y++) s.tick(); return `${s.events.length}|${s.aliveRealms().map((r) => Math.round(r.treasury * 100) + ':' + Math.round((r.debt || 0) * 100) + ':' + r.tax).join(',')}`; };
check(run() === run(), 'same seed, same treasuries');
console.log(fails ? `${fails} check(s) failed` : 'all economy checks passed');
process.exit(fails ? 1 : 0);
