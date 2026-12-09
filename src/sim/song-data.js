// Stage 43: what songs are made of. A song keeps a refrain and at most two verse lines, each built only from facts the
// record already holds, so no line can say what did not happen. Words only: the choice of line comes from the song's own
// stream (song.js), and a song is sung again by filling the same lines with changed facts (numbers grow, villains darken).

export const FORMS = {
  ballad: { label: 'Ballad', tone: 'praise', says: 'a tale told to a tune, of a life or a deed' },
  lament: { label: 'Lament', tone: 'grief', says: 'a slow song for the dead and the lost' },
  hymn: { label: 'Hymn', tone: 'faith', says: 'a song of praise kept by the faithful' },
  march: { label: 'Marching song', tone: 'cheer', says: 'a song for the road, to keep step and spirits' },
  satire: { label: 'Satire', tone: 'scorn', says: 'a mocking song, sung where the target cannot hear' },
  lullaby: { label: 'Lullaby of dread', tone: 'fear', says: 'a song to quiet children, and to warn them' },
};
export const TONES = { praise: 'praises', grief: 'mourns', faith: 'gives thanks for', cheer: 'cheers', scorn: 'mocks', fear: 'warns of' };

// what a kind of song is for, the form it takes, and the leaning of a culture it feeds (see song.js, `shape`)
export const KINDS = {
  life: { label: 'A life', form: 'ballad', axis: null },
  deed: { label: 'A deed', form: 'ballad', axis: 'honour' },
  battle: { label: 'A battle', form: 'march', axis: 'honour' },
  disaster: { label: 'A disaster', form: 'lament', axis: 'ritual' },
  saint: { label: 'A saint', form: 'hymn', axis: 'ritual' },
  work: { label: 'A great work', form: 'ballad', axis: 'tradition' },
  scar: { label: 'A scar', form: 'ballad', axis: 'honour' },
  satire: { label: 'A mockery', form: 'satire', axis: null },
  dread: { label: 'The dark throne', form: 'lullaby', axis: null },
  founder: { label: 'A founder', form: 'hymn', axis: 'tradition' },
  reign: { label: 'A reign', form: 'ballad', axis: 'tradition' },
};

// a short closing line in the manner of a people, chosen by the axis they lean on most
export const CODA = {
  honour: 'Spear and name, spear and name.', hierarchy: 'Bow to the one who stood.', tradition: 'As it was sung, so it is sung.', kin: 'Blood to blood, and home to home.',
  ritual: 'The gods heard it, and let it stand.', commerce: 'Count the cost aloud.', welcome: 'Open the door to the singer.', harmony: 'The land remembers.',
  magic: 'Hush: the air is listening.', mercy: 'Forgive, and be forgiven.',
};

