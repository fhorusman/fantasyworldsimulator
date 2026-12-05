// Stage 23: assassins and redemption. A sovereign that has heard of a hero sends someone after them. The sin tilts the
// method. A corrupted assassin who is stopped can, rarely, be reached and made themself again.
// All numbers are tuning choices. Draws from the sovereign's random stream (`sim.demonRng`).
import { clamp } from '../core/rng.js';
import { RACES } from './defs.js';
import { newCharacter, fullName, kill } from './realms.js';
import { SIN } from './sins.js';
import * as company from './company.js';
import { omen } from './trials.js';
import { has } from './herotraits.js';

export const NEWS_KM = 600;   // word of a hero takes a year more for every this many km
export const NOTICE = 3;      // fame a hero needs before the sovereign thinks them worth a knife

// `often`: how readily the sin sends one; `turned`: share who are corrupted people rather than the sin's own servants;
// `edge`: change to the hero's chance of stopping the attempt
export const METHODS = {
  pride: { label: 'Open challenger', often: 0.9, turned: 0.6, edge: 0, how: 'walked up in broad daylight and named the hero to single combat' },
  sloth: { label: 'Sleep-bringer', often: 0.5, turned: 0.5, edge: 0.05, how: 'came softly in the night to bring a sleep with no waking' },
  lust: { label: 'Seducer', often: 1.2, turned: 0.7, edge: -0.05, how: 'came with soft words and a hidden blade' },
  envy: { label: 'Resentful double', often: 1, turned: 0.85, edge: 0, how: 'came wearing the manner of an admirer and hating every song sung of the hero' },
  wrath: { label: 'War band', often: 1.1, turned: 0.5, edge: 0.1, how: 'fell on the camp at the head of a screaming war band' },
  greed: { label: 'Hired blade', often: 1.2, turned: 0.7, edge: 0, how: 'came paid in advance, with a purse to spare for anyone at the hero’s fire' },
  gluttony: { label: 'Poisoner', often: 0.9, turned: 0.6, edge: 0.02, how: 'came as a cook with a gift for the pot' },
};
export const OUTCOMES = { slain: 'The hero is slain', shield: 'A companion dies in the hero’s place', bought: 'A companion is bought', wounded: 'The hero is wounded', killed: 'The assassin is killed', escaped: 'The assassin escapes', saved: 'The assassin is saved' };
export const PATHS = { join: 'Joined the hero', home: 'Went home', hide: 'Went into hiding', temple: 'Atones in a temple', bandit: 'Turned bandit' };

const here = (h) => h.road[h.road.length - 1];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function record(sim, h, api, sub, title, text, fields, people = [], importance = 3) {
  const at = here(h);
  const id = sim.log({ cat: 'demon', sub, title, text, fields, x: at.x, y: at.y, settlements: at.settlement != null ? [at.settlement] : [], realms: [h.realm], importance, causes: [h.events[0]] });
  h.events.push(id);
  for (const c of people) (c.record ||= []).push(id);
  api.tally(sim, sub);
  return id;
}

// has word of this hero reached the sovereign?
export const heard = (sim, S, h) => h.renown >= NOTICE && sim.year >= h.called + 2 + Math.floor(dist(here(h), S) / NEWS_KM);

// a town to take someone from: under the sovereign if it holds any, otherwise near the hero
function origin(sim, S, h) {
  const rng = sim.demonRng;
  const ok = (r) => r.race !== 'undead' && r.race !== 'merfolk';
  let pool = sim.aliveRealms().filter((r) => ok(r) && r.dominion).flatMap((r) => sim.placesOf(r));
  if (!pool.length) pool = sim.aliveRealms().filter(ok).flatMap((r) => sim.placesOf(r)).filter((s) => dist(s, here(h)) < 900);
  return pool.length ? rng.pick(pool) : null;
}

