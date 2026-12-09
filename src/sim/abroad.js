// Stage 42: heroes meet the cultures on their road. Each people receives them by its own ways, judges their fame by
// what it honours, and leaves a little of itself behind. Chances come from the aim stream (`aim:<seed>`).
import { clamp } from '../core/rng.js';
import { AXIS_KEYS, cultureOf, townCulture, distance, note } from './culture.js';
import { SAYINGS } from './culture-data.js';
import { fullName } from './realms.js';
import * as mind from './mind.js';
import { standing } from './body.js';
import * as song from './song.js';

const A = Object.fromEntries(AXIS_KEYS.map((k, i) => [k, i]));
const KEPT = 12;
export const RECEPTIONS = {
  feast: 'was feasted', hearth: 'was given a place by the fire', toll: 'was let through, for a price', distrust: 'was watched and doubted', shut: 'found every door shut',
};

// what this nature's deeds are worth to a culture, -1 to 1, with the reason
function judged(h, x) {
  const by = {
    ruthless: [(0.5 - x('mercy')) * 1.2, 'its hard ways'], avenger: [(0.5 - x('mercy')) * 1.0, 'a road of vengeance'], liberator: [0.15 + (x('mercy') - 0.5) * 0.4, 'the freeing of the bound'],
    honour: [(x('honour') - 0.5) * 1.1, 'honour in the fight'], junkie: [(x('honour') - 0.5) * 0.8, 'love of battle'], cautious: [(0.5 - x('honour')) * 0.6, 'care before courage'],
    romancer: [(x('welcome') - 0.5) * 0.6, 'a roving heart'], chaotic: [(0.5 - x('hierarchy')) * 0.7 + (0.5 - x('tradition')) * 0.5, 'no regard for rank'],
    idealist: [(x('ritual') - 0.5) * 0.4 + (x('mercy') - 0.5) * 0.5, 'high ideals'], reluctant: [0, 'a burden not asked for'],
  };
  return by[h.nature] || [0, 'the road'];
}

// fame is judged by the culture that hears it
export function fameIn(sim, h, culture) {
  if (!culture) return { score: 0, why: [] };
  const x = (k) => culture.axes[A[k]], c = sim.chars[h.ch], why = [];
  const known = Math.min(1, h.renown / 30);
  const [lean, deed] = judged(h, x);
  let score = known * ((x('honour') - 0.35) * 0.7 + lean);
  if (Math.abs(lean) > 0.15 && known > 0.1) why.push(`${lean > 0 ? 'admires' : 'mislikes'} ${deed}`);
  const scars = standing(sim, c, culture), net = scars.awe - scars.scorn;
  if (Math.abs(net) > 0.1) why.push(net > 0 ? 'honours the scars' : 'mocks the scars');
  score += net * 0.5;
  score += song.fameBy(sim, c.id, culture);
  return { score: clamp(score, -1, 1), why };
}

// how the door is opened: welcome to strangers first, then fame, then kinship
export function warmthOf(sim, h, culture) {
  const x = (k) => culture.axes[A[k]], home = cultureOf(sim, h.realm), why = [];
  let v = (x('welcome') - 0.5) * 1.3;
  if (x('welcome') > 0.62) why.push('open doors are its way'); else if (x('welcome') < 0.38) why.push('it keeps its doors closed');
  const fame = fameIn(sim, h, culture);
  v += fame.score * 0.6; why.push(...fame.why);
  if (home && home.id !== culture.id && distance(home, culture) < 0.08) { v += 0.2; why.push('familiar, though not home'); }
  return { v: clamp(v, -1, 1), why };
}
const howFor = (v) => (v > 0.4 ? 'feast' : v > 0.12 ? 'hearth' : v > -0.1 ? 'toll' : v > -0.32 ? 'distrust' : 'shut');

