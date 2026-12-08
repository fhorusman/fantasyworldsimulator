// The chronicle's voice. The simulation writes dry records ("X declared war upon Y. The cause: ...").
// This layer wraps a record in a reaction (a lead) and in the words of the people it touched, so the history reads
// as a story: what the event did to them, and what each side said about it.
//
// What a story is made of
// - Lead: one line of narration, chosen by the size of the event (small, notable, grave, epic).
// - Voices: up to two spoken lines. A record with two sides (war, battle, raid, tribute, uprising) gets one voice from
//   each: the one who did it (the actor, or the victor) and the one it was done to (the victim, or the vanquished).
//   Others get a witness. Speakers are named by who they are and which side they stand on ("A farmer of Hartefield
//   wept: ...", "The Archduchess roared at the gathered court: ...").
// - The dry record stays whole in the middle, and is kept as `plain` on the event.
// - The speaker is anyone: ruler, noble, general, soldier, priest, merchant, peasant, elder, child, rebel, raider.
//   A ruler's words follow their temper (fury, cold, soft) from their traits.
//
// Rules for this file
// - Words only. It never draws from `sim.rng` and never changes the simulation, so the same seed gives the same
//   history with or without it (`test/voice.mjs` checks this). Choices come from a hash of the seed and the record's
//   number.
// - A line is not used again until most of the others in its pool have been (a window of recent lines is kept).
// - To add words, see `voice-lines.js`. To cover a new kind of record, add it to `classify`.
import { hash2, hashStr } from '../core/rng.js';
import { titleFor, fullName } from './realms.js';
import { traitsOf } from './herotraits.js';
import { RACES } from './defs.js';
import { holder, handFull, handName } from './hands.js';
import { FACT_SAYS, FACT_TAILS, FACT_LEADS, FACT_LEAD_SIZE, FACT_WAR, CHRONICLE, FACT_OWN, HEAT } from './voice-facts.js';
import { ROLES, TONES, RULER_SAYS, FAMILIES, WAR, WAR_GENERIC, TEMPLATES, MOOD_TONE, LEAD_TEMPLATES, PERSONA_TONES, VALENCE, FAMILY_VALENCE, STATE_SAYS, SUB_VALENCE } from './voice-lines.js';

export const VOICE = { on: true };
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// ---- the temper of a ruler ----------------------------------------------------------------------
const MOOD_OF_TRAIT = {
  wrathful: 'fury', bloodthirsty: 'fury', tyrant: 'fury', cruel: 'fury', proud: 'fury', brave: 'fury', maniac: 'fury', insecure: 'fury', corrupted: 'fury',
  merciful: 'soft', timid: 'soft', melancholic: 'soft', pious: 'soft', idealist: 'soft', generous: 'soft', doddering: 'soft', temperate: 'soft',
  cunning: 'cold', shrewd: 'cold', greedy: 'cold', ambitious: 'cold', cautious: 'cold', wise: 'cold', patient: 'cold', just: 'cold', paranoid: 'cold', thrifty: 'cold', stubborn: 'cold', diligent: 'cold',
};
function moodOf(sim, realmId) {
  const r = realmId != null ? sim.realms[realmId] : null;
  const c = r ? sim.ruler(r) : null;
  for (const k of c?.traits || []) if (MOOD_OF_TRAIT[k]) return MOOD_OF_TRAIT[k];
  return 'cold';
}

// ---- which family of words a record belongs to ---------------------------------------------------
const DISASTER = { 'fire-start': 'wildfire', 'fire-out': 'wildfire', 'fire-neglect': 'wildfire', 'fire-end': 'wildfire', smoke: 'wildfire', 'smoke-end': 'wildfire', heatwave: 'drought', 'heat-end': 'drought', thaw: 'flood' };
const UNREST = new Set(['uprising', 'crushed', 'coup', 'civilwar', 'independence', 'challenge']);
const BURDEN = new Set(['tax', 'default', 'debase', 'bankrupt', 'brigands', 'captive', 'ransom']);
const HOSTILE = new Set(['mockery', 'tribute', 'insult', 'broken', 'protest', 'reparations', 'protection-end']);
const BONDAGE = new Set(['slavetrade', 'revolt', 'revolt-end', 'revolt-turn', 'crush', 'abolition']);
const BEAST = new Set(['beast-raid', 'rampage']);
const WAYS_SUBS = new Set(['forbidding', 'against-ways', 'absorbed']); // stage 39: they have their own words
const HERO_GROUP = {};
for (const [g, list] of Object.entries({
  deed: ['hero-deed'], call: ['hero-called'], war: ['hero-raid', 'duel', 'hero-duel', 'epic', 'retreat', 'sacrifice', 'guard'],
  loss: ['hero-death', 'hero-fall', 'companion-fell', 'parting', 'betrayal', 'backstab', 'sabotage', 'assassin', 'assassin-saved', 'assassin-after', 'hero-captive', 'hero-captive-death', 'breaking', 'child-strikes', 'child-turns', 'unmasked'],
  love: ['romance', 'sworn-hearts', 'harem', 'harem-broken', 'heart-rivals', 'heart-split'],
  bond: ['companion', 'heroes-friend', 'heroes-party', 'heroes-rival', 'heroes-enemy', 'hero-meeting', 'party-split', 'summit'],
  trial: ['trial', 'redemption', 'redemption-refused'], end: ['hero-crowned', 'hero-freed', 'disguise'],
})) for (const k of list) HERO_GROUP[k] = g;
const DREAD_GROUP = {};
for (const [g, list] of Object.entries({
  war: ['war', 'war-won', 'battle', 'camp', 'move', 'castle'], corrupt: ['corruption', 'cult', 'courts', 'stain', 'renegade'],
  birth: ['birth'], succeeded: ['succeeded'], general: ['general'], cannibal: ['cannibal'], kin: ['dynasty', 'consort', 'brood-after'], plot: ['assassin-sent', 'coup', 'rumour', 'surfaced', 'woke', 'sin-known', 'shunned', 'handover'],
})) for (const k of list) DREAD_GROUP[k] = g;
const RELIEF = new Set(['freed', 'repelled', 'celebration', 'fading', 'fall', 'denial-ends', 'proof']);
const HUNT = new Set(['failed-hunt', 'conquest', 'rampage-end', 'return']);
// families whose people all belong to one realm (the one the record names first)
const ONE_REALM = new Set(['relief', 'disaster', 'beast', 'lore', 'hunt', 'court', 'burden', 'boon', 'market', 'bondage', 'faith', 'settle', 'fall', 'rise', 'gossip', 'wonder', 'outlaw', 'dread', 'hero', 'plain']);
// families where the event is never grander than "notable" unless the record says it is important
const HARD = new Set(['battle', 'raid', 'hostile', 'unrest', 'burden', 'bondage', 'war', 'peace']);
const QUIET = new Set(['gossip', 'boon', 'market', 'faith', 'settle', 'rise', 'plain', 'court']);

