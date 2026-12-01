import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
const seeds = (process.argv[2] || '1').split(',').map(Number);
const years = Number(process.argv[3] || 100);
const verbose = process.argv[4] === 'v';
for (const seed of seeds) {
  const w = generateTerrain(seed); const f = generateFeatures(w);
  const sim = createSim(w, f);
  const t0 = Date.now(); let worst = 0;
  const h0 = sim.history[0];
  console.log(`seed ${seed} start: pop ${h0.living} realms ${h0.realms} places ${h0.settlements} monsters ${h0.monsters} beasts ${sim.beasts.length}`);
  for (let y = 1; y <= years; y++) {
    const t = Date.now();
    try { sim.tick(); } catch (e) { console.log('CRASH year', sim.year, e.stack); process.exit(1); }
    worst = Math.max(worst, Date.now() - t);
    // invariants
    const bad = (m) => { console.log('INVARIANT', seed, sim.year, m); process.exit(1); };
    for (const s of sim.settlements) if (s.state === 'alive') {
      if (!Number.isFinite(s.pop) || s.pop < 0) bad('pop ' + s.name + ' ' + s.pop);
      if (!sim.realms[s.realm].alive) bad(`settlement ${s.name} owned by dead realm ${sim.realms[s.realm].name} ${sim.realms[s.realm].fallReason}`);
    }
    for (const r of sim.realms) if (r.alive) {
      if (!sim.chars[r.ruler]?.alive) bad(`dead ruler ${r.name} ${r.gov} ${sim.chars[r.ruler]?.cause}`);
      for (const k of ['stability', 'legitimacy', 'corruption', 'treasury', 'exhaustion', 'losses']) if (!Number.isFinite(r[k])) bad(`${k} ${r.name} ${r[k]}`);
    }
    for (const w of sim.wars) if (w.active) {
      if (!w.att.length || !w.def.length) bad('empty war ' + w.name);
      for (const i of [...w.att, ...w.def]) if (!sim.realms[i].alive) bad(`dead realm in war ${sim.realms[i].name} ${w.name} ${sim.realms[i].fallReason}`);
      if (new Set([...w.att, ...w.def]).size !== w.att.length + w.def.length) bad('dup in war ' + w.name);
    }
    if (y % Math.max(1, Math.floor(years / 10)) === 0) {
      const h = sim.history.at(-1);
      console.log(`  y${y}: pop ${h.living} undead ${h.undead} realms ${h.realms} places ${h.settlements} monsters ${h.monsters} wars ${h.wars} events ${sim.events.length}`);
    }
  }
  const ms = Date.now() - t0;
  const cats = {}; for (const e of sim.events) { const k = e.cat + (e.sub ? ':' + e.sub : ''); cats[k] = (cats[k] || 0) + 1; }
  console.log(`  ${ms}ms, ${(ms / years).toFixed(1)}ms/yr, worst ${worst}ms. races ${JSON.stringify(sim.history.at(-1).byRace)}`);
  console.log('  beasts alive', sim.beasts.filter((b) => b.alive).length, '/', sim.beasts.length, 'wonders', sim.wonders.filter((w) => w.alive).length, 'artifacts', sim.artifacts.length);
  console.log('  ' + Object.entries(cats).sort().map(([k, v]) => `${k}=${v}`).join(' '));
  if (verbose) for (const cat of ['war', 'battle', 'peace', 'disaster', 'stampede', 'diplomacy', 'legend', 'rise', 'fall', 'politics']) { const e = sim.events.filter((q) => q.cat === cat && q.year > 3).at(-1); if (e) console.log(JSON.stringify(e)); }
}
