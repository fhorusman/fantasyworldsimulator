// Stage 41: the words and numbers of bodies. The rules that use them are in body.js.

export const REGIONS = ['head', 'eyes', 'arms', 'hands', 'torso', 'legs'];
// the one part some peoples have beside the six
export const SPECIAL = { birdman: 'wings', fae: 'wings', lizardfolk: 'tail', merfolk: 'fins' };
export const SIDED = new Set(['eyes', 'arms', 'hands', 'legs']);
// how often a blow lands there, and how plainly others see what it leaves
export const AIM = { head: 1.2, eyes: 0.7, arms: 1.4, hands: 1, torso: 1.8, legs: 1.5, wings: 1, tail: 0.8, fins: 0.8 };
export const SHOWS = { head: 0.9, eyes: 1, arms: 0.55, hands: 0.8, torso: 0.15, legs: 0.7, wings: 1, tail: 0.7, fins: 0.6 };
export const KINDS = ['cut', 'crush', 'burn', 'bite', 'claw', 'frost', 'poison', 'curse'];
export const SEVERITY = ['', 'Light', 'Grave', 'Maiming'];

const LOST = {
  head: () => 'a broken skull', eyes: (s) => `lost the ${s} eye`, arms: (s) => `lost the ${s} arm`, hands: (s) => `lost the ${s} hand`,
  torso: () => 'a ruined chest', legs: (s) => `lost the ${s} leg`, wings: () => 'a wing torn away', tail: () => 'lost the tail', fins: () => 'fins torn away',
};
const NOUN = { cut: 'cut', crush: 'crushing blow', burn: 'burn', bite: 'bite', claw: 'clawing', frost: 'frostbite', poison: 'poisoned wound', curse: 'cursed wound' };
const PART = { head: 'face', eyes: 'eye', arms: 'arm', hands: 'hand', torso: 'chest', legs: 'leg', wings: 'wing', tail: 'tail', fins: 'fins' };
export const woundWords = (w) => (w.change ? CHANGES[w.change].words : w.sev === 3 ? LOST[w.region](w.side) : `a ${w.sev === 2 ? 'deep ' : ''}${NOUN[w.kind]} to the ${w.side ? `${w.side} ` : ''}${PART[w.region]}`);

// how a wound was got: what it does to a reading, and how it is said. `honour` above zero reads well.
export const GOT = {
  battle: { honour: 0.6, said: 'facing the enemy' },
  shield: { honour: 1, said: 'shielding others' },
  duel: { honour: 0.55, said: 'in single combat' },
  beast: { honour: 0.8, said: 'against a great beast' },
  sovereign: { honour: 1, said: 'against the dark itself', legend: true },
  flight: { honour: -0.8, said: 'in flight' },
  back: { honour: -0.45, said: 'from behind' },
  brawl: { honour: -0.6, said: 'in a drunken brawl' },
  accident: { honour: -0.25, said: 'by accident' },
  punishment: { honour: -0.7, said: 'as a punishment' },
  captivity: { honour: -0.1, said: 'in a captor’s hands' },
  working: { honour: 0.15, said: 'by a working of their own', sought: true },
  blunder: { honour: -0.4, said: 'by a working gone wrong', sought: true },
  bargain: { honour: -0.35, said: 'as the price of a bargain', sought: true },
};

// what a mage's work can do to the one who does it
export const CHANGES = {
  burned: { region: 'head', sev: 2, words: 'a face burned by a failed working', power: -0.02, name: 'the Burned' },
  withered: { region: 'hands', sev: 3, words: 'a withered hand', power: 0.02, name: 'Withered-Hand' },
  glass: { region: 'eyes', sev: 2, words: 'eyes gone white that see too much', power: 0.04, name: 'Glass-Eye' },
  glow: { region: 'eyes', sev: 1, words: 'eyes that shine in the dark', power: 0.02, name: 'Lamp-Eye' },
  longlife: { region: 'torso', sev: 1, words: 'years that no longer count, and a cold that never leaves', power: 0, life: 1.15, name: 'the Long-Lived' },
  beast: { region: 'eyes', sev: 1, words: 'the eye of a beast', power: 0.02, name: 'Wolf-Eye' },
  stone: { region: 'arms', sev: 2, words: 'skin like stone along one arm', power: 0.01, name: 'Stonearm' },
  curse: { region: 'torso', sev: 2, words: 'a curse that clings to the skin', power: -0.03, name: 'the Accursed' },
  mark: { region: 'hands', sev: 1, words: 'the mark of a bargain in the palm', power: 0.05, name: 'the Marked' },
  wasting: { region: 'torso', sev: 3, words: 'a body wasting from long channelling', power: -0.04, name: 'the Hollow' },
};

// nicknames a wound can earn: [honoured, mocked]
export const SCAR_NAMES = {
  eyes: [['the One-Eyed'], ['Half-Sight']],
  hands: [['Ironhand', 'the One-Handed'], ['the Stump']],
  arms: [['the One-Armed'], ['Empty-Sleeve']],
  legs: [['the Unbowed'], ['the Limper']],
  head: [['Scarface', 'the Scarred'], ['Half-Face']],
  wings: [['the Grounded Eagle'], ['Clipped-Wing']],
  tail: [['the Bobtail'], ['Stumptail']],
  fins: [['the Torn-Fin'], ['Ragfin']],
};