function classify(e) {
  const c = e.cat, s = e.sub;
  switch (c) {
    case 'war': return { fam: 'war', keys: ['war'] };
    case 'peace': return { fam: 'peace', keys: ['peace'] };
    case 'battle': return s === 'raid' ? { fam: 'raid', keys: ['raid'] } : { fam: 'battle', keys: ['battle'] };
    case 'lawless': return s === 'raid' ? { fam: 'raid', keys: ['raid'] } : { fam: 'outlaw', keys: ['outlaw'] };
    case 'monster': return s === 'den-raid' ? { fam: 'beast', keys: ['beast:den', 'beast'] } : BEAST.has(s) ? { fam: 'beast', keys: ['beast'] } : HUNT.has(s) ? { fam: 'hunt', keys: ['hunt'] } : { fam: 'lore', keys: ['lore'] };
    case 'stampede': return { fam: 'beast', keys: ['beast:stampede', 'beast'] };
    case 'disaster': { const k = DISASTER[s] || s; return { fam: 'disaster', keys: [`disaster:${k}`, 'disaster'] }; }
    case 'politics': if (WAYS_SUBS.has(s)) return { fam: 'court', keys: [`court:${s}`] };
      return UNREST.has(s) ? { fam: 'unrest', keys: ['unrest'] } : { fam: 'court', keys: [`court:${s}`, 'court'] };
    case 'economy': return BURDEN.has(s) ? { fam: 'burden', keys: ['burden'] } : { fam: 'boon', keys: ['boon'] };
    case 'diplomacy': return HOSTILE.has(s) ? { fam: 'hostile', keys: ['hostile'] } : { fam: 'friendly', keys: ['friendly'] };
    case 'trade': return BONDAGE.has(s) ? { fam: 'bondage', keys: ['bondage'] } : { fam: 'market', keys: ['market'] };
    case 'religion': {
      const t = e.title || '', k = s === 'festival' ? 'festival' : s === 'mission' ? 'mission' : s === 'martyr' ? 'martyr' : s === 'purge' ? 'purge' : s === 'ascent' ? 'ascent' : s === 'pilgrimage' ? 'pilgrimage' : s === 'heresy' ? 'heresy' : s === 'trial' ? (/burned/.test(t) ? 'trial-death' : 'trial') : s === 'prophet' ? (e.fields?.some((f) => f[0] === 'Vision' && /No god/.test(f[1])) ? 'prophet-false' : 'prophet') : s === 'rite' ? 'rite' : s === 'taboo' ? 'taboo' : s === 'omen' ? (/comes true/.test(t) ? 'omen-true' : /passes/.test(t) ? 'omen-false' : 'omen') : s === 'age' ? 'age-turn' : s === 'outer' ? (/falls into|drowned tower|share a nightmare/.test(t) ? 'outer-sign' : /gathers the whisperers|broken at/.test(t) ? 'outer-cult' : /is sealed|is delayed/.test(t) ? 'outer-seal' : /stars align/.test(t) ? 'outer-calamity' : /stars pass/.test(t) ? 'outer-pass' : 'outer-cost') : s === 'prophecy' ? (/comes true/.test(t) ? 'prophecy-true' : /nothing/.test(t) ? 'prophecy-false' : /put to death/.test(t) ? 'prophecy-silenced' : 'prophecy-spoken') : s === 'sacred' ? (/slain/.test(t) ? 'beast-slain' : 'beast-sacred') : s === 'saint' ? (/venerated/.test(t) ? 'saint-acclaim' : /miracle/.test(t) ? 'saint-miracle' : /named a saint/.test(t) ? 'saint-canon' : /feast/.test(t) ? 'saint-feast' : /ascends/.test(t) ? 'saint-ascend' : 'saint-lost') : s === 'cult' ? (/gathers/.test(t) ? 'cult-found' : /joins/.test(t) ? 'cult-join' : /exposed|shelters/.test(t) ? 'cult-exposed' : /crushed|scatters/.test(t) ? 'cult-crushed' : /overthrown/.test(t) ? 'cult-fall' : 'cult-rule') : s === 'tie' ? (/weds/.test(t) ? 'tie-wed' : /duel/.test(t) ? 'tie-duel' : /killed in a blood feud/.test(t) ? 'tie-feud' : /reconciled|repays|make peace/.test(t) ? 'tie-peace' : /shelters/.test(t) ? 'tie-shelter' : 'tie-broken') : s === 'clergy' ? (/chooses/.test(t) ? 'clergy-new' : /scattered/.test(t) ? 'order-end' : 'order-sworn') : s === 'shrine' ? (/falls/.test(t) ? 'shrine-fell' : 'shrine-back') : s === 'relic' ? (/stolen|carried off|destroyed/.test(t) ? 'relic-lost' : /fake/.test(t) ? 'relic-fake' : 'relic-found') : /adopts/.test(t) ? 'adopt' : 'schism';
      return { fam: 'faith', keys: [`faith:${k}`] };
    }
    case 'settlement': return s === 'depleted' ? { fam: 'fall', keys: ['fall'] } : { fam: 'settle', keys: ['settle'] };
    case 'fall': return { fam: 'fall', keys: ['fall'] };
    case 'rise': return { fam: 'rise', keys: ['rise'] };
    case 'court': return { fam: 'gossip', keys: FAMILIES[`gossip:${s}`] ? [`gossip:${s}`, 'gossip'] : ['gossip'] };
    case 'craft': case 'legend': return s === 'miracle' && c === 'legend' ? { fam: 'faith', keys: ['faith:miracle'] } : { fam: 'wonder', keys: ['wonder'] };
    case 'demon': return RELIEF.has(s) ? { fam: 'relief', keys: ['relief'] } : { fam: 'dread', keys: DREAD_GROUP[s] ? [`dread:${DREAD_GROUP[s]}`, 'dread'] : ['dread'] };
    case 'hero': return { fam: 'hero', keys: HERO_GROUP[s] ? [`hero:${HERO_GROUP[s]}`] : ['hero'] };
    default: return { fam: 'plain', keys: ['plain'] };
  }
}

