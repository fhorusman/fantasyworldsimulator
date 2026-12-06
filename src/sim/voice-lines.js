// Words for the chronicle's voice (see voice.js). Data only.
//
// A family holds, for one kind of record:
//   lead:   four lists of narration, by size of the event (0 small, 1 notable, 2 grave, 3 epic)
//   actor / victim / witness: spoken lines in two sizes: lo (sizes 0-1) and hi (sizes 2-3)
// A line is 'role/tone|text'. role: who speaks (see ROLES). tone: how it is said (see TONES), default plain.
// A ruler's line may name the temper it fits: 'ruler.fury|', 'ruler.cold|', 'ruler.soft|'. Without one it fits all.
// Tokens: {actor} {victim} {place} {toll} (a size in words, such as "hundreds"). A line with a token the record
// cannot fill is skipped. Sub-families ('disaster:flood') add their lines to the family's.

// who may speak: phrases, and whose side they are named with: 'realm' (the speaker's realm), 'place' (the town, if
// known), 'none'
export const ROLES = {
  peasant: { side: 'place', says: ['a farmer', 'an old weaver', 'a miller’s widow', 'a shepherd', 'a young mother', 'a ploughman', 'a potter', 'a fisherman', 'a cobbler', 'a baker'] },
  elder: { side: 'place', says: ['an old village elder', 'a grey-haired grandmother', 'the oldest man in the village', 'a retired sergeant'] },
  child: { side: 'place', says: ['a small girl', 'a boy of ten', 'a barefoot child', 'an orphaned boy'] },
  survivor: { side: 'place', says: ['a survivor', 'one who lived through it', 'a woman pulled from the rubble', 'a man who walked out of it'] },
  merchant: { side: 'place', says: ['a grain merchant', 'a caravan master', 'a moneylender', 'a stall-keeper', 'a salt trader'] },
  woodcutter: { side: 'none', says: ['a woodcutter', 'a charcoal-burner', 'a forester', 'a hunter'] },
  shepherd: { side: 'place', says: ['a shepherd', 'a goat-herd', 'a drover', 'a watchman on the wall'] },
  soldier: { side: 'realm', says: ['a foot soldier', 'a sergeant', 'an archer', 'a young recruit', 'a veteran spearman', 'a standard-bearer'] },
  general: { side: 'realm', says: ['the marshal', 'a captain', 'the commander in the field', 'a knight-commander'] },
  noble: { side: 'realm', says: ['a baron', 'a lady of the court', 'the chamberlain', 'a young lord', 'the steward'] },
  priest: { side: 'realm', says: ['a priest', 'a temple keeper', 'an old nun', 'a wandering monk', 'a high priestess'] },
  scribe: { side: 'realm', says: ['a court scribe', 'a chronicler', 'a clerk of the treasury', 'a herald'] },
  mage: { side: 'realm', says: ['a court mage', 'a hedge-witch', 'an old enchanter', 'a lamp-lit scholar'] },
  traveller: { side: 'none', says: ['a passing traveller', 'a pedlar on the road', 'a sailor in port', 'a pilgrim'] },
  bard: { side: 'none', says: ['a wandering bard', 'a tavern singer', 'a street poet'] },
  raider: { side: 'none', says: ['a raider', 'a hooded rider', 'a bandit lieutenant', 'a pirate'] },
  rebel: { side: 'none', says: ['a rebel on the barricade', 'a weaver turned fighter', 'a deserter in rebel colours', 'a hungry townsman'] },
  slave: { side: 'none', says: ['a man in chains', 'a woman on the block', 'one of the bound', 'an old field hand'] },
  ruler: { side: 'none', says: [] },
  hero: { side: 'none', says: [] },
  sovereign: { side: 'none', says: [] },
};

// how it is said, by feeling
export const TONES = {
  plain: ['said', 'remarked', 'said quietly'],
  grief: ['wept', 'said, hollow-eyed', 'whispered', 'said through tears'],
  rage: ['shouted', 'snarled', 'spat', 'said through clenched teeth'],
  fear: ['whispered', 'said, trembling', 'gasped', 'said, glancing at the sky'],
  awe: ['breathed', 'said, wide-eyed', 'murmured', 'said, almost reverently'],
  pride: ['laughed', 'said, chest out', 'cheered', 'said with a grin'],
  joy: ['sang out', 'laughed', 'cried happily', 'said, beaming'],
  cold: ['said evenly', 'answered coolly', 'observed', 'said, unsmiling'],
  wry: ['muttered', 'said with a bitter smile', 'sniffed', 'said dryly'],
  resolve: ['swore', 'vowed', 'declared', 'said, jaw set'],
  hope: ['said softly', 'said, eyes bright', 'said, almost smiling', 'prayed'],
  shame: ['admitted', 'said, not meeting any eye', 'confessed', 'said low'],
};

// how a ruler says it when the line names no tone
export const RULER_SAYS = {
  fury: ['roared at the gathered court', 'struck the table and cried', 'swore before the whole hall', 'shouted so that the rafters shook'],
  cold: ['said evenly', 'said, without raising a voice', 'answered, unsmiling', 'told the court'],
  soft: ['said, heavily', 'said, as one who takes no joy in it', 'said quietly', 'sighed'],
};

