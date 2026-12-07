// Heretics and prophets (stage 29): the heresy card and the list in the Gods tab.
import { esc, num, link, rows, img } from './html.js';
import { KINDS } from '../sim/creed.js';
import { personLink } from './folk.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;
const ENDED = { schism: 'founded a new faith', recanted: 'recanted', burned: 'burned for heresy', died: 'died', faded: 'faded away' };

export function creedCard(sim, h, historyHtml) {
  const p = sim.folk.people[h.person], realm = sim.realms[h.realm], rel = sim.religions[h.faith];
  const state = h.ended ? ENDED[h.ended] : h.state === 'exile' ? 'in exile' : h.state === 'tolerated' ? 'tolerated' : 'preaching';
  return head(img({ t: 'badge', sym: 'star', ring: h.ended === 'schism' ? '#a83232' : '#5b45a8' }, 54), `The ${KINDS[h.kind].label} of ${p.name}`, `Heresy against the ${esc(rel.name)} · ${esc(state)}`)
    + rows([
      ['Preacher', personLink(sim, p.id)], ['Teaches', esc(KINDS[h.kind].says)], ['Against', esc(rel.name)], ['Realm', link('realm', realm.id, realm.name)],
      ['Blames', esc(h.reason)], ['Began', `Year ${h.start}`], ['Followers', num(h.followers)], ['Towns', num(h.towns.length)],
      ['New faith', h.newFaith != null ? esc(sim.religions[h.newFaith].name) : ''],
    ]) + (historyHtml || '');
}

export function creedPanel(sim) {
  const C = sim.creed;
  if (!C || !C.list.length) return '';
  const rec = [...C.list].reverse().slice(0, 10);
  return `<h4>Heretics and prophets</h4><ul class="plain">${rec.map((h) => `<li>${link('creed', h.id, `${sim.folk.people[h.person].name}, ${KINDS[h.kind].label}`)} <small>year ${h.start} · ${h.ended ? esc(ENDED[h.ended]) : 'preaching'}</small></li>`).join('')}</ul>`;
}
