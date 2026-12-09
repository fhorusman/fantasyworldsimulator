// Heroes who answer the demon sovereign. Up to five live at once. Each has a nature and a belief that choose
// where they go and what they do there, and each leaves a road: the places visited, in order, with the feats done
// at each. All numbers are tuning choices. Draws from the sovereign's random stream (`sim.demonRng`).
import { mindOf, facet } from './mind.js';
import * as abroad from './abroad.js';
import * as body from './body.js';
import { clamp } from '../core/rng.js';
import { kmToCell } from '../gen/constants.js';
import { RACES } from './defs.js';
import { soldiersOf } from './war.js';
import { newCharacter, fullName, kill } from './realms.js';
import { travel } from './logistics.js';
import { huntBy } from './monsters.js';
import { learn as learnBeast } from './apex.js';
import * as assassins from './assassins.js';
import * as legion from './legion.js';
import * as sins from './sins.js';
import * as dynasty from './dynasty.js';
import * as company from './company.js';
import * as meet from './summit.js';
import * as trials from './trials.js';
import * as mark from './herotraits.js';
import * as ending from './endings.js';
import * as heir from './succession.js';
import * as reckon from './reckoning.js';
import * as song from './song.js';
import { GOVS } from './defs.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const here = (h) => h.road[h.road.length - 1];

export const MAX_HEROES = 5;
const ROAD_YEARS = 5; // no hero dares the throne sooner: time to meet, quarrel and swear
const THRONE = 1.1; // the sovereign's edge on its own ground, since heroes now come together
const HERO_BYNAMES = ['the Dawn-Marked', 'the Unbroken', 'Oathkeeper', 'Bright-Handed', 'the Lantern', 'Sunward', 'the Chosen of the Gods', 'Stormborn', 'the Last Hope', 'Pathfinder'];
const ROAD_KM = 900; // how far a hero looks for the next place

// `w`: how strongly each kind of errand pulls. `dare`: the share of the sovereign's might at which the hero goes for
// the throne. `patience`: years on the road before going anyway. `grow`: pace of growth. `fall`: pull of the dark.
export const NATURES = {
  liberator: { label: 'Liberator', often: 1.2, w: { free: 5, aid: 2, column: 1, ally: 1, train: 0.4 }, dare: 0.88, patience: 32, grow: 1, fall: 0.8, tale: 'This one cannot pass a chained town without stopping.', what: 'Goes for the dominions first and frees them one by one.' },
  junkie: { label: 'Battle junkie', often: 1, w: { beast: 5, free: 2.5, column: 3, train: 0.5 }, dare: 0.82, patience: 28, grow: 1.12, fall: 1, tale: 'This one is only happy against something that can win.', what: 'Hunts great beasts, generals and monster columns, and dares the throne early.' },
  romancer: { label: 'Romancer', often: 1.4, w: { charm: 5, ally: 2.5, aid: 1.5, column: 0.5, free: 0.5 }, dare: 0.86, patience: 34, grow: 0.92, fall: 1, tale: 'Every town on the way will remember a smile.', what: 'Wanders from city to city making friends, and finds backers easily.' },
  honour: { label: 'Honour-bound', often: 1, w: { aid: 3, free: 2, column: 2, ally: 1, train: 1 }, dare: 0.82, patience: 28, grow: 1, fall: 0.4, tale: 'A promise once given will be kept at any price.', what: 'Keeps faith with those who ask for help; the dark finds little hold.' },
  chaotic: { label: 'Chaotic', often: 0.8, w: { aid: 1, free: 1, column: 1, beast: 1, ally: 1, charm: 1, train: 1, seize: 1 }, dare: 0.8, patience: 30, grow: 1.02, fall: 1.4, tale: 'Nobody, the hero included, knows where the road goes next.', what: 'Does anything at all, and may challenge the throne on a whim.' },
  ruthless: { label: 'Ruthless', often: 0.8, w: { seize: 3, column: 2.5, free: 2, train: 1.5 }, dare: 0.86, patience: 28, grow: 1.1, fall: 2.4, tale: 'Whatever victory costs, someone else will pay it.', what: 'Takes what is needed from towns, grows fast, and is the likeliest to fall.' },
  idealist: { label: 'Idealist', often: 1, w: { aid: 5, ally: 2, free: 2, column: 0.5 }, dare: 0.84, patience: 30, grow: 0.95, fall: 0.7, tale: 'This one means to save every last soul.', what: 'Stops for anyone in need and talks realms into helping.' },
  cautious: { label: 'Cautious', often: 1, w: { train: 4, ally: 3, aid: 1, column: 0.8, free: 0.6 }, dare: 0.98, patience: 42, grow: 1.05, fall: 0.8, tale: 'No blow will be struck before it is certain to land.', what: 'Trains and gathers backing, and waits until nearly the equal of the sovereign.' },
  reluctant: { label: 'Reluctant', often: 0.7, w: { home: 4, aid: 2, train: 1, column: 1 }, dare: 0.95, patience: 40, grow: 0.95, fall: 0.8, tale: 'The sign was not asked for and is not welcome.', what: 'Stays near home and is slow to set out.' },
  avenger: { label: 'Avenger', often: 0.8, w: { column: 4, free: 3, train: 1.5 }, dare: 0.78, patience: 24, grow: 1.1, fall: 1.6, tale: 'Something was taken that will be paid for in blood.', what: 'Heads straight at the host and its generals, often too soon.' },
};

export const BELIEFS = {
  god: { label: 'The blessing god', w: { train: 1.4, aid: 1.2 }, tale: 'Prayer comes before every road.', what: 'Trains at holy work and tends the faithful.', fall: 0.7 },
  justice: { label: 'Justice', w: { free: 1.6, column: 1.1 }, tale: 'The wicked will be answered.', what: 'Seeks out dominions and their generals.', fall: 0.8 },
  glory: { label: 'Glory', w: { beast: 1.8, column: 1.4, charm: 1.2 }, tale: 'Songs are the only wage worth having.', what: 'Seeks famous foes.', fall: 1.1 },
  coin: { label: 'Coin', w: { ally: 1.5, seize: 1.5, aid: 0.7 }, tale: 'Even destiny should pay.', what: 'Courts rich backers and helps less for nothing.', fall: 1.3 },
  freedom: { label: 'Freedom', w: { free: 1.7, aid: 1.2, seize: 0.5 }, tale: 'No crown, dark or bright, should own a soul.', what: 'Breaks chains first.', fall: 0.9 },
  kin: { label: 'Their own people', w: { home: 1.6, aid: 1.4, ally: 0.8 }, tale: 'The hearths of home come first.', what: 'Looks after the home realm.', fall: 0.9 },
};

// ---- the road ----------------------------------------------------------------------------------------
function stopAt(year, p, leg = null) {
  return { year, settlement: p.id ?? null, name: p.name, x: Math.round(p.x), y: Math.round(p.y), path: leg ? leg.path : null, sea: leg ? leg.sea : false, feats: [] };
}

// the way from where the hero stands to a place, or null when there is none
function way(sim, h, p) {
  const from = h.at != null ? sim.settlements[h.at] : h.here;
  const t = travel(sim, sim.realms[h.realm], from, p, { sail: true });
  if (!t) return null;
  const step = Math.max(1, Math.ceil(t.path.length / 40));
  const path = t.path.filter((_, i) => i % step === 0 || i === t.path.length - 1).map(([x, y]) => [Math.round(x), Math.round(y)]);
  return { path, sea: t.mode === 'sea' || t.mode === 'swim' };
}

