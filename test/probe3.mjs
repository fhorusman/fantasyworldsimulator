import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
const run = (seed, years) => { const w = generateTerrain(seed); const sim = createSim(w, generateFeatures(w)); for (let y = 0; y < years; y++) sim.tick(); return sim; };
for (const seed of [1, 2, 3, 99, 2024]) {
  const sim = run(seed, 500);
  const top = sim.aliveRealms().sort((a,b)=>b.population-a.population).slice(0,3).map(r=>`${r.name} ${(r.population/sim.history.at(-1).living*100).toFixed(0)}% ${r.places}pl`);
  const races = {}; for (const s of sim.aliveSettlements()) races[s.race]=(races[s.race]||0)+1;
  const u = sim.realms.filter(r=>r.race==='undead').map(r=>{const f=sim.events.find(e=>e.cat==='fall'&&e.realms.includes(r.id)); return `${r.founded}-${f?.year??'alive'}`});
  console.log(seed, 'pop', sim.history.at(-1).living, 'top', top.join(' | '), JSON.stringify(races), 'undead', u.join(' '));
}
const a = run(5, 150), b = run(5, 150);
const sig = (s) => JSON.stringify([s.history, s.events.map(e=>e.title+e.text)]);
console.log('deterministic', sig(a) === sig(b), sig(a).length);