// ---- what the event is, in a few words ("the flood"), so general lines can name it ---------------------------------
const WHAT_FAM = { disaster: 'the disaster', battle: 'the battle', raid: 'the raid', beast: 'the beast’s attack', hunt: 'the hunt', lore: 'the rumour', war: 'the war', peace: 'the peace', unrest: 'the uprising', court: 'the change at court', burden: 'the burden', boon: 'the good news', hostile: 'the quarrel', friendly: 'the accord', market: 'the new rule', bondage: 'the trade in bondsmen', faith: 'the rite', settle: 'the new town', fall: 'the fall', rise: 'the new realm', gossip: 'the news from court', wonder: 'the wonder', outlaw: 'the outlaws', dread: 'the shadow', hero: 'the hero’s deed', relief: 'the deliverance', plain: 'the event' };
const WHAT_SUB = {
  'mind-break': 'the breaking', wound: 'the maiming', changed: 'the change', unveiled: 'the unveiling', 'scar-name': 'the new name', mockery: 'the jest', wildfire: 'the fire', earthquake: 'the quake', drought: 'the drought', hurricane: 'the storm', winter: 'the winter', flood: 'the flood', tsunami: 'the great wave', eruption: 'the eruption', famine: 'the famine', plague: 'the sickness', rift: 'the rift',
  'fire-start': 'the fire', 'fire-out': 'the fire', Siege: 'the siege', 'Fortress siege': 'the siege', 'Sea battle': 'the sea fight', 'Aerial battle': 'the fight in the sky', 'Coastal landing': 'the landing', 'Undersea battle': 'the fight beneath the waves', clash: 'the border clash', 'River crossing': 'the crossing',
  tax: 'the new tax', relief: 'the lighter dues', festival: 'the festival', works: 'the new works', road: 'the new road', bankrupt: 'the empty treasury', default: 'the default', debase: 'the debased coin', ransom: 'the ransom', captive: 'the capture', brigands: 'the robbers on the roads', recovery: 'the recovery',
  tribute: 'the tribute', insult: 'the insult', gift: 'the gift', alliance: 'the alliance', broken: 'the broken pact', trade: 'the trade pact', marriage: 'the marriage', gathering: 'the gathering', election: 'the election', succession: 'the new reign', uprising: 'the uprising', crushed: 'the crushed rising', coup: 'the coup', independence: 'the breakaway', regency: 'the regency', abdication: 'the abdication', corruption: 'the rot at court', crisis: 'the crisis', forbidding: 'the ban', 'against-ways': 'the quarrel over the old ways', absorbed: 'the passing of the old ways',
  martyr: 'the martyrdom', schism: 'the schism', mission: 'the mission', purge: 'the purge', founded: 'the new settlement', post: 'the frontier post', city: 'the city’s growth', fort: 'the new fort', slavetrade: 'the slave market', revolt: 'the revolt', abolition: 'the abolition', guild: 'the guild', grain: 'the grain shipment', salt: 'the salt shortage', embargo: 'the embargo',
  hatch: 'the hatching', curse: 'the curse', report: 'the news of the beast', rampage: 'the rampage', 'beast-raid': 'the beast’s attack', 'den-raid': 'the attack of the dens', stampede: 'the stampede', trait: 'the ruler’s change', decision: 'the ruler’s decree', epithet: 'the new name', breakdown: 'the ruler’s breakdown',
  'hero-deed': 'the hero’s deed', romance: 'the romance', trial: 'the trial', epic: 'the epic', freed: 'the freeing', repelled: 'the repelled host', corruption2: 'the corruption',
};
const whatOf = (e, cls) => (e.cat === 'war' ? 'the war' : /comes? of age/i.test(e.title || '') ? 'the coming of age' : WHAT_SUB[e.sub] || WHAT_FAM[cls.fam] || 'the event');
const fillWhat = (s, what) => s.replace(/\{What\}/g, cap(what)).replace(/\{what\}/g, what);

// ---- who is who ------------------------------------------------------------------------------------
// actor: who did it, or won. victim: who it was done to, or lost. witness: someone who saw.
function sides(e, fam) {
  const v = e.voice || {}, R = e.realms || [];
  if (ONE_REALM.has(fam)) return { actor: R[0], victim: R[0], witness: R[0] };
  let actor = v.actor ?? v.winner ?? R[0], victim = v.foe ?? v.loser ?? R[1];
  if (fam === 'hostile' && (e.sub === 'insult' || /refuses/.test(e.title || ''))) [actor, victim] = [R[1], R[0]]; // the insulted, and the demander, are the first named
  if (fam === 'unrest') { victim = R[0]; actor = null; } // the crown, and rebels who belong to no realm
  if (fam === 'raid' && R.length < 2) { victim = R[0]; actor = null; }
  return { actor, victim, witness: R[0] };
}

// ---- the speaker: status, personality and state, as tags ------------------------------------------------------
function rulerTags(sim, realm, c) {
  const t = new Set([moodOfChar(c), ...(c.traits || [])]);
  if (c.mood) t.add(c.mood);
  if (c.creed) t.add(c.creed);
  if ((c.stress || 0) >= 20) t.add('strained');
  const life = RACES[realm.race]?.life?.[0] || 60, age = sim.age(c);
  if (age > life * 0.8) t.add('old'); else if (age < (RACES[realm.race]?.adult || 16) + 10) t.add('young');
  return t;
}
function moodOfChar(c) { for (const k of c?.traits || []) if (MOOD_OF_TRAIT[k]) return MOOD_OF_TRAIT[k]; return 'cold'; }
function heroTags(h) {
  const t = new Set([h.nature, h.belief, h.status, ...traitsOf(h).map((x) => x.key)]);
  if ((h.renown || 0) >= 20) t.add('renowned'); else if ((h.renown || 0) < 4) t.add('novice');
  if (h.allies?.length) t.add('allied'); else t.add('alone');
  return t;
}
// the hero a record is about: the one whose name comes first in its title (or its text)
function findHero(sim, e) {
  const heroes = sim.demon?.heroes;
  if (!heroes?.length) return null;
  let best = null, at = Infinity;
  for (const h of heroes) {
    const c = sim.chars[h.ch];
    if (!c) continue;
    const name = fullName(c);
    let i = (e.title || '').indexOf(name);
    if (i < 0) { i = (e.text || '').indexOf(name); if (i >= 0) i += 1000; }
    if (i >= 0 && i < at) { best = h; at = i; }
  }
  return best;
}
// which kind of hero record this is: by what the record says happened, never by the cast alone
function heroKind(e, h) {
  const s = e.sub, t = `${e.title || ''}`;
  if (s === 'epic') {
    const end = h?.end;
    if (['victory', 'shared'].includes(end)) return 'epic-bright';
    if (['victory-death', 'peace'].includes(end)) return 'epic-bitter';
    if (['corruption', 'fallen', 'succession', 'backstab'].includes(end)) return 'epic-fallen';
    return 'epic-grim';
  }
  if (s === 'duel') return /beaten/.test(t) ? 'defeat' : /brings down/.test(t) ? 'triumph' : 'war';
  if (s === 'retreat') return 'defeat';
  if (s === 'hero-death') return 'death';
  if (s === 'hero-captive') return 'captive';
  if (s === 'hero-captive-death') return 'death';
  if (s === 'hero-fall') return /taken/.test(t) ? 'captive' : 'fallen';
  if (s === 'hero-crowned' || s === 'hero-freed') return 'triumph';
  return HERO_GROUP[s] || null;
}
const DEAD = new Set(['slain', 'faded']);
const subset = (tags, have) => tags.every((x) => have.has(x));

// ---- how big it was ----------------------------------------------------------------------------------
const num = (s) => Number(String(s).replace(/,/g, ''));
function toll(text) {
  const m = /(\d[\d,]*)(?:\s+\w+){0,2}?\s+(?:died|dead|perished|were killed|were slain|lost their lives|starved|had died)/.exec(text || '');
  return m ? num(m[1]) : null;
}
const tollWord = (n) => (n < 20 ? 'a handful' : n < 40 ? 'a few dozen' : n < 150 ? 'scores' : n < 600 ? 'hundreds' : n < 2000 ? 'many hundreds' : n < 8000 ? 'thousands' : 'tens of thousands');
const deathTier = (n) => (n == null ? 0 : n < 30 ? 0 : n < 200 ? 1 : n < 1500 ? 2 : 3);

function magnitude(e, cls, n) {
  const imp = [0, 0, 0, 1, 2, 3][Math.min(5, Math.max(1, e.importance || 2))];
  if (cls.fam === 'war') return e.sub === 'great' ? 3 : 2;
  if (cls.fam === 'battle') {
    const m = /(\d[\d,]*) warriors against (\d[\d,]*) defenders/.exec(e.text || '');
    const size = m ? num(m[1]) + num(m[2]) : 0;
    return Math.max(size < 400 ? 0 : size < 1500 ? 1 : size < 5000 ? 2 : 3, deathTier(n), Math.max(0, imp - 1));
  }
  let t = Math.max(imp, deathTier(n));
  if (QUIET.has(cls.fam)) t = Math.min(t, e.importance >= 4 ? 3 : 1);
  return t;
}

