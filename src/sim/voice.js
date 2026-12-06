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
import { titleFor } from './realms.js';
import { ROLES, TONES, RULER_SAYS, FAMILIES, WAR, WAR_GENERIC, TEMPLATES, MOOD_TONE, LEAD_TEMPLATES } from './voice-lines.js';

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
const HOSTILE = new Set(['tribute', 'insult', 'broken', 'protest', 'reparations', 'protection-end']);
const BONDAGE = new Set(['slavetrade', 'revolt', 'revolt-end', 'revolt-turn', 'crush', 'abolition']);
const BEAST = new Set(['beast-raid', 'rampage']);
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
    case 'politics': return UNREST.has(s) ? { fam: 'unrest', keys: ['unrest'] } : { fam: 'court', keys: [`court:${s}`, 'court'] };
    case 'economy': return BURDEN.has(s) ? { fam: 'burden', keys: ['burden'] } : { fam: 'boon', keys: ['boon'] };
    case 'diplomacy': return HOSTILE.has(s) ? { fam: 'hostile', keys: ['hostile'] } : { fam: 'friendly', keys: ['friendly'] };
    case 'trade': return BONDAGE.has(s) ? { fam: 'bondage', keys: ['bondage'] } : { fam: 'market', keys: ['market'] };
    case 'religion': return { fam: 'faith', keys: ['faith'] };
    case 'settlement': return s === 'depleted' ? { fam: 'fall', keys: ['fall'] } : { fam: 'settle', keys: ['settle'] };
    case 'fall': return { fam: 'fall', keys: ['fall'] };
    case 'rise': return { fam: 'rise', keys: ['rise'] };
    case 'court': return { fam: 'gossip', keys: ['gossip'] };
    case 'craft': case 'legend': return { fam: 'wonder', keys: ['wonder'] };
    case 'demon': return RELIEF.has(s) ? { fam: 'relief', keys: ['relief'] } : { fam: 'dread', keys: ['dread'] };
    case 'hero': return { fam: 'hero', keys: ['hero'] };
    default: return { fam: 'plain', keys: ['plain'] };
  }
}

// ---- what the event is, in a few words ("the flood"), so general lines can name it ---------------------------------
const WHAT_FAM = { disaster: 'the disaster', battle: 'the battle', raid: 'the raid', beast: 'the beast’s attack', hunt: 'the hunt', lore: 'the rumour', war: 'the war', peace: 'the peace', unrest: 'the uprising', court: 'the change at court', burden: 'the burden', boon: 'the good news', hostile: 'the quarrel', friendly: 'the accord', market: 'the new rule', bondage: 'the trade in bondsmen', faith: 'the rite', settle: 'the new town', fall: 'the fall', rise: 'the new realm', gossip: 'the news from court', wonder: 'the wonder', outlaw: 'the outlaws', dread: 'the shadow', hero: 'the hero’s deed', relief: 'the deliverance', plain: 'the event' };
const WHAT_SUB = {
  wildfire: 'the fire', earthquake: 'the quake', drought: 'the drought', hurricane: 'the storm', winter: 'the winter', flood: 'the flood', tsunami: 'the great wave', eruption: 'the eruption', famine: 'the famine', plague: 'the sickness', rift: 'the rift',
  'fire-start': 'the fire', 'fire-out': 'the fire', Siege: 'the siege', 'Fortress siege': 'the siege', 'Sea battle': 'the sea fight', 'Aerial battle': 'the fight in the sky', 'Coastal landing': 'the landing', 'Undersea battle': 'the fight beneath the waves', clash: 'the border clash', 'River crossing': 'the crossing',
  tax: 'the new tax', relief: 'the lighter dues', festival: 'the festival', works: 'the new works', road: 'the new road', bankrupt: 'the empty treasury', default: 'the default', debase: 'the debased coin', ransom: 'the ransom', captive: 'the capture', brigands: 'the robbers on the roads', recovery: 'the recovery',
  tribute: 'the tribute', insult: 'the insult', gift: 'the gift', alliance: 'the alliance', broken: 'the broken pact', trade: 'the trade pact', marriage: 'the marriage', gathering: 'the gathering', election: 'the election', succession: 'the new reign', uprising: 'the uprising', crushed: 'the crushed rising', coup: 'the coup', independence: 'the breakaway', regency: 'the regency', abdication: 'the abdication', corruption: 'the rot at court', crisis: 'the crisis',
  martyr: 'the martyrdom', schism: 'the schism', mission: 'the mission', purge: 'the purge', founded: 'the new settlement', post: 'the frontier post', city: 'the city’s growth', fort: 'the new fort', slavetrade: 'the slave market', revolt: 'the revolt', abolition: 'the abolition', guild: 'the guild', grain: 'the grain shipment', salt: 'the salt shortage', embargo: 'the embargo',
  hatch: 'the hatching', curse: 'the curse', report: 'the news of the beast', rampage: 'the rampage', 'beast-raid': 'the beast’s attack', 'den-raid': 'the attack of the dens', stampede: 'the stampede', trait: 'the ruler’s change', decision: 'the ruler’s decree', epithet: 'the new name', breakdown: 'the ruler’s breakdown',
  'hero-deed': 'the hero’s deed', romance: 'the romance', trial: 'the trial', epic: 'the epic', freed: 'the freeing', repelled: 'the repelled host', corruption2: 'the corruption',
};
const whatOf = (e, cls) => (e.cat === 'war' ? 'the war' : WHAT_SUB[e.sub] || WHAT_FAM[cls.fam] || 'the event');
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

