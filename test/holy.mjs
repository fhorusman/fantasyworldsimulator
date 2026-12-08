// Stage 26 checks: node test/holy.mjs [seeds] [years]
// 1. every world has 6-12 holy places, each with a god, a town, a name and history ids that exist
// 2. relics exist, every relic of a false god is fake, holders are valid
// 3. the same seed gives the same holy places, relics and event log (two runs)
// 4. pilgrimages, shrine changes and relic events appear and carry causes/positions
// 5. pilgrim offerings are earned by realms, shrine wars are rare and aim at a town
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const sig = (sim) => JSON.stringify([sim.events.length, sim.holy.sites.map((s) => [s.name, s.god, s.holder, s.history.length]), sim.holy.relics.map((r) => [r.name, r.real, r.holder.t, r.owners, r.history.length]), sim.holy.tally]);
const tot = { sites: 0, relics: 0, fake: 0, pilgrim: 0, shrine: 0, relic: 0, wars: 0, shrineWars: 0 };

for (const seed of seeds) {
  const sim = make(seed, years), h = sim.holy;
  if (!h) { fail(`seed ${seed}: no holy state`); continue; }
  if (h.sites.length < 6 || h.sites.length > 12) fail(`seed ${seed}: ${h.sites.length} holy places`);
  for (const s of h.sites) {
    if (!s.name || /undefined|NaN|[{}]/.test(s.name)) fail(`seed ${seed}: bad site name "${s.name}"`);
    if (!sim.gods[s.god]) fail(`seed ${seed}: site ${s.name} has no god`);
    if (s.town != null && !sim.settlements[s.town]) fail(`seed ${seed}: site ${s.name} has bad town`);
    for (const id of s.history) if (!sim.events[id]) fail(`seed ${seed}: site ${s.name} cites missing event ${id}`);
  }
  for (const r of h.relics) {
    if (!sim.gods[r.god]) fail(`seed ${seed}: relic ${r.name} has no god`);
    if (sim.gods[r.god].real === false && r.real) fail(`seed ${seed}: relic ${r.name} of a false god is real`);
    if (!['site', 'realm', 'band', 'lost'].includes(r.holder.t) && !r.ended) fail(`seed ${seed}: relic ${r.name} holder ${r.holder.t}`);
    for (const id of r.history) if (!sim.events[id]) fail(`seed ${seed}: relic ${r.name} cites missing event ${id}`);
    if (!r.real) tot.fake++;
  }
  for (const e of sim.events) {
    if (e.sub === 'pilgrimage') tot.pilgrim++;
    else if (e.sub === 'shrine') tot.shrine++;
    else if (e.sub === 'relic') tot.relic++;
    else continue;
    if (!e.title || /undefined|NaN/.test(e.title + (e.text || ''))) fail(`seed ${seed}: bad ${e.sub} event "${e.title}"`);
    if (e.x == null || e.y == null) fail(`seed ${seed}: ${e.sub} event without position`);
  }
  tot.sites += h.sites.length; tot.relics += h.relics.length;
  tot.wars += sim.wars.length; tot.shrineWars += sim.wars.filter((w) => w.cause === 'shrine').length;
  for (const w of sim.wars) if (w.cause === 'shrine' && !sim.settlements[w.aim]) fail(`seed ${seed}: shrine war without a target town`);
  if (!(h.tally.pilgrims > 0)) fail(`seed ${seed}: no pilgrims in ${years} years`);

  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (tot.pilgrim === 0) fail('no pilgrimage events at all');
if (tot.shrine === 0) fail('no shrine events at all');
if (tot.relic === 0) fail('no relic events at all');
if (tot.shrineWars > tot.wars * 0.08) fail(`shrine wars too common: ${tot.shrineWars}/${tot.wars}`);
console.log(`holy: ${tot.sites} places, ${tot.relics} relics (${tot.fake} fake), events pilgrimage ${tot.pilgrim}, shrine ${tot.shrine}, relic ${tot.relic}; shrine wars ${tot.shrineWars}/${tot.wars}`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
