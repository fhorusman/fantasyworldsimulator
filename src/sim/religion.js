// Gods, the myth that binds them, and the faiths mortals build around them.
import { clamp } from '../core/rng.js';
import { DOMAINS, GOD_RIVALS, RACES, REALM_COLORS } from './defs.js';
import { RESOURCES } from '../gen/features.js';
import { envoy } from './logistics.js';
import * as creed from './creed.js';

const GOD_SYL_A = ['Aur', 'Vael', 'Ith', 'Mor', 'Sol', 'Neth', 'Kar', 'Ysh', 'Orm', 'Thal', 'Ela', 'Zor', 'Umbr', 'Hesh', 'Cael', 'Dro', 'Ava', 'Quor',
  'Bel', 'Cyr', 'Dagh', 'Eos', 'Fen', 'Gal', 'Hal', 'Isk', 'Jor', 'Khe', 'Lum', 'Mael', 'Nyx', 'Oph', 'Pyr', 'Rha', 'Sar', 'Tyr', 'Ulm', 'Ven', 'Wyr', 'Xan', 'Yl', 'Zeph'];
const GOD_SYL_B = ['ion', 'ara', 'uun', 'esh', 'ith', 'os', 'ayne', 'eth', 'ur', 'imar', 'ocha', 'ael', 'ys', 'agon', 'une',
  'aris', 'eus', 'ora', 'ulon', 'ethra', 'ix', 'oth', 'iel', 'amet', 'orn', 'aya', 'ikar', 'unda', 'estis', 'ovan', 'yr'];
export const GOD_SYLLABLES = [GOD_SYL_A, GOD_SYL_B];

export function initFaith(sim) {
  const { rng } = sim;
  const required = ['harvest', 'war', 'sea', 'death', 'forge', 'nature', 'hunt', 'knowledge', 'love'];
  const optional = rng.shuffle(['sun', 'trickery', 'storm', 'moon', 'serpent', 'sky']).slice(0, rng.int(3, 5));
  const domains = rng.shuffle([...required, ...optional]);
  const used = new Set();
  domains.forEach((domain, i) => {
    let name;
    do name = rng.pick(GOD_SYL_A) + rng.pick(GOD_SYL_B); while (used.has(name));
    used.add(name);
    const d = DOMAINS[domain];
    sim.gods.push({ id: i, name, domain, title: rng.pick(d.titles), symbol: d.symbol, blessing: d.blessing, nature: d.nature, female: rng.chance(0.5) || domain === 'love', rivals: [], myth: '' });
  });
  const by = (d) => sim.gods.find((g) => g.domain === d);
  for (const [a, b] of GOD_RIVALS) {
    const A = by(a), B = by(b);
    if (A && B) { A.rivals.push(B.id); B.rivals.push(A.id); }
  }
  const firstA = by('sun') || by('harvest'), firstB = by('death');
  const sea = by('sea'), forge = by('forge'), nature = by('nature'), war = by('war');
  sim.myth = [
    `Before the first year there was only the Unspoken Deep, and ${sea.name} ${sea.title} dreamed upon it.`,
    `${forge.name} ${forge.title} struck the first stone from the dream, and the mountains rang for a thousand ages.`,
    `${nature.name} ${nature.title} breathed upon the stone, and forests rose to hide it from the sky.`,
    `${firstA.name} and ${firstB.name} quarrelled over whether the things that grew there should ever end. ${firstB.name} won the argument, and has been collecting ever since.`,
    `${war.name} ${war.title} taught the first mortals that what is held can be taken, and the age of kingdoms began.`,
  ].join(' ');
  const deeds = [
    (g, o) => `${g.name} once bound ${o.name} beneath a mountain for a year and a day; neither has forgiven it.`,
    (g, o) => `It is sung that ${g.name} stole a spark from ${o.name} and gave it to the first mortals.`,
    (g, o) => `The priests of ${g.name} hold that ${o.name} is a liar whose gifts always carry a price.`,
  ];
  for (const g of sim.gods) {
    const o = g.rivals.length ? sim.gods[rng.pick(g.rivals)] : null;
    g.myth = o ? rng.pick(deeds)(g, o) : `${g.name} stands apart from the quarrels of heaven and answers few prayers, but answers them fully.`;
  }
  let c = 0;
  for (const g of sim.gods) makeReligion(sim, g, {}, c++);
}

