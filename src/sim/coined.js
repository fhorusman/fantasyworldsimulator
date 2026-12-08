// Stage 39: coined culture and the idiom of the voices. A great event leaves something behind in the ways of those it
// struck: a saying, a name for a place, a day of remembrance or a thing no longer done. These pass to daughter cultures
// (culture.js copies them) and travel to neighbours. And the chronicle sometimes quotes a people in their own idiom.
// Words only, like voice.js and echoes.js: nothing here draws on a random stream or changes the world.
import { hash2, hashStr } from '../core/rng.js';
import { cultureOf, townCulture, distance, landOf, SAYINGS } from './culture.js';

export const COIN_KINDS = { saying: 'Saying', name: 'Name for a place', day: 'Day of remembrance', taboo: 'Taboo' };
const KEPT = 24;       // coined things one culture holds; the oldest are forgotten first
const GAP = 8;         // years between two new ones in one culture

const seedOf = (sim) => (sim._coinSeed ||= hashStr(`coined:${sim.world.seed}`));
const roll = (sim, id, salt) => (hash2(seedOf(sim), id, salt) % 1000) / 1000;
const pick = (sim, id, salt, list) => list[hash2(seedOf(sim), id, salt) % list.length];

// what kind of thing happened, or null for events that leave no mark on a people's talk
function theme(e) {
  const s = e.sub || '';
  if (e.cat === 'disaster') return /fire|smoke/.test(s) ? 'fire' : /flood|tsunami|hurricane|thaw/.test(s) ? 'water' : /famine|drought|winter|heat/.test(s) ? 'hunger' : s === 'plague' ? 'plague' : 'earth';
  if (e.cat === 'war' || e.cat === 'battle' || e.cat === 'peace') return 'war';
  if (e.cat === 'monster' || e.cat === 'stampede') return 'beast';
  if (e.cat === 'demon') return 'dark';
  if (e.cat === 'fall') return 'fall';
  if (e.cat === 'politics') return 'crown';
  return null;
}

const SAYING = {
  fire: ['Bank the fire as if {place} were watching.', 'Smoke first, sorrow after, as {place} learned.', 'Nobody at {place} laughed at the first spark twice.'],
  water: ['Build above the mark of year {year}.', 'The water at {place} did not knock.', 'Trust the river as far as {place} did, and no further.'],
  hunger: ['Fill the jar; remember {place}.', 'No one who saw year {year} leaves a crust.', 'A full barn forgets {place}. Do not be a barn.'],
  plague: ['Wash, and think of {place}.', 'In year {year} the healthy dug for the sick, then for each other.', 'Shut the door early, not late as {place} did.'],
  earth: ['What stood at {place} stood well, until it did not.', 'The ground made no promise in year {year}.', 'Build low and sleep light, as they do since {place}.'],
  war: ['Ask {place} what glory costs.', 'No spear at {place} knew who was right.', 'We paid for year {year} and we are paying yet.', 'Sharpen after {place}, not before.'],
  beast: ['Count the sheep, then count the sky, as at {place}.', 'The thing that came to {place} did not read treaties.', 'Never say the beast is old; they said it at {place}.'],
  dark: ['Not every kind voice is kind; remember year {year}.', 'The shadow came to {place} by invitation.', 'Look at who profits, as no one did before {place}.'],
  fall: ['Even {realm} thought it would last.', 'A crown is a hat; ask after {realm}.', 'Nothing is as settled as {realm} was.'],
  crown: ['A chair stays warm for no one, as {realm} found.', 'Since year {year}, nobody swears quickly.', 'When {place} speaks, let the great house listen.'],
};
const PLACE_NAMES = {
  fire: ['the Black Acres', 'the Cinder Field', 'the Smoking Hollow', 'the Red Night Ground'], water: ['the Drowned Steps', 'the High-Water Stones', 'the Silt Meadow', 'the Sorrow Ford'],
  hunger: ['the Lean Fields', 'the Empty Barn Lane', 'the Hollow Market', 'the Crust Gate'], plague: ['the Quiet Quarter', 'the Chalk Doors', 'the Long Ditch', 'the Shut Street'],
  earth: ['the Broken Terrace', 'the Fallen Stair', 'the Cracked Common', 'the Leaning Wall'], war: ['the Spear Meadow', 'the Widow’s Slope', 'the Red Ford', 'the Field of Shields'],
  beast: ['the Claw Gate', 'the Shadowed Pasture', 'the Torn Hedge', 'the Roaring Hill'], dark: ['the Ashen Cross', 'the Unlit Square', 'the Whisper Well', 'the Black Door'],
  fall: ['the Empty Throne Yard', 'the Last Banner Hill'], crown: ['the Oath Stones', 'the Turned Gate'],
};
const DAYS = {
  fire: ['Ash Eve', 'the Night of Buckets'], water: ['the Day of High Water', 'Lantern-on-the-Flood'], hunger: ['the Fast of the Empty Jar', 'Crust Day'], plague: ['the Day of Open Doors', 'the Washing Feast'],
  earth: ['the Still Hour', 'Standing-Stone Day'], war: ['the Day of Names', 'Shield Rest'], beast: ['the Watch Night', 'Horn Day'], dark: ['the Night of Every Lamp', 'Unmasking Day'], fall: ['the Day the Banner Came Down'], crown: ['Oath Day'],
};
const TABOOS = {
  fire: ['leaves no fire burning unwatched on a windy night', 'will not burn stubble in a dry month'], water: ['will not sleep below the old flood mark', 'will not speak lightly of a rising river'],
  hunger: ['will not throw bread to dogs', 'will not sell the last seed corn'], plague: ['will not share a cup with the fevered', 'will not leave the dead indoors overnight'],
  earth: ['will not raise a wall higher than its neighbour’s', 'will not mock a trembling of the ground'], war: ['will not hang a captured banner indoors', 'will not name a child for a battle'],
  beast: ['will not say a great beast’s name after dusk', 'will not take an egg from a high nest'], dark: ['will not answer a voice at the door at night', 'will not wear a mask at a feast'],
  fall: ['will not boast that a house will last for ever'], crown: ['will not drink to a ruler’s long life'],
};

