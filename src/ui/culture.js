// Stage 38: the culture card, the rows other cards show, and the list of culture families.
import { RACES } from '../sim/defs.js';
import { bodyWays, BODY_WAYS } from '../sim/culture-data.js';
import { COIN_KINDS } from '../sim/coined.js';
import { warBent, envoyBent, witchBent, slaveBent, houseCustom, policyOf, minorities, POLICIES } from '../sim/ways.js';
import { AXES, AXIS_KEYS, LAND, SLOTS, CUSTOMS, SAYINGS, distance, likeness, parted, cultureOf, townCulture, livingCultures, colour } from '../sim/culture.js';
import { esc, num, cap, link, swatch, rows, meter, img } from './html.js';
import { songsList } from './song.js';

export const cultureLink = (c) => `${swatch(colour(c))}${link('culture', c.id, c.name)}`;

// the strongest leanings in words: "keeps the old ways, blood before all and war is a matter of honour"
export function leanings(c, n = 3) {
  const out = AXES.map((a, i) => ({ lean: c.axes[i] - 0.5, words: c.axes[i] > 0.5 ? a[3] : a[2] }))
    .filter((x) => Math.abs(x.lean) > 0.12).sort((a, b) => Math.abs(b.lean) - Math.abs(a.lean)).slice(0, n).map((x) => x.words);
  return out.length ? out : ['no strong leaning either way'];
}
const join = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join('; ')}; and ${a[a.length - 1]}`);

// the axes on which two cultures differ most
function differs(a, b) {
  return AXIS_KEYS.map((_, i) => [i, Math.abs(a.axes[i] - b.axes[i])]).sort((x, y) => y[1] - x[1]).slice(0, 2).filter((x) => x[1] > 0.08).map(([i]) => AXES[i][1].toLowerCase());
}

export const townsOf = (sim, c) => sim.aliveSettlements().filter((s) => townCulture(sim, s.id) === c);

function kinLine(sim, c, o) {
  const year = parted(sim, c, o);
  const what = c.parent === o.id ? 'Parent' : o.parent === c.id ? 'Daughter' : o.parent === c.parent && c.parent != null ? 'Sister' : 'Cousin';
  return `<li>${cultureLink(o)} <small>${what}, parted ${num(sim.year - year)} year${sim.year - year === 1 ? '' : 's'} ago · ${likeness(distance(c, o))}</small></li>`;
}

export function cultureCard(sim, c) {
  const K = sim.culture;
  const towns = townsOf(sim, c).sort((a, b) => b.pop - a.pop);
  const realm = c.realm != null ? sim.realms[c.realm] : null;
  const living = livingCultures(sim);
  const kin = living.filter((o) => o !== c && o.family === c.family).sort((a, b) => parted(sim, c, b) - parted(sim, c, a)).slice(0, 8);
  const others = living.filter((o) => o !== c).map((o) => [o, distance(c, o)]).sort((a, b) => a[1] - b[1]);
  const nearest = others[0], farthest = others[others.length - 1];
  const influences = Object.entries(c.influences).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => K.list[id]);
  const abroad = towns.filter((s) => s.realm !== c.realm);
  const parent = c.parent != null ? K.list[c.parent] : null;
  const land = {};
  for (const s of towns) for (const [k, v] of Object.entries(K.land[s.id] || {})) land[k] = (land[k] || 0) + v * Math.sqrt(s.pop + 50);
  const country = Object.entries(land).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => LAND[k].name);
  const compare = (o, d) => { const on = differs(c, o); return `${cultureLink(o)} <small>${likeness(d)}${on.length ? `; most apart in ${on.join(' and ')}` : ''}</small>`; };
  return `<header class="card-head"><span class="crest">${img({ t: 'badge', sym: 'landmark', ring: colour(c) }, 46)}</span><div><h3>${esc(c.name)}</h3><p>Culture of the ${RACES[c.people].name}${c.lost != null ? ` · lost in year ${c.lost}` : ''}</p></div></header>`
    + `<p class="story">${esc(cap(join(leanings(c))))}.</p>`
    + rows([
      ['Realm', realm ? `${swatch(realm.color)}${link('realm', realm.id, realm.name)}${realm.alive ? '' : ' <small>(fallen)</small>'}` : 'No crown of its own'],
      ['Took shape', `Year ${c.born}`],
      ['Descends from', parent ? `${cultureLink(parent)} <small>${c.hostile ? 'a bitter break' : 'a peaceful parting'}, ${likeness(distance(c, parent))} now</small>` : 'No older ways are remembered'],
      ['Kept by', towns.length ? `${num(towns.length)} settlement${towns.length === 1 ? '' : 's'}, ${num(towns.reduce((a, s) => a + s.pop, 0))} people` : 'No town'],
      ['Country', country.join(', ')],
      ['Learns from', influences.map(cultureLink).join(', ')],
    ])
    + '<h4>Leanings</h4>' + AXES.map((a, i) => meter(a[1], c.axes[i])).join('')
    + `<h4>Customs</h4><dl class="facts">${Object.keys(SLOTS).filter((s) => c.customs[s]).map((s) => `<div><dt>${SLOTS[s]}</dt><dd>It ${esc(CUSTOMS[c.customs[s]][1])}.</dd></div>`).join('')}</dl>`
    + `<h4>Sayings</h4><ul class="plain">${c.sayings.map((k) => `<li><i>“${esc(SAYINGS[k][2])}”</i></li>`).join('')}</ul>`
    + songsList(sim, c)
    + coinedList(sim, c)
    + `<h4>The body</h4><dl class="facts">${Object.entries(bodyWays(c.axes)).map(([k, v]) => `<div><dt>${BODY_WAYS[k][0]}</dt><dd>${BODY_WAYS[k][1][v]}</dd></div>`).join('')}</dl>`
    + (kin.length ? `<h4>Kin</h4><ul class="plain">${kin.map((o) => kinLine(sim, c, o)).join('')}</ul>` : '')
    + (nearest ? `<h4>Beside other living cultures</h4>${rows([['Closest', compare(nearest[0], nearest[1])], ['Furthest', farthest !== nearest ? compare(farthest[0], farthest[1]) : '']])}` : '')
    + (abroad.length ? `<details><summary>Under other crowns (${abroad.length})</summary><ul class="plain">${abroad.slice(0, 40).map((s) => `<li>${link('settlement', s.id, s.name)} <small>in ${esc(sim.realms[s.realm].name)}</small></li>`).join('')}</ul></details>` : '')
    + (c.notes.length ? `<details><summary>How its ways changed (${c.notes.length})</summary><ul class="plain">${c.notes.slice().reverse().map(([y, t]) => `<li><small>Year ${y}</small> ${esc(t)}</li>`).join('')}</ul></details>` : '');
}

// what the culture asks of the realm that holds it, in words
function asks(sim, r) {
  const out = [];
  const say = (v, hi, lo, edge = 0.06) => { if (v > 1 + edge) out.push(hi); else if (v < 1 - edge) out.push(lo); };
  say(warBent(sim, r), 'readier for war than most', 'slower to war than most');
  say(envoyBent(sim, r), 'sends envoys freely', 'keeps to itself');
  say(witchBent(sim, r), 'quick to hunt witches', 'slow to hunt witches', 0.15);
  const slave = slaveBent(sim, r);
  if (Math.abs(slave) > 0.03) out.push(slave > 0 ? 'leans toward holding slaves' : 'leans against holding slaves');
  const house = houseCustom(sim, r);
  if (house === 'worthiest') out.push('the worthiest child inherits the throne');
  else if (house === 'shared') out.push('a large realm may be divided among the heirs');
  return out;
}

// great events leave things behind: sayings, names, days and taboos
function coinedList(sim, c) {
  if (!c.coined.length) return '';
  const line = (q) => {
    const words = q.kind === 'saying' ? `<i>“${esc(q.text)}”</i>` : q.kind === 'taboo' ? `It ${esc(q.text)}.` : esc(cap(q.text));
    const from = q.from !== c.id ? `, taken from the ${esc(sim.culture.list[q.from].name.replace(/^Ways/, 'ways'))}` : '';
    const when = q.song != null ? link('song', q.song, `song, year ${q.year}`) : link('event', q.event, `year ${q.year}`);
    return `<li>${words} <small>${COIN_KINDS[q.kind]} · ${when}${from}</small></li>`;
  };
  return `<details><summary>Left by its history (${c.coined.length})</summary><ul class="plain">${c.coined.slice().reverse().map(line).join('')}</ul></details>`;
}

// on a realm's card
export function realmCulture(sim, r) {
  const c = sim.culture && cultureOf(sim, r.id);
  if (!c) return '';
  const others = minorities(sim, r);
  return '<h4>Culture</h4>' + rows([
    ['Ways', cultureLink(c)],
    ['In short', esc(cap(join(leanings(c))))],
    ['Other ways within', [...others].sort((a, b) => b[1].length - a[1].length).slice(0, 5).map(([t, list]) => `${cultureLink(t)} <small>${list.length} settlement${list.length === 1 ? '' : 's'}</small>`).join('<br>')],
    ...(r.race === 'undead' ? [] : [
      ['Asks of the realm', cap(asks(sim, r).join('; '))],
      ['Toward other ways', others.size ? `${POLICIES[r.policy || policyOf(sim, r)].label} <small>${POLICIES[r.policy || policyOf(sim, r)].text}</small>` : ''],
      ['Ruler against custom', sim.ruler(r)?.gap ? `The ruler ${esc(sim.ruler(r).gapWhy.join(', and '))}.` : ''],
      ['Refugees taken in', r.sheltered ? num(r.sheltered) : ''],
    ]),
  ]);
}

// the culture families still living, the most widely held first
export function families(sim) {
  const people = new Map();
  for (const s of sim.aliveSettlements()) { const c = townCulture(sim, s.id); if (c) people.set(c, (people.get(c) || 0) + s.pop); }
  const by = new Map();
  for (const c of livingCultures(sim)) {
    const f = by.get(c.family) || { members: [], pop: 0 };
    f.members.push(c); f.pop += people.get(c) || 0; by.set(c.family, f);
  }
  for (const f of by.values()) f.members.sort((a, b) => (people.get(b) || 0) - (people.get(a) || 0));
  return [...by.values()].sort((a, b) => b.pop - a.pop);
}

export function culturePanel(sim) {
  if (!sim.culture) return '';
  const list = families(sim);
  return `<details data-keep="cultures"><summary>Cultures (${livingCultures(sim).length} in ${list.length} families)</summary>${list.map((f) => `<ul class="plain">${f.members.map((c, n) => `<li>${n ? '&emsp;' : ''}${cultureLink(c)} <small>${n ? '' : `${RACES[c.people].name} · `}${esc(leanings(c, 1)[0])}</small></li>`).join('')}</ul>`).join('')}</details>`;
}