const REFORMS = ['Reformed', 'Pure', 'True', 'Ashen', 'New', 'Elder', 'Hidden', 'Radiant', 'Austere', 'Free', 'Restored', 'Silent', 'Orthodox', 'Unbroken', 'Purified', 'Humble', 'Ascendant', 'Veiled', 'Wandering', 'Penitent', 'Renewed', 'Stern', 'Undivided', 'Sacred', 'Ancient'];

// what a faith calls itself, and the things a god's followers gather around
const FORMS = { classic: ['Church', 'Faith', 'Temple', 'Circle', 'Order'], other: ['Communion', 'Fellowship', 'Covenant', 'Conclave', 'Sanctum', 'Assembly', 'Vigil', 'Path', 'Way', 'Rite', 'Brotherhood', 'Sisterhood', 'House', 'Choir', 'Lantern', 'Table', 'School', 'Chapter', 'Congregation', 'Sect', 'Mysteries', 'Keepers', 'Wardens', 'Children', 'Heralds'] };
const DARK_FORMS = { classic: ['Cult', 'Coven', 'Hollow Rite'], other: ['Veil', 'Black Choir', 'Midnight Order', 'Secret Table', 'Pale Communion'] };
const SIGNS = {
  sun: ['Dawn', 'Noon', 'Golden Disc', 'Sun-Oath', 'Bright Scales', 'First Light'], harvest: ['Sheaf', 'Full Granary', 'Sickle', 'Four Seasons', 'Open Furrow', 'First Fruit'],
  war: ['Red Banner', 'Bare Blade', 'Broken Shield', 'Last Stand', 'War Drum', 'Iron Vow'], sea: ['Ninth Wave', 'Deep Bell', 'Black Anchor', 'High Tide', 'Pearl', 'Drowned Lamp'],
  death: ['Last Door', 'Empty Throne', 'Long Silence', 'Grey Ferry', 'Closed Eye', 'Final Hour'], forge: ['Anvil', 'Quenched Blade', 'Ember', 'Master Hammer', 'Deep Furnace', 'Rivet'],
  nature: ['Green Bough', 'Antler', 'Deep Root', 'Living Wood', 'Seed', 'Unfelled Oak'], trickery: ['Mask', 'Loaded Die', 'Ninth Face', 'Fox Road', 'Second Meaning', 'Veil'],
  knowledge: ['Open Book', 'Quill', 'Lamp', 'Sealed Scroll', 'Watchful Eye', 'Unfinished Page'], storm: ['Thunder', 'Forked Bolt', 'Rising Gale', 'Black Cloud', 'Sky Drum', 'First Rain'],
  love: ['Red Rose', 'Two Doves', 'Full Cradle', 'Wedding Torch', 'Open Heart', 'Ripe Pomegranate'],
  moon: ['Silver Crescent', 'Waning Moon', 'Quiet Dream', 'Pale Mirror', 'Night Tide', 'Dewfall'], hunt: ['Long Chase', 'True Arrow', 'Fang', 'Silent Step', 'Shared Kill', 'Horn'],
  serpent: ['Coil', 'Shed Skin', 'Warm Egg', 'Still Mire', 'Forked Tongue', 'Old Scale'], sky: ['Open Sky', 'Four Winds', 'High Road', 'Feather', 'Far Horizon', 'Cloud Stair'],
};
// every name a faith of this god may take
export function faithNames(god, kind = 'all') {
  const set = god.nature === 'dark' ? DARK_FORMS : FORMS;
  const forms = kind === 'all' ? [...set.classic, ...set.other] : set[kind];
  return forms.flatMap((f) => [`${f} of ${god.name}`, `${f} of ${god.name} ${god.title}`, `${f} of ${god.title}`, ...SIGNS[god.domain].map((s) => `${f} of the ${s}`)]);
}
export function schismName(sim, parent) {
  const base = parent.replace(new RegExp(`^((${REFORMS.join('|')}) )+`), '');
  const open = REFORMS.filter((a) => !sim.religions.some((r) => r.name === `${a} ${base}`));
  return `${sim.rng.pick(open.length ? open : REFORMS)} ${base}${open.length ? '' : ` ${sim.religions.length}`}`;
}