// ---- choosing -----------------------------------------------------------------------------------------
const SEED = new WeakMap();
const seedOf = (sim) => { let s = SEED.get(sim); if (s == null) { s = hashStr(String(sim.world.seed)); SEED.set(sim, s); } return s; };
const roll = (sim, salt, key) => hash2(seedOf(sim), sim.events.length * 16 + salt, hashStr(key)) / 4294967296;

// Picks from a list, skipping what was said lately for the same memo key. The window is most of the list.
function choose(sim, memoKey, salt, list) {
  if (!list.length) return null;
  const memo = sim._voiceMemo || (sim._voiceMemo = new Map());
  const recent = memo.get(memoKey) || [];
  const fresh = list.filter((x) => !recent.includes(x));
  const pool = fresh.length ? fresh : list;
  const x = pool[hash2(seedOf(sim), sim.events.length * 16 + salt, hashStr(memoKey)) % pool.length];
  const keep = Math.max(1, Math.min(16, new Set(list).size - 1));
  memo.set(memoKey, [...recent, x].slice(-keep));
  return x;
}

const parsed = new Map();
function parse(raw) {
  let p = parsed.get(raw);
  if (!p) {
    const m = /^([a-z]+)((?:\.[a-z]+)*)(?:\/([a-z]+))?\|(.*)$/s.exec(raw);
    if (!m) throw new Error(`voice line has no speaker: ${raw}`);
    p = { role: m[1], tags: m[2].split('.').filter(Boolean), tone: m[3] || null, text: m[4] };
    parsed.set(raw, p);
  }
  return p;
}

function pools(keys, slot, bucket) {
  const out = [];
  for (let i = 0; i < keys.length; i++) {
    const f = FAMILIES[keys[i]];
    const list = slot === 'lead' ? f?.lead?.[bucket] : f?.[slot]?.[bucket];
    if (!list?.length) continue;
    for (let r = 0; r < (i === 0 && keys.length > 1 ? 2 : 1); r++) out.push(...list); // a record's own kind counts double
    if (f.exclusive) break; // some kinds speak only in their own words
  }
  return out;
}

function names(sim, e, ids, cls) {
  const nm = (i) => (i != null && sim.realms[i] ? sim.realms[i].name : null);
  const s0 = e.settlements?.length ? sim.settlements[e.settlements[0]] : null;
  const out = { actor: nm(ids.actor), victim: nm(ids.victim), place: s0?.name || null, what: whatOf(e, cls) };
  if (cls.fam === 'faith') {
    const t = `${e.title || ''} ${e.plain || e.text || ''}`;
    const rels = [...sim.religions].sort((a, b) => b.name.length - a.name.length);
    let rel = rels.find((r) => t.includes(r.name));
    const miracle = /Miracle of (.+?) at/.exec(e.title || '');
    if (!rel) rel = sim.religions[sim.realms[ids.actor]?.religion];
    out.faith = rel?.name || 'the faith';
    out.god = miracle ? miracle[1] : rel ? sim.gods[rel.god]?.name || 'the god' : 'the god';
    if (!miracle && rel && /^(Feast|Festival)/.test(e.title || '')) out.god = /(?:Feast|Festival) of (.+?) at/.exec(e.title || '')?.[1] || out.god;
  }
  return out;
}

// ---- speaking from the facts (stage 36) ---------------------------------------------------------------------
const tidyThe = (t) => t.replace(/\b([Tt])he The\b/g, '$1he').replace(/(^|[.!?]\s)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/^[a-z]/, (c) => c.toUpperCase());
const REALM_WIDE = new Set(['court', 'gossip', 'rise', 'fall', 'friendly', 'hostile', 'burden', 'boon', 'unrest']);
// the event together with where it happened: "the flood at Ashford", "the war with Teval"
function facts(sim, e, cls, ids, pov, nm, tl) {
  const realm = ids[pov] != null ? sim.realms[ids[pov]] : sim.realms[e.realms?.[0]];
  const other = pov === 'victim' ? nm.actor : pov === 'actor' ? nm.victim : nm.victim || nm.actor;
  const foe = other && other !== realm?.name ? other : null;
  const hero = cls.hero ? fullName(sim.chars[cls.hero.ch]) : null;
  const ruler = !hero && realm && REALM_WIDE.has(cls.fam) ? sim.ruler(realm) : null;
  const person = hero || cls.sov?.name || (ruler ? fullName(ruler) : null);
  const what = nm.what || 'the event', where = nm.place || realm?.name || null;
  let at;
  if (cls.fam === 'fall' && realm) at = `the fall of ${realm.name}`;
  else if (cls.fam === 'rise' && realm) at = `the rise of ${realm.name}`;
  else if (cls.fam === 'war') at = foe ? `the war with ${foe}` : what;
  else if (cls.fam === 'peace') at = foe ? `the peace with ${foe}` : what;
  else if (hero) at = nm.place ? `what befell ${hero} at ${nm.place}` : `the matter of ${hero} in year ${sim.year}`;
  else if (REALM_WIDE.has(cls.fam)) at = realm ? `${what} in ${realm.name}` : `${what} of year ${sim.year}`;
  else at = where ? `${what} ${nm.place ? 'at' : 'in'} ${where}` : `${what} of year ${sim.year}`;
  return { what: at, bare: what, place: nm.place || null, realm: realm?.name || null, foe, person, dead: tl != null && tl > 0 ? tollWord(tl) : null, year: String(sim.year), where };
}
const fits = (s, f) => [...s.matchAll(/\{(\w+)\}/g)].every((m) => f[m[1].toLowerCase()]);
// a sentence that already names the year or the place takes the event without them, so neither is said twice
const fillFacts = (s, g) => { const f = /\{(year|place)\}/.test(s) && g.bare ? { ...g, what: g.bare } : g; return tidyThe(s.replace(/\{(\w+)\}/g, (_, k) => (k[0] === k[0].toUpperCase() ? cap(f[k.toLowerCase()]) : f[k]))); };
const usedOf = (sim) => sim._said || (sim._said = { quotes: new Set(), leads: new Set(), bases: new Map() });
// the pattern least often used so far, so no turn of phrase wears out before the others
function leastUsed(sim, list, salt) {
  const B = usedOf(sim).bases;
  let min = Infinity;
  for (const x of list) min = Math.min(min, B.get(x) || 0);
  const pool = list.filter((x) => (B.get(x) || 0) === min);
  return pool[hash2(seedOf(sim), sim.events.length * 16 + salt, pool.length) % pool.length];
}
const took = (sim, x) => usedOf(sim).bases.set(x, (usedOf(sim).bases.get(x) || 0) + 1);

const BRIGHT = new Set(['joy', 'pride', 'hope']);
// a quote nobody in this world has said yet, in the given feeling
function factQuote(sim, tone, f, salt, role = null) {
  const said = usedOf(sim).quotes;
  const own = FACT_OWN[role]?.[HEAT[tone] || 'cool'];
  const bases = (own || FACT_SAYS[tone] || FACT_SAYS.plain).filter((s) => fits(s, f));
  const tails = own ? [] : Object.values(BRIGHT.has(tone) ? FACT_TAILS.bright : FACT_TAILS.grim).flat().filter((s) => fits(s, f));
  let text = null;
  for (let a = 0; a < 16; a++) {
    const base = leastUsed(sim, bases, salt + a * 7);
    const tail = tails.length && roll(sim, salt + a * 7 + 1, 'tail') < 0.45 ? leastUsed(sim, tails, salt + a * 7 + 2) : null;
    text = fillFacts(tail ? `${base} ${tail}` : base, f);
    // a short list of one's own can run out: then the year tells two uses apart
    if (a === 15 && said.has(text)) text = `${text} ${fillFacts('So it stands in year {year}.', f)}`;
    if (!said.has(text) || a === 15) { took(sim, base); if (tail) took(sim, tail); break; }
    took(sim, base);
  }
  return text;
}

