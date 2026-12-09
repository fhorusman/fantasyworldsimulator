// What the cards and the journal say about technology, faith and magic.
import { songsAboutCard } from './song.js';
import { aimCard } from './aim.js';
import { bodyCard } from './body.js';
import { mindCard } from './mind.js';
import { RACES } from '../sim/defs.js';
import { fullName } from '../sim/realms.js';
import { TECH, FAITH, MAGIC, CORNERS, CORNER_COLORS, CRISIS_FROM, mixOf, output, nearMana, landOf } from '../sim/crafts.js';
import { magesOf, greatMages, whereIs, mageName, powerWord, loyaltyWord } from '../sim/mages.js';
import { esc, num, img, link, rows, meter } from './html.js';
import { sexIcon } from './people.js';

export const MAGE_BADGE = { t: 'badge', sym: 'wand', ring: '#6b2f9c', tint: '#7c3aa8' };

// ---- the triangle -----------------------------------------------------------------
const W = 260, H = 196;
const POINT = [[40, 168], [220, 168], [130, 22]]; // technology, faith, magic
const place = (t, f) => [0, 1].map((a) => t * POINT[TECH][a] + f * POINT[FAITH][a] + Math.max(0, 1 - t - f) * POINT[MAGIC][a]);
const xy = (p) => p.map((v) => v.toFixed(1)).join(',');

