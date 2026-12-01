// Stage 9 checks: technology, faith and magic all shape events, great mages stay rare,
// and a world forced into one corner has a different history.   node test/craft.mjs [years] [seeds]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { greatMages, MIN_GREAT, MAX_GREAT } from '../src/sim/mages.js';
import { CORNERS } from '../src/sim/crafts.js';

const YEARS = Number(process.argv[2]) || 500;
const SEEDS = (process.argv[3] || '7,42').split(',').map(Number);
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };

const build = (seed, corner = null) => {
  const world = generateTerrain(seed), sim = createSim(world, generateFeatures(world));
  if (corner != null) sim.forceCorner = corner;
  return sim;
};

function run(seed, corner) {
  const sim = build(seed, corner);
  let lo = Infinity, hi = 0, popYears = 0, badFocus = 0;
  for (let y = 0; y < YEARS; y++) {
    sim.tick();
    const n = greatMages(sim).length;
    lo = Math.min(lo, n); hi = Math.max(hi, n);
    popYears += sim.population().living;
    for (const r of sim.aliveRealms()) {
      if (r.race === 'undead') continue;
      const total = r.focus[0] + r.focus[1] + r.focus[2];
      if (!(Math.abs(total - 1) < 1e-6) || r.mastery.some((v) => !(v >= 0 && v <= 100))) badFocus++;
    }
  }
  check(lo >= MIN_GREAT && hi <= MAX_GREAT, `seed ${seed} ${corner ?? 'free'}: great mages ranged ${lo} to ${hi}`);
  check(!badFocus, `seed ${seed} ${corner ?? 'free'}: ${badFocus} broken focus or mastery values`);
  const subs = {};
  for (const e of sim.events) {
    subs[e.sub] = (subs[e.sub] || 0) + 1;
    const way = e.fields.find((f) => f[0] === 'Means' || f[0] === 'Means tried')?.[1];
    if (way) subs[`way:${way.split(' of ')[0]}`] = (subs[`way:${way.split(' of ')[0]}`] || 0) + 1;
    if (e.fields.some((f) => f[0] === 'Attacking mage' || f[0] === 'Defending mage')) subs.mageBattle = (subs.mageBattle || 0) + 1;
    if (e.fields.some((f) => f[0] === 'Decided by')) subs.decided = (subs.decided || 0) + 1;
    if (/undefined|NaN|\[object/.test(JSON.stringify([e.title, e.text, e.fields]))) check(false, `bad record: ${e.title}`);
  }
  return { subs, wars: sim.wars.length, pop: popYears / YEARS / 1e6, fallen: sim.realms.filter((r) => !r.alive).length, scattered: subs.darkage || 0, mages: [lo, hi] };
}

const worlds = [null, 0, 1, 2];
const results = worlds.map((corner) => SEEDS.map((seed) => run(seed, corner)));
const mean = (list, f) => list.reduce((t, r) => t + f(r), 0) / list.length;
const sum = (list, k) => list.reduce((t, r) => t + (r.subs[k] || 0), 0);

console.log(`\n${SEEDS.length} worlds of ${YEARS} years each (averages)`);
console.log('world'.padEnd(18), 'wars', ' people', 'realms fallen', 'learning lost', 'great mages');
worlds.forEach((c, i) => {
  const q = results[i];
  console.log((c == null ? 'free' : `all ${CORNERS[c].toLowerCase()}`).padEnd(18), String(Math.round(mean(q, (r) => r.wars))).padStart(4), `${mean(q, (r) => r.pop).toFixed(2)}M`.padStart(7), String(Math.round(mean(q, (r) => r.fallen))).padStart(13), String(Math.round(mean(q, (r) => r.scattered))).padStart(13), `${Math.min(...q.map((r) => r.mages[0]))}-${Math.max(...q.map((r) => r.mages[1]))}`.padStart(11));
});
const forced = results.slice(1);
for (const [name, f] of [['wars', (r) => r.wars], ['population', (r) => r.pop], ['collapses', (r) => r.fallen + r.scattered]]) {
  const v = forced.map((q) => mean(q, f));
  const spread = (Math.max(...v) - Math.min(...v)) / Math.max(...v);
  console.log(`difference in ${name} between the forced worlds: ${(spread * 100).toFixed(1)}%`);
  check(spread > 0.03, `${name} barely differ between forced worlds`);
}

const keys = ['exhaustion', 'schism', 'purge', 'surge', 'witchhunt', 'node-damaged', 'defect', 'working', 'mage-dies', 'mage-rises', 'darkage', 'swing', 'mage-throne', 'assassination', 'mageBattle', 'decided', 'way:Siege engines', 'way:Blessed blade', 'way:Great spell'];
console.log('\nrecords'.padEnd(20), 'free tech faith magic');
for (const k of keys) console.log(k.padEnd(19), results.map((q) => String(sum(q, k)).padStart(5)).join(''));
const everywhere = results.flat();
for (const k of ['exhaustion', 'schism', 'purge', 'surge', 'witchhunt', 'node-damaged', 'defect', 'working', 'mage-dies', 'mage-rises', 'darkage', 'swing', 'mageBattle', 'decided', 'way:Siege engines', 'way:Blessed blade', 'way:Great spell']) check(sum(everywhere, k) > 0, `${k} never happens`);
const [, tech, faith, magic] = results;
check(sum(tech, 'exhaustion') > sum(faith, 'exhaustion') + sum(magic, 'exhaustion'), 'mines run out most in the technology world');
check(sum(faith, 'schism') + sum(faith, 'purge') > sum(tech, 'schism') + sum(tech, 'purge'), 'faith crises come most in the faith world');
check(sum(magic, 'surge') > sum(tech, 'surge') && sum(magic, 'surge') > sum(faith, 'surge'), 'wild surges come most in the magic world');

// the same seed must give the same history
const a = build(SEEDS[0]), b = build(SEEDS[0]);
for (let y = 0; y < 200; y++) { a.tick(); b.tick(); }
check(JSON.stringify(a.events.map((e) => [e.year, e.title])) === JSON.stringify(b.events.map((e) => [e.year, e.title])), 'same seed, same history');
check(JSON.stringify(a.realms.map((r) => [r.focus, r.mastery])) === JSON.stringify(b.realms.map((r) => [r.focus, r.mastery])), 'same seed, same crafts');

console.log(`\nfailures: ${fails}`);
process.exit(fails ? 1 : 0);
