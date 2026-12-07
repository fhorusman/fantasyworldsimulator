// Stage 28: sacred events, divine power, omens and taboos.
// Every god has one signature rite, led by a named priest (src/sim/folk.js). A faith holds its great rite every 10-30
// years at the realm of its high priest. Rites bless or sour; sour ones leave omens that later come true or do not.
// Own random stream (`rites:<seed>`); the rites change realm stability, legitimacy, unrest and stores, nothing else.
import { RNG } from '../core/rng.js';
import { earn, spend, afford } from './finance.js';
import { activeWarsOf } from './war.js';
import { fullName as charName } from './realms.js';
import * as folk from './folk.js';
import { RACES } from './defs.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const SEASONS = ['in midwinter', 'at the spring sowing', 'at midsummer', 'at the autumn reaping'];
// domain: [rite, what the realm did, how it went well, how it went ill, the taboo, [gains]]
export const RITES = {
  sun: ['the Longest-Night Oath Feast', 'swore its oaths over the great fire through the longest night', 'the oaths held and the realm woke united', 'an oath was broken before the fire, and the court quarrelled for a season', 'No oath sworn at the fire may be broken.', ['legit', 'stab']],
  harvest: ['the Sowing Rite', 'sowed the first furrow with the women of the realm and sang the grain down', 'the coming harvest looked rich', 'a seed-bag split in the furrow, and the crowd read it as a warning', 'The first furrow is sown by women only.', ['stores', 'calm']],
  war: ['the Blood Feast', 'drove the herds to the altar and feasted on the muster field', 'the host rose from the feast without fear', 'the signs in the entrails were foul, and the soldiers muttered', 'No blade is drawn at the feast.', ['stab', 'legit']],
  death: ['the Three Nights of the Returning Dead', 'laid places at table for the dead and kept the lamps burning three nights', 'the dead were consulted and the living went home calm', 'something sat in a place laid for no one, and the town did not sleep', 'The dead are not named aloud after the third night.', ['calm', 'stab']],
  sea: ['the First-Catch Return', 'returned the first catch of the season to the water', 'the nets came up heavy all that season', 'the first fish was stolen from the altar, and the fishers would not sail', 'No net is cast before the first catch is returned.', ['gold', 'stab']],
  storm: ['the Calling of the Rain', 'sent rockets up from the hills and walked the drums through the fields', 'rain came on the third day', 'the sky stayed dry, and the priests were mocked in the market', 'No one speaks the storm-father’s name in a dry field.', ['stores', 'legit']],
  serpent: ['the Burial of the Marsh-Kin', 'buried the slain creatures of the marsh with honours', 'the floods stayed in their banks', 'a hunter was found with a serpent’s tooth in his hand, and the marsh-folk cursed the town', 'No marsh-creature is hunted in the month of the rains.', ['calm', 'legit']],
  love: ['the Spring Fires and Weddings', 'lit the spring fires and wed the willing in rows', 'the cradles were full by the next spring', 'two rival suitors drew knives between the fires, and a feud began', 'No one is wed against their will on the fire night.', ['calm', 'stab']],
  forge: ['the Quenching and the Relighting', 'quenched every forge and hearth, then lit them again from one flame', 'the next year’s steel rang true', 'the new flame guttered, and a cold year of work was feared', 'No iron is struck while the forges are dark.', ['gold', 'legit']],
  nature: ['the Marriage of the Trees', 'wed the oldest tree of the realm and laid down the axes for a month', 'the woods grew thick', 'a woodcutter broke the month of no axes, and the grove wept sap', 'No axe is lifted in the month of the trees’ marriage.', ['stores', 'calm']],
  hunt: ['the Sharing of the First Kill', 'divided the first kill of the season among every house', 'the beasts kept from the herds that year', 'the first kill was wasted, and the hunters felt watched', 'The first kill of the season is never sold.', ['stab', 'stores']],
  knowledge: ['the Night of Disputation', 'held the scholars in open argument until dawn', 'a new idea was carried home from the night', 'the argument turned into a charge of heresy', 'No question may be silenced on the night of disputation.', ['legit', 'gold']],
  trickery: ['the Week of Reversed Places', 'let servants rule and rulers serve for a week', 'the realm laughed, and the grudges of the year were let go', 'the joke went too far, and a servant would not give back the chair', 'No one is punished for what is said in the week of masks.', ['calm', 'legit']],
  moon: ['the Vigil of Shared Dreams', 'gathered the faithful to sleep together under the full moon and tell their dreams at dawn', 'the dreams agreed, and the priests read them gladly', 'one sleeper dreamed alone and told a false vision, and the crowd was swayed', 'No dream is told before the moon has set.', ['legit', 'calm']],
  sky: ['the Blessing of the Roads', 'blessed the caravans at the crossroads before they set out', 'the roads stayed safe that year', 'a blessed caravan was ambushed at the first milestone', 'No caravan leaves before the blessing.', ['gold', 'stab']],
};
export const OMENS = {
  war: { text: 'war will come to the realm', test: (sim, o, r) => sim.wars.some((w) => (w.att.includes(r.id) || w.def.includes(r.id)) && w.event != null && sim.events[w.event]?.year > o.year) },
  crown: { text: 'the crown will pass to another head', test: (sim, o, r) => r.rulers.length > o.rulers },
  famine: { text: 'a lean year is coming', test: (sim, o, r) => (r.memory.famine?.year ?? -1) > o.year },
  plague: { text: 'a sickness will walk the land', test: (sim, o, r) => (r.memory.plague?.year ?? -1) > o.year },
};
const OMEN_KINDS = ['war', 'war', 'war', 'crown', 'crown', 'famine', 'famine', 'plague'];

