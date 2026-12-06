// Stage 25: the true myth of the world's making, each people's version of it, true and false gods, and the marks it leaves.
// Everything here draws from its own stream (`myth:<seed>`), never from `sim.rng`, so the history of a seed does not shift
// because a myth was told. Motifs follow the structure of old traditions (Norse, Greek, Hindu, Buddhist, Zoroastrian,
// Abrahamic, cosmic horror); every name and figure is invented.
import { RNG } from '../core/rng.js';
import { RACES, DOMAINS } from './defs.js';

export const FRAMES = {
  cycle: { label: 'The Turning Wheel', about: 'The world is made, ruined and made again, and each age has its own gods in power.', motifs: ['hindu', 'norse', 'buddhist'] },
  duel: { label: 'The Two Powers', about: 'Two great principles contend for the world, and mortals take sides.', motifs: ['zoro', 'abrahamic', 'norse'] },
  succession: { label: 'The Overthrown Elders', about: 'The present gods overthrew older ones, who lie bound and not forgotten.', motifs: ['greek', 'norse', 'cosmic'] },
  hidden: { label: 'The Hidden Maker', about: 'A maker stands behind the gods and has spoken only through covenants and prophets.', motifs: ['abrahamic', 'cosmic', 'hindu'] },
  none: { label: 'The Unmade World', about: 'No one made the world; the gods arose within it, and mortals may outgrow them.', motifs: ['buddhist', 'cosmic', 'greek'] },
};

// roles are filled by the gods whose domains suit them
const ROLES = {
  deep: ['sea', 'moon', 'sky', 'knowledge'], maker: ['forge'], breath: ['nature', 'harvest'], light: ['sun', 'storm', 'sky', 'knowledge'],
  end: ['death'], strife: ['war', 'trickery', 'hunt'], heart: ['love', 'harvest', 'nature'],
};
const ROLE_ORDER = ['deep', 'maker', 'breath', 'light', 'end', 'strife', 'heart'];

// slot order of a telling
const SLOTS = ['origin', 'shaping', 'peoples', 'wrong', 'sundering', 'prophecy'];
export const SLOT_NAMES = { origin: 'The beginning', shaping: 'The shaping', peoples: 'The first peoples', wrong: 'The first wrong', sundering: 'The sundering', prophecy: 'The end foretold' };

const MOTIFS = {
  norse: {
    origin: ['Between a land of fire and a land of frost there was a gap, and where melt met mist {deep} woke.', 'From the first great giant’s side {deep} was born, before there was a sky to be born under.'],
    shaping: ['{maker} and {light} slew the first giant and made land from its flesh, mountains from its bones and seas from its blood.', '{maker} raised a tree whose three roots drank from three wells, and the whole world was hung in its branches.'],
    peoples: ['{breath} found two driftwood logs on a shore and breathed life into them, and the first mortals stood up.'],
    wrong: ['{strife} broke the first truce, and the oath-sworn halls ran red for the first time.'],
    sundering: ['Something gnaws at the foundations of the world, the springs run bitter, and {end} is gathering the dead for a battle no one expects to win.'],
  },
  greek: {
    origin: ['First there was only the Gap, and out of the dark came {deep}, and the ground beneath.', 'Before names there was a yawning emptiness; {deep} named it, and it answered.'],
    shaping: ['{light} and {maker} bound the older powers beneath the mountains, and the world was made orderly on their chains.', 'The first sky-father was thrown down by the youngest of his line, and the world was divided among the victors.'],
    peoples: ['{maker} shaped the first mortals of clay, and {breath} gave them breath, though {strife} warned it would end in grief.'],
    wrong: ['{heart} carried a stolen ember to the mortals, and the high gods never forgave the theft.'],
    sundering: ['Some of the older powers were bound and never unmade. Beneath the mountains they stir, and every quake is a hand against the lock.'],
  },
  hindu: {
    origin: ['The world is the dream of {deep}, afloat on a sleepless ocean; when the dreamer turns over, a new world is born.'],
    shaping: ['{maker} and {light} churned the ocean for a thousand years and drew up its treasures, and with them a poison, which {end} drank so the world might live.'],
    peoples: ['{breath} took many shapes to walk among mortals, and each shape was remembered as a different god.'],
    wrong: ['The great ones forgot that their own age must turn, and in that pride the first age began to rot.'],
    sundering: ['At the end of every age the dreamer wakes, all that was made is unmade, and it is dreamed again.'],
  },
  buddhist: {
    origin: ['No hand made the world. It arose as mist arises, from what came before, and will pass as mist passes.'],
    shaping: ['The gods were born of the world and not it of them; {deep} is the eldest of them, though not the first of all things.'],
    peoples: ['Mortals turn on a wheel of births, and {breath} is said to be kind to those who climb it.'],
    wrong: ['Wanting woke in the world, and wanting made the first wrongs; {strife} named it a virtue, and so it was taught.'],
    sundering: ['A teacher arose who saw the wheel for what it is. The gods bowed to her, though they could not follow where she went.'],
  },
  zoro: {
    origin: ['Two powers stood at the beginning, one that built and one that unbuilt. {light} stood with the first, and {end} was claimed by the second, though {end} has never agreed.'],
    shaping: ['In the first age the good was made whole, and the lie was set against it; every thing in the world took a side.'],
    peoples: ['Mortals were given what the gods themselves lacked: the right to choose.'],
    wrong: ['{strife} chose the lie, and carried half the world with a whisper.'],
    sundering: ['The sides were drawn. Every kingdom, temple and hearth stands on a field in a war older than itself.'],
  },
  abrahamic: {
    origin: ['A word was spoken in the dark, and {deep} was the word.', 'In the beginning the waters lay unformed, and something moved across them and spoke.'],
    shaping: ['Light was parted from dark and land from water, and each was named and called good.', '{maker} was given the making of all things that are hard, and {light} the keeping of all things that are bright.'],
    peoples: ['The first two were made last, and {breath} gave them a garden and one rule.'],
    wrong: ['The rule was broken and the garden lost; {strife} was blamed, and so was everyone else.'],
    sundering: ['The waters rose over the world to wash away what had grown crooked, and a few were kept to begin again.'],
  },
  cosmic: {
    origin: ['Beneath the gods and beneath the sea there is something that was not made and does not dream of us. The old ones call it the Sleeper under {sleeper}, and say nothing more.', 'Before the gods, the dark was not empty. {sleeper} is where it is thinnest.'],
    shaping: ['The gods raised the world like a wall around the deep place and sealed it with names, and {maker} struck the seals.'],
    peoples: ['Mortals came after the wall, small enough to be overlooked, and have been overlooked ever since.'],
    wrong: ['Someone looked into the deep place. The accounts differ on who, and none of those who might know survived to say.'],
    sundering: ['Whatever keeps the deep place shut still holds. Every year a little less.'],
  },
};