// ---- the families -----------------------------------------------------------------------------
export const FAMILIES = {
  // ====================================================================================== disasters
  disaster: {
    povs: ['victim', 'witness'],
    lead: [
      ['It was a small calamity, as calamities go, but the people felt it all the same.', 'Not every disaster makes a song. This one only made a long evening.', 'Little was lost, and still everyone kept glancing at the sky for a while after.'],
      ['It struck without warning, and the district would speak of it for years.', 'Neighbours dug out neighbours and did not ask whose roof it had been.', 'The damage was real, and so was the fear it left behind.'],
      ['It was the kind of disaster that gets a year named after it.', 'Whole families were gone before morning, and the survivors sat among the ruins as though waiting to wake.', 'Grief followed the disaster like a second flood.'],
      ['No one alive could remember a calamity like it, and the old tales said nothing that helped.', 'The world seemed to have turned on its people, and every prayer sounded like an apology.', 'For those it touched it was the end of the world; for the rest, a long dark lesson in how thin the ground is.'],
    ],
    victim: {
      lo: ['peasant/grief|We lost the barley and the roof in the same night.', 'peasant/plain|It could have been worse. That is what we keep telling the children.', 'elder/wry|Seventy years I have farmed this ground, and it still finds new ways to surprise me.', 'child/fear|Mama says it is only weather. She says it very quietly.', 'noble/resolve|Whatever the treasury holds, the people will not winter in the open.'],
      hi: ['survivor/grief|I carried my youngest out and I could not go back for the others.', 'survivor/grief|They say {toll} are dead, and I knew too many of them.', 'elder/grief|I have outlived my spouse, my brothers and a war. I did not think I would outlive the whole street.', 'priest/grief|I have said the words so many times today that they no longer sound like words.', 'child/fear|I called and called, and the dark did not call back.', 'noble/resolve|Open the granaries. Whatever the law says, no one sleeps hungry tonight.', 'ruler.soft|I have signed a hundred decrees. I would give them all to have those people back.', 'ruler.cold|Count the living, feed them, and rebuild. Grief can be done afterward.', 'ruler.fury|If there is someone to blame, find them. If not, rebuild so that nothing will ever do this again!', 'survivor/rage|Where were the gods? I looked up, and the sky was only sky.'],
    },
    witness: {
      lo: ['traveller/plain|I passed through a week later and the people were already mending. They are a stubborn lot.', 'bard/wry|Nature has a poor sense of timing and an excellent sense of drama.', 'scribe/plain|Losses were tallied; tears were counted separately.'],
      hi: ['bard/awe|I will not sing of this. Some things should be remembered without music.', 'scribe/grief|The ink ran short before the list of the lost was done.', 'priest/awe|The gods are not silent. They are simply too large to hear, and what we hear is the world cracking.', 'traveller/fear|I saw the road lead into the ruin, and I turned my horse around and wept.', 'merchant/grief|Prices will double by spring. I am ashamed that it is the first thing I thought of.'],
    },
  },
  'disaster:wildfire': {
    exclusive: true,
    lead: [['A stand of trees burned, and the smoke drifted lazily over the fields.'], ['The fire ran through the dry wood like a rumour.'], ['The sky turned the colour of rust and then of iron, and the forest stopped being a forest.'], ['The sun was a dull coin behind the smoke for days, and ash fell like grey snow on towns a month’s ride away.']],
    victim: { lo: ['woodcutter/plain|My axe has felled ten thousand trees, and the fire did it faster in a night.', 'woodcutter/wry|Forty winters I cut those trees. One night the fire cut them for me.', 'peasant/fear|We wet the thatch and watched the horizon. It came no closer, and we did not trust that.', 'shepherd/plain|The flock bolted for the river before we could shout.'], hi: ['woodcutter/fear|The birds left before the smoke did. We should have followed them.', 'woodcutter/grief|I have lived among these trees all my life. I did not know they could burn like that.', 'survivor/fear|The wind turned, and the fire turned with it, as if it knew where we were.', 'peasant/grief|The village was behind the next ridge, they said. It was not.', 'child/fear|The sky was orange all night and the owls would not sing.', 'ruler.soft|A forest can regrow. The people who lived in it cannot. Rebuild their roofs first.'] },
    witness: { lo: ['traveller/plain|The road smelled of burnt resin for two days.', 'merchant/wry|Timber will be dear this year. The forest has made itself scarce.', 'bard/wry|Every fire is somebody’s dinner, and this was a very large dinner.'], hi: ['bard/awe|It burned like the end of a very old song.', 'priest/awe|The forest was older than our oldest god. It burned as if it knew that.', 'mage/fear|Something older than fire watched it burn, and what it thought we do not know.', 'traveller/grief|Ash fell on my shoulders for a week, and I could not tell it from snow.'] },
  },
  'disaster:earthquake': {
    lead: [['The ground shook, and the dishes did what dishes do.'], ['The earth stirred beneath the town, and walls that had stood for centuries remembered they were only stacked stone.'], ['The ground heaved like a beast shrugging, and the towers came down one after another.'], ['The world itself broke open, and whole districts slid into the cracks as though they had never been.']],
    victim: { lo: ['peasant/fear|The pots fell off the shelf. Then the shelf fell off the wall.'], hi: ['survivor/fear|The ground was not ground any more. It was a wave.', 'priest/grief|The temple held, and the people inside it did not.', 'child/fear|I held onto the dog. The dog held onto me.'] },
    witness: { lo: ['scribe/plain|Cracked walls in four towns. Two bells fell silent.'], hi: ['mage/awe|The ley-lines shuddered. Something large turned over in its sleep below us.'] },
  },
  'disaster:drought': {
    lead: [['No rain came, and the fields grew pale and tired.'], ['The wells dropped a hand’s breadth each week, and the wise began to count the buckets.'], ['The land cracked like old pottery, and the herds died standing.'], ['The rivers shrank to threads and then to stones, and the whole world seemed to be holding its breath for water.']],
    victim: { lo: ['peasant/plain|The sky is as blue as a cruel joke.'], hi: ['peasant/grief|I watched the last calf lie down, and I knew we would not see the next spring.', 'child/fear|Mama gave me her water. She said she was not thirsty.', 'elder/grief|I have prayed for rain until my prayers dried up.'] },
    witness: { lo: ['merchant/wry|Water sells at three times the price of wine, and the wine is worse.'], hi: ['priest/awe|We have sacrificed grain, and the gods have given us dust.'] },
  },
  'disaster:hurricane': {
    lead: [['A hard wind blew in off the water and stripped the roofs of a few poor houses.'], ['The storm came ashore like an army, and the sea followed it inland.'], ['The wind howled for a night and a day, and in the morning half the town was flat.'], ['The storm was a god’s fury made visible, and nothing built by hands could argue with it.']],
    victim: { lo: ['peasant/wry|The wind took our roof and half the neighbour’s. We took in the neighbour.'], hi: ['survivor/fear|We tied ourselves to the beam and prayed. The beam was the only thing that held.', 'peasant/grief|The boats are splinters. So are the men who sailed them.', 'child/fear|The wind had a voice, and the voice was not kind.'] },
    witness: { lo: ['traveller/plain|The harbour is full of wreckage and stories.'], hi: ['bard/awe|I saw a ship carried over the harbour wall as if it were a toy.'] },
  },
  'disaster:winter': {
    lead: [['The cold came early and stayed late, and every hearth burned more than it should.'], ['A hard winter settled over the land, and the old and the very young began to fail.'], ['The frost killed what the famine had not, and the dead had to wait for spring and the thawed ground.'], ['The winter would not end. Snow buried the roads, and then the villages, and then the memory of green.']],
    victim: { lo: ['peasant/plain|We burned the chairs on the third week. The table lasted till the fifth.'], hi: ['elder/grief|We lay down together to keep warm, and in the morning not everyone woke.', 'peasant/grief|The ground is too hard to bury them. I have laid them under the snow.', 'child/fear|My toes do not feel like mine any more.'] },
    witness: { lo: ['merchant/wry|Firewood is the new silver.'], hi: ['priest/awe|The world is a white silence, and we are the only noise in it.'] },
  },
  'disaster:flood': {
    lead: [['The river rose and spilled across the low fields, and the geese were delighted.'], ['The waters climbed the walls, and families sat on their roofs with what they could carry.'], ['The river took the town, the mill and the bridge in a single brown rush.'], ['The flood swallowed the whole valley, and the tops of church towers stood like reeds in a lake.']],
    victim: { lo: ['peasant/wry|We have a new river in the kitchen, and the cat is furious.', 'merchant/wry|Half my stock is gone. The other half is damp.'], hi: ['survivor/grief|I held onto a floating door and watched my house go by without me.', 'child/fear|The water came up the stairs, one step at a time, like a patient visitor.', 'elder/grief|It took the graveyard too. The dead are not even allowed to stay where they were laid.'] },
    witness: { lo: ['traveller/plain|The ferryman charged double and nobody argued.'], hi: ['scribe/grief|The river has a new bed, and we have a new map.'] },
  },
  'disaster:tsunami': {
    lead: [['The sea drew back, then came again a little farther than it ought.'], ['The sea came up the streets as if it had always meant to.'], ['The water went out so far that people walked onto the sea floor, and then it came back as a wall.'], ['The ocean rose like a mountain and walked inland, and the coast ceased to be a coast.']],
    victim: { lo: ['peasant/fear|The sea went out, and every child ran down to look. Old women screamed for them to come back.'], hi: ['survivor/grief|I ran uphill until my legs failed, and then I crawled, and then I could look back.', 'child/fear|The sea was angry. I saw its teeth.', 'elder/grief|My grandfather said the sea always gives back. It did not give anything back.'] },
    witness: { lo: ['traveller/plain|Wrack and driftwood lay a mile inland.'], hi: ['priest/awe|The deep itself was offended, and all we could do was run.'] },
  },
  'disaster:eruption': {
    lead: [['The mountain muttered and spat ash, and the villages below stayed indoors.'], ['The mountain woke with a roar, and the sky went dark at noon.'], ['Fire poured down the slopes, and whole fields were glass by morning.'], ['The mountain broke open like an egg, and the sky was black from sea to sea for a year.']],
    victim: { lo: ['peasant/plain|The ash is in the bread, the wells and the babies’ hair.'], hi: ['survivor/fear|The sky turned to night at midday, and the night was lit from below.', 'elder/grief|The mountain fed us for four hundred years, and this is how it collects.', 'child/fear|It rained stones, and they were warm.'] },
    witness: { lo: ['traveller/plain|The sunsets are lovely this month. Nobody smiles at them.'], hi: ['mage/awe|The earth’s heart has a temper, and we have been standing on its lid.'] },
  },
  'disaster:famine': {
    lead: [['The granaries ran thin, and bread grew small.'], ['Hunger walked the roads, and the doors stayed locked at night.'], ['The harvest failed and failed again, and the people ate what they were once ashamed to feed to pigs.'], ['The famine emptied the countryside, and the living were too few to bury the dead.']],
    victim: { lo: ['peasant/grief|I water the soup until it is mostly memory.'], hi: ['peasant/grief|We boiled the leather and then the belts. After that we did not speak of it.', 'child/fear|Mama says I am not hungry. I can see in her face that she is lying.', 'elder/grief|I gave my share to the little ones. They did not thank me. They did not have the strength.'] },
    witness: { lo: ['merchant/shame|I sold grain at the price the market allowed. The price was not kind.'], hi: ['priest/grief|The temple doors stay open now. There is nothing left to guard but the dying.'] },
  },
  'disaster:plague': {
    lead: [['A sickness crept through the poorer streets, and the healthy kept their distance.'], ['Fever moved from house to house, and the bell tolled until its rope frayed.'], ['The plague took whole streets, and the carters stopped asking whose bodies they carried.'], ['The sickness emptied cities, and the survivors learned how quiet a town can be.']],
    victim: { lo: ['peasant/fear|They marked our door with a red cross. Nobody has knocked since.'], hi: ['survivor/grief|I nursed them all, one after another, and then there was no one left to nurse me.', 'priest/grief|I have blessed so many that I forget which of them were my friends.', 'child/fear|Everyone has gone quiet and nobody will hold me.'] },
    witness: { lo: ['scribe/plain|The market has moved outside the walls. The coughing remained within.'], hi: ['mage/awe|Even my wards could not tell it from the breath of the gods.'] },
  },
  'disaster:rift': {
    lead: [['The ground opened like a mouth, and what looked out of it was not a thing the people had a name for.'], ['A crack in the world ran across the fields, and the air above it hummed.'], ['The rift showed what lay beneath the land, and the people wished it had stayed hidden.'], ['Something vast breathed in the rift, and the whole region held its breath in answer.']],
    victim: { lo: ['peasant/fear|It was only a crack, they said, and then the sheep began to walk toward it.'], hi: ['survivor/fear|It looked at us. I know how that sounds.'] },
    witness: { lo: ['mage/awe|Nothing natural keeps that kind of silence.'], hi: ['priest/awe|The gods have turned their faces from this place, and something else has turned toward it.'] },
  },

  // ====================================================================================== battles
  battle: {
    povs: ['actor', 'victim'], // the victor and the vanquished
    lead: [
      ['A skirmish by the book, though the men in front of the spears had not read the book.', 'The fight was brief and ugly, as small fights tend to be.', 'Little was decided that day, except who would sleep and who would not.'],
      ['Steel rang from dawn until the light failed.', 'The ground drank deeply that day.', 'Horns sounded, the lines closed, and for a long hour nothing could be heard but iron on iron.', 'The two hosts met like a pair of fists.'],
      ['It was a battle the songs would keep, whether the singers had been there or not.', 'The field was heaped with the fallen, and the carrion birds came in from three valleys.', 'Men who had fought for years said they had not seen the like.'],
      ['The armies met like two tides, and when they parted the plain was a different colour.', 'A hundred villages would count their sons by what did not come home from that field.', 'It was the kind of day on which maps change and a generation is cut in half.'],
    ],
    actor: {
      lo: ['soldier/pride|We held the line, took the ground and ate the enemy’s supper.', 'soldier/wry|A good day. I only lost two friends.', 'general/cold|The field is ours. Count the dead after supper.', 'ruler.fury|Let every banner I own remember this ground!', 'ruler.cold|A small win, but it will be worth ten in the telling.', 'soldier/joy|We are alive, we are paid, and the pigs are ours!'],
      hi: ['soldier/grief|We won. I will not be asked to say it was worth it.', 'general/grief|The dead on both sides wore the same colour once they stopped moving.', 'ruler.soft|I did not want the field. I wanted the peace that comes after it.', 'ruler.cold|A victory is a loan taken from the next war. Let us spend it wisely.', 'soldier/pride|Tell them at home I was there when the line did not break!', 'priest/awe|Burn the dead together, victor and vanquished. Smoke carries no banner.', 'ruler.fury|Let the crows have the rest, and let the vanquished know what stands between them and our gates!', 'noble/cold|They will sing of this day. See that the songs name the right banner.'],
    },
    victim: {
      lo: ['soldier/rage|We were sold by the scouts and murdered by the order of march.', 'soldier/fear|I ran. I will not lie that I did not run.', 'general/cold|We misjudged the ground. We will not misjudge it twice.', 'ruler.fury|Cowards and fools! I will have the name of every captain who broke!', 'soldier/wry|If that was a rout, I commend it for its efficiency.', 'ruler.cold|It is a setback. Setbacks are the tuition of kings.'],
      hi: ['soldier/grief|I looked for my brother among the fallen until the crows began to look as well.', 'general/shame|I led them there. I will carry every name for the rest of my days.', 'ruler.soft|Gods forgive me, I sent them to that field believing in a victory I had no right to expect.', 'ruler.cold|It is lost. Now we count what is left and decide what it can still buy.', 'peasant/grief|The soldiers came back thin and few. The roads are full of women asking the same name.', 'soldier/rage|They died because someone refused to read the map.', 'ruler.fury|We will answer this field with ten fields. Let them sleep badly!'],
    },
  },

  // ====================================================================================== raids
  raid: {
    povs: ['actor', 'victim'],
    lead: [
      ['They came at dusk and were gone before the horns found their voice.', 'A small raid, the sort that makes poor men poorer and rich men angrier.', 'It was over before the village had finished waking.'],
      ['The smoke could be seen for a day’s ride.', 'They took what they could carry and burned what they could not.', 'Doors were kicked in, and afterward nobody quite remembered the order of things.'],
      ['A town was bled, and the wound would not close for a generation.', 'The raiders came like a storm and left like one, but a storm does not take children.', 'The watch was found with its throat cut, and the town found out in the worst order.'],
      ['It was less a raid than an unmaking: the place was left a name without a town.', 'By the time the sun rose there was nothing left to defend and nobody to defend it.'],
    ],
    victim: {
      lo: ['peasant/grief|They took the grain, the silver and the best of our young men. They left us the fire.', 'peasant/rage|We did not even see their faces.', 'elder/plain|The watch was thin. Everyone knew the watch was thin. Now so do they.', 'merchant/rage|Ten years of work in one night, and they did not even say thank you.', 'shepherd/fear|They took the flock and left the dogs. That was the cruellest part.'],
      hi: ['survivor/grief|I buried my neighbours with my own hands, and then dug a few more for the ones they took.', 'peasant/grief|{toll} lost in one night. We will be counting them for years.', 'child/fear|They made us walk in a line and not look back. I looked back.', 'priest/grief|I cannot bless this ground. It will not take the words.', 'noble/rage|Every roof they burned will be paid for with a wall of theirs.', 'ruler.fury|Their fires will be seen from my capital, and I will not be the only one who watches them burn!', 'ruler.soft|I swore to keep them safe. I have a long list of names that say otherwise.', 'ruler.cold|Double the garrisons. Name the dead. Remember who rode in on whose road.'],
    },
    actor: {
      lo: ['raider/pride|Easy pickings. Thin watch, fat barns, and they never even rang the bell.', 'raider/wry|We were polite. We only took everything.', 'general/cold|Raiding is just taxation with a faster collection.', 'ruler.cold|A raid costs us little and tells them everything.', 'raider/joy|Full saddlebags, empty barns and no one to chase us. A good night.'],
      hi: ['raider/cold|They begged, and some of us listened. The captain didn’t.', 'raider/pride|We rode home with the whole village’s wealth tied to our saddles, and not one of us looked back.', 'ruler.fury|Let their fires be seen in their capital! Let them wake to ash!', 'ruler.soft|It was necessary, they tell me. I have not slept.', 'raider/shame|There were children in the line. I have stopped counting the ones who looked at me.'],
    },
  },

  // ====================================================================================== beasts
  beast: {
    povs: ['victim', 'witness'],
    lead: [
      ['The beasts came out of the hills, took what they wanted, and went home to eat it.', 'A few pale shapes crossed the fields at night, and the dogs did not bark.'],
      ['The shepherds had been warning of the dens for years. No one had listened.', 'The howling came from the hills first, then from the tree line, then from everywhere.', 'It came out of the dark with too many teeth for any one reason.'],
      ['The ground shook before anyone saw it. Then the great beast stepped over the wall as if it were a garden fence.', 'The creature had no malice, only appetite, and appetite is not afraid of walls.', 'Bells rang for a whole hour. Then the bells stopped.'],
      ['No bell, no prayer and no wall had been made for a thing like this.', 'The great beast passed through the town the way a river passes through a field.', 'The old tales had said such things existed. The old tales had been far too kind.'],
    ],
    victim: {
      lo: ['shepherd/fear|They did not hunt like animals. They hunted like a flood.', 'shepherd/plain|I counted eyes in the dark until I could count no more.', 'peasant/fear|Our dog went under the bed, and the dog was the brave one.', 'elder/wry|In my day we only had wolves. Nobody warned us about progress.'],
      hi: ['survivor/fear|It did not even seem angry. It simply walked through the town.', 'scribe/grief|We had heard the tales. We had thought them tales.', 'priest/awe|There is no sin in running from a god’s mistake.', 'child/fear|It was bigger than the house. It was bigger than the hill.', 'ruler.soft|I have faced armies. I have never faced something that did not care whether I was a king.', 'ruler.fury|Raise the host! I will have its hide on the gates, and its skull on the throne!', 'ruler.cold|Tally what it ate, what it broke, and what it will want next. Then we plan.', 'noble/fear|Our walls were built for men. We have been making a very expensive mistake.'],
    },
    witness: {
      lo: ['traveller/plain|The tracks were as wide as a cart, and I did not stay to see what made them.', 'bard/wry|I charged double for the song, as it had a monster in it.'],
      hi: ['bard/awe|I will sing of it, but I will sing it quietly, and only in daylight.', 'mage/awe|It was not simply large. It was old, and old things remember how to be hungry.', 'general/cold|Whatever we send after it will need to be sent in numbers, and without hope of glory.'],
    },
  },
  'beast:stampede': {
    exclusive: true,
    lead: [['First the dogs fell silent. Then the ground began to speak.'], ['The earth trembled, and the horde broke from the hills like a flood.', 'A moving wall of fur and tusk came down the valley, and the fields vanished beneath it.'], ['The whole hillside seemed to pour down at once, and the town lay in its path.'], ['The horde broke the valley like a dam, and what lay in its way was no longer a village.']],
    victim: { lo: ['shepherd/fear|They were not hunting. They were running from something worse, and we were in the way.', 'peasant/awe|I saw the field move, and thought it was the wind.', 'shepherd/rage|Fifty sheep, three dogs and a summer’s wool: gone in an hour.', 'peasant/fear|The fence was a joke to them. The wall was a bigger one.'], hi: ['survivor/fear|There was no thought in them, only the run. And we had no way to stop it.', 'survivor/grief|When the dust cleared there was no village, only a field of hoofprints.', 'elder/fear|My grandmother spoke of this. We called her mad.', 'ruler.cold|Count the herds, count the dead, and send word to every town below that valley.', 'ruler.soft|They were not enemies. They were hungry, as we are. That makes it no easier.'] },
    witness: { lo: ['traveller/plain|A stampede is only a flood with legs, and no less deaf.', 'general/cold|Drive them off the road and into the marsh. They will tire and starve.'], hi: ['bard/awe|The whole hill came down at once, and no one will ever tell it the same way twice.', 'priest/awe|The ground itself ran, and we ran with it, and none of us knew why.'] },
  },
  hunt: { // slayings, failed hunts, rampage ends
    povs: ['actor', 'witness'],
    lead: [['The hunters went out with spears and doubts.', 'The beast was found where the old men said it would be.'], ['The hunt went on for days, through marsh and thorn, with more courage than sense.'], ['The beast was brought to bay, and the earth was shaken by it, and the sky was darkened.'], ['It was a hunt for the songs: an army of the bold against the largest, oldest, hungriest thing in the land.']],
    actor: { lo: ['soldier/pride|We cut its trail by dawn and cut it down by noon.', 'general/cold|Beasts are creatures of habit. So are hunters.', 'soldier/fear|I will not say what I saw until I have had a drink and a long sleep.'], hi: ['general/grief|We won, and we paid for it in names. Write them all down.', 'ruler.fury|Its head on a spear above my gate, so the next one learns!', 'ruler.soft|Those who fell were brave. I wish bravery were enough.', 'soldier/awe|When it fell, the ground rang like a bell.'] },
    witness: { lo: ['bard/pride|Sing of the hunters, and name them well. They are the ones who went out.'], hi: ['scribe/awe|The chroniclers will write that the beast fell. They will not write how long it took the world to stop shaking.', 'priest/awe|The gods did not make such creatures to be killed. They made them to be remembered, and we have done that, at least.'] },
  },
  lore: { // beast reports, hatchings, curses, bewitching
    povs: ['witness'],
    lead: [['Rumours travel faster than caravans, and this one made the court go quiet.', 'The merchants spoke in whispers, and the whispers had a shape: wings, or teeth, or both.'], ['The tale came by three different roads, and each told it with the same fearful details.'], ['It was a thing out of the old tales, and the old tales were no longer comforting.'], ['Where the creature was, the very air seemed older.']],
    witness: { lo: ['merchant/fear|I have seen the tracks. I do not want to see the owner.', 'ruler.cold|Learn its lair, its habits and its price. Then decide.', 'ruler.fury|Let it come. I would welcome a beast worth killing.', 'ruler.soft|The gods help anyone who stands in its way.', 'peasant/fear|They say it has been seen near the river. I am moving my washing to the other bank.', 'shepherd/wry|The sheep know. The sheep always know. Nobody listens to the sheep.'], hi: ['mage/awe|It is not only an animal. It is a wound in how the world is meant to be.', 'priest/fear|If it comes, I will pray. I do not know to whom, and I do not know if they hear.', 'scribe/fear|I have copied the old bestiaries. The woodcuts did not do it justice.'] },
  },

  // ====================================================================================== wars and peace
  war: {
    povs: ['actor', 'victim'],
    lead: [[], [], ['Few in the court believed the quarrel could still be settled with words.'], ['It was the kind of war that drags in every neighbour, and everyone knew it.']],
    victim: {
      lo: ['ruler.fury|Let them come. They will find the gates closed and the walls hungry!', 'ruler.cold|They have given us a deadline. We will use every hour of it.', 'soldier/wry|Another war. I had only just got used to the quiet.', 'peasant/wry|The lords quarrel and the barley pays for it.', 'noble/cold|A border incident, they say. It always starts as a border incident.', 'child/plain|Is the war going to stop school?', 'ruler.cold|Every war is a bargain. Let them learn the price.', 'ruler.soft|I sent envoys, and they sent back soldiers.', 'peasant/fear|They say there will be soldiers on the road by harvest.', 'elder/wry|Every generation gets a war. It is how the old are reminded to be afraid.', 'soldier/resolve|Let them come. My sword has been waiting longer than their patience.', 'merchant/wry|Prices doubled before the proclamation was even read.'],
      hi: ['peasant/grief|The last war took my father. I suppose this one wants my sons.', 'peasant/fear|They are counting the grain for the army already. They have not asked what we will eat.', 'elder/grief|I have seen three of these. The only thing that changes is the colour of the banners.', 'child/fear|Papa says he will be back by spring. He said it twice, and looked away.', 'priest/grief|I have blessed so many departing columns. I have buried the same men’s sons.', 'general/cold|We hold the passes, we hold the walls, and we hold our tongues. That is the whole of the plan.', 'noble/rage|We offered terms. They answered with banners. Let them taste the stone of our walls.', 'merchant/fear|Every caravan is turned back at the border. Every debt is called in the same week.', 'ruler.fury|If it is war they want, I will give them a war they will tell their grandchildren about!', 'ruler.soft|Gods, I have a daughter. I have a country. I do not have enough of either.', 'ruler.cold|We have been given a deadline. Let us use every hour of it.', 'priest/fear|The temples are filling. People pray hardest when they have nothing left to bargain with.', 'noble/fear|We are not ready. We will have to be ready anyway.'],
    },
    actor: {
      lo: ['peasant/pride|My son marches at dawn. I have never been so proud or so frightened.', 'soldier/resolve|Give me a banner and a bad road, and I will give you a victory.', 'noble/cold|Wars are cheaper when others fear you enough to give in.'],
      hi: ['peasant/fear|They tell me it will be over by winter. They told my father that, too.', 'priest/resolve|Let the banners be blessed, and let the cause be just, since it will be bloody regardless.', 'general/cold|We march at first light. The plan is ready. The sorrow can wait.'],
    },
  },
  peace: {
    povs: ['actor', 'victim'], // the winner and the loser
    lead: [['The war ended without a cheer, and the quiet felt strange.'], ['The war was over at last, and the widows of both sides walked home along the same roads.', 'The horns sounded for the last time, and nobody had the strength to cheer.'], ['The last banners were lowered, and a long silence settled over a land that had forgotten silence.'], ['The war ended, and the world that came out of it was not the one that went in.']],
    actor: { lo: ['ruler.fury|Let every realm know what happens to those who cross us!', 'ruler.cold|The terms are fair. They are more than they would have given us.', 'ruler.soft|Enough. Let the dead be buried, and let us never do this again.', 'soldier/joy|We are going home. That is the whole of my politics.'], hi: ['ruler.soft|I won, and I cannot find a single person who is glad.', 'ruler.cold|A war ended is a war that will be remembered. Let the ending be the part they remember.', 'noble/cold|The treasury is empty and the realm is whole. I know which of these I would rather have.', 'peasant/grief|The name of someone I loved is on the list of the victorious dead. It is a small comfort and a large lie.'] },
    victim: { lo: ['ruler.fury|Call it a peace if you must. I call it an interval!', 'ruler.cold|A war that cannot be won is a war that can be ended.', 'soldier/shame|We lost, and we went home, and nobody wanted to hear about it.'], hi: ['ruler.soft|I signed it with a steady hand. I did not trust my other hand to be steady.', 'peasant/grief|We are told we have peace. We have the same empty places at the table.', 'noble/rage|They will have their reparations. They will not have our forgetting.', 'priest/grief|Teach the children the names of the dead, so that they will not be taught the names of the victors alone.'] },
  },

  // ====================================================================================== unrest
  unrest: { // uprisings, crushed risings, coups, civil wars, independence
    povs: ['actor', 'victim'], // the rebels and the crown
    lead: [['A few angry voices in the market, and a few more behind them.'], ['Hunger and anger finally found the same street.', 'No one remembers who threw the first stone. Everyone remembers who threw the second.'], ['The city woke to barricades, and by noon the barricades had names.', 'The banners of the crown and the banners of the rebels flew from the same walls.'], ['It was not a riot any more. It was a country coming apart along an old seam.']],
    actor: { lo: ['rebel/rage|We are not bandits. We are people who have been pushed too far.', 'rebel/plain|We asked for bread. They sent swords.', 'rebel/resolve|If the crown will not hear us, the crown will see us.'], hi: ['rebel/grief|We have carried the dead on our backs for years. Now we are laying them at the crown’s door.', 'rebel/hope|Tell my children that we stood. Whatever else, we stood.', 'noble/cold|A crown is a promise. Let it be kept, or be broken.'] },
    victim: { lo: ['ruler.fury|They are traitors and thieves, and they will hang from their own barricades!', 'ruler.cold|Find the ones who lead them. The rest will go home.', 'ruler.soft|They are my people. I do not know how I have failed them so badly.', 'noble/fear|They were quiet for so long that we mistook it for contentment.'], hi: ['ruler.fury|Burn the barricades! Hang the leaders! Let the next ones learn!', 'ruler.soft|I will bleed a thousand of my own people to hold a crown that will not be worth wearing.', 'general/grief|I have orders to fire on the crowd. I have not given the order. I am not sure I will survive giving it.', 'priest/grief|Both sides come to the temple to pray for victory. The god, if there is one, must be very tired.'] },
  },

  // ====================================================================================== court and rule
  court: { // successions, regencies, abdications, councils, gatherings, elections, elders, claims, corruption, crises
    povs: ['witness', 'actor'],
    lead: [
      ['The court noticed, discussed and, as usual, did very little.', 'The news went from the palace to the market before the heralds had finished their breath.', 'Nobody was surprised, but everybody pretended otherwise.'],
      ['The bells rang, and the realm held its breath for the first time in years.', 'The old order shifted by a hand’s breadth, and every courtier felt it.'],
      ['The throne room was quiet in a way that precedes either a coronation or a catastrophe.', 'Rumours ran from the palace to the stables to the shrines, and each of them was partly true.'],
      ['The land had seen a ruler fall, and no one knew what would stand in the place.'],
    ],
    witness: {
      lo: ['peasant/wry|Kings come and kings go. The tax stays the same.', 'noble/cold|The crown is a weight, and the court is the scale on which it is weighed.', 'scribe/wry|I will write it down. Someone has to remember what they promised.', 'merchant/plain|Whoever holds the throne, the roads will need mending.', 'elder/plain|I have seen four rulers come and go. None of them asked me.'],
      hi: ['priest/fear|When a crown moves, the whole country trembles, and the gods do not tell us why.', 'peasant/hope|Perhaps this one will remember the villages.', 'noble/fear|I do not like the quiet in the hall. It has teeth.', 'scribe/grief|A reign ends, and the ink on the page grows heavy.'],
    },
    actor: {
      lo: ['ruler.cold|A crown is a weight, and I intend to carry it carefully.', 'ruler.soft|I did not ask for this, but I will not refuse it.', 'ruler.fury|Let none say I took it lightly, or took it softly!'],
      hi: ['ruler.soft|I wish he had lived to see me ready.', 'ruler.cold|Let it be known that the rule of this realm is not an inheritance. It is an obligation.', 'ruler.fury|I did not ask for this crown. I will not lose it.'],
    },
  },

  // ====================================================================================== economy
  burden: { // taxes, defaults, debasement, bankruptcy, brigandage, captives, ransoms
    povs: ['victim', 'actor'], // those who pay and those who ask
    lead: [['The tax-collectors went out with soldiers behind them, and the people kept their doors shut.', 'The dues were raised, and the market was quieter for it.'], ['The vaults were empty, and everyone in the palace pretended not to hear the echo.', 'The lenders closed their doors, and the soldiers’ pay did not come.'], ['The realm’s coffers collapsed, and with them went the trust of every honest man who held a coin.'], ['The money failed, and a whole economy learned how thin a coin is.']],
    victim: { lo: ['peasant/grief|They took the seed-corn. How do they think we will eat next year?', 'peasant/wry|I pay the tax. I only ask that someone tells me where it goes.', 'merchant/rage|Every year, a new tithe, and every year a thinner wall.', 'soldier/rage|We were promised silver. We got excuses.'], hi: ['peasant/grief|I sold the cow. Then the plough. Then the daughter’s marriage chest.', 'merchant/fear|If the coin cannot be trusted, nothing can be.', 'scribe/shame|I counted three times. The sum did not change.', 'elder/grief|In my father’s day the taxes were a burden. In mine they are a famine.'] },
    actor: { lo: ['ruler.fury|Pay, or the soldiers will ask in a different way!', 'ruler.cold|Every coin is a spear. I will have them all.', 'ruler.soft|I do not like asking this of you. I have no choice.', 'noble/cold|The treasury has needs. The people have obligations.'], hi: ['ruler.soft|I have sold my own jewels. It was not enough, and for that I am sorry.', 'scribe/shame|We did what we were told. We hope the realm remembers that we only wrote the figures.', 'ruler.cold|We will recover. A treasury is a garden: let it lie fallow, then plant.', 'ruler.fury|If the realm will not pay for its own safety, it will pay for its own funeral!'] },
  },
  boon: { // relief, festivals, public works, roads, recovery
    povs: ['witness', 'actor'],
    lead: [['Drums and wine filled the streets, and for one night no one thought of taxes.', 'Lighter dues, lighter hearts: the town square was busy again.'], ['The people had a reason to smile, and they used it up in an afternoon.', 'The treasury sighed in relief, and so did the people.'], ['It was a good year, the sort a village keeps in its songs.'], ['A great work was done, and the whole realm felt a little taller for it.']],
    witness: { lo: ['peasant/joy|Lower dues! I could kiss the ruler. Almost.', 'merchant/plain|A good road is better than a good law. You can eat the traffic.', 'child/joy|There was music in the street, and a man gave me a honey cake for nothing!', 'elder/wry|They are building something. That is usually a good sign, or an expensive one.'], hi: ['peasant/hope|We might actually make it through the winter.', 'priest/joy|The temple bells rang for a happy reason for once.', 'scribe/pride|It shall be written that in this year the realm did well.'] },
    actor: { lo: ['ruler.soft|The people have borne enough.', 'ruler.cold|A realm that can pay less will in time pay more.', 'ruler.fury|Remember who lifted the burden!'], hi: ['ruler.soft|May this be the first of many such days.', 'ruler.cold|Prosperity is a promise. Let it be kept.', 'ruler.fury|Let every road lead here, and let every stranger see what we have built!'] },
  },

  // ====================================================================================== diplomacy
  hostile: { // tribute, refusals, insults, broken treaties, protests
    povs: ['actor', 'victim'],
    lead: [['A feast turned sour; laughter in one hall is an insult in another.', 'The envoys rode home in silence, and the silence was loud.', 'Silver is a bitter thing to hand over at spearpoint.'], ['The wagons rolled out with the tribute, and no one in the realm looked at them.', 'The demand arrived with a smile and left with a sneer.'], ['A treaty is only as strong as the hands that hold it, and these hands were shaking.'], ['It was the kind of insult that is remembered by grandchildren.']],
    actor: { lo: ['ruler.cold|They have given us a gift: a reason.', 'ruler.fury|Tell them I will remember every shaved beard.', 'noble/cold|Let them stew. A grudge is a slow investment.', 'ruler.soft|I do not wish for war over a joke. But a joke like that costs.'], hi: ['ruler.fury|They will answer for this in blood!', 'ruler.cold|Every slight is a ledger entry. We will balance the books.', 'ruler.soft|I had hoped for better from a neighbour. I am sorry to be proven right.'] },
    victim: { lo: ['ruler.fury|We pay now. We do not forget.', 'ruler.cold|Let them grow fat on it. Fat men are slow.', 'ruler.soft|Peace is dear, but war is dearer.', 'merchant/wry|Our silver is on the road to a rich man’s hall again.'], hi: ['ruler.soft|I would pay if I could. I cannot, and I will not pretend otherwise.', 'ruler.fury|Not one coin more! Tell them to come and fetch it!', 'noble/shame|We bowed, and they smiled. I have never been so ashamed of a courtesy.', 'peasant/rage|We pay twice: once to our lord, and once to the lord who owns him.'] },
  },
  friendly: { // gifts, trade, alliances, marriages, fairs, navies, protection, vassals, covenants
    povs: ['actor', 'witness'],
    lead: [['Gifts cost less than wars, and the wise know it.', 'The envoys brought gifts and bowed lower than their rank required.', 'A cart of goods, a letter, and a handshake: the quiet machinery of peace.'], ['The ambassadors dined together, and the cooks reported no incidents.', 'Wine was poured, toasts were made, and no one drew a blade.'], ['A pact was sealed, and a hundred small hostilities lay down like tired dogs.'], ['It was a day when old enemies agreed to forget.']],
    actor: { lo: ['ruler.cold|A gift is a hand held out. Do not mistake it for open.', 'ruler.fury|Take it, and remember who is generous.', 'ruler.soft|May this be the beginning of friendship.', 'noble/cold|Trade is war with better manners.'], hi: ['ruler.soft|May our grandchildren read this treaty and wonder what the fighting was for.', 'ruler.cold|An alliance is a lease on safety. Pay it faithfully.', 'ruler.fury|Let our enemies hear the toast, and tremble!'] },
    witness: { lo: ['merchant/joy|Peace is good for business and better for the soul.', 'peasant/hope|Fewer soldiers on the road. I could get used to it.', 'scribe/wry|The pen has been busy. For once it is not writing casualty lists.'], hi: ['elder/hope|I saw the last war. I am glad my grandchildren will not see the next.', 'priest/joy|Let the temples ring, and let the hymns be generous!', 'bard/joy|Here is a song for the day the swords went back to their sheaths.'] },
  },

  // ====================================================================================== trade and bondage
  market: { // guilds, grain, salt, embargoes, laws, heresy
    povs: ['witness'],
    lead: [['The market changed in small ways that mattered to the people who lived by it.', 'Merchants and craftsmen drew up their rules, and everyone else lived by them.'], ['The price of a loaf went up, and the neighbours learned to count in new ways.'], ['A law was passed, and the whole town found out what it cost.'], ['A trade died, and a thousand households felt it.']],
    witness: { lo: ['merchant/plain|It is not greed. It is arithmetic.', 'peasant/wry|The guild writes rules. We pay for the ink.', 'scribe/wry|The law is clear, and each party reads it differently.', 'merchant/pride|My apprentice’s apprentice will brag about this day.'], hi: ['peasant/grief|They say it is an economic necessity. My children say it is hunger.', 'priest/fear|When bread is law, mercy has nowhere to stand.', 'merchant/fear|If the salt does not come, the winter will be long and the meat will not keep.'] },
  },
  bondage: { // the slave trade, its revolts and abolition
    povs: ['victim', 'actor'],
    lead: [['Chains were counted on the quay as carefully as casks.'], ['The auction block was busy, and the town did not look at it.'], ['Those who were bound rose against their masters, and the whole land learned how loud silence can be.'], ['The old trade came down at last, and its victims were not the only ones who had to learn how to breathe again.']],
    victim: { lo: ['slave/grief|I had a name. I have not heard it in nine years.', 'slave/rage|They count us like sacks of barley, and weigh us like them too.', 'slave/hope|If I live long enough, I will see them afraid.'], hi: ['slave/resolve|We are many, and they are few. That is the whole of our plan.', 'slave/grief|They sold my sister on Tuesday. On Wednesday they sold her shadow.', 'slave/hope|When the doors open, remember who held them shut, and who held them open.'] },
    actor: { lo: ['merchant/cold|It is a trade like any other.', 'noble/cold|Their labour is the realm’s wealth. It is no more cruel than winter.'], hi: ['noble/fear|If they rise, there will be no stopping them, and I cannot say that I would blame them.', 'priest/shame|We told them the gods wished it. I have lain awake asking whether the gods ever did.', 'ruler.soft|I have signed the act, and I would sign it again, and it will not be enough.'] },
  },

  // ====================================================================================== faith
  faith: { // rites, martyrs, missions, schisms, purges
    povs: ['witness'],
    lead: [['The temple bells rang, and the people came, as they always have.', 'The incense rose, and the old rites were done in the old way.'], ['A priest spoke, and a village that had stopped listening began to.', 'The faithful gathered, and the doubting watched from the edge of the crowd.'], ['A faith divided, and with it a thousand households and a thousand grudges.'], ['The gods were asked a question, and the temples had too many different answers.']],
    witness: { lo: ['priest/hope|If one soul is lifted, the whole rite was worth it.', 'peasant/plain|I do not understand the words, but I understand that they matter.', 'elder/wry|The gods are patient. They have to be. They listen to us.', 'child/awe|The candles made the whole room look like heaven.'], hi: ['priest/grief|They killed him for what he believed. The blood on the stones is the only sermon the town will remember.', 'peasant/fear|We were told that the old rites were wrong. We were told it with fire.', 'priest/rage|If the gods were truly wise, they would have made us less stubborn.', 'elder/awe|I have lived to see a faith born, and, in the same breath, a faith broken. I am not sure which was louder.'] },
  },

  // ====================================================================================== places and realms
  settle: { // new places, cities, forts, resettling
    povs: ['witness'],
    lead: [['A few hundred stubborn souls, a wagon of seed, and a place on the map that was not yet a place.', 'The first night in the new land was cold, and no one went home.'], ['Smoke rose from the first chimney, and the wilds drew back a little.', 'Where there had been only grass there was now a gate.'], ['Where once there were only huts, the roofs now ran to the horizon.', 'The town had stopped being a place people went to and become a place people were from.'], ['A great city rose, and the land rearranged itself around it.']],
    witness: { lo: ['peasant/hope|The soil is good, the neighbours are wolves, and we have never been happier.', 'peasant/resolve|We have no walls yet. We have each other, and that will do.', 'merchant/pride|Where there is a road, there will be a market. Where there is a market, there will be me.', 'child/joy|I am going to have a house! It will have a window!'], hi: ['elder/awe|I remember when this was a ford and a prayer.', 'noble/pride|Let them say that the realm built this.', 'bard/hope|A city is a poem written in stone and argument.'] },
  },
  fall: { // the fall of a realm
    povs: ['witness'],
    lead: [['The realm lingered a little longer than anyone expected, then it was done.'], ['No trumpet marked the moment. A realm simply ceased, as a candle does.'], ['The last banner was lowered, and the wind did not so much as stir.'], ['A whole people’s story ended in a single season, and the world turned the page without a sound.']],
    witness: { lo: ['scribe/grief|We were here. Remember that we were here.', 'soldier/shame|I swore an oath to a flag. The flag is gone. I do not know what the oath is now.'], hi: ['elder/grief|Tell the next folk who farm this land that it was loved.', 'priest/grief|There will be a time when no one remembers the names. I will say them now.', 'bard/grief|I will sing the fallen realm until my voice breaks, and then my students will sing it.', 'noble/shame|I was the last to leave. I did not look back. I cannot say that I forgave myself.'] },
  },
  rise: { // a new realm
    povs: ['witness'],
    lead: [['A banner was raised, and the wind, for once, was kind to it.'], ['Every kingdom begins as someone’s dream and someone else’s grievance.'], ['A people took a name for themselves, and the map made room.'], ['A new power stepped onto the board, and the old powers looked up.']],
    witness: { lo: ['peasant/hope|We have a ruler of our own now. I hope they are worth it.', 'soldier/pride|We have a flag. We have a cause. We have supper.'], hi: ['noble/pride|It will be written that we began on this day.', 'priest/hope|Let the gods bless the throne, and the people under it.', 'elder/awe|I never thought I would see us become a realm.'] },
  },

  // ====================================================================================== court gossip, magic, legend, outlaws, demon, hero
  gossip: { // traits, decisions, epithets, breakdowns
    povs: ['witness'],
    lead: [['The court noticed, whispered, and noticed that it had whispered.'], ['It was the sort of change that is invisible to history and obvious to servants.'], ['Something shifted in the ruler, and everyone in the hall felt the draught.'], ['The ruler’s temper was now a matter of state.']],
    witness: { lo: ['noble/wry|A habit is a small thing. Until it is a ruler’s.', 'scribe/plain|Noted, filed, and quietly regretted.', 'peasant/wry|The ruler changed their mind. Nobody asked our opinion first.', 'merchant/cold|Whatever the ruler decides, adjust the prices.'], hi: ['noble/fear|When the ruler breaks, the whole palace walks very carefully.', 'priest/grief|I pray for the ruler each night. I pray harder lately.', 'scribe/fear|I have learned to write with a steady hand when the ruler is watching.'] },
  },
  wonder: { // magic, wonders, miracles, legends
    povs: ['witness'],
    lead: [['A small marvel passed, and the people argued whether it had happened.'], ['It was a wonder, and the people agreed on nothing except that they had seen it.'], ['A great work was done, and the world was, for a little while, more than it had been.'], ['It was the sort of thing that is written down and then disbelieved by those who were not there.']],
    witness: { lo: ['mage/awe|The old arts are not gone. They sleep in the foundations.', 'peasant/awe|I saw it with my own eyes, and I still do not believe it.', 'bard/joy|Here is a tale for the winter: one that is true, and sounds like a lie.', 'child/joy|The light went all the colours at once!'], hi: ['priest/awe|I have been waiting forty years for a sign. I did not know it would be so large.', 'scribe/awe|My pen cannot hold the whole of it. I will write down what fits.', 'mage/fear|Whatever was woken will not simply go back to sleep.', 'ruler.soft|May it endure longer than we do, and remember who built it.'] },
  },
  outlaw: { // bands, titles, hirings
    povs: ['actor', 'witness'],
    lead: [['Hunger, broken promises and a charming liar are all that is needed to make a band of outlaws.'], ['A name began to be whispered in the taverns, and the whisperers watched the doors.'], ['The brigands grew bold, and the roads grew thin.'], ['The outlaw was no longer a nuisance. He was a power.']],
    actor: { lo: ['raider/pride|We have a leader, a camp and a grudge. What more does a realm need?', 'raider/wry|Call us thieves. We call it the redistribution of travel.'], hi: ['raider/resolve|They hanged our fathers. We are the sons.', 'raider/pride|Let them send an army. We know these hills better than they know their own faces.'] },
    witness: { lo: ['merchant/fear|I pay the road toll twice now: once to the crown, and once to the dark.', 'peasant/wry|The bandits are at least honest about the robbing.'], hi: ['peasant/fear|Nobody travels at dusk any more. Nobody travels, and then nobody trades.', 'noble/rage|A brigand with a title is a crown’s oldest nightmare.'] },
  },
  dread: { // the demon sovereign, its servants, its works
    povs: ['witness'],
    lead: [['A cold wind came out of the north, and the candles guttered.'], ['The dark moved, and the people felt it in their sleep.'], ['The shadow grew, and those who looked at it did not look away in time.'], ['The sovereign’s will touched the world, and the world flinched.']],
    witness: { lo: ['peasant/fear|They say it can hear us when we say its name, so we have stopped saying it.', 'soldier/fear|I have fought beasts and men. I have never felt so small.', 'priest/fear|Pray, and keep praying, and do not look too long into the dark.'], hi: ['elder/fear|I was a child when the last one rose. I remember how long the winter lasted.', 'priest/rage|The dark has a throne, and a court, and a long memory. We must have longer ones.', 'mage/fear|There are things the books tell us not to look at. The books were right.', 'noble/fear|If it comes for us, we will not be asked what we believe.'] },
  },
  hero: { // heroes and their companions
    povs: ['witness'],
    lead: [['A stranger with a plain sword passed through, and the children followed him to the edge of the town.'], ['A name began to be spoken at hearths, and some of the speakers believed it.'], ['A deed was done that the bards will make bigger and the truth will make smaller.'], ['The hero stood against the dark, and for a moment the dark looked small.']],
    witness: { lo: ['peasant/hope|They say the hero can turn the tide. They say a lot of things.', 'bard/pride|Here is a verse I have been saving for exactly this.', 'child/awe|I want to be like that when I grow up.', 'soldier/wry|If the hero needs a spear carrier, I am free on Tuesday.'], hi: ['priest/awe|The gods have not abandoned us. They have sent us someone to blame, and someone to hope for.', 'elder/hope|I have not felt this since I was young. I could almost forget my knees.', 'noble/pride|The realm will remember who stood by the hero, and who did not.', 'ruler.soft|If the hero fails, we fail with them. May the gods give them strength.'] },
  },
  plain: {
    povs: ['witness'],
    lead: [['It passed, as most things do, with little remark.'], ['The people took note, and then went back to their work.'], ['It was a matter of some weight in the hall and little in the field.'], ['The age remembered it for a long time.']],
    witness: { lo: ['peasant/plain|It is what it is.', 'scribe/plain|Recorded, for those who care to read.'], hi: ['elder/awe|I shall remember this one.', 'scribe/awe|It was a day for the chronicles.'] },
  },
};

