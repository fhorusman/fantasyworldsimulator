// The people on the thrones: traits, beliefs, strain, moods, choices, nicknames and forced abdication.
// Rolls come from the history's own stream, so a seed still tells the same story every time.
import { strainFrom } from './ways.js';
import * as mind from './mind.js';
import { clamp } from '../core/rng.js';
import { RACES, GOVS } from './defs.js';
import { ATTRS, SCALES, SUMS, TRAITS, RACE_LEAN, CREEDS, MOODS, EPITHETS } from './traits.js';
import { newCharacter, crown, kill, splinter, titleFor, fullName } from './realms.js';
import { addOpinion, grievance, leaveAlliance, contacts } from './diplomacy.js';
import { activeWarsOf, atWar } from './war.js';
import { ruledByStrength, challenge } from './tribal.js';
import { earn, spend } from './finance.js';

const blank = () => Object.fromEntries([...SCALES.map((k) => [k, 1]), ...SUMS.map((k) => [k, 0])]);
function blend(...parts) {
  const t = blank();
  for (const p of parts) for (const k in p) if (SCALES.includes(k)) t[k] *= p[k]; else t[k] += p[k];
  t.war = clamp(t.war, 0.15, 3);
  return t;
}
export const NEUTRAL = Object.freeze(blank());
const REGENCY = Object.freeze(blend({ war: 0.6, envoy: 0.8, build: 0.7, stab: -2 }));
const COUNCIL = Object.freeze(blend({ war: 0.75, whim: -0.1, stab: 3, cor: -0.2 }));

const isChild = (sim, c) => sim.year - c.born < RACES[c.race].adult;
const ageShare = (sim, c) => (sim.year - c.born) / RACES[c.race].life[0];
const has = (c, ...list) => list.some((k) => c.traits.includes(k));
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
// how a trait reads in a sentence: "grows brave", "is no longer a tyrant"
const NOUNS = new Set(['philanderer', 'tyrant', 'maniac', 'idealist', 'spendthrift']);
const said = (k) => `${NOUNS.has(k) ? `${k === 'idealist' ? 'an' : 'a'} ` : ''}${TRAITS[k].label.toLowerCase()}`;
export const traitNames = (c) => (c?.traits || []).map((k) => TRAITS[k].label);
export const cripple = (c) => (c.traits || []).reduce((t, k) => t + TRAITS[k].cripple, 0) - (c.traits?.includes('charismatic') ? 1 : 0) - (c.traits?.includes('wise') ? 1 : 0) + (c.mood === 'broken' ? 0.8 : 0);

// how the realm's government behaves this year
export function temperOf(sim, realm) {
  const c = sim.chars[realm.ruler];
  if (!c?.temper) return NEUTRAL;
  if (realm.race !== 'undead' && (isChild(sim, c) || c.captive)) return REGENCY; // a captive ruler's kin govern meanwhile
  return c.council ? COUNCIL : c.temper;
}

export function setTrait(c, k, on) {
  if (!c?.traits || !TRAITS[k]) return;
  if (on) {
    if (c.traits.includes(k)) return;
    if (c.traits.length >= 5) { c.displaced = c.traits[c.traits.length - 1]; c.traits = c.traits.slice(0, 4); }
    c.traits = [...c.traits, k];
  } else {
    c.traits = c.traits.filter((o) => o !== k);
    if (c.displaced && !c.traits.includes(c.displaced) && c.traits.length < 5) c.traits.push(c.displaced);
    c.displaced = null;
  }
  compose(c);
}

function compose(c) {
  for (const a of ATTRS) c[a] = clamp(c.traits.reduce((v, k) => v + (TRAITS[k].mods[a] || 0), c.base[a]), 0, 1);
  c.temper = blend(...c.traits.map((k) => TRAITS[k].temper), CREEDS[c.creed].temper, MOODS[c.mood].temper);
}

const opposed = (a, b) => TRAITS[a].against.includes(b) || TRAITS[b].against.includes(a);
const leaning = (c, lean) => Math.exp(Object.entries(lean).reduce((t, [a, v]) => t + v * (c.base[a] - 0.5) * 2.5, 0));
const breeds = (race, k) => RACE_LEAN[race]?.[k] ?? 1;

function pickTrait(sim, c, test = () => true, weight = () => 1) {
  const pool = Object.keys(TRAITS).filter((k) => !c.traits.includes(k) && !c.traits.some((o) => opposed(o, k)) && test(k));
  return sim.rng.weighted(pool, (k) => TRAITS[k].weight * breeds(c.race, k) * leaning(c, TRAITS[k].lean) * weight(k));
}

function pickCreed(sim, c, realm) {
  const domain = sim.gods[sim.religions[realm.religion].god].domain;
  const bent = { might: ['bloodthirsty', 'wrathful', 'brave'], devotion: ['pious'], concord: ['merciful', 'just', 'patient'], wealth: ['greedy', 'shrewd', 'thrifty'], glory: ['proud', 'ambitious'], blood: ['bigot'], destiny: ['idealist', 'maniac'], order: ['diligent', 'tyrant'] };
  return sim.rng.weighted(Object.keys(CREEDS), (k) => (1 + (CREEDS[k].gods.includes(domain) ? 1.4 : 0)) * leaning(c, CREEDS[k].lean) * (has(c, ...bent[k]) ? 3 : 1));
}

// called when a head first takes a crown
export function awaken(sim, realm, c) {
  c.crowned = sim.year;
  c.tally = { wars: 0, won: 0, lost: 0, taken: 0, saved: 0, wonders: 0, founded: 0, calamity: 0, executions: 0, beasts: 0, miracles: 0, tribute: 0, affairs: 0, peace: 0 };
  c.record ||= [];
  c.council = false; c.young = isChild(sim, c) && c.race !== 'undead';
  if (c.traits) return compose(c);
  c.base = Object.fromEntries(ATTRS.map((a) => [a, c[a]]));
  c.renown = sim.rng.next(); // how readily this one is remembered by a nickname
  c.traits = []; c.stress = 0; c.breakdowns = 0; c.mood = 'steady'; c.moodSince = sim.year; c.creed = 'order';
  const fixed = sim.forceTraits;
  if (fixed) { c.traits = [...fixed.traits]; c.creed = fixed.creed || 'order'; return compose(c); }
  for (let n = sim.rng.weighted([1, 2, 3, 4], (v) => [0, 3, 4, 3, 1][v]); n > 0; n--) {
    const k = pickTrait(sim, c);
    if (k) c.traits.push(k);
  }
  // every people believes in its own supremacy, and most rulers share the belief
  if (!c.traits.includes('bigot') && !c.traits.some((o) => opposed(o, 'bigot')) && sim.rng.chance(RACES[c.race].supremacy * 0.6)) {
    if (c.traits.length >= 3) c.traits.pop();
    c.traits.push('bigot');
  }
  c.creed = pickCreed(sim, c, realm);
  return compose(c);
}

