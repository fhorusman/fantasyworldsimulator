// Stage 43: songs are made from real facts, travel, fade, drift and are bounded; cards only read; same seed, same history.
// node test/songs.mjs [seeds] [years]
import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { createSim } from '../src/sim/engine.js';
import * as song from '../src/sim/song.js';
import { FORMS, KINDS, REFRAINS, VERSES, fillIn, usable } from '../src/sim/song-data.js';
import { AXIS_KEYS, distance } from '../src/sim/culture.js';
import { inspect } from '../src/ui/inspector.js';
import { ENTRIES, BY_ID } from '../src/ui/dictionary.js';

const pen = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => pen, toDataURL: () => 'data:,' }) };
let fails = 0;
const check = (ok, what) => { if (!ok) { fails++; if (fails < 25) console.log('FAIL', what); } };
const seeds = (process.argv[2] || '7,42').split(',').map(Number), years = +process.argv[3] || 300;
const fresh = (seed) => { const w = generateTerrain(seed); return createSim(w, generateFeatures(w)); };
const BAD = / a [aeiou]|  |undefined|NaN|\[object|\{[a-z]+\}/;

// ---- the text by itself ----
check(usable('{a} and {b}', { a: 'x', b: '' }) && !usable('{a} and {b}', { a: 'x' }), 'a template is usable only when all its tokens are known');
check(fillIn('At {place}, {name}', { place: 'Dun' }) !== undefined, 'filling in never returns undefined');
for (const k of Object.keys(KINDS)) check(FORMS[KINDS[k].form], `kind ${k} has a form`);
for (const [k, pool] of Object.entries(REFRAINS)) check(pool.length >= 3, `refrain pool ${k} has at least three lines`);
for (const [k, v] of Object.entries(VERSES)) for (const part of Object.values(v)) check(Array.isArray(part) ? part.length >= 2 : Object.values(part).every((q) => q.length >= 1), `verses of ${k}`);
for (const f of Object.keys(FORMS)) check(BY_ID.has(`song-form-${f}`), `dictionary has the form ${f}`);
for (const id of ['song', 'song-as-sung', 'song-drift', 'song-known']) check(BY_ID.has(id), `dictionary has ${id}`);

const tot = { made: 0, kinds: new Set(), taken: 0, retold: 0, merged: 0, banned: 0, lost: 0, recovered: 0, said: 0, far: 0, near: 0, multi: 0 };
let maxActive = 0, maxPush = 0, listed = 0;
const digests = [];
for (const seed of seeds) {
  const sim = fresh(seed);
  for (let y = 0; y < years; y++) sim.tick();
  const S = sim.song, list = S.list;
  check(list.length <= song.LIMIT, `seed ${seed}: songs stay within the world cap`);
  tot.made += list.length;
  for (const s of list) {
    tot.kinds.add(s.kind);
    const made = song.render(sim, s), sung = song.render(sim, s, true), all = [made.refrain, ...made.verses, sung.refrain, ...sung.verses].join(' | ');
    check(!BAD.test(all), `seed ${seed}: song ${s.id} reads cleanly: ${all.slice(0, 140)}`);
    check(made.refrain.length > 8 && made.verses.length <= 2, `seed ${seed}: song ${s.id} has a refrain and at most two verse lines`);
    check(s.title && !BAD.test(s.title), `seed ${seed}: song ${s.id} title`);
    check(s.subjects.length >= 1, `seed ${seed}: song ${s.id} is about someone`);
    check(S.people[s.composer], `seed ${seed}: song ${s.id} has a composer`);
    check(s.drift >= 0 && s.drift <= 3, `seed ${seed}: drift is bounded`);
    if (s.drift >= 3 && s.merge) tot.merged++;
    if (s.banned.length) tot.banned++;
    if (s.lost != null) tot.lost++;
    if (s.recovered != null) tot.recovered++;
    if (s.said) tot.said++;
    if (Object.keys(s.known).length > 1) tot.multi++;
    for (const [cid, e] of Object.entries(s.known)) {
      check(e.strength >= 0 && e.strength <= 1, `seed ${seed}: strength in range`);
      check(sim.culture.list[cid].songs.includes(s.id), `seed ${seed}: a culture that knows a song lists it`);
      if (e.via === 'border' || e.via === 'trade') { const d = distance(sim.culture.list[e.from], sim.culture.list[cid]); check(d < 0.3, `seed ${seed}: songs cross only to kin-ish ways (${d.toFixed(2)})`); if (d > 0.12) tot.far++; else tot.near++; }
    }
  }
  tot.taken += S.tally.taken; tot.retold += S.tally.retold;
  for (const c of sim.culture.list) {
    maxActive = Math.max(maxActive, c.songs.length);
    for (const id of c.songs) check(list[id]?.known[c.id], `seed ${seed}: every listed song is known by its culture`);
    for (const [k, v] of Object.entries(c.songPush || {})) { maxPush = Math.max(maxPush, v); check(AXIS_KEYS.includes(k), `seed ${seed}: push on a real axis`); }
  }
  // effects are small and bounded
  for (const ch of sim.chars.slice(0, 400)) for (const c of sim.culture.list.slice(0, 6)) {
    const f = song.fameBy(sim, ch.id, c), sf = song.scarFame(sim, ch.id, c);
    check(f >= -0.2 && f <= 0.3 && sf.awe <= 0.3 && sf.scorn <= 0.3, `seed ${seed}: song fame is capped`);
  }
  for (const r of sim.aliveRealms()) { const l = song.legit(sim, r); check(l >= 0 && l <= 4, `seed ${seed}: sung legitimacy is at most 4`); }
  for (const g of sim.chars.filter((c) => c.alive).slice(0, 80)) { const m = song.lift(sim, g); check(m >= 1 && m <= 1.025, `seed ${seed}: marching lift is tiny`); }
  // cards only read
  const before = JSON.stringify(sim.song.list.slice(0, 20)) + sim.rng?.state;
  for (const s of list.slice(0, 40)) { const html = inspect(sim, { kind: 'song', id: s.id }); check(typeof html === 'string' && html.length > 40 && !BAD.test(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')), `seed ${seed}: song card ${s.id}`); }
  for (const c of sim.culture.list.slice(0, 8)) { const html = inspect(sim, { kind: 'culture', id: c.id }); check(!/undefined|NaN|\[object/.test(html), `seed ${seed}: culture card ${c.id}`); }
  for (const h of sim.demon.heroes.slice(0, 6)) { const html = inspect(sim, { kind: 'hero', id: h.id }); check(!/undefined|NaN|\[object/.test(html), `seed ${seed}: hero card ${h.id}`); }
  check(before === JSON.stringify(sim.song.list.slice(0, 20)) + sim.rng?.state, `seed ${seed}: cards do not change the world`);
  console.log(`seed ${seed}: ${list.length} songs`, JSON.stringify(S.tally), `max per culture ${maxActive}`);
}
check(tot.made >= seeds.length * 40, `songs are made in every world (${tot.made})`);
for (const k of ['founder', 'disaster', 'scar', 'saint']) check(tot.kinds.has(k), `some ${k} songs were made`);
check(tot.kinds.size >= 7, `at least seven kinds of song appear (${[...tot.kinds].join(',')})`);
check(maxActive <= song.ACTIVE, `a culture keeps at most ${song.ACTIVE} songs (${maxActive})`);
check(maxPush <= 0.0301, `songs lean a culture no more than the cap (${maxPush.toFixed(3)})`);
check(tot.taken > 0, 'songs are taken up by other peoples');
check(tot.retold > 0, 'songs are retold');
check(tot.lost > 0, 'songs are forgotten');

// ---- the same seed gives the same history, and songs are part of it ----
const a = fresh(seeds[0]), b = fresh(seeds[0]);
for (let y = 0; y < Math.min(years, 200); y++) { a.tick(); b.tick(); }
const dig = (s) => s.events.map((e) => `${e.year}|${e.title}|${e.text}`).join('\n') + JSON.stringify(s.song.tally) + s.song.list.map((q) => `${q.title}|${q.refrain}|${Object.keys(q.known)}`).join('\n');
check(dig(a) === dig(b), 'same seed, same history and same songs');
console.log(fails ? `${fails} failures` : 'songs: all checks passed', `· made ${tot.made}, taken ${tot.taken} (near ${tot.near}, far ${tot.far}), retold ${tot.retold}, merged ${tot.merged}, banned ${tot.banned}, lost ${tot.lost}, found ${tot.recovered}, sayings ${tot.said}`);
process.exit(fails ? 1 : 0);
