// Stage 41: the bodies of the principals. A small ledger of wounds (and of what a mage's work does to them), how age
// tells, and how others read what they see: awe and scorn, judged by a culture. Deaths in battle are left to the rules
// that already decide them; what is new is that harm lasts, has a name and means something.
// Every roll here comes from the body's own stream (`body:<seed>`).
import { RNG, clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { AXIS_KEYS, cultureOf } from './culture.js';
import { bodyWays } from './culture-data.js';
import { fullName } from './realms.js';
import * as mind from './mind.js';
import { addOpinion, grievance, contacts } from './diplomacy.js';
import { REGIONS, SPECIAL, SIDED, AIM, SHOWS, GOT, CHANGES, SCAR_NAMES, woundWords } from './body-data.js';
import * as song from './song.js';

const A = Object.fromEntries(AXIS_KEYS.map((k, i) => [k, i]));
const MOCK_GAP = 25; // years between one court's mocking of the same ruler

export function initBodies(sim) {
  sim.body = { rng: new RNG(`body:${sim.world.seed}`), wounded: [], tally: { light: 0, grave: 0, maiming: 0, changes: 0, hidden: 0, found: 0, mockeries: 0, named: 0, lingering: 0, marks: 0 } };
}

export const regionsOf = (race) => (SPECIAL[race] ? [...REGIONS, SPECIAL[race]] : REGIONS);
export const woundsOf = (c) => c.body?.wounds || [];
const bodyOf = (sim, c) => {
  if (!c.body) { c.body = { wounds: [], battles: 0, won: 0 }; sim.body.wounded.push(c.id); }
  return c.body;
};

// ---- the frame: what the people and the years give ------------------------------
// 1 in the prime, falling past it. The long-lived fall slowly; the deathless not at all.
export function vigourAt(race, age) {
  const def = RACES[race];
  if (age < def.adult) return clamp(0.4 + 0.55 * (age / def.adult), 0.2, 0.95);
  if (def.lifespan === 'immortal' || def.lifespan === 'undead') return 1;
  const share = age / def.life[0], from = def.lifespan === 'short' ? 0.55 : def.lifespan === 'long' ? 0.7 : 0.6;
  return share <= from ? 1 : clamp(1 - (share - from) * 0.9, 0.45, 1);
}
const BUILD = { strong: { strength: 0.25 }, tough: { vigour: 0.25, strength: 0.1 }, lithe: { agility: 0.25, senses: 0.1 }, weak: { strength: -0.2, vigour: -0.1 }, flight: { agility: 0.15, senses: 0.2 }, aquatic: { vigour: 0.1 }, normal: {} };
export function frame(sim, c) {
  const f = { strength: 0.5, vigour: 0.5, agility: 0.5, senses: 0.5 };
  for (const tag of RACES[c.race].body) for (const [k, v] of Object.entries(BUILD[tag] || {})) f[k] += v;
  const age = (c.alive ? sim.year : c.died) - c.born, by = vigourAt(c.race, age);
  const hurt = harm(c);
  return { strength: clamp(f.strength * by * (1 - hurt.arm), 0.05, 1), vigour: clamp(f.vigour * by * (1 - hurt.vigour), 0.05, 1), agility: clamp(f.agility * by * (1 - hurt.march), 0.05, 1), senses: clamp(f.senses * (0.5 + by / 2) * (1 - hurt.sight), 0.05, 1) };
}

// what lasting and unhealed wounds take away, each bounded
export function harm(c) {
  const out = { sight: 0, arm: 0, march: 0, vigour: 0 };
  for (const w of woundsOf(c)) {
    const by = w.state === 'lasting' ? 1 : w.state === 'fresh' ? 0.6 : 0;
    if (!by || w.sev < 2) continue;
    const much = (w.sev === 3 ? 0.2 : 0.08) * by * (w.made ? 0.4 : 1);
    if (w.region === 'eyes') out.sight += much;
    else if (w.region === 'hands' || w.region === 'arms') out.arm += much;
    else if (w.region === 'legs' || w.region === SPECIAL[c.race]) out.march += w.region === 'wings' ? much * 2 : much;
    else out.vigour += much;
  }
  for (const k in out) out[k] = Math.min(0.45, out[k]);
  return out;
}

// how well someone leads in the field: talent, practice, age and what the body can still do
export function commandOf(sim, c) {
  const h = harm(c), age = sim.year - c.born;
  const practice = Math.min(c.body?.battles || 0, 15) * 0.006;
  return clamp((c.martial + practice) * (0.8 + 0.2 * vigourAt(c.race, age)) * (1 - h.arm * 0.4 - h.sight * 0.5 - h.march * 0.2), 0, 1.1);
}
// share of a year's road a traveller can still cover
export const pace = (c) => 1 - harm(c).march;

// ---- taking a wound -------------------------------------------------------------
function severity(sim, c, bias = 0) {
  const old = 1 - vigourAt(c.race, sim.year - c.born), r = sim.body.rng.next() + old * 0.35 + bias;
  return r > 0.88 ? 3 : r > 0.52 ? 2 : 1;
}
const KIND_FOR = { battle: [['cut', 6], ['crush', 2], ['burn', 1], ['poison', 0.3]], beast: [['claw', 3], ['bite', 3], ['burn', 1], ['frost', 0.5], ['poison', 0.7]], sovereign: [['curse', 3], ['burn', 2], ['cut', 1], ['frost', 1]], brawl: [['cut', 2], ['crush', 2]], accident: [['crush', 3], ['burn', 1]], punishment: [['cut', 1]] };

export function wound(sim, c, { got = 'battle', where = null, by = null, sev = null, region = null, event = null, change = null, bias = 0 } = {}) {
  if (!c?.alive || !sim.body) return null;
  const rng = sim.body.rng, b = bodyOf(sim, c);
  const kind = change ? 'curse' : rng.weighted(KIND_FOR[got] || KIND_FOR.battle, (k) => k[1])[0];
  const place = region || rng.weighted(regionsOf(c.race), (k) => AIM[k]);
  const w = { region: place, side: SIDED.has(place) ? (rng.chance(0.5) ? 'left' : 'right') : null, kind, sev: sev || severity(sim, c, bias), got, where, by, year: sim.year, state: 'fresh', heals: 0, event, change, hidden: false };
  // nothing can be lost twice
  if (w.sev === 3 && b.wounds.some((q) => q.sev === 3 && q.region === w.region && q.side === w.side)) w.sev = 2;
  w.heals = sim.year + (w.sev === 1 ? 1 : w.sev === 2 ? rng.int(2, 4) : rng.int(3, 6)) + (vigourAt(c.race, sim.year - c.born) < 0.85 ? 2 : 0);
  b.wounds.push(w);
  if (b.wounds.length > 12) b.wounds.splice(b.wounds.findIndex((q) => q.sev === 1), 1);
  sim.body.tally[change ? 'changes' : w.sev === 1 ? 'light' : w.sev === 2 ? 'grave' : 'maiming']++;
  // pain and what it means to the one who bears it
  const m = mind.mindOf(sim, c);
  if (m && w.sev > 1 && !change) mind.think(sim, m, { key: 'wound', text: `${woundWords(w)}${where ? ` at ${where}` : ''}`, w: w.sev === 3 ? -15 : -6, about: GOT[got].honour > 0 ? null : 'honour', years: w.sev === 3 ? 14 : 5, event });
  if (w.sev === 3 && w.region === 'head' && m) { mind.shaped(c, 'wrathful', true, 0.4); mind.shaped(c, 'diligent', false, 0.3); }
  if (w.sev === 3 && w.region === 'torso' && !change && RACES[c.race].lifespan !== 'immortal') c.deathAge = Math.max(sim.age(c) + 2, c.deathAge - Math.round(RACES[c.race].life[0] * 0.03));
  if (w.sev === 3 && !change) tell(sim, c, w);
  return w;
}

const roleOf = (sim, c) => (sim.realms[c.realm]?.ruler === c.id ? 'ruler' : c.hero != null ? 'hero' : c.mage ? 'mage' : c.role === 'general' ? 'general' : 'one of the company');
function record(sim, c, e) {
  const id = sim.log({ realms: sim.realms[c.realm] ? [c.realm] : [], ...e });
  (c.record ||= []).push(id);
  if (c.mage) c.mage.history.push(id);
  return id;
}
function tell(sim, c, w) {
  const role = roleOf(sim, c), name = fullName(c);
  w.event = record(sim, c, {
    cat: 'court', sub: 'wound', title: `${name} is maimed${w.where ? ` at ${w.where}` : ''}`, importance: role === 'ruler' || role === 'hero' ? 3 : 2, causes: w.event != null ? [w.event] : [],
    text: `${name}, ${role}${sim.realms[c.realm] ? ` of ${sim.realms[c.realm].name}` : ''}, ${woundWords(w).startsWith('lost') ? woundWords(w) : `was left with ${woundWords(w)}`}, ${GOT[w.got].said}.`,
    fields: [['Who', name], ['Wound', woundWords(w)], ['How it was got', GOT[w.got].said]],
  });
  song.scar(sim, c, w, net(sim, c));
}

// ---- how others read what they see ----------------------------------------------
// one wound, one audience: awe and scorn from 0 to 1, and why
export function reading(sim, c, w, culture) {
  if (!culture) return { awe: 0, scorn: 0, up: [], down: [] };
  const x = (k) => culture.axes[A[k]], ways = bodyWays(culture.axes), up = [], down = [], got = GOT[w.got];
  const shows = SHOWS[w.region] * (w.sev === 1 ? 0.3 : w.sev === 2 ? 0.7 : 1) * (w.state === 'fresh' ? 0.7 : 1);
  let awe = Math.max(0, got.honour) * (0.25 + x('honour') * 0.75), scorn = Math.max(0, -got.honour) * (0.35 + x('honour') * 0.35 + x('tradition') * 0.2);
  if (got.honour > 0.3) up.push(`got ${got.said}`); else if (got.honour < -0.2) down.push(`got ${got.said}`);
  if (ways.scars === 'prized' && got.honour > 0) { awe += 0.2; up.push('scars are prized there'); }
  if (ways.scars === 'hidden') { scorn += 0.15; awe *= 0.7; down.push('scars are not shown there'); }
  if (ways.ruler === 'unblemished' && w.sev === 3 && roleOf(sim, c) === 'ruler') { scorn += 0.45; down.push('a ruler there must be whole'); }
  if (w.change || w.kind === 'curse') {
    // a mage's change and a cursed wound are read through what the people make of magic
    const open = x('magic'), pious = x('ritual');
    if (open > 0.55) { awe += (open - 0.4) * 0.9; up.push('magic is honoured there'); }
    if (open < 0.45) { scorn += (0.55 - open) * 1.1 + pious * 0.15; down.push('magic is feared there'); }
  }
  if (got.legend) awe += 0.2;
  const worn = 1 - x('commerce') * 0.4;
  awe *= shows * worn; scorn *= shows * worn;
  if (w.hidden) { scorn *= 0.2; awe *= 0.3; }
  return { awe: clamp(awe, 0, 1), scorn: clamp(scorn, 0, 1), up, down };
}

// everything a body shows to one audience, counting the person's own manner and fame
export function standing(sim, c, culture) {
  let awe = 0, scorn = 0;
  for (const w of woundsOf(c)) { if (w.sev < 2 && !w.change) continue; const r = reading(sim, c, w, culture); awe = Math.max(awe, r.awe) + Math.min(awe, r.awe) * 0.25; scorn = Math.max(scorn, r.scorn) + Math.min(scorn, r.scorn) * 0.25; }
  const sung = song.scarFame(sim, c.id, culture);
  awe += sung.awe; scorn += sung.scorn;
  const m = c.mind;
  if (m) scorn *= clamp(1 - (mind.facet(m, 'humour') - 50) / 150 - (mind.facet(m, 'discipline') - 50) / 220, 0.5, 1.4);
  if (c.epithet?.rank >= 4) { awe *= 1.2; scorn *= 0.8; }
  return { awe: clamp(awe, 0, 1), scorn: clamp(scorn, 0, 1) };
}
const net = (sim, c) => { if (!woundsOf(c).length) return 0; const s = standing(sim, c, cultureOf(sim, c.realm)); return s.awe - s.scorn; };
// what a ruler's body adds to or takes from the claim to the throne, at most 8 either way
export const legitimacyFrom = (sim, realm) => { const c = sim.ruler(realm); return c?.body ? clamp(net(sim, c) * 10, -8, 8) : 0; };
// troops follow a scarred veteran more readily than one they laugh at
export const following = (sim, c) => 1 + clamp(net(sim, c) * 0.08, -0.06, 0.06);
// a maimed heir may be passed over where a ruler must be whole
export const unfit = (sim, realm, c) => bodyWays(cultureOf(sim, realm.id)?.axes || AXIS_KEYS.map(() => 0.5)).ruler === 'unblemished' && woundsOf(c).some((w) => w.sev === 3);

// ---- battles and dangers --------------------------------------------------------
// each commander who lives through a battle may carry something away from it
export function afterBattle(sim, g, { won, where, event, foe = null }) {
  if (!sim.body || !g?.alive || g.race === 'undead') return;
  const rng = sim.body.rng, b = bodyOf(sim, g);
  b.battles++; if (won) b.won++;
  const m = mind.mindOf(sim, g);
  if (!rng.chance((won ? 0.07 : 0.17) * (1.4 - vigourAt(g.race, sim.year - g.born) * 0.4))) return;
  const timid = m ? mind.facet(m, 'bravery') < 40 : false;
  const got = rng.chance(0.07) ? 'shield' : !won && rng.chance(timid ? 0.35 : 0.15) ? 'flight' : !won && rng.chance(0.07) ? 'back' : 'battle';
  wound(sim, g, { got, where, by: foe, event });
}
export const danger = (sim, c, { got = 'beast', where = null, event = null, chance = 0.1, bias = 0 }) => (sim.body && c?.alive && sim.body.rng.chance(chance) ? wound(sim, c, { got, where, event, bias }) : null);
// a captive may be marked by a cruel captor
export function inCaptivity(sim, c, captor, where, event) {
  if (!sim.body || !c?.alive) return;
  const lord = sim.ruler(captor), harsh = (lord?.cruelty ?? 0.5) > 0.7 || captor.race === 'orc';
  if (sim.body.rng.chance(harsh ? 0.2 : 0.03)) wound(sim, c, { got: 'captivity', where, event, sev: harsh && sim.body.rng.chance(0.5) ? 3 : 2, region: sim.body.rng.pick(['eyes', 'hands', 'head']) });
}

// the sovereign heals fast, but keeps the mark and remembers who gave it
export function mark(sim, S, c, where) {
  if (!sim.body || !S || !c) return;
  const w = { year: sim.year, by: fullName(c), ch: c.id, where, region: sim.body.rng.pick(['head', 'eyes', 'hands', 'torso', 'legs']) };
  (S.marks ||= []).push(w);
  if (S.marks.length > 8) S.marks.shift();
  sim.body.tally.marks++;
  const m = mind.sovereignMind(sim, S);
  if (m) mind.think(sim, m, { key: 'mark', who: c.id, text: `the mark ${fullName(c)} left on it`, w: -32, about: 'vengeance', years: 40 });
}

// an old, hard wound may be what finally carries someone off (this only changes what is said, not when)
export function lingering(sim, c, cause) {
  if (!sim.body || c.hero != null || c.mage || !/old age|illness|fever|sickness|lung|flux|heart/.test(cause || '')) return cause;
  const w = woundsOf(c).find((q) => !q.change && q.sev === 3 && (q.region === 'torso' || q.region === 'head' || q.region === 'legs') || (!q.change && q.sev >= 2 && q.state === 'fresh'));
  if (!w || (c.id + sim.year) % 3) return cause;
  sim.body.tally.lingering++;
  return `the wound taken ${w.where ? `at ${w.where}` : `in year ${w.year}`}`;
}

// ---- the mage's work ------------------------------------------------------------
// the chance a year's work leaves a mark: more for bold and ambitious work, less with skill and care
export function risk(sim, c, grand) {
  const m = c.mind, q = c.mage;
  const wild = m ? (50 - mind.facet(m, 'discipline')) / 100 + (mind.facet(m, 'ambition') - 50) / 150 : 0;
  const driven = q.obsessed ? 0.35 : 0; // one who can think of nothing else cuts corners
  const care = (q.pupil != null ? 0.12 : 0) + (q.power - 0.5) * 0.8;
  return clamp((grand ? 0.22 : 0.008) * (1 + wild + driven - care), 0.001, 0.45);
}
function magery(sim, c) {
  const rng = sim.body.rng, q = c.mage, b = c.body;
  const grand = q.workings > (c.workingsSeen || 0);
  c.workingsSeen = q.workings;
  if (!rng.chance(risk(sim, c, grand))) return;
  const open = Object.keys(CHANGES).filter((k) => !b?.wounds.some((w) => w.change === k));
  if (!open.length) return;
  const key = rng.pick(open), ch = CHANGES[key];
  const got = key === 'mark' ? 'bargain' : ch.power < 0 ? 'blunder' : 'working';
  const w = wound(sim, c, { got, change: key, sev: ch.sev, region: ch.region });
  if (!w) return;
  q.power = clamp(q.power + ch.power, 0.2, 0.97);
  if (ch.life && RACES[c.race].lifespan !== 'immortal') c.deathAge = Math.round(c.deathAge * ch.life);
  const m = mind.mindOf(sim, c);
  mind.think(sim, m, { key: 'changed', text: `what the work did: ${ch.words}`, w: ch.power >= 0 ? 12 : -18, about: 'knowledge', years: 12 });
  w.event = record(sim, c, {
    cat: 'court', sub: 'changed', title: `${fullName(c)} is changed by the art`, importance: 2,
    text: `Those who saw ${fullName(c)} after the work spoke of ${ch.words}.`, fields: [['Mage', fullName(c)], ['Change', ch.words]],
  });
}

// ---- the year -------------------------------------------------------------------
// a name for a mark: honoured or mocked, as the person's own people see it
function nickname(sim, c, w, s) {
  if (c.epithet?.rank >= 2 || sim.body.rng.next() > 0.2) return;
  const mocked = s.scorn > s.awe;
  const names = w.change ? [CHANGES[w.change].name] : SCAR_NAMES[w.region]?.[mocked ? 1 : 0];
  if (!names) return;
  const before = fullName(c);
  if (c.epithet) (c.formerly ||= []).push(c.epithet.text);
  c.epithet = { text: sim.body.rng.pick(names), rank: 2, year: sim.year, why: `${woundWords(w)}${w.where ? ` at ${w.where}` : ''}`, scar: true };
  sim.body.tally.named++;
  record(sim, c, { cat: 'court', sub: 'scar-name', title: `${before} is called “${c.epithet.text}”`, importance: 2, causes: w.event != null ? [w.event] : [], text: `${mocked ? 'Behind their hands' : 'With some respect'}, people have begun to call ${before} “${c.epithet.text}”.`, fields: [['Known from now as', fullName(c)], ['Earned by', c.epithet.why]] });
}

function heal(sim, c) {
  const m = c.mind, own = cultureOf(sim, c.realm);
  for (const w of c.body.wounds) {
    if (w.state !== 'fresh' || sim.year < w.heals || c.race === 'undead') continue;
    w.state = w.sev === 3 || w.change ? 'lasting' : w.sev === 2 ? 'scarred' : 'healed';
    const realm = sim.realms[c.realm];
    // dwarves and gnomes can make what was lost
    if (w.sev === 3 && !w.change && (w.region === 'hands' || w.region === 'legs') && realm && (realm.race === 'dwarf' || realm.race === 'gnome') && sim.body.rng.chance(0.5)) w.made = `an iron ${w.region === 'hands' ? 'hand' : 'leg'} from the smiths of ${sim.capital(realm)?.name || realm.name}`;
    if (w.sev < 2 && !w.change) continue;
    const s = standing(sim, c, own);
    if (m && s.awe > s.scorn + 0.15) mind.think(sim, m, { key: 'honoured', text: `the honour paid to ${w.change ? 'the change' : 'the scar'}`, w: 14, about: 'honour', years: 8 });
    if (m && s.scorn > s.awe + 0.15) mind.think(sim, m, { key: 'scorned', text: `the looks that follow ${w.change ? 'the change' : 'the wound'}`, w: -10, about: 'honour', years: 6 });
    nickname(sim, c, w, s);
    // the vain and the proud may cover what is mocked
    if (m && s.scorn > 0.3 && SHOWS[w.region] > 0.5 && mind.facet(m, 'vanity') + mind.facet(m, 'pride') > 112) { w.hidden = true; sim.body.tally.hidden++; }
  }
  for (const w of c.body.wounds) {
    if (!w.hidden || !sim.body.rng.chance(0.04)) continue;
    w.hidden = false; sim.body.tally.found++;
    const realm = sim.realms[c.realm];
    if (m) mind.think(sim, m, { key: 'found', text: 'the day the veil came off', w: -22, about: 'honour', years: 10 });
    const id = record(sim, c, { cat: 'court', sub: 'unveiled', title: `The secret of ${fullName(c)} comes out`, importance: 2, text: `What ${fullName(c)} had hidden was seen: ${woundWords(w)}.`, fields: [['Who', fullName(c)], ['Hidden', woundWords(w)]] });
    if (realm?.ruler === c.id) sim.remember(realm, 'scandal', id);
  }
}

// a foreign court that finds a ruler's body funny, and says so
function mockery(sim, realm, c) {
  if (!woundsOf(c).some((w) => w.sev >= 2 && SHOWS[w.region] > 0.5 && !w.hidden)) return;
  for (const o of contacts(sim, realm)) {
    if (o.race === 'undead') continue;
    const culture = cultureOf(sim, o.id);
    if (!culture || (realm.op[o.id] ?? 0) > 20) continue;
    const s = standing(sim, c, culture);
    if (s.scorn < 0.2 || s.scorn <= s.awe || sim.year - (c.mocked ?? -99) < MOCK_GAP || !sim.body.rng.chance(0.08)) continue;
    c.mocked = sim.year; sim.body.tally.mockeries++;
    const there = sim.ruler(o);
    const id = record(sim, c, { cat: 'diplomacy', sub: 'mockery', title: `${o.name} laughs at ${fullName(c)}`, realms: [realm.id, o.id], importance: 3, text: `At the court of ${there ? fullName(there) : o.name} the wounds of ${fullName(c)} were made a jest of, and the jest travelled home.`, fields: [['Mocked', fullName(c)], ['Court', o.name]] });
    const g = grievance(sim, realm, o, bodyWays(cultureOf(sim, realm.id).axes).mockery === 'blood' ? 24 : 12, 'insult');
    g.event = id; g.year = sim.year;
    addOpinion(sim, realm, o, -8);
    return;
  }
}

export function year(sim) {
  if (!sim.body) return;
  for (const { c } of mind.principals(sim).values()) {
    if (c.race === 'undead') continue;
    if (c.mage?.great) magery(sim, c);
    const rng = sim.body.rng;
    // the ordinary hazards of a life: falls, hunts and brawls
    const drunk = c.traits?.includes('alcoholic') || c.mind?.coping?.way === 'drink';
    if (rng.chance(drunk ? 0.008 : 0.002)) wound(sim, c, { got: drunk && rng.chance(0.6) ? 'brawl' : 'accident', bias: -0.15 });
  }
  const live = [];
  for (const id of sim.body.wounded) {
    const c = sim.chars[id];
    if (!c.alive) continue;
    live.push(id);
    heal(sim, c);
  }
  sim.body.wounded = live;
  for (const realm of sim.aliveRealms()) {
    const c = sim.ruler(realm);
    if (c?.body && realm.race !== 'undead') mockery(sim, realm, c);
  }
}

export { woundWords };
