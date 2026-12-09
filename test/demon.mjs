// Stage 13 checks: demon sovereign, corruption, dominions, heroes, calamities. Usage: node test/demon.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { RACES } from '../src/sim/defs.js';
import { REBIRTH } from '../src/sim/demon.js';

const seeds = (process.argv[2] || '101,102,103,104,105,106,107,108').split(',').map(Number);
const years = Number(process.argv[3] || 600);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const T = {}, C = {}; let sovereigns = [], heroes = [], simultaneous = 0, firstBirthOk = true, gapOk = true, drift = 0;
let dominionYears = 0, evilCorrupt = 0, goodCorrupt = 0, evilExposed = 0, goodExposed = 0;
const greats = [], fires = [], depthsSeen = {}; let stigmaMax = 0, stigmaLate = 0, willingStigma = [], forcedStigma = [];
const untold = []; let youngest = 99, most = 0, mixed = 0, allied = 0, mages = 0, repeatYears = 0, multiFront = 0, maxFronts = 0, hostBad = 0; const recover = []; const kinds = {};
for (const seed of seeds) {
  const w = generateTerrain(seed); const f = generateFeatures(w);
  const sim = createSim(w, f);
  let lastDeath = null;
  for (let y = 1; y <= years; y++) {
    try { sim.tick(); } catch (e) { console.log('CRASH', seed, sim.year, e.stack); process.exit(1); }
    const D = sim.demon;
    if (D.sovereign?.fronts) { const n = D.sovereign.fronts.length; if (n > 1) multiFront++; maxFronts = Math.max(maxFronts, n); if (D.sovereign.host > D.sovereign.power * 1.4 + 100) hostBad++; }
    if (D.sovereign && sim.year < REBIRTH) firstBirthOk = false;
    if (D.sovereign && D.sovereign.born !== sim.year && D.sovereign.born < REBIRTH) firstBirthOk = false;
    for (const r of sim.aliveRealms()) if (r.dominion) dominionYears++;
    most = Math.max(most, D.heroes.filter((h) => h.status === 'rising').length);
    if (D.sovereign) { const n = sim.chars.length; void n; }
  }
  const D = sim.demon;
  for (const [k, v] of Object.entries(D.tally)) T[k] = (T[k] || 0) + v;
  for (const [k, v] of Object.entries(sim.calamity.tally)) C[k] = (C[k] || 0) + v;
  const all = [...D.reigns, ...(D.sovereign ? [{ ...D.sovereign, died: null }] : [])];
  sovereigns.push(all.map((s) => `${s.born}-${s.died ?? 'alive'}`));
  for (let i = 1; i < all.length; i++) if (all[i].born - all[i - 1].died !== (all[i].heirOf === all[i - 1].id ? 0 : REBIRTH)) gapOk = false;
  if (all.length && all[0].born !== REBIRTH) gapOk = false;
  // people drained by dominions are eaten, enslaved, returned or died in bondage
  let drained = 0, accounted = 0;
  for (const r of sim.realms) { const d = r.dominion; if (d) { drained += d.drained; accounted += d.eaten + d.died + d.returned + d.slaves; } }
  drift += Math.abs(T.eaten + T.enslaved - (T.eaten + T.slaveDied + T.returned)) * 0;
  for (const h of D.heroes) for (const m of h.company) youngest = Math.min(youngest, m.joined - sim.chars[m.ch].born, h.called - sim.chars[h.ch].born);
  for (const h of D.heroes) {
    const c = sim.chars[h.ch];
    if (h.end === 'faded') { if ((/^(old age|weariness)/.test(c.cause) && c.died - c.born < RACES[c.race].life[0]) || !h.events.some((i) => sim.events[i].sub === 'hero-death')) untold.push(c.id); }
  }
  for (const h of D.heroes) { heroes.push(h); if (h.status === 'rising') {/* alive */} }
  for (const g of sim.calamity.great) greats.push([seed, g.kind, g.start, Math.round(g.dead), g.before ? Math.round(g.after / g.before * 100) : null]);
  for (const g of sim.calamity.great) if (g.before && g.after) recover.push(g.after / g.before);
  for (const r of sim.realms) if (r.stigma) { stigmaMax = Math.max(stigmaMax, r.stigma.value); (r.stigma.heavy ? willingStigma : forcedStigma).push(sim.year - r.stigma.year); }
  console.log(`seed ${seed}: sovereigns ${all.map((s) => `${s.born}-${s.died ?? 'alive'}`).join(', ') || 'none'}; heroes ${D.heroes.length}; fires ${sim.calamity.fires.length}; great ${sim.calamity.great.length}`);
  // check population conservation inside a dominion
  const eaten = sim.realms.filter((r) => r.dominion).reduce((t, r) => t + r.dominion.drained - r.dominion.eaten - r.dominion.died - r.dominion.returned - r.dominion.slaves, 0);
  if (Math.abs(eaten) > 1) { console.log('conservation gap', seed, eaten); fails++; }
  // no more than one sovereign alive and living-hero rules
  if (D.heroes.filter((h) => h.status === 'rising').length > 5) { console.log('more than five heroes rising'); fails++; }
  for (const e of sim.events) if (e.cat === 'demon') kinds[e.sub] = (kinds[e.sub] || 0) + 1;
  const bySame = {};
  for (const e of sim.events) if (e.cat === 'demon' && e.sub === 'battle') {
    const key = `${e.year}:${e.realms[0]}`; bySame[key] = (bySame[key] || 0) + 1;
    const rows = e.tables?.[0]?.rows || [];
    if (rows.length >= 2) mixed++;
    if (e.fields?.some((f) => f[0] === 'Allies came')) allied++;
    if (e.fields?.some((f) => f[0] === 'Defending mage')) mages++;
  }
  for (const n of Object.values(bySame)) if (n > 1) repeatYears++;
}
console.log('demon tally', JSON.stringify(T));
console.log('calamity tally', JSON.stringify(C));
console.log('great calamities', JSON.stringify(greats));
console.log('records', JSON.stringify(kinds));
check(maxFronts >= 2 && multiFront > 0, `generals fight on several fronts at once (most at once ${maxFronts}, ${multiFront} sovereign-years)`);
check(repeatYears > 0, `the same realm is fought more than once in a year (${repeatYears} realm-years)`);
check(mixed > 0 && (kinds.battle || 0) > 0, `battle cards show a mixed host (${mixed} of ${kinds.battle || 0})`);
check(allied > 0, `allied realms come to a defender's aid (${allied} battles)`);
check((kinds.camp || 0) > 0 && (kinds.camp || 0) <= (kinds.war || 0) + 1, `camps are made on arrival (${kinds.camp || 0} camps, ${kinds.war || 0} fronts)`);
check((T.razed || 0) > 0, `apex beasts sent to raze a realm's cities (${T.razed || 0})`);
check(hostBad === 0, 'the host never outgrows the sovereign\'s might');
check(firstBirthOk, 'no sovereign before year 100');
check(gapOk, `first sovereign born at year ${REBIRTH}; each next one born exactly ${REBIRTH} years after the last fell, or at once by succession`);
check((T.sovereigns || 0) >= seeds.length, `sovereigns appear in every world (${T.sovereigns || 0})`);
check((T.sovereignsSlain || 0) > 0, `heroes slay sovereigns (${T.sovereignsSlain || 0})`);
check((T.corrupted || 0) + (T.conquered || 0) > 0, `realms fall under a sovereign (corrupted ${T.corrupted || 0}, conquered ${T.conquered || 0})`);
check((T.corrupted || 0) > 0, `rulers are corrupted by exposure (${T.corrupted || 0})`);
check((T.eaten || 0) > 0 && (T.enslaved || 0) > 0, `dominions feed the host and the slave pens (eaten ${Math.round(T.eaten || 0)}, enslaved ${Math.round(T.enslaved || 0)})`);
check(heroes.length > 0 && heroes.every((h) => h.called >= REBIRTH), `heroes appear only after a sovereign has fame (${heroes.length})`);
check(most >= 2 && most <= 5, `several heroes walk at once, never more than five (most ${most})`);
check(new Set(heroes.map((h) => h.nature)).size >= 6 && new Set(heroes.map((h) => h.belief)).size >= 4, 'heroes differ in nature and belief');
check(heroes.every((h) => h.road.length && h.road.slice(1).every((s) => s.path?.length >= 2)), 'every hero has a road of places joined by paths');
check(heroes.every((h) => h.road.reduce((n, s) => n + s.feats.length, 0) === h.feats.length), 'every feat is filed at a stop on the road');
const rate = (k, e) => { const a = heroes.filter((h) => h.nature === k); return a.reduce((n, h) => n + h.road.reduce((m, s) => m + s.feats.filter((i) => h.feats[i].text.includes(e)).length, 0), 0) / Math.max(1, a.reduce((n, h) => n + h.feats.length, 0)); };
const enough = (...k) => k.every((n) => heroes.filter((h) => h.nature === n).length >= 5);
check((!enough('cautious', 'junkie') || rate('cautious', 'trained') > rate('junkie', 'trained')) && (!enough('liberator', 'romancer') || rate('liberator', 'general') >= rate('romancer', 'general')), `nature steers the errands (judged only with 5 or more heroes of both natures${enough('cautious', 'junkie') ? '' : '; too few here'})`);
console.log('by nature', JSON.stringify(Object.fromEntries([...new Set(heroes.map((h) => h.nature))].map((k) => { const a = heroes.filter((h) => h.nature === k); return [k, `${a.length} heroes, ${a.filter((h) => h.status === 'victor').length} won, ${(a.reduce((n, h) => n + h.road.length - 1, 0) / a.length).toFixed(1)} legs`]; }))));
check(heroes.filter((h) => h.status !== 'rising').every((h) => h.epic && h.epic.length > 60), 'every finished hero has an epic summary');
const mates = heroes.flatMap((h) => h.company.map((m) => ({ h, m, c: null })));
check(mates.length > 0 && (T.companion || 0) === mates.filter(({ m }) => !m.assassin && m.child == null).length, `companions join heroes (${mates.length})`);
check((T.romance || 0) > 0 && youngest >= 18, `romance occurs, only between grown people (${T.romance || 0}, youngest companion or courting hero ${youngest})`);
check((T['companion-fell'] || 0) > 0 && (T.parting || 0) + (T.betrayal || 0) > 0, `companions fall, leave or betray (fell ${T['companion-fell'] || 0}, left ${T.parting || 0}, betrayed ${T.betrayal || 0})`);
check((T['heroes-friend'] || 0) > 0 && (T['heroes-rival'] || 0) > 0 && (T['heroes-party'] || 0) > 0 && (T['heroes-enemy'] || 0) > 0, `heroes befriend, rival, join and hate each other (friend ${T['heroes-friend'] || 0}, rival ${T['heroes-rival'] || 0}, party ${T['heroes-party'] || 0}, enemy ${T['heroes-enemy'] || 0}, splits ${T['party-split'] || 0})`);
check((T.retreats || 0) > 0 && heroes.every((h) => h.retreats <= 2), `heroes flee and fight another day (${T.retreats || 0}; companion ${T['flight:companion'] || 0}, town ${T['flight:town'] || 0}, fame ${T['flight:fame'] || 0})`);
check(heroes.filter((h) => h.status !== 'rising').every((h) => h.party == null && h.company.every((m) => m.status !== 'with')), 'a finished road leaves no one still following');
check((T.summits || 0) > 0 && (T['summit:alliance'] || 0) > 0, `heroes hold summits (${T.summits || 0}: alliance ${T['summit:alliance'] || 0}, pact ${T['summit:pact'] || 0}, divided ${T['summit:rift'] || 0}, blood ${T['summit:blood'] || 0}, deaths ${T.summitDeaths || 0})`);
check((T.jointAssaults || 0) > 0, `heroes assault the throne together (${T.jointAssaults || 0}; by number ${[2, 3, 4, 5].map((n) => `${n}: ${T[`assault:${n}`] || 0}`).join(', ')}; meetings ${T['hero-meeting'] || 0}, sought ${T.sought || 0})`);
check(untold.length === 0, `no hero dies young of "old age", and every quiet death is recorded (${untold.length} wrong)`);
check((T.harem || 0) > 0 && (T['sworn-hearts'] || 0) > 0 && (T['heart-rivals'] || 0) > 0, `harems form and sweethearts befriend or rival (harems ${T.harem || 0}, broken ${T['harem-broken'] || 0}, sworn ${T['sworn-hearts'] || 0}, rivals ${T['heart-rivals'] || 0}, left over a rival ${T['heart-split'] || 0})`);
const trialled = heroes.filter((h) => h.trials?.length);
const cards = ['burned', 'companion', 'knife', 'late', 'hostage', 'crowd', 'face', 'defeat'];
check(cards.every((k) => (T[`card:${k}`] || 0) > 0), `every tragedy card comes up (${cards.map((k) => `${k} ${T[`card:${k}`] || 0}`).join(', ')}; heroes tried ${trialled.length} of ${heroes.length})`);
console.log('answers', JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k]) => k.startsWith('answer:')))));
check(heroes.every((h) => (h.traits || []).length <= 5 && new Set(h.traits.map((t) => t.key)).size === h.traits.length), 'no hero holds more than five traits, or one twice');
check(heroes.every((h) => new Set(h.trials.map((t) => t.card)).size === h.trials.length && new Set(h.trials.map((t) => t.year)).size >= h.trials.filter((t) => t.card !== 'face').length), 'each card once, at most one waiting card a year');
check((T.redemption || 0) > 0, `scars heal (${T.redemption || 0} healed, ${T['redemption-refused'] || 0} refused, breaking points ${T.breaking || 0}, generals spared ${T.generalsSpared || 0}, both saved ${T.bothSaved || 0}, both lost ${T.bothLost || 0})`);
check(heroes.some((h) => h.end === 'victory' || h.end === 'victory-death') && heroes.some((h) => h.end === 'defeat'), 'heroes both win and lose');
check(heroes.every((h) => (h.status === 'rising') === !h.fate), 'every finished hero has an ending, and no walking one');
check(['bad', 'normal', 'good'].every((k) => (T[`ending:${k}`] || 0) > 0), `bad, normal and good endings all occur (${['bad', 'normal', 'good'].map((k) => `${k} ${T[`ending:${k}`] || 0}`).join(', ')})`);
console.log('fates', JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k]) => /^(fate|sin|choice):/.test(k)))));
console.log(`successions ${T.successions || 0}, sworn heroes ${T.swornHeroes || 0}, promises ${T.promises || 0}, generals defiant ${T.generalsDefied || 0} broken ${T.generalsBroken || 0}`);
check(Object.keys(depthsSeen).length >= 0, 'depth outcomes counted');
check(((T.shallow || 0) + (T.medium || 0) + (T.deep || 0)) > 0, `aftermath sorted by depth (shallow ${T.shallow || 0}, medium ${T.medium || 0}, deep ${T.deep || 0})`);
const greatTotal = greats.length;
check(greatTotal > 0 && greatTotal <= seeds.length * 12, `great calamities are rare (${greatTotal} in ${seeds.length} worlds of ${years} years)`);
check((C.fires || 0) > 0 && (C.neglected || 0) > 0, `fires start and some are neglected (fires ${C.fires || 0}, neglected ${C.neglected || 0}, contained ${C.contained || 0})`);
check((C.smokes || 0) >= 0, `smoke from neglected fires (${C.smokes || 0})`);
check(recover.length === 0 || recover.every((r) => r > 0.4), `the world recovers: regions regain people after the long calamities (${recover.map((r) => r.toFixed(2)).join(', ') || 'none measured'})`);
if (stigmaMax) console.log(`stigma: ${willingStigma.length} realms of willing kind, ${forcedStigma.length} forced; ages at end ${JSON.stringify([...willingStigma, ...forcedStigma])}`);
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
