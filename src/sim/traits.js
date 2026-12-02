// The make-up of a ruler, as plain data: traits, beliefs, moods and nicknames.
// `mods` shift the seven talents (0 to 1). `temper` shapes choices: keys in SCALES multiply,
// all others add. src/sim/rulers.js applies them; the dictionary explains them from `what` and `effect`.

export const ATTRS = ['martial', 'wisdom', 'ambition', 'charisma', 'greed', 'cruelty', 'piety'];

// war: eagerness to declare it; bold: how kindly they judge the odds; the rest weigh other choices
export const SCALES = ['war', 'bold', 'envoy', 'trade', 'marry', 'ally', 'gift', 'insult', 'demand', 'mission', 'build', 'settle', 'hunt', 'fort', 'lead', 'loyal', 'strain', 'income'];
// whim: unpredictability; yield: gives in to threats; hold: years of weariness endured before giving up
// scorn: ill will to other peoples; stab, leg, cor, unrest, gold: effects on the realm each year
export const SUMS = ['whim', 'yield', 'hold', 'scorn', 'stab', 'leg', 'cor', 'unrest', 'gold', 'pt', 'pf', 'pm']; // pt, pf, pm: pull toward technology, faith and magic

const T = (label, kind, what, effect, mods = {}, temper = {}, more = {}) => ({ label, kind, what, effect, mods, temper, cripple: 0, lean: {}, weight: kind === 'bad' ? 0.6 : 1, against: [], ...more });

