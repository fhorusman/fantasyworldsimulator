// Outer gods and the ages (stage 34): the outer god card, the age card and the lists in the Gods tab.
import { esc, link, rows, img } from './html.js';
import { personLink } from './folk.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;
const STATE = { asleep: 'asleep', sealed: 'sealed', risen: 'risen: the stars are aligned' };
export const outerName = (g) => `${g.name} ${g.epithet}`;

export function outerCard(sim, g, historyHtml) {
  const town = sim.settlements.filter((s) => s.pop > 0).sort((a, b) => Math.hypot(a.x - g.x, a.y - g.y) - Math.hypot(b.x - g.x, b.y - g.y))[0];
  const cult = g.cult ? sim.folk.people[g.cult.leader] : null;
  return head(img({ t: 'badge', sym: 'star', ring: g.state === 'risen' ? '#b3261e' : g.state === 'sealed' ? '#8a8a8a' : '#2f4f6f' }, 54), outerName(g), `An outer god · ${esc(STATE[g.state])}`)
    + rows([
      ['Sleeps near', town ? link('settlement', town.id, town.name) : ''], ['Stir', `${Math.round(g.stir)} of 100`], ['Signs seen', String(g.signs)],
      ['Seers', g.seers.map((i) => personLink(sim, i)).join(', ')], ['Whisperers', cult ? `${personLink(sim, cult.leader)} · about ${cult.size}` : ''],
      ['Sealed until', g.state === 'sealed' ? `About year ${g.sealedUntil}` : ''], ['Risen', g.state === 'risen' ? `Year ${g.risen} until about ${g.until}` : ''],
      ['Times sealed', String(g.tally.sealed)], ['Times delayed', String(g.tally.delayed)], ['Failed closings', String(g.tally.failed)], ['Scars on the world', String(g.scars)],
      ['Blessing', 'None. It has no side and gives nothing.'],
    ]) + (historyHtml || '');
}

export function ageCard(sim, a, historyHtml) {
  const next = a.next != null ? sim.ages.list[a.next] : null, prev = a.id > 0 ? sim.ages.list[a.id - 1] : null;
  return head(img({ t: 'badge', sym: 'crown', ring: '#6b5b2a' }, 54), a.name, a.end == null ? `Since year ${a.start}` : `Year ${a.start} to ${a.end}`)
    + rows([
      ['Began with', esc(a.cause)], ['Before it', prev ? link('age', prev.id, prev.name) : ''], ['After it', next ? link('age', next.id, next.name) : ''],
      ['Lasted', a.end != null ? `${a.end - a.start} years` : `${sim.year - a.start} years so far`], ['Wars begun', a.stats ? String(a.stats.wars) : ''],
    ]) + (historyHtml || '');
}

export function outerPanel(sim) {
  const O = sim.outer, A = sim.ages;
  const gods = O ? O.gods : [];
  return (gods.length ? `<h4>Outer gods</h4><ul class="plain">${gods.map((g) => `<li>${link('outer', g.id, outerName(g))} <small>${esc(STATE[g.state])} · ${g.signs} signs · stir ${Math.round(g.stir)}</small></li>`).join('')}</ul>` : '')
    + (A ? `<h4>The ages</h4><ul class="plain">${[...A.list].reverse().map((a) => `<li>${link('age', a.id, a.name)} <small>year ${a.start}${a.end != null ? ` to ${a.end}` : ' to now'}</small></li>`).join('')}</ul>` : '');
}
