// Succession by corruption: a hero who kills the sovereign and is taken by what is left of it becomes the next one
// at once. The old reign ends with no aftermath: its dominions and generals pass on, and the hundred-year wait does
// not begin until the newcomer falls. All numbers are tuning choices. Draws from `sim.demonRng`.
import { clamp } from '../core/rng.js';
import { fullName } from './realms.js';
import * as company from './company.js';
import * as mark from './herotraits.js';
import * as sins from './sins.js';
import * as dynasty from './dynasty.js';

const BYNAMES = ['the Fallen Dawn', 'Who Wore the Sign', 'the Second Night', 'the Broken Oath', 'Heir of Ruin', 'the Black Sunrise', 'the Last Betrayal', 'the Hollow Saint'];
export const SINS = { pride: 'Pride', sloth: 'Sloth', lust: 'Lust', envy: 'Envy', wrath: 'Wrath', greed: 'Greed', gluttony: 'Gluttony' };

// how likely a victor is to be taken
export const TUNE = { lure: 1 }; // tests raise this to make successions common
export const lure = (h, nature, belief) => clamp(TUNE.lure * (0.17 * nature.fall * belief.fall * mark.mul(h, 'fall') + 0.015 * Math.min(10, h.doubts)), 0.04, 0.9);

// the sin follows the hero's nature, belief and scars
export function sinOf(sim, h) {
  const has = (k) => mark.has(h, k);
  const w = {
    pride: 1 + 2 * (h.belief === 'glory') + 2 * has('tyrannical') + (h.nature === 'honour') + (h.nature === 'idealist'),
    sloth: 0.5 + 3 * (h.nature === 'reluctant') + 2 * (has('withdrawn') || has('broken')),
    lust: 0.5 + 4 * (h.nature === 'romancer') + 2 * !!h.harem,
    envy: 0.5 + 2 * has('secretive') + 2 * has('cynical') + (h.nature === 'cautious'),
    wrath: 0.5 + 3 * (h.nature === 'avenger') + 2 * (has('vengeful') || has('merciless')),
    greed: 0.5 + 3 * (h.belief === 'coin') + 2 * (h.nature === 'ruthless'),
    gluttony: 0.5 + 2 * (h.nature === 'junkie') + 2 * has('tainted'),
  };
  return sim.demonRng.weighted(Object.keys(w), (k) => w[k]);
}

function merged(S) {
  const all = { ...(S.reserve || {}) };
  for (const f of S.fronts || []) for (const [k, n] of Object.entries(f.army)) all[k] = (all[k] || 0) + n;
  return all;
}

// build the new sovereign out of the hero and what the old one left. The caller has already closed the old reign.
export function rise(sim, D, S, h, api) {
  const rng = sim.demonRng, c = sim.chars[h.ch], n = fullName(c);
  const used = new Set(D.reigns.map((r) => r.by));
  const by = rng.pick(BYNAMES.filter((b) => !used.has(b)).concat(used.size >= BYNAMES.length ? BYNAMES : []));
  const sin = sinOf(sim, h);
  const N = {
    id: D.count++, name: c.name, by, female: c.female, title: c.female ? 'Demon Queen' : 'Demon King', born: sim.year, x: S.x, y: S.y, cell: S.cell,
    power: clamp(S.power * 0.8 + h.might * 0.4, 6000, 45000), host: S.host, lastHost: S.host, reserve: merged(S), fronts: [], fame: Math.max(20, S.fame * 0.5), alive: true, died: null, slayer: null,
    generals: S.generals.filter((id) => id !== c.id), dominions: [...S.dominions], taken: 0, struck: 0, eaten: 0, enslaved: 0, killed: 0, events: [], assaults: 0, lastHero: sim.year, lastDuel: sim.year,
    formerHero: h.id, ch: c.id, heirOf: S.id, sin,
  };
  S.reserve = {}; S.fronts = []; S.generals = []; S.dominions = []; S.heir = N.id;
  sins.setup(sim, D, N, S);
  dynasty.setup(sim, N);
  D.sovereign = N;
  h.status = 'sovereign'; h.end = 'succession'; h.endYear = sim.year; h.became = N.id;
  c.role = 'sovereign'; c.sovereign = N.id; c.deathAge = 1e9;
  const id = sim.log({
    cat: 'demon', sub: 'succeeded', title: `${n} becomes the ${N.title.toLowerCase()}`, x: N.x, y: N.y, importance: 5, realms: [h.realm], causes: [S.fallEvent, h.events[0]],
    text: `The ${S.title.toLowerCase()} ${S.name} was not cold when what had filled it poured into ${n}. The blessing of ${sim.gods[h.god].name} went out like a lamp. There will be no hundred quiet years: ${c.name} ${by} sits on the same throne, with the same dominions, and knows every road the hero walked.`,
    fields: [['Once', n], ['Now', `${N.name} ${by}`], ['Ruling sin', SINS[sin]], ['Dominions inherited', String(N.dominions.length)]],
  });
  N.events.push(id); N.birthEvent = id; h.events.push(id); (c.record ||= []).push(id);
  api.tally(sim, 'sovereigns'); api.tally(sim, 'successions'); api.tally(sim, `sin:${sin}`);
  // those the hero once courted for help are known to the newcomer
  for (const a of h.allies) if (sim.realms[a].alive) sim.realms[a].demonKnown = sim.year;
  return { N, event: id };
}