export function characterLine(c) {
  const t = traitNames(c);
  return `${t.length ? t.join(', ') : 'Unremarkable'} · holds that “${CREEDS[c.creed].motto.toLowerCase()}”`;
}

// ---- records -------------------------------------------------------------------
const noted = (c, id) => { (c.record ||= []).push(id); return id; };
const styled = (sim, realm, c) => `${titleFor(realm, c)} ${fullName(c)}`;
function court(sim, realm, c, { who, ...e }) {
  return noted(c, sim.log({ cat: 'court', realms: [realm.id], importance: 2, ...e, fields: [['Ruler', who || fullName(c)], ...(e.fields || [])] }));
}

// ---- why a ruler goes to war ---------------------------------------------------
const WOES = [['famine', 'hunger'], ['plague', 'pestilence'], ['uprising', 'disorder'], ['disaster', 'ruin']];
const woeOf = (sim, r) => WOES.map(([k, word]) => ({ word, m: sim.recall(r, k, 2) })).find((q) => q.m);

export function motives(sim, A, D, op) {
  const c = sim.ruler(A);
  if (!c?.traits || temperOf(sim, A) !== c.temper) return [];
  const out = mind.motives(sim, A, D);
  const add = (w, cb, trait, more = {}) => out.push({ w, type: 'conquest', cb, trait, event: null, ...more });
  // racism is common, so it mostly sours relations; only the bitterest scorn is reason enough for war
  if (has(c, 'bigot') && D.race !== A.race) add(0.32, `scorn for the ${RACES[D.race].name.toLowerCase()} of ${D.name}`, 'bigot', { free: op < -30 });
  if (has(c, 'bloodthirsty')) add(0.5, 'the ruler’s thirst for blood', 'bloodthirsty');
  if (has(c, 'greedy') && D.treasury > A.treasury * 1.2) add(0.42, `envy of the gold of ${D.name}`, 'greedy');
  if (has(c, 'proud', 'wrathful') && op < -5) add(0.4, 'a slight to the ruler’s honour', has(c, 'proud') ? 'proud' : 'wrathful');
  if (has(c, 'insecure') && A.legitimacy < 55) add(0.5, 'the ruler’s need to prove worthy of the crown', 'insecure');
  if (has(c, 'maniac') && sim.rng.chance(0.06)) add(1.3, sim.rng.pick(['a dream in which the stars demanded it', 'the insulting colour of their banners', 'a prophecy that only the ruler has heard', 'the belief that their moon is stolen property']), 'maniac', { free: true });
  const saviour = has(c, 'idealist', 'maniac') ? (has(c, 'idealist') ? 'idealist' : 'maniac') : c.creed === 'destiny' ? 'destiny' : null;
  if (saviour) {
    const theirs = sim.ruler(D);
    const woe = woeOf(sim, D) || (theirs?.traits && has(theirs, 'tyrant', 'cruel', 'bloodthirsty', 'maniac') && D.stability < 55 ? { word: 'tyranny' } : null);
    if (woe) add(0.75, `to deliver the people of ${D.name} from ${woe.word}`, saviour, { free: true, saving: true, event: woe.m?.event ?? null });
    const own = woeOf(sim, A) || (A.stability < 42 ? {} : null);
    if (own) add(0.62, `the belief that conquering ${D.name} will save ${A.name}`, saviour, { free: true, doom: true, event: own.m?.event ?? null });
  }
  return out;
}

// extra lines for a declaration of war, showing whose choice it was
export function warNotes(sim, A, motive, odds) {
  const c = sim.ruler(A);
  if (!c?.traits) return { fields: [], text: '' };
  const rash = odds < 0.9;
  const fields = [['Character of the attacker', characterLine(c)]];
  if (rash) fields.push(['Counsel', 'Advisers warned that the enemy was too strong; they were overruled']);
  const doom = motive.doom ? ' The court is told that only this war can save the realm.' : motive.saving ? ' The heralds speak of rescue, not conquest.' : '';
  return { fields, text: `${doom}${rash ? ' Seasoned captains advised against it.' : ''}` };
}

export function restraint(sim, realm, D) {
  const c = sim.ruler(realm);
  if (!c?.traits || sim.year - (c.held ?? -99) < 12) return;
  c.held = sim.year;
  const why = has(c, 'timid') ? 'shrank from the risk' : has(c, 'merciful') ? 'would not spend lives on it' : has(c, 'cautious') ? 'judged the cost too high' : has(c, 'slothful') ? 'could not be bothered to muster' : c.creed === 'concord' ? 'held that peace was worth more' : 'chose to wait';
  court(sim, realm, c, { sub: 'decision', title: `${fullName(c)} refuses to march on ${D.name}`, text: `The captains of ${realm.name} urged war on ${D.name}. ${styled(sim, realm, c)} ${why}.`, realms: [realm.id, D.id], importance: 1, fields: [['Decision', 'No war'], ['Character', characterLine(c)]] });
}

// ---- choices made out of character, not out of calculation ----------------------
const pickPlace = (sim, list) => (list.length ? sim.rng.pick(list) : null);
const general = (sim, realm) => realm.generals.map((i) => sim.chars[i]).filter((g) => g.alive).sort((a, b) => b.martial + b.ambition - a.martial - a.ambition)[0];
const D = (key, weight, act) => ({ key, weight, act });
const w = (c, table) => Object.entries(table).reduce((t, [k, v]) => t + (c.traits.includes(k) || c.mood === k || c.creed === k ? v : 0), 0);
const cut = (s, share) => { const d = Math.round(s.pop * share); s.pop -= d; return d; };

