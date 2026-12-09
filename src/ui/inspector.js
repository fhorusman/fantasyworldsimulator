// Detail cards for anything that can be clicked.
import { GOVS, RACES, TIERS, CATS, tierName } from '../sim/defs.js';
import { said } from './view.js';
import { fullName, titleFor } from '../sim/realms.js';
import { soldiersOf } from '../sim/war.js';
import { cover, coverWord, stretchWord, postings, militia, STANDS, ROOT_POP, ROOT_YEARS, OVERSTRETCHED } from '../sim/frontiers.js';
import { BERTHS } from '../sim/logistics.js';
import { opinion } from '../sim/diplomacy.js';
import { RESOURCES, describeCell } from '../gen/features.js';
import { CELL } from '../gen/constants.js';
import { ruledByStrength, might, championName } from '../sim/tribal.js';
import { CAUSES } from '../sim/causes.js';
import { TAXES, INCOME, OUTGO, worksOf, prudence, lavishness, prudenceWord, lavishWord, creditLimit } from '../sim/finance.js';
import { GROUPS, agesOf } from '../sim/demography.js';
import { natureLine } from '../sim/peoples.js';
import { craftCard, mageCard, outputRow } from './arcana.js';
import { goodsRow, tradeCard } from './trade.js';
import { bandCard, lawCard, lawRow } from './lawless.js';
import { beastCard, apexCard } from './apex.js';
import { unionCard, unionRow } from './union.js';
import { GREAT, STATUS, statusOf } from '../sim/wonders.js';
import { notable } from '../sim/notable.js';
import { sovereignCard, heroCard, demonCard, sovereignOf, castleCard, frontCard, frontOf } from './demon.js';
import { courtCard, characterTags, fateOf } from './court.js';
import { storyOf, warOf } from './story.js';
import { storyCard, storyButton, realmStories, sceneHtml, isFollowed } from './storyview.js';
import { settlementSpec, eventSpec, resourceSpec, poiSpec } from '../render/icons.js';
import { townLayout, townRadius } from '../render/detail.js';
import { esc, num, cap, img, link, swatch, rows, table, meter } from './html.js';
import { sexIcon, useWorld, withRulers } from './people.js';
import { personCard, timelineOf } from './legends.js';
import { holyCard, relicCard } from './holy.js';
import { folkCard, orderCard } from './folk.js';
import { handCard, handLink } from './hands.js';
import { riteCard, omenCard } from './rites.js';
import { creedCard } from './creed.js';
import { cultCard } from './cults.js';
import { saintCard } from './saints.js';
import { prophecyCard } from './prophecy.js';
import { outerCard, ageCard } from './outer.js';
import { cultureCard, realmCulture, cultureLink, townsOf } from './culture.js';
import { townCulture } from '../sim/culture.js';
import { songCard } from './song.js';

const about = (e) => ({ year: e.year, realms: e.realms, hands: e.hands });
export const eventRow = (e, { snippet = true } = {}) => `<button type="button" class="ev" data-go="event:${e.id}">${img(eventSpec(e), 26)}<span><b>${withRulers(e.title, about(e))}</b><small>Year ${e.year} · ${esc(CATS[e.cat].label)}</small>${snippet ? `<span class="snip">${withRulers(said(e), about(e))}</span>` : ''}</span></button>`;

// the latest few records; the rest are read page by page in the chronicle
const PREVIEW = 8;
function history(sim, ids, scope, title = 'Chronicle') {
  const list = [...new Set(ids)].map((i) => sim.events[i]).filter(Boolean).sort((a, b) => b.id - a.id);
  if (!list.length) return '';
  return `<h4>${esc(title)}</h4><div class="evs">${list.slice(0, PREVIEW).map((e) => eventRow(e, { snippet: false })).join('')}</div>${list.length > PREVIEW ? `<button type="button" class="btn wide" data-chron="scope" data-scope="${scope}">Read older entries (${num(list.length - PREVIEW)} more)</button>` : ''}`;
}

const header = (icon, title, sub, head = esc(title)) => `<header class="card-head">${icon}<div><h3>${head}</h3><p>${sub}</p></div></header>`;
const realmLink = (sim, id) => { const r = sim.realms[id]; return r ? `${swatch(r.color)}${link('realm', r.id, r.name)}${r.alive ? '' : ' <small>(fallen)</small>'}` : 'None'; };
const townLink = (sim, id) => { const s = sim.settlements[id]; return s ? link('settlement', s.id, s.name) : ''; };
const godOf = (sim, relId) => { const r = sim.religions[relId]; return r ? `${link('god', r.god, r.name)}` : ''; };

