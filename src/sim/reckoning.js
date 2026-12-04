// After a corrupted victor takes the throne: how generals, host, beasts and dominions meet the newcomer, how the news
// travels and what each court does about it, the short window in which the new sovereign is weak, the generation of
// distrust that follows, and the rare way back. All numbers are tuning choices. Draws from `sim.demonRng`.
import { clamp } from '../core/rng.js';
import { fullName, kill, newCharacter, splinter } from './realms.js';
import { soldiersOf, bleed } from './war.js';
import { temperOf } from './rulers.js';
import { spend } from './finance.js';
import { setTrait } from './rulers.js';
import * as company from './company.js';

export const WEAK_YEARS = 4;    // the window before the new sovereign has the throne in hand
export const DISTRUST = 30;     // years that heroes are looked at twice
const WEAK = 0.8;               // share of its might while the window is open
export const ANSWERS = { strike: 'Strikes at once', tribute: 'Sends tribute', deny: 'Refuses to believe it', submit: 'Submits', shun: 'Shuts its gates and waits' };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const names = (l) => (l.length ? l.join(', ') : 'Nobody');

function note(sim, N, h, api, sub, title, text, fields = [], realms = [], importance = 3) {
  const id = sim.log({ cat: 'demon', sub, title, text, fields, realms, x: N.x, y: N.y, importance, causes: [N.birthEvent] });
  N.events.push(id); h.events.push(id); api.tally(sim, sub);
  return id;
}

// did this realm walk with the hero: home, a backer, or a place the hero stopped in
const knewHero = (sim, r, h) => r.id === h.realm || h.allies.includes(r.id) || sim.placesOf(r).some((s) => h.visits[s.id]);

// the generals answer by how deep their corruption runs and what they had of the hero
function generals(sim, D, N, h, api) {
  const rng = sim.demonRng, told = { serve: [], challenge: [], rebel: [], wake: [], flee: [] };
  for (const id of [...N.dominions]) {
    const realm = sim.realms[id], dom = realm.dominion;
    const g = dom && sim.chars[dom.general];
    if (!realm.alive || !g?.alive) continue;
    const { depth } = api.depthOf(sim, g, dom), knew = knewHero(sim, realm, h);
    const w = {
      serve: depth === 'deep' ? 6 : depth === 'medium' ? 3 : 1.5,
      challenge: (depth === 'shallow' ? 0.2 : 1.2) * g.ambition * 2,
      rebel: (depth === 'deep' ? 0.3 : 1) * (knew ? 1.5 : 0.8),
      wake: depth === 'shallow' ? (knew ? 3 : 0.8) : depth === 'medium' ? (knew ? 1 : 0.3) : 0.05,
      flee: 0.6 + (1 - g.martial),
    };
    const key = rng.weighted(Object.keys(w), (k) => w[k]);
    told[key].push(`${fullName(g)} (${realm.name})`);
    api.tally(sim, `general:${key}`);
    if (key === 'challenge') { N.power *= 0.96; kill(sim, g, `broken for challenging ${N.name} ${N.by}`); }
    if (key === 'rebel') api.liberate(sim, D, N, realm, 'its general led it out against the newcomer', 'revolt');
    if (key === 'wake') api.liberate(sim, D, N, realm, 'its general looked at the new face on the throne and woke', 'general');
    if (key === 'flee') { api.liberate(sim, D, N, realm, 'its general fled by night', 'general'); g.demon = null; g.role = 'exile'; setTrait(g, 'corrupted', false); }
  }
  if (Object.values(told).some((l) => l.length)) note(sim, N, h, api, 'handover', `The generals measure ${N.name} ${N.by}`, `Serve: ${names(told.serve)}. Challenged and were broken: ${names(told.challenge)}. Rebelled: ${names(told.rebel)}. Woke: ${names(told.wake)}. Fled: ${names(told.flee)}.`,
    [['Serve', names(told.serve)], ['Challenged', names(told.challenge)], ['Rebelled', names(told.rebel)], ['Woke', names(told.wake)], ['Fled', names(told.flee)]], [], 4);
}

