// Stage 12: the great beasts as actors. What each wants, how it grows, who knows it exists, how it rampages,
// who is blamed, and the protection deals and secret schemes that grow up around it.
// All numbers are tuning choices. Entry points: `year` (once a year, after the beasts act), `grow`, `learn`,
// `startRampage`, `afterRaid` and `afterSlaying`, which `src/sim/monsters.js` calls.
import { shielded } from './prophecy.js';
import { RNG, clamp } from '../core/rng.js';
import { CELL, GW, GH, N, B, isWaterBiome, cellCenterKm } from '../gen/constants.js';
import { APEX, NATURES, DEEDS } from './defs.js';
import { earn, spend, transferGold } from './finance.js';
import { grievance, addOpinion, opinion } from './diplomacy.js';
import { campaign } from './logistics.js';
import { atWar } from './war.js';
import { fullName, kill } from './realms.js';
import { setTrait, temperOf } from './rulers.js';
import * as M from './monsters.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const has = (c, ...list) => !!c?.traits && list.some((k) => c.traits.includes(k));
const livingBeasts = (sim) => sim.beasts.filter((b) => b.alive);
const reachKm = (b) => b.radius * CELL * 1.35;

export const LEGEND_SHARE = 0.4; // a beast past its potential grows toward this share of the strongest realm that can reach it
export const MIN_BEASTS = 7;
export const MAX_BEASTS = 10;
const KNOW_FOR = 90; // years a report stays fresh without new word

// ---- set-up ----------------------------------------------------------------------------------------
export function init(sim) {
  sim.pacts = []; sim.plots = []; sim.sightings = []; sim.cursed = []; sim.answers = [];
  sim.apexLog = { hunts: [], rampages: [] };
  sim.apexTally = { reports: 0, learned: 0, hunts: 0, hunted: 0, unraided: 0, rampages: 0, struck: 0, fallen: 0, pacts: 0, answered: 0, broken: 0, plots: 0, exposed: 0, revenge: 0, returns: 0, born: 0, kidnapped: 0, cursed: 0, bewitched: 0, relics: 0 };
  sim.apexRng = new RNG(`apex:${sim.world.seed}`);
}
export const tally = (sim, k, n = 1) => { sim.apexTally[k] = (sim.apexTally[k] || 0) + n; };

// water cells with land close on both sides: the narrow straits a strait horror needs
export function straitCells(sim) {
  if (sim._straits) return sim._straits;
  const out = [];
  const land = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && !isWaterBiome(sim.world.biome[y * GW + x]);
  const seen = (x, y, dx, dy) => { for (let k = 1; k <= 5; k++) if (land(x + dx * k, y + dy * k)) return true; return false; };
  for (let y = 5; y < GH - 5; y += 2) for (let x = 5; x < GW - 5; x += 2) {
    if (land(x, y)) continue;
    if ((seen(x, y, 1, 0) && seen(x, y, -1, 0)) || (seen(x, y, 0, 1) && seen(x, y, 0, -1))) out.push(y * GW + x);
  }
  return (sim._straits = out);
}

// draw the beasts of a new world from their own random stream, so the same seed keeps the same land
export function drawBeasts(sim, place) {
  const rng = sim.apexRng;
  const want = rng.int(MIN_BEASTS, MAX_BEASTS);
  const left = {};
  for (const [k, d] of Object.entries(APEX)) if (M.habitatCells(sim, d.hab).length) left[k] = d.max || 1;
  const placed = [];
  const put = (kind) => { if (place(kind, rng)) { left[kind]--; placed.push(kind); } else left[kind] = 0; };
  for (let i = 0; i < 2 && left.dragon > 0; i++) put('dragon');
  for (let guard = 0; placed.length < want && guard < 60; guard++) {
    const pool = Object.keys(left).filter((k) => left[k] > 0);
    if (!pool.length) break;
    put(rng.weighted(pool, (k) => APEX[k].draw || 1));
  }
}

// ---- growth ----------------------------------------------------------------------------------------
// Up to its potential a beast grows as before, and grows a little with great age. Past its potential it grows
// toward a share of the strongest realm that can reach its lair, and never shrinks.
export function grow(sim, b) {
  const age = sim.year - b.born;
  b.maxPower = Math.round(b.basePower * (1 + Math.min(0.5, Math.max(0, age - 200) / 1600)));
  if (b.power < b.maxPower) b.power = Math.min(b.maxPower, b.power + b.maxPower * (0.006 + b.drive * 0.01));
  else {
    if (!b.reachYear || sim.year - b.reachYear >= 5) reach(sim, b);
    const target = Math.max(b.power, LEGEND_SHARE * (b.reachStrength || 0));
    b.power += (target - b.power) * (0.03 + Math.min(0.04, b.drive * 0.012));
  }
  b.drive = Math.max(0, b.drive * 0.75 - 0.01);
}
export const legendary = (b) => b.power > b.maxPower * 1.02;

// the realms that could march on the lair, by the travel model, and the strongest of them (a long average, not one levy)
export function reach(sim, b) {
  b.reachYear = sim.year;
  const lair = { cell: b.cell, x: b.x, y: b.y };
  const who = [];
  let top = 0;
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead' || r.race === 'merfolk' && !b.sea) continue;
    const places = sim.placesOf(r);
    let start = null, best = 1e9;
    for (const s of places) { const d = Math.hypot(s.x - b.x, s.y - b.y); if (d < best) { best = d; start = s; } }
    if (!start || best > 800) continue;
    const road = campaign(sim, r, start, lair, Math.round(Math.max(500, (r.soldiers || 0) * 0.22)));
    if (!road.ok) continue;
    who.push(r.id);
    top = Math.max(top, r.apexStrength ?? r.soldiers ?? 0);
  }
  b.reachers = who; b.reachStrength = top;
}

// a deed that fills what the beast wants: feeds growth
export function fulfil(sim, b, deed, units = 1) {
  if (!b.desire.includes(deed)) return;
  const u = clamp(units, 0, 3);
  b.drive = Math.min(4, b.drive + u);
  b.fed = sim.year; b.satisfied = (b.satisfied || 0) + u;
  if (b.power < b.maxPower) b.power = Math.min(b.maxPower, b.power + b.maxPower * 0.012 * u);
}

// ---- who knows what -------------------------------------------------------------------------------
export const knowsOf = (sim, realm, b) => { const k = realm.knows?.[b.id]; return k && sim.year - k.year <= KNOW_FOR ? k : null; };

