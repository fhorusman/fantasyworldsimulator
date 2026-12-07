// Stage 29: heretics, prophets and faith change.
// A schism now starts in a person. A preacher (made lazily, or an embittered priest or exiled keeper from src/sim/folk.js)
// begins to preach a reading of the faith that differs from the realm's; the realm tries, silences, exiles or burns
// them, and some win enough towns to found a new faith. Own random stream (`creed:<seed>`).
import { RNG } from '../core/rng.js';
import { makeReligion, schismName } from './religion.js';
import * as folk from './folk.js';
import { RACES } from './defs.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const KINDS = {
  purity: { label: 'purity', says: 'the temples have grown lax and the old rites must be kept in their full strictness', zeal: 0.25, tol: -0.2, bias: ['idealist', 'bigot', 'stubborn'] },
  mercy: { label: 'mercy', says: 'the god asks mercy, not tithes, and the poor have a place at every altar', zeal: -0.1, tol: 0.25, bias: ['merciful', 'generous', 'just'] },
  power: { label: 'authority', says: 'the high priests have no right to the god’s word, and every temple should answer to its own people', zeal: 0.1, tol: -0.05, bias: ['proud', 'ambitious', 'cunning'] },
  vision: { label: 'vision', says: 'the god has spoken to them in a dream and asked the faith to turn back to its first road', zeal: 0.15, tol: 0, bias: ['charismatic', 'pious', 'wise'] },
};
const KIND_OF = (p) => (p.traits.some((t) => ['idealist', 'bigot', 'stubborn'].includes(t)) ? 'purity' : p.traits.some((t) => ['merciful', 'generous', 'just'].includes(t)) ? 'mercy' : p.traits.some((t) => ['proud', 'ambitious', 'cunning'].includes(t)) ? 'power' : 'vision');
const CAP = 8;

export function initCreed(sim) {
  sim.creed = { rng: new RNG(`creed:${sim.world.seed}`), list: [], tally: { raised: 0, recant: 0, exile: 0, death: 0, tolerated: 0, schisms: 0, visions: 0, falseVisions: 0, converts: 0, founders: 0, embittered: 0 } };
}

const roulette = (rng, table) => { let t = 0; for (const [, w] of table) t += w; let r = rng.range(0, t); for (const [k, w] of table) { r -= w; if (r <= 0) return k; } return table[table.length - 1][0]; };
const who = (p) => `${folk.titleOf(p)} ${folk.fullName(p)}`;
const faithfulPop = (sim, realm) => sim.placesOf(realm).filter((s) => s.religion === realm.religion).reduce((n, s) => n + s.pop, 0);

function raise(sim, realm, p, reason, source) {
  const C = sim.creed, rng = C.rng, rel = sim.religions[realm.religion], god = sim.gods[rel.god];
  const kind = KIND_OF(p), town = sim.settlements[p.town];
  const h = { id: C.list.length, person: p.id, kind, reason, realm: realm.id, faith: rel.id, start: sim.year, tryAt: rng.int(3, 9), visionAt: rng.int(2, 6), towns: [town.id], followers: rng.int(30, 120), state: 'preaching', ended: null, martyr: false, history: [], notes: [], newFaith: null, source };
  p.creed = h.id; p.role = p.role === 'priest' || p.role === 'keeper' ? p.role : 'preacher';
  C.list.push(h); C.tally.raised++;
  const id = sim.log({
    cat: 'religion', sub: 'heresy', title: `${folk.fullName(p)} preaches against the ${rel.name}`,
    text: `${who(p)}, a ${folk.traitText(p)} ${RACES[p.race].one.toLowerCase()} of ${town.name}, began to preach that ${KINDS[kind].says}. They blame ${reason}, and the poor of ${town.name} come to listen.`,
    x: town.x, y: town.y, settlements: [town.id], realms: [realm.id], importance: 2,
    fields: [['Preacher', who(p)], ['Faith', rel.name], ['God', `${god.name} ${god.title}`], ['Teaching', KINDS[kind].label], ['Reason', reason]],
  });
  h.history.push(id); folk.deed(sim, p, `Began to preach ${KINDS[kind].label} against the ${rel.name}.`, id);
  return h;
}