const living = (sim) => sim.realms.filter((r) => r.alive);

export function initRites(sim) {
  const rng = new RNG(`rites:${sim.world.seed}`);
  const gods = sim.gods.map((g) => ({ god: g.id, domain: g.domain, season: rng.pick(SEASONS), held: 0, blessed: 0, ill: 0, history: [] }));
  sim.rites = { rng, gods, faith: {}, omens: [], tally: { held: 0, blessed: 0, ill: 0, skimped: 0, broken: 0, true: 0, false: 0 } };
}

const faithState = (sim, rel) => sim.rites.faith[rel.id] || (sim.rites.faith[rel.id] = { next: sim.year + sim.rites.rng.int(3, 25), last: null });

function effect(sim, realm, gains, k) {
  const places = sim.placesOf(realm);
  for (const g of gains) {
    if (g === 'legit') realm.legitimacy = Math.min(100, realm.legitimacy + 3 * k);
    else if (g === 'stab') realm.stability = Math.min(100, realm.stability + 4 * k);
    else if (g === 'calm') for (const s of places) s.unrest *= 1 - 0.12 * k;
    else if (g === 'stores') for (const s of places) s.stores = Math.max(s.stores, 0.45 + 0.15 * k);
    else if (g === 'gold') earn(sim, realm, 'rites', 30 * k);
  }
}

