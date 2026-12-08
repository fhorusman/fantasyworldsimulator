// How a hero's road ends: a bad, normal or good ending chosen from the hero's record, with the tone of the epilogue.
// Also captivity and what becomes of captives. All numbers are tuning choices. Draws from the sovereign's random
// stream (`sim.demonRng`).
import { value, facet } from './mind.js';
import { harm } from './body.js';
import { SIN } from './sins.js';
import { clamp } from '../core/rng.js';
import { GOVS } from './defs.js';
import { fullName, kill, crown } from './realms.js';
import * as company from './company.js';
import { HERO_TRAITS, traitsOf, has } from './herotraits.js';

export const CLASSES = { bad: 'Bad ending', normal: 'Normal ending', good: 'Good ending' };
export const TONES = { tragedy: 'Tragedy', irony: 'Irony', bleak: 'Bleak', comedy: 'Comedy', romantic: 'Romantic', hopeful: 'Hopeful' };
const F = (label, cls, tones, what) => ({ label, cls, tones, what });
export const FATES = {
  slain: F('Slain', 'bad', ['tragedy', 'bleak'], 'Killed by the sovereign.'),
  murdered: F('Murdered', 'bad', ['tragedy', 'irony'], 'Killed by an assassin of the sovereign.'),
  broken: F('Beaten and let go', 'bad', ['bleak', 'irony'], 'Beaten by the sovereign and sent home as a warning.'),
  corrupted: F('Corrupted', 'bad', ['tragedy', 'irony'], 'Lost to the dark before the war was won.'),
  succeeded: F('Became the sovereign', 'bad', ['tragedy', 'irony'], 'Won the last fight and was taken by what was left of the enemy.'),
  backstabbed: F('Backstabbed', 'bad', ['irony', 'tragedy'], 'Struck down by one who walked beside the hero.'),
  enslaved: F('Enslaved', 'bad', ['bleak', 'tragedy'], 'Taken alive and put in chains.'),
  tortured: F('Tortured to death', 'bad', ['tragedy', 'bleak'], 'Taken alive, and did not live long.'),
  trophy: F('Living trophy', 'bad', ['bleak', 'irony'], 'Kept alive beside the throne to be looked at.'),
  devoured: F('Devoured', 'bad', ['tragedy', 'bleak'], 'Given to the host.'),
  crystal: F('Sealed in crystal', 'bad', ['tragedy', 'bleak'], 'Imprisoned awake in crystal, not ageing.'),
  beast: F('Taken by a beast', 'bad', ['irony', 'bleak'], 'Died hunting a great beast.'),
  summit: F('Cut down by a hero', 'bad', ['irony', 'tragedy'], 'Killed at a summit by another who carried the sign.'),
  martyr: F('Won and died', 'normal', ['tragedy', 'hopeful'], 'Killed the sovereign and died of it.'),
  alone: F('Won, and alone', 'normal', ['bleak', 'irony'], 'Lived to the end with nobody left to share it.'),
  crippled: F('Crippled', 'normal', ['bleak', 'comedy', 'hopeful'], 'Lived, but will not carry a blade again.'),
  sacrifice: F('Saved by a sweetheart', 'normal', ['tragedy', 'romantic'], 'A sweetheart took the death that was meant for the hero.'),
  portal: F('Lost to another world', 'normal', ['comedy', 'irony', 'hopeful'], 'A stray portal opened and the hero went through.'),
  unfulfilled: F('Died unfulfilled', 'normal', ['bleak', 'tragedy'], 'Died with the sovereign unbeaten.'),
  home: F('Went home in peace', 'good', ['hopeful', 'comedy'], 'Hung up the blade and went home.'),
  wed: F('Married a sweetheart', 'good', ['romantic', 'hopeful', 'comedy'], 'Married the one loved on the road.'),
  harem: F('Kept a harem', 'good', ['comedy', 'romantic'], 'Settled down with every sweetheart.'),
  throne: F('Married into a throne', 'good', ['romantic', 'irony', 'hopeful'], 'Claimed a promised hand and the crown that came with it.'),
  wander: F('Set out again', 'good', ['hopeful', 'comedy'], 'Could not sit still, and took to the road once more.'),
  redeemed: F('Brought back from the throne', 'normal', ['hopeful', 'bleak', 'romantic'], 'Sat on the dark throne, was reached by someone who would not give up, and laid it down.'),
  freed: F('Freed from captivity', 'normal', ['hopeful', 'bleak'], 'Came out of captivity when the sovereign fell.'),
};

