// Demon cults (stage 31): the cult card and the list in the Gods tab.
import { esc, num, link, rows, img } from './html.js';
import { FACES } from '../sim/cults.js';
import { SIN } from '../sim/sins.js';
import { personLink } from './folk.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;
export const STATE = { hidden: 'hidden', exposed: 'exposed', tolerated: 'tolerated', ruling: 'ruling a realm', ended: 'ended' };
const WHY = { famine: 'after a famine', injustice: 'after an uprising was put down', plague: 'after a plague', taxes: 'under heavy taxes', corruption: 'a corrupt court', grief: 'grief for a murdered kinsman', cast: 'cast out of a post', exile: 'driven from home', debt: 'a broken debt', want: 'want' };
export const cultName = (sim, c) => `The ${FACES[c.sin].face} of ${sim.folk.people[c.leader].name}`;

export function cultCard(sim, c, historyHtml) {
  const f = FACES[c.sin], realm = sim.realms[c.realm], seat = sim.settlements[c.seat];
  const state = c.state === 'ended' ? `ended: ${c.how}` : STATE[c.state];
  return head(img({ t: 'badge', sym: 'flame', ring: c.state === 'ruling' ? '#a83232' : '#5b2d5b' }, 54), cultName(sim, c), `Cult of ${esc(SIN[c.sin].name)} · ${esc(state)}`)
    + rows([
      ['Leader', personLink(sim, c.leader)], ['Rite', esc(f.rite)], ['The tell', esc(f.tell)], ['Realm', link('realm', realm.id, realm.name)], ['Seat', link('settlement', seat.id, seat.name)],
      ['Began', `Year ${c.founded}`], ['Why it grew', esc(WHY[c.why])], ['Followers', num(c.size)], ['Master', c.herald ? 'a living sovereign' : ''],
      ['Rules since', c.rule ? `Year ${c.rule.since}${c.rule.opened ? ' (open since ' + c.rule.open + ')' : ' (in secret)'}` : ''],
    ])
    + (c.members.length ? `<h4>Named members</h4><ul class="plain">${c.members.map((m) => `<li>${personLink(sim, m.id)} <small>joined year ${m.year}, ${esc(WHY[m.why])}</small></li>`).join('')}</ul>` : '') + (historyHtml || '');
}

export function cultPanel(sim) {
  const C = sim.cults;
  if (!C || !C.list.length) return '';
  return `<h4>Demon cults</h4><ul class="plain">${[...C.list].reverse().slice(0, 8).map((c) => `<li>${link('cult', c.id, cultName(sim, c))} <small>${esc(SIN[c.sin].name)} · year ${c.founded} · ${c.state === 'ended' ? esc(c.how) : esc(STATE[c.state])}</small></li>`).join('')}</ul>`;
}