// ====================================================================================== war declarations
// By the cause of the war (see CAUSES in causes.js): narration, and what the declaring ruler says by temper.
export const WAR = {
  ambition: {
    leads: ['{realm} had grown restless, and its ruler had long stared across the border with hungry eyes.', 'Peace sat badly on {ruler}. Idle spears and a full treasury make for dangerous dreams.'],
    say: { fury: ['Why should {foe} hold such fields while my people go without? Let the spears answer!'], cold: ['{foe} is weak, and weakness is a gift to the strong. We take what is offered.'], soft: ['I wish it were otherwise. But a realm that does not grow will be eaten.'] },
  },
  ruler: {
    leads: ['No wrong had been done and no grievance named. It was the ruler’s own temper that marched the army out.', 'The council begged for patience. {ruler} would hear none of it.'],
    say: { fury: ['I am tired of waiting. Sound the horns!'], cold: ['Reasons are for scribes. Make ready.'], soft: ['Forgive me. I cannot sit still while this weight presses on me.'] },
  },
  hunger: {
    leads: ['The granaries of {realm} stood bare, and hungry children do not wait for diplomacy.', 'Thin from the winter, the people of {realm} looked across the border at the full barns of {foe}.'],
    say: { fury: ['Their barns are full and our children cry. Take the grain!'], cold: ['Better a war than a famine. A war can at least be won.'], soft: ['May the gods forgive me, but I will not watch my people starve.'] },
  },
  sea: {
    leads: ['The sea folk had watched keels and nets foul their waters for too long.', 'The tide carried the stink of the harbours of {foe} into every reef of {realm}.'],
    say: { fury: ['The sea remembers every insult. The harbours of {foe} will drink its answer!'], cold: ['Let them learn that the water has owners.'], soft: ['We asked them to stop. We asked many times.'] },
  },
  vengeance: {
    leads: ['The raid on {place} had raised the anger of {ruler}, and the anger would not cool. Gathering the court, the ruler named the dead aloud.', 'News of the burning of {place} reached the hall like a slap, and the hall fell silent.', 'The raids upon the people of {realm} had not been forgotten. They burned in the hall, in the market and at every widow’s hearth until {ruler} could bear it no longer.', 'Gathering the court around the wounded border, {ruler} heard the names of the dead read aloud, and the hall grew cold.'],
    say: { fury: ['Either {foe} pays the raid back in grain, or blood shall be spilled!'], cold: ['A debt unpaid breeds more debts. {foe} will pay this one, with interest.'], soft: ['I asked for justice and was given mockery. Now I ask no more.'] },
  },
  honour: {
    leads: ['An insult is a small thing until a court refuses to swallow it. {realm} could not.', 'The slight had been spoken before witnesses, and so it could not be forgotten.'],
    say: { fury: ['Let them learn what it costs to spit upon {realm}!'], cold: ['A realm that forgives one insult invites the next.'], soft: ['I would have let it pass. My people would not, and the honour of {realm} is not mine alone to spend.'] },
  },
  border: {
    leads: ['For years, farmers and shepherds had quarrelled over the same fields. Now the quarrel had grown teeth.', 'Boundary stones had been moved by night, and each spring the quarrel came back bloodier.'],
    say: { fury: ['This land is ours. We will drive them off it!'], cold: ['A border not defended is a border not owned. Mark it in iron.'], soft: ['Too many have bled for these fields already. Let this be the last time.'] },
  },
  oath: {
    leads: ['Tribute went unpaid and a vassal turned its face away, and {ruler} took it as a blow to the whole realm’s name.', 'The oath-breaking was known in every hall. To let it stand was to teach the world that sworn words weigh nothing.'],
    say: { fury: ['Oath-breakers! Drag them back to kneel!'], cold: ['A broken oath is a debt called in. I come to collect.'], soft: ['I trusted them. It grieves me that trust must be taught with swords.'] },
  },
  reclaim: {
    leads: ['The lost towns had never stopped belonging to {realm} in the hearts of its people.', 'Each year the songs of the lost towns were sung a little louder in the halls of {realm}.'],
    say: { fury: ['What was taken from us shall be taken back, stone by stone!'], cold: ['We lost those towns by weakness. We will recover them by strength.'], soft: ['Our people there have waited long enough.'] },
  },
  kin: {
    leads: ['Their own people lived under a foreign yoke, and word of it reached {realm} with every traveller.', '{ruler} could not sleep for thinking of kin who prayed to the same gods under another banner.'],
    say: { fury: ['Our blood does not kneel to strangers! Bring them home!'], cold: ['Those towns are ours by kinship. The law will follow the spear.'], soft: ['They are our own people, far from home. I cannot abandon them.'] },
  },
  faith: {
    leads: ['From a hundred altars the call went out, and a ruler who ignored it would not long be loved.', 'The priests had preached for years that the faith of {foe} was an insult to heaven.'],
    say: { fury: ['The gods demand their enemies be struck down. Let the heretics burn!'], cold: ['The temples will bless the march, and a blessing is worth ten thousand spears.'], soft: ['May the gods be merciful, for I will not be. This is their will, not mine.'] },
  },
  succession: {
    leads: ['Where a throne has no clear heir, a war is waiting for a banner.', '{ruler} laid a claim before the court, and the court, seeing the strength behind it, did not laugh.'],
    say: { fury: ['That crown is mine by right, and I will wear it or die at its gates!'], cold: ['The law is on my side. It will be on the winning side, whichever that is.'], soft: ['I do not want another’s throne. But I will not see my claim buried with the last king.'] },
  },
  ally: {
    leads: ['{realm} had pledged itself to a friend in need, and a pledge is worth nothing if it is not kept.', 'When the call for help came, {ruler} did not need to be asked twice.'],
    say: { fury: ['Strike at them and you strike at us!'], cold: ['An ally lost is a shield lost. We cannot afford it.'], soft: ['I will not be the ruler who looked away.'] },
  },
  threat: {
    leads: ['{foe} had grown too strong, and strong neighbours are like rising floods: best met at the first dyke.', 'Every envoy’s report said the same: {foe} was swallowing its neighbours, and {realm} was next.'],
    say: { fury: ['I will not wait to be eaten. Let us bite first!'], cold: ['Strike the wolf while it is thin from hunting. Once it has fed, it will not die so easily.'], soft: ['I take no joy in striking first. I like the other choice even less.'] },
  },
  usurper: {
    leads: ['The upstart realm had risen out of banditry and bloodshed, and no lawful court would call it a kingdom.', 'A crown made of stolen gold sits badly on any head, and {ruler} meant to remove it.'],
    say: { fury: ['Brigands crowned in stolen gold! Hang them from their own gates!'], cold: ['A usurper’s realm is a rumour with a flag. Let us correct the rumour.'], soft: ['There is no lawful claim here. I wish there were another way.'] },
  },
  riches: {
    leads: ['The ore under the hills of {foe} glittered in the dreams of every treasurer in {realm}.', 'Gold does strange things to the old and sensible. It made {ruler} young and reckless.'],
    say: { fury: ['Why should they sit on a mountain of silver while we count pennies?'], cold: ['Wealth held by the weak belongs to those who can hold it.'], soft: ['I am ashamed to say it, but our treasury is empty and theirs is not.'] },
  },
  brigands: {
    leads: ['Roads robbed, ships sunk, villages burned, and always the same hidden hand behind the masks.', 'The raiders’ trail led, in the end, to the doorstep of {foe}.'],
    say: { fury: ['They paid the knives that bled us! Now they will meet ours!'], cold: ['Let them call it banditry. We will call it war.'], soft: ['Too many widows. Too many empty cradles. I will have the truth of this, by the sword if I must.'] },
  },
  wrath: {
    leads: ['The beast’s fire still smoked over the ruins, and the rumour was that {foe} had set it loose.', 'A beast sent against a neighbour is a war by another name, and {ruler} meant to answer in kind.'],
    say: { fury: ['They loosed the monster upon us. Let them face worse!'], cold: ['A realm that sets beasts upon its neighbours deserves what follows.'], soft: ['Our dead cannot be undone. But they will not go unanswered.'] },
  },
  link: {
    leads: ['{realm} lay scattered like a broken necklace, and one foreign town was the clasp.', 'Roads need to run through the land, and the land in between belonged to someone else.'],
    say: { fury: ['That town cuts our realm in two. It will be ours or it will be ash!'], cold: ['A realm must be whole to be strong. That town is the missing piece.'], soft: ['I do not hate them. But we cannot be one people with a stranger’s wall between us.'] },
  },
  enclave: {
    leads: ['A foreign banner on a hill in the middle of one’s own land chafes like a stone in a shoe.', 'For years the strangers’ town had sat in the heart of {realm}, and for years no one had forgotten it.'],
    say: { fury: ['No foreign flag will fly in the heart of our land!'], cold: ['A thorn in the side is best pulled quickly.'], soft: ['I would have let them be. But they sit in the midst of us, and that cannot last.'] },
  },
  dead: {
    leads: ['The graves had opened. No grievance was spoken, because the dead do not speak in any tongue the living know.', 'They came up out of the earth at night, and they did not come to talk.'],
    say: { fury: ['The living have had their time. It is ours now.'], cold: ['The living have had their time. It is ours now.'], soft: ['The living have had their time. It is ours now.'] },
  },
  secession: {
    leads: ['A realm that lets its provinces walk away soon has no provinces left.', 'The banners of the breakaway lands hung where loyal banners had been, and {ruler} took it as a knife in the back.'],
    say: { fury: ['Traitors! Bring them back in chains!'], cold: ['A broken realm is a dead realm. They will return, willing or not.'], soft: ['These were my people. It hurts me to bring them home with swords.'] },
  },
};