function arrive(sim, h, p, leg = undefined) {
  const last = h.road[h.road.length - 1];
  if (Math.hypot(last.x - p.x, last.y - p.y) < 8) return;
  const w = leg !== undefined ? leg : way(sim, h, p);
  let km = 0; const path = w?.path || [[last.x, last.y], [p.x, p.y]];
  for (let i = 1; i < path.length; i++) km += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  meet.spendTravel(sim, h, Math.max(km, Math.hypot(last.x - p.x, last.y - p.y)) * (w?.sea ? 0.4 : 1));
  h.road.push(stopAt(sim.year, p, w || { path: [[last.x, last.y], [Math.round(p.x), Math.round(p.y)]], sea: false }));
  if (p.id != null) { h.at = p.id; h.here = null; h.visits[p.id] = (h.visits[p.id] || 0) + 1; } else { h.at = null; h.here = { cell: p.cell, x: p.x, y: p.y }; }
  abroad.arrive(sim, h, p);
}

// pick a destination near the hero, preferring the near and the not yet visited, and go there
function goTo(sim, h, list, weight = () => 1) {
  const rng = sim.demonRng, me = h.road[h.road.length - 1];
  const reach = Math.min(ROAD_KM, meet.travelLeft(sim, h));
  const pool = list.filter((p) => dist(p, me) < reach);
  for (let k = 0; k < 3 && pool.length; k++) {
    const p = rng.weighted(pool, (q) => weight(q) / ((dist(q, me) + 120) * (1 + 2 * (h.visits[q.id] || 0))));
    const leg = dist(p, me) < 8 ? null : way(sim, h, p);
    if (leg || dist(p, me) < 8) { arrive(sim, h, p, leg); return p; }
    pool.splice(pool.indexOf(p), 1);
  }
  return null;
}

const towns = (sim, pred) => sim.aliveRealms().filter((r) => !r.dominion && r.race !== 'undead' && r.race !== 'merfolk' && pred(r)).flatMap((r) => sim.placesOf(r));

function feat(sim, h, c, line, at, title, text) {
  const id = sim.log({ cat: 'demon', sub: 'hero-deed', title, text, settlements: at?.id != null ? [at.id] : [], realms: at?.realm != null ? [at.realm] : [], x: at?.x, y: at?.y, importance: 3, causes: [h.events[h.events.length - 1]] }); // each step of the road follows from the one before
  h.events.push(id); h.feats.push({ year: sim.year, text: line, event: id, settlement: at?.id ?? null });
  song.deed(sim, h, h.feats[h.feats.length - 1]);
  h.road[h.road.length - 1].feats.push(h.feats.length - 1);
}

function duel(sim, h, id) {
  h.events.push(id);
  h.feats.push({ year: sim.year, text: `In year ${sim.year}, ${sim.events[id].title}.`, event: id, settlement: null, duel: true });
  h.road[h.road.length - 1].feats.push(h.feats.length - 1);
}

// a court that backs a hero may promise a hand, and the crown with it
function offerHand(sim, h, c, a, s, api) {
  if (h.promise || c.married || !GOVS[a.gov].hereditary || a.horde || !sim.demonRng.chance(0.45)) return;
  const free = (o) => o && o.alive && !o.married && !o.kidnapped && sim.age(o) >= Math.max(company.ADULT, RACES[o.race].adult);
  const ruler = sim.ruler(a);
  const o = (ruler?.children || []).map((i) => sim.chars[i]).find(free) || (free(ruler) ? ruler : null);
  if (!o) return;
  h.promise = { realm: a.id, ch: o.id, year: sim.year };
  feat(sim, h, c, `In year ${sim.year}, ${a.name} promised ${fullName(c)} the hand of ${fullName(o)}.`, s, `${a.name} promises a hand to ${fullName(c)}`, `If the ${sim.demon.sovereign.title.toLowerCase()} falls, ${fullName(c)} may have the hand of ${fullName(o)}, and the crown of ${a.name} with it.`);
  api.tally(sim, 'promises');
}

// ---- errands: each returns true when the hero did it this year -----------------------------------------
const AID = [
  (s) => `drove a band of raiders from ${s.name} with a borrowed spear`, (s) => `carried the sick of ${s.name} through the winter snows`,
  (s) => `stood alone at the gate of ${s.name} until help came`, (s) => `led the people of ${s.name} out of a burning house of stone`,
];
const CHARM = [
  (s) => `danced through the festival of ${s.name} and left with a dozen new friends`, (s) => `won the heart of half of ${s.name} and the temper of the other half`,
  (s) => `lingered in ${s.name} over songs, letters and promises`,
];

