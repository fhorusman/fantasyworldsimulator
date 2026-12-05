// Stage 22 checks: sins, movement, servants, castle, war length, allies and backing.  node test/sins.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { WAR_MIN, WAR_MAX } from '../src/sim/sins.js';

const seeds = (process.argv[2] || '42,99,5').split(',').map(Number), years = Number(process.argv[3] || 600);
let fails = 0; const check = (ok, m) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) fails++; };
const run = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const T = {}, all = [];
let gaps = 0;
for (const seed of seeds) {
  const sim = run(seed, years), D = sim.demon;
  for (const [k, v] of Object.entries(D.tally)) T[k] = (T[k] || 0) + v;
  all.push(...D.reigns);
  for (const r of D.reigns) {
    const ys = [r.born, ...sim.events.filter((e) => e.year >= r.born && e.year <= r.died && (e.sub === 'hero-raid' || e.sub === 'duel' || e.sub === 'retreat')).map((e) => e.year), r.died];
    for (let i = 1; i < ys.length; i++) gaps = Math.max(gaps, ys[i] - ys[i - 1]);
  }
  console.log(`seed ${seed}: ${D.reigns.map((r) => `${r.sin} ${r.died - r.born}y taken ${r.taken}`).join(', ')}; living realms ${sim.aliveRealms().length}, population ${Math.round(sim.settlements.filter((s) => s.state === 'alive').reduce((t, s) => t + s.pop, 0))}`);
  check(D.reigns.every((r, i) => !i || r.heirOf != null || r.sin !== D.reigns[i - 1].sin), 'no newborn sovereign repeats the last sin');
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k]) => /castle|move|withdraw|guard|alone|wound|lastAll|sinKnown|sovereigns|heroesLost/.test(k)))));
console.log('peaks', all.map((r) => `${Math.round(r.peak * 100)}%${r.mighty ? '*' : ''}`).join(' '));
check(Math.max(...all.map((r) => r.peak)) >= 0.4 && all.every((r) => r.peak <= 0.66), 'a winning sovereign grows toward half the world, not far past it');
check(all.filter((r) => r.died - r.born >= 48).length <= all.length * 0.2, `wars rarely near the limit (${all.filter((r) => r.died - r.born >= 48).length} of ${all.length})`);
check(gaps <= 10, `the sovereign is attacked at least once a decade (longest quiet ${gaps} years)`);
const len = all.filter((r) => !r.redeemed).map((r) => r.died - r.born);
check(len.length > 0 && len.every((l) => l >= WAR_MIN && l <= WAR_MAX), `wars last ${WAR_MIN} to ${WAR_MAX} years (${Math.min(...len)} to ${Math.max(...len)}, mean ${Math.round(len.reduce((a, b) => a + b, 0) / len.length)})`);
check((T.lastAlliances || 0) < all.length / 2, `most wars end before the last alliance (${T.lastAlliances || 0} of ${all.length})`);
check((T.castles || 0) > 0 && (T.moves || 0) > 0 && (T.guardsBroken || 0) > 0 && (T.sinKnown || 0) > 0, 'castles rise, sovereigns move, guards fall, sins are named');
const a = run(seeds[0], 250), b = run(seeds[0], 250);
check(a.events.length === b.events.length && a.events.every((e, i) => e.title === b.events[i].title), 'same seed, same history');
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