function make(sim, S, h) {
  const rng = sim.demonRng, m = METHODS[S.sin];
  const s = rng.chance(m.turned) ? origin(sim, S, h) : null;
  if (!s) return { turned: false, name: `a ${SIN[S.sin].servant === 'warbehemoth' ? 'war behemoth' : { ifrit: 'ifrit', sleeper: 'sleeping demon', incubus: 'demon of the court of delights', leviathan: 'spawn of the leviathans', wendigo: 'wendigo', taotie: 'taotie' }[SIN[S.sin].servant]}` };
  const race = sim.realms[s.realm].race;
  const c = newCharacter(sim, race, { age: Math.max(company.ADULT, RACES[race].adult) + rng.int(0, 15), realm: s.realm, role: 'assassin' });
  company.hale(sim, c);
  c.assassin = { year: sim.year, sovereign: S.id, hero: h.id, from: s.id, saved: null, path: null, due: null };
  return { turned: true, c, from: s, name: fullName(c) };
}

// the hero's chance to see it coming or fight it off
export function foilChance(sim, S, h) {
  const loves = company.sweethearts(h).length;
  let p = 0.44 + Math.min(0.25, 0.05 * company.withHero(h).length) + Math.min(0.2, (h.might / S.power) * 0.22) + METHODS[S.sin].edge;
  if (has(h, 'paranoid')) p += 0.15;
  if (h.nature === 'cautious') p += 0.1;
  if (S.sin === 'lust') p += (loves ? 0.2 : 0) - (h.nature === 'romancer' ? 0.15 : 0); // true bonds resist it
  if (S.known != null) p += 0.08; // a named sin is watched for
  return clamp(p, 0.2, 0.92);
}

export function saveChance(h) {
  let p = 0.1;
  if (has(h, 'merciful')) p *= 2;
  if (has(h, 'saintly')) p *= 1.8;
  if (has(h, 'merciless') || has(h, 'tyrannical')) p *= 0.15;
  if (['idealist', 'honour'].includes(h.nature)) p *= 1.5;
  if (['ruthless', 'avenger'].includes(h.nature)) p *= 0.4;
  if (h.belief === 'god') p += 0.04;
  return clamp(p, 0.01, 0.35);
}

function saved(sim, D, S, h, a, api) {
  const rng = sim.demonRng, c = a.c, hero = sim.chars[h.ch], n = fullName(hero);
  const w = {
    join: 3 + (h.belief === 'justice' ? 1 : 0) + (c.martial > 0.55 ? 1.5 : 0),
    home: 2.5, hide: 2,
    temple: 1 + c.piety * 2,
    bandit: 0.4 + c.cruelty * 1.4,
  };
  const path = rng.weighted(Object.keys(w), (k) => w[k]);
  c.assassin.saved = sim.year; c.assassin.path = path; c.role = path === 'bandit' ? 'brigand' : 'noble';
  const told = {
    join: `${c.female ? 'She' : 'He'} would not go home while the one who did this still sat on a throne, and took up arms beside ${n}.`,
    home: `${c.female ? 'She' : 'He'} set off for ${a.from.name} to find out who still waited there.`,
    hide: `Fearing both the sovereign and the neighbours, ${c.female ? 'she' : 'he'} slipped away where no one would ask a name.`,
    temple: `${c.female ? 'She' : 'He'} asked for the road to a temple, to atone for what had been done under the dark.`,
    bandit: `What the dark had taught did not wholly leave, and ${c.female ? 'she' : 'he'} took to robbing on the roads.`,
  }[path];
  if (path === 'join') {
    c.role = 'companion'; c.companionOf = h.id; c.realm = a.from.realm;
    (h.company ||= []).push({ ch: c.id, joined: sim.year, from: a.from.id, why: 'wants revenge on the one who turned them', belief: 'justice', bond: 25 + rng.int(0, 20), grievance: 0, love: 0, spark: rng.range(0, 0.5), skill: rng.range(0.6, 1), lover: false, status: 'with', ended: null, assassin: true });
  } else c.assassin.due = sim.year + rng.int(3, 8);
  api.tally(sim, `path:${path}`);
  return record(sim, h, api, 'assassin-saved', `${n} brings ${a.name} back from the dark`,
    `${n} had the blade at ${a.name}'s throat and spoke instead. The hold of ${S.name} broke, and a person from ${a.from.name} looked out again. ${told}`,
    [['Hero', n], ['Assassin', a.name], ['Sent by', `${S.name} ${S.by}`], ['Afterwards', PATHS[path]]], [hero, c], 4);
}

