// Stage 23 checks: assassins and redemption.  node test/assassins.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { NOTICE } from '../src/sim/assassins.js';
import { ADULT } from '../src/sim/company.js';

const seeds = (process.argv[2] || '42,99,5').split(',').map(Number), years = Number(process.argv[3] || 600);
let fails = 0; const check = (ok, m) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) fails++; };
const run = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const T = {}; let young = 0, late = 0, heroes = 0, wars = 0;
for (const seed of seeds) {
  const sim = run(seed, years), D = sim.demon;
  for (const [k, v] of Object.entries(D.tally)) T[k] = (T[k] || 0) + v;
  heroes += D.heroes.length; wars += D.reigns.length;
  for (const h of D.heroes) for (const k of h.knives || []) {
    if (k.year > (h.endYear ?? sim.year) || k.year < h.called + 2) late++;
    if (k.ch != null) { const c = sim.chars[k.ch]; if (c.assassin.year - c.born < ADULT) young++; }
  }
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k]) => /knife|assass|path|heroesLost/.test(k)))));
const n = T.assassins || 0;
console.log(`${wars} wars, ${heroes} heroes, ${n} attempts (fame needed ${NOTICE})`);
check(n > wars && n < wars * 12, 'assassins are sent, a few in a war');
check(late === 0, 'only a living hero heard of is attacked');
check(young === 0, 'no assassin is under age');
check((T['knife:slain'] || 0) >= n * 0.04 && T['knife:slain'] <= n * 0.18, `about one attempt in ten kills the hero (${T['knife:slain'] || 0} of ${n})`);
check((T['knife:saved'] || 0) > 0 && T['knife:saved'] < (T['knife-turned'] || 0) * 0.2, `a corrupted assassin is rarely saved (${T['knife:saved'] || 0} of ${T['knife-turned'] || 0})`);
const ways = Object.keys(T).filter((k) => k.startsWith('path:')).length;
check(ways >= Math.min(3, Math.ceil((T['knife:saved'] || 0) / 2)), `the saved go different ways (${ways} ways for ${T['knife:saved'] || 0} saved; judged by the sample)`);
const a = run(seeds[0], 250), b = run(seeds[0], 250);
check(a.events.length === b.events.length && a.events.every((e, i) => e.title === b.events[i].title), 'same seed, same history');
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
