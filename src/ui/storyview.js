// Stage 37: how stories, longer scenes and the year-by-year view are drawn.
import { CATS } from '../sim/defs.js';
import { eventSpec } from '../render/icons.js';
import { esc, num, img, link } from './html.js';
import { withRulers } from './people.js';
import { storyOf, currentChapter, houses, sceneOf, yearOf } from './story.js';

// a sentence with its people, realms and places linked to their cards
export function named(sim, text, ctx = {}) {
  let html = withRulers(text, ctx);
  const names = new Map();
  for (const i of ctx.realms || []) { const r = sim.realms[i]; if (r) names.set(esc(r.name), `realm:${r.id}`); }
  for (const i of ctx.settlements || []) { const s = sim.settlements[i]; if (s && !names.has(esc(s.name))) names.set(esc(s.name), `settlement:${s.id}`); }
  if (!names.size) return html;
  const find = new RegExp(`(?<![\\p{L}])(${[...names.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}-])`, 'gu');
  // people already linked, and the tags themselves, are left alone
  return html.split(/(<span class="who"[^>]*>[^<]*<\/span>|<i class="sex[\s\S]*?<\/i>|<[^>]+>)/).map((part, n) => (n % 2 ? part : part.replace(find, (m) => `<span class="who" role="link" tabindex="0" data-go="${names.get(m)}">${m}</span>`))).join('');
}

// every name a scene or a chapter note may mention: the realms and places of the records around it
const around = (sim, events) => ({ realms: [...new Set(events.flatMap((e) => e.realms))], settlements: [...new Set(events.flatMap((e) => e.settlements))] });

export const storyButton = (key, label) => `<button type="button" class="btn" data-story="${key}">${esc(label)}</button>`;
export const followButton = (key, followed) => `<button type="button" class="btn" data-chron="follow" data-key="${key}" aria-pressed="${followed}">${followed ? 'Following this story' : 'Follow this story'}</button>`;

const para = (sim, items) => items.map((i) => `<span>${named(sim, i.text, i)} <button type="button" class="more" data-go="event:${i.id}" aria-label="Open the record of year ${i.year}" title="Open this record">›</button></span>`).join(' ');
const chapterHtml = (sim, c, ctx) => `<p class="chapter">${c.intro ? `${named(sim, c.intro, ctx)} ` : ''}${para(sim, c.items)}${c.outro ? ` ${named(sim, c.outro, ctx)}` : ''}</p>`;
const storyContext = (sim, s) => around(sim, s.chapters.flatMap((c) => c.items.map((i) => sim.events[i.id])));

export function storyCard(sim, key, followed) {
  const s = storyOf(sim, key);
  if (!s) return '<p class="empty">There is no story to tell here yet.</p>';
  const ctx = storyContext(sim, s);
  return `<header class="card-head">${img(eventSpec({ cat: s.over ? 'peace' : 'legend' }), 46)}<div><h3>${esc(s.title)}</h3><p>${esc(s.sub)}</p></div></header>
    <div class="actions">${followButton(key, followed)}<button type="button" class="btn" data-go="${s.link.kind}:${s.link.id}">${s.link.kind === 'event' ? 'Open its first record' : 'Open its card'}</button></div>
    ${s.chapters.map((c) => `<h4>${esc(c.title)}</h4>${chapterHtml(sim, c, ctx)}`).join('')}`;
}

// the stories a realm card offers: its own, and those of the houses that have held it long enough to have one
export function realmStories(sim, r) {
  const runs = houses(sim, r).filter((h, i, all) => h.rulers.length > 1 || (r.alive && i === all.length - 1)).slice(-4).reverse();
  return `<div class="actions">${storyButton(`realm:${r.id}`, 'Story of the realm')}${runs.map((h) => storyButton(`house:${r.id}:${h.start}`, `House of ${h.house}`)).join('')}</div>`;
}

// ---- followed stories, for the journal --------------------------------------------
const STORY_KEY = /^(war|hero|beast|realm):\d+$|^house:\d+:\d+$/;
// A pinned war, beast or realm is followed too. A pinned card already on the page shows its own chapter; a story
// followed without one (a hero, a house, or a war that has ended) is listed by itself.
export const followedKeys = (st, shown = new Set()) => [...new Set([...st.follows, ...st.pins])].filter((k) => STORY_KEY.test(k) && !shown.has(k));
export const isFollowed = (st, key) => st.follows.has(key) || st.pins.has(key);
export function toggleFollow(st, key) {
  if (isFollowed(st, key)) { st.follows.delete(key); st.pins.delete(key); } else st.follows.add(key);
}

export function chapterNow(sim, key) {
  const s = STORY_KEY.test(key) && storyOf(sim, key);
  if (!s) return '';
  const c = currentChapter(s);
  return `<h5>${esc(c.title)}</h5>${chapterHtml(sim, c, storyContext(sim, s))}<div class="row actions">${storyButton(key, 'Read the whole story')}</div>`;
}

export function followedHtml(sim, st, shown) {
  const cards = followedKeys(st, shown).map((key) => {
    const s = storyOf(sim, key);
    if (!s) return '';
    const c = currentChapter(s);
    return `<section class="matter followed"><header>${img(eventSpec({ cat: s.over ? 'peace' : 'legend' }), 24)}<span><b>${esc(s.title)}</b><small>${esc(c.title)}${s.over ? ' · finished' : ''}</small></span></header>
      <div class="inside">${chapterHtml(sim, c, storyContext(sim, s))}<div class="row actions">${storyButton(key, 'Read the whole story')}<button type="button" class="btn" data-chron="follow" data-key="${key}">Stop following</button></div></div></section>`;
  }).filter(Boolean);
  return cards.length ? `<h4>Stories you follow (${cards.length})</h4>${cards.join('')}` : '';
}

// ---- longer scenes -----------------------------------------------------------------
export function sceneHtml(sim, e) {
  const lines = sceneOf(sim, e);
  if (!lines.length) return '';
  const near = around(sim, [e, ...e.causes.map((i) => sim.events[i]), ...e.effects.map((i) => sim.events[i])]);
  return `<p class="scene">${named(sim, lines.join(' '), { ...near, year: e.year, hands: e.hands })}</p>`;
}

// ---- year by year ------------------------------------------------------------------
export const YEARS_A_PAGE = 2;
const FOLD_ROWS = 12;

function foldHtml(sim, year, f) {
  const who = f.realm != null ? esc(sim.realms[f.realm].name) : 'Elsewhere';
  return `<details class="fold" data-keep="y${year}r${f.realm ?? 'x'}"><summary><b>${who}:</b> ${esc(f.text)}</summary><div class="inside">${f.realm != null ? `<p>${link('realm', f.realm, sim.realms[f.realm].name)}</p>` : ''}<ul class="plain">${f.events.slice(0, FOLD_ROWS).map((e) => `<li><button type="button" class="lnk" data-go="event:${e.id}">${esc(e.title)}</button> <small>${esc(CATS[e.cat].label)}</small></li>`).join('')}</ul>${f.events.length > FOLD_ROWS ? `<p class="sub">And ${f.events.length - FOLD_ROWS} more, in All records.</p>` : ''}</div></details>`;
}

export function yearHtml(sim, year, eventRow) {
  const y = yearOf(sim, year);
  const great = y.great.map((e) => (e.importance >= 4 ? `<div class="great">${eventRow(e)}${sceneHtml(sim, e)}</div>` : eventRow(e, { snippet: false }))).join('');
  const lesser = y.lesser ? `<details class="lesser" data-keep="y${year}"><summary>Lesser matters: ${num(y.lesser)} record${y.lesser === 1 ? '' : 's'} in ${y.folds.filter((f) => f.realm != null).length} realm${y.folds.filter((f) => f.realm != null).length === 1 ? '' : 's'}</summary>${y.folds.map((f) => foldHtml(sim, year, f)).join('')}</details>` : '';
  return `<h5>Year ${year}</h5>${great || lesser ? `<div class="evs">${great}</div>${lesser}` : '<p class="empty">Nothing was written.</p>'}`;
}