// a report reaches a realm. Returns true when the realm had not known the beast before
export function learn(sim, realm, b, via, extra = {}) {
  if (!realm?.alive || !b.alive) return false;
  realm.knows ||= {};
  const k = realm.knows[b.id];
  const fresh = !k || sim.year - k.year > KNOW_FOR;
  realm.knows[b.id] = { year: sim.year, via: fresh ? via : k.via, first: fresh ? sim.year : k.first };
  if (!fresh) return false;
  tally(sim, 'learned');
  if ((via === 'sighting' || via === 'traders') && !extra.quiet) {
    const text = { sighting: `A ${via === 'sighting' ? 'witness' : 'traveller'} from ${extra.place || 'the borderlands'} reached ${realm.name} with news of ${b.name}, ${b.label.toLowerCase()} of ${M.lairName(sim, b)}.`, raided: `${realm.name} learned the name of ${b.name} the hard way.`, refugees: `Refugees fleeing the wrath of ${b.name} carried word of it to ${realm.name}.`, ally: `Allies passed word of ${b.name} to ${realm.name}.`, traders: `Merchants brought ${realm.name} word of ${b.name}, ${b.label.toLowerCase()} of ${M.lairName(sim, b)}.`, hunt: `Hunters returning from the lair of ${b.name} told ${realm.name} what they had seen.`, petition: `A neighbour’s plea told ${realm.name} of ${b.name}.` }[via] || `${realm.name} learned of ${b.name}.`;
    const id = sim.log({ cat: 'monster', sub: 'report', title: `${realm.name} learns of ${b.name}`, text, x: b.x, y: b.y, realms: [realm.id], importance: 1, causes: [freshDeed(sim, b, 8)], fields: [['Beast', b.name], ['Kind', b.label], ['How it was learned', { sighting: 'A witness reported it', raided: 'It struck the realm', refugees: 'Refugees carried word', ally: 'An ally passed word', traders: 'Merchants carried word', hunt: 'Hunters returned', petition: 'A neighbour asked for help' }[via] || via], ['Lair', M.lairName(sim, b)]] });
    b.history.push(id);
  }
  return true;
}

// witnesses, word passing between realms, and old knowledge fading
function knowledge(sim) {
  const { rng } = sim;
  // reports that took time to arrive
  sim.sightings = sim.sightings.filter((r) => {
    if (r.due > sim.year) return true;
    const b = sim.beasts[r.beast];
    if (b.alive && learn(sim, sim.realms[r.realm], b, r.via, { place: r.place })) tally(sim, 'reports');
    return false;
  });
  for (const b of livingBeasts(sim)) {
    const zone = b.radius * CELL * 0.9 + 50;
    const awake = b.sleepUntil <= sim.year;
    for (const s of sim.settlementsNear(b.x, b.y, zone, (q) => q.race !== 'undead' && (b.sea ? q.port || q.race === 'merfolk' : q.race !== 'merfolk'))) {
      const realm = sim.realms[s.realm];
      if (knowsOf(sim, realm, b)) { if (rng.chance(0.2)) realm.knows[b.id].year = sim.year; continue; }
      const d = Math.hypot(s.x - b.x, s.y - b.y);
      const sees = 0.02 * (s.type === 'post' ? 2.2 : s.type === 'fort' ? 1.4 : s.pop < 800 ? 1.2 : 0.6) * (s.patrol != null && sim.year - s.patrol <= 1 ? 2 : 1) * (1.6 - d / zone) * (awake ? 1 : 0.35) * (b.conspicuous ? 1.5 : 1);
      if (!rng.chance(sees)) continue;
      if (!rng.chance(b.rampage ? 0.4 : 0.75)) continue; // the witness did not live to tell it
      const cap = sim.capital(realm);
      const days = cap ? Math.hypot(cap.x - s.x, cap.y - s.y) / 22 : 0;
      sim.sightings.push({ realm: realm.id, beast: b.id, due: sim.year + (days > 200 ? 1 : 0), via: 'sighting', place: s.name });
    }
  }
  // allies pass word; traders carry it along the routes
  for (const r of sim.aliveRealms()) {
    if (r.alliance != null && rng.chance(0.2)) {
      const ally = sim.realms[rng.pick(sim.alliances[r.alliance].members.filter((m) => m !== r.id && sim.realms[m].alive) .concat([-1]))];
      const news = ally?.knows ? Object.keys(ally.knows).filter((id) => sim.beasts[id].alive && knowsOf(sim, ally, sim.beasts[id])) : [];
      if (news.length) { const b = sim.beasts[rng.pick(news)]; learn(sim, r, b, 'ally'); passLore(sim, ally, r, b); }
    }
  }
  for (const route of sim.routes || []) {
    if (!rng.chance(0.04)) continue;
    const [from, to] = rng.chance(0.5) ? [route.a, route.b] : [route.b, route.a];
    const A = sim.realms[from], D = sim.realms[to];
    if (!A?.alive || !D?.alive || !A.knows) continue;
    const news = Object.keys(A.knows).filter((id) => sim.beasts[id].alive && knowsOf(sim, A, sim.beasts[id]));
    if (news.length) { const b = sim.beasts[rng.pick(news)]; learn(sim, D, b, 'traders'); passLore(sim, A, D, b); }
  }
  // the tale of a beast that has slept a very long time fades; the chronicle keeps the legend
  for (const r of sim.aliveRealms()) if (r.knows) for (const id of Object.keys(r.knows)) if (sim.year - r.knows[id].year > KNOW_FOR) delete r.knows[id];
}

// first knowledge at the start of the world: each people knows the terrors of its own region
export function oldRecords(sim) {
  for (const r of sim.aliveRealms()) {
    const cap = sim.capital(r);
    if (!cap) continue;
    for (const b of livingBeasts(sim)) if (Math.hypot(cap.x - b.x, cap.y - b.y) < 380) learn(sim, r, b, 'old records');
  }
}

// ---- beasts in action ----------------------------------------------------------------------------------
// a beast raids when hunger drives it; this is the part every kind shares, with the quirks of its kind
export function afterRaid(sim, b, t, { dead, gone, loot, id, rampage }) {
  const realm = sim.realms[t.realm];
  b.fed = sim.year;
  learn(sim, realm, b, 'raided');
  if (!gone) for (const o of sim.aliveRealms()) if (o !== realm && sim.adj.get(realm.id)?.has(o.id) && sim.rng.chance(0.3)) sim.sightings.push({ realm: o.id, beast: b.id, due: sim.year + 1, via: 'refugees', place: t.name });
  else if (gone) for (const o of sim.aliveRealms()) if (o !== realm && sim.adj.get(realm.id)?.has(o.id)) sim.sightings.push({ realm: o.id, beast: b.id, due: sim.year + 1, via: 'refugees', place: t.name });
  fulfil(sim, b, 'kill', dead / 1500);
  fulfil(sim, b, 'gold', loot / 120);
  if (gone) fulfil(sim, b, 'burn', 1.5);
  if (b.kind === 'phoenix' || b.kind === 'dragon') fulfil(sim, b, 'burn', 0.6);
  if (b.kind === 'roc') fulfil(sim, b, 'carry', dead / 900);
  if (b.kind === 'nian') fulfil(sim, b, 'feast', 1.2);
  if (b.kind === 'horror' || b.kind === 'kraken') fulfil(sim, b, 'crew', 1);
  if (rampage) {
    const v = (b.rampage.victims[realm.id] ||= { dead: 0, places: 0 });
    v.dead += dead; v.places += gone ? 1 : 0;
    b.rampage.event = id;
  }
  if (b.kind === 'nian' && !gone && !realm.nianLore?.[b.id] && sim.rng.chance(0.5)) {
    (realm.nianLore ||= {})[b.id] = sim.year;
    sim.log({ cat: 'monster', sub: 'lore', title: `${realm.name} learns the fear of the Nian`, text: `The survivors of ${t.name} remembered that ${b.name} shrank from fire, noise and the colour red. ${realm.name} will hang red cloth and light bonfires when it comes again.`, x: t.x, y: t.y, realms: [realm.id], settlements: [t.id], importance: 2, causes: [id], fields: [['Beast', b.name], ['Weakness', 'Fire, noise and red']] });
  }
  const ruler = sim.ruler(realm);
  if (b.nature === 'abductor' && ruler && sim.rng.chance(gone ? 0.15 : 0.3)) abduct(sim, b, realm, ruler, t, id);
  else if (b.nature === 'cursebringer' && ruler && sim.rng.chance(0.3)) curse(sim, b, realm, ruler, t, id);
  if (APEX[b.kind].steals) steal(sim, b, realm, t, id);
}

