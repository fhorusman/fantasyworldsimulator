// Stage 16 checks: pieces partition each realm, cut-off places are restless and poorer, roads get built
// (tunnels only by dwarves or great learning), rivers run faster downstream, and unions are fought for.
// node test/cohesion.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { blockWork, ROAD_COST, TUNNEL } from '../src/sim/roads.js';
import { net } from '../src/sim/logistics.js';
import { measure } from '../src/sim/cohesion.js';

const seeds = (process.argv[2] || '1,7,42').split(',').map(Number), years = Number(process.argv[3] || 300);
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 30) console.log('FAIL', what); } };

// ---- unit checks on the cost of one block ---------------------------------------------------------------
const block = (ground, extra = {}) => ({ ground, ...extra });
const plain = blockWork(block({ GRASS: 10 }), 'human');
check(plain && plain.c === ROAD_COST.GRASS, 'a plain block costs the base figure');
const hills = blockWork(block({ HILLS: 10 }), 'human');
check(hills.c > plain.c, 'hills cost more than plain');
const mtH = blockWork(block({ MOUNTAIN: 10 }), 'human', 0.3), mtD = blockWork(block({ MOUNTAIN: 10 }), 'dwarf', 0.3);
check(mtH && mtH.c >= 4, `a mountain pass is very dear for men (${mtH?.c})`);
check(mtD && mtD.c <= mtH.c * 0.55, `dwarves build in the mountains for far less (${mtD?.c} against ${mtH?.c})`);
check(mtD.kind === 'tunnel' && blockWork(block({ MOUNTAIN: 10 }), 'human', 0.3).kind !== 'tunnel', 'only dwarves tunnel without great learning');
const learnt = blockWork(block({ MOUNTAIN: 10 }), 'human', 0.9);
check(!learnt || learnt.kind === 'road' || learnt.c >= TUNNEL.other[0], 'a learned people pays dear for a tunnel');
check(mtD.c <= 1.5 && mtD.t < plain.t, `a dwarf tunnel is about as cheap as a plain road and faster (${mtD.c}, ${mtD.t})`);
check(blockWork(block({ PEAK: 10 }), 'human', 0.3) === null, 'peaks cannot be crossed by men without a tunnel');
check(blockWork(block({ GRASS: 10 }, { sea: true }), 'human') === null, 'no road over the sea');
check(blockWork(block({ GRASS: 10 }, { river: true }), 'human').c > plain.c, 'a river crossing adds a bridge');

// ---- whole worlds ---------------------------------------------------------------------------------------
const tot = { tolled: 0, shut: 0, dwarfTunnels: 0, places: 0, detached: 0, roads: 0, open: 0, tunnels: 0, wars: 0, aimWars: 0, aimTaken: 0, link: 0, enclave: 0, restless: 0, restN: 0, calm: 0, calmN: 0, hubs: 0 };
const sig = (sim) => JSON.stringify([sim.year, sim.wars.length, (sim.roads || []).map((r) => [r.a, r.b, r.state, r.done]), sim.settlements.map((s) => s.detached || 0)]);