function settlement(sim, s) {
  const realm = sim.realms[s.realm];
  const gone = s.state !== 'alive';
  const status = s.state === 'ruin' ? `Ruins since year ${s.stateYear}` : s.state === 'gone' ? `Erased from the map in year ${s.stateYear}` : `${s.capital ? 'Capital ' : ''}${tierName(s)} of the ${RACES[s.race].name}`;
  const L = s.state !== 'gone' ? townLayout(sim.world, sim, s) : null;
  return header(img(settlementSpec(s, null, sim), 54), s.name, esc(status))
    + (s.state !== 'gone' ? '<div class="actions"><button type="button" class="btn" data-act="street">Street view</button></div>' : '')
    + rows([
      [gone ? 'Last held by' : 'Realm', realmLink(sim, s.realm)],
      [gone ? 'Cause' : '', gone ? esc(cap(s.cause)) : ''],
      ['Population', gone ? '' : num(s.pop)], ['People', RACES[s.race].name], ['Faith', gone ? '' : godOf(sim, s.religion)],
      ['Culture', !gone && townCulture(sim, s.id) ? cultureLink(townCulture(sim, s.id)) : ''],
      ['Under foreign ways', !gone && s.foreign?.realm === s.realm ? `Since year ${s.foreign.since}${s.pressed != null && sim.year - s.pressed < 15 ? ' <small>(its customs forbidden)</small>' : ''}` : ''],
      ['Also called', esc((sim.nicknames?.get(s.id) || []).join(', '))],
      ['Founded', `Year ${s.founded}${s.founder ? ` by ${esc(s.founder)}` : ''}`],
      ['Walls', gone ? '' : ['None', 'Palisade', 'Stone walls', 'Great walls'][Math.min(3, s.walls)]],
      ['Public works', gone ? '' : worksOf(s).join(', ')],
      ['Harbour', !gone && s.port ? 'Yes' : ''],
      ['Wonders', s.wonders.filter((i) => sim.wonders[i].alive).map((i) => link('wonder', i, sim.wonders[i].name) + (sim.wonders[i].damaged ? ' <small>damaged</small>' : '')).join(', ')],
      ['Ruled by', !gone && s.capital && realm.alive ? withRulers(sim.rulerTitle(realm)) : ''],
    ])
    + (gone ? '' : meter('Unrest', s.unrest / 100) + meter('Food stores', Math.min(1, s.stores)) + meter('Damage', Math.min(1, s.damage)))
    + (gone || s.race === 'undead' ? '' : `<h4>Age groups</h4>${ageMeters(agesOf(s))}<p class="sub">${num(s.pop * agesOf(s)[1])} of working age${s.race !== sim.realms[s.realm].race ? ` · ruled by another people, so restless` : ''}</p>`)
    + outputRow(sim, s)
    + goodsRow(sim, s)
    + lawRow(sim, s)
    + unionRow(sim, s)
    + (gone || !s.need ? '' : watchCard(sim, s))
    + (L && !gone ? `<h4>Notable places</h4><p class="tags">${L.notable.map((n) => `<span>${esc(n.name)}</span>`).join('')}</p>` : '')
    + history(sim, s.history, `settlement:${s.id}`);
}

// the soldiers of one place, and the pioneers' progress if it is still a post
function watchCard(sim, s) {
  const post = s.type === 'post';
  const rooting = post ? Math.min(s.pop / ROOT_POP, (sim.year - s.postAt) / ROOT_YEARS, 1) : 0;
  return '<h4>Garrison</h4>' + rows([
    ['Soldiers on watch', num(s.garrison)], ['Soldiers needed', num(s.need)], ['Watch', coverWord(cover(s))],
    ['Militia', s.race === 'undead' ? '' : num(militia(s))],
    ['Stands', `${STANDS[s.stand] || 'Heartland'}${s.foe != null && sim.realms[s.foe]?.alive ? `, facing ${realmLink(sim, s.foe)}` : ''}`],
  ])
    + (s.postAt != null ? `<h4>Pioneers</h4>${rows([
      ['Claimed for', esc(cap(s.claim || ''))], ['Set out from', s.home != null ? townLink(sim, s.home) : ''], ['Pioneers who came', num(s.came)],
      [post ? 'Post since' : 'Took root', `Year ${post ? s.postAt : s.rootedAt ?? s.postAt}`],
      ['Takes root', post ? `At ${num(ROOT_POP)} people, no sooner than year ${s.postAt + ROOT_YEARS}` : ''],
    ])}${post ? meter('Taking root', rooting) : ''}` : '');
}