const PROPHECY = {
  cycle: ['When the wheel turns again, the age of {light} will end and another’s begin, and the signs will be a dead sun and a quiet sea.', 'The age will end as ages end: with a great forgetting. Those who write things down will be remembered longest.'],
  duel: ['In the last battle the two powers will stand face to face, and the choices of mortals will tip the scale.', 'A day is set when every oath will be weighed, and those who chose the lie will find it has no weight.'],
  succession: ['The bound elders will break their chains, and the young gods will have to hold what they took.', 'A child of the old blood will walk into the hall of the new gods and ask for what is owed.'],
  hidden: ['The Maker will speak again, and the faithful and the faithless will be told apart.', 'A prophet will come out of the waste with the Maker’s word, and be believed by the wrong people.'],
  none: ['Nothing is promised. But a mortal who sees clearly may find the door out of the round of things, and the gods do not know where it is.', 'The gods will fade as the faith that holds them fades, and what comes after has no name.'],
};

const FALSE_ORIGINS = ['a hero’s legend retold until it grew a face', 'a misread omen carried from land to land', 'the ancestor-cult of a forgotten king', 'a conqueror’s boast that outlived him', 'a comet and a plague that frightened priests into naming a god'];
const LINE_WORDS = { origin: ['Vein', 'Breath', 'Road', 'Tears'], shaping: ['Spine', 'Hammer-Road', 'Seam'], wrong: ['Wound', 'Scar', 'Stain'], sundering: ['Fault', 'Lament', 'Chain'] };
const HOLY_DAYS = ['the Day of First Breath', 'the Founding Night', 'Mortals’ Morning', 'the Day of Clay', 'the Waking Feast'];
const TABOOS = ['No oath may be sworn over a burning hearth and then broken.', 'The first fruit of every harvest is left on the ground.', 'No one cuts a living tree on the night the dead are counted.', 'A stranger at the door must be fed before he is asked his name.', 'No one takes fire from another’s hearth unasked.'];

const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (tpl, vals) => tpl.replace(/\{(\w+)\}/g, (_, k) => vals[k] ?? k);
const leadRole = (tpl) => /\{(deep|maker|breath|light|end|strife|heart)\}/.exec(tpl)?.[1] || null;

// "Mother of Roots" is a goddess and "the Dawnfather" a god; where the title says nothing the old roll stands
export function genderOfTitle(title, rolled) {
  if (/(mother|lady|queen|mistress|sister|maiden)/i.test(title)) return true;
  if (/(father|lord|king|brother)/i.test(title)) return false;
  return rolled;
}