function aidAt(sim, h, c, s, api, lines, renown, verb) {
  const line = sim.demonRng.pick(lines)(s);
  feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} ${line}.`, s, `${fullName(c)} ${verb} ${s.name}`, `${fullName(c)} ${line}. The tale reaches the next valley by evening.`);
  s.unrest = Math.max(0, s.unrest - 15); sim.realms[s.realm].stability = Math.min(100, sim.realms[s.realm].stability + 1);
  h.renown += renown; api.tally(sim, 'deeds');
}
// a place helped: someone may follow, and whatever risk there was is shared
function after(sim, S, h, s, api, danger) { company.dared(sim, h, danger, api); company.meet(sim, S, h, s, api); }

const ERRANDS = {
  aid(sim, D, S, h, c, api) {
    const s = goTo(sim, h, towns(sim, () => true), (p) => (1 + p.unrest / 20) * (p.realm === h.realm ? (h.belief === 'kin' ? 6 : 2) : 1));
    if (s) {
      const bitter = s.unrest > 30;
      aidAt(sim, h, c, s, api, AID, 1.5, 'saves'); after(sim, S, h, s, api, 0.4);
      if (bitter && sim.demonRng.chance(0.3)) trials.omen(h, 'crowd', { place: s.id });
    }
    return !!s;
  },
  home(sim, D, S, h, c, api) {
    const s = goTo(sim, h, sim.placesOf(sim.realms[h.realm]), (p) => (p.id === h.home ? 6 : 1));
    if (s) { aidAt(sim, h, c, s, api, AID, 1, 'guards'); after(sim, S, h, s, api, 0.3); }
    return !!s;
  },
  charm(sim, D, S, h, c, api) {
    const s = goTo(sim, h, towns(sim, () => true), (p) => Math.sqrt(p.pop) / 30);
    if (s) { aidAt(sim, h, c, s, api, CHARM, 2.2, 'charms'); company.meet(sim, S, h, s, api, false); company.meet(sim, S, h, s, api, false); }
    return !!s;
  },
  train(sim, D, S, h, c, api) {
    const s = goTo(sim, h, towns(sim, () => true), (p) => (p.works || 0) + 1);
    if (!s) return false;
    h.might += S.power * 0.035;
    feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} trained hard at ${s.name}.`, s, `${fullName(c)} trains at ${s.name}`, `${fullName(c)} spent the year at ${s.name} under harsh masters, and came away stronger.`);
    api.tally(sim, 'trained');
    return true;
  },
  seize(sim, D, S, h, c, api) {
    const s = goTo(sim, h, towns(sim, () => true), (p) => Math.sqrt(p.pop) / 30);
    if (!s) return false;
    s.unrest = Math.min(100, s.unrest + 14); h.might += S.power * 0.03; h.renown = Math.max(0, h.renown - 0.5); h.doubts++;
    feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} stripped the stores and armouries of ${s.name} for the war.`, s, `${fullName(c)} strips ${s.name}`, `${fullName(c)} took grain, iron and horses from ${s.name} and paid nothing. The war needs them, the hero said.`);
    api.tally(sim, 'seized');
    company.offend(h, ['freedom', 'justice', 'kin', 'god'], 30);
    return true;
  },
  ally(sim, D, S, h, c, api) {
    if (h.allies.length >= 6) return false;
    const asked = sim.aliveRealms().filter((r) => !r.dominion && r.id !== h.realm && !h.allies.includes(r.id) && r.demonKnown && r.race !== 'undead' && r.stability > 25 && sim.capital(r));
    const s = goTo(sim, h, asked.map((r) => sim.capital(r)));
    if (!s) return false;
    const a = sim.realms[s.realm];
    // the better the tale that goes before the hero, the easier the answer
    if (sim.demonRng.chance(clamp(0.18 + h.renown * 0.018 + (h.nature === 'romancer' ? 0.2 : 0) - (sim.year < D.distrust ? 0.15 : 0), 0.08, 0.9))) {
      h.allies.push(a.id); h.support = Math.min(0.5, h.support + 0.08);
      feat(sim, h, c, `In year ${sim.year}, ${a.name} sent soldiers and gold to ${fullName(c)}.`, s, `${a.name} backs ${fullName(c)}`, `${a.name} heard the tale of ${fullName(c)} and opened its purse and its ranks to the hero's cause.`);
      api.tally(sim, 'allies');
      offerHand(sim, h, c, a, s, api);
    } else {
      feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} asked ${a.name} for help and was turned away.`, s, `${a.name} turns ${fullName(c)} away`, `${fullName(c)} came to ${s.name} to ask for soldiers. The court of ${a.name} had not heard enough to risk them.`);
      api.tally(sim, 'refused');
    }
    return true;
  },
  free(sim, D, S, h, c, api) {
    const gens = S.dominions.map((id) => sim.realms[id]).filter((r) => r?.alive && r.dominion && sim.capital(r));
    if (!gens.length || h.might < S.power * 0.22) return false;
    const s = goTo(sim, h, gens.map((r) => sim.capital(r)));
    if (!s) return false;
    const dr = sim.realms[s.realm], g = sim.chars[dr.dominion.general];
    if (!g?.alive) return false;
    if (h.might * (1 + h.support * 0.5) >= S.power * (0.1 + 0.25 * (g.martial || 0.5))) {
      // a face the hero knows: from the home realm, a realm the hero has walked, or an old acquaintance
      const known = !trials.faced(h, 'face') && (dr.id === h.realm || sim.placesOf(dr).some((p) => h.visits[p.id] > (p.id === s.id ? 1 : 0)) || sim.demonRng.chance(0.35));
      const answer = known ? trials.play(sim, h, 'face', { who: fullName(g), town: s.name, ch: g.id }, api) : 'slay';
      if (answer !== 'slay') {
        h.renown += answer === 'redeem' ? 5 : 3; if (answer === 'hide') h.doubts++;
        api.tally(sim, 'generalsSpared');
        api.liberate(sim, D, S, dr, answer === 'redeem' ? `${fullName(c)} turned its general back from the dark` : `${fullName(c)} drove its general out`, 'general');
        after(sim, S, h, s, api, 0.5);
        return true;
      }
      kill(sim, g, `slain by ${fullName(c)}`);
      legion.hurt(S, S.power * 0.05);
      feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} slew ${fullName(g)}, general of ${dr.name}, and freed the realm.`, s, `${fullName(c)} slays ${fullName(g)}`, `${fullName(c)} entered ${dr.name} and cut down its general ${fullName(g)}. The people there rose behind the blade.`);
      h.renown += 5; api.tally(sim, 'generalsSlain');
      api.liberate(sim, D, S, dr, `${fullName(c)} slew its general`, 'general');
      after(sim, S, h, s, api, 1);
    } else {
      feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} met ${fullName(g)} at ${s.name} and was driven back.`, s, `${fullName(c)} is driven back from ${dr.name}`, `${fullName(c)} faced ${fullName(g)} in ${dr.name} and was not yet strong enough. The hero escaped with the sign of the gods still unbroken.`);
      h.might *= 0.97;
      company.dared(sim, h, 1.2, api);
    }
    return true;
  },
  column(sim, D, S, h, c, api) {
    if (h.might < S.power * 0.2) return false;
    const struck = new Set((S.fronts || []).map((f) => f.realm));
    const s = goTo(sim, h, towns(sim, (r) => (struck.size ? struck.has(r.id) : r.demonKnown)));
    if (!s) return false;
    legion.hurt(S, S.power * 0.022);
    feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} broke a column of the sovereign's monsters near ${s.name}.`, s, `${fullName(c)} breaks a column of monsters`, `${fullName(c)} caught a column of the sovereign's monsters near ${s.name} and broke it.`);
    h.renown += 2; api.tally(sim, 'deeds');
    after(sim, S, h, s, api, 0.7);
    const mates = company.withHero(h);
    if (mates.length && !trials.faced(h, 'hostage') && sim.demonRng.chance(0.2)) trials.omen(h, 'hostage', { place: s.id, ch: sim.demonRng.pick(mates).ch });
    return true;
  },
  beast(sim, D, S, h, c, api) {
    const me = h.road[h.road.length - 1], realm = sim.realms[h.realm];
    const prey = sim.beasts.filter((b) => b.alive && !b.sea && dist(b, me) < Math.min(ROAD_KM, meet.travelLeft(sim, h)) && soldiersOf(sim, realm) >= b.power * 0.22 && h.might >= b.power * 0.8).sort((p, q) => dist(p, me) - dist(q, me))[0];
    if (!prey) return false;
    const lair = { cell: prey.cell, x: prey.x, y: prey.y, name: `the lair of ${prey.name}` };
    const leg = way(sim, h, lair);
    learnBeast(sim, realm, prey, 'sighting'); // the hero has seen it on the road and sent word home before the hunt
    const result = huntBy(sim, prey, realm, { champ: c, unprovoked: true, edge: 0.25 });
    if (!result) return false;
    arrive(sim, h, lair, leg);
    const id = result === 'won' ? prey.slainEvent : prey.history[prey.history.length - 1];
    h.events.push(id); h.feats.push({ year: sim.year, text: `In year ${sim.year}, ${fullName(c)} ${result === 'won' ? `slew ${prey.name}` : `fell hunting ${prey.name}`}.`, event: id, settlement: null });
    h.road[h.road.length - 1].feats.push(h.feats.length - 1);
    if (result === 'won') { h.renown += 8; h.might += prey.power * 0.15; api.tally(sim, 'heroBeasts'); company.dared(sim, h, 1, api); } else api.tally(sim, 'heroBeastDeaths');
    return true;
  },
};

// a party member walks the leader's road
function follow(sim, h, lead) {
  const to = lead.road[lead.road.length - 1], from = h.road[h.road.length - 1];
  if (Math.hypot(from.x - to.x, from.y - to.y) < 8) return;
  const p = { id: to.settlement ?? undefined, name: to.name, x: to.x, y: to.y, cell: to.settlement != null ? sim.settlements[to.settlement].cell : lead.here?.cell };
  arrive(sim, h, p);
}

// go looking for another hero: to join them, or to have it out
function seek(sim, D, h, c, api) {
  const me = h.road[h.road.length - 1];
  const others = D.heroes.filter((o) => o !== h && o.status === 'rising' && o.party == null && dist(me, o.road[o.road.length - 1]) >= 300 && dist(me, o.road[o.road.length - 1]) <= meet.travelLeft(sim, h)
    && (company.pairOf(D, h, o)?.state !== 'enemy' || ['junkie', 'ruthless', 'avenger'].includes(h.nature)));
  if (!others.length || !sim.demonRng.chance(h.nature === 'reluctant' ? 0.1 : 0.25)) return false;
  const o = others.sort((a, b) => dist(me, a.road[a.road.length - 1]) - dist(me, b.road[b.road.length - 1]))[0];
  const to = o.road[o.road.length - 1];
  if (to.settlement == null) return false;
  const p = sim.settlements[to.settlement];
  if (p.state === 'gone' || !way(sim, h, p)) return false;
  arrive(sim, h, p);
  feat(sim, h, c, `In year ${sim.year}, ${fullName(c)} sought out ${fullName(sim.chars[o.ch])} at ${p.name}.`, p, `${fullName(c)} seeks out ${fullName(sim.chars[o.ch])}`, `${fullName(c)} followed the rumours of another marked by the gods as far as ${p.name}.`);
  api.tally(sim, 'sought');
  return true;
}

