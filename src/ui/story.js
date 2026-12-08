// Stage 37: stitched stories and pacing. Everything here only reads the records: nothing is added to the world,
// nothing is deleted and nothing draws on a random stream, so a seed's history is untouched.
//   storyOf   a war, hero, ruling house, great beast or realm told in chapters, joined by the records' cause links
//   sceneOf   a longer setting for a record of high importance
//   yearOf    one year, with its lesser records folded into a line for each realm
import { fullName } from '../sim/realms.js';

// ---- wars ------------------------------------------------------------------------
const warCache = new WeakMap();
// every record belonging to each war, gathered as the years pass
function warIndex(sim) {
  let c = warCache.get(sim);
  if (!c) warCache.set(sim, (c = { n: 0, byName: new Map() }));
  for (; c.n < sim.events.length; c.n++) {
    const e = sim.events[c.n];
    const f = e.fields.find((q) => q[0] === 'War');
    if (!f) continue;
    let list = c.byName.get(f[1]);
    if (!list) c.byName.set(f[1], (list = []));
    list.push(e.id);
  }
  return c.byName;
}
export const warIds = (sim, w) => [...new Set([w.event, ...(warIndex(sim).get(w.name) || []), ...w.battles, ...(sim.events[w.event]?.effects || [])])].sort((a, b) => a - b);

// the war a record belongs to, or null. Two wars may share a name: the latest one begun by then is meant.
export function warOf(sim, e) {
  const name = e.fields.find((q) => q[0] === 'War')?.[1];
  if (!name) return null;
  let found = null;
  for (const w of sim.wars) if (w.name === name && w.event <= e.id) found = w;
  return found;
}

// ---- words -----------------------------------------------------------------------
const field = (e, name) => e.fields.find((q) => q[0] === name)?.[1];
const sentences = (t) => String(t || '').split(/(?<=[.!?]”?)\s+(?=[A-Z“‘\d])/).filter(Boolean);
const quoted = (e) => `‘${e.title}’`;
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const yearsList = (ys) => (ys.length === 1 ? `year ${ys[0]}` : `years ${list(ys.map(String))}`);

// the record in a sentence or two, from its own plain words; an ending is given a little more room
export function gistOf(e, ending = false) {
  if (e.cat === 'battle' && field(e, 'Victor')) {
    const result = field(e, 'Result');
    return `${field(e, 'Victor')} won the ${e.title}.${result ? ` ${result}` : ''}`;
  }
  const s = sentences(e.plain || e.text);
  if (!s.length) return `${e.title}.`;
  let out = s[0];
  if (ending) { for (let i = 1; i < 3 && s[i] && out.length + s[i].length < 320; i++) out += ` ${s[i]}`; }
  else if (s[1] && (e.cat === 'war' || e.cat === 'peace' || out.length < 60) && out.length + s[1].length < 300) out += ` ${s[1]}`;
  // a roll of many names is not a sentence anyone reads
  return out.length > 320 ? `${e.title}.` : out;
}

// how much a record turns a story: its weight, then how much came of it
const weight = (e) => e.importance * 10 + Math.min(6, e.effects.length) + (e.causes.length ? 1 : 0);
// `each` limits how many of one kind are told, so that a chapter is not five declarations of war in a row
function turning(events, n, each = n) {
  const kinds = new Map(), out = [];
  for (const e of [...events].sort((a, b) => weight(b) - weight(a) || a.id - b.id)) {
    if (out.length >= n) break;
    const had = kinds.get(e.cat) || 0;
    if (had >= each) continue;
    kinds.set(e.cat, had + 1);
    out.push(e);
  }
  return out.sort((a, b) => a.id - b.id);
}

