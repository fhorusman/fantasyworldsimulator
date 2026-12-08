// Stage 38: the words and numbers of culture. Axes, where each people starts, what land does, customs and sayings.
// The rules that move them are in culture.js.

// [key, name, what a low value means, what a high value means]. Every axis runs from 0 to 1.
export const AXES = [
  ['honour', 'Honour in war', 'war is only work', 'war is a matter of honour'],
  ['hierarchy', 'Hierarchy', 'all voices count', 'everyone has a rank'],
  ['tradition', 'Tradition', 'welcomes the new', 'keeps the old ways'],
  ['kin', 'Kin loyalty', 'each for themselves', 'blood before all'],
  ['ritual', 'Ritual and piety', 'little ceremony', 'every act has its rite'],
  ['commerce', 'Commerce', 'wary of trade', 'lives by the market'],
  ['welcome', 'Welcome to strangers', 'closed doors', 'open doors'],
  ['harmony', 'Harmony with nature', 'masters the land', 'lives with the land'],
  ['magic', 'Openness to magic', 'fears magic', 'embraces magic'],
  ['mercy', 'Mercy', 'repays every wrong', 'forgives'],
];
export const AXIS_KEYS = AXES.map((a) => a[0]);
const V = (o, base = 0) => AXIS_KEYS.map((k) => o[k] ?? base);

// where each people begins (stage 38 plan: diet, body, lifespan and nature)
export const PEOPLE_AXES = {
  human: V({ honour: 0.5, hierarchy: 0.55, tradition: 0.45, kin: 0.5, ritual: 0.5, commerce: 0.6, welcome: 0.55, harmony: 0.35, magic: 0.45, mercy: 0.5 }),
  elf: V({ honour: 0.55, hierarchy: 0.65, tradition: 0.82, kin: 0.65, ritual: 0.65, commerce: 0.25, welcome: 0.3, harmony: 0.9, magic: 0.78, mercy: 0.6 }),
  dwarf: V({ honour: 0.7, hierarchy: 0.68, tradition: 0.8, kin: 0.82, ritual: 0.5, commerce: 0.55, welcome: 0.3, harmony: 0.2, magic: 0.25, mercy: 0.28 }),
  orc: V({ honour: 0.85, hierarchy: 0.75, tradition: 0.5, kin: 0.7, ritual: 0.4, commerce: 0.2, welcome: 0.2, harmony: 0.35, magic: 0.3, mercy: 0.15 }),
  fae: V({ honour: 0.3, hierarchy: 0.7, tradition: 0.65, kin: 0.4, ritual: 0.75, commerce: 0.2, welcome: 0.25, harmony: 0.85, magic: 0.92, mercy: 0.4 }),
  beastman: V({ honour: 0.7, hierarchy: 0.55, tradition: 0.55, kin: 0.85, ritual: 0.5, commerce: 0.2, welcome: 0.3, harmony: 0.75, magic: 0.3, mercy: 0.3 }),
  birdman: V({ honour: 0.65, hierarchy: 0.6, tradition: 0.5, kin: 0.55, ritual: 0.55, commerce: 0.5, welcome: 0.55, harmony: 0.6, magic: 0.45, mercy: 0.5 }),
  lizardfolk: V({ honour: 0.45, hierarchy: 0.5, tradition: 0.75, kin: 0.6, ritual: 0.65, commerce: 0.35, welcome: 0.35, harmony: 0.75, magic: 0.45, mercy: 0.4 }),
  gnome: V({ honour: 0.2, hierarchy: 0.3, tradition: 0.25, kin: 0.5, ritual: 0.3, commerce: 0.82, welcome: 0.75, harmony: 0.45, magic: 0.65, mercy: 0.75 }),
  merfolk: V({ honour: 0.5, hierarchy: 0.65, tradition: 0.6, kin: 0.55, ritual: 0.6, commerce: 0.5, welcome: 0.45, harmony: 0.7, magic: 0.55, mercy: 0.5 }),
  undead: V({ honour: 0.1, hierarchy: 0.95, tradition: 0.9, kin: 0.05, ritual: 0.55, commerce: 0.05, welcome: 0.05, harmony: 0.05, magic: 0.85, mercy: 0.05 }),
};

// what each kind of land pulls toward; scaled by the share of the realm's country that is of that kind
export const LAND = {
  cold: { name: 'cold country', pull: { kin: 0.3, tradition: 0.12, commerce: -0.15, welcome: -0.06 } },
  poor: { name: 'poor, dry ground', pull: { kin: 0.2, commerce: -0.1, mercy: -0.12, honour: 0.1 } },
  desert: { name: 'desert', pull: { welcome: 0.32, ritual: 0.15, kin: 0.15, harmony: -0.05 } },
  coast: { name: 'coasts', pull: { commerce: 0.28, welcome: 0.22, tradition: -0.15 } },
  forest: { name: 'forest', pull: { harmony: 0.3, welcome: -0.1, magic: 0.08, commerce: -0.08 } },
  mountain: { name: 'mountains and hills', pull: { tradition: 0.25, honour: 0.12, welcome: -0.15, kin: 0.1 } },
  rich: { name: 'rich farmland', pull: { hierarchy: 0.22, commerce: 0.12, harmony: -0.12, kin: -0.1 } },
  marsh: { name: 'marsh', pull: { tradition: 0.12, ritual: 0.2, welcome: -0.12, harmony: 0.12 } },
  wild: { name: 'strange country', pull: { magic: 0.3, ritual: 0.15, harmony: 0.08 } },
};