// most of the host follows; the great beasts near the seat try the new master
function hostAndBeasts(sim, N, h, api) {
  const rng = sim.demonRng;
  const stays = rng.range(0.7, 0.9);
  for (const k of Object.keys(N.reserve)) N.reserve[k] *= stays;
  N.host *= stays; N.lastHost = N.host;
  const defiant = sim.beasts.filter((b) => b.alive && dist(b, N) < 900 && rng.chance(0.35));
  for (const b of defiant) N.power *= 0.97;
  note(sim, N, h, api, 'beasts-test', `The host weighs its new master`, `About ${Math.round(stays * 100)} in a hundred of the host stayed. ${defiant.length ? `${defiant.map((b) => b.name).join(', ')} tried the newcomer and had to be beaten down.` : 'No great beast cared to try the newcomer.'}`,
    [['Of the host that stayed', `${Math.round(stays * 100)}%`], ['Beasts that defied it', names(defiant.map((b) => b.name))]]);
}

// the realms still held: stay, revolt, splinter, or appeal to the hero they once knew
function dominionsAnswer(sim, D, N, h, api) {
  const rng = sim.demonRng;
  for (const id of [...N.dominions]) {
    const realm = sim.realms[id];
    if (!realm.alive || !realm.dominion) continue;
    const knew = knewHero(sim, realm, h), places = sim.placesOf(realm);
    const w = { stay: 6, revolt: realm.stability < 35 ? 2 : 0.8, splinter: places.length >= 3 ? 0.8 : 0, appeal: knew ? 3 : 0 };
    const key = rng.weighted(Object.keys(w).filter((k) => w[k] > 0), (k) => w[k]);
    api.tally(sim, `dominion:${key}`);
    if (key === 'revolt') api.liberate(sim, D, N, realm, 'its people would not be handed on like a purse', 'revolt');
    if (key === 'splinter') {
      const lead = newCharacter(sim, realm.race, { realm: realm.id, role: 'noble' });
      const why = 'the change of masters';
      const id0 = note(sim, N, h, api, 'dominion-split', `${realm.name} breaks apart`, `In the confusion part of ${realm.name} slipped out from under the dark.`, [], [realm.id]);
      splinter(sim, realm, [lead], id0, why, { war: false });
    }
    if (key === 'appeal') {
      const heard = rng.chance(0.25 + sim.chars[h.ch].charisma * 0.2);
      if (heard) { realm.stability = Math.min(100, realm.stability + 15); for (const s of sim.placesOf(realm)) s.unrest = Math.max(0, s.unrest - 20); }
      else for (const s of sim.placesOf(realm)) { const dead = Math.round(s.pop * 0.05); s.pop -= dead; N.killed += dead; }
      note(sim, N, h, api, heard ? 'appeal-heard' : 'appeal-refused', `${realm.name} appeals to the hero it knew`, heard ? `Envoys of ${realm.name} spoke to ${N.name} of the road they remembered. Something listened, and the hand on the realm grew lighter.` : `Envoys of ${realm.name} spoke to ${N.name} of the road they remembered. Nothing of the hero answered, and the realm paid for asking.`, [], [realm.id]);
    }
  }
}

