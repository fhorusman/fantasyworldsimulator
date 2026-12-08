// Named hands and echoes are words only: leaving the echo records aside, the history must match the older code.
// node test/identity.mjs <path to an older checkout's src> [seeds] [years]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const old = path.resolve(process.argv[2]), seeds = (process.argv[3] || '3,11').split(',').map(Number), years = Number(process.argv[4] || 300);
async function history(src, seed) {
  const load = (f) => import(pathToFileURL(path.join(src, f)).href);
  const { generateTerrain } = await load('gen/terrain.js'), { generateFeatures } = await load('gen/features.js'), { createSim } = await load('sim/engine.js');
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) sim.tick();
  const name = (c) => `${sim.events[c].year}:${sim.events[c].title}`;
  return {
    rows: sim.events.filter((e) => e.sub !== 'echo').map((e) => [e.year, e.cat, e.sub, e.title, e.settlements.join(','), e.realms.join(','), e.causes.map(name).join(';'), e.importance].join('|')),
    state: JSON.stringify([sim.history.at(-1), sim.wars.length, sim.chars.length, sim.folk.people.length, sim.rng.next()]),
  };
}
let bad = 0;
for (const seed of seeds) {
  const a = await history(old, seed), b = await history(new URL('../src', import.meta.url).pathname, seed);
  const at = a.rows.findIndex((r, i) => r !== b.rows[i]);
  const same = at < 0 && a.rows.length === b.rows.length && a.state === b.state;
  console.log(`seed ${seed}: ${a.rows.length} records before, ${b.rows.length} now (echoes aside): ${same ? 'same history' : 'DIFFERENT'}`);
  if (!same) { bad++; console.log(' ', a.rows[at], '\n ', b.rows[at], '\n ', a.state, '\n ', b.state); }
}
process.exit(bad ? 1 : 0);
