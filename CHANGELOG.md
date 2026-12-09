# Chronicle Atlas: version history

## 1.43 — Stage 43: songs
- Lives, battles, disasters, saints, founders, reigns, mages' works, grave scars and the dark sovereign are sung. Each song has a form, a named maker, its subjects, a refrain and at most two verse lines from real facts.
- Songs spread to near peoples (by border, trade, a hero's road and kinship), fade unless sung, are retold up to three times (numbers grow, enemies darken, heroes merge) and are sometimes forgotten and found again. A people keeps at most 20; a world at most 420.
- Small, capped effects: fame by culture follows songs known, marching songs lift an army by about 1% each, a sung ruler or founder lends up to 4 legitimacy, scar songs add awe and satires scorn, a refrain can become a saying, a great sorrow a day of remembrance, and what a people sings deepens the way it already leans (at most 0.03 on any one way, never the other way).
- Cards: a song card (as made, as sung now, who sings it, how it came to them), a Songs list on each culture and on a person's card, saying links, tooltips and a dictionary section.
- Fixed: `shrineChange` in `holy.js` could crash sorting by the capital of a realm that had none.
- Histories differ from 1.42.2 for the same seed.
- Tests: `test/songs.mjs`, `test/songs.cjs`.

## 1.42.2 — Test fix
- `test/demon.mjs` and `test/endings.mjs` now default to eight worlds (seeds 101 to 108) of 600 years, not three worlds of 500. Their checks count a handful of rare events (a hero beating the sovereign, a sworn companion rising, generals meeting a newcomer in four ways), so three worlds failed by chance whenever history changed. No check or threshold was changed.
- No change to the simulation; histories are the same as 1.42.1.

## 1.42.1 — Fixes
- A companion who swore to end a fallen hero keeps the oath when their own realm has fallen or cannot raise a hero; they swear from another realm and the record says so.
- Text: "an idealist" and "an ambitious" for those traits (creeds, rites, clergy, tooltip); no double space in a failed prophecy's record.
- The courage rule that sets when a hero strikes is centred on the bravery heroes usually have (66, not 50).
- Histories differ from 1.42 for the same seed.

## 1.42 — Stage 42: minds II
- Every principal has one life aim, chosen from temperament, values and culture. Reaching it brings calm, losing it brings bitterness; about a quarter are reached.
- A mage's aim is a work. Some become obsessed and risk more; the careful give up when it costs them.
- Heroes are received by each culture on their road, from a feast to shut doors. They learn from it, carry sayings between peoples, and are praised or condemned by what each culture honours.
- Shared values bind or strain a hero's company. Courage affects when a hero strikes, trials change temperament, values lean the ending, and a broken body can end the road.
- The sovereign wants what its sin wants, strikes sooner at the people of one who wounded it, treats that hero worse if taken, and grows rash or careless.
- New `src/sim/aim.js`, `aim-data.js`, `abroad.js` (stream `aim:<seed>`), `src/ui/aim.js`, new tests `test/aim.mjs` and `test/aim.cjs`.
- Histories differ from 1.41.1 for the same seed.

## 1.41.1 — Fixes
- A child of the first demon sovereign, travelling with a hero in disguise, was treated as an ordinary companion. Histories differ from 1.41 only in worlds where this arose.
- Names in records no longer link to the wrong person: a captain, reeve, chronicler or priest who shares a notable person's name is left as words, nobody is linked before their birth, and a living namesake in the record's realm is preferred to one long dead. Looking back at the dead still links to them.
- `test/legends.mjs` no longer counts echo records, which retell old events, as wrong links.

## 1.41 — Stage 41: bodies
- Rulers, generals, heroes and companions, mages, the demon sovereign and its generals have a body: six parts (seven for peoples with wings, a tail or fins), strength that fades with age by lifespan, and a ledger of wounds.
- Battles, beasts, duels, captivity, accidents and coups leave wounds that heal, scar or stay. A lost eye, hand or leg costs command, the sword arm or the road. Dwarves and gnomes make iron hands and legs.
- One named commander leads a realm's armies through a war; skill grows with battles.
- Mages are sometimes changed by their work.
- Each people reads a wound or change by its own culture: awe or scorn. This moves a ruler's claim, earns nicknames, can pass over an unfit heir, may lead the proud to hide a mark, and now and then brings mockery from a foreign court.
- The sovereign keeps its scars and remembers who gave them.
- Cards show wounds, readings and strength. New `src/sim/body.js`, `body-data.js` (stream `body:<seed>`), `src/ui/body.js`, new tests `test/body.mjs` and `test/body.cjs`.
- Histories differ from 1.40 for the same seed.

## 1.40 — Stage 40: minds
- Rulers, generals, heroes and companions, mages, the demon sovereign and its generals each have a mind: eighteen facets of temperament, twelve values, eight needs and up to a dozen thoughts.
- Values start from the person's culture. Kin deaths, defeats, victories, insults, trials on the road and great workings are remembered, and values decide how deeply.
- Minds bend court decisions, which traits a ruler gains or loses, generals' plots, and the way a person gives way under strain. An unforgiving ruler may go to war over an old wrong.
- Generals, mages and companions can now break under strain too.
- Cards say each mind in a sentence, with the numbers behind a click. Realm cards list the generals.
- New `src/sim/mind.js`, `mind-data.js` (streams `mind:<seed>:...`), `src/ui/mind.js`, new tests `test/mind.mjs` and `test/mind.cjs`.
- Histories differ from 1.39 for the same seed.

## 1.39 — Stage 39: what culture does
- Culture bends a realm's choices beside the ruler's character: readiness for war, envoys, goodwill between like and kin peoples, slave law, witch hunts, a mage's contentment, and how readily the dead rise.
- A ruler who cuts across the people's ways has a weaker claim, uneasier towns and more strain.
- Towns of other ways are let be, drawn in or pressed. Crowns forbid customs and force conversions; towns break away to keep their culture, and the people they came from may fight for them. The angry may take refuge in a welcoming neighbour's town.
- Inheritance follows custom: the worthiest child may take the throne, and a large realm may be divided in peace.
- Great events leave sayings, names for places, days of remembrance and taboos, which daughters inherit and neighbours take up. The chronicle sometimes quotes a people in their own idiom.
- New `src/sim/ways.js` (own stream `ways:<seed>`) and `src/sim/coined.js` (words only), new test `test/ways.mjs`.
- Histories differ from 1.38 for the same seed.

## 1.38 — Stage 38: cultures
- Every realm has a culture and every town keeps its own: ten leanings, customs, sayings and a family tree.
- A realm born from another starts as a copy of its origin's culture and then parts from it, faster after a bitter break. Cultures drift with land, war, trade, hardship, neighbours, rulers, faith and chance; far provinces grow their own.
- New culture card, culture rows on realm and town cards, a list on the Realms tab and a "Cultures" map mode.
- The history is the same as 1.37 for the same seed: culture is not yet used by war or law. New tests `test/culture.mjs` and `test/culture.cjs`.
- Fixed: when the top bar wrapped to a second line it covered the side panel's tabs (also present in 1.37).

## 1.37 — Stage 37: stitched stories and pacing
- Story cards for wars, heroes, ruling houses, great beasts and realms, told in chapters from the cause and effect links, with names linking to cards.
- Stories can be followed; the journal shows the current chapter of each, and pinned wars, beasts and realms show theirs.
- New "Year by year" view: weighty records stay, lesser ones fold into one line a year with one line per realm inside.
- Records of high importance carry a longer scene, on their card and in the year view.
- Interface only: the same seed gives the same history and the same records as 1.36. New tests `test/story.mjs` and `test/story.cjs`.

## 1.36 — Stage 36: voices that know the event, named hands, echoes
- A spoken line or opening is no longer reused: once a hand-written one has been heard, the voice builds a new one from the record's place, enemy, death toll, year or person. Rulers, heroes and the demon sovereign have their own words.
- New `src/sim/hands.js`: named captains, reeves, priests, envoys, and a chronicler for each realm (loyal, bitter, pious or sly), so two sides tell a war differently.
- New `src/sim/echoes.js`: records of importance 4+ are heard again (survivors, a vow, a memorial, a grudge, a name for a field), gathered into one record per realm per year.
- Removed two lines that could contradict their record.
- UI: cards for named people, a "Named here" list on records, an Aftermath category (off on the map by default), dictionary entries.
- The history is the same as 1.35 for the same seed; only words differ and echo records are added. New tests `test/dryness.mjs` and `test/identity.mjs`.

## 1.35 — Stage 35: depth review
- New `test/depth.mjs` counts the plan's depth targets over 5 worlds of 500 years. No change to the simulation, so histories match 1.34.
- Result: cults, prophecies and schisms all begin with a named person; named non-ruler actors in 6% of events (target 50%), 147 people with 3+ deeds per world (300), 1.6 relics with 3+ owners (20), 1.2 feud-led wars, revolts and schisms per world (5). A next batch is proposed in ROADMAP.md.

## 1.34 — Stage 34: outer gods and world ages
- New `src/sim/outer.js` (own streams `outer:<seed>`, `ages:<seed>`): 0 to 2 outer gods outside the pantheon with no blessing and no side. They send signs (a falling star, a drowned tower, a shared nightmare); named seers read them; a separate cult of whisperers pays for forbidden words in madness, blight and new sea horrors. Seers may delay or seal a god, and a failed closing costs the seer. When stir reaches 100 the stars align for 12 to 20 years: nearby realms lose stability and gain corruption. It cannot be slain.
- The world is divided into ages, closed by a sovereign's rise or fall, a calamity or a long span; each new age's record recalls the one before.
- UI: outer god card, age card, Outer gods and The ages in the Gods tab, a Seer title and an Outer god row on person cards. Voice: seven families and a recall kind. Dictionary: four entries.
- Histories shift from 1.33. Balance over 5 worlds of 500 years: wars 378 (was 348); speed +10%.

## 1.33 — Stage 33: prophecies and sacred beasts
- New `src/sim/prophecy.js` (own stream `prophecy:<seed>`): named prophets foretell a ruler's fall, a realm's ruin, a long peace or the fate of a sacred beast, with a date and a named doubter. They are judged against what happened; a true god leans on the world once and a false god never does. Failed prophets may be disgraced; a ruler may kill a prophet who names the crown; a true prophet may be made a saint.
- A faith may hold a great beast sacred: its realms will not hunt it, a warden keeps the rite, and its slaying by another faith leaves a grievance.
- UI: prophecy card, Prophecies and Sacred beasts in the Gods tab, Prophecy and Doubts rows on person cards, a Sacred row on beast cards. Voice: six families and two recall kinds. Dictionary: two entries.
- Histories shift from 1.32. Balance over 5 worlds of 500 years: wars 348 (was 380); speed unchanged.

## 1.32 — Stage 32: the dead, saints and ascension
- New `src/sim/saints.js` (own stream `saints:<seed>`): named people who died memorably (a burned heretic, a founder, a high priest of long service, a keeper killed at a holy place, a blameless feud victim) are venerated, may be named saints by their faith's high priest, gain a shrine that sends offerings, miracles (real only for a true god), feasts counted in years since the death, and rarely an ascension as patron.
- The world's cosmic frame now says what the faithful hold becomes of the dead. A shrine in the hands of another faith is carried away or desecrated, and a faith may go to war for it (cause "Saint's shrine").
- UI: saint card, The dead and the saints in the Gods tab, a Saint row on person cards. Voice: six families and a recall of years since a death. Dictionary: four entries and the new cause.
- Histories shift from 1.31. Balance over 5 worlds of 500 years: wars 380 (was 400); speed unchanged.

## 1.31 — Stage 31: demon cults and cult takeover
- New `src/sim/cults.js` (own stream `cults:<seed>`): cults arise where famine, a crushed uprising, plague, taxes or corruption give reason, each under a named hierophant and wearing the face of one sin. Recruits are named people whose reason comes from their own record (grief for a feud death, a disgrace, exile, a broken debt) or from the land.
- A cult hides, is exposed, and is sheltered or crushed. A large one in a weak realm may take it, rule in secret for 5-15 years, then be laid bare. Neighbours cool towards the realm and may go to war to cast it down (cause "Cult-ridden realm"). It ends by overthrow and the realm keeps a stain.
- UI: cult card, Demon cults list in the Gods tab, Cult row on person cards. Voice: six families. Dictionary: three entries and the new cause.
- Histories shift from 1.30. Balance over 5 worlds of 500 years: wars 400 (was 388); speed unchanged.

## 1.30 — Stage 30: kin, rivalry, feuds, marriage and debt
- New `src/sim/ties.js` (own stream `ties:<seed>`): named people now have kin and ties. About a third of new notables gain a relative of the same house; unrelated adults of different houses marry, and a match across a border warms both realms.
- Rivalries (including a priest passed over for the high priest's staff) end in brawls, duels, denunciations, reconciliation or a blood feud. Feuds kill kin, raise unrest in both towns, pass to kin or house-mates and end in peace. A killing across realms leaves a grievance the war code reads, and a feud is a new war cause, "Blood feud".
- Exiles may be sheltered across the border; the debt is repaid (friendship) or broken (rivalry). A denounced notable is disgraced, which can feed a heresy.
- UI: Kin and Ties rows on person cards, Blood feuds and Recent marriages in the Gods tab. Voice: six families. Dictionary: six entries and the new cause.
- Histories shift from 1.29. Balance over 5 worlds of 500 years: wars 388 (was 380); speed about 7% slower.

## 1.29 — Stage 29: heretics, prophets and faith change
- New `src/sim/creed.js` (own stream `creed:<seed>`): a schism now starts in a named person. Preachers arise from corruption, famine, sickness and unrest, or from a priest driven from the altar or a keeper who fled. Each teaches purity, mercy, authority or a vision.
- The realm tries the preacher (tolerates, makes them recant, exiles or burns them). A burning draws followers. Enough followers in enough towns found a new faith.
- A vision preacher: a true god answers, a false god gives only hope.
- Older records now name people: every old-style schism names its founder and a ruler's conversion names its missionary.
- UI: heresy card, Heretics and prophets list, a Creed row on person cards. Voice: heresy, trial, burning, prophet and false prophet, and a memory kind for a faith that splits again. Dictionary: heretic, prophet, missionary.
- The old die-roll schism fell from 6% to 4% a year. Histories shift from 1.28: wars 380 (was 342) over 5 worlds of 500 years.

## 1.28 — Stage 28: great rites, omens and taboos
- New `src/sim/rites.js` (own stream `rites:<seed>`): each god has a signature rite by domain with its own season and taboo. Each faith holds a great rite every 10-30 years at the realm of its high priest, led by a named priest.
- Divine power: a true god answers fully, a false one at half strength; a holy place nearby helps; a ruler who skimps on the cost weakens the rite. Blessed rites lift legitimacy, stability, calm, stores or gold by domain.
- Ill rites leave omens (war, a new crown, a lean year, a sickness within 15 years), settled later as true or false, with a record each. The priest may be driven out or stoned.
- Rulers sometimes break the taboo of the rite; the priest speaks against it.
- UI: rite and omen cards, lists in the Gods tab. Voice: five faith families and two memory kinds. Dictionary: great rite, omen, taboo. New ledger lines: "Rites and feasts" and "Rite offerings".
- Histories shift a little from 1.27: wars 342 (was 372) over 5 worlds of 500 years.

## 1.27 — Stage 27: the priesthood and named people
- New `src/sim/folk.js` (own stream `folk:<seed>`): named people made only when needed and kept on cards; dormant unless they hold a post.
- High priests of every faith with a few thousand followers, with recorded successions; a zealous head swells pilgrimages.
- Keepers of holy places (oracle, warden or abbot) with fates when a place falls; holy orders sworn at a faith's busiest holy place, which make relic theft rarer and are scattered when the seat is lost.
- Holy records now name people: the captain who answers for a theft, the forger of an exposed fake, the elder who recognises a found relic, the priest who leads a great pilgrimage.
- UI: person and order cards, Priesthood and Holy orders lists in the Gods tab, keeper and maker rows. Voice: new head, order sworn and scattered, and a memory kind for a quick second succession. Dictionary: four entries.
- Histories shift a little from 1.26: wars 372 (was 355) over 5 worlds of 500 years.

## 1.26 — Stage 26: holy places and relics
- New `src/sim/holy.js` (own stream `holy:<seed>`): 6-12 holy places per world, claimed by a god's faiths and by faiths strong in nearby towns; pilgrimages, great pilgrimages and pilgrims who die on the road; offerings earned by the keeping realm ("Pilgrims' offerings" in the ledger).
- Shrines change hands with their town; the faithful gain a grievance and a new cause of war, "Holy place".
- Relics (a few per world, fake for every false god) are kept, stolen by bands, carried off, destroyed, sold and bought back, lost and found, or exposed as forgeries; each has a card with its history. A faithful keeper gains legitimacy from a relic of its faith.
- UI: holy place and relic cards, lists in the Gods tab, tooltips, locate, history scopes, icons.
- Voice: pilgrim speaker, six faith families (pilgrimage, shrine lost and restored, relic lost, found, forged), recall kinds `shrine-again` and `relic-again`.
- Dictionary: holy place, pilgrimage, relic. `test/holy.mjs` checks counts, fakes, determinism, events and shrine wars.
- Histories change from 1.25 on: wars 355 (was 390) over 5 worlds of 500 years.

## 1.25 — Stage 25: the making of the world
- New `src/sim/myth.js`, drawing only from its own stream (`myth:<seed>`): each world gets one of five cosmology frames (turning wheel, two powers, overthrown elders, hidden maker, unmade world), mixes two motif sets (Norse, Greek, Hindu, Buddhist, Zoroastrian, Abrahamic, cosmic) and tells a six-part true myth (beginning, shaping, first peoples, first wrong, sundering, end foretold). All names and figures are invented.
- True and false gods: 0-2 per world are false (born of a legend, omen, ancestor-cult, boast or comet). A false god keeps its temples and rites, but its claimed miracles give only a little hope, and it never blesses a hero. Rarely, long and wide worship makes a false god true (`ascent` record).
- Every people has its own version of the myth: its patron god gets the credit, a rival the blame, it keeps the sundering secret, names itself first or promises itself first place at the end (two bends each). The Gods tab has a toggle between the true myth and each people's version; the true view also shows what each god really is and the marks the myth left (named ley lines, a holy site, a holy day, a taboo, a grudge, the prophecy).
- The four longest ley lines carry names from the myth (for example "Vein of ..."), written along the line on the map when zoomed in.
- Fix: a god's sex now follows its title ("Mother of Roots" is a goddess, "the Dawnfather" a god).
- Voice: a new strict kind for a false god made true (`faith:ascent`), and a memory kind: a schism recalls the founding myth of the parent faith (`recall:founding-myth`).
- Dictionary: true god, false god, creation myth, a people's version; ley line entry mentions named lines. `test/myth.mjs` checks frames, versions, gender, named lines, the separate random stream, determinism and false-god rules.
- The history of a seed changes only where a false god is involved (blessings, miracles); nothing else draws differently.

## 1.24.8 — Loose ends: plain records, people's memory, tests
- New `Plain` button in the toolbar: shows each chronicle entry as the bare record (`event.plain`) without the spoken reactions; the choice is remembered. New `src/ui/view.js`, a dictionary entry and a tooltip. `test/plain.cjs` checks it in a browser (`CHROME=/path/to/chrome node test/plain.cjs`).
- Memory of people: a hero back at a town they walked before, a crown shaken again within 40 years (`{times}`), a ruler breaking down again.
- `test/voice.mjs`: the sovereign counter now reads the names of every reign (it reported 0 before; it now reports the sovereign's own lines) and fails if the sovereign never speaks; it prints how often each kind of memory fires.

## 1.24.7 — Gods, faith and memory
- Faith events speak by what happened, in strict kinds: festival, mission, martyrdom, schism, a realm adopting a faith, a purge (actor, victim and onlooker), and miracles. Lines and openers name the deity and creed of the record through the new tokens `{god}` and `{faith}`.
- Memory: a record may now end with a line from someone who remembers the past. Kinds: the same place struck again (near, within 15 years, or far; glad for a repeated festival), a pair of realms at war again (`the third time`), a peace after a long war, and the fall of an old realm. Tokens `{ago}`, `{times}`, `{age}`, `{foe}`. The memory index (`sim._recall`) is voice-only and never touches the history.
- `test/voice.mjs` counts memory lines and faith records.

## 1.24.6 — Servants and heirs
- New strict kinds in the sovereign's voice: its birth (witnesses only, portents and dread), a hero who takes the throne (the new sovereign by sin, and the stunned realm), a sworn general (the named general speaks, in the colour of the sovereign's sin), and a host that eats its own (the named commander and its witnesses).
- New speaker `named.<sin>`: the named servant of the record.
- `test/voice.mjs`: bittersweet endings are exempt from the glad-word check.

## 1.24.5 — Strict voices
- Fix: the Song of a fallen hero no longer carries hopeful chatter or the dead hero's own boast. Hero records are routed by what the record says happened (epic by its outcome, duels by win or loss, death, fall to the dark, capture, defeat, triumph) into their own strict families.
- Strict kinds use only their own hand-written lines, with no borrowed templates or generic leads. A dead hero speaks only in lines tagged `hero.slain`.
- Events are now glad or grim by what happened (SUB_VALENCE): a ruin, curse or failed hunt takes only grim feelings; a slain dragon or a forged weapon takes no grieving or fearful ones.
- `test/voice.mjs` checks that dead heroes stay silent in their own song and grim songs have no glad word.

## 1.24.4 — Personal voices
- A speaker now speaks by status, state and personality. Lines can name tags after the role: `ruler.proud.strained/shame|…`, `hero.vengeful/rage|…`, `sovereign.wrath|…`. Rulers: temper, any trait, mood, creed, strained, old, young. Heroes: nature, belief, trait, situation, renowned/novice, alone/allied. Sovereign: its sin.
- A line naming more of the speaker is likelier to be heard; templates take the feelings the personality leans to (PERSONA_TONES), limited by the event's valence.
- New families: hero:{deed,call,war,loss,love,bond,trial,end} (first person, by name), dread:{war,corrupt,kin,plot} (sovereign by sin, servants), gossip:{decision,trait,epithet,breakdown} in the ruler's own words; ~120 ruler lines added to war, battle, raid, disaster, peace, burden, unrest and court, and `war:declare` personal lines.
- History unchanged for the same seed; `test/voice.mjs` also counts personal speakers.

## 1.24.3 (6 Dec 2026) - The chronicle finds its voice
The records read like a ledger ("X declared war upon Y. The cause: ..."). Now every record is wrapped in a reaction and
in the words of the people it touched, so the history reads as a story. Same seed, same history: `test/voice.mjs`
checks that events, places, realms and causes are identical with the voice on and off, and that two runs give the same words.
- New `src/sim/voice.js` (engine) and `src/sim/voice-lines.js` (words), used by `sim.log()`. It only adds words and
  never draws from the simulation's random numbers. The original record stays whole inside the story (kept as `plain`).
- Every record is voiced (42 families of words cover all 222 kinds of record).
- Anyone may speak: ruler, noble, general, soldier, priest, merchant, peasant, elder, child, rebel, raider, mage, bard.
  A speaker is named by who they are and whose side they stand on ("A farmer of Hartefield wept: ...").
- Two points of view: a war, battle, raid, tribute, insult, uprising or peace gives one voice to the one who did it (or
  won) and one to the one it was done to (or lost). One-sided events (disasters, beasts, famine) give a victim and a witness.
- The size of the event changes the words: deaths read from the record, army size, importance. A flood that killed 61 is
  narrated differently from one that killed 10,630, and its speakers sound different (a shrug, then grief and awe).
- A ruler's words follow their temper (fury, cold, soft), taken from their traits. Wars speak to their cause (22 kinds);
  a vengeance war names the town that was raided.
- Variety: about 800 hand-written lines, plus reactions built from about 100 templates that name what happened ("the flood",
  "the new tax"). A line heard lately for the same kind of record is skipped. Measured over 9,000 to 10,000 records: about
  3,000 different spoken lines, about 3 uses each, a line heard again within 3 records of the same kind 0.1% of the time.
- Not yet: a "plain records" switch in the chronicle view (the plain text is kept in `event.plain`).

## 1.24.2 (6 Dec 2026) - Performance and memory
Same seed, same history: every change below was checked against 1.24.1 on seeds 3, 7, 42 and 1234 (identical
records, realms, places and borders).
- Skipping years in the browser is about 6 times faster (+300 years: 183 s to 31 s on the test machine). The map is
  redrawn every 2.5 seconds while years are skipped, not every half second, and nothing animates meanwhile.
- The map textures go to the graphics card only when a pixel changed. The pulsing selection rings are drawn over a
  saved copy of the map's lettering and symbols instead of redrawing all of them 30 times a second (the rings now
  sit above the symbols).
- The simulation is 20-25% faster per year (seed 42: 113 to 85 ms; seed 7: 89 to 72 ms).
  - A realm's places are kept in ready lists, rebuilt only when a place changes hands or state.
  - A grid of 160 km squares finds nearby places without walking the whole list.
  - Ways between two places are remembered until the roads change. Roads that re-sync unchanged no longer throw the
    remembered ways away, and ways at sea are kept even when they do change.
  - Territory spreads through typed-array queues; ground patches are only re-measured when ownership changed.
- Memory: route lines on records are stored in whole km, records without tables share one empty list, and monster
  habitat lists use compact integer arrays. The new caches are capped (20,000 remembered ways, 500 route fields).
  Overall memory is about the same as 1.24.1 (heap 72 MB against 76 MB at year 400).

## 1.24.1 (6 Dec 2026) - Playtest fixes: causes, distances and bugs
From the v1.24 playtest (8 seeds, 4,400 years). Stale cause links (over 30 years) fell from 1,074 to about 400 per four seeds.
- Fix: a hero who slays a general sitting on its realm's throne no longer leaves the throne empty for the rest of the
  year; and no realm ends a year with a dead ruler.
- Fix: demon war cards named the corner ocean of the map as the camp; they now name the dominion's capital or the seat.
- Fix: sea serpents and leviathans no longer march overland; they serve only against towns on the shore.
- The demon host's march now slows on rough ground, and a road route gives its own km with its days.
- Wording: no more "the The ... War", "1 years", "Lasted 0 years" or "0 people died". A realm raiding the town it was
  named after says so.
- Causes: a grudge keeps the record of its current reason only, so a war over settlers no longer cites an old insult.
  Bankruptcy, defeat, lost towns, victories and conversions count as causes only for 20-60 years. A realm conquered
  in a war falls because of that war.
- Causes: great beasts cite only fresh deeds (a report no longer cites a raid on another realm centuries before);
  a rampage cites the plot, the failed hunt or the sovereign's war that set it off; a hatchling cites nothing.
- Causes: opportunistic raids strike only a woe that truly hurt (a stampede turned back does not count) and only
  towns near where it struck, preferring thin watches. Uprisings cite disasters, famines and plagues only where they
  touched the rebels, with the grievance named on the card first.
- Causes: demon conquests and marches cite the realm's own brush with the host, not the sovereign's last deed on the
  far side of the world. Each hero deed follows from the hero's previous one.
- Causes: drought fires start inside the drought; dens count as burned out for 8 years only; "a new generation" leaves
  an alliance only after 25 years in it; wars of the dead have their own kind, "Hunger of the dead"; a breakaway's
  rise is shared with the realm it left.
- Distance: heroes travel at most about 3,000 km a year (sea legs count for less). They march toward a far sovereign
  over several years, and companions too far away cannot answer.
- Distance: no party outpaces its kind (armies 36 km a day overland, envoys 60; swimmers, fliers and ships capped
  too); raiding parties take to their boats in 4 days, not 15. Realms hunt beasts only within 1,200 km unless
  wronged, and demand tribute only within 45 days' march. A beast sent by the sovereign strikes only a front within
  900 km of its lair.
- History differs from 1.24.

## 1.24 (5 Dec 2026) - The demon dynasty
- A sovereign takes consorts and, as its war lasts, has children: Lust up to 100-200, Sloth 1-2, others 10-20.
  Children of Lust are fit for war duty at 10, others at 18. The young are only counted; some grown ones are named
  princes and princesses. The sovereign is a poor parent and their loyalty wears away.
- Rarely a grown child joins a hero in disguise: to kill, to be unmasked, or to turn on the parent.
- After the fall, consorts and children meet fates: revenge, hiding, shunning, founding a realm, killing or execution;
  those who turned may marry the hero, flee, or rarely die of guilt. Hidden children can surface when grown.
- Sovereign, person and dictionary entries. New: `src/sim/dynasty.js`, `test/dynasty.mjs`. History differs from 1.23.1.

## 1.23.1 (5 Dec 2026) - Deadlier assassins
- About 1 attempt in 10 now kills the hero (was under 1 in 25). Heroes stop fewer attempts, and an attempt that gets
  through is likelier to kill. History differs from 1.23.
- Fix: a realm named after a long-dead person ("Horde of ...") no longer links to that person in later records.

## 1.23 (5 Dec 2026) - Assassins and redemption
- A sovereign that has heard of a hero (fame 3 or more; news takes longer from far away) can send an assassin: a
  corrupted person or one of its sin servants. At most one attempt every few years.
- The sin sets the method: open challenger, sleep-bringer, seducer, resentful double, war band, hired blade, poisoner.
- An attempt can kill the hero, cost a companion, buy one, wound the hero, or fail.
- A corrupted assassin who is stopped is rarely saved. The saved one joins the hero, goes home, hides, atones in a
  temple or turns bandit, and what became of them is told some years later.
- Hero, sovereign and person cards, dictionary and a new "Murdered" ending.
- Fix: a hero who takes the throne no longer keeps a host larger than the new might allows.
- New: `src/sim/assassins.js`, `test/assassins.mjs`. History differs from 1.22.1.

## 1.22.1 (5 Dec 2026) - Heroes press the war; the dark grows
- Hero records are their own chronicle kind and journal group, apart from the demon sovereign's.
- A Key button shows or hides the map's colour legend; phones start with it hidden.
- Heroes attack within a few years of their calling and the sovereign is attacked at least once a decade. Early attacks
  break guards or fail; no throne falls before year 20. Wars mostly end in 20 to 40 years; exceptional sovereigns last longer.
- Every war won swells the host. A winning sovereign can come to hold about half the world's settled places.
- Sovereigns are no longer born on seats from which their host cannot walk to the world.
- History differs from 1.22.

## 1.22 (5 Dec 2026) - Seven sins, sin servants and the sovereign's castle
- Each sovereign is ruled by one of seven sins, never the same as the last born one. The sin shapes targets, movement,
  corruption, captive fates and the opening it leaves to heroes. The world learns it only after enough witnesses.
- Sovereigns move and leave a trail; a wounded one withdraws to its castle.
- Sin servants fill the host, can lead fronts, and three named ones guard the throne.
- The sovereign builds a headquarters castle; it stays as a ruin, and a risen hero inherits it.
- Wars last 20 to 50 years. A hero without allies and backing always fails. In year 50 a last alliance ends the war.
- Wider empires open fewer wars and face more revolts.
- New: `src/sim/sins.js`, `test/sins.mjs`. History differs from 1.21.

## 1.21 (5 Dec 2026) - Endings and succession by corruption
- Every finished hero now has an ending (bad, normal or good) told in a tone, chosen from the hero's record.
- Beaten heroes may be taken alive: tortured, devoured, enslaved, kept as a trophy or sealed in crystal. The living may
  walk free when the sovereign dies.
- Victors may go home, set out again, marry a sweetheart, keep a harem, claim a promised hand and crown, be left alone,
  be crippled, be stabbed in the back or be lost through a portal. A sweetheart may die in the hero's place.
- Courts that back a hero may promise a hand and the crown with it.
- Succession by corruption: a victor may become the next sovereign at once, inheriting dominions and generals. Generals
  serve, challenge, rebel, wake or flee; dominions stay, revolt, break apart or appeal to the former hero; companions
  follow, hide, swear to hunt it or to redeem it; the other heroes turn on it. A hunter may be marked as a hero.
- News spreads by distance: celebration, rumour, proof. Courts strike, pay tribute, deny, submit or shut their gates.
  Faiths call a new hero, the hometown is shunned, a promised match becomes scandal, heroes are distrusted for 30 years.
- The new sovereign is weaker for 4 years, and can rarely be brought back by one who swore to redeem it.
- The ruling sin is recorded (it has no effect before stage 22).
- Hero and sovereign cards, epic and dictionary updated. New: `src/sim/endings.js`, `src/sim/succession.js`,
  `src/sim/reckoning.js`, `test/endings.mjs`. History differs from 1.20.

## 1.20 (4 Dec 2026) - Tragedy cards and hero traits
- Eight cards: the town that burned, a companion falls, the knife at night, too late, the hostage choice, the ungrateful
  crowd, the face of the enemy, first defeat. Three answers each, chosen by nature, belief and traits (no viewer pick).
- 25 hero traits, gifts and scars, that change growth, courage, companions, love, friendships and the pull of the dark.
  A hero keeps up to 5; opposites push each other out.
- Strain and breaking points; "a way back" can heal a scar. A known general may be redeemed or secretly spared.
- Companions can now be bought away, so betrayal stays possible. Quarrels between sweethearts vary a little more.
- Hero card, tooltip, epic and dictionary updated. New: `src/sim/trials.js`, `src/sim/herotraits.js`.
- `test/legends.mjs` now accepts a name in a record dated one year after the death (deaths told the next year).
- History differs from 1.19.4.

## 1.19.4 (4 Dec 2026) - Harems
- Harem: three or more sweethearts at once (romancers and heroes of rare charm can hold several). It ends below two.
- Sweethearts become cordial, sworn sisters, brothers or siblings, or rivals in love; rivals may drive one away.
- Charm and fame soothe jealousy. Heroes are more charming, draw more companions, and romance is much more common.
- A harem without rivals adds a little strength at the throne. Hero card, epic and dictionary updated.
- History differs from 1.19.3.

## 1.19.3 (4 Dec 2026) - Sickness, accident or old age
- "Old age" now only for those who reached the start of their people's natural span. Earlier deaths of that kind are told
  as a sickness or accident (a childhood fever or the like for the young). Applies to everyone.
- Wording only: the course of a history is the same as 1.19.2.

## 1.19.2 (4 Dec 2026) - A hero's death is explained
- Fixed: a newly called hero or companion could carry a hidden early death, shown only as "old age" (seed 525883: Vorath
  the Lantern, a beastman, at 25). Heroes and companions now live out their people's natural span.
- Deaths of heroes and companions from age now have their own record with the cause, and the epic names it.
- History differs from 1.19.1 for the same seed.

## 1.19.1 (4 Dec 2026) - Heroes meet, hold summits and fight together
- Heroes seek each other out, notice each other from further off, and more of them walk at once. First meetings are recorded.
- Summit of heroes: all walking heroes meet; ends in a sworn alliance, a pact, a divided company or blood.
- Shared assaults: party members, sworn heroes, friends, and sometimes rivals or strangers join the one who dares the throne.
- Balance: no hero dares the throne before 11 years on the road; the sovereign is 20% stronger on its own ground.
- New: `src/sim/summit.js`. History differs from 1.19.

## 1.19 (4 Dec 2026) - Companions, romance, hero relations and retreat
- Heroes gather companions on the road (more with fame, might and a romancing nature). Each has a reason to follow, a belief,
  a bond and a grievance; they add strength, fall in battle, leave or betray.
- Romance between grown people (18 or older) grows with time and shared danger; several courted at once breeds jealousy.
  Every hero is now at least 18 when called.
- Living heroes become friends, rivals, enemies or party members. Parties walk the leader's road and can split.
- A beaten hero may flee, at the cost of a companion, a town or fame; learns a weakness; at most twice. Flights are red on the map.
- Hero and person cards, journal, epics and four dictionary entries cover all of it.
- New: `src/sim/company.js`. History differs from 1.18.

## 1.18 (4 Dec 2026) - Many heroes and their roads
- Up to five heroes live at once: one when the sovereign grows feared, more as its fame and dominions grow. The gods' strength
  is thinner when shared.
- Each hero has a nature (liberator, battle junkie, romancer, honour-bound, chaotic, ruthless, idealist, cautious, reluctant,
  avenger) and a belief (god, justice, glory, coin, freedom, own people) that choose where they go and when they dare the throne.
- Errands: free dominions, break columns, hunt great beasts, help or charm towns, train, strip towns for supplies, ask realms
  for backing (easier with fame).
- Each hero's road is recorded. The hero card lists it stop by stop with the feats; the map draws it with numbered stops that
  explain themselves on hover or press.
- New: `src/sim/heroes.js`. History differs from 1.17. Not yet built: allies as people, romance, hero relations, retreat,
  tragedy cards, endings, the seven sins.

## 1.17 (3 Dec 2026) - Wonders and lost knowledge
- A goddess of love and fertility joins the pantheon of every world.
- Great wonders, one of each in the world at a time: Great Temple of Love (growth +60%, room for 25% more people), Great Library
  (technology and magic grow faster, higher magic lore, more pupils, better expeditions), Cathedral-Fortress, and the one-off
  Golem Foundry, Sacred Grove and Prophecy Engine that need a great mage. Long tunnels (3 borings or more) count as a Great Tunnel.
- Wonders are built, used, damaged, repaired, lost, restored or destroyed. Legendary arms lost for long may be destroyed.
- Expeditions recover lost knowledge from fallen seats of learning.
- Cards for wonders and legendary arms, "Works" on their makers' biographies, journal entries, three dictionary entries.
- Fixed: a road that fell to ruin kept its closed stretch.
- New: `src/sim/wonders.js`, `test/wonders.mjs`. History differs from 1.16.2. Canals and skyships are not built.

## 1.16.2 (3 Dec 2026) - Dwarf tunnels and tolls
- Dwarf tunnels are far cheaper and faster: a block costs 1.2 (it was 3) and takes 0.8 (it was 2), about the price of a plain road and quicker.
  The tale: their mines give the tools and know-how, and the spoil beds the road. Other peoples still pay 12 and need great learning.
  Four test worlds of 250 years gave 20 dwarf tunnels (one in two worlds before).
- A realm that takes land under another realm's road may tax it and may shut its stretch, but never tears it up. In peace it takes a toll
  (2.5% of the road's cost a year, a new income "Road tolls"); at war with the builder it closes its stretch to everyone, so the road's
  speed bonus is gone there. Both end when the land changes hands again; the road itself stays.

## 1.16.1 (3 Dec 2026) - Back keeps your place
- The card's Back button, and "Back to the card" from the chronicle, return to the same scroll position and open sections you left,
  so you can go on reading where you stopped. Works from a tab list to a card and from card to card.

## 1.16 (3 Dec 2026) - Cohesion and union
- Every realm is measured for how well it holds together. Places that no land, navigable river, own road or own port chain joins
  to the capital are cut off, and the years are counted. Cut-off places lose tax (2% a year, up to 30%) and grow restless after
  the second year, so they rise or break away more often.
- Realms seek union. They build roads over open or own ground to join the pieces, and the end towns and one town near the middle
  become hubs. Roads cost crowns and years by ground and builder: plains are cheap, mountains very dear, peaks closed; a people at
  home on a ground builds there for about half; only dwarves tunnel cheaply, others need great learning and pay four times as much.
  A road halves travel time. A foreign owner on the way cuts it.
- Rivers are roads: navigable stretches (until a fall or rapids) are about 2.5 times faster downstream and a little faster upstream.
- Two new causes of war: "The town in the way" (a foreign town between a realm's core and a cut-off piece) and "Enclave" (a small
  foreign town ringed by the realm's land). Such wars aim at one town and end when it falls.
- Pioneers prefer sites that join their own ground.
- Map layer "Hubs & cut-off places", realm card "Holding together", place rows, journal group "Joining the realm", four new
  dictionary entries.
- New: `src/sim/cohesion.js`, `src/sim/roads.js`, `src/ui/union.js`, `test/cohesion.mjs`. History differs from 1.15 (new wars, roads, pioneer choice).
- Not yet: overseas parts as sovereign daughter realms, buying an enclave.

## 1.15 (2 Dec 2026) - Settlers
- Peoples claim the ground they love. Humans and gnomes want any open land beside their towns, claim more often and are less
  held back when their army is stretched. Elves and fae prize forest, dwarves mountains, hills and mines, lizardfolk marsh and
  fresh water, merfolk the sunlit shallows. Each has its own pioneer reach (merfolk and birdmen the longest).
- Orcs and beastmen claim little and settle mostly when driven by hunger, a crowded town or defeat.
- Hunger and crowded towns push pioneers out first for every people.
- War and settling are weighed together: while open ground lies within reach of a settler people's towns, a war of plain conquest
  tempts them less (not wars of right, holy wars or hunger wars).
- A claim now says what it was made for: "claimed for its forest", "for its mountains and hills", "for open land beside its towns".
- New dictionary entry "Settler peoples"; the claim entry explains hunger and crowding.
- New: `test/settlers.mjs`. The same seed still gives the same world and, within 1.15, the same history; it differs from 1.14 because claims and wars changed.

## 1.14 (2 Dec 2026) - Biographies
- Every notable person has a card: rulers, heroes (and fallen heroes), demon generals and former generals, great mages, outlaw
  leaders, nicknamed people, famed generals, and the smiths, inventors and builders of legendary things. The card shows when they
  lived and died, whom they served, traits and belief, parent and children, deeds, the hero's feats and epic, the mage's workings,
  the band they lead, and every record that names them (the latest eight, the rest under "Read older entries").
- Names of notable people, and of the demon sovereigns, are links wherever the chronicle writes them: the journal, all records,
  summaries, event cards, histories and the toast. Click a name to open the card; hover for a short description. Where two
  people share a written name, the link goes to the one alive in the year of the record, then to one of a realm the record is
  about. Ordinary people stay plain text.
- Reading a biography changes nothing in the simulation: the same seed gives the same history as 1.13.5.
- New: `src/sim/notable.js` (who is notable, read-only), `src/ui/legends.js` (the card and the person's records),
  `test/legends.mjs`.
- Wonders and the recovery of lost knowledge, the other half of the old stage 14, are now stage 17.

## 1.13.5 (2 Dec 2026) - Legions, generals and camps
- The sovereign's army is a reserve of creatures, counted by kind (goblins, wolves, trolls, spiders and so on, plus the
  dark-born it breeds), mustered from the dens in reach. It needs no money: the monsters follow its authority.
- The sovereign sends several generals to several realms at once (up to four, as its might grows). A general is a corrupted
  ruler or a warlord raised from the host. Each front takes a share of the reserve, never against a realm it cannot beat.
- A front marches overland from a camp, by the roads of the realm it attacks when they are faster or by a path of its own across
  any land, and builds a camp near its target and a new one wherever it moves on. Camps are on the map.
- Up to three battles a year per front. Defenders use the ordinary modifiers (terrain, walls, wonders, technology, faith, their
  commander, a great mage) and allies, vassals and overlords come to their aid when they can reach the place.
- The host eats the townsfolk it beats and those around its camp; when there is nothing left to eat it eats its own weakest
  and fights worse. A battle card shows the host by kind with the losses, and the defenders and their allies.
- Apex beasts that follow the sovereign are sent to raze the cities of a realm under attack.
- When the sovereign falls the creatures go back to their lairs.

## 1.13.4 (2 Dec 2026) - The host is made of monsters
- The sovereign's host now fills each year toward the strength of the dens and great beasts within 650 km of its seat and
  dominions (creatures times fighting weight; beasts count half their might). The creatures it musters leave their dens, so
  clearing dens or slaying beasts nearby starves it. Battles kill monsters for good. People eaten in dominions fatten the
  nearest dens. The sovereign's card shows the host against what is in reach.

## 1.13.3 (2 Dec 2026) - Held places in the sovereign's colour
- Places the sovereign's host has taken during a war still under way are painted dark plum on the political map, before
  the whole realm falls.

## 1.13.2 (2 Dec 2026) - The sovereign goes to war
- The sovereign now wages real wars. It picks a realm that has not bent the knee, calls a host of monsters from the dens
  and lairs near its seat, and fights it battle after battle over the years. Each battle is in the chronicle with the
  monsters named. A won battle takes a place; when the capital or half the lands fall the realm becomes a dominion. A
  host that is spent withdraws and the realm survives. A ruler who is evil enough may still submit before the first battle.
- Dominions are painted dark plum on the political map (the sovereign's colour). The sovereign's card shows who it is at war with.

## 1.13.1 (2 Dec 2026) - Startup fix
- The page stayed on the loading screen: the layers panel had no legend icon for the bandit and pirate marker group (added
  in 1.11), so start-up threw. Added the icon, show start-up errors on the loading screen, and made `test/guide.mjs` fail
  when a marker group lacks a legend icon.

## 1.13 (2 Dec 2026) - Demon sovereign and calamities
- A unique demon king or queen (the sovereign): first born in year 100, the next 100 years after a hero slays it.
  Very aggressive: it assaults realms with a host of monsters, refilled from the beasts, and never makes peace.
  Invincible except against heroes.
- Corruption is gradual: a ruler's exposure builds each year, faster for evil traits, slower for good traits and faith.
  A corrupted ruler becomes a general and the realm falls under the sovereign. Willing realms join more easily.
- Dominions lose their own wars; each year some people are eaten by monsters or enslaved.
- Heroes are called as the sovereign gains fame, grow fast toward its power, and are reborn while it lives. Each has a
  chronicled journey and an epic, win or lose. A hero may fall to corruption and lose the status.
- After the sovereign falls, corruption is sorted into shallow, medium and deep. Freed realms keep a stigma that lasts
  for generations, heavier for realms that joined willingly.
- Calamities: rare great disasters, and neglected fires that burn whole forests and then smoke people out. The world recovers.
- New inspector cards, journal group, chronicle scopes, map marker, period summary line, 15 dictionary entries,
  `test/demon.mjs`. Same seed still gives the same history.

## 1.12 (2 Dec 2026) - Apex monsters
- Beasts now have a temperament (devourer, hoarder, abductor, cursebringer). They hunt people, rob gold for the lair,
  carry off or curse the children of rulers. Hostages can be rescued by hunts; curses lift when the beast is slain.
- Ten new kinds: Great Wolf, Iron-hide Lion, Phoenix, Roc, Sphinx, Nine-Tailed Fox, Forest Warden, Storm Bird, Nian and
  Strait Horror. Some breed, some return after death, one asks a riddle, one bewitches rulers. A world holds 7 to 10.
- Beasts grow with age and with fulfilled desire, and never die of sickness or age. Past its potential a beast grows
  toward 40% of the strongest realm in reach, so over-strong realms cannot farm it.
- A realm hunts a beast only after it knows of it: a witness report, being raided, refugees, allies, traders or old records.
- A failed hunt, a provocation or hunger can start a rampage: the nearest places to the lair are struck first, any realm.
  Victims may blame the provoker, which opens reparations or a "Beast set loose" cause of war.
- Weak realms can buy protection (yearly tribute, soldiers promised to their places) or a one-off hunt request from a stronger one.
- Cunning rulers can secretly provoke a beast to ruin a rival, at risk of discovery.
- Interface: beast cards, a realm section for beasts, the journal group "Great beasts", ten icons, dictionary entries.
- Tests: `node test/apex.mjs`. Speed and balance are unchanged from 1.11.

## 1.11 (2 Dec 2026) - Hired and lawless
- Soldiers desert when they are unpaid, beaten, hungry, taxed or ruled harshly, or when the realm is unsteady. Deserters
  wander as strays, join a camp or haven nearby, form a new one, or go home. People move between counts and are never
  made or counted twice.
- Bandit camps rise in unstable, thinly held lands and raid small villages and posts. Pirate havens rise on coasts with
  weak navies and raid coastal villages. Raids take loot, kill some and carry others off as captives; a village raided
  too often can be emptied. Camps shrink when there is little left to rob, and a gentle ruler may offer amnesty.
- Stable realms with soldiers and money to spare send patrols from their larger towns. Places near a patrol are raided
  far less and camps near one are worn down. Unstable, over-stretched or broke realms call them back.
- Captives are held at the camp, then sold through the stage 10 slave trade to realms that allow it and want labour,
  ransomed by their home realm, freed when the camp falls, or escape.
- Bandits and pirates near a trade route take a share of what travels it (and the loot); a guarded route loses a fifth
  as much.
- Mercenary companies with a named captain are hired for war (their men fight beside the levy), to clear camps and to
  escort caravans; pirates are licensed as privateers. Loyalty falls with unpaid wages and bad odds: a company may flee,
  change sides, rob its employer or seize a town. A company without work turns bandit or pirate.
- Famous captains, bandit chiefs and pirate lords earn titles ("the Wolf of the Road", "the Golden Sword", "the Drowned
  King") that go into the chronicle and summaries. Bands can seize weakly held towns; the old owner tries to retake them.
  Rarely, a titled leader who has held a town for years proclaims a realm. New cause of war: an unlawful realm.
- On the page: bands on the map (bandit mask, pirate skull, company swords), a "Patrols" layer (off until asked for),
  an "Order and the lawless" block on realm cards, order on town cards, a band card, an "Outlaws and hired swords"
  group in the journal, a "Bandits, pirates & hired swords" record category, an "Outlaws" line in summaries and a
  guide section.
- New check: `node test/lawless.mjs [seeds] [years]`. Browser checks were not run this stage.

## 1.10 (2 Dec 2026) - Goods, trade, guilds and slavery
- Each town now makes goods from its land, workers and the three crafts: fish, salt, timber, hides and wool,
  horses, metals and luxuries. Inland realms make no sea fish and get salt only from salt mines; a realm short of
  salt sees its stores spoil.
- Realms trade along routes by road and sea. Each good moves from where it is spare to where it is short, at a price
  that follows scarcity. Crowns earn a trade tax and a tariff set by the ruler; high tariffs cut traffic and invite
  smuggling. Embargoes close routes and leave a grievance.
- Surplus grain is sold to merchants; hungry realms with money buy it at a high price.
- Guilds form in large towns, grow rich on trade, lend to the crown and press for peace. Rulers favour, squeeze or crush
  them, and strong faiths hold heresy trials.
- Slavery has a law for each realm (banned, tolerated, state-run). Captives taken in war are held as lots, sold between
  realms that need labour, and may die on the road, escape, be freed by custom or reform, or be ransomed by their home
  realm. People are carried between counts and never made twice.
- Slave revolts follow eight conditions adapted from Genovese. Four outcomes: a rising crushed (Spartacus), a slave war
  that may win freedom (the Zanj), a free settlement of escapees (Palmares), and slave soldiers who seize the throne
  (the Mamluks).
- On the page: a "Trade routes" map layer (off until asked for), goods, tariffs, guilds and slavery on realm cards,
  goods and guilds on town cards, a "Trade & slavery" record category, a "Revolts" group in the journal, a line in
  summaries, and a guide section. Records of captives now say "carried off as slaves", with the crown's bounty.
- New checks: `node test/trade.mjs [seeds] [years]` and `node test/trade.cjs` (set `CHROME` to use an installed browser).
- A seed grows the same land as before, but history differs from 1.9.

## 1.9 (2 Dec 2026) - Technology, faith and magic
- Every living realm has a focus (a point in a triangle of technology, faith and magic) and a mastery
  of each corner. Rulers, peoples, land and events pull the focus; mastery grows with it and fades when
  neglected. A realm that loses its seat of government loses much of what it knew.
- Technology gives more food from the same land, better walls and siege work, longer campaigns,
  stronger fleets, cheaper soldiers and forts, and faster great works. It spreads along trade routes and
  with captured towns.
- Faith gives steadier and more legitimate rule, healers, fiercely held holy ground, stronger crusades
  and stronger god blessings, and takes tithes. It spreads between neighbours and realms of one faith.
- Magic is rare and mighty: only named mages work it, 3 to 8 great mages alive at once. They train
  apprentices, work great wonders of weather, healing, wards and far sight, decide some battles
  (most beside a mana node), defect, flee witch hunts, seize thrones and die. A failed working
  becomes a wild surge.
- One crisis for each corner: mines and forests run out; schism, purge or holy war; wild surge.
  Tensions: witch hunts, and mining that damages mana nodes.
- Great beasts may fall to siege engines, a blessed blade or a great spell, each told differently.
- Mana nodes are now claimed, settled toward and fought over. The blessings of the sea, storm, moon and
  nature gods now have effects, and every blessing grows with faith mastery.
- Each town shows a yearly output from its land, workers and the three crafts (for stage 10).
- On the page: a "Technology, faith & magic" map colour mode, mage markers and cards, the triangle with
  its trail on realm cards, an "Arcana" group in the journal, a "Craft & magic" record category, a line
  in summaries, and a guide section.
- New check: `node test/craft.mjs [years] [seeds]`. `test/rulers.mjs` now samples six worlds instead of
  three; its thresholds are unchanged. `test/frontiers.mjs` accepts claims made for mana.
- A seed grows the same land as before, but history differs from 1.8.

## 1.8.1 (1 Dec 2026) - Fixes
- The journal now shows the "Treasuries" group (empty treasuries and captives held for ransom). In 1.8
  these entries were made but never displayed.
- The Debts line on a realm card says plainly when a debt is above what lenders would now allow.
- Browser checks run with Playwright on desktop and phone sizes: no page errors.

## 1.8 (1 Dec 2026) - Economy
- Every realm now keeps accounts. Income: taxes on the working age (light, fair, heavy or crushing),
  trade, mines, tribute, plunder, ransoms, slave sales and raiders in disguise. Upkeep: soldiers' pay,
  the war chest in wartime, ships, frontier posts and forts, the court, and interest on debts.
  Prices rise with bare granaries, war and debased coin.
- Money is needed for everything: frontier posts, forts, ships, raising more soldiers (the levy),
  campaigns, public works (granaries, roads, market halls, aqueducts, schools) and festivals. Public
  works let a town feed more people and pay more tax.
- When lenders will give no more, bills go unpaid: soldiers desert, stability falls, a realm at war
  tires quickly and is likely to lose, and works decay. Rulers answer with higher taxes, which raise
  unrest and bring uprisings; desperate courts debase the coin or refuse their debts.
- The ruler's character decides how the purse is kept: careful rulers keep a reserve, adjust taxes
  early and by a little, repay debts and avoid wars they cannot pay for; careless ones notice too
  late and overreact; lavish courts spend on festivals and works and go broke more often; stingy
  ones save but develop slowly.
- Dark incomes: raids and captured towns bring plunder, and greedy or penniless rulers sack cities
  more often. Some peoples and rulers sell captured townsfolk as slaves. Beaten generals and rulers
  may be taken captive and ransomed, freed, or executed. Penniless or greedy rulers send soldiers
  disguised as bandits or pirates to rob a neighbour; if caught, the victim gains a lawful cause of
  war ("Masked raiders").
- New nicknames earned through money and plunder: the Pauper, the Spendthrift, the Captive, the
  Sacker of Cities; public works count toward "the Builder". Nicknames come a little more readily.
- On the page: a Treasury section on realm cards (taxes, debts, prices, levy, how the purse is kept,
  prisoners, last year's accounts), public works on settlement cards, a new chronicle category
  "Treasury", empty treasuries and captives in the journal, a Treasury line in summaries, and a guide
  section "Treasury and taxes".
- New check: `node test/economy.mjs [seeds] [years]`.
- The roadmap's stage 8 was split: technology, faith and magic are now stage 9 (1.9), and the
  stages after it moved up by one.
- A seed grows the same land as before, but history differs from 1.7.

## 1.7 (1 Dec 2026) - Peoples
- Every people now has a nature: a lifespan (short-lived, normal, long-lived, immortal, undead), a
  body (strong, tough, lithe, aquatic, flight, ordinary, frail), a diet (carnivore, vegetarian,
  omnivore, mana-feeder) and a brood (high-, normal- or low-yield). Orcs and beastmen are
  short-lived and bear many young; elves and fae are immortal and bear few.
- These are used by the simulation: growth comes from lifespan and brood; strong and frail bodies
  fight 10% better or worse; tough peoples lose 20% fewer soldiers in battle and people to plague;
  lithe and winged raiders strike harder; diets change which land feeds a people (mana-feeders draw
  on ley energy); immortal rulers never grow doddering and fade instead of dying of age.
- Every people believes in its own supremacy: realms think less of other peoples, about half of
  all rulers are racist, and towns ruled by another people are about 2.5 times as restless.
- Age groups: every town counts its young, working age and elders. The working age earns the
  income and fills the ranks. Hunger takes the young and old first; the fallen are taken from the
  working age. Working people move from crowded or troubled towns to towns of their own people with
  room in the same realm.
- On the page: "The people" on realm cards (nature, belief, age groups, movers), age groups on
  settlement cards, the nature and belief of each people in its tooltip, and a guide section
  "Peoples and age groups" with an entry for every people and every trait.
- New check: `node test/peoples.mjs [seeds] [years]`.
- Wars of the ruler's own nature are now a little less eager, since racist rulers are common.
- A seed grows the same land as before, but history differs from 1.6.

## 1.6 (1 Dec 2026) - War and succession
- Every war now has a kind of cause (16 kinds), shown on the declaration, the realm card and in
  the guide. New causes: winning back lost towns, freeing kin or fellow believers under foreign
  rule, a claim to a neighbour's empty or disputed throne, standing by an ally, striking a growing
  threat, and precious veins across the border. Grievances (raids, clashes, insults, unpaid tribute)
  now count as their own kinds. Rulers name a lawful cause when they have one; wars of plain
  ambition are less likely and make neighbouring courts warier of the attacker.
- About 58% of wars now have a lawful cause; plain ambition is about a quarter (it was the main
  reason before).
- Succession wars: an heirless crown may be claimed by kin abroad through a royal marriage; the
  lords crown one of their own and the claimants may declare a War of Succession. A winner takes
  the crown and its land, or seats a kinsman as a vassal. A great captain may rise against a child
  heir. Rival heirs and crises are tagged as succession wars.
- Rule by strength (clans and pack-clans): a great gathering every 5 years, where the tribes'
  champions fight for the right to challenge the leader. If the leader dies early, the elders name a
  clear successor or call an emergency gathering. A leader with crippling faults can be challenged
  at once (this replaces forced abdication for these realms). Leaders keep the seat at about 45% of
  gatherings. Hordes hold none and still break apart when the warlord dies.
- Wars no longer die away late in the world: a long peace makes realms restless, a quiet age makes
  rulers bolder (and a busy one more careful), and peaceable peoples act on lawful grievances more
  readily. Wars per warlike realm after year 300 hold at about 82% of the early rate (three worlds).
  Raw counts still fall in some worlds, which end with fewer, larger realms (34 living at year 500
  in a five-world test, against about 41-43 in earlier versions).
- On the page: next gathering and a "Champions of the tribes" list on realm cards, the cause of
  each war on realm cards, "seats won by strength" in summaries, a new guide section "Causes of war
  and succession", and tooltips for every new term.
- `node test/audit.mjs` now measures causes of war, succession paths and late-war balance.
- A seed grows the same land as before, but history differs from 1.5.

## 1.5 (1 Dec 2026) - Frontiers and garrisons
- Realms stake claims on open land: pioneers raise frontier posts (each people has its own word),
  more follow each year, and a post that survives and fills up takes root as a village. Good soil
  counts most; ore and gems draw miners, and mines now let nearby towns feed more people.
- Every soldier is posted, in a town, fortress or post, or with the field army in wartime. Places
  facing foes, borders and wild country need more. Armies march from where soldiers are stationed
  and leave those places thinner for the rest of the year.
- Over-stretched realms are raided far more often by soldiers and monsters, and claim less (bold
  rulers heed this less). New monster raids and raids on thinly guarded borders.
- Border clashes: two realms reaching for the same ground may fight without declaring war.
- On the page: post markers, an optional "Garrison counts" layer, garrison and pioneer details on
  settlement cards, "Army posted" on realm cards, a "Frontiers" group in the journal and line in
  summaries, and guide entries and tooltips for every new term.
- A seed grows the same land as before, but history differs from 1.4.

## 1.4 (1 Dec 2026) - Rulers
- Every head of state now has traits (36 of them, good, mixed or bad), a belief (8) and a changing
  disposition (8). These steer war, diplomacy, trade, building, settlement, forts and monster hunts.
- Traits come and go with age, victory, defeat, grief and other events. Strain builds up and can
  break a ruler. Beliefs can change.
- Rulers make choices of their own (15 kinds, such as purges, levies, pilgrimages or refusing a
  war), not always wise ones. Some go to war to save a neighbour, or believing conquest will save
  their own realm.
- About one ruler in ten earns a nickname (54 of them), which replaces the house name.
- In hereditary realms and theocracies a badly crippled ruler can be forced to abdicate, be deposed,
  be placed under a council, or crush those who demand it.
- New "Court" records, a ruler card with trait chips and a strain meter, a "Courts" group in the
  journal, a "Rulers" line in summaries, and guide entries and tooltips for every new term.
- Court records are hidden from the map unless switched on.
- A seed grows the same land as before, but history differs from 1.3.

## 1.3 (1 Dec 2026) - Names and crowns
- Far more names: over 100 new men's, women's, house and place names for each of the eleven peoples,
  and over 100 new god names, god titles, faith names, ruler titles, realm names and place words.
- Realms may keep their own style of ruler title (Kaisar, Pearl Queen, Great Khatun and others).
- Regnal numbers (Aldric II) for hereditary crowns and theocracies; royal children are often named
  after earlier rulers.
- A mark beside each ruler's name shows whether the ruler is a man or a woman.
- The realms list names each ruler. New guide entries for titles, numbers and marks.
- A seed grows the same land as before, but names and history differ from 1.2.

## 1.2 (30 Nov 2026) - Reading the world
- The chronicle is now a journal (latest news and ongoing matters with their own history), paged
  records you can jump through by century, decade or year, and summaries with turning points.
- Realm, town, beast and war histories can all be read in full. Realms can be followed.
- Tooltip balloons for symbols, names, buttons, terms, map lines and terrain (press and hold on touch).
- New Guide tab: a searchable dictionary of symbols, lines and terms.
- Version number shown under the world's name.
- Same seed gives the same history as 1.1.

## 1.1 (30 Nov 2026) - Distance
- War, diplomacy, colonies, hunts and crusades depend on travel time, terrain, supply and ships.
- Navies, sea battles, undersea warfare. Selected events draw the route taken.

## 1.0 - First release
- Seeded world, ten peoples, gods and faiths, monsters, yearly chronicle, zoomable atlas.