// a lesson one realm learns about a beast spreads to the realms it talks to
function passLore(sim, from, to, b) {
  if (b.kind === 'nian' && from.nianLore?.[b.id] && !to.nianLore?.[b.id] && sim.rng.chance(0.4)) (to.nianLore ||= {})[b.id] = sim.year;
}

function kin(sim, ruler) {
  return ruler.children.map((i) => sim.chars[i]).filter((k) => k.alive && !k.kidnapped && !k.captive && !k.cursed);
}

function abduct(sim, b, realm, ruler, t, cause) {
  const pool = kin(sim, ruler);
  if (!pool.length) return;
  const ch = sim.rng.pick(pool);
  ch.kidnapped = { by: b.id, year: sim.year, realm: realm.id };
  (b.captives ||= []).push(ch.id);
  tally(sim, 'kidnapped');
  const title = ch.female ? 'princess' : 'prince';
  const id = sim.log({ cat: 'monster', sub: 'abduction', title: `${b.name} carries off ${fullName(ch)}`, text: `${b.name} seized ${ch.female ? 'Princess' : 'Prince'} ${fullName(ch)}, child of ${fullName(ruler)} of ${realm.name}, and bore ${ch.female ? 'her' : 'him'} to ${M.lairName(sim, b)}. The court of ${realm.name} wants a hero.`, x: t.x, y: t.y, realms: [realm.id], settlements: [t.id], importance: 4, causes: [cause],
    fields: [['Taken', `${title} ${fullName(ch)}`], ['Taken by', b.name], ['Realm', realm.name], ['Lair', M.lairName(sim, b)]] });
  b.history.push(id); b.lastEvent = id;
  sim.remember(realm, 'abduction', id, { beast: b.id });
  realm.stability = Math.max(0, realm.stability - 3);
}

function curse(sim, b, realm, ruler, t, cause) {
  const pool = [...kin(sim, ruler), ...(ruler.cursed ? [] : [ruler])];
  if (!pool.length) return;
  const ch = sim.rng.pick(pool);
  ch.cursed = { by: b.id, year: sim.year };
  sim.cursed.push(ch.id);
  tally(sim, 'cursed');
  const id = sim.log({ cat: 'monster', sub: 'curse', title: `${b.name} lays a curse on ${fullName(ch)}`, text: `${b.name} spoke a doom over ${ch === ruler ? 'the ruler' : `${ch.female ? 'Princess' : 'Prince'}`} ${fullName(ch)} of ${realm.name}. The ${ch === ruler ? 'ruler' : 'child'} will waste away unless the beast is slain.`, x: t.x, y: t.y, realms: [realm.id], settlements: [t.id], importance: 3, causes: [cause],
    fields: [['Cursed', fullName(ch)], ['Cursed by', b.name], ['Lifts when', `${b.name} is slain`]] });
  b.history.push(id);
}

function steal(sim, b, realm, t, cause) {
  const a = sim.artifacts.find((x) => x.realm === realm.id && !x.lost);
  if (!a) return;
  a.lost = true; a.stolenBy = b.id;
  (b.relics ||= []).push(a.id);
  fulfil(sim, b, 'relic', 2); tally(sim, 'relics');
  const id = sim.log({ cat: 'monster', sub: 'theft', title: `${b.name} steals ${a.name}`, text: `${b.name} broke on ${t.name} in a storm and flew away with ${a.name}, long kept by ${realm.name}. It lies in the eyrie with the other relics.`, x: t.x, y: t.y, realms: [realm.id], settlements: [t.id], importance: 3, causes: [cause], fields: [['Stolen', a.name], ['Stolen by', b.name], ['From', realm.name]] });
  b.history.push(id);
}

// the Nine-Tailed Fox does not raid: it bewitches a ruler near its forest and feeds on the ruin
export function bewitch(sim, b) {
  const { rng } = sim;
  const near = sim.settlementsNear(b.x, b.y, b.radius * CELL * 1.6, (s) => s.race !== 'undead' && s.race !== 'merfolk');
  const realms = [...new Set(near.map((s) => s.realm))].map((i) => sim.realms[i]).filter((r) => r.alive && sim.ruler(r)?.traits && !has(sim.ruler(r), 'enthralled'));
  const realm = rng.weighted(realms, (r) => Math.sqrt(sim.placesOf(r).length));
  if (!realm) return false;
  const c = sim.ruler(realm);
  const resist = (has(c, 'wise') ? 0.3 : 0) + (has(c, 'pious') ? 0.15 : 0) + (has(c, 'cautious') ? 0.1 : 0);
  learn(sim, realm, b, 'raided', { quiet: true });
  if (rng.chance(resist)) {
    const id = sim.log({ cat: 'monster', sub: 'bewitch', title: `${fullName(c)} sees through ${b.name}`, text: `A beautiful stranger came to the court of ${realm.name}, and ${fullName(c)} sent ${b.female ? 'her' : 'it'} away with a warning.`, x: b.x, y: b.y, realms: [realm.id], importance: 2, fields: [['Beast', b.name], ['Ruler', fullName(c)], ['Outcome', 'The spell failed']] });
    b.history.push(id);
    return true;
  }
  setTrait(c, 'enthralled', true);
  (b.thralls ||= []).push({ realm: realm.id, ruler: c.id, year: sim.year, places: sim.placesOf(realm).length });
  fulfil(sim, b, 'crown', 1); tally(sim, 'bewitched');
  const id = sim.log({ cat: 'monster', sub: 'bewitch', title: `${b.name} bewitches ${fullName(c)}`, text: `A grace-ful stranger took a place at the court of ${realm.name}. Within a year ${fullName(c)} no longer ruled by ${c.female ? 'her' : 'his'} own judgement.`, x: b.x, y: b.y, realms: [realm.id], importance: 4, causes: [freshDeed(sim, b, 10)], fields: [['Beast', b.name], ['Bewitched', fullName(c)], ['Realm', realm.name], ['Tails so far', String(b.tails || 0)]] });
  b.history.push(id); b.lastEvent = id;
  return true;
}