// an opening narrated from the facts
function factLead(sim, e, cls, mag, f) {
  const key = FACT_LEADS[cls.fam] ? cls.fam : 'any';
  const own = FACT_LEADS[key].filter((s) => fits(s, f));
  const any = FACT_LEADS.any.filter((s) => fits(s, f));
  let text = '';
  for (let a = 0; a < 16; a++) {
    const base = leastUsed(sim, a < 8 && own.length ? own : any, 60 + a);
    const size = f.where && roll(sim, 80 + a, 'lead-size') < 0.5 ? leastUsed(sim, FACT_LEAD_SIZE[mag], 90 + a) : null;
    text = fillFacts(base, f) + (size ? ` ${fillFacts(size.trim(), f)}` : '');
    took(sim, base); if (size) took(sim, size);
    if (!usedOf(sim).leads.has(text)) break;
  }
  return text;
}
// a lead already heard in this world is replaced by one told from the facts
function freshLead(sim, e, cls, ids, mag, nm, tl, lead) {
  if (!lead) return lead;
  const leads = usedOf(sim).leads;
  const out = leads.has(lead) ? factLead(sim, e, cls, mag, facts(sim, e, cls, ids, 'witness', nm, tl)) : lead;
  leads.add(out);
  return out;
}

// who speaks by name: the realm's captain, chronicler or priest (stage 36)
const NAMED_ROLE = { general: 'captain', scribe: 'chronicler', priest: 'priest' };

// A spoken line from `pov`, or null when no line in the pool fits
function voiceOnce(sim, cls, ids, pov, bucket, nm, tl, salt, skip) {
  const realmId = ids[pov];
  const realm = realmId != null ? sim.realms[realmId] : null;
  const ruler = realm ? sim.ruler(realm) : null;
  const mood = moodOf(sim, realmId);
  const rt = ruler ? rulerTags(sim, realm, ruler) : null, ht = cls.hero ? heroTags(cls.hero) : null, st = cls.sov ? new Set([cls.sov.sin]) : null;
  const val = VALENCE[cls.valence || FAMILY_VALENCE[cls.keys[0]] || FAMILY_VALENCE[cls.fam]], strict = FAMILIES[cls.keys[0]]?.strict;
  const list = [];
  for (const raw of pools(cls.keys, pov, bucket)) {
    if (skip.has(raw)) continue;
    const p = parse(raw);
    const have = p.role === 'ruler' ? rt : p.role === 'hero' ? ht : p.role === 'sovereign' || p.role === 'named' ? st : null;
    if (p.role === 'named' && !cls.named) continue;
    if ((p.role === 'ruler' || p.role === 'hero' || p.role === 'sovereign' || p.role === 'named') && (!have || !subset(p.tags, have))) continue;
    if (p.role === 'hero' && DEAD.has(cls.hero?.status) && !p.tags.includes(cls.hero.status)) continue; // the dead say nothing, unless it is their last word
    if (val && p.tone && !val.has(p.tone)) continue; // a grim event has no cheerful word, a glad one no grieving word
    if (/\{toll\}/.test(p.text) && tl == null) continue;
    if (/\{place\}/.test(p.text) && !nm.place) continue;
    for (let w = 0; w < 1 + p.tags.length * 2; w++) list.push(raw); // a line that names more of the speaker is likelier to be heard
  }
  if (!list.length) return null;
  // a kind with few lines of its own borrows the speaker and feeling of one of them and says it about this event
  const unique = new Set(list).size;
  const pTemplate = cls.fam === 'war' || strict ? 0 : unique >= 24 ? 0.2 : unique >= 14 ? 0.4 : unique >= 7 ? 0.6 : 0.78; // a war not yet fought has nothing to look back on
  if (roll(sim, salt + 3, `${cls.fam}:${pov}:tpl`) < pTemplate) {
    const base = parse(list[hash2(seedOf(sim), sim.events.length * 16 + salt + 3, hashStr(`${cls.fam}:${pov}:base`)) % list.length]);
    let tone = base.tone || (base.role === 'ruler' ? MOOD_TONE[mood] : null) || 'plain';
    // a personality leans toward certain feelings, so long as the event allows them
    const bt = base.role === 'ruler' ? rt : base.role === 'hero' ? ht : base.role === 'sovereign' || base.role === 'named' ? st : null;
    if (bt && roll(sim, salt + 5, `${cls.fam}:persona`) < 0.6) {
      const val = VALENCE[cls.valence || FAMILY_VALENCE[cls.keys[0]] || FAMILY_VALENCE[cls.fam]];
      const opts = [...bt].flatMap((t) => PERSONA_TONES[t] || []).filter((t) => !val || val.has(t));
      if (opts.length) tone = opts[hash2(seedOf(sim), sim.events.length * 16 + salt + 5, hashStr(`${cls.fam}:ptone`)) % opts.length];
    }
    if (val && !val.has(tone)) tone = val.has('awe') ? 'awe' : 'plain';
    if (tone === 'joy' && pov === 'actor' && HARD.has(cls.fam)) tone = 'pride'; // the one who does harm does not say the street is smiling
    const text = choose(sim, `tpl:${cls.fam}:${tone}`, salt + 3, TEMPLATES[tone] || TEMPLATES.plain);
    return render(sim, { role: base.role, tags: base.tags, tone, text }, pov, realm, ruler, mood, nm, tl, salt, cls, rt);
  }
  const raw = choose(sim, `${cls.fam}:${pov}:${bucket}`, salt, list);
  skip.add(raw);
  return render(sim, parse(raw), pov, realm, ruler, mood, nm, tl, salt, cls, rt);
}

const quoteOf = (line) => (/“(.*)”$/s.exec(line) || [])[1] || line;
// tries a few times for a line nobody has said; failing that, the same speaker speaks from the facts
function voiceOf(sim, cls, ids, pov, bucket, nm, tl, salt, skip, e = cls.event) {
  const heard = sim._voiceKind || (sim._voiceKind = new Map());
  const recent = heard.get(cls.kind) || [];
  let line = null;
  // only a few tries: hunting longer for an unused line drifts away from those with few lines of their own, above all the sovereign
  for (let a = 0; a < 3; a++) {
    line = voiceOnce(sim, cls, ids, pov, bucket, nm, tl, salt + a * 41, skip);
    if (!line || (!recent.includes(quoteOf(line)) && !usedOf(sim).quotes.has(quoteOf(line)))) break;
    // now and then the sovereign, whose own lines are few, keeps the floor and speaks from the facts
    if (a === 0 && cls.lastRole === 'sovereign' && roll(sim, salt + 9, 'floor') < 0.1) break;
  }
  if (line && (usedOf(sim).quotes.has(quoteOf(line)) || recent.includes(quoteOf(line)))) {
    const head = line.slice(0, line.indexOf('“'));
    const verb = Object.keys(TONES).find((t) => TONES[t].some((v) => head.trimEnd().endsWith(`${v}:`)));
    const val = VALENCE[cls.valence || FAMILY_VALENCE[cls.keys[0]] || FAMILY_VALENCE[cls.fam]];
    let tone = verb || (/(roared|struck the table|swore|shouted)/.test(head) ? 'rage' : /heavily|no joy|quietly|sighed/.test(head) ? 'grief' : 'cold');
    if (val && !val.has(tone)) tone = val.has('awe') ? 'awe' : 'plain';
    if (tone === 'joy' && pov === 'actor' && HARD.has(cls.fam)) tone = 'pride';
    line = `${head}“${factQuote(sim, tone, facts(sim, e, cls, ids, pov, nm, tl), salt, cls.lastRole)}”`;
  }
  if (line) usedOf(sim).quotes.add(quoteOf(line));
  if (line) heard.set(cls.kind, [...recent, quoteOf(line)].slice(-14));
  return line;
}

