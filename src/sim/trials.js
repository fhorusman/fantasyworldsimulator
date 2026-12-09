// Tragedy cards: what befalls a hero on the road, how the hero answers, and what the answer leaves behind.
// A card answers itself, weighted by nature, belief and traits, so a seed always keeps one history.
// All numbers are tuning choices. Draws from the sovereign's random stream (`sim.demonRng`).
import { mindOf, think, broke, heroBreak, nudge } from './mind.js';
import { clamp } from '../core/rng.js';
import { fullName, kill } from './realms.js';
import * as company from './company.js';
import { HERO_TRAITS, OPPOSED, MAX_TRAITS, STRAIN_BREAK, traitsOf, has } from './herotraits.js';

const here = (h) => h.road[h.road.length - 1];
const nameOf = (sim, h) => fullName(sim.chars[h.ch]);

// `by`: natures and beliefs that lean to an answer. `like`: traits that lean to it. `get`: the trait it leaves.
const A = (key, label, get, strain, by, like, tell) => ({ key, label, get, strain, by, like, tell });
export const CARDS = {
  burned: { title: 'The town that burned', when: 'A town the hero once walked through is struck while the hero is away.', answers: [
    A('rebuild', 'Rebuild it', 'steadfast', 0, ['idealist', 'liberator', 'honour', 'kin', 'god'], ['saintly', 'hopeful'], (n, x) => `${n} went back to ${x.town} and carried stone until the walls stood again.`),
    A('hunt', 'Hunt the culprit', 'vengeful', 0, ['avenger', 'junkie', 'ruthless', 'justice', 'glory'], ['merciless'], (n, x) => `${n} stood in the ashes of ${x.town} and swore to find who lit them.`),
    A('blame', 'Take the blame', 'haunted', 1, ['reluctant', 'cautious', 'idealist'], ['despairing', 'withdrawn'], (n, x) => `${n} could not stop counting the dead of ${x.town}, nor the days it would have taken to get there.`),
  ] },
  companion: { title: 'A companion falls', when: 'A companion dies in battle.', answers: [
    A('carry', 'Carry their dream', 'resolute', 0, ['honour', 'liberator', 'idealist', 'god', 'freedom'], ['steadfast', 'hopeful'], (n, x) => `${n} took up what ${x.who} had wanted from the world and made it part of the road.`),
    A('alone', 'Never recruit again', 'lonewolf', 1, ['avenger', 'cautious', 'reluctant'], ['paranoid', 'withdrawn'], (n, x) => `Over the grave of ${x.who}, ${n} said that nobody else would be buried on this road.`),
    A('break', 'Break', 'despairing', 2, ['reluctant', 'romancer', 'chaotic'], ['haunted'], (n, x) => `After ${x.who} died, ${n} sat for a season and could not say what any of it was for.`),
  ] },
  knife: { title: 'The knife at night', when: 'A companion betrays the hero.', answers: [
    A('forgive', 'Forgive', 'merciful', 0, ['idealist', 'honour', 'romancer', 'god'], ['saintly', 'hopeful'], (n, x) => `${n} caught up with ${x.who}, heard the reasons, and let the traitor walk away alive.`),
    A('execute', 'Execute the traitor', 'merciless', 0, ['ruthless', 'avenger', 'justice', 'coin'], ['vengeful', 'hardened'], (n, x) => `${n} tracked down ${x.who} and did not stay to hear the reasons.`),
    A('trust', 'Trust nobody', 'paranoid', 1, ['cautious', 'reluctant', 'chaotic'], ['haunted', 'secretive'], (n, x) => `Since the night ${x.who} left with the maps, ${n} sleeps with a blade in hand.`),
  ] },
  late: { title: 'Too late', when: 'A sweetheart dies in battle.', answers: [
    A('train', 'Grieve and train', 'tempered', 0, ['honour', 'liberator', 'cautious', 'god', 'justice'], ['resolute', 'steadfast'], (n, x) => `${n} mourned ${x.who} in the practice yard, from before light until after dark.`),
    A('forbidden', 'Seek forbidden power', 'tainted', 1, ['ruthless', 'avenger', 'chaotic', 'glory', 'coin'], ['vengeful', 'despairing'], (n, x) => `So that nobody would be taken as ${x.who} was, ${n} opened books that the priests keep shut.`),
    A('withdraw', 'Withdraw', 'withdrawn', 2, ['reluctant', 'romancer', 'idealist', 'kin'], ['haunted'], (n, x) => `Without ${x.who}, ${n} turned from the songs and from anyone who came singing them.`),
  ] },
  hostage: { title: 'The hostage choice', when: 'The monsters leave the hero time to save a town or a companion, not both.', answers: [
    A('many', 'Save the many', 'pragmatic', 1, ['cautious', 'liberator', 'justice', 'freedom'], ['hardened', 'cunning'], (n, x) => `${n} held the gate of ${x.town} while ${x.who} was left to the dark.`),
    A('one', 'Save the one', 'devoted', 1, ['romancer', 'reluctant', 'kin'], ['merciful'], (n, x) => `${n} cut a way to ${x.who}, and ${x.town} paid for the hours it took.`),
    A('both', 'Try to save both', 'legendary', 0, ['junkie', 'idealist', 'chaotic', 'honour', 'glory'], ['hopeful', 'resolute', 'reckless'], (n, x) => `${n} refused to choose between ${x.town} and ${x.who}.`),
  ] },
  crowd: { title: 'The ungrateful crowd', when: 'People the hero has just saved turn on the hero.', answers: [
    A('endure', 'Endure it', 'saintly', 0, ['idealist', 'honour', 'god'], ['merciful', 'steadfast'], (n, x) => `The people of ${x.town} threw stones, and ${n} stayed to mend the well.`),
    A('leave', 'Walk away', 'cynical', 1, ['reluctant', 'cautious', 'junkie', 'coin', 'freedom'], ['paranoid', 'withdrawn'], (n, x) => `${n} left ${x.town} in the night and said the next one could save itself.`),
    A('punish', 'Punish them', 'tyrannical', 1, ['ruthless', 'chaotic', 'avenger'], ['merciless', 'tainted'], (n, x) => `${n} made ${x.town} pay for its thanklessness, and it will not forget.`),
  ] },
  face: { title: 'The face of the enemy', when: 'A general the hero could cut down is someone from a place the hero knows.', answers: [
    A('redeem', 'Redeem them', 'hopeful', 0, ['idealist', 'liberator', 'romancer', 'god', 'kin'], ['merciful', 'saintly'], (n, x) => `${n} would not strike ${x.who}, and talked until the mark of the dark let go.`),
    A('slay', 'Slay them', 'hardened', 1, ['honour', 'junkie', 'avenger', 'justice', 'glory'], ['merciless', 'vengeful'], (n, x) => `${n} knew the face of ${x.who} and struck all the same.`),
    A('hide', 'Spare them and hide it', 'secretive', 1, ['cautious', 'chaotic', 'reluctant', 'coin'], ['paranoid', 'cunning'], (n, x) => `${n} let ${x.who} slip away by a back road and told the realm the general was dead.`),
  ] },
  defeat: { title: 'First defeat', when: 'The hero flees the sovereign for the first time.', answers: [
    A('study', 'Study the enemy', 'cunning', 0, ['cautious', 'liberator', 'coin', 'justice'], ['pragmatic', 'tempered'], (n) => `${n} drew the whole fight in the dirt, again and again, until the flaw showed.`),
    A('drink', 'Drink to forget', 'broken', 2, ['reluctant', 'chaotic', 'romancer'], ['despairing', 'haunted'], (n) => `${n} was found in a back room, asking not to be called by that name.`),
    A('oath', 'Swear an oath', 'oathbound', 0, ['honour', 'avenger', 'junkie', 'god', 'glory'], ['resolute', 'vengeful'], (n) => `Before witnesses, ${n} swore to stand before the throne again and not to turn away.`),
  ] },
};
export const REDEMPTION = { title: 'A way back', when: 'Years after a scar, something offers to heal it. Friends and sweethearts make it likelier.' };