// the realm's purse: what came in and went out last year, and how the court keeps it
function treasuryCard(sim, r) {
  if (r.race === 'undead' || !r.book) return '';
  const b = r.book, row = (names, o) => Object.entries(o).filter(([, v]) => v >= 0.5).sort((x, y) => y[1] - x[1]).map(([k, v]) => [names[k] || k, num(v)]);
  const ins = row(INCOME, b.in), outs = row(OUTGO, b.out);
  const tin = Object.entries(b.in).filter(([k]) => k !== 'loans').reduce((a, [, v]) => a + v, 0), tout = Object.values(b.out).reduce((a, v) => a + v, 0);
  const lim = creditLimit(r);
  const captives = (sim.captives || []).map((i) => sim.chars[i]).filter((c) => c.captive && (c.captive.by === r.id || c.captive.from === r.id));
  return '<h4>Treasury</h4>' + `<p class="sub">${r.broke ? '<b class="warn">The treasury is empty and bills go unpaid.</b> ' : ''}Year ${b.year}: ${num(tin)} crowns came in and ${num(tout)} went out.</p>`
    + rows([
      ['Taxes', `${TAXES[r.tax ?? 1].label}: ${esc(TAXES[r.tax ?? 1].text)}`],
      ['Debts', r.debt >= 1 ? `${num(r.debt)} crowns${!lim ? '' : r.debt > lim ? `, more than the ${num(lim)} lenders would now allow` : `; lenders allow up to ${num(lim)}`}` : ''],
      ['Lenders', r.defaulted != null && lim === 0 ? `None since the default of year ${r.defaulted}` : ''],
      ['Prices', `${Math.round((r.price || 1) * 100)}% of the usual${(r.debased || 0) > sim.year ? ', coin debased' : ''}`],
      ['Under arms', `${Math.round((r.levy ?? 1) * 100)}% of the usual levy`],
      ['Keeps the purse', sim.ruler(r)?.traits ? `${prudenceWord(prudence(sim, r))} and ${lavishWord(lavishness(sim, r)).toLowerCase()}` : ''],
      ['Carried off as slaves', r.enslaved ? `${num(r.enslaved)} people in all` : ''],
      ['Prisoners', captives.map((c) => `${esc(fullName(c))} (${c.captive.by === r.id ? `held from ${esc(sim.realms[c.captive.from].name)}` : `held by ${esc(sim.realms[c.captive.by].name)}`})`).join(', ')],
    ])
    + `<details><summary>Last year’s accounts</summary>${table('Income', ['Source', 'Crowns'], ins)}${table('Spending', ['On', 'Crowns'], outs)}</details>`;
}

// where a realm's soldiers stand
function armyCard(sim, r, places) {
  const p = postings(sim, r), army = Math.max(1, r.soldiers);
  const lines = [['In the field', p.field], ['Fortresses', p.fort], ['Borders', p.border], ['Wild frontier and posts', p.frontier], ['Cities of the interior', p.city], ['Heartland', p.heart]].filter((q) => q[1] > 0);
  const posts = places.filter((s) => s.type === 'post');
  const thin = places.filter((s) => s.need && cover(s) < 0.85).sort((a, b) => cover(a) - cover(b) || b.pop - a.pop);
  const has = Math.round(Math.min(9.99, 1 / Math.max(0.01, r.stretch || 1)) * 100);
  return `<h4>Army posted</h4><p class="sub"><b${r.stretch >= OVERSTRETCHED ? ' class="warn"' : ''}>${stretchWord(r.stretch || 0)}</b>: its garrisons have ${has}% of the soldiers its places need.</p>`
    + table('', ['Where', 'Soldiers', 'Share'], lines.map(([k, v]) => [k, num(v), `${Math.round((v / army) * 100)}%`]))
    + (posts.length ? `<details><summary>Frontier posts (${posts.length})</summary>${table('', ['Name', 'People', 'Watch'], posts.map((s) => [{ html: townLink(sim, s.id) }, num(s.pop), coverWord(cover(s))]))}</details>` : '')
    + (thin.length ? `<details><summary>Places short of soldiers (${thin.length})</summary>${table('', ['Name', 'On watch', 'Needed'], thin.slice(0, 12).map((s) => [{ html: townLink(sim, s.id) }, num(s.garrison), num(s.need)]))}</details>` : '');
}