function thralls(sim) {
  const { rng } = sim;
  for (const b of sim.beasts) {
    if (!b.thralls) continue;
    for (const t of b.thralls.filter((x) => !x.over)) {
      const realm = sim.realms[t.realm], c = sim.chars[t.ruler];
      const places = realm.alive ? sim.placesOf(realm).length : 0;
      const ended = !b.alive ? 'The spell broke when the beast died.' : !realm.alive ? 'The realm was ruined.' : !c.alive || realm.ruler !== c.id ? 'The ruler is gone.' : rng.chance(0.06) ? 'The spell wore thin and the ruler awoke.' : null;
      if (!ended || (realm.alive && c.alive && realm.ruler === c.id && ended === 'The ruler is gone.' && false)) {
        // the court pays the fox for what it brings
        const tribute = spend(sim, realm, 'tribute', Math.max(0, realm.treasury) * 0.05, { borrow: false });
        b.hoard += tribute;
        continue;
      }
      t.over = true;
      if (c.traits) setTrait(c, 'enthralled', false);
      const ruined = !realm.alive || places <= t.places * 0.5;
      if (ruined && b.alive && b.tails < 9) {
        b.tails++; fulfil(sim, b, 'crown', 3);
        const id = sim.log({ cat: 'monster', sub: 'tail', title: `${b.name} grows a tail`, text: `${realm.name} lay broken after the reign of the bewitched ${fullName(c)}. A new tail unfurled behind ${b.name}: ${b.tails} of nine.`, x: b.x, y: b.y, realms: [realm.id], importance: 3, fields: [['Beast', b.name], ['Tails', `${b.tails} of nine`], ['Realm ruined', realm.name]] });
        b.history.push(id);
      }
    }
  }
}

// a beast's last deed counts as a cause only while it is fresh in memory
export const freshDeed = (sim, b, within = 10) => (b.lastEvent != null && sim.events[b.lastEvent] && sim.year - sim.events[b.lastEvent].year <= within ? b.lastEvent : null);

// ---- rampage ---------------------------------------------------------------------------------------
// A provoked beast strikes the places nearest its lair first, whatever their realm, then goes back to sleep.
export function startRampage(sim, b, { kind, by = null, requester = null, plot = null, text = null, cause = null }) {
  if (!b.alive || b.rampage) return false;
  const targets = sim.settlementsNear(b.x, b.y, b.radius * CELL * 1.6, (s) => s.race !== 'undead' && (b.sea ? s.port || s.race === 'merfolk' : s.race !== 'merfolk'))
    .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y) || p.id - q.id);
  if (!targets.length) return false;
  const n = clamp(Math.round(b.power / 850) + sim.rng.int(0, 2), 2, 12);
  b.rampage = { kind, by, requester, plot, queue: targets.slice(0, n).map((s) => s.id), start: sim.year, struck: 0, victims: {}, event: null };
  b.sleepUntil = 0; b.hunger = 0;
  tally(sim, 'rampages');
  const why = { hunt: 'A failed hunt has roused it', plot: 'It has been goaded', hunger: 'Starving, it leaves its lair', intruders: 'Its forest has been violated', demon: 'The demon sovereign has called it' }[kind];
  const id = sim.log({ cat: 'monster', sub: 'rampage', title: `${b.name} goes on a rampage`, text: text || `${why}. ${b.name} turns on every settlement around its lair, nearest first, and does not ask whose they are.`, x: b.x, y: b.y, importance: 4, causes: [cause ?? (kind === 'plot' ? plot?.event : kind === 'hunt' || kind === 'intruders' ? freshDeed(sim, b, 2) : null)],
    fields: [['Beast', b.name], ['Might', fmt(b.power)], ['Cause', why], ['Places in its path', String(b.rampage.queue.length)]] });
  b.history.push(id); b.lastEvent = id; b.rampage.start_event = id;
  return true;
}

export function rampageYear(sim, b) {
  const r = b.rampage;
  const per = 1 + Math.floor(b.power / 2400);
  for (let i = 0; i < per && r.queue.length && b.alive; i++) {
    const s = sim.settlements[r.queue.shift()];
    if (s.state !== 'alive') continue;
    r.struck++; tally(sim, 'struck');
    (r.order ||= []).push(Math.round(Math.hypot(s.x - b.x, s.y - b.y)));
    M.raidBeast(sim, b, s, { rampage: true });
  }
  if (b.alive && !r.queue.length) endRampage(sim, b);
}

function endRampage(sim, b) {
  const r = b.rampage;
  b.rampage = null;
  b.sleepUntil = sim.year + sim.rng.int(25, 70); b.hunger = 0.1;
  const victims = Object.entries(r.victims).map(([id, v]) => ({ realm: sim.realms[id], ...v }));
  const dead = victims.reduce((t, v) => t + v.dead, 0);
  const lost = victims.reduce((t, v) => t + v.places, 0);
  const P = r.by != null ? sim.realms[r.by] : null;
  const ruined = victims.filter((v) => !sim.placesOf(v.realm).length);
  tally(sim, 'fallen', ruined.length);
  sim.apexLog.rampages.push({ year: sim.year, beast: b.id, kind: r.kind, by: r.by, plot: !!r.plot, order: r.order || [], realms: victims.map((v) => v.realm.id), dead, lost, ruined: ruined.map((v) => v.realm.id) });
  const known = r.kind === 'hunt' || r.kind === 'intruders' || r.plot?.exposed;
  const id = sim.log({ cat: 'monster', sub: 'rampage-end', title: `The rampage of ${b.name} ends`, text: `${b.name} struck ${r.struck} place${r.struck === 1 ? '' : 's'} in ${victims.length} realm${victims.length === 1 ? '' : 's'}, killed ${fmt(dead)} and destroyed ${lost}, then went back to sleep.${ruined.length ? ` ${ruined.map((v) => v.realm.name).join(' and ')} had nothing left.` : ''}${P && known ? ` Most blame fell on ${P.name}.` : ''}`, x: b.x, y: b.y, realms: victims.map((v) => v.realm.id), importance: ruined.length ? 5 : 4, causes: [r.event ?? r.start_event],
    fields: [['Beast', b.name], ['Places struck', String(r.struck)], ['Killed', fmt(dead)], ['Places destroyed', String(lost)], ['Realms left with nothing', ruined.length ? ruined.map((v) => v.realm.name).join(', ') : 'None'], ['Set off by', P && known ? P.name : r.kind === 'hunger' ? 'Hunger' : P ? 'Unknown to the world' : 'Unknown']] });
  b.history.push(id); b.lastEvent = id;
  if (r.plot) r.plot.end = id;
  if (P && known) blame(sim, b, r, P, victims, id, r.plot ? 1.5 : 0.9);
  if (r.kind === 'plot') for (const v of victims) learn(sim, v.realm, b, 'raided', { quiet: true });
}

// what the wronged ruler does with the grievance: fight on, demand payment, or let it pass
function respond(sim, V, P, b, w, event) {
  const { rng } = sim;
  const c = sim.ruler(V);
  if (!c?.traits) return;
  const g = V.grievances[P.id];
  if (has(c, 'wrathful', 'bloodthirsty', 'proud', 'brave', 'vengeful')) { g.value = Math.min(75, g.value + 15); return; }
  if (has(c, 'timid', 'merciful', 'patient', 'just', 'cautious', 'forgiving') || V.stability < 30) { g.value *= 0.4; return; }
  const sum = Math.round(clamp(w * 8, 40, 360));
  const pc = sim.ruler(P);
  if (P.alive && (P.treasury || 0) >= sum * 0.5 && !has(pc, 'proud', 'wrathful') && rng.chance(0.6)) {
    const paid = transferGold(sim, P, V, sum, 'tribute');
    g.value *= 0.4;
    sim.log({ cat: 'diplomacy', sub: 'reparations', title: `${P.name} pays ${V.name} for the wrath of ${b.name}`, text: `${fullName(c)} of ${V.name} demanded payment for the lands ${b.name} had ravaged. ${P.name} paid ${fmt(paid)} crowns to keep the peace.`, x: b.x, y: b.y, realms: [V.id, P.id], importance: 2, causes: [event], fields: [['Payer', P.name], ['Paid to', V.name], ['Sum', `${fmt(paid)} crowns`], ['Over', b.name]] });
  } else g.value = Math.min(75, g.value + 8);
}

