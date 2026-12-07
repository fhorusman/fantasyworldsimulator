// Stage 33 checks: node test/prophecy.mjs [seeds] [years]
// 1. prophecies are spoken by a named prophet, name a ruler, realm or beast, and are judged at their date
// 2. a false god never leans on the world; a true one sometimes does; doubters are named people
// 3. sacred beasts are alive or slain, kept by a faith that does not hunt them; no stray words; the same seed gives the same history
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n, hook) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) { sim.tick(); hook?.(sim); } return sim; };
const sig = (sim) => JSON.stringify([sim.prophecy.tally, sim.prophecy.list.map((x) => [x.kind, x.made, x.state]), sim.prophecy.sacred.map((s) => [s.beast, s.state]), sim.events.length]);
const tot = { spoken: 0, true: 0, false: 0, pushed: 0, punished: 0, sacred: 0, sacrilege: 0, shielded: 0, maxActive: 0, withDoubter: 0, pushedFalse: 0, byKind: {}, sacredWars: 0 };

for (const seed of seeds) {
  const sim = make(seed, years, (s) => { const n = s.prophecy.list.filter((x) => x.state === 'pending').length; if (n > tot.maxActive) tot.maxActive = n; });
  const C = sim.prophecy, P = sim.folk.people;
  for (const k of Object.keys(C.tally)) tot[k] += C.tally[k];
  for (const x of C.list) {
    tot.byKind[x.kind] = (tot.byKind[x.kind] || 0) + 1;
    if (!P[x.prophet] || !P[x.prophet].name) fail(`seed ${seed}: prophecy ${x.id} has no named prophet`);
    if (!x.history.length || !sim.events[x.history[0]]) fail(`seed ${seed}: prophecy ${x.id} has no record`);
    if (x.doubter != null) { tot.withDoubter++; if (!P[x.doubter]) fail(`seed ${seed}: prophecy ${x.id} has a bad doubter`); }
    if (x.state !== 'pending' && x.ended == null) fail(`seed ${seed}: judged prophecy ${x.id} has no end year`);
    if (x.state === 'pending' && x.due < sim.year - 1) fail(`seed ${seed}: prophecy ${x.id} is overdue`);
    if (x.pushed && sim.gods[sim.religions[x.faith].god].real === false) { tot.pushedFalse++; fail(`seed ${seed}: a false god leaned on the world`); }
    if (x.kind === 'beast' && !sim.beasts[x.subject.beast]) fail(`seed ${seed}: prophecy ${x.id} names no beast`);
  }
  for (const s of C.sacred) {
    const b = sim.beasts[s.beast];
    if (s.state === 'kept' && !b.alive) fail(`seed ${seed}: kept sacred beast ${b.name} is dead`);
    if (b.sacred !== s.id) fail(`seed ${seed}: beast ${b.name} does not know it is sacred`);
  }
  for (const e of sim.events) if ((e.sub === 'prophecy' || e.sub === 'sacred') && e.cat === 'religion' && /undefined|NaN|\[object/.test(e.title + e.text)) fail(`seed ${seed}: bad record "${e.title}"`);
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (tot.maxActive > 8) fail(`${tot.maxActive} pending prophecies at once`);
if (!tot.spoken) fail('no prophecies');
console.log(`prophecy: ${tot.spoken} spoken (${Object.entries(tot.byKind).map(([k, v]) => `${v} ${k}`).join(', ')}), ${tot.true} true, ${tot.false} false, ${tot.pushed} pushed by a true god, ${tot.punished} prophets put to death, ${tot.withDoubter} with a named doubter; ${tot.sacred} sacred beasts, ${tot.sacrilege} slain, ${tot.shielded} hunts withheld, most pending at once ${tot.maxActive}`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