function realm(sim, r, pinned) {
  const ruler = sim.ruler(r);
  const places = sim.placesOf(r).sort((a, b) => b.pop - a.pop);
  const wars = sim.wars.filter((w) => w.active && (w.att.includes(r.id) || w.def.includes(r.id)));
  const others = sim.aliveRealms().filter((o) => o !== r && (sim.adj.get(r.id)?.get(o.id) || r.trade.has(o.id) || r.ties.has(o.id) || (r.alliance != null && o.alliance === r.alliance) || wars.some((w) => w.att.includes(o.id) || w.def.includes(o.id))));
  const rel = others.map((o) => {
    const foe = wars.some((w) => (w.att.includes(r.id) && w.def.includes(o.id)) || (w.def.includes(r.id) && w.att.includes(o.id)));
    const v = Math.round(opinion(sim, r, o));
    const ties = [foe ? 'At war' : '', r.alliance != null && o.alliance === r.alliance ? 'Ally' : '', r.ties.has(o.id) ? 'Marriage' : '', r.trade.has(o.id) ? 'Trade' : '', o.overlord === r.id ? 'Vassal' : '', r.overlord === o.id ? 'Overlord' : ''].filter(Boolean).join(', ');
    return { v, row: [{ html: link('realm', o.id, o.name) }, v > 0 ? `+${v}` : String(v), ties || 'Neighbour'] };
  }).sort((a, b) => b.v - a.v);
  const alliance = r.alliance != null ? sim.alliances[r.alliance] : null;
  const past = r.rulers.slice().reverse().map((i) => { const c = sim.chars[i]; return [{ html: `${esc(fullName(c))}${sexIcon(c.female)}${characterTags(c)}` }, String(c.crowned ?? c.since ?? '—'), fateOf(c, i === r.ruler && r.alive)]; });
  return header(`<span class="crest" style="--c:${r.color}">${img({ t: 'settlement', race: r.race, tier: 3, kind: 'capital', color: r.color }, 46)}</span>`, r.name, `${esc(r.gov)} of the ${RACES[r.race].name}${r.alive ? '' : ' · fallen'}`)
    + `<div class="actions"><button type="button" class="btn" data-chron="pin" data-key="realm:${r.id}" aria-pressed="${pinned}">${pinned ? 'Following in the journal' : 'Follow in the journal'}</button></div>`
    + realmStories(sim, r)
    + rows(r.alive ? [
      ['Ruler', ruler ? `${esc(titleFor(r, ruler))} ${esc(fullName(ruler))}${sexIcon(ruler.female)}, aged ${sim.age(ruler)}` : 'Vacant throne'],
      ['Capital', sim.capital(r) ? townLink(sim, r.capital) : ''], ['Founded', `Year ${r.founded}`], ['Faith', godOf(sim, r.religion)],
      ['Population', num(r.population)], ['Soldiers', num(soldiersOf(sim, r))], ['Settlements', num(r.places)], ['Territory', `${num(r.area)} km²`],
      ['Fleet', r.race === 'merfolk' ? 'None needed: its hosts swim' : r.ships >= 6 ? `${num(r.ships)} ships, able to carry ${num(r.ships * BERTHS)} soldiers` : r.ships ? `${num(r.ships)} boats, no war fleet` : 'No navy'], ['Treasury', `${num(r.treasury)} crowns${r.debt >= 1 ? `, owes ${num(r.debt)}` : ''}`], ['Prestige', num(r.prestige)],
      ['Alliance', alliance ? esc(alliance.name) : ''], ['Overlord', r.overlord != null ? realmLink(sim, r.overlord) : ''],
      ['Succession', GOVS[r.gov].hereditary ? 'By blood' : GOVS[r.gov].elected ? 'By election' : 'By strength'],
      ['Next great gathering', ruledByStrength(r) && !r.horde && r.nextGathering != null ? `Year ${r.nextGathering}` : ''],
    ] : [['Founded', `Year ${r.founded}`], ['Fell', `Year ${r.fallen}`], ['Why', esc(cap(r.fallReason))], ['Last ruler', ruler ? `${esc(fullName(ruler))}${sexIcon(ruler.female)}` : '']])
    + (r.alive ? meter('Stability', r.stability / 100) + meter('Legitimacy', r.legitimacy / 100) + meter('Corruption', r.corruption / 100) + meter('War weariness', r.exhaustion / 100) : '')
    + (wars.length ? `<h4>Wars</h4><ul class="plain">${wars.map((w) => `<li>${link('event', w.event, w.name)} <small>${esc(CAUSES[w.cause]?.label || '')}</small></li>`).join('')}</ul>` : '')
    + (r.alive && ruler ? courtCard(sim, r, ruler, eventRow) : '')
    + (r.alive && r.race !== 'undead' && r.population ? `<h4>The people</h4>${rows([['Nature', esc(natureLine(r.race))], ['Belief of the people', `“${esc(RACES[r.race].creed)}”`], ['Moved to towns with room', r.moved ? `${num(r.moved)} last year` : '']])}${ageMeters(r.ages.map((v) => v / r.population))}` : '')
    + (r.alive ? realmCulture(sim, r) : '')
    + (r.alive ? craftCard(sim, r) : '')
    + (r.alive ? tradeCard(sim, r) : '')
    + (r.alive ? lawCard(sim, r) : '')
    + (r.alive ? unionCard(sim, r) : '')
    + (r.alive ? apexCard(sim, r) : '')
    + (r.alive ? demonCard(sim, r) : '')
    + (r.alive ? treasuryCard(sim, r) : '')
    + (r.alive && places.length ? armyCard(sim, r, places) : '')
    + (r.alive && ruledByStrength(r) && !r.horde && r.champions?.length ? `<details><summary>Champions of the tribes (${r.champions.length})</summary>${table('', ['Champion', 'Age', 'Bouts won', 'Strength'], r.champions.map((i) => sim.chars[i]).filter((c) => c.alive).sort((a, b) => might(sim, b) - might(sim, a)).map((c) => [{ html: `${esc(championName(c))}${sexIcon(c.female)}` }, String(sim.age(c)), String(c.renown || 0), String(Math.round(might(sim, c) * 100))]))}</details>` : '')
    + (r.alive && places.length ? `<details><summary>Settlements (${places.length})</summary>${table('', ['Name', 'Kind', 'People'], places.map((s) => [{ html: townLink(sim, s.id) }, s.capital ? 'Capital' : TIERS[s.tier] && tierName(s), num(s.pop)]))}</details>` : '')
    + (r.alive && rel.length ? `<details><summary>Relations (${rel.length})</summary>${table('', ['Realm', 'Regard', 'Bonds'], rel.map((x) => x.row))}</details>` : '')
    + `<details><summary>Line of rulers (${r.rulers.length})</summary>${table('', ['Name', 'From', 'Fate'], past)}</details>`
    + history(sim, r.history, `realm:${r.id}`);
}