// which value a culture's strongest leaning speaks of: [value when high, value when low]
const TEACHES = {
  honour: ['honour', 'wealth'], hierarchy: ['law', 'freedom'], tradition: ['craft', 'knowledge'], kin: ['family', 'freedom'], ritual: ['faith', 'knowledge'],
  commerce: ['wealth', 'honour'], welcome: ['loyalty', 'family'], harmony: ['nature', 'craft'], magic: ['knowledge', 'faith'], mercy: ['loyalty', 'vengeance'],
};

export function arrive(sim, h, p) {
  if (!sim.aim || p.id == null || !sim.culture) return;
  const culture = townCulture(sim, p.id), home = cultureOf(sim, h.realm);
  if (!culture || (home && culture.id === home.id)) { h.welcome = 0.15; return; }
  const { v, why } = warmthOf(sim, h, culture);
  h.welcome = v;
  song.arrive(sim, h, culture);
  h.met ||= [];
  const before = h.met.find((q) => q.culture === culture.id);
  if (before) { before.again = sim.year; return; }
  if (h.met.length >= KEPT) return;
  const rng = sim.aim.rng, how = howFor(v), warm = v > 0.12, cold = v < -0.1;
  const entry = { culture: culture.id, place: p.id, year: sim.year, how, why: why.slice(0, 3), learned: null };
  h.met.push(entry);
  const c = sim.chars[h.ch], m = mind.mindOf(sim, c);
  if (m && (warm || cold)) {
    // the strongest leaning of the place rubs off on a welcomed guest, and sours an unwelcome one
    const axis = AXIS_KEYS.reduce((a, k) => (Math.abs(culture.axes[A[k]] - 0.5) > Math.abs(culture.axes[A[a]] - 0.5) ? k : a), AXIS_KEYS[0]);
    const value = TEACHES[axis][culture.axes[A[axis]] > 0.5 ? 0 : 1];
    mind.nudge(m, value, warm ? 5 : -4, 'values');
    mind.nudge(m, 'trust', warm ? 3 : -3);
    entry.learned = { value, up: warm };
    mind.think(sim, m, { key: 'abroad', who: culture.id, text: warm ? `the welcome at ${p.name}` : `the cold door at ${p.name}`, w: warm ? 9 : -9, about: 'loyalty', years: 6 });
  }
  // sayings travel with the traveller
  if (warm && h.saying && SAYINGS[h.saying] && !culture.sayings.includes(h.saying) && culture.sayings.length < 5 && rng.chance(0.15)) {
    culture.sayings.push(h.saying);
    note(sim, culture, `took up a saying brought by ${fullName(c)}`);
    entry.gave = h.saying;
  }
  if (warm && culture.sayings.length && rng.chance(0.3)) h.saying = rng.pick(culture.sayings);
  else if (!h.saying && home?.sayings.length) h.saying = rng.pick(home.sayings);
  if (how === 'feast' || how === 'shut') {
    const id = sim.log({
      cat: 'demon', sub: how === 'feast' ? 'hero-feast' : 'hero-shut', importance: 1, x: p.x, y: p.y, realms: [p.realm], settlements: [p.id], causes: [h.events[0]],
      title: how === 'feast' ? `${p.name} feasts ${fullName(c)}` : `${p.name} shuts its doors on ${fullName(c)}`,
      text: how === 'feast' ? `${fullName(c)} came to ${p.name} a stranger and was feasted like a cousin.` : `${fullName(c)} came to ${p.name} and found every door shut.`,
      fields: [['Hero', fullName(c)], ['Why', why.join('; ') || 'the custom of the place']],
    });
    (c.record ||= []).push(id);
  }
}

// how like two travellers' hearts are, -1 (at odds) to 1 (of one mind)
export function affinity(sim, a, b) {
  const x = mind.mindOf(sim, a), y = mind.mindOf(sim, b);
  if (!x || !y) return 0;
  const gap = x.values.reduce((t, v, i) => t + Math.abs(v - y.values[i]), 0) / x.values.length;
  return clamp((15.5 - gap) / 8, -1, 1); // 15.5 is the usual gap between travellers: neither here nor there
}