export function initMyth(sim) {
  const rng = new RNG(`myth:${sim.world.seed}`);
  sim.mythRng = rng;
  for (const g of sim.gods) { g.female = genderOfTitle(g.title, g.female); g.real = true; g.truth = 'A true god, present at the making.'; }

  // gods that do not exist: 0-2 per world, of the lesser domains
  const nFalse = rng.weighted([0, 1, 2], (n) => [0.3, 0.45, 0.25][n]);
  const lesser = sim.gods.filter((g) => ['trickery', 'moon', 'serpent', 'sky', 'storm', 'sun', 'hunt'].includes(g.domain));
  for (const g of rng.shuffle(lesser).slice(0, nFalse)) { g.real = false; g.born = rng.pick(FALSE_ORIGINS); g.truth = `A false god, born of ${g.born}. No one answers its prayers, but its priests believe.`; g.worship = 0; }

  // frame and motifs
  const frameKey = rng.pick(Object.keys(FRAMES)), frame = FRAMES[frameKey];
  const motifs = rng.shuffle([...frame.motifs]).slice(0, 2);
  const rift = sim.feat.pois.find((p) => p.type === 'ley_rift') || sim.feat.pois.find((p) => p.type === 'ley_nexus');
  const sleeper = rift ? { poi: rift.id, name: rift.name } : { poi: null, name: 'the Deep' };

  // roles: the true gods fill them, each at most once
  const real = sim.gods.filter((g) => g.real), used = new Set(), cast = {};
  for (const role of ROLE_ORDER) {
    const g = real.find((q) => !used.has(q.id) && ROLES[role].includes(q.domain)) || real.find((q) => !used.has(q.id)) || real[0];
    cast[role] = g; used.add(g.id);
  }
  const vals = (c) => ({ ...Object.fromEntries(Object.entries(c).map(([k, g]) => [k, g.name])), sleeper: sleeper.name });

  // the true telling
  const chapters = SLOTS.map((slot) => {
    let tpl;
    if (slot === 'prophecy') tpl = rng.pick(PROPHECY[frameKey]);
    else {
      const m = frameKey === 'none' && slot === 'origin' ? 'buddhist' : (slot === 'wrong' || slot === 'sundering') && motifs[1] ? motifs[1] : motifs[0];
      tpl = rng.pick(MOTIFS[m][slot]);
    }
    return { slot, name: SLOT_NAMES[slot], tpl, text: fill(tpl, vals(cast)), lead: leadRole(tpl) };
  });
  const sites = sim.feat.pois.filter((p) => ['peak', 'volcano', 'caldera'].includes(p.type));
  const marks = [];
  const lines = sim.world.leyLines.map((pts, i) => ({ i, n: pts.length })).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 4);
  const named = [];
  ['origin', 'shaping', 'wrong', 'sundering'].forEach((slot, k) => {
    const ch = chapters.find((c) => c.slot === slot), L = lines[k];
    if (!L) return;
    const god = (ch.lead && cast[ch.lead]) || cast[{ origin: 'deep', shaping: 'maker', wrong: 'strife', sundering: 'end' }[slot]];
    const name = `${rng.pick(LINE_WORDS[slot])} of ${god.name}`;
    named.push({ i: L.i, name, slot, god: god.id });
    marks.push({ kind: 'line', slot, text: `The ley line called the ${name} runs where this was done.`, name });
  });
  if (sites.length) { const p = rng.pick(sites); const ch = chapters[1]; marks.push({ kind: 'site', slot: 'shaping', text: `${p.name} is held to be where the work of ${(cast[ch.lead] || cast.maker).name} was done.`, name: p.name, poi: p.id }); }
  marks.push({ kind: 'holyday', slot: 'peoples', name: rng.pick(HOLY_DAYS), text: `A holy day kept in memory of the first peoples.` });
  marks.push({ kind: 'taboo', slot: 'wrong', text: rng.pick(TABOOS) });
  const rivalPair = sim.gods.find((g) => g.real && g.rivals.length);
  if (rivalPair) { const o = sim.gods[rivalPair.rivals[0]]; marks.push({ kind: 'grudge', slot: 'sundering', text: `${rivalPair.name} and ${o.name} still hold the grudge of this age.`, a: rivalPair.id, b: o.id }); }
  marks.push({ kind: 'prophecy', slot: 'prophecy', text: chapters[5].text });

  // each people's version: two bends of the truth to its own advantage
  const views = {};
  const BENDS = ['credit', 'blame', 'omit', 'kin', 'ending'];
  for (const race of Object.keys(RACES)) {
    const R = RACES[race];
    const fits = sim.gods.filter((g) => DOMAINS[g.domain].races.includes(race));
    const patron = rng.pick(fits.length ? fits : sim.gods);
    const bends = rng.shuffle([...BENDS]).slice(0, 2);
    const notes = [];
    const lines2 = chapters.map((ch) => {
      const v = vals(cast);
      const swap = (role, god) => { const other = Object.keys(cast).find((r) => v[r] === god.name); if (other && other !== role) v[other] = v[role]; v[role] = god.name; };
      let text = null, changed = false;
      if (bends.includes('credit') && (ch.slot === 'origin' || ch.slot === 'shaping') && ch.lead && cast[ch.lead].id !== patron.id) { swap(ch.lead, patron); changed = true; if (!notes.includes(`credits ${patron.name} with the ${ch.slot === 'origin' ? 'beginning' : 'shaping'}`)) notes.push(`credits ${patron.name} with the ${ch.slot === 'origin' ? 'beginning' : 'shaping'}`); }
      if (bends.includes('blame') && ch.slot === 'wrong' && ch.lead) {
        const foe = patron.rivals.length ? sim.gods[patron.rivals[0]] : sim.gods.find((g) => g.id !== patron.id);
        if (foe && foe.name !== v[ch.lead]) { swap(ch.lead, foe); changed = true; notes.push(`puts the first wrong on ${foe.name}`); }
      }
      if (changed) text = fill(ch.tpl, v);
      if (bends.includes('omit') && ch.slot === 'sundering') { text = `The ${R.name} tell nothing of this age; their priests hold the story and do not share it.`; changed = true; notes.push('keeps the sundering secret'); }
      if (bends.includes('kin') && ch.slot === 'peoples') { text = `The ${R.name} were the first of the mortals; the others were made later, from what was left over.`; changed = true; notes.push('names itself first of the mortals'); }
      if (bends.includes('ending') && ch.slot === 'prophecy') { text = `At the end, ${patron.name} will gather the ${R.name} first, and the rest will be judged by how they treated them.`; changed = true; notes.push('promises itself first place at the end'); }
      return { slot: ch.slot, name: ch.name, text: text ?? ch.text, changed };
    });
    views[race] = { race, patron: patron.id, lines: lines2, bends, notes };
  }

  const cosmos = { frame: frameKey, label: frame.label, about: frame.about, motifs, sleeper, cast: Object.fromEntries(Object.entries(cast).map(([k, g]) => [k, g.id])), chapters, marks, lines: named, views, falseGods: sim.gods.filter((g) => !g.real).map((g) => g.id) };
  sim.cosmos = cosmos;
  sim.myth = chapters.map((c) => c.text).join(' ');
}