const ageMeters = (a) => GROUPS.map((g, k) => meter(g, a[k])).join('');

function event(sim, e) {
  const causes = e.causes.map((i) => sim.events[i]);
  const effects = e.effects.map((i) => sim.events[i]);
  return header(img(eventSpec(e), 46), e.title, `Year ${e.year} · ${esc(CATS[e.cat].label)}`, withRulers(e.title, about(e)))
    + (e.x != null ? '<div class="actions"><button type="button" class="btn" data-act="locate">Show on map</button></div>' : '')
    + (warOf(sim, e) ? `<div class="actions">${storyButton(`war:${warOf(sim, e).id}`, 'Story of this war')}</div>` : '')
    + `<p class="story">${withRulers(said(e), about(e))}</p>`
    + sceneHtml(sim, e)
    + rows(e.fields.map(([k, v]) => [k, withRulers(v, about(e))]))
    + (e.hands?.length ? `<h4>Named here</h4><p class="tags">${e.hands.map((i) => `<span>${handLink(sim, i)}</span>`).join('')}</p>` : '')
    + e.tables.filter((t) => t.rows.length).map((t) => table(t.title, t.head, t.rows.map((r) => r.map((c) => (typeof c === 'string' ? { html: withRulers(c, about(e)) } : c))))).join('')
    + (causes.length ? `<h4>Caused by</h4><div class="evs">${causes.map((c) => eventRow(c, { snippet: false })).join('')}</div>` : '')
    + (effects.length ? `<h4>Led to</h4><div class="evs">${effects.slice(0, PREVIEW).map((c) => eventRow(c, { snippet: false })).join('')}</div>${effects.length > PREVIEW ? `<button type="button" class="btn wide" data-chron="scope" data-scope="event:${e.id}">Read older entries (all ${num(effects.length)} consequences)</button>` : ''}` : '')
    + (e.realms.length ? `<h4>Realms involved</h4><ul class="plain">${e.realms.map((i) => `<li>${realmLink(sim, i)}</li>`).join('')}</ul>` : '')
    + (e.settlements.length ? `<h4>Places</h4><p class="tags">${e.settlements.map((i) => `<span>${townLink(sim, i)}</span>`).join('')}</p>` : '');
}

function terrain(sim, item) {
  const { world, feat } = sim;
  const i = item.id, d = describeCell(world, i);
  const region = feat.regions[feat.regionOf[i]], land = feat.regions[feat.landRegion[i]];
  const owner = sim.owner[i];
  const near = sim.nearestSettlement(item.x, item.y);
  return header(`<span class="crest">${img({ t: 'badge', sym: 'landmark', ring: '#6b5636' }, 44)}</span>`, region?.name || land?.name || 'Open country', `${esc(d.biome)}${region && land && region !== land ? ` · ${esc(land.name)}` : ''}`)
    + rows([
      ['Height', `${num(d.elevation)} m`], ['Temperature', `${d.temperature} °C`], ['Yearly rain', d.rainfall == null ? '' : `${num(d.rainfall)} mm`],
      ['Ley energy', d.ley > 0.15 ? `${Math.round(d.ley * 100)}%` : 'Faint'], ['Claimed by', owner >= 0 ? realmLink(sim, owner) : world.h[i] < 0 ? 'Open water' : 'Unclaimed wilds'],
      ['Danger', sim.danger[i] > 0.65 ? 'Deadly' : sim.danger[i] > 0.4 ? 'High' : sim.danger[i] > 0.18 ? 'Moderate' : 'Low'],
      ['Blight', sim.blight[i] > 0.15 ? `${Math.round(sim.blight[i] * 100)}%` : ''], ['Burned', sim.scorch[i] > 0.15 ? 'Fire-scarred' : ''], ['Flooded', sim.flood[i] > 0.15 ? 'Under water' : ''],
      ['Nearest town', near ? `${townLink(sim, near.id)} · ${num(Math.hypot(near.x - item.x, near.y - item.y))} km` : ''],
      ['Position', `${num(item.x)} km east, ${num(item.y)} km south`],
    ]);
}

