// Stage 41: wounds last and show, age tells, others read them by their culture, and cards only read.
// node test/body.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import * as body from '../src/sim/body.js';
import { woundWords } from '../src/sim/body-data.js';
import { AXIS_KEYS } from '../src/sim/culture.js';
import { RACES } from '../src/sim/defs.js';
import { inspect } from '../src/ui/inspector.js';

const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 25) console.log('FAIL', what); } };
const seeds = (process.argv[2] || '7,42').split(',').map(Number), years = +process.argv[3] || 300;
const fresh = (seed) => { const w = generateTerrain(seed); return createSim(w, generateFeatures(w)); };
const digest = (sim) => sim.events.map((e) => `${e.year}|${e.title}|${e.text}`).join('\n') + JSON.stringify(sim.body.tally) + JSON.stringify(sim.body.wounded.map((i) => sim.chars[i].body));

// ---- the rules by themselves ----
const some = fresh(3);
check(body.regionsOf('human').length === 6 && ['birdman', 'lizardfolk', 'merfolk', 'fae'].every((r) => body.regionsOf(r).length === 7), 'six parts, seven where a people has one more');
const at = (race, share) => body.vigourAt(race, Math.round(RACES[race].life[0] * share));
check(at('human', 0.4) === 1 && at('human', 0.95) < 0.8, 'strength fades with age');
check(at('elf', 0.95) === 1, 'the deathless do not fade');
check(at('orc', 0.65) < at('dwarf', 0.65), 'the short-lived fade sooner than the long-lived');
const man = (set = {}) => ({ id: 1, race: 'human', born: some.year - 30, alive: true, martial: 0.6, realm: null, body: { wounds: [], battles: 0, won: 0 }, ...set });
const hurt = (region, more = {}) => ({ region, side: 'left', kind: 'cut', sev: 3, got: 'battle', state: 'lasting', year: 1, ...more });
const whole = man();
for (const [region, what] of [['eyes', 'sight'], ['hands', 'arm'], ['legs', 'march']]) {
  const c = man({ body: { wounds: [hurt(region)], battles: 0, won: 0 } });
  check(body.harm(c)[what] > 0 && body.commandOf(some, c) < body.commandOf(some, whole), `a lost ${region} costs ${what}`);
}
check(body.pace(man({ body: { wounds: [hurt('legs')] } })) < 1, 'a lost leg slows the road');
const culture = (set) => ({ axes: AXIS_KEYS.map((k) => set[k] ?? 0.5) });
const warlike = culture({ honour: 0.9 }), courtly = culture({ honour: 0.2, hierarchy: 0.8, tradition: 0.8, ritual: 0.8 });
const eye = hurt('eyes');
const a = body.reading(some, whole, eye, warlike), b = body.reading(some, whole, eye, courtly);
check(a.awe - a.scorn > b.awe - b.scorn + 0.2, `the same wound reads differently (${(a.awe - a.scorn).toFixed(2)} against ${(b.awe - b.scorn).toFixed(2)})`);
const fled = body.reading(some, whole, hurt('eyes', { got: 'flight' }), warlike), shield = body.reading(some, whole, hurt('eyes', { got: 'shield' }), warlike);
check(shield.awe > fled.awe && fled.scorn > shield.scorn, 'a wound got in flight reads worse than one got shielding others');
check(body.reading(some, whole, { ...eye, got: 'flight', hidden: true }, warlike).scorn < fled.scorn, 'hiding cuts scorn');
const glow = hurt('eyes', { sev: 1, got: 'working', change: 'glow' });
const open = body.reading(some, whole, glow, culture({ magic: 0.9 })), shut = body.reading(some, whole, glow, culture({ magic: 0.1 }));
check(open.awe > shut.awe && shut.scorn > open.scorn, 'a change is read through what a people makes of magic');
const temper = (humour) => { const facets = Array(18).fill(50); facets[15] = humour; return man({ mind: { facets, values: [], thoughts: [] }, body: { wounds: [hurt('eyes', { got: 'flight' })] } }); };
check(body.standing(some, temper(10), warlike).scorn > body.standing(some, temper(90), warlike).scorn, 'the humourless feel scorn more than those who can laugh');
const mage = (discipline, power, pupil) => { const facets = Array(18).fill(50); facets[5] = discipline; return { mind: { facets }, mage: { power, pupil } }; };
check(body.risk(some, mage(50, 0.6, null), true) > body.risk(some, mage(50, 0.6, null), false), 'a great working risks more');
check(body.risk(some, mage(10, 0.6, null), true) > body.risk(some, mage(90, 0.6, null), true), 'the reckless risk more');
check(body.risk(some, mage(50, 0.9, 3), true) < body.risk(some, mage(50, 0.4, null), true), 'skill and care lower the risk');

