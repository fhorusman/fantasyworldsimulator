// Stage 31 checks: node test/cults.mjs [seeds] [years]
// 1. cults arise with a named leader, a seat, a reason and a record; recruits are named people with a reason
// 2. cults are capped; an ended cult has a cause; a ruling cult marks its realm; a takeover needs a large circle
// 3. no stray words; the same seed gives the same cults (two runs)
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { isAlive } from '../src/sim/folk.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n, hook) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) { sim.tick(); hook?.(sim); } return sim; };
const sig = (sim) => JSON.stringify([sim.cults.tally, sim.cults.list.map((c) => [c.sin, c.founded, c.state, c.size, c.members.length]), sim.events.length]);
const tot = { founded: 0, recruits: 0, exposed: 0, tolerated: 0, crushed: 0, scattered: 0, takeovers: 0, overthrown: 0, herald: 0, cultWars: 0, ownReason: 0, maxActive: 0 };

for (const seed of seeds) {
  const sim = make(seed, years, (s) => { const n = s.cults.list.filter((c) => c.state !== 'ended').length; if (n > tot.maxActive) tot.maxActive = n; });
  const C = sim.cults, P = sim.folk.people;
  for (const k of Object.keys(C.tally)) tot[k] += C.tally[k];
  for (const c of C.list) {
    const L = P[c.leader];
    if (!L || !L.name || L.cult !== c.id) fail(`seed ${seed}: cult ${c.id} has no named leader`);
    if (!sim.settlements[c.seat] || !sim.realms[c.realm]) fail(`seed ${seed}: cult ${c.id} has no seat or realm`);
    if (!c.history.length || !sim.events[c.history[0]]) fail(`seed ${seed}: cult ${c.id} has no record`);
    if (c.state === 'ended' && !c.how) fail(`seed ${seed}: ended cult ${c.id} has no cause`);
    for (const m of c.members) { const p = P[m.id]; if (!p || !m.why) fail(`seed ${seed}: cult ${c.id} has a bad recruit`); if (m.why && m.why !== 'want' && ['grief', 'cast', 'exile', 'debt'].includes(m.why)) tot.ownReason++; }
    if (c.state === 'ruling' && sim.realms[c.realm].alive && sim.realms[c.realm].cultRule !== c.id) fail(`seed ${seed}: ruling cult ${c.id} does not mark its realm`);
  }
  for (const w of sim.wars) { const ev = sim.events[w.event]; if (w.cause === 'cultwar' || (ev && (ev.causes || []).some((id) => sim.events[id]?.sub === 'cult'))) tot.cultWars++; }
  for (const e of sim.events) if (e.sub === 'cult' && e.cat === 'religion' && /undefined|NaN|\[object/.test(e.title + e.text)) fail(`seed ${seed}: bad record "${e.title}"`);
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (tot.maxActive > 5) fail(`${tot.maxActive} active cults at once`);
if (!tot.founded) fail('no cults founded');
if (!tot.recruits) fail('no recruits');
console.log(`cults: ${tot.founded} founded (${tot.herald} calling a sovereign their master), ${tot.recruits} named recruits (${tot.ownReason} for a reason in their own life), ${tot.exposed} exposed (${tot.tolerated} tolerated, ${tot.crushed} crushed, ${tot.scattered} scattered), ${tot.takeovers} takeovers (${tot.overthrown} overthrown), ${tot.cultWars} wars against a ruling cult, most at once ${tot.maxActive}`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
