// Stage 40: the words and numbers of minds. The rules that move them are in mind.js.

// [key, name, how a low one is said, how a high one is said]
export const FACETS = [
  ['anger', 'Anger', 'slow to anger', 'hot-tempered'],
  ['anxiety', 'Worry', 'unshakably calm', 'full of worry'],
  ['bravery', 'Courage', 'fearful', 'fearless'],
  ['cruelty', 'Cruelty', 'tender-hearted', 'cold-hearted'],
  ['curiosity', 'Curiosity', 'incurious', 'endlessly curious'],
  ['discipline', 'Discipline', 'undisciplined', 'rigidly disciplined'],
  ['greed', 'Greed', 'careless of gain', 'grasping'],
  ['pride', 'Pride', 'humble', 'proud'],
  ['trust', 'Trust', 'suspicious', 'trusting'],
  ['vanity', 'Vanity', 'plain', 'vain'],
  ['grudge', 'Memory for wrongs', 'quick to forgive', 'unforgiving'],
  ['lust', 'Desire', 'cool-blooded', 'ruled by desire'],
  ['perseverance', 'Perseverance', 'quick to give up', 'dogged'],
  ['altruism', 'Kindness', 'self-serving', 'generous of heart'],
  ['ambition', 'Ambition', 'content', 'hungry to rise'],
  ['humour', 'Humour', 'humourless', 'quick to laugh'],
  ['devotion', 'Devotion', 'doubting', 'devout'],
  ['sociability', 'Sociability', 'solitary', 'fond of company'],
];
export const FACET_KEYS = FACETS.map((f) => f[0]);

// [key, name]
export const VALUES = [
  ['law', 'law'], ['loyalty', 'loyalty'], ['family', 'family'], ['power', 'power'], ['honour', 'honour'], ['knowledge', 'knowledge'],
  ['craft', 'good work'], ['nature', 'the wild land'], ['faith', 'faith'], ['wealth', 'wealth'], ['freedom', 'freedom'], ['vengeance', 'vengeance'],
];
export const VALUE_KEYS = VALUES.map((v) => v[0]);

// [key, name, what is said when it goes unmet]
export const NEEDS = [
  ['respect', 'Respect', 'feels slighted'],
  ['command', 'Command', 'chafes at having no say'],
  ['safety', 'Safety', 'does not feel safe'],
  ['kin', 'Kin thriving', 'grieves for kin'],
  ['piety', 'Piety', 'feels far from the gods'],
  ['freedom', 'Freedom', 'feels caged'],
  ['vengeance', 'Vengeance', 'burns to repay a wrong'],
  ['glory', 'Glory', 'hungers for glory'],
];
export const NEED_KEYS = NEEDS.map((n) => n[0]);

// the older character sheet pushes temperament: [attribute, points from one end of it to the other]
export const FACET_FROM = {
  anger: [['cruelty', 12], ['wisdom', -18]],
  anxiety: [['wisdom', -12], ['martial', -12]],
  bravery: [['martial', 36]],
  cruelty: [['cruelty', 50]],
  curiosity: [['wisdom', 20]],
  discipline: [['wisdom', 28]],
  greed: [['greed', 50]],
  pride: [['ambition', 16], ['charisma', 10]],
  trust: [['cruelty', -14], ['greed', -10]],
  vanity: [['charisma', 18]],
  grudge: [['cruelty', 24]],
  altruism: [['cruelty', -26], ['greed', -22]],
  ambition: [['ambition', 52]],
  humour: [['charisma', 16]],
  devotion: [['piety', 52]],
  sociability: [['charisma', 32]],
};

export const TRAIT_FACETS = {
  wise: { discipline: 14, anxiety: -8 }, just: { altruism: 10, discipline: 8 }, charismatic: { sociability: 18, humour: 8 },
  brave: { bravery: 24, anxiety: -10 }, diligent: { discipline: 18, perseverance: 18 }, merciful: { cruelty: -22, grudge: -18 },
  generous: { altruism: 22, greed: -18 }, patient: { anger: -22, perseverance: 12 }, temperate: { discipline: 16, lust: -16 },
  pious: { devotion: 26 }, shrewd: { trust: -10, curiosity: 8 }, thrifty: { greed: 8, discipline: 10 }, cautious: { anxiety: 14, bravery: -8 },
  ambitious: { ambition: 24 }, proud: { pride: 24, vanity: 10 }, idealist: { altruism: 18, trust: 10 },
  greedy: { greed: 26, altruism: -12 }, cruel: { cruelty: 26, altruism: -14 }, bloodthirsty: { cruelty: 20, anger: 14, bravery: 8 },
  tyrant: { cruelty: 18, pride: 12, trust: -12 }, wrathful: { anger: 28, grudge: 14 }, timid: { bravery: -24, anxiety: 18 },
  paranoid: { trust: -28, anxiety: 18 }, insecure: { anxiety: 18, vanity: 10 }, slothful: { discipline: -22, perseverance: -18 },
  alcoholic: { discipline: -18 }, philanderer: { lust: 26 }, spendthrift: { discipline: -12, vanity: 14 }, gullible: { trust: 24, curiosity: -8 },
  incompetent: { discipline: -14 }, doddering: { discipline: -10 }, melancholic: { humour: -20, anxiety: 10 }, reclusive: { sociability: -28 },
  maniac: { anxiety: 16, curiosity: 12, discipline: -16 }, bigot: { trust: -10, pride: 12 }, corrupted: { cruelty: 20, ambition: 14 },
  enthralled: { discipline: -16, lust: 14 },
};