function reasonFor(sim, realm) {
  const f = sim.recall(realm, 'famine', 12), pl = sim.recall(realm, 'plague', 12);
  if (realm.corruption > 55) return 'the corruption of the court';
  if (f) return 'the famine the temples did nothing to ease';
  if (pl) return 'the sickness and the silence of the priests';
  if (realm.stability < 35) return 'the unrest of the age';
  return 'the laxness of the temples';
}

function seed(sim) {
  const C = sim.creed, rng = C.rng;
  if (C.list.filter((h) => !h.ended).length >= CAP) return;
  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead') continue;
    const rel = sim.religions[realm.religion], places = sim.placesOf(realm);
    const r = rng.range(0, 1);
    if (!rel || places.length < 3 || rel.zeal < 0.25) continue;
    const trouble = (sim.recall(realm, 'famine', 12) || sim.recall(realm, 'plague', 12) ? 1.5 : 1) * (1 + realm.corruption / 50);
    if (r > 0.0035 * trouble * (0.6 + rel.zeal)) continue;
    if (C.list.some((h) => !h.ended && h.realm === realm.id)) continue;
    const town = places.filter((s) => s.religion === realm.religion).sort((a, b) => b.unrest - a.unrest)[0];
    if (!town) continue;
    const kindBias = realm.corruption > 55 ? ['idealist', 'merciful', 'just', 'proud'] : null;
    const p = folk.preacherAt(sim, town, realm.religion, kindBias || KINDS[rng.pick(Object.keys(KINDS))].bias);
    if (p) raise(sim, realm, p, reasonFor(sim, realm), 'preacher');
    if (C.list.filter((h) => !h.ended).length >= CAP) return;
  }
}

// a priest driven from the altar, or a keeper who fled, sometimes turns against the faith
function embitter(sim) {
  const C = sim.creed, rng = C.rng;
  if (C.list.filter((h) => !h.ended).length >= CAP) return;
  for (const p of sim.folk.people) {
    if (p.creed != null || !(p.disgraced || p.exile != null) || !folk.isAlive(sim, p) || p.embittered) continue;
    if (!rng.chance(0.04)) continue;
    p.embittered = true;
    const town = sim.settlements[p.town], realm = town && town.realm != null ? sim.realms[town.realm] : null;
    if (!realm || !realm.alive || realm.religion !== p.faith) continue;
    C.tally.embittered++;
    raise(sim, realm, p, p.disgraced ? `the way the temples drove them from the altar` : `the loss of the holy place they kept`, 'embittered');
    break;
  }
}

function found(sim, h, rel, realm, p) {
  const C = sim.creed, rng = C.rng, K = KINDS[h.kind], god = sim.gods[rel.god];
  const keep = sim.rng; sim.rng = rng; // the new faith is made from the creed stream, not the history stream
  let nf;
  try { nf = makeReligion(sim, god, { parent: rel.id, zeal: clamp(rel.zeal + K.zeal, 0.05, 1), tolerance: clamp(rel.tolerance + K.tol, 0.05, 1), name: schismName(sim, rel.name) }); } finally { sim.rng = keep; }
  const from = sim.settlements[p.town];
  const pool = sim.settlements.filter((s) => s.state === 'alive' && s.religion === rel.id && dist(s, from) < 220).sort((a, b) => dist(a, from) - dist(b, from));
  const towns = [...new Set([...h.towns.map((i) => sim.settlements[i]).filter((s) => s.religion === rel.id), ...pool])].slice(0, Math.max(3, Math.min(7, h.towns.length + 2)));
  for (const s of towns) { s.religion = nf.id; s.unrest = Math.min(100, s.unrest + 18); }
  const id = sim.log({
    cat: 'religion', title: `Schism: the ${nf.name} is proclaimed`,
    text: `${who(p)} of ${from.name}, who had preached ${K.label} for ${sim.year - h.start} years, broke from the ${rel.name} and proclaimed the ${nf.name}. ${towns.length} places followed${h.martyr ? ', and the memory of the burning was in every sermon' : ''}. Both claim to speak for ${god.name}.`,
    settlements: towns.map((s) => s.id), realms: [realm.id], x: from.x, y: from.y, importance: 3,
    fields: [['Parent faith', rel.name], ['New faith', nf.name], ['God', `${god.name} ${god.title}`], ['Founder', who(p)], ['Settlements converted', String(towns.length)]],
    causes: h.history.slice(0, 1),
  });
  h.history.push(id); h.ended = 'schism'; h.state = 'schism'; h.newFaith = nf.id; nf.founder = p.id; nf.heretic = h.id;
  rel.lastSchism = sim.year; p.faith = nf.id; realm.stability -= 5; C.tally.schisms++;
  folk.deed(sim, p, `Founded the ${nf.name}, breaking from the ${rel.name}.`, id);
}