// ---- a year of a hero's life ---------------------------------------------------------------------------
function heroYear(sim, D, S, h, api, walkers) {
  const rng = sim.demonRng, c = sim.chars[h.ch], realm = sim.realms[h.realm];
  if (!c.alive || sim.age(c) >= c.deathAge) {
    if (c.alive) kill(sim, c, 'old age');
    const id = sim.log({ cat: 'demon', sub: 'hero-death', title: `${fullName(c)} dies before the war is done`, importance: 4, causes: [h.events[0]], realms: [h.realm], x: h.road[h.road.length - 1].x, y: h.road[h.road.length - 1].y,
      text: `${fullName(c)} died near ${h.road[h.road.length - 1].name} at the age of ${c.died - c.born}. Cause: ${c.cause}. The sovereign still stands.`, fields: [['Hero', fullName(c)], ['Cause of death', c.cause], ['Age', String(c.died - c.born)]] });
    h.events.push(id); endHero(sim, D, S, h, 'faded', api); return;
  }
  if (!S || S.id !== h.sovereign) { endHero(sim, D, S, h, 'peace', api); return; }
  const nature = NATURES[h.nature], belief = BELIEFS[h.belief];
  // the gods' strength is shared out when several heroes walk at once
  h.might += (S.power * 1.04 - h.might) * 0.2 * nature.grow * mark.mul(h, 'grow') / (1 + 0.12 * (walkers - 1)) + 25;
  h.renown = Math.max(0, h.renown + 0.4 + mark.add(h, 'fame'));
  // a town once walked through, struck while the hero was elsewhere
  const burnt = Object.keys(h.visits).map(Number).find((id) => sim.settlements[id].demonStruck >= sim.year - 1 && id !== here(h).settlement);
  if (burnt != null) trials.omen(h, 'burned', { place: burnt });
  // a body too broken to go on ends the road
  const hurt = body.harm(c);
  if (hurt.arm + hurt.march >= 0.18 && !company.leaderOf(D, h) && sim.aim.rng.chance(0.1)) { c.crippled = sim.year; endHero(sim, D, S, h, 'maimed', api); return; }
  // the rare fall
  if (rng.chance(0.0035 * nature.fall * belief.fall * mark.mul(h, 'fall') + (realm.dominion ? 0.004 : 0) + Math.min(0.004, h.doubts * 0.0005))) { fallHero(sim, D, S, h, api); return; }
  const lead = company.leaderOf(D, h);
  if (lead) { follow(sim, h, lead); return; }
  // a hero due to strike the sovereign spends the year on the road to its seat when it lies far away
  const due = sim.year >= h.rest && sim.year > h.called && S.lastAttack !== sim.year && (sim.year >= h.nextTry || sim.year - S.lastAttack >= sins.DECADE);
  if (due && dist(here(h), S) > meet.YEAR_KM * 0.35) {
    // the road to the seat runs through the sovereign's dominions; a hero of the right nature frees one on the way
    const free = (nature.w.free || 1) * (belief.w.free || 1) * mark.pull(h, 'free');
    if (!(rng.chance(clamp(free * 0.3, 0.1, 0.85)) && ERRANDS.free(sim, D, S, h, c, api))) towardSeat(sim, h, S);
  }
  else if (!seek(sim, D, h, c, api) && rng.chance(0.75)) {
    const left = Object.keys(nature.w);
    const pull = (k) => nature.w[k] * (belief.w[k] || 1) * mark.pull(h, k);
    while (left.length) {
      const k = rng.weighted(left, pull);
      if (ERRANDS[k](sim, D, S, h, c, api)) break;
      left.splice(left.indexOf(k), 1);
    }
  }
  if (!c.alive) { endHero(sim, D, S, h, 'beast', api); return; }
  const backers = D.heroes.filter((o) => o !== h && o.status === 'rising' && (o.party === h.id || (D.oath?.leader === h.id && meet.swornTo(sim, D, h, o)))).length;
  const ratio = (h.might / S.power) * (1 + 0.12 * Math.min(3, backers)), journey = sim.year - h.called;
  const whim = h.nature === 'chaotic' && ratio >= 0.55 && rng.chance(0.06);
  const age = sim.year - S.born;
  if (sim.year < h.rest || sim.year <= h.called) return;
  const ready = backed(sim, h) && (company.withHero(h).length > 0 || backers > 0 || walkers > 1);
  const open = age >= sins.WAR_MIN && sins.guardsLeft(S) === 0;
  // the real duel: only one hero reaches the throne in any year
  if (open && S.lastDuel !== sim.year && journey >= ROAD_YEARS && dist(here(h), S) <= meet.travelLeft(sim, h) && (ready ? ratio >= 0.6 + nerve(sim, c) || journey >= 7 || whim : journey >= 12 && rng.chance(0.1))) { challenge(sim, D, S, h, c, api); return; }
  // every hero tries the sovereign within a few years of the calling, and no decade passes without an attempt
  if (S.lastAttack !== sim.year && (sim.year >= h.nextTry || sim.year - S.lastAttack >= sins.DECADE)) {
    // the seat must be within this year's road; otherwise the hero marches toward it and strikes later
    if (dist(h.road[h.road.length - 1], S) > meet.travelLeft(sim, h)) { towardSeat(sim, h, S); return; }
    if (open) challenge(sim, D, S, h, c, api); else raid(sim, D, S, h, c, api, ratio, ready);
    h.nextTry = sim.year + rng.int(5, 9);
  }
}

// grown careless after easy wins, it guards itself a little less well
const temperEdge = (S) => (S.temper === 'careless' ? 0.98 : 1);
// the bold strike a little sooner, the fearful wait for better odds
// 66 is the bravery heroes usually have, so the average hero is neither rushed nor held back
const nerve = (sim, c) => { const m = mindOf(sim, c); return m ? (66 - facet(m, 'bravery')) / 500 : 0; };

// march as far toward the sovereign's seat as the year allows, to the free town nearest it
function towardSeat(sim, h, S) {
  const me = h.road[h.road.length - 1], left = meet.travelLeft(sim, h);
  const p = towns(sim, () => true).filter((q) => dist(q, me) <= left && dist(q, S) < dist(me, S)).sort((a, b) => dist(a, S) - dist(b, S))[0];
  const d = dist(me, S), step = Math.min(left * 0.9, d - 150);
  // no free town on the way: the hero camps in the wild as near as the year allows
  if (p && (step <= 0 || dist(p, S) <= d - step + 300)) { arrive(sim, h, p); return; }
  if (step <= 0) return;
  const x = me.x + ((S.x - me.x) * step) / d, y = me.y + ((S.y - me.y) * step) / d, cell = kmToCell(x, y);
  arrive(sim, h, { cell, x, y, name: sim.placeName(cell) }, null);
}

// backing: a free realm or a faith that supplies the road
export const backed = (sim, h) => h.allies.some((i) => sim.realms[i].alive && !sim.realms[i].dominion) || (h.belief === 'god' && sim.realms[h.realm].alive && !sim.realms[h.realm].dominion);