// ---- additions: sub-families that use only their own words, and families for relief
Object.assign(FAMILIES, {
  'beast:den': {
    exclusive: true,
    lead: [['The pack came down from the hills at dusk, hungry and many.', 'A few pale shapes crossed the fields at night, and the dogs did not bark.'], ['The dens had been growing for years, and now the hills were spilling over.', 'The howling came from the hills first, then from the tree line, then from everywhere.'], ['The brood poured down like a black tide and did not stop at the walls.'], ['The hills emptied and the dens went quiet, and that was the worst sign of all.']],
    victim: {
      lo: ['shepherd/fear|They did not hunt like animals. They hunted like a flood.', 'shepherd/plain|I counted eyes in the dark until I could count no more.', 'peasant/fear|Our dog went under the bed, and the dog was the brave one.', 'elder/wry|In my day we only had wolves. Nobody warned us about progress.'],
      hi: ['survivor/fear|There were so many that the dark itself seemed to move.', 'child/fear|They did not stop. They did not stop. They did not stop.', 'priest/grief|We barred the temple doors and listened to them test the wood.', 'ruler.fury|Burn every den! Salt the hills! I will not feed my people to the dark!', 'ruler.cold|Dens grow where garrisons are thin. Thicken the garrisons.', 'ruler.soft|They were farmers and shepherds. I had promised them walls.'],
    },
    witness: { lo: ['traveller/plain|The tracks were as wide as a cart wheel, and I did not stay to see what made them.', 'bard/wry|I charged double for the song, as it had a monster in it.'], hi: ['general/cold|Whatever we send after the dens will need to be sent in numbers, and without hope of glory.', 'mage/awe|Dens breed what the land can no longer feed. This is the bill coming due.'] },
  },
  'court:gathering': {
    exclusive: true,
    lead: [['Fires burned all night as the tribes gathered, and every champion eyed the empty seat.', 'The drums went quiet only when the first challenger stepped into the ring.'], ['The elders sat in the ring, and the champions stood in the ring, and neither trusted the other.'], ['A gathering became a feud, and the feud became a war in the making.'], ['The tribes met over the seat, and the blood in the circle was a bad omen for the winter.']],
    witness: { lo: ['elder/wry|In my youth we settled things with a wrestling match. I see we have progressed to poison.', 'peasant/joy|There is always a feast when the tribes gather. We do not ask why.', 'soldier/pride|I will carry my champion on my shoulders, win or lose.', 'child/joy|The drums were so loud I could feel them in my teeth!'], hi: ['elder/fear|When champions fight over the seat, the whole tribe pays for the winner’s pride.', 'priest/grief|They fought in the circle, and the ground drank. It had drunk before.', 'soldier/grief|My own cousin stood in the ring against me. I do not remember who won.'] },
    actor: { lo: ['ruler.cold|A seat won in the circle is held by the circle.', 'ruler.fury|Let them challenge me again. I have strength to spare.', 'ruler.soft|I did not seek this. I will not shame it.'], hi: ['ruler.soft|I stood on the bodies of friends to reach this seat. I will make it worth them.', 'ruler.fury|Every champion who knelt will remember the weight of my hand!'] },
    povs: ['witness', 'actor'],
  },
  'court:election': {
    exclusive: true,
    lead: [['The votes were counted, and the losers did not smile.', 'The hall emptied slowly, and the hum of bargains followed the winners out.']],
    witness: { lo: ['merchant/wry|Elections are only auctions with a better class of liar.', 'peasant/plain|They tell us it was our voice. I did not hear it asked.', 'noble/cold|The count was close. Let the next one be closer to our liking.'], hi: ['elder/hope|I have voted forty times. This is the first time I thought it might matter.'] },
    actor: { lo: ['ruler.cold|The people have spoken, and I have listened to the part that agreed.', 'ruler.soft|I will try to be worthy of this.', 'ruler.fury|Let those who doubted remember who stood in the hall at the end.'], hi: ['ruler.soft|I did not expect to win. I certainly did not expect to be afraid of winning.'] },
    povs: ['witness', 'actor'],
  },
  relief: { // the dark pushed back: towns freed, hosts repelled, the sovereign fading
    povs: ['witness', 'actor'],
    lead: [['The shadow lifted a little, and people looked up for the first time in a long while.'], ['The dark loosened its grip on a town, and the bells rang for a happy reason.'], ['The host broke, the captives came home, and the whole region wept and laughed at once.'], ['Light returned to a land that had forgotten it, and the survivors did not trust it for a day.']],
    witness: {
      lo: ['peasant/joy|They are gone! They are really gone!', 'child/joy|Mama says we can play outside again.', 'priest/joy|Ring every bell, burn every candle, and sing the old hymns.', 'soldier/pride|We held the line, and the line held us.'],
      hi: ['elder/grief|I buried half my family in the dark years. I will dance for the other half.', 'priest/awe|The gods have a long memory, and, at last, a short temper.', 'scribe/hope|Let it be written that on this day the dark was pushed back, and let no one write that it would stay there.', 'noble/hope|We have a chance. We must not waste it.'],
    },
    actor: { lo: ['ruler.soft|I will not call it a victory. Call it a morning.', 'ruler.cold|The reprieve is short. Use it to build, to bury and to prepare.', 'soldier/joy|We are going home. All of us who are left.'], hi: ['ruler.fury|Let the dark remember this day, and let it never forget!', 'ruler.soft|So many names are not on the list of those who walked back. I will say them tonight.', 'general/grief|They will call it a triumph. I will call it a debt.'] },
  },
});

// ====================================================================================== reactions that fit any event
// {what} names the event ("the flood", "the new tax"); {What} is the same with a capital. A spoken line is built from
// one of these when a kind of record has few lines of its own, so the same sentence is rarely heard twice.
export const TEMPLATES = {
  grief: ['I will carry {what} with me to my grave.', 'No one told us {what} would take so much.', 'I still hear {what} when the house is quiet.', 'There are things {what} took that I will never name aloud.', 'We will measure every year from {what} now.', 'They will write of {what}. They will not write what it cost us.', 'Do not speak to me of {what} tonight.', 'I cannot find words for {what}, only the empty places it left.', 'My hands still shake when I think of {what}.', 'I thought I had cried it all out, and then {what} came.', 'Whatever comes after, it will be the year of {what}.'],
  rage: ['Someone will answer for {what}.', 'I will not forget {what}, and I will not forgive it.', '{What} was no accident, whatever the scribes say.', 'Curse {what}, and curse those who let it happen!', 'Do not tell me to be calm about {what}.', 'I will remember {what} on the day I have the power to repay it.', 'Let {what} be the last time we are made to swallow our anger.', 'I have no more patience for {what} and the fools who allowed it.', 'If {what} was meant to break us, it has done the opposite.', 'Every one of us will remember {what}, and every one of us will have a reckoning.'],
  fear: ['I dream of {what}, and I wake before it ends.', 'If {what} comes again, I will not wait to see it.', 'Everyone whispers of {what} now. Nobody says it loudly.', '{What} has taught me how thin everything is.', 'I bar the door at night now, because of {what}.', 'They told us {what} could not happen. They were wrong.', 'I look at the horizon differently since {what}.', 'The children ask about {what}, and I have no answer that does not frighten me.', 'There is a quiet after {what} that is worse than the noise.', 'I keep a bundle by the door now, in case {what} returns.'],
  awe: ['I never thought I would live to see {what}.', '{What} was greater than any story I was told.', 'Tell your children about {what}, and tell them you were there.', '{What} made me feel very small, and oddly glad of it.', 'I do not have the words for {what}. I suspect no one does.', 'I will tell this story about {what} until nobody believes me.', 'For a moment during {what}, the whole world held its breath.', 'There are days that are only days, and then there is {what}.', 'The old ones will say {what} was unlike anything they knew.'],
  pride: ['Let them sing of {what} in every hall!', '{What} was ours, and no one can take that.', 'We did not flinch at {what}. Remember that.', 'Tell the others how we handled {what}.', 'I would stand through {what} again, with the same people beside me.', 'We will tell our grandchildren about {what}, and they will pretend to be bored.', '{What} proved what we are made of.', 'Let the realm remember how it carried itself in {what}.', 'Nobody will say we were small in {what}.'],
  joy: ['{What}! Who would have thought!', 'Bring out the good wine for {what}!', 'I will remember {what} until I am old and boring about it.', 'My heart has been lighter since {what}.', '{What} has made the whole street smile.', 'I laughed during {what}, and I was not the only one.', 'There will be dancing tonight, because of {what}.', 'The children have talked of nothing but {what} all week!'],
  wry: ['Ah, {what}. The sort of thing the chroniclers will exaggerate.', 'I am told {what} is for our own good. I have been told that before.', '{What} was either a very good idea or a very expensive mistake. Ask me in ten years.', 'Everybody has an opinion about {what}, and everybody is wrong.', 'They call {what} a turning point. I call it Tuesday.', 'In my day {what} would have been a scandal. Now it is merely news.', 'The gods have a sense of humour, and {what} is its latest evidence.', 'I would complain about {what}, but nobody has asked me to.', 'If {what} was meant to be subtle, it has failed.'],
  resolve: ['We will outlast {what}, as we outlasted everything else.', 'Let {what} make us harder, not smaller.', 'Whatever {what} brings, we will meet it standing.', '{What} will not be the end of us. I will see to that.', 'Remember {what}, and let it teach us.', 'We have {what} behind us. We have work in front.', 'I did not choose {what}. I choose what comes after it.', 'If {what} wanted us on our knees, it should have worked harder.'],
  hope: ['Perhaps {what} is the beginning of something better.', 'I let myself hope after {what}, and it did not hurt.', 'If {what} can happen, so can better things.', 'Let {what} be the start of kinder years.', 'I have heard worse than {what}. I have heard much worse and been wrong.', 'There is something in {what} that makes me think we might yet be all right.', 'Even after {what}, I think the world has a few good days left.'],
  shame: ['I am not proud of how I behaved during {what}.', 'I would give a great deal to undo {what}.', 'We should have done more about {what}, and we know it.', '{What} will be on my conscience as long as I live.', 'None of us come out of {what} looking well.', 'If anyone asks about {what}, I will say I was elsewhere.', 'I have a long list of things I might have done about {what}.'],
  cold: ['{What} changes the arithmetic. Adjust accordingly.', 'Note {what}, weigh it, and move on.', 'We will use {what}, whatever else it was.', '{What} is a fact. Facts are for working with.', 'I have no feelings about {what}. I have a ledger.', 'The realm will survive {what}. It will not enjoy it.', 'Let us understand {what} before we judge it.', '{What} is an opportunity for someone, and I intend to be that someone.'],
  plain: ['So {what} came, and so it went.', 'People will talk of {what} for a season.', '{What} is done, and there is bread to bake.', '{What} will be in the records. The rest is up to the people.', 'Who could have known {what} would matter so much?', 'I suppose {what} was inevitable. Most things are, afterward.', 'Well, {what} has happened. Now what?'],
};
// a ruler's temper without a named tone
export const MOOD_TONE = { fury: 'rage', cold: 'cold', soft: 'grief' };
// narration that fits any event, by size
export const LEAD_TEMPLATES = [
  ['Few outside the district would remember {what}.', '{What} drew a shrug in the capital and a sigh in the village.', 'It was only {what}, as the saying went, but it took the afternoon.', '{What} came and went, leaving a few stories and some mud.', 'The year barely marked {what}, though a few people did.'],
  ['{What} was spoken of in every market for a season.', 'People argued about {what} until the candles burned down.', '{What} gave the taverns something to say for weeks.', 'No one could say they had not heard of {what}.', 'The scribes made a note of {what}, and underlined it.', '{What} was the talk of the realm, and not all of it was kind.'],
  ['{What} was the kind of thing a generation recalls by where it stood when it happened.', 'The realm would not be quite the same after {what}.', '{What} left a mark that no harvest could cover.', 'Long afterward, old men would date their lives from {what}.', '{What} was heavy news, and it came in heavy hours.', 'Even those who were far away felt the weight of {what}.'],
  ['{What} divided the age into before and after.', 'Nothing in living memory prepared the realm for {what}.', 'The chroniclers ran short of words for {what}, and then of ink.', '{What} was told and retold, and each telling was bigger and no less true.', 'In the years to come, {what} would be a name that mothers used to quiet children.', 'When {what} was done, the world seemed a little older.'],
];