// Each record becomes a sentence with its year, and a word on what brought it about when a cause link says so.
// `inStory` holds every record of the story and `opening` the one that began it, which need not be named again.
// A cause already named once in the story (`said_`) is not named a second time.
function tie(sim, events, inStory, opening, { said: said_ = new Set(), ending = false } = {}) {
  let last = null, lastYear = null;
  return events.map((e) => {
    const causes = e.causes.filter((c) => c !== opening && c !== e.id && !said_.has(c));
    let why = '';
    if (last != null && e.causes.includes(last) && last !== opening) why = 'as a result';
    else if (causes.length) {
      const own = causes.filter((c) => inStory.has(c));
      const c = sim.events[(own.length ? own : causes).at(-1)];
      said_.add(c.id);
      why = `${own.length ? 'because of' : 'after'} ${quoted(c)}${c.year < e.year - 1 ? ` of year ${c.year}` : ''}`;
    }
    const when = e.year === lastYear ? 'the same year' : `year ${e.year}`;
    last = e.id; lastYear = e.year;
    let said = gistOf(e, ending);
    // the same reason for war, given once in a story, is not given again
    const reason = /\s*The cause: .*$/.exec(said)?.[0];
    if (reason) { if (said_.has(reason)) said = said.slice(0, -reason.length); else said_.add(reason); }
    const stop = /[.!?]”?$/.exec(said)?.[0] || '.';
    return { id: e.id, year: e.year, realms: e.realms, settlements: e.settlements, hands: e.hands, text: `${said.replace(/[.!?]”?$/, '')} (${[when, why].filter(Boolean).join(', ')})${stop}` };
  });
}

const chapter = (title, items, intro = '', outro = '') => {
  const years = items.map((i) => i.year);
  return { title, intro, outro, items, from: years.length ? Math.min(...years) : null, to: years.length ? Math.max(...years) : null };
};
const records = (sim, ids) => [...new Set(ids)].map((i) => sim.events[i]).filter((e) => e && e.sub !== 'echo').sort((a, b) => a.id - b.id);
const aftermath = (sim, e) => (e ? e.effects.map((i) => sim.events[i]).filter((x) => x && x.sub !== 'echo') : []);
const remembered = (sim, e) => {
  const years = e ? [...new Set(e.effects.map((i) => sim.events[i]).filter((x) => x?.sub === 'echo').map((x) => x.year))] : [];
  return years.length ? `It was spoken of again in ${yearsList(years)}.` : '';
};

// ---- the five kinds of story -------------------------------------------------------
function warStory(sim, id) {
  const said = new Set();
  const w = sim.wars[id];
  if (!w) return null;
  const all = records(sim, warIds(sim, w)), inStory = new Set(all.map((e) => e.id));
  const open = sim.events[w.event];
  const end = w.active ? null : [...all].reverse().find((e) => e.cat === 'peace') || null;
  const roots = turning(open.causes.map((i) => sim.events[i]).filter((e) => e && e.sub !== 'echo'), 2);
  const chapters = [chapter('How it began', tie(sim, [...roots, open], new Set([...inStory, ...roots.map((e) => e.id)]), null))];
  // taxes and court talk that merely followed the declaration are not turns of the war
  const middle = all.filter((e) => e.id !== open.id && e !== end && !roots.includes(e) && (!end || e.id < end.id) && (field(e, 'War') === w.name || !['economy', 'trade', 'court'].includes(e.cat)));
  const fought = middle.filter((e) => e.cat === 'battle' && field(e, 'Victor'));
  const wins = new Map();
  for (const b of fought) wins.set(field(b, 'Victor'), (wins.get(field(b, 'Victor')) || 0) + 1);
  const ranked = [...wins].sort((a, b) => b[1] - a[1]);
  const tally = fought.length ? `${many(fought.length, 'battle')} ${fought.length === 1 ? 'was' : 'were'} fought. ${list(ranked.slice(0, 3).map(([n, k]) => `${n} won ${k}`))}${ranked.length > 3 ? ', and others the rest' : ''}.` : '';
  if (middle.length) chapters.push(chapter('The turns', tie(sim, turning(middle, 5), inStory, open.id, { said }), tally));
  if (end) {
    const after = turning(aftermath(sim, end).filter((e) => !inStory.has(e.id)), 2);
    chapters.push(chapter('How it ended', tie(sim, [end, ...after], inStory, open.id, { said, ending: true }), '', remembered(sim, end)));
  } else if (!w.active) chapters.push(chapter('How it ended', [], `The fighting stopped in year ${w.end}.`));
  else {
    const lead = Math.abs(w.score) < 8 ? 'neither side is ahead' : w.score > 0 ? 'the attackers are ahead' : 'the defenders are ahead';
    chapters.push(chapter('Where it stands', [], `It is the ${nth(sim.year - w.start + 1)} year of fighting, and ${lead}.`));
  }
  return { title: w.name, sub: w.active ? `A war since year ${w.start}` : `A war of years ${w.start}–${w.end}`, over: !w.active, chapters, link: { kind: 'event', id: w.event } };
}

