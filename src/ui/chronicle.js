// The chronicle: a journal of ongoing matters, the paged annals, and summaries.
// Nothing scrolls without end: every list is a short page, and every record can still be reached.
import { arcanaMatters } from './arcana.js';
import { warIds } from './story.js';
import { followedHtml, chapterNow, toggleFollow, storyButton, yearHtml, YEARS_A_PAGE } from './storyview.js';
import { tradeMatters } from './trade.js';
import { lawMatters } from './lawless.js';
import { apexMatters } from './apex.js';
import { unionMatters } from './union.js';
import { demonMatters } from './demon.js';
import { canBeForced, cripple, traitNames } from '../sim/rulers.js';
import { ruledByStrength } from '../sim/tribal.js';
import { CATS, RACES } from '../sim/defs.js';
import { eventSpec } from '../render/icons.js';
import { esc, num, img, link } from './html.js';
import { eventRow } from './inspector.js';
import { cover, coverWord, ROOT_POP, ROOT_YEARS } from '../sim/frontiers.js';
import { useWorld, withRulers } from './people.js';
import { timelineOf } from './legends.js';
import { TAXES } from '../sim/finance.js';
import { summarize, gist, periodRange, periodOf, periodTitle } from './summary.js';

export const PAGE = 12;
const DONE_PAGE = 8;

export const createChronicle = () => ({
  view: 'journal',
  // annals
  page: 0, query: '', cats: new Set(Object.keys(CATS)), major: false, oldest: false, century: null, decade: null, year: null, scope: null, anchor: null,
  // journal
  done: 0, pins: new Set(), follows: new Set(),
  // year by year: the newest year on the page, or null to keep up with the world
  upto: null,
  // summaries
  sc: null, sd: null,
  key: '', back: null,
});

export function resetChronicle(st) { Object.assign(st, createChronicle()); }

// ---- which records -------------------------------------------------------------
export function scopeIds(sim, scope) {
  const [kind, id] = scope.split(':');
  if (kind === 'war') return warIds(sim, sim.wars[id]);
  if (kind === 'realm') return sim.realms[id].history;
  if (kind === 'settlement') return sim.settlements[id].history;
  if (kind === 'beast') return sim.beasts[id].history;
  if (kind === 'sovereign') { const D = sim.demon; return (D.sovereign?.id === +id ? D.sovereign.events : D.reigns.find((r) => r.id === +id)?.events) || []; }
  if (kind === 'hero') return sim.demon.heroes[id]?.events || [];
  if (kind === 'mage') return sim.chars[id].mage?.history || [];
  if (kind === 'band') return sim.bands[id]?.history || [];
  if (kind === 'outer') return sim.outer?.gods[id]?.history || [];
  if (kind === 'age') return sim.ages?.list[id]?.history || [];
  if (kind === 'prophecy') return sim.prophecy?.list[id]?.history || [];
  if (kind === 'saint') return sim.saints?.list[id]?.history || [];
  if (kind === 'cult') return sim.cults?.list[id]?.history || [];
  if (kind === 'creed') return sim.creed?.list[id]?.history || [];
  if (kind === 'rite') return sim.rites?.gods[id]?.history || [];
  if (kind === 'omen') return sim.rites?.omens[id]?.history || [];
  if (kind === 'folk') return sim.folk?.people[id]?.history || [];
  if (kind === 'hand') return sim.hands?.people[id]?.history || [];
  if (kind === 'order') return sim.folk?.orders[id]?.history || [];
  if (kind === 'holy') return sim.holy?.sites[id]?.history || [];
  if (kind === 'relic') return sim.holy?.relics[id]?.history || [];
  if (kind === 'person') return timelineOf(sim, +id);
  if (kind === 'den') return sim.dens[id].history || [];
  if (kind === 'event') return sim.events[id].effects;
  if (kind === 'quarrel') { const [, a, b] = scope.split(':').map(Number); return sim.realms[a].history.filter((i) => { const e = sim.events[i]; return (e.sub === 'clash' || e.sub === 'raid') && e.realms.includes(b); }); }
  return [];
}
function scopeName(sim, scope) {
  const [kind, id] = scope.split(':');
  if (kind === 'event') return `what followed “${sim.events[id].title}”`;
  if (kind === 'quarrel') { const [, a, b] = scope.split(':'); return `the frontier quarrel of ${sim.realms[a].name} and ${sim.realms[b].name}`; }
  if (kind === 'den') return sim.dens[id].name;
  if (kind === 'hand') { const p = sim.hands.people[id]; return `${p.name} ${p.house}`; }
  if (kind === 'sovereign') { const D = sim.demon, f = D.sovereign?.id === +id ? D.sovereign : D.reigns.find((r) => r.id === +id); return f ? `${f.name} ${f.by}` : 'the sovereign'; }
  if (kind === 'hero') return sim.chars[sim.demon.heroes[id].ch].name;
  return { war: sim.wars, realm: sim.realms, beast: sim.beasts, settlement: sim.settlements }[kind][id].name;
}

