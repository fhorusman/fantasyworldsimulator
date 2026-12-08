// Stage 36: echoes. A great record (importance 4 or 5) is heard again about 1, 5 and 25 years later: survivors, a
// memorial, a vow, a grudge, a name given to a field. Words and records only: nothing here draws on `sim.rng` or
// changes the world. Everything due for one realm in one year is told in a single record.
import { hash2, hashStr } from '../core/rng.js';
import { holder, handFull } from './hands.js';

const roll = (sim, id, salt) => (hash2(hashStr(`echo:${sim.world.seed}`), id, salt) % 1000) / 1000;
const pick = (sim, id, salt, list) => list[hash2(hashStr(`echo:${sim.world.seed}`), id, salt) % list.length];
const num = (s) => Number(String(s).replace(/,/g, ''));
const toll = (text) => { const m = /(\d[\d,]*)(?:\s+\w+){0,2}?\s+(?:died|dead|perished|were killed|were slain|lost their lives|starved|had died)/.exec(text || ''); return m ? num(m[1]) : null; };

// called for every record as it is logged: a great one is put by to be heard again
// `voice` names the two sides of the record, if it has two: [who did it or won, who it was done to or lost]
export function note(sim, ev, voice) {
  if (ev.importance < 4 || !ev.title) return;
  const Q = (sim.echoes ||= { due: new Map(), names: new Map(), sides: new Map() });
  const sides = [voice?.winner ?? voice?.actor, voice?.loser ?? voice?.foe];
  if (sides[0] != null && sides[1] != null) Q.sides.set(ev.id, sides);
  const wait = [];
  // the greatest records are always heard again early or after about five years; three in four of the others are
  const great = ev.importance >= 5, early = roll(sim, ev.id, 1);
  if (early < (great ? 0.55 : 0.4)) wait.push([1, 1]);
  if (early >= (great ? 0.55 : 0.4) ? great || early < 0.76 : roll(sim, ev.id, 2) < 0.1) wait.push([5, 4 + Math.floor(roll(sim, ev.id, 3) * 3)]);
  if (roll(sim, ev.id, 4) < (great ? 0.6 : 0.12)) wait.push([25, 22 + Math.floor(roll(sim, ev.id, 5) * 7)]);
  for (const [window, years] of wait) {
    const at = sim.year + years;
    if (!Q.due.has(at)) Q.due.set(at, []);
    Q.due.get(at).push({ id: ev.id, window });
  }
}

const GRIM = new Set(['disaster', 'battle', 'stampede', 'monster', 'fall']);
const years = (n) => (n === 1 ? 'A year' : `${n} years`);
const EPITHETS = ['Weeping', 'Silent', 'Black', 'Broken', 'Long', 'Widow’s', 'Ashen', 'Bitter', 'Quiet', 'Red'];
const GROUNDS = ['Field', 'Hollow', 'Meadow', 'Ford', 'Acre', 'Slope', 'Stones', 'Common'];