function greatRite(sim, rel) {
  const R = sim.rites, rng = R.rng, F = R.faith[rel.id];
  const god = sim.gods[rel.god], rite = R.gods[god.id], def = RITES[god.domain];
  const head = folk.headFor(sim, rel.id);
  const hq = head && sim.settlements[head.town];
  const realm = hq && hq.realm != null && sim.realms[hq.realm]?.alive ? sim.realms[hq.realm] : null;
  if (!def || !realm || realm.religion !== rel.id) { F.next = sim.year + 5; return; }
  if (god.domain !== 'war' && activeWarsOf(sim, realm).length) { F.next = sim.year + 3; return; }
  const ruler = sim.ruler(realm), traits = ruler?.traits || [], real = god.real !== false;
  const priest = folk.officiantOf(sim, realm);
  if (!priest) { F.next = sim.year + 5; return; }
  const places = sim.placesOf(realm), cap = sim.capital(realm) || places[0];
  // the cost, and whether the ruler pays it
  const cost = Math.round(25 + places.length * 3), skimp = traits.includes('greedy') || traits.includes('thrifty') ? rng.chance(0.5) : false;
  const pay = !skimp && afford(sim, realm, cost);
  if (pay) spend(sim, realm, 'rites', cost); else R.tally.skimped++;
  // divine power: a true god answers; a false one only gives heart. A holy place of the god near the capital helps.
  const site = sim.holy?.sites.find((s) => s.god === god.id && cap && dist(s, cap) < 250);
  const zeal = priest.traits.filter((t) => ['pious', 'charismatic', 'idealist'].includes(t)).length;
  const power = (real ? 1 : 0.5) * (site ? 1.4 : 1) * (1 + 0.1 * zeal) * (pay ? 1 : 0.6);
  let pBlessed = (real ? 0.5 : 0.35) + (traits.includes('pious') ? 0.1 : 0), pIll = 0.18 + (pay ? 0 : 0.12) + (realm.stability < 30 ? 0.1 : 0) - (priest.traits.includes('wise') ? 0.05 : 0);
  const roll = rng.range(0, 1);
  const out = roll < pBlessed ? 'blessed' : roll < pBlessed + pIll ? 'ill' : 'ordinary';
  F.next = sim.year + rng.int(10, 30); F.last = sim.year; rite.held++; R.tally.held++;
  if (out === 'ordinary') { effect(sim, realm, def[5], 0.4 * power); return; }
  const at = cap || places[0], who = `${folk.titleOf(priest)} ${folk.fullName(priest)}`;
  const base = `${who}, a ${folk.traitText(priest)} ${RACES[priest.race].one.toLowerCase()}, led ${def[0]} at ${at.name}, ${rite.season}: ${realm.name} ${def[1]}${pay ? '' : ', though the court paid little for it'}`;
  if (out === 'blessed') {
    rite.blessed++; R.tally.blessed++;
    effect(sim, realm, def[5], power);
    const id = sim.log({
      cat: 'religion', sub: 'rite', title: `${def[0][0].toUpperCase()}${def[0].slice(1)} is kept at ${at.name}`,
      text: `${base}; ${def[2]}. ${real ? '' : 'The faithful credit the god; no god is known to have answered. '}${site ? `The holy place of ${site.name} stands near.` : ''}`.trim(),
      x: at.x, y: at.y, settlements: [at.id], realms: [realm.id], importance: 2,
      fields: [['Rite', def[0]], ['God', `${god.name} ${god.title}`], ['Faith', rel.name], ['Led by', who], ['Outcome', 'Blessed'], ['Cost', pay ? `${cost} gold` : 'Skimped']],
    });
    rite.history.push(id); folk.deed(sim, priest, `Led ${def[0]} at ${at.name}, and it went well.`, id);
    return;
  }
  // an ill rite leaves an omen
  rite.ill++; R.tally.ill++;
  realm.legitimacy = Math.max(0, realm.legitimacy - 2); realm.stability = Math.max(0, realm.stability - 3);
  const kind = rng.pick(OMEN_KINDS), omen = { id: R.omens.length, year: sim.year, kind, god: god.id, faith: rel.id, realm: realm.id, rulers: realm.rulers.length, due: sim.year + 15, resolved: null, officiant: priest.id, rite: def[0], event: null, history: [] };
  const fate = rng.range(0, 1);
  let line = '';
  if (fate < 0.25) { priest.disgraced = true; line = `${who} was blamed and driven from the altar.`; }
  else if (fate < 0.33) { folk.killPerson(sim, priest, 'stoned by the crowd'); line = `${who} was stoned by the crowd.`; }
  const id = sim.log({
    cat: 'religion', sub: 'omen', title: `An ill omen at ${def[0]}`,
    text: `${base}; but ${def[3]}. The priests of ${rel.name} read it as a sign: ${OMENS[kind].text}. ${line}`.trim(),
    x: at.x, y: at.y, settlements: [at.id], realms: [realm.id], importance: 2,
    fields: [['Rite', def[0]], ['God', `${god.name} ${god.title}`], ['Faith', rel.name], ['Led by', who], ['Outcome', 'Ill omen'], ['Foretold', OMENS[kind].text]],
  });
  omen.event = id; omen.history.push(id); R.omens.push(omen); rite.history.push(id);
  folk.deed(sim, priest, `Led ${def[0]} at ${at.name}, and it went ill. ${line}`.trim(), id);
}

