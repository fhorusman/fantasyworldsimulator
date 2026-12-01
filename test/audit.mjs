// Event details over long histories, plus the stage 6 measures: causes of war and succession paths.
// node test/audit.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { CAUSES } from '../src/sim/causes.js';
import { RACES } from '../src/sim/defs.js';
const seeds = (process.argv[2] || '11,4242,90001').split(',').map(Number), years = Number(process.argv[3] || 700);
const agg = new Map(), problems = new Map();
const causes = {}, paths = {}, late = [], fails = [];
// how a seat changed hands, read from the record that tells it
const PATH = (e) => {
  if (e.cat === 'diplomacy' && e.sub === 'union') return 'union by marriage';
  if (e.cat !== 'politics') return null;
  if (e.sub === 'succession') return /^House /.test(e.title) ? 'distant kin' : /succeeds in/.test(e.title) ? 'heir by blood' : /mourns and elects/.test(e.title) ? 'election after death' : /new master/.test(e.title) ? 'undead master' : 'other';
  return { regency: 'child heir', crisis: 'crisis, realm splits', claim: 'foreign claim refused', elders: e.title.includes('name') ? 'named by the elders' : 'elders call a gathering', gathering: e.title.includes('emergency') ? 'emergency gathering' : e.title.includes('defeats') ? 'won at the gathering' : 'leader held the gathering', challenge: e.title.includes('unseats') ? 'won by challenge' : 'challenge failed', election: 'election', abdication: 'forced abdication', coup: 'coup' }[e.sub] || null;
};
for (const seed of seeds) {
  const w = generateTerrain(seed), f = generateFeatures(w), s = createSim(w, f);
  const alive = Array(Math.ceil(years / 100)).fill(0);
  for (let i = 0; i < years; i++) { s.tick(); alive[Math.floor(i / 100)] += s.aliveRealms().filter((r) => r.race !== 'undead').reduce((t, r) => t + RACES[r.race].aggression, 0) / 100; }
  for (const e of s.events) {
    const k = `${e.cat}/${e.sub || '-'}`;
    const a = agg.get(k) || { n: 0, keys: new Set(), tables: new Set(), ex: e.title };
    a.n++; e.fields.forEach(([q]) => a.keys.add(q)); e.tables.forEach((t) => a.tables.add(`${t.title}(${t.head.join(',')}:${t.rows.map((r) => r[0]).slice(0, 5).join('/')})`.slice(0, 120)));
    agg.set(k, a);
    const text = JSON.stringify([e.title, e.text, e.fields, e.tables]);
    const bad = text.match(/.{0,50}(undefined|NaN|\[object|null\b| {2}\w| ,|\.\.(?!\.)| a [aeiouAEIOU]\w+ ).{0,40}/);
    if (bad && !problems.has(k)) problems.set(k, bad[0]);
    const p = PATH(e);
    if (p) paths[p] = (paths[p] || 0) + 1;
  }
  const cent = Array(Math.ceil(years / 100)).fill(0);
  for (const war of s.wars) {
    causes[war.cause] = (causes[war.cause] || 0) + 1;
    cent[Math.min(cent.length - 1, Math.floor((war.start - 1) / 100))]++;
    if (!CAUSES[war.cause]) fails.push(`war ${war.name} has unknown cause ${war.cause}`);
  }
  late.push(cent.map((v, i) => v / Math.max(1, alive[i])));
  console.log(`seed ${seed}: wars per century ${cent.join('-')}; warlike realms (weighted by how warlike each people is) ${alive.map(Math.round).join('-')}; wars per warlike realm ${late.at(-1).map((v) => v.toFixed(2)).join('-')}`);
}
if (!process.argv.includes('--quiet')) for (const [k, a] of [...agg].sort()) console.log(k.padEnd(26), String(a.n).padStart(6), [...a.keys].join('|'), a.tables.size ? '\n      ' + [...a.tables][0] : '');
console.log('TEXT', [...problems]);
const n = Object.values(causes).reduce((a, b) => a + b, 0);
const share = (k) => (causes[k] || 0) / n;
console.log('CAUSES', Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / n * 100).toFixed(1)}%`).join(', '));
console.log('LAWFUL', `${(Object.entries(causes).filter(([k]) => CAUSES[k]?.just).reduce((t, [, v]) => t + v, 0) / n * 100).toFixed(1)}%`);
console.log('PATHS', Object.entries(paths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
// checks
if (Object.keys(causes).length < 10) fails.push(`only ${Object.keys(causes).length} kinds of cause`);
if (share('ambition') + share('ruler') + share('hunger') + share('riches') > 0.5) fails.push('more than half of all wars have no lawful cause');
for (const k of ['ambition', 'reclaim', 'succession', 'vengeance', 'border', 'kin', 'ally']) if (!causes[k]) fails.push(`no war for cause ${k}`);
for (const p of ['heir by blood', 'child heir', 'distant kin', 'crisis, realm splits', 'foreign claim refused', 'won at the gathering', 'leader held the gathering', 'named by the elders', 'elders call a gathering', 'emergency gathering', 'won by challenge', 'election']) if (!paths[p]) fails.push(`succession path never seen: ${p}`);
// averaged over the worlds, since one world's history swings widely
if (late[0].length >= 5) {
  const avg = (i, j) => late.reduce((t, c) => t + (c[i] + c[j]) / 2, 0) / late.length;
  const early = avg(0, 1), after = avg(3, 4);
  console.log('WARS PER WARLIKE REALM', `years 1-200 ${early.toFixed(2)}, years 301-500 ${after.toFixed(2)} a century (${(after / early * 100).toFixed(0)}%)`);
  if (after < early * 0.7) fails.push(`wars per warlike realm after year 300 fell to ${after.toFixed(2)} a century from ${early.toFixed(2)}`);
}
const kept = (paths['leader held the gathering'] || 0) / ((paths['leader held the gathering'] || 0) + (paths['won at the gathering'] || 1));
console.log('LEADERS KEEP THE SEAT at', `${(kept * 100).toFixed(0)}% of gatherings`);
if (kept < 0.35 || kept > 0.75) fails.push('leaders keep the seat too rarely or too often at the gathering');
if (problems.size) fails.push(`text problems in ${problems.size} kinds of record`);
console.log(fails.length ? `FAIL\n  ${fails.join('\n  ')}` : 'PASS');
process.exitCode = fails.length ? 1 : 0;