function step(sim, h) {
  const C = sim.creed, rng = C.rng, p = sim.folk.people[h.person], realm = sim.realms[h.realm], rel = sim.religions[h.faith], K = KINDS[h.kind];
  if (!realm.alive) { h.ended = 'faded'; return; }
  if (!folk.isAlive(sim, p)) { h.ended = p.cause === 'burned for heresy' ? 'burned' : 'died'; return; }
  const years = sim.year - h.start, pop = faithfulPop(sim, realm);
  h.followers = Math.min(Math.round(pop * 0.25), Math.round(h.followers + rng.int(10, 140) * (1 + (p.traits.includes('charismatic') ? 0.8 : 0)) * (h.martyr ? 1.6 : 1) * (realm.corruption > 55 ? 1.2 : 1)));
  if (h.followers > 250 && h.towns.length < 7 && rng.chance(0.35)) {
    const home = sim.settlements[h.towns[0]];
    const next = sim.placesOf(realm).filter((s) => s.religion === realm.religion && !h.towns.includes(s.id) && dist(s, home) < 160).sort((a, b) => dist(a, home) - dist(b, home))[0];
    if (next) h.towns.push(next.id);
  }
  for (const i of h.towns) { const s = sim.settlements[i]; if (s.religion === realm.religion) s.unrest = Math.min(100, s.unrest + 0.5); }
  // a vision: a true god answers a prophet, a false one gives only heart
  if (h.kind === 'vision' && !h.vision && years >= h.visionAt) {
    h.vision = true; C.tally.visions++;
    const god = sim.gods[rel.god], real = god.real !== false, town = sim.settlements[h.towns[0]];
    if (real) { rel.zeal = Math.min(1, rel.zeal + 0.04); realm.legitimacy = Math.min(100, realm.legitimacy + 3); for (const s of sim.placesOf(realm)) s.unrest *= 0.9; }
    else { C.tally.falseVisions++; realm.stability = Math.max(0, realm.stability - 3); }
    const id = sim.log({
      cat: 'religion', sub: 'prophet', title: `${folk.fullName(p)} declares a vision of ${god.name}`,
      text: `${who(p)} of ${town.name} stood before a crowd and said ${god.name} ${god.title} had spoken and asked the faith to turn back to its first road. ${real ? `The faithful of ${realm.name} took heart, and the ${rel.name} felt its own strength return.` : `The crowd was moved, and the priests say nothing, for no god is known to have spoken.`}`,
      x: town.x, y: town.y, settlements: [town.id], realms: [realm.id], importance: 2,
      fields: [['Prophet', who(p)], ['God', `${god.name} ${god.title}`], ['Faith', rel.name], ['Vision', real ? 'A god answered' : 'No god answered (hope only)']],
    });
    h.history.push(id); folk.deed(sim, p, `Declared a vision of ${god.name}.`, id);
  }
  // the realm acts
  if (!h.tried && years >= h.tryAt && h.followers > 120) {
    h.tried = true;
    const out = roulette(rng, [['tolerated', 0.5 * rel.tolerance + 0.1], ['recant', 0.4], ['exile', 0.3], ['death', 0.7 * rel.zeal * (1 - rel.tolerance)]]);
    C.tally[out === 'tolerated' ? 'tolerated' : out]++;
    const town = sim.settlements[h.towns[0]];
    let title, text;
    if (out === 'death') { folk.killPerson(sim, p, 'burned for heresy'); h.martyr = true; h.followers = Math.round(h.followers * 0.8); realm.legitimacy = Math.max(0, realm.legitimacy - 2); title = `${folk.fullName(p)} is burned for heresy`; text = `${who(p)} was tried at ${town.name} for teaching ${K.label} against the ${rel.name} and burned in the market square. ${h.followers.toLocaleString('en')} followers watched, and not all of them were afraid.`; h.ended = null; }
    else if (out === 'exile') { p.exile = h.id; h.followers = Math.round(h.followers * 0.5); title = `${folk.fullName(p)} is driven into exile`; text = `${who(p)} was tried for teaching ${K.label} and driven out of ${realm.name} with a cord around their neck. The followers who remained meet in cellars.`; }
    else if (out === 'recant') { h.followers = Math.round(h.followers * 0.25); h.ended = 'recanted'; title = `${folk.fullName(p)} recants`; text = `${who(p)} was brought before the priests of the ${rel.name} and took back every word. Their followers went home, and some of them did not forgive it.`; }
    else { title = `${folk.fullName(p)} is left to preach`; text = `The priests of the ${rel.name} heard ${who(p)} at ${town.name} and judged that no great harm was done. The court has chosen to look away.`; }
    const id = sim.log({
      cat: 'religion', sub: 'trial', title, text, x: town.x, y: town.y, settlements: [town.id], realms: [realm.id], importance: 2,
      fields: [['Preacher', who(p)], ['Faith', rel.name], ['Teaching', K.label], ['Outcome', out === 'death' ? 'Burned' : out === 'exile' ? 'Exiled' : out === 'recant' ? 'Recanted' : 'Tolerated']],
      causes: h.history.slice(0, 1),
    });
    h.history.push(id); h.state = out; folk.deed(sim, p, title.replace(folk.fullName(p), 'They') + '.', id);
    if (h.ended || out === 'death') { if (out === 'death') h.ended = h.followers > 600 && rng.chance(0.4) ? null : 'burned'; return; }
  }
  // enough followers and towns: a new faith
  const thr = Math.max(1500, pop * 0.08);
  if (h.followers >= thr && h.towns.length >= 3 && sim.religions.length < 40 && rng.chance(0.2 * (h.martyr ? 1.8 : 1)) && sim.year - rel.founded > 20) found(sim, h, rel, realm, p);
  else if (years > 40 && h.followers < thr) h.ended = 'faded';
}