export const SLOTS = { burial: 'Burial', marriage: 'Marriage', succession: 'Inheritance', hospitality: 'Hospitality', feast: 'Feast', greeting: 'Greeting', taboo: 'Taboo', pride: 'Pride' };
// key: [slot, words, what suits it (axis: +1 high, -1 low), the custom a bitter daughter takes up instead]
export const CUSTOMS = {
  barrow: ['burial', 'buries its dead under barrows with their goods', { tradition: 1, kin: 1 }, 'pyre'],
  pyre: ['burial', 'burns its dead and scatters the ash', { tradition: -1, honour: 1 }, 'barrow'],
  seagift: ['burial', 'gives its dead to the water', { harmony: 1, welcome: 1 }, 'ossuary'],
  ossuary: ['burial', 'keeps the bones of its dead where the living can visit', { ritual: 1, kin: 1 }, 'seagift'],
  skyrite: ['burial', 'leaves its dead open to the sky and the birds', { harmony: 1, ritual: 1 }, 'barrow'],
  arranged: ['marriage', 'lets the elders arrange every marriage', { hierarchy: 1, tradition: 1 }, 'freewed'],
  freewed: ['marriage', 'marries by the choice of the two alone', { hierarchy: -1, tradition: -1 }, 'arranged'],
  brideprice: ['marriage', 'seals a marriage with a price paid between houses', { commerce: 1, kin: 1 }, 'freewed'],
  oathwed: ['marriage', 'binds a marriage with an oath sworn on a blade', { honour: 1, ritual: 1 }, 'brideprice'],
  eldest: ['succession', 'leaves the house to the eldest child', { hierarchy: 1, tradition: 1 }, 'shared'],
  shared: ['succession', 'divides the house among all the children', { hierarchy: -1, kin: 1 }, 'eldest'],
  worthiest: ['succession', 'leaves the house to whichever child proves worthiest', { honour: 1, tradition: -1 }, 'eldest'],
  guestright: ['hospitality', 'holds a guest sacred under its roof, even an enemy', { welcome: 1, honour: 1 }, 'tolled'],
  openfire: ['hospitality', 'feeds any traveller before asking a name', { welcome: 1, mercy: 1 }, 'barred'],
  tolled: ['hospitality', 'gives shelter to those who can pay for it', { commerce: 1, welcome: -1 }, 'openfire'],
  barred: ['hospitality', 'bars the door to strangers after dusk', { welcome: -1, kin: 1 }, 'openfire'],
  firstfruits: ['feast', 'burns the first fruits of the year before anyone eats', { ritual: 1, harmony: 1 }, 'fairday'],
  fairday: ['feast', 'keeps its great feast as a market fair', { commerce: 1, welcome: 1 }, 'firstfruits'],
  deadfeast: ['feast', 'lays a place at table for the dead each midwinter', { kin: 1, tradition: 1 }, 'wargames'],
  wargames: ['feast', 'marks its feasts with wrestling and mock battle', { honour: 1, mercy: -1 }, 'deadfeast'],
  bow: ['greeting', 'greets by rank, the lower bowing first', { hierarchy: 1 }, 'clasp'],
  clasp: ['greeting', 'greets with a clasped forearm, as equals', { hierarchy: -1, honour: 1 }, 'bow'],
  blessing: ['greeting', 'greets with a blessing', { ritual: 1, mercy: 1 }, 'lineage'],
  lineage: ['greeting', 'greets by naming one’s forebears', { kin: 1, tradition: 1 }, 'blessing'],
  nospell: ['taboo', 'will not let a spell be spoken over a cradle', { magic: -1 }, 'wardmark'],
  wardmark: ['taboo', 'will not leave a door without a ward-mark', { magic: 1, ritual: 1 }, 'nospell'],
  nofell: ['taboo', 'will not fell the oldest tree of a wood', { harmony: 1 }, 'nodebt'],
  nodebt: ['taboo', 'will not let a debt pass the new year', { commerce: 1, harmony: -1 }, 'nofell'],
  nokinblood: ['taboo', 'will not shed the blood of kin, whatever the cause', { kin: 1, mercy: 1 }, 'bloodprice'],
  bloodprice: ['taboo', 'will not leave a killing unpaid', { mercy: -1, kin: 1 }, 'nokinblood'],
  blades: ['pride', 'takes pride in its blades', { honour: 1 }, 'looms'],
  looms: ['pride', 'takes pride in its weaving', { commerce: 1, honour: -1 }, 'blades'],
  stonework: ['pride', 'takes pride in its stonework', { tradition: 1, harmony: -1 }, 'carving'],
  carving: ['pride', 'takes pride in its wood and bone carving', { harmony: 1 }, 'stonework'],
  bows: ['pride', 'takes pride in its bows', { harmony: 1, honour: 1 }, 'ledgers'],
  ledgers: ['pride', 'takes pride in its honest weights and ledgers', { commerce: 1, mercy: 1 }, 'bows'],
  songcraft: ['pride', 'takes pride in its singers', { ritual: 1, welcome: 1 }, 'lore'],
  lore: ['pride', 'takes pride in what its scholars know', { magic: 1, tradition: -1 }, 'songcraft'],
};

