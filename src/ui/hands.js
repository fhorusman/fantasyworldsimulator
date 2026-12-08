// Stage 36: cards for the named captains, reeves, priests, envoys and chroniclers.
import { esc, num, link, rows, img } from './html.js';
import { handTitle, handName, handFull, LEANINGS } from '../sim/hands.js';
import { RACES } from '../sim/defs.js';

export const handLink = (sim, id) => { const p = sim.hands?.people[id]; return p ? link('hand', p.id, handFull(p)) : ''; };

export function handCard(sim, p, historyHtml) {
  const realm = p.realm != null ? sim.realms[p.realm] : null, town = p.town != null ? sim.settlements[p.town] : null;
  const serving = sim.year < p.until;
  const before = p.after != null ? sim.hands.people[p.after] : null;
  return `<header class="card-head">${img({ t: 'badge', sym: 'scroll', ring: serving ? '#6f6a85' : '#8a8a8a' }, 54)}<div><h3>${esc(handName(p))}</h3><p>${esc(handTitle(p))}${p.role === 'reeve' && town ? ` of ${esc(town.name)}` : realm ? ` of ${esc(realm.name)}` : ''}</p></div></header>`
    + rows([
      ['People', esc(RACES[p.race].one)], ['Realm', realm ? link('realm', realm.id, realm.name) : ''], ['Town', p.role === 'reeve' && town ? link('settlement', town.id, town.name) : ''],
      ['In office', serving ? `Since year ${p.since}` : `Years ${p.since} to ${p.until}`], [serving ? 'Age' : 'Age on leaving', num((serving ? sim.year : p.until) - p.born)],
      ['As a writer', p.leaning ? esc(`${p.leaning[0].toUpperCase()}${p.leaning.slice(1)}: ${LEANINGS[p.leaning]}`) : ''],
      ['Came after', before ? handLink(sim, before.id) : ''],
    ])
    + (historyHtml || '');
}