function resolveOmens(sim) {
  const R = sim.rites;
  for (const o of R.omens) {
    if (o.resolved) continue;
    const realm = sim.realms[o.realm];
    if (!realm) { o.resolved = 'false'; continue; }
    const hit = OMENS[o.kind].test(sim, o, realm);
    if (!hit && sim.year < o.due && realm.alive) continue;
    o.resolved = hit ? 'true' : 'false'; o.resolvedYear = sim.year; R.tally[o.resolved]++;
    const god = sim.gods[o.god], rel = sim.religions[o.faith], pr = sim.folk.people[o.officiant];
    const at = sim.capital(realm) || sim.placesOf(realm)[0] || { x: 0, y: 0 };
    const id = sim.log({
      cat: 'religion', sub: 'omen', title: hit ? `The omen of ${o.rite} comes true` : `The omen of ${o.rite} passes`,
      text: hit ? `${sim.year - o.year} years after the ill rite, ${OMENS[o.kind].text.replace('will come', 'has come').replace('will pass', 'has passed').replace('will walk', 'has walked').replace('is coming', 'has come')}. The priests of ${rel.name} remind the realm of ${pr ? `${folk.titleOf(pr)} ${folk.fullName(pr)}’s` : 'the'} reading, and the faithful of ${realm.name} remember it.`
        : `Fifteen years passed and the sign was not borne out: ${realm.name} saw no such thing. The faithful of ${rel.name} are divided between relief and doubt.`,
      x: at.x, y: at.y, settlements: at.id != null ? [at.id] : [], realms: [realm.id], importance: hit ? 2 : 1, causes: o.event != null ? [o.event] : [],
      fields: [['Rite', o.rite], ['God', `${god.name} ${god.title}`], ['Foretold', OMENS[o.kind].text], ['Years', String(sim.year - o.year)]],
    });
    o.history.push(id);
    if (hit && realm.alive) { realm.legitimacy = Math.min(100, realm.legitimacy + 1); rel.zeal = Math.min(1, rel.zeal + 0.01); }
    if (pr) folk.deed(sim, pr, hit ? `The omen from ${o.rite} came true.` : `The omen from ${o.rite} was not borne out.`, id);
  }
}

// a ruler breaks the taboo of the rite
function taboos(sim) {
  const R = sim.rites, rng = R.rng;
  for (const realm of living(sim)) {
    const ruler = sim.ruler(realm), rel = sim.religions[realm.religion];
    const f = rng.range(0, 1);
    if (!ruler || !rel || rel.zeal < 0.3) continue;
    const t = ruler.traits;
    const p = 0.0009 * (1 + (t.includes('greedy') ? 1 : 0) + (t.includes('proud') ? 1 : 0) + (t.includes('ambitious') ? 0.5 : 0) - (t.includes('pious') ? 0.8 : 0)) * (realm.stability < 40 ? 1.5 : 1);
    if (f > p) continue;
    const god = sim.gods[rel.god], def = RITES[god.domain];
    if (!def || R.tally.broken > 400) continue;
    const priest = folk.officiantOf(sim, realm), at = sim.capital(realm) || sim.placesOf(realm)[0];
    if (!priest || !at) continue;
    R.tally.broken++;
    realm.legitimacy = Math.max(0, realm.legitimacy - 5); realm.stability = Math.max(0, realm.stability - 3);
    const who = `${folk.titleOf(priest)} ${folk.fullName(priest)}`;
    const id = sim.log({
      cat: 'religion', sub: 'taboo', title: `${realm.name} breaks a holy taboo`,
      text: `${charName(ruler)}, ${sim.rulerTitle(realm)} of ${realm.name}, broke a taboo of ${rel.name}: “${def[4]}” ${who} spoke against it from the altar, and the faithful of ${at.name} will not forget it.`,
      x: at.x, y: at.y, settlements: [at.id], realms: [realm.id], importance: 2,
      fields: [['God', `${god.name} ${god.title}`], ['Faith', rel.name], ['Taboo', def[4]], ['Spoke against', who]],
    });
    R.gods[god.id].history.push(id); folk.deed(sim, priest, `Spoke against ${charName(ruler)} for breaking a taboo of ${rel.name}.`, id);
  }
}

export function year(sim) {
  if (!sim.rites || !sim.folk?.started) return;
  for (const rel of sim.religions) {
    if (!(rel.followers > 2000)) continue;
    const F = faithState(sim, rel);
    if (sim.year >= F.next) greatRite(sim, rel);
  }
  resolveOmens(sim);
  taboos(sim);
}
