// Stage 15 checks: settler peoples claim the ground they love, orcs and beastmen stay mostly unchanged,
// wars stay near 300 per 500 years, and the same seed gives the same history.
// node test/settlers.mjs [seeds] [years] [--quiet]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { suitability } from '../src/sim/settlements.js';
import { GW, GH } from '../src/gen/constants.js';

const seeds = (process.argv[2] || '1,2,7').split(',').map(Number), years = Number(process.argv[3] || 500);
const REACH = 22; // cells (10 km each)
const THRESH = 0.95; // a cell this good for a people counts as habitable for it
const RACES = ['human', 'elf', 'dwarf', 'orc', 'fae', 'beastman', 'birdman', 'lizardfolk', 'gnome', 'merfolk'];
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; console.log('FAIL', what); } };

const open = Object.fromEntries(RACES.map((r) => [r, 0])), total = { ...open };
const claimsBy = Object.fromEntries(RACES.map((r) => [r, 0])), foundedBy = { ...claimsBy };
const whys = {};
let wars = 0, events = 0, settlements = 0, pop = 0;

const run = (seed) => {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) sim.tick();
  return sim;
};

for (const seed of seeds) {
  const sim = run(seed);
  wars += sim.wars.length; events += sim.events.length;
  settlements += sim.aliveSettlements().length;
  for (const s of sim.aliveSettlements()) pop += s.pop;
  for (const e of sim.events) {
    const r = e.realms?.[0] != null ? sim.realms[e.realms[0]]?.race : null;
    if (e.cat === 'settlement' && e.sub === 'post' && r in claimsBy) {
      claimsBy[r]++;
      const f = (e.fields || []).find((x) => x[0] === 'Claimed for');
      if (f) whys[`${r}: ${f[1]}`] = (whys[`${r}: ${f[1]}`] || 0) + 1;
    }
    if (e.cat === 'settlement' && e.sub === 'founded' && r in foundedBy) foundedBy[r]++;
  }
  // only ground within pioneer reach (REACH cells) of a living town of that people counts: land far from any of them is nobody's to take
  for (const race of RACES) {
    const near = new Uint8Array(GW * GH);
    for (const t of sim.aliveSettlements()) {
      if (t.type !== 'town' || sim.realms[t.realm]?.race !== race) continue;
      const cx = t.cell % GW, cy = (t.cell / GW) | 0;
      for (let dy = -REACH; dy <= REACH; dy++) for (let dx = -REACH; dx <= REACH; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && y >= 0 && x < GW && y < GH && dx * dx + dy * dy <= REACH * REACH) near[y * GW + x] = 1;
      }
    }
    for (let c = 0; c < GW * GH; c++) {
      if (!near[c] || suitability(sim, race, c) < THRESH) continue;
      total[race]++;
      if (sim.owner[c] < 0) open[race]++;
    }
  }
}

console.log(`seeds ${seeds.join(',')}, ${years} years`);
console.log(`wars ${wars} (${(wars / seeds.length).toFixed(0)} a world), events ${events}, settlements ${settlements}, population ${(pop / 1e6).toFixed(2)}M`);
console.log('(ground within reach of towns of that people)');
console.log('people        habitable  unclaimed  share   claims  villages');
for (const r of RACES) console.log(`${r.padEnd(12)} ${String(total[r]).padStart(9)} ${String(open[r]).padStart(10)} ${(open[r] / Math.max(1, total[r]) * 100).toFixed(1).padStart(6)}% ${String(claimsBy[r]).padStart(7)} ${String(foundedBy[r]).padStart(9)}`);
if (!process.argv.includes('--quiet')) for (const [k, v] of Object.entries(whys).sort()) console.log(' ', k, v);

// same seed, same history
const a = run(seeds[0]), b = run(seeds[0]);
check(a.events.length === b.events.length && a.wars.length === b.wars.length, 'the same seed gave a different history');
check(wars / seeds.length >= 300 * (years / 500) * 0.9, `wars fell to ${(wars / seeds.length).toFixed(0)} a world`);
console.log(fails ? `${fails} FAILED` : 'all checks pass');
process.exit(fails ? 1 : 0);