export const annalsRange = (st) => (st.year != null ? [st.year, st.year] : st.decade != null ? periodRange('decade', st.decade) : st.century != null ? periodRange('century', st.century) : null);

// matching records, newest first unless asked otherwise
export function annals(sim, st) {
  const q = st.query.trim().toLowerCase();
  const range = annalsRange(st);
  const source = st.scope ? [...new Set(scopeIds(sim, st.scope))].sort((a, b) => a - b).map((i) => sim.events[i]) : sim.events;
  const out = [];
  for (const e of source) {
    if (!e || !st.cats.has(e.cat) || (st.major && e.importance < 3)) continue;
    if (range && (e.year < range[0] || e.year > range[1])) continue;
    if (st.anchor != null && e.id > st.anchor) continue;
    if (q && !(e.title.toLowerCase().includes(q) || e.text.toLowerCase().includes(q) || String(e.year) === q)) continue;
    out.push(e);
  }
  if (!st.oldest) out.reverse();
  return out;
}

function openAnnals(st, { scope = null, range = null } = {}) {
  st.back = null;
  Object.assign(st, { view: 'annals', page: 0, query: '', cats: new Set(Object.keys(CATS)), major: false, oldest: false, scope, century: null, decade: null, year: null, anchor: null });
  if (range) {
    const span = range[1] - range[0];
    if (span === 0) { st.year = range[0]; st.decade = periodOf('decade', range[0]); st.century = periodOf('century', range[0]); }
    else if (span <= 10) { st.decade = periodOf('decade', range[1]); st.century = periodOf('century', range[1]); }
    else st.century = periodOf('century', range[1]);
    st.oldest = true; // a chosen period reads as a story, from its beginning
  }
}

// ---- annals view ---------------------------------------------------------------
const option = (value, label, chosen) => `<option value="${value}"${chosen ? ' selected' : ''}>${label}</option>`;