// refrains, by kind (and by how a life ended); {tokens} are filled from the facts, and a line is used only when all are known
export const REFRAINS = {
  lifeWin: ['Sing {short}, sing {short}, the dark went out before you.', 'And the hills said {short}, and the rivers said {short}.', 'Raise a cup to {short}, who did not turn back.', 'Rise, {short}, rise: the road is ours again.', 'Who stood where {short} stood? Nobody. Sing it.'],
  lifeFall: ['Lay down the cup for {short}; the road has the rest.', 'Who will carry {short}’s name when the wind is done with it?', 'Oh, {short} went, and {short} did not come home.', 'Sing it slowly, for {short}; sing it so it lasts.', 'Weep for {short}, and then walk on.'],
  lifeQuiet: ['Sit down, {short}, sit down; the road will wait.', 'Sing {short}, who carried it as far as it would go.', 'Sing low for {short}; the sword is on the wall.', 'The road was long, said {short}, and the song is longer.'],
  deed: ['Ask {short} what was done at {place}.', 'Oh, {place}, {place}, and {short} on the hill.', 'Sing {short}, who did not wait to be asked.', 'Not for pay, said {short}, and not for praise.'],
  battle: ['March, march, for {realm}, and the drums will keep us.', 'We held {place}, we held {place}, and we will hold it yet.', 'Step, and step, and step again; {place} is behind us.', 'Sing it loud for {realm}; let {foe} hear.', 'Boots on the stones of {place}, and no one sings alone.'],
  disaster: ['Oh, {place}, {place}, where did the morning go?', 'Count them slowly, those who were at {place}.', 'Hush, for {place} is listening.', 'We said {place}, we said it, and we say it still.', 'Light a lamp for {place}, and light another.'],
  saint: ['{short}, {short}, hold us when we fail.', 'Blessed be {short}, who would not let go.', 'Hear us, {short}, from the quiet place.', 'We remember {short}, and we are remembered.'],
  work: ['Hush, for {short} has opened the door that was shut.', 'Sing {short}, and the work they left us.', 'Who knows what {short} knew? We only know it worked.', 'Light and ash, said {short}, light and ash.'],
  scar: ['Show me the mark of {short}, and I will show you a story.', 'Oh, {short}, {short}, the scar will not close.', 'Sing the scar of {short}, and sing it kindly.', 'A hard hand paid for it, and {short} paid in full.'],
  satire: ['Have you heard of {short}? Everyone has, alas.', 'Oh, {short}, {short}, come out and take a bow.', 'Hide your wine, hide your sheep: {short} is abroad.', 'Said {short}, said {short}, and no one believed it twice.'],
  dread: ['Hush, little one, for {sov} is awake.', 'Close the door, and bar it, and say nothing of {sov}.', 'Sleep, and do not dream of {sov}.', 'Keep the lamp lit; {sov} does not like the light.'],
  reign: ['Sing {short}, who kept {realm} through the long years.', 'Long may {realm} remember {short}.', 'Under {short}, under {short}, {realm} slept easy.', 'Count the years of {short}, and be glad of them.'],
  founder: ['Sing {short}, who gave us {realm}, and a name to stand on.', 'Under {short}’s hand, {realm} began.', 'Bless the first of {realm}; bless {short} by name.', 'Before {realm} there was {short}, and a wish.'],
};

