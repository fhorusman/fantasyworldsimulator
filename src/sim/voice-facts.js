// Stage 36: lines built from the facts of a record. Data only (see voice.js).
// A hand-written line is heard once in a world; after that the voice speaks from the event itself.
// Tokens: {what} / {What}: the event with where it happened ("the flood at Ashford"); {place}, {realm}, {foe}, {person},
// {dead} (a size in words), {year}.

// spoken, by feeling
export const FACT_SAYS = {
  grief: ['I will carry {what} with me to my grave.', 'No one told us {what} would take so much.', 'I still hear {what} when the house is quiet.', 'We will count our years from {what} now.', 'Do not speak to me of {what} tonight.', 'My hands shake when I think of {what}.', 'I thought I had no tears left, and then came {what}.', '{What} left a chair empty at my table.', 'Ask me about anything but {what}.', 'I go the long way round so as not to be reminded of {what}.', '{What} is the first thing I remember when I wake.', 'There was a before, and then there was {what}.', 'I have tried to pray about {what} and the words will not come.', 'Somebody should say the names that {what} took.'],
  rage: ['Someone will answer for {what}.', 'I will not forget {what}, and I will not forgive it.', '{What} was no accident, whatever the scribes say.', 'Curse {what}, and curse whoever let it happen!', 'Do not tell me to be calm about {what}.', 'I will remember {what} on the day I can repay it.', 'They had warning enough before {what}!', 'I want a name for {what}, and I want it soon.', 'Let anyone who excuses {what} say it to my face.', '{What} has used up the last of my patience.', 'Write down {what}, and write who stood by.', 'If {what} was meant to break us, it has done the opposite.'],
  fear: ['I dream of {what}, and I wake before it ends.', 'If {what} comes again, I will not wait to see it.', 'Everyone whispers of {what}. Nobody says it aloud.', '{What} has taught me how thin everything is.', 'I bar the door now, because of {what}.', 'They told us such a thing as {what} could not happen.', 'I watch the road differently since {what}.', 'The children ask about {what} and I have no safe answer.', 'I keep a bundle packed since {what}.', 'What follows {what}? That is what keeps me up.', 'The dogs have not settled since {what}.', 'I was not brave during {what}, and I would not be again.'],
  awe: ['I never thought I would live to see {what}.', '{What} was larger than any tale I was told.', 'Tell your children you were alive for {what}.', '{What} made me feel very small.', 'I have no words for {what}. I doubt anyone has.', 'I will tell of {what} until nobody believes me.', 'For a moment during {what}, everyone held their breath.', 'There are ordinary days, and then there is {what}.', 'The old ones say they knew nothing like {what}.', 'I stood and stared at {what} and forgot my own name.', '{What} will outlast every one of us in the telling.'],
  pride: ['Let them sing of {what} in every hall!', '{What} was ours, and no one can take it.', 'We did not flinch at {what}. Remember that.', 'Tell the others how we met {what}.', 'I would stand through {what} again with the same people.', 'Our grandchildren will hear of {what} until they are sick of it.', '{What} showed what we are made of.', 'Nobody will say we were small at the time of {what}.', 'I was there for {what}, and I will say so all my life.', 'Mark {what} well; it does us credit.', 'Put {what} on a banner.'],
  joy: ['{What}! Who would have thought it?', 'Bring out the good wine for {what}!', 'I will remember {what} until I am old and tiresome about it.', 'My heart has been lighter since {what}.', '{What} has set the whole street smiling.', 'There will be dancing tonight because of {what}.', 'The children talk of nothing but {what}.', 'I have not had news like {what} in years.', 'Ring something! It is {what}!', 'Even my neighbour is cheerful about {what}.'],
  wry: ['Ah, {what}. The chroniclers will make it twice the size.', 'I am told {what} is for our own good. I have heard that before.', '{What}: a fine idea or a costly mistake. Ask me in ten years.', 'Everybody has an opinion on {what}, and everybody is wrong.', 'They call {what} a turning point. I call it a week.', 'The gods have a sense of humour, and {what} is the proof.', 'I would complain about {what}, but nobody has asked me.', 'If {what} was meant to be subtle, it failed.', 'My cousin claims to have foreseen {what}. My cousin claims many things.', 'Somebody will make money from {what}. It will not be me.', '{What}, and still the bread must be baked.'],
  resolve: ['We will outlast {what}, as we outlasted all the rest.', 'Let {what} make us harder, not smaller.', 'Whatever {what} brings, we will meet it standing.', '{What} will not be the end of us.', 'Remember {what}, and learn from it.', '{What} is behind us. The work is in front.', 'I did not choose {what}. I choose what comes after.', 'If {what} wanted us on our knees, it should have tried harder.', 'After {what}, I owe it to the others to carry on.', 'Count what {what} left us and begin with that.', 'No one here will run from the memory of {what}.'],
  hope: ['Perhaps {what} is the beginning of something better.', 'I let myself hope after {what}, and it did not hurt.', 'If {what} can happen, so can better things.', 'Let {what} be the start of kinder years.', 'There is something in {what} that says we may yet be well.', 'Even after {what}, the world has good days left in it.', 'I will plant this spring, {what} or no {what}.', 'Maybe {what} will teach somebody something.', 'I want my children to know good came after {what}.'],
  shame: ['I am not proud of what I did during {what}.', 'I would give much to undo {what}.', 'We should have done more about {what}, and we know it.', '{What} will be on my conscience while I live.', 'None of us come out of {what} looking well.', 'If anyone asks about {what}, I will say I was elsewhere.', 'I knew better before {what}, and kept quiet.', 'There is a door I did not open during {what}.', 'I cannot meet an eye when they speak of {what}.'],
  cold: ['{What} changes the sums. Adjust accordingly.', 'Note {what}, weigh it, and move on.', 'We will use {what}, whatever else it was.', '{What} is a fact. Facts are for working with.', 'The realm will survive {what}. It will not enjoy it.', 'Understand {what} first and judge it after.', '{What} is an opening for someone. It may as well be us.', 'Put {what} in the ledger under costs.', 'Feeling anything about {what} can wait until the accounts are done.', 'I want the figures for {what}, not the stories.', 'Others will mourn or cheer {what}. We will plan.'],
  plain: ['So {what} came, and so it went.', 'People will talk of {what} for a season.', '{What} is done, and there is still the washing.', '{What} will be in the records. The rest is up to us.', 'Who could have known {what} would matter so much?', 'Looking back, {what} was always coming.', 'Well, there has been {what}. Now what?', 'I heard of {what} at the well, like everything else.', 'My neighbour tells {what} one way and I another.', 'There is not much to add about {what} that has not been said.', 'We will see what {what} means by next harvest.'],
};
// a second sentence naming one more fact; the token says what the record must have
export const FACT_TAILS = {
  grim: {
    dead: ['{dead} are gone, and I cannot make the number smaller.', 'When they say {dead}, I think of faces.', '{dead}: that is what they are saying in the market.'],
    place: ['{place} will not look the same to me again.', 'Ask anyone at {place}.'],
    foe: ['I would like to know what they say of it in {foe}.'],
    realm: ['All of {realm} knows it.', 'It is a hard season to be of {realm}.'],
  },
  bright: {
    place: ['They will be drinking to it at {place}.', 'You should have seen {place}.'],
    foe: ['Let them hear of it in {foe}.'],
    realm: ['It is a good season to be of {realm}.', 'All of {realm} will want a share of it.'],
    dead: [],
  },
};
// openings narrated from the facts, by what kind of record it is
export const FACT_LEADS = {
  peace: ['{realm} and {foe} stopped fighting, and year {year} could be counted without the war.', 'In year {year} the quarrel of {realm} and {foe} was laid down.', 'The drums of {realm} fell silent toward {foe}.', '{foe} and {realm} had spent what they meant to spend on each other.', 'The roads between {realm} and {foe} filled with people walking home.', 'What {realm} and {foe} could not settle by arms they now settled by words.', 'The war between {realm} and {foe} reached its last page.', 'There was ink on the hands of {realm} and {foe} where there had been blood.', '{realm} turned from {foe} to count its own.'],
  fall: ['{realm} ended in year {year}.', 'There would be no more taxes, laws or banners of {realm}.', 'The name of {realm} passed from the living to the learned.', 'Year {year} was the last that {realm} would count for itself.', 'The seal of {realm} was left with no hand to press it.', 'People who had been of {realm} woke as something else.', '{realm} did not see another spring as a realm.', 'The maps drawn after year {year} have no {realm} on them.'],
  rise: ['A new name, {realm}, entered the rolls in year {year}.', 'Year {year} gave the world {realm}.', '{realm} raised a banner that nobody yet knew.', 'Where there had been subjects and strangers there was now {realm}.', 'The first law of {realm} was that it existed.', '{realm} began with more hope than walls.'],
  war: ['{realm} and {foe} came to blows in year {year}.', 'Between {realm} and {foe} the talking was over.'],
  battle: ['{place} was where {realm} and {foe} settled the day.', 'Few had heard of {place} before {realm} and {foe} fought there.', 'The ground at {place} took the weight of two hosts.', 'At {place} the war stopped being a matter of letters.', 'Morning at {place} found {realm} facing {foe}.', 'The fields of {place} would give up arrowheads for years.', 'What {foe} and {realm} wanted from each other was fought over at {place}.'],
  disaster: ['{place} had known hard years, and now it had year {year}.', 'The people of {place} would date things from {bare}.', 'No warning that reached {place} in time said enough.', '{Bare} found {place} unready.', 'Year {year} at {place} is remembered for one thing.', 'At {place} the ordinary day ended without asking.', '{Bare} asked more of {place} than it had.'],
  raid: ['{place} woke to strangers.', 'The watch at {place} had one bad night.', 'What {place} had put by was gone before the cocks crowed.', 'The road to {place} showed which way they came.', 'It was the year {year} raid that {place} would not forget.'],
  hero: ['Word of {person} reached the markets again.', 'The road of {person} took another turn in year {year}.', 'They would sing of {person} for this, or curse.', 'Year {year} added a page to the tale of {person}.', '{person} did not choose an easy road, and this stretch of it proved so.', 'At {place} they would remember the day {person} was spoken of.', 'The story of {person} had not finished surprising people.'],
  any: ['{What} was the talk of year {year}.', 'Year {year} brought {what}.', 'Those who saw {what} gave differing accounts.', 'News of {what} travelled by cart and by rumour.', '{What} reached the court before the week was out.', 'In the annals, year {year} has a line for {what}.', '{What} was felt well beyond the people it touched first.', 'Nobody planned the day around {what}.', 'It began quietly, as {what} often does.', 'There was no mistaking {what} for an ordinary matter.', 'Afterwards everyone said they had seen {what} coming.', 'The first anyone heard of {what} was a shout.', '{What} gave the neighbours something to argue over.', 'Of all that year {year} held, {what} was among the things kept.'],
};
export const FACT_LEAD_SIZE = [
  [' Few beyond {where} took note.', ' Not many outside {where} marked it.', ' Word of it hardly left {where}.'],
  [' {where} talked of little else for a month.', ' It mattered in {where}.', ' People in {where} felt the difference.'],
  [' It left {where} changed.', ' In {where} the weight of it was plain.', ' {where} would feel it for years.'],
  [' Nothing in living memory at {where} compared.', ' The whole of {where} stood still for it.', ' {where} would never tell its own story without it.'],
];

