// Stage 28 checks: node test/rites.mjs [seeds] [years]
// 1. every god has a rite; great rites are held, blessed or ill, each record names its priest
// 2. every ill omen is settled within its limit as true or false, never before it was read, with a record
// 3. taboos are broken now and then and the priest speaks against it
// 4. stability and legitimacy stay in range; texts have no stray words
// 5. the same seed gives the same rites and omens (two runs)
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { RITES } from '../src/sim/rites.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const sig = (sim) => JSON.stringify([sim.rites.tally, sim.rites.omens.map((o) => [o.year, o.kind, o.resolved, o.realm]), sim.rites.gods.map((g) => [g.held, g.blessed, g.ill]), sim.events.length]);
const tot = { held: 0, blessed: 0, ill: 0, skimped: 0, broken: 0, true: 0, false: 0, open: 0 };

for (const seed of seeds) {
  const sim = make(seed, years), R = sim.rites;
  if (!R) { fail(`seed ${seed}: no rites`); continue; }
  for (const g of R.gods) if (!RITES[g.domain]) fail(`seed ${seed}: god ${g.god} has no rite for ${g.domain}`);
  for (const k of Object.keys(tot)) if (k in R.tally) tot[k] += R.tally[k];
  for (const e of sim.events) {
    if (!['rite', 'omen', 'taboo'].includes(e.sub)) continue;
    if (/undefined|NaN|\[object/.test(e.title + e.text)) fail(`seed ${seed}: bad ${e.sub} record "${e.title}"`);
    if (e.sub === 'rite' && !e.fields.some((f) => f[0] === 'Led by' && f[1])) fail(`seed ${seed}: rite record ${e.id} has no priest`);
    if (e.sub === 'taboo' && !e.fields.some((f) => f[0] === 'Spoke against' && f[1])) fail(`seed ${seed}: taboo record ${e.id} has no priest`);
  }
  for (const o of R.omens) {
    if (o.event == null || !sim.events[o.event]) fail(`seed ${seed}: omen ${o.id} has no record`);
    if (o.resolved && o.resolvedYear < o.year) fail(`seed ${seed}: omen ${o.id} settled before it was read`);
    if (o.resolved && o.resolvedYear > o.due) fail(`seed ${seed}: omen ${o.id} settled after its limit`);
    if (!o.resolved && sim.year > o.due + 1 && sim.realms[o.realm]?.alive) fail(`seed ${seed}: omen ${o.id} still open past its limit`);
    if (!o.resolved) tot.open++;
    if (o.resolved && o.history.length < 2) fail(`seed ${seed}: omen ${o.id} settled without a record`);
  }
  for (const r of sim.realms) if (r.alive && !(r.stability >= 0 && r.stability <= 100 && r.legitimacy >= 0 && r.legitimacy <= 100)) fail(`seed ${seed}: ${r.name} out of range`);
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (!tot.held) fail('no great rites held');
if (!tot.ill) fail('no ill omens');
const settled = tot.true + tot.false;
if (settled && (tot.true / settled < 0.03 || tot.true / settled > 0.9)) fail(`omen hit rate ${(tot.true / settled * 100).toFixed(0)}% looks wrong`);
console.log(`rites: ${tot.held} held (${tot.blessed} blessed, ${tot.ill} ill, ${tot.skimped} skimped), omens ${tot.true} true, ${tot.false} false, ${tot.open} open, taboos broken ${tot.broken}`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