const nameOf = (sim, h) => fullName(sim.chars[h.ch]);
const homeName = (sim, h) => sim.settlements[h.home].name;

function set(sim, h, api, key, text, tone = null) {
  const f = FATES[key];
  h.fate = { key, cls: f.cls, tone: tone || sim.demonRng.pick(f.tones), year: sim.year, text };
  api.tally(sim, `fate:${key}`); api.tally(sim, `ending:${f.cls}`);
  return h.fate;
}

const QUIET = {
  maimed: ['crippled', (n) => `${n} laid the blade down on the road, being no longer able to lift it.`],
  assassinated: ['murdered', (n) => `${n} never saw the throne; the throne saw ${n} first.`],
  faded: ['unfulfilled', (n) => `${n} never stood at the throne with the matter settled.`],
  fallen: ['corrupted', (n) => `${n} is remembered in two ways, and the later one is louder.`],
  beast: ['beast', (n) => `The sovereign never had to lift a hand against ${n}.`],
  summit: ['summit', (n) => `${n} fell to one who carried the same sign.`],
  defeat: ['slain', (n) => `Nothing of ${n} came home but the story.`],
  broken: ['broken', (n) => `${n} lived, and spoke of the throne to nobody.`],
};

// a promise of a hand and a crown still good today
function promised(sim, h) {
  const p = h.promise, c = sim.chars[h.ch];
  if (!p || c.married) return null;
  const r = sim.realms[p.realm], o = sim.chars[p.ch];
  if (!r.alive || r.dominion || r.horde || !GOVS[r.gov].hereditary || !o.alive || o.married || o.kidnapped) return null;
  return { r, o };
}