export const TRAITS = {
  // ---- strengths ----------------------------------------------------------------
  wise: T('Wise', 'good', 'Weighs matters well before acting.', 'Steadier realm, less corruption, fewer rash wars.', { wisdom: 0.24 }, { war: 0.85, bold: 0.94, stab: 3, cor: -0.4, whim: -0.08, pt: 0.05 }, { lean: { wisdom: 2 }, against: ['incompetent', 'maniac', 'doddering'] }),
  just: T('Just', 'good', 'Holds the strong and the weak to the same law.', 'Calmer towns and a more rightful crown. Slow to start a war without cause.', { cruelty: -0.12 }, { war: 0.85, loyal: 1.1, leg: 5, unrest: -0.5, cor: -0.4 }, { lean: { cruelty: -1.2, wisdom: 0.6 }, against: ['tyrant'] }),
  charismatic: T('Charismatic', 'good', 'People gladly follow.', 'Higher legitimacy, and more alliances and marriages.', { charisma: 0.28 }, { ally: 1.7, marry: 1.5, envoy: 1.15, leg: 4 }, { lean: { charisma: 2.2 }, against: ['reclusive'] }),
  brave: T('Brave', 'good', 'Meets danger head on.', 'Readier for war and hunts, often leads in person, refuses threats.', { martial: 0.16 }, { war: 1.25, bold: 1.12, hunt: 1.7, lead: 1.8, yield: -0.3, hold: 4, strain: 0.8 }, { lean: { martial: 1.8 }, against: ['timid'] }),
  diligent: T('Diligent', 'good', 'Works late over the accounts.', 'Less corruption, more building and settling.', { wisdom: 0.08 }, { build: 1.5, settle: 1.35, envoy: 1.15, cor: -0.9, pt: 0.05 }, { lean: { wisdom: 1 }, against: ['slothful'] }),
  merciful: T('Merciful', 'good', 'Spares the beaten.', 'Rarely starts wars, calms unrest, hates bloodshed.', { cruelty: -0.3 }, { war: 0.65, gift: 1.4, demand: 0.4, unrest: -0.5 }, { lean: { cruelty: -2 }, against: ['cruel', 'bloodthirsty', 'tyrant'] }),
  patient: T('Patient', 'good', 'Can wait for the right season.', 'Fewer insults and hasty wars, endures long ones.', { wisdom: 0.08 }, { war: 0.85, insult: 0.3, hold: 6, strain: 0.75, whim: -0.08 }, { lean: { wisdom: 0.8 }, against: ['wrathful'] }),
  generous: T('Generous', 'good', 'Gives with an open hand.', 'More gifts and calmer towns, but a lighter treasury.', { greed: -0.28 }, { gift: 2.5, ally: 1.2, unrest: -0.4, leg: 2, gold: -3 }, { lean: { greed: -2 }, against: ['greedy'] }),
  temperate: T('Temperate', 'good', 'Keeps appetite on a short rein.', 'Bears strain well and wastes little.', {}, { strain: 0.7, cor: -0.3, income: 1.04 }, { weight: 0.7, against: ['alcoholic', 'philanderer', 'spendthrift'] }),
  shrewd: T('Shrewd', 'good', 'Reads other courts like an open book.', 'Better at trade and alliances, picks wars carefully.', { wisdom: 0.1 }, { trade: 1.7, ally: 1.4, bold: 0.95, income: 1.08, pt: 0.04 }, { lean: { wisdom: 1.2 }, against: ['gullible', 'incompetent'] }),

  // ---- double-edged -------------------------------------------------------------
  pious: T('Pious', 'mixed', 'Lives by the word of the gods.', 'Missions, pilgrimages and holy causes; more miracles and changes of faith.', { piety: 0.32 }, { mission: 2.4, leg: 2, pf: 0.2 }, { lean: { piety: 2.5 } }),
  cunning: T('Cunning', 'mixed', 'Schemes in the dark and uses other people’s monsters.', 'Plots in secret; may goad a great beast into ravaging a rival.', { wisdom: 0.1, cruelty: 0.06 }, { ally: 1.1, bold: 0.95, pt: 0.02 }, { weight: 0.7, lean: { wisdom: 0.8, cruelty: 0.7 }, against: ['gullible', 'just'] }),
  enthralled: T('Enthralled', 'bad', 'Bewitched by a nine-tailed fox.', 'Rash wars, a leaking treasury and a crumbling court until the spell breaks.', { wisdom: -0.2, ambition: 0.15 }, { war: 1.5, bold: 1.2, income: 0.8, stab: -6, whim: 0.2 }, { weight: 0, cripple: 0 }),
  corrupted: T('Corrupted', 'bad', 'Bound to the demon sovereign by oath or by the dark.', 'Ruthless wars, cruelty and no thought for the people, until the sovereign dies and the hold breaks.', { cruelty: 0.3, ambition: 0.15, wisdom: -0.1 }, { war: 1.5, bold: 1.2, unrest: 0.8, leg: -6, stab: -4 }, { weight: 0, cripple: 0 }),
  ambitious: T('Ambitious', 'mixed', 'Never content with what is already held.', 'Seeks war, settlement and new titles.', { ambition: 0.3 }, { war: 1.25, settle: 1.4, demand: 1.4, build: 1.15 }, { lean: { ambition: 2.4 }, against: ['slothful'] }),
  cautious: T('Cautious', 'mixed', 'Counts every cost twice.', 'Few wars and only on good odds; builds walls.', {}, { war: 0.7, bold: 0.85, fort: 2.2, hunt: 0.7, whim: -0.08 }, { lean: { ambition: -0.8, wisdom: 0.5 }, against: ['maniac'] }),
  proud: T('Proud', 'mixed', 'Cannot bear to be slighted.', 'Refuses threats, demands tribute, fights on when losing.', { ambition: 0.08 }, { demand: 1.8, insult: 1.5, war: 1.1, yield: -0.45, hold: 6, build: 1.3 }, { lean: { ambition: 1 } }),
  thrifty: T('Thrifty', 'mixed', 'Spends nothing without need.', 'Fuller treasury, but few gifts and little building.', {}, { income: 1.15, gift: 0.3, build: 0.7 }, { lean: { greed: 0.5 }, against: ['spendthrift'] }),
  stubborn: T('Stubborn', 'mixed', 'Does not change course.', 'Endures long wars and ignores advice; seldom gives in.', {}, { hold: 8, yield: -0.25, loyal: 1.15 }, { weight: 0.8 }),
  idealist: T('Idealist', 'mixed', 'Believes the world can be set right, and that it is their task.', 'May invade another realm to save its people, or believing it will save their own.', { ambition: 0.08, piety: 0.08 }, { whim: 0.12, gift: 1.4, bold: 1.1, pf: 0.05 }, { weight: 0.6, lean: { piety: 0.8, cruelty: -0.6 } }),
  reclusive: T('Reclusive', 'mixed', 'Prefers a closed door to a full hall.', 'Little diplomacy and few wars.', { charisma: -0.15 }, { envoy: 0.4, war: 0.8, marry: 0.5, ally: 0.6, strain: 0.9 }, { weight: 0.5, lean: { charisma: -1.5 }, against: ['charismatic'] }),

  // ---- failings -----------------------------------------------------------------
  bigot: T('Racist', 'bad', 'Despises every people but their own.', 'Poor relations and little trade with other peoples; may persecute them or make war on them.', {}, { scorn: 20, trade: 0.8 }, { weight: 0.45, cripple: 0.8, lean: { wisdom: -0.8, cruelty: 0.8 } }),
  philanderer: T('Philanderer', 'bad', 'Cannot leave other people’s hearts alone.', 'Scandals that cost legitimacy and offend other courts.', { charisma: 0.08 }, { leg: -4, strain: 0.9 }, { cripple: 0.7, against: ['temperate'] }),
  alcoholic: T('Alcoholic', 'bad', 'The cup is rarely empty.', 'Duller judgement, drunken insults and neglected affairs.', { wisdom: -0.18, martial: -0.1 }, { whim: 0.2, insult: 1.8, cor: 0.6, stab: -3, build: 0.7 }, { weight: 0.5, cripple: 1.6, against: ['temperate'] }),
  tyrant: T('Tyrant', 'bad', 'Rules by fear.', 'Angry towns, doubtful legitimacy, purges and harsh demands.', { cruelty: 0.2 }, { demand: 1.8, unrest: 0.9, leg: -8, war: 1.15, yield: -0.2, income: 1.08 }, { cripple: 2.4, lean: { cruelty: 1.8, wisdom: -0.4 }, against: ['just', 'merciful'] }),
  timid: T('Timid', 'bad', 'Shrinks from danger.', 'Avoids war, gives in to threats, seeks peace early, builds walls.', { martial: -0.2 }, { war: 0.35, bold: 0.75, yield: 0.45, hold: -10, hunt: 0.4, lead: 0.1, fort: 2, strain: 1.3, leg: -2 }, { cripple: 0.9, lean: { martial: -1.8 }, against: ['brave', 'bloodthirsty'] }),
  insecure: T('Insecure', 'bad', 'Fears being found wanting.', 'Jealous of able commanders, may start wars to prove themselves.', { charisma: -0.12 }, { insult: 1.5, strain: 1.35, whim: 0.1, loyal: 0.85, leg: -2 }, { cripple: 0.9, lean: { charisma: -1.2 } }),
  incompetent: T('Incompetent', 'bad', 'Cannot manage the work of ruling.', 'Unsteady, corrupt realm and badly judged wars.', { wisdom: -0.3, martial: -0.15, charisma: -0.1 }, { bold: 1.15, whim: 0.25, stab: -7, cor: 1, income: 0.85 }, { weight: 0.45, cripple: 3.2, lean: { wisdom: -2 }, against: ['wise', 'shrewd'] }),
  bloodthirsty: T('Bloodthirsty', 'bad', 'Takes joy in killing.', 'Eager for war and executions; hard to satisfy with peace.', { cruelty: 0.28, martial: 0.06 }, { war: 1.7, bold: 1.1, hold: 6, lead: 1.4, gift: 0.4, leg: -3 }, { weight: 0.4, cripple: 1.5, lean: { cruelty: 2, martial: 0.8 }, against: ['merciful', 'timid'] }),
  maniac: T('Maniac', 'bad', 'Sees things that are not there and acts upon them.', 'Wild, unpredictable choices, strange decrees and wars from dreams.', { wisdom: -0.25 }, { whim: 0.7, bold: 1.25, war: 1.15, stab: -8, leg: -6, pm: 0.1 }, { weight: 0.1, cripple: 4, against: ['wise', 'cautious'] }),
  greedy: T('Greedy', 'bad', 'There is never enough gold.', 'Heavy taxes, spreading corruption, wars for plunder.', { greed: 0.3 }, { income: 1.2, cor: 0.7, unrest: 0.4, gift: 0.2, demand: 1.6 }, { cripple: 0.7, lean: { greed: 2.4 }, against: ['generous'] }),
  cruel: T('Cruel', 'bad', 'Willing to hurt, and seen to be.', 'Public punishments and harsh treatment of the beaten.', { cruelty: 0.3 }, { demand: 1.3, gift: 0.5, leg: -2, unrest: 0.3 }, { cripple: 0.8, lean: { cruelty: 2.2 }, against: ['merciful'] }),
  paranoid: T('Paranoid', 'bad', 'Sees a knife behind every curtain.', 'Purges commanders, breaks with allies, builds walls.', { charisma: -0.08 }, { ally: 0.4, loyal: 0.8, fort: 1.8, whim: 0.15, strain: 1.2, stab: -3 }, { weight: 0.45, cripple: 1.4 }),
  slothful: T('Slothful', 'bad', 'Leaves tomorrow’s work for next year.', 'Little is done and officials help themselves.', {}, { envoy: 0.5, build: 0.4, settle: 0.5, war: 0.7, cor: 0.8, strain: 0.8 }, { cripple: 1.1, lean: { ambition: -1.6 }, against: ['diligent', 'ambitious'] }),
  wrathful: T('Wrathful', 'bad', 'Anger comes first, thought later.', 'Insults, sudden wars and little patience for peace.', { wisdom: -0.08, martial: 0.05 }, { war: 1.3, insult: 3, whim: 0.2, yield: -0.2, bold: 1.08 }, { cripple: 0.7, lean: { cruelty: 0.8 }, against: ['patient'] }),
  spendthrift: T('Spendthrift', 'bad', 'Gold slips through their fingers.', 'Feasts and follies empty the treasury.', {}, { gold: -9, gift: 1.8, build: 1.4, cor: 0.3 }, { cripple: 0.7, lean: { greed: -0.5, wisdom: -0.8 }, against: ['thrifty', 'temperate'] }),
  gullible: T('Gullible', 'bad', 'Believes the last voice heard.', 'Poor bargains and flatterers who grow rich.', { wisdom: -0.15 }, { cor: 0.7, trade: 0.8, whim: 0.2, income: 0.92 }, { weight: 0.4, cripple: 1, lean: { wisdom: -1.2 }, against: ['shrewd'] }),
  melancholic: T('Melancholic', 'bad', 'A grief that will not lift.', 'Withdraws from affairs and tires of war quickly.', { charisma: -0.1 }, { war: 0.7, envoy: 0.6, hold: -5, build: 0.6, strain: 1.2 }, { weight: 0.3, cripple: 0.9 }),
  doddering: T('Doddering', 'bad', 'Age has clouded the mind.', 'Forgets, dithers and is led by others.', { wisdom: -0.25, martial: -0.2 }, { whim: 0.2, war: 0.6, envoy: 0.6, cor: 0.8, stab: -5 }, { weight: 0, cripple: 3.4, against: ['wise'] }),
};

