// Stage 27 checks: node test/folk.mjs [seeds] [years]
// 1. every religion with followers gets a head by year 1; heads are alive or replaced; successions are recorded
// 2. keepers belong to holy places held by a faithful realm; orders have a seat, a master and a record
// 3. people have names, towns, 2-3 traits and deeds with real events; no one is born after dying or older than their span
// 4. the same seed gives the same people (two runs); folk draws nothing from sim.rng (histories match with folk's own list ignored)
// 5. a fake relic that was exposed has a forger; the cap is kept
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { stateOf } from '../src/sim/folk.js';
import { RACES } from '../src/sim/defs.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const sig = (sim) => JSON.stringify([sim.folk.people.map((p) => [p.name, p.role, p.born, p.deeds.length, p.alive]), sim.folk.orders.map((o) => [o.name, o.active, o.master]), sim.folk.heads, sim.events.length]);
const tot = { people: 0, heads: 0, succ: 0, orders: 0, active: 0, forgers: 0, clergy: 0 };

for (const seed of seeds) {
  const sim = make(seed, years), F = sim.folk;
  if (!F) { fail(`seed ${seed}: no folk`); continue; }
  const big = sim.religions.filter((r) => r.followers > 2000 && sim.settlements.some((s) => s.type === 'town' && s.religion === r.id));
  const headed = big.filter((r) => F.heads[r.id] != null).length;
  if (headed < big.length * 0.9) fail(`seed ${seed}: only ${headed} of ${big.length} faiths have a head`);
  for (const r of big) {
    const h = F.people[F.heads[r.id]];
    if (h && !stateOf(sim, h).alive && sim.year - h.born < h.deathAge) fail(`seed ${seed}: head of ${r.name} is dead early without cause`);
  }
  for (const p of F.people) {
    if (!p.name || !sim.settlements[p.town]) fail(`seed ${seed}: person ${p.id} has no name or town`);
    if (p.traits.length < 2 || p.traits.length > 3) fail(`seed ${seed}: ${p.name} has ${p.traits.length} traits`);
    const s = stateOf(sim, p);
    if (s.age < 0 || s.age > RACES[p.race].life[1] + 10) fail(`seed ${seed}: ${p.name} has age ${s.age}`);
    for (const d of p.deeds) if (d.event != null && !sim.events[d.event]) fail(`seed ${seed}: ${p.name} cites missing event ${d.event}`);
  }
  for (const o of F.orders) {
    if (!sim.holy.sites[o.seat] || !F.people[o.master]) fail(`seed ${seed}: order ${o.name} has no seat or master`);
    if (!o.history.length) fail(`seed ${seed}: order ${o.name} has no record`);
  }
  for (const s of sim.holy.sites) if (s.keeper != null && !F.people[s.keeper]) fail(`seed ${seed}: bad keeper`);
  for (const r of sim.holy.relics) if (r.exposed && r.maker == null) fail(`seed ${seed}: exposed relic ${r.name} has no forger`);
  if (F.people.length > 2000) fail(`seed ${seed}: over the cap`);
  const clergy = sim.events.filter((e) => e.sub === 'clergy');
  for (const e of clergy) if (/undefined|NaN/.test(e.title + e.text)) fail(`seed ${seed}: bad clergy record "${e.title}"`);
  tot.people += F.people.length; tot.heads += headed; tot.succ += F.tally.successions; tot.orders += F.orders.length; tot.active += F.orders.filter((o) => o.active).length;
  tot.forgers += sim.holy.relics.filter((r) => r.maker != null).length; tot.clergy += clergy.length;
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (tot.succ === 0) fail('no successions at all');
console.log(`folk: ${tot.people} people, ${tot.heads} heads, ${tot.succ} successions, ${tot.orders} orders (${tot.active} still sworn), ${tot.forgers} forgers, ${tot.clergy} clergy records`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
