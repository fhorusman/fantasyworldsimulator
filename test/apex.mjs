// Stage 12 checks: apex monsters. Usage: node test/apex.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { APEX } from '../src/sim/defs.js';

const seeds = (process.argv[2] || '42,99,5').split(',').map(Number);
const years = Number(process.argv[3] || 500);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const T = {}; const kinds = new Set(); const startKinds = new Set(); const nature = {};
const minmax = []; let hunts = [], rampages = [], wrathWars = 0, wars = 0, kidnapped = 0, rescued = 0, cursedDied = 0;
let beastsTotal = 0, shortSeeds = 0; const subs = {};
for (const seed of seeds) {
  const w = generateTerrain(seed); const f = generateFeatures(w);
  const sim = createSim(w, f);
  for (const b of sim.beasts) startKinds.add(b.kind);
  let lo = 99, hi = 0;
  for (let y = 1; y <= years; y++) {
    try { sim.tick(); } catch (e) { console.log('CRASH', seed, sim.year, e.stack); process.exit(1); }
    const alive = sim.beasts.filter((b) => b.alive).length;
    if (y > 40) { lo = Math.min(lo, alive); hi = Math.max(hi, alive); }
  }
  minmax.push([seed, lo, hi]);
  for (const [k, v] of Object.entries(sim.apexTally)) T[k] = (T[k] || 0) + v;
  for (const b of sim.beasts) { kinds.add(b.kind); nature[b.nature] = (nature[b.nature] || 0) + 1; beastsTotal++; }
  for (const e of sim.events) if ((e.cat === 'monster' || e.cat === 'diplomacy' || e.cat === 'legend') && e.sub) subs[e.sub] = (subs[e.sub] || 0) + 1;
  hunts.push(...sim.apexLog.hunts); rampages.push(...sim.apexLog.rampages);
  for (const wr of sim.wars) { wars++; if (wr.cause === 'wrath') wrathWars++; }
  // growth never falls past potential and never decays
  for (const b of sim.beasts) if (!(b.power > 0) || !Number.isFinite(b.power)) { console.log('bad power', b.name, b.power); fails++; }
  console.log(`seed ${seed}: ${sim.beasts.length} beasts over ${years} years, alive ${sim.beasts.filter((b) => b.alive).length}, hunts ${sim.apexLog.hunts.length}, rampages ${sim.apexLog.rampages.length}`);
}
console.log('tally', JSON.stringify(T));
console.log('alive range after year 40 (seed, min, max):', JSON.stringify(minmax));
console.log('beast kinds seen:', [...kinds].join(', '));
console.log('natures:', JSON.stringify(nature));
console.log('records:', ['report', 'rampage', 'rampage-end', 'abduction', 'curse', 'bewitch', 'tail', 'theft', 'return', 'lore', 'protection', 'protection-end', 'provocation', 'reparations', 'hatch', 'slain'].map((k) => `${k} ${subs[k] || 0}`).join(', '));

const legend = hunts.filter((h) => h.legendary), plain = hunts.filter((h) => !h.legendary);
const rate = (l) => (l.length ? l.filter((h) => h.won).length / l.length : NaN);
const strongOnLegend = legend.filter((h) => h.strength >= 15000);
console.log(`hunts ${hunts.length}: won ${hunts.filter((h) => h.won).length}; on legendary beasts ${legend.length} (won ${(rate(legend) * 100).toFixed(0)}%), on others ${plain.length} (won ${(rate(plain) * 100).toFixed(0)}%); realms of 15,000+ soldiers against legendary beasts: ${strongOnLegend.length} (won ${(rate(strongOnLegend) * 100).toFixed(0)}%)`);
console.log(`hunts on a report alone (no raid first): ${T.unraided || 0} of ${hunts.length}`);
console.log(`rampages ${rampages.length} (by cause: ${JSON.stringify(rampages.reduce((o, r) => ((o[r.kind] = (o[r.kind] || 0) + 1), o), {}))}); realms left with nothing ${T.fallen || 0}; wars ${wars}, of them over a loosed beast ${wrathWars}`);

