// What the cards and the journal say about cohesion: pieces of a realm, roads, tunnels, hubs and rivers.
import { CATS } from '../sim/defs.js';
import { roadWord } from '../sim/roads.js';
import { esc, num, link, rows, meter, table } from './html.js';

const SEAL = (sym) => ({ t: 'seal', sym, color: CATS.economy.color });
const name = (sim, id) => esc(sim.settlements[id].name);
const span = (p) => `${num(p.nodes.length * 40)} km${p.tunnels ? `, ${p.tunnels} tunnel${p.tunnels > 1 ? 's' : ''}` : ''}`;

// ---- a realm: does it hold together? ---------------------------------------------------------------
export function unionCard(sim, r) {
  const info = sim.union?.by.get(r.id);
  const mine = (sim.roads || []).filter((p) => p.realm === r.id && p.state !== 'lost');
  if (!info || (!info.scattered && !mine.length)) return '';
  const apart = info.clusters.filter((c) => !c.core).sort((a, b) => b.pop - a.pop);
  const hubs = sim.placesOf(r).filter((s) => s.hub);
  return `<h4>Holding together</h4>${meter('Cut off from the core', Math.min(1, info.share))}`
    + rows([
      ['Pieces', info.scattered ? `${info.clusters.length} pieces; ${num(info.detached)} place${info.detached === 1 ? '' : 's'} cut off from the capital` : 'One piece'],
      ['Cut off', apart.slice(0, 5).map((c) => `${c.places.slice(0, 2).map((i) => link('settlement', i, sim.settlements[i].name)).join(', ')}${c.places.length > 2 ? ` and ${c.places.length - 2} more` : ''} <small>${c.years} years</small>`).join(' · ')],
      ['Hubs', hubs.slice(0, 6).map((s) => link('settlement', s.id, s.name)).join(' · ')],
    ])
    + (mine.length ? `<details><summary>Roads (${mine.length})</summary>${table('', ['Road', 'Length', 'State'], mine.slice(-10).map((p) => [{ html: `${name(sim, p.a)} to ${name(sim, p.b)}` }, span(p), p.state === 'building' ? `${Math.round((p.done / p.steps.length) * 100)}% built` : roadWord(p)]))}</details>` : '');
}

// ---- a place: apart, or a hub -----------------------------------------------------------------------
export function unionRow(sim, s) {
  if (s.state !== 'alive') return '';
  const items = [
    ['Cut off from the realm', s.detached >= 1 ? `${num(s.detached)} year${s.detached === 1 ? '' : 's'}${s.detached >= 3 ? ': unrest and lost taxes grow' : ''}` : ''],
    ['Hub', s.hub ? `Since year ${s.hub}; a way-station on its realm’s roads` : ''],
  ];
  return items.some((x) => x[1]) ? rows(items) : '';
}

// ---- the journal ---------------------------------------------------------------------------------
export function unionMatters(sim) {
  const out = [];
  for (const p of sim.roads || []) {
    if (p.state !== 'building') continue;
    const realm = sim.realms[p.realm];
    out.push({
      key: `road:${p.id}`, group: 'Joining the realm', scope: `realm:${p.realm}`, title: `The road from ${sim.settlements[p.a].name} to ${sim.settlements[p.b].name}`, icon: SEAL('tower'),
      status: `${Math.round((p.done / p.steps.length) * 100)}% built · ${num(p.spent)} crowns spent`, ids: [p.event], show: p.event,
      body: `<p>${link('realm', realm.id, realm.name)} is joining a piece of its lands to the core by a road of ${span(p)}. Work began in year ${p.start}${p.stalled ? `, and has waited ${p.stalled} year${p.stalled === 1 ? '' : 's'} for money` : ''}.</p>`,
    });
  }
  return out;
}
