// Stage 36: named hands. Captains, reeves, priests, envoys and a chronicler per realm, made only when a record needs
// one and kept while they live. They are words, not actors in the simulation: their own random stream
// (`hands:<seed>`) and their own list (`sim.hands.people`, not `sim.folk.people`), so nothing they do changes history.
import { RNG, hash2, hashStr } from '../core/rng.js';
import { Namer } from '../core/names.js';
import { RACES } from './defs.js';

export const HAND_TITLES = { chronicler: ['Chronicler', 'Chronicler'], captain: ['Captain', 'Captain'], reeve: ['Reeve', 'Reeve'], priest: ['Priest', 'Priestess'], envoy: ['Envoy', 'Envoy'] };
export const LEANINGS = {
  loyal: 'writes for the crown', bitter: 'forgets no wrong', pious: 'sees the gods in everything', sly: 'writes between the lines',
};

function book(sim) {
  if (!sim.hands) { const rng = new RNG(`hands:${sim.world.seed}`); sim.hands = { rng, namer: new Namer(rng), people: [], posts: new Map() }; }
  return sim.hands;
}
export const handTitle = (p) => HAND_TITLES[p.role][p.female ? 1 : 0];
export const handName = (p) => `${p.name} ${p.house}`;
export const handFull = (p) => `${handTitle(p)} ${handName(p)}`;

// the person who holds a post now: a reeve belongs to a town, every other post to a realm
export function holder(sim, role, realmId, townId = null) {
  const realm = realmId != null ? sim.realms[realmId] : null;
  const town = townId != null ? sim.settlements[townId] : realm ? sim.settlements[realm.capital] : null;
  if (role === 'reeve' ? !town : !realm) return null;
  const H = book(sim), key = role === 'reeve' ? `reeve:${town.id}` : `${role}:${realm.id}`;
  const was = H.posts.has(key) ? H.people[H.posts.get(key)] : null;
  if (was && sim.year < was.until) return was;
  const { rng, namer } = H;
  const raw = (role === 'reeve' ? town.race : realm.race) || 'human', race = RACES[raw] ? raw : 'human', def = RACES[race];
  const female = rng.chance(0.45), age = rng.int(def.adult + 4, def.adult + Math.max(5, Math.round(def.life[0] * 0.3)));
  const p = {
    id: H.people.length, role, name: namer.personal(race, female), house: namer.house(race), female, race,
    realm: realm?.id ?? town?.realm ?? null, town: town?.id ?? null, born: sim.year - age, since: sim.year,
    until: sim.year + rng.int(8, 8 + Math.max(4, Math.round(def.life[0] * 0.3))), after: was?.id ?? null,
    leaning: role === 'chronicler' ? rng.pick(Object.keys(LEANINGS)) : null, history: [],
  };
  H.people.push(p); H.posts.set(key, p.id);
  return p;
}

const pick = (sim, id, salt, list) => list[hash2(hashStr(`hands:${sim.world.seed}`), id, salt) % list.length];
const chance = (sim, id, salt) => (hash2(hashStr(`hands:${sim.world.seed}`), id, salt) % 1000) / 1000;