// the realms that suffered learn who set the beast loose, and hold it against them
function blame(sim, b, r, P, victims, event, mult) {
  for (const v of victims) {
    if (v.realm === P || !v.realm.alive) continue;
    const w = clamp(v.dead / 3500 + v.places * 7, 4, 45) * mult;
    const g = grievance(sim, v.realm, P, w, 'provoked');
    g.event = event; g.year = sim.year;
    addOpinion(sim, v.realm, P, -Math.round(w / 4));
    tally(sim, 'revenge');
    respond(sim, v.realm, P, b, w, event);
    if (r.requester != null && r.requester !== P.id && sim.realms[r.requester].alive) {
      const q = grievance(sim, v.realm, sim.realms[r.requester], w * 0.35, 'provoked');
      q.event = event; q.year = sim.year;
    }
  }
}

// ---- hunts: no report, no hunt -----------------------------------------------------------------------
// the yearly chance that a realm that knows of a beast goes after it, led by the ruler's temper
function motive(sim, realm, b) {
  const wronged = sim.recall(realm, 'beast', 9);
  if (wronged && wronged.beast === b.id) return 0.08;
  const ab = sim.recall(realm, 'abduction', 12);
  if (ab && ab.beast === b.id) return 0.12; // a hostage in the lair
  const c = sim.ruler(realm);
  if (!c?.traits) return 0;
  const greed = (c.greed - 0.5) * 0.003 * (1 + (b.hoard / 700) * 0.5);
  const glory = c.ambition * 0.0012 + (has(c, 'brave', 'bloodthirsty', 'ambitious') ? 0.0012 : 0);
  const duty = has(c, 'pious') ? 0.0012 : 0;
  const hoard = clamp(b.hoard / 900, 0.3, 2.2) * 0.0006 * (1 + c.greed);
  const t = temperOf(sim, realm);
  return clamp((0.0006 + Math.max(0, greed) + glory + duty + hoard) * (t?.hunt ?? 1) * 0.3, 0, 0.01);
}

// called each year for every living beast: who, among the realms that know it, sets out
export function hunters(sim, b) {
  const { rng } = sim;
  const knowing = sim.aliveRealms().filter((r) => r.race !== 'undead' && knowsOf(sim, r, b) && !sim.recall(r, 'hunt', 6));
  for (const r of rng.shuffle ? rng.shuffle(knowing.slice()) : knowing) {
    if (b.sacred != null && sim.prophecy && shielded(sim, b, r)) continue; // a faith that holds it sacred does not hunt it
    const q = motive(sim, r, b);
    if (!q || !rng.chance(q)) continue;
    const wronged = sim.recall(r, 'beast', 9)?.beast === b.id;
    // glory and gold do not send a host across half the world; a beast that wronged the realm is another matter
    if (!wronged && !sim.placesOf(r).some((s) => Math.hypot(s.x - b.x, s.y - b.y) < 1200)) continue;
    const out = M.huntBy(sim, b, r, { unprovoked: !wronged });
    if (out) return;
  }
}

// ---- protection and hunt-request deals --------------------------------------------------------------
function reachers(sim, b) {
  if (!b.reachYear || sim.year - b.reachYear >= 5) reach(sim, b);
  return b.reachers;
}
const pactOf = (sim, W, b) => sim.pacts.find((p) => p.active && p.payer === W.id && p.beast === b.id);

function pacts(sim) {
  const { rng } = sim;
  for (const p of sim.pacts) if (p.active) upkeep(sim, p);
  for (const b of livingBeasts(sim)) {
    const zone = reachKm(b);
    const exposed = new Map();
    for (const s of sim.settlementsNear(b.x, b.y, zone, (q) => q.race !== 'undead' && (b.sea ? q.port || q.race === 'merfolk' : q.race !== 'merfolk'))) {
      if (!exposed.has(s.realm)) exposed.set(s.realm, []);
      exposed.get(s.realm).push(s);
    }
    for (const [id, places] of exposed) {
      const W = sim.realms[id];
      if (!W.alive || !knowsOf(sim, W, b) || pactOf(sim, W, b) || (W.soldiers || 0) > b.power * 0.5) continue;
      const c = sim.ruler(W);
      const hurt = sim.recall(W, 'beast', 10)?.beast === b.id;
      const q = 0.05 * (hurt ? 3 : 1) * (has(c, 'timid', 'cautious') ? 1.6 : has(c, 'brave', 'proud', 'bloodthirsty') ? 0.4 : 1);
      if (!rng.chance(q)) continue;
      offer(sim, W, b, places);
    }
  }
  for (const a of sim.answers || []) answer(sim, a);
  sim.answers = [];
  for (const r of sim.realms) r.guardDuty = 0;
  for (const p of sim.pacts) if (p.active && p.kind === 'protect') sim.realms[p.keeper].guardDuty = (sim.realms[p.keeper].guardDuty || 0) + p.committed;
}

function offer(sim, W, b, places) {
  const { rng } = sim;
  const cands = reachers(sim, b).map((i) => sim.realms[i]).filter((K) => K.alive && K !== W && !atWar(sim, K, W) && opinion(sim, W, K) > -15 && (K.soldiers || 0) >= b.power * 0.45 && (K.stretch || 0) < 1.6 && K.race !== 'undead');
  if (!cands.length) return;
  const K = cands.sort((p, q) => (q.soldiers / b.power + opinion(sim, W, q) / 80 + (sim.adj.get(W.id)?.has(q.id) ? 0.2 : 0)) - (p.soldiers / b.power + opinion(sim, W, p) / 80 + (sim.adj.get(W.id)?.has(p.id) ? 0.2 : 0)))[0];
  const hunt = (K.soldiers || 0) >= b.power * 0.8 && W.treasury >= clamp(b.power * 0.12, 120, 900);
  const price = hunt ? Math.round(clamp(b.power * 0.12, 120, 900)) : Math.round(clamp(b.power * 0.03, 25, 220));
  const kc = sim.ruler(K);
  const plotted = sim.plots.some((p) => p.by === K.id && p.beast === b.id && !p.exposed && sim.year - p.year < 20);
  const take = clamp(0.35 + opinion(sim, W, K) / 100 + (kc?.greed ?? 0.5) * 0.25 + (has(kc, 'greedy') ? 0.15 : 0) - (has(kc, 'proud') ? 0.1 : 0) + (has(kc, 'just', 'merciful', 'generous') ? 0.12 : 0) + (plotted ? 0.35 : 0) - (K.stretch || 1) * 0.1, 0.05, 0.9);
  if (!rng.chance(take)) { addOpinion(sim, W, K, -2); return; }
  const near = places.sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 6);
  const p = { id: sim.pacts.length, kind: hunt ? 'hunt' : 'protect', payer: W.id, keeper: K.id, beast: b.id, price, since: sim.year, due: hunt ? sim.year + 4 : null, missed: 0, active: true, places: near.map((s) => s.id), committed: 0, scheme: plotted, event: null };
  learn(sim, K, b, 'petition', { quiet: true });
  if (hunt) transferGold(sim, W, K, price, 'tribute');
  else p.committed = Math.round(Math.min((K.soldiers || 0) * 0.08, b.power * 0.25));
  const id = sim.log({ cat: 'diplomacy', sub: 'protection', title: hunt ? `${W.name} pays ${K.name} to hunt ${b.name}` : `${W.name} pays ${K.name} for protection from ${b.name}`, text: hunt ? `Unable to face ${b.name} alone, ${W.name} sent ${fmt(price)} crowns to ${K.name} and asked it to destroy the beast.` : `${W.name} agreed to send ${fmt(price)} crowns a year to ${K.name}, which promised to garrison ${near.length} threatened place${near.length === 1 ? '' : 's'} and answer any attack by ${b.name}.`,
    x: b.x, y: b.y, realms: [W.id, K.id], importance: 3, causes: [freshDeed(sim, b, 15)],
    fields: [['Deal', hunt ? 'Hunt request' : 'Protection'], ['Payer', W.name], ['Stronger realm', K.name], [hunt ? 'Payment' : 'Tribute', hunt ? `${fmt(price)} crowns, once` : `${fmt(price)} crowns a year`], ['Beast', b.name], ...(plotted ? [['Secret', `${K.name} had goaded ${b.name} itself`]] : [])] });
  p.event = id; sim.pacts.push(p); tally(sim, 'pacts');
  sim.remember(W, 'pact', id); sim.remember(K, 'pact', id);
  if (!hunt) for (const s of near) s.shield = { pact: p.id, keeper: K.id, year: sim.year, men: Math.round(p.committed / near.length) };
}

