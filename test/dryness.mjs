// Stage 36: how repetitive the chronicle reads. node test/dryness.mjs [seeds] [years]
// Counts records of importance 2+ (the plan's baseline: claude/chronicle-atlas-plan-dryness-culture-minds.md).
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
const seeds = (process.argv[2] || '7').split(',').map(Number), years = Number(process.argv[3] || 300);
const quotes = (t) => [...t.matchAll(/“([^”]+)”/g)].map((m) => m[1]);
const opener = (e) => { const lead = e.plain ? e.text.slice(0, e.text.indexOf(e.plain)).trim() : ''; return lead || null; };
const sum = { records: 0, years: 0, quotes: 0, distinct: 0, over5: 0, top55: 0, withLead: 0, named: 0, big: 0, echoed: 0, ms: 0, folk: 0, shapes: 0, worst: 0, contra: 0 };
const kinds = {};
for (const seed of seeds) {
  const t0 = Date.now();
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) sim.tick();
  sum.ms += Date.now() - t0;
  const ev = sim.events.filter((e) => e.importance >= 2);
  sum.records += ev.length; sum.years += years;
  const uses = new Map(), leads = new Map();
  for (const e of ev) {
    for (const q of quotes(e.text.replace(e.plain || '', ''))) uses.set(q, (uses.get(q) || 0) + 1);
    const l = opener(e);
    if (l) leads.set(l, (leads.get(l) || 0) + 1);
    const k = kinds[e.cat] || (kinds[e.cat] = { n: 0, leads: new Set() });
    if (['peace', 'fall', 'hero'].includes(e.cat) && l) { k.n++; k.leads.add(`${seed}:${l}`); }
  }
  for (const n of uses.values()) { sum.quotes += n; if (n >= 5) sum.over5++; }
  sum.distinct += uses.size;
  const top = [...leads.values()].sort((a, b) => b - a).slice(0, 55).reduce((a, b) => a + b, 0);
  sum.top55 += top; sum.withLead += ev.length;
  const named = new Set();
  for (const p of sim.folk.people) for (const id of p.history || []) named.add(id);
  const own = sim.events.filter((e) => e.sub !== 'echo');
  sum.named += own.filter((e) => named.has(e.id) || e.hands?.length).length / own.length;
  sum.folk += own.filter((e) => named.has(e.id)).length / own.length;
  // shapes: the same sentence with names and numbers taken out, which a swapped place name cannot hide
  const names = [...sim.realms.map((r) => r.name), ...sim.settlements.map((s) => s.name), ...sim.chars.map((c) => c && `${c.name} ${c.house || ''}`.trim())].filter(Boolean).sort((a, b) => b.length - a.length);
  const bare = (q) => { let t = q; for (const n of names) if (t.includes(n)) t = t.split(n).join('_'); return t.replace(/\d[\d,]*/g, '#').replace(/‘[^’]*’/g, '_'); };
  const shapes = new Map();
  for (const [q, n] of uses) { const k = bare(q); shapes.set(k, (shapes.get(k) || 0) + n); }
  sum.shapes += shapes.size; sum.worst = Math.max(sum.worst, ...shapes.values());
  // lines that contradict their record
  for (const e of sim.events) if (/ink is not dry|It was only the ruler|\{\w+\}|undefined|NaN/.test(e.text) || (e.cat !== 'echo' && /No one died\./.test(e.plain || '') && /new graves|bury them/.test(e.text))) sum.contra++;
  const echoed = new Set(sim.events.filter((e) => e.sub === 'echo').flatMap((e) => e.causes));
  const big = sim.events.filter((e) => e.importance >= 4 && e.sub !== 'echo' && e.year <= years - 6);
  sum.big += big.length; sum.echoed += big.filter((e) => echoed.has(e.id)).length;
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : 'n/a');
console.log(`records a year (importance 2+): ${(sum.records / sum.years).toFixed(1)}`);
console.log(`distinct quotes: ${sum.distinct} of ${sum.quotes} (${pct(sum.distinct, sum.quotes)}); target over 85%`);
console.log(`quotes used 5+ times: ${(sum.over5 / seeds.length).toFixed(0)} a world; target under 30`);
console.log(`records opening with one of the 55 most used lines: ${pct(sum.top55, sum.withLead)}; target under 10%`);
for (const c of ['peace', 'fall', 'hero']) if (kinds[c]) console.log(`${c}: ${kinds[c].leads.size} distinct openers for ${kinds[c].n} records; target ${Math.ceil(kinds[c].n / 5)}+`);
console.log(`quote shapes (names and numbers removed): ${sum.shapes} of ${sum.quotes} (${pct(sum.shapes, sum.quotes)}); most used shape ${sum.worst} times`);
console.log(`events with a named non-ruler actor: ${(100 * sum.named / seeds.length).toFixed(1)}% (${(100 * sum.folk / seeds.length).toFixed(1)}% before named hands); target 35%+`);
console.log(`lines contradicting their record: ${sum.contra}`);
console.log(`importance 4+ records with an echo: ${pct(sum.echoed, sum.big)} of ${sum.big}; target over 60%`);
const fail = sum.distinct / sum.quotes < 0.85 || sum.over5 / seeds.length >= 30 || sum.top55 / sum.withLead >= 0.1 || sum.named / seeds.length < 0.35 || sum.echoed / sum.big < 0.6 || sum.contra > 0;
process.exitCode = fail ? 1 : 0;
console.log(fail ? 'FAILED' : 'ok');
console.log(`time: ${(sum.ms / 1000).toFixed(0)} s`);