export function inspect(sim, item, { pins, follows } = {}) {
  useWorld(sim);
  const { feat } = sim;
  switch (item.kind) {
    case 'story': return storyCard(sim, item.id, isFollowed({ pins: pins || new Set(), follows: follows || new Set() }, item.id));
    case 'settlement': return settlement(sim, sim.settlements[item.id]);
    case 'realm': return realm(sim, sim.realms[item.id], !!pins?.has(`realm:${item.id}`));
    case 'event': return event(sim, sim.events[item.id]);
    case 'poi': {
      const p = feat.pois[item.id] && feat.pois[item.id].id === item.id ? feat.pois[item.id] : feat.pois.find((q) => q.id === item.id);
      const d = describeCell(sim.world, p.cell);
      return header(img(poiSpec(p), 46), p.name, `${esc(cap(p.type.replace(/_/g, ' ')))}`) + `<p class="story">${esc(p.desc)}</p>`
        + rows([['Height', p.elevation ? `${num(p.elevation)} m` : ''], ['Terrain', d.biome], ['Region', esc(sim.placeName(p.cell))], ['Claimed by', sim.owner[p.cell] >= 0 ? realmLink(sim, sim.owner[p.cell]) : 'No one']]);
    }
    case 'resource': {
      const r = feat.resources.find((q) => q.id === item.id);
      const def = RESOURCES[r.kind];
      return header(img(resourceSpec(r), 46), r.vein || def.name, esc(def.name))
        + rows([['Remaining', `${num(r.amount)} ${def.unit || ''}`], ['Original', num(r.max)], ['Region', esc(sim.placeName(r.cell))], ['Held by', sim.owner[r.cell] >= 0 ? realmLink(sim, sim.owner[r.cell]) : 'Unclaimed']])
        + meter('Reserves', r.max ? r.amount / r.max : 0);
    }
    case 'den': {
      const d = sim.dens[item.id];
      return header(img({ t: 'badge', sym: 'den', ring: '#7a2a1a' }, 46), `${d.species.name}`, esc(d.name))
        + rows([['Numbers', d.alive ? num(d.pop) : 'Wiped out'], ['Land can feed', num(d.cap)], ['Region', esc(sim.placeName(d.cell))], ['Mood', !d.alive ? '' : d.pop > d.cap * 1.15 ? 'Overcrowded: a stampede threatens' : d.boom > 0 ? 'Breeding fast' : 'Settled']])
        + (d.alive ? meter('Crowding', d.pop / (d.cap * 1.25)) : '') + history(sim, d.history || [], `den:${d.id}`);
    }
    case 'beast': {
      const b = sim.beasts[item.id];
      return beastCard(sim, b) + `<div class="actions">${storyButton(`beast:${b.id}`, 'Story of this beast')}</div>` + history(sim, b.history, `beast:${b.id}`);
    }
    case 'sovereign': { const f = sovereignOf(sim, item.id); return sovereignCard(sim, item.id) + (f ? history(sim, f.s.events, `sovereign:${item.id}`) : ''); }
    case 'song': return songCard(sim, item.id);
    case 'camp': return frontCard(sim, item.id);
    case 'castle': return castleCard(sim, item.id);
    case 'hero': { const h = sim.demon.heroes[item.id]; return heroCard(sim, item.id) + `<div class="actions">${storyButton(`hero:${item.id}`, 'Story of this road')}</div>` + history(sim, h.events, `hero:${item.id}`); }
    case 'person': {
      const c = sim.chars[item.id];
      return c ? personCard(sim, c, history(sim, timelineOf(sim, c.id), `person:${c.id}`, 'In the chronicle')) : '';
    }
    case 'band': {
      const b = sim.bands[item.id];
      return b ? bandCard(sim, b, history(sim, b.history, `band:${b.id}`)) : '';
    }
    case 'mage': {
      const c = sim.chars[item.id];
      return c?.mage ? mageCard(sim, c, history(sim, c.mage.history, `mage:${c.id}`)) : '';
    }
    case 'wonder': {
      const w = sim.wonders[item.id];
      const g = w.key && GREAT[w.key];
      const maker = w.builder != null && notable(sim).has(w.builder) ? link('person', w.builder, w.builderName) : esc(w.builderName);
      return header(img({ t: 'badge', sym: 'wonder', ring: '#c99a1e' }, 54), w.name, `${esc(w.type)} · ${esc(STATUS[statusOf(w)])}`)
        + `<p class="story">It is said ${esc(w.effect)}.</p>`
        + rows([['State', STATUS[statusOf(w)]], ['Gift', g ? esc(g.gives) : w.key ? 'A town with it can feed more people.' : 'Its town can feed more people.'], ['Mixed craft', g?.mix || ''], ['Stands at', townLink(sim, w.settlement)], ['Realm', realmLink(sim, sim.settlements[w.settlement].realm)], ['Builder', maker], ['Ordered by', withRulers(w.patron)], ['Begun', `Year ${w.started}`], ['Completed', w.year != null ? `Year ${w.year}` : w.building ? `Expected in year ${w.finish}` : ''], ['Lost', !w.alive && w.lostYear != null ? `Year ${w.lostYear}` : ''], ['Restored', w.restored ? `Year ${w.restored}` : '']])
        + history(sim, [w.startEvent, w.event, ...(w.history || [])].filter((v, n, all) => v != null && all.indexOf(v) === n), '');
    }
    case 'artifact': {
      const a = sim.artifacts[item.id];
      const state = a.destroyed ? 'Destroyed' : a.lost ? 'Lost' : 'In use';
      return header(img({ t: 'badge', sym: 'star', ring: '#c99a1e' }, 54), a.name, `Legendary ${esc(a.kind.toLowerCase())} · ${state}`)
        + rows([['State', state], ['Might', num(a.power)], ['Made', `Year ${a.year}, from ${esc(a.origin)}`], ['Maker', a.maker != null && notable(sim).has(a.maker) ? link('person', a.maker, a.creator) : esc(a.creator)], [a.lost ? 'Last realm' : 'Held by', realmLink(sim, a.realm)]])
        + history(sim, [a.event, a.lostEvent, a.endEvent].filter((v) => v != null), '');
    }
    case 'holy': { const h = sim.holy?.sites[item.id]; return h ? holyCard(sim, h, history(sim, h.history, `holy:${h.id}`)) : ''; }
    case 'outer': { const g = sim.outer?.gods[item.id]; return g ? outerCard(sim, g, history(sim, g.history, `outer:${g.id}`)) : ''; }
    case 'age': { const a = sim.ages?.list[item.id]; return a ? ageCard(sim, a, history(sim, a.history, `age:${a.id}`)) : ''; }
    case 'prophecy': { const x = sim.prophecy?.list[item.id]; return x ? prophecyCard(sim, x, history(sim, x.history, `prophecy:${x.id}`)) : ''; }
    case 'saint': { const c = sim.saints?.list[item.id]; return c ? saintCard(sim, c, history(sim, c.history, `saint:${c.id}`)) : ''; }
    case 'cult': { const c = sim.cults?.list[item.id]; return c ? cultCard(sim, c, history(sim, c.history, `cult:${c.id}`)) : ''; }
    case 'creed': { const h = sim.creed?.list[item.id]; return h ? creedCard(sim, h, history(sim, h.history, `creed:${h.id}`)) : ''; }
    case 'rite': { const r = sim.rites?.gods[item.id]; return r ? riteCard(sim, r, history(sim, r.history, `rite:${r.god}`)) : ''; }
    case 'omen': { const o = sim.rites?.omens[item.id]; return o ? omenCard(sim, o, history(sim, o.history, `omen:${o.id}`)) : ''; }
    case 'culture': { const c = sim.culture?.list[item.id]; return c ? cultureCard(sim, c) : ''; }
    case 'hand': { const p = sim.hands?.people[item.id]; return p ? handCard(sim, p, history(sim, p.history, `hand:${p.id}`)) : ''; }
    case 'folk': { const p = sim.folk?.people[item.id]; return p ? folkCard(sim, p, history(sim, p.history, `folk:${p.id}`)) : ''; }
    case 'order': { const o = sim.folk?.orders[item.id]; return o ? orderCard(sim, o, history(sim, o.history, `order:${o.id}`)) : ''; }
    case 'relic': { const r = sim.holy?.relics[item.id]; return r ? relicCard(sim, r, history(sim, r.history, `relic:${r.id}`)) : ''; }
    case 'building': {
      const b = item.ref, s = sim.settlements[b.town];
      return header(img({ t: 'badge', sym: b.sym, ring: '#6b5636' }, 46), b.name, `In ${esc(s.name)}`) + `<p class="story">${esc(b.desc)}</p>` + rows([['Settlement', townLink(sim, s.id)], ['Realm', realmLink(sim, s.realm)]]);
    }
    case 'micro': {
      const m = item.ref;
      return header(img({ t: 'badge', sym: m.sym }, 46), m.name, 'Wayside place') + `<p class="story">${esc(m.desc)}</p>` + rows([['Position', `${m.x.toFixed(2)} km east, ${m.y.toFixed(2)} km south`]]);
    }
    case 'cluster': {
      return `<header class="card-head"><div><h3>${item.members.length} places close together</h3><p>Choose one</p></div></header><div class="evs">${item.members.map((m) => `<button type="button" class="ev" data-go="${m.kind}:${m.id}">${img(m.spec, 28)}<span><b>${esc(m.name)}</b><small>${esc(m.kind === 'event' ? `Year ${m.ref.year}` : m.kind === 'settlement' ? tierName(m.ref) : m.kind)}</small></span></button>`).join('')}</div>`;
    }
    case 'terrain': return terrain(sim, item);
    default: return '';
  }
}