export function year(sim) {
  if (!sim.creed || !sim.folk?.started) return;
  seed(sim);
  embitter(sim);
  for (const h of sim.creed.list) if (!h.ended) step(sim, h);
}

// ---- hooks for older records ---------------------------------------------------------------------------------
// the preacher behind an old-style schism
export function founderOf(sim, parent, reformed, at, id) {
  const p = folk.preacherAt(sim, at, parent.id, KINDS.purity.bias);
  parent.lastSchism = sim.year;
  if (!p) return;
  sim.creed.tally.founders++; reformed.founder = p.id; p.faith = reformed.id;
  folk.addToEvent(sim, id, `The preaching began with ${who(p)} of ${at.name}, a ${folk.traitText(p)} ${RACES[p.race].one.toLowerCase()}.`);
  folk.deed(sim, p, `Founded the ${reformed.name}, breaking from the ${parent.name}.`, id);
}
// the missionary who won a ruler over
export function missionary(sim, realm, newFaith, ruler, id) {
  const town = sim.placesOf(realm).find((s) => s.religion === newFaith.id) || sim.capital(realm);
  const p = town && folk.preacherAt(sim, town, newFaith.id, ['charismatic', 'pious', 'wise']);
  if (!p) return;
  sim.creed.tally.converts++;
  folk.addToEvent(sim, id, `${who(p)} of ${town.name} had spoken to them for years before.`);
  folk.deed(sim, p, `Won ${realm.name} over to the ${newFaith.name}.`, id);
}