function record(sim, h, api, sub, title, text, fields, importance = 3, people = []) {
  const at = here(h);
  const id = sim.log({ cat: 'demon', sub, title, text, fields, x: at.x, y: at.y, settlements: at.settlement != null ? [at.settlement] : [], realms: [h.realm], importance, causes: [h.events[0]] });
  h.events.push(id);
  for (const c of [sim.chars[h.ch], ...people]) (c.record ||= []).push(id);
  api.tally(sim, sub);
  return id;
}

function lose(h, key) { h.traits = traitsOf(h).filter((t) => t.key !== key); }

// returns what the new trait pushed out
function gain(sim, h, key) {
  h.traits ||= [];
  if (has(h, key)) return [];
  const out = [];
  for (const [a, b] of OPPOSED) { const other = a === key ? b : b === key ? a : null; if (other && has(h, other)) { lose(h, other); out.push(other); } }
  if (h.traits.length >= MAX_TRAITS) { const old = h.traits.find((t) => HERO_TRAITS[t.key].kind === 'gift') || h.traits[0]; lose(h, old.key); out.push(old.key); }
  h.traits.push({ key, year: sim.year });
  return out;
}

function strained(sim, h, much, api) {
  h.strain = Math.max(0, (h.strain || 0) + much);
  if (h.strain < STRAIN_BREAK) return;
  const open = ['haunted', 'despairing', 'paranoid', 'broken', 'cynical'].filter((k) => !has(h, k));
  h.strain = 0;
  if (!open.length) return;
  const key = sim.demonRng.weighted(open, (k) => heroBreak(sim, sim.chars[h.ch], k));
  gain(sim, h, key);
  const m = mindOf(sim, sim.chars[h.ch]);
  if (m) broke(sim, m, key === 'paranoid' ? 'madness' : key === 'cynical' ? 'drink' : 'retreat');
  const n = nameOf(sim, h);
  record(sim, h, api, 'breaking', `${n} reaches a breaking point`, `Too much has happened too close together. Something in ${n} gave way: ${HERO_TRAITS[key].what.toLowerCase()}`, [['Hero', n], ['Gained', HERO_TRAITS[key].label]], 4);
}