export function triangle(sim, r) {
  const path = [...r.trail.map(([, t, f]) => place(t, f)), place(r.focus[TECH], r.focus[FAITH])];
  const [nx, ny] = path[path.length - 1];
  const from = r.trail[0]?.[0] ?? sim.year;
  const middle = place(1 / 3, 1 / 3);
  return `<figure class="triangle"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Focus: technology ${share(r, TECH)}, faith ${share(r, FAITH)}, magic ${share(r, MAGIC)}">
    <polygon class="frame" points="${POINT.map(xy).join(' ')}"/>
    ${POINT.map((p, k) => `<path class="spoke" d="M${xy(middle)}L${xy(p)}"/><circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${CORNER_COLORS[k]}"/>`).join('')}
    ${path.length > 1 ? `<polyline class="trail" points="${path.map(xy).join(' ')}"/>` : ''}
    ${path.slice(0, -1).map((p, i) => `<circle class="past" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="1.6" opacity="${(0.25 + (0.75 * i) / path.length).toFixed(2)}"/>`).join('')}
    <circle class="now" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="5.5"/>
    <text x="${POINT[TECH][0]}" y="187" text-anchor="middle">Technology</text><text x="${POINT[FAITH][0]}" y="187" text-anchor="middle">Faith</text><text x="${POINT[MAGIC][0]}" y="13" text-anchor="middle">Magic</text>
  </svg><figcaption>${r.trail.length ? `The line traces where the realm has stood since year ${from}.` : 'A trail will appear as the years pass.'}</figcaption></figure>`;
}
const share = (r, k) => `${Math.round(r.focus[k] * 100)}%`;

export function craftCard(sim, r) {
  if (!r.focus || r.race === 'undead') return '';
  const mix = mixOf(r.focus);
  const mine = magesOf(sim, r);
  const strained = [0, 1, 2].filter((k) => r.mastery[k] > (k === MAGIC ? CRISIS_FROM - 10 : CRISIS_FROM));
  return `<h4>Technology, faith and magic</h4><p class="sub"><b>${esc(mix.label)}.</b> ${esc(mix.text)}</p>${triangle(sim, r)}`
    + rows([['Focus', CORNERS.map((c, k) => `${c} ${share(r, k)}`).join(' · ')]])
    + CORNERS.map((c, k) => meter(`${c} mastery`, r.mastery[k] / 100)).join('')
    + (strained.length ? `<p class="sub">So much mastery brings its own danger: ${strained.map((k) => ['the mines and woods may run out', 'the faith may split or turn to bloodshed', 'a working may break loose'][k]).join('; ')}.</p>` : '')
    + (mine.length ? `<h4>Mages in service (${mine.length})</h4><ul class="plain">${mine.sort((a, b) => b.mage.great - a.mage.great || b.mage.power - a.mage.power).map((c) => `<li>${link('mage', c.id, mageName(c))} <small>${c.mage.great ? `Great mage, ${powerWord(c.mage.power).toLowerCase()}` : 'Apprentice'}</small></li>`).join('')}</ul>` : '')
    + (landOf(sim, r).nodes ? `<p class="sub">Mana nodes within its borders strengthen its magic and its mages in battle.</p>` : '');
}

// ---- a mage -----------------------------------------------------------------------
export function mageCard(sim, c, history) {
  const realm = sim.realms[c.realm];
  const q = c.mage;
  const seat = c.alive ? whereIs(sim, c) : null;
  const other = (id) => (id != null && sim.chars[id] ? link('mage', id, mageName(sim.chars[id])) : '');
  const node = seat ? nearMana(sim, seat.x, seat.y, 80) : null;
  return `<header class="card-head">${img(MAGE_BADGE, 54)}<div><h3>${esc(mageName(c))}</h3><p>${q.great ? `${powerWord(q.power)} great mage` : c.role === 'adept' ? 'Adept' : 'Apprentice'}${c.alive ? '' : ' · dead'}</p></div></header>`
    + rows([
      ['Name', `${esc(fullName(c))}${sexIcon(c.female)}`], ['People', RACES[c.race].name], ['Art', esc(q.art)],
      ['Age', c.alive ? num(sim.age(c)) : ''], ['Died', c.alive ? '' : `Year ${c.died ?? '—'}${c.cause ? `, of ${esc(c.cause)}` : ''}`],
      [c.alive ? 'Serves' : 'Served', realm ? link('realm', realm.id, realm.name) : ''],
      ['Stays at', seat ? `${link('settlement', seat.id, seat.name)}${node ? ' <small>(beside mana)</small>' : ''}` : ''],
      ['Loyalty', c.alive && realm?.ruler !== c.id ? loyaltyWord(q.loyalty) : c.alive ? 'Rules the realm' : ''],
      ['Ambition', c.ambition > 0.66 ? 'Hungry for more' : c.ambition < 0.34 ? 'Content' : 'Moderate'],
      ['Taught by', other(q.master)], ['Apprentice', other(q.pupil)], ['Great workings', String(q.workings)],
      ['Recognised', q.great ? `Year ${q.trained}` : `Studying since year ${q.since}`],
    ])
    + (c.alive && q.great ? meter('Power', q.power) : '')
    + (c.alive && q.great ? '<p class="sub">A great mage is in one place at a time, can reach a battle or a lair within 45 days’ travel, and fights at most once a year.</p>' : '')
    + mindCard(c.mind, { female: c.female, alive: c.alive })
    + aimCard(sim, c)
    + songsAboutCard(sim, c.id)
    + bodyCard(sim, c)
    + history;
}

// ---- a town's yearly output ----------------------------------------------------------
export function outputRow(sim, s) {
  if (s.state !== 'alive' || s.race === 'undead') return '';
  const o = output(sim, s);
  const times = (v) => `×${v.toFixed(2)}`;
  return `<h4>Yearly output</h4>${rows([['Output', `${num(o.total)}`], ['Land', `${o.land.toFixed(1)} fields’ worth`], ['Workers', num(o.workers)], ['Technology', times(o.tech)], ['Faith', times(o.faith)], ['Magic', times(o.magic)]])}`;
}

// ---- the journal -------------------------------------------------------------------
export function arcanaMatters(sim) {
  const out = [];
  for (const c of greatMages(sim)) {
    const seat = whereIs(sim, c), realm = sim.realms[c.realm];
    out.push({ key: `mage:${c.id}`, group: 'Arcana', scope: `mage:${c.id}`, title: mageName(c), icon: MAGE_BADGE, status: `Great mage of ${realm.name}${realm.ruler === c.id ? ', who rules it' : ` · ${loyaltyWord(c.mage.loyalty).toLowerCase()}`}`, ids: c.mage.history,
      body: `<p>${link('mage', c.id, fullName(c))} of ${link('realm', realm.id, realm.name)}${seat ? `, at ${link('settlement', seat.id, seat.name)}` : ''}</p>` });
  }
  for (const q of sim.surges || []) {
    const e = sim.events.findLast((v) => v.sub === 'surge' && v.year === q.year);
    if (e) out.push({ key: `surge:${e.id}`, group: 'Threats', title: e.title, icon: { t: 'seal', sym: 'storm', color: '#7c3aa8' }, status: `The land has been sick since year ${q.year}`, ids: [e.id, ...(e.effects || [])], show: e.id, body: '<p class="sub">The blight fades over about twenty years.</p>' });
  }
  return out;
}
