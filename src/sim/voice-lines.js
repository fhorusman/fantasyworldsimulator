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
