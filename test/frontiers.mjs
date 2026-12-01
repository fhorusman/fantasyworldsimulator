// Stage 5 checks: garrisons add up to each realm's army, over-stretched realms are raided more
// often, claims favour good land and mines, and frontier quarrels break out without war.
// node test/frontiers.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures, RESOURCES } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { raceFood } from '../src/sim/defs.js';
import { atWar, activeWarsOf } from '../src/sim/war.js';
import { OVERSTRETCHED, ROOT_POP, worth } from '../src/sim/frontiers.js';
import { GW, GH } from '../src/gen/constants.js';

const seeds = (process.argv[2] || '1,2,7,42,99').split(',').map(Number), years = Number(process.argv[3] || 400);
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 30) console.log('FAIL', what); } };
const bucket = () => ({ placeYears: 0, soldiers: 0, monsters: 0 });
const rate = { spare: bucket(), middle: bucket(), over: bucket() };
const peace = { spare: bucket(), middle: bucket(), over: bucket() };
const seen = { posts: 0, rooted: 0, lost: 0, openFood: 0, claimFood: 0, claims: 0, mineClaims: 0, minerClaims: 0, minerMines: 0, clashes: 0, burned: 0, taken: 0, thin: 0, marched: 0, battles: 0, denRaids: 0, stands: {} };

for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  const addUp = () => {
    for (const r of sim.realms) {
      const places = sim.placesOf(r);
      if (!r.alive || !places.length) continue;
      let sum = r.field;
      for (const s of places) { sum += s.garrison; check(Number.isInteger(s.garrison) && s.garrison >= 0 && s.need >= 0, `${seed} y${sim.year} bad garrison at ${s.name}: ${s.garrison}/${s.need}`); }
      check(sum === r.soldiers, `${seed} y${sim.year} ${r.name}: garrisons + field = ${sum}, army = ${r.soldiers}`);
      check(r.field === 0 || activeWarsOf(sim, r).length > 0, `${seed} y${sim.year} ${r.name} keeps a field army in peace`);
      check(Number.isFinite(r.stretch) && r.stretch >= 0, `${seed} y${sim.year} ${r.name} stretch ${r.stretch}`);
    }
  };
  addUp();
  let from = sim.events.length;
  for (let y = 0; y < years; y++) {
    // how each realm stood at the start of the year
    const before = new Map();
    for (const r of sim.aliveRealms()) {
      if (r.race === 'undead') continue;
      const places = sim.placesOf(r).length;
      const k = r.stretch >= OVERSTRETCHED ? 'over' : r.stretch <= 0.9 ? 'spare' : 'middle';
      before.set(r.id, { k, places, war: activeWarsOf(sim, r).length > 0 });
    }
    const wasAtWar = new Set();
    for (const q of sim.wars) if (q.active) for (const a of q.att) for (const d of q.def) { wasAtWar.add(`${a}:${d}`); wasAtWar.add(`${d}:${a}`); }
    sim.tick();
    addUp();
    const hit = new Map();
    for (const e of sim.events.slice(from)) {
      if (e.sub === 'raid' || e.sub === 'den-raid') {
        const victim = e.sub === 'raid' ? e.realms[1] : e.realms[0];
        const h = hit.get(victim) || { soldiers: 0, monsters: 0 };
        h[e.sub === 'raid' ? 'soldiers' : 'monsters']++;
        hit.set(victim, h);
        if (e.sub === 'den-raid') seen.denRaids++;
        else if (e.fields.some((f) => f[0] === 'Kind' && /thin border/.test(f[1]))) seen.thin++;
      }
      if (e.sub === 'clash') {
        seen.clashes++;
        check(!wasAtWar.has(`${e.realms[0]}:${e.realms[1]}`) || !atWar(sim, sim.realms[e.realms[0]], sim.realms[e.realms[1]]), `${seed} y${e.year} clash between realms at war`);
        const result = e.fields.find((f) => f[0] === 'Result')[1];
        if (/burned/.test(result)) seen.burned++;
        if (/seized/.test(result)) seen.taken++;
      }
      if (e.cat === 'battle' && e.tables?.some((t) => t.rows.some((r) => r[0] === 'Marched from'))) seen.marched++;
      if (e.cat === 'battle' && e.sub !== 'raid' && e.sub !== 'clash') seen.battles++;
      if (e.sub === 'post') {
        const s = sim.settlements[e.settlements[0]];
        seen.posts++;
        if (s.founded !== e.year) continue;
        const x = s.cell % GW, yy = (s.cell / GW) | 0;
        // the claimed ground against ordinary habitable ground within the same reach
        let open = 0, n = 0;
        for (let dy = -20; dy <= 20; dy += 4) for (let dx = -20; dx <= 20; dx += 4) {
          const X = x + dx, Y = yy + dy;
          if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
          const i = Y * GW + X;
          if ((s.race === 'merfolk') !== (w.h[i] < 0)) continue;
          open += raceFood(s.race, w.biome[i]); n++;
        }
        seen.claims++;
        seen.openFood += open / Math.max(1, n);
        seen.claimFood += raceFood(s.race, w.biome[s.cell]);
        const mana = s.claim === 'the mana that gathers there';
        if (mana) check(sim.feat.resources.some((q) => q.kind === 'mana' && Math.abs((q.cell % GW) - x) <= 5 && Math.abs(((q.cell / GW) | 0) - yy) <= 5), `${seed} y${e.year} ${s.name} claimed for mana with no node near`);
        const mine = !mana && /^the /.test(s.claim);
        if (mine) seen.mineClaims++;
        if (s.race === 'dwarf' || s.race === 'gnome') { seen.minerClaims++; if (mine) seen.minerMines++; }
        if (mine) {
          const near = sim.feat.resources.some((q) => RESOURCES[q.kind].mineral && Math.abs((q.cell % GW) - x) <= 3 && Math.abs(((q.cell / GW) | 0) - yy) <= 3);
          check(near, `${seed} y${e.year} ${s.name} claimed for ${s.claim} with no mineral near`);
        }
      }
    }
    from = sim.events.length;
    for (const [id, b] of before) {
      const h = hit.get(id) || { soldiers: 0, monsters: 0 };
      for (const table of b.war ? [rate] : [rate, peace]) {
        const t = table[b.k];
        t.placeYears += b.places; t.monsters += h.monsters; t.soldiers += h.soldiers;
      }
    }
  }
  for (const s of sim.settlements) {
    if (s.postAt == null) continue;
    if (s.rootedAt != null) seen.rooted++; else if (s.state !== 'alive') seen.lost++;
    if (s.state === 'alive' && s.type === 'post') check(s.pop < ROOT_POP * 1.6 || sim.year - s.postAt < 40, `${seed} ${s.name} never took root (${Math.round(s.pop)} people since ${s.postAt})`);
  }
  for (const s of sim.aliveSettlements()) seen.stands[s.stand] = (seen.stands[s.stand] || 0) + 1;
  console.log(`seed ${seed}: ${years} years checked`);
}

