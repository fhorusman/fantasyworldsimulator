// Stage 34 checks: node test/outer.mjs [seeds] [years]
// 1. 0-2 outer gods per world, each with a place and a state that follows the rules; no blessing, no side
// 2. seers, cults and costs are named people and recorded events; a risen god is never slain, only passes or is sealed
// 3. ages are contiguous, each turn recalls the age before, no stray words; the same seed gives the same history
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const sig = (sim) => JSON.stringify([sim.outer.tally, sim.outer.gods.map((g) => [g.state, Math.round(g.stir), g.signs]), sim.ages.list.map((a) => [a.name, a.start]), sim.events.length]);
const tot = { gods: 0, signs: 0, cults: 0, crushed: 0, sealed: 0, delayed: 0, failed: 0, blights: 0, madness: 0, spawned: 0, calamities: 0, passed: 0, ages: 0 };
const worlds = [];

for (const seed of seeds) {
  const sim = make(seed, years), O = sim.outer, A = sim.ages.list, P = sim.folk.people;
  for (const k of Object.keys(O.tally)) if (k in tot) tot[k] += O.tally[k];
  tot.gods += O.gods.length; tot.ages += A.length; worlds.push(O.gods.length);
  if (O.gods.length > 2) fail(`seed ${seed}: ${O.gods.length} outer gods`);
  for (const g of O.gods) {
    if (!g.name || !g.epithet) fail(`seed ${seed}: outer god ${g.id} unnamed`);
    if (!['asleep', 'sealed', 'risen'].includes(g.state)) fail(`seed ${seed}: bad state ${g.state}`);
    if (g.stir < 0) fail(`seed ${seed}: negative stir`);
    if (g.state === 'risen' && g.risen == null) fail(`seed ${seed}: risen god has no year`);
    if (g.state === 'sealed' && g.sealedUntil == null) fail(`seed ${seed}: sealed god has no end`);
    if (g.blessing || g.side || g.slain) fail(`seed ${seed}: outer god has a blessing, side or death`);
    for (const i of g.seers) if (!P[i] || !P[i].name) fail(`seed ${seed}: seer ${i} is not a named person`);
    if (g.cult && !P[g.cult.leader]) fail(`seed ${seed}: cult has no leader`);
    for (const id of g.history) if (!sim.events[id]) fail(`seed ${seed}: missing event ${id}`);
    if (g.tally.signs !== g.signs) fail(`seed ${seed}: sign count mismatch`);
  }
  for (let i = 0; i < A.length; i++) {
    const a = A[i];
    if (a.id !== i) fail(`seed ${seed}: age id ${a.id} at ${i}`);
    if (i < A.length - 1 && a.end !== A[i + 1].start) fail(`seed ${seed}: age ${i} not contiguous`);
    if (i === A.length - 1 && a.end != null) fail(`seed ${seed}: last age is closed`);
    if (i > 0 && !sim.events[a.event]) fail(`seed ${seed}: age ${i} has no event`);
    if (a.end != null && a.end - a.start < 10) fail(`seed ${seed}: age ${i} lasted ${a.end - a.start} years`);
  }
  const text = sim.events.filter((e) => /outer|age/.test(e.sub || '')).map((e) => e.text + e.title).join(' ');
  if (/undefined|NaN|\[object|\{ago\}/.test(text)) fail(`seed ${seed}: stray words in outer text`);
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: not deterministic`);
  console.log(`seed ${seed}: gods ${O.gods.length} states ${O.gods.map((g) => g.state).join('/') || '-'} signs ${O.tally.signs} cults ${O.tally.cults} sealed ${O.tally.sealed} calamities ${O.tally.calamities} ages ${A.length}`);
}
console.log('totals', JSON.stringify(tot), 'gods per world', worlds.join(','));
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
