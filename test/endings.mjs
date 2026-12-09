// Stage 21 checks: endings and succession by corruption. The pull on a victor is raised so that successions are common
// enough to test. Usage: node test/endings.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import { REBIRTH } from '../src/sim/demon.js';
import { TUNE } from '../src/sim/succession.js';
import { heroCard, sovereignCard } from '../src/ui/demon.js';

const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };

TUNE.lure = 6;
const seeds = (process.argv[2] || '101,102,103,104,105,106,107,108').split(',').map(Number);
const years = Number(process.argv[3] || 600);
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const T = {};
let gaps = true, passed = true, ended = true, one = true, cards = true, crowned = true;
const history = (sim) => JSON.stringify(sim.events.map((e) => e.title + e.text));
const run = (seed) => {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) {
    sim.tick();
    const S = sim.demon.sovereign;
    if (S?.born === sim.year && S.heirOf != null) {
      if (sim.demon.heroes.some((h) => h.status === 'rising' && h.sovereign !== S.id)) passed = false;
      if (sim.chars[S.ch].demon) passed = false;
    }
  }
  return sim;
};
for (const seed of seeds) {
  const sim = run(seed), D = sim.demon;
  for (const [k, v] of Object.entries(D.tally)) T[k] = (T[k] || 0) + v;
  const all = [...D.reigns, ...(D.sovereign ? [D.sovereign] : [])];
  for (let i = 1; i < all.length; i++) if (all[i].born - all[i - 1].died !== (all[i].heirOf === all[i - 1].id ? 0 : REBIRTH)) gaps = false;
  if (D.heroes.some((h) => (h.status === 'rising') === !!h.fate)) ended = false;
  if (D.heroes.filter((h) => h.status === 'sovereign').some((h) => !all.some((s) => s.id === h.became && s.formerHero === h.id))) one = false;
  for (const h of D.heroes) { const t = heroCard(sim, h.id); if (!t || t.includes('undefined')) cards = false; if (h.crowned != null && !sim.realms[h.crowned].rulers.includes(h.ch)) crowned = false; }
  for (const s of all) { const t = sovereignCard(sim, s.id); if (!t || t.includes('undefined')) cards = false; }
  console.log(`seed ${seed}: ${all.map((s) => `${s.born}-${s.died ?? 'alive'}${s.heirOf != null ? ' (heir)' : ''}`).join(', ')}`);
  if (seed === seeds[0]) check(history(sim) === history(run(seed)), 'the same seed gives the same history');
}
const n = (k) => T[k] || 0;
console.log(JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k]) => /^(fate|ending|sin|choice|general|dominion|court):|success|sworn|promise|handover|proof|rumour|scandal|Redeemed|appeal/.test(k)))));
check(n('successions') > 0, `heroes take the throne they emptied (${n('successions')})`);
check(gaps, 'an heir rises at once; any other sovereign waits the full quiet century');
check(passed && one, 'living heroes turn to the new sovereign, which is tied to the hero it was');
check(n('choice:follow') > 0 && n('choice:flee') > 0 && n('choice:oppose') > 0, `companions follow, flee or swear (${n('choice:follow')}, ${n('choice:flee')}, ${n('choice:oppose')})`);
check(n('choice:redeem') > 0, `some swear to bring the hero back (${n('choice:redeem')}; sovereigns redeemed ${n('sovereignsRedeemed')})`);
check(n('rumour') > 0 && n('proof') > 0 && ['strike', 'tribute', 'deny', 'submit', 'shun'].every((k) => n(`court:${k}`) > 0), `news travels and courts answer in every way (rumours ${n('rumour')}, proofs ${n('proof')})`);
check(['serve', 'challenge', 'rebel', 'wake', 'flee'].filter((k) => n(`general:${k}`)).length >= 4, 'generals meet the newcomer in different ways');
check(n('swornHeroes') > 0, `those who swore are marked as heroes (${n('swornHeroes')})`);
check(ended, 'every finished hero has an ending');
check(crowned, 'a hero who claims a promised crown has ruled that realm');
check(cards, 'hero and sovereign cards draw');
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