function render(sim, p, pov, realm, ruler, mood, nm, tl, salt, cls, rt) {
  cls.lastRole = p.role === 'named' ? 'sovereign' : p.role;
  const text = fillWhat(p.text, nm.what).replace(/\{(\w+)\}/g, (_, k) => (k === 'toll' ? tollWord(tl) : nm[k] ?? `{${k}}`));
  let who, verbs;
  if (p.role === 'ruler') {
    who = `the ${titleFor(realm, ruler)}`;
    if (p.tone) verbs = TONES[p.tone];
    else {
      // a ruler in a state carries a line in that state; otherwise by temper
      const states = ['broken', 'revel', 'devout', 'purge', 'warlike', 'guarded', 'strained'].filter((k) => rt?.has(k));
      verbs = states.length && roll(sim, salt + 6, 'state-verb') < 0.55 ? STATE_SAYS[states[hash2(seedOf(sim), sim.events.length * 16 + salt + 6, 7) % states.length]] : RULER_SAYS[mood];
    }
  } else if (p.role === 'hero') {
    who = fullName(sim.chars[cls.hero.ch]);
    verbs = TONES[p.tone || 'plain'];
  } else if (p.role === 'named') {
    who = cls.named;
    verbs = TONES[p.tone || 'cold'];
  } else if (p.role === 'sovereign') {
    who = cls.sov.name;
    verbs = TONES[p.tone || 'cold'];
  } else {
    const role = ROLES[p.role];
    const hand = NAMED_ROLE[p.role] && realm ? holder(sim, NAMED_ROLE[p.role], realm.id) : null;
    if (hand) (sim._spoke ||= []).push(hand);
    who = hand ? handFull(hand) : choose(sim, `who:${p.role}`, salt + 1, role.says);
    const side = role.side === 'realm' ? realm?.name : role.side === 'place' ? ((pov === 'victim' || pov === 'witness') && nm.place) || realm?.name : null;
    if (side) who += ` of ${side}`;
    verbs = TONES[p.tone || 'plain'];
  }
  return `${cap(who)} ${choose(sim, `verb:${p.role}:${p.tone || mood}:${verbs === TONES.plain ? 'p' : verbs[0]}`, salt + 2, verbs)}: “${text}”`;
}

// ---- war declarations -------------------------------------------------------------------------------------
const fillWar = (s, ruler, nm) => s.replace(/\{ruler\}/g, ruler).replace(/\{realm\}/g, nm.actor || 'the realm').replace(/\{foe\}/g, nm.victim || 'the enemy').replace(/\{place\}/g, nm.place || 'the border')
  .replace(/(^|[.!?]\s)the /g, (m, a) => `${a}The `);

// A vengeance war names the town that was raided, if the war's own cause is a raid by the foe on the actor
function raidedPlace(sim, e, ids) {
  for (const c of e.causes || []) {
    const ce = sim.events[c];
    if (ce && ce.sub === 'raid' && ce.settlements?.length && ce.realms?.includes(ids.actor) && ce.realms?.includes(ids.victim)) return sim.settlements[ce.settlements[0]]?.name || null;
  }
  return null;
}

// returns { lead, tail } to be put around a record, or null to leave it as written
function voiceCore(sim, e) {
  if (!VOICE.on) return null;
  const cls = classify(e);
  cls.kind = `${e.cat}:${e.sub}`;
  cls.event = e;
  const ids = sides(e, cls.fam);
  const tl = toll(e.text);
  const mag = magnitude(e, cls, tl);
  const nm = names(sim, e, ids, cls);
  const v = e.voice || {};
  const bucket = mag >= 2 ? 'hi' : 'lo';
  const memoLead = `${cls.fam}:lead:${mag}`;
  cls.named = e.sub === 'general' ? /^(.+?) swears to/.exec(e.title || '')?.[1] : e.sub === 'cannibal' ? /host of (.+?) eats/.exec(e.title || '')?.[1] : null;
  if (cls.fam === 'hero' || cls.fam === 'dread') { cls.hero = cls.fam === 'hero' ? findHero(sim, e) : null; if (cls.fam === 'hero') { const k = heroKind(e, cls.hero); if (k && FAMILIES[`hero:${k}`]) cls.keys = [`hero:${k}`]; } cls.sov = sim.demon?.sovereign || null; }
  { const k = `${e.cat}:${e.sub}`; cls.valence = SUB_VALENCE.pos.includes(k) ? 'pos' : SUB_VALENCE.neg.includes(k) ? 'grim' : null; }
  const said = [], skip = new Set();
  let lead = '';

  if (cls.fam === 'war') {
    // the narration follows the cause; the declaring ruler speaks to it; the other side answers if the war is large
    const w = WAR[v.cause] || WAR.ambition;
    nm.place = v.cause === 'vengeance' ? raidedPlace(sim, e, ids) : null;
    const aRealm = ids.actor != null ? sim.realms[ids.actor] : null, aRuler = aRealm ? sim.ruler(aRealm) : null;
    const who = aRuler ? `the ${titleFor(aRealm, aRuler)}` : nm.actor || 'the ruler';
    lead = fillWar(choose(sim, `war:${v.cause}:lead`, 1, w.leads.filter((s) => nm.place || !s.includes('{place}'))), who, nm);
    if (e.sub === 'great' && roll(sim, 9, 'great') < 0.6) lead += ` ${choose(sim, 'war:great-lead', 2, FAMILIES.war.lead[3])}`;
    if (aRuler) {
      const mood = moodOf(sim, ids.actor);
      const own = w.say[mood] || w.say.cold, general = WAR_GENERIC[mood] || WAR_GENERIC.cold;
      const rtags = rulerTags(sim, aRealm, aRuler);
      const personal = FAMILIES['war:declare'].actor.hi.filter((raw) => subset(parse(raw).tags, rtags));
      const heard = sim._voiceKind || (sim._voiceKind = new Map()), recent = heard.get('war:say') || [];
      let line = '', full = '';
      for (let a = 0; a < 12; a++) {
        const r = roll(sim, 5 + a, `war:${v.cause}:own`);
        if (personal.length && r < 0.5) {
          // a line only this ruler's character would speak: their traits, mood and state
          const pick = choose(sim, `war:personal`, 5 + a * 41, personal.flatMap((raw) => Array(1 + parse(raw).tags.length).fill(raw)));
          full = render(sim, parse(pick), 'actor', aRealm, aRuler, mood, nm, tl, 6 + a, cls, rtags);
          line = quoteOf(full);
        } else {
          const useOwn = r < 0.75;
          line = fillWar(choose(sim, useOwn ? `war:${v.cause}:say:${mood}` : `war:general:${mood}`, 5 + a * 41, useOwn ? own : general), '', nm);
          full = `${cap(`the ${titleFor(aRealm, aRuler)}`)} ${choose(sim, `verb:ruler:${mood}`, 6, RULER_SAYS[mood])}: “${line}”`;
        }
        if (!recent.includes(line)) break;
      }
      heard.set('war:say', [...recent, line].slice(-14));
      if (usedOf(sim).quotes.has(line)) {
        const f = { foe: nm.victim, realm: nm.actor };
        const pool = FACT_WAR[mood].filter((s) => fits(s, f));
        if (pool.length) {
          let next = line;
          for (let a = 0; a < 12 && usedOf(sim).quotes.has(next); a++) { const b = leastUsed(sim, pool, 30 + a); took(sim, b); next = fillFacts(b, f); }
          if (usedOf(sim).quotes.has(next)) next = `${next} ${fillFacts('Let year {year} be remembered for it.', { year: String(sim.year) })}`;
          full = `${cap(`the ${titleFor(aRealm, aRuler)}`)} ${choose(sim, `verb:ruler:${mood}`, 6, RULER_SAYS[mood])}: “${next}”`; line = next;
        }
      }
      usedOf(sim).quotes.add(line);
      said.push(full);
    }
    if (roll(sim, 7, 'war:answer') < (mag >= 3 ? 1 : 0.7)) {
      const reply = voiceOf(sim, cls, ids, 'victim', 'hi', nm, tl, 8, skip);
      if (reply) said.push(reply);
    }
    return { lead: freshLead(sim, e, cls, ids, mag, nm, tl, lead), tail: said.join(' ') };
  }

  // ---- lead: the size of the event decides its weight
  if (mag > 0 || roll(sim, 1, memoLead) < 0.75) {
    let list = pools(cls.keys, 'lead', mag);
    for (let t = mag - 1; !list.length && t >= 0; t--) list = pools(cls.keys, 'lead', t);
    const own = new Set(list).size;
    if (!list.length || (!FAMILIES[cls.keys[0]]?.strict && roll(sim, 2, `${cls.fam}:leadtpl`) < (own >= 8 ? 0.15 : own >= 4 ? 0.4 : 0.6))) list = LEAD_TEMPLATES[mag];
    lead = fillWhat(choose(sim, `${list === LEAD_TEMPLATES[mag] ? 'lead-tpl' : memoLead}:${mag}`, 1, list) || '', nm.what).replace(/\{(god|faith)\}/g, (_, k) => nm[k] || 'the faith');
  }

  // ---- voices: one for each side, more of them as the event grows
  const povs = (cls.keys.map((k) => FAMILIES[k]).find((f) => f?.povs) || {}).povs || ['witness'];
  const r = roll(sim, 3, `${cls.fam}:count`);
  const want = mag === 0 ? (r < 0.5 ? 0 : 1) : mag === 1 ? (r < 0.15 ? 0 : r < 0.75 ? 1 : 2) : mag === 2 ? (r < 0.4 ? 1 : 2) : (r < 0.12 ? 1 : 2);
  const order = [...povs];
  if (order.length > 1 && roll(sim, 4, `${cls.fam}:first`) < 0.5) order.reverse(); // sometimes the other side speaks first
  for (let i = 0; i < want; i++) {
    const pov = order[i % order.length];
    const line = voiceOf(sim, cls, ids, pov, bucket, nm, tl, 10 + i * 4, skip) || (pov !== 'witness' && povs.includes('witness') ? voiceOf(sim, cls, ids, 'witness', bucket, nm, tl, 12 + i * 4, skip) : null);
    if (line) said.push(line);
  }
  return { lead: freshLead(sim, e, cls, ids, mag, nm, tl, lead), tail: said.join(' ') };
}

