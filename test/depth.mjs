// Stage 35: depth review against the plan's targets. node test/depth.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
const seeds = (process.argv[2] || '1,2,7,42,99').split(',').map(Number), years = Number(process.argv[3] || 500);
const R = { events: 0, named: 0, ev3: 0, named3: 0, people: 0, deeds3: 0, relicOwn3: 0, relics: 0, tieLed: 0, feudWars: 0, tieRevolt: 0, tieSchism: 0, cults: 0, cultsPerson: 0, props: 0, propsPerson: 0, heresies: 0, schisms: 0, schismPerson: 0, wars: 0 };
const per = [];
for (const seed of seeds) {
  const w = generateTerrain(seed), sim = createSim(w, generateFeatures(w));
  for (let y = 0; y < years; y++) sim.tick();
  const P = sim.folk.people, E = sim.events, named = new Set();
  for (const p of P) { if (!p) continue; for (const id of p.history || []) named.add(id); }
  const ev = E.filter((e) => e);
  const ev3 = ev.filter((e) => (e.importance || 0) >= 3);
  R.events += ev.length; R.named += ev.filter((e) => named.has(e.id)).length; R.ev3 += ev3.length; R.named3 += ev3.filter((e) => named.has(e.id)).length;
  const d3 = P.filter((p) => p && (p.deeds || []).length >= 3).length; R.people += P.filter(Boolean).length; R.deeds3 += d3;
  const rel = sim.holy?.relics || []; R.relics += rel.length; const r3 = rel.filter((r) => (r.owners || 0) >= 3).length; R.relicOwn3 += r3;
  // feuds that led to a war, revolt or schism: events with a tie event among their causes
  const tie = new Set(ev.filter((e) => e.sub === 'tie').map((e) => e.id));
  const viaTie = (e, depth = 0) => (e.causes || []).some((c) => tie.has(c) || (depth < 2 && E[c] && viaTie(E[c], depth + 1)));
  const wars = ev.filter((e) => e.cat === 'war' && /declare|war on|marches|goes to war/i.test(e.title) || e.sub === 'war');
  const led = ev.filter((e) => (/^war/.test(e.cat || '') || e.sub === 'war-declared' || /war/.test(e.sub || '')) && /declare/i.test(e.title + ' ') && viaTie(e));
  const feudW = (sim.wars || []).filter((x) => /feud|cultwar|saint/.test(JSON.stringify(x.cause || ''))).length;
  const revolts = ev.filter((e) => ['uprising', 'revolt', 'independence'].includes(e.sub) && viaTie(e)).length;
  const schisms = ev.filter((e) => /schism/.test((e.sub || '') + (e.title || '')) && viaTie(e)).length;
  R.tieLed += led.length; R.feudWars += feudW; R.tieRevolt += revolts; R.tieSchism += schisms; R.wars += (sim.wars || []).length;
  const C = sim.cults?.list || [], Pr = sim.prophecy?.list || [], H = sim.creed?.list || [];
  R.cults += C.length; R.cultsPerson += C.filter((c) => P[c.leader]).length; R.props += Pr.length; R.propsPerson += Pr.filter((x) => P[x.prophet]).length;
  R.heresies += H.length; R.schisms += H.filter((h) => h.state === 'schism').length; R.schismPerson += H.filter((h) => h.state === 'schism' && P[h.person]).length;
  per.push({ seed, named: (ev.filter((e) => named.has(e.id)).length / ev.length * 100).toFixed(0) + '%', deeds3: d3, relicOwn3: r3, tieLed: led.length, feudWars: feudW, tieRevolt: revolts, tieSchism: schisms });
}
console.log(per.map((p) => JSON.stringify(p)).join('\n'));
const n = seeds.length, pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : 'n/a');
console.log('named non-ruler actor share, all events', pct(R.named, R.events), '; importance 3+', pct(R.named3, R.ev3), '(target 50%)');
console.log('people with 3+ deeds per world', (R.deeds3 / n).toFixed(0), '(target 300)');
console.log('relics with 3+ owners per world', (R.relicOwn3 / n).toFixed(1), 'of', (R.relics / n).toFixed(0), '(target 20)');
console.log('tie-led wars + revolts + schisms per world', ((R.tieLed + R.tieRevolt + R.tieSchism) / n).toFixed(1), `(wars ${R.tieLed}, revolts ${R.tieRevolt}, schisms ${R.tieSchism}; feud-cause wars ${R.feudWars}) (target 5)`);
console.log('cults/prophecies/schisms begun by a named person', pct(R.cultsPerson + R.propsPerson + R.schismPerson, R.cults + R.props + R.schisms), `(cults ${R.cultsPerson}/${R.cults}, prophecies ${R.propsPerson}/${R.props}, schisms ${R.schismPerson}/${R.schisms})`);
