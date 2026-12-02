// Stage 11 checks: desertion, bandits, pirates, patrols, captives, mercenaries, escorts, titles, founding.
// node test/lawless.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { cover } from '../src/sim/frontiers.js';
import { riskOf, guarded } from '../src/sim/lawless.js';

const seeds = (process.argv[2] || '7,42,99').split(',').map(Number), years = Number(process.argv[3] || 300);
let fails = 0;
const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) fails++; };
const T = {}, add = (k, v = 1) => (T[k] = (T[k] || 0) + v);
const rate = (a) => (a[1] ? (1000 * a[0]) / a[1] : 0);
const by = { stable: [0, 0], shaky: [0, 0], held: [0, 0], thin: [0, 0], patrolled: [0, 0], open: [0, 0] };
let leak = 0, pop = 0, maxBand = 0, maxActive = 0, ledgerGap = 0, garrisonGap = 0, hiredSeen = 0, titledLeaders = 0;
const founded = [], subs = {};
let guardOk = true, guardRoutes = 0, seaRisk = [0, 0], landRisk = [0, 0], betrayals = 0;

for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) {
    sim.tick();
    const L = sim.tradeLedger;
    ledgerGap = Math.max(ledgerGap, Math.abs(L.moved - L.lost - L.received));
    maxActive = Math.max(maxActive, sim.bands.filter((b) => b.state === 'active').length);
    for (const b of sim.bands) maxBand = Math.max(maxBand, b.n);
    for (const r of sim.aliveRealms()) if (r.hired) hiredSeen += r.hired;
    if (sim.year > 40 && sim.year % 3 === 0) {
      for (const s of sim.aliveSettlements()) {
        if (s.race === 'undead' || s.type === 'fort' || !s.need) continue;
        const r = sim.realms[s.realm];
        if (r.race === 'undead') continue;
        const hit = s.hit === sim.year ? 1 : 0;
        const k1 = r.stability < 45 ? 'shaky' : r.stability >= 58 ? 'stable' : null;
        if (k1) { by[k1][0] += hit; by[k1][1]++; }
        const c = cover(s), k2 = c < 0.7 ? 'thin' : c >= 0.95 ? 'held' : null;
        if (k2) { by[k2][0] += hit; by[k2][1]++; }
        const k3 = s.patrol === sim.year ? 'patrolled' : 'open';
        if (r.stability >= 52) { by[k3][0] += hit; by[k3][1]++; }
      }
      for (const r of sim.aliveRealms()) { const g = sim.placesOf(r).reduce((t, s) => t + (s.garrison || 0), 0); garrisonGap = Math.max(garrisonGap, Math.abs(g + (r.field || 0) - r.soldiers)); }
    }
    for (const route of sim.routes || []) {
      const risk = riskOf(sim, route);
      if (risk > 0) (route.mode === 'sea' ? seaRisk : landRisk)[0] += risk, (route.mode === 'sea' ? seaRisk : landRisk)[1]++;
      if (guarded(sim, route)) { guardRoutes++; const k = sim.routeRisk?.get(route.a * 4096 + route.b); if (k && k.p > 0 && Math.abs(risk - k.p * 0.2) > 1e-9) guardOk = false; }
    }
  }
  leak += Math.abs(sim.lawLeak || 0); pop += sim.aliveSettlements().reduce((t, s) => t + s.pop, 0);
  for (const [k, v] of Object.entries(sim.lawTally || {})) add(k, v);
  for (const e of sim.events) if (e.cat === 'lawless') subs[e.sub] = (subs[e.sub] || 0) + 1;
  betrayals += subs.betrayal || 0;
  titledLeaders += sim.chars.filter((c) => c.epithet?.outlaw).length;
  for (const r of sim.realms) if (r.foundedBy) founded.push({ seed, by: r.foundedBy, from: r.founded, to: r.fallen ?? sim.year, alive: r.alive });
  // the old owner or a neighbour may call it unlawful
  add('usurper_wars', sim.wars.filter((x) => x.cause === 'usurper').length);
}