function endPact(sim, p, why, kind = 'end') {
  p.active = false; p.ended = sim.year; p.why = why;
  const W = sim.realms[p.payer], K = sim.realms[p.keeper], b = sim.beasts[p.beast];
  for (const s of p.places) { const q = sim.settlements[s]; if (q.shield?.pact === p.id) q.shield = null; }
  if (kind === 'broken') {
    tally(sim, 'broken');
    if (W.alive && K.alive) { const g = grievance(sim, W, K, 28, 'tribute'); g.year = sim.year; addOpinion(sim, W, K, -12); }
  }
  sim.log({ cat: 'diplomacy', sub: 'protection-end', title: kind === 'broken' ? `${K.name} fails ${W.name} against ${b.name}` : `The ${p.kind === 'hunt' ? 'hunt request' : 'protection'} of ${W.name} ends`, text: why, x: b.x, y: b.y, realms: [W.id, K.id], importance: kind === 'broken' ? 3 : 2, causes: [p.event], fields: [['Deal', p.kind === 'hunt' ? 'Hunt request' : 'Protection'], ['Payer', W.name], ['Stronger realm', K.name], ['Ended because', why]] });
}

function upkeep(sim, p) {
  const W = sim.realms[p.payer], K = sim.realms[p.keeper], b = sim.beasts[p.beast];
  if (!b.alive) return endPact(sim, p, `${b.name} is dead.`);
  if (!W.alive || !K.alive) return endPact(sim, p, `${!W.alive ? W.name : K.name} no longer exists.`);
  if (atWar(sim, W, K)) return endPact(sim, p, `${W.name} and ${K.name} went to war.`);
  if (p.kind === 'protect') {
    const paid = transferGold(sim, W, K, p.price, 'tribute');
    p.missed = paid >= p.price * 0.9 ? 0 : p.missed + 1;
    if (p.missed >= 2) return endPact(sim, p, `${W.name} missed its tribute, so ${K.name} stopped guarding it.`);
    const men = Math.round(p.committed / Math.max(1, p.places.length));
    for (const s of p.places) { const q = sim.settlements[s]; if (q.state === 'alive' && q.realm === W.id) q.shield = { pact: p.id, keeper: K.id, year: sim.year, men }; }
  } else if (sim.year >= p.due) {
    endPact(sim, p, `${K.name} took the gold and never attacked ${b.name}.`, 'broken');
  } else if (sim.rng.chance(0.55) && (K.soldiers || 0) >= b.power * 0.22) {
    if (M.huntBy(sim, b, K, { requester: W, pact: p })) endPact(sim, p, `${K.name} went against ${b.name}.`);
  }
}

// when a shielded place is struck the protector must come
function answer(sim, a) {
  const p = sim.pacts[a.pact];
  if (!p?.active) return;
  const b = sim.beasts[p.beast], K = sim.realms[p.keeper];
  if (!b.alive) return;
  tally(sim, 'answered');
  if (K.alive && !sim.recall(K, 'hunt', 3) && sim.rng.chance(0.85) && M.huntBy(sim, b, K, { requester: sim.realms[p.payer], pact: p, answer: true })) return;
  endPact(sim, p, `${b.name} struck ${sim.settlements[a.place].name} and ${K.name} did not come.`, 'broken');
}
export const answered = (sim, b, t) => { if (t.shield && t.shield.year >= sim.year - 1) (sim.answers ||= []).push({ pact: t.shield.pact, place: t.id }); };

