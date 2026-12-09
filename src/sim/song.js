// Stage 43: songs. A life, a battle, a disaster, a saint, a scar or a great work is sung by those it touched. A song is a
// small item: its form, who made it, who it is about, a refrain and at most two verse lines built from real facts. It
// travels to neighbouring cultures, fades unless it is sung, is retold a little differently each generation (numbers grow,
// enemies darken, two heroes become one) and can be forgotten and found again. What a song does is small and capped:
// fame in the culture that knows it, a lift to marching, a little standing for a sung ruler, awe or scorn for a scar, a
// saying or a day kept by the culture, and a slight deepening of the lean it already has. Choices draw on their own stream (`song:<seed>`).
// Hooks outside only queue a job; songs are made at the end of the year, so nothing here runs inside another record.
import { RNG, hash2, hashStr, clamp } from '../core/rng.js';
import { Namer } from '../core/names.js';
import { RACES } from './defs.js';
import { AXIS_KEYS, cultureOf, townCulture, distance } from './culture.js';
import { AIMS } from './aim-data.js';
import { woundWords } from './body-data.js';
import { FORMS, KINDS, CODA, REFRAINS, VERSES, DARKEN, MERGE, fillIn, usable } from './song-data.js';

export const LIMIT = 420;     // songs in one world
export const ACTIVE = 20;     // songs one culture keeps in mind
const PUSH = 0.004, PUSH_CAP = 0.03; // how far its songs deepen a culture's lean on one way, in all
const START = { life: 0.65, reign: 0.6, deed: 0.45, battle: 0.5, disaster: 0.6, saint: 0.6, work: 0.55, scar: 0.45, satire: 0.4, dread: 0.55, founder: 0.65 };
const DECAY = { life: 0.009, reign: 0.009, saint: 0.008, founder: 0.008, disaster: 0.01, work: 0.01, dread: 0.01, deed: 0.014, battle: 0.014, scar: 0.014, satire: 0.014 };
const PACE = { short: 1.35, normal: 1, long: 0.6, immortal: 0.4, undead: 0.05 };
const AX = Object.fromEntries(AXIS_KEYS.map((k, i) => [k, i]));
export const COMPOSERS = { bard: 'Bard', skald: 'Skald', soldier: 'Soldier-singer', pilgrim: 'Pilgrim', chronicler: 'Chronicler' };
const WHAT = { flood: 'the flood', tsunami: 'the great wave', fire: 'the fire', wildfire: 'the fire', famine: 'the famine', plague: 'the plague', earthquake: 'the earthquake', eruption: 'the eruption', hurricane: 'the great storm', drought: 'the drought', winter: 'the long winter', heatwave: 'the heat' };
const WORDS = ['no one', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const WIN = new Set(['victory', 'shared', 'succession', 'backstab']), FALL = new Set(['victory-death', 'defeat', 'broken', 'assassinated', 'beast', 'fallen', 'captured']);

const seedOf = (sim) => (sim._songSeed ||= hashStr(`songroll:${sim.world.seed}`));
const roll = (sim, id, salt) => (hash2(seedOf(sim), id, salt) % 1000) / 1000;
const fname = (c) => `${c.name} ${c.house}`;
const commas = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const mates = (n) => `${n <= 10 ? WORDS[n] : commas(n)} companions`;

export function initSongs(sim) {
  const rng = new RNG(`song:${sim.world.seed}`);
  sim.song = { rng, namer: new Namer(rng), list: [], people: [], about: new Map(), queue: [], reign: new Map(), gap: new Map(),
    tally: { made: 0, byKind: {}, taken: 0, banned: 0, forgotten: 0, recovered: 0, retold: 0, sayings: 0, days: 0, shaped: 0, carried: 0 } };
}

// ---- hooks: each only queues a job -----------------------------------------------------------------------------
const gapOk = (sim, key, cid, years) => { const k = `${key}:${cid}`, last = sim.song.gap.get(k); if (last != null && sim.year - last < years) return false; sim.song.gap.set(k, sim.year); return true; };
const room = (sim) => sim.song && sim.culture && sim.song.list.length + sim.song.queue.length < LIMIT;

// called for every record as it is logged
export function note(sim, ev, voice) {
  if (!room(sim) || ev.sub === 'echo' || ev.sub === 'song') return;
  const S = sim.song, town = ev.settlements.length ? sim.settlements[ev.settlements[0]] : null;
  if (ev.cat === 'battle' && ev.importance >= 3 && voice?.winner != null && town && roll(sim, ev.id, 11) < 0.4) {
    const cu = cultureOf(sim, voice.winner);
    if (cu && gapOk(sim, 'battle', cu.id, 8)) S.queue.push({ kind: 'battle', culture: cu.id, realm: voice.winner, foe: voice.loser, place: town.name, general: voice.general, host: voice.host, event: ev.id, from: voice.loser != null ? voice.loser : null });
  } else if (ev.cat === 'disaster' && ev.importance >= 4 && town && roll(sim, ev.id, 12) < 0.5) {
    const cu = townCulture(sim, town.id);
    if (cu && gapOk(sim, 'disaster', cu.id, 12)) S.queue.push({ kind: 'disaster', culture: cu.id, place: town.name, what: WHAT[ev.sub] || 'the calamity', town: town.id, event: ev.id });
  } else if (ev.cat === 'religion' && ev.sub === 'saint' && roll(sim, ev.id, 13) < 0.6) {
    const name = ev.fields.find((f) => f[0] === 'Saint')?.[1];
    const cu = town ? townCulture(sim, town.id) : ev.realms.length ? cultureOf(sim, ev.realms[0]) : null;
    if (name && typeof name === 'string' && cu) S.queue.push({ kind: 'saint', culture: cu.id, name, place: town?.name ?? sim.realms[ev.realms[0]].name, town: town?.id ?? null, event: ev.id });
  } else if (ev.cat === 'demon' && (ev.sub === 'corruption' || ev.sub === 'conquest') && ev.importance >= 3 && ev.realms.length && sim.demon?.sovereign && roll(sim, ev.id, 14) < 0.5) {
    const cu = cultureOf(sim, ev.realms[0]), sov = sim.demon.sovereign;
    if (cu && gapOk(sim, 'dread', cu.id, 15)) S.queue.push({ kind: 'dread', culture: cu.id, sov: sov.name, sovId: sov.id, place: town?.name ?? sim.realms[ev.realms[0]].name, event: ev.id });
  }
}

// a hero's feat: a song of the deed while the hero still walks
export function deed(sim, h, feat) {
  if (!room(sim) || h.renown < 10 || (h.deeds ?? 0) >= 2 || (h.deedSong != null && sim.year - h.deedSong < 12) || roll(sim, sim.year * 131 + h.id, 21) >= 0.3) return;
  const at = feat.settlement != null ? sim.settlements[feat.settlement] : null, cu = cultureOf(sim, h.realm);
  if (!at || !cu) return;
  h.deedSong = sim.year; h.deeds = (h.deeds ?? 0) + 1;
  sim.song.queue.push({ kind: 'deed', culture: cu.id, hero: h.id, place: at.name, event: feat.event ?? null });
}

// a mage brings off a work
export function work(sim, c, a) {
  const cu = cultureOf(sim, c.realm);
  if (!room(sim) || !cu || roll(sim, c.id * 7 + sim.year, 22) >= 0.7) return;
  sim.song.queue.push({ kind: 'work', culture: cu.id, char: c.id, did: AIMS[a.key].done, event: null });
}

// a grave scar on someone people notice: praised if the culture honours it, mocked if it does not (`net` is awe less scorn)
export function scar(sim, c, w, net) {
  const cu = cultureOf(sim, c.realm);
  if (!room(sim) || !cu || w.change || w.sev < 3 || Math.abs(net) < 0.2 || (c.songScar != null && sim.year - c.songScar < 15) || roll(sim, c.id * 13 + sim.year, 23) >= 0.45) return;
  c.songScar = sim.year;
  const words = woundWords(w), mark = words.startsWith('lost ') ? words : `bore ${words}`;
  sim.song.queue.push({ kind: net > 0 ? 'scar' : 'satire', culture: cu.id, char: c.id, mark, at: w.where ? ` at ${w.where}` : '', event: w.event ?? null });
}

// a hero comes among a people: the songs of that hero's road are heard there
export function arrive(sim, h, culture) {
  const S = sim.song;
  if (!S || !culture) return;
  for (const id of S.about.get(`c:${h.ch}`) || []) {
    const s = S.list[id], k = s.known[culture.id];
    if (k || s.lost != null || (s.banned || []).includes(culture.id)) continue;
    const best = Object.entries(s.known).sort((a, b) => b[1].strength - a[1].strength)[0];
    const from = best ? sim.culture.list[best[0]] : null;
    if (!from) continue;
    const d = distance(from, culture), p = 0.7 * (1 - d / 0.45);
    if (p > 0 && S.rng.chance(p)) { learn(sim, culture, s, Math.min(0.4, best[1].strength * 0.6), { via: 'road', from: from.id }); S.tally.carried++; }
  }
}

// ---- making a song ---------------------------------------------------------------------------------------------
function composer(sim, culture, role) {
  const S = sim.song, { rng, namer } = S;
  const alive = S.people.filter((p) => p.culture === culture.id && p.role === role && sim.year < p.until);
  if (alive.length && rng.chance(0.55)) return rng.pick(alive);
  const race = RACES[culture.people] ? culture.people : 'human', def = RACES[race], female = rng.chance(0.45);
  const age = rng.int(def.adult + 2, def.adult + Math.max(6, Math.round(def.life[0] * 0.3)));
  const p = { id: S.people.length, name: namer.personal(race, female), house: namer.house(race), female, race, role, culture: culture.id, born: sim.year - age, since: sim.year, until: sim.year + rng.int(14, 14 + Math.max(8, Math.round(def.life[0] * 0.35))), songs: [] };
  S.people.push(p);
  return p;
}
const topAxis = (c) => AXIS_KEYS.reduce((best, k, i) => (Math.abs(c.axes[i] - 0.5) > Math.abs(c.axes[best] - 0.5) ? i : best), 0);

function choose(rng, pool, facts) { const ok = pool.filter((t) => usable(t, facts)); return ok.length ? rng.pick(ok) : null; }

function compose(sim, j) {
  const S = sim.song, rng = S.rng, culture = sim.culture.list[j.culture];
  if (!culture || culture.lost != null || S.list.length >= LIMIT) return null;
  let kind = j.kind, cls = null, facts = {}, subjects = [], role = 'bard', realm = culture.realm, cause = j.event ?? null, home = null;
  const C = (id) => sim.chars[id];
  if (kind === 'life') {
    const h = sim.demon.heroes[j.hero], c = C(h.ch), D = sim.demon, sov = (D.reigns || []).find((r) => r.id === h.sovereign) || D.sovereign || { name: 'the dark throne' }, god = sim.gods[h.god], town = sim.settlements[h.home];
    cls = WIN.has(h.end) ? 'win' : FALL.has(h.end) ? 'fall' : 'quiet';
    const mate = (h.company || []).length;
    const w = (c.body?.wounds || []).filter((q) => !q.change && q.sev === 3).pop();
    facts = { name: fname(c), short: c.name, home: town.name, god: god.name, sov: sov.name, year: h.endYear, place: h.road[h.road.length - 1]?.name || town.name, hostN: null, matesN: mate >= 2 ? mate : null };
    if (w) { const words = woundWords(w); facts.mark = words.startsWith('lost ') ? words : `bore ${words}`; facts.at = w.where ? ` at ${w.where}` : ''; }
    subjects = [{ key: `c:${c.id}`, kind: 'hero', id: h.id, name: fname(c) }];
    realm = h.realm; cause = h.epicEvent ?? cause; home = cultureOf(sim, h.realm);
  } else if (kind === 'reign') {
    const c = C(j.char), r = sim.realms[j.realm];
    facts = { name: fname(c), short: c.name, realm: r.name, place: sim.settlements[r.capital]?.name || r.name, years: j.years, year: sim.year };
    subjects = [{ key: `c:${c.id}`, kind: 'ruler', id: c.id, name: fname(c) }, { key: `r:${r.id}`, kind: 'realm', id: r.id, name: r.name }];
    realm = r.id; role = 'chronicler';
  } else if (kind === 'founder') {
    const c = C(j.char), r = sim.realms[j.realm];
    facts = { name: fname(c), short: c.name, realm: r.name, place: sim.settlements[r.capital]?.name || r.name, year: sim.year };
    subjects = [{ key: `c:${c.id}`, kind: 'ruler', id: c.id, name: fname(c) }, { key: `r:${r.id}`, kind: 'realm', id: r.id, name: r.name }];
    realm = r.id; role = 'chronicler';
  } else if (kind === 'deed') {
    const h = sim.demon.heroes[j.hero], c = C(h.ch);
    facts = { name: fname(c), short: c.name, place: j.place, god: sim.gods[h.god].name, year: sim.year };
    subjects = [{ key: `c:${c.id}`, kind: 'hero', id: h.id, name: fname(c) }];
    realm = h.realm; home = cultureOf(sim, h.realm);
  } else if (kind === 'battle') {
    const w = sim.realms[j.realm], g = j.general != null ? C(j.general) : null;
    facts = { realm: w.name, foe: j.foe != null ? sim.realms[j.foe].name : 'the enemy', place: j.place, year: sim.year, hostN: j.host ?? null };
    if (g) facts.general = fname(g);
    subjects = [{ key: `r:${w.id}`, kind: 'realm', id: w.id, name: w.name }, ...(g ? [{ key: `c:${g.id}`, kind: 'general', id: g.id, name: fname(g) }] : [])];
    realm = w.id; role = 'soldier';
  } else if (kind === 'disaster') {
    facts = { place: j.place, what: j.what, year: sim.year };
    subjects = [{ key: `s:${j.town}`, kind: 'place', id: j.town, name: j.place }];
  } else if (kind === 'saint') {
    facts = { name: j.name, short: j.name, place: j.place };
    subjects = [{ key: `saint:${j.name}`, kind: 'saint', id: null, name: j.name }];
    role = 'pilgrim';
  } else if (kind === 'work') {
    const c = C(j.char);
    facts = { name: fname(c), short: c.name, did: j.did, year: sim.year };
    subjects = [{ key: `c:${c.id}`, kind: 'mage', id: c.id, name: fname(c) }];
  } else if (kind === 'scar' || kind === 'satire') {
    const c = C(j.char);
    facts = { name: fname(c), short: c.name, mark: j.mark, at: j.at };
    subjects = [{ key: `c:${c.id}`, kind: sim.realms[c.realm]?.ruler === c.id ? 'ruler' : c.mage ? 'mage' : c.hero != null ? 'hero' : 'general', id: c.id, name: fname(c) }];
    if (c.hero != null) subjects[0].id = c.hero;
  } else if (kind === 'dread') {
    facts = { sov: j.sov, short: j.sov, place: j.place };
    subjects = [{ key: `S:${j.sovId}`, kind: 'sovereign', id: j.sovId, name: j.sov }];
  }
  const form = kind === 'life' && cls === 'fall' ? 'lament' : KINDS[kind]?.form || 'ballad';
  if (kind === 'reign' || kind === 'founder') facts.short ||= facts.name;
  // the lines: a refrain, then an opening and a closing verse, each chosen among those the facts support
  const key = kind === 'life' ? { win: 'lifeWin', fall: 'lifeFall', quiet: 'lifeQuiet' }[cls] : kind;
  const V = VERSES[kind === 'satire' ? 'satire' : kind];
  const bText = (kind === 'life' ? VERSES.life[cls] : V?.b) || [];
  const f0 = { ...facts, mates: facts.matesN ? mates(facts.matesN) : undefined, host: facts.hostN ? `${commas(facts.hostN)} warriors` : undefined };
  const refrainTpl = choose(rng, REFRAINS[key] || REFRAINS.deed, f0);
  const verses = [];
  const a = V ? choose(rng, V.a, f0) : null;
  if (a) verses.push(a);
  let b = kind === 'life' && f0.mark && rng.chance(0.4) ? choose(rng, VERSES.life.mark, f0) : null;
  b ||= choose(rng, bText, f0);
  if (b && b !== a) verses.push(b);
  if (!refrainTpl) return null;
  const coda = rng.chance(0.4) ? CODA[AXIS_KEYS[topAxis(culture)]] : null;
  const p = composer(sim, culture, kind === 'life' && culture.axes[AX.honour] >= 0.6 ? 'skald' : role);
  const short = facts.short || facts.name || facts.place || facts.realm;
  const title = {
    life: form === 'lament' ? `Lament for ${short}` : `The Ballad of ${facts.name}`, reign: `The Song of ${short}’s Years`, founder: `Hymn of ${short} the Founder`, deed: `${short} at ${facts.place}`,
    battle: `The March of ${facts.place}`, disaster: `Lament for ${facts.place}`, saint: `Hymn of ${facts.name}`, work: `The Work of ${short}`, scar: `The Scar of ${short}`, satire: `The Mocking of ${short}`, dread: `Hush, for ${short}`,
  }[kind];
  const axis = kind === 'life' ? { win: 'honour', fall: 'ritual', quiet: 'mercy' }[cls] : KINDS[kind]?.axis || null;
  const s = {
    id: S.list.length, kind, form, tone: FORMS[form].tone, title, year: sim.year, culture: culture.id, composer: p.id, subjects, facts, tpl: { refrain: refrainTpl, verses }, coda, cls,
    drift: 0, told: sim.year, merge: null, known: {}, banned: [], lost: null, recovered: null, axis, event: null, cause, said: false, realm,
  };
  s.refrain = render(sim, s).refrain;
  S.list.push(s); p.songs.push(s.id); S.tally.made++; S.tally.byKind[kind] = (S.tally.byKind[kind] || 0) + 1;
  for (const q of subjects) { const l = S.about.get(q.key) || []; l.push(s.id); S.about.set(q.key, l); }
  // a mocking song is forbidden where the crown is touchy: it is then sung in secret
  const hier = culture.axes[AX.hierarchy];
  const secret = kind === 'satire' && hier >= 0.55;
  if (secret) { s.banned.push(culture.id); S.tally.banned++; }
  learn(sim, culture, s, START[kind] * (secret ? 0.6 : 1), { via: 'made' });
  if (home && home.id !== culture.id && home.lost == null) learn(sim, home, s, START[kind] * 0.8, { via: 'home' });
  if (kind === 'battle' && j.from != null) { const lc = cultureOf(sim, j.from); if (lc && lc.id !== culture.id) learn(sim, lc, s, 0.3, { via: 'war', from: culture.id }); }
  // the lives, founders, works, saints and the dark throne are written in the chronicle too
  if (['life', 'founder', 'reign', 'work', 'saint', 'dread', 'disaster'].includes(kind)) s.event = record(sim, s, p, culture);
  return s;
}

function record(sim, s, p, culture) {
  const subj = s.subjects[0].name, F = FORMS[s.form].label;
  const who = `${COMPOSERS[p.role]} ${p.name} ${p.house}`;
  const art = `a ${F.toLowerCase()}`;
  const lead = [`${who} made ${art} of it.`, `${who} put it into ${art}.`, `It was ${who} who first set it to a tune.`][s.id % 3];
  return sim.log({
    cat: 'legend', sub: 'song', title: `“${s.title}” is first sung`, importance: 1, realms: culture.realm != null && sim.realms[culture.realm] ? [culture.realm] : [], causes: s.cause != null ? [s.cause] : [],
    text: `${lead} It is about ${subj}, and the refrain runs: ${s.refrain}`,
    fields: [['Song', s.title], ['Form', F], ['Made by', who], ['Of the', culture.name]],
  });
}

// ---- knowing a song ---------------------------------------------------------------------------------------------
function learn(sim, c, s, strength, how) {
  const S = sim.song;
  if (c.lost != null || s.known[c.id] || strength < 0.1) return false;
  if (c.songs.length >= ACTIVE) { // the weakest is let go
    let weak = null, low = 9;
    for (const id of c.songs) { const e = S.list[id].known[c.id]; if (e && e.strength < low) { low = e.strength; weak = id; } }
    if (weak == null || low >= strength) return false;
    drop(sim, c, S.list[weak]);
  }
  const banned = s.banned.includes(c.id);
  s.known[c.id] = { since: sim.year, strength: banned ? Math.min(strength, 0.3) : strength, ver: s.drift, via: how.via, from: how.from ?? null, translated: how.from != null && distance(sim.culture.list[how.from], c) > 0.12 };
  if (!c.songs.includes(s.id)) c.songs.push(s.id);
  shape(sim, c, s);
  if (how.via !== 'made' && how.via !== 'home') S.tally.taken++;
  return true;
}
function drop(sim, c, s) {
  delete s.known[c.id];
  const i = c.songs.indexOf(s.id); if (i >= 0) c.songs.splice(i, 1);
  sim.song.tally.forgotten++;
  if (!Object.keys(s.known).length && s.lost == null) { s.lost = sim.year; }
}
// a culture holds a little harder to the way it already leans on what it sings about, and never far; a song never turns a people the other way
function shape(sim, c, s) {
  if (!s.axis || s.banned.includes(c.id)) return;
  const i = AX[s.axis], used = (c.songPush ||= {});
  if ((used[s.axis] || 0) + PUSH > PUSH_CAP + 1e-9 || Math.abs(c.axes[i] - 0.5) < 0.05) return;
  c.axes[i] = clamp(c.axes[i] + (c.axes[i] > 0.5 ? PUSH : -PUSH), 0, 1); used[s.axis] = (used[s.axis] || 0) + PUSH;
  sim.song.tally.shaped++;
}

// ---- the year ----------------------------------------------------------------------------------------------------
export function year(sim) {
  const S = sim.song;
  if (!S || !sim.culture) return;
  sync(sim);
  const jobs = S.queue.splice(0);
  for (const h of sim.demon?.heroes || []) if (h.endYear === sim.year && !h.sung) { h.sung = true; if (room(sim) && roll(sim, h.id, 31) < 0.92) { const cu = cultureOf(sim, h.realm); if (cu) jobs.push({ kind: 'life', hero: h.id, culture: cu.id }); } }
  reigns(sim, jobs);
  for (const j of jobs) { if (S.list.length < LIMIT) compose(sim, j); }
  fade(sim); spread(sim); retell(sim); recover(sim); coin(sim);
}

// a daughter culture knows what its parent sang when it parted, the best known first
function sync(sim) {
  for (const c of sim.culture.list) {
    if (c.songSynced || c.lost != null) continue;
    c.songSynced = true;
    const par = c.parent != null ? sim.culture.list[c.parent] : null;
    if (!par) continue;
    const from = par.songs.map((id) => sim.song.list[id]).filter((s) => s && s.known[par.id]).sort((a, b) => b.known[par.id].strength - a.known[par.id].strength);
    for (const s of from) {
      if (c.songs.length >= ACTIVE) break;
      s.known[c.id] = { since: sim.year, strength: s.known[par.id].strength * 0.85, ver: s.drift, via: 'kin', from: par.id, translated: false };
      c.songs.push(s.id);
    }
  }
}

// a reign that ended: the founder of a realm is sung, and a long reign, if the ruler was not cruel
function reigns(sim, jobs) {
  const S = sim.song;
  for (const r of sim.realms) {
    if (!r.alive) { S.reign.delete(r.id); continue; }
    const was = S.reign.get(r.id);
    if (was != null && was !== r.ruler) {
      const c = sim.chars[was];
      if (c && !c.alive && room(sim)) {
        const years = c.since != null ? sim.year - c.since : 0;
        if (r.founder === c.id) jobs.push({ kind: 'founder', char: c.id, realm: r.id, culture: cultureOf(sim, r.id)?.id });
        else if (years >= 18 && c.cruelty < 0.8 && roll(sim, c.id, 32) < Math.min(0.5, 0.12 + years / 120)) jobs.push({ kind: 'reign', char: c.id, realm: r.id, years, culture: cultureOf(sim, r.id)?.id });
      }
    }
    S.reign.set(r.id, r.ruler);
  }
}

// songs fade unless they are sung
function fade(sim) {
  const S = sim.song, rng = S.rng;
  for (const s of S.list) {
    if (s.lost != null) continue;
    for (const cid of Object.keys(s.known)) {
      const e = s.known[cid], c = sim.culture.list[cid];
      if (c.lost != null) { drop(sim, c, s); continue; }
      const banned = s.banned.includes(c.id) ? 2 : 1;
      e.strength = clamp(e.strength + (rng.chance(0.08 + 0.12 * e.strength) ? 0.03 : -DECAY[s.kind] * banned), 0, 1);
      if (e.strength < 0.08) drop(sim, c, s);
    }
  }
}

// along borders and trade, to the cultures near enough in their ways to take a song up
function spread(sim) {
  const S = sim.song, rng = S.rng;
  for (const s of S.list) {
    if (s.lost != null) continue;
    for (const cid of Object.keys(s.known)) {
      const e = s.known[cid];
      if (e.strength < 0.25) continue;
      const K = sim.culture.list[cid], realm = K.realm != null ? sim.realms[K.realm] : null;
      if (!realm?.alive) continue;
      for (const nid of sim.adj.get(realm.id)?.keys() || []) {
        const n = sim.realms[nid], T = n?.alive ? cultureOf(sim, nid) : null;
        if (!T || T.id === K.id || s.known[T.id] || s.banned.includes(T.id)) continue;
        const d = distance(K, T);
        if (d >= 0.3) continue;
        const p = 0.011 * e.strength * (1 - d / 0.3) * (realm.trade.has(nid) ? 1.8 : 1);
        if (p > 0 && rng.chance(p)) learn(sim, T, s, e.strength * (d > 0.12 ? 0.6 : 0.7), { via: realm.trade.has(nid) ? 'trade' : 'border', from: K.id });
      }
    }
  }
}

// each generation a song is sung a little differently
function retell(sim) {
  const S = sim.song;
  for (const s of S.list) {
    if (s.lost != null || s.drift >= 3) continue;
    const people = sim.culture.list[s.culture].people, step = Math.round(28 / (PACE[RACES[people]?.lifespan] ?? 1));
    if (sim.year - s.told < step) continue;
    s.told = sim.year; s.drift++; S.tally.retold++;
    if (s.drift === 3) { // two heroes become one: another sung life in the same culture is mixed in
      const others = sim.culture.list[s.culture].songs.map((id) => S.list[id]).filter((o) => o && o.id !== s.id && ['life', 'deed'].includes(o.kind) && o.subjects[0]?.name !== s.subjects[0]?.name).map((o) => o.subjects[0].name);
      s.merge = others.length ? others[s.id % others.length] : null;
    }
    for (const e of Object.values(s.known)) e.ver = s.drift;
  }
}
// a song nobody remembers is sometimes found again
function recover(sim) {
  const S = sim.song, rng = S.rng;
  for (const s of S.list) {
    if (s.lost == null || sim.year - s.lost < 20 || !rng.chance(0.0025)) continue;
    const c = sim.culture.list[s.culture];
    if (c.lost != null) continue;
    s.lost = null; s.recovered = sim.year; S.tally.recovered++;
    learn(sim, c, s, 0.4, { via: 'found' });
    sim.log({ cat: 'legend', sub: 'song', title: `“${s.title}” is found again`, importance: 1, realms: c.realm != null && sim.realms[c.realm] ? [c.realm] : [], text: `An old singer in ${c.name.replace(/^Ways of /, 'the ways of ')} remembered a song everyone had thought gone: a ${FORMS[s.form].label.toLowerCase()} made in year ${s.year}. The refrain still runs: ${s.refrain}` });
  }
}

// a loved song leaves something in a people's own words: its refrain as a saying, and for a great sorrow a day of remembrance
function coin(sim) {
  const S = sim.song;
  for (const s of S.list) {
    if (s.lost != null) continue;
    for (const cid of Object.keys(s.known)) {
      const e = s.known[cid], c = sim.culture.list[cid];
      if (e.strength < 0.7 || sim.year - e.since < 12 || s.banned.includes(c.id)) continue;
      const mine = c.coined.filter((q) => q.song != null);
      if (!s.said && s.kind !== 'satire' && s.kind !== 'dread' && !s.refrain.includes('{') && mine.filter((q) => q.kind === 'saying').length < 3 && !c.coined.some((q) => q.text === s.refrain)) {
        s.said = true; S.tally.sayings++;
        add(c, { kind: 'saying', text: s.refrain, theme: 'song', year: sim.year, event: null, from: c.id, song: s.id });
      } else if (['disaster', 'saint'].includes(s.kind) && !mine.some((q) => q.kind === 'day')) {
        S.tally.days++;
        add(c, { kind: 'day', text: `The Singing of “${s.title}”, when it is sung through from the first verse`, theme: 'song', year: sim.year, event: null, from: c.id, song: s.id });
      }
    }
  }
}
const add = (c, item) => { c.coined.push(item); if (c.coined.length > 24) c.coined.shift(); };

// ---- what songs do ----------------------------------------------------------------------------------------------
const GOOD = new Set(['praise', 'faith', 'cheer', 'grief']);
// a person's name in a culture, by the songs it knows of them
export function fameBy(sim, charId, culture) {
  const S = sim.song, ids = S?.about.get(`c:${charId}`);
  if (!ids || !culture) return 0;
  let v = 0, n = 0;
  for (const id of ids) {
    const s = S.list[id], e = s.known[culture.id];
    if (!e || n >= 3) continue;
    n++; v += (GOOD.has(s.tone) ? 0.12 : s.tone === 'scorn' ? -0.1 : 0) * e.strength;
  }
  return clamp(v, -0.2, 0.3);
}
// a song of a scar adds awe; a satire adds scorn
export function scarFame(sim, charId, culture) {
  const S = sim.song, ids = S?.about.get(`c:${charId}`);
  if (!ids || !culture) return { awe: 0, scorn: 0 };
  let awe = 0, scorn = 0;
  for (const id of ids) {
    const s = S.list[id], e = s.known[culture.id];
    if (!e) continue;
    if (s.kind === 'scar') awe += 0.22 * e.strength; else if (s.kind === 'satire') scorn += 0.25 * e.strength;
  }
  return { awe: Math.min(0.3, awe), scorn: Math.min(0.3, scorn) };
}
// marching songs lift an army a little, at most two of them
export function lift(sim, g) {
  const S = sim.song;
  if (!S || !g || g.realm == null) return 1;
  const c = cultureOf(sim, g.realm);
  if (!c) return 1;
  let n = 0;
  for (const id of c.songs) { const s = S.list[id]; if (s.kind === 'battle' && s.known[c.id]?.strength >= 0.35 && n < 2) n++; }
  return 1 + 0.012 * n;
}
// a sung ruler, and a sung founder of the ruler's house, add to legitimacy: at most 4
export function legit(sim, realm) {
  const S = sim.song, r = sim.ruler(realm), c = cultureOf(sim, realm.id);
  if (!S || !r || !c) return 0;
  let v = 0;
  const sung = (id, k) => { let m = 0; for (const sid of S.about.get(`c:${id}`) || []) { const s = S.list[sid], e = s.known[c.id]; if (e && s.kind === k) m = Math.max(m, e.strength); } return m; };
  v += 1.5 * sung(r.id, 'reign') + 1.5 * sung(r.id, 'life');
  const f = realm.founder != null ? sim.chars[realm.founder] : null;
  if (f && f.id !== r.id && f.house === r.house) v += 2 * sung(f.id, 'founder');
  return clamp(v, 0, 4);
}

// ---- for the cards ---------------------------------------------------------------------------------------------
export const songsAbout = (sim, charId) => (sim.song?.about.get(`c:${charId}`) || []).map((id) => sim.song.list[id]);
export const songsOf = (sim, culture) => culture.songs.map((id) => sim.song.list[id]).filter(Boolean).sort((a, b) => (b.known[culture.id]?.strength ?? 0) - (a.known[culture.id]?.strength ?? 0));
export const composerOf = (sim, s) => sim.song.people[s.composer];

// the lines as they were made, or as they are sung now
export function render(sim, s, sung = false) {
  const f = { ...s.facts };
  const d = sung ? s.drift : 0;
  if (f.matesN) f.mates = mates(sung ? f.matesN + d : f.matesN);
  if (f.hostN) f.host = `${commas(f.hostN * (sung ? Math.pow(1.35, d) : 1))} warriors`;
  if (sung && d >= 1) for (const k of ['sov', 'foe']) if (f[k] && f[k] !== 'the enemy') f[k] = DARKEN[(d - 1) % DARKEN.length] + f[k];
  const refrain = cap1(fillIn(s.tpl.refrain, f)) + (s.coda ? ` ${s.coda}` : '');
  const verses = s.tpl.verses.map((v) => cap1(fillIn(v, f)));
  if (sung && s.merge && verses.length) verses[verses.length - 1] += MERGE[s.id % MERGE.length].replace('{other}', s.merge);
  return { refrain, verses };
}