// a long run of records split into at most `most` chapters of the middle of a life
function stretches(sim, events, inStory, opening, titles, per, said) {
  if (!events.length) return [];
  const n = events.length > per * 2 ? titles.length : 1;
  const size = Math.ceil(events.length / n);
  return Array.from({ length: n }, (_, i) => events.slice(i * size, (i + 1) * size)).filter((part) => part.length)
    .map((part, i, parts) => chapter(parts.length > 1 ? titles[i] : titles[0].replace(/^The early /, 'The '), tie(sim, turning(part, per), inStory, opening, { said })));
}

function heroStory(sim, id) {
  const said = new Set();
  const h = sim.demon?.heroes[id];
  if (!h) return null;
  const c = sim.chars[h.ch];
  const all = records(sim, h.events).filter((e) => e.sub !== 'epic'), inStory = new Set(all.map((e) => e.id));
  if (!all.length) return null;
  const over = h.endYear != null;
  const first = all[0], tail = over ? all.slice(1).slice(-2) : [];
  const middle = all.slice(1, all.length - tail.length);
  const chapters = [chapter('The call', tie(sim, [first], inStory, null)), ...stretches(sim, middle, inStory, first.id, ['The early road', 'The later road'], 5, said)];
  if (over) chapters.push(chapter('How the road ended', tie(sim, tail, inStory, first.id, { said, ending: true }), '', `The road ended in year ${h.endYear}.`));
  else chapters.push(chapter('Where the road stands', [], `${c.name} is still on the road, ${many(sim.year - first.year, 'year')} after the call.`));
  return { title: `The road of ${c.name}`, sub: over ? `A hero, called in year ${first.year}` : `A hero on the road since year ${first.year}`, over, chapters, link: { kind: 'hero', id: +id } };
}

function beastStory(sim, id) {
  const said = new Set();
  const b = sim.beasts[id];
  if (!b) return null;
  const all = records(sim, b.history), inStory = new Set(all.map((e) => e.id));
  if (!all.length) return null;
  const over = !b.alive;
  const first = all[0], last = over && all.length > 1 ? all.at(-1) : null;
  const middle = all.slice(1, last ? -1 : undefined);
  const chapters = [chapter('First heard of', tie(sim, [first], inStory, null))];
  const strikes = middle.filter((e) => e.sub === 'beast-raid').length, hunts = middle.filter((e) => e.sub === 'failed-hunt').length;
  const tally = [strikes ? `struck ${many(strikes, 'time')}` : '', hunts ? `outlasted ${many(hunts, 'hunt')}` : ''].filter(Boolean);
  if (middle.length) chapters.push(chapter('Its ravages', tie(sim, turning(middle, 6), inStory, first.id, { said }), tally.length ? `It ${list(tally)}.` : ''));
  if (over) chapters.push(chapter('How it ended', last ? tie(sim, [last], inStory, first.id, { said, ending: true }) : [], '', last ? remembered(sim, last) : 'It is gone from the world.'));
  else chapters.push(chapter('Where it stands', [], `${b.name} still lives. The last word of it was written in year ${all.at(-1).year}.`));
  return { title: `The tale of ${b.name}`, sub: `${b.label}${over ? ' · gone' : ' · still living'}`, over, chapters, link: { kind: 'beast', id: +id } };
}