export function makeReligion(sim, god, opts = {}, colorIdx = sim.religions.length) {
  const { rng } = sim;
  const dark = god.nature === 'dark';
  // the old familiar forms are the commonest
  let name = opts.name;
  for (let t = 0; !name || (!opts.name && t < 12 && sim.religions.some((r) => r.name === name)); t++) name = rng.pick(faithNames(god, rng.chance(0.5) ? 'classic' : 'other'));
  const zeal = opts.zeal ?? clamp(rng.range(0.15, 0.85) + (god.domain === 'war' ? 0.15 : 0), 0, 1);
  const tolerance = opts.tolerance ?? clamp(rng.range(0.15, 0.95) - (dark ? 0.3 : 0), 0, 1);
  const rel = {
    id: sim.religions.length, name, god: god.id, zeal, tolerance, parent: opts.parent ?? null, founded: sim.year,
    color: REALM_COLORS[(colorIdx * 7 + 3) % REALM_COLORS.length], followers: 0, miracles: 0,
    tenets: [
      zeal > 0.62 ? 'Unbelief is an insult to heaven.' : zeal < 0.35 ? 'Faith is a private lantern.' : 'The faithful should be steadfast.',
      tolerance > 0.62 ? 'Every road to the divine deserves a guard.' : tolerance < 0.35 ? 'Foreign altars must not stand.' : 'Strangers may pray, quietly.',
      god.blessing,
    ],
  };
  sim.religions.push(rel);
  return rel;
}

export function religionFor(sim, race) {
  const { rng } = sim;
  const prefer = { merfolk: ['sea'], elf: ['nature', 'moon', 'knowledge'], dwarf: ['forge'], orc: ['war', 'hunt', 'storm'], fae: ['moon', 'trickery', 'nature'], beastman: ['hunt', 'nature', 'war'], birdman: ['sky', 'storm', 'sun', 'knowledge'], lizardfolk: ['serpent', 'sea', 'nature'], gnome: ['knowledge', 'forge', 'trickery', 'harvest'], undead: ['death'], human: ['sun', 'harvest', 'war', 'sea', 'knowledge', 'forge', 'trickery', 'death'] }[race];
  const options = sim.religions.filter((r) => prefer.includes(sim.gods[r.god].domain));
  if (!options.length) return rng.pick(sim.religions).id;
  return rng.weighted(options, (r) => {
    const idx = prefer.indexOf(sim.gods[r.god].domain);
    if (race === 'human') return sim.gods[r.god].domain === 'death' ? 0.12 : 1;
    return 1 / (1 + idx * 1.6);
  }).id;
}

export function relation(sim, ra, rb) {
  const A = sim.religions[ra], B = sim.religions[rb];
  if (!A || !B) return 0;
  if (ra === rb) return 18;
  const zeal = (A.zeal + B.zeal) / 2, tol = (A.tolerance + B.tolerance) / 2;
  if (A.god === B.god) return -22 * zeal * (1 - tol * 0.5); // schism rivals
  if (sim.gods[A.god].rivals.includes(B.god)) return -30 * zeal * (1.1 - tol * 0.6);
  return -8 * zeal * (1 - tol);
}

export const domainOf = (sim, realm) => sim.gods[sim.religions[realm.religion].god].domain;

