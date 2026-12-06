// Summaries of any stretch of history, built from the records themselves.
// Returns plain data: each sentence is a list of strings and { ref, label } links.

import { fullName } from '../sim/realms.js';

export const PERIOD = { century: 100, decade: 10 };
// century 0 is years 1-100, decade 0 is years 1-10; year 0 (the founding) belongs to the first of each
export const periodRange = (level, k) => [k === 0 ? 0 : k * PERIOD[level] + 1, (k + 1) * PERIOD[level]];
export const periodOf = (level, year) => Math.max(0, Math.floor((year - 1) / PERIOD[level]));
export const periodTitle = (level, k) => `${level === 'century' ? `Century ${k + 1}` : `Years ${k * 10 + 1}–${(k + 1) * 10}`}`;

// events are stored in the order they happened, so a period is one slice
export function eventsIn(sim, from, to) {
  const E = sim.events;
  let lo = 0, hi = E.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (E[m].year < from) lo = m + 1; else hi = m; }
  const out = [];
  for (let i = lo; i < E.length && E[i].year <= to; i++) out.push(E[i]);
  return out;
}

const num = (v) => Math.round(v).toLocaleString('en-US');
const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
const realm = (sim, id) => ({ ref: `realm:${id}`, label: sim.realms[id].name });
const event = (e, label = e.title) => ({ ref: `event:${e.id}`, label });
// short names for a list of happenings
const brief = (e) => e.title.replace(/^The (rise|fall) of /, '').replace(/ (is|are) completed$/, '').replace(/ is lost$/, '').replace(/^The /, 'the ');
const the = (name) => (/^the /i.test(name) ? '' : 'the ');
const joined = (list, more = 0) => {
  const out = [];
  list.forEach((x, i) => { if (i) out.push(i === list.length - 1 && !more ? ' and ' : ', '); out.push(x); });
  if (more) out.push(` and ${num(more)} more`);
  return out;
};
const lossesOf = (e) => {
  const row = e.tables[0]?.rows.find((r) => r[0] === 'Losses' || r[0] === 'Dead');
  return row ? row.slice(1).reduce((t, v) => t + (Number(String(v).replace(/,/g, '')) || 0), 0) : 0;
};

export function counts(sim, from, to) {
  const list = eventsIn(sim, from, to);
  const c = { list, wars: [], peaces: 0, battles: 0, deadliest: null, deadliestN: 0, rises: [], falls: [], disasters: {}, raids: 0, slain: [], wonders: [], wondersLost: [], artifacts: 0, successions: 0, coups: 0, revolts: 0, trials: 0 };
  for (const e of list) {
    if (e.cat === 'war') c.wars.push(e);
    else if (e.cat === 'peace') c.peaces++;
    else if (e.cat === 'battle') { c.battles++; const d = lossesOf(e); if (d > c.deadliestN) { c.deadliest = e; c.deadliestN = d; } }
    else if (e.cat === 'rise') c.rises.push(e);
    else if (e.cat === 'fall') c.falls.push(e);
    else if (e.cat === 'disaster') c.disasters[e.sub || 'other'] = (c.disasters[e.sub || 'other'] || 0) + 1;
    if (e.sub === 'beast-raid') c.raids++;
    else if (e.sub === 'slain') c.slain.push(e);
    else if (e.sub === 'wonder') c.wonders.push(e);
    else if (e.sub === 'wonder-lost') c.wondersLost.push(e);
    else if (e.sub === 'weapon') c.artifacts++;
    else if (['succession', 'regency', 'crisis', 'claim'].includes(e.sub) || (e.sub === 'elders' && / name /.test(e.title))) c.successions++;
    else if ((e.sub === 'gathering' && !/ holds /.test(e.title)) || (e.sub === 'challenge' && / unseats /.test(e.title))) c.trials++;
    else if (e.sub === 'coup' || e.sub === 'revolution') c.coups++;
    else if (e.sub === 'uprising') c.revolts++;
  }
  return c;
}

// what happened along the edges of the realms
function frontierCounts(list) {
  const f = { posts: 0, rooted: 0, lost: 0, clashes: [], raids: 0, monsterRaids: 0 };
  for (const e of list) {
    if (e.sub === 'post') f.posts++;
    else if (e.sub === 'founded' && e.fields.some((q) => q[0] === 'Years as a post')) f.rooted++;
    else if (e.sub === 'clash') f.clashes.push(e);
    else if (e.sub === 'raid') f.raids++;
    else if (e.sub === 'den-raid') f.monsterRaids++;
    if ((e.sub === 'den-raid' && e.fields.some((q) => q[1] === 'The post is lost')) || ((e.sub === 'raid' || e.sub === 'clash') && e.fields.some((q) => q[0] === 'Result' && /burned/.test(q[1])))) f.lost++;
  }
  return f;
}

