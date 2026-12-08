// Stage 14 checks: biographies for notable people, and links from names in records to their cards.
// Usage: node test/legends.mjs [seeds] [years]   (seeds comma-separated)
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { notable, formsOf } from '../src/sim/notable.js';
import { inspect } from '../src/ui/inspector.js';
import { withRulers, whoIs } from '../src/ui/people.js';
import { timelineOf } from '../src/ui/legends.js';
import { describeItem } from '../src/ui/tooltip.js';
import { scopeIds } from '../src/ui/chronicle.js';

const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 30) console.log('FAIL', what); } };
const seeds = (process.argv[2] || '42,99').split(',').map(Number);
const years = Number(process.argv[3] || 300);
const bad = (v) => /undefined|NaN|\[object/.test(v);
const digest = (sim) => `${sim.events.length}:${sim.chars.length}:${sim.events.at(-1)?.text}:${sim.realms.map((r) => r.population).join(',')}`;

const run = (seed, touch) => {
  const world = generateTerrain(seed), feat = generateFeatures(world), sim = createSim(world, feat);
  for (let i = 0; i < years; i++) {
    sim.tick();
    if (touch && i % 40 === 39) {                       // the interface reads the world mid-run
      for (const id of notable(sim).keys()) timelineOf(sim, id);
      for (const e of sim.events.slice(-30)) withRulers(e.text, { year: e.year, realms: e.realms });
    }
  }
  return sim;
};

for (const seed of seeds) {
  const quiet = digest(run(seed, false));
  const sim = run(seed, true);
  check(digest(sim) === quiet, `seed ${seed}: reading biographies changes nothing in the history`);

  const map = notable(sim);
  const roles = new Map();
  for (const e of map.values()) roles.set(e.roles[0], (roles.get(e.roles[0]) || 0) + 1);
  check(map.size > 20, `seed ${seed}: notable people exist (${map.size})`);

  // every notable person has a card that draws cleanly, and a timeline within their lifetime
  let empty = 0, dirty = 0;
  for (const id of map.keys()) {
    const html = inspect(sim, { kind: 'person', id });
    if (!html) empty++; else if (bad(html)) { dirty++; if (dirty < 4) console.log('dirty card', id, html.match(/.{0,40}(undefined|NaN|\[object).{0,40}/)?.[0]); }
    const tl = timelineOf(sim, id), c = sim.chars[id];
    for (const ev of tl.slice(0, 400)) { const e = sim.events[ev]; if (e.year < c.born - 1) check(false, `seed ${seed}: person ${id} has a record before birth`); }
    check(scopeIds(sim, `person:${id}`).length === tl.length, `seed ${seed}: person scope matches timeline`);
    const tip = describeItem(sim, { kind: 'person', id });
    check(tip && !bad(JSON.stringify(tip)), `seed ${seed}: tooltip for person ${id}`);
  }
  check(empty === 0, `seed ${seed}: every notable person has a card (${empty} empty)`);
  check(dirty === 0, `seed ${seed}: cards draw cleanly (${dirty} dirty)`);

  // links: every link target exists; heroes named in records are linked; shared names pick someone alive that year
  let links = 0, ambiguous = 0, wrongYear = 0, heroLinked = 0, heroNamed = 0;
  for (const e of sim.events) {
    const html = withRulers(e.text, { year: e.year, realms: e.realms, hands: e.hands });
    for (const m of html.matchAll(/data-go="(person|sovereign):(\d+)"/g)) {
      links++;
      if (m[1] === 'person') check(sim.chars[+m[2]], `link to a missing person ${m[2]}`);
      else check(sim.demon.reigns.some((r) => r.id === +m[2]) || sim.demon.sovereign?.id === +m[2], `link to a missing sovereign ${m[2]}`);
    }
    for (const m of html.matchAll(/data-go="person:(\d+)">([^<]+)</g)) {
      const same = [...map.keys()].filter((id) => sim.chars[id] && whoIs(m[2], e.year, e.realms)?.id === id);
      const c = sim.chars[+m[1]];
      if (c.born - 1 > e.year || (c.died != null && c.died < e.year - 1 && e.sub !== 'epic' && e.cat !== 'legend' && e.cat !== 'demon' && e.cat !== 'echo')) wrongYear++;
      if (same.length > 1) ambiguous++;
    }
  }
  for (const h of sim.demon.heroes) {
    const c = sim.chars[h.ch], ev = sim.events[h.events[0]];
    heroNamed++;
    if (withRulers(ev.title + ' ' + ev.text, { year: ev.year, realms: ev.realms }).includes(`data-go="person:${c.id}"`)) heroLinked++;
  }
  // names two notable people share: the link must go to one who was alive in the year asked about
  const byForm = new Map();
  for (const id of map.keys()) for (const f of formsOf(sim.chars[id])) (byForm.get(f) || byForm.set(f, []).get(f)).push(id);
  let shared = 0, misses = 0;
  for (const [f, ids] of byForm) {
    if (ids.length < 2) continue;
    shared++;
    for (const id of ids) {
      const c = sim.chars[id], y = c.born + 1;
      const alive = ids.filter((o) => sim.chars[o].born - 1 <= y && (sim.chars[o].died == null || sim.chars[o].died >= y));
      const got = whoIs(f, y, null);
      if (alive.length && !(got?.kind === 'person' && alive.includes(got.id))) misses++;
    }
  }
  check(misses === 0, `seed ${seed}: ${shared} shared written names each find someone alive that year (${misses} misses)`);
  check(links > 100, `seed ${seed}: names are linked in records (${links})`);
  check(wrongYear <= Math.ceil(links * 0.005), `seed ${seed}: shared names go to someone alive that year (${wrongYear} of ${links} outside their years)`);
  check(!heroNamed || heroLinked / heroNamed > 0.9, `seed ${seed}: heroes named in their calling are linked (${heroLinked}/${heroNamed})`);
  console.log(`seed ${seed}: ${map.size} notable (${[...roles].map(([k, v]) => `${v} ${k}`).join(', ')}); ${links} links; ${shared} written names shared by two or more people`);
}
console.log(fails ? `${fails} FAILED` : 'all legends checks pass');
process.exit(fails ? 1 : 0);