export const DECISIONS = [
  D('purge', (c) => w(c, { paranoid: 3, tyrant: 1.5, insecure: 1.5, purge: 3 }), ({ sim, realm, c, who }) => {
    const g = general(sim, realm);
    if (!g) return null;
    const jealous = has(c, 'insecure') && !has(c, 'paranoid');
    const killed = !jealous && sim.rng.chance(0.55);
    if (killed) { kill(sim, g, 'the ruler’s suspicion'); c.tally.executions++; } else g.role = 'exile';
    realm.generals = realm.generals.filter((i) => i !== g.id);
    realm.legitimacy -= 5;
    return { title: `${fullName(c)} ${killed ? 'executes' : 'dismisses'} General ${fullName(g)}`, text: jealous ? `Jealous of the praise heaped on General ${fullName(g)}, ${who} stripped the finest commander of ${realm.name} of every office.` : `Convinced of a plot, ${who} had General ${fullName(g)} ${killed ? 'put to death' : 'driven from the realm'}. No proof was ever shown.`, effect: 'The army loses a commander; legitimacy falls' };
  }),
  D('persecute', (c) => w(c, { bigot: 4, blood: 0.5 }), ({ sim, realm, c, who, places }) => {
    const others = places.filter((s) => s.race !== realm.race);
    const s = pickPlace(sim, others);
    if (s) {
      const gone = cut(s, sim.rng.range(0.05, 0.14));
      s.unrest = Math.min(100, s.unrest + 28);
      return { title: `The ${RACES[s.race].name.toLowerCase()} of ${s.name} are persecuted`, text: `${who} ordered the ${RACES[s.race].name.toLowerCase()} of ${s.name} stripped of their rights. ${gone.toLocaleString('en-US')} fled or died.`, settlements: [s.id], importance: 3, effect: 'Heavy unrest; people lost' };
    }
    const partner = [...realm.trade].map((i) => sim.realms[i]).filter((o) => o.alive && o.race !== realm.race).sort((a, b) => a.id - b.id)[0];
    if (!partner) return null;
    realm.trade.delete(partner.id); partner.trade.delete(realm.id);
    const g = grievance(sim, partner, realm, 18, 'insult');
    const id = { title: `${realm.name} expels the merchants of ${partner.name}`, text: `${who} declared that no merchant of the ${RACES[partner.race].name.toLowerCase()} may trade in ${realm.name}, and had their stalls burned.`, realms: [realm.id, partner.id], effect: 'A trade pact ends; the other court is offended', after: (e) => { g.event = e; } };
    return id;
  }),
  D('tax', (c) => w(c, { greedy: 3, spendthrift: 1, wealth: 1 }), ({ sim, realm, who, places }) => {
    const take = Math.round(60 + realm.population * 0.0012);
    earn(sim, realm, 'tax', take); realm.corruption = Math.min(100, realm.corruption + 2);
    for (const s of places) s.unrest = Math.min(100, s.unrest + 8);
    return { title: `${realm.name} groans under a new levy`, text: `${who} laid a fresh tax on ${sim.rng.pick(['hearths', 'salt', 'windows', 'bridges', 'weddings', 'boats and carts'])} and gathered ${take.toLocaleString('en-US')} crowns.`, effect: 'Treasury up; unrest and corruption up' };
  }),
  D('largesse', (c) => w(c, { generous: 3, idealist: 1, concord: 0.4 }), ({ sim, realm, who, places }) => {
    if (realm.treasury < 140) return null;
    spend(sim, realm, 'gifts', 110); realm.legitimacy = Math.min(100, realm.legitimacy + 7);
    for (const s of places) { s.unrest *= 0.75; s.stores = Math.min(1, s.stores + 0.15); }
    return { title: `${realm.name} receives the ruler’s bounty`, text: `${who} opened the treasury, filled the town granaries and forgave old debts.`, effect: '110 crowns spent; calmer, better-fed towns' };
  }),
  D('reform', (c) => w(c, { wise: 2, just: 2.5, diligent: 2, order: 0.6 }), ({ sim, realm, who }) => {
    if (realm.corruption < 22) return null;
    const before = Math.round(realm.corruption);
    realm.corruption = Math.max(0, realm.corruption - 16); realm.legitimacy = Math.min(100, realm.legitimacy + 3);
    const angry = sim.rng.chance(0.3);
    if (angry) realm.stability -= 6;
    return { title: `${realm.name} reforms its courts`, text: `${who} dismissed bribed officials and had the laws written out anew.${angry ? ' The great families did not forgive the loss.' : ''}`, effect: `Corruption ${before} to ${Math.round(realm.corruption)}` };
  }),
  D('pilgrimage', (c) => w(c, { pious: 2.5, devout: 2, devotion: 1 }), ({ sim, realm, c, who }) => {
    const god = sim.gods[sim.religions[realm.religion].god];
    const cost = Math.min(realm.treasury, 60);
    spend(sim, realm, 'court', cost); realm.legitimacy = Math.min(100, realm.legitimacy + 8); realm.stability -= 2; c.stress = Math.max(0, c.stress - 20);
    return { title: `${fullName(c)} goes on pilgrimage`, text: `${who} left the cares of rule to walk barefoot to the oldest shrine of ${god.name}.`, effect: 'Legitimacy up; strain eased; affairs wait' };
  }),
  D('feast', (c) => w(c, { spendthrift: 2.5, alcoholic: 1.5, revel: 2 }), ({ sim, realm, c, who }) => {
    const cost = Math.round(Math.min(realm.treasury, 70 + realm.treasury * 0.2));
    if (cost < 40) return null;
    spend(sim, realm, 'festivals', cost); c.stress = Math.max(0, c.stress - 25); realm.corruption = Math.min(100, realm.corruption + 1);
    return { title: `A ruinous festival in ${realm.name}`, text: `${who} held ${sim.rng.pick(['a month of banquets', 'a tournament no one had asked for', 'a masque with a thousand lanterns', 'a hunt followed by forty nights of drinking'])}, at a cost of ${cost.toLocaleString('en-US')} crowns.`, effect: 'Treasury drained; strain eased' };
  }),
  D('decree', (c) => w(c, { maniac: 5 }), ({ sim, realm, who }) => {
    realm.stability -= 7; realm.legitimacy -= 8;
    const act = sim.rng.pick(['appointed a goose to the treasury', 'declared that the year has only ten months', 'ordered the capital’s bells hung upside down', 'declared war on the evening tide and flogged it', 'forbade anyone to be taller than the ruler indoors', 'named a favourite horse as heir to the royal gardens']);
    return { title: `A strange decree in ${realm.name}`, text: `${who} ${act}. The court did not dare to laugh.`, importance: 2, effect: 'Stability and legitimacy fall' };
  }),
  D('affair', (c) => w(c, { philanderer: 3.5 }), ({ sim, realm, c, who }) => {
    c.tally.affairs++; realm.legitimacy -= 5;
    const other = sim.rng.pick(contacts(sim, realm).filter((o) => o.race !== 'undead' && !atWar(sim, realm, o)));
    if (!other || !sim.rng.chance(0.5)) return { title: `Scandal at the court of ${fullName(c)}`, text: `The love affairs of ${who} became the talk of every tavern in ${realm.name}.`, effect: 'Legitimacy falls' };
    const g = grievance(sim, other, realm, 20, 'insult');
    return { title: `${fullName(c)} dishonours the court of ${other.name}`, text: `An affair of ${who} with a married ${sim.rng.pick(['noble', 'envoy', 'cousin of the ruler'])} of ${other.name} came to light.`, realms: [realm.id, other.id], effect: 'Legitimacy falls; the other court takes offence', after: (e) => { g.event = e; } };
  }),
  D('walls', (c) => w(c, { cautious: 2.5, timid: 2.5, paranoid: 1, guarded: 2, blood: 0.5 }), ({ sim, realm, who, places }) => {
    const s = pickPlace(sim, places.filter((p) => p.walls < 2 && p.pop > 300));
    if (!s || realm.treasury < 120) return null;
    spend(sim, realm, 'forts', 90); s.walls++; sim.version.places++;
    return { title: `New walls rise at ${s.name}`, text: `Fearing what may come, ${who} spent the year’s savings on ditches, gates and stone at ${s.name}.`, settlements: [s.id], importance: 1, effect: 'The town is harder to take' };
  }),
  D('amnesty', (c) => w(c, { merciful: 3, idealist: 0.5 }), ({ realm, who, places }) => {
    if (places.every((s) => s.unrest < 12)) return null;
    for (const s of places) s.unrest *= 0.6;
    realm.corruption = Math.min(100, realm.corruption + 2);
    return { title: `${realm.name} proclaims an amnesty`, text: `${who} emptied the gaols and pardoned those who had taken up arms. Some of the pardoned were rogues.`, effect: 'Unrest falls; a little more corruption' };
  }),
  D('executions', (c) => w(c, { cruel: 2.5, bloodthirsty: 2.5, tyrant: 2 }), ({ sim, realm, c, who, places }) => {
    const s = places.slice().sort((a, b) => b.unrest - a.unrest || a.id - b.id)[0];
    const dead = cut(s, sim.rng.range(0.008, 0.025));
    s.unrest *= 0.5; realm.legitimacy -= 7; c.tally.executions++;
    return { title: `Public executions at ${s.name}`, text: `To teach obedience, ${who} had ${Math.max(3, dead).toLocaleString('en-US')} people of ${s.name} put to death.`, settlements: [s.id], importance: 3, effect: 'The town is cowed; legitimacy falls' };
  }),
  D('relief', (c) => w(c, { idealist: 3, generous: 1, concord: 0.5, destiny: 0.5 }), ({ sim, realm, who }) => {
    if (realm.treasury < 150) return null;
    const needy = contacts(sim, realm).filter((o) => o.race !== 'undead' && !atWar(sim, realm, o) && woeOf(sim, o));
    const o = sim.rng.pick(needy);
    if (!o) return null;
    const woe = woeOf(sim, o);
    spend(sim, realm, 'gifts', 80); earn(sim, o, 'other', 60); addOpinion(sim, o, realm, 18);
    for (const s of sim.placesOf(o)) s.stores = Math.min(1, s.stores + 0.2);
    return { title: `${realm.name} sends relief to ${o.name}`, text: `Hearing of the ${woe.word} in ${o.name}, ${who} sent grain, healers and silver, asking nothing in return.`, realms: [realm.id, o.id], causes: [woe.m.event], effect: 'Warmer relations; the neighbour recovers' };
  }),
  D('quarrel', (c) => w(c, { alcoholic: 1.5, wrathful: 2.5 }), ({ sim, realm, c, who }) => {
    const o = sim.rng.pick(contacts(sim, realm).filter((q) => q.race !== 'undead' && !atWar(sim, realm, q)));
    if (!o) return null;
    const g = grievance(sim, o, realm, 18, 'insult');
    leaveAlliance(sim, realm, realm.alliance != null && realm.alliance === o.alliance ? `${fullName(c)} quarrelled with ${o.name}` : null);
    return { title: `${fullName(c)} rages at the envoys of ${o.name}`, text: `${has(c, 'alcoholic') ? 'Deep in drink' : 'In a black fury'}, ${who} hurled a cup at the ambassador of ${o.name} and had the embassy thrown out.`, realms: [realm.id, o.id], effect: 'The other court is offended', after: (e) => { g.event = e; } };
  }),
  D('neglect', (c) => w(c, { slothful: 2, melancholic: 2, gullible: 2, incompetent: 2, reclusive: 0.6 }), ({ sim, realm, c, who }) => {
    realm.corruption = Math.min(100, realm.corruption + 4); realm.stability -= 3;
    const how = has(c, 'gullible') ? 'signed over the royal revenues to a smooth-tongued adviser' : has(c, 'incompetent') ? 'issued three orders in a week, each undoing the last' : has(c, 'melancholic') ? 'would see no one for a whole season' : has(c, 'slothful') ? 'left a year of petitions unread' : 'shut the palace doors to petitioners';
    return { title: `Affairs go untended in ${realm.name}`, text: `${styled(sim, realm, c)} ${how}.`, effect: 'Corruption up; stability down' };
  }),
];