// a war ruler's further words, naming the enemy, by temper
export const FACT_WAR = {
  fury: ['{foe} has had its last warning!', 'Let {foe} count our banners and despair!', 'I will see the gates of {foe} from the saddle!', '{foe} laughed once. It will not laugh again!', 'Tell {foe} we are coming, and do not soften it!', 'Every smithy in {realm} works until {foe} yields!', 'Better {realm} in arms than {realm} mocked by {foe}!', 'No envoy of {foe} will be heard in this hall!'],
  cold: ['{foe} has made its choice; we have priced ours.', 'The matter of {foe} will be closed by force.', '{realm} can afford this war. I doubt {foe} can.', 'Begin with what {foe} cannot defend.', 'We know the roads into {foe}. Use them.', 'I expect {foe} to learn arithmetic from us.', 'Nothing personal is owed to {foe}, only what follows.', 'The grain of {realm} will last longer than the patience of {foe}.'],
  soft: ['I wish {foe} had left me any other road.', 'There are mothers in {foe} too. I know it.', 'Forgive us, those of {foe} who wanted none of this.', 'I take {realm} to war with {foe} and I take no joy in it.', 'Send one more letter to {foe} after the horns have sounded.', 'If {foe} asks for terms, wake me at any hour.', 'May {realm} and {foe} both live to regret this together.', 'I will answer to {realm} for every name this war with {foe} costs.'],
};