// the runs of one house on one throne: [{ start, rulers }], where start is the place in the realm's line
export function houses(sim, realm) {
  const out = [];
  realm.rulers.forEach((cid, i) => {
    const c = sim.chars[cid];
    const run = out.at(-1);
    if (run && run.house === c.house) run.rulers.push(c);
    else out.push({ start: i, house: c.house, rulers: [c] });
  });
  return out;
}
const crownedIn = (realm, c) => c.crowned ?? c.since ?? realm.founded;
// who held the throne of a realm in a given year, as far as the records say
export function rulerIn(sim, realm, year) {
  let found = null;
  for (const id of realm.rulers) { const c = sim.chars[id]; if (crownedIn(realm, c) <= year) found = c; }
  return found && (found.died == null || found.died >= year) ? found : null;
}

const HOUSE_CATS = new Set(['rise', 'fall', 'politics', 'war', 'peace', 'court', 'legend']);
function houseStory(sim, id, start) {
  const said = new Set();
  const realm = sim.realms[id];
  const run = realm && houses(sim, realm).find((h) => h.start === +start);
  if (!run) return null;
  const nextCrowned = realm.rulers[run.start + run.rulers.length];
  const over = nextCrowned != null || !realm.alive;
  const from = crownedIn(realm, run.rulers[0]);
  const to = nextCrowned != null ? crownedIn(realm, sim.chars[nextCrowned]) : realm.alive ? sim.year : realm.fallen;
  const all = records(sim, realm.history).filter((e) => HOUSE_CATS.has(e.cat) && e.realms[0] === realm.id && e.year >= from && e.year <= to);
  const inStory = new Set(all.map((e) => e.id));
  const rise = turning(all.filter((e) => e.year <= from + 1 && (e.cat === 'politics' || e.cat === 'rise')), 2);
  const founding = run.start === 0 && !rise.length ? `The house of ${run.house} held ${realm.name} from its first written year.` : '';
  const chapters = [chapter('How it came to the throne', tie(sim, rise, inStory, null), founding || `${fullName(run.rulers[0])} took the throne of ${realm.name} in year ${from}.`)];
  const told = new Set(rise.map((e) => e.id));
  const reigns = run.rulers.map((c, i) => {
    const a = crownedIn(realm, c), b = i + 1 < run.rulers.length ? crownedIn(realm, run.rulers[i + 1]) : to;
    // the year a crown passes belongs to both reigns: its records go to the first of them
    const events = all.filter((e) => !told.has(e.id) && e.year >= a && e.year <= b && e.importance >= 3);
    for (const e of events) told.add(e.id);
    return { c, a, b, events };
  });
  // a long line is told through its fullest reigns, and the others are named
  const full = new Set([...reigns].sort((x, y) => y.events.length - x.events.length).slice(0, 6));
  const quiet = reigns.filter((r) => !full.has(r));
  for (const r of reigns.filter((x) => full.has(x))) chapters.push(chapter(`The reign of ${fullName(r.c)}`, tie(sim, turning(r.events, 3, 2), inStory, null, { said }), `${fullName(r.c)} held the throne from year ${r.a} to year ${r.b}.${r.events.length ? '' : ' Little was written of it.'}`));
  if (quiet.length) chapters.push(chapter('The quieter reigns', [], `${list(quiet.map((r) => `${fullName(r.c)} (from year ${r.a})`))} also held the throne.`));
  const lastRuler = run.rulers.at(-1);
  if (over) {
    const end = turning(all.filter((e) => !told.has(e.id) && e.year >= to - 1 && (e.cat === 'politics' || e.cat === 'fall')), 2);
    const how = nextCrowned != null ? `The house lost the throne in year ${to}, when ${fullName(sim.chars[nextCrowned])} followed ${fullName(lastRuler)}.` : `The house fell with the realm in year ${to}.`;
    chapters.push(chapter('How it ended', tie(sim, end, inStory, null, { said, ending: true }), how));
  } else chapters.push(chapter('Where it stands', [], `${fullName(lastRuler)} holds the throne, the ${nth(run.rulers.length)} of the house to do so.`));
  return { title: `The House of ${run.house}`, sub: `Rulers of ${realm.name}, years ${from}–${over ? to : 'now'}`, over, chapters, link: { kind: 'realm', id: realm.id } };
}