function decide(sim, realm, c, places) {
  if (sim.year - (c.decided ?? c.crowned - 3) < 6 || !sim.rng.chance(0.042 + Math.max(0, c.temper.whim) * 0.035)) return;
  const options = DECISIONS.map((d) => ({ d, v: d.weight(c) * mind.choiceBent(c, d.key) })).filter((o) => o.v > 0);
  for (let tries = 0; tries < 3 && options.length; tries++) {
    const pick = sim.rng.weighted(options, (o) => o.v);
    const out = pick.d.act({ sim, realm, c, places, who: styled(sim, realm, c) });
    if (!out) { options.splice(options.indexOf(pick), 1); continue; }
    const { effect, after, ...e } = out;
    c.decided = sim.year;
    // a heavy memory shows in what a ruler does
    const t = c.mind && mind.worst(c.mind);
    if (t && t.w <= -16 && (c.id * 7 + sim.year) % 2 === 0) e.text += ` ${c.female ? 'She' : 'He'} had not been the same since ${t.text}.`;
    const id = court(sim, realm, c, { sub: 'decision', ...e, fields: [['Character', characterLine(c)], ['Effect', effect]] });
    after?.(id);
    return;
  }
}

// ---- what the year did to a ruler ------------------------------------------------
function yearNews(sim) {
  const news = new Map();
  const of = (id) => { if (!news.has(id)) news.set(id, {}); return news.get(id); };
  const mark = (id, key, event) => { of(id)[key] = event; };
  for (let i = sim.yearStart ?? sim.events.length; i < sim.events.length; i++) {
    const e = sim.events[i], first = e.realms[0];
    if (first == null) continue;
    if (e.cat === 'war') mark(first, 'declared', i);
    else if (e.cat === 'diplomacy' && e.sub === 'tribute' && e.fields.some((f) => f[0] === 'Answer' && f[1] === 'Accepted')) mark(e.realms[1], 'tribute', i);
    else if (e.cat === 'settlement' && e.sub === 'founded') mark(first, 'founded', i);
    else if (e.sub === 'slain') mark(first, 'beasts', i);
    else if (e.sub === 'miracle') mark(first, 'miracles', i);
    else if (e.sub === 'crushed') mark(first, 'executions', i);
  }
  return { of: (id) => news.get(id) || {} };
}