function annalsTools(sim, st) {
  const lastC = periodOf('century', sim.year), parts = [];
  parts.push(`<select data-period="century" aria-label="Century">${option('', 'All centuries', st.century == null)}${Array.from({ length: lastC + 1 }, (_, i) => option(i, periodTitle('century', i), st.century === i)).join('')}</select>`);
  if (st.century != null) {
    const first = st.century * 10, last = Math.min(first + 9, periodOf('decade', sim.year));
    parts.push(`<select data-period="decade" aria-label="Decade">${option('', 'All decades', st.decade == null)}${Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => option(first + i, periodTitle('decade', first + i), st.decade === first + i)).join('')}</select>`);
  }
  if (st.decade != null) {
    const [a, b] = periodRange('decade', st.decade);
    parts.push(`<select data-period="year" aria-label="Year">${option('', 'All years', st.year == null)}${Array.from({ length: Math.max(0, Math.min(b, sim.year) - a + 1) }, (_, i) => option(a + i, `Year ${a + i}`, st.year === a + i)).join('')}</select>`);
  }
  return `<div class="tools">
    ${st.back ? '<button type="button" class="btn" data-act="return">← Back to the card</button>' : ''}
    ${st.scope ? `<p class="scope">Records of <b>${esc(scopeName(sim, st.scope))}</b> <button type="button" class="lnk" data-chron="unscope">Show all records</button>${STORY_SCOPE.test(st.scope) ? ` ${storyButton(st.scope, 'Read it as a story')}` : ''}</p>` : ''}
    <input type="search" id="q" placeholder="Search names, words or a year" value="${esc(st.query)}" aria-label="Search the chronicle">
    <div class="row periods">${parts.join('')}</div>
    <details data-keep="filters"><summary>Filter by kind (${st.cats.size} of ${Object.keys(CATS).length})</summary>
      <div class="chips">${Object.entries(CATS).map(([k, c]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${st.cats.has(k)}" style="--c:${c.color}">${esc(c.label)}</button>`).join('')}</div>
      <div class="row"><button type="button" class="lnk" data-chron="allcats">All</button><button type="button" class="lnk" data-chron="nocats">None</button></div></details>
    <div class="row"><label class="check"><input type="checkbox" id="major"${st.major ? ' checked' : ''}> <span>Major events only</span></label><span class="spacer"></span><button type="button" class="lnk" data-chron="order">${st.oldest ? 'Oldest first' : 'Newest first'} ⇅</button></div></div>`;
}

const pager = (name, page, pages) => (pages < 2 ? '' : `<nav class="pager" aria-label="Pages">
  <button type="button" class="btn" data-${name}="0"${page ? '' : ' disabled'} aria-label="First page">«</button>
  <button type="button" class="btn" data-${name}="${page - 1}"${page ? '' : ' disabled'} aria-label="Previous page">‹</button>
  <label>Page <input type="number" data-jump="${name}" min="1" max="${pages}" value="${page + 1}" aria-label="Page number"> of ${num(pages)}</label>
  <button type="button" class="btn" data-${name}="${page + 1}"${page < pages - 1 ? '' : ' disabled'} aria-label="Next page">›</button>
  <button type="button" class="btn" data-${name}="${pages - 1}"${page < pages - 1 ? '' : ' disabled'} aria-label="Last page">»</button></nav>`);

function annalsList(sim, st) {
  const list = annals(sim, st);
  if (!list.length) return `<p class="empty">${sim.events.length ? 'No record matches these filters.' : 'Nothing has been written yet.'}</p>`;
  const pages = Math.ceil(list.length / PAGE);
  st.page = Math.max(0, Math.min(st.page, pages - 1));
  const shown = list.slice(st.page * PAGE, (st.page + 1) * PAGE);
  const fresh = st.anchor == null ? 0 : sim.events.length - 1 - st.anchor;
  let year = null, html = '';
  for (const e of shown) {
    if (e.year !== year) { year = e.year; html += `<h5>Year ${year}</h5>`; }
    html += eventRow(e);
  }
  return `${fresh > 0 ? `<button type="button" class="btn wide" data-chron="fresh">Newer records have been written. Show the newest</button>` : ''}
    <p class="count">${num(st.page * PAGE + 1)}–${num(st.page * PAGE + shown.length)} of ${num(list.length)} record${list.length === 1 ? '' : 's'}</p>
    <div class="evs">${html}</div>${pager('page', st.page, pages)}`;
}

// ---- journal view --------------------------------------------------------------
const bar = (value, label, kind = '') => `<span class="progress ${kind}" role="img" aria-label="${esc(label)}"><i style="width:${Math.round(Math.max(0, Math.min(1, value)) * 100)}%"></i></span>`;
const names = (sim, ids) => ids.map((i) => link('realm', i, sim.realms[i].name)).join(', ') || 'none left';

// everything in the world that is still unfolding
export function matters(sim) {
  const out = [];
  for (const w of sim.wars) {
    if (!w.active) continue;
    const ids = warIds(sim, w);
    const lead = Math.abs(w.score) < 8 ? 'evenly matched' : w.score > 0 ? 'attackers ahead' : 'defenders ahead';
    out.push({ key: `war:${w.id}`, group: 'Wars', scope: `war:${w.id}`, title: w.name, icon: eventSpec({ cat: 'war' }), status: `Year ${sim.year - w.start + 1} of fighting · ${lead}`, ids, show: w.event,
      bar: bar(0.5 + w.score / 120, `Fortune of war: ${lead}`, 'tug'), body: `<p><b>Attacking:</b> ${names(sim, w.att)}</p><p><b>Defending:</b> ${names(sim, w.def)}</p><p class="sub">${w.battles.length} battle${w.battles.length === 1 ? '' : 's'} so far. The bar leans toward the side that is winning.</p>` });
  }
  for (const r of sim.aliveRealms()) {
    if (r.race === 'undead') out.push({ key: `realm:${r.id}`, group: 'Threats', scope: `realm:${r.id}`, title: `The walking dead: ${r.name}`, icon: eventSpec({ cat: 'rise', sub: 'undead' }), status: `Risen in year ${r.founded} · ${num(r.places)} dark seat${r.places === 1 ? '' : 's'}`, ids: r.history, body: `<p>${link('realm', r.id, r.name)} spreads blight and swells with the fallen.</p>` });
    else if (r.horde) out.push({ key: `realm:${r.id}`, group: 'Threats', scope: `realm:${r.id}`, title: r.name, icon: eventSpec({ cat: 'rise' }), status: `A horde since year ${r.horde.since}`, ids: r.history, body: `<p>The clans march as one under ${link('realm', r.id, r.name)}. It breaks apart when its warlord dies.</p>` });
    if (r.curse && r.curse.until > sim.year) out.push({ key: `curse:${r.id}`, group: 'Threats', scope: `realm:${r.id}`, title: `Curse upon ${r.name}`, icon: eventSpec({ cat: 'legend' }), status: `Lifts in year ${r.curse.until}`, ids: [r.curse.event], show: r.curse.event, bar: bar(1 - (r.curse.until - sim.year) / 6, 'Time until the curse lifts'), body: '<p>Harvests fail while the curse holds.</p>' });
  }
  for (const b of sim.beasts) {
    const last = b.alive && b.lastEvent != null ? sim.events[b.lastEvent] : null;
    if (last && sim.year - last.year <= 15) out.push({ key: `beast:${b.id}`, group: 'Threats', scope: `beast:${b.id}`, title: `The terror of ${b.name}`, icon: eventSpec({ cat: 'monster' }), status: `${b.label} · last struck in year ${last.year}`, ids: b.history, show: b.lastEvent, body: `<p>${link('beast', b.id, b.name)} has raided ${num(b.raids)} time${b.raids === 1 ? '' : 's'} and hoards ${num(b.hoard)} crowns.</p>` });
  }
  for (const r of sim.aliveRealms()) {
    const c = sim.ruler(r);
    if (!c?.traits) continue;
    const doubt = !c.council && canBeForced(r) && cripple(c) >= 3.2 && sim.age(c) >= RACES[r.race].adult;
    if (!doubt && !c.council && c.mood !== 'broken') continue;
    const status = c.council ? 'A council rules in the crowned head’s name' : doubt ? (ruledByStrength(r) ? 'The tribes speak of a challenge' : r.legitimacy < 50 || r.stability < 45 ? 'The lords are muttering about abdication' : 'Doubts about fitness to rule') : 'Broken by strain';
    out.push({ key: `court:${r.id}`, group: 'Courts', scope: `realm:${r.id}`, title: `The court of ${sim.rulerTitle(r)}`, icon: eventSpec({ cat: 'court' }), status, ids: c.record.length ? c.record : r.history,
      body: `<p>${link('realm', r.id, r.name)}</p><p class="sub">${esc(traitNames(c).join(', '))}</p>` });
  }
  // empty treasuries and prisoners waiting for their ransom
  for (const r of sim.aliveRealms()) {
    if (!r.broke) continue;
    const m = r.memory.bankrupt;
    out.push({ key: `purse:${r.id}`, group: 'Treasuries', scope: `realm:${r.id}`, title: `The empty treasury of ${r.name}`, icon: eventSpec({ cat: 'economy' }), status: `${r.broke} year${r.broke === 1 ? '' : 's'} of unpaid bills · taxes ${TAXES[r.tax ?? 1].label.toLowerCase()}`, ids: m ? [m.event] : r.history, show: m?.event,
      body: `<p>${link('realm', r.id, r.name)} owes ${num(r.debt || 0)} crowns. Soldiers desert while their pay is owed.</p>` });
  }
  for (const id of sim.captives || []) {
    const c = sim.chars[id], q = c.captive;
    if (!q || !c.alive) continue;
    out.push({ key: `captive:${id}`, group: 'Treasuries', scope: `realm:${q.from}`, title: `${c.name} held for ransom`, icon: { t: 'seal', sym: 'chain', color: CATS.economy.color }, status: `Prisoner of ${sim.realms[q.by].name} since year ${q.year}`, ids: [q.event], show: q.event,
      body: `<p>${withRulers(sim.events[q.event].title)}: a captive of ${link('realm', q.by, sim.realms[q.by].name)}, waiting for ${link('realm', q.from, sim.realms[q.from].name)} to pay.</p>` });
  }
  out.push(...frontierMatters(sim));
  out.push(...arcanaMatters(sim));
  out.push(...tradeMatters(sim));
  out.push(...lawMatters(sim));
  out.push(...apexMatters(sim));
  out.push(...unionMatters(sim));
  out.push(...demonMatters(sim));
  for (const w of sim.wonders) {
    if (w.alive && w.damaged) out.push({ key: `broken:${w.id}`, group: 'Great works', title: w.name, icon: eventSpec({ cat: 'legend' }), status: `Damaged since year ${w.damaged}`, ids: w.history, show: w.history.at(-1), body: `<p>Its gifts are gone until ${link('settlement', w.settlement, sim.settlements[w.settlement].name)} can repair it.</p>` });
    if (!w.building) continue;
    const v = (sim.year - w.started) / Math.max(1, w.finish - w.started);
    out.push({ key: `wonder:${w.id}`, group: 'Great works', title: w.name, icon: eventSpec({ cat: 'legend' }), status: `Building · ${Math.round(v * 100)}% · expected in year ${w.finish}`, ids: [w.startEvent], show: w.startEvent, bar: bar(v, 'Construction progress'), body: `<p>${esc(w.builderName)} builds it for ${esc(w.patron)} at ${link('settlement', w.settlement, sim.settlements[w.settlement].name)}.</p>` });
  }
  return out;
}

// quarrels along the borders, posts striving to take root and realms with too much to guard
const QUARREL_YEARS = 12;
function frontierMatters(sim) {
  const out = [], pairs = new Map();
  for (let i = sim.events.length - 1; i >= 0 && sim.year - sim.events[i].year <= QUARREL_YEARS; i--) {
    const e = sim.events[i];
    if (e.sub !== 'clash') continue;
    const [a, b] = [...e.realms].sort((x, y) => x - y);
    if (!sim.realms[a].alive || !sim.realms[b].alive) continue;
    const key = `quarrel:${a}:${b}`;
    if (!pairs.has(key)) pairs.set(key, { a, b, last: e, n: 0 });
    pairs.get(key).n++;
  }
  for (const [key, q] of [...pairs].sort((x, y) => y[1].n - x[1].n || y[1].last.id - x[1].last.id)) {
    const A = sim.realms[q.a], B = sim.realms[q.b];
    const war = sim.wars.some((w) => w.active && ((w.att.includes(q.a) && w.def.includes(q.b)) || (w.att.includes(q.b) && w.def.includes(q.a))));
    out.push({ key, group: 'Frontiers', scope: key, title: `${A.name} and ${B.name}`, icon: eventSpec({ cat: 'battle' }), status: `${war ? 'Now at open war' : 'Border quarrel, no war'} · ${q.n} clash${q.n === 1 ? '' : 'es'} in ${QUARREL_YEARS} years`, ids: scopeIds(sim, key), show: q.last.id,
      body: `<p>${names(sim, [q.a, q.b])}</p><p class="sub">Last fought in year ${q.last.year}.</p>` });
  }
  const posts = sim.settlements.filter((s) => s.state === 'alive' && s.type === 'post').sort((a, b) => b.pop - a.pop || a.id - b.id);
  if (posts.length) out.push({ key: 'posts', group: 'Frontiers', title: 'Pioneers on the frontier', icon: eventSpec({ cat: 'settlement' }), status: `${posts.length} frontier post${posts.length === 1 ? '' : 's'} striving to take root`,
    ids: posts.flatMap((s) => s.history),
    body: `<ul class="plain">${posts.slice(0, 10).map((s) => `<li>${link('settlement', s.id, s.name)} <small>of ${esc(sim.realms[s.realm].name)} · ${s.pop < ROOT_POP ? `${num(s.pop)} of ${num(ROOT_POP)} people` : `${num(s.pop)} people, settled enough by year ${s.postAt + ROOT_YEARS}`} · ${coverWord(cover(s)).toLowerCase()}</small>${bar(Math.min(s.pop / ROOT_POP, (sim.year - s.postAt) / ROOT_YEARS), `${s.name} taking root`)}</li>`).join('')}</ul>${posts.length > 10 ? `<p class="sub">And ${posts.length - 10} more.</p>` : ''}` });
  const thin = sim.aliveRealms().filter((r) => r.race !== 'undead' && r.stretch >= 1.5).sort((a, b) => b.stretch - a.stretch || a.id - b.id);
  if (thin.length) out.push({ key: 'stretched', group: 'Frontiers', title: 'Realms stretched thin', icon: eventSpec({ cat: 'war' }), status: `${thin.length} realm${thin.length === 1 ? ' is' : 's are'} badly over-stretched`, ids: [],
    body: `<ul class="plain">${thin.slice(0, 10).map((r) => `<li>${link('realm', r.id, r.name)} <small>garrisons at ${Math.round(100 / r.stretch)}% of need</small></li>`).join('')}</ul>` });
  return out;
}

function followed(sim, id) {
  const r = sim.realms[id];
  return { key: `realm:${id}`, group: 'Pinned', scope: `realm:${id}`, title: r.name, icon: eventSpec({ cat: r.alive ? 'rise' : 'fall' }), status: r.alive ? `${num(r.places)} settlements · ${num(r.population)} people` : `Fell in year ${r.fallen}`, ids: r.history, body: `<p>${link('realm', r.id, r.name)}</p>` };
}

const STORY_SCOPE = /^(war|hero|beast|realm):\d+$/;
function card(sim, st, m) {
  const ids = [...new Set(m.ids)].filter((i) => sim.events[i]).sort((a, b) => b - a);
  const pinned = st.pins.has(m.key);
  return `<details class="matter" data-keep="m:${m.key}"><summary>${img(m.icon, 24)}<span><b>${pinned ? '★ ' : ''}${esc(m.title)}</b><small>${esc(m.status)}</small>${m.bar || ''}</span></summary>
    <div class="inside">${m.body || ''}${pinned ? chapterNow(sim, m.key) : ''}<div class="evs">${ids.slice(0, 3).map((i) => eventRow(sim.events[i], { snippet: false })).join('')}</div>
    <div class="row actions">${STORY_SCOPE.test(m.scope || '') && (m.scope === m.key || m.scope.startsWith('hero:')) ? storyButton(m.scope, 'Read the story') : ''}${m.scope ? `<button type="button" class="btn" data-chron="scope" data-scope="${m.scope}">Read older entries (${num(ids.length)})</button>` : ''}${m.show != null ? `<button type="button" class="btn" data-go="event:${m.show}">Show on map</button>` : ''}<button type="button" class="btn" data-chron="pin" data-key="${m.key}">${pinned ? 'Unpin' : 'Pin'}</button></div></div></details>`;
}

function journal(sim, st) {
  const recent = [];
  for (let i = sim.events.length - 1; i >= 0 && sim.events[i].year >= sim.year - 4; i--) recent.push(sim.events[i]);
  const news = recent.sort((a, b) => b.importance - a.importance || b.id - a.id).slice(0, 5).sort((a, b) => b.id - a.id);
  const all = matters(sim);
  const pinned = [...st.pins].map((k) => all.find((m) => m.key === k) || (k.startsWith('realm:') ? followed(sim, Number(k.slice(6))) : null)).filter(Boolean);
  const group = (title, list, empty = '') => (list.length || empty ? `<h4>${title}${list.length ? ` (${list.length})` : ''}</h4>${list.length ? list.map((m) => card(sim, st, m)).join('') : `<p class="empty">${empty}</p>`}` : '');
  const done = sim.wars.filter((w) => !w.active).sort((a, b) => b.end - a.end || b.id - a.id);
  const pages = Math.ceil(done.length / DONE_PAGE);
  st.done = Math.max(0, Math.min(st.done, pages - 1));
  return `<h4>Latest news</h4>${news.length ? `<div class="evs">${news.map((e) => eventRow(e)).join('')}</div>` : `<p class="empty">${sim.year === 0 ? 'The first year has not yet passed. Press play, or skip ahead.' : 'A quiet few years.'}</p>`}
    <button type="button" class="btn wide" data-chron="annals">Read older entries (${num(sim.events.length)} records)</button>
    ${followedHtml(sim, st, new Set(pinned.map((m) => m.key)))}
    ${group('Pinned', pinned)}
    ${group('Wars', all.filter((m) => m.group === 'Wars' && !st.pins.has(m.key)), 'No war is being fought.')}
    ${group('Threats', all.filter((m) => m.group === 'Threats' && !st.pins.has(m.key)))}
    ${group('Revolts', all.filter((m) => m.group === 'Revolts' && !st.pins.has(m.key)))}
    ${group('Outlaws and hired swords', all.filter((m) => m.group === 'Outlaws and hired swords' && !st.pins.has(m.key)))}
    ${group('Great beasts', all.filter((m) => m.group === 'Great beasts' && !st.pins.has(m.key)))}
    ${group('The demon sovereign', all.filter((m) => m.group === 'The demon sovereign' && !st.pins.has(m.key)))}
    ${group('Heroes', all.filter((m) => m.group === 'Heroes' && !st.pins.has(m.key)))}
    ${group('Frontiers', all.filter((m) => m.group === 'Frontiers' && !st.pins.has(m.key)))}
    ${group('Joining the realm', all.filter((m) => m.group === 'Joining the realm' && !st.pins.has(m.key)))}
    ${group('Courts', all.filter((m) => m.group === 'Courts' && !st.pins.has(m.key)))}
    ${group('Arcana', all.filter((m) => m.group === 'Arcana' && !st.pins.has(m.key)))}
    ${group('Treasuries', all.filter((m) => m.group === 'Treasuries' && !st.pins.has(m.key)))}
    ${group('Great works', all.filter((m) => m.group === 'Great works' && !st.pins.has(m.key)))}
    ${done.length ? `<details class="concluded" data-keep="concluded"><summary>Concluded wars (${num(done.length)})</summary><div class="list">${done.slice(st.done * DONE_PAGE, (st.done + 1) * DONE_PAGE).map((w) => `<button type="button" class="ev" data-chron="scope" data-scope="war:${w.id}">${img(eventSpec({ cat: 'peace' }), 24)}<span><b>${esc(w.name)}</b><small>Years ${w.start}–${w.end} · ${w.battles.length} battle${w.battles.length === 1 ? '' : 's'}</small></span></button>`).join('')}</div>${pager('done', st.done, pages)}</details>` : ''}`;
}

// ---- year by year --------------------------------------------------------------
const newestYear = (sim, st) => Math.max(1, Math.min(st.upto ?? sim.year, sim.year));
function yearsView(sim, st) {
  if (sim.year === 0) return '<p class="empty">The first year has not yet passed.</p>';
  const top = newestYear(sim, st);
  const shown = Array.from({ length: YEARS_A_PAGE }, (_, i) => top - i).filter((y) => y >= 1);
  return `<nav class="pager" aria-label="Years">
    <button type="button" class="btn" data-upto="${Math.max(1, top - YEARS_A_PAGE)}"${top - YEARS_A_PAGE >= 1 ? '' : ' disabled'} aria-label="Earlier years">‹</button>
    <label>Year <input type="number" data-jump="upto" min="1" max="${sim.year}" value="${top}" aria-label="Year to show"> of ${num(sim.year)}</label>
    <button type="button" class="btn" data-upto="${top + YEARS_A_PAGE}"${top < sim.year ? '' : ' disabled'} aria-label="Later years">›</button>
    <button type="button" class="btn" data-upto="latest"${st.upto == null ? ' disabled' : ''}>Latest</button></nav>
    ${shown.map((y) => yearHtml(sim, y, eventRow)).join('')}`;
}
// a chosen year stays put; the latest one keeps up with the world
const goToYear = (sim, st, y) => { st.upto = y >= sim.year ? null : Math.max(1, y); };

// ---- summaries view ------------------------------------------------------------
const sentence = (parts) => parts.map((p) => (typeof p === 'string' ? withRulers(p) : `<button type="button" class="lnk" data-go="${p.ref}">${withRulers(p.label)}</button>`)).join('');

function report(sim, s) {
  return `<dl class="summary">${s.lines.map(([k, parts]) => `<div><dt>${esc(k)}</dt><dd>${sentence(parts)}</dd></div>`).join('')}</dl>
    ${s.points.length ? `<h4>Turning points</h4><div class="evs">${s.points.map((e) => eventRow(e, { snippet: false })).join('')}</div>` : ''}
    <button type="button" class="btn wide" data-chron="read" data-from="${s.from}" data-to="${s.to}">Read all ${num(s.total)} records of this period</button>`;
}

const periodRow = (sim, level, k) => {
  const [a, b] = periodRange(level, k);
  return `<button type="button" class="ev" data-sum="${level}:${k}"><span><b>${periodTitle(level, k)}${level === 'century' ? ` <small>years ${k * 100 + 1}–${(k + 1) * 100}</small>` : ''}</b><small>${esc(gist(sim, a, Math.min(b, sim.year)))}${b > sim.year ? ' · still being written' : ''}</small></span></button>`;
};

function summaries(sim, st) {
  const crumbs = [`<button type="button" class="lnk" data-sum="all">The story so far</button>`];
  if (st.sc != null) crumbs.push(`<button type="button" class="lnk" data-sum="century:${st.sc}">${periodTitle('century', st.sc)}</button>`);
  if (st.sd != null) crumbs.push(`<span>${periodTitle('decade', st.sd)}</span>`);
  const nav = st.sc != null ? `<nav class="crumbs">${crumbs.join(' › ')}</nav>` : '';
  if (st.sd != null) {
    const [a, b] = periodRange('decade', st.sd);
    return `${nav}<h4>${periodTitle('decade', st.sd)}</h4>${report(sim, summarize(sim, a, b))}`;
  }
  if (st.sc != null) {
    const [a, b] = periodRange('century', st.sc);
    const first = st.sc * 10, last = Math.min(first + 9, periodOf('decade', sim.year));
    return `${nav}<h4>${periodTitle('century', st.sc)} · years ${st.sc * 100 + 1}–${(st.sc + 1) * 100}</h4>${report(sim, summarize(sim, a, b))}<h4>Decade by decade</h4><div class="list">${Array.from({ length: last - first + 1 }, (_, i) => periodRow(sim, 'decade', first + i)).join('')}</div>`;
  }
  if (sim.year === 0) return '<p class="empty">The first year has not yet passed. Summaries appear as history is made.</p>';
  const lastC = periodOf('century', sim.year);
  return `<h4>By century</h4><div class="list">${Array.from({ length: lastC + 1 }, (_, i) => periodRow(sim, 'century', lastC - i)).join('')}</div><h4>The story so far · years 0–${sim.year}</h4>${report(sim, summarize(sim, 0, sim.year))}`;
}

// ---- drawing and input ---------------------------------------------------------
export function renderChronicle(body, sim, st) {
  useWorld(sim);
  if (!body.querySelector('#chron')) { body.innerHTML = '<div class="subtabs" role="tablist"></div><div id="chrontools"></div><div id="chron"></div>'; st.key = ''; }
  body.querySelector('.subtabs').innerHTML = [['journal', 'Journal'], ['years', 'Year by year'], ['annals', 'All records'], ['summaries', 'Summaries']].map(([k, l]) => `<button type="button" role="tab" data-view="${k}" aria-selected="${st.view === k}">${l}</button>`).join('');
  const tools = body.querySelector('#chrontools');
  const key = st.view === 'annals' ? [!!st.back, st.scope, st.century, st.decade, st.year, st.oldest, st.major, [...st.cats].join(), Math.floor(sim.year / (st.decade != null ? 1 : st.century != null ? 10 : 100))].join('|') : st.view;
  // the search box is left alone while someone is typing in it
  if (key !== st.key && !(st.view === 'annals' && document.activeElement?.id === 'q')) {
    st.key = key;
    const open = tools.querySelector('details')?.open;
    tools.innerHTML = st.view === 'annals' ? annalsTools(sim, st) : '';
    const filters = tools.querySelector('details'); // only the annals have filters
    if (open && filters) filters.open = true;
  }
  body.querySelector('#chron').innerHTML = st.view === 'annals' ? annalsList(sim, st) : st.view === 'journal' ? journal(sim, st) : st.view === 'years' ? yearsView(sim, st) : summaries(sim, st);
}

// returns what changed: null (not ours), 'page' (scroll to top) or 'keep'
export function chronicleClick(target, sim, st) {
  useWorld(sim);
  const view = target.closest('[data-view]');
  if (view) { st.view = view.dataset.view; st.anchor = null; st.page = 0; st.back = null; st.key = ''; return 'page'; }
  const page = target.closest('[data-page]');
  if (page) { turnPage(sim, st, Number(page.dataset.page)); return 'page'; }
  const upto = target.closest('[data-upto]');
  if (upto) { goToYear(sim, st, upto.dataset.upto === 'latest' ? sim.year : Number(upto.dataset.upto)); return 'page'; }
  const done = target.closest('[data-done]');
  if (done) { st.done = Number(done.dataset.done); return 'keep'; }
  const sum = target.closest('[data-sum]');
  if (sum) {
    const [level, k] = sum.dataset.sum.split(':');
    if (level === 'all') { st.sc = null; st.sd = null; } else if (level === 'century') { st.sc = Number(k); st.sd = null; } else { st.sd = Number(k); st.sc = Math.floor(st.sd / 10); }
    return 'page';
  }
  const cat = target.closest('[data-cat]');
  if (cat) { const k = cat.dataset.cat; st.cats.has(k) ? st.cats.delete(k) : st.cats.add(k); st.page = 0; return 'keep'; }
  const b = target.closest('[data-chron]');
  if (!b) return null;
  const act = b.dataset.chron;
  if (act === 'follow') { toggleFollow(st, b.dataset.key); return 'keep'; }
  if (act === 'annals') openAnnals(st);
  else if (act === 'scope') openAnnals(st, { scope: b.dataset.scope });
  else if (act === 'read') openAnnals(st, { range: [Number(b.dataset.from), Number(b.dataset.to)] });
  else if (act === 'unscope') { st.scope = null; st.page = 0; }
  else if (act === 'order') { st.oldest = !st.oldest; st.page = 0; st.anchor = null; }
  else if (act === 'fresh') { st.anchor = null; st.page = 0; st.oldest = false; }
  else if (act === 'allcats' || act === 'nocats') { st.cats = new Set(act === 'allcats' ? Object.keys(CATS) : []); st.page = 0; }
  else if (act === 'pin') { const k = b.dataset.key; st.pins.has(k) ? st.pins.delete(k) : st.pins.add(k); return 'keep'; }
  return 'page';
}

function turnPage(sim, st, page) {
  st.page = page;
  // hold the pages still while new records arrive, so a reader is not pushed along
  if (page === 0 && !st.oldest) st.anchor = null; else if (st.anchor == null && !st.oldest) st.anchor = sim.events.length - 1;
}

export function chronicleInput(target, sim, st) {
  useWorld(sim);
  if (target.id === 'q') { st.query = target.value; st.page = 0; st.anchor = null; return 'keep'; }
  return null;
}

export function chronicleChange(target, sim, st) {
  useWorld(sim);
  if (target.id === 'major') { st.major = target.checked; st.page = 0; return 'keep'; }
  if (target.dataset.period) {
    const v = target.value === '' ? null : Number(target.value), level = target.dataset.period;
    if (level === 'century') { st.century = v; st.decade = null; st.year = null; } else if (level === 'decade') { st.decade = v; st.year = null; } else st.year = v;
    st.page = 0; st.anchor = null;
    return 'keep';
  }
  if (target.dataset.jump === 'upto') { goToYear(sim, st, parseInt(target.value, 10) || sim.year); return 'page'; }
  if (target.dataset.jump) {
    const p = Math.max(0, (parseInt(target.value, 10) || 1) - 1);
    if (target.dataset.jump === 'page') turnPage(sim, st, p); else st.done = p;
    return 'page';
  }
  return null;
}