// what a declaring ruler may say whatever the cause, by temper; mixed with the lines of the cause itself
export const WAR_GENERIC = {
  fury: ['Sharpen every blade in the realm. We march at first light!', 'Let the drums be heard in every village!', 'I have waited long enough. Now they will learn what waiting costs!', 'Let no one say I did not warn them.', 'Send word to the smiths: I want iron until the forges run dry!', 'They will hear our horns before they see our banners!', 'Raise the standards! Let every coward in the realm find out whether he is one!'],
  cold: ['The arrangements have been made. Nothing remains but the timing.', 'I have weighed this longer than anyone knows. I will not weigh it again.', 'Gold, grain and iron. We have enough of all three, and not a year more.', 'We will be efficient. That is all the mercy a war permits.', 'Every war ends. This one will end in our favour.', 'See that the granaries are full, the roads clear and the heralds silent.', 'It is a matter of arithmetic. I have done the sums.'],
  soft: ['I would give half the realm for another way. There is none.', 'May those who must fight come home, and those who must not never learn how it felt.', 'I have written the order three times, and torn it up twice.', 'The gods will judge me for this, and they will be right to.', 'I sign this with a heavy hand.', 'Tell the mothers of the realm I am sorry, and that I will say so again at every funeral.', 'There is no victory in this that I will be able to enjoy.'],
};

// ====================================================================================== personal voices
// A speaker may be a ruler, a hero or the demon sovereign. Their line can name what it needs, after the role:
//   'ruler.proud.strained/shame|...'  speaks only if the ruler is proud AND strained
//   'hero.vengeful/rage|...'          a hero who is vengeful
//   'sovereign.wrath|...'             a sovereign of the sin Wrath
// What can be named (tags):
//   ruler: its temper (fury, cold, soft), every trait, its mood (steady warlike guarded devout builder revel purge broken),
//          its creed, strained (much stress), old, young
//   hero: its nature (liberator junkie romancer honour chaotic ruthless idealist cautious), belief (god justice glory
//         coin freedom kin), every hero trait, its situation (rising captive fallen victor), renowned, novice, alone, allied
//   sovereign: its sin (pride sloth lust envy wrath greed gluttony)
// A line that names more of the speaker is likelier to be heard than one that names nothing.

// the feelings a personality leans toward (used to colour the lines built from templates)
export const PERSONA_TONES = {
  wrathful: ['rage'], bloodthirsty: ['rage', 'pride'], tyrant: ['rage', 'cold'], cruel: ['cold'], proud: ['pride', 'rage'], brave: ['pride', 'resolve'], maniac: ['awe', 'rage'], insecure: ['shame', 'rage'],
  merciful: ['grief', 'hope'], timid: ['fear'], melancholic: ['grief'], pious: ['awe', 'hope'], idealist: ['hope', 'resolve'], generous: ['joy', 'hope'], doddering: ['plain', 'grief'], temperate: ['plain', 'resolve'],
  cunning: ['cold', 'wry'], shrewd: ['cold', 'wry'], greedy: ['cold'], ambitious: ['pride', 'cold'], cautious: ['fear', 'cold'], wise: ['cold', 'resolve'], patient: ['resolve'], just: ['resolve', 'cold'], paranoid: ['fear'], thrifty: ['cold'], stubborn: ['resolve', 'rage'], diligent: ['resolve'],
  alcoholic: ['wry', 'shame'], philanderer: ['wry', 'joy'], incompetent: ['shame', 'fear'], slothful: ['wry', 'plain'], spendthrift: ['joy', 'wry'], gullible: ['hope', 'fear'], charismatic: ['joy', 'pride'], reclusive: ['plain', 'grief'],
  warlike: ['pride', 'rage'], guarded: ['fear', 'cold'], devout: ['awe', 'hope'], purge: ['fear', 'rage'], revel: ['joy', 'wry'], broken: ['grief', 'fear'], builder: ['pride', 'hope'],
  steadfast: ['resolve'], vengeful: ['rage'], haunted: ['grief', 'shame'], resolute: ['resolve'], lonewolf: ['cold'], despairing: ['grief', 'fear'], merciless: ['cold', 'rage'], tempered: ['resolve', 'cold'], tainted: ['fear', 'shame'], withdrawn: ['grief', 'plain'],
  pragmatic: ['cold', 'wry'], devoted: ['hope', 'joy'], reckless: ['pride', 'joy'], legendary: ['pride', 'awe'], saintly: ['hope', 'awe'], cynical: ['wry', 'cold'], tyrannical: ['rage', 'cold'], hopeful: ['hope', 'joy'], hardened: ['cold'], secretive: ['cold'], oathbound: ['resolve'],
  junkie: ['joy', 'pride'], romancer: ['joy', 'hope'], honour: ['resolve'], chaotic: ['wry', 'joy'], ruthless: ['cold'], liberator: ['resolve', 'hope'],
  pride: ['pride', 'cold'], greed: ['cold', 'joy'], wrath: ['rage'], envy: ['shame', 'rage'], lust: ['joy', 'awe'], gluttony: ['joy'], sloth: ['plain', 'wry'],
};
// what feelings fit an event whose whole nature is bad or good (the others fit any)
export const VALENCE = {
  grim: new Set(['grief', 'rage', 'fear', 'shame', 'cold', 'resolve', 'plain']), // a ruin, a loss, a curse: nothing awed, glad or hopeful
  neg: new Set(['grief', 'rage', 'fear', 'shame', 'cold', 'resolve', 'plain', 'awe', 'hope']),
  pos: new Set(['joy', 'hope', 'pride', 'awe', 'cold', 'resolve', 'wry', 'plain']),
};
export const FAMILY_VALENCE = { 'hero:epic-grim': 'grim', 'hero:epic-fallen': 'grim', 'hero:death': 'grim', 'hero:fallen': 'grim', 'hero:defeat': 'grim', 'hero:captive': 'grim', 'hero:epic-bright': 'pos', 'hero:triumph': 'pos', disaster: 'neg', beast: 'neg', unrest: 'neg', burden: 'neg', bondage: 'neg', fall: 'neg', dread: 'neg', 'hero:loss': 'neg', relief: 'pos', boon: 'pos', friendly: 'pos', settle: 'pos', rise: 'pos', 'hero:love': 'pos', 'hero:end': 'pos' };

// how a ruler in a state carries a line, when the line names no feeling
export const STATE_SAYS = {
  broken: ['said hollowly', 'said, looking at no one', 'said, in a voice nearly gone'],
  revel: ['said, cup in hand', 'laughed', 'said, lounging'],
  devout: ['said, eyes raised', 'said, a hand on the holy book', 'prayed aloud'],
  purge: ['hissed', 'said, eyes narrowed', 'said, glancing at the doors'],
  warlike: ['barked', 'said, a hand on the sword-hilt', 'said, already pacing'],
  guarded: ['said carefully', 'murmured', 'said, glancing at the walls'],
  strained: ['said wearily', 'said, rubbing tired eyes', 'said, voice rough'],
};

const mergeLines = (key, slot, bucket, lines) => {
  const f = (FAMILIES[key] ||= {});
  const s = (f[slot] ||= {});
  s[bucket] = [...(s[bucket] || []), ...lines];
};

// ---- rulers in the old families: what each personality and state adds --------------------------------------------------
const R = (k, slot, lo, hi) => { if (lo.length) mergeLines(k, slot, 'lo', lo); if (hi.length) mergeLines(k, slot, 'hi', hi); };
R('war', 'victim',
  ['ruler.brave/pride|Let them cross the border. I will meet them at the ford myself.', 'ruler.timid/fear|Send word to every ally. Send it twice. Send it now.', 'ruler.cautious/fear|We need walls, and we need them in a month. Pull every mason from every field.', 'ruler.paranoid/fear|I warned them. I warned them all. Someone opened the gate to this.', 'ruler.proud/rage|I will not parley with a banner that insults my own.', 'ruler.revel/wry|War? In this weather? How rude.', 'ruler.pious/awe|The gods have tested us before. Tonight the temples will be open until dawn.'],
  ['ruler.broken/grief|I cannot, I cannot do this again. Someone else must be asked.', 'ruler.devout/hope|We have prayed, and fasted, and paid the priests. Now we will see which was wise.', 'ruler.stubborn/rage|I will not give them an inch of my country, or a word of apology.', 'ruler.merciful/grief|The ones who will die in this are the ones who never wanted it.', 'ruler.guarded/cold|I have waited for this day for years. I am, at least, ready.', 'ruler.wise/cold|Every war is a debt. Let us make sure that this one is paid by them.', 'ruler.tyrant/rage|Conscript every man who can lift a spear, and fetch the ones who cannot!']);
R('battle', 'victim',
  ['ruler.wrathful/rage|I will have the head of whoever gave that order. Mine, if I must.', 'ruler.timid/fear|Fall back. Fall back to the river. Fall back further.', 'ruler.incompetent/shame|It seemed such a good plan on the map.', 'ruler.paranoid/fear|The scouts lied. They have been paid. All of them.', 'ruler.stubborn/rage|We will fight on. I do not retreat, and I do not repeat myself.'],
  ['ruler.broken/grief|I have nothing left to send them, and they have nothing left to send me but letters.', 'ruler.pious/grief|Why did the gods look away? What have I left undone?', 'ruler.brave/shame|I should have been in the line. A ruler who sends others and stays behind is a ruler in name only.', 'ruler.merciful/grief|Write to every family myself. Every one.', 'ruler.greedy/cold|Count the cost of the dead, the horses and the armour. Then tell me whether peace is cheaper.']);
R('battle', 'actor',
  ['ruler.brave/pride|I was in the front rank when the line broke. Ask any of them.', 'ruler.proud/pride|Let them write it down: the field was ours by midday.', 'ruler.greedy/cold|The camp is ours. See that the spoils are counted before they are divided.', 'ruler.cruel/cold|Let the wounded of the enemy lie where they fell. They will tell the story better that way.', 'ruler.revel/joy|Wine for everyone! A victory deserves a headache!'],
  ['ruler.merciful/grief|Do not cheer. Carry their wounded as you carry ours.', 'ruler.pious/awe|The gods were with us today. I will not forget to pay them.', 'ruler.bloodthirsty/pride|Let the crows eat well. They have earned it.', 'ruler.wise/cold|We won the field. Let us see whether we can hold the road behind it.', 'ruler.broken/grief|A victory? Look at them. Look at all of them.']);
R('raid', 'victim',
  [],
  ['ruler.proud/rage|They dared to put a torch to my towns. Let the whole world see what answers.', 'ruler.timid/fear|Reinforce every gate. Reinforce the gates behind the gates.', 'ruler.merciful/grief|Rebuild the homes first. Judge the raiders later.', 'ruler.greedy/cold|They took forty cartloads. I want the figure, the names and the price of the repairs.', 'ruler.paranoid/fear|They knew the road. They knew the watch. Someone sold us.']);
R('disaster', 'victim',
  [],
  ['ruler.pious/grief|Is this a judgement? Then tell me my sin, and let the people be spared.', 'ruler.greedy/cold|Count what the realm has lost in coin. We will need to borrow, and I will need the figure.', 'ruler.generous/grief|Open my own stores. Whatever the treasury says, no one starves in my name.', 'ruler.timid/fear|What if it comes again? What if it comes while I am asleep?', 'ruler.tyrant/rage|Work the survivors in shifts. There is no time to mourn while there is rebuilding to do.', 'ruler.wise/cold|Disasters are teachers. Let us attend to the lesson before the grief.', 'ruler.broken/grief|I was not made for this. No one is.', 'ruler.stubborn/resolve|We rebuild on the same ground, with stronger walls. That is my answer to the gods.']);
R('peace', 'actor',
  ['ruler.greedy/cold|The reparations clause is the part I value most.', 'ruler.generous/hope|Let the beaten keep their dignity. It is cheap, and it buys a good deal.', 'ruler.proud/pride|Let them come to my hall, and kneel on the stone where my fathers knelt.'],
  ['ruler.merciful/hope|I will not be remembered for the field. I will be remembered for the terms.', 'ruler.bloodthirsty/cold|It is a pity to stop. Another year, and there would have been nothing to hold them.', 'ruler.broken/grief|I have outlived the war and not the cost of it.', 'ruler.pious/awe|Peace is a gift of the gods. I will not waste it.']);
R('peace', 'victim',
  ['ruler.proud/rage|I signed with my teeth clenched. They will find the signature is not the end of me.'],
  ['ruler.timid/hope|At least it is over. At least it is over.', 'ruler.revel/wry|Well, that was exhausting. Let us never speak of it, and feast on it for a month.', 'ruler.melancholic/grief|I lost a war. I think I lost something else, and cannot say what.']);
R('burden', 'actor',
  ['ruler.greedy/cold|The treasury must be full, or the treasury is a liar.', 'ruler.generous/shame|I raised the dues because I gave too much. I am the foolish one, not the people.', 'ruler.spendthrift/wry|I will cut the next feast. I promise. Probably.'],
  ['ruler.tyrant/rage|They will pay, and they will thank me for the privilege.', 'ruler.just/cold|A tax is fair only if it is hated equally by the rich.', 'ruler.broken/grief|I did this to them. Every empty cupboard in the realm is on my account.', 'ruler.incompetent/shame|Someone told me it would be enough. It was not enough.']);
R('unrest', 'victim',
  [],
  ['ruler.tyrant/rage|I will strike down every one of them and make the cobblestones red!', 'ruler.merciful/grief|Open the granaries. Open them tonight. Then we will talk.', 'ruler.paranoid/fear|I knew it. I knew it. They have been plotting for years.', 'ruler.just/cold|They have grievances, and some are just. Hear them, then hang the ones who burned the market.', 'ruler.timid/fear|Send for help. Send for anyone. Lock the palace gates.', 'ruler.stubborn/rage|I have never given way to a mob, and I will not begin with this one.', 'ruler.broken/grief|Perhaps they are right. Perhaps they are all right.']);
R('court', 'actor',
  ['ruler.old/plain|I have waited too long for my own rest. Let the young carry it.', 'ruler.young/fear|They are all watching. Are they hoping I fail?', 'ruler.ambitious/pride|I have waited a long time for this chair, and I mean to make it count.'],
  ['ruler.pious/awe|The gods have placed this weight on me. Let me bear it without complaint.', 'ruler.timid/fear|I am not ready. I am not ready, and the coronation is tomorrow.', 'ruler.cruel/cold|Those who laughed in the corridor will find the court less amusing now.', 'ruler.wise/cold|I will listen for a year before I command for a day.', 'ruler.melancholic/grief|I wanted the crown, once. I would give it back for one more conversation with the dead.', 'ruler.just/resolve|The law will be the same for the throne and the ditch-digger. That is my first act.']);

