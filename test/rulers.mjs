// Stage 4 checks: different rulers make measurably different choices, and court life holds together.
// node test/rulers.mjs
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { Sim } from '../src/sim/engine.js';
import { fullName } from '../src/sim/realms.js';
import { DECISIONS } from '../src/sim/rulers.js';
import { TRAITS, CREEDS, MOODS, EPITHETS } from '../src/sim/traits.js';
import { GOVS } from '../src/sim/defs.js';

let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 30) console.log('FAIL', what); } };
const fresh = (seed, force) => {
  const w = generateTerrain(seed), sim = new Sim(w, generateFeatures(w));
  if (force) sim.forceTraits = force;
  return sim.init();
};

// ---- 1. the same worlds under rulers of one kind each ------------------------------
const KINDS = {
  plain: { traits: [], creed: 'order' },
  fierce: { traits: ['brave', 'bloodthirsty'], creed: 'might' },
  meek: { traits: ['timid', 'merciful'], creed: 'concord' },
  builder: { traits: ['diligent', 'wise'], creed: 'glory' },
  grasping: { traits: ['greedy', 'tyrant'], creed: 'wealth' },
  saviour: { traits: ['idealist'], creed: 'destiny' },
  racist: { traits: ['bigot'], creed: 'blood' },
};
const results = {};
for (const [name, kind] of Object.entries(KINDS)) {
  const r = (results[name] = { years: 0, wars: 0, holy: 0, saving: 0, scorn: 0, yielded: 0, demanded: 0, gifts: 0, forts: 0, wonders: 0, trade: 0, towns: 0, corruption: 0, decisions: {} });
  for (const seed of [1, 2, 5, 11, 23, 31]) { // six worlds: with three, close comparisons turn on chance
    const sim = fresh(seed, kind);
    for (let y = 0; y < 120; y++) {
      sim.tick();
      for (const q of sim.aliveRealms()) if (q.race !== 'undead') { r.years++; r.corruption += q.corruption; }
    }
    for (const e of sim.events) {
      if (e.cat === 'war') { r.wars++; if (/deliver the people|will save/.test(e.text)) r.saving++; if (/scorn for/.test(e.text)) r.scorn++; }
      if (e.sub === 'tribute') { r.demanded++; if (e.fields.some((f) => f[1] === 'Accepted')) r.yielded++; }
      if (e.sub === 'gift') r.gifts++;
      if (e.sub === 'fort') r.forts++;
      if (e.sub === 'construction') r.wonders++;
      if (e.sub === 'trade') r.trade++;
      if (e.sub === 'founded') r.towns++;
      if (e.cat === 'court' && e.sub === 'decision') { const k = e.title.replace(/.* /, ''); r.decisions[k] = (r.decisions[k] || 0) + 1; }
      check(!['trait', 'breakdown'].includes(e.sub) || e.title.includes('comes of age'), `fixed characters never change: ${e.title}`);
    }
    r.decided = (r.decided || 0) + sim.events.filter((e) => e.sub === 'decision').length;
  }
}
const per = (k, key) => (results[k][key] / results[k].years) * 1000;
console.log('per 1,000 realm-years');
console.table(Object.fromEntries(Object.keys(KINDS).map((k) => [k, Object.fromEntries(['wars', 'saving', 'scorn', 'demanded', 'gifts', 'forts', 'wonders', 'trade', 'towns', 'decided'].map((m) => [m, +per(k, m).toFixed(2)]))])));
const mean = (k) => results[k].corruption / results[k].years;
check(per('fierce', 'wars') > per('plain', 'wars') * 1.25, 'fierce rulers declare more wars than plain ones');
check(per('meek', 'wars') < per('plain', 'wars') * 0.6, 'meek rulers declare far fewer wars');
check(per('fierce', 'wars') > per('meek', 'wars') * 3, 'fierce against meek');
check(per('saviour', 'saving') > 1 && per('plain', 'saving') === 0, 'only would-be saviours go to war to save');
check(per('racist', 'scorn') > 0.3 && per('plain', 'scorn') === 0, 'only racists make war out of scorn');
check(per('meek', 'forts') > per('fierce', 'forts') * 1.3, 'the meek fortify');
check(per('builder', 'wonders') > per('meek', 'wonders') * 1.15, 'builders start more great works');
check(per('meek', 'gifts') > per('grasping', 'gifts') * 2, 'the grasping give little');
check(per('grasping', 'demanded') > per('meek', 'demanded') * 2, 'the grasping demand tribute');
check(mean('grasping') > mean('builder') + 8, `greed corrupts (${mean('grasping').toFixed(1)} against ${mean('builder').toFixed(1)})`);

