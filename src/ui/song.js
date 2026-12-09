// Songs: the card of one song, and the short lists on a culture and on the people they are about. Only reads.
import { render, songsAbout, songsOf, composerOf, COMPOSERS } from '../sim/song.js';
import { FORMS } from '../sim/song-data.js';
import { cultureLink } from './culture.js';
import { esc, num, link, meter } from './html.js';

const SUBJECT = { hero: 'hero', ruler: 'person', general: 'person', mage: 'mage', sovereign: 'sovereign', realm: 'realm', place: 'settlement' };
const subjectLink = (q) => (SUBJECT[q.kind] && q.id != null ? link(SUBJECT[q.kind], q.id, q.name) : esc(q.name));
const VIA = { made: 'made here', home: 'sung in the hero’s home', kin: 'kept from a parent people', road: 'brought by a traveller', trade: 'came with traders', border: 'crossed the border', war: 'learned from the victors', found: 'found again' };
const sungNow = (s) => s.lost == null;

export function songLink(s) { return link('song', s.id, s.title); }

// a song, as made and as it is sung now
export function songCard(sim, id) {
  const s = sim.song.list[id];
  if (!s) return '';
  const made = render(sim, s), sung = render(sim, s, true), p = composerOf(sim, s), home = sim.culture.list[s.culture];
  const changed = s.drift > 0 && (sung.refrain !== made.refrain || sung.verses.join() !== made.verses.join());
  const lines = (r) => `<p class="aimline"><i>${esc(r.refrain)}</i></p>${r.verses.map((v) => `<p class="sub">${esc(v)}</p>`).join('')}`;
  const known = Object.entries(s.known).sort((a, b) => b[1].strength - a[1].strength).map(([cid, e]) => {
    const c = sim.culture.list[cid], banned = s.banned.includes(c.id);
    return `<li>${cultureLink(c)} <small>${esc(VIA[e.via] || e.via)}${e.translated ? ' · in translation' : ''}${banned ? ' · sung in secret' : ''} · since year ${num(e.since)}</small></li>`;
  }).join('');
  const state = s.lost != null ? `<p class="sub">No one sings it now; it was last heard in year ${num(s.lost)}.</p>` : s.recovered != null ? `<p class="sub">Found again in year ${num(s.recovered)}.</p>` : '';
  return `<h3>${esc(s.title)}</h3>
    <p class="sub"><span class="term" data-tip="song-form-${s.form}" tabindex="0">${esc(FORMS[s.form].label)}</span> of the ${cultureLink(home)}, year ${num(s.year)}</p>
    <dl class="facts"><div><dt>Made by</dt><dd>${esc(COMPOSERS[p.role])} ${esc(p.name)} ${esc(p.house)}</dd></div>
    <div><dt>About</dt><dd>${s.subjects.map(subjectLink).join(', ')}</dd></div>
    ${s.event != null ? `<div><dt>Chronicle</dt><dd>${link('event', s.event, `year ${s.year}`)}</dd></div>` : ''}</dl>
    <h4><span class="term" data-tip="song-as-sung" tabindex="0">As it was made</span></h4>${lines(made)}
    ${changed ? `<h4><span class="term" data-tip="song-drift" tabindex="0">As it is sung now</span> <small>(${s.drift} retelling${s.drift > 1 ? 's' : ''})</small></h4>${lines(sung)}` : ''}
    ${state}
    ${known ? `<h4><span class="term" data-tip="song-known" tabindex="0">Who sings it</span></h4><ul class="plain">${known}</ul>` : ''}`;
}

const row = (s, strength) => `<li>${songLink(s)} <small>${esc(FORMS[s.form].label.toLowerCase())}${strength != null ? ` · ${strength >= 0.6 ? 'well known' : strength >= 0.35 ? 'known' : 'faint'}` : ''}</small></li>`;

// what a culture is singing
export function songsList(sim, c) {
  const list = songsOf(sim, c);
  if (!list.length) return '';
  return `<details data-keep="songs"><summary><span class="term" data-tip="song" tabindex="0">Songs</span> (${list.length})</summary><ul class="plain">${list.slice(0, 12).map((s) => row(s, s.known[c.id]?.strength)).join('')}</ul></details>`;
}

// songs made about a person
export function songsAboutCard(sim, charId) {
  const list = songsAbout(sim, charId);
  if (!list.length) return '';
  return `<h4><span class="term" data-tip="song" tabindex="0">Songs about this person</span></h4><ul class="plain">${list.slice(0, 5).map((s) => `<li>${songLink(s)} <small>${esc(FORMS[s.form].label.toLowerCase())} · sung by ${Object.keys(s.known).length} ${Object.keys(s.known).length === 1 ? 'people' : 'peoples'}</small></li>`).join('')}</ul>`;
}
