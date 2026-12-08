// Marks the sex of a person wherever the name is written, and links notable people to their biography.
import { notable, formsOf, sovereigns } from '../sim/notable.js';
import { handTitle, handName } from '../sim/hands.js';
import { titleOf } from '../sim/folk.js';
import { esc } from './html.js';

const SHAPES = {
  m: '<circle cx="4.8" cy="7.2" r="3.2"/><path d="M7.1 4.9L10.6 1.4M7.4 1.4h3.2v3.2"/>',
  f: '<circle cx="6" cy="4.2" r="3.2"/><path d="M6 7.4v4.1M3.9 9.5h4.2"/>',
};
export const sexIcon = (female) => {
  const k = female ? 'f' : 'm';
  return `<i class="sex ${k}" data-tip="sex-${k}" role="img" aria-label="${female ? 'Woman' : 'Man'}"><svg viewBox="0 0 12 12" aria-hidden="true">${SHAPES[k]}</svg></i>`;
};
// the same mark for plain text, such as a tooltip
export const sexSign = (female) => `${female ? '♀' : '♂'}︎`;

let world = null, stamp = '', known = new Map();
export const useWorld = (sim) => { world = sim; };

// every way a notable person's name has been written, filed under its first word
function index() {
  const now = `${world.year}:${world.realms.length}:${world.chars.length}:${world.demon?.reigns.length ?? 0}`;
  if (now === stamp && known.owner === world) return known;
  stamp = now;
  known = new Map();
  known.owner = world;
  const put = (text, entry) => {
    const first = text.match(/[\p{L}'’-]+/u)[0];
    if (!known.has(first)) known.set(first, []);
    const list = known.get(first);
    if (!list.some((e) => e.text === text && e.kind === entry.kind && e.id === entry.id)) list.push({ text, ...entry });
  };
  for (const id of notable(world).keys()) {
    const c = world.chars[id];
    for (const text of formsOf(c)) put(text, { female: c.female, kind: 'person', id });
  }
  for (const s of sovereigns(world)) {
    put(`${s.name} ${s.by}`, { female: s.female, kind: 'sovereign', id: s.id });
    put(s.name, { female: s.female, kind: 'sovereign', id: s.id });
  }
  for (const list of known.values()) list.sort((a, b) => b.text.length - a.text.length);
  return known;
}

// Two people may share a written name. Prefer the one alive in the year of the record, then one of a
// realm the record is about, then the newest.
function choose(entries, year, realms) {
  if (entries.length === 1) return entries[0];
  let best = null, score = -1;
  for (const e of entries) {
    let s = 0;
    if (e.kind === 'person') {
      const c = world.chars[e.id];
      if (year != null ? c.born - 1 <= year && (c.died == null || c.died >= year) : c.alive) s += 2;
      if (realms?.includes(c.realm)) s += 1;
    } else s += 1;
    if (s >= score) { best = e; score = s; }
  }
  return best;
}

// who a written name stands for in a given year, or null
export function whoIs(text, year = null, realms = null) {
  if (!world) return null;
  const first = text.match(/[\p{L}'’-]+/u)?.[0];
  const list = known_(first)?.filter((e) => e.text === text);
  return list?.length ? choose(list, year, realms) : null;
}
const known_ = (first) => index().get(first);

const gone = (e, year) => { const c = world.chars[e.id]; return year != null && c.died != null && c.died < year - 1; };
const inRealmName = (text, at) => /\bHorde of $/.test(text.slice(0, at)); // realms are renamed, so go by the shape

// A record naming someone already dead may be looking back, or may mean a living person of the same name:
// a priest or elder written with their title, or a character of one of the record's own realms.
let every = null, everyStamp = '';
function meant(found, before, ctx) {
  const year = ctx.year, there = (p) => p.born - 1 <= year && (p.died == null || p.died >= year - 1);
  if (world.folk?.people.some((p) => `${p.name} ${p.house}` === found.text && there(p) && before.endsWith(`${titleOf(p)} `))) return null;
  if (!ctx.realms?.length) return found;
  const now = `${world.year}:${world.chars.length}`;
  if (now !== everyStamp || every.owner !== world) {
    everyStamp = now; every = new Map(); every.owner = world;
    for (const c of world.chars) for (const f of formsOf(c)) (every.get(f) || every.set(f, []).get(f)).push(c);
  }
  const c = every.get(found.text)?.find((p) => there(p) && ctx.realms.includes(p.realm));
  return c ? { text: found.text, kind: 'person', id: c.id, female: c.female } : found;
}

// plain text in, safe HTML out. Notable people become links to their biography, with a mark after the name.
// ctx = { year, realms, hands } says which record the text belongs to, so a shared name finds the right person.
// A record's own captains, reeves and chroniclers are not the notable people who happen to share their names,
// and nobody is named in a record written before they were born.
export function withRulers(raw, ctx = {}) {
  const text = String(raw ?? '');
  if (!world) return esc(text);
  const map = index();
  const words = /\p{Lu}[\p{L}'’-]*/gu;
  const hands = (ctx.hands || []).map((i) => world.hands?.people[i]).filter(Boolean);
  let out = '', done = 0, hit;
  while ((hit = words.exec(text))) {
    const hand = hands.find((p) => text.startsWith(handName(p), hit.index) && text.slice(0, hit.index).endsWith(`${handTitle(p)} `));
    if (hand) { words.lastIndex = hit.index + handName(hand).length; continue; }
    const list = map.get(hit[0]);
    const first = list?.find((e) => text.startsWith(e.text, hit.index) && !/[\p{L}-]/u.test(text[hit.index + e.text.length] || ''));
    if (!first) continue;
    let found = choose(list.filter((e) => e.text === first.text), ctx.year ?? null, ctx.realms ?? null);
    if (found.kind === 'person' && ctx.year != null && world.chars[found.id].born - 1 > ctx.year) { words.lastIndex = hit.index + found.text.length; continue; }
    // "Horde of X" long after X died is the name of a realm, not a mention of X
    if (found.kind === 'person' && gone(found, ctx.year) && inRealmName(text, hit.index)) { words.lastIndex = hit.index + found.text.length; continue; }
    const end = hit.index + found.text.length;
    if (found.kind === 'person' && gone(found, ctx.year)) {
      found = meant(found, text.slice(0, hit.index), ctx);
      if (!found) { words.lastIndex = end; continue; }
    }
    out += `${esc(text.slice(done, hit.index))}<span class="who" role="link" tabindex="0" data-go="${found.kind}:${found.id}">${esc(found.text)}</span>${sexIcon(found.female)}`;
    done = words.lastIndex = end;
  }
  return out + esc(text.slice(done));
}