function realmStory(sim, id) {
  const said = new Set();
  const r = sim.realms[id];
  if (!r) return null;
  const all = records(sim, r.history), inStory = new Set(all.map((e) => e.id));
  if (!all.length) return null;
  const over = !r.alive;
  const first = all.find((e) => e.cat === 'rise' && e.realms[0] === r.id) || all[0];
  const fall = over ? [...all].reverse().find((e) => e.cat === 'fall' && e.realms[0] === r.id) || null : null;
  const chapters = [chapter('How it began', tie(sim, [first], inStory, null))];
  const centuries = new Map();
  for (const e of all) {
    if (e === first || e === fall || e.importance < 3) continue;
    const k = Math.max(0, Math.floor((e.year - 1) / 100));
    if (!centuries.has(k)) centuries.set(k, []);
    centuries.get(k).push(e);
  }
  for (const [k, events] of [...centuries].sort((a, b) => a[0] - b[0])) {
    const wars = events.filter((e) => e.cat === 'war').length, disasters = events.filter((e) => e.cat === 'disaster').length;
    const tally = [wars ? many(wars, 'declaration of war', 'declarations of war') : '', disasters ? many(disasters, 'great disaster') : ''].filter(Boolean);
    chapters.push(chapter(`Years ${k * 100 + 1}–${(k + 1) * 100}`, tie(sim, turning(events, 5, 2), inStory, first.id, { said }), tally.length ? `These years brought ${list(tally)}.` : ''));
  }
  if (over) chapters.push(chapter('How it ended', fall ? tie(sim, [fall], inStory, first.id, { said, ending: true }) : [], '', fall ? remembered(sim, fall) : `It fell in year ${r.fallen}.`));
  else {
    const c = sim.ruler(r);
    const wars = sim.wars.filter((w) => w.active && (w.att.includes(r.id) || w.def.includes(r.id)));
    chapters.push(chapter('Where it stands', [], `${c ? `${fullName(c)} rules` : 'The throne is empty'}. The realm holds ${many(r.places, 'settlement')}${wars.length ? ` and is fighting ${list(wars.map((w) => `the ${w.name.replace(/^The /, '')}`))}` : ' and is at peace'}.`));
  }
  return { title: `The story of ${r.name}`, sub: over ? `A realm of years ${r.founded}–${r.fallen}` : `A realm since year ${r.founded}`, over, chapters, link: { kind: 'realm', id: r.id } };
}

const KINDS = { war: warStory, hero: heroStory, beast: beastStory, house: houseStory, realm: realmStory };
// keys read "war:3", "hero:0", "beast:2", "realm:5" or "house:5:2" (realm, then the place in its line of rulers)
export function storyOf(sim, key) {
  const [kind, id, start] = String(key).split(':');
  const story = KINDS[kind]?.(sim, Number(id), start);
  return story ? { ...story, key, kind } : null;
}
// the chapter a follower is up to: the latest one that has records, with the closing words of the story
export function currentChapter(story) {
  const last = story.chapters.at(-1);
  const written = [...story.chapters].reverse().find((c) => c.items.length) || last;
  return { title: last.title, intro: last.intro, outro: last.outro, items: written.items.slice(-3) };
}