// where a thing sits on the map, and how wide a view suits it
export function locate(sim, item) {
  const { feat } = sim;
  // a story sits where the thing it is about does
  if (item.kind === 'story') { const s = storyOf(sim, item.id); return s ? locate(sim, s.link) : null; }
  const at = (o, w) => (o && o.x != null ? { x: o.x, y: o.y, width: w } : null);
  switch (item.kind) {
    case 'settlement': return at(sim.settlements[item.id], 240);
    case 'street': { const s = sim.settlements[item.id]; return at(s, townRadius(s) * 5); }
    case 'realm': { const r = sim.realms[item.id]; const c = sim.settlements[r.capital]; return at(c, Math.max(500, Math.sqrt(r.area || 10000) * 3)); }
    case 'event': {
      const e = sim.events[item.id];
      if (!e?.route || e.route.length < 2) return at(e, 700);
      const xs = e.route.map((p) => p[0]), ys = e.route.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, width: Math.max(600, (x1 - x0) * 1.5, (y1 - y0) * 2.4) };
    }
    case 'poi': { const p = feat.pois.find((q) => q.id === item.id); return at(p, p.local ? 30 : 280); }
    case 'resource': return at(feat.resources.find((q) => q.id === item.id), 200);
    case 'den': return at(sim.dens[item.id], 220);
    case 'beast': return at(sim.beasts[item.id], 900);
    case 'sovereign': { const f = sovereignOf(sim, item.id); return f ? at({ x: f.s.x, y: f.s.y }, 900) : null; }
    case 'castle': { const f = sovereignOf(sim, item.id); return f?.s.castle ? at({ x: f.s.castle.x, y: f.s.castle.y }, 500) : null; }
    case 'camp': { const o = frontOf(sim, item.id); return o ? at({ x: o.f.camp?.x ?? o.f.x, y: o.f.camp?.y ?? o.f.y }, 500) : null; }
    case 'hero': {
      const road = sim.demon.heroes[item.id]?.road;
      if (!road) return null;
      const xs = road.map((s) => s.x), ys = road.map((s) => s.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, width: Math.max(500, (x1 - x0) * 1.5, (y1 - y0) * 2.4) };
    }
    case 'wonder': return at(sim.settlements[sim.wonders[item.id].settlement], 220);
    case 'artifact': return at(sim.settlements[sim.realms[sim.artifacts[item.id].realm].capital], 400);
    case 'mage': return at(sim.settlements[sim.chars[item.id]?.mage?.at], 260);
    case 'person': { const c = sim.chars[item.id]; const r = c?.realm != null ? sim.realms[c.realm] : null; return r ? at(sim.settlements[r.capital], 400) : null; }
    case 'band': return at(sim.bands[item.id], 300);
    case 'holy': return at(sim.holy.sites[item.id], 260);
    case 'rite': case 'song': return null;
    case 'outer': return at(sim.outer.gods[item.id], 260);
    case 'age': { const a = sim.ages.list[item.id]; const e = sim.events[a.event]; return e && e.x != null ? at(e, 200) : null; }
    case 'prophecy': return at(sim.settlements[sim.prophecy.list[item.id].town], 260);
    case 'saint': return at(sim.settlements[sim.saints.list[item.id].town], 260);
    case 'cult': return at(sim.settlements[sim.cults.list[item.id].seat], 260);
    case 'creed': { const t = sim.settlements[sim.creed.list[item.id].towns[0]]; return at(t, 260); }
    case 'omen': { const o = sim.rites.omens[item.id]; const c = sim.capital(sim.realms[o.realm]); return c ? at(c, 260) : null; }
    case 'folk': { const t = sim.settlements[sim.folk.people[item.id].town]; return at(t, 260); }
    case 'culture': { const c = sim.culture.list[item.id]; const t = townsOf(sim, c).sort((a, b) => b.pop - a.pop)[0]; return at(t, 1400); }
    case 'hand': { const t = sim.settlements[sim.hands.people[item.id].town]; return t ? at(t, 260) : null; }
    case 'order': return at(sim.holy.sites[sim.folk.orders[item.id].seat], 260);
    case 'relic': { const r = sim.holy.relics[item.id]; const h = r.holder.t === 'site' ? sim.holy.sites[r.holder.id] : r.holder.t === 'lost' ? r.holder : r.holder.t === 'realm' ? sim.settlements[sim.realms[r.holder.id].capital] : sim.bands?.[r.holder.id]; return at(h || sim.holy.sites[0], 300); }
    default: return at(item, null);
  }
}