function choose(sim, h, card) {
  return sim.demonRng.weighted(card.answers, (a) => (1 + 1.6 * a.by.includes(h.nature) + 0.9 * a.by.includes(h.belief)) * (1 + 1.2 * a.like.filter((k) => has(h, k)).length));
}

// play one card; `x` names the town and the person it is about. Returns the key of the answer.
export function play(sim, h, key, x, api, extra = '') {
  const card = CARDS[key], a = choose(sim, h, card), n = nameOf(sim, h);
  const out = gain(sim, h, a.get);
  h.trials ||= [];
  const entry = { card: key, answer: a.key, year: sim.year, trait: a.get, event: null };
  h.trials.push(entry); h.lastTrial = sim.year;
  const person = x.ch != null ? [sim.chars[x.ch]] : [];
  entry.event = record(sim, h, api, 'trial', `${card.title}: ${n}`, `${a.tell(n, x)}${extra}`, [
    ['Hero', n], ['Card', card.title], ['Answer', a.label], ['Gained', HERO_TRAITS[a.get].label],
    ...(out.length ? [['Lost', out.map((k) => HERO_TRAITS[k].label).join(', ')]] : []),
    ['Other answers', card.answers.filter((b) => b !== a).map((b) => b.label).join(', ')],
  ], 4, person);
  api.tally(sim, `card:${key}`); api.tally(sim, `answer:${key}:${a.key}`);
  // the card stays with the hero
  think(sim, mindOf(sim, sim.chars[h.ch]), { key: `card:${key}`, text: `${card.title.toLowerCase()} on the road`, w: a.strain > 0 ? -9 * a.strain - 6 : 12, about: 'loyalty', years: 15, event: entry.event });
  // what was lived through changes who lives on
  const heart = sim.chars[h.ch].mind;
  if (a.strain > 0) { nudge(heart, 'anxiety', 4); nudge(heart, 'trust', -3); } else { nudge(heart, 'perseverance', 3); nudge(heart, 'bravery', 2); }
  strained(sim, h, a.strain, api);
  return a.key;
}

export const faced = (h, key) => (h.trials || []).some((t) => t.card === key);

// something has happened: the card waits until the year's end. A hero meets each card only once.
export function omen(h, key, x = {}) {
  if (h.status !== 'rising' || faced(h, key) || (h.omens ||= []).some((o) => o.key === key)) return;
  h.omens.push({ key, ...x });
}

// the weightiest first
const ORDER = ['late', 'defeat', 'companion', 'knife', 'burned', 'hostage', 'crowd'];

const EFFECT = {
  burned(sim, h, a, x) {
    const s = sim.settlements[x.place];
    if (a === 'rebuild' && s.state !== 'gone') { s.unrest = Math.max(0, s.unrest - 20); h.renown += 2; }
  },
  knife(sim, h, a, x) {
    const c = sim.chars[x.ch];
    if (a === 'execute' && c.alive) { kill(sim, c, `executed for betraying ${nameOf(sim, h)}`); company.offend(h, ['god', 'freedom', 'kin'], 15); }
  },
  crowd(sim, h, a, x) {
    const s = sim.settlements[x.place];
    if (a === 'endure') { h.renown += 1.5; s.unrest = Math.max(0, s.unrest - 10); }
    if (a === 'punish') { s.unrest = Math.min(100, s.unrest + 25); h.renown = Math.max(0, h.renown - 3); h.doubts++; company.offend(h, ['freedom', 'justice', 'kin', 'god'], 30); }
  },
  defeat(sim, h, a) { if (a === 'study') h.weakness = Math.min(3, h.weakness + 1); },
};