// ---- the chronicler of each side (stage 36) -------------------------------------------------------------
// two realms, two accounts: how a chronicler tells it depends on their leaning and on where their realm stood
function chroniclers(sim, e, cls, ids, mag, nm, tl) {
  const fam = cls.fam;
  let sidesTold = [];
  if (fam === 'war') sidesTold = [['actor', 'attack'], ['victim', 'defend']];
  else if (fam === 'peace') sidesTold = e.sub === 'white' ? [['actor', 'even'], ['victim', 'even']] : [['actor', 'won'], ['victim', 'lost']];
  else if (fam === 'battle' && mag >= 2 && e.voice?.winner != null) sidesTold = [['actor', 'won'], ['victim', 'lost']];
  else if ((fam === 'disaster' || fam === 'beast') && mag >= 2) sidesTold = [['witness', 'blow']];
  if (!sidesTold.length) return [];
  if (roll(sim, 51, 'chronicle') >= (fam === 'war' || fam === 'peace' ? 0.55 : 0.4)) return [];
  const out = [];
  for (const [pov, stand] of sidesTold) {
    const realm = ids[pov] != null ? sim.realms[ids[pov]] : null;
    const who = realm && holder(sim, 'chronicler', realm.id);
    if (!who) continue;
    const f = facts(sim, e, cls, ids, pov, nm, tl);
    const pool = CHRONICLE[who.leaning][stand].filter((s) => fits(s, f));
    if (!pool.length) continue;
    const base = leastUsed(sim, pool, 53 + out.length);
    took(sim, base);
    let text = fillFacts(base, f);
    if (usedOf(sim).quotes.has(text)) text = `${text} So I set it down in year ${sim.year}.`;
    usedOf(sim).quotes.add(text);
    (sim._spoke ||= []).push(who);
    out.push(`${handFull(who)} of ${realm.name} wrote: “${text}”`);
  }
  return out;
}

// ---- memory: a realm, a place and a pair of enemies remember what came before ----------------------------------
const PLACE_GRIM = new Set(['disaster', 'beast', 'raid', 'unrest', 'battle']);
const CARD = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times', 'ten times'];
const timesWord = (n) => CARD[n] || `${n} times`;
const yearsWord = (n) => `${n} year${n === 1 ? '' : 's'}`;