// ---- 2. natural histories --------------------------------------------------------
const seen = { traits: new Set(), creeds: new Set(), moods: new Set(), subs: new Set(), names: new Set() };
for (const seed of [1, 4242]) {
  const sim = fresh(seed);
  let forcedNow = 0;
  for (let y = 0; y < 400; y++) {
    const before = new Map(sim.aliveRealms().map((r) => [r.id, [r.ruler, r.gov]]));
    sim.tick();
    for (const e of sim.events.slice(sim.yearStart)) {
      seen.subs.add(e.sub);
      if (e.sub !== 'abdication' && e.sub !== 'council') continue;
      forcedNow++;
      const [old, gov] = before.get(e.realms[0]) || [];
      const manner = e.fields.find((f) => f[0] === 'Manner')?.[1];
      if (gov) check(GOVS[gov].hereditary || gov === 'Theocracy' || sim.realms[e.realms[0]].gov === 'Theocracy' || GOVS[sim.realms[e.realms[0]].gov].hereditary, `forced abdication under ${gov}`);
      if (manner === 'Deposed by force' || manner === 'Abdication under pressure') {
        check(sim.realms[e.realms[0]].ruler !== old, `${e.title}: a successor sits on the throne`);
        check(e.fields.some((f) => f[0] === 'Complaint' && f[1]), `${e.title}: the complaint is recorded`);
      }
    }
    for (const r of sim.aliveRealms()) {
      const c = sim.ruler(r);
      if (!c?.traits) continue;
      c.traits.forEach((k) => seen.traits.add(k)); seen.creeds.add(c.creed); seen.moods.add(c.mood);
      check(c.traits.length <= 5 && new Set(c.traits).size === c.traits.length, `${fullName(c)} traits ${c.traits}`);
      check(!c.traits.some((a) => c.traits.some((b) => TRAITS[a].against.includes(b))), `${fullName(c)} holds opposites: ${c.traits}`);
      for (const a of ['martial', 'wisdom', 'charisma', 'greed', 'cruelty', 'piety', 'ambition']) check(c[a] >= 0 && c[a] <= 1, `${a} out of range`);
      check(c.stress >= 0 && Number.isFinite(c.temper.war), `${fullName(c)} temper`);
    }
  }
  const heads = [...new Set(sim.realms.flatMap((r) => r.rulers))].map((i) => sim.chars[i]);
  const named = heads.filter((c) => c.epithet);
  named.forEach((c) => { seen.names.add(c.epithet.rank); check(fullName(c).endsWith(c.epithet.text), 'nickname is written'); });
  const share = named.length / heads.length;
  const count = (sub) => sim.events.filter((e) => e.sub === sub).length;
  const court = sim.events.filter((e) => e.cat === 'court').length;
  console.log(`seed ${seed}: ${heads.length} rulers, ${named.length} nicknamed (${Math.round(share * 100)}%), ${count('abdication')} abdications and ${count('council')} councils, ${court} court records of ${sim.events.length}`);
  console.log(`  e.g. ${named.sort((a, b) => b.epithet.rank - a.epithet.rank).slice(0, 5).map(fullName).join(' · ')}`);
  check(share > 0.05 && share < 0.3, 'a modest share of rulers earn nicknames');
  check(forcedNow >= 10 && forcedNow < heads.length * 0.12, `forced abdications are uncommon but happen (${forcedNow})`);
  check(count('trait') > 100 && count('decision') > 100 && count('epithet') > 20, 'court life is recorded');
  check(court < sim.events.length * 0.25, 'the court does not drown out history');
  // the same seed tells the same story
  const again = fresh(seed);
  for (let y = 0; y < 400; y++) again.tick();
  check(again.events.length === sim.events.length && again.events.every((e, i) => e.title === sim.events[i].title), `seed ${seed} repeats itself`);
}
// one trait comes only from a bewitching beast, which not every world has: look for it where one hunts
if (!seen.traits.has('enthralled')) {
  const sim = fresh(7);
  for (let y = 0; y < 400 && !seen.traits.has('enthralled'); y++) { sim.tick(); if (sim.aliveRealms().some((r) => sim.ruler(r)?.traits?.includes('enthralled'))) seen.traits.add('enthralled'); }
}
check(seen.traits.size === Object.keys(TRAITS).length, `every trait appears (missing ${Object.keys(TRAITS).filter((k) => !seen.traits.has(k))})`);
check(seen.creeds.size === Object.keys(CREEDS).length, 'every belief appears');
check(seen.moods.size === Object.keys(MOODS).length, `every mood appears (missing ${Object.keys(MOODS).filter((k) => !seen.moods.has(k))})`);
for (const s of ['trait', 'breakdown', 'decision', 'epithet', 'abdication', 'council']) check(seen.subs.has(s), `${s} records appear`);
console.log(`${Object.keys(TRAITS).length} traits, ${DECISIONS.length} kinds of decision, ${EPITHETS.reduce((n, e) => n + e.names.length, 0)} nicknames`);
console.log(fails ? `${fails} FAILURES` : 'rulers: all checks passed');
process.exit(fails ? 1 : 0);
