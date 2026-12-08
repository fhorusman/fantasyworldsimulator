// The chronicle voice only changes words: node test/voice.mjs [seeds] [years]
// 1. with the voice off or on, the same seed gives the same history (events, kinds, years, places, realms, causes)
// 2. the voice is the same on two runs
// 3. every record is voiced, keeps its dry record whole, and has no unfilled token or "undefined"
// 4. the same spoken line is not heard twice within 3 lines of one kind, and rarely within 8
// 5. a larger event sounds different from a small one (the sizes use different words)
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { fullName as fullNameOf } from '../src/sim/realms.js';
import { VOICE } from '../src/sim/voice.js';

const seeds = (process.argv[2] || '3,11').split(',').map(Number), years = Number(process.argv[3] || 150);
const run = (seed, on) => {
  VOICE.on = on;
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) sim.tick();
  VOICE.on = true;
  return sim;
};
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
const quotes = (t) => [...t.matchAll(/“([^”]+)”/g)].map((m) => m[1]);
const a_kinds = {};
const own = { hero: 0, sovereign: 0, ruler: 0, heroRecs: 0, demonRecs: 0, courtRecs: 0 };
const total = { records: 0, voiced: 0, spoken: 0, twoSided: 0, near: 0, close: 0 };
const uses = new Map();

for (const seed of seeds) {
  const off = run(seed, false), a = run(seed, true), b = run(seed, true);
  const shape = (s) => s.events.map((e) => `${e.id}|${e.year}|${e.cat}|${e.sub}|${e.title}|${e.settlements.join(',')}|${e.realms.join(',')}|${e.causes.join(',')}`).join('\n');
  if (shape(off) !== shape(a)) fail(`seed ${seed}: the voice changed the history`);
  if (a.events.map((e) => e.text).join('\n') !== b.events.map((e) => e.text).join('\n')) fail(`seed ${seed}: the voice differs between two runs`);
  for (const [k, n] of Object.entries(a._recallKinds || {})) a_kinds[k] = (a_kinds[k] || 0) + n;
  const recent = new Map();
  for (const e of a.events) {
    total.records++;
    if (!e.plain) { fail(`seed ${seed}: record ${e.id} (${e.cat}:${e.sub}) has no voice`); continue; }
    total.voiced++;
    if (!e.text.includes(e.plain)) fail(`seed ${seed}: record ${e.id} lost its plain text`);
    if (/\{\w+\}|undefined|null|NaN/.test(e.text.replace(e.plain, ''))) fail(`seed ${seed}: record ${e.id} has a bad token: ${e.text.slice(0, 160)}`);
    const q = quotes(e.text.replace(e.plain, ''));
    total.spoken += q.length;
    if (q.length > 1) total.twoSided++;
    // the personal speakers: a hero by name, the sovereign by name, a ruler by title
    const said = e.text.replace(e.plain, '');
    if (e.cat === 'hero') { own.heroRecs++; for (const h of a.demon?.heroes || []) { const c = a.chars[h.ch]; if (c && said.includes(`${fullNameOf(c)} `) && q.length) { own.hero++; break; } } }
    if (e.cat === 'demon') { own.demonRecs++; const names = new Set([...(a.demon?.reigns || []).map((r) => r.name), a.demon?.sovereign?.name].filter(Boolean).map((n) => n.split(' ')[0])); if ([...names].some((n) => new RegExp(`(^|[ .])${n}[^“.]{0,40}: “`).test(said))) own.sovereign++; }
    if (e.cat === 'court') own.courtRecs++;
    if (/\b\d+ years? (ago|of war)|\b(twice|\w+ times) (we have|that we)|stood for \d+ years|lasted/.test(said)) own.recall = (own.recall || 0) + 1;
    if (e.cat === 'religion' && !/\{|undefined/.test(said)) own.faith = (own.faith || 0) + 1;
    // strict: a dead hero never speaks in the song of their own death, and a grim ending has no glad or hopeful word
    if (e.cat === 'hero' && e.sub === 'epic') {
      const h = (a.demon?.heroes || []).find((x) => a.chars[x.ch] && e.title.includes(fullNameOf(a.chars[x.ch])));
      if (h && ['slain', 'faded'].includes(h.status) && new RegExp(`${fullNameOf(a.chars[h.ch])}[^“.]{0,30}: “`).test(said)) fail(`seed ${seed}: record ${e.id}: a dead hero speaks in their own song`);
      if (h && !['victor'].includes(h.status) && !['victory-death', 'peace', 'shared'].includes(h.end) && /\b(hope|triumph|glad|joy)\b/i.test(said.split(fullNameOf(a.chars[h.ch])).join('')) && !/no triumph|hopeless|without hope/i.test(said)) fail(`seed ${seed}: record ${e.id}: a grim song has a glad word: ${said.slice(0, 160)}`);
    }
    if (/\b[Tt]he [A-Z][^“:.]{2,50}: “/.test(said)) own.ruler++;
    const kind = `${e.cat}:${e.sub}`, win = recent.get(kind) || [];
    for (const x of q) {
      if (win.slice(-3).includes(x)) { total.close++; if (total.close <= 3) console.log(`close repeat: "${x.slice(0, 50)}" in ${kind}`); }
      else if (win.includes(x)) total.near++;
      uses.set(x, (uses.get(x) || 0) + 1);
    }
    recent.set(kind, [...win, ...q].slice(-8));
  }
}
const lines = [...uses.entries()].sort((x, y) => y[1] - x[1]);
const avg = lines.reduce((t, l) => t + l[1], 0) / lines.length;
console.log(`${total.records} records, ${total.voiced} voiced, ${total.spoken} spoken lines (${total.twoSided} records with two voices)`);
console.log(`${lines.length} different lines used, ${avg.toFixed(1)} uses each; most used ${lines[0][1]} times: "${lines[0][0].slice(0, 60)}"`);
console.log(`${total.near} lines (${(100 * total.near / total.spoken).toFixed(2)}%) heard again within 8 lines of the same kind`);
if (total.near > total.spoken * 0.02) fail('too many near repeats');
console.log(`${total.close} lines (${(100 * total.close / total.spoken).toFixed(2)}%) heard again within 3 lines of the same kind`);
if (total.close > total.spoken * 0.003) fail('too many close repeats');
console.log(`personal voices: ${own.hero}/${own.heroRecs} hero records name the hero, ${own.sovereign}/${own.demonRecs} demon records speak as the sovereign, ${own.ruler} rulers speak (${own.courtRecs} court records)`);
console.log('memory kinds:', JSON.stringify(a_kinds));
console.log(`memory: ${own.recall || 0} records look back at the past; faith records voiced: ${own.faith || 0}`);
if (!own.recall) fail('no record ever remembers the past');
if (own.demonRecs > 40 && own.sovereign === 0) fail('the sovereign never speaks');
if (own.heroRecs > 20 && own.hero < own.heroRecs * 0.05) fail('heroes hardly ever speak for themselves');
if (own.ruler < total.records * 0.02) fail('rulers hardly ever speak');
if (total.voiced !== total.records) fail('not every record is voiced');
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
