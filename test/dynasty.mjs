// Stage 24 checks: the demon dynasty and its aftermath.  node test/dynasty.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { CHILDREN, GROWN, AFTER } from '../src/sim/dynasty.js';

const seeds = (process.argv[2] || '42,99,5,1,2,7').split(',').map(Number), years = Number(process.argv[3] || 600);
let fails = 0; const check = (ok, m) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) fails++; };
const run = (seed, n) => { const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w)); for (let y = 0; y < n; y++) sim.tick(); return sim; };
const T = {}, bySin = {}, lens = []; let young = 0, early = 0, over = 0, wars = 0, withKids = 0, unfated = 0;
for (const seed of seeds) {
  const sim = run(seed, years), D = sim.demon;
  for (const [k, v] of Object.entries(D.tally)) T[k] = (T[k] || 0) + v;
  for (const S of [...D.reigns, ...(D.sovereign ? [D.sovereign] : [])]) {
    const F = S.family; if (!F) continue;
    const len = (S.died ?? sim.year) - S.born;
    if (S.died != null) { wars++; lens.push(len); if (F.born) withKids++; }
    (bySin[S.sin] ||= []).push(`${F.born}/${len}y`);
    if (F.born > (CHILDREN[S.sin] || CHILDREN.other)[1]) over++;
    if (F.born && len < AFTER) early++;
    if (S.died != null && sim.year - S.died > 15) for (const i of [...F.children, ...F.spouses.map((p) => p.ch)]) { const c = sim.chars[i]; const k = c.demonborn || c.consort; if (c.alive && !k.fate && !k.hidden) { unfated++; console.log('unfated', seed, i, JSON.stringify(k), c.role, 'fell', S.died, 'now', sim.year, JSON.stringify((D.kin || []).filter((q) => q.ch === i))); } }
  }
  check(sim.chars.every((c) => !(c.demonborn || c.consort) || !c.alive || c.role === 'ruler' || sim.age(c) <= c.deathAge + 1), `the family grows old and dies like anyone (seed ${seed})`);
  // nobody named, courted or married here is under age
  for (const c of sim.chars) { if (c.demonborn && !c.demonborn.hidden && sim.year - c.born < GROWN) young++; if (c.consort && c.consort.year - c.born < GROWN) young++; if (c.demonborn?.since && c.demonborn.since - c.born < GROWN) young++; }
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k]) => /consort|dynasty|prince|disguise|child|unmask|kin:|brood|surfaced|demonRealms|avenged|sovereignsSlain|knife:slain|^assassins|heroesLost/.test(k)))));
console.log('children/war length by sin:', JSON.stringify(bySin));
const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
console.log(`${wars} ended wars, mean ${mean.toFixed(1)} years, ${withKids} with children`);
check(withKids >= wars * 0.8, 'long wars bring children');
check(over === 0 && early === 0, 'no sovereign exceeds its lifetime count');
check(young === 0, 'nobody named, wed or sent in disguise is under age');
check(mean >= 22 && mean <= 40, 'wars keep their length');
check((T.prince || 0) > wars, 'grown children take the field');
check((T.disguise || 0) > 0 && T.disguise < wars * 2, `a child in disguise is rare (${T.disguise || 0})`);
check((T['child-strikes'] || 0) <= (T.disguise || 0) * 0.6, `strikes ${T['child-strikes'] || 0}, turned ${T['child-turns'] || 0}, unmasked ${T.unmasked || 0}`);
check((T['child-turns'] || 0) > 0, 'some turn against the parent');
const fates = Object.keys(T).filter((k) => k.startsWith('kin:'));
check(fates.length >= 6, `many fates after the fall (${fates.join(' ')})`);
check((T.demonRealms || 0) > 0 && T.demonRealms <= wars, `children found realms now and then (${T.demonRealms || 0})`);
check((T['kin:grief'] || 0) <= wars * 0.2, 'death from guilt is rare');
check(unfated === 0, 'everyone grown meets a fate');
const a = run(seeds[0], 260), b = run(seeds[0], 260);
check(a.events.length === b.events.length && a.events.every((e, i) => e.title === b.events[i].title), 'same seed, same history');
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
