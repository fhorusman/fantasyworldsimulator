// Named people of the faiths (stage 27): person and order cards, and the lists in the Gods tab.
import { outerName } from './outer.js';
import { esc, num, link, rows, img, swatch } from './html.js';
import { stateOf, titleOf, fullName, traitText } from '../sim/folk.js';
import { RACES } from '../sim/defs.js';
import { tiesRows } from './ties.js';
import { cultName } from './cults.js';
import { saintName } from './saints.js';
import { prophecyName } from './prophecy.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;
export const personLink = (sim, id) => { const p = sim.folk?.people[id]; return p ? link('folk', p.id, `${titleOf(p)} ${fullName(p)}`) : ''; };

export function folkCard(sim, p, historyHtml) {
  const s = stateOf(sim, p), town = sim.settlements[p.town], faith = p.faith != null ? sim.religions[p.faith] : null;
  const order = p.order != null ? sim.folk.orders[p.order] : null;
  const where = [p.exile != null ? `Fled the fall of ${sim.holy.sites[p.exile].name}` : '', p.captive ? `Taken in chains in year ${p.captive}` : '', p.serving != null ? `Stayed on under ${sim.realms[p.serving].name}` : ''].filter(Boolean).join('. ');
  return head(img({ t: 'badge', sym: 'temple', ring: s.alive ? '#5b45a8' : '#8a8a8a' }, 54), fullName(p), `${esc(titleOf(p))}${faith ? ` of ${esc(faith.name)}` : ''}`)
    + rows([
      ['People', esc(RACES[p.race].one)], ['Home', town ? link('settlement', town.id, town.name) : ''],
      ['Born', `Year ${p.born}`], [s.alive ? 'Age' : 'Died', s.alive ? num(s.age) : `Year ${s.died}, aged ${num(s.age)}${s.cause ? `, of ${esc(s.cause)}` : ''}`],
      ['Character', esc(traitText(p))], ['Creed', p.creed != null && sim.creed ? link('creed', p.creed, `Preacher of ${sim.creed.list[p.creed].kind}`) : ''], ['Prophecy', p.prophet != null && sim.prophecy ? link('prophecy', p.prophet, prophecyName(sim, sim.prophecy.list[p.prophet])) : ''], ['Doubts', p.doubts != null && sim.prophecy ? link('prophecy', p.doubts, prophecyName(sim, sim.prophecy.list[p.doubts])) : ''], ['Saint', p.saint != null && sim.saints ? link('saint', p.saint, `Venerated as ${saintName(sim, sim.saints.list[p.saint])}`) : ''], ['Cult', p.cult != null && sim.cults ? link('cult', p.cult, cultName(sim, sim.cults.list[p.cult])) : ''], ['Outer god', (p.sees ?? p.outer) != null && sim.outer?.gods[p.sees ?? p.outer] ? link('outer', p.sees ?? p.outer, outerName(sim.outer.gods[p.sees ?? p.outer])) : ''], ['Order', order ? esc(order.name) : ''], ['Since', `Year ${p.since}`], ['Fate', esc(where)],
      ['Made', p.made != null ? link('relic', p.made, sim.holy.relics[p.made].name) : ''],
      ...tiesRows(sim, p),
    ])
    + (p.deeds.length ? `<h4>Deeds</h4><ul class="plain">${p.deeds.map((d) => `<li><b>Year ${d.year}.</b> ${esc(d.text)}</li>`).join('')}</ul>` : '') + (historyHtml || '');
}

export function orderCard(sim, o, historyHtml) {
  const site = sim.holy.sites[o.seat], faith = sim.religions[o.faith], m = sim.folk.people[o.master];
  return head(img({ t: 'badge', sym: 'swords', ring: o.active ? '#5b45a8' : '#8a8a8a' }, 54), o.name, `Order of ${esc(faith.name)}${o.active ? '' : ` · scattered in year ${o.ended}`}`)
    + rows([['Faith', esc(faith.name)], ['Seat', link('holy', site.id, site.name)], ['Sworn', `Year ${o.founded}`], ['Master', m ? personLink(sim, m.id) : '']])
    + (o.notes.length ? `<h4>Its story</h4><ul class="plain">${o.notes.map((n) => `<li><b>Year ${n.year}.</b> ${esc(n.text)}</li>`).join('')}</ul>` : '') + (historyHtml || '');
}

export function folkPanel(sim) {
  const F = sim.folk;
  if (!F) return '';
  const heads = sim.religions.filter((r) => F.heads[r.id] != null && F.people[F.heads[r.id]] && stateOf(sim, F.people[F.heads[r.id]]).alive).sort((a, b) => b.followers - a.followers).slice(0, 12);
  const orders = F.orders.filter((o) => o.active);
  return `<h4>Priesthood</h4><ul class="plain">${heads.map((r) => `<li>${personLink(sim, F.heads[r.id])} <small>${esc(r.name)}</small></li>`).join('')}</ul>`
    + (orders.length ? `<h4>Holy orders</h4><ul class="plain">${orders.map((o) => `<li>${link('order', o.id, o.name)} <small>at ${esc(sim.holy.sites[o.seat].name)}</small></li>`).join('')}</ul>` : '');
}