// verse lines: [opening, closing]; a closing line may depend on how a life ended
export const VERSES = {
  life: {
    a: ['In {home} {short} was born, under the eye of {god}.', 'From {home} they set out, and {god} watched them go.', 'The sign of {god} fell on {short} of {home}, and no one asked for it.', '{name} left {home} with a pack, a promise and not much else.', '{short} walked from {home} with {mates} behind, and {god} above.'],
    win: ['They stood over {sov} at the last, and the dominions woke.', '{sov} fell, and {short} walked home through a land that sang.', 'It was {short} who ended {sov}, and the road ended there too.', '{short} brought {sov} down in the year {year}, and the dark has not forgotten.'],
    fall: ['{short} went down in year {year}, and the road did not give them back.', 'Year {year} took {short}, and the hills kept the rest.', 'No stone marks it, but {place} knows where {short} fell.', '{short} came to {place} in the end, and did not leave it.'],
    quiet: ['The road ended for {short} in year {year}, and nobody called it a failure.', '{short} laid the sword down, and {place} was the last road they walked.', 'In year {year} {short} stopped, and the song says that was enough.', '{short} left the road at {place} and kept the memory.'],
    mark: ['{short} {mark}{at}, and went on.', 'The road cost {short} dear: {short} {mark}{at}.'],
  },
  deed: {
    a: ['At {place}, in year {year}, {short} stood and did not step back.', 'It was at {place} that {short} first made the people look up.', '{short} was seen at {place} in year {year}, and the songs began.'],
    b: ['{god} watched, and the rest is in the telling.', 'Those who were there told it twice, and a third time better.', 'Ask at {place}; they will tell you it was longer than you think.'],
  },
  battle: {
    a: ['{host} marched from {realm}, and {place} was the road.', 'At {place} the line of {realm} held, and {foe} broke on it.', 'Under {general} the banners of {realm} went up at {place}.', 'The field at {place} was loud, and {realm} had the last of it.'],
    b: ['{foe} went home with fewer than they came with.', 'Year {year} is the year of {place}, and {realm} has not let it go.', 'Sing it again, for {place}, and be glad it was not you.', 'They say {general} was at the front, and they say it without being asked.'],
  },
  disaster: {
    a: ['In year {year} {place} lost {what}, and the lamps burned late.', 'It came to {place} in year {year}, and {what} did not ask leave.', 'No one at {place} forgets {what} of year {year}.', 'There was a morning at {place}, and then there was {what}.'],
    b: ['The ones who stayed rebuilt, and the ones who left still sing it.', 'They say the stones of {place} remember the year, and the rest remember the stones.', 'Light a lamp for {place}, and for the year {year}.'],
  },
  saint: {
    a: ['{name} held on at {place}, when others let go.', '{name} was known at {place} for what they would not give up.', 'At {place} the faithful say {name} was never alone.'],
    b: ['{name} is named in prayer, and the prayers last longer than the stones.', 'Ask the faithful of {place}, and they will tell you more than I can sing.', 'What {name} did is written, and what {name} meant is sung.'],
  },
  work: {
    a: ['{name} would not stop, and in the end {name} {did}.', 'It was {name} who {did}, and the world went a little quieter.', 'Few believed in it, but in year {year} {name} {did}.'],
    b: ['Whether it was worth the price, no one can sing.', 'The scholars argue about it still, and the singers do not argue.', 'Now it is done, and it is {name}’s, and it is ours.'],
  },
  scar: {
    a: ['{short} {mark}{at}, and wore it openly.', 'It was {short} who {mark}{at}, and did not look away.', 'No one could miss it: {short} {mark}{at}.'],
    b: ['They say the mark is a story that never needs an interpreter.', 'A scar like that is a sort of song, said the old ones.', 'Some saw a wound there, and some saw a banner.'],
  },
  satire: {
    a: ['{short} {mark}{at}, and was not quite so proud after.', 'Did you hear how {short} {mark}{at}? I heard it twice.', '{short} {mark}{at}, and said it was nothing.'],
    b: ['A brave man laughs, they say; {short} did not laugh.', 'We will not say it to {short}’s face, but we will sing it.', 'Sing it loud, and sing it where {short} cannot hear.'],
  },
  dread: {
    a: ['{sov} came to {place}, and the lamps went out one by one.', 'They say {sov} does not sleep, and does not forgive.', 'Where {sov} walks, the birds go quiet.'],
    b: ['Keep the door barred, and do not say the name aloud.', 'The children know it before they can speak, and so they stay near.', 'Sing it softly, so it is not overheard.'],
  },
  reign: {
    a: ['{short} held {realm} for {years} years, and held it well enough.', 'For {years} years the seat at {place} was {short}’s, and nobody else’s.', '{short} ruled {realm} from {place}, in good years and bad.'],
    b: ['When {short} was gone, {realm} counted the cost of the quiet.', 'Year {year} ended the reign of {short}, and no one has forgotten the number.', 'Ask {place} how long {short} sat there, and watch the old ones count.'],
  },
  founder: {
    a: ['{name} drew the first line of {realm} at {place}.', 'At {place} {name} stood up, and {realm} began.', '{name} was the first to say {realm} aloud.'],
    b: ['What {name} began, we keep; what {name} feared, we forget.', 'The house of {name} is the house of {realm}, so the song says.', 'Sing {name}, and the walls remember.'],
  },
};

// how a retelling bends the lines: the numbers grow, the enemy darkens, two heroes become one
export const DARKEN = ['the dread ', 'the black-hearted ', 'the accursed '];
export const MERGE = [' Some say {other} rode with them.', ' And some say {other} was at their shoulder.', ' It is said {other} fought beside them, though none can show it.'];

export const fillIn = (tpl, f) => tpl.replace(/\{(\w+)\}/g, (_, k) => (f[k] ?? ''));
export const needs = (tpl) => [...tpl.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
export const usable = (tpl, f) => needs(tpl).every((k) => f[k] !== undefined && f[k] !== null);
