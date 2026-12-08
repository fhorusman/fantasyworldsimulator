// Holy places, pilgrimage and relics: cards and the lists in the Gods tab (stage 26).
import { esc, num, link, rows, img, swatch } from './html.js';
import { claimSet, relicHolderText } from '../sim/holy.js';
import { personLink } from './folk.js';

const head = (icon, title, sub) => `<header class="card-head">${icon}<div><h3>${esc(title)}</h3><p>${sub}</p></div></header>`;
const realmLink = (sim, id) => { const r = sim.realms[id]; return r ? `${swatch(r.color)}${link('realm', r.id, r.name)}${r.alive ? '' : ' <small>(fallen)</small>'}` : 'No one'; };
const story = (notes) => (notes.length ? `<h4>Its story</h4><ul class="plain">${notes.map((n) => `<li><b>Year ${n.year}.</b> ${esc(n.text)}</li>`).join('')}</ul>` : '');

export function holyCard(sim, site, historyHtml) {
  const god = sim.gods[site.god];
  const claim = [...claimSet(sim, site)].map((i) => sim.religions[i]);
  const relics = sim.holy.relics.filter((r) => !r.ended && r.holder.t === 'site' && r.holder.id === site.id);
  return head(img({ t: 'badge', sym: 'temple', ring: '#5b45a8' }, 54), site.name, `Holy to ${esc(god.name)} · ${esc(site.type.replace(/_/g, ' '))}`)
    + rows([
      ['God', link('god', god.id, `${god.name} ${god.title}`)],
      ['Held holy', esc(site.why)],
      ['Kept by', site.holder != null ? realmLink(sim, site.holder) : 'No realm'],
      ['Keeper', site.keeper != null ? personLink(sim, site.keeper) : ''],
      ['Held holy by', claim.length ? esc(claim.map((r) => r.name).join(', ')) : 'No faith'],
      ['Pilgrims in all', site.pilgrims ? num(site.pilgrims) : ''], ['Great pilgrimages', site.great ? num(site.great) : ''],
      ['Relics kept here', relics.length ? relics.map((r) => link('relic', r.id, r.name)).join(', ') : ''],
    ])
    + story(site.notes) + (historyHtml || '');
}

export function relicCard(sim, r, historyHtml) {
  const god = sim.gods[r.god];
  return head(img({ t: 'badge', sym: 'star', ring: r.real ? '#c99a1e' : '#8a8a8a' }, 54), r.name, `Relic of ${esc(god.name)}${r.ended ? ` · destroyed in year ${r.ended}` : ''}`)
    + rows([
      ['God', link('god', god.id, `${god.name} ${god.title}`)],
      ['Now', esc(relicHolderText(sim, r))],
      ['Truth', r.real ? 'A true relic: the god’s own work' : r.exposed ? `A fake, shown so in year ${r.exposed}` : 'A fake, though most believe it'],
      ['Known since', `Year ${r.since}`], ['Keepers', num(r.owners + 1)],
      ['Made by', r.maker != null && r.exposed ? personLink(sim, r.maker) : ''],
      ['Home', r.home != null ? link('holy', r.home, sim.holy.sites[r.home].name) : ''],
    ])
    + story(r.notes) + (historyHtml || '');
}

// lists for the Gods tab: the true view shows which relics are fake, the people's view does not
export function holyPanel(sim, view = 'true') {
  if (!sim.holy) return '';
  const sites = sim.holy.sites, relics = sim.holy.relics;
  return `<h4>Holy places</h4><ul class="plain">${sites.map((s) => `<li>${link('holy', s.id, s.name)} <small>holy to ${esc(sim.gods[s.god].name)}${s.holder != null ? `, kept by ${esc(sim.realms[s.holder].name)}` : ''}${s.pilgrims ? `, ${num(s.pilgrims)} pilgrims` : ''}</small></li>`).join('')}</ul>`
    + `<h4>Relics</h4><ul class="plain">${relics.map((r) => `<li>${link('relic', r.id, r.name)} <small>${esc(relicHolderText(sim, r))}${view === 'true' && !r.real ? ' · fake' : ''}</small></li>`).join('')}</ul>`;
}