// how often a people breeds each trait, against 1 for the ordinary
export const RACE_LEAN = {
  elf: { patient: 2, wise: 1.4, reclusive: 1.6, wrathful: 0.4, proud: 1.4 },
  dwarf: { stubborn: 2.6, thrifty: 1.8, greedy: 1.4, diligent: 1.5 },
  orc: { brave: 1.8, wrathful: 1.8, bloodthirsty: 2.2, timid: 0.4, patient: 0.4 },
  fae: { maniac: 1.8, idealist: 1.5, philanderer: 1.8, diligent: 0.6 },
  beastman: { brave: 1.5, wrathful: 1.4, shrewd: 0.8 },
  birdman: { proud: 1.7, cautious: 1.2 },
  lizardfolk: { patient: 1.8, cautious: 1.6, philanderer: 0.5 },
  gnome: { diligent: 1.7, shrewd: 1.5, idealist: 1.2, bloodthirsty: 0.3 },
  merfolk: { proud: 1.3, cautious: 1.2 },
  undead: { cruel: 2, tyrant: 2, bloodthirsty: 1.6, merciful: 0, generous: 0, alcoholic: 0, philanderer: 0, doddering: 0 },
};

// what a ruler holds to be true; `gods` are the domains whose faithful lean this way
const C = (label, motto, what, temper, gods = [], lean = {}) => ({ label, motto, what, temper, gods, lean });
export const CREEDS = {
  might: C('Might', 'Strength is the only law', 'Land belongs to whoever can take it.', { war: 1.25, demand: 1.3, hunt: 1.2, gift: 0.7, pf: 0.03 }, ['war', 'storm', 'hunt'], { martial: 1, ambition: 1 }),
  devotion: C('Devotion', 'The gods must be obeyed', 'A crown is held in trust from heaven.', { mission: 1.8, loyal: 1.1, pf: 0.16 }, ['sun', 'moon', 'death'], { piety: 2.4 }),
  concord: C('Concord', 'Peace feeds a realm', 'Good neighbours are worth more than captured fields.', { war: 0.65, trade: 1.4, ally: 1.4, gift: 1.5, pt: 0.05 }, ['harvest', 'nature', 'knowledge'], { cruelty: -1.2, wisdom: 0.8 }),
  wealth: C('Wealth', 'A full treasury secures all', 'Gold buys safety, friends and soldiers.', { trade: 1.6, income: 1.06, war: 0.9, gift: 0.6, pt: 0.08 }, ['sea', 'trickery', 'forge'], { greed: 2 }),
  glory: C('Glory', 'Great works outlast us', 'A reign is judged by what it leaves behind.', { build: 1.9, settle: 1.2, hunt: 1.3, pt: 0.06, pm: 0.04 }, ['sky', 'forge', 'knowledge'], { ambition: 0.8, charisma: 0.8 }),
  blood: C('Blood and soil', 'Our own people before all', 'Kin come first; strangers are a risk.', { fort: 1.6, trade: 0.75, loyal: 0.9, scorn: 5, pf: 0.04 }, ['serpent', 'hunt'], { cruelty: 0.6 }),
  destiny: C('Destiny', 'I was born to save this world', 'The ruler is chosen to deliver the suffering, by force if need be.', { bold: 1.08, whim: 0.08, build: 1.1, pf: 0.06, pm: 0.07 }, ['sun', 'sky', 'death'], { ambition: 1, piety: 0.8 }),
  order: C('Order', 'Law before liberty', 'A quiet realm is a good realm.', { fort: 1.3, cor: -0.3, unrest: -0.2, war: 0.95, pt: 0.08 }, ['knowledge', 'sun'], { wisdom: 1 }),
};

