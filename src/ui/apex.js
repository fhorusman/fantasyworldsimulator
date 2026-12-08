// What the cards and the journal say about the great beasts: temperament, what it wants, who knows of it,
// rampages, hostages, curses, bewitched rulers and the deals made over it.
import { CATS, APEX, NATURES, DEEDS } from '../sim/defs.js';
import { CELL } from '../gen/constants.js';
import { knowsOf, legendary } from '../sim/apex.js';
import { fullName } from '../sim/realms.js';
import { sacredLine } from './prophecy.js';
import { esc, num, link, rows, img, meter } from './html.js';

const SEAL = (sym) => ({ t: 'seal', sym, color: CATS.monster.color });
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const knownBy = (sim, b) => sim.aliveRealms().filter((r) => knowsOf(sim, r, b));

// the card of one beast (the history list is added by the caller)
export function beastCard(sim, b) {
  const def = APEX[b.kind];
  const known = knownBy(sim, b);
  const r = b.rampage;
  const held = (b.captives || []).map((i) => sim.chars[i]).filter((k) => k.alive);
  const cursed = sim.cursed.map((i) => sim.chars[i]).filter((k) => k.cursed?.by === b.id);
  const thralls = (b.thralls || []).filter((t) => !t.over);
  const age = (b.alive ? sim.year : sim.events[b.slainEvent]?.year ?? sim.year) - b.born;
  const tint = { dragon: '#b32a1a', frostwyrm: '#3f86b8', kraken: '#5a3a8a', behemoth: '#6a4a2a', tyrant: '#b07a2a', hydra: '#3f7a4a' }[b.kind];
  return `<header class="card-head">${img({ t: 'badge', sym: b.kind, ring: '#8a1f14', ...(tint ? { tint } : {}) }, 54)}<div><h3>${esc(b.name)}</h3><p>${esc(b.label)}${b.alive ? '' : b.rebirth ? ` · slain, due to return in year ${b.rebirth}` : ' · slain'}</p></div></header>`
    + rows([
      ['Age', `${num(age)} years`],
      ['Might', `${num(b.power)}${b.alive && legendary(b) ? ' <small>beyond its potential: it grows with the realms that can reach it</small>' : b.alive && b.power < b.maxPower * 0.99 ? ` <small>still growing toward ${num(b.maxPower)}</small>` : ''}`],
      ['Temperament', `${esc(NATURES[b.nature].label)} <small>${esc(NATURES[b.nature].text)}</small>`],
      ['Wants', esc(def.wants || '')],
      ['Feeds on', esc(listOf(b.desire.map((d) => DEEDS[d])))],
      ['Territory', b.alive ? `${num(b.radius * CELL)} km around its lair` : ''],
      ['Hoard', `${num(b.hoard)} crowns`], ['Raids', num(b.raids)],
      ['Tails', def.bewitches ? `${b.tails} of nine` : ''],
      ['Bewitching', thralls.length ? listOf(thralls.map((t) => link('realm', t.realm, sim.realms[t.realm].name))) : ''],
      ['Hostages', held.length ? held.map((k) => `${esc(fullName(k))} <small>of ${esc(sim.realms[k.kidnapped.realm].name)}, held since year ${k.kidnapped.year}</small>`).join('<br>') : ''],
      ['Under its curse', cursed.length ? esc(listOf(cursed.map((k) => fullName(k)))) : ''],
      ['Relics in its eyrie', b.relics?.length ? esc(listOf(b.relics.map((i) => sim.artifacts[i].name))) : ''],
      ['Rampage', r ? `Since year ${r.start}: ${r.queue.length} place${r.queue.length === 1 ? '' : 's'} still in its path` : ''],
      ['Known to', b.alive ? (known.length ? `${known.length} realm${known.length === 1 ? '' : 's'}: ${known.slice(0, 5).map((q) => link('realm', q.id, q.name)).join(', ')}${known.length > 5 ? ' …' : ''}` : 'No realm has a report of it') : ''],
      ['Sacred', sacredLine(sim, b)], ['Slain by', b.alive ? '' : esc(b.slainBy || 'unknown')], ['Lair', esc(sim.placeName(b.cell))],
    ]);
}