// returns what the record has in common with the past, then remembers the record
function recallStep(sim, e, cls, ids) {
  const R = (sim._recall ||= { place: new Map(), wars: new Map(), start: new Map() });
  const year = sim.year, s0 = e.settlements?.length ? e.settlements[0] : null;
  let found = null;
  const place = s0 != null && (PLACE_GRIM.has(cls.fam) ? `${cls.fam}:${s0}` : cls.fam === 'faith' && e.sub === 'festival' ? `fest:${s0}` : null);
  if (place) {
    const seen = R.place.get(place) || [];
    const last = seen[seen.length - 1];
    if (last != null && year - last >= 3 && year - last <= 90) found = { kind: cls.fam === 'faith' ? 'again-glad' : year - last < 15 ? 'again-near' : 'again-grim', ago: yearsWord(year - last), p: 0.5 };
    R.place.set(place, [...seen, year].slice(-6));
  }
  const pair = e.realms?.length >= 2 && e.realms[0] !== e.realms[1] ? [e.realms[0], e.realms[1]].sort((a, b) => a - b).join('-') : null;
  if (pair && cls.fam === 'war') {
    const n = (R.wars.get(pair) || 0) + 1;
    R.wars.set(pair, n);
    if (!R.start.has(pair)) R.start.set(pair, year);
    if (n >= 2 && !found) found = { kind: 'rivalry', times: timesWord(n), p: 0.55 };
  }
  if (pair && cls.fam === 'peace' && R.start.has(pair)) {
    const years = year - R.start.get(pair);
    R.start.delete(pair);
    if (years >= 5 && !found) found = { kind: 'long-war', ago: yearsWord(years), p: 0.75 };
  }
  // a hero back at a place they have walked before
  if (cls.fam === 'hero' && cls.hero && s0 != null && ['hero-deed', 'hero-raid', 'hero-meeting', 'companion'].includes(e.sub)) {
    const k = `hero:${cls.hero.id}:${s0}`, seen = R.place.get(k) || [], last = seen[seen.length - 1];
    if (last != null && year - last >= 2 && !found) found = { kind: 'hero-return', ago: yearsWord(year - last), p: 0.6 };
    R.place.set(k, [...seen, year].slice(-4));
  }
  // a crown shaken again and again
  if (cls.fam === 'unrest' && e.realms?.length) {
    const k = `unrest:${e.realms[0]}`, seen = (R.place.get(k) || []).filter((y) => year - y <= 40);
    if (seen.length >= 1 && !found) found = { kind: 'crown-shaken', times: timesWord(seen.length + 1), ago: yearsWord(year - seen[0]), p: 0.55 };
    R.place.set(k, [...seen, year]);
  }
  // a ruler who breaks down again
  if (cls.fam === 'gossip' && e.sub === 'breakdown' && e.realms?.length) {
    const rl = sim.realms[e.realms[0]], c = rl ? sim.ruler(rl) : null;
    if (c) {
      const k = `breakdown:${c.id}`, seen = R.place.get(k) || [], last = seen[seen.length - 1];
      if (last != null && year - last >= 1 && year - last <= 40 && !found) found = { kind: 'ruler-again', ago: yearsWord(year - last), p: 0.7 };
      R.place.set(k, [...seen, year].slice(-3));
    }
  }
  // a schism looks back to the myth the faith was founded on
  if (cls.fam === 'faith' && cls.keys[0] === 'faith:schism' && !found) {
    const pf = e.fields?.find((f) => f[0] === 'Parent faith')?.[1];
    const prel = pf && sim.religions.find((r) => r.name === pf);
    const age = prel ? year - prel.founded : 0;
    if (age >= 40) found = { kind: 'founding-myth', ago: yearsWord(age), p: 0.8 };
  }
  // a holy place or a relic that has been in the news before
  if (cls.fam === 'faith' && !found && /^faith:(shrine|relic)/.test(cls.keys[0])) {
    const name = e.fields?.find((f) => f[0] === 'Holy place' || f[0] === 'Relic')?.[1];
    const thing = name && (sim.holy?.sites.find((x) => x.name === name) || sim.holy?.relics.find((x) => x.name === name));
    const prev = thing && sim.events[thing.history.at(-1)];
    if (prev && year - prev.year >= 1) found = { kind: cls.keys[0].includes('shrine') ? 'shrine-again' : 'relic-again', ago: yearsWord(year - prev.year), p: 0.85 };
  }
  // a faith that has buried its high priest before, not long ago
  if (cls.fam === 'faith' && !found && cls.keys[0] === 'faith:clergy-new') {
    const rel = sim.religions.find((r) => r.name === e.fields?.find((f) => f[0] === 'Faith')?.[1]);
    if (rel?.lastSucc != null && year - rel.lastSucc >= 1 && year - rel.lastSucc <= 30) found = { kind: 'clergy-again', ago: yearsWord(year - rel.lastSucc), p: 0.8 };
  }
  // a faith whose last prophecy was judged not long ago
  if (cls.fam === 'faith' && !found && cls.keys[0] === 'faith:prophecy-spoken' && sim.prophecy) {
    const rel = sim.religions.find((r) => r.name === e.fields?.find((f) => f[0] === 'Faith')?.[1]);
    const prev = rel && [...sim.prophecy.list].reverse().find((x) => x.faith === rel.id && x.ended != null && year - x.ended >= 1 && year - x.ended <= 40);
    if (prev) found = { kind: prev.state === 'fulfilled' ? 'prophecy-true' : 'prophecy-false', ago: yearsWord(year - prev.ended), p: 0.8 };
  }
  // an age that follows another
  if (cls.fam === 'faith' && !found && cls.keys[0] === 'faith:age-turn') {
    const n = Number(String(e.fields?.find((f) => f[0] === 'Lasted')?.[1] || '').replace(/\D/g, ''));
    if (n >= 1) found = { kind: 'age-before', ago: yearsWord(n), p: 0.9 };
  }
  // a feast counted from a death
  if (cls.fam === 'faith' && !found && cls.keys[0] === 'faith:saint-feast') {
    const n = Number(e.fields?.find((f) => f[0] === 'Years since death')?.[1]);
    if (n >= 1) found = { kind: 'saint-years', ago: yearsWord(n), p: 0.9 };
  }
  // a faith whose last omen was settled not long ago
  if (cls.fam === 'faith' && !found && cls.keys[0] === 'faith:omen' && sim.rites) {
    const rel = sim.religions.find((r) => r.name === e.fields?.find((f) => f[0] === 'Faith')?.[1]);
    const prev = rel && [...sim.rites.omens].reverse().find((o) => o.faith === rel.id && o.resolved && year - o.resolvedYear <= 40 && year - o.resolvedYear >= 1);
    if (prev) found = { kind: prev.resolved === 'true' ? 'omen-proved' : 'omen-empty', ago: yearsWord(year - prev.resolvedYear), p: 0.8 };
  }
  // a faith that has split before
  if (cls.fam === 'faith' && !found && cls.keys[0] === 'faith:schism') {
    const rel = sim.religions.find((r) => r.name === e.fields?.find((f) => f[0] === 'Parent faith')?.[1]);
    if (rel?.lastSchism != null && year - rel.lastSchism >= 1 && year - rel.lastSchism <= 150) found = { kind: 'schism-again', ago: yearsWord(year - rel.lastSchism), p: 0.85 };
  }
  if (cls.fam === 'fall' && !found) {
    const r = sim.realms[e.realms?.[0]];
    const age = r && Number.isFinite(r.founded) ? year - r.founded : 0;
    if (age >= 60) found = { kind: 'old-realm', age: yearsWord(age), p: 0.7 };
  }
  return found;
}

export function voice(sim, e) {
  const r = voiceCore(sim, e);
  if (!r) return r;
  const cls = classify(e);
  cls.kind = `${e.cat}:${e.sub}`;
  cls.event = e;
  const ids = sides(e, cls.fam);
  if (cls.fam === 'hero') cls.hero = findHero(sim, e);
  const tl = toll(e.text), mag = magnitude(e, cls, tl);
  const base = names(sim, e, ids, cls);
  const more = chroniclers(sim, e, cls, ids, mag, base, tl);
  const found = recallStep(sim, e, cls, ids);
  if (found && roll(sim, 41, `${cls.fam}:recall`) < found.p) {
    (sim._recallKinds ||= {})[found.kind] = (sim._recallKinds[found.kind] || 0) + 1;
    const nm = { ...base, ago: found.ago, times: found.times, age: found.age };
    nm.foe = nm.victim || nm.actor || 'their old enemy';
    const rcls = { fam: 'recall', keys: [`recall:${found.kind}`], kind: cls.kind, valence: null, event: e };
    // a looking-back line that speaks of graves needs somebody to have died
    const line = voiceOf(sim, rcls, ids, 'witness', mag >= 2 ? 'hi' : 'lo', nm, tl, 44, new Set());
    if (line && !(tl === 0 && /grave|bur(y|ied)|the dead/i.test(line))) more.push(line);
  }
  if (!more.length) return r;
  return { lead: r.lead, tail: [r.tail, ...more].filter(Boolean).join(' ') };
}