const fill = (s, f) => s.replace(/\{(\w+)\}/g, (_, k) => f[k]);

// called for every record as it is logged: a great one may leave something in the ways of those it struck
export function note(sim, ev, voice) {
  if (!sim.culture || ev.importance < 4 || ev.sub === 'echo') return;
  const t = theme(ev);
  if (!t) return;
  const town = ev.settlements.length ? sim.settlements[ev.settlements[0]] : null;
  const own = voice?.loser ?? voice?.foe ?? (town && ev.realms.includes(town.realm) ? town.realm : ev.realms[0]);
  const c = own != null ? cultureOf(sim, own) : town ? townCulture(sim, town.id) : null;
  if (!c || (c.coinedAt != null && sim.year - c.coinedAt < GAP) || roll(sim, ev.id, 1) >= 0.7) return;
  const f = { place: town?.name, year: sim.year, realm: own != null ? sim.realms[own].name : null };
  const kinds = ['saying', 'saying', 'saying', 'taboo', ...(town ? ['name', 'name', 'day'] : [])];
  const kind = pick(sim, ev.id, 2, kinds);
  let text = null;
  if (kind === 'saying') {
    const lines = SAYING[t].filter((s) => (f.place || !s.includes('{place}')) && (f.realm || !s.includes('{realm}')));
    if (lines.length) text = fill(pick(sim, ev.id, 3, lines), f);
  } else if (kind === 'taboo') text = pick(sim, ev.id, 3, TABOOS[t]);
  else if (kind === 'day') text = `${pick(sim, ev.id, 3, DAYS[t])}, kept for ${town.name}`;
  else {
    const given = (sim.nicknames ||= new Map()).get(town.id) || [];
    const free = PLACE_NAMES[t].filter((n) => !given.includes(n));
    if (free.length && given.length < 3) {
      const name = pick(sim, ev.id, 3, free);
      sim.nicknames.set(town.id, [...given, name]);
      text = `${name}, at ${town.name}`;
    }
  }
  if (!text || c.coined.some((q) => q.text === text)) return;
  c.coinedAt = sim.year;
  keep(c, { kind, text, theme: t, year: sim.year, event: ev.id, from: c.id });
}

function keep(c, item) {
  c.coined.push(item);
  if (c.coined.length > KEPT) c.coined.shift();
}

// once a year some of what one people coined is taken up by neighbours of like enough ways
export function year(sim) {
  if (!sim.culture) return;
  for (const realm of sim.realms) {
    if (!realm.alive) continue;
    const mine = cultureOf(sim, realm.id);
    if (!mine) continue;
    for (const id of sim.adj.get(realm.id)?.keys() || []) {
      const theirs = sim.realms[id].alive ? cultureOf(sim, id) : null;
      if (!theirs?.coined.length || theirs === mine) continue;
      const salt = realm.id * 1009 + id;
      if (roll(sim, sim.year, salt) >= (realm.trade.has(id) ? 0.016 : 0.007) || distance(mine, theirs) > 0.22) continue;
      const item = pick(sim, sim.year, salt + 1, theirs.coined);
      // a name for a field travels as little as the field does
      if (item.kind !== 'name' && !mine.coined.some((q) => q.text === item.text)) keep(mine, item);
    }
  }
}