// ---- court: the ruler speaks of what has happened to them ---------------------------------------------------------------
FAMILIES['gossip:breakdown'] = {
  exclusive: true,
  lead: [['The ruler’s door stayed shut for three days, and the servants spoke in whispers.'], ['The strain had been building for years, and it broke where no one was looking.'], ['The court learned the ruler was only a person, and did not like the lesson.'], ['The ruler broke, and the whole realm felt its crown tilt.']],
  actor: {
    lo: ['ruler/grief|I have given everything to this seat. There is nothing left of me but the seat.', 'ruler/fear|Do not let them see me like this.', 'ruler.proud/shame|A ruler does not weep. Close the doors.', 'ruler.brave/shame|I faced armies. I did not think a ledger would break me.', 'ruler.timid/fear|I knew I could not bear it. I said so. No one listened.', 'ruler.alcoholic/shame|Bring wine. No. Do not bring wine. Bring me a chair.'],
    hi: ['ruler.pious/hope|The gods will carry what I cannot. I have to believe that.', 'ruler.tyrant/rage|Everyone, out! Everyone!', 'ruler.melancholic/grief|It was always going to find me.', 'ruler.wise/cold|I misjudged my own limits. Let that be recorded as a lesson.', 'ruler.stubborn/rage|I will not rest. I will not. I will not.', 'ruler.paranoid/fear|Who did this to me? Someone put something in the wine.', 'ruler.merciful/grief|I could not save them all. I tried to, and it broke me.', 'ruler.broken/grief|Let someone else decide. Let someone else decide anything.'],
  },
  witness: { lo: ['noble/fear|The ruler locked the door for three days. We heard nothing.', 'scribe/grief|I have never seen the chamberlain cry before.', 'peasant/wry|The ruler is unwell. The taxes, I notice, are not.'], hi: ['priest/grief|I sat outside the door and prayed. I did not know to whom.', 'noble/fear|If the crown cannot hold the ruler, the ruler cannot hold the realm.', 'elder/grief|I knew their mother. She would have wept to see it.'] },
  povs: ['actor', 'witness'],
};
FAMILIES['gossip:decision'] = {
  lead: [['The ruler decided, and the court rearranged itself by evening.'], ['A decree went out, and the people learned what the ruler was made of.'], ['It was a decision that would be argued over for years.'], ['The ruler chose, and the realm’s road bent a little.']],
  actor: {
    lo: ['ruler/resolve|It is decided. Let it be done.', 'ruler.just/cold|The law is not a servant of the crown. I mean to prove it.', 'ruler.greedy/cold|Every decision is a ledger entry. This one pays.', 'ruler.pious/awe|The gods have shown me a way. I follow.', 'ruler.wise/cold|Decide slowly, act once.', 'ruler.diligent/resolve|I read every petition. This one earned its answer.', 'ruler.slothful/wry|It is done. Do not trouble me with the details.', 'ruler.brave/pride|Fortune favours the swift. I intend to be swift.', 'ruler.revel/joy|Decisions! After the feast, my friends!', 'ruler.alcoholic/wry|Best decision I ever made, I think. Pour me another.'],
    hi: ['ruler.paranoid/fear|They will say I acted from fear. I act from knowledge.', 'ruler.incompetent/shame|I did what the advisers said. I hope they were right.', 'ruler.maniac/awe|The stars told me. The stars have never lied to me.', 'ruler.timid/fear|If I had waited, I would have lost my nerve. So I did not wait.', 'ruler.broken/grief|It seemed to matter more, once. Let them have what they want.', 'ruler.tyrant/rage|It is my will. That is the only reason the law requires.', 'ruler.merciful/hope|I chose the kinder road. I pray that it is not the longer one.'],
  },
  witness: { lo: ['noble/wry|The ruler decided. We will see by spring whether it was wisdom.', 'merchant/cold|Whatever the decree, adjust the prices.', 'peasant/wry|The ruler thinks, and we pay for the thinking.', 'scribe/plain|The decree is entered. Appeals may be made to the ruler, who will not read them.'], hi: ['noble/fear|When the ruler decides in that mood, the court holds its breath.', 'priest/hope|May the gods guide the ruler’s hand, since no one else can.', 'elder/wry|I have seen eight decrees like it. Seven were repealed.'] },
  povs: ['actor', 'witness'],
};
FAMILIES['gossip:trait'] = {
  lead: [['It was the sort of change that is invisible to history and obvious to servants.'], ['Something shifted in the ruler, and everyone in the hall felt the draught.'], ['The ruler’s temper became a matter of state.'], ['The realm learned that its ruler was no longer quite the one it had crowned.']],
  actor: {
    lo: ['ruler/wry|People change. Rulers, it seems, are people.', 'ruler/hope|Perhaps I am changing for the better.', 'ruler/shame|It is true. I cannot argue.', 'ruler.proud/rage|I do not change. I merely reveal.', 'ruler.alcoholic/shame|I will stop. I say it every time.', 'ruler.wise/resolve|A ruler who cannot see themselves changing is a ruler who is already lost.', 'ruler.timid/fear|Am I stronger, or have I just run out of ways to be afraid?', 'ruler.melancholic/grief|The years have a way of rubbing off the edges, and the middle with them.'],
    hi: ['ruler/grief|I look in the glass and I cannot say when it happened.', 'ruler.strained/fear|I am coming undone, and everyone can see.', 'ruler.pious/awe|The gods have been at work in me. I did not ask them to be gentle.'],
  },
  witness: { lo: ['noble/wry|A habit is a small thing. Until it is a ruler’s.', 'scribe/plain|Noted, filed, and quietly regretted.', 'noble/plain|They are different since the winter. We have all noticed.'], hi: ['noble/fear|When the ruler changes, the whole palace walks very carefully.', 'priest/grief|I pray for the ruler each night. I pray harder lately.'] },
  povs: ['actor', 'witness'],
};
FAMILIES['gossip:epithet'] = {
  exclusive: true,
  lead: [['The court found a new name for the ruler, and used it behind a hand.'], ['A name was whispered in the market, and the market liked it.'], ['The people named their ruler, and the name stuck like mud.'], ['History reaches for a name before it reaches for the facts, and this one stuck.']],
  actor: {
    lo: ['ruler.proud/pride|Let it be carved on the gates.', 'ruler.insecure/shame|Do they mock me? They mock me.', 'ruler.cruel/cold|Let them fear the name.', 'ruler.merciful/shame|I do not deserve it, but I will try.', 'ruler.revel/joy|The name has a nice sound. I will have it embroidered.', 'ruler.wise/wry|A nickname is the people’s verdict. I can accept it, and I can appeal it.'],
    hi: ['ruler.broken/grief|Let them call me what they like. I have heard worse in my own head.', 'ruler.tyrant/rage|Whoever said it first will answer for it!', 'ruler.brave/pride|A name earned is a name worth bearing.', 'ruler.melancholic/grief|It is accurate, which is what makes it unbearable.'],
  },
  witness: { lo: ['peasant/wry|They gave the ruler a new name. We still call them by the old.', 'bard/joy|A name like that is a gift to a poet.', 'noble/cold|The nickname will outlive the ruler. Make certain it is the right one.'], hi: ['scribe/awe|Some names are given. Some are earned. The best are both.', 'elder/grief|They gave my grandfather a name like that. It was on his gravestone.'] },
  povs: ['actor', 'witness'],
};

// ---- heroes: first person, by nature, belief, traits and situation -------------------------------------------------------
const heroSet = (name, lead, lo, hi, witLo, witHi) => {
  FAMILIES[`hero:${name}`] = { lead, actor: { lo, hi }, witness: { lo: witLo, hi: witHi }, povs: ['actor', 'witness'] };
};
heroSet('deed',
  [['A hero passed through, and the town woke the next day a little more certain of itself.'], ['A deed was done on the road, and the people told it twice before supper.'], ['The hero’s name went ahead of them down the road.'], ['The legend added a verse, and the singers argued about the rhyme.']],
  ['hero/plain|One more road, one more town. I keep count so I do not forget why.', 'hero/wry|They call it a quest. I call it Tuesday with worse food.', 'hero/resolve|There is work here. I will do it before I sleep.', 'hero/hope|Every village that stands is a verse in the song. I would like to hear more of it.', 'hero.vengeful/rage|Someone paid for this ground. I mean to collect from the one who made them pay.', 'hero.haunted/grief|I keep seeing the faces of those I did not save. Today I saved a few. It does not erase the others.', 'hero.despairing/grief|What does one more town matter? The dark has all the time in the world.', 'hero.merciful/hope|I let them go. Someone must leave this place with a better story.', 'hero.merciless/cold|No one will say I left a threat alive in that village.', 'hero.reckless/pride|The odds were poor! That is why I went!', 'hero.cynical/wry|The people cheered. The same people will charge me double for the inn.', 'hero.hopeful/hope|The world can be mended. I have seen it mended, a village at a time.', 'hero.pragmatic/cold|I did what the day demanded. Judge it by the village that still stands.', 'hero.lonewolf/cold|I travel alone because I cannot bury anyone else.', 'hero.junkie/joy|Another fight, another story! I could do this all year!', 'hero.romancer/joy|The innkeeper’s daughter wept when I left. I think that was a victory too.', 'hero.honour/resolve|A promise made is a road taken. I took it.', 'hero.liberator/resolve|Open the doors. They are free. That is all the pay I ask.', 'hero.cautious/fear|We were lucky. Lucky is not a plan, and I will make one before the next town.', 'hero.chaotic/wry|I had a plan. The plan left early.', 'hero.coin/wry|Fine, heroics are good. The reward is better.', 'hero.glory/pride|Let the bards get this one right.', 'hero.freedom/resolve|No crown above them, dark or bright.', 'hero.novice/fear|I am still learning to tell bravery from stupidity. Today I could not.', 'hero.alone/plain|It is quieter, doing this by myself. I am not sure I like how quiet.'],
  ['hero/grief|I won the day, and the day cost someone. It always does.', 'hero/awe|I did not believe the stories of heroes. I am still not certain I am one.', 'hero/resolve|I will not stop at one town. I will not stop at a hundred.', 'hero.legendary/pride|They know my name before I enter the gates now. It makes the work easier and the nights longer.', 'hero.saintly/hope|I prayed. The road answered with a few good people. It is enough.', 'hero.devoted/hope|Whatever I do, I do it for the ones waiting at home.', 'hero.oathbound/resolve|I swore it would end with me or in me. It has not ended yet.', 'hero.kin/grief|Every village I save has someone’s family in it. I think of my own.', 'hero.justice/cold|The wicked were answered. That is all justice asks.', 'hero.god/awe|The god’s hand was on this one. I felt it.', 'hero.idealist/hope|Every town saved proves it can be done.', 'hero.ruthless/cold|Mercy would have cost more lives than steel did.', 'hero.renowned/shame|They cheer. If they knew what I did to win, they would not.', 'hero.tainted/fear|The power came easily. That is what frightens me about it.'],
  ['peasant/hope|The hero slept in our barn. The children have not stopped talking about it.', 'merchant/wry|A hero is good for trade. A hero’s enemies are worse for it.', 'soldier/pride|I carried the hero’s pack for a day. I will mention it often.', 'child/awe|The hero let me hold the sword. It was heavy!'],
  ['priest/awe|I watched the hero kneel, and I did not know whether it was prayer or exhaustion.', 'elder/hope|I have not seen this much hope in the valley since I was young.', 'noble/pride|The realm will remember who stood by the hero, and who did not.', 'bard/awe|I will make a song of it. It will be inadequate.']);
heroSet('call',
  [['A child of an ordinary house was marked, and the house did not sleep.'], ['The sign appeared at dawn, and the whole village argued about what it meant.'], ['The gods chose, and the choice was not asked of the chosen.'], ['A hero was named, and the realm let out a breath it had been holding for years.']],
  ['hero/fear|A voice in the fire, a sign on my hand. I did not ask for this.', 'hero/awe|They say the gods have chosen me. The gods did not ask what I thought.', 'hero/resolve|If I am chosen, then let me be worth the choosing.', 'hero.romancer/joy|A chosen one, they say! Do chosen ones get free wine?', 'hero.cautious/fear|I need time. A year. Ten. The dark does not wait, so I will not get ten.', 'hero.vengeful/rage|The dark took my own. Now it has made me a weapon. Fine.', 'hero.junkie/joy|Finally! A reason to fight that is bigger than a bar brawl!', 'hero.honour/resolve|I am called. I will answer.', 'hero.idealist/hope|There is a purpose to all this. I felt it, clear as a bell.', 'hero.ruthless/cold|Power given is power taken. I will use it as I must.', 'hero.chaotic/wry|The gods have a sense of humour. I hope it is mine.', 'hero.liberator/resolve|If it means freeing even one town, I will go.', 'hero.coin/wry|Is there a stipend? Someone should ask whether there is a stipend.', 'hero.kin/fear|Who will tend the house? Who will look after Mother?'],
  ['hero/fear|I felt the whole weight of it settle on me, and I did not know whether to kneel or to run.', 'hero/resolve|I was no one yesterday. Today the dark knows my name.', 'hero.devoted/grief|I said goodbye at the gate. I did not say it well.', 'hero.glory/pride|They will sing about this day. I mean to deserve the song.', 'hero.god/awe|The sign burned my palm, and I have never felt so loved or so afraid.', 'hero.justice/cold|The wicked do not know I am coming. They will.'],
  ['peasant/hope|They say a child of our valley has been marked. I knew her mother.', 'elder/fear|The gods do not choose without a reason. I wish I knew theirs.', 'priest/awe|I have waited my whole life for a sign. It came to someone else, and I am glad of it.', 'child/awe|I saw the light on their hand! It was gold!'],
  ['noble/hope|The realm has a champion. Let us see to it that the champion lives.', 'priest/joy|Ring the bells! The gods have not forgotten us!', 'general/cold|One hero is not an army. See that the hero is not alone.', 'scribe/awe|It is written in the old books. I had always thought it a metaphor.']);
heroSet('war',
  [['The hero went up against the dark, and the whole land held its breath.'], ['Steel met shadow on the sovereign’s doorstep.'], ['It was the kind of fight the old songs promised and the old songs lied about.'], ['The dark and the hero met, and the world was not large enough to look away.']],
  ['hero/resolve|I have come a long way to look the dark in the eye.', 'hero/fear|If I fall, tell them I did not run.', 'hero/grief|Too many friends stand behind me in my mind.', 'hero.despairing/grief|If this is where it ends, then it ends. I am almost relieved.', 'hero.vengeful/rage|You took everything. I took the road. We meet at last.', 'hero.merciful/hope|Even now, step back, and live.', 'hero.reckless/joy|Let us dance, you and I!', 'hero.cautious/fear|Every plan I made says do not do this. I am doing it anyway.', 'hero.lonewolf/cold|No one else will fall for this.', 'hero.devoted/hope|I fight for the ones waiting. That is the whole of my courage.', 'hero.alone/fear|There is no one at my back.', 'hero.renowned/pride|They are watching. Let them watch.', 'hero.junkie/joy|At last! A worthy opponent!', 'hero.honour/resolve|I gave my word. Come and see what it weighs.'],
  ['hero/resolve|I am the last thing between you and everything I love.', 'hero/awe|The air itself bends around the dark. And still I stand.', 'hero.legendary/pride|Let the world see what the stories were about!', 'hero.oathbound/resolve|I swore it would end here. Here it ends.', 'hero.tainted/fear|I can feel it answering. God help me, I can feel it answering.', 'hero.saintly/hope|Whatever comes, I will meet it with an open hand.', 'hero.merciless/cold|You will not walk away from this. No one will.', 'hero.broken/grief|It does not matter. It has never mattered. I will do it anyway.', 'hero.hopeful/hope|One blow at a time. That is how the world gets saved.'],
  ['soldier/fear|We heard the clash from the walls. Then we heard nothing.', 'priest/awe|We prayed all night. The sky was the colour of a bruise.', 'peasant/hope|Whatever happens up there, they went. That is already more than I did.', 'bard/awe|I was told to stay back. I did not. I will never forget it.'],
  ['general/grief|We sent our best, and our best was one person. That should shame all of us.', 'noble/fear|If the hero falls, nothing stands between the dark and us.', 'scribe/awe|The sky split. I wrote that down, then crossed it out, then wrote it again.', 'elder/hope|If a single child can stand against the dark, then we can stand behind them.']);
heroSet('loss',
  [['It happened on the road, and by nightfall it was a story.'], ['A name was lost from the company, and the company did not speak of it.'], ['Grief rode with the hero, and it was a poor companion.'], ['A legend lost something it could not get back.']],
  ['hero/grief|I did not say goodbye. I thought there would be time.', 'hero/rage|Someone will answer for this.', 'hero/shame|I should have seen it coming.', 'hero.haunted/grief|Another name on the list I carry. I know them all.', 'hero.despairing/grief|It was always going to end this way. I just did not think it would be so quiet.', 'hero.lonewolf/shame|I told them not to follow me. I told them.', 'hero.paranoid/fear|I knew someone close was lying. I should have trusted that voice.', 'hero.cynical/wry|Of course. Why would the road be kind?', 'hero.tempered/resolve|Grief makes me sharper. Let it.', 'hero.hopeful/hope|They would want me to keep going. They would be right.', 'hero.devoted/grief|I carry their name with mine from now on.', 'hero.saintly/hope|They are in the light now. I will see them there.', 'hero.merciless/cold|Whoever did this will be found. They will not be found alive.', 'hero.vengeful/rage|Their blood is on someone’s hands. I will find the hands.', 'hero.novice/fear|I did not know it could happen this fast. I did not know it could happen to us.'],
  ['hero/grief|I buried them where the road bends, and I did not look back, because I could not.', 'hero/rage|If there are gods, they were looking away. I will not forget it.', 'hero.merciful/grief|I would have forgiven them. I would have forgiven them anything. Why did they not ask?', 'hero.honour/shame|I swore to guard them. A sworn word is only as good as the one who keeps it.', 'hero.kin/grief|They were family. They were all the family I had left.', 'hero.broken/grief|There is nothing left to break. That is the only mercy.', 'hero.romancer/grief|I loved them. I always did. I only forgot to say.', 'hero.alone/grief|Now the road is truly empty.'],
  ['soldier/grief|We buried them in the snow, and the snow kept falling.', 'peasant/grief|They stopped at our door once. The youngest laughed with my girl.', 'priest/grief|I said the words. The words did not feel like enough.', 'child/fear|Where did the shining one go? Why is everybody crying?'],
  ['general/grief|We lost a friend and a weapon in the same hour. I will mourn the friend first.', 'bard/grief|I will not make a song of this. Some losses are better held in silence.', 'noble/fear|If the hero’s own company can be killed, who among us is safe?', 'elder/grief|I have watched many heroes fall. It never gets easier to watch.']);
heroSet('love',
  [['In the middle of the dark, two people found a small warm place.'], ['The road softened for a moment, and no one dared say why.'], ['They were heroes, but they were also people, and the people won.'], ['A love began in the shadow of the war, and the world had a reason to continue.']],
  ['hero/joy|In the middle of all this dark, there is one warm place.', 'hero/fear|I have so much to lose now. That frightens me more than any dragon.', 'hero/hope|Whatever the dawn brings, this was real.', 'hero.romancer/joy|I fall in love once a month, and always sincerely!', 'hero.withdrawn/hope|I did not think anyone would stay.', 'hero.haunted/fear|I am afraid to love again. I do it anyway.', 'hero.paranoid/shame|I looked for a lie in their eyes. I found none, and I am ashamed of looking.', 'hero.cynical/wry|I swore off sentiment. Evidently I forgot to tell my heart.', 'hero.devoted/joy|Home is a person after all.', 'hero.lonewolf/fear|I said I would never let anyone close. Look at me.', 'hero.reckless/joy|Fortune favours the bold, and the bold are very glad of it!'],
  ['hero/grief|I know how this might end. I would not take it back.', 'hero/hope|If we both live, I will not waste a day.', 'hero.saintly/hope|Love is the only prayer I know that is always answered.', 'hero.tainted/fear|I cannot give them the whole of me. The dark has some, and I know it.', 'hero.oathbound/resolve|I swore to the end. I am glad that the end will not be alone.', 'hero.despairing/grief|They are the only thing that has felt real in years.'],
  ['soldier/joy|They held hands by the fire. We pretended not to notice, and failed.', 'peasant/hope|If the dark has not taken everything, perhaps love is why.', 'elder/hope|Love in a war. It is not wise, and it is the only wisdom there is.', 'bard/joy|Now this is the part of the song people sing at weddings.'],
  ['priest/joy|Let the temples bless the match, whatever the war brings.', 'noble/cold|A heart is a political fact, whether we like it or not.', 'child/joy|Are they going to be married? Can I carry the flowers?', 'scribe/plain|Recorded, with a footnote, in the margin where it will be least noticed.']);
heroSet('bond',
  [['Two roads became one, and the company grew a little harder to fool.'], ['Heroes met, and for a day the inn was full of legend.'], ['The blessed did not always agree, and the rest of the world held its breath.'], ['The legends gathered, and the dark took note.']],
  ['hero/hope|We are stronger together. I did not think I would say that.', 'hero/wry|They will argue about the route, the camp and the dinner. I would not trade them.', 'hero/rage|I will not share the road with someone who would sell it.', 'hero.lonewolf/cold|I did not ask for a party. I will tolerate it.', 'hero.merciless/cold|Stay out of my way. I will not slow down for your doubts.', 'hero.saintly/hope|Every companion is a gift. I count mine as I count my blessings.', 'hero.cynical/wry|Friends! Each one a person who might be tempted by a dark offer. I love them anyway.', 'hero.paranoid/fear|I watch them while they sleep. I tell myself it is to guard them.', 'hero.junkie/joy|A rival who can really fight! Finally!', 'hero.glory/pride|The bards will need a bigger book for this lot.', 'hero.devoted/hope|They keep me human. I had forgotten how.', 'hero.reckless/joy|The more the merrier, and the merrier the more we will break!', 'hero.hopeful/hope|Look at us, a handful of people against the dark. And still, we are laughing.'],
  ['hero/grief|The road is long, and no one should walk it alone, and still I fear for each of them.', 'hero/resolve|We swore we would see it through. Together, we will.', 'hero.cautious/fear|Every companion is someone I can lose. I will count them nightly.', 'hero.vengeful/rage|They will not stand in my way. No one does.', 'hero.tempered/resolve|I have lost enough to know what they are worth.', 'hero.kin/hope|They are my people now, whatever the family line says.', 'hero.oathbound/resolve|We have sworn. The oath is stronger than any of us.'],
  ['soldier/awe|Two of the blessed in one inn! I will tell my grandchildren.', 'peasant/fear|When heroes quarrel, the barns pay for it.', 'merchant/wry|Heroes eat a great deal. I am not complaining. I am invoicing.', 'child/joy|They let me ride the horse!'],
  ['priest/hope|The gods have gathered their own. We are not alone.', 'general/cold|A good company is half a battle. Let us make it three-quarters.', 'noble/fear|If the blessed fall out, the whole war is lost.', 'bard/awe|I will write this one down. Who would believe it?']);
