// Rites, omens and taboos (stage 28): cards and the lists in the Gods tab.
import { esc, num, link, rows, img } from './html.js';
import { RITES, OMENS } from '../sim/rites.js';
import { personLink } from './folk.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;

export function riteCard(sim, r, historyHtml) {
  const god = sim.gods[r.god], def = RITES[r.domain];
  return head(img({ t: 'badge', sym: 'temple', ring: '#5b45a8' }, 54), def[0][0].toUpperCase() + def[0].slice(1), `Rite of ${esc(god.name)} · ${esc(r.domain)}`)
    + rows([
      ['God', link('god', god.id, `${god.name} ${god.title}`)], ['Season', esc(r.season)], ['Taboo', esc(def[4])],
      ['Kept in all', r.held ? num(r.held) : ''], ['Blessed', r.blessed ? num(r.blessed) : ''], ['Ill omens', r.ill ? num(r.ill) : ''],
      ['Power', god.real === false ? 'Hope only: no god answers' : 'A true god answers'],
    ]) + (historyHtml || '');
}

export function omenCard(sim, o, historyHtml) {
  const god = sim.gods[o.god], realm = sim.realms[o.realm];
  return head(img({ t: 'badge', sym: 'star', ring: o.resolved === 'true' ? '#a83232' : '#8a8a8a' }, 54), `Omen of ${o.rite}`, `Year ${o.year} · ${o.resolved ? (o.resolved === 'true' ? 'came true' : 'passed') : 'still open'}`)
    + rows([
      ['Foretold', esc(OMENS[o.kind].text)], ['Realm', realm ? link('realm', realm.id, realm.name) : ''], ['God', link('god', god.id, `${god.name} ${god.title}`)],
      ['Read by', personLink(sim, o.officiant)], ['Due by', `Year ${o.due}`], ['Settled', o.resolved ? `Year ${o.resolvedYear}` : ''],
    ]) + (historyHtml || '');
}

export function ritesPanel(sim) {
  const R = sim.rites;
  if (!R) return '';
  const held = R.gods.filter((g) => g.held > 0).sort((a, b) => b.held - a.held).slice(0, 10);
  const omens = R.omens.slice(-8).reverse();
  return `<h4>Great rites</h4><ul class="plain">${held.map((g) => `<li>${link('rite', g.god, RITES[g.domain][0])} <small>${esc(sim.gods[g.god].name)} · ${g.held} kept, ${g.ill} ill</small></li>`).join('')}</ul>`
    + (omens.length ? `<h4>Omens</h4><ul class="plain">${omens.map((o) => `<li>${link('omen', o.id, `Omen of ${o.rite}`)} <small>year ${o.year} · ${o.resolved ? (o.resolved === 'true' ? 'came true' : 'passed') : 'open'}</small></li>`).join('')}</ul>` : '');
}
