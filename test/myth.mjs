// Stage 25 checks: node test/myth.mjs [seeds] [years]
// 1. every world has a frame, six chapters, a view for every people, no stray tokens; frames vary across worlds
// 2. 0-2 false gods; titles and gender agree; named ley lines are unique and exist
// 3. the myth draws nothing from the history stream, and the same seed gives the same myth and history
// 4. a false god never blesses a hero and its miracles say no god answered; a made-true god is recorded
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { RACES } from '../src/sim/defs.js';
import * as myth from '../src/sim/myth.js';

const seeds = (process.argv[2] || '1,2,3,5,7,11,13,42,99,123,777,2024').split(',').map(Number), years = Number(process.argv[3] || 250);
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const make = (seed) => { const w = generateTerrain(seed); return createSim(w, generateFeatures(w)); };
const frames = new Set(), falseCount = [0, 0, 0], kinds = { ascents: 0, falseMiracles: 0, trueMiracles: 0, heroesBlessedByFalse: 0 };
let bent = 0, versions = 0, namedLines = 0;

for (const seed of seeds) {
  const sim = make(seed), c = sim.cosmos;
  if (!c) { fail(`seed ${seed}: no cosmos`); continue; }
  frames.add(c.frame);
  if (c.chapters.length !== 6) fail(`seed ${seed}: ${c.chapters.length} chapters`);
  for (const ch of c.chapters) if (/[{}]|undefined|NaN/.test(ch.text)) fail(`seed ${seed}: bad chapter text "${ch.text}"`);
  const nf = sim.gods.filter((g) => g.real === false).length;
  if (nf > 2) fail(`seed ${seed}: ${nf} false gods`); else falseCount[nf]++;
  for (const g of sim.gods) {
    const f = /(mother|lady|queen|mistress|sister|maiden)/i.test(g.title), m = /(father|lord|king|brother)/i.test(g.title);
    if (f && !g.female) fail(`seed ${seed}: ${g.name} ${g.title} is not a goddess`);
    if (m && !f && g.female) fail(`seed ${seed}: ${g.name} ${g.title} is not a god`);
  }
  for (const k of Object.keys(RACES)) {
    const v = c.views[k];
    if (!v) { fail(`seed ${seed}: no version for ${k}`); continue; }
    versions++;
    if (v.lines.length !== 6 || v.lines.some((l) => /[{}]|undefined/.test(l.text))) fail(`seed ${seed}: bad version for ${k}`);
    if (v.lines.some((l) => l.changed)) bent++;
  }
  const names = c.lines.map((l) => l.name);
  if (new Set(names).size !== names.length) fail(`seed ${seed}: repeated line names`);
  if (c.lines.some((l) => !sim.world.leyLines[l.i])) fail(`seed ${seed}: a named line does not exist`);
  namedLines += names.length;
  // the myth uses no numbers from the history stream
  const next = sim.rng.next.bind(sim.rng); let used = 0;
  sim.rng.next = () => { used++; return next(); };
  myth.initMyth(sim); myth.year(sim);
  sim.rng.next = next;
  if (used) fail(`seed ${seed}: the myth drew ${used} numbers from the history stream`);
}
if (frames.size < 3) fail(`only ${frames.size} frames across ${seeds.length} worlds`);
if (versions && bent / versions < 0.8) fail(`only ${Math.round((100 * bent) / versions)}% of versions differ from the true myth`);
if (!namedLines) fail('no named ley lines');

// long runs: determinism and what false gods do
for (const seed of seeds.slice(0, 4)) {
  const run = () => { const s = make(seed); for (let y = 0; y < years; y++) s.tick(); return s; };
  const a = run(), b = run();
  const shape = (s) => s.events.map((e) => `${e.id}|${e.year}|${e.cat}|${e.sub}|${e.title}|${e.text}`).join('\n') + JSON.stringify(s.cosmos);
  if (shape(a) !== shape(b)) fail(`seed ${seed}: two runs differ`);
  const falseIds = new Set(a.cosmos.falseGods);
  for (const h of a.demon?.heroes || []) if (falseIds.has(h.god) && a.gods[h.god].real === false) { kinds.heroesBlessedByFalse++; fail(`seed ${seed}: a false god blessed a hero`); }
  for (const e of a.events) {
    if (e.sub === 'ascent') kinds.ascents++;
    if (e.sub === 'miracle' && e.cat === 'legend') {
      const god = a.gods.find((g) => e.title.includes(g.name));
      const eff = (e.fields || []).find((f) => f[0] === 'Effect')?.[1] || '';
      if (god && falseIds.has(god.id) && !a.gods[god.id].ascended) { kinds.falseMiracles++; if (!/no god answered/.test(eff)) fail(`seed ${seed}: a false god's miracle claims real effect`); }
      else kinds.trueMiracles++;
    }
  }
}
console.log(`frames ${[...frames].join(', ')} | false gods per world (0,1,2): ${falseCount.join(', ')} | versions bent ${bent}/${versions} | named lines ${namedLines} | miracles true ${kinds.trueMiracles}, false ${kinds.falseMiracles} | gods made true ${kinds.ascents}`);
console.log(bad ? `${bad} FAILURES` : 'myth: all checks pass');
process.exit(bad ? 1 : 0);