heroSet('trial',
  [['The road turned, and the hero found it harder than any fight.'], ['What came was not a blade or a monster, but the kind of thing that cuts deeper.'], ['The hero was tested where no armour reached.'], ['A hero is made of what survives such days.']],
  ['hero/grief|This hurt me in a place I did not know I had.', 'hero/resolve|If I survive it, I will be better. If not, someone else will be.', 'hero/shame|I thought I was stronger.', 'hero.tempered/resolve|Pain is a whetstone. I have been sharpened before.', 'hero.broken/grief|I cannot. I cannot do this again.', 'hero.haunted/grief|I keep thinking of those I could not reach. This is only one more.', 'hero.hopeful/hope|There is a way through. There always has been.', 'hero.saintly/hope|I will forgive the world for this. Whether it deserves it or not.', 'hero.tainted/fear|I felt the dark answer me. It was comforting, and that frightens me.', 'hero.cynical/wry|A trial. Very symbolic. Could the gods not send a letter?', 'hero.despairing/grief|It keeps coming. Whatever I do, it keeps coming.', 'hero.honour/shame|I broke my word. I will make it right, if it takes my life.'],
  ['hero/hope|They forgave me. I do not know how to bear it.', 'hero/shame|I will spend my life earning it back.', 'hero/resolve|Let this be the last thing the dark teaches me.', 'hero.merciful/grief|I could not turn from those who needed me. It cost me everything.', 'hero.vengeful/rage|I will carry this into the next fight, and whoever stands there will pay.', 'hero.lonewolf/shame|I should not have let them near. This is why.', 'hero.devoted/grief|I would suffer it a thousand times for the ones I love.'],
  ['priest/grief|I do not have words for what the hero has been asked to bear.', 'soldier/fear|If that can happen to them, what hope is there for us?', 'elder/hope|A hero who has wept is a hero who will not make us weep for nothing.', 'child/fear|Why is the hero so quiet?'],
  ['noble/grief|The gods are not kind to those they choose. I hope the choosing is worth it.', 'bard/grief|I will sing it, one day, when I can.', 'general/cold|A hero who has been broken can be mended. A hero who has not, cannot.', 'scribe/awe|The hero rose. Some things are not worth explaining.']);
heroSet('end',
  [['It ended, and the people did not at first believe it had.'], ['The hero’s road came to its end, and the end was not what they had sung of.'], ['The long journey had a last mile, and the hero walked it.'], ['The song was finished, and the room was silent.']],
  ['hero/joy|I never thought to see a free sky.', 'hero/awe|They call me king. I am still the same tired traveller.', 'hero/hope|Let it be a better world for the next one.', 'hero.saintly/plain|I did only what anyone would. Anyone who was willing to die for it.', 'hero.cynical/wry|It is over. How strange to be invited to a feast, after all that.', 'hero.haunted/grief|I wish I could say it was worth it. I think it was. I cannot say it was enough.', 'hero.lonewolf/cold|Do not thank me. I did not do it for you.', 'hero.devoted/joy|I am coming home. I am coming home.'],
  ['hero/grief|Let the bards say that we won. They will not say what it cost.', 'hero/hope|I am so tired. I am so very tired. I think I am happy.', 'hero.legendary/pride|They will tell it a thousand years. Let them tell it right.', 'hero.broken/grief|I won, and there is no one left to tell.', 'hero.tainted/fear|The dark is gone. Why does it still feel as though it is listening?'],
  ['peasant/joy|They are free! They are free! Ring every bell we have!', 'elder/joy|I lived to see it. I have nothing left to ask.', 'child/awe|The sky is so big now.', 'soldier/grief|We lived, and the dead did not. I do not yet know how to be glad.'],
  ['priest/joy|Let the gods be thanked, and the hero thanked more.', 'noble/hope|Now the work begins. The war was the easy part.', 'bard/joy|This is the verse the song was waiting for.', 'general/grief|We mourn the fallen tonight, and we feast tomorrow.']);
FAMILIES.hero.povs = ['actor', 'witness'];

// ---- the demon sovereign speaks, by sin ---------------------------------------------------------------------------------
const sovSet = (name, lead, lo, hi, witLo, witHi) => {
  FAMILIES[`dread:${name}`] = { lead, actor: { lo, hi }, witness: { lo: witLo, hi: witHi }, povs: ['actor', 'witness'] };
};
sovSet('war',
  [['A banner of ash rose over another border.'], ['The dark’s host went forward, and where it passed the fields remembered nothing.'], ['The sovereign made war, and the world discovered how small a realm can be.'], ['The sovereign’s will became an army, and the army became a season.']],
  ['sovereign/cold|Kneel, and be spared. Stand, and be remembered as a warning.', 'sovereign.pride|I do not conquer. I collect what is already mine.', 'sovereign.wrath/rage|Burn it! Burn it to the water line and let the ashes teach!', 'sovereign.greed|Every city has a price. I only offer the first one.', 'sovereign.envy/shame|Why should they have songs, when I have only silence?', 'sovereign.lust/joy|Come closer. Resistance is only another way of wanting me.', 'sovereign.gluttony/joy|Bring the harvest. Bring the herds. Bring the people, when those are done.', 'sovereign.sloth/plain|Wake me when they kneel. Not before.'],
  ['sovereign/rage|The world will learn the weight of a crown that does not forgive.', 'sovereign.pride/pride|Let them build their towers. Mine will be taller, and I will be at the top.', 'sovereign.wrath/rage|There is no peace. There is only the next fire and the one after.', 'sovereign.greed/cold|Take the vaults, the granaries, the temple plate. The dead have no use for them.', 'sovereign.envy/rage|I will take what they love. See how they sing then.', 'sovereign.lust/awe|They will open their gates, and call it freedom.', 'sovereign.gluttony/rage|Let nothing stand. Let nothing grow. I am so very hungry.', 'sovereign.sloth/cold|It will come to me. Everything does, in time.'],
  ['soldier/fear|We saw the standard from the wall. Some of us did not wait to see more.', 'peasant/fear|They say the host does not stop for the night. They say it does not stop.', 'priest/fear|The prayers are not working. I have said them all, twice.', 'merchant/fear|The roads are closed, the ports are closed, and my debts are not.'],
  ['general/fear|We cannot hold the line. We cannot hold any line.', 'noble/rage|Every town they take is a hundred households in chains.', 'elder/grief|I saw the last war. I did not think I would see a worse one.', 'scribe/fear|The chronicles do not have words for the number of the dead.']);
sovSet('corrupt',
  [['A ruler bent, and no one in the hall saw the moment it happened.'], ['The dark’s whisper found a throne, and the throne listened.'], ['Corruption crept in the way damp does: by degrees, and then all at once.'], ['A realm turned, and its people were not asked.']],
  ['sovereign.pride|A ruler who kneels to me kneels only to himself, made larger.', 'sovereign.greed|The crown is only gold that has forgotten its weight.', 'sovereign.wrath/rage|Your anger is already mine. I only give it a name.', 'sovereign.envy/cold|They have what you deserved. Let me show you where it hides.', 'sovereign.lust/joy|You are lonely, aren’t you? Everyone is, before me.', 'sovereign.gluttony|Hunger is honest. I only feed it.', 'sovereign.sloth/plain|You are tired. Lay the crown down. I will carry it.', 'sovereign/cold|You came to me, in the end. They always do.'],
  ['sovereign/cold|Every realm I take, I take first from within.', 'sovereign.pride/pride|Kneel, and your crown will gleam brighter than ever.', 'sovereign.envy/rage|They loved you once. Let them see what you are now.', 'sovereign.greed/joy|Your people are in debt. I will take the debt. I will take the people.', 'sovereign.lust/awe|I have given you what you wanted. You will never want anything else.', 'sovereign.sloth/cold|Do nothing. That is all I ask. Nothing is the best thing a ruler can give me.'],
  ['noble/fear|The ruler was not like this a year ago. I do not know when the eyes changed.', 'priest/fear|The court is quiet now. Too quiet.', 'peasant/fear|They say the ruler has taken an oath. They will not say to whom.', 'scribe/fear|I am told to stop writing. I will, but I will remember.'],
  ['noble/rage|They sold us. They sold all of us, and smiled when they did it.', 'general/fear|The royal guard wears a new badge. We do not ask what it means.', 'elder/grief|I knew that family for fifty years. They were good, once.', 'priest/grief|Pray for them. Pray for the ones who did this to them, if you can.']);
sovSet('kin',
  [['The dark had a family, and the family had ambitions.'], ['A child of the sovereign was born, and the world flinched.'], ['The line of the dark grew, and with it the number of those who would carry it on.'], ['Blood remembered what the dark could not afford to forget.']],
  ['sovereign.pride|My blood will wear crowns I will never need.', 'sovereign.lust/joy|There are so many of them, and I love every one. In my way.', 'sovereign.wrath/rage|My children will not be soft. They will not be asked to be.', 'sovereign.greed|An heir is only an investment that eats at the table.', 'sovereign.envy/shame|I will not let them be what I was. Or I will let them be exactly that.', 'sovereign.gluttony/joy|A long table, and a full one. It is all I have ever wanted.', 'sovereign.sloth/plain|Another one. How tiring. Tell them I will meet them tomorrow.', 'sovereign/cold|A dynasty is only a promise that the dark will not end with me.'],
  ['sovereign/pride|They will be what the world fears next.', 'sovereign.lust/awe|Look at them. A hundred faces, and every one is mine.', 'sovereign.wrath/rage|If one of them fails me, I will teach the others.', 'sovereign.pride/pride|The line of the dark will outlast every throne that ever mocked it.'],
  ['peasant/fear|They say the sovereign has a child. They say the child has horns.', 'priest/fear|The prophecies did not mention this. We should have asked more questions.', 'merchant/wry|A dark dynasty. Will they at least keep the same tax rates?', 'noble/fear|A child of the dark will grow. We should have ended it when it was small.'],
  ['general/fear|If the dark has heirs, we cannot win by killing one.', 'elder/grief|My grandchildren will inherit a world where this is normal.', 'scribe/fear|Generations will bear the weight of what was started today.', 'priest/rage|Even the dark makes a family. Why can we not keep ours?']);
sovSet('plot',
  [['In the dark, a hand moved, and no one saw whose.'], ['The sovereign’s will reached out by quieter roads.'], ['What the dark could not take with armies it took with whispers.'], ['A betrayal grew in the warm part of the palace.']],
  ['sovereign.pride|Let them think they have won. I will let them enjoy it.', 'sovereign.greed|Everything has a buyer. I have only to find the price.', 'sovereign.wrath/rage|They struck at me. They will learn what I strike back with.', 'sovereign.envy/cold|I will take their friends. I will take their hope. I will take their sleep.', 'sovereign.lust/joy|A kiss will do what a sword cannot.', 'sovereign.sloth/plain|I will not rise. They will come to me.', 'sovereign.gluttony/cold|A small bite, then a bigger one, and soon there is nothing left.', 'sovereign/cold|The best blade is the one they carry in themselves.'],
  ['sovereign/cold|There are no true heroes. Only the ones who have not yet been bought.', 'sovereign.pride/pride|They will tell it as a victory over me. Let them. It is the last story they will tell.', 'sovereign.wrath/rage|Cut off their friends. Cut off their hope. Cut them down.', 'sovereign.envy/rage|Every lover they have is a debt I will call.'],
  ['soldier/fear|Someone in the camp is not who they say. We have all begun to look at each other.', 'noble/fear|A knife in the court is worse than a sword in the field.', 'priest/fear|I smell sulphur in the incense. I cannot say from where.', 'scribe/fear|Messages arrive. The seals are correct. The words are wrong.'],
  ['general/fear|We have a traitor. We have many. We cannot find them.', 'elder/grief|Betrayal is the dark’s oldest weapon, and the one we never learn to see.', 'noble/rage|When we find them, we will remember what we have lost.', 'bard/grief|I will sing of the ones who stood firm, and of the ones who did not.']);

// what a declaring ruler says that only that ruler would say (see the tags above)
FAMILIES['war:declare'] = { actor: { hi: [
  'ruler.wrathful/rage|I will have their gates in splinters and their banners in my hearth!', 'ruler.bloodthirsty/pride|Let the field be red by the new moon. I have waited a long time for it.', 'ruler.tyrant/cold|The realm will march. It does not need to be asked.', 'ruler.cruel/cold|Let them taste what we have been patient about for too long.',
  'ruler.proud/pride|The insult is old. The answer will be older still, and louder.', 'ruler.brave/pride|I will ride at the head of the host. Let no one say I sent others to do what I would not.', 'ruler.pious/awe|The gods have weighed the cause. I march only where they have shown the road.', 'ruler.idealist/hope|If a war can end a greater evil, then I will carry the shame of beginning it.',
  'ruler.greedy/cold|The campaign will pay for itself. I have run the numbers.', 'ruler.ambitious/pride|A realm that stops growing begins to die. I will not let mine die.', 'ruler.cunning/cold|They think it is a bluff. That is the first of their errors.', 'ruler.shrewd/cold|The pieces are placed. Now we merely need them to move.',
  'ruler.wise/cold|I have counted the cost thrice. The sum favours us, narrowly.', 'ruler.cautious/fear|If we wait, we may lose. If we move, we may lose. I choose to move.', 'ruler.timid/fear|I did everything I could to avoid this. Let the record show it.', 'ruler.merciful/grief|Every soldier I send is someone’s child. I will remember that every night of the war.',
  'ruler.melancholic/grief|It is all the same, in the end. Let it be done.', 'ruler.paranoid/fear|They are already moving against us. I merely get there first.', 'ruler.stubborn/rage|I will not be talked down. The decision is made.', 'ruler.alcoholic/wry|A war, you say? Splendid. Bring the wine, we will want it on the road.',
  'ruler.insecure/rage|They think me weak. Let them see how weak I am when the host is at their doors.', 'ruler.incompetent/shame|My advisers assure me it will be quick. I choose to believe them.', 'ruler.maniac/awe|The stars aligned last night. They spelled out a name. It was theirs.', 'ruler.generous/hope|The spoils will be shared, down to the last foot-soldier.',
  'ruler.warlike/pride|I have been dreaming of this for a long time. It was a good dream.', 'ruler.guarded/fear|Every border has been quiet for years. That quiet was a warning.', 'ruler.purge/rage|The enemies within are bad enough. Now the enemies without will see.', 'ruler.revel/joy|A war! Finally, something to do besides this endless feasting!',
  'ruler.broken/grief|It is war, then. It does not feel like anything.', 'ruler.devout/awe|The priests blessed the banners. I did not need to be told twice.', 'ruler.strained/fear|I cannot lose. I cannot. It would end me.', 'ruler.old/grief|I have one last war in me, I think. Let it be a good one.', 'ruler.young/pride|They will say the young ruler is rash. They will say it until I win.',
] } };

