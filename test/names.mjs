// Counts the name pools against the first release of them, and checks regnal numbering.
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { POOLS, ADJ, roman, joinPlace } from '../src/core/names.js';
import { GOVS, DOMAINS, TITLE_VARIANTS, APEX, RACES } from '../src/sim/defs.js';
import { GOD_SYLLABLES, faithNames } from '../src/sim/religion.js';
import { REALM_NAMES, shortName } from '../src/sim/realmnames.js';
import { fullName, titleFor } from '../src/sim/realms.js';

let failures = 0;
const check = (ok, msg) => { if (!ok) { failures++; console.log('FAIL', msg); } };
const distinct = (a) => new Set(a).size;

// what version 1.2 had: men, women, house names, place names for each people
const BEFORE = { human: [30, 26, 18, 2592], elf: [14, 14, 8, 1686], dwarf: [14, 13, 8, 840], orc: [13, 11, 12, 828], fae: [9, 9, 6, 1008], beastman: [10, 9, 7, 759], birdman: [9, 8, 6, 595], lizardfolk: [8, 7, 6, 650], gnome: [10, 10, 6, 792], merfolk: [8, 8, 5, 725], undead: [8, 7, 6, 540] };
check(Object.keys(RACES).every((r) => BEFORE[r] && POOLS[r]), 'every race has a name pool');
for (const [race, [m, f, h, p]] of Object.entries(BEFORE)) {
  const q = POOLS[race];
  const places = new Set();
  for (const a of q.a) for (const mid of q.m) for (const b of q.b) places.add(joinPlace(a, mid, b));
  const more = { men: distinct(q.male) - m, women: distinct(q.female) - f, houses: distinct(q.house) - h, places: places.size - p };
  console.log(race.padEnd(11), JSON.stringify(more));
  for (const [k, v] of Object.entries(more)) check(v >= 100, `${race} gained only ${v} ${k}`);
  check(!q.female.some((n) => q.male.includes(n)), `${race}: a name is shared by both sexes`);
}

const world = generateTerrain(1), feat = generateFeatures(world);
const gods = createSim(world, feat).gods;
const [A, B] = GOD_SYLLABLES;
const godNames = distinct(A.flatMap((a) => B.map((b) => a + b))) - 18 * 15;
const godTitles = distinct(Object.values(DOMAINS).flatMap((d) => d.titles)) - 14 * 3;
const faiths = distinct(gods.flatMap((g) => faithNames(g))) - gods.length * 5 * 3;
const baseTitles = new Set(Object.values(GOVS).flatMap((g) => g.titles));
const titles = [...new Set(Object.values(TITLE_VARIANTS).flat(2))].filter((t) => !baseTitles.has(t)).length;
const shapes = distinct(Object.values(REALM_NAMES).flat());
const kingdoms = shapes * Math.min(...Object.values(POOLS).map((q) => q.a.length * q.m.length * q.b.length));
const counts = { 'god names': godNames, 'god titles': godTitles, faiths, 'ruler titles': titles, 'realm names': kingdoms, 'descriptive words for places': ADJ.length - 30 };
console.log(counts, 'realm name shapes', shapes);
for (const [k, v] of Object.entries(counts)) check(v >= 100, `only ${v} new ${k}`);
check(Object.keys(GOVS).every((g) => REALM_NAMES[g] && TITLE_VARIANTS[g]), 'every government has titles and name shapes');
check(distinct(ADJ) === ADJ.length, 'repeated descriptive word');
for (const [k, d] of Object.entries(APEX)) check(distinct(d.titles) === d.titles.length, `${k} titles repeat`);
for (const list of Object.values(REALM_NAMES)) for (const s of list) check(shortName({ name: s.replace('%', 'Vellmar') }) === 'Vellmar', `short name of ${s}: ${shortName({ name: s.replace('%', 'Vellmar') })}`);

// regnal numbers over several histories
for (const seed of (process.argv[2] || '1,7,42').split(',').map(Number)) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < Number(process.argv[3] || 400); y++) sim.tick();
  let numberedRulers = 0, highest = null, styled = new Set(), repeats = 0;
  for (const realm of sim.realms) {
    const counted = new Map(), seen = new Set(), written = new Set();
    for (const id of realm.rulers) {
      const c = sim.chars[id];
      styled.add(titleFor(realm, c));
      if (!c.reign || c.reign.realm !== realm.id || seen.has(id)) continue;
      seen.add(id);
      const n = (counted.get(c.name) || 0) + 1;
      counted.set(c.name, n);
      check(c.reign.n === n, `seed ${seed} ${realm.name}: ${fullName(c)} should be number ${n}, is ${c.reign.n}`);
      check(!written.has(`${c.name}#${c.reign.n}`), `seed ${seed} ${realm.name}: two ${c.name} ${c.reign.n}`);
      written.add(`${c.name}#${c.reign.n}`);
    }
    for (const id of seen) {
      const c = sim.chars[id], many = counted.get(c.name) > 1;
      check(!!c.reign.shown === many, `seed ${seed} ${realm.name}: numeral of ${fullName(c)} shown wrongly`);
      check(many === fullName(c).startsWith(`${c.name} ${roman(c.reign.n)} `), `seed ${seed}: written name ${fullName(c)}`);
      if (many) { numberedRulers++; if (c.reign.n > 1) repeats++; if (!highest || c.reign.n > highest.reign.n) highest = c; }
    }
  }
  const told = sim.events.filter((e) => highest && e.text.includes(fullName(highest))).length;
  const unique = (list) => `${distinct(list)}/${list.length}`;
  console.log(`seed ${seed}: ${numberedRulers} numbered rulers, highest ${highest ? `${fullName(highest)} (named in ${told} records)` : 'none'}, ${styled.size} titles in use, realms ${unique(sim.realms.map((r) => r.name))}, places ${unique(sim.settlements.map((s) => s.name))}, faiths ${unique(sim.religions.map((r) => r.name))}`);
  check(repeats >= 10, `seed ${seed}: only ${repeats} later rulers of a name`);
  check(told > 0, `seed ${seed}: the highest numeral never appears in a record`);
  check(styled.size > 22, `seed ${seed}: few titles in use (${styled.size})`);
  check(distinct(sim.religions.map((r) => r.name)) === sim.religions.length, `seed ${seed}: two faiths share a name`);
}
console.log(failures ? `${failures} FAILURES` : 'names: all checks passed');
process.exit(failures ? 1 : 0);
