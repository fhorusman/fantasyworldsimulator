// Independent check: no war, battle, treaty or colony links peoples who have no way to each other.
// Uses only coastlines and fleets (not the travel model), plus a report of how far wars reach.
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
const seeds = (process.argv[2] || '1,4242,777').split(',').map(Number);
const years = Number(process.argv[3] || 200);
let failures = 0;
for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  const land = (s) => w.landmass.id[s.cell];
  let fleets = new Map(); // ships at the start of the year, before any losses
  const navy = (r) => (r.ships || 0) >= 6 || (fleets.get(r.id) || 0) >= 6;
  const free = (r) => r.race === 'merfolk' || r.race === 'birdman' || navy(r);
  const linked = (a, b) => { const B = sim.placesOf(b); return sim.placesOf(a).some((p) => B.some((q) => land(p) === land(q))); };
  const dist = [], days = [], bad = {}, count = {};
  const fail = (k, e) => { bad[k] = (bad[k] || 0) + 1; if (bad[k] <= 2) console.log(`  ${k} y${e.year}: ${e.title}`); };
  const log = sim.log.bind(sim);
  sim.log = (e) => {
    const id = log(e), ev = sim.events[id];
    const R = (e.realms || []).map((i) => sim.realms[i]).filter((r) => r && r.alive);
    const table = ev.tables.find((t) => t.title === 'Participants');
    if (ev.cat === 'war' && table) {
      count.war = (count.war || 0) + 1;
      const side = (n) => table.rows.filter((r) => r[0] === n).map((r) => sim.realms.find((q) => q.name === r[1] && q.alive)).filter(Boolean);
      const att = side('Attacker'), def = side('Defender');
      const A = att[0], D = def[0];
      if (A && D && !free(A) && !free(D) && !linked(A, D)) fail('war across water without a fleet', ev);
      for (const a of att.slice(1)) if (D && !free(a) && !linked(a, D) && !free(D)) fail('ally cannot come', ev);
      if (A && D) { let m = 1e9; for (const p of sim.placesOf(A)) for (const q of sim.placesOf(D)) m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)); dist.push(m); }
      const road = ev.fields.find((f) => f[0] === 'Road to the front'); if (road) days.push(Number(road[1].match(/, (\d+) day/)?.[1]));
    }
    if (ev.cat === 'battle' && ev.sub !== 'raid' && ev.sub !== 'clash' && ev.sub !== 'Sea battle') {
      count.battle = (count.battle || 0) + 1;
      const rows = ev.tables[0]?.rows || [];
      const who = rows[0]?.[1]?.split(', ')[0], t = sim.settlements[ev.settlements[0]];
      const A = sim.realms.find((q) => q.name === who);
      if (A && t && !free(A) && !sim.placesOf(A).some((p) => land(p) === land(t))) fail('army crossed the sea without a fleet', ev);
      if (A && t && t.race === 'merfolk' && !['merfolk', 'lizardfolk', 'gnome', 'fae'].includes(A.race)) fail('land army stormed the deep', ev);
    }
    if (ev.sub === 'clash') {
      count.clash = (count.clash || 0) + 1;
      const A = sim.realms[ev.realms[0]], t = sim.settlements[ev.settlements[0]];
      if (!free(A) && !sim.placesOf(A).some((p) => land(p) === land(t))) fail('clash across the sea without a fleet', ev);
      if ((A.race === 'merfolk') !== (t.race === 'merfolk')) fail('clash between sea and land', ev);
    }
    if (ev.cat === 'diplomacy' && ['trade', 'marriage', 'gift', 'tribute', 'vassal'].includes(ev.sub) && R.length === 2) {
      count.diplomacy = (count.diplomacy || 0) + 1;
      if (!free(R[0]) && !free(R[1]) && !linked(R[0], R[1])) fail('treaty with no way across', ev);
    }
    if (ev.cat === 'settlement' && (ev.sub === 'founded' || ev.sub === 'post') && ev.settlements.length === 2 && R.length) {
      count.colony = (count.colony || 0) + 1;
      const [s, from] = ev.settlements.map((i) => sim.settlements[i]);
      if (!free(R[0]) && land(s) !== land(from)) fail('colony overseas without a fleet', ev);
    }
    return id;
  };
  for (let y = 0; y < years; y++) { fleets = new Map(sim.realms.map((r) => [r.id, r.ships || 0])); sim.tick(); }
  const q = (a, p) => (a.length ? Math.round(a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)]) : 0);
  const n = Object.values(bad).reduce((a, b) => a + b, 0); failures += n;
  console.log(`seed ${seed}: ${JSON.stringify(count)}`);
  console.log(`  war distance km: median ${q(dist, 0.5)}, 90% ${q(dist, 0.9)}, max ${q(dist, 1)}; march days: median ${q(days, 0.5)}, max ${q(days, 1)}`);
  console.log(`  violations: ${n ? JSON.stringify(bad) : 'none'}`);
}
process.exit(failures ? 1 : 0);