// one attempt. Returns true when the hero died of it.
export function attempt(sim, D, S, h, api) {
  const rng = sim.demonRng, hero = sim.chars[h.ch], n = fullName(hero), m = METHODS[S.sin];
  const a = make(sim, S, h);
  const who = a.turned ? `${a.name} of ${a.from.name}, whom the dark had taken,` : `${a.name[0].toUpperCase()}${a.name.slice(1)} sent by the throne`;
  const place = here(h).name;
  let result, tail = '';
  const mates = company.withHero(h);
  if (rng.chance(foilChance(sim, S, h))) {
    if (a.turned && rng.chance(saveChance(h))) result = 'saved';
    else if (a.turned && rng.chance(0.4)) { result = 'escaped'; tail = 'The hero saw it coming, and the assassin fled.'; slipAway(sim, a.c, rng); }
    else { result = 'killed'; tail = 'The hero saw it coming, and the assassin died there.'; if (a.turned) kill(sim, a.c, `slain trying to murder ${n}`); }
  } else {
    const w = { slain: 0.3, shield: mates.length ? 0.35 : 0, bought: S.sin === 'greed' && mates.some((x) => !x.lover) ? 0.45 : 0, wounded: 0.45 };
    result = rng.weighted(Object.keys(w).filter((k) => w[k] > 0), (k) => w[k]);
    if (result === 'slain') tail = `${n} did not live to see the morning.`;
    if (result === 'wounded') { h.might *= 0.9; h.rest = Math.max(h.rest || 0, sim.year + 2); h.doubts += S.sin === 'sloth' || S.sin === 'envy' ? 2 : 1; tail = `${n} lived, badly hurt.`; }
    if (result === 'shield') {
      const x = [...mates].sort((p, q) => q.bond - p.bond)[0];
      tail = `${fullName(sim.chars[x.ch])} stepped between, and died of it.`;
      a.shield = x;
    }
    if (result === 'bought') {
      const x = mates.filter((q) => !q.lover).sort((p, q) => p.bond - q.bond)[0], o = sim.chars[x.ch];
      x.status = 'betrayed'; x.ended = sim.year; h.might *= 0.92; h.doubts++;
      omen(h, 'knife', { ch: o.id });
      tail = `${fullName(o)} took the purse and left a gate open, and was gone with the war chest.`;
    }
    if (a.turned) slipAway(sim, a.c, rng);
  }
  const id = record(sim, h, api, 'assassin', result === 'slain' ? `${n} is murdered at ${place}` : `An assassin comes for ${n}`,
    `Near ${place}, ${who} ${m.how}. ${tail || `${n} was ready.`}`,
    [['Hero', n], ['Assassin', a.name], ['Kind', a.turned ? 'A corrupted person' : 'A servant of the throne'], ['Method', m.label], ['Sent by', `${S.name} ${S.by}`], ['Outcome', OUTCOMES[result]]],
    a.turned ? [hero, a.c] : [hero], 4);
  (h.knives ||= []).push({ year: sim.year, event: id, ch: a.turned ? a.c.id : null, outcome: result });
  S.knives = (S.knives || 0) + 1;
  api.tally(sim, 'assassins'); api.tally(sim, `knife:${result}`); api.tally(sim, a.turned ? 'knife-turned' : 'knife-servant');
  if (result === 'shield') company.fallen(sim, h, a.shield, api, `taking the blow an assassin meant for ${n}`);
  if (result === 'saved') h.knives[h.knives.length - 1].saved = saved(sim, D, S, h, a, api);
  if (result === 'slain') { kill(sim, hero, `murdered by an assassin of ${S.name}`); return true; }
  return false;
}