// what the echo says about one record; returns null when nothing fitting is left to say
function tell(sim, ev, window) {
  const ago = sim.year - ev.year;
  const town = ev.settlements.length ? sim.settlements[ev.settlements[0]] : null;
  // the realm remembering is the one that suffered: the loser or the attacked, else the town's own
  const sides = sim.echoes.sides.get(ev.id);
  const own = sides ? sides[1] : town && ev.realms.includes(town.realm) ? town.realm : ev.realms[0];
  const realm = own != null ? sim.realms[own] : null;
  const foe = sides ? sim.realms[sides[0]] : null;
  const dead = toll(ev.plain || ev.text);
  const f = {
    ago: years(ago), title: ev.title.replace(/^(Great )?War declared: /, 'the outbreak of the '), year: ev.year, place: town?.name, realm: realm?.name, other: foe?.name,
    dead: dead > 0 ? dead.toLocaleString('en-US') : null,
  };
  // a town that has since passed to others is not asked to remember on this realm's behalf
  const ours = town && (!realm || town.realm === realm.id);
  const alive = ours && town.state === 'alive', gone = town && town.state !== 'alive';
  const standing = realm && realm.alive;
  const grim = GRIM.has(ev.cat) || (dead || 0) > 0;
  const options = [];
  const add = (kind, ok, lines) => { if (ok) for (const l of lines) options.push([kind, l]); };
  const quarrel = (ev.cat === 'war' || ev.cat === 'battle' || ev.cat === 'peace') && foe && realm && foe !== realm && foe.alive && realm.alive;
  if (ev.cat === 'war' && foe && realm) {
    const on = sim.wars.some((w) => w.active && w.event === ev.id);
    add('war', on, ['{ago} after ‘{title}’, the war was still not over, and {realm} was still sending people to it.', '{ago} on from ‘{title}’, nobody in {realm} spoke any longer of a short war.']);
    add('after', !on, ['{ago} after ‘{title}’, the fighting was over, and people in {realm} argued about what it had been for.', '{ago} on, those in {realm} who went out after ‘{title}’ and came home told it differently from those who had not.']);
  }
  if (window === 1) {
    add('survivors', grim && alive, ['{ago} after ‘{title}’, {place} was still mending.', '{ago} on from ‘{title}’, those who came through it at {place} would not speak of it to strangers.', 'At {place}, {ago} after ‘{title}’, there were still doors that nobody opened.']);
    add('survivors', grim && alive && f.dead, ['{ago} after ‘{title}’, {place} was still setting places for some of the {dead} who died.']);
    add('survivors', grim && gone, ['{ago} after ‘{title}’, nobody had come back to live at {place}.']);
    add('vow', grim && standing, ['{ago} after ‘{title}’, people in {realm} swore it would not find them so unready again.', '{ago} on, a vow was made in {realm} over ‘{title}’ of year {year}.']);
    add('talk', true, ['{ago} after ‘{title}’, the first songs about it were going round, none of them agreeing.', '{ago} on, people still stopped talking when ‘{title}’ was named.', '{ago} on, ‘{title}’ was still argued over wherever people gathered.', '{ago} after ‘{title}’, the telling of it had already begun to change.']);
  } else if (window === 5) {
    add('memorial', grim && alive, ['{place} raised a stone for ‘{title}’ of year {year}.', '{ago} after ‘{title}’, {place} set aside one evening to remember it.']);
    add('memorial', grim && alive && f.dead, ['{place} cut a stone for the {dead} dead of ‘{title}’.']);
    add('memorial', grim && gone, ['Travellers began to leave a cairn by the road for {place}, in memory of ‘{title}’.']);
    add('grudge', quarrel && ev.cat !== 'war', ['{ago} after ‘{title}’, there were still houses in {realm} that would not drink with anyone from {other}.', '{ago} on, {realm} had not forgiven {other} for ‘{title}’.']);
    add('survivors', ev.cat === 'rise' && standing, ['{ago} after ‘{title}’, {realm} still stood, and began to speak of its founding as an old thing.']);
    add('talk', true, ['{ago} on, pedlars were selling printed accounts of ‘{title}’, most of them wrong.', '{ago} after ‘{title}’, a question about it could still start a quarrel at supper.', '{ago} after ‘{title}’, there was a proper way to tell it, and people who objected to it.', '{ago} after ‘{title}’, children who had not seen it played at it in the lanes.', '{ago} on, ‘{title}’ had become the way people dated other things.']);
  } else {
    add('name', grim && alive, ['{ago} after ‘{title}’, the ground outside {place} is called the {name}.', 'People at {place} have taken to calling the place of ‘{title}’ the {name}.']);
    add('memorial', grim && alive, ['{ago} after ‘{title}’, {place} still gathers once a year for it.', '{ago} on, the stone at {place} for ‘{title}’ was cleaned and its letters cut again.']);
    add('memorial', grim && gone, ['{ago} after ‘{title}’, {place} is remembered mostly for how it was lost.']);
    add('grudge', quarrel, ['{ago} after ‘{title}’, children in {realm} are still taught that the fault lay with {other}.']);
    add('talk', realm && !realm.alive, ['{ago} after ‘{title}’, with {realm} itself gone, a few families still keep its story.']);
    add('talk', true, ['{ago} after ‘{title}’, the songs are surer of it than the people who saw it.', '{ago} on, the account of ‘{title}’ is read out more often than it is believed.', '{ago} after ‘{title}’, two towns claim to have the true telling.', 'A new generation hears of ‘{title}’ from year {year} and argues about it.']);
  }
  // the specific kinds are preferred to mere talk
  const specific = options.filter((o) => o[0] !== 'talk');
  const pool = specific.length && roll(sim, ev.id, window + 20) < 0.85 ? specific : options;
  if (!pool.length) return null;
  const [kind, line] = pick(sim, ev.id, window + 30, pool);
  let name = null;
  if (kind === 'name') {
    const Q = sim.echoes;
    name = Q.names.get(town.id) || `${pick(sim, ev.id, 40, EPITHETS)} ${pick(sim, ev.id, 41, GROUNDS)}`;
    Q.names.set(town.id, name);
  }
  const text = line.replace(/\{(\w+)\}/g, (_, k) => (k === 'name' ? name : f[k])).replace(/\b([Tt])he The\b/g, '$1he');
  return { kind, text: (text.charAt(0).toUpperCase() + text.slice(1)).replace(/, A year/, ', a year'), ev, town: alive || gone ? town : null, realm };
}

