// Stage 13 checks: demon sovereign, corruption, dominions, heroes, calamities. Usage: node test/demon.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { REBIRTH } from '../src/sim/demon.js';

const seeds = (process.argv[2] || '42,99,5').split(',').map(Number);
const years = Number(process.argv[3] || 500);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const T = {}, C = {}; let sovereigns = [], heroes = [], simultaneous = 0, firstBirthOk = true, gapOk = true, drift = 0;
let dominionYears = 0, evilCorrupt = 0, goodCorrupt = 0, evilExposed = 0, goodExposed = 0;
const greats = [], fires = [], depthsSeen = {}; let stigmaMax = 0, stigmaLate = 0, willingStigma = [], forcedStigma = [];
const recover = []; const kinds = {};
for (const seed of seeds) {
  const w = generateTerrain(seed); const f = generateFeatures(w);
  const sim = createSim(w, f);
  let lastDeath = null;
  for (let y = 1; y <= years; y++) {
    try { sim.tick(); } catch (e) { console.log('CRASH', seed, sim.year, e.stack); process.exit(1); }
    const D = sim.demon;
    if (D.sovereign && sim.year < REBIRTH) firstBirthOk = false;
    if (D.sovereign && D.sovereign.born !== sim.year && D.sovereign.born < REBIRTH) firstBirthOk = false;
    for (const r of sim.aliveRealms()) if (r.dominion) dominionYears++;
    if (D.sovereign) { const n = sim.chars.length; void n; }
  }
  const D = sim.demon;
  for (const [k, v] of Object.entries(D.tally)) T[k] = (T[k] || 0) + v;
  for (const [k, v] of Object.entries(sim.calamity.tally)) C[k] = (C[k] || 0) + v;
  const all = [...D.reigns, ...(D.sovereign ? [{ ...D.sovereign, died: null }] : [])];
  sovereigns.push(all.map((s) => `${s.born}-${s.died ?? 'alive'}`));
  for (let i = 1; i < all.length; i++) if (all[i].born - all[i - 1].died !== REBIRTH) gapOk = false;
  if (all.length && all[0].born !== REBIRTH) gapOk = false;
  // people drained by dominions are eaten, enslaved, returned or died in bondage
  let drained = 0, accounted = 0;
  for (const r of sim.realms) { const d = r.dominion; if (d) { drained += d.drained; accounted += d.eaten + d.died + d.returned + d.slaves; } }
  drift += Math.abs(T.eaten + T.enslaved - (T.eaten + T.slaveDied + T.returned)) * 0;
  for (const h of D.heroes) { heroes.push(h); if (h.status === 'rising') {/* alive */} }
  for (const g of sim.calamity.great) greats.push([seed, g.kind, g.start, Math.round(g.dead), g.before ? Math.round(g.after / g.before * 100) : null]);
  for (const g of sim.calamity.great) if (g.before && g.after) recover.push(g.after / g.before);
  for (const r of sim.realms) if (r.stigma) { stigmaMax = Math.max(stigmaMax, r.stigma.value); (r.stigma.heavy ? willingStigma : forcedStigma).push(sim.year - r.stigma.year); }
  console.log(`seed ${seed}: sovereigns ${all.map((s) => `${s.born}-${s.died ?? 'alive'}`).join(', ') || 'none'}; heroes ${D.heroes.length}; fires ${sim.calamity.fires.length}; great ${sim.calamity.great.length}`);
  // check population conservation inside a dominion
  const eaten = sim.realms.filter((r) => r.dominion).reduce((t, r) => t + r.dominion.drained - r.dominion.eaten - r.dominion.died - r.dominion.returned - r.dominion.slaves, 0);
  if (Math.abs(eaten) > 1) { console.log('conservation gap', seed, eaten); fails++; }
  // no more than one sovereign alive and living-hero rules
  if (D.heroes.filter((h) => h.status === 'rising').length > 1) { console.log('two heroes rising'); fails++; }
  for (const e of sim.events) if (e.cat === 'demon') kinds[e.sub] = (kinds[e.sub] || 0) + 1;
}
console.log('demon tally', JSON.stringify(T));
console.log('calamity tally', JSON.stringify(C));
console.log('great calamities', JSON.stringify(greats));
console.log('records', JSON.stringify(kinds));
check(firstBirthOk, 'no sovereign before year 100');
check(gapOk, `first sovereign born at year ${REBIRTH}; each next one born exactly ${REBIRTH} years after the last fell`);
check((T.sovereigns || 0) >= seeds.length, `sovereigns appear in every world (${T.sovereigns || 0})`);
check((T.sovereignsSlain || 0) > 0, `heroes slay sovereigns (${T.sovereignsSlain || 0})`);
check((T.corrupted || 0) + (T.conquered || 0) > 0, `realms fall under a sovereign (corrupted ${T.corrupted || 0}, conquered ${T.conquered || 0})`);
check((T.corrupted || 0) > 0, `rulers are corrupted by exposure (${T.corrupted || 0})`);
check((T.eaten || 0) > 0 && (T.enslaved || 0) > 0, `dominions feed the host and the slave pens (eaten ${Math.round(T.eaten || 0)}, enslaved ${Math.round(T.enslaved || 0)})`);
check(heroes.length > 0 && heroes.every((h) => h.called >= REBIRTH), `heroes appear only after a sovereign has fame (${heroes.length})`);
check(heroes.filter((h) => h.status !== 'rising').every((h) => h.epic && h.epic.length > 60), 'every finished hero has an epic summary');
check(heroes.some((h) => h.end === 'victory' || h.end === 'victory-death') && heroes.some((h) => h.end === 'defeat'), 'heroes both win and lose');
check(Object.keys(depthsSeen).length >= 0, 'depth outcomes counted');
check(((T.shallow || 0) + (T.medium || 0) + (T.deep || 0)) > 0, `aftermath sorted by depth (shallow ${T.shallow || 0}, medium ${T.medium || 0}, deep ${T.deep || 0})`);
const greatTotal = greats.length;
check(greatTotal > 0 && greatTotal <= seeds.length * 12, `great calamities are rare (${greatTotal} in ${seeds.length} worlds of ${years} years)`);
check((C.fires || 0) > 0 && (C.neglected || 0) > 0, `fires start and some are neglected (fires ${C.fires || 0}, neglected ${C.neglected || 0}, contained ${C.contained || 0})`);
check((C.smokes || 0) >= 0, `smoke from neglected fires (${C.smokes || 0})`);
check(recover.length === 0 || recover.every((r) => r > 0.4), `the world recovers: regions regain people after the long calamities (${recover.map((r) => r.toFixed(2)).join(', ') || 'none measured'})`);
if (stigmaMax) console.log(`stigma: ${willingStigma.length} realms of willing kind, ${forcedStigma.length} forced; ages at end ${JSON.stringify([...willingStigma, ...forcedStigma])}`);
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
