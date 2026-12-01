import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
for (const seed of process.argv[2].split(',').map(Number)) {
  const w = generateTerrain(seed); const sim = createSim(w, generateFeatures(w));
  const races = () => { const c = {}; for (const s of sim.aliveSettlements()) c[s.race] = (c[s.race]||0)+1; return c; };
  console.log(seed, 'start', JSON.stringify(races()));
  const line = [];
  for (let y = 1; y <= 400; y++) { sim.tick(); if (y%100===0) { const h = sim.history.at(-1); console.log(` y${y} pop ${h.living} realms ${h.realms} places ${h.settlements} mon ${h.monsters}`, JSON.stringify(races())); } }
  const n = (c, s) => sim.events.filter((e) => e.cat === c && (!s || e.sub === s)).length;
  console.log(' events', sim.events.length, 'stampede', n('stampede'), 'war', n('war'), 'battle', n('battle'), 'famine', n('disaster','famine'), 'fall', n('fall'), 'rise', n('rise'), 'lich', n('legend','lich'), 'union', n('diplomacy','union'));
  for (const r of sim.realms.filter(r=>r.race==='undead')) { const f = sim.events.find(e=>e.cat==='fall'&&e.realms.includes(r.id)); console.log(' undead', r.founded, f?.year, f?.text.slice(-90)); }
}