// ---- goading a beast on purpose ----------------------------------------------------------------------
function schemes(sim) {
  const { rng } = sim;
  for (const A of sim.aliveRealms()) {
    const c = sim.ruler(A);
    if (!c?.traits || c.council || A.race === 'undead' || has(c, 'just', 'merciful')) continue;
    const sly = has(c, 'cunning') ? 1 : has(c, 'shrewd') && has(c, 'ambitious') ? 0.25 : 0;
    if (!sly || !rng.chance(0.014 * sly * (0.6 + c.ambition))) continue;
    const known = livingBeasts(sim).filter((b) => knowsOf(sim, A, b) && !b.rampage && (b.reachers?.length ?? 1));
    if (!known.length) continue;
    const b = rng.pick(known);
    const mine = sim.placesOf(A);
    const dA = mine.length ? Math.min(...mine.map((s) => Math.hypot(s.x - b.x, s.y - b.y))) : 1e9;
    const rivals = sim.aliveRealms().filter((R) => R !== A && R.race !== 'undead' && (opinion(sim, A, R) < 10 || atWar(sim, A, R)) && !(A.alliance != null && A.alliance === R.alliance) && sim.placesOf(R).some((s) => Math.hypot(s.x - b.x, s.y - b.y) < reachKm(b)));
    const R = rivals.map((r) => ({ r, d: Math.min(...sim.placesOf(r).map((s) => Math.hypot(s.x - b.x, s.y - b.y))) })).filter((o) => o.d * 1.25 < dA).sort((p, q) => p.d - q.d)[0]?.r;
    if (!R) continue;
    const paid = spend(sim, A, 'plots', 50 + b.power / 40, { borrow: false });
    if (paid < 40) continue;
    A.schemes = (A.schemes || 0) + 1;
    const vr = sim.ruler(R);
    const witness = sim.settlementsNear(b.x, b.y, 70, (q) => q.race !== 'undead').length > 0;
    const caught = rng.chance(0.25);
    const odds = clamp(0.22 + (has(vr, 'shrewd', 'paranoid') ? 0.2 : 0) - (has(c, 'shrewd', 'cunning') ? 0.1 : 0) + A.schemes * 0.05 + (witness ? 0.04 : 0) + (caught ? 0.1 : 0), 0.05, 0.8);
    const exposed = rng.chance(odds);
    const roused = rng.chance(0.75);
    const plot = { by: A.id, target: R.id, beast: b.id, year: sim.year, exposed, roused, over: false, event: null };
    const id = sim.log({ cat: 'monster', sub: 'provocation', title: exposed ? `${A.name} is caught goading ${b.name}` : `A secret band disturbs ${b.name}`, importance: exposed ? 4 : 2,
      text: exposed ? `A band sent by ${fullName(c)} of ${A.name} robbed and wounded ${b.name} in its lair, hoping the beast would ravage the lands of ${R.name}. Survivors talked.${roused ? '' : ' The beast barely stirred.'}` : `A small band slipped into the lair of ${b.name}, robbed it and fled. Few came back. No one in ${R.name} knew that ${fullName(c)} of ${A.name} had sent them.${roused ? '' : ' The beast barely stirred.'}`,
      x: b.x, y: b.y, realms: [A.id, R.id], causes: [freshDeed(sim, b, 15)], fields: [['Beast', b.name], ['Sent by', `${A.name}${exposed ? '' : ` (unknown to ${R.name})`}`], ['Meant to hurt', R.name], ['Beast roused', roused ? 'Yes' : 'No']] });
    plot.event = id; sim.plots.push(plot); tally(sim, 'plots');
    b.history.push(id);
    if (exposed) exposeSchemer(sim, A, b, id);
    if (roused) startRampage(sim, b, { kind: 'plot', by: A.id, plot });
  }
  // a secret can come out years later
  for (const p of sim.plots) {
    if (p.exposed || p.over || sim.year - p.year > 15) { if (sim.year - p.year > 15) p.over = true; continue; }
    if (!rng.chance(0.04)) continue;
    p.exposed = true;
    const A = sim.realms[p.by], b = sim.beasts[p.beast];
    const id = sim.log({ cat: 'monster', sub: 'provocation', title: `The truth about ${b.name} comes out`, text: `Years after the rampage of ${b.name}, a prisoner spoke. ${A.name} had sent the band that goaded it.`, x: b.x, y: b.y, realms: [A.id, p.target], importance: 3, causes: [p.event], fields: [['Beast', b.name], ['Sent by', A.name]] });
    exposeSchemer(sim, A, b, id);
    if (p.victims) { const rr = { requester: null }; blame(sim, b, rr, A, p.victims.map((v) => ({ realm: sim.realms[v.realm], dead: v.dead, places: v.places })), id, 1.4); }
  }
}

function exposeSchemer(sim, A, b, event) {
  tally(sim, 'exposed');
  A.legitimacy = Math.max(0, A.legitimacy - 8);
  for (const O of sim.aliveRealms()) if (O !== A && (sim.adj.get(A.id)?.has(O.id) || A.trade?.has?.(O.id))) addOpinion(sim, O, A, -6);
}

// ---- death, return and balance -----------------------------------------------------------------------
// called by a successful hunt: everything a slaying changes besides the hoard
export function afterSlaying(sim, b, realm, champ, way, events) {
  const out = { text: '', fields: [] };
  const freed = (b.captives || []).map((i) => sim.chars[i]).filter((k) => k.alive);
  for (const k of freed) { k.kidnapped = null; }
  if (freed.length) { out.text += ` ${freed.map((k) => fullName(k)).join(' and ')} ${freed.length === 1 ? 'was' : 'were'} found alive in the lair and brought home.`; out.fields.push(['Rescued', freed.map((k) => fullName(k)).join(', ')]); for (const k of freed) { const r = sim.realms[k.kidnapped?.realm ?? k.realm]; } }
  b.captives = [];
  const lifted = sim.cursed.filter((i) => sim.chars[i].cursed?.by === b.id);
  for (const i of lifted) sim.chars[i].cursed = null;
  sim.cursed = sim.cursed.filter((i) => sim.chars[i].cursed);
  if (lifted.length) out.text += ` The curse on ${lifted.map((i) => fullName(sim.chars[i])).join(' and ')} was lifted.`;
  if (b.relics?.length) {
    const back = b.relics.map((i) => sim.artifacts[i]);
    for (const a of back) { a.lost = false; a.realm = realm.id; a.holder = champ.id; a.stolenBy = null; }
    out.text += ` ${back.map((a) => a.name).join(' and ')} ${back.length === 1 ? 'was' : 'were'} taken from the eyrie.`;
    out.fields.push(['Relics recovered', back.map((a) => a.name).join(', ')]);
    b.relics = [];
  }
  // some beasts come back
  const def = APEX[b.kind];
  let chance = def.returns || 0;
  let ashes = false;
  if (b.kind === 'phoenix') { ashes = sim.rng.chance(0.25 + (way?.mage ? 0.3 : 0) + (way?.name === 'Blessed blade' ? 0.25 : 0)); chance = ashes ? 0 : 1; }
  else if (way?.mage) chance = 0;
  if (chance && sim.rng.chance(chance)) {
    b.rebirth = sim.year + sim.rng.int(b.kind === 'phoenix' ? 20 : 25, b.kind === 'phoenix' ? 60 : 70);
    out.text += b.kind === 'phoenix' ? ' Its ashes were left where they lay, and ashes of a phoenix do not stay cold.' : ' The stumps of its necks were left unburned.';
    out.fields.push(['Fate', 'It will return']);
  } else if (b.kind === 'phoenix') { out.text += ' The ashes were sealed in a vessel of lead and laid under an altar. It will not rise again.'; out.fields.push(['Fate', 'Ashes secured']); }
  return out;
}

function revive(sim) {
  for (const b of sim.beasts) {
    if (b.alive || !b.rebirth || b.rebirth > sim.year) continue;
    b.alive = true; b.rebirth = null; b.slain = null; b.slainBy = null; b.slainEvent = null;
    b.power = Math.round(b.maxPower * 0.4); b.hoard = sim.rng.int(60, 260); b.hunger = 0.2; b.sleepUntil = 0; b.deaths = (b.deaths || 0) + 1; b.drive = 0;
    tally(sim, 'returns');
    const id = sim.log({ cat: 'monster', sub: 'return', title: `${b.name} returns`, text: `${b.name}, said to be slain, ${b.kind === 'phoenix' ? 'rose from its ashes in a column of fire' : 'grew its heads again in the mire'} at ${M.lairName(sim, b)}. The old hunters of the beast are long dead.`, x: b.x, y: b.y, importance: 4, causes: [b.history[b.history.length - 1]], fields: [['Beast', b.name], ['Times returned', String(b.deaths)], ['Lair', M.lairName(sim, b)]] });
    b.history.push(id); b.lastEvent = id;
  }
}

