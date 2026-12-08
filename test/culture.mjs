// Stage 38: cultures. node test/culture.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import * as C from '../src/sim/culture.js';

const seeds = (process.argv[2] || '7,4242,11').split(',').map(Number), years = Number(process.argv[3] || 500);
let fails = 0;
const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const f = (v) => v.toFixed(3);
// gathered over all worlds
const near = [], far = [], other = [], start = [], born = [], aged = { hostile: [], peaceful: [] }, sisters = [], spread = [], kept = [];

for (const seed of seeds) {
  const world = generateTerrain(seed), sim = createSim(world, generateFeatures(world));
  const K = sim.culture;
  const birth = new Map(), conquered = new Map();
  let bad = '';
  const biomeOf = (r) => { const s = sim.settlements[r.capital]; return s ? world.biome[s.cell] : -1; };
  const sample = (list, into) => {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const [a, b] = [list[i], list[j]], p = sim.settlements[a.capital], q = sim.settlements[b.capital];
      if (!p || !q) continue;
      const km = Math.hypot(p.x - q.x, p.y - q.y), d = C.distance(C.cultureOf(sim, a.id), C.cultureOf(sim, b.id));
      if (a.race !== b.race) into.other?.push(d);
      else if (km < 500) into.near?.push(d);
      else if (km > 1500 && biomeOf(a) !== biomeOf(b)) into.far?.push(d);
    }
  };
  const startList = sim.aliveRealms();
  sample(startList, { near: start });
  const check1 = () => {
    for (const c of K.list) {
      if (c.parent == null || birth.has(c.id)) continue;
      const p = K.list[c.parent];
      birth.set(c.id, { year: sim.year });
      // read in the year of its birth: only that year's drift separates them
      born.push(C.distance(c, p));
    }
  };
  for (let y = 1; y <= years; y++) {
    sim.tick();
    check1();
    for (const c of K.list) {
      const age = sim.year - c.born;
      if (c.parent != null && age === 100 && c.lost == null && K.list[c.parent].lost == null) aged[c.hostile ? 'hostile' : 'peaceful'].push(C.distance(c, K.list[c.parent]));
    }
    if (y % 50 === 0) {
      const alive = sim.aliveRealms();
      sample(alive, { near, far, other });
      const live = C.livingCultures(sim);
      const all = [];
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) all.push(C.distance(live[i], live[j]));
      if (y === years) spread.push(mean(all));
      for (const c of live) {
        if (c.axes.some((v) => !(v >= 0 && v <= 1))) bad = `axis out of range in ${c.name}`;
        const n = Object.keys(c.customs).length;
        if (n < 3 || n > 6 || Object.entries(c.customs).some(([slot, k]) => C.CUSTOMS[k]?.[0] !== slot)) bad = `customs of ${c.name}: ${JSON.stringify(c.customs)}`;
        if (c.sayings.some((k) => !C.SAYINGS[k])) bad = `sayings of ${c.name}`;
        if (c.parent != null && K.list[c.parent].family !== c.family) bad = `family of ${c.name}`;
      }
      for (const s of sim.aliveSettlements()) if (!C.townCulture(sim, s.id)) bad = `town ${s.name} has no ways`;
      for (const r of alive) {
        if (!C.cultureOf(sim, r.id)) bad = `realm ${r.name} has no ways`;
        for (const s of sim.placesOf(r)) { const t = C.townCulture(sim, s.id); if (t && t.realm !== r.id) { if (!conquered.has(s.id)) conquered.set(s.id, [y, t.id]); else if (conquered.get(s.id)[1] === t.id) kept.push(y - conquered.get(s.id)[0]); } }
      }
      // sisters at least 50 years apart from their birth, set against how unlike their countries are
      const country = (c) => {
        const m = {}; let n = 0;
        for (const t of sim.aliveSettlements()) { if (K.ofTown[t.id] !== c.id) continue; n++; for (const [k, v] of Object.entries(K.land[t.id] || {})) m[k] = (m[k] || 0) + v; }
        for (const k in m) m[k] /= n;
        return n ? m : null;
      };
      const kids = live.filter((c) => c.parent != null && sim.year - c.born >= 50);
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        if (kids[i].parent !== kids[j].parent) continue;
        const p = country(kids[i]), q = country(kids[j]);
        if (p && q) sisters.push([Object.keys(p).reduce((a, k) => a + Math.abs(p[k] - q[k]), 0), C.distance(kids[i], kids[j])]);
      }
    }
  }
  const daughters = K.list.filter((c) => c.parent != null);
  console.log(`seed ${seed}: ${K.list.length} cultures, ${C.livingCultures(sim).length} living, ${daughters.length} daughters (${daughters.filter((c) => c.hostile).length} bitter), ${daughters.filter((c) => c.name.endsWith('country')).length} far provinces, ${K.families} families`);
  check(!bad, 'every culture is well formed, and every realm and town has one', bad);
}

console.log(`distances: same-people neighbours ${f(mean(near))}, same people far apart in other biomes ${f(mean(far))}, different peoples ${f(mean(other))}`);
check(mean(far) > mean(near) * 1.5, 'far apart differs at least 1.5 times as much as neighbours', f(mean(far) / mean(near)));
check(mean(other) > mean(far), 'different peoples differ more than one people');
check(mean(born) < 0.02, 'a daughter starts as a copy of its origin', f(mean(born)));
const all100 = [...aged.hostile, ...aged.peaceful];
check(mean(all100) > mean(born) * 3, 'daughters grow apart with the years', `${f(mean(born))} -> ${f(mean(all100))} after 100`);
check(mean(aged.hostile) > mean(aged.peaceful), 'faster after a bitter break', `${f(mean(aged.hostile))} (${aged.hostile.length}) vs ${f(mean(aged.peaceful))} (${aged.peaceful.length})`);
sisters.sort((a, b) => a[0] - b[0]);
const third = Math.floor(sisters.length / 3), alike = mean(sisters.slice(0, third).map((x) => x[1])), unlike = mean(sisters.slice(-third).map((x) => x[1]));
check(unlike > alike * 1.1, 'sisters in like country stay closer than sisters in unlike country', `${f(alike)} vs ${f(unlike)} (${sisters.length} pairs)`);
check(Math.min(...spread) > 0.1, 'no flat world after the run', spread.map(f).join(' '));
check(Math.max(0, ...kept) >= 100, 'a town under another crown keeps its ways for generations', `longest seen ${Math.max(0, ...kept)} years`);

// controlled: run only the culture step, once with a vassal bond and once without
const bond = (vassal) => {
  const w = generateTerrain(3), s = createSim(w, generateFeatures(w));
  const [a, b] = s.aliveRealms().filter((r) => r.race === 'human');
  if (vassal) a.overlord = b.id;
  for (let y = 0; y < 150; y++) { s.year++; C.year(s); }
  return C.distance(C.cultureOf(s, a.id), C.cultureOf(s, b.id));
};
const [tied, free] = [bond(true), bond(false)];
check(tied < free, 'a vassal is pulled toward its overlord', `${f(tied)} bound, ${f(free)} free`);

// the same seed gives the same cultures
const run = () => { const w = generateTerrain(3), s = createSim(w, generateFeatures(w)); for (let y = 0; y < 80; y++) s.tick(); return JSON.stringify([s.culture.list, s.culture.ofTown]); };
check(run() === run(), 'same seed, same cultures');
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