// the state a ruler is in: it lasts some years and colours every choice
const M = (label, what, temper = {}) => ({ label, what, temper });
export const MOODS = {
  steady: M('Governing', 'Attending to the everyday business of rule.', { stab: 1, cor: -0.2 }),
  warlike: M('Warlike', 'Thinking of banners and conquest.', { war: 1.45, bold: 1.05, build: 0.7, gift: 0.7 }),
  guarded: M('On guard', 'Expecting attack and looking to the defences.', { war: 0.5, fort: 2.2, ally: 1.5, settle: 0.7, hunt: 0.6 }),
  devout: M('Devout', 'Turned toward the gods.', { mission: 2, war: 0.95, leg: 2, pf: 0.12 }),
  builder: M('Building', 'Absorbed in works and new settlements.', { build: 2.2, settle: 1.5, war: 0.75, gold: -3, pt: 0.1 }),
  revel: M('Indulging', 'Given over to pleasure while others run the realm.', { war: 0.6, envoy: 0.8, cor: 0.9, gold: -6, strain: 0.7 }),
  purge: M('Hunting traitors', 'Convinced that enemies sit within the court.', { war: 0.7, ally: 0.6, unrest: 0.5, leg: -3 }),
  broken: M('Broken', 'Overwhelmed by strain.', { war: 0.6, envoy: 0.4, build: 0.3, whim: 0.3, stab: -6 }),
};

