// Stage 2 checks: the dictionary covers the map, and every record can be reached.
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures, RESOURCES } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { CATS, APEX } from '../src/sim/defs.js';
import { ICON_GROUPS, LAYERS } from '../src/render/overlay.js';
import { SYMBOLS } from '../src/render/icons.js';
import { MODES } from '../src/render/terrain.js';
import { ENTRIES, BY_ID, byGroup, bySymbol, lookup } from '../src/ui/dictionary.js';
import { guideList } from '../src/ui/guide.js';
import { createChronicle, annals, scopeIds, matters, PAGE } from '../src/ui/chronicle.js';
import { summarize, periodRange, periodOf } from '../src/ui/summary.js';
import { describeItem } from '../src/ui/tooltip.js';

// painting is checked in the browser; here a blank canvas is enough
const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 30) console.log('FAIL', what); } };
const clean = (v) => !/undefined|NaN|\[object/.test(typeof v === 'string' ? v : JSON.stringify(v));

check(new Set(ENTRIES.map((e) => e.id)).size === ENTRIES.length, 'entry ids are unique');
for (const [g] of ICON_GROUPS) check(byGroup(g), `marker group ${g}`);
for (const [, label] of LAYERS) check(lookup(label), `layer ${label}`);
for (const s of SYMBOLS) check(bySymbol(s), `symbol ${s}`);
for (const k of Object.keys(RESOURCES)) check(BY_ID.has(`res-${k}`), `resource ${k}`);
for (const k of Object.keys(APEX)) check(BY_ID.has(`beast-${k}`), `beast ${k}`);
for (const k of Object.keys(CATS)) check(BY_ID.has(`cat-${k}`), `category ${k}`);
for (const m of MODES) check(BY_ID.has(`mode-${m}`), `colour mode ${m}`);
for (const id of ["border", "frontier", "seaborder", "road", "trail", "sea", "ley", "river", "route", "link", "range", "rhumb", "trade"]) check(BY_ID.has(`line-${id}`), `line ${id}`);
for (const id of ['compass', 'scale', 'ripples', 'wilds', 'cluster', 'style', 'version']) check(BY_ID.has(id), `entry ${id}`);
const html = guideList('');
check(!/>undefined<|="undefined"|NaN/.test(html), 'guide draws cleanly');
check(guideList('zzzzqqq').includes('No entry'), 'guide search with no match');

for (const seed of [4242, 777]) {
  const world = generateTerrain(seed), feat = generateFeatures(world), sim = createSim(world, feat);
  const years = 320;
  for (let i = 0; i < years; i++) sim.tick();
  const st = createChronicle();
  const all = annals(sim, st);
  check(all.length === sim.events.length, `all records listed (${all.length}/${sim.events.length})`);
  const seen = new Set();
  for (let p = 0; p * PAGE < all.length; p++) for (const e of all.slice(p * PAGE, (p + 1) * PAGE)) seen.add(e.id);
  check(seen.size === sim.events.length, 'paging covers every record once');
  let byYear = 0;
  for (let y = 0; y <= sim.year; y++) { const list = annals(sim, { ...st, year: y }); check(list.every((e) => e.year === y), `year ${y}`); byYear += list.length; }
  check(byYear === sim.events.length, 'every record reachable by its year');
  let byCentury = 0;
  for (let c = 0; c <= periodOf('century', sim.year); c++) {
    const n = annals(sim, { ...st, century: c }).length;
    byCentury += n;
    let d = 0;
    for (let k = c * 10; k < c * 10 + 10; k++) d += annals(sim, { ...st, decade: k }).length;
    check(d === n, `decades add up to century ${c + 1}`);
  }
  check(byCentury === sim.events.length, 'centuries add up');
  const periods = [[0, sim.year]];
  for (let c = 0; c <= periodOf('century', sim.year); c++) periods.push(periodRange('century', c));
  for (let d = 0; d <= periodOf('decade', sim.year); d++) periods.push(periodRange('decade', d));
  for (const [a, b] of periods) {
    const s = summarize(sim, a, b);
    check(clean(s.lines) && s.lines.length >= 2, `summary ${a}-${b}`);
    for (const [, parts] of s.lines) for (const p of parts) if (p.ref) { const [k, id] = p.ref.split(':'); check((k === 'realm' ? sim.realms : sim.events)[id] && p.label, `summary link ${p.ref}`); }
  }
  for (const w of sim.wars) { const ids = scopeIds(sim, `war:${w.id}`); check(ids.length && ids.every((i) => sim.events[i]) && ids.includes(w.event), `war records ${w.name}`); }
  for (const r of sim.realms) check(scopeIds(sim, `realm:${r.id}`).every((i) => sim.events[i]), `realm records ${r.id}`);
  check(clean(matters(sim).map(({ icon, ...m }) => m).map((m) => ({ ...m, body: m.body, bar: m.bar }))), 'journal matters');
  const items = [
    ...sim.settlements.map((x) => ['settlement', x.id]), ...sim.realms.map((x) => ['realm', x.id]), ...sim.events.map((x) => ['event', x.id]), ...feat.pois.map((x) => ['poi', x.id]),
    ...feat.resources.map((x) => ['resource', x.id]), ...sim.dens.map((x) => ['den', x.id]), ...sim.beasts.map((x) => ['beast', x.id]), ...sim.wonders.map((x) => ['wonder', x.id]), ...sim.gods.map((x) => ['god', x.id]),
  ];
  for (const [kind, id] of items) { const d = describeItem(sim, { kind, id }); check(d && d.title && clean(d), `tooltip ${kind} ${id} ${JSON.stringify(d)}`); }
  for (const p of feat.pois) check(BY_ID.has(`poi-${p.type}`), `landmark type ${p.type}`);
  console.log(`seed ${seed}: ${sim.events.length} records, ${periods.length} summaries, ${items.length} tooltips`);
  if (seed === 4242) { const s = summarize(sim, ...periodRange('century', 1)); console.log(s.lines.map(([k, p]) => `${k}: ${p.map((q) => q.label || q).join('')}`).join('\n')); }
}
console.log(`${ENTRIES.length} dictionary entries; failures: ${fails}`);
process.exit(fails ? 1 : 0);

// every marker group needs a legend icon in app.js (a missing one stops the page starting)
{
  const { ICON_GROUPS } = await import('../src/render/overlay.js');
  const fs = await import('fs');
  const src = fs.readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
  const blk = src.slice(src.indexOf('const GROUP_ICONS'), src.indexOf('let world'));
  const have = [...blk.matchAll(/(?:^|[ ,{])([a-z]+): \{ t:/gm)].map((m) => m[1]);
  const lost = ICON_GROUPS.map((g) => g[0]).filter((k) => !have.includes(k));
  if (lost.length) { console.log(`FAIL: marker groups without a legend icon: ${lost.join(', ')}`); process.exitCode = 1; }
}