// an attack on the sovereign before the way is open: against its guards, or against a throne still too strong
function raid(sim, D, S, h, c, api, ratio, ready) {
  const rng = sim.demonRng, k = sins.sinData(S), g = S.guards.find((x) => x.alive);
  // word of the coming attack wins the hero a backer
  if (!backed(sim, h) && rng.chance(0.7)) {
    const free = sim.aliveRealms().filter((r) => !r.dominion && r.race !== 'undead' && r.id !== h.realm && !h.allies.includes(r.id));
    if (free.length) h.allies.push(rng.pick(free).id);
  }
  const helpers = meet.answerers(sim, D, h);
  const beside = helpers.map((f) => fullName(sim.chars[f.ch])).join(', ');
  const supported = backed(sim, h) && (company.withHero(h).length > 0 || helpers.length > 0);
  const late = 0.03 * Math.max(0, sim.year - S.born - 12); // the longer the war, the better the guard is known
  const win = rng.chance(clamp((0.35 + 0.4 * ratio + 0.08 * helpers.length + 0.03 * h.allies.length + late * (S.mighty ? 0.4 : 1) - (S.mighty ? 0.35 : 0)) * (supported ? 1 : 0.55), 0.05, 0.92));
  S.lastAttack = sim.year; h.rest = sim.year + 1;
  arrive(sim, h, { cell: S.cell, x: S.x, y: S.y, name: sim.placeName(S.cell) });
  for (const f of helpers) follow(sim, f, h);
  if (win) {
    // a strong showing may take a second guard with it
    const two = g && !S.mighty && (supported || sim.year - S.born >= sins.WAR_MIN) && rng.chance(0.55) && S.guards.find((x) => x.alive && x !== g);
    if (two) { two.alive = false; two.down = sim.year; api.tally(sim, 'guardsBroken'); }
    if (g) { g.alive = false; g.down = sim.year; } else { S.wounds = Math.min(3, S.wounds + 1); body.mark(sim, S, c, sim.placeName(S.cell)); }
    h.renown += 3; h.might += S.power * 0.03; legion.hurt(S, S.power * 0.03);
  } else h.weakness = Math.min(3, h.weakness + 1);
  body.danger(sim, c, { got: 'sovereign', where: sim.placeName(S.cell), chance: win ? 0.12 : 0.3 });
  const dies = !win && rng.chance(supported ? 0.06 : 0.16);
  const result = win ? (g ? `${g.name} of the ${k.servants} fell.` : `${S.name} was wounded and drew back.`) : 'The attack was thrown back.';
  const id = sim.log({ cat: 'demon', sub: 'hero-raid', title: `${fullName(c)} attacks ${S.name}${win ? '' : ' and is thrown back'}`, x: S.x, y: S.y, importance: 4, causes: [h.events[0]], realms: [h.realm],
    text: `${fullName(c)}${beside ? `, with ${beside},` : ready ? ', with those who follow,' : ''} struck at ${S.name} ${S.by}. ${result}${dies ? ' The hero did not come back.' : ''}`,
    fields: [['Hero', fullName(c)], ['Stood together', beside || 'Nobody'], ['Outcome', result], ['Guards left', String(sins.guardsLeft(S))]] });
  h.events.push(id); S.events.push(id); api.tally(sim, 'raids'); if (g) api.tally(sim, win ? 'guardsBroken' : 'guardsHeld');
  for (const f of helpers) { f.events.push(id); f.nextTry = sim.year + rng.int(5, 9); f.rest = sim.year + 1; }
  if (dies) {
    kill(sim, c, `slain attacking ${S.name}`);
    h.status = 'slain'; h.end = 'defeat'; h.endYear = sim.year; ending.decide(sim, D, h, 'defeat', api); company.disband(sim, D, h);
    h.epic = epicText(sim, D, S, h, 'defeat'); epicEvent(sim, h, c); api.tally(sim, 'heroesLost'); D.heroAfter = sim.year + rng.int(1, 3);
    return;
  }
  const home = sim.settlements[h.home];
  if (home.state !== 'gone' && home.realm === h.realm) { goBack(sim, h, home); for (const f of helpers) if (f.party === h.id) follow(sim, f, h); }
}

function chooseGod(sim, realm, rng) {
  const gods = sim.gods.filter((g) => g.real !== false && ['sun', 'war', 'hunt', 'storm', 'moon', 'forge', 'harvest', 'nature'].includes(g.domain));
  return rng.pick(gods.length ? gods : sim.gods);
}

function spawnHero(sim, D, S, api) {
  const rng = sim.demonRng;
  const pts = api.presence(sim, S);
  const pool = sim.aliveRealms().filter((r) => !r.dominion && r.race !== 'undead' && r.race !== 'merfolk' && sim.placesOf(r).length);
  if (!pool.length) return;
  // one who swore to end a fallen hero answers first; if their own land cannot raise a hero, they swear from another
  let sworn = null;
  while (D.avengers?.length && !sworn) {
    const a = D.avengers.shift(), o = sim.chars[a.ch];
    if (o.alive && o.hero == null && !o.demon && sim.age(o) < o.deathAge && o.race !== 'undead' && o.race !== 'merfolk') sworn = { c: o, of: a.of };
  }
  const refuge = !!sworn && !pool.includes(sim.realms[sworn.c.realm]);
  const realm = sworn && !refuge ? sim.realms[sworn.c.realm] : rng.weighted(pool, (r) => 1 / (api.nearestTo(sim, r, pts).d + 150) + 0.0004);
  const places = sim.placesOf(realm), home = rng.pick(places);
  const def = RACES[realm.race];
  const c = sworn ? sworn.c : newCharacter(sim, realm.race, { age: Math.max(company.ADULT, def.adult) + rng.int(0, 3), realm: realm.id, role: 'hero' });
  if (sworn) { c.realm = realm.id; c.role = 'hero'; c.wasCompanionOf = c.companionOf; c.companionOf = null; }
  company.hale(sim, c);
  c.charisma = clamp(c.charisma + 0.15, 0, 1); // the god's sign draws the eye
  c.martial = clamp(0.85 + rng.range(0, 0.15), 0, 1); c.piety = clamp(c.piety + 0.2, 0, 1); c.cruelty = clamp(c.cruelty - 0.2, 0, 1);
  c.epithet = { text: rng.pick(HERO_BYNAMES), rank: 4, year: sim.year, why: 'the gods’ choice against the dark' };
  const god = chooseGod(sim, realm, rng);
  // no two living heroes are alike while there are other natures to be had
  const taken = new Set(D.heroes.filter((o) => o.status === 'rising').map((o) => o.nature));
  const nature = sworn ? 'avenger' : rng.weighted(Object.keys(NATURES).filter((k) => !taken.has(k)), (k) => NATURES[k].often);
  const belief = rng.weighted(Object.keys(BELIEFS), (k) => (k === 'god' && c.piety > 0.7 ? 2 : 1));
  if (nature === 'ruthless') c.cruelty = clamp(c.cruelty + 0.45, 0, 1);
  const h = {
    id: D.heroes.length, ch: c.id, realm: realm.id, home: home.id, race: c.race, god: god.id, called: sim.year, might: 180 + rng.int(0, 60), support: 0, allies: [],
    status: 'rising', nextTry: sim.year + rng.int(3, 9), nature, belief, at: home.id, road: [stopAt(sim.year, home)], visits: {}, feats: [], events: [], end: null, endYear: null, epic: null, renown: 0, sovereign: S.id, doubts: 0, company: [], traits: [], trials: [], omens: [], strain: 0, party: null, retreats: 0, weakness: 0, rest: 0,
  };
  c.hero = h.id;
  D.heroes.push(h);
  const id = sim.log({
    cat: 'demon', sub: 'hero-called', title: `${fullName(c)} is marked by ${god.name}`, x: home.x, y: home.y, settlements: [home.id], realms: [realm.id], importance: 4, causes: [S.events[S.events.length - 1]],
    text: `As the fame of ${S.name} spread, ${god.name} ${god.title} set a sign on ${fullName(c)} of ${home.name} in ${realm.name}. ${refuge ? 'With no land of their own left to send them, they keep their oath from here. ' : ''}A blessed child of the gods now walks out to answer the ${S.title.toLowerCase()}. ${NATURES[nature].tale} ${BELIEFS[belief].tale} Only such a hero can kill it.${sworn ? ` ${fullName(c)} had sworn to end what ${fullName(sim.chars[D.heroes[sworn.of].ch])} became.` : ''}`,
    fields: [['Hero', fullName(c)], ['Nature', NATURES[nature].label], ['Believes in', BELIEFS[belief].label], ['Home', `${home.name}, ${realm.name}`], ['Blessed by', `${god.name} ${god.title}`], ['Against', `${S.name} ${S.by}`]],
  });
  h.events.push(id); if (sworn) { api.tally(sim, 'swornHeroes'); (c.record ||= []).push(id); } S.lastHero = sim.year; api.tally(sim, 'heroes'); api.tally(sim, `nature:${nature}`);
}

