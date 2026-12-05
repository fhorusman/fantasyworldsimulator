// Marks the sex of a person wherever the name is written, and links notable people to their biography.
import { notable, formsOf, sovereigns } from '../sim/notable.js';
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

// plain text in, safe HTML out. Notable people become links to their biography, with a mark after the name.
// ctx = { year, realms } says which record the text belongs to, so a shared name finds the right person.
export function withRulers(raw, ctx = {}) {
  const text = String(raw ?? '');
  if (!world) return esc(text);
  const map = index();
  const words = /\p{Lu}[\p{L}'’-]*/gu;
  let out = '', done = 0, hit;
  while ((hit = words.exec(text))) {
    const list = map.get(hit[0]);
    const first = list?.find((e) => text.startsWith(e.text, hit.index) && !/[\p{L}-]/u.test(text[hit.index + e.text.length] || ''));
    if (!first) continue;
    const found = choose(list.filter((e) => e.text === first.text), ctx.year ?? null, ctx.realms ?? null);
    // "Horde of X" long after X died is the name of a realm, not a mention of X
    if (found.kind === 'person' && gone(found, ctx.year) && inRealmName(text, hit.index)) { words.lastIndex = hit.index + found.text.length; continue; }
    const end = hit.index + found.text.length;
    out += `${esc(text.slice(done, hit.index))}<span class="who" role="link" tabindex="0" data-go="${found.kind}:${found.id}">${esc(found.text)}</span>${sexIcon(found.female)}`;
    done = words.lastIndex = end;
  }
  return out + esc(text.slice(done));
}