// the chronicler of a realm, by leaning and by how the realm stands in the record
export const CHRONICLE = {
  loyal: {
    attack: ['Let it be read that {realm} marched on {foe} with a clear conscience.', 'Year {year}: the banners of {realm} went out toward {foe}, rightly.', '{realm} took up arms against {foe} for good cause, and let no later hand say otherwise.', 'In year {year} the crown of {realm} did what {foe} had made needful.'],
    defend: ['{realm} stands to its walls against {foe}, and stands together.', 'Year {year}: {foe} came, and {realm} answered.', '{foe} fell upon us in year {year}; {realm} did not seek it.', 'Let it stand that {foe} began it and {realm} will end it.'],
    won: ['The crown of {realm} has put {foe} in its place.', 'Year {year} will be taught as the year {realm} mastered {foe}.', '{realm} prevailed over {foe}, as those who kept faith expected.', 'Write that {foe} learned the measure of {realm} in year {year}.'],
    lost: ['{foe} had the field in year {year}; {realm} keeps its name.', 'I write that {realm} yielded to {foe} and was not broken.', '{realm} gave ground to {foe} with its honour whole.', 'The crown chose to spare {realm} further loss at the hands of {foe}.'],
    even: ['{realm} held {foe} to an equal bargain in year {year}.', 'Neither crown bowed, and ours least: so with {foe} in year {year}.', '{realm} and {foe} parted with nothing owed that {realm} cannot bear.'],
    blow: ['{realm} met {what} in good order.', '{realm} bore {what} as a loyal people bears things.', 'The court of {realm} attended to {what} without delay.'],
  },
  bitter: {
    attack: ['They tell {realm} that {foe} must be taught. Who teaches us the price?', 'Year {year}: our sons are lent to a quarrel with {foe}.', '{realm} goes to war with {foe}, and the poor will pay for it.', 'Another year, another levy: {foe} this time.'],
    defend: ['We pay again for old carelessness, this time to {foe}.', '{foe} is at the door in year {year}, and the door is thin.', '{foe} came for us, and our own walls were not mended. I had said so.', 'Remember that {foe} chose this. Remember who failed to see it.'],
    won: ['{foe} is beaten and the lords of {realm} are fatter.', 'Year {year}: we are told to rejoice over {foe}.', 'We beat {foe}. Ask the widows of {realm} what we won.', 'A victory over {foe}, they call it. I have the list of our dead.'],
    lost: ['I told them {foe} was stronger. Year {year} told them again.', '{realm} bleeds, {foe} counts, and nobody here will answer for it.', '{foe} has taken what it wanted. {realm} will remember the year {year}.', 'We were beaten by {foe}, and by those who led us to it.'],
    even: ['All that between {realm} and {foe}, for this.', 'Year {year}: peace with {foe}, bought with nothing gained.', '{realm} and {foe} are where they began, less the dead.'],
    blow: ['{realm} was left to manage {what} alone.', '{What} came, and help did not.', 'I set down {what} so that nobody can say it was small.'],
  },
  pious: {
    attack: ['Let the arms of {realm} be clean in what they do to {foe}.', 'Year {year}: we go against {foe}, and may we be forgiven.', 'May heaven judge between {realm} and {foe}.', '{realm} marches on {foe}; I have asked pardon in advance.'],
    defend: ['{realm} prays and shuts its gates against {foe}.', 'What have we done, that {foe} is sent to us in year {year}?', 'The gods try {realm} with the arms of {foe}.', 'We kneel before we answer {foe}.'],
    won: ['{foe} is overcome. Let {realm} not grow proud.', 'Year {year}: mercy was shown to {realm} in the matter of {foe}.', 'It was not our strength alone that overcame {foe}.', 'Give thanks, and mercy to {foe}.'],
    lost: ['We bow to what was permitted to {foe}.', '{realm} lost to {foe}; the altars are full again.', '{foe} was the rod; the fault it struck was ours.', 'In year {year} {realm} was humbled before {foe}. Let us amend.'],
    even: ['Thanks be that {realm} and {foe} sheathed their swords.', 'Year {year}: peace with {foe}, an answer to many prayers.', 'Heaven wearied of {realm} and {foe} alike and stayed their hands.'],
    blow: ['{realm} asks what {what} was meant to teach.', '{What} is a sign for those who will read it.', 'The temples of {realm} stayed open through {what}.'],
  },
  sly: {
    attack: ['{foe} left {realm} no choice, according to those who chose.', 'Year {year}: war on {foe}, long regretted in advance.', 'The reasons given for war on {foe} are excellent. There may be others.', '{realm} has discovered that {foe} was always an enemy.'],
    defend: ['It seems {foe} has been reading our treasury accounts.', 'Year {year}: {foe} arrives, to the astonishment of all who were warned.', '{foe} attacks us wholly without provocation, I am instructed to write.', 'The court professes surprise at {foe}.'],
    won: ['The lords of {realm} bravely received the surrender of {foe}.', 'Year {year}: {foe} yields. The bards have been paid.', '{realm} defeated {foe}. Several lords now recall advising it.', 'The victory over {foe} has found more fathers than it had soldiers.'],
    lost: ['{realm} has withdrawn from {foe} in a forward direction, I am told.', 'Year {year}: {foe} was allowed to win.', '{realm} has made a generous gift to {foe} of the field.', 'It is not to be called a defeat by {foe}. I have not called it one. Twice.'],
    even: ['The peace with {foe} is a triumph; I was asked not to say whose.', 'Year {year}: {realm} and {foe} agree to remember it differently.', 'Both {realm} and {foe} announce that the other asked first.'],
    blow: ['The court regrets {what} and has appointed someone to continue regretting it.', 'The official account of {what} is brief. Mine is longer and kept elsewhere.', 'After {what}, the court of {realm} discovered who had been responsible: someone else.'],
  },
};