export function faith(sim) {
  const { rng } = sim;
  for (const r of sim.religions) r.followers = 0;
  for (const s of sim.settlements) if (s.state === 'alive') sim.religions[s.religion].followers += s.pop;

  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead') continue;
    const places = sim.placesOf(realm);
    if (!places.length) continue;
    const ruler = sim.ruler(realm);
    const rel = sim.religions[realm.religion];
    // settlements drift toward the faith of their rulers
    let others = 0;
    for (const s of places) {
      if (s.religion === realm.religion) continue;
      others++;
      if (rng.chance(0.012 + rel.zeal * 0.02)) s.religion = realm.religion;
      else s.unrest = Math.min(100, s.unrest + (1 - rel.tolerance) * rel.zeal * 5);
    }
    // schism: a zealous church under a corrupt crown splits
    if (places.length >= 5 && realm.corruption > 55 && rel.zeal > 0.5 && !sim.recall(realm, 'schism', 120) && sim.year - rel.founded > 60 && sim.religions.length < 34 && rng.chance(0.04)) {
      const god = sim.gods[rel.god];
      const reformed = makeReligion(sim, god, { parent: rel.id, zeal: clamp(rel.zeal + 0.2, 0, 1), tolerance: clamp(rel.tolerance - 0.15, 0, 1), name: schismName(sim, rel.name) });
      const converts = rng.sample(places.filter((s) => !s.capital), Math.ceil(places.length * 0.35));
      for (const s of converts) { s.religion = reformed.id; s.unrest = Math.min(100, s.unrest + 22); }
      const at = converts[0] || places[0];
      const id = sim.log({
        cat: 'religion', title: `Schism: the ${reformed.name} is proclaimed`,
        text: `Disgusted by the corruption of the court of ${realm.name}, preachers at ${at.name} broke from the ${rel.name} and proclaimed the ${reformed.name}. Both claim to speak for ${god.name}.`,
        settlements: converts.map((s) => s.id), realms: [realm.id], x: at.x, y: at.y, importance: 3,
        fields: [['Parent faith', rel.name], ['New faith', reformed.name], ['God', `${god.name} ${god.title}`], ['Settlements converted', String(converts.length)]],
        causes: sim.causesOf(realm, ['scandal', 'famine', 'defeat'], 25),
      });
      sim.remember(realm, 'schism', id);
      if (sim.creed) creed.founderOf(sim, rel, reformed, at, id);
      realm.stability -= 8;
    }
    // a pious ruler changes the faith of state
    if (ruler && ruler.piety > 0.82 && !ruler.converted && places.length >= 2 && rng.chance(0.012)) {
      const counts = new Map();
      for (const s of places) if (s.religion !== realm.religion) counts.set(s.religion, (counts.get(s.religion) || 0) + 1);
      let target = null;
      for (const [k, v] of counts) if (!target || v > target[1]) target = [k, v];
      if (target && target[1] >= places.length * 0.3) {
        const nr = sim.religions[target[0]];
        const id = sim.log({
          cat: 'religion', title: `${realm.name} adopts the ${nr.name}`,
          text: `${sim.rulerTitle(realm)} knelt before the altars of ${sim.gods[nr.god].name} and declared the ${nr.name} the faith of ${realm.name}, ending the primacy of the ${rel.name}.`,
          realms: [realm.id], importance: 3, fields: [['Old faith', rel.name], ['New faith', nr.name]],
        });
        if (sim.creed) creed.missionary(sim, realm, nr, ruler, id);
        realm.religion = nr.id; ruler.converted = true; realm.stability -= 6;
        sim.remember(realm, 'conversion', id);
      }
    }
    // miracles answer suffering among the devout
    const suffering = sim.recall(realm, 'famine', 1) || sim.recall(realm, 'plague', 1) || sim.recall(realm, 'disaster', 0);
    if (suffering && ruler && ruler.piety * (0.4 + rel.zeal) > 0.55 && !sim.recall(realm, 'miracle', 45) && rng.chance(0.07)) {
      const god = sim.gods[rel.god];
      const at = rng.pick(places);
      const kinds = {
        harvest: 'barren fields ripened overnight', sun: 'a second dawn burned the sickness from the air', sea: 'the nets came up heavy for forty days', war: 'a red comet hung over the muster fields and no warrior felt fear',
        death: 'the dying rose from their beds and walked, smiling, to their work', forge: 'every broken tool in the town was found mended at sunrise', nature: 'springs burst from dry ground and fruit hung on bare boughs', trickery: 'the tax-grain of a miserly lord appeared in every pantry',
        love: 'every childless house in the town heard a cradle song, and by spring none was childless', knowledge: 'a child recited remedies no living healer knew', storm: 'rain fell exactly where it was needed and nowhere else', moon: 'the whole town shared one dream of where the food was hidden', hunt: 'great herds walked to the very gates', serpent: 'the marsh gave up eggs and eels beyond counting', sky: 'migrating flocks dropped grain along every road',
      };
      const id = sim.log({
        cat: 'legend', sub: 'miracle', title: `Miracle of ${god.name} at ${at.name}`,
        text: `In the depth of its trouble, ${kinds[god.domain]}. The faithful of ${at.name} credit ${god.name} ${god.title}, and ${realm.name} takes heart.`,
        settlements: [at.id], realms: [realm.id], importance: 3, causes: [suffering.event],
        fields: [['God', `${god.name} ${god.title}`], ['Faith', rel.name], ['Effect', god.real === false ? 'Hope only: a little calm (no god answered)' : 'Unrest calmed, stability and legitimacy restored']],
      });
      if (god.real === false) { // no god answered: the people took heart, and that is all
        for (const s of places) s.unrest *= 0.8;
        realm.stability = Math.min(100, realm.stability + 5);
        realm.legitimacy = Math.min(100, realm.legitimacy + 2);
      } else {
        for (const s of places) { s.unrest *= 0.4; s.stores = Math.max(s.stores, 0.5); }
        realm.stability = Math.min(100, realm.stability + 18);
        realm.legitimacy = Math.min(100, realm.legitimacy + 10);
      }
      rel.miracles++;
      sim.remember(realm, 'miracle', id);
    }
    // merfolk, and the devout of the harvest, keep great festivals
    if (realm.race === 'merfolk' && !sim.recall(realm, 'festival', 8) && !sim.wars.some((w) => w.active && (w.att.includes(realm.id) || w.def.includes(realm.id))) && rng.chance(0.13)) {
      const cap = sim.capital(realm) || places[0];
      const god = sim.gods[rel.god];
      const guests = sim.aliveRealms().filter((o) => o.id !== realm.id && o.race !== 'undead' && sim.opinion(realm, o) > 8 && envoy(sim, realm, o)?.days <= 60 && sim.placesOf(o).some((s) => s.port || s.race === 'merfolk')).slice(0, 3);
      const fest = rng.pick(['Festival of the Ninth Tide', 'Pearl Moon Revel', `Feast of ${god.name}`, 'Singing of the Reefs', 'Lantern-Jelly Carnival']);
      const id = sim.log({
        cat: 'religion', sub: 'festival', title: `${fest} at ${cap.name}`,
        text: `${cap.name} glowed for a fortnight as ${realm.name} honoured ${god.name} with song, dance and shoals of lanterns.${guests.length ? ` Guests from ${guests.map((g) => g.name).join(', ')} attended.` : ''}`,
        settlements: [cap.id], realms: [realm.id, ...guests.map((g) => g.id)], importance: 2,
        fields: [['Festival', fest], ['God', god.name], ['Guests', guests.map((g) => g.name).join(', ') || 'Only the faithful']],
      });
      realm.stability = Math.min(100, realm.stability + 8);
      for (const s of places) s.unrest *= 0.75;
      for (const g of guests) { sim.addOpinion(realm, g, 7); }
      sim.remember(realm, 'festival', id);
    }
  }
}

export { RACES, RESOURCES };
