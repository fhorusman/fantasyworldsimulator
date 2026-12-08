// Kin, marriages, feuds and debts between named people (stage 30): rows for the person card and a list for the Gods tab.
import { esc, link } from './html.js';
import { KIN_WORD } from '../sim/ties.js';
import { stateOf, titleOf, fullName } from '../sim/folk.js';

const nameLink = (sim, id) => { const p = sim.folk.people[id]; return p ? link('folk', p.id, `${titleOf(p)} ${fullName(p)}`) : ''; };
const KIND = { marriage: 'Marriage', rivalry: 'Rivalry', vendetta: 'Blood feud', friend: 'Friendship', debt: 'Debt' };

// the lines of a person's card: kin and ties
export function tiesRows(sim, p) {
  if (!sim.ties) return [];
  const kin = (p.kin || []).map((k) => `${esc(KIN_WORD[k.rel] || k.rel)}: ${nameLink(sim, k.id)}`);
  const ties = (p.ties || []).map((id) => sim.ties.list[id]).filter((t) => t.kind !== 'marriage').map((t) => {
    const other = t.a === p.id ? t.b : t.a;
    const owes = t.kind === 'debt' ? (t.a === p.id ? 'owes ' : 'is owed by ') : '';
    return `${esc(KIND[t.kind])}${t.state === 'ended' ? ' (ended)' : ''}: ${owes}${nameLink(sim, other)}${t.why ? ` <small>${esc(t.why)}</small>` : ''}`;
  });
  return [['Kin', kin.join('<br>')], ['Ties', ties.join('<br>')]];
}

export function feudPanel(sim) {
  const T = sim.ties;
  if (!T) return '';
  const feuds = T.list.filter((t) => t.kind === 'vendetta').slice(-6).reverse();
  const weds = T.list.filter((t) => t.kind === 'marriage').slice(-5).reverse();
  if (!feuds.length && !weds.length) return '';
  const P = (id) => sim.folk.people[id];
  return (feuds.length ? `<h4>Blood feuds</h4><ul class="plain">${feuds.map((t) => `<li>${link('folk', t.a, `House of ${P(t.a).house}`)} and ${link('folk', t.b, `House of ${P(t.b).house}`)} <small>${t.killings} dead · ${t.state === 'active' ? 'burning' : esc(t.how || 'ended')}</small></li>`).join('')}</ul>` : '')
    + (weds.length ? `<h4>Recent marriages</h4><ul class="plain">${weds.map((t) => `<li>${link('folk', t.a, fullName(P(t.a)))} and ${link('folk', t.b, fullName(P(t.b)))} <small>year ${t.since}</small></li>`).join('')}</ul>` : '');
}
