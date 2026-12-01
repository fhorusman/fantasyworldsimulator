// Marks the sex of a ruler wherever the name is written.
import { fullName } from '../sim/realms.js';
import { roman } from '../core/names.js';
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

// every way a ruler's name has been written, filed under its first word
function index() {
  const now = `${world.year}:${world.realms.length}`;
  if (now === stamp && known.owner === world) return known;
  stamp = now;
  known = new Map();
  known.owner = world;
  for (const realm of world.realms) {
    for (const id of realm.rulers) {
      const c = world.chars[id];
      // old records may show a ruler as they were written before a number was needed
      const forms = new Set([fullName(c), `${c.name} ${c.house}`]);
      if (c.reign) forms.add(`${c.name} ${roman(c.reign.n)} ${c.house}`);
      for (const nick of [c.epithet?.text, ...(c.formerly || [])]) if (nick) { forms.add(`${c.name} ${nick}`); if (c.reign) forms.add(`${c.name} ${roman(c.reign.n)} ${nick}`); }
      const first = c.name.match(/[\p{L}'’-]+/u)[0];
      if (!known.has(first)) known.set(first, []);
      const list = known.get(first);
      for (const text of forms) if (!list.some((e) => e.text === text)) list.push({ text, female: c.female });
    }
  }
  for (const list of known.values()) list.sort((a, b) => b.text.length - a.text.length);
  return known;
}

// plain text in, safe HTML out, with a mark after each ruler's name
export function withRulers(raw) {
  const text = String(raw ?? '');
  if (!world) return esc(text);
  const map = index();
  const words = /\p{Lu}[\p{L}'’-]*/gu;
  let out = '', done = 0, hit;
  while ((hit = words.exec(text))) {
    const list = map.get(hit[0]);
    const found = list?.find((e) => text.startsWith(e.text, hit.index) && !/[\p{L}-]/u.test(text[hit.index + e.text.length] || ''));
    if (!found) continue;
    const end = hit.index + found.text.length;
    out += `${esc(text.slice(done, end))}${sexIcon(found.female)}`;
    done = words.lastIndex = end;
  }
  return out + esc(text.slice(done));
}