// companions and sweethearts must answer at once. `mates` are those who were at the hero's side.
export function companionsChoose(sim, D, N, h, mates, api) {
  const rng = sim.demonRng, n = fullName(sim.chars[h.ch]);
  const told = { follow: [], flee: [], oppose: [], redeem: [] };
  for (const m of mates) {
    const o = sim.chars[m.ch];
    if (!o.alive) continue;
    const dark = m.belief === 'coin' || m.belief === 'glory';
    const w = { follow: 0.4 + m.bond / 80 + (m.lover ? 0.8 : 0) + (dark ? 0.8 : 0), flee: 1.4, oppose: 0.8 + (dark ? 0 : 0.8), redeem: 0.3 + m.bond / 100 + (m.lover ? 1.5 : 0) };
    const key = rng.weighted(Object.keys(w), (k) => w[k]);
    told[key].push(o);
    m.chose = key;
    if (key === 'follow') { o.demon = { year: sim.year, free: true }; N.generals.push(o.id); N.power += 150; }
    if (key === 'oppose') (D.avengers ||= []).push({ ch: o.id, of: h.id });
    if (key === 'redeem') (D.redeemers ||= []).push({ ch: o.id, of: h.id, bond: m.bond, lover: !!m.lover });
    api.tally(sim, `choice:${key}`);
  }
  if (!mates.length) return;
  const names = (l) => (l.length ? l.map((o) => fullName(o)).join(', ') : 'Nobody');
  const id = sim.log({
    cat: 'demon', sub: 'choice', title: `Those who loved ${n} must choose`, x: N.x, y: N.y, importance: 4, causes: [N.birthEvent],
    text: `Those who had walked beside ${n} saw what now sat on the throne. Followed into the dark: ${names(told.follow)}. Went into hiding: ${names(told.flee)}. Swore to hunt it down: ${names(told.oppose)}. Swore to bring the hero back: ${names(told.redeem)}.`,
    fields: [['Followed', names(told.follow)], ['Hid', names(told.flee)], ['Hunt it', names(told.oppose)], ['Seek to redeem it', names(told.redeem)]],
  });
  N.events.push(id); h.events.push(id);
  for (const l of Object.values(told)) for (const o of l) (o.record ||= []).push(id);
}

// the other heroes turn on the newcomer
export function heroesTurn(sim, D, N, h) {
  for (const o of D.heroes) {
    if (o === h || o.status !== 'rising') continue;
    o.first ??= o.sovereign; o.sovereign = N.id; o.rest = Math.max(o.rest, sim.year + 1);
    const p = company.pairFor(sim, D, h, o);
    p.regard = -80; p.state = 'enemy'; p.since = sim.year;
    if (o.party === h.id) o.party = null;
  }
}
