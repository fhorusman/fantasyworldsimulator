// Stage 42: the words of life aims. The rules that choose and judge them are in aim.js.
// key: { label, wants: how the card says it, about: the value it speaks to, done, lost }
const A = (label, wants, about, done, lost) => ({ label, wants, about, done, lost });

export const AIMS = {
  // crowns and captains
  enlarge: A('A greater realm', 'to leave the realm larger than it was found', 'power', 'saw the realm grow as dreamed', 'watched the realm shrink instead'),
  peace: A('A long peace', 'to give the people years without war', 'family', 'gave the land its long peace', 'could not keep the swords sheathed'),
  fill: A('Full coffers', 'to leave a rich treasury', 'wealth', 'filled the coffers to the lid', 'saw the coffers emptied'),
  lift: A('A flourishing people', 'to see the people multiply', 'family', 'saw the towns grow crowded and loud', 'saw the towns thin out'),
  line: A('A secured line', 'to see a child of theirs grown and ready', 'family', 'lived to see the line secured', 'outlived every hope of the line'),
  remembered: A('To be remembered', 'to be spoken of after death', 'honour', 'earned a name that will be spoken', 'found no one would remember'),
  avenge: A('Vengeance', 'to repay an old wrong', 'vengeance', 'saw the old wrong repaid', 'never repaid the wrong'),
  glory: A('Victories', 'to win battles worth a song', 'honour', 'won the battles that were dreamed of', 'found only defeat'),
  rise: A('A crown', 'to rise to the throne', 'power', 'rose to the throne', 'never came near the throne'),
  old: A('A quiet old age', 'to live to grow old', 'family', 'lived to sit by the fire grey-haired', 'knew there would be no old age'),
  // the road
  slay: A('The dark throne', 'to see the sovereign fall', 'honour', 'saw the sovereign fall', 'saw the dark throne still standing'),
  love: A('Love', 'to find someone to love', 'family', 'found love on the road', 'walked on alone'),
  sea: A('The sea', 'to see the sea', 'freedom', 'stood at last beside the sea', 'never saw the sea'),
  home: A('Home again', 'to come home alive', 'family', 'came home', 'never came home'),
  deeds: A('Great deeds', 'to do deeds that outlast the road', 'honour', 'did what will outlast the road', 'did too little to be told'),
  learn: A('Other ways', 'to learn how other peoples live', 'knowledge', 'sat at many peoples’ fires and understood them', 'never learned the ways of strangers'),
  // the art
  spell: A('A great spell', 'to bring off a working no one has managed', 'knowledge', 'brought off the great spell', 'could not make the great spell hold'),
  lost: A('A lost art', 'to recover an art the world forgot', 'knowledge', 'recovered the lost art', 'found only fragments'),
  cure: A('A cure', 'to find a cure for the wasting sickness', 'family', 'found the cure', 'found no cure'),
  undying: A('An end to dying', 'to step outside death', 'power', 'found a way to hold death off', 'learned that death is not to be bargained with'),
  rival: A('A rival’s fall', 'to outlive and outshine a rival', 'vengeance', 'outshone the rival at last', 'stayed in the rival’s shadow'),
  heir: A('An heir to the art', 'to raise a pupil into a great mage', 'loyalty', 'saw a pupil become great', 'left no one to carry the art'),
  // the sovereign, by its sin
  acknowledged: A('Acknowledgement', 'to be acknowledged by every crown', 'power', 'had crown after crown kneel', 'was never acknowledged'),
  hoard: A('The hoard', 'to hoard more than any before', 'wealth', 'sat on a hoard beyond counting', 'saw the hoard scattered'),
  covet: A('What others have', 'to take what the greatest realm has', 'power', 'took what it coveted', 'died still coveting'),
  consorts: A('Consorts', 'to fill its court with consorts', 'family', 'filled its court', 'was left without them'),
  rest: A('Rest', 'to be left to its rest', 'freedom', 'had its long rest', 'was given no rest'),
  victim: A('A victim', 'to break whoever dares stand against it', 'vengeance', 'broke those who stood against it', 'was defied to the end'),
  more: A('More', 'to devour more, and then more', 'wealth', 'devoured until the lands lay bare', 'was never filled'),
};

// the sin is the ruling need bent out of shape
export const SIN_AIM = { pride: 'acknowledged', greed: 'hoard', envy: 'covet', lust: 'consorts', sloth: 'rest', wrath: 'victim', gluttony: 'more' };
export const SIN_FEARS = {
  pride: 'being laughed at', greed: 'being left with nothing', envy: 'that another will shine brighter', lust: 'being alone', sloth: 'being forced to stir', wrath: 'that no one will fight it', gluttony: 'hunger',
};
export const WORKS = ['spell', 'lost', 'cure', 'undying', 'rival', 'heir'];