// ---- how big it was ----------------------------------------------------------------------------------
const num = (s) => Number(String(s).replace(/,/g, ''));
function toll(text) {
  const m = /(\d[\d,]*)(?:\s+\w+){0,2}?\s+(?:died|dead|perished|were killed|were slain|lost their lives|starved|had died)/.exec(text || '');
  return m ? num(m[1]) : null;
}
const tollWord = (n) => (n < 10 ? 'a handful' : n < 40 ? 'a few dozen' : n < 150 ? 'scores' : n < 600 ? 'hundreds' : n < 2000 ? 'many hundreds' : n < 8000 ? 'thousands' : 'tens of thousands');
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
    const m = /^([a-z]+)(?:\.(fury|cold|soft))?(?:\/([a-z]+))?\|(.*)$/s.exec(raw);
    if (!m) throw new Error(`voice line has no speaker: ${raw}`);
    p = { role: m[1], mood: m[2] || null, tone: m[3] || null, text: m[4] };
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
  return { actor: nm(ids.actor), victim: nm(ids.victim), place: s0?.name || null, what: whatOf(e, cls) };
}

// A spoken line from `pov`, or null when no line in the pool fits
function voiceOnce(sim, cls, ids, pov, bucket, nm, tl, salt, skip) {
  const realmId = ids[pov];
  const realm = realmId != null ? sim.realms[realmId] : null;
  const ruler = realm ? sim.ruler(realm) : null;
  const mood = moodOf(sim, realmId);
  const list = pools(cls.keys, pov, bucket).filter((raw) => {
    if (skip.has(raw)) return false;
    const p = parse(raw);
    if (p.role === 'ruler' && (!ruler || (p.mood && p.mood !== mood))) return false;
    if (/\{toll\}/.test(p.text) && tl == null) return false;
    if (/\{place\}/.test(p.text) && !nm.place) return false;
    return true;
  });
  if (!list.length) return null;
  // a kind with few lines of its own borrows the speaker and feeling of one of them and says it about this event
  const unique = new Set(list).size;
  const pTemplate = cls.fam === 'war' ? 0 : unique >= 24 ? 0.2 : unique >= 14 ? 0.4 : unique >= 7 ? 0.6 : 0.78; // a war not yet fought has nothing to look back on
  if (roll(sim, salt + 3, `${cls.fam}:${pov}:tpl`) < pTemplate) {
    const base = parse(list[hash2(seedOf(sim), sim.events.length * 16 + salt + 3, hashStr(`${cls.fam}:${pov}:base`)) % list.length]);
    let tone = base.tone || MOOD_TONE[base.mood || mood] || 'plain';
    if (tone === 'joy' && pov === 'actor' && HARD.has(cls.fam)) tone = 'pride'; // the one who does harm does not say the street is smiling
    const text = choose(sim, `tpl:${cls.fam}:${tone}`, salt + 3, TEMPLATES[tone] || TEMPLATES.plain);
    return render(sim, { role: base.role, mood: base.mood, tone: base.tone, text }, pov, realm, ruler, mood, nm, tl, salt);
  }
  const raw = choose(sim, `${cls.fam}:${pov}:${bucket}`, salt, list);
  skip.add(raw);
  return render(sim, parse(raw), pov, realm, ruler, mood, nm, tl, salt);
}

const quoteOf = (line) => (/“(.*)”$/s.exec(line) || [])[1] || line;
// tries a few times for a line not heard lately in records of the same kind
function voiceOf(sim, cls, ids, pov, bucket, nm, tl, salt, skip) {
  const heard = sim._voiceKind || (sim._voiceKind = new Map());
  const recent = heard.get(cls.kind) || [];
  let line = null;
  for (let a = 0; a < 12; a++) {
    line = voiceOnce(sim, cls, ids, pov, bucket, nm, tl, salt + a * 41, skip);
    if (!line || !recent.includes(quoteOf(line))) break;
  }
  if (line) heard.set(cls.kind, [...recent, quoteOf(line)].slice(-14));
  return line;
}