// two sayings for each pole of each axis: [axis index, 1 high or 0 low, words]
const S = (axis, hi, ...words) => words.map((w, n) => [`${axis}.${hi}.${n}`, [AXIS_KEYS.indexOf(axis), hi, w]]);
export const SAYINGS = Object.fromEntries([
  ...S('honour', 1, 'A scar in front is a gift.', 'Better a short song than a long shame.', 'Meet them face to face or not at all.'),
  ...S('honour', 0, 'A live coward still ploughs.', 'No grain grows from glory.', 'Win quietly and go home.'),
  ...S('hierarchy', 1, 'Every head needs a hat above it.', 'The roof does not ask the floor.', 'Know whose chair it is.'),
  ...S('hierarchy', 0, 'A crown keeps off no rain.', 'The stew has no high end.', 'Ask the one who carries it.'),
  ...S('tradition', 1, 'The old path has fewer holes.', 'What the grandmothers tied, leave tied.', 'New wells go dry first.'),
  ...S('tradition', 0, 'Yesterday’s bread breaks teeth.', 'Try it once before you curse it.', 'The river does not ask the old bank.'),
  ...S('kin', 1, 'Blood is the only wall that stands.', 'My cousin’s quarrel is my morning’s work.', 'No one eats alone who has a name.'),
  ...S('kin', 0, 'Choose your own fire.', 'A good stranger beats a bad uncle.', 'Each boat bails itself.'),
  ...S('ritual', 1, 'Speak the words before you lift the spoon.', 'An unblessed door lets in the night.', 'The gods count what is left out.'),
  ...S('ritual', 0, 'Pray, then mend the roof yourself.', 'Incense fills no belly.', 'The gods are busy; so are we.'),
  ...S('commerce', 1, 'Everything has a fair weight.', 'A road is a purse laid flat.', 'Count twice, quarrel never.'),
  ...S('commerce', 0, 'Coin remembers no friends.', 'Give it or keep it, never sell it.', 'The market is where neighbours turn strangers.'),
  ...S('welcome', 1, 'The guest brings the news.', 'There is room on the bench.', 'Salt first, questions after.'),
  ...S('welcome', 0, 'A shut gate sleeps well.', 'Who comes at night comes for something.', 'Smile, and count the spoons.'),
  ...S('harmony', 1, 'Take the branch and thank the tree.', 'The land lends and never gives.', 'Walk so the grass can rise again.'),
  ...S('harmony', 0, 'A field is a forest that learned manners.', 'Stone yields to the second blow.', 'The wild keeps what we do not take.'),
  ...S('magic', 1, 'Wonder is a tool like any other.', 'The star-touched see the road first.', 'Ask the unseen politely.'),
  ...S('magic', 0, 'A spell is a debt nobody read.', 'Trust the hand you can see.', 'Where wonders walk, count your children.'),
  ...S('mercy', 1, 'A mended pot still holds.', 'Spare today the one you may need tomorrow.', 'Anger is a poor ploughman.'),
  ...S('mercy', 0, 'A wrong unanswered breeds.', 'The debt of blood draws interest.', 'Forgive after, never before.'),
]);

// Stage 39: what a culture makes of the body. Read from the leanings, so they change as the leanings do.
// Stage 41 (wounds) uses them; until then they are only described.
export function bodyWays(axes) {
  const x = (k) => axes[AXIS_KEYS.indexOf(k)];
  return {
    ruler: x('hierarchy') + x('tradition') + x('ritual') > 1.95 && x('honour') < 0.7 ? 'unblemished' : 'any',
    scars: x('honour') > 0.62 ? 'prized' : x('honour') < 0.4 && x('ritual') > 0.5 ? 'hidden' : 'plain',
    mockery: x('mercy') < 0.35 && x('honour') > 0.5 ? 'blood' : x('mercy') > 0.62 ? 'shamed' : 'shrugged',
  };
}
export const BODY_WAYS = {
  ruler: ['A ruler’s body', { unblemished: 'A ruler must be whole: a maimed one is thought unfit.', any: 'A ruler is judged by deeds, not by the body.' }],
  scars: ['Scars', { prized: 'Scars won face to face are shown with pride.', hidden: 'Scars are covered; they are not polite to show.', plain: 'A scar is a scar, and little is made of it.' }],
  mockery: ['A mocked wound', { blood: 'To mock a wound is to ask for blood.', shamed: 'Whoever mocks a wound is shamed for it.', shrugged: 'Mockery is shrugged off.' }],
};
