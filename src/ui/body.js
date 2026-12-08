// The body of a principal: what it carries, what the years have done, and what others make of it. Only reads.
import { woundsOf, frame, reading, standing, commandOf, regionsOf } from '../sim/body.js';
import { woundWords, GOT, SEVERITY } from '../sim/body-data.js';
import { cultureOf } from '../sim/culture.js';
import { esc, num, cap, meter, link } from './html.js';

const STATE = { fresh: 'still healing', healed: 'healed', scarred: 'a scar', lasting: 'for good' };
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

const row = (w) => `<li><small>Year ${num(w.year)}</small> ${esc(cap(woundWords(w)))}${w.where ? ` <small>at ${esc(w.where)}</small>` : ''}
  <small>${w.change ? '' : `${SEVERITY[w.sev].toLowerCase()}, `}got ${esc(GOT[w.got].said)} · ${STATE[w.state]}${w.hidden ? ', kept hidden' : ''}${w.made ? ` · wears ${esc(w.made)}` : ''}</small></li>`;

// where the person is honoured and where mocked, with the reason
function readings(sim, c) {
  const marked = woundsOf(c).filter((w) => w.sev >= 2 || w.change);
  if (!marked.length) return '';
  const seen = sim.aliveRealms().filter((r) => r.race !== 'undead').map((r) => {
    const culture = cultureOf(sim, r.id), s = standing(sim, c, culture);
    const all = marked.map((w) => reading(sim, c, w, culture));
    return { r, net: s.awe - s.scorn, up: all.flatMap((q) => q.up), down: all.flatMap((q) => q.down) };
  });
  const home = seen.find((q) => q.r.id === c.realm), abroad = seen.filter((q) => q !== home);
  const say = (q, key) => { const why = [...new Set(q[key])].slice(0, 2); return `${link('realm', q.r.id, q.r.name)}${why.length ? ` <small>(${esc(listOf(why))})</small>` : ''}`; };
  const best = abroad.filter((q) => q.net > 0.12).sort((a, b) => b.net - a.net).slice(0, 2);
  const worst = abroad.filter((q) => q.net < -0.12).sort((a, b) => a.net - b.net).slice(0, 2);
  const own = !home ? '' : home.net > 0.12 ? 'Their own people honour them for it.' : home.net < -0.12 ? 'Their own people think the less of them for it.' : 'Their own people make little of it.';
  return `<div data-tip="body-reading"><p class="sub">${own}</p>${best.length ? `<p class="sub">Honoured by ${best.map((q) => say(q, 'up')).join('; ')}</p>` : ''}${worst.length ? `<p class="sub">Mocked or feared in ${worst.map((q) => say(q, 'down')).join('; ')}</p>` : ''}</div>`;
}

export function bodyCard(sim, c) {
  if (!c || !sim.body || (!c.mind && !c.body)) return '';
  const list = woundsOf(c), f = frame(sim, c), b = c.body;
  const kept = list.filter((w) => w.state !== 'healed');
  const line = kept.length ? `${cap(listOf(kept.slice(-3).reverse().map(woundWords)))}.` : 'Whole and unmarked.';
  return `<h4><span class="term" data-tip="body" tabindex="0">Body</span></h4>
    <p class="bodyline">${esc(line)}</p>
    ${b?.battles ? `<p class="sub" data-tip="body-command">Has commanded in ${num(b.battles)} battle${b.battles === 1 ? '' : 's'}, winning ${num(b.won)}.</p>` : ''}
    ${c.alive ? readings(sim, c) : ''}
    ${list.length ? `<details data-keep="wounds"><summary>Wounds and changes (${list.length})</summary><ul class="plain">${list.slice().reverse().map(row).join('')}</ul></details>` : ''}
    <details data-keep="frame"><summary><span data-tip="body-age">Strength and health</span></summary>
      ${meter('Strength', f.strength)}${meter('Vigour', f.vigour)}${meter('Agility', f.agility)}${meter('Senses', f.senses)}${meter('Command', Math.min(1, commandOf(sim, c)))}
      <p class="sub" data-tip="body-regions">Parts that can be hurt: ${esc(listOf(regionsOf(c.race)))}.</p>
    </details>`;
}

export const marksList = (s) => (s.marks?.length ? `<h4><span class="term" data-tip="body-marks" tabindex="0">Marks it keeps</span></h4><ul class="plain">${s.marks.map((m) => `<li><small>Year ${num(m.year)}</small> On the ${esc(m.region)}, from ${link('person', m.ch, m.by)}</li>`).join('')}</ul>` : '');

export const brief = (c) => { const w = woundsOf(c).filter((q) => q.sev === 3 || q.change).at(-1); return w ? woundWords(w) : c.body?.battles ? `${c.body.battles} battle${c.body.battles === 1 ? '' : 's'}` : ''; };
