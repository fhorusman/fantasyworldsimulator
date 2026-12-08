// Stage 39: what culture does, and what is coined. node test/ways.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import * as C from '../src/sim/culture.js';
import * as W from '../src/sim/ways.js';

const seeds = (process.argv[2] || '7,4242,11').split(',').map(Number), years = Number(process.argv[3] || 400);
let fails = 0;
const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
const make = (seed) => { const w = generateTerrain(seed); return createSim(w, generateFeatures(w)); };
const T = {}, add = (k, v = 1) => (T[k] = (T[k] || 0) + v);
let bad = '';
for (const seed of seeds) {
  const sim = make(seed);
  for (let y = 1; y <= years; y++) {
    sim.tick();
    if (y % 20) continue;
    for (const r of sim.aliveRealms()) {
      if (r.race === 'undead') continue;
      for (const k of ['warBent', 'envoyBent', 'witchBent']) { const v = W[k](sim, r); if (!(v >= 0.4 && v <= 1.7)) bad = `${k} ${v} in ${r.name}`; }
      const gap = sim.ruler(r)?.gap || 0;
      if (gap < 0 || gap > 1.5) bad = `gap ${gap}`;
      const mine = C.cultureOf(sim, r.id);
      for (const s of sim.placesOf(r)) { add('towns'); if (C.townCulture(sim, s.id) === mine) add('own'); }
    }
    for (const c of C.livingCultures(sim)) {
      if (c.coined.length > 24) bad = `${c.name} holds ${c.coined.length} coined things`;
      if (c.coined.some((q) => !q.text || /\{|undefined|null|NaN/.test(q.text))) bad = `broken words in ${c.name}`;
    }
  }
  for (const [k, v] of Object.entries(sim.ways.tally)) add(k, v);
  const all = C.livingCultures(sim).flatMap((c) => c.coined.map((q) => ({ c, q })));
  add('coined', all.length); add('travelled', all.filter(({ c, q }) => q.from !== c.id).length);
  add('idiom', sim.events.filter((e) => e.text.includes('gave the old answer')).length);
  add('events', sim.events.length);
  add('kinWars', sim.wars.filter((w) => /who keep the ways of/.test(sim.events[w.event]?.text || '')).length);
}
console.log(JSON.stringify(T));
const n = seeds.length;
check(!bad, 'every effect stays inside its bounds', bad);
check(T.own / T.towns > 0.6, 'minorities are slowly drawn in', `${(100 * T.own / T.towns).toFixed(0)}% of towns keep their ruler’s ways`);
check(T.own / T.towns < 0.92, 'but many towns still keep their own');
check(T.absorbed > 20 * n, 'towns take up new ways', `${(T.absorbed / n).toFixed(0)} a world`);
check(T.brokeAway > 0 && T.brokeAway < 25 * n, 'some break away to keep their ways, not many', `${(T.brokeAway / n).toFixed(1)} a world`);
check(T.forbidden > 0 && T.forbidden < 80 * n, 'customs are sometimes forbidden', `${(T.forbidden / n).toFixed(0)} a world`);
check(T.against > 0, 'rulers are found at odds with their people', `${(T.against / n).toFixed(0)} a world`);
check(T.passedOver > 0, 'an eldest child is sometimes passed over', String(T.passedOver));
check(T.kinWars > 0, 'courts sometimes fight for towns abroad that keep their ways', String(T.kinWars));
check(T.shared > 0, 'a house is sometimes divided in peace', String(T.shared));
check(T.coined > 100 * n, 'great events coin sayings, names, days and taboos', `${(T.coined / n).toFixed(0)} held at the end`);
check(T.travelled > 0, 'coined things travel to other cultures', String(T.travelled));
check(T.idiom > 50 * n && T.idiom < T.events * 0.06, 'the chronicle sometimes speaks in a people’s idiom', `${(T.idiom / n).toFixed(0)} a world`);

// controlled: the same world, one realm made warlike or peaceful, strange or familiar
{
  const sim = make(3);
  const [a, b] = sim.aliveRealms().filter((r) => r.race === 'human');
  const p = C.cultureOf(sim, a.id), q = C.cultureOf(sim, b.id), ax = (k) => C.AXIS_KEYS.indexOf(k);
  p.axes[ax('honour')] = 0.95; p.axes[ax('mercy')] = 0.05; const hot = W.warBent(sim, a);
  p.axes[ax('honour')] = 0.05; p.axes[ax('mercy')] = 0.95; const mild = W.warBent(sim, a);
  check(hot > 1.15 && mild < 0.87, 'a warlike culture leans to war and a merciful one from it', `${hot.toFixed(2)} / ${mild.toFixed(2)}`);
  p.axes = q.axes.slice(); const like = sim.opinion(a, b);
  p.axes = q.axes.map((v) => 1 - v); const unlike = sim.opinion(a, b);
  check(like > unlike, 'like ways warm two courts', `${like.toFixed(0)} / ${unlike.toFixed(0)}`);
  p.axes[ax('magic')] = 0.95; const open = W.witchBent(sim, a); p.axes[ax('magic')] = 0.05;
  check(open < W.witchBent(sim, a), 'a people open to magic hunts fewer witches');
  const eldest = { martial: 0.2, wisdom: 0.2, charisma: 0.2 }, able = { martial: 0.9, wisdom: 0.9, charisma: 0.9 };
  p.customs.succession = 'worthiest'; check(W.heirOf(sim, a, [eldest, able]) === able, 'by one custom the worthiest inherits');
  p.customs.succession = 'eldest'; check(W.heirOf(sim, a, [eldest, able]) === eldest, 'by another the eldest does');
  const c = sim.ruler(a); c.traits = ['bigot', 'cruel']; c.temper ||= {}; c.born = -40; c.captive = false; c.council = false;
  check(W.policyOf(sim, a) === 'press', 'a bigot presses those of other ways');
  c.traits = ['merciful', 'just']; p.axes[ax('welcome')] = 0.8;
  check(W.policyOf(sim, a) === 'bear', 'a merciful ruler of a welcoming people lets them be');
}
// a daughter keeps what its parent coined
{
  const sim = make(7);
  for (let y = 0; y < years; y++) sim.tick();
  const kids = sim.culture.list.filter((c) => c.parent != null);
  check(kids.some((c) => c.coined.some((q) => q.from !== c.id)), 'daughters inherit coined things');
}
const run = () => { const s = make(3); for (let y = 0; y < 120; y++) s.tick(); return JSON.stringify([s.culture.list, s.culture.ofTown, s.events.length, s.events.at(-1).text]); };
check(run() === run(), 'same seed, same history');
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