// at the moment of the handover
export function begin(sim, D, N, h, api) {
  N.base = N.power; N.weakUntil = sim.year + WEAK_YEARS;
  hostAndBeasts(sim, N, h, api);
  generals(sim, D, N, h, api);
  dominionsAnswer(sim, D, N, h, api);
  const lost = 1 - N.power / N.base;
  N.power *= WEAK; N.held = 1 - lost;
  D.distrust = sim.year + DISTRUST;
  const cap = sim.capital(sim.realms[h.realm]);
  D.reckoning = { sovereign: N.id, hero: h.id, year: sim.year, rumour: false, proof: false, heard: {}, answers: {} };
  note(sim, N, h, api, 'celebration', 'The bells ring for a victory', `Word runs ahead of the truth: the ${N.title.toLowerCase()} is dead and ${h.fate ? 'a hero killed it' : 'the war is over'}. Every town that hears it lights fires. Nobody yet asks where ${fullName(sim.chars[h.ch])} has gone.`, [['Window of weakness', `Until year ${N.weakUntil}`]], [h.realm], 4);
  for (const r of sim.aliveRealms()) {
    if (r.dominion || r.race === 'undead') continue;
    const c = sim.capital(r) || cap;
    if (c) D.reckoning.heard[r.id] = sim.year + 1 + Math.floor(dist(c, N) / 600);
  }
}

// what a court does once it has proof, by its ruler's temper and what it had of the hero
function court(sim, N, h, r) {
  const rng = sim.demonRng, c = sim.ruler(r) || {}, knew = knewHero(sim, r, h), t = temperOf(sim, r);
  const w = knew
    ? { deny: 3 + (c.charisma || 0.5), submit: 0.6 + (1 - (c.martial || 0.5)) + (c.greed || 0.5), strike: 0.8 * (t.war || 1) + (c.martial || 0.5) }
    : { strike: (t.war || 1) * (c.martial || 0.5) * 1.6, tribute: 0.6 + (c.greed || 0.5) * 0.5 + (1 - (c.martial || 0.5)) * 1.4, shun: 2.2 };
  return rng.weighted(Object.keys(w), (k) => Math.max(0.05, w[k]));
}

function answer(sim, N, h, api, r, key) {
  if (key === 'strike') {
    const sent = soldiersOf(sim, r) * 0.12;
    bleed(sim, r, Math.round(sent * 0.5));
    N.power = Math.max(3000, N.power - Math.min(500, sent * 0.15)); r.prestige += 4; r.demonKnown = sim.year;
  }
  if (key === 'tribute') { const paid = spend(sim, r, 'tribute', Math.max(0, r.treasury * 0.2)); N.fame += 0.5; r.tithed = (r.tithed || 0) + paid; }
  if (key === 'submit') { const c = sim.ruler(r); if (c) c.exposure = (c.exposure || 0) + 8; r.demonKnown = sim.year; }
  if (key === 'deny') r.legitimacy = Math.max(5, r.legitimacy - 3);
  if (key === 'shun') r.stability = Math.min(100, r.stability + 1);
}

function proofArrives(sim, D, R, N, h, api) {
  const c = sim.chars[h.ch], home = sim.settlements[h.home], god = sim.gods[h.god];
  R.proof = true;
  note(sim, N, h, api, 'proof', `The truth about ${fullName(c)}`, `Survivors who saw the face on the throne have been believed at last: ${N.name} ${N.by} is the hero everyone lit fires for. The priests of ${god.name} put out their lamps and call for another to be marked.`, [['Once', fullName(c)], ['Now', `${N.name} ${N.by}`]], [h.realm], 5);
  D.heroAfter = Math.min(D.heroAfter, sim.year + 1); N.fame += 6;
  if (home.state !== 'gone') { home.unrest = Math.min(100, home.unrest + 25); note(sim, N, h, api, 'shunned', `${home.name} is shunned`, `Traders go round ${home.name}, where ${fullName(c)} was born. Its people deny the connection, or are made to answer for it.`, [], [home.realm]); }
  const realm = sim.realms[h.realm];
  if (realm.alive && !realm.dominion && !(realm.stigma?.value > 0.5)) {
    const id = note(sim, N, h, api, 'stain', `A stain on ${realm.name}`, `${realm.name} raised the one who now sits on the dark throne, and its neighbours say so.`, [], [realm.id]);
    realm.stigma = { year: sim.year, heavy: false, value: 0.5, by: N.id, event: id };
  }
  const p = h.promise, o = p && sim.chars[p.ch], pr = p && sim.realms[p.realm];
  if (p && o.alive && pr.alive) {
    pr.legitimacy = Math.max(5, pr.legitimacy - 12);
    const id = note(sim, N, h, api, 'scandal', `Scandal in ${pr.name}`, `The court of ${pr.name} had promised the hand of ${fullName(o)} to ${fullName(c)}. It now denies the letters, and nobody believes the denial.`, [], [pr.id]);
    (o.record ||= []).push(id); h.promise = null;
  }
  h.epic += ` Later tellers rewrote the early deeds, and found the shadow in every one of them.`;
}