function fallHero(sim, D, S, h, api) {
  const c = sim.chars[h.ch];
  ending.decide(sim, D, h, 'fallen', api);
  company.disband(sim, D, h);
  h.status = 'fallen'; h.endYear = sim.year; h.end = 'corruption';
  c.hero = h.id; c.demon = { year: sim.year, free: true, fallen: true }; S.generals.push(c.id); S.power += 500; S.fame += 4;
  D.heroAfter = sim.year + sim.demonRng.int(2, 5);
  api.tally(sim, 'fallenHeroes');
  h.epic = epicText(sim, D, S, h, 'fallen');
  const id = sim.log({ cat: 'demon', sub: 'hero-fall', title: `${fullName(c)} falls to the dark`, importance: 5, causes: [h.events[0]], realms: [h.realm],
    text: `${fullName(c)}, whom ${sim.gods[h.god].name} had marked, listened too long to the whispers of ${S.name}. The blessing left them. They ride now at the head of the host, and the gods will choose another.`,
    fields: [['Hero', fullName(c)], ['Years as a hero', String(sim.year - h.called)], ['Blessing', 'Lost']] });
  h.events.push(id);
  epicEvent(sim, h, c);
}

function challenge(sim, D, S, h, c, api) {
  const rng = sim.demonRng;
  const blessed = 1.03;
  const helpers = meet.answerers(sim, D, h);
  const M = h.might * (1 + h.support * 0.5 + company.strengthBonus(D, h) + meet.jointBonus(D, h, helpers)) * (1 + 0.07 * h.weakness) * blessed;
  const k = sins.sinData(S), mates = company.withHero(h).length + helpers.length, support = backed(sim, h) || helpers.some((f) => backed(sim, f));
  // the opening a sin leaves counts once witnesses have named it; a wounded sovereign is weaker
  const x = M * (1 + (S.known != null ? k.exploit : 0) + 0.08 * S.wounds) / (S.power * THRONE * temperEdge(S));
  const alone = !mates || !support;
  // the longer the war, the more the world has learned; an exceptional sovereign gives up little
  const age = sim.year - S.born;
  const odds = S.mighty ? clamp(0.04 + (x - 1) * 0.5 + 0.012 * (age - sins.WAR_MIN), 0.02, 0.6) : clamp(0.36 + (x - 1) * 1.1 + 0.045 * (age - sins.WAR_MIN), 0.06, 0.94);
  const win = !alone && age >= sins.WAR_MIN && sins.guardsLeft(S) === 0 && rng.chance(odds);
  S.lastAttack = sim.year;
  if (alone) api.tally(sim, 'aloneAssaults');
  const where = sim.placeName(S.cell);
  S.lastDuel = sim.year;
  arrive(sim, h, { cell: S.cell, x: S.x, y: S.y, name: where });
  for (const f of helpers) follow(sim, f, h);
  const beside = helpers.map((f) => fullName(sim.chars[f.ch])).join(', ');
  const joined = helpers.length ? ` ${beside} stood beside the hero.` : '';
  if (helpers.length) { api.tally(sim, 'jointAssaults'); api.tally(sim, `assault:${helpers.length + 1}`); }
  if (!win && !alone && x > 0.8) { S.wounds = Math.min(3, S.wounds + 1); api.tally(sim, 'wounded'); body.mark(sim, S, c, where); }
  if (!win && rng.chance(company.fleeChance(D, h))) { retreat(sim, D, S, h, c, api, where, helpers); return; }
  if (win) {
    let lives = rng.chance(0.55), saviour = null;
    if (!lives) {
      const m = company.sweethearts(h).sort((p, q) => q.love - p.love)[0];
      if (m && rng.chance(0.4)) { saviour = m; lives = true; }
    }
    duel(sim, h, sim.log({ cat: 'demon', sub: 'duel', title: `${fullName(c)} meets ${S.name} in ${where}`, x: S.x, y: S.y, importance: 5, causes: [h.events[0]],
      text: `After ${sim.year - h.called} years of road and battle, ${fullName(c)} came to ${where} with ${h.allies.length} realm${h.allies.length === 1 ? '' : 's'} behind and the blessing of ${sim.gods[h.god].name}. The sword of the hero found the heart of the ${S.title.toLowerCase()}.${joined}`,
      fields: [['Hero', fullName(c)], ['Sovereign', `${S.name} ${S.by}`], ['Stood together', beside || 'Nobody'], ['Outcome', 'The sovereign is slain']] }), c);
    h.status = 'victor'; h.end = lives ? 'victory' : 'victory-death'; h.endYear = sim.year;
    if (lives) body.danger(sim, c, { got: 'sovereign', where, chance: 0.5, bias: 0.15 });
    if (saviour) {
      const o = sim.chars[saviour.ch], text = `The last blow was meant for ${fullName(c)}. ${fullName(o)} stepped into it.`;
      kill(sim, o, `gave their life for ${fullName(c)} before ${S.name}`);
      saviour.status = 'fell'; saviour.ended = sim.year; saviour.lover = false;
      const id = sim.log({ cat: 'demon', sub: 'sacrifice', title: `${fullName(o)} dies in place of ${fullName(c)}`, text, x: S.x, y: S.y, importance: 4, causes: [h.events[0]] });
      h.events.push(id); (o.record ||= []).push(id);
      ending.mark(sim, h, api, 'sacrifice', text);
    }
    // what is left of the enemy looks for somewhere to go
    if (lives && rng.chance(heir.lure(h, NATURES[h.nature], BELIEFS[h.belief]))) { succeed(sim, D, S, h, c, api); return; }
    if (!lives) kill(sim, c, `wounds taken in the last duel with ${S.name}`);
    const foe = lives && ending.traitor(D, h, helpers);
    if (foe && rng.chance(foe.p)) {
      const o = sim.chars[foe.ch], text = `${fullName(c)} had won. ${fullName(o)}, who had walked beside the hero, put a blade in the hero's back before the cheering started.`;
      kill(sim, c, `stabbed in the back by ${fullName(o)}`);
      const id = sim.log({ cat: 'demon', sub: 'backstab', title: `${fullName(o)} stabs ${fullName(c)} in the back`, text, x: S.x, y: S.y, importance: 5, causes: [h.events[0]] });
      h.events.push(id); (o.record ||= []).push(id); h.fate = null;
      ending.mark(sim, h, api, 'backstabbed', text); h.end = 'backstab';
    }
    api.sovereignFalls(sim, D, S, h);
    for (const f of helpers) {
      const fc = sim.chars[f.ch];
      f.renown += 8; f.events.push(h.events[h.events.length - 1]);
      if (rng.chance(0.15)) kill(sim, fc, `wounds taken in the last assault on ${S.name}`);
      endHero(sim, D, S, f, 'shared', api);
    }
    ending.decide(sim, D, h, h.end, api);
    company.disband(sim, D, h);
    h.epic = epicText(sim, D, S, h, h.end);
    epicEvent(sim, h, c);
    ending.release(sim, D, api);
  } else {
    const friend = company.rescuer(D, h);
    const dies = rng.chance(friend ? 0.4 : 0.55);
    company.dared(sim, h, 2.5, api);
    duel(sim, h, sim.log({ cat: 'demon', sub: 'duel', title: `${fullName(c)} is beaten by ${S.name}`, x: S.x, y: S.y, importance: 5, causes: [h.events[0]],
      text: `${fullName(c)} came to ${where} and did not return. ${S.name} ${S.by} stood over the hero ${dies ? 'and the blessing went out with the breath' : 'and let the broken hero crawl away, a warning to others'}.${joined}`,
      fields: [['Hero', fullName(c)], ['Sovereign', `${S.name} ${S.by}`], ['Stood together', beside || 'Nobody'], ['Outcome', dies ? 'The hero is slain' : 'The hero is broken']] }), c);
    S.fame += 6; S.power += 400;
    h.status = dies ? 'slain' : 'broken'; h.end = dies ? 'defeat' : 'broken'; h.endYear = sim.year;
    if (dies && rng.chance(0.35)) {
      if (ending.capture(sim, S, h, api)) { h.status = 'captive'; h.end = 'captured'; } else h.end = 'captured';
    } else {
      if (dies) kill(sim, c, `slain in a duel with ${S.name}`);
      else body.danger(sim, c, { got: 'sovereign', where, chance: 1, bias: 0.3 });
      ending.decide(sim, D, h, h.end, api);
    }
    D.heroAfter = sim.year + rng.int(2, 6);
    company.disband(sim, D, h);
    h.epic = epicText(sim, D, S, h, h.end);
    epicEvent(sim, h, c);
    api.tally(sim, 'heroesLost');
    // those who came to help may fall too, or get clear
    const lost = h.events[h.events.length - 1];
    for (const f of helpers) {
      f.events.push(lost);
      if (rng.chance(0.3)) {
        kill(sim, sim.chars[f.ch], `slain beside ${fullName(c)} before ${S.name}`);
        f.status = 'slain'; f.end = 'defeat'; f.endYear = sim.year; ending.decide(sim, D, f, 'defeat', api); company.disband(sim, D, f);
        f.epic = epicText(sim, D, S, f, 'defeat'); epicEvent(sim, f, sim.chars[f.ch]); api.tally(sim, 'heroesLost');
      } else { f.party = null; f.rest = sim.year + 2; f.weakness = Math.min(3, f.weakness + 1); }
    }
  }
}

