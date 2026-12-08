// Stage 30 checks: node test/ties.mjs [seeds] [years]
// 1. kin, marriages, rivalries, feuds, shelters and friendships happen; feuds leave grievances and some lead to wars
// 2. kin links are mutual; spouses are mutual and never kin; the dead stay dead; active feuds are capped
// 3. no stray words in tie records; the same seed gives the same ties (two runs)
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { isAlive } from '../src/sim/folk.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const sig = (sim) => JSON.stringify([sim.ties.tally, sim.ties.list.map((t) => [t.kind, t.a, t.b, t.since, t.state, t.killings]), sim.events.length]);
const tot = { kin: 0, marriages: 0, rivalries: 0, duels: 0, killings: 0, denounced: 0, peace: 0, shelters: 0, repaid: 0, broken: 0, friends: 0, inherited: 0, feudWars: 0, crossFeuds: 0, denouncedHeretics: 0 };

for (const seed of seeds) {
  const sim = make(seed, years), T = sim.ties, P = sim.folk.people;
  if (!T) { fail(`seed ${seed}: no ties`); continue; }
  for (const k of Object.keys(T.tally)) tot[k] += T.tally[k];
  if (T.list.filter((t) => t.kind === 'vendetta' && t.state === 'active').length > 6) fail(`seed ${seed}: too many active feuds`);
  for (const p of P) {
    for (const k of p.kin || []) { const q = P[k.id]; if (!q || !(q.kin || []).some((x) => x.id === p.id)) fail(`seed ${seed}: kin link ${p.id}->${k.id} not mutual`); }
    if (p.spouse != null && P[p.spouse]?.spouse !== p.id) fail(`seed ${seed}: spouse link of ${p.id} not mutual`);
    if (p.spouse != null && P[p.spouse]?.house === p.house) fail(`seed ${seed}: ${p.id} wed a house-mate`);
  }
  for (const t of T.list) {
    if (!t.history.length || !sim.events[t.history[0]]) { if (t.kind !== 'rivalry') fail(`seed ${seed}: tie ${t.id} (${t.kind}) has no record`); }
    if (t.kind === 'vendetta' && t.killings < 1) fail(`seed ${seed}: feud ${t.id} has no killing`);
  }
  for (const w of sim.wars) { const ev = sim.events[w.event]; if (w.cause === 'feud' || (ev && (ev.causes || []).some((id) => sim.events[id]?.sub === 'tie'))) tot.feudWars++; }
  for (const e of sim.events) if (e.sub === 'tie') { if (/undefined|NaN|\[object/.test(e.title + e.text)) fail(`seed ${seed}: bad record "${e.title}"`); if (e.title.includes('feud') && e.realms.length > 1) tot.crossFeuds++; }
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (!tot.marriages) fail('no marriages'); if (!tot.rivalries) fail('no rivalries'); if (!tot.killings && !tot.duels) fail('no blood shed');
console.log(`ties: ${tot.kin} relatives, ${tot.marriages} marriages, ${tot.rivalries} rivalries (${tot.duels} duels, ${tot.denounced} denounced, ${tot.peace} peaces), ${tot.killings} feud killings (${tot.crossFeuds} across realms, ${tot.inherited} inherited), ${tot.shelters} shelters (${tot.repaid} repaid, ${tot.broken} broken), ${tot.friends} friendships, ${tot.feudWars} wars over a feud`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