// a false god that is worshipped long and widely may become true
export function year(sim) {
  const falseGods = sim.gods.filter((g) => g.real === false);
  if (!falseGods.length) return;
  const total = sim.religions.reduce((t, r) => t + r.followers, 0) || 1;
  for (const g of falseGods) {
    const flock = sim.religions.filter((r) => r.god === g.id).reduce((t, r) => t + r.followers, 0);
    g.worship = flock / total > 0.12 ? (g.worship || 0) + 1 : Math.max(0, (g.worship || 0) - 2);
    if (sim.year < 150 || g.worship < 100 || !sim.mythRng.chance(0.03)) continue;
    g.real = true; g.ascended = sim.year;
    g.truth = `Born of ${g.born}, it was a false god until year ${sim.year}, when prayer and time made it true.`;
    const faith = sim.religions.filter((r) => r.god === g.id).sort((a, b) => b.followers - a.followers)[0];
    const realm = faith && sim.aliveRealms().filter((r) => r.religion === faith.id).sort((a, b) => b.population - a.population)[0];
    const at = realm && (sim.capital(realm) || sim.placesOf(realm)[0]);
    sim.log({
      cat: 'religion', sub: 'ascent', title: `${g.name} ${g.title} answers at last`,
      text: `For ${g.worship} years the prayers to ${g.name} had gone up into silence, and the faithful had gone on praying. This year the silence broke. The priests of the ${faith ? faith.name : 'old faith'} say that ${g.name} did not exist before and exists now, and that belief was the whole of the making.`,
      realms: realm ? [realm.id] : [], settlements: at ? [at.id] : [], ...(at ? { x: at.x, y: at.y } : {}), importance: 4,
      fields: [['God', `${g.name} ${g.title}`], ['Born of', g.born], ['Years of prayer', String(g.worship)], ['Now', 'A true god']],
    });
  }
}