function happenings(sim, realm, c, news) {
  const t = c.tally, got = { ...news.of(realm.id) };
  for (const k of ['bankrupt', 'victory', 'defeat', 'famine', 'plague', 'disaster', 'uprising', 'coup', 'scandal', 'beast', 'lastLoss', 'wonder']) {
    const m = realm.memory[k];
    if (m && m.year === sim.year) got[k] = m.event;
  }
  const lostChild = c.children.map((i) => sim.chars[i]).find((k) => !k.alive && k.died === sim.year);
  if (lostChild) { got.grief = null; got.child = lostChild; }
  for (const k of ['founded', 'beasts', 'miracles', 'tribute', 'executions']) if (k in got) t[k]++;
  if ('wonder' in got) t.wonders++;
  if ('declared' in got) t.wars++;
  if (['famine', 'plague', 'disaster', 'defeat'].some((k) => k in got)) t.calamity++;
  for (const war of sim.wars) {
    if (war.end !== sim.year || war.winner == null) continue;
    const winners = war.winner === 0 ? war.att : war.def, losers = war.winner === 0 ? war.def : war.att;
    if (winners.includes(realm.id)) {
      t.won++; got.victory ??= war.endEvent;
      t.taken += war.captured.filter((q) => q.to === realm.id && sim.settlements[q.s].realm === realm.id).length;
      t.sacked = (t.sacked || 0) + (war.sacked || []).filter((q) => q.by === realm.id).length;
      if (war.saviour === c.id) t.saved++;
    } else if (losers.includes(realm.id)) { t.lost++; got.defeat ??= war.endEvent; }
  }
  got.atWar = activeWarsOf(sim, realm).length > 0;
  t.peace = got.atWar || 'declared' in got ? 0 : t.peace + 1;
  return got;
}

const STRAIN = { bankrupt: 14, defeat: 28, lastLoss: 12, famine: 12, plague: 16, disaster: 7, uprising: 20, coup: 30, scandal: 8, beast: 10, grief: 36 };
function strain(sim, c, got, inner = 0) {
  let add = Object.entries(STRAIN).reduce((s, [k, v]) => s + (k in got ? v : 0), 0);
  // acting against one's own nature costs the most
  if ('declared' in got && has(c, 'timid', 'merciful', 'cautious', 'slothful')) add += 28;
  if (got.atWar) add += has(c, 'timid', 'merciful', 'melancholic') ? 12 : 4;
  if ('tribute' in got && has(c, 'proud', 'brave', 'wrathful')) add += 25;
  if (c.tally.peace > 8 && has(c, 'bloodthirsty')) add += 7;
  add += strainFrom(c); // ruling against the ways of one's people (ways.js)
  let ease = 6;
  if ('victory' in got) ease += 22;
  if ('wonder' in got) ease += 20;
  if (!add) ease += 4;
  if (has(c, 'alcoholic')) ease += 4;
  if (has(c, 'philanderer', 'temperate')) ease += 2;
  // what weighs on this mind in particular, more or less than on most (mind.js)
  c.stress = clamp(c.stress + add * c.temper.strain - ease + inner, 0, 150);
  if (c.mind) c.mind.stress = c.stress;
}

function take(c, k, changes, why, event) {
  if (c.traits.includes(k) || !TRAITS[k]) return false;
  const lost = c.traits.filter((o) => opposed(o, k));
  if (c.traits.length - lost.length >= 5) return false;
  c.traits = [...c.traits.filter((o) => !lost.includes(o)), k];
  changes.push({ gained: k, lost, why, event });
  return true;
}
function shed(c, k, changes, why, event) {
  if (!c.traits.includes(k)) return false;
  c.traits = c.traits.filter((o) => o !== k);
  changes.push({ gained: null, lost: [k], why, event });
  return true;
}

// [what happened, trait, chance, gained (true) or lost (false)]
const LESSONS = {
  victory: ['the taste of victory', [['timid', 0.35, false], ['insecure', 0.25, false], ['brave', 0.12], ['proud', 0.08]]],
  defeat: ['the shame of defeat', [['proud', 0.15, false], ['bloodthirsty', 0.1, false], ['insecure', 0.12], ['timid', 0.08], ['wrathful', 0.06], ['cautious', 0.08]]],
  coup: ['a plot against the throne', [['paranoid', 0.2], ['tyrant', 0.06], ['cautious', 0.05]]],
  uprising: ['the rising of the commoners', [['paranoid', 0.08], ['tyrant', 0.08], ['just', 0.05]]],
  famine: ['a year of hunger', [['generous', 0.05], ['pious', 0.04], ['melancholic', 0.04]]],
  plague: ['the plague', [['pious', 0.08], ['melancholic', 0.06], ['reclusive', 0.05]]],
  grief: ['the death of a child', [['melancholic', 0.35], ['pious', 0.1], ['alcoholic', 0.08]]],
  miracles: ['a miracle witnessed', [['pious', 0.35]]],
  wonder: ['the finishing of a great work', [['proud', 0.15], ['diligent', 0.1]]],
};