const per = (t, k) => (t[k] / Math.max(1, t.placeYears)) * 1000;
for (const [name, table] of [['all years', rate], ['peacetime', peace]]) {
  console.log(`\nraids per 1,000 place-years, ${name}`);
  for (const k of ['spare', 'middle', 'over']) console.log(`  ${k.padEnd(7)} soldiers ${per(table[k], 'soldiers').toFixed(2).padStart(6)}   monsters ${per(table[k], 'monsters').toFixed(2).padStart(6)}   (${table[k].placeYears} place-years)`);
}
check(per(rate.over, 'soldiers') + per(rate.over, 'monsters') > (per(rate.spare, 'soldiers') + per(rate.spare, 'monsters')) * 1.25, 'over-stretched realms are raided at least a quarter more often');
check(per(rate.over, 'soldiers') > per(rate.spare, 'soldiers'), 'over-stretched realms see more raids by soldiers');
check(per(peace.over, 'monsters') > per(peace.spare, 'monsters'), 'over-stretched realms see more monster raids, even at peace');

const claimFood = seen.claimFood / seen.claims, openFood = seen.openFood / seen.claims;
console.log(`\nclaims ${seen.claims}: farm value of claimed ground ${claimFood.toFixed(2)} against ${openFood.toFixed(2)} nearby; ${seen.mineClaims} for mines (miners ${seen.minerMines}/${seen.minerClaims})`);
console.log(`posts ${seen.posts}: took root ${seen.rooted}, lost ${seen.lost}`);
console.log(`border clashes ${seen.clashes} (burned ${seen.burned}, seized ${seen.taken}); thin-border raids ${seen.thin}; monster raids ${seen.denRaids}; battles with a march recorded ${seen.marched}/${seen.battles}`);
console.log('places by stand at the end', JSON.stringify(seen.stands));
check(claimFood > openFood * 1.15, 'claims favour fertile land');
check(seen.mineClaims > seen.claims * 0.05, 'mines are a reason to claim');
check(seen.minerMines / Math.max(1, seen.minerClaims) > seen.mineClaims / seen.claims, 'mining peoples claim for mines more than most');
check(seen.rooted > seen.posts * 0.35 && seen.lost > 0, 'some posts take root and some are lost');
check(seen.clashes > seeds.length * 10 && seen.thin > 0 && seen.denRaids > 0, 'frontier fights happen');

// farm land beats poor land when nothing else differs
{
  const w = generateTerrain(1), sim = createSim(w, generateFeatures(w));
  const scored = [];
  for (let i = 0; i < sim.owner.length; i += 7) { if (sim.owner[i] >= 0 || w.h[i] < 0) continue; const v = worth(sim, 'human', i); if (v) scored.push(v); }
  scored.sort((a, b) => b.score - a.score);
  const avg = (list) => list.reduce((t, v) => t + v.food, 0) / list.length, tenth = Math.ceil(scored.length / 10);
  console.log(`human ground, best tenth farm value ${avg(scored.slice(0, tenth)).toFixed(2)}, worst tenth ${avg(scored.slice(-tenth)).toFixed(2)}`);
  check(avg(scored.slice(0, tenth)) > avg(scored.slice(-tenth)) + 0.2, 'the ground judged best is the more fertile');
}

// the same seed gives the same history
{
  const run = () => { const w = generateTerrain(7), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < 150; y++) sim.tick(); return JSON.stringify([sim.events.map((e) => e.title), sim.settlements.map((s) => [s.type, s.garrison, Math.round(s.pop)]), sim.realms.map((r) => [r.field, r.soldiers])]); };
  check(run() === run(), 'the same seed gives the same frontiers');
}

console.log(fails ? `\n${fails} FAILED` : '\nfrontier checks passed');
process.exit(fails ? 1 : 0);
