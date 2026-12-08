// Stage 37: stories, longer scenes and the year-by-year digest. node test/story.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { storyOf, currentChapter, houses, sceneOf, yearOf } from '../src/ui/story.js';
import { createChronicle } from '../src/ui/chronicle.js';
import { storyCard, followedHtml, yearHtml, toggleFollow, sceneHtml } from '../src/ui/storyview.js';
import { useWorld } from '../src/ui/people.js';
import { eventRow } from '../src/ui/inspector.js';

const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };
const seeds = (process.argv[2] || '7,4242').split(',').map(Number), years = Number(process.argv[3] || 300);
let fails = 0;
const check = (ok, what) => { if (!ok && ++fails < 30) console.log('FAIL', what); };
const BAD = /undefined|NaN|\[object|\{\w+\}|\bnull\b|\(\)|\.\.(?!\.)| {2}/;

for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) sim.tick();
  useWorld(sim);
  const before = JSON.stringify([sim.events.length, sim.events.map((e) => e.text.length).reduce((a, b) => a + b, 0)]);
  const keys = [
    ...sim.wars.map((x) => `war:${x.id}`), ...sim.demon.heroes.map((h, i) => `hero:${i}`), ...sim.beasts.map((b) => `beast:${b.id}`),
    ...sim.realms.map((r) => `realm:${r.id}`), ...sim.realms.flatMap((r) => houses(sim, r).map((h) => `house:${r.id}:${h.start}`)),
  ];
  const count = {}, longest = {};
  for (const key of keys) {
    const s = storyOf(sim, key);
    const kind = key.split(':')[0];
    if (!s) { check(kind === 'hero' || kind === 'beast', `${key}: no story`); continue; }
    count[kind] = (count[kind] || 0) + 1;
    check(s.chapters.length >= 2, `${key}: fewer than two chapters`);
    const ids = s.chapters.flatMap((c) => c.items.map((i) => i.id));
    check(new Set(ids).size === ids.length, `${key}: a record told twice`);
    const words = s.chapters.map((c) => [`${c.title}.`, c.intro, ...c.items.map((i) => i.text), c.outro].filter(Boolean).join(" ")).join(" ");
    check(!BAD.test(words), `${key}: ${words.match(BAD)?.[0]} in "${words.slice(Math.max(0, words.search(BAD) - 80), words.search(BAD) + 60)}"`);
    longest[kind] = Math.max(longest[kind] || 0, words.length);
    check(currentChapter(s).title === s.chapters.at(-1).title, `${key}: current chapter`);
    const html = storyCard(sim, key, false);
    check(!/>undefined<|="undefined"|NaN/.test(html), `${key}: card draws cleanly`);
    check((html.match(/<span/g) || []).length === (html.match(/<\/span>/g) || []).length, `${key}: tags balance`);
    check(!/data-go="[^"]*<|<span class="who"[^>]*>[^<]*<span class="who"/.test(html), `${key}: a link inside a link`);
  }
  // pacing: every record of a year is either shown or counted in one fold
  let great = 0, folds = 0, lesser = 0, all = 0, scenes = 0, empty = 0;
  for (let y = 1; y <= years; y++) {
    const page = yearOf(sim, y), n = sim.events.filter((e) => e.year === y).length;
    check(page.great.length + page.lesser === n, `year ${y}: ${page.great.length}+${page.lesser} of ${n}`);
    check(page.folds.reduce((a, f) => a + f.events.length, 0) === page.lesser, `year ${y}: folds add up`);
    check(new Set(page.folds.map((f) => f.realm)).size === page.folds.length, `year ${y}: one line a realm`);
    great += page.great.length; folds += page.folds.length; lesser += page.lesser; all += n;
    for (const f of page.folds) check(!BAD.test(f.text), `year ${y}: ${f.text}`);
  }
  for (const e of sim.events.filter((x) => x.importance >= 4 && x.sub !== 'echo')) {
    const lines = sceneOf(sim, e);
    scenes++; if (!lines.length) empty++;
    const words = lines.join(' ');
    check(!BAD.test(words), `scene ${e.id}: ${words}`);
    if (e.id % 40 === 0) check(!/>undefined<|NaN/.test(sceneHtml(sim, e) + yearHtml(sim, e.year, eventRow)), `scene ${e.id} draws`);
  }
  check(empty / scenes < 0.1, `${empty} of ${scenes} great records have no scene`);
  // following
  const st = createChronicle();
  toggleFollow(st, 'war:0'); toggleFollow(st, `house:${sim.realms[0].id}:0`);
  check(followedHtml(sim, st, new Set()).includes('Stories you follow (2)'), 'two stories followed');
  toggleFollow(st, 'war:0');
  check(followedHtml(sim, st, new Set()).includes('Stories you follow (1)'), 'one after stopping');
  check(JSON.stringify([sim.events.length, sim.events.map((e) => e.text.length).reduce((a, b) => a + b, 0)]) === before, 'reading changed the records');
  console.log(`seed ${seed}: stories ${JSON.stringify(count)}; longest ${JSON.stringify(longest)} characters`);
  console.log(`  a year: ${(all / years).toFixed(1)} records -> ${(great / years).toFixed(1)} shown + 1 folded line (${(folds / years).toFixed(1)} realm lines inside); great records with a scene ${scenes - empty} of ${scenes}`);
}
console.log(fails ? `${fails} FAILURES` : 'ok');
process.exit(fails ? 1 : 0);