const LEARNING = 0.45; // how readily character changes
function learn(sim, realm, c, got) {
  const { rng } = sim, changes = [];
  const room = () => changes.length < 1;
  for (const [key, [why, list]] of Object.entries(LESSONS)) {
    if (!(key in got)) continue;
    for (const [k, p, gain = true] of list) if (room() && rng.chance(p * LEARNING * mind.readiness(c, k, gain)) && (gain ? take : shed)(c, k, changes, why, got[key])) break;
  }
  const old = ageShare(sim, c), years = sim.year - c.crowned;
  const maybe = (p, k, why, gain = true) => { if (room() && rng.chance(p * LEARNING * mind.readiness(c, k, gain))) (gain ? take : shed)(c, k, changes, why, null); };
  if (old > 0.82 && RACES[c.race].lifespan !== 'immortal' && breeds(c.race, 'doddering') > 0) maybe(old > 0.95 ? 0.08 : 0.025, 'doddering', 'great age');
  if (old > 0.7) { maybe(0.05, 'philanderer', 'the cooling of age', false); maybe(0.04, 'wrathful', 'the mellowing of age', false); }
  if (years >= 10) { maybe(0.018 * c.wisdom, 'wise', 'long experience of rule'); maybe(0.008, 'patient', 'long experience of rule'); }
  if (c.tally.wars >= 3) maybe(0.025, 'bloodthirsty', 'years of war');
  if (c.tally.peace >= 10) maybe(0.01, 'slothful', 'long, easy years');
  if (realm.treasury > 1600) maybe(0.02, rng.chance(0.5) ? 'greedy' : 'spendthrift', 'a bursting treasury');
  if (c.stress < 25) { maybe(0.05, 'alcoholic', 'calmer days', false); maybe(0.14, 'melancholic', 'time, which heals', false); }
  if (room() && rng.chance(0.008 * LEARNING)) { const k = pickTrait(sim, c); if (k) take(c, k, changes, 'the slow turning of character', null); }
  return changes;
}

// a ruler pushed past bearing picks up a way to cope, or loses a virtue
function breakdown(sim, realm, c) {
  const { rng } = sim, changes = [];
  c.stress = 35; c.breakdowns++; c.mood = 'broken'; c.moodSince = sim.year;
  c.deathAge = Math.max(sim.age(c) + 2, c.deathAge - Math.round(RACES[c.race].life[0] * 0.03));
  const vices = { alcoholic: 3, philanderer: 1.2, reclusive: 1.5, paranoid: 1.5, wrathful: 1.5, melancholic: 2, pious: 1, cruel: 0.8, timid: 0.8, insecure: 1, spendthrift: 0.8, maniac: c.breakdowns > 1 ? 2.5 : 0.25 };
  const k = pickTrait(sim, c, (q) => vices[q] > 0, (q) => vices[q] * mind.vice(c, q) / Math.max(0.05, TRAITS[q].weight * breeds(c.race, q) * leaning(c, TRAITS[q].lean)));
  if (!k || !take(c, k, changes, 'strain beyond bearing', null)) {
    const virtue = rng.pick(c.traits.filter((q) => TRAITS[q].kind === 'good'));
    if (virtue) shed(c, virtue, changes, 'strain beyond bearing', null);
  }
  if (c.mind) mind.broke(sim, c.mind, mind.wayOf(changes[0]?.gained));
  return changes;
}

// the hurt that those close by point to
const blamed = (c) => { const t = c.mind && mind.worst(c.mind); return t ? ` Those closest speak of ${t.text}.` : ''; };

function tellChanges(sim, realm, c, changes, broke) {
  if (!changes.length && !broke) return;
  const gained = changes.map((q) => q.gained).filter(Boolean), lost = changes.flatMap((q) => q.lost);
  const turn = [gained.length ? `has become ${listOf(gained.map(said))}` : '', lost.length ? `is no longer ${listOf(lost.map(said))}` : ''].filter(Boolean).join(' and ');
  const why = changes[0]?.why || 'strain beyond bearing';
  court(sim, realm, c, {
    sub: broke ? 'breakdown' : 'trait',
    title: broke ? `${fullName(c)} breaks under the strain` : `${fullName(c)} ${gained.length ? `${NOUNS.has(gained[0]) ? 'becomes' : 'grows'} ${listOf(gained.map(said))}` : `is no longer ${listOf(lost.map(said))}`}`,
    text: broke ? `The burdens of the crown proved too much. ${styled(sim, realm, c)} ${turn || 'withdrew from the world for a time'}.${blamed(c)}` : `After ${why}, ${styled(sim, realm, c)} ${turn}.`,
    causes: changes.map((q) => q.event), importance: broke ? 3 : gained.some((k) => TRAITS[k].cripple >= 1.4) ? 2 : 1,
    fields: [['Gained', gained.map((k) => TRAITS[k].label).join(', ')], ['Lost', lost.map((k) => TRAITS[k].label).join(', ')], ['Cause', why[0].toUpperCase() + why.slice(1)], ['Character now', characterLine(c)]].filter((f) => f[1]),
  });
}

// beliefs bend to great events
function convictions(sim, realm, c, got) {
  const turn = [['defeat', 'might', 'concord', 0.15, 'a lost war'], ['miracles', null, 'devotion', 0.4, 'a miracle'], ['victory', 'concord', 'might', 0.15, 'a war won'], ['famine', null, 'destiny', 0.04, 'the suffering of the people'], ['uprising', null, 'order', 0.15, 'a rising of the commoners']];
  for (const [key, from, to, p, why] of turn) {
    if (!(key in got) || c.creed === to || (from && c.creed !== from) || !sim.rng.chance(p)) continue;
    const old = c.creed;
    c.creed = to;
    court(sim, realm, c, { sub: 'trait', title: `${fullName(c)} embraces a new belief`, text: `After ${why}, ${styled(sim, realm, c)} gave up the creed of ${CREEDS[old].label.toLowerCase()} and now holds that “${CREEDS[to].motto.toLowerCase()}”.`, causes: [got[key]], fields: [['Old belief', CREEDS[old].label], ['New belief', CREEDS[to].label]] });
    return;
  }
}

// ---- the state machine ----------------------------------------------------------
function moodScores(sim, realm, c, got) {
  const t = c.temper, base = MOODS[c.mood].temper;
  const eager = t.war / (base.war || 1); // leaving out the colour of the present mood
  const recent = (k, y = 4) => (sim.recall(realm, k, y) ? 1 : 0);
  const is = (...k) => (has(c, ...k) ? 1 : 0), holds = (k) => (c.creed === k ? 1 : 0);
  return {
    steady: 1.25 + is('wise', 'just', 'patient', 'temperate') * 0.3,
    warlike: (eager - 1) * 1.4 + c.ambition * 0.8 + holds('might') * 0.5 + recent('victory') * 0.4 - realm.exhaustion / 22 - c.stress / 220,
    guarded: (1 - eager) * 1.2 + recent('defeat') * 0.9 + recent('lastLoss', 2) * 0.4 + (got.atWar && eager < 0.9 ? 0.6 : 0) + is('cautious', 'timid') * 0.5 + 0.25,
    devout: c.piety * 1.1 + is('pious') * 0.7 + holds('devotion') * 0.5 + recent('plague') * 0.4 + recent('miracle', 8) * 0.6 - 0.2,
    builder: is('diligent') * 0.7 + holds('glory') * 0.7 + (realm.treasury > 500 ? 0.5 : 0) + c.ambition * 0.3 + 0.1,
    revel: is('alcoholic', 'philanderer') * 0.8 + is('spendthrift', 'slothful') * 0.6 + (got.atWar ? 0 : 0.2) + c.stress / 250,
    purge: is('paranoid') * 1.1 + is('tyrant') * 0.6 + is('insecure') * 0.3 + recent('coup', 6) * 0.9 + recent('uprising') * 0.4,
  };
}

