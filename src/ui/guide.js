// The guide: the dictionary of symbols, lines and terms, searchable.
import { VERSION } from '../version.js';
import { SECTIONS } from './dictionary.js';
import { esc, img } from './html.js';
import { sexIcon } from './people.js';

// small drawings of the map's line styles
const SAMPLES = {
  border: '<path d="M2 10H46" stroke="var(--ink)" stroke-width="2.4"/>',
  frontier: '<path d="M2 10H46" stroke="#a8553a" stroke-width="2.4"/>',
  seaborder: '<path d="M2 10H46" stroke="#2f6f8a" stroke-width="2.4" stroke-dasharray="6 5"/>',
  road: '<path d="M2 10H46" stroke="#8a6436" stroke-width="2" stroke-dasharray="6 3"/>',
  trail: '<path d="M2 10H46" stroke="#8a6436" stroke-width="1.6" stroke-dasharray="1.5 3.5"/>',
  sea: '<path d="M2 10H46" stroke="#2f6f8a" stroke-width="1.6" stroke-dasharray="9 6"/>',
  trade: '<path d="M2 10H46" stroke="#0f7b8a" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>',
  ley: '<path d="M2 10H46" stroke="#9a48d0" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>',
  river: '<path d="M2 12Q14 3 24 10T46 8" stroke="#3f8aa6" stroke-width="2.4" fill="none"/>',
  hero: '<path d="M3 10H25" stroke="#8a5a00" stroke-width="2.6"/><path d="M29 10H48" stroke="#8a5a00" stroke-width="2.6" stroke-dasharray="3 6"/><circle cx="27" cy="10" r="6" fill="#8a5a00"/>',
  route: '<circle cx="5" cy="10" r="3.5" fill="#c4321e"/><path d="M5 10H38" stroke="#c4321e" stroke-width="2.6" stroke-dasharray="7 4"/><path d="M47 10l-10-5v10z" fill="#c4321e"/>',
  link: '<path d="M3 10H40" stroke="#c4321e" stroke-width="1.4" stroke-dasharray="4 5"/><circle cx="43" cy="10" r="4" fill="#c4321e"/>',
  range: '<circle cx="24" cy="10" r="8.5" fill="rgba(196,50,30,.1)" stroke="#c4321e" stroke-width="1.5" stroke-dasharray="5 3"/>',
  rhumb: '<path d="M2 10H46M2 18L46 2M2 2L46 18" stroke="var(--muted)" stroke-width=".8"/>',
  compass: '<path d="M24 1l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="var(--ink)"/>',
  scale: '<path d="M4 7h40v6H4z" fill="none" stroke="var(--ink)"/><path d="M4 7h10v6H4zM24 7h10v6H24z" fill="var(--ink)"/>',
  ripple: '<path d="M2 5q11 5 22 0t22 0M2 11q11 5 22 0t22 0M2 17q11 5 22 0t22 0" stroke="var(--muted)" fill="none"/>',
};

const picture = (e) => (e.sex ? sexIcon(e.sex === 'f') : e.icon ? img(e.icon, 28) : e.line ? `<svg viewBox="0 0 48 20" width="48" height="20" aria-hidden="true">${SAMPLES[e.line]}</svg>` : '');

const entryHTML = (e) => `<div class="entry" id="dict-${e.id}">${e.icon || e.line || e.sex ? `<span class="pic">${picture(e)}</span>` : ''}<div><b>${esc(e.term)}</b><p>${esc(e.what)}</p>${e.game ? `<p class="effect">${esc(e.game)}</p>` : ''}</div></div>`;

const matching = (query) => {
  const q = query.trim().toLowerCase();
  return SECTIONS.map((s) => ({ ...s, entries: q ? s.entries.filter((e) => `${e.term} ${e.what} ${e.game}`.toLowerCase().includes(q)) : s.entries })).filter((s) => s.entries.length);
};

export function guideList(query) {
  const found = matching(query);
  if (!found.length) return '<p class="empty">No entry matches that word.</p>';
  return found.map((s) => `<details data-keep="guide:${s.id}"${query.trim() ? ' open' : ''}><summary>${esc(s.title)} (${s.entries.length})</summary>${s.entries.map(entryHTML).join('')}</details>`).join('');
}

export const guidePanel = (query) => `<div class="tools"><input type="search" id="gq" placeholder="Search a symbol, line or word" value="${esc(query)}" aria-label="Search the guide"></div>
  <p class="count">Hover over a symbol or name for a short note, or press and hold on a touch screen. Text in italics says what it means for the world’s rules.</p>
  <div id="guide">${guideList(query)}</div>
  <p class="count version">Chronicle Atlas version ${VERSION}</p>`;