function render(sim, p, pov, realm, ruler, mood, nm, tl, salt) {
  const text = fillWhat(p.text, nm.what).replace(/\{(\w+)\}/g, (_, k) => (k === 'toll' ? tollWord(tl) : nm[k] ?? `{${k}}`));
  let who, verbs;
  if (p.role === 'ruler') {
    who = `the ${titleFor(realm, ruler)}`;
    verbs = p.tone ? TONES[p.tone] : RULER_SAYS[mood];
  } else {
    const role = ROLES[p.role];
    who = choose(sim, `who:${p.role}`, salt + 1, role.says);
    const side = role.side === 'realm' ? realm?.name : role.side === 'place' ? ((pov === 'victim' || pov === 'witness') && nm.place) || realm?.name : null;
    if (side) who += ` of ${side}`;
    verbs = TONES[p.tone || 'plain'];
  }
  return `${cap(who)} ${choose(sim, `verb:${p.role}:${p.tone || mood}`, salt + 2, verbs)}: “${text}”`;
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
export function voice(sim, e) {
  if (!VOICE.on) return null;
  const cls = classify(e);
  cls.kind = `${e.cat}:${e.sub}`;
  const ids = sides(e, cls.fam);
  const tl = toll(e.text);
  const mag = magnitude(e, cls, tl);
  const nm = names(sim, e, ids, cls);
  const v = e.voice || {};
  const bucket = mag >= 2 ? 'hi' : 'lo';
  const memoLead = `${cls.fam}:lead:${mag}`;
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
      const heard = sim._voiceKind || (sim._voiceKind = new Map()), recent = heard.get('war:say') || [];
      let line = '';
      for (let a = 0; a < 12; a++) {
        const useOwn = roll(sim, 5 + a, `war:${v.cause}:own`) < 0.55;
        line = fillWar(choose(sim, useOwn ? `war:${v.cause}:say:${mood}` : `war:general:${mood}`, 5 + a * 41, useOwn ? own : general), '', nm);
        if (!recent.includes(line)) break;
      }
      heard.set('war:say', [...recent, line].slice(-14));
      said.push(`${cap(`the ${titleFor(aRealm, aRuler)}`)} ${choose(sim, `verb:ruler:${mood}`, 6, RULER_SAYS[mood])}: “${line}”`);
    }
    if (roll(sim, 7, 'war:answer') < (mag >= 3 ? 1 : 0.7)) {
      const reply = voiceOf(sim, cls, ids, 'victim', 'hi', nm, tl, 8, skip);
      if (reply) said.push(reply);
    }
    return { lead, tail: said.join(' ') };
  }

  // ---- lead: the size of the event decides its weight
  if (mag > 0 || roll(sim, 1, memoLead) < 0.75) {
    let list = pools(cls.keys, 'lead', mag);
    for (let t = mag - 1; !list.length && t >= 0; t--) list = pools(cls.keys, 'lead', t);
    const own = new Set(list).size;
    if (!list.length || roll(sim, 2, `${cls.fam}:leadtpl`) < (own >= 8 ? 0.15 : own >= 4 ? 0.4 : 0.6)) list = LEAD_TEMPLATES[mag];
    lead = fillWhat(choose(sim, `${list === LEAD_TEMPLATES[mag] ? 'lead-tpl' : memoLead}:${mag}`, 1, list) || '', nm.what);
  }

  // ---- voices: one for each side, more of them as the event grows
  const povs = FAMILIES[cls.keys[cls.keys.length - 1]].povs || ['witness'];
  const r = roll(sim, 3, `${cls.fam}:count`);
  const want = mag === 0 ? (r < 0.5 ? 0 : 1) : mag === 1 ? (r < 0.15 ? 0 : r < 0.75 ? 1 : 2) : mag === 2 ? (r < 0.4 ? 1 : 2) : (r < 0.12 ? 1 : 2);
  const order = [...povs];
  if (order.length > 1 && roll(sim, 4, `${cls.fam}:first`) < 0.5) order.reverse(); // sometimes the other side speaks first
  for (let i = 0; i < want; i++) {
    const line = voiceOf(sim, cls, ids, order[i % order.length], bucket, nm, tl, 10 + i * 4, skip);
    if (line) said.push(line);
  }
  return { lead, tail: said.join(' ') };
}