// ---- over long histories ----
for (const seed of seeds) {
  const sim = fresh(seed), read = fresh(seed);
  let maxLeg = 0;
  for (let y = 0; y < years; y++) {
    sim.tick(); read.tick();
    for (const r of sim.aliveRealms()) { const l = body.legitimacyFrom(sim, r); maxLeg = Math.max(maxLeg, Math.abs(l)); }
    if (y % 25 !== 24) continue;
    for (const r of read.aliveRealms().slice(0, 5)) { inspect(read, { kind: 'realm', id: r.id }); for (const g of r.generals.slice(0, 2)) inspect(read, { kind: 'person', id: g }); }
    for (const id of read.mages.slice(0, 3)) inspect(read, { kind: 'mage', id });
    for (const h of read.demon.heroes.slice(-3)) inspect(read, { kind: 'hero', id: h.id });
  }
  check(digest(sim) === digest(read), `seed ${seed}: reading cards changes nothing`);
  check(maxLeg <= 8, `seed ${seed}: a body moves a claim by at most 8 (${maxLeg})`);
  const hit = sim.chars.filter((c) => c.body?.wounds.length);
  for (const c of hit) {
    check(c.body.wounds.length <= 12, 'a ledger stays short');
    check(c.body.wounds.every((w) => body.regionsOf(c.race).includes(w.region) && !/undefined|NaN/.test(woundWords(w))), `wounds are sound: ${c.body.wounds.map(woundWords)}`);
    const s = body.standing(sim, c, sim.culture.list[0]);
    check(s.awe >= 0 && s.awe <= 1 && s.scorn >= 0 && s.scorn <= 1, 'readings in bounds');
  }
  const T = sim.body.tally;
  check(T.light > 20 && T.grave > 20 && T.maiming > 10, `seed ${seed}: wounds of every weight (${T.light}, ${T.grave}, ${T.maiming})`);
  check(hit.some((c) => c.body.wounds.some((w) => w.state === 'lasting' && sim.year - w.year > 5)) || hit.some((c) => !c.alive && c.body.wounds.some((w) => w.state === 'lasting')), 'wounds last');
  check(T.changes > 0 && T.changes < years / 4, `seed ${seed}: mages are sometimes changed (${T.changes})`);
  check(T.mockeries < years / 15, `seed ${seed}: mockery stays rare (${T.mockeries})`);
  const records = sim.events.filter((e) => ['wound', 'changed', 'unveiled', 'scar-name', 'mockery'].includes(e.sub));
  check(records.every((e) => !/undefined|NaN|\[object/.test(e.title + e.text)), 'records are sound');
  const marked = hit.find((c) => c.alive && c.body.wounds.some((w) => w.sev === 3));
  if (marked) { const page = inspect(sim, { kind: 'person', id: marked.id }); check(/Wounds and changes/.test(page) && !/undefined|NaN|\[object/.test(page), `seed ${seed}: the card shows the wounds`); }
  console.log(`seed ${seed}: ${hit.length} people marked; light ${T.light}, grave ${T.grave}, maiming ${T.maiming}, changes ${T.changes}, nicknames ${T.named}, hidden ${T.hidden}, mockeries ${T.mockeries}, sovereign marks ${T.marks}`);
}
console.log(fails ? `${fails} FAILURES` : 'body: all checks passed');
process.exit(fails ? 1 : 0);