// the great beasts a realm knows, and the deals it has made over them
export function apexCard(sim, r) {
  const known = Object.keys(r.knows || {}).map((i) => sim.beasts[i]).filter((b) => b.alive && knowsOf(sim, r, b));
  const pacts = sim.pacts.filter((p) => p.active && (p.payer === r.id || p.keeper === r.id));
  const lore = Object.keys(r.nianLore || {}).length;
  const thrall = sim.beasts.flatMap((b) => (b.thralls || []).filter((t) => !t.over && t.realm === r.id).map((t) => ({ b, t })));
  const goaded = sim.plots.filter((p) => p.by === r.id && p.exposed);
  if (!known.length && !pacts.length && !lore && !thrall.length && !goaded.length) return '';
  return `<h4>Great beasts</h4>${rows([
    ['Known beasts', known.length ? known.map((b) => link('beast', b.id, b.name)).join(', ') : ''],
    ['Deals', pacts.length ? pacts.map((p) => { const b = sim.beasts[p.beast]; const other = sim.realms[p.payer === r.id ? p.keeper : p.payer]; return `${p.payer === r.id ? 'Pays' : 'Paid by'} ${link('realm', other.id, other.name)} ${p.kind === 'hunt' ? 'to hunt' : 'for protection from'} ${link('beast', b.id, b.name)} <small>${p.kind === 'hunt' ? 'once' : `${num(p.price)} crowns a year`}</small>`; }).join('<br>') : ''],
    ['Bewitched', thrall.length ? thrall.map(({ b }) => `By ${link('beast', b.id, b.name)}`).join(', ') : ''],
    ['Fear of the Nian', lore ? 'Knows its weakness: fire, noise and red' : ''],
    ['Caught goading', goaded.length ? goaded.map((p) => link('beast', p.beast, sim.beasts[p.beast].name)).join(', ') : ''],
  ])}`;
}

// ongoing matters for the journal
export function apexMatters(sim) {
  const out = [];
  for (const b of sim.beasts) {
    if (!b.alive) continue;
    const r = b.rampage;
    if (r) out.push({ key: `rampage:${b.id}`, group: 'Great beasts', scope: `beast:${b.id}`, title: `The rampage of ${b.name}`, icon: SEAL(b.kind), status: `${r.queue.length} place${r.queue.length === 1 ? '' : 's'} still in its path`, ids: b.history, show: b.lastEvent,
      body: `<p>${link('beast', b.id, b.name)} strikes the places around its lair, nearest first, whatever their realm.${r.by != null && (r.kind === 'hunt' || r.plot?.exposed) ? ` It was roused by ${link('realm', r.by, sim.realms[r.by].name)}.` : ''}</p>` });
    for (const id of b.captives || []) {
      const k = sim.chars[id];
      if (k.alive && k.kidnapped) out.push({ key: `hostage:${id}`, group: 'Great beasts', scope: `realm:${k.kidnapped.realm}`, title: `${fullName(k)} is held by ${b.name}`, icon: SEAL(b.kind), status: `Held ${sim.year - k.kidnapped.year} year${sim.year - k.kidnapped.year === 1 ? '' : 's'}`, ids: b.history, show: b.lastEvent, body: `<p>${link('realm', k.kidnapped.realm, sim.realms[k.kidnapped.realm].name)} wants a hero to bring ${k.female ? 'her' : 'him'} home from ${link('beast', b.id, b.name)}.</p>` });
    }
    for (const t of (b.thralls || []).filter((x) => !x.over)) {
      const realm = sim.realms[t.realm];
      out.push({ key: `thrall:${b.id}:${t.realm}`, group: 'Great beasts', scope: `realm:${t.realm}`, title: `${realm.name} under a spell`, icon: SEAL(b.kind), status: `Since year ${t.year}`, ids: b.history, show: b.lastEvent, body: `<p>${link('beast', b.id, b.name)} has bewitched ${esc(fullName(sim.chars[t.ruler]))}. The court bleeds gold and the realm drifts toward ruin.</p>` });
    }
  }
  for (const p of sim.pacts) {
    if (!p.active) continue;
    const b = sim.beasts[p.beast], W = sim.realms[p.payer], K = sim.realms[p.keeper];
    out.push({ key: `pact:${p.id}`, group: 'Great beasts', scope: `beast:${b.id}`, title: p.kind === 'hunt' ? `${W.name} wants ${b.name} hunted` : `${K.name} guards ${W.name} from ${b.name}`, icon: SEAL(b.kind), status: p.kind === 'hunt' ? `Paid ${num(p.price)} crowns, due by year ${p.due}` : `${num(p.price)} crowns a year · since year ${p.since}`, ids: [p.event], show: p.event,
      body: `<p>${link('realm', W.id, W.name)} pays ${link('realm', K.id, K.name)} ${p.kind === 'hunt' ? 'to destroy' : 'for protection from'} ${link('beast', b.id, b.name)}.</p>` });
  }
  return out;
}