// the epilogue of a hero who lived to see the end. Read before the company is disbanded.
function epilogue(sim, D, h, api) {
  const rng = sim.demonRng, c = sim.chars[h.ch], n = nameOf(sim, h);
  const mates = company.withHero(h), loves = company.sweethearts(h);
  const friends = D.heroes.some((o) => o !== h && ['friend', 'party'].includes(company.pairOf(D, h, o)?.state) && sim.chars[o.ch].alive);
  const lost = (h.company || []).filter((m) => m.status !== 'with').length;
  const scars = traitsOf(h).filter((t) => HERO_TRAITS[t.key].kind === 'scar').length;
  const p = promised(sim, h);
  const weights = {
    home: 2 + (['reluctant', 'cautious'].includes(h.nature) ? 3 : 0) + (h.belief === 'kin' ? 2 : 0) + (has(h, 'withdrawn') ? 2 : 0),
    wander: 1 + (['junkie', 'chaotic', 'liberator'].includes(h.nature) ? 2.5 : 0) + (h.belief === 'freedom' ? 1.5 : 0),
    wed: loves.length && loves.length < company.HAREM ? 6 + (has(h, 'devoted') ? 4 : 0) : 0,
    harem: company.inHarem(h) ? 10 : 0,
    throne: p ? 5 + (h.belief === 'glory' || h.belief === 'coin' ? 3 : 0) - (h.nature === 'reluctant' ? 3 : 0) : 0,
    alone: !mates.length && !friends && lost >= 2 ? 4 + scars : 0,
    crippled: 0.5 + (h.retreats || 0) * 0.8 + scars * 0.3,
    portal: 0.25,
  };
  // what the hero holds dear leans the ending, and so does what the road did to the body
  const m = c.mind;
  if (m) {
    const lean = (k) => (value(m, k) - 50) / 100;
    weights.home *= 1 + lean('family'); weights.wander *= 1 + lean('freedom'); weights.wed *= 1 + lean('family') * 0.6; weights.throne *= 1 + lean('power');
  }
  const hurt = harm(c);
  weights.crippled += (hurt.arm + hurt.march) * 5;
  const key = rng.weighted(Object.keys(weights).filter((k) => weights[k] > 0), (k) => weights[k]);
  let text, tone = null;
  if (key === 'home') text = `${n} went back to ${homeName(sim, h)} and asked to be left to the ordinary work of the place.`;
  if (key === 'wander') text = mates.length ? `${n} was gone again before the feasting ended, with ${mates.slice(0, 3).map((m) => fullName(sim.chars[m.ch])).join(', ')} alongside.` : `${n} was gone again before the feasting ended, alone.`;
  if (key === 'wed') {
    const m = [...loves].sort((a, b) => b.love - a.love)[0], o = sim.chars[m.ch];
    c.married = true; o.married = true; c.spouse = o.id; o.spouse = c.id; (o.record ||= []);
    text = `${n} married ${fullName(o)}, and the two made a house far from any throne of the dark.`;
  }
  if (key === 'harem') {
    c.married = true; for (const m of loves) sim.chars[m.ch].married = true;
    const rivals = Object.entries(h.hearts || {}).some(([k, t]) => t.state === 'rivals' && loves.filter((m) => k.split(':').includes(String(m.ch))).length === 2);
    text = `${n} settled down with ${loves.map((m) => fullName(sim.chars[m.ch])).join(', ')}. ${rivals ? 'The household is famous for its shouting.' : 'The household is famous for its peace.'}`;
    tone = rivals ? 'comedy' : 'romantic';
  }
  if (key === 'throne') {
    const { r, o } = p, old = sim.ruler(r);
    c.married = true; o.married = true; c.spouse = o.id; o.spouse = c.id;
    if (old && old.id !== c.id) { old.role = 'noble'; }
    crown(sim, r, c); r.legitimacy = Math.min(100, r.legitimacy + 10); r.stability = Math.min(100, r.stability + 6);
    h.crowned = r.id;
    text = `${n} came to collect a promise: the hand of ${fullName(o)} and the crown of ${r.name}.${old && old.id !== o.id ? ` ${fullName(old)} stepped down.` : ''}`;
    const id = sim.log({ cat: 'demon', sub: 'hero-crowned', title: `${n} takes the throne of ${r.name}`, text, realms: [r.id], importance: 4, causes: [h.events[0]] });
    h.events.push(id); sim.remember(r, 'hero-crowned', id);
  }
  if (key === 'alone') text = `${n} won, and found nobody left to tell it to.`;
  if (key === 'crippled') { c.crippled = sim.year; c.martial = clamp(c.martial - 0.4, 0, 1); text = `${n} came home with a wound that never closed, and will not carry a blade again.`; }
  if (key === 'portal') { text = `On the road home a stray portal opened, and ${n} went through it to another world.`; kill(sim, c, 'passed through a portal to another world'); }
  return set(sim, h, api, key, text, tone);
}

// give a finished hero an ending. `how` is the way the road ended.
export function decide(sim, D, h, how, api) {
  if (h.fate) return h.fate;
  const quiet = QUIET[how];
  if (quiet) return set(sim, h, api, quiet[0], quiet[1](nameOf(sim, h)));
  const c = sim.chars[h.ch];
  if (how === 'victory-death' || !c.alive) return set(sim, h, api, 'martyr', `${nameOf(sim, h)} did not see the morning that the deed bought.`);
  return epilogue(sim, D, h, api);
}

export const mark = set;