// the victor is taken by what is left of the enemy
function succeed(sim, D, S, h, c, api) {
  const mates = company.withHero(h);
  const id = sim.log({ cat: 'demon', sub: 'hero-fall', title: `${fullName(c)} wins, and is taken`, x: S.x, y: S.y, importance: 5, causes: [h.events[0]], realms: [h.realm],
    text: `${fullName(c)} stood over the body of ${S.name}, and did not step back when the dark rose out of it.`, fields: [['Hero', fullName(c)], ['Blessing', 'Lost']] });
  h.events.push(id);
  h.fate = null;
  ending.mark(sim, h, api, 'succeeded', `${fullName(c)} won the war and became the thing it was fought against.`);
  const { N } = api.succeed(sim, D, S, h);
  heir.companionsChoose(sim, D, N, h, mates, api);
  company.disband(sim, D, h);
  heir.heroesTurn(sim, D, N, h);
  reckon.begin(sim, D, N, h, api);
  h.epic = epicText(sim, D, S, h, 'succession');
  epicEvent(sim, h, c);
  D.heroAfter = sim.year + sim.demonRng.int(2, 5);
}

function retreat(sim, D, S, h, c, api, where, helpers) {
  body.danger(sim, c, { got: 'sovereign', where, chance: 0.35 });
  const paid = company.payForFlight(sim, D, S, h, api);
  duel(sim, h, sim.log({ cat: 'demon', sub: 'retreat', title: `${fullName(c)} flees from ${S.name}`, x: S.x, y: S.y, importance: 5, causes: [h.events[0]], realms: [h.realm],
    text: `In ${where} the fight went against ${fullName(c)}, who broke away to fight another day. The price: ${paid.text}. The hero now knows something of how ${S.name} fights.${helpers.length ? ` ${helpers.map((f) => fullName(sim.chars[f.ch])).join(', ')} fell back too.` : ''}`,
    fields: [['Hero', fullName(c)], ['Sovereign', `${S.name} ${S.by}`], ['Outcome', 'The hero escapes'], ['Cost', { companion: 'A companion', town: 'A town', fame: 'Fame' }[paid.cost]]] }));
  S.fame += 4;
  const home = sim.settlements[h.home];
  const refuge = home.state !== 'gone' && home.realm === h.realm ? home : sim.placesOf(sim.realms[h.realm])[0];
  const to = refuge && goBack(sim, h, refuge);
  trials.omen(h, 'defeat');
  for (const f of helpers) trials.omen(f, 'defeat');
  if (to) h.road[h.road.length - 1].retreat = true;
  for (const f of helpers) {
    f.events.push(h.events[h.events.length - 1]); f.rest = sim.year + 2; f.weakness = Math.min(3, f.weakness + 1);
    if (f.party === h.id) { follow(sim, f, h); if (to) f.road[f.road.length - 1].retreat = true; }
  }
  api.tally(sim, 'retreats');
}

function goBack(sim, h, p) { const n = h.road.length; arrive(sim, h, p); return h.road.length > n; }

function endHero(sim, D, S, h, how, api) {
  if (h.status !== 'rising') return;
  const c = sim.chars[h.ch];
  h.status = how === 'shared' ? 'victor' : 'faded'; h.end = how; h.endYear = sim.year;
  ending.decide(sim, D, h, how, api);
  company.disband(sim, D, h);
  D.heroAfter = sim.year + sim.demonRng.int(2, 6);
  h.epic = epicText(sim, D, S, h, how);
  epicEvent(sim, h, c);
}

function murdered(sim, D, S, h, api) {
  h.status = 'slain'; h.end = 'assassinated'; h.endYear = sim.year;
  ending.decide(sim, D, h, h.end, api);
  company.disband(sim, D, h);
  D.heroAfter = sim.year + sim.demonRng.int(1, 3);
  h.epic = epicText(sim, D, S, h, h.end);
  epicEvent(sim, h, sim.chars[h.ch]); api.tally(sim, 'heroesLost');
}

function epicText(sim, D, S, h, how) {
  const c = sim.chars[h.ch], home = sim.settlements[h.home], god = sim.gods[h.god];
  const sov = D.reigns.find((r) => r.id === h.sovereign) || S || { name: 'the sovereign', title: 'demon' };
  const nm = fullName(c);
  const loves = (h.company || []).filter((m) => m.love >= company.LOVE).map((m) => fullName(sim.chars[m.ch]));
  const house = (h.events || []).some((i) => sim.events[i]?.sub === 'harem') ? ' For a time the songs spoke of the hero’s harem.' : '';
  const side = (h.company || []).length ? ` ${h.company.length} companion${h.company.length === 1 ? '' : 's'} walked at the hero's side${loves.length ? `, and the songs name ${loves.slice(0, 2).join(' and ')} as beloved` : ''}.` : '';
  const early = h.first != null ? D.reigns.find((r) => r.id === h.first) || sov : sov;
  const open = `${NATURES[h.nature].label} by nature, ${nm}, born in ${home.name}, was marked by ${god.name} ${god.title} in year ${h.called}, when ${early.name} ${early.by || ''} began to be feared.`.replace('  ', ' ');
  const feats = h.feats.slice(0, 5).map((f) => f.text);
  const mid = feats.length ? feats.join(' ') : 'Few of the early deeds were written down.';
  const marks = (h.traits || []).map((t) => mark.HERO_TRAITS[t.key].label.toLowerCase());
  const tried = (h.trials || []).slice(0, 3).map((t) => `In year ${t.year} came ${trials.CARDS[t.card].title.toLowerCase()}, and the answer was to ${trials.CARDS[t.card].answers.find((a) => a.key === t.answer).label.toLowerCase()}.`).join(' ');
  const scars = `${tried ? ` ${tried}` : ''}${marks.length ? ` By the end the hero was called ${marks.join(', ')}.` : ''}`;
  const end = {
    victory: `In year ${sim.year}, ${nm} cut down ${sov.name} and lived to see the dominions freed.`,
    'victory-death': `In year ${sim.year}, ${nm} cut down ${sov.name} and died of the wounds, and the tale of the last duel is told wherever the realms remember.`,
    defeat: `In year ${sim.year}, ${nm} faced ${sov.name} and was slain; the gods lit a new sign elsewhere.`,
    broken: `In year ${sim.year}, ${nm} was beaten by ${sov.name} and let go, to carry the warning home.`,
    fallen: `In year ${sim.year}, ${nm} listened too long to the dark and was lost to it; the blessing passed away.`,
    maimed: `In year ${sim.year}, ${nm} could go no farther: what the road had done to ${c.female ? 'her' : 'his'} body would not mend.`,
    faded: `In year ${sim.year}, ${nm} died of ${c.cause} with the sovereign still unbeaten, and the gods looked for another.`,
    assassinated: `In year ${sim.year}, an assassin sent by ${sov.name} reached ${nm} before ${nm} could reach the throne.`,
    beast: `In year ${sim.year}, ${nm} went against a great beast and did not come back.`,
    shared: `In year ${sim.year}, ${nm} stood in the party that brought ${sov.name} down.`,
    summit: `${nm} was cut down by another hero at the summit, and never reached the throne.`,
    peace: `The ${sov.title.toLowerCase()} fell by another hand, and ${nm} laid down the sword.`,
    backstab: `In year ${sim.year}, ${nm} cut down ${sov.name} and did not live to hear the cheering.`,
    captured: `In year ${sim.year}, ${nm} faced ${sov.name}, was beaten, and was taken alive.`,
    succession: `In year ${sim.year}, ${nm} cut down ${sov.name}, and took up all that it had been.`,
  }[how] || '';
  return `${open} ${mid}${side}${house}${scars} ${end}${h.fate ? ` ${h.fate.text}` : ''}`;
}

