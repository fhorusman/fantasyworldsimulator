// Peoples and age groups (stage 7): node test/peoples.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { RACES, NATURE } from '../src/sim/defs.js';
import { agesOf, hands } from '../src/sim/demography.js';
const seeds = (process.argv[2] || '3,42').split(',').map(Number), years = Number(process.argv[3] || 300);
const fails = [];
const pop = {}, bigot = {}, rulers = {}, shares = {}, tally = (o, k, v = 1) => (o[k] = (o[k] || 0) + v);
let wy = 0, wo = 0, n = 0, richW = 0, poorW = 0, richS = 0, poorS = 0, minority = [0, 0], majority = [0, 0];
for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  const t0 = Date.now();
  for (let y = 1; y <= years; y++) {
    sim.tick();
    if (y % 25 === 0) for (const r of sim.aliveRealms()) {
      const c = sim.ruler(r);
      if (c?.traits && r.race !== 'undead') { tally(rulers, r.race); if (c.traits.includes('bigot')) tally(bigot, r.race); }
    }
  }
  console.log(`seed ${seed}: ${((Date.now() - t0) / years).toFixed(1)} ms a year`);
  for (const s of sim.aliveSettlements()) {
    if (s.race === 'undead') continue;
    const a = agesOf(s);
    if (Math.abs(a[0] + a[1] + a[2] - 1) > 1e-6 || a.some((v) => !(v >= 0))) fails.push(`bad age shares at ${s.name}: ${a}`);
    tally(pop, s.race, s.pop); const sh = shares[s.race] ||= [0, 0, 0]; for (let k = 0; k < 3; k++) sh[k] += s.pop * a[k];
    const realm = sim.realms[s.realm];
    (s.race === realm.race ? majority : minority)[0] += s.unrest; (s.race === realm.race ? majority : minority)[1]++;
  }
  // a working-age town musters more than a town of the same size full of children and elders
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead' || !r.population) continue;
    const ws = r.ages[1] / r.population;
    n++; wy += ws;
  }
}
console.log('people by race (thousands):', Object.entries(pop).map(([k, v]) => `${k} ${Math.round(v / 1000 / seeds.length)}`).join(', '));
console.log('age shares young/working/elders:'); for (const [k, v] of Object.entries(shares)) { const t = v[0] + v[1] + v[2]; console.log(`  ${k.padEnd(11)} ${NATURE[k].lifespan.padEnd(9)} ${NATURE[k].brood.padEnd(7)} ${v.map((x) => (x / t * 100).toFixed(0).padStart(3)).join(' / ')}`); }
const allB = Object.values(bigot).reduce((a, b) => a + b, 0), allR = Object.values(rulers).reduce((a, b) => a + b, 0);
console.log(`racist rulers: ${(allB / allR * 100).toFixed(0)}% (${Object.entries(rulers).map(([k, v]) => `${k} ${Math.round((bigot[k] || 0) / v * 100)}%`).join(', ')})`);
console.log(`unrest: towns of the ruling people ${(majority[0] / majority[1]).toFixed(1)}, towns of other peoples ${(minority[0] / Math.max(1, minority[1])).toFixed(1)} (${minority[1]} towns)`);
// checks
if (allB / allR < 0.4) fails.push('racism should be common among rulers');
if (minority[1] && minority[0] / minority[1] <= majority[0] / majority[1]) fails.push('peoples ruled by others should be more restless');
const share = (k) => { const v = shares[k]; return v ? v[1] / (v[0] + v[1] + v[2]) : null; };
for (const k of Object.keys(shares)) if (share(k) < 0.25 || share(k) > 0.8) fails.push(`odd working share for ${k}: ${share(k)}`);
const g = (k) => RACES[k].growth;
if (!(g('orc') > g('human') * 1.0 && g('human') > g('dwarf') && g('dwarf') > g('elf'))) fails.push('growth should follow lifespan and brood');
// the working age drives soldiers: the same town with more workers musters more
{
  const s = { pop: 1000, race: 'human', ages: [0.2, 0.6, 0.2] }, t = { pop: 1000, race: 'human', ages: [0.4, 0.4, 0.2] };
  if (!(hands(s) > hands(t))) fails.push('more working-age people should mean more hands');
}
console.log(fails.length ? `FAIL\n  ${fails.join('\n  ')}` : 'peoples: all checks passed');
process.exitCode = fails.length ? 1 : 0;