// one who would strike a victor from behind: a sour companion, or a hero at the throne who hates this one
export function traitor(D, h, helpers) {
  const foe = helpers.find((o) => ['enemy', 'rival'].includes(company.pairOf(D, h, o)?.state));
  const sour = company.withHero(h).filter((m) => !m.lover && m.grievance >= 15 && m.grievance > m.bond * 0.2).sort((a, b) => b.grievance - a.grievance)[0];
  if (foe) return { ch: foe.ch, p: company.pairOf(D, h, foe).state === 'enemy' ? 0.3 : 0.1 };
  return sour ? { ch: sour.ch, p: 0.12 } : null;
}

export const CAPTIVE = ['enslaved', 'tortured', 'trophy', 'devoured', 'crystal'];
const LIVING = ['enslaved', 'trophy', 'crystal'];
const TOLD = {
  enslaved: (n, s) => `${n} was not allowed to die. ${s} put the hero in chains among the other slaves.`,
  tortured: (n, s) => `${n} was taken alive, and ${s} took a season over the rest.`,
  trophy: (n, s) => `${s} keeps ${n} alive beside the throne, for visitors to see.`,
  devoured: (n, s) => `${s} gave ${n} to the host.`,
  crystal: (n, s) => `${s} sealed ${n} awake in crystal.`,
};

// what its mind does with a captive: the one who marked it is made to pay, the vain keep a trophy
function keeping(S, h, k) {
  const m = S.mind, grudge = S.marks?.some((q) => q.ch === h.ch);
  if (k === 'tortured') return (grudge ? 2.5 : 1) * (m ? 1 + (value(m, 'vengeance') - 50) / 100 : 1);
  if (k === 'trophy' || k === 'crystal') return (grudge && k === 'trophy' ? 2 : 1) * (m ? 1 + (facet(m, 'vanity') - 50) / 100 : 1);
  return grudge ? 0.5 : 1;
}

// a beaten hero taken alive: some die of it, some wait for the sovereign to fall
export function capture(sim, S, h, api) {
  const rng = sim.demonRng, c = sim.chars[h.ch], n = nameOf(sim, h);
  const key = rng.weighted(CAPTIVE, (k) => ({ enslaved: 3, tortured: 2, trophy: 1.5, devoured: 1.5, crystal: 2 }[k]) * (SIN[S.sin]?.fate === k ? 4 : 1) * keeping(S, h, k));
  const text = TOLD[key](n, `${S.name} ${S.by}`);
  if (!LIVING.includes(key)) kill(sim, c, key === 'devoured' ? `devoured by the host of ${S.name}` : `tortured to death by ${S.name}`);
  set(sim, h, api, key, text);
  return LIVING.includes(key);
}

// the sovereign is truly dead: those it held come out, if they have lived that long
export function release(sim, D, api) {
  const rng = sim.demonRng;
  for (const h of D.heroes) {
    if (h.status !== 'captive') continue;
    const c = sim.chars[h.ch], n = nameOf(sim, h), was = h.fate.key, years = sim.year - h.endYear;
    if (was === 'crystal') c.deathAge += years; // no time passed inside
    const lives = sim.age(c) < c.deathAge && rng.chance(was === 'enslaved' ? 0.7 : 0.85);
    h.status = 'released'; h.freed = sim.year; h.captivity = was;
    if (!lives) kill(sim, c, was === 'enslaved' ? 'worn out in bondage' : 'died in the sovereign’s keeping');
    const text = lives ? (was === 'crystal' ? `The crystal cracked when the sovereign died, and ${n} stepped out not a day older, ${years} years late.` : `${n} walked free after ${years} year${years === 1 ? '' : 's'}, and was slow to answer to the name.`)
      : `The sovereign fell too late for ${n}.`;
    if (lives) { h.fate = null; set(sim, h, api, 'freed', text); }
    const id = sim.log({ cat: 'demon', sub: lives ? 'hero-freed' : 'hero-captive-death', title: lives ? `${n} is freed` : `${n} dies in captivity`, text, realms: [h.realm], importance: 3, causes: [h.events[0]] });
    h.events.push(id); h.epic += ` ${text}`; (c.record ||= []).push(id);
  }
}