// ====================================================================================== strict hero endings
// Every line here is bound to what the record says happened. A hero who is dead does not speak (unless a line is
// tagged `hero.slain`), and a grim ending has no hopeful word in it. `strict` kinds never borrow words from other kinds.
const strictSet = (key, o) => { FAMILIES[key] = { exclusive: true, strict: true, povs: o.povs || ['witness'], lead: o.lead, actor: { lo: o.actorLo || [], hi: o.actorHi || [] }, witness: { lo: o.lo, hi: o.hi } }; };
strictSet('hero:epic-grim', {
  lead: [['The singers gave the hero a last verse, and none of them smiled.'], ['The hero’s song was set down, and it ended before it should have.'], ['They made a song of the hero, and the song ended in a grave.'], ['The last verse of the hero’s song was sung once, and then no one could sing it again.']].map((l, i) => [...l, ['A song was made of the hero’s years, and it stopped where the hero stopped.', 'The hero’s story was finished, and it was a short and bitter one to tell.', 'The bards put the hero’s life in order, and the order ended in a loss.', 'The song of the hero was written down, grief in every line, and the realm did not sing along.'][i]]),
  lo: ['elder/grief|I knew the family. I will not say what I thought when I heard how it ended.', 'bard/grief|I have written the verse four times. I keep ending it in the same place.', 'soldier/grief|I carried a spear under that banner. I would carry it again, and I wish the hero were here to see it.', 'peasant/grief|We left a lamp in the window for the hero. We do not light it for any other.', 'child/grief|Why does the song stop? Where is the rest of it?', 'priest/grief|I said the words over an empty grave. The song is all the grave we have.', 'scribe/grief|I have written the dates. The last one is the hardest to set down.', 'traveller/grief|I heard it in three taverns. In none of them did anyone laugh.', 'merchant/grief|They sing it at the market now. Trade is slow when the song is on.', 'noble/grief|The realm had one hero to spare, and it did not have even that.'],
  hi: ['elder/grief|I have outlived the hero, and I do not know whether to be ashamed of it.', 'bard/grief|There is no triumph in this song. I have made it as true as I can, and it hurts to sing.', 'priest/grief|The gods heard every prayer, and answered none. I will not sing that part.', 'soldier/rage|They had the hero face the dark alone. I will not forget who stayed behind.', 'peasant/grief|They died so that we might sleep. We do not sleep well.', 'general/grief|I sent them. I will carry that into every war that comes after.', 'child/fear|Will it happen to anyone else who is brave?', 'noble/shame|The realm owed that hero more than a song, and gave far less.', 'survivor/grief|I was one of the ones the hero could not reach. I remember every face that did.', 'scribe/cold|Let the chronicle record that the dark won this time. History will not be kinder than that.'],
});
strictSet('hero:epic-fallen', {
  lead: [['The song of the hero was written, and the singers could not agree on how to end it.'], ['A hero’s name became a warning, and the song had to say so.'], ['The bards sang of a hero who stood for the light, and what became of that.'], ['The song of the hero was a cautionary one, and everyone knew why.']].map((l, i) => [...l, ['The hero’s story is told with a hush where the bright part used to be.', 'No one sang the last verse aloud. It was written down, and that was all.', 'A hero’s song was made, and half the hall left before the end.', 'The song of the hero is a hard one to sing, and a harder one to forget.'][i]]),
  lo: ['elder/shame|I told my grandchildren the hero would save us. I will have to tell them the rest.', 'bard/grief|I do not know how to sing this. I do not know whether to forgive.', 'soldier/rage|I believed in them. I believed in them to the last.', 'peasant/grief|They were our own. They were ours, and the dark took them from within.', 'priest/shame|We blessed the hero in the temple. I wonder what that blessing became.', 'scribe/cold|The chronicle will say what happened. It will not say why. Not everything has a why.', 'child/fear|Is the hero a bad person now? Were they always?', 'merchant/cold|The crowd wants a villain. The song is stranger than that.', 'traveller/grief|In some towns they hang the hero’s name on the gate to ward off bad luck.', 'noble/shame|We should have known. Some of us did.'],
  hi: ['elder/grief|The brightest ones burn hardest, and fall farthest.', 'bard/grief|I will sing it truly. A hero falls like anyone else, and a song that hides it is no song.', 'priest/fear|If a blessed soul can fall, what hope is there for the rest of us?', 'soldier/rage|They had every one of us believing. That is what I cannot forgive.', 'peasant/grief|We prayed to the hero. Now we pray for them.', 'general/shame|I commanded them. I saw the signs and called them weariness.', 'survivor/grief|They saved me once. I will not forget that, whatever the song says.', 'scribe/cold|Let it be a lesson, written in ink and kept in a drawer.', 'noble/fear|The dark does not always come at the gates. Sometimes it is invited.', 'child/grief|They used to sing the hero’s song for me at night. I do not want to hear it now.'],
});
strictSet('hero:epic-bitter', {
  lead: [['The song of the hero was made, and it was a song of victory and of its price.'], ['The hero won, and the song remembers the cost as well as the day.'], ['The singers called it a triumph, and then fell silent for a verse.'], ['The hero’s song reached its end, and the end was both a dawn and a grave.']].map((l, i) => [...l, ['A victory was sung, and a name was added to the list of those who paid for it.', 'The song of the hero is sung at weddings and at funerals, and nobody finds that strange.', 'The bards give the hero a triumph and a grave in the same verse.', 'It is a song of winning, and it is not a happy one.'][i]]),
  lo: ['elder/grief|We won. We have the sky. We do not have the hero, and the sky is poorer for it.', 'bard/grief|It is a song of victory. I sing it quietly.', 'soldier/pride|We stood where the hero stood. We stood because of them.', 'peasant/grief|The fields are ours again. A name is missing from the harvest feast.', 'priest/awe|The gods asked the hero for everything, and the hero gave it.', 'child/joy|The dark is gone! But why is everyone crying?', 'scribe/plain|The chronicle holds both: that it ended, and what ended with it.', 'merchant/grief|The roads are safe. The only thing I miss is the reason.', 'noble/pride|The realm will remember them first. The realm will remember them best.', 'traveller/awe|I heard the song in the capital. I heard it again at the border. It was the same in both places.'],
  hi: ['elder/grief|I lived to see it, and the hero did not. That is the whole of what the song teaches.', 'bard/awe|I cannot sing the last verse without losing my voice. The audience understands.', 'priest/grief|We built a shrine where the hero fell, and the flowers have not stopped coming.', 'soldier/grief|They stood between us and the dark. I would stand between them and the grave, if I could.', 'peasant/awe|There is a child in the village now called after the hero. It does not seem enough.', 'general/pride|The hero won the war. The least we can do is win the peace.', 'survivor/grief|I owe my life to that name. I say it each night.', 'noble/shame|We cheered when the hero left, and we wept when they did not return.', 'scribe/awe|It will be said for a thousand years. I only hope they say it right.', 'child/awe|When I grow up, I want to be someone they sing about. Someone who comes home, too.'],
});
strictSet('hero:epic-bright', {
  povs: ['actor', 'witness'],
  lead: [['The song of the hero was sung from the hill to the harbour, and every verse was a good one.'], ['The hero lived to hear the song, and the song was glad.'], ['They made a song of the hero’s victory, and the hall rang with it.'], ['The hero’s song reached its end, and the end was a dawn.']].map((l, i) => [...l, ['A song of triumph was made, and the realm sang it twice.', 'The bards had a fine theme at last, and made a fine song of it.', 'It was a happy song, and it was the right one.', 'The hero’s name was set to music, and the music was joyful.'][i]]),
  actorLo: ['hero/joy|Let them sing it. I am too tired to argue, and too glad.', 'hero/hope|It was not a great deed. It was many small ones, and I did not do them alone.', 'hero.saintly/plain|I only walked the road. The song is for those who walked it with me.'],
  actorHi: ['hero/pride|I did not think I would live to hear it. I did, and it is a good song.', 'hero/awe|The dark is gone, and the sky is just a sky. I think that is what I fought for.', 'hero.devoted/joy|I am going home. They can sing what they like.', 'hero.legendary/pride|A thousand years, they say. Let them say it of the ones who fell with me, too.'],
  lo: ['elder/joy|I lived to hear a victory sung. I did not think I would.', 'bard/joy|At last, a song I can sing with my chest out!', 'soldier/pride|I marched behind that banner. They are singing about it. About me, too, a little.', 'peasant/joy|Ring the bells! Our hero returned, and the dark did not!', 'child/joy|I want to be them when I grow up!', 'priest/joy|The gods answered. Let it be written that the gods answered.', 'scribe/pride|The best entry in the chronicle. I will copy it fair.', 'merchant/joy|The roads are open and the song is a good one. Open the stalls!', 'noble/pride|The realm stood behind the hero, and the hero stood in front of the dark. That is worth a song.', 'traveller/joy|I have heard it in six towns. Each sings it a little differently, and all of them are glad.'],
  hi: ['elder/joy|I have waited my whole life for a song like this one.', 'bard/awe|I could not have made it up. And no one would have believed me if I had.', 'priest/joy|They sang in every temple. The old gods and the new, side by side.', 'soldier/joy|We did it! We actually did it!', 'peasant/awe|The dark is gone, and the song is true. I will tell my children both.', 'general/pride|This is what it was for. All of it. Every march, every hard night.', 'survivor/joy|I am alive, the hero is alive, and the sky is blue. That is the whole song.', 'noble/joy|Let the realm feast for a week. Every table, every hall.', 'child/joy|Sing it again! Sing it again!', 'scribe/awe|When I am old, I will say I was there the year the song was made.'],
});
strictSet('hero:death', {
  povs: ['witness', 'actor'],
  lead: [['The hero’s road ended, and the news went ahead of the funeral.'], ['A hero died, and the realm held its breath for a day.'], ['The hero fell, and the dark did not have to lift a hand.'], ['The hero’s death was not the end of a war. It was the end of someone’s hope.']].map((l, i) => [...l, ['A hero who had given everything gave the last of it.', 'The hero was gone, and the road was suddenly very long.', 'The news came at dusk, and nobody lit the lamps.', 'It was quiet at the hero’s end, and the quiet spread across the realm.'][i]]),
  actorLo: ['hero.slain/grief|Tell them I did not run.', 'hero.slain/resolve|It was worth it. I think it was worth it.', 'hero.slain/fear|It is darker than I thought.'],
  actorHi: ['hero.slain/grief|Do not weep. Finish what I could not.', 'hero.slain/hope|The road continues. Walk it for me.', 'hero.slain/rage|Do not let them say I lost. I lost nothing the dark can keep.'],
  lo: ['elder/grief|I knew their mother. I will go to her myself, so she does not hear it from a stranger.', 'soldier/grief|We tried to carry them out. We could not carry them far enough.', 'peasant/grief|They stopped at our door once, and my girl gave them water. She will remember it all her life.', 'priest/grief|I closed their eyes. They looked at peace, which is more than I am.', 'child/fear|Is the hero asleep? Why will no one say?', 'bard/grief|I have a verse for this. I do not want to sing it.', 'scribe/plain|It is written. I will not write more tonight.', 'merchant/grief|I sold them bread last week. Strange, what the mind keeps.', 'traveller/grief|I carried the news down the road. At each inn, the room went quiet.', 'noble/grief|The realm has lost its best, and has no idea what it has lost.'],
  hi: ['elder/grief|I have buried many, and none of them mattered like this one.', 'soldier/rage|Whoever did this will answer, and so will whoever let it happen.', 'peasant/grief|They died for us, and we were not even there to hold them.', 'priest/grief|I could not find a prayer. I stood there with my mouth open, like a child.', 'general/shame|I told them to hold the line. I did not tell them to die in it.', 'survivor/grief|They saved my life, and I never learned how to thank them.', 'bard/awe|The song will go on. That is the only comfort I can give.', 'child/grief|They promised to come back! They promised!', 'scribe/cold|The dark gained a day. The hero lost the rest.', 'noble/fear|If our hero can fall, who among us will stand?'],
});
strictSet('hero:fallen', {
  povs: ['witness', 'actor'],
  lead: [['The light a hero carried went out, and something else came in.'], ['A hero crossed the line, and everyone who loved them felt it.'], ['The dark found a door, and the hero was standing in it.'], ['It was not a death. It was worse than a death, and no one had a word for it.']].map((l, i) => [...l, ['The hero changed, and the changing was not gentle.', 'What had been a hero looked at the realm and saw something else.', 'The hero was lost, and the hero was still walking.', 'The hero fell without a blow, and the whole realm felt it.'][i]]),
  actorLo: ['hero.fallen/shame|I am not myself. I know that. I know it, and I cannot stop.', 'hero.fallen/rage|The light was a lie. This is the truth of it.', 'hero.fallen/fear|Is that my own voice? I cannot tell.'],
  actorHi: ['hero.fallen/cold|They are weak, and I am strong. The rest is sentiment.', 'hero.fallen/grief|I would give anything to be who I was. The trouble is that I am not sure who that was.', 'hero.tainted/shame|I felt it come. I let it in. That is the truth.'],
  lo: ['elder/grief|They were the best of us. And then they were not.', 'soldier/rage|I followed them. I followed them into this.', 'peasant/fear|Their eyes are wrong. Keep the children away.', 'priest/shame|We blessed them in the temple. I will pray all night, and I do not know what for.', 'child/fear|The hero looked at me and did not see me.', 'bard/grief|There are verses I will never sing again.', 'scribe/cold|The record must be accurate. I will write what I saw.', 'merchant/fear|If the hero has turned, no road is safe.', 'traveller/grief|I saw them on the road. They did not say a word to me. They used to say good morning to everyone.', 'noble/shame|We trusted too much, and asked too little.'],
  hi: ['elder/grief|I loved them as if they were mine. I do not know how to hate them. I cannot stop myself from fearing them.', 'soldier/rage|Betrayed. Betrayed by the very banner we marched under.', 'peasant/fear|If the heroes can turn, what hope have we?', 'priest/fear|The dark does not always come with armies. Sometimes it comes with a familiar face.', 'general/shame|I saw the signs. I called them tiredness.', 'survivor/grief|The hero saved me. Now someone must save the hero, and I do not know who.', 'child/grief|Why did the hero turn bad? Was it something we did?', 'bard/fear|The song is going to need a new ending, and I am afraid of the one it will find.', 'scribe/fear|I have recorded many ends. This is the first one that frightened me.', 'noble/rage|Whoever whispered in their ear will answer for it.'],
});
strictSet('hero:defeat', {
  povs: ['actor', 'witness'],
  lead: [['The hero met the dark, and the dark did not give way.'], ['It was a fight the songs would not have chosen to tell.'], ['The hero was beaten, and the news ran faster than any horse.'], ['The hero broke against the dark like a wave against a cliff.']].map((l, i) => [...l, ['The hero lost, and the world noticed.', 'The fight was brief and the end was bitter.', 'The bright banner fell, and the dark stood a little taller.', 'The hero was driven off, and the dark was in no hurry.'][i]]),
  actorLo: ['hero/shame|I was not enough.', 'hero/rage|Next time. There will be a next time.', 'hero/fear|I could not even touch it.', 'hero.cautious/cold|I misjudged the odds. I will not do it twice.', 'hero.reckless/shame|I charged in. I should have counted.', 'hero.pragmatic/cold|I live. That is all the day will give me.', 'hero.slain/grief|Tell the others I fell facing it.'],
  actorHi: ['hero/grief|The dark did not even look at me while it did it.', 'hero.vengeful/rage|I will break you. Not today. But I will.', 'hero.despairing/grief|Perhaps the dark was always going to win.', 'hero.legendary/shame|I have been called a legend. I lay in the dust and was nothing.', 'hero.honour/shame|I swore to stand. I failed to, and the failure is mine.', 'hero.hopeful/resolve|I fell. I can get up.', 'hero.slain/hope|Run. Tell them to run, and to remember.'],
  lo: ['soldier/fear|If the hero cannot stand against it, we are only walking toward our own graves.', 'peasant/fear|They say the hero was beaten. Bar the doors.', 'priest/grief|We prayed. The prayers were not enough.', 'elder/grief|I have seen heroes lose before. It never gets easier to watch the faces.', 'scribe/cold|The record shows a defeat. It shows nothing of what it cost.', 'child/fear|But the hero is supposed to win!', 'merchant/fear|If this goes badly, the roads close. And then I close.', 'traveller/grief|I passed them on the road. They would not meet my eyes.', 'bard/grief|Not every song is a victory. I have been told to sing the true ones.', 'noble/fear|We staked everything on this one. We should have staked less.'],
  hi: ['soldier/rage|Cowards at court sent them with too few. I will not forget.', 'peasant/grief|They fought so hard. And the dark did not even slow.', 'priest/fear|The gods did not answer. I have never felt so alone.', 'elder/grief|If the best we have cannot win, we are losing it all.', 'general/shame|I should have sent more. I should have gone myself.', 'survivor/fear|I saw them fall. I saw the dark step over them.', 'child/grief|Why did the hero lose? Did they not try hard enough?', 'bard/fear|I do not know what to sing. There is no verse for defeat that makes anyone feel better.', 'noble/fear|The dark is stronger than we dared to say.', 'scribe/cold|Mark the date. The dark will remember it, too.'],
});
strictSet('hero:triumph', {
  povs: ['actor', 'witness'],
  lead: [['The hero went against the dark, and the dark broke.'], ['It was the fight the old songs promised, and for once the songs were right.'], ['The hero won, and the world was slow to believe it.'], ['A banner rose where the dark had stood, and it was a bright one.']].map((l, i) => [...l, ['The dark fell, and the hero was left standing.', 'The hero struck, and the world turned a corner.', 'It was done, and it took a long moment to believe.', 'The dark was no more, and the sky said so.'][i]]),
  actorLo: ['hero/joy|It is done. I cannot believe it is done.', 'hero/awe|I thought it would feel greater than this. It feels quiet.', 'hero/hope|Go home. All of you, go home.'],
  actorHi: ['hero/grief|We won. Count the ones who did not stand with me to see it.', 'hero.saintly/hope|The dark is not the whole world. It never was.', 'hero.legendary/pride|Let them tell it a thousand years.', 'hero.merciful/hope|Let the dark’s servants go. They have lost enough.', 'hero.junkie/joy|A fight worth every wound!'],
  lo: ['soldier/joy|We did it. By all the gods, we did it.', 'peasant/joy|The sky is clearer. I swear the sky is clearer.', 'priest/joy|The bells are ringing in every temple. Let them ring all night.', 'elder/joy|I lived to see it. I will lie down content.', 'child/awe|The dark is gone! Is it really gone?', 'bard/joy|At last, a song worth the breath!', 'scribe/pride|A page I will copy with a steady hand.', 'merchant/joy|Open the roads and the stalls! The war is done!', 'traveller/awe|I have never seen anyone so tired look so glad.', 'noble/pride|The realm will feast for a month, and then rebuild for a decade.'],
  hi: ['soldier/joy|Look at the sky! The darkness is lifting!', 'peasant/awe|I did not think I would see it. I did not dare to hope.', 'priest/awe|The gods have answered. After all these years.', 'elder/joy|I held on for this. Every winter, every dark night. For this.', 'general/pride|The hardest war of our lives, and we won it.', 'survivor/joy|I am free. I am really free.', 'child/joy|The sky is blue again!', 'bard/awe|There are no words. I am going to find them anyway.', 'scribe/awe|History turned a page today. I had a pen in my hand.', 'noble/hope|Now we begin the work of living again.'],
});
FAMILIES['hero:captive'] = {
  exclusive: true, strict: true, povs: ['actor', 'witness'],
  lead: [['The hero was taken, and the realm lost its bright banner.'], ['A hero in chains is a story no one wants to tell.'], ['The dark took the hero alive, and that was worse than the alternative.'], ['They did not kill the hero. They kept them, and everyone understood what that meant.']].map((l, i) => [...l, ['The hero was seized, and the dark was patient.', 'The hero went into the dark and did not come out.', 'The road ended in a cell.', 'A hero was taken alive, and the realm did not dare ask what for.'][i]]),
  actor: { lo: ['hero/rage|You can chain the body. The rest, you will have to earn.', 'hero/fear|Do not let them see.', 'hero.hopeful/hope|Someone will come. Someone always comes.', 'hero.cynical/wry|A cell. How original.', 'hero.lonewolf/cold|No one is coming. Good. I do not want anyone else here.', 'hero.devoted/grief|They will not know where I am. They will think I left them.'], hi: ['hero/resolve|I will not break. I will not break. I will not break.', 'hero.despairing/grief|Perhaps this is where it ends. Perhaps this is where it should.', 'hero.saintly/hope|Even here, there are good people. Even the jailers.', 'hero.vengeful/rage|They will pay for this. All of them, one by one.', 'hero.honour/resolve|They can take my sword. They cannot take my word.'] },
  witness: { lo: ['soldier/grief|We heard the hero was taken. No one has heard more.', 'peasant/fear|If the dark took the bright one, it will take us.', 'priest/grief|I pray for the hero at every service. I do not know if anyone is listening.', 'elder/grief|It is a hard thing to be a hero. It is harder to be a captive one.', 'child/fear|Is the hero going to come back?', 'bard/grief|The hero is not dead, and not free. There is no song for that.'], hi: ['general/shame|We lost the field and the hero in one day. I cannot say which hurts more.', 'noble/fear|The hero will break. Everyone breaks. And then what do they know?', 'scribe/cold|The record shows capture. The record cannot show what comes next.', 'survivor/grief|They kept me for a month, once. I know what the hero is going through.'] },
};

// the hero and sovereign families speak only in their own words, and a kind never borrows another's
for (const k of Object.keys(FAMILIES)) if (/^(hero|dread):/.test(k)) { FAMILIES[k].exclusive = true; FAMILIES[k].strict = true; }

// some kinds are glad or grim by what happened, whatever family they speak in
export const SUB_VALENCE = {
  pos: ['legend:slain', 'legend:weapon', 'legend:wonder', 'legend:miracle', 'legend:found', 'legend:construction', 'legend:invention', 'legend:ward', 'legend:cleansing', 'craft:working', 'craft:mage-rises'],
  neg: ['legend:curse', 'legend:destroyed', 'legend:lost', 'legend:lich', 'legend:wonder-lost', 'craft:exhaustion', 'craft:darkage', 'craft:witchhunt', 'craft:assassination', 'craft:mage-dies', 'craft:mage-plot', 'craft:node-damaged', 'monster:failed-hunt', 'monster:abduction', 'monster:bewitch', 'monster:curse', 'monster:rampage', 'monster:theft', 'monster:conquest'],
};