// nicknames: a higher rank may replace a lower one, never the reverse
const N = (rank, names, why, when) => ({ rank, names, why, when });
const has = (c, ...list) => list.some((k) => c.traits.includes(k));
export const EPITHETS = [
  N(6, ['the Great', 'the Magnificent', 'the Illustrious'], 'a long reign crowned with victory', (c, t) => t.reign >= 20 && t.won >= 4 && t.won > t.lost * 2 && t.stability > 55 && !has(c, 'tyrant', 'incompetent', 'maniac')),
  N(5, ['the Mad', 'the Moonstruck', 'the Raving'], 'years of strange decrees', (c, t) => has(c, 'maniac') && t.reign >= 4),
  N(5, ['the Conqueror', 'the Victorious', 'the Realm-Taker'], 'the lands taken in war', (c, t) => t.won >= 2 && t.taken >= 5),
  N(5, ['the Terrible', 'the Bloody', 'the Butcher'], 'the blood shed at their command', (c, t) => has(c, 'bloodthirsty', 'cruel', 'tyrant') && t.executions >= 3),
  N(4, ['the Sacker of Cities', 'the Plunderer', 'the Despoiler'], 'the cities sacked and stripped of their riches', (c, t) => t.won >= 1 && (t.sacked || 0) >= 2),
  N(4, ['the Liberator', 'the Deliverer'], 'a war fought to save others, and won', (c, t) => t.saved >= 1),
  N(4, ['the Beast-Bane', 'the Wyrm-Foe'], 'a legendary beast slain in their reign', (c, t) => t.beasts >= 1),
  N(3, ['the Peaceful', 'the Quiet'], 'a generation without war', (c, t) => t.peace >= 24 && t.stability > 50),
  N(3, ['the Wise', 'the Sage'], 'a long and prudent reign', (c, t) => has(c, 'wise') && t.reign >= 12 && t.stability > 55),
  N(3, ['the Just', 'the Lawgiver'], 'fair judgement', (c, t) => has(c, 'just') && t.reign >= 10),
  N(3, ['the Builder', 'the Mason'], 'the works and towns they raised', (c, t) => t.wonders >= 1 || t.founded >= 5 || (t.works || 0) >= 6),
  N(3, ['the Holy', 'the Blessed', 'the Pious'], 'their devotion', (c, t) => has(c, 'pious') && (t.miracles >= 1 || t.reign >= 18)),
  N(3, ['the Cruel', 'the Merciless'], 'years of harsh rule', (c, t) => has(c, 'cruel', 'tyrant') && t.reign >= 8),
  N(3, ['the Good', 'the Beloved', 'the Kind'], 'their kindness', (c, t) => has(c, 'merciful', 'generous') && t.reign >= 12 && t.stability > 55),
  N(2, ['the Bold', 'the Lion', 'the Dauntless'], 'courage in the field', (c, t) => has(c, 'brave') && t.won >= 1),
  N(2, ['the Craven', 'the Meek', 'the Faint-Hearted'], 'bowing to a stronger hand', (c, t) => has(c, 'timid') && (t.tribute >= 1 || t.lost >= 1)),
  N(2, ['the Unlucky', 'the Ill-Starred'], 'one calamity after another', (c, t) => t.calamity >= 5),
  N(2, ['the Drunkard', 'the Thirsty'], 'their love of the cup', (c, t) => has(c, 'alcoholic') && t.reign >= 6),
  N(2, ['the Amorous', 'the Fond'], 'their many entanglements', (c, t) => has(c, 'philanderer') && t.affairs >= 2),
  N(2, ['the Pauper', 'the Penniless'], 'an empty treasury and unpaid soldiers', (c, t) => (t.broke || 0) >= 3),
  N(2, ['the Spendthrift', 'the Lavish'], 'feasts and follies beyond their means', (c, t) => has(c, 'spendthrift') && (t.broke || 0) >= 1),
  N(2, ['the Captive', 'the Ransomed'], 'years spent as a prisoner of war', (c, t) => (t.captive || 0) >= 1),
  N(2, ['the Greedy', 'the Miser'], 'their grasping ways', (c, t) => has(c, 'greedy') && t.reign >= 10),
  N(2, ['the Idle', 'the Sluggard'], 'all that was left undone', (c, t) => has(c, 'slothful') && t.reign >= 10),
  N(2, ['the Proud', 'the Haughty'], 'their pride', (c, t) => has(c, 'proud') && t.reign >= 10),
  N(1, ['the Unready', 'the Hapless'], 'a reign of blunders', (c, t) => has(c, 'incompetent', 'gullible') && t.reign >= 4 && (t.lost >= 1 || t.calamity >= 2)),
  N(1, ['the Old', 'the Grey'], 'their great age', (c, t) => t.ageShare > 0.92),
];