// an assassin who got away is not heard of again, unless caught later
function slipAway(sim, c, rng) { c.assassin.due = sim.year + rng.int(2, 6); c.assassin.path = 'lost'; }

// what became of those who went their own way
function after(sim, D, api) {
  const rng = sim.demonRng;
  for (const h of D.heroes) for (const k of h.knives || []) {
    if (k.ch == null) continue;
    const c = sim.chars[k.ch], x = c.assassin;
    if (!x || x.due == null || sim.year < x.due) continue;
    x.due = null;
    if (!c.alive) continue;
    if (sim.age(c) >= c.deathAge) { kill(sim, c, 'old age'); continue; }
    const n = fullName(c), town = sim.settlements[x.from], S = D.sovereign;
    let title, text;
    if (x.path === 'lost') {
      // caught, or swallowed by the war
      kill(sim, c, rng.chance(0.5) ? 'run down by those who knew the face' : 'lost in the wars of the dark'); continue;
    }
    if (x.path === 'home') { title = `${n} is taken back at ${town.name}`; text = town.state !== 'gone' && rng.chance(0.65) ? `After years of sidelong looks, the people of ${town.name} count ${n} as one of their own again.` : `${town.name} would not have ${n} back, and the door stayed shut.`; }
    if (x.path === 'hide') {
      if (S && S.id === x.sovereign && rng.chance(0.3)) { kill(sim, c, `found and silenced by ${S.name}`); title = `${n} is found`; text = `${S.name} does not forget a broken tool. ${n} was found and silenced.`; }
      else { title = `${n} comes out of hiding`; text = `${n} gave a true name again, after years under a false one.`; }
    }
    if (x.path === 'temple') { title = `${n} ends a long penance`; text = `${n} was told the debt was paid, and chose to stay and tend the temple door for others who come back from the dark.`; c.role = 'noble'; }
    if (x.path === 'bandit') {
      if (rng.chance(0.55)) { kill(sim, c, 'hanged for robbery on the roads'); title = `${n} is hanged for robbery`; text = `The roads were the last refuge of ${n}, and they gave out.`; }
      else { c.role = 'noble'; title = `${n} leaves the roads`; text = `${n} took a pardon and gave up robbing.`; }
    }
    const id = sim.log({ cat: 'demon', sub: 'assassin-after', title, text, settlements: [town.id], realms: [town.realm], x: town.x, y: town.y, importance: 2, causes: [k.saved ?? k.event], fields: [['Once an assassin', n], ['Path', PATHS[x.path]]] });
    (c.record ||= []).push(id); api.tally(sim, 'assassin-after');
  }
}

// at most one attempt a year. Returns the hero who was killed, if any.
export function year(sim, D, api) {
  after(sim, D, api);
  const S = D.sovereign;
  if (!S || !S.alive || sim.year < (S.nextKnife || 0)) return null;
  const rng = sim.demonRng;
  const pool = D.heroes.filter((h) => h.status === 'rising' && h.sovereign === S.id && heard(sim, S, h) && sim.age(sim.chars[h.ch]) >= company.ADULT);
  if (!pool.length || !rng.chance(0.3 * METHODS[S.sin].often)) return null;
  const h = rng.weighted(pool, (q) => 1 + q.renown);
  S.nextKnife = sim.year + rng.int(3, 7);
  if (!S.knives) {
    const id = sim.log({ cat: 'demon', sub: 'assassin-sent', title: `${S.name} sends assassins`, x: S.x, y: S.y, importance: 3, causes: [S.events[S.events.length - 1]],
      text: `Word of ${fullName(sim.chars[h.ch])} and of what the hero has done reached ${S.name} ${S.by}. Not every threat is worth an army.`, fields: [['Sovereign', `${S.name} ${S.by}`], ['First mark', fullName(sim.chars[h.ch])]] });
    S.events.push(id);
  }
  return attempt(sim, D, S, h, api) ? h : null;
}