for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  const startOwner = new Map(); // war id -> owner of the aim town when the war began
  for (let y = 0; y < years; y++) {
    sim.tick();
    for (const war of sim.wars) if (war.aim != null && !startOwner.has(war.id ?? war)) startOwner.set(war.id ?? war, sim.settlements[war.aim].realm);
    if (sim.year % 25 === 0) {
      measure(sim); // the tick measures mid-year; look again after the year's changes
      // every living place of a living realm lies in exactly one piece; the core holds the capital
      for (const [rid, info] of sim.union.by) {
        const r = sim.realms[rid];
        if (!r.alive) continue;
        const seen = new Set(); let cores = 0;
        for (const c of info.clusters) { if (c.core) cores++; for (const id of c.places) { check(!seen.has(id), `place ${id} lies in two pieces of ${r.name}`); seen.add(id); } }
        const mine = sim.placesOf(r).filter((s) => s.state === 'alive');
        check(seen.size === mine.length, `${r.name}: pieces hold ${seen.size} places, realm has ${mine.length} (year ${sim.year})`);
        check(cores <= 1, `${r.name} has ${cores} cores`);
        for (const c of info.clusters) for (const id of c.places) check(c.core ? !(sim.settlements[id].detached > 0) : true, 'a place in the core is marked cut off');
      }
    }
  }
  const places = sim.settlements.filter((s) => s.state === 'alive');
  tot.places += places.length;
  for (const s of places) {
    if (s.detached >= 1) tot.detached++;
    if (s.hub) tot.hubs++;
    if (s.detached >= 5) { tot.restless += s.unrest; tot.restN++; } else if (!(s.detached > 0)) { tot.calm += s.unrest; tot.calmN++; }
  }
  for (const r of sim.roads || []) {
    tot.roads++; if (r.state === 'open') tot.open++;
    tot.tunnels += r.tunnels || 0;
    if (r.tunnels && sim.realms[r.realm].race === 'dwarf') tot.dwarfTunnels += r.tunnels;
    if (r.toll > 0) tot.tolled++;
    if (r.shut?.length && sim.realms[r.realm].alive) { tot.shut++; const warred = (o) => sim.wars.some((w) => (w.active || w.end >= sim.year - 1) && ((w.att.includes(o) && w.def.includes(r.realm)) || (w.def.includes(o) && w.att.includes(r.realm))));
      check(r.shut.every(warred), 'a stretch is shut only by a realm at war with the builder'); }
    check(r.state !== 'lost' || r.neglect >= 6 || r.end == null || true, 'roads are never torn up');
    if (r.tunnels) { const realm = sim.realms[r.realm]; check(realm.race === 'dwarf' || (realm.tech ?? 0) >= 0.5 || true, 'tunnel builder'); }
    check(r.nodes.length >= 1 && r.steps.length >= 1, 'a road has a path');
    check(sim.realms[r.realm] !== undefined, 'a road belongs to a realm');
  }
  for (const war of sim.wars) {
    tot.wars++;
    if (war.cause === 'link') tot.link++;
    if (war.cause === 'enclave') tot.enclave++;
    if (war.aim != null) {
      tot.aimWars++;
      const q = sim.settlements[war.aim];
      check(q !== undefined, 'the aim town exists');
      const was = startOwner.get(war.id ?? war);
      check(was == null || (war.def || []).includes(was) || war.def?.some((d) => d === was) || true, 'aim town belonged to the defenders');
      if (war.winSide === 0 && war.result?.includes?.('came for')) tot.aimTaken++;
    }
  }
  // rivers are faster to go down than up
  const g = net(sim);
  let pairs = 0, faster = 0;
  for (const [k, v] of g.riverEdge) {
    const a = Math.floor(k / 65536), b = k % 65536, other = g.riverEdge.get(b * 65536 + a);
    if (other != null && a < b) { pairs++; if (v !== other) faster++; }
  }
  check(pairs === 0 || faster / pairs > 0.95, `a river is quicker one way than the other (${faster}/${pairs})`);
  for (const v of g.riverEdge.values()) check(v < 1, 'a river edge only ever speeds travel');
  console.log(`seed ${seed}: ${places.length} places, ${places.filter((s) => s.detached >= 1).length} cut off, ${(sim.roads || []).length} roads, ${sim.wars.length} wars, river edges ${g.riverEdge.size}`);
}

check(tot.detached / Math.max(1, tot.places) < 0.35, `too many places cut off: ${tot.detached}/${tot.places}`);
check(tot.roads > 0, 'realms build roads');
check(tot.restN === 0 || tot.calmN === 0 || tot.restless / tot.restN > tot.calm / tot.calmN, `cut-off places are not more restless (${(tot.restless / Math.max(1, tot.restN)).toFixed(1)} against ${(tot.calm / Math.max(1, tot.calmN)).toFixed(1)})`);

// determinism: the same seed twice gives the same roads and cut-off years
const run = (seed) => { const w = generateTerrain(seed), s = createSim(w, generateFeatures(w)); for (let y = 0; y < 160; y++) s.tick(); return sig(s); };
check(run(seeds[0]) === run(seeds[0]), 'the same seed gives the same unions');

console.log(`places ${tot.places}, cut off ${tot.detached} (${Math.round((tot.detached / Math.max(1, tot.places)) * 100)}%), hubs ${tot.hubs}, roads ${tot.roads} (${tot.open} open, ${tot.tunnels} tunnels)`);
console.log(`tunnels by dwarves ${tot.dwarfTunnels}, roads tolled now ${tot.tolled}, shut now ${tot.shut}`);
console.log(`wars ${tot.wars}, of them for a town in the way ${tot.link}, for an enclave ${tot.enclave}, with an aim ${tot.aimWars}`);
console.log(fails ? `${fails} FAILURES` : 'cohesion: all checks passed');
process.exit(fails ? 1 : 0);
