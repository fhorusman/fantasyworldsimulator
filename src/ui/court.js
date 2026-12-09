// The part of a realm's card that shows who rules it.
import { songsAboutCard } from './song.js';
import { aimCard } from './aim.js';
import { bodyCard, brief } from './body.js';
import { mindCard } from './mind.js';
import { TRAITS, CREEDS, MOODS, ATTRS } from '../sim/traits.js';
import { canBeForced, cripple } from '../sim/rulers.js';
import { ruledByStrength } from '../sim/tribal.js';
import { esc, num, cap, meter, rows, link } from './html.js';
import { fullName } from '../sim/realms.js';

// a sign as well as a colour tells the kind apart
const SIGN = { good: '+', mixed: '±', bad: '−' };
const ORDER = { good: 0, mixed: 1, bad: 2 };
const chip = (k) => { const t = TRAITS[k]; return `<span class="trait ${t.kind}" data-tip="tr-${k}" tabindex="0"><i aria-hidden="true">${SIGN[t.kind]}</i>${esc(t.label)}</span>`; };
const sorted = (c) => c.traits.slice().sort((a, b) => ORDER[TRAITS[a].kind] - ORDER[TRAITS[b].kind]);

export const characterTags = (c) => (c.traits?.length ? `<span class="tags traits small">${sorted(c).map(chip).join('')}</span>` : '');

export function fateOf(c, reigning) {
  if (!c.alive) return `${cap(c.cause || 'died')} (year ${c.died})`;
  if (reigning) return c.council ? 'Reigning, under a council' : 'Reigning';
  return c.role === 'abdicated' ? 'Abdicated' : c.role === 'deposed' ? 'Deposed' : c.role === 'exile' ? 'In exile' : 'Living';
}

const PREVIEW = 6;
const generals = (sim, realm) => {
  const list = realm.generals.map((i) => sim.chars[i]).filter((g) => g.alive).slice(0, 8);
  return list.length ? rows([['Generals', list.map((g) => `${link('person', g.id, fullName(g))}${brief(g) ? ` <small>${esc(brief(g))}</small>` : ''}`).join(', ')]]) : '';
};
export function courtCard(sim, realm, c, eventRow) {
  if (!c.traits) return '';
  const record = c.record.slice().reverse().map((i) => sim.events[i]);
  const shaky = !c.council && canBeForced(realm) && cripple(c) >= 3.2;
  const tip = (id, text) => `<span class="term" data-tip="${id}" tabindex="0">${esc(text)}</span>`;
  return `<h4>The ruler</h4>
    ${c.traits.length ? `<p class="tags traits">${sorted(c).map(chip).join('')}</p>` : '<p class="empty">No trait stands out.</p>'}
    ${rows([
      ['House', c.epithet ? esc(c.house) : ''],
      ['Belief', `${tip(`creed-${c.creed}`, CREEDS[c.creed].label)} <small>“${esc(CREEDS[c.creed].motto)}”</small>`],
      ['Disposition', `${tip(`mood-${c.mood}`, MOODS[c.mood].label)} <small>since year ${num(c.moodSince)}</small>`],
      ['Nickname', c.epithet ? `${esc(cap(c.epithet.text))} <small>for ${esc(c.epithet.why)}</small>` : ''],
      ['Standing', c.council ? tip('council', 'A council rules in their name') : shaky ? (ruledByStrength(realm) ? tip('challenge', 'Faults that may bring a challenge') : tip('abdication', 'Faults that may cost them the throne')) : ''],
    ])}
    <div data-tip="stress">${meter('Strain', Math.min(1, c.stress / 100))}</div>
    ${mindCard(c.mind, { female: c.female, strain: false })}
    ${aimCard(sim, c)}
    ${songsAboutCard(sim, c.id)}
    ${bodyCard(sim, c)}
    ${generals(sim, realm)}
    <details data-keep="talents"><summary>Talents</summary>${ATTRS.map((k) => meter(cap(k), c[k])).join('')}</details>
    ${record.length ? `<details data-keep="reign"><summary>This reign in the chronicle (${record.length})</summary><div class="evs">${record.slice(0, PREVIEW).map((e) => eventRow(e, { snippet: false })).join('')}</div>${record.length > PREVIEW ? `<p class="sub">Older entries are in the realm’s chronicle below.</p>` : ''}</details>` : ''}`;
}