// a new beast stirs when too few live; some kinds breed when there is room
function balance(sim) {
  const { rng } = sim, ar = sim.apexRng;
  const alive = livingBeasts(sim);
  const coming = sim.beasts.filter((b) => !b.alive && b.rebirth).length;
  const total = alive.length + coming;
  const far = (c, d) => { const [x, y] = cellCenterKm(c); return !alive.some((o) => Math.hypot(o.x - x, o.y - y) < d); };
  if (total < MAX_BEASTS) for (const [kind, def] of Object.entries(APEX)) {
    if (!def.breeds || alive.filter((b) => b.kind === kind).length < 2 || !rng.chance(0.004)) continue;
    const parent = rng.pick(alive.filter((b) => b.kind === kind));
    const cells = M.habitatCells(sim, def.hab);
    for (let t = 0; t < 60 && cells.length; t++) {
      const c = ar.pick(cells);
      if (!far(c, 200)) continue;
      const b = M.addBeast(sim, kind, c, 450, 1, ar);
      b.basePower = ar.int(def.power[0], def.power[1]);
      const id = sim.log({ cat: 'monster', sub: 'hatch', title: `A young ${def.label.toLowerCase()} claims a lair: ${b.name}`, text: `The brood of ${parent.name} has grown. A young ${def.label.toLowerCase()} has taken a lair in ${M.lairName(sim, b)}.`, x: b.x, y: b.y, importance: 3, causes: [], fields: [['Beast', b.name], ['Lair', M.lairName(sim, b)]] });
      b.history.push(id); tally(sim, 'born');
      break;
    }
  }
  if (!rng.chance(total <= MIN_BEASTS ? 0.07 * (MIN_BEASTS + 1 - total) : total < MAX_BEASTS - 1 ? 0.004 : 0)) return;
  const kinds = Object.keys(APEX).filter((k) => M.habitatCells(sim, APEX[k].hab).length);
  const kind = ar.weighted(kinds, (k) => (APEX[k].draw || 1) * (alive.some((b) => b.kind === k) ? 0.15 : 1));
  const def = APEX[kind];
  const cells = M.habitatCells(sim, def.hab);
  for (let t = 0; t < 80; t++) {
    const c = ar.pick(cells);
    if (!far(c, 300)) continue;
    const b = M.addBeast(sim, kind, c, 700, ar.int(1, 30), ar);
    b.basePower = ar.int(def.power[0], def.power[1]);
    const id = sim.log({ cat: 'monster', sub: 'hatch', title: `${b.label} awakens: ${b.name}`, text: `In ${M.lairName(sim, b)}, something old that the world had forgotten stirred and took the name ${b.name}.`, x: b.x, y: b.y, importance: 3, fields: [['Beast', b.name], ['Kind', b.label], ['Lair', M.lairName(sim, b)]] });
    b.history.push(id); tally(sim, 'born');
    return;
  }
}

// ---- hostages, curses, wardens --------------------------------------------------------------------------
function household(sim) {
  const { rng } = sim;
  for (const b of livingBeasts(sim)) {
    for (const id of (b.captives || []).slice()) {
      const ch = sim.chars[id];
      if (!ch.alive || !ch.kidnapped) { b.captives = b.captives.filter((i) => i !== id); continue; }
      const realm = sim.realms[ch.kidnapped.realm];
      if (sim.year - ch.kidnapped.year >= 8 && rng.chance(0.12)) {
        kill(sim, ch, `the jaws of ${b.name}`);
        b.captives = b.captives.filter((i) => i !== id);
        const e = sim.log({ cat: 'monster', sub: 'abduction', title: `${fullName(ch)} dies in the lair of ${b.name}`, text: `No hero came. ${fullName(ch)}, child of ${realm.name}, was devoured after ${sim.year - ch.kidnapped.year} years in the lair.`, x: b.x, y: b.y, realms: [realm.id], importance: 3, fields: [['Died', fullName(ch)], ['Held for', `${sim.year - ch.kidnapped.year} years`]] });
        b.history.push(e);
        continue;
      }
      if (realm.alive && knowsOf(sim, realm, b) && !sim.recall(realm, 'hunt', 6) && rng.chance(0.12)) M.huntBy(sim, b, realm, { rescue: ch });
    }
  }
  for (const id of sim.cursed.slice()) {
    const ch = sim.chars[id], b = sim.beasts[ch.cursed?.by ?? 0];
    if (!ch.alive || !ch.cursed || !b?.alive) { if (ch.cursed && !b?.alive) ch.cursed = null; sim.cursed = sim.cursed.filter((i) => i !== id); continue; }
    const realm = sim.realms[ch.realm];
    const reigning = realm?.alive && ch.id === realm.ruler;
    if (reigning) { realm.legitimacy = Math.max(0, realm.legitimacy - 1.5); if (ch.traits) ch.stress = Math.min(100, (ch.stress || 0) + 3); } // a reigning ruler is worn down, not struck dead mid-year
    if (!reigning && rng.chance(0.06)) {
      kill(sim, ch, `the curse of ${b.name}`);
      sim.cursed = sim.cursed.filter((i) => i !== id);
      b.history.push(sim.log({ cat: 'monster', sub: 'curse', title: `${fullName(ch)} wastes away`, text: `The curse of ${b.name} took ${fullName(ch)} after ${sim.year - ch.cursed.year} years.`, x: b.x, y: b.y, realms: realm ? [realm.id] : [], importance: 3, fields: [['Died', fullName(ch)], ['Cursed by', b.name]] }));
    }
  }
}

// a warden of the old forest wakes when intruders settle it or fire scars it
function wardens(sim) {
  const { rng } = sim;
  for (const b of livingBeasts(sim)) {
    if (!APEX[b.kind].sleeper || b.rampage) continue;
    b.watch ??= { year: sim.year, burn: 0 };
    let burn = 0, n = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const i = b.cell + dy * GW + dx; if (i >= 0 && i < N) { burn += sim.scorch[i]; n++; } }
    burn /= Math.max(1, n);
    const newcomers = sim.settlementsNear(b.x, b.y, 75, (s) => s.founded > b.watch.year && s.race !== 'undead');
    const fired = burn > b.watch.burn + 0.04;
    b.watch.year = sim.year; b.watch.burn = burn;
    if (!newcomers.length && !fired) continue;
    if (!rng.chance(0.6)) continue;
    const by = newcomers.length ? newcomers[0].realm : null;
    startRampage(sim, b, { kind: 'intruders', by, text: `${newcomers.length ? `${newcomers[0].name} was raised` : 'Fire was set'} under the old trees, and the warden of the forest woke. ${b.name} turns on everything around its lair, nearest first.` });
    fulfil(sim, b, 'drive', 2);
  }
}

// ---- the yearly pass -----------------------------------------------------------------------------------
export function year(sim) {
  if (!sim.pacts) init(sim);
  for (const r of sim.aliveRealms()) r.apexStrength = r.apexStrength == null ? r.soldiers || 0 : r.apexStrength * 0.9 + (r.soldiers || 0) * 0.1;
  if (!sim._records) { sim._records = true; oldRecords(sim); }
  knowledge(sim);
  thralls(sim);
  household(sim);
  wardens(sim);
  pacts(sim);
  schemes(sim);
  revive(sim);
  balance(sim);
  for (const b of sim.beasts) if (b.rampage && !b.alive) b.rampage = null;
}

// strait horrors and the sea routes that pass them
export function horrorLoss(sim, route) {
  if (route.mode !== 'sea' || !route.path?.length) return 0;
  let worst = 0;
  for (const b of sim.beasts) {
    if (!b.alive || b.kind !== 'horror') continue;
    const r = b.radius * CELL;
    for (const p of route.path) if (Math.hypot((p.x ?? p[0]) - b.x, (p.y ?? p[1]) - b.y) < r) { worst = Math.max(worst, clamp(0.04 + b.power / 30000, 0.04, 0.14)); break; }
  }
  return worst;
}

export { NATURES, DEEDS };