export const SIN_FACETS = {
  pride: { pride: 45, vanity: 25, humour: -15 }, greed: { greed: 45, trust: -20 }, envy: { grudge: 35, trust: -25, pride: 15 },
  lust: { lust: 45, vanity: 20 }, sloth: { discipline: -35, perseverance: -35, ambition: -10 }, wrath: { anger: 45, cruelty: 25, grudge: 25 },
  gluttony: { greed: 30, discipline: -30 },
};

// how a person gives way. `vices` are the ruler traits that show it.
export const COPING = {
  drink: { label: 'Drink', vices: ['alcoholic', 'spendthrift', 'philanderer'], weight: (m, f) => Math.max(0.15, 1 - f(m, 'discipline') * 0.8 + f(m, 'sociability') * 0.2) },
  piety: { label: 'Piety', vices: ['pious'], weight: (m, f, v) => Math.max(0.1, 0.7 + f(m, 'devotion') * 0.9 + v(m, 'faith') * 0.4) },
  cruelty: { label: 'Cruelty', vices: ['cruel'], weight: (m, f) => Math.max(0.1, 0.6 + f(m, 'cruelty') * 1.1 - f(m, 'altruism') * 0.4) },
  retreat: { label: 'Retreat', vices: ['reclusive', 'melancholic', 'timid', 'insecure'], weight: (m, f) => Math.max(0.15, 1 - f(m, 'sociability') * 0.6 - f(m, 'bravery') * 0.4) },
  rage: { label: 'Rage', vices: ['wrathful'], weight: (m, f) => Math.max(0.1, 0.8 + f(m, 'anger') * 1.1) },
  madness: { label: 'Madness', vices: ['maniac', 'paranoid'], weight: (m, f) => Math.max(0.05, 0.45 + f(m, 'anxiety') * 0.7 - f(m, 'trust') * 0.3) },
};

// what the fortunes of one's realm do to a mind
export const GRIEVED = {
  victory: { text: () => 'the victory of our arms', w: 18, about: 'honour', years: 5, needs: [['glory', 30], ['respect', 12], ['safety', 15]] },
  defeat: { text: () => 'the war that was lost', w: -24, about: 'honour', years: 9, needs: [['respect', -28], ['safety', -22], ['glory', -20]] },
  lastLoss: { text: () => 'a town lost to the enemy', w: -14, about: 'loyalty', years: 5, needs: [['safety', -18]] },
  famine: { text: () => 'the hungry year', w: -12, about: 'family', years: 5, needs: [['safety', -18]] },
  plague: { text: () => 'the plague', w: -16, about: 'family', years: 6, needs: [['safety', -30], ['piety', -12]] },
  disaster: { text: () => 'the ruin left by the calamity', w: -10, about: 'craft', years: 4, needs: [['safety', -14]] },
  uprising: { text: () => 'the rising of our own people', w: -18, about: 'law', years: 6, needs: [['respect', -20], ['safety', -18]] },
  coup: { text: () => 'the plot against the throne', w: -22, about: 'loyalty', years: 8, needs: [['safety', -35]] },
  beast: { text: () => 'the beast that came out of the wild', w: -12, about: 'nature', years: 5, needs: [['safety', -20]] },
  bankrupt: { text: () => 'the empty treasury', w: -12, about: 'wealth', years: 4, needs: [['respect', -14]] },
  scandal: { text: () => 'the scandal at court', w: -10, about: 'honour', years: 4, needs: [['respect', -22]] },
  wonder: { text: () => 'the great work finished', w: 20, about: 'craft', years: 10, needs: [['glory', 35], ['respect', 15]] },
};

// what another realm did, as the one who remembers would put it (keys are grievance reasons)
export const WRONGS = {
  insult: (n) => `the insult from ${n}`, conquest: (n) => `the land taken by ${n}`, tribute: (n) => `the tribute owed to ${n}`,
  raid: (n) => `the raids from ${n}`, enslaved: (n) => `our people carried off by ${n}`, captive: (n) => `the captives held by ${n}`,
  forest: (n) => `the forests burned by ${n}`, faith: (n) => `the affront to our faith from ${n}`, mining: (n) => `the delving of ${n} where it should not`,
  brigands: (n) => `the brigands that ${n} lets loose`, provoked: (n) => `the beast that ${n} roused against us`, mage: (n) => `the matter of the mage and ${n}`,
  clash: (n) => `the fighting on the frontier with ${n}`, land: (n) => `the quarrel with ${n} over land`, hunting: (n) => `the quarrel with ${n} over hunting grounds`,
  claim: (n) => `the claim ${n} laid to our ground`, secession: (n) => `the breaking away of ${n}`, ways: (n) => `the treatment of our own kind in ${n}`,
};
