// Stage 42: one life aim each, reached by about a quarter; heroes meet cultures; the sovereign's heart; cards only read.
// node test/aim.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import * as abroad from '../src/sim/abroad.js';
import * as body from '../src/sim/body.js';
import { AXIS_KEYS, cultureOf } from '../src/sim/culture.js';
import { AIMS, SIN_AIM } from '../src/sim/aim-data.js';
import { inspect } from '../src/ui/inspector.js';

const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 25) console.log('FAIL', what); } };
const seeds = (process.argv[2] || '7,42,99').split(',').map(Number), years = +process.argv[3] || 400;
const fresh = (seed) => { const w = generateTerrain(seed); return createSim(w, generateFeatures(w)); };
const digest = (sim) => sim.events.map((e) => `${e.year}|${e.title}|${e.text}`).join('\n') + JSON.stringify(sim.aim.tally) + JSON.stringify(sim.demon.heroes.map((h) => h.met));
const bad = /undefined|NaN|\[object/;

check(Object.values(SIN_AIM).every((k) => AIMS[k]) && Object.keys(SIN_AIM).length === 7, 'every sin has its aim');

// ---- reception follows the culture ----
const some = fresh(3);
for (let y = 0; y < 5; y++) some.tick();
const realm = some.aliveRealms().find((r) => r.race !== 'undead');
const hero = { ch: realm.ruler, realm: realm.id, renown: 25, nature: 'honour' };
const culture = (set, id = 9999) => ({ id, axes: AXIS_KEYS.map((k) => set[k] ?? 0.5), sayings: [] });
const open = abroad.warmthOf(some, hero, culture({ welcome: 0.9 })), shut = abroad.warmthOf(some, hero, culture({ welcome: 0.1 }));
check(open.v > shut.v + 0.5, `open doors welcome more than closed ones (${open.v.toFixed(2)} against ${shut.v.toFixed(2)})`);
check(abroad.fameIn(some, hero, culture({ honour: 0.9 })).score > abroad.fameIn(some, hero, culture({ honour: 0.1 })).score + 0.3, 'the same deeds are praised by one people and not another');
const cruel = { ...hero, nature: 'ruthless' };
check(abroad.fameIn(some, cruel, culture({ mercy: 0.1 })).score > abroad.fameIn(some, cruel, culture({ mercy: 0.9 })).score, 'the merciful condemn hard ways');
check(cultureOf(some, realm.id), 'a home culture exists');
check(body.harm(some.chars[realm.ruler]).march >= 0, 'harm reads');

// ---- over long histories ----
const T = { done: 0, lost: 0, unfinished: 0, obsessed: 0, met: 0, heroes: 0, sov: 0, sovDone: 0 };
const hows = new Set(), keys = new Set();
for (const seed of seeds) {
  const sim = fresh(seed), read = fresh(seed);
  for (let y = 0; y < years; y++) {
    sim.tick(); read.tick();
    if (y % 25 !== 24) continue;
    for (const r of read.aliveRealms().slice(0, 4)) inspect(read, { kind: 'realm', id: r.id });
    for (const id of read.mages.slice(0, 3)) inspect(read, { kind: 'mage', id });
    for (const h of read.demon.heroes.slice(-3)) check(!bad.test(inspect(read, { kind: 'hero', id: h.id })), `seed ${seed}: hero card reads cleanly`);
    if (read.demon.sovereign) check(!bad.test(inspect(read, { kind: 'sovereign', id: read.demon.sovereign.id })), `seed ${seed}: sovereign card reads cleanly`);
  }
  check(digest(sim) === digest(read), `seed ${seed}: reading cards changes nothing`);
  const have = sim.chars.filter((c) => c.aim);
  check(have.every((c) => AIMS[c.aim.key] && c.aim.progress >= 0 && c.aim.progress <= 1), 'aims are known and bounded');
  check(have.every((c) => c.aim.state !== 'open' || c.alive || c.aim.ended == null), 'no aim is judged and still open');
  for (const c of have) keys.add(c.aim.key);
  for (const k of ['done', 'lost', 'unfinished', 'obsessed']) T[k] += sim.aim.tally[k];
  for (const h of sim.demon.heroes) {
    T.heroes++;
    if (h.met?.length) T.met++;
    check((h.met?.length || 0) <= 12 && new Set((h.met || []).map((m) => m.culture)).size === (h.met?.length || 0), 'each culture is listed once, twelve at most');
    for (const m of h.met || []) hows.add(m.how);
  }
  const sov = [...sim.demon.reigns, ...(sim.demon.sovereign ? [sim.demon.sovereign] : [])].filter((s) => s.sin);
  check(sov.every((s) => s.aim && s.aim.key === SIN_AIM[s.sin]), `seed ${seed}: each sovereign wants what its sin wants`);
  T.sov += sov.length; T.sovDone += sov.filter((s) => s.aim?.state === 'done').length;
  check(sim.events.filter((e) => /^(aim-|hero-feast|hero-shut)/.test(e.sub || '')).every((e) => !bad.test(e.title + e.text)), 'records are sound');
  const asker = have.find((c) => c.alive && c.mind);
  if (asker) check(/Life’s aim/.test(inspect(sim, { kind: 'person', id: asker.id })), `seed ${seed}: the card shows the aim`);
}
const judged = T.done + T.lost + T.unfinished, share = T.done / judged;
check(share > 0.2 && share < 0.36, `about a quarter to a third of aims are reached (${share.toFixed(2)})`);
check(T.lost > 0 && T.unfinished > T.lost, 'some are lost, more are left unfinished');
check(keys.size >= 18, `aims are varied (${keys.size})`);
check(T.obsessed > 0 && T.obsessed < 40 * seeds.length, `some mages grow obsessed (${T.obsessed})`);
check(T.met > T.heroes * 0.5, `most heroes meet other cultures (${T.met} of ${T.heroes})`);
check(hows.size >= 4, `receptions differ (${[...hows]})`);
check(T.sov === 0 || (T.sovDone > 0 && T.sovDone < T.sov), `sovereigns sometimes get what they want (${T.sovDone} of ${T.sov})`);
console.log(`aims reached ${share.toFixed(2)}, lost ${(T.lost / judged).toFixed(2)}; obsessed ${T.obsessed}; heroes meeting cultures ${T.met}/${T.heroes}; sovereigns ${T.sovDone}/${T.sov}`);
console.log(fails ? `${fails} FAILURES` : 'aim: all checks passed');
process.exit(fails ? 1 : 0);