// ---- the idiom of a people ------------------------------------------------------------------------------------
// who speaks, by the country the town stands in, so a hill clan and a harbour league do not sound alike
const SPEAKERS = {
  coast: ['A net-mender', 'A harbour pilot', 'An old oarswoman'], mountain: ['A hill shepherd', 'A stonecutter', 'A pass guide'], forest: ['A charcoal burner', 'A woodwife', 'A trapper'],
  desert: ['A well-keeper', 'A camel drover'], cold: ['A seal hunter', 'A hearth-keeper'], rich: ['A ploughman', 'A miller', 'A market wife'], marsh: ['An eel catcher', 'A reed cutter'],
  poor: ['A goatherd', 'A salt gatherer'], wild: ['A glass-gatherer', 'A wayfinder'], plain: ['An elder', 'A grandmother'],
};
// the axis each kind of record touches, so the saying quoted is one that fits
const TOUCHES = { war: ['honour', 'mercy'], fire: ['harmony', 'ritual'], water: ['harmony', 'ritual'], hunger: ['kin', 'ritual'], plague: ['ritual', 'welcome'], earth: ['tradition', 'ritual'], beast: ['harmony', 'kin'], dark: ['magic', 'ritual'], fall: ['hierarchy', 'tradition'], crown: ['hierarchy', 'tradition'] };
const AFTER = {
  town: ['Say it at {place}.', '{place} knows that now.', 'So we tell it at {place}.', 'Tell the children of {place}.', 'It was never truer than at {place}.', 'I thought of {place} when I heard.', 'Let {place} answer if it can.', 'We had that from our elders, long before {place}.'],
  year: ['Year {year} proves it again.', 'Write that beside year {year}.', 'I will say it of year {year} until I die.', 'My mother said it; year {year} agrees.'],
  foe: ['Let {foe} chew on that.', '{foe} never learned it.', 'They may not say that in {foe}.'],
};

function speakerFor(sim, town, id) {
  const land = town ? landOf(sim, town) : null;
  const top = land ? Object.entries(land).sort((a, b) => b[1] - a[1])[0] : null;
  return pick(sim, id, 11, SPEAKERS[top && top[1] > 0.2 ? top[0] : 'plain']);
}

// an extra sentence for the record being logged, or null
export function idiom(sim, e, id) {
  if (!sim.culture || (e.importance || 2) < 2 || e.sub === 'echo') return null;
  const t = theme(e);
  if (!t || roll(sim, id, 7) >= 0.22) return null;
  const town = e.settlements?.length ? sim.settlements[e.settlements[0]] : null;
  const own = e.voice?.loser ?? e.voice?.foe ?? (town && e.realms?.includes(town.realm) ? town.realm : e.realms?.[0]);
  if (own == null) return null;
  const realm = sim.realms[own];
  const c = town && town.realm === own ? townCulture(sim, town.id) : cultureOf(sim, own);
  if (!c) return null;
  const heard = (sim._heard ||= new Map());
  const fresh = (key) => sim.year - (heard.get(`${own}:${key}`) ?? -99) >= 25;
  const coined = c.coined.filter((q) => q.kind === 'saying' && q.theme === t && q.year < sim.year && fresh(q.text));
  let words = null, key = null;
  if (coined.length && roll(sim, id, 8) < 0.5) { const q = pick(sim, id, 9, coined); words = q.text; key = q.text; }
  else {
    const axes = TOUCHES[t];
    // a saying that does not touch the matter is better left unsaid
    const fitting = c.sayings.filter((k) => fresh(k) && axes.some((a) => k.startsWith(`${a}.`)));
    if (fitting.length) { const k = pick(sim, id, 9, fitting); words = SAYINGS[k][2]; key = k; }
  }
  if (!words) return null;
  const foeId = e.voice?.winner ?? e.voice?.actor;
  const f = { place: town?.name, year: sim.year, foe: foeId != null && foeId !== own ? sim.realms[foeId].name : null };
  const lines = [...(f.place ? AFTER.town : []), ...AFTER.year, ...(f.foe ? AFTER.foe : [])];
  const used = (sim._saidAfter ||= new Set());
  let after = '';
  for (let a = 0; a < 10; a++) { after = fill(pick(sim, id, 20 + a, lines), f); if (!used.has(`${words} ${after}`)) break; }
  // the same words with the same ending are never heard twice in one world
  if (used.has(`${words} ${after}`)) return null;
  used.add(`${words} ${after}`);
  heard.set(`${own}:${key}`, sim.year);
  const where = town && town.realm === own ? town.name : realm.name;
  return `${speakerFor(sim, town, id)} of ${where} gave the old answer: “${words} ${after}”`;
}