export function gist(sim, from, to) {
  const c = counts(sim, from, to);
  return [plural(c.wars.length, 'war'), `${plural(c.falls.length, 'realm')} fell`, c.wonders.length ? plural(c.wonders.length, 'wonder') : '', plural(c.list.length, 'record')].filter(Boolean).join(' · ');
}

const DISASTER = { drought: ['drought'], wildfire: ['wildfire'], earthquake: ['earthquake'], eruption: ['volcanic eruption'], flood: ['flood'], hurricane: ['hurricane'], tsunami: ['tsunami'], winter: ['harsh winter'], plague: ['plague'], famine: ['famine'], rift: ['new chasm', 'new chasms'], other: ['other calamity', 'other calamities'] };

export function summarize(sim, from, to) {
  const end = Math.min(to, sim.year);
  const c = counts(sim, from, end);
  const H = sim.history;
  const a = H[Math.max(0, Math.min(H.length - 1, from - 1))], b = H[Math.max(0, Math.min(H.length - 1, end))];
  const lines = [];
  const change = a.living ? (b.living - a.living) / a.living : 0;
  lines.push(['People', [Math.abs(change) < 0.01 ? `The living held steady at about ${num(b.living)}.` : `The living ${change > 0 ? 'rose' : 'fell'} from ${num(a.living)} to ${num(b.living)} (${change > 0 ? '+' : '−'}${Math.round(Math.abs(change) * 100)}%).`]]);
  if (b.top) lines.push(['Greatest power', [`At the end of the period the most populous realm was `, realm(sim, b.top[0]), ` with ${num(b.top[1])} people.`]]);

  const live = sim.wars.filter((w) => w.start <= end && (w.active ? sim.year : w.end) >= from);
  if (c.wars.length || live.length) {
    const parts = [`${plural(c.wars.length, 'war')} began and ${num(c.peaces)} ended.`];
    const span = (w) => (w.active ? sim.year : w.end) - w.start;
    const dead = (w) => Object.values(w.dead || {}).reduce((t, v) => t + v, 0);
    const longest = live.slice().sort((x, y) => span(y) - span(x) || x.id - y.id)[0];
    const costliest = live.slice().sort((x, y) => dead(y) - dead(x) || x.id - y.id)[0];
    if (longest && span(longest) > 0) parts.push(` The longest was ${the(longest.name)}`, event(sim.events[longest.event], longest.name), ` (${longest.active ? `since year ${longest.start}, still fought` : `years ${longest.start}–${longest.end}`}).`);
    if (costliest && dead(costliest) > 0) parts.push(` The costliest was ${the(costliest.name)}`, event(sim.events[costliest.event], costliest.name), `, with ${num(dead(costliest))} dead over its whole course.`);
    lines.push(['War', parts]);
  } else lines.push(['War', ['No war was fought.']]);
  if (c.battles) lines.push(['Battle', [`${plural(c.battles, 'battle and raid', 'battles and raids')} took place.`, ...(c.deadliest ? [' The bloodiest was the ', event(c.deadliest), `, which left ${num(c.deadliestN)} dead.`] : [])]]);

  const founding = from === 0;
  const rises = founding ? c.rises.filter((e) => e.year > 0) : c.rises;
  const names = (list) => joined(list.slice(0, 4).map((e) => event(e, brief(e))), Math.max(0, list.length - 4));
  const realms = [];
  if (rises.length) realms.push(`${plural(rises.length, 'new power')} arose: `, ...names(rises), '. ');
  if (c.falls.length) realms.push(`${plural(c.falls.length, 'collapse')}: `, ...names(c.falls), '.');
  lines.push(['Realms', realms.length ? realms : ['No realm rose or fell.']]);

  const unrest = [c.successions && plural(c.successions, 'succession'), c.coups && plural(c.coups, 'coup or revolution', 'coups and revolutions'), c.revolts && plural(c.revolts, 'uprising'), c.trials && `${plural(c.trials, 'seat')} won by strength`].filter(Boolean);
  if (unrest.length) lines.push(['Thrones', [`${unrest.join(', ')}.`]]);
  const court = [];
  const named = sim.chars.filter((p) => p.epithet && p.realm != null && p.epithet.year >= from && p.epithet.year <= end).sort((x, y) => y.epithet.rank - x.epithet.rank || x.id - y.id);
  if (named.length) court.push('Remembered: ', ...joined(named.slice(0, 4).map((p) => ({ ref: `realm:${p.realm}`, label: fullName(p) })), Math.max(0, named.length - 4)), '. ');
  const removed = c.list.filter((e) => e.sub === 'abdication' && e.fields.some((f) => f[0] === 'Successor'));
  if (removed.length) court.push(`${plural(removed.length, 'ruler')} forced from the throne.`);
  if (court.length) lines.push(['Rulers', court]);
  const edge = [];
  const f = frontierCounts(c.list);
  if (f.posts || f.rooted) edge.push(`${plural(f.posts, 'new frontier post')} ${f.posts === 1 ? 'was' : 'were'} staked. ${plural(f.rooted, 'post')} took root${f.lost ? ` and ${num(f.lost)} ${f.lost === 1 ? 'was' : 'were'} lost to raids and clashes` : ''}. `);
  if (f.clashes.length) edge.push(`${plural(f.clashes.length, 'border clash', 'border clashes')} without war. `);
  if (f.raids || f.monsterRaids) edge.push(`${plural(f.raids, 'raid')} by soldiers and ${plural(f.monsterRaids, 'monster raid')} struck outlying places.`);
  if (edge.length) lines.push(['Frontiers', edge]);
  const money = {};
  for (const e of c.list) if (e.cat === 'economy') money[e.sub] = (money[e.sub] || 0) + 1;
  const purse = [money.bankrupt && plural(money.bankrupt, 'treasury', 'treasuries') + ' ran dry', money.tax && plural(money.tax, 'crushing tax', 'crushing taxes') + ' laid', money.debase && plural(money.debase, 'coin') + ' debased', money.default && plural(money.default, 'debt') + ' refused', money.ransom && plural(money.ransom, 'captive') + ' ransomed', money.brigands && plural(money.brigands, 'band') + ' of masked raiders'].filter(Boolean);
  if (purse.length) lines.push(['Treasury', [`${purse.join(', ')}.`]]);
  const dealings = {};
  for (const e of c.list) if (e.cat === 'trade') dealings[e.sub] = (dealings[e.sub] || 0) + 1;
  const trade = [['guild', 'guild', ' founded'], ['crush', 'guild', ' crushed'], ['heresy', 'heresy trial', ''], ['embargo', 'embargo', ''], ['grain', 'grain shipment', ' to hungry realms'], ['slavetrade', 'large slave sale', ''], ['abolition', 'realm', ' banned slavery'], ['revolt', 'slave revolt', ''], ['ransom', 'ransom of the enslaved', '']]
    .filter(([k]) => dealings[k]).map(([k, noun, tail]) => `${plural(dealings[k], noun, k === 'embargo' ? 'embargoes' : k === 'abolition' ? 'realms' : `${noun}s`)}${tail}`);
  if (trade.length) lines.push(['Trade and slavery', [`${trade.join(', ')}.`]]);
  const outl = {};
  for (const e of c.list) if (e.cat === 'lawless') outl[e.sub] = (outl[e.sub] || 0) + 1;
  const lawless = [['rise', 'band', ' took to the wilds or the sea'], ['hire', 'company', ' hired or licensed'], ['title', 'outlaw or captain', ' earned a title'], ['cleared', 'camp', ' destroyed'], ['betrayal', 'betrayal', ' by hired swords'], ['seize', 'town', ' seized by outlaws'], ['amnesty', 'amnesty', ' offered']]
    .filter(([k]) => outl[k]).map(([k, noun, tail]) => `${plural(outl[k], noun, k === 'hire' ? 'companies' : k === 'title' ? 'outlaws and captains' : `${noun}s`)}${tail}`);
  if (lawless.length) lines.push(['Outlaws', [`${lawless.join(', ')}.`]]);
  const arts = {};
  for (const e of c.list) if (e.cat === 'craft' || e.sub === 'schism' || e.sub === 'purge') arts[e.sub] = (arts[e.sub] || 0) + 1;
  const craft = [['mage-rises', 'great mage', ' appeared'], ['mage-dies', 'mage', ' died'], ['working', 'great working', ''], ['surge', 'wild surge', ''], ['defect', 'mage', ' changed masters'], ['witchhunt', 'witch hunt', ''], ['exhaustion', 'realm', ' exhausted its mines and woods'], ['schism', 'schism', ''], ['purge', 'purge', ''], ['darkage', 'seat of learning', ' lost']]
    .filter(([k]) => arts[k]).map(([k, noun, tail]) => `${plural(arts[k], noun, k === 'witchhunt' ? 'witch hunts' : k === 'darkage' ? 'seats of learning' : `${noun}s`)}${tail}`);
  if (craft.length) lines.push(['Craft and magic', [`${craft.join(', ')}.`]]);
  const calamity = Object.entries(c.disasters).sort((x, y) => y[1] - x[1]).map(([k, n]) => plural(n, ...(DISASTER[k] || DISASTER.other)));
  if (calamity.length) lines.push(['Calamity', [`${calamity.join(', ')}.`]]);
  const gb = {};
  for (const e of c.list) if (e.cat === 'monster' || e.cat === 'diplomacy') gb[`${e.cat}:${e.sub}`] = (gb[`${e.cat}:${e.sub}`] || 0) + 1;
  const beastLine = [['monster:rampage', 'rampage', ''], ['monster:abduction', 'abduction or hostage death', ''], ['monster:curse', 'curse', ' laid by beasts'], ['monster:bewitch', 'bewitched court', ''], ['monster:theft', 'relic stolen', ' by a storm bird'], ['monster:return', 'beast', ' returned from death'], ['diplomacy:protection', 'protection or hunt-request deal', ''], ['monster:provocation', 'secret provocation', ' of a beast'], ['diplomacy:reparations', 'payment', ' for a beast set loose']]
    .filter(([k]) => gb[k]).map(([k, noun, tail]) => `${plural(gb[k], noun, k === 'monster:abduction' ? 'abductions or hostage deaths' : k === 'monster:return' ? 'beasts' : k === 'diplomacy:protection' ? 'protection or hunt-request deals' : k === 'diplomacy:reparations' ? 'payments' : `${noun}s`)}${tail}`);
  if (beastLine.length) lines.push(['Great beasts', [`${beastLine.join(', ')}.`]]);
  const dm = {};
  for (const e of c.list) if (e.cat === 'demon' || e.cat === 'hero') dm[e.sub] = (dm[e.sub] || 0) + 1;
  const demonLine = [['birth', 'sovereign', ' born'], ['corruption', 'realm', ' corrupted or taken'], ['war', 'front', ' opened by its generals'], ['camp', 'camp', ' made'], ['battle', 'battle', ''], ['cannibal', 'host', ' that ate its own'], ['war-won', 'war', ' won'], ['repelled', 'war', ' lost by its host'], ['freed', 'dominion', ' freed'], ['hero-called', 'hero', ' called by the gods'], ['hero-deed', 'heroic deed', ''], ['duel', 'duel', ' with the sovereign'], ['hero-fall', 'hero', ' fell to the dark'], ['fall', 'sovereign', ' slain'], ['coup', 'coup', ' against a tainted ruler'], ['prince', 'prince or princess', ' of the throne grown'], ['child-turns', 'child', ' of the throne turned against it']]
    .filter(([k]) => dm[k]).map(([k, noun, tail]) => `${plural(dm[k], noun, k === 'duel' ? 'duels' : k === 'war-won' ? 'wars' : k === 'cannibal' ? 'hosts' : k === 'war' ? 'fronts' : k === 'corruption' ? 'realms' : k === 'freed' ? 'dominions' : k === 'prince' ? 'princes or princesses' : k === 'child-turns' ? 'children' : `${noun}s`)}${tail}`);
  const isHero = (t) => /hero|duel/.test(t);
  const deeds = demonLine.filter(isHero), dark = demonLine.filter((t) => !isHero(t));
  if (dark.length) lines.push(['The demon sovereign', [`${dark.join(', ')}.`]]);
  if (deeds.length) lines.push(['Heroes', [`${deeds.join(', ')}.`]]);
  const monsters = [];
  if (c.raids) monsters.push(`Great beasts attacked ${plural(c.raids, 'time')}. `);
  if (c.slain.length) monsters.push('Slain: ', ...names(c.slain), '.');
  if (monsters.length) lines.push(['Monsters', monsters]);
  const legend = [];
  if (c.wonders.length) legend.push('Wonders completed: ', ...names(c.wonders), '. ');
  if (c.wondersLost.length) legend.push('Lost: ', ...names(c.wondersLost), '. ');
  if (c.artifacts) legend.push(`${plural(c.artifacts, 'legendary work')} forged.`);
  if (legend.length) lines.push(['Legends', legend]);

  const points = c.list.filter((e) => e.importance >= 4 && e.year > 0).sort((x, y) => y.importance - x.importance || x.id - y.id).slice(0, 10).sort((x, y) => x.id - y.id);
  return { from, to, end, total: c.list.length, lines, points, ongoing: to > sim.year };
}
