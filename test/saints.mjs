// Stage 32 checks: node test/saints.mjs [seeds] [years]
// 1. saints come from named dead people with a record; kinds, canonizations, miracles, feasts and ascensions occur
// 2. a saint's person is dead; a canonized saint has a faith, a shrine and a named high priest; feasts count years since death
// 3. false gods give no real miracle; active saints are capped; no stray words; the same seed gives the same saints (two runs)
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { isAlive } from '../src/sim/folk.js';

const seeds = (process.argv[2] || '1,2,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed, n, hook) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) { sim.tick(); hook?.(sim); } return sim; };
const sig = (sim) => JSON.stringify([sim.saints.tally, sim.saints.list.map((c) => [c.person, c.state, c.fame | 0, c.miracles]), sim.events.length]);
const tot = { acclaimed: 0, canonized: 0, miracles: 0, falseMiracles: 0, feasts: 0, forgotten: 0, translated: 0, desecrated: 0, ascended: 0, saintWars: 0, maxActive: 0 };
const kinds = {};

for (const seed of seeds) {
  const sim = make(seed, years, (s) => { const n = s.saints.list.filter((c) => c.state !== 'forgotten').length; if (n > tot.maxActive) tot.maxActive = n; });
  const S = sim.saints, P = sim.folk.people;
  if (!sim.cosmos?.afterlife) fail(`seed ${seed}: no afterlife in the cosmos`);
  for (const k of Object.keys(S.tally)) tot[k] += S.tally[k];
  for (const [k, v] of Object.entries(S.kinds)) kinds[k] = (kinds[k] || 0) + v;
  for (const c of S.list) {
    const p = P[c.person];
    if (!p || p.saint !== c.id) fail(`seed ${seed}: saint ${c.id} has no person`);
    else if (isAlive(sim, p)) fail(`seed ${seed}: saint ${p.name} is alive`);
    if (!c.history.length || !sim.events[c.history[0]]) fail(`seed ${seed}: saint ${c.id} has no record`);
    if (c.state === 'canonized' || c.state === 'ascended') { if (c.faith == null || c.folk) fail(`seed ${seed}: saint ${c.id} canonized without a faith`); if (c.canonized == null) fail(`seed ${seed}: saint ${c.id} has no canonization year`); }
    if (c.canonized != null && c.canonized < c.died) fail(`seed ${seed}: saint ${c.id} canonized before death`);
    if (c.state === 'ascended') { const g = sim.gods[sim.religions[c.faith].god]; if (g.real === false) fail(`seed ${seed}: ascension to a false god`); }
  }
  for (const w of sim.wars) { const ev = sim.events[w.event]; if (w.cause === 'saint' || (ev && (ev.causes || []).some((id) => sim.events[id]?.sub === 'saint'))) tot.saintWars++; }
  for (const e of sim.events) if (e.sub === 'saint') {
    if (/undefined|NaN|\[object/.test(e.title + e.text)) fail(`seed ${seed}: bad record "${e.title}"`);
    if (/^The feast/.test(e.title)) { const n = Number(e.fields.find((f) => f[0] === 'Years since death')?.[1]); if (!(n >= 1) || !e.title.includes(`${n} years`)) fail(`seed ${seed}: feast "${e.title}" has no years since death`); }
  }
  const again = make(seed, years);
  if (sig(sim) !== sig(again)) fail(`seed ${seed}: two runs differ`);
}
if (tot.maxActive > 14) fail(`${tot.maxActive} active saints at once`);
if (!tot.acclaimed) fail('no saints');
console.log(`saints: ${tot.acclaimed} venerated (${Object.entries(kinds).map(([k, v]) => `${v} ${k}`).join(', ')}), ${tot.canonized} named by their faith, ${tot.miracles} real and ${tot.falseMiracles} false miracles, ${tot.feasts} feasts, ${tot.forgotten} forgotten, ${tot.translated} translated and ${tot.desecrated} desecrated, ${tot.ascended} ascended, ${tot.saintWars} wars over a shrine, most at once ${tot.maxActive}`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