function shiftMood(sim, realm, c, got) {
  const held = sim.year - c.moodSince;
  if (c.mood === 'broken' && held < 3) return;
  const urgent = 'defeat' in got || 'coup' in got || ('declared' in got);
  if (c.mood !== 'broken' && held < 3 && !urgent) return;
  const scores = moodScores(sim, realm, c, got);
  const noise = 0.25 + Math.max(0, c.temper.whim) * 0.8;
  let best = 'steady', top = -Infinity;
  for (const [k, v] of Object.entries(scores)) { const s = v + sim.rng.range(0, noise); if (s > top) { top = s; best = k; } }
  if (c.mood !== 'broken' && best !== c.mood && top < (scores[c.mood] ?? 0) + 0.3) return;
  if (best !== c.mood) { c.mood = best; c.moodSince = sim.year; }
}

// ---- nicknames -------------------------------------------------------------------
// the share of rulers who can earn a name of each rank
const MEMORABLE = [0, 0.06, 0.12, 0.2, 0.45, 0.6, 0.55];
function christen(sim, realm, c, chance, after = false) {
  const rank = c.epithet?.rank || 0;
  const t = { ...c.tally, reign: sim.year - c.crowned, stability: realm.stability, ageShare: ageShare(sim, c) };
  const due = EPITHETS.filter((e) => e.rank > rank && c.renown < MEMORABLE[e.rank] && e.when(c, t));
  if (!due.length || !sim.rng.chance(chance)) return;
  const e = due.reduce((a, b) => (b.rank > a.rank ? b : a));
  const taken = new Set(realm.rulers.map((i) => sim.chars[i]).filter((k) => k !== c && k.name === c.name && k.epithet).map((k) => k.epithet.text));
  const free = e.names.filter((n) => !taken.has(n));
  if (!free.length) return;
  const before = fullName(c);
  if (c.epithet) (c.formerly ||= []).push(c.epithet.text);
  c.epithet = { text: sim.rng.pick(free), rank: e.rank, year: sim.year, why: e.why };
  court(sim, realm, c, {
    sub: 'epithet', who: before, title: `${before} is called “${c.epithet.text}”`,
    text: after ? `After the end of the reign, the chroniclers of ${realm.name} named ${before} “${c.epithet.text}”, remembering ${e.why}.` : `For ${e.why}, the people of ${realm.name} have begun to call ${before} “${c.epithet.text}”.`,
    importance: e.rank >= 4 ? 3 : 2, fields: [['Known from now as', fullName(c)], ['Earned by', e.why[0].toUpperCase() + e.why.slice(1)]],
  });
}

// ---- forced abdication ------------------------------------------------------------
// crowns that pass by blood and sacred offices held for life can be forced; tribes settle it by challenge
export const canBeForced = (realm) => realm.race !== 'undead' && !realm.horde && (!!GOVS[realm.gov].hereditary || realm.gov === 'Theocracy' || !!GOVS[realm.gov].trial);

function pressure(sim, realm, c) {
  const load = cripple(c);
  if (load < 3.2) return 0;
  const discontent = Math.max(0, 62 - realm.legitimacy) / 40 + Math.max(0, 58 - realm.stability) / 40 + (sim.recall(realm, 'defeat', 5) ? 0.4 : 0) + (sim.recall(realm, 'uprising', 5) ? 0.3 : 0);
  return Math.min(0.2, 0.012 * (load - 2.4) * (0.4 + discontent));
}

function heirFor(sim, realm, c) {
  if (!GOVS[realm.gov].hereditary) return { next: newCharacter(sim, realm.race, { realm: realm.id }), how: 'chosen by the clergy' };
  const kids = c.children.map((i) => sim.chars[i]).filter((k) => k.alive && !k.kidnapped).sort((a, b) => a.born - b.born);
  const adult = kids.find((k) => !isChild(sim, k) && !(k.traits && cripple(k) >= 3));
  if (adult) return { next: adult, how: `the ${adult.female ? 'daughter' : 'son'} of the old ruler` };
  const child = kids.find((k) => isChild(sim, k));
  if (child) return { next: child, how: 'a child, for whom regents will rule', young: true };
  return { next: newCharacter(sim, realm.race, { realm: realm.id, house: c.house }), how: 'a kinsman of the same house' };
}

function install(sim, realm, c) {
  const heir = heirFor(sim, realm, c);
  crown(sim, realm, heir.next);
  realm.legitimacy = heir.young ? 42 : 56; realm.stability = clamp(realm.stability - (heir.young ? 6 : 2), 0, 100); realm.corruption *= 0.8;
  return heir;
}