function newsYear(sim, D, R, N, h, api) {
  if (!R.rumour && sim.year > R.year) {
    R.rumour = true;
    note(sim, N, h, api, 'rumour', 'Rumours from the throne', `Travellers say the banners over the dark seat were never taken down, and that the voice giving orders there is one they have heard in taverns. Most courts call it slander.`);
  }
  const due = Object.keys(R.heard).map(Number).filter((id) => R.heard[id] <= sim.year && !(id in R.answers) && sim.year > R.year + 1);
  if (!due.length) return;
  if (!R.proof) proofArrives(sim, D, R, N, h, api);
  const told = {};
  for (const id of due) {
    const r = sim.realms[id];
    if (!r.alive || r.dominion) { R.answers[id] = 'shun'; continue; }
    const key = court(sim, N, h, r);
    R.answers[id] = key; answer(sim, N, h, api, r, key); api.tally(sim, `court:${key}`);
    (told[key] ||= []).push(r);
  }
  const keys = Object.keys(told);
  if (keys.length) note(sim, N, h, api, 'courts', 'The courts answer the news', keys.map((k) => `${ANSWERS[k]}: ${told[k].map((r) => r.name).join(', ')}.`).join(' '), keys.map((k) => [ANSWERS[k], told[k].map((r) => r.name).join(', ')]), keys.flatMap((k) => told[k].map((r) => r.id)).slice(0, 12), 4);
}

// courts that refused to believe have to face it in the end
function deniers(sim, R, N, h, api) {
  const rng = sim.demonRng;
  for (const [id, key] of Object.entries(R.answers)) {
    const r = sim.realms[id];
    if (key !== 'deny' || !r.alive || r.dominion || !rng.chance(0.15)) continue;
    const next = rng.chance(0.65) ? 'strike' : 'submit';
    R.answers[id] = next; answer(sim, N, h, api, r, next); api.tally(sim, `court:${next}`);
    note(sim, N, h, api, 'denial-ends', `${r.name} can deny it no longer`, `${r.name} had held that the hero would never do such a thing. It has now seen enough, and ${next === 'strike' ? 'marches' : 'bends the knee'}.`, [], [r.id]);
  }
}

// the rare way back: someone who swore to redeem the hero reaches them
function wayBack(sim, D, R, N, h, api) {
  const rng = sim.demonRng;
  const who = (D.redeemers || []).filter((x) => x.of === h.id && sim.chars[x.ch].alive);
  const m = who.find((x) => rng.chance(0.004 + (x.lover ? 0.006 : 0) + x.bond * 0.00004));
  if (!m || sim.year < R.year + 3) return false;
  api.redeemed(sim, D, N, h, sim.chars[m.ch]);
  return true;
}

export function year(sim, D, api) {
  const R = D.reckoning, N = D.sovereign;
  if (!R || !N || N.id !== R.sovereign) return;
  const h = D.heroes[R.hero];
  if (N.weakUntil && sim.year >= N.weakUntil) {
    N.power = Math.min(45000, N.power / WEAK); N.weakUntil = null;
    note(sim, N, h, api, 'settled', `${N.name} ${N.by} has the throne in hand`, 'The time in which the new sovereign could have been struck down cheaply is over.');
  }
  newsYear(sim, D, R, N, h, api);
  deniers(sim, R, N, h, api);
  wayBack(sim, D, R, N, h, api);
}
