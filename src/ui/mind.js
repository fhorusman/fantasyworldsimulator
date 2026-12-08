// The mind of a principal, in a sentence or two, with the numbers behind a click. Only reads: a card never makes or
// changes a mind, so looking at a person cannot change the history.
import { FACETS, VALUES, NEEDS, COPING } from '../sim/mind-data.js';
import { esc, cap, meter, num } from './html.js';

const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// the two or three ways in which this temperament stands furthest from the ordinary
export function marked(m) {
  return FACETS.map(([, , low, high], i) => ({ off: Math.abs(m.facets[i] - 50), word: m.facets[i] >= 50 ? high : low }))
    .filter((q) => q.off >= 18).sort((a, b) => b.off - a.off).slice(0, 3).map((q) => q.word);
}
export const prized = (m) => VALUES.map(([, name], i) => ({ name, v: m.values[i] })).sort((a, b) => b.v - a.v).slice(0, 2).map((q) => q.name);

export function prose(m, female, alive = true) {
  const who = female == null ? 'It' : female ? 'She' : 'He';
  const bits = marked(m), nature = bits.length ? cap(listOf(bits)) : 'Of an even temper';
  const values = `${alive ? 'values' : 'valued'} ${listOf(prized(m))}`;
  const hurt = m.thoughts.reduce((a, t) => (t.w < (a?.w ?? -7) ? t : a), null);
  const joy = m.thoughts.reduce((a, t) => (t.w > (a?.w ?? 9) ? t : a), null);
  const heart = hurt && (!joy || -hurt.w >= joy.w) ? `${alive ? 'troubled' : 'was troubled'} by ${hurt.text}` : joy ? `${alive ? 'warmed' : 'was warmed'} by ${joy.text}` : '';
  const dry = NEEDS.map(([, , said], i) => ({ said, v: m.needs[i] })).filter((q) => q.v < 30).sort((a, b) => a.v - b.v)[0];
  return `${nature}; ${values}${heart ? `; ${heart}` : ''}.${alive && dry ? ` ${who} ${dry.said}.` : ''}`;
}

const thought = (t) => `<li><small>Year ${num(t.year)}</small> ${esc(cap(t.text))} <small>${t.w <= -18 ? 'a deep hurt' : t.w < 0 ? 'a hurt' : t.w >= 18 ? 'a great joy' : 'a gladness'}</small></li>`;

export function mindCard(m, { female = null, alive = true, title = 'Mind', strain = true } = {}) {
  if (!m) return '';
  const coping = m.coping ? `<p class="sub">Gave way in year ${num(m.coping.year)}: ${esc(COPING[m.coping.way].label.toLowerCase())}.</p>` : '';
  return `<h4><span class="term" data-tip="mind" tabindex="0">${esc(title)}</span></h4>
    <p class="mindline">${esc(prose(m, female, alive))}</p>
    ${alive ? `<div data-tip="mind-calm">${meter('Contentment', m.calm / 100)}</div>${strain ? `<div data-tip="mind-stress">${meter('Strain', Math.min(1, m.stress / 100))}</div>` : ''}` : ''}
    ${coping}
    ${m.thoughts.length ? `<details data-keep="thoughts"><summary>${alive ? 'On their mind' : 'Last on their mind'} (${m.thoughts.length})</summary><ul class="plain">${m.thoughts.slice().reverse().map(thought).join('')}</ul></details>` : ''}
    <details data-keep="mindnumbers"><summary>Temperament, values and needs</summary>
      <h5 data-tip="mind-facets">Temperament</h5>${FACETS.map(([, name], i) => meter(name, m.facets[i] / 100)).join('')}
      <h5 data-tip="mind-values">Values</h5>${VALUES.map(([, name], i) => meter(cap(name), m.values[i] / 100)).join('')}
      ${alive ? `<h5 data-tip="mind-needs">Needs met</h5>${NEEDS.map(([, name], i) => meter(name, m.needs[i] / 100)).join('')}` : ''}
    </details>`;
}