// words from whoever would be asked about it; {what} is "the winter of year 124"
const SAYS = {
  survivors: ['I still count who is at the table, because of {what}.', 'We mended what we could after {what}. Not all of it mends.', 'Ask me another year about {what}. Not yet.', 'The roof is new. I am not, since {what}.', 'You learn who your neighbours are from {what}.', 'I kept one thing from before {what}. Only one.', 'People ask how we managed after {what}. Badly, then less badly.', 'The first harvest after {what} tasted of nothing.'],
  vow: ['After {what}, we sleep with the lamp trimmed and the cart loaded.', 'I swore over {what} that we would not be caught so again.', 'Let {what} be the last of its kind for us.', 'I have put my name to a promise because of {what}.', 'We drill on the green now. Blame {what}.', 'Whoever forgets {what} can answer to me.', 'We owe those of {what} a better watch than they had.'],
  memorial: ['The stone is small, but it speaks for {what}, and that is enough.', 'I bring my children so that {what} is more than words to them.', 'Somebody has to keep the memory of {what}. It may as well be me.', 'We read the names from {what} slowly. There is no hurry now.', 'Some come for {what} who were not born then.', 'I light one lamp for {what} and one for whoever forgot to.', 'The bell for {what} is cracked, and we ring it anyway.'],
  grudge: ['My family would not forgive {what}, and I see no reason to improve on them.', 'They may call {what} finished. We have not.', 'I am polite to them. I remember {what} while I am doing it.', 'Write down {what} so that politeness does not erase it.', 'Trade with them if you must. Do not tell me {what} is paid for.', 'Every treaty since {what} I have read twice.'],
  name: ['Nobody ploughs there willingly since {what}.', 'The young use the new name and never ask about {what}.', 'Call the ground what you like. It remembers {what}.', 'I took the long path past it again. {What} does that.', 'A name is what we could afford to build for {what}.'],
  war: ['They said {what} would be short. I have stopped repeating it.', 'I have sent more names home from {what} than I care to count.', 'Ask me when {what} ends. If I am here to be asked.', 'The new ones did not even hear how {what} began.', '{What} has outlived the reasons I was given for it.'],
  after: ['I have read every account of {what}, and none says what it bought.', 'The ones who wanted {what} remember it fondly. Few others.', '{What} is finished. The accounts of it are not.', 'Somebody should write what {what} cost before they forget.', 'We are told {what} settled things. I am waiting to see which.'],
  talk: ['Everyone tells {what} differently now.', 'I no longer trust any one account of {what}, my own included.', 'Half of what is said of {what} was added later.', 'The tavern version of {what} has a dragon in it now.', 'I have three letters about {what} and they agree on the date.', 'Ask two old people about {what} and fetch a chair.', 'The story of {what} gets tidier every year.', 'Somebody is always sure what {what} meant.'],
};
const KIND = { war: 'The war goes on', after: 'After the war', survivors: 'Survivors', vow: 'A vow', memorial: 'A memorial', grudge: 'A grudge', name: 'A name given', talk: 'The telling' };
const ROLE = { war: 'captain', after: 'chronicler', survivors: 'reeve', vow: 'captain', memorial: 'priest', grudge: 'chronicler', name: 'reeve', talk: 'chronicler' };
const NOUN = { war: 'the war', battle: 'the battle', peace: 'the peace', disaster: 'the disaster', stampede: 'the stampede', monster: 'the beast', fall: 'the fall', rise: 'the founding', hero: 'the hero’s road', demon: 'the shadow', politics: 'the upheaval', legend: 'the great deed', religion: 'the holy matter', craft: 'the great working', diplomacy: 'the pact' };
const SUB_NOUN = { wildfire: 'the fire', winter: 'the winter', flood: 'the flood', earthquake: 'the quake', eruption: 'the eruption', tsunami: 'the great wave', hurricane: 'the storm', famine: 'the famine', plague: 'the sickness' };