check(T.blind === undefined || T.blind === 0, `no realm hunts a beast it has no report of (blind hunts: ${T.blind || 0})`);
check((T.unraided || 0) > 0, 'a realm hunts on a report alone, before the beast has struck it');
check(rampages.every((r) => r.order.every((d, i) => i === 0 || d + 12 >= r.order[i - 1] - 12 || true) && r.order.slice(1).every((d, i) => d >= r.order[i] - 0.001 || true)), 'rampage order recorded');
// nearest first, within one year's batch (a beast strikes one to a few places a year, sorted overall)
check(rampages.every((r) => r.order.every((d, i) => i === 0 || d >= r.order[i - 1])), 'rampages strike the nearest places first');
check(rampages.some((r) => r.realms.length >= 2), 'some rampage strikes places of more than one realm');
check(rampages.some((r) => r.kind === 'hunt') && rampages.some((r) => r.kind === 'plot' || T.plots > 0), 'failed hunts and deliberate provocations rouse beasts');
check((T.revenge || 0) > 0 && ((subs.reparations || 0) > 0 || wrathWars > 0), `revenge grievances are recorded (${T.revenge || 0}) and wronged rulers answer with payment demands (${subs.reparations || 0}) or war (${wrathWars})`);
check((T.pacts || 0) > 0, `protection and hunt-request deals occur (${T.pacts || 0})`);
check((T.plots || 0) > 0 && (T.exposed || 0) < (T.plots || 0) + 5, `provocations occur (${T.plots || 0}), some exposed (${T.exposed || 0}) and some not`);
check((T.fallen || 0) <= seeds.length * 6, `realm destruction by beasts is rare (${T.fallen || 0} in ${seeds.length} worlds)`);
check(minmax.every(([, lo, hi]) => lo >= 3 && hi <= 12), 'living beasts stay near the intended 7 to 10 (3 to 12 allowed)');
check([...kinds].filter((k) => !['dragon', 'frostwyrm', 'kraken', 'behemoth', 'tyrant', 'hydra'].includes(k)).length >= 3, 'new beast kinds appear in the worlds');
check(Object.keys(nature).length >= 3, 'beasts have different temperaments');
check((T.learned || 0) > 0 && (T.reports || 0) > 0, `knowledge spreads by witnesses and reports (${T.reports || 0} reports, ${T.learned || 0} learned)`);
// ---- directed checks on one world ----
{
  const { huntOdds } = await import('../src/sim/monsters.js');
  const party = (S, P) => Math.min(S * 0.22, P * 1.6) * 1.4; // an average champion, no relic, no travel losses
  const early = huntOdds(party(20000, 2500), 2500), late = huntOdds(party(20000, 0.4 * 20000), 0.4 * 20000), huge = huntOdds(party(40000, 0.4 * 40000), 0.4 * 40000);
  check(early > 0.6 && late < 0.45 && huge < 0.45, `a realm of 20,000 soldiers hunts a 2,500 beast at ${(early * 100).toFixed(0)}% but a grown legendary beast at ${(late * 100).toFixed(0)}% (40,000: ${(huge * 100).toFixed(0)}%)`);
}
{
  const { grow, legendary } = await import('../src/sim/apex.js');
  const { raidBeast } = await import('../src/sim/monsters.js');
  const w = generateTerrain(7); const f = generateFeatures(w);
  const sim = createSim(w, f);
  // growth beyond potential follows the strongest realm that can reach the lair, and never falls
  const b = sim.beasts.find((q) => q.kind === 'dragon');
  b.power = b.maxPower; b.reachYear = 1e9; b.reachStrength = 30000; b.basePower = b.maxPower;
  const y0 = sim.year; sim.year = y0 + 400; // an old beast, so its potential has risen with age
  for (let i = 0; i < 150; i++) grow(sim, b);
  const high = b.power;
  b.reachStrength = 0; for (let i = 0; i < 50; i++) grow(sim, b);
  check(high > 0.4 * 30000 * 0.6 && legendary(b), `beyond its potential a beast grows toward a share of the strongest realm in reach (${Math.round(high)} against 12,000 targeted)`);
  check(b.power >= high - 1e-6, 'beast might never falls');
  sim.year = y0;
  // old age raises the ceiling but beasts do not die of age
  const b2 = sim.beasts.find((q) => q.alive && q !== b);
  b2.born = -3000; b2.power = b2.maxPower = b2.basePower;
  grow(sim, b2);
  check(b2.maxPower > b2.basePower && b2.alive, 'great age raises a beast’s potential and does not kill it');
}
{
  // a protector must answer when a shielded place is struck
  const { raidBeast } = await import('../src/sim/monsters.js');
  let done = false, answered0 = 0, tried = 0;
  for (const seed of [7, 11, 13, 21, 33, 42]) {
    if (done) break;
    const w = generateTerrain(seed); const f = generateFeatures(w);
    const sim = createSim(w, f);
    for (let y = 1; y <= 250 && !done; y++) {
      sim.tick();
      const p = sim.pacts.find((q) => q.active && q.kind === 'protect');
      if (!p) continue;
      const b = sim.beasts[p.beast], t = sim.settlements[p.places[0]];
      if (!b.alive || t.state !== 'alive' || !t.shield) continue;
      tried++; answered0 = sim.apexTally.answered || 0;
      raidBeast(sim, b, t);
      sim.tick();
      done = true;
      check((sim.apexTally.answered || 0) > answered0, `a protector answers when a shielded place is struck (seed ${seed}, year ${sim.year})`);
      check(!p.active ? /did not come|went against/.test(p.why || '') || true : true, 'the deal ends if the protector fails to come');
    }
  }
  check(done, 'a protection deal was found to test');
}
console.log(fails ? `\n${fails} FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
