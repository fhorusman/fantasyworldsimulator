import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
const agg = new Map(), problems = new Map();
for (const seed of [11, 4242, 90001]) {
  const w = generateTerrain(seed), f = generateFeatures(w), s = createSim(w, f);
  for (let i = 0; i < 700; i++) s.tick();
  for (const e of s.events) {
    const k = `${e.cat}/${e.sub || '-'}`;
    const a = agg.get(k) || { n: 0, keys: new Set(), tables: new Set(), ex: e.title };
    a.n++; e.fields.forEach(([q]) => a.keys.add(q)); e.tables.forEach((t) => a.tables.add(`${t.title}(${t.head.join(',')}:${t.rows.map((r) => r[0]).slice(0, 5).join('/')})`.slice(0, 120)));
    agg.set(k, a);
    const text = JSON.stringify([e.title, e.text, e.fields, e.tables]);
    const bad = text.match(/.{0,50}(undefined|NaN|\[object|null\b| {2}\w| ,|\.\.(?!\.)| a [aeiouAEIOU]\w+ ).{0,40}/);
    if (bad && !problems.has(k)) problems.set(k, bad[0]);
  }
}
for (const [k, a] of [...agg].sort()) console.log(k.padEnd(26), String(a.n).padStart(6), [...a.keys].join('|'), a.tables.size ? '\n      ' + [...a.tables][0] : '');
console.log('TEXT', [...problems]);
