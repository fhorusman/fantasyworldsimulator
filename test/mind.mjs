// Stage 40: every principal has a mind, it stays in bounds, it remembers, it bends choices, and cards only read it.
// node test/mind.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import * as mind from '../src/sim/mind.js';
import { inspect } from '../src/ui/inspector.js';

const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 25) console.log('FAIL', what); } };
const seeds = (process.argv[2] || '7,42').split(',').map(Number), years = +process.argv[3] || 300;
const fresh = (seed) => { const w = generateTerrain(seed); return createSim(w, generateFeatures(w)); };
const digest = (sim) => sim.events.map((e) => `${e.year}|${e.title}|${e.text}`).join('\n') + JSON.stringify(sim.aliveRealms().map((r) => { const c = sim.ruler(r); return [r.name, c?.stress, c?.mind?.facets, c?.mind?.thoughts]; }));

for (const seed of seeds) {
  const sim = fresh(seed), read = fresh(seed), roles = new Set(), keys = new Set(), coped = new Set();
  let most = 0;
  for (const { c } of mind.principals(sim).values()) check(c.mind, `seed ${seed}: a mind at the dawn`);
  for (let y = 0; y < years; y++) {
    sim.tick(); read.tick();
    if (y % 25 !== 24) continue;
    // looking at cards must change nothing
    for (const r of read.aliveRealms().slice(0, 4)) { inspect(read, { kind: 'realm', id: r.id }); for (const g of r.generals.slice(0, 2)) inspect(read, { kind: 'person', id: g }); }
    for (const id of read.mages.slice(0, 3)) inspect(read, { kind: 'mage', id });
    for (const h of read.demon.heroes.slice(-3)) inspect(read, { kind: 'hero', id: h.id });
    if (read.demon.sovereign) inspect(read, { kind: 'sovereign', id: read.demon.sovereign.id });
    const all = mind.principals(sim);
    most = Math.max(most, all.size);
    for (const { c, role, ref } of all.values()) {
      const born = role === 'ruler' && !c.mind; // one crowned at the very end of a year has a mind the next
      if (born) continue;
      const m = c.mind;
      // a few may have joined after the minds were weighed
      if (!m) continue;
      roles.add(role);
      check(m.facets.length === 18 && m.values.length === 12 && m.needs.length === 8, 'the shape of a mind');
      check([...m.facets, ...m.values, ...m.needs].every((v) => v >= 0 && v <= 100), 'every number in bounds');
      check(m.thoughts.length <= mind.KEPT, 'a mind holds only so much');
      check(m.stress >= 0 && m.stress <= 150 && m.calm >= 0 && m.calm <= 100, 'strain and calm in bounds');
      check(m.thoughts.every((t) => t.until > t.year && t.year <= sim.year && !/undefined|NaN|\[object/.test(t.text)), `thoughts are sound: ${m.thoughts.map((t) => t.text).join(' / ')}`);
      for (const t of m.thoughts) keys.add(t.key.split(':')[0]);
      if (m.coping) coped.add(m.coping.way);
      void ref;
    }
    const without = [...all.values()].filter((q) => !q.c.mind).length;
    check(without <= all.size * 0.05, `seed ${seed} year ${sim.year}: ${without} of ${all.size} principals have no mind`);
  }
  check(digest(sim) === digest(read), `seed ${seed}: reading cards changes nothing`);
  // thoughts fade: none outlives its years by more than the one year before the next weighing
  for (const { c } of mind.principals(sim).values()) check(!c.mind || c.mind.thoughts.every((t) => t.until >= sim.year), 'old thoughts fade');
  const rulerBreaks = sim.events.filter((e) => e.sub === 'breakdown').length, otherBreaks = sim.events.filter((e) => e.sub === 'mind-break').length;
  const grudge = sim.events.filter((e) => e.cat === 'war' && /has not forgotten/.test(e.text)).length, wars = sim.events.filter((e) => e.cat === 'war').length;
  check(roles.has('ruler') && roles.has('general') && roles.has('mage'), `seed ${seed}: rulers, generals and mages have minds (${[...roles]})`);
  check(['kin', 'wrong', 'victory', 'defeat'].every((k) => keys.has(k)), `seed ${seed}: lives are remembered (${[...keys].join(' ')})`);
  check(rulerBreaks > years / 20 && rulerBreaks < years, `seed ${seed}: rulers break now and then (${rulerBreaks})`);
  check(otherBreaks > 0 && otherBreaks < years / 2, `seed ${seed}: others break now and then (${otherBreaks})`);
  check(grudge < wars * 0.1, `seed ${seed}: old hurts start few wars (${grudge} of ${wars})`);
  const page = inspect(sim, { kind: 'realm', id: sim.aliveRealms()[0].id });
  check(/Temperament, values and needs/.test(page) && !/undefined|NaN|\[object/.test(page), `seed ${seed}: the realm card shows the ruler's mind`);
  console.log(`seed ${seed}: up to ${most} principals; ${rulerBreaks} rulers and ${otherBreaks} others broke (${[...coped].join(', ')}); ${grudge} of ${wars} wars over an old hurt`);
}

// temperament bends choices, and the same ruler is bent the same way
const made = (set) => { const m = { facets: Array(18).fill(50), values: Array(12).fill(50), needs: Array(8).fill(50), thoughts: [] }; for (const [k, v] of Object.entries(set)) m.facets[mind.FACET_KEYS.indexOf(k)] = v; return { mind: m }; };
const kind = made({ altruism: 90, greed: 10, cruelty: 10 }), hard = made({ altruism: 10, greed: 90, cruelty: 90 });
check(mind.choiceBent(kind, 'relief') > mind.choiceBent(hard, 'relief') * 1.5, 'the kind give relief more readily');
check(mind.choiceBent(hard, 'tax') > mind.choiceBent(kind, 'tax') * 1.5, 'the grasping tax more readily');
check(mind.choiceBent(hard, 'executions') > mind.choiceBent(kind, 'executions') * 1.5, 'the hard-hearted execute more readily');
check(mind.readiness(kind, 'cruel') < 1 && mind.readiness(hard, 'cruel') > 1, 'temperament says which traits come easily');
check(mind.vice(made({ anger: 95 }), 'wrathful') > mind.vice(made({ anger: 5 }), 'wrathful') * 2, 'the hot-tempered cope by rage');
console.log(fails ? `${fails} FAILURES` : 'mind: all checks passed');
process.exit(fails ? 1 : 0);
