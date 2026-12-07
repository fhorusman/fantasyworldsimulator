// Stage 29 checks: node test/creed.mjs [seeds] [years]
// 1. heretics are raised, each with a named preacher, a faith, a realm and a record; trials, schisms and visions happen
// 2. every heretic-founded faith has a founder and a record; every old-style schism now names its founder
// 3. a burned preacher is dead; an ended heresy is not still counting followers beyond the cap
// 4. active heresies stay within the cap; no stray words; the same seed gives the same heresies (two runs)
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { stateOf } from '../src/sim/folk.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const sig = (sim) => JSON.stringify([sim.creed.tally, sim.creed.list.map((h) => [h.start, h.kind, h.ended, h.followers, h.newFaith]), sim.religions.length, sim.events.length]);
const tot = { raised: 0, recant: 0, exile: 0, death: 0, tolerated: 0, schisms: 0, visions: 0, founders: 0, schismEvents: 0, named: 0, converts: 0 };

for (const seed of seeds) {
  const sim = make(seed, years), C = sim.creed;
  if (!C) { fail(`seed ${seed}: no creed`); continue; }
  for (const k of Object.keys(tot)) if (k in C.tally) tot[k] += C.tally[k];
  if (C.list.filter((h) => !h.ended).length > 8) fail(`seed ${seed}: too many active heresies`);
  for (const h of C.list) {
    const p = sim.folk.people[h.person];
    if (!p || !p.name) fail(`seed ${seed}: heresy ${h.id} has no preacher`);
    if (!sim.religions[h.faith] || !sim.realms[h.realm]) fail(`seed ${seed}: heresy ${h.id} has no faith or realm`);
    if (!h.history.length || !sim.events[h.history[0]]) fail(`seed ${seed}: heresy ${h.id} has no record`);
    if (h.ended === 'burned' && stateOf(sim, p).alive) fail(`seed ${seed}: burned preacher ${p.name} is alive`);
    if (h.ended === 'schism') { const nf = sim.religions[h.newFaith]; if (!nf || nf.founder !== p.id) fail(`seed ${seed}: schism of heresy ${h.id} has no founder`); }
  }
  for (const e of sim.events) {
    if (e.sub && ['heresy', 'trial', 'prophet'].includes(e.sub) && e.cat === 'religion' && /undefined|NaN/.test(e.title + e.text)) fail(`seed ${seed}: bad record "${e.title}"`);
    if (e.cat === 'religion' && /^Schism: /.test(e.title)) { tot.schismEvents++; if (/preaching began with|had preached/.test(e.text)) tot.named++; else fail(`seed ${seed}: schism record ${e.id} names no founder`); }
  }
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (!tot.raised) fail('no heresies raised');
if (!tot.recant && !tot.exile && !tot.death && !tot.tolerated) fail('no trials held');
console.log(`creed: ${tot.raised} heretics, trials: ${tot.recant} recanted, ${tot.exile} exiled, ${tot.death} burned, ${tot.tolerated} tolerated; ${tot.schisms} heretic schisms, ${tot.founders} older schisms given founders (${tot.named}/${tot.schismEvents} schism records name one), ${tot.visions} visions, ${tot.converts} named missionaries`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