// What a hand did about a record. Each line claims only what an office would do, so it cannot contradict the record.
const DID = {
  battle: ['{who} fought there for {realm} and came back to report it.', '{who} held part of the line for {realm}.', '{who} counted the missing of {realm} afterwards.', 'The account sent home to {realm} was by {who}.', '{who} brought up the reserves of {realm} that day.', '{who} saw to the wounded of {realm}.', 'Among the officers of {realm} on the field was {who}.', '{who} had charge of the baggage and prisoners of {realm}.'],
  raid: ['{who} counted what was left at {place}.', '{who} sent the first rider out of {place} with the news.', 'It fell to {who} to take the account of the raid at {place}.', '{who} spent that night walking the lanes of {place}, calling names.', 'The list of losses at {place} is in the writing of {who}.'],
  disaster: ['{who} had charge of {place} that year.', '{who} sent word of it from {place} to the court.', 'At {place} it was {who} who set people to work.', '{who} kept the tally at {place}.', 'The first account from {place} came from {who}.', '{who} opened their own door at {place} to whoever needed it.'],
  beast: ['{who} brought the news of it down to {place}.', '{who} set the watch at {place} afterwards.', 'The account of the tracks near {place} is by {who}.', '{who} barred the gates of {place} and counted heads.'],
  war: ['{who} was given the muster of {realm} to see to.', '{who} took charge of the levy of {realm}.', 'The roll of those called up in {realm} was drawn by {who}.', '{who} was told to make {realm} ready.'],
  peace: ['{who} put the seal to it for {realm}.', '{who} rode for {realm} to settle the terms.', 'For {realm} the terms were read out by {who}.', '{who} carried the last letters of the war to {realm}.'],
  envoy: ['{who} carried the matter between the courts for {realm}.', '{who} spoke for {realm}.', 'The letters of {realm} went by the hand of {who}.', '{who} made the journey on behalf of {realm}.'],
  trade: ['{who} entered it in the market book of {place}.', '{who} read the notice aloud at {place}.', 'At {place}, {who} had to explain it to the stall-holders.', '{who} saw to the weights and gates of {place} while it was settled.'],
  treasury: ['{who} had to announce it at {place}.', '{who} did the counting for {place}.', 'The accounts of {place} for that year are signed by {who}.', '{who} heard the complaints at {place}.'],
  town: ['{who} was answerable for {place}.', '{who} took the matter in hand at {place}.', 'At {place} the keys of the store were with {who}.', '{who} sent the report from {place}.'],
  annal: ['{who} set it down in the annals of {realm}.', '{who} of {realm} recorded it the same week.', 'It stands in the book that {who} keeps for {realm}.', '{who} gave it a full page in the rolls of {realm}.'],
};
// category -> [which lines, which post, how often]
const RULES = {
  battle: ['battle', 'captain', 0.95], disaster: ['disaster', 'reeve', 0.85], stampede: ['beast', 'reeve', 0.8], monster: ['beast', 'reeve', 0.6],
  war: ['war', 'captain', 0.9], peace: ['peace', 'envoy', 0.95], diplomacy: ['envoy', 'envoy', 0.7], trade: ['trade', 'reeve', 0.7],
  economy: ['treasury', 'reeve', 0.6], lawless: ['town', 'reeve', 0.6], settlement: ['town', 'reeve', 0.55], politics: ['annal', 'chronicler', 0.35],
  court: ['annal', 'chronicler', 0.25], rise: ['annal', 'chronicler', 0.9], fall: ['annal', 'chronicler', 0.9],
};

// Called for every record as it is logged: returns { text, ids } naming those who had a hand in it.
export function handsFor(sim, e, id) {
  const rule = RULES[e.cat];
  if (!rule || (e.importance || 2) < 2 || chance(sim, id, 1) >= rule[2]) return null;
  let [lines, role] = rule;
  if (e.sub === 'raid') { lines = 'raid'; role = 'reeve'; }
  const realms = (e.realms || []).filter((r) => r != null && sim.realms[r]);
  const townId = e.settlements?.length ? e.settlements[0] : null, town = townId != null ? sim.settlements[townId] : null;
  const two = lines === 'battle' || lines === 'peace';
  const parties = e.voice?.winner != null && e.voice?.loser != null ? [e.voice.winner, e.voice.loser] : realms.slice(0, 2);
  const who = two ? parties : [lines === 'raid' && town ? town.realm : realms[0]];
  const out = { text: [], ids: [] };
  who.forEach((r, k) => {
    // a record with no town still has a realm: its capital answers for it
    const p = holder(sim, role, r ?? town?.realm, role === 'reeve' ? townId : null);
    const realm = sim.realms[p?.realm];
    if (!p || !realm) return;
    const place = town?.name || sim.settlements[p.town]?.name || realm.name;
    // two sides of one record never get the same sentence
    const list = DID[lines], at = (pick(sim, id, 2, list.map((_, i) => i)) + k * 3) % list.length;
    const line = list[at].replace(/\{who\}/g, handFull(p)).replace(/\{place\}/g, place).replace(/\{realm\}/g, realm.name);
    out.text.push(line.replace(/\b([Tt])he The\b/g, '$1he')); out.ids.push(p.id);
  });
  return out.ids.length ? { text: out.text.join(' '), ids: out.ids } : null;
}
