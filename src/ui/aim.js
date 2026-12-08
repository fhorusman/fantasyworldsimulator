// What a principal wants, the peoples a hero has met, and the sovereign's heart. Only reads.
import { AIMS, SIN_FEARS } from '../sim/aim-data.js';
import { RECEPTIONS, fameIn } from '../sim/abroad.js';
import { livingCultures } from '../sim/culture.js';
import { VALUES } from '../sim/mind-data.js';
import { SAYINGS } from '../sim/culture-data.js';
import { cultureLink } from './culture.js';
import { esc, cap, num, meter, link } from './html.js';

const ENDED = { done: 'Reached', lost: 'Lost', unfinished: 'Left unfinished' };
const VALUE = Object.fromEntries(VALUES);

export function aimCard(sim, c) {
  const a = c?.aim;
  if (!a) return '';
  const A = AIMS[a.key], q = c.mage;
  const aim = a.key === 'avenge' && sim.realms[a.foe] ? `${A.wants} done by ${link('realm', a.foe, sim.realms[a.foe].name)}` : a.key === 'rival' && sim.chars[a.rival] ? `to outlive and outshine ${link('person', a.rival, `${sim.chars[a.rival].name} ${sim.chars[a.rival].house}`)}` : esc(A.wants);
  const state = a.state === 'open' ? meter('How far', a.progress) : `<p class="sub">${ENDED[a.state]} in year ${num(a.ended)}.</p>`;
  const works = q?.works?.length ? `<p class="sub">Works brought off: ${q.works.map((w) => `${esc(AIMS[w.key].label.toLowerCase())} (year ${num(w.year)})`).join(', ')}.</p>` : '';
  return `<h4><span class="term" data-tip="aim" tabindex="0">Life’s aim</span></h4>
    <p class="aimline">${a.state === 'open' ? 'Wants' : 'Wanted'} ${aim}.</p>
    ${state}${q?.obsessed ? '<p class="sub" data-tip="aim-obsessed">Obsessed: can think of nothing else.</p>' : ''}${works}`;
}

// the peoples met on the road, and what the living cultures make of the name
export function metCard(sim, h) {
  const met = h.met || [];
  const heard = livingCultures(sim).map((c) => ({ c, ...fameIn(sim, h, c) })).sort((a, b) => b.score - a.score);
  const say = (q) => `${cultureLink(q.c)}${q.why.length ? ` <small>(${esc(q.why.join(', '))})</small>` : ''}`;
  const best = heard.filter((q) => q.score > 0.15).slice(0, 2), worst = heard.filter((q) => q.score < -0.15).slice(-2).reverse();
  const rows = met.map((m) => {
    const c = sim.culture.list[m.culture], town = sim.settlements[m.place];
    const learned = m.learned ? ` · came to value ${esc(VALUE[m.learned.value])} ${m.learned.up ? 'more' : 'less'}` : '';
    return `<li><small>Year ${num(m.year)}</small> ${town ? link('settlement', town.id, town.name) : ''}, ${cultureLink(c)}: ${esc(RECEPTIONS[m.how])}
      <small>${esc(m.why.join(', '))}${learned}${m.gave ? ` · left behind “${esc(SAYINGS[m.gave][2])}”` : ''}</small></li>`;
  }).join('');
  if (!met.length && !best.length && !worst.length) return '';
  return `<h4><span class="term" data-tip="abroad" tabindex="0">Among other peoples</span></h4>
    ${best.length ? `<p class="sub" data-tip="abroad-fame">Praised by ${best.map(say).join('; ')}</p>` : ''}
    ${worst.length ? `<p class="sub" data-tip="abroad-fame">Ill spoken of by ${worst.map(say).join('; ')}</p>` : ''}
    ${met.length ? `<details data-keep="met"><summary>Cultures met (${met.length})</summary><ul class="plain">${rows}</ul></details>` : ''}`;
}

const TEMPER = { rash: 'A long war without a win has made it rash.', careless: 'Easy wins have made it careless.' };

export function heartCard(sim, s) {
  if (!s.sin || !s.aim) return '';
  const a = s.aim, A = AIMS[a.key], m = s.mind;
  const grudges = (s.marks || []).slice(-3).map((q) => link('person', q.ch, q.by));
  const memory = m?.thoughts.slice(-3).reverse().map((t) => t.text) || [];
  return `<h4><span class="term" data-tip="aim-sovereign" tabindex="0">Its heart</span></h4>
    <p class="aimline">${a.state === 'open' ? 'It wants' : 'It wanted'} ${esc(A.wants.replace(/\bits\b/, 'its'))}. It fears ${esc(SIN_FEARS[s.sin])}.</p>
    ${a.state === 'open' ? meter('How far', a.progress) : `<p class="sub">${ENDED[a.state]} in year ${num(a.ended)}.</p>`}
    ${memory.length ? `<p class="sub">It remembers ${esc(memory.join('; '))}.</p>` : ''}
    ${grudges.length ? `<p class="sub">It has not forgiven ${grudges.join(', ')}.</p>` : ''}
    ${s.alive && s.temper ? `<p class="sub">${TEMPER[s.temper]}</p>` : ''}`;
}
