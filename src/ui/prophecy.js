// Prophecies and sacred beasts (stage 33): the prophecy card and the list in the Gods tab.
import { esc, num, link, rows, img } from './html.js';
import { KINDS } from '../sim/prophecy.js';
import { personLink } from './folk.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;
const STATE = { pending: 'waiting', fulfilled: 'came true', failed: 'came to nothing' };
export const prophecyName = (sim, x) => { const p = sim.folk.people[x.prophet]; return `Prophecy of ${p.name} ${p.house}`; };
export const sacredLine = (sim, b) => { const s = b.sacred != null ? sim.prophecy?.sacred[b.sacred] : null; return s ? `Sacred to the ${esc(sim.religions[s.faith].name)}${s.state === 'slain' ? ' (slain)' : ''}` : ''; };

export function prophecyCard(sim, x, historyHtml) {
  const rel = sim.religions[x.faith], realm = x.subject.realm != null ? sim.realms[x.subject.realm] : null, town = sim.settlements[x.town];
  const truth = x.state === 'pending' ? '' : x.state === 'fulfilled' ? 'Came true' : 'Came to nothing';
  return head(img({ t: 'badge', sym: 'sun', ring: x.state === 'fulfilled' ? '#c9a227' : x.state === 'failed' ? '#8a8a8a' : '#5b45a8' }, 54), prophecyName(sim, x), `${esc(KINDS[x.kind].label)} · ${esc(STATE[x.state])}`)
    + rows([
      ['Prophet', personLink(sim, x.prophet)], ['Foretold', esc(x.text)], ['Said in', link('settlement', town.id, town.name)], ['Faith', esc(rel.name)],
      ['About', realm ? link('realm', realm.id, realm.name) : x.subject.beastName ? esc(x.subject.beastName) : ''], ['Spoken', `Year ${x.made}`], ['Due', `Year ${x.due}`], ['Doubter', x.doubter != null ? personLink(sim, x.doubter) : ''],
      ['Outcome', esc(truth)], ['A true god', sim.gods[rel.god].real === false ? 'No god listens (viewer only)' : x.pushed ? 'leaned on the world' : 'listens'],
    ]) + (historyHtml || '');
}

export function prophecyPanel(sim) {
  const C = sim.prophecy;
  if (!C || !C.list.length) return '';
  const rec = [...C.list].reverse().slice(0, 8);
  const sacred = C.sacred.filter((s) => s.state === 'kept');
  return `<h4>Prophecies</h4><ul class="plain">${rec.map((x) => `<li>${link('prophecy', x.id, prophecyName(sim, x))} <small>${esc(KINDS[x.kind].label)} · year ${x.made} · ${esc(STATE[x.state])}</small></li>`).join('')}</ul>`
    + (sacred.length ? `<h4>Sacred beasts</h4><ul class="plain">${sacred.map((s) => `<li>${link('beast', s.beast, sim.beasts[s.beast].name)} <small>sacred to the ${esc(sim.religions[s.faith].name)} since year ${s.since}</small></li>`).join('')}</ul>` : '');
}