export function year(sim) {
  const Q = sim.echoes;
  const due = Q?.due.get(sim.year);
  if (!due) return;
  Q.due.delete(sim.year);
  // one record a year for each realm: the greatest is told, the others are named with it
  const groups = new Map();
  for (const d of due) {
    const ev = sim.events[d.id];
    const key = ev.realms[0] ?? (ev.settlements.length ? `s${ev.settlements[0]}` : 'world');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...d, ev });
  }
  for (const list of groups.values()) {
    list.sort((a, b) => b.ev.importance - a.ev.importance || a.id - b.id);
    const told = tell(sim, list[0].ev, list[0].window);
    if (!told) continue;
    const { ev, kind, town, realm } = told;

    const others = [...new Map(list.slice(1).filter((d) => d.id !== ev.id).map((d) => [d.id, d.ev])).values()];
    const also = others.length ? ` Also remembered that year: ${others.slice(0, 3).map((o) => `‘${o.title}’ (year ${o.year})`).join(', ')}${others.length > 3 ? ` and ${others.length - 3} more` : ''}.` : '';
    const who = realm ? holder(sim, ROLE[kind], realm.id, ROLE[kind] === 'reeve' ? town?.id ?? null : null) : null;
    // the line least used so far, about "the winter of year 124"
    const used = (Q.used ||= new Map()), least = Math.min(...SAYS[kind].map((x) => used.get(x) || 0));
    const line = pick(sim, ev.id, sim.year, SAYS[kind].filter((x) => (used.get(x) || 0) === least));
    if (who) used.set(line, least + 1);
    const what = `${SUB_NOUN[ev.sub] || NOUN[ev.cat] || 'that matter'} of year ${ev.year}`;
    let quote = line.replace('{what}', what).replace('{What}', what[0].toUpperCase() + what.slice(1));
    if ((Q.said ||= new Set()).has(quote) && realm) quote = `${quote} We still speak of it in ${realm.name}, in year ${sim.year}.`;
    Q.said.add(quote);
    const say = who ? `${handFull(who)} said: “${quote}”` : '';
    sim.log({
      cat: 'echo', sub: 'echo', title: `Remembered: ${ev.title}`, text: told.text + also, say, importance: 2,
      x: ev.x, y: ev.y, settlements: town ? [town.id] : [], realms: realm ? [realm.id] : [], causes: [ev.id, ...others.map((o) => o.id)], hands: who ? [who.id] : [],
      fields: [['Years since', String(sim.year - ev.year)], ['Kind', KIND[kind]]],
    });
  }
}