function epicEvent(sim, h, c) {
  const id = sim.log({ cat: 'demon', sub: 'epic', title: `The Song of ${fullName(c)}`, text: h.epic, importance: 4, causes: [h.events[0]], realms: [h.realm],
    fields: [['Hero', fullName(c)], ['Called', `Year ${h.called}`], ['Ended', `Year ${h.endYear}`], ['Outcome', { victory: 'Victory', 'victory-death': 'Victory, at the cost of life', defeat: 'Slain by the sovereign', broken: 'Broken by the sovereign', corruption: 'Fell to corruption', fallen: 'Fell to corruption', faded: 'Died unfulfilled', beast: 'Slain by a great beast', assassinated: 'Murdered by an assassin', peace: 'The sovereign fell to another', shared: 'Victory, beside another hero', summit: 'Slain at the summit of heroes', backstab: 'Victory, then betrayal', captured: 'Taken alive by the sovereign', succession: 'Became the next sovereign' }[h.end] || h.end], ...(h.fate ? [['Ending', `${ending.CLASSES[h.fate.cls]}: ${ending.FATES[h.fate.key].label}`], ['Tone', ending.TONES[h.fate.tone]]] : []), ['Deeds', String(h.feats.length)]] });
  h.events.push(id); h.epicEvent = id;
}


// how many heroes the gods want on the road: more as the sovereign grows feared and takes realms
export const wanted = (S) => clamp(2 + Math.floor((S.fame - 14) / 30) + Math.floor(S.dominions.length / 3), 1, MAX_HEROES);

// the last year a war may last: every hero and every free realm marches at once, and the throne breaks
function lastAlliance(sim, D, S, api) {
  let walking = D.heroes.filter((h) => h.status === 'rising' && h.sovereign === S.id);
  if (!walking.length) { spawnHero(sim, D, S, api); walking = D.heroes.filter((h) => h.status === 'rising' && h.sovereign === S.id); }
  if (!walking.length) return;
  const h = walking.sort((a, b) => b.might - a.might)[0], c = sim.chars[h.ch], helpers = walking.filter((o) => o !== h);
  for (const r of sim.aliveRealms()) if (!r.dominion && r.id !== h.realm && r.race !== 'undead' && !h.allies.includes(r.id)) h.allies.push(r.id);
  for (const g of S.guards) if (g.alive) { g.alive = false; g.down = sim.year; }
  arrive(sim, h, { cell: S.cell, x: S.x, y: S.y, name: sim.placeName(S.cell) });
  for (const f of helpers) follow(sim, f, h);
  api.tally(sim, 'lastAlliances');
  duel(sim, h, sim.log({ cat: 'demon', sub: 'duel', title: `The last alliance brings down ${S.name}`, x: S.x, y: S.y, importance: 5, causes: [h.events[0]],
    text: `After ${sim.year - S.born} years of war every banner still free marched together. Behind them ${fullName(c)} reached the throne of ${S.name} ${S.by} and ended it.`,
    fields: [['Hero', fullName(c)], ['Sovereign', `${S.name} ${S.by}`], ['Stood together', helpers.map((f) => fullName(sim.chars[f.ch])).join(', ') || 'The free realms'], ['Outcome', 'The sovereign is slain']] }), c);
  h.status = 'victor'; h.end = 'victory'; h.endYear = sim.year;
  api.sovereignFalls(sim, D, S, h);
  for (const f of helpers) { f.events.push(h.events[h.events.length - 1]); endHero(sim, D, S, f, 'shared', api); }
  ending.decide(sim, D, h, h.end, api);
  company.disband(sim, D, h);
  h.epic = epicText(sim, D, S, h, h.end);
  epicEvent(sim, h, c);
  ending.release(sim, D, api);
}

export function year(sim, D, api) {
  if (D.sovereign && sim.year - D.sovereign.born >= sins.WAR_MAX) lastAlliance(sim, D, D.sovereign, api);
  const walkers = D.heroes.filter((h) => h.status === 'rising').length;
  if (D.sovereign) company.year(sim, D, api);
  reckon.year(sim, D, api);
  // leaders move first, so their parties can walk the same road
  const order = D.heroes.filter((h) => h.status === 'rising').sort((a, b) => (a.party != null) - (b.party != null) || a.id - b.id);
  for (const h of order) if (h.status === 'rising') heroYear(sim, D, D.sovereign, h, api, walkers);
  // the sovereign's knives
  const marked = assassins.year(sim, D, api);
  if (marked) murdered(sim, D, D.sovereign, marked, api);
  // the sovereign's family
  const betrayed = dynasty.year(sim, D, api);
  if (betrayed) murdered(sim, D, D.sovereign, betrayed, api);
  // if a decade is about to pass in quiet, whoever is on the road goes now, resting or not
  const T = D.sovereign;
  if (T && sim.year - T.lastAttack >= sins.DECADE) {
    const h = D.heroes.filter((o) => o.status === 'rising' && o.sovereign === T.id && o.called < sim.year).sort((a, b) => b.might - a.might)[0];
    if (h) {
      const c = sim.chars[h.ch], lead = company.leaderOf(D, h) || h;
      if (sim.year - T.born >= sins.WAR_MIN && sins.guardsLeft(T) === 0) challenge(sim, D, T, lead, sim.chars[lead.ch], api); else raid(sim, D, T, h, c, api, h.might / T.power, backed(sim, h) && company.withHero(h).length > 0);
    }
  }
  if (D.sovereign) {
    meet.summit(sim, D, D.sovereign, api, summitMove);
    trials.year(sim, D, api);
    for (const h of D.heroes) if (h.slain && h.status === 'rising') {
      kill(sim, sim.chars[h.ch], `cut down by ${h.slain} at the summit of heroes`);
      endHero(sim, D, D.sovereign, h, 'summit', api);
    }
  }
  const S = D.sovereign;
  // a long quiet calls a new hero at once
  const overdue = S && S.alive && sim.year - S.lastAttack >= 6 && !D.heroes.some((h) => h.status === 'rising' && h.sovereign === S.id);
  if (!S || !S.alive || (!overdue && ((S.fame < 14 && sim.year - S.born < 5) || sim.year < D.heroAfter))) return;
  const n = D.heroes.filter((h) => h.status === 'rising').length;
  if (n >= wanted(S)) return;
  spawnHero(sim, D, S, api);
  D.heroAfter = sim.year + sim.demonRng.int(2, 5);
}
const summitMove = (sim, h, p) => arrive(sim, h, p);