// ---- longer scenes -----------------------------------------------------------------
const PLACE = {
  battle: ['fighting', (e) => e.cat === 'battle'], disaster: ['disaster', (e) => e.cat === 'disaster'],
  monster: ['monsters', (e) => e.cat === 'monster' || e.cat === 'stampede'], stampede: ['monsters', (e) => e.cat === 'monster' || e.cat === 'stampede'],
};
const choose = (id, lines) => lines[id % lines.length];

// what surrounds a great record, as far as the records themselves can say; empty for lesser ones
export function sceneOf(sim, e) {
  if (e.importance < 4 || e.sub === 'echo') return [];
  const out = [];
  const war = warOf(sim, e);
  if (war && war.event !== e.id) out.push(choose(e.id, [`It was part of the ${war.name.replace(/^The /, '')}, then in its ${nth(e.year - war.start + 1)} year.`, `By then the ${war.name.replace(/^The /, '')} was in its ${nth(e.year - war.start + 1)} year.`]));
  const realm = e.realms.length ? sim.realms[e.realms[0]] : null;
  if (realm) {
    if (e.cat === 'fall') out.push(`${realm.name} had stood for ${many(e.year - realm.founded, 'year')} under ${many(realm.rulers.length, 'ruler')}.`);
    else if (!['rise', 'politics', 'court'].includes(e.cat)) {
      const c = rulerIn(sim, realm, e.year);
      if (c) {
        const n = e.year - crownedIn(realm, c) + 1;
        out.push(choose(e.id, [`In ${realm.name} it was the ${nth(n)} year of ${fullName(c)}.`, `${fullName(c)} was then in the ${nth(n)} year of rule over ${realm.name}.`]));
      }
    }
  }
  const town = e.settlements.length ? sim.settlements[e.settlements[0]] : null;
  const like = PLACE[e.cat];
  if (town && like) {
    const before = [...new Set(town.history.filter((i) => i < e.id && sim.events[i].year < e.year && like[1](sim.events[i])).map((i) => sim.events[i].year))];
    out.push(before.length ? `${town.name} had known ${like[0]} before, in ${yearsList(before.slice(-3))}.` : `No earlier ${like[0]} is written of ${town.name}.`);
  }
  if (realm && e.cat === 'disaster') {
    for (let i = realm.history.indexOf(e.id) - 1; i >= 0; i--) {
      const p = sim.events[realm.history[i]];
      if (p.cat === 'disaster' && p.sub === e.sub && p.year < e.year) { out.push(`The last of its kind to touch ${realm.name} came ${many(e.year - p.year, 'year')} before, in year ${p.year}.`); break; }
    }
  }
  const causes = e.causes.map((i) => sim.events[i]).filter((c) => c && c.sub !== 'echo' && c.id !== war?.event);
  if (causes.length) out.push(`${choose(e.id, ['It came after', 'The road to it ran through', 'Behind it lay'])} ${list(turning(causes, 2).map((c) => `${quoted(c)} (year ${c.year})`))}.`);
  const after = aftermath(sim, e);
  if (after.length) out.push(`${choose(e.id, ['Out of it came', 'It led on to', 'In its wake came'])} ${list(turning(after, 3).map((c) => `${quoted(c)} (year ${c.year})`))}${after.length > 3 ? `, among ${after.length} consequences` : ''}.`);
  const again = remembered(sim, e);
  if (again) out.push(again);
  return out;
}