function forced(sim, realm, c) {
  const { rng } = sim;
  if (!canBeForced(realm) || c.council || isChild(sim, c) || sim.year - c.crowned < 2 || sim.year - (c.challenged ?? -99) < 8) return false;
  if (!rng.chance(pressure(sim, realm, c))) return false;
  if (ruledByStrength(realm)) return challenge(sim, realm, c);
  c.challenged = sim.year;
  const faults = c.traits.filter((k) => TRAITS[k].cripple >= 0.7).sort((a, b) => TRAITS[b].cripple - TRAITS[a].cripple).map(said);
  const charge = faults.length ? `a ruler they called ${listOf(faults)}` : 'a ruler no longer fit to rule';
  const recent = c.record.filter((i) => sim.events[i].sub !== 'epithet' && sim.year - sim.events[i].year <= 10).slice(-3);
  const causes = [...sim.causesOf(realm, ['defeat', 'uprising', 'scandal', 'famine'], 8), ...recent];
  const old = styled(sim, realm, c), oldName = fullName(c);
  const incapable = has(c, 'doddering', 'incompetent', 'maniac');
  const hasHeir = c.children.some((i) => sim.chars[i].alive && !sim.chars[i].kidnapped && !isChild(sim, sim.chars[i]));
  const base = { cat: 'politics', realms: [realm.id], causes, importance: 4 };

  // an incapable ruler may keep the name while others hold the power
  if (incapable && !hasHeir && rng.chance(0.55)) {
    c.council = true;
    realm.stability = clamp(realm.stability + 6, 0, 100); realm.legitimacy = clamp(realm.legitimacy + 6, 0, 100);
    const id = noted(c, sim.log({ ...base, sub: 'council', importance: 3, title: `A council takes power in ${realm.name}`, text: `The great of ${realm.name} would not unseat ${old}, but neither would they obey ${charge}. A council now rules in the crowned head’s name.`, fields: [['Ruler', oldName], ['Complaint', faults.join(', ')], ['Outcome', 'The ruler keeps the title and loses the power']] }));
    sim.remember(realm, 'council', id);
    return true;
  }

  const resist = clamp(0.2 + (has(c, 'proud') ? 0.25 : 0) + (has(c, 'stubborn') ? 0.25 : 0) + (has(c, 'tyrant') ? 0.3 : 0) + (has(c, 'wrathful', 'bloodthirsty') ? 0.15 : 0) - (has(c, 'timid', 'melancholic') ? 0.3 : 0), 0.03, 0.9);
  if (!rng.chance(resist)) {
    c.role = 'abdicated'; sim.retired.push(c.id);
    const heir = install(sim, realm, c);
    const id = noted(c, sim.log({ ...base, sub: 'abdication', title: `${oldName} is forced to abdicate`, text: `The lords of ${realm.name} laid their complaint before ${old}: they would not serve ${charge}. With no one left to stand beside the throne, it was given up to ${fullName(heir.next)}, ${heir.how}.`, fields: [['Gave up the throne', oldName], ['Complaint', faults.join(', ')], ['Manner', 'Abdication under pressure'], ['Successor', fullName(heir.next)]] }));
    sim.remember(realm, 'succession', id);
    return true;
  }
  const p = clamp(0.5 + (52 - realm.legitimacy) / 110 + (cripple(c) - 3) * 0.05, 0.15, 0.85);
  if (rng.chance(p)) {
    const places = sim.placesOf(realm);
    const escapes = places.length >= 4 && rng.chance(0.22);
    const killed = !escapes && rng.chance(0.2);
    if (killed) kill(sim, c, 'the hands of those who deposed them'); else { c.role = 'deposed'; if (!escapes) sim.retired.push(c.id); }
    const heir = install(sim, realm, c);
    const id = noted(c, sim.log({ ...base, sub: 'abdication', title: `${oldName} is dragged from the throne`, text: `${old} refused to step down. The lords of ${realm.name} would not serve ${charge}; they seized the palace and ${killed ? 'the old ruler did not survive it' : escapes ? 'the old ruler fled to the provinces' : 'locked the old ruler away'}. ${fullName(heir.next)}, ${heir.how}, now holds the crown.`, fields: [['Deposed', oldName], ['Complaint', faults.join(', ')], ['Manner', 'Deposed by force'], ['Fate', killed ? 'Killed' : escapes ? 'Fled and fought on' : 'Imprisoned'], ['Successor', fullName(heir.next)]] }));
    sim.remember(realm, 'succession', id);
    if (escapes) splinter(sim, realm, [c], id, 'the quarrel over the deposition');
    return true;
  }
  c.tally.executions++; realm.legitimacy -= 5; realm.stability -= 8;
  const changes = [];
  take(c, 'paranoid', changes, 'a plot against the throne', null);
  compose(c);
  const id = noted(c, sim.log({ ...base, sub: 'abdication', importance: 3, title: `${oldName} crushes the lords who demanded abdication`, text: `The lords of ${realm.name} called on ${old} to step down, saying they would not serve ${charge}. The ruler struck first, and their leaders went to the block.`, fields: [['Ruler', oldName], ['Complaint', faults.join(', ')], ['Manner', 'Demand refused'], ['Outcome', 'The plotters were executed']] }));
  sim.remember(realm, 'coup', id);
  tellChanges(sim, realm, c, changes);
  return false;
}

// ---- one year at court -----------------------------------------------------------
export function reign(sim) {
  const news = yearNews(sim);
  // those who gave up a throne live out their days
  sim.retired = sim.retired.filter((id) => {
    const c = sim.chars[id];
    if (c.alive && sim.age(c) >= c.deathAge) kill(sim, c, 'old age');
    return c.alive;
  });
  for (const realm of sim.aliveRealms()) {
    const c = sim.ruler(realm);
    const before = realm.reigning != null ? sim.chars[realm.reigning] : null;
    realm.reigning = c ? c.id : null;
    // whoever left the throne alive (voted out, exiled, deposed) still grows old and dies
    if (before && before !== c && before.alive && before.role !== 'ruler' && !sim.retired.includes(before.id)) sim.retired.push(before.id);
    // posterity names the one who has just left the throne
    if (before && before !== c && before.tally && realm.race !== 'undead' && !before.epithet) christen(sim, realm, before, 0.25, true);
    if (!c || !c.alive || !c.traits) continue;
    if (!before || before !== c) {
      const e = sim.events.slice(sim.yearStart ?? sim.events.length).find((q) => (q.cat === 'politics' || q.cat === 'rise') && q.realms.includes(realm.id));
      if (e && !e.fields.some((f) => f[0] === 'Character of the new ruler')) e.fields.push(['Character of the new ruler', characterLine(c)]);
    }
    if (realm.race === 'undead') continue;
    if (c.young) {
      if (isChild(sim, c)) continue;
      c.young = false;
      court(sim, realm, c, { sub: 'trait', title: `${fullName(c)} comes of age`, text: `The regents of ${realm.name} stepped aside, and ${styled(sim, realm, c)} began to rule in person.`, fields: [['Character', characterLine(c)]] });
    }
    const got = happenings(sim, realm, c, news);
    const fixed = !!sim.forceTraits;
    if (!fixed) {
      strain(sim, c, got, mind.ruling(sim, realm, c, got));
      const broke = c.stress >= 100;
      const changes = broke ? breakdown(sim, realm, c) : learn(sim, realm, c, got);
      if (changes.length || broke) compose(c);
      for (const q of changes) { if (q.gained) mind.shaped(c, q.gained, true); for (const k of q.lost) mind.shaped(c, k, false); }
      tellChanges(sim, realm, c, changes, broke);
      convictions(sim, realm, c, got);
    }
    shiftMood(sim, realm, c, got);
    compose(c);
    if (!fixed && forced(sim, realm, c)) continue;
    christen(sim, realm, c, 0.14);
    const places = sim.placesOf(realm);
    if (places.length && !c.council && !c.captive) decide(sim, realm, c, places);
    realm.stability = clamp(realm.stability, 0, 100); realm.legitimacy = clamp(realm.legitimacy, 0, 100);
  }
}