// the hostage choice settles the fate of a town and of a companion
function hostage(sim, D, S, h, o, api) {
  const rng = sim.demonRng, s = sim.settlements[o.place], m = company.withHero(h).find((q) => q.ch === o.ch);
  if (!m || s.state === 'gone') return;
  const c = sim.chars[m.ch];
  const x = { town: s.name, who: fullName(c), ch: c.id };
  const toll = () => { const dead = Math.round(s.pop * 0.12); s.pop -= dead; S.killed += dead; s.unrest = Math.min(100, s.unrest + 15); return ` ${dead.toLocaleString('en-US')} died there.`; };
  const gone = () => company.fallen(sim, h, m, api, 'left to the monsters when the hero could not be in two places');
  const a = play(sim, h, 'hostage', x, api);
  if (a === 'many') { h.renown += 2; gone(); } else if (a === 'one') { m.bond = Math.min(100, m.bond + 30); const t = toll(); sim.events[h.trials[h.trials.length - 1].event].text += t; } else {
    const ok = rng.chance(clamp(0.2 + (h.might / S.power) * 0.5, 0.2, 0.7));
    const entry = h.trials[h.trials.length - 1], e = sim.events[entry.event];
    if (ok) { h.renown += 6; e.text += ' Against all sense, both were saved.'; api.tally(sim, 'bothSaved'); } else {
      lose(h, 'legendary'); gain(sim, h, 'reckless'); entry.trait = 'reckless';
      e.fields.find((f) => f[0] === 'Gained')[1] = HERO_TRAITS.reckless.label;
      e.text += ` Both were lost.${toll()}`; gone(); api.tally(sim, 'bothLost');
    }
  }
}

function redemption(sim, D, h, api) {
  const rng = sim.demonRng;
  const scar = traitsOf(h).find((t) => HERO_TRAITS[t.key].kind === 'scar' && sim.year - t.year >= 3);
  if (!scar) return false;
  const love = company.sweethearts(h)[0];
  const friend = D.heroes.find((o) => o !== h && o.status === 'rising' && ['friend', 'party'].includes(company.pairOf(D, h, o)?.state));
  if (!rng.chance(0.12 + (love ? 0.07 : 0) + (friend ? 0.05 : 0) + (scar.key === 'broken' ? 0.15 : 0))) return false;
  const n = nameOf(sim, h), label = HERO_TRAITS[scar.key].label;
  const helper = love ? sim.chars[love.ch] : friend ? sim.chars[friend.ch] : null;
  // a deep taint does not always let go
  const healed = rng.chance(scar.key === 'tainted' || scar.key === 'tyrannical' ? 0.45 : 0.85);
  const who = helper ? fullName(helper) : 'a stranger at a roadside shrine';
  if (healed) { lose(h, scar.key); h.strain = Math.max(0, (h.strain || 0) - 1); h.healed = (h.healed || 0) + 1; }
  scar.year = healed ? scar.year : sim.year;
  record(sim, h, api, healed ? 'redemption' : 'redemption-refused', healed ? `${n} finds a way back` : `${n} turns from the way back`,
    healed ? `With the help of ${who}, ${n} laid down an old wound and is no longer ${label.toLowerCase()}.` : `${who[0].toUpperCase()}${who.slice(1)} offered ${n} a way back. The hero would not take it, and remains ${label.toLowerCase()}.`,
    [['Hero', n], ['Card', REDEMPTION.title], [healed ? 'Healed' : 'Kept', label]], 3, helper ? [helper] : []);
  return true;
}

// one card a year at most for each hero still walking
export function year(sim, D, api) {
  const S = D.sovereign;
  for (const h of D.heroes) {
    if (h.status !== 'rising' || !S) continue;
    const queue = (h.omens || []).sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
    const o = queue.shift();
    if (!o) { if (!redemption(sim, D, h, api) && h.strain > 0 && sim.demonRng.chance(0.15)) h.strain--; continue; }
    if (o.key === 'hostage') { hostage(sim, D, S, h, o, api); continue; }
    const x = { town: o.place != null ? sim.settlements[o.place].name : '', who: o.ch != null ? fullName(sim.chars[o.ch]) : '', ch: o.ch };
    const a = play(sim, h, o.key, x, api);
    EFFECT[o.key]?.(sim, h, a, o);
  }
}
