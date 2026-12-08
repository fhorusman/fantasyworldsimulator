// Saints and the dead (stage 32): the saint card and the list in the Gods tab.
import { esc, num, link, rows, img } from './html.js';
import { AFTERLIFE } from '../sim/saints.js';
import { personLink } from './folk.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;
const STATE = { venerated: 'venerated', canonized: 'named a saint', ascended: 'ascended, a patron', forgotten: 'forgotten' };
const KIND = { martyr: 'burned for what they taught', founder: 'founder of a faith', head: 'high priest of long service', defender: 'killed keeping a holy place', holy: 'servant of the temple', victim: 'killed in a feud, blameless' };
export const saintName = (sim, c) => { const p = sim.folk.people[c.person]; return `${p.name} ${p.house}`; };

export function saintCard(sim, c, historyHtml) {
  const p = sim.folk.people[c.person], town = sim.settlements[c.town], fa = c.faith != null ? sim.religions[c.faith] : null, realm = c.realm != null ? sim.realms[c.realm] : null;
  return head(img({ t: 'badge', sym: 'star', ring: c.state === 'forgotten' ? '#8a8a8a' : c.state === 'ascended' ? '#c9a227' : '#5b45a8' }, 54), `${c.state === 'venerated' ? '' : 'Saint '}${saintName(sim, c)}`, `${esc(KIND[c.kind])} · ${esc(STATE[c.state])}`)
    + rows([
      ['Person', personLink(sim, p.id)], ['Faith', fa ? esc(fa.name) : 'a folk saint, named by no faith'], ['Died', `Year ${c.died}`], ['Years since death', num(sim.year - c.died)],
      ['Town', link('settlement', town.id, town.name)], ['Realm', realm ? link('realm', realm.id, realm.name) : ''], ['Shrine', esc(c.shrine || (c.bones ? '' : 'desecrated'))],
      ['Fame', num(Math.round(c.fame))], ['Miracles told', num(c.miracles)], ['Feasts kept', num(c.feasts)], ['Named a saint', c.canonized != null ? `Year ${c.canonized}` : ''], ['Ascended', c.ascended != null ? `Year ${c.ascended}` : ''],
    ]) + (historyHtml || '');
}

export function saintPanel(sim) {
  const S = sim.saints;
  if (!S) return '';
  const a = sim.cosmos?.afterlife;
  const list = [...S.list].filter((c) => c.state !== 'forgotten').reverse().slice(0, 10);
  if (!a && !list.length) return '';
  return `<h4>The dead and the saints</h4>${a ? `<p><b>${esc(a.label[0].toUpperCase() + a.label.slice(1))}.</b> ${esc(a.says)}</p>` : ''}${list.length ? `<ul class="plain">${list.map((c) => `<li>${link('saint', c.id, saintName(sim, c))} <small>${esc(STATE[c.state])} · ${num(sim.year - c.died)} years dead</small></li>`).join('')}</ul>` : ''}`;
}
