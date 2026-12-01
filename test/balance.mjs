// Pace of history over several worlds: node test/balance.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';

const seeds = (process.argv[2] || '1,2,7,42,99').split(',').map(Number), years = Number(process.argv[3] || 500);
const total = {}, add = (k, v) => (total[k] = (total[k] || 0) + v);
for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  const wars = [0, 0, 0, 0, 0];
  for (let y = 0; y < years; y++) {
    sim.tick();
    if (y % 10 === 0) for (const r of sim.aliveRealms()) {
      const c = sim.ruler(r);
      if (!c || r.race === 'undead') continue;
      add('rulersSeen', 1); add('corruption', r.corruption); add('stability', r.stability); add('legitimacy', r.legitimacy);
      for (const k of ['stab', 'leg', 'cor', 'unrest', 'gold']) add(`t_${k}`, c.temper?.[k] || 0);
      for (const k of ['war', 'bold']) add(`t_${k}`, c.temper?.[k] || 1);
      for (const k of ['wisdom', 'ambition', 'greed', 'charisma']) add(`a_${k}`, c[k]);
    }
  }
  for (const e of sim.events) {
    add('events', 1);
    if (e.cat === 'war') wars[Math.min(4, Math.floor((e.year - 1) / 100))]++;
    if (e.cat === 'court' || e.cat === 'politics') add(`${e.cat}:${e.sub}`, 1);
  }
  for (const e of sim.events) {
    if (['settlement', 'battle', 'monster', 'stampede'].includes(e.cat)) add(`${e.cat}:${e.sub}`, 1);
  }
  let land = 0, held = 0;
  for (let i = 0; i < sim.owner.length; i++) if (!w.ocean[i]) { land++; if (sim.owner[i] >= 0) held++; }
  add('landHeld%', (held / land) * 100); add('settlements', sim.aliveSettlements().length);
  add('wars', wars.reduce((a, b) => a + b, 0)); add('alive', sim.aliveRealms().length); add('heads', new Set(sim.realms.flatMap((r) => r.rulers)).size);
  add('pop', sim.population().living);
  console.log(`seed ${seed}: wars per century ${wars.join(', ')}; realms ${sim.aliveRealms().length}`);
}
const n = seeds.length, seen = total.rulersSeen || 1;
for (const [k, v] of Object.entries(total)) if (k !== 'rulersSeen') console.log(k.padEnd(22), /^(t_|a_|corr|stab|legit)/.test(k) ? (v / seen).toFixed(3) : Math.round(v / n));
