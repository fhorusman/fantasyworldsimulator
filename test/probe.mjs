import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
for (const seed of [1,12345,777]) {
  const w = generateTerrain(seed); const sim = createSim(w, generateFeatures(w));
  const races = () => { const c = {}; for (const s of sim.aliveSettlements()) c[s.race] = (c[s.race]||0)+1; return c; };
  console.log(seed, 'start places', JSON.stringify(races()));
  for (let y = 0; y < 400; y++) sim.tick();
  console.log('end places', JSON.stringify(races()));
  for (const r of sim.realms.filter(r=>r.race==='fae'||r.race==='gnome'||r.race==='birdman')) console.log(' ', r.race, r.name, r.alive, r.founded, r.fallen ?? r.fallYear, r.fallReason);
  for (const r of sim.realms.filter(r=>r.race==='undead')) console.log(' undead', r.founded, r.fallYear ?? r.fallen, r.fallReason);
}
