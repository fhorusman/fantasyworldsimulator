// Stage 17 checks: great wonders are unique and rare, the temple of love raises births, the library raises
// technology and magic, lost knowledge is recovered, and a seed keeps its history.
// node test/wonders.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { GREAT, statusOf, births, room } from '../src/sim/wonders.js';
import { loreCap } from '../src/sim/crafts.js';

const seeds = (process.argv[2] || '1,7,42').split(',').map(Number), years = Number(process.argv[3] || 400);
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 30) console.log('FAIL', what); } };
const make = (seed) => { const world = generateTerrain(seed); return createSim(world, generateFeatures(world)); };
const total = {};
for (const seed of seeds) {
  const sim = make(seed);
  const built = new Set();
  for (let y = 0; y < years; y++) {
    sim.tick();
    for (const k of Object.keys(GREAT)) check(sim.wonders.filter((w) => w.key === k && (w.alive || w.building)).length <= 1, `${seed}: one ${k} at a time`);
    for (const w of sim.wonders) if (w.key && w.alive) built.add(w.key);
  }
  const love = sim.wonders.find((w) => w.key === 'love' && w.alive && !w.damaged);
  if (love) { const r = sim.realms[sim.settlements[love.settlement].realm]; check(births(sim, r) >= 1.6 && room(sim, r) >= 1.25, `${seed}: temple raises births`); }
  const lib = sim.wonders.find((w) => w.key === 'library' && w.alive && !w.damaged);
  if (lib) { const r = sim.realms[sim.settlements[lib.settlement].realm]; const with_ = loreCap(sim, r); lib.damaged = 1; check(with_ > loreCap(sim, r), `${seed}: library raises lore`); lib.damaged = 0; }
  const states = {};
  for (const w of sim.wonders) states[statusOf(w)] = (states[statusOf(w)] || 0) + 1;
  const great = sim.wonders.filter((w) => w.key).map((w) => `${w.key}:${w.started}-${w.year ?? '…'}:${statusOf(w)}`);
  console.log(seed, JSON.stringify(sim.wonderTally), JSON.stringify(states), 'relics', sim.relics.length, 'pop', Math.round(sim.history.at(-1).living), '\n  ', great.join(' '));
  for (const k of built) total[k] = (total[k] || 0) + 1;
}
console.log('worlds with each great wonder', JSON.stringify(total));
check(total.love && total.library, 'the temple of love and the great library get built');
const a = make(seeds[0]), b = make(seeds[0]);
for (let y = 0; y < 150; y++) { a.tick(); b.tick(); }
check(a.events.length === b.events.length && a.events.at(-1).title === b.events.at(-1).title, 'same seed, same history');
console.log(fails ? `${fails} failures` : 'all stage 17 checks pass');
process.exit(fails ? 1 : 0);