// ---- pacing ------------------------------------------------------------------------
// how a lesser record is counted in a digest line: by its kind, else by its category
const NOUNS = {
  'echo': ['remembrance'], 'road': ['road built', 'roads built'], 'tax': ['change of taxes', 'changes of taxes'], 'relief': ['relief of the poor', 'reliefs of the poor'], 'works': ['public work'], 'festival': ['festival'],
  'gathering': ['tribal gathering'], 'elders': ['ruling of the elders', 'rulings of the elders'], 'election': ['election'], 'succession': ['new ruler'], 'crushed': ['revolt crushed', 'revolts crushed'],
  'raid': ['raid'], 'clash': ['border clash', 'border clashes'], 'post': ['frontier post'], 'founded': ['new village'], 'city': ['town grown to a city', 'towns grown to cities'], 'fort': ['new fort'], 'resettled': ['place resettled', 'places resettled'], 'depleted': ['worked-out mine'],
  'insult': ['insult between courts', 'insults between courts'], 'gift': ['gift between courts', 'gifts between courts'], 'tribute': ['tribute paid', 'tributes paid'], 'guild': ['guild matter'], 'grain': ['sale of grain', 'sales of grain'], 'salt': ['matter of salt', 'matters of salt'], 'slavetrade': ['sale of slaves', 'sales of slaves'], 'embargo': ['embargo', 'embargoes'],
  'den-raid': ['raid from a den', 'raids from dens'], 'report': ['sighting of a beast', 'sightings of beasts'], 'trait': ['change in a ruler', 'changes in a ruler'], 'decision': ['royal decision'], 'clergy': ['matter of the clergy', 'matters of the clergy'], 'omen': ['omen'], 'rite': ['rite'], 'pilgrimage': ['pilgrimage'],
};
const CAT_NOUNS = {
  war: ['matter of war', 'matters of war'], battle: ['fight'], peace: ['peace'], disaster: ['lesser disaster'], stampede: ['stampede'], monster: ['monster trouble'], diplomacy: ['matter between courts', 'matters between courts'],
  legend: ['tale'], rise: ['rising'], fall: ['fall'], politics: ['matter of state', 'matters of state'], court: ['matter at court', 'matters at court'], settlement: ['change of settlement', 'changes of settlement'], religion: ['matter of faith', 'matters of faith'],
  economy: ['matter of the treasury', 'matters of the treasury'], trade: ['matter of trade', 'matters of trade'], lawless: ['trouble with outlaws', 'troubles with outlaws'], craft: ['matter of craft', 'matters of craft'], demon: ['deed of the dark', 'deeds of the dark'], hero: ['step on a hero’s road', 'steps on a hero’s road'],
};

export function digestLine(events) {
  const counts = new Map();
  for (const e of events) {
    const noun = NOUNS[e.sub] || CAT_NOUNS[e.cat] || ['other matter'];
    const key = noun[0];
    if (!counts.has(key)) counts.set(key, { n: 0, noun });
    counts.get(key).n++;
  }
  const parts = [...counts.values()].sort((a, b) => b.n - a.n).map(({ n, noun }) => (n === 1 ? `${/^[aeiou]/.test(noun[0]) ? 'an' : 'a'} ${noun[0]}` : `${n} ${noun[1] || `${noun[0]}s`}`));
  return `${list(parts)}.`;
}

// the first record of a year, by halving: records are written in order of years
function firstOf(sim, year) {
  let a = 0, b = sim.events.length;
  while (a < b) { const m = (a + b) >> 1; if (sim.events[m].year < year) a = m + 1; else b = m; }
  return a;
}

// one year, paced: the records that matter, and the lesser ones folded into one line for each realm
export function yearOf(sim, year) {
  const great = [], groups = new Map();
  let lesser = 0;
  for (let i = firstOf(sim, year); i < sim.events.length && sim.events[i].year === year; i++) {
    const e = sim.events[i];
    if (e.importance >= 3) { great.push(e); continue; }
    const key = e.realms[0] ?? -1;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
    lesser++;
  }
  const folds = [...groups].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).map(([realm, events]) => ({ realm: realm < 0 ? null : realm, events, text: digestLine(events) }));
  return { year, great, folds, lesser };
}