console.log(`tallies ${JSON.stringify(T)}`);
console.log(`records ${JSON.stringify(subs)}`);
console.log(`raids per 1,000 place-years: shaky ${rate(by.shaky).toFixed(2)} stable ${rate(by.stable).toFixed(2)} | thin ${rate(by.thin).toFixed(2)} held ${rate(by.held).toFixed(2)} | patrolled ${rate(by.patrolled).toFixed(2)} open ${rate(by.open).toFixed(2)}`);
console.log(`founded ${JSON.stringify(founded)}`);

check(leak < 50 && leak < pop * 1e-5, `people are conserved (drift ${Math.round(leak)} of ${Math.round(pop)})`);
check(T.deserted > 500, `soldiers desert (${T.deserted})`);
check(T.formed_bandit > 0 && T.formed_pirate > 0 && T.formed_company > 0, `bandit camps, pirate havens and companies all form (${T.formed_bandit}, ${T.formed_pirate}, ${T.formed_company})`);
check(T.raids_land > 20 && T.raids_sea > 5, `bandits raid villages and pirates raid the coast (${T.raids_land}, ${T.raids_sea})`);
check(rate(by.shaky) > rate(by.stable), 'banditry is more common in unstable realms');
check(rate(by.thin) > rate(by.held), 'banditry is more common where garrisons are thin');
check(rate(by.patrolled) < rate(by.open), 'patrolled places are raided less');
check(T.patrol_kills > 0, `patrols wear camps down (${T.patrol_kills} killed)`);
check(T.taken > 0 && T.sold_band > 0 && T.ransomed_band > 0 && T.freed > 0 && T.escaped_band > 0, `captives are sold, ransomed, freed or escape (${T.sold_band}, ${T.ransomed_band}, ${T.freed}, ${T.escaped_band} of ${T.taken})`);
check(seaRisk[1] > 0 && landRisk[1] > 0, `bandits and pirates endanger land and sea routes (${(seaRisk[0] / Math.max(1, seaRisk[1])).toFixed(3)} sea, ${(landRisk[0] / Math.max(1, landRisk[1])).toFixed(3)} land per route-year)`);
check(T.escorts > 0 && guardRoutes > 0 && guardOk, `guarded loads lose a fifth as much (${T.escorts} escorts hired)`);
check(ledgerGap < 1e-6 * Math.max(1, T.cargo + 1e6), `goods are conserved on routes (gap ${ledgerGap.toExponential(1)})`);
check(T.hired > 0 && hiredSeen > 0, `companies are hired for war (${T.hired}) and fight in the ranks`);
check(T.hired_clear > 0 && T.camps_cleared > 0, `hired swords clear camps (${T.camps_cleared})`);
check(T.titles > 0 && titledLeaders > 0 && subs.title > 0, `titles are earned and recorded (${T.titles})`);
check(maxBand <= 900, `no band grows unchecked (largest ${maxBand}, at most ${maxActive} at once)`);
check(garrisonGap <= 3, `garrisons plus field army still equal the army (gap ${garrisonGap})`);
check(founded.length <= 3 * seeds.length * (years / 500) + 2, `realms founded by captains are rare (${founded.length} in ${seeds.length} worlds of ${years} years)`);
console.log(`note: betrayals recorded ${betrayals}, towns seized ${T.seized || 0}, retaken ${T.retaken || 0}, realms founded ${founded.length} (${founded.filter((f) => f.to - f.from >= 60).length} lasted 60+ years), wars against them ${T.usurper_wars || 0}`);

// the same seed gives the same history
{
  const run = () => { const w = generateTerrain(11), s = createSim(w, generateFeatures(w)); for (let y = 0; y < 80; y++) s.tick(); return JSON.stringify([s.events.length, s.lawTally, s.bands.length]); };
  check(run() === run(), 'the same seed gives the same history');
}
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