// rulers, heroes and the sovereign do not talk like the people in the street: their own words, by the heat of the feeling
export const FACT_OWN = {
  ruler: {
    bright: ['Let {what} be proclaimed in every town.', 'I will have {what} entered in the rolls with my seal beside it.', '{What} does the crown credit, and I mean to enjoy it for one evening.', 'Let the people of {realm} hear of {what} from my own heralds.', 'I have had few days as good as the one that brought {what}.', 'Remember {what} when next you say the court does nothing.', 'Open a cask. We may speak of {what} without lowering our voices.'],
    hot: ['I will not have {what} spoken of as though nothing can be done!', 'Someone in this hall will answer to me for {what}.', 'Let it be understood that {what} changes how I rule.', 'Bring me everyone who knew of {what} before I did.', '{What} will be met, and I will meet it myself.', 'I swear before the court that {what} is not the last word.', 'No more excuses touching {what}. Act.'],
    heavy: ['I will answer for {what}, whether or not it was mine to prevent.', 'Tell me the worst of {what}. I will hear all of it.', 'The crown is heavier since {what}.', 'I have read the report of {what} three times and it does not improve.', 'What does one say to {realm} about {what}?', 'I would give a season of my reign to undo {what}.', 'Leave me. I must think about {what} alone.'],
    cool: ['Find out what {what} will cost, and who pays.', 'We will settle the matter of {what} in council.', '{What} is noted. Continue.', 'I want three accounts of {what} before I believe any.', 'See that {what} is turned to the use of {realm}.', 'Let nobody speak for the crown on {what} but me.', 'There is advantage somewhere in {what}. Find it.'],
  },
  hero: {
    bright: ['If {what} gives people heart, it was worth the road.', 'I will take {what} and be grateful, and move on at dawn.', 'Remember {what} when the nights are worse.', 'For once, {what} is something I can tell without lowering my eyes.', 'Drink to {what}. I will keep watch.'],
    hot: ['I did not come this far to let {what} stand.', 'Whoever set {what} in motion will see me.', '{What} only makes the road shorter.', 'Put {what} on the account. I will collect it.', 'I am not finished, whatever {what} says.'],
    heavy: ['I keep thinking there was a way through {what} that I missed.', 'The god’s mark did not warn me of {what}.', 'I will carry {what} the rest of the road.', 'Do not make a song of {what}. Not yet.', 'There are faces in {what} that I will not shake.'],
    cool: ['{What} is behind me. The road is not.', 'I learned something from {what}, and I will use it.', 'Tell {what} however you like. I have somewhere to be.', 'After {what}, I check my pack twice.', 'We go on from {what}. There is nowhere else to go.'],
  },
  sovereign: {
    bright: ['{What} pleases me. See that there is more of it.', 'Let them call {what} a deliverance. I call it a loan.', 'Savour {what}, little ones. I allow it.', 'I am generous with {what}. Remember who allowed it.'],
    hot: ['Let {what} be a lesson that is not soon repeated!', 'Every door that shut against me will think of {what}.', '{What} is only the edge of what I intend.', 'They will learn my name through {what}.', 'Kneel, or be the next {what}.'],
    heavy: ['{What} is a small debt. I keep all of them.', 'You grieve over {what}? I have not begun.', 'I felt {what}. Someone will pay for making me feel it.', 'Let them whisper about {what}. Whispers are mine too.'],
    cool: ['{What} proceeds as I allowed for.', 'Count {what} and bring me the remainder.', 'I have watched longer than {what}, and I will watch after it.', 'Mortals make so much of {what}.', 'Put {what} beside the others.', 'In a hundred years only I will remember {what} correctly.'],
  },
};
export const HEAT = { joy: 'bright', pride: 'bright', hope: 'bright', rage: 'hot', resolve: 'hot', grief: 'heavy', fear: 'heavy', awe: 'heavy', shame: 'heavy', cold: 'cool', wry: 'cool', plain: 'cool' };
