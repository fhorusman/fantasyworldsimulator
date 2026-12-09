# Chronicle Atlas: enhancement roadmap (updated 6 Dec 2026, version 1.24.2)

Playable page: https://claude.ai/artifact/EZ95PLATnyo9hFvza5LMwf
Source: https://github.com/fhorusman/fantasyworldsimulator. Versions up to 1.13.5 are merged into `main`.

## How to resume
Say "continue with stage N". `CLAUDE.md` gives the commands and rules. One stage per session, to stay within the usage limit.

Every stage ends with: tests pass, new terms added to the dictionary and tooltips (from stage 2 on),
page rebuilt and republished, this file and CHANGELOG.md updated, a git commit tagged `v<version>`.
From stage 1.25 on, each stage also gives its new events voices and memory (see "Voice (v1.24.3)" and the design notes): strict families in `src/sim/voice-lines.js` for what it adds (gods, sites, relics, orders, saints and so on), a recall kind in `recallStep()` where the new history can be looked back on, and `node test/voice.mjs` passing.

## Version numbers
Every checkpoint is labelled. Stage N is released as version 1.N; a fix between stages is 1.N.1.
The number is set in `src/version.js`, shown in the page, and used in file names and publish labels.

Tags: [A] first request (30 Nov, morning), [B] second request (30 Nov, afternoon), [C] third request (1 Dec),
[D] fourth request (1 Dec, the economy), [E] mercenary and outlaw discussion (1 Dec),
[F] apex monster discussion (1 Dec), [G] technology, faith and magic discussion (1 Dec),
[H] trade discussion (1 Dec), [I] demon sovereign and calamity discussion (2 Dec),
[J] cohesion and roads discussion (3 Dec).

Stage 8 was split on 1 Dec 2026: the economy stayed stage 8 (1.8); technology, faith and magic became
stage 9 (1.9), and the stages after it moved up by one.

## Overview
| Stage | Theme | Needs | Version | Status |
|---|---|---|---|---|
| 1 | Distance, supply, navies, undersea war | - | 1.1 | Done |
| 2 | Journal chronicle, summaries, tooltips, dictionary | - | 1.2 | Done |
| 3 | Names, regnal numbers, gender icons | - | 1.3 | Done |
| 4 | Ruler personality and decisions | - | 1.4 | Done |
| 5 | Land claims, frontiers, garrisons | 4 | 1.5 | Done |
| 6 | Causes of war and succession | 4 | 1.6 | Done |
| 7 | Racial traits and demographics | - | 1.7 | Done |
| 8 | Economy: taxes, upkeep, debt, plunder, ransom | 4, 5 | 1.8 | Done |
| 9 | Technology, faith and magic | 8 | 1.9 | Done |
| 10 | Goods, trade, guilds, slavery | 8, 9 | 1.10 | Done |
| 11 | Mercenaries, pirates, bandits | 5, 8, 10 | 1.11 | Done |
| 12 | Apex monsters | 5, 6, 8, 9, 11 | 1.12 | Done |
| 13 | Demon sovereign and calamities | 4, 5, 6, 9, 10, 11, 12 | 1.13 | Done |
| 14 | Biographies: a card for every notable person, linked from every name | 4, 9, 11, 12, 13 | 1.14 | Done |
| 15 | Settlers: peoples claim the land they love | 5, 7, 12 | 1.15 | Done |
| 16 | Cohesion and union: roads, hubs, rivers, link and enclave wars, sea chain, secession, final balance | 4, 5, 6, 8, 9, 10, 15 | 1.16 | Done |
| 17 | Wonders and recovery of lost knowledge (split from stage 14) | 9, 12, 13, 14 | 1.17 | Done |

| 18 | Heroes: up to five, natures, beliefs, journeys, roads on the map | 13, 14 | 1.18 | Done |
| 19 | Hero allies, romance, relations between heroes, retreat | 18 | 1.19 | Done |
| 20 | Tragedy cards and hero traits | 19 | 1.20 | Done |
| 21 | Hero endings, epilogues, succession by corruption, the world's reaction | 20 | 1.21 | Done |
| 22 | Seven sins, sovereign movement, sin servants, castle | 21 | 1.22 | Done |
| 23 | Assassins and redemption | 22 | 1.23 | Done |
| 24 | Demon dynasty and its aftermath | 23 | 1.24 | Done |
| 25 | Gods and myth: frames, true and false gods, the true myth and each people's version, named ley lines | 24 | 1.25 | Done |
| 26 | Holy places and relics: sites (nexuses too), pilgrimage, relics with histories, shrine wars, voices | 25 | 1.26 | Done |
| 27 | Priesthood and orders: the notable tier (named clergy and village roles), keepers, holy orders, forgers | 26 | 1.27 | Done |
| 28 | Sacred events: great rites with named priests, divine power, omens, taboos | 27 | 1.28 | Done |
| 29 | Heretics, prophets and faith change: schisms that start in a named person, trials, visions, named missionaries | 28 | 1.29 | Done |
| 30 | Kin, rivalry, debt, vendetta, marriage and friendship between notables, read by the war and uprising code | 27, 29 | 1.30 | Done |
| 31 | Demon cults and cult takeover: named leaders and recruits, reasons read from their own lives, a realm taken in secret | 29, 30 | 1.31 | Done |
| 32 | The dead, saints and ascension: venerated named dead, saints named by their faith, shrines, miracles, jubilee feasts, patrons | 27, 30 | 1.32 | Done |
| 33 | Prophecies and sacred beasts: named prophets and doubters, judged against what happened; beasts a faith holds sacred | 29, 31 | 1.33 | Done |
| 34 | Outer gods and world ages: signs, seers, whisperer cults with costs, sealing and the stars-align calamity; ages recalled by the one before | all prior | 1.34 | Done |
| 35 | Final balance: depth review against the plan's targets (`test/depth.mjs`) and a proposal for the next batch | all prior | 1.35 | Done |
| 36 | Voices that know the event, named hands, echoes (`test/dryness.mjs`, `test/identity.mjs`) | 35 | 1.36 | Done |
| 37 | Stitched stories and pacing: story cards from cause links, yearly digest of minor records | 36 | 1.37 | Done |
| 38 | Cultures I: model, origin and inheritance, drift, contact, cards, map mode | - | 1.38 | Done |
| 39 | Cultures II: effects on rulers, war, minorities and law; coined culture; culture-voiced lines | 36, 38 | 1.39 | Done |
| 40 | Minds I: facets, values, needs, thoughts and stress for all principals | 38, 39 | 1.40 | Done |
| 41 | Bodies: wounds, scars, age, awe and scorn, mages' changed bodies, named generals | 39, 40 | 1.41 | Done |
| 42 | Minds II: goals, heroes meeting cultures, the sovereign's mind, mages' obsessions | 40, 41 | 1.42 | Done |
| 43 | Songs about lives and what they do to culture and fame | 36, 39, 41, 42 | 1.43 | Done |
| 44 | Review: dryness, culture, mind, body and song tests | all | 1.44 | Next |

Fix 1.24.2: performance and memory (same history; see CHANGELOG).

Fix 1.24.1: playtest fixes for cause links, travel distances and bugs (see CHANGELOG). Still open from the
playtest: realms sprawl up to 2,000 km from their capital; distance from the capital could weigh on unrest and secession.

Version 1.0 was the first release.

## Stage 2 - Reading the world (done, v1.2)
- [A] Chronicle redesign inspired by Victoria 3's journal entries: no endless scrolling; every past
  record still readable behind "read older entries".
- [A] Summaries of the chronicle.
- [B] Tooltip balloon on mouse-over of icons or names: name and short description
  (on phones: long press or tap).
- [B] Dictionary explaining icons, map lines, terms and what each means to the game's logic,
  written so anyone can understand it. Keep it as data so later stages only add entries.
- Done when: any year reachable in a few clicks; every icon and line style has a tooltip and entry.

## Stage 3 - Names and crowns (done, v1.3)
- [B] At least 100 more unique names for each race and gender, and at least 100 more each of
  titles, gods, faiths, kingdoms, cities and places.
- [B] Regnal numbers (Elizabeth II, Louis IX, Alexander III): counted per realm line and name.
- [B] Gender icon beside the ruler's name (with tooltip).
- Done when: a test counts the name pools and checks regnal numbering.

## Stage 4 - Rulers (done, v1.4)
- [B] State machine for each realm ruler, driven by personality and beliefs.
- [B] Decisions are not always optimal; they show the ruler's personality.
- [B] Traits are positive, neutral or negative; a ruler can hold several and gain or lose them with
  age and stressful events. Examples asked for: racist, wise, philanderer, charismatic, alcoholic,
  pious, tyrant, timid, brave, insecure, incompetent, bloodthirsty, maniac, and more.
- [B] A ruler may invade another nation believing it will save them.
- [B] Nicknames or titles earned from events.
- [B] Trait changes, notable decisions and nicknames recorded in the chronicle.
- [B] Forced abdication in monarchies and autocracies for crippling negative traits.
- [B] Research: ruler personalities through history, summarised into the trait system;
  Paradox strategy games (Crusader Kings stress and traits and the like) as inspiration.
- Done when: test shows different trait sets lead to measurably different decisions.

## Stage 5 - Frontiers and garrisons (done, v1.5)
- [B] Nearly every kingdom wants a share of nearby unclaimed land; fertile land more than poor land;
  mines are also a reason to claim.
- [B] Claiming needs frontier posts and pioneers who migrate there and populate it.
- [B] Soldiers tracked per city, fortress and frontier; stationed in fortresses and cities,
  most of them at frontiers and borders.
- [B] Spreading people and soldiers thin weakens defence against raids and monsters; this risk is
  what holds expansion in check.
- [B] Two kingdoms expanding into the same land may fight without a declaration of war.
- Build on stage 1 (`canSettle`, `campaign`): armies should march from where they are stationed.
- Done when: garrisons add up to each realm's army; over-stretched realms are raided more often.

## Stage 6 - War and succession (done, v1.6)
- [A] Varied, legitimate causes of war instead of mostly greed (research).
- [A] Succession wars when there is no legal heir or several strong claimants (research, medieval).
- [B] Succession by strength: a great tribal gathering every 5 years, where renowned leaders of
  other tribes fight each other for the right to challenge the current leader. This is the rightful way.
- [B] If the leader dies early, an elder council rules: it names the successor when there is one
  strong candidate, otherwise it calls an emergency gathering.
- Balance: restore war frequency after year 300 (see notes below).
- From stage 5: border clashes leave a grievance with the cause `clash`; consider it among the new
  causes of war.
- Left over from stage 4: forced abdication skips trial-by-strength realms; give them the challenge
  and gathering rules here. `canBeForced` in `src/sim/rulers.js` is the switch.
- Done when: cause variety and succession paths measured in test/audit.mjs.

## Stage 7 - Peoples (done, v1.7)
Tag [C]: third request (1 Dec 2026), the basic requirements for this stage.
- [C] Lifespan: short-lived, normal, long-lived, immortal, undead.
- [C] Body: strong, tough, lithe, aquatic, flight, normal, weak.
- [C] Needs: diets (carnivore, mana-feeder, vegetarian; omnivore and none added).
- [C] Reproduction: high-yield, normal, low-yield.
- [C] Every people is very likely to be racist: each believes in its own supremacy.
- [C] Warlike peoples are short-lived but bear many young.
- [C] Demography by age group: a bigger working age means more production and more soldiers.
- [A] More racial traits per race: personality, lifespan compared with humans, body, psychology, needs.
- [A] Demographic system (age groups, births, deaths, migration). Pioneers already move people from
  a town to a post (`pioneers` in `src/sim/frontiers.js`).
- Done when: traits shown in the interface and used by the simulation (incl. ruler traits).

## Stage 8 - Economy (done, v1.8)
- [A] Economic system (income, upkeep, prices).
- [D] Money pays for expansion (frontier posts), armies on land (the levy) and at sea (ships), war campaigns
  (the war chest), settlement development and public facilities (public works), festivals and more.
  Without money none of it can be done; a realm that does it anyway fails when the treasury is empty.
- [D] An empty treasury leads to higher taxes, and taxes lead to peasant uprisings.
- [D] A spendthrift ruler can bring the realm to crisis; a stingy one develops it slowly; a wise ruler keeps
  the balance and a foolish one cannot.
- [D] Other incomes: raiding other realms, robbing merchants while posing as bandits or pirates, ransoming
  prisoners of war (most of all those of high rank), sacking cities, selling slaves. Stage 10 (slavery,
  trade) and stage 11 (mercenaries, pirates, bandits) build on these.
- Done when: the purse follows the ruler in a test (careless courts go broke more often, crushing taxes
  bring more revolts, stingy courts build less), and every new income occurs.

## Stage 9 - Technology, faith and magic (done, v1.9)
- [A] Technology, faith and magic as a triangle of parameters.
- Found in v1.2: the blessings of the sea, storm, moon and nature gods are described but have no
  effect, and mana nodes do nothing. Give them effects here and update the dictionary.
- [G] Decided: magic is rare and mighty.
- For stage 10: work out output per settlement from the land, the workers and the three parameters,
  so it can later be split into separate goods.

### Core model [G]
- Focus: each realm has a point inside the triangle (three shares adding up to 100%). Rulers,
  peoples, land and events pull it around.
- Mastery: a separate level for each corner. It grows with focus and decays when neglected.
  Focus shows where effort goes; mastery shows how far the realm has got. Decay gives dark ages.

### The three corners [G]
| | Technology | Faith | Magic |
|---|---|---|---|
| Fed by | Minerals, towns, trade | Temples, gods, hardship | Mana nodes, the few gifted people |
| Gives | Farm yield, forts, supply, ships, cheaper upkeep | Legitimacy, morale, healing, god blessings | Wards, weather, scrying, great force in battle |
| Costs | Materials and slow building | Tithes and a powerful clergy | Mana, patronage, and mages who die |
| Spreads by | Trade routes and capture | Migration, marriage, missionaries | Barely: master to apprentice, or a mage moving |
| Crisis | Mines and forests run out | Schism, purge, holy war | Wild surge: blight, monsters, undead |

Faith should cross the map quickly, technology should follow the travel network, and magic should
stay local and worth fighting over.

### Rare and mighty magic
The decision is [G]; the details below are proposed starting points, open to change.
- No everyday magic in the simulation. Magic acts through named mages, tracked as people.
- Only a handful of great mages alive in a world at once (start tuning at about 3 to 8).
- Magic focus cannot buy a mage. It raises the chance of finding and training one, and of keeping lore.
- Magic mastery rests on living mages and preserved lore. A mage who dies without an apprentice
  causes a sharp fall.
- A mage is in one place at a time and travels like anyone else (`travel` in `src/sim/logistics.js`).
- A great mage can decide a battle, most of all near a mana node. Counters: god-blessed champions,
  assassins, and attacks on several places at once.
- Mages have ambitions: they may stay loyal, leave for a rival, or seize power.
- A great working that fails causes the wild surge.
- Mage births, great workings, defections and deaths go in the chronicle.

### Effects on the simulation [G]
- War: no fixed rock-paper-scissors. Technology favours long campaigns and sieges, faith favours
  defence of holy ground and crusades (160 days against 75 for ordinary war), magic favours short
  battles near mana.
- Land: mana nodes are a reason to claim, like mines, so border clashes happen over them.
- Rulers: beliefs and traits pull focus (a pious ruler toward faith even when walls are needed),
  through `temperOf`. Sudden swings cause unrest.
- Peoples: a soft bias, not a lock (dwarves and gnomes to technology, fae and elves to magic).
  A devout dwarf kingdom should be rare but possible.
- Gods: sea, storm, moon and nature blessings scale with faith mastery.
- Monsters: three ways to slay a dragon (siege engine, blessed blade, great spell), each making a
  different legend.

### Mixes and tensions [G]
| Mix | Identity | Possible wonder |
|---|---|---|
| Technology + faith | Monastic engineers | Great cathedral-fortress |
| Technology + magic | Artificers | Golems, skyships |
| Faith + magic | Oracles and saints | Sacred grove, prophecy engine |
| Balanced centre | Stable, rarely brilliant | Few extremes, few crises |

With rare magic, wonders that need it should be one-off works tied to a particular mage.
Tensions: clergy against mages (witch hunts), clergy against guilds (heresy trials), engineers
against mages (mining that damages mana nodes).

### Rise and fall [G]
1. A realm specialises and grows strong.
2. High mastery raises upkeep and the risk of that corner's crisis.
3. The crisis or a conquest destroys the capital, and mastery drops.
4. Knowledge stays in the ruins as relics, holy sites or sealed spells.
5. A later hero or realm recovers it (stage 14).

### Interface [G]
- A map colour mode blending three colours by each realm's focus, with strength showing mastery;
  one value per realm passed to the three.js terrain shader through a small data texture.
- Mage markers on the map, since magic lives in particular people.
- On the realm card, the triangle with a trail of where the realm has been over the centuries.

### Scope
- First pass (1.9): focus and mastery, rare mages, mana nodes, god blessings,
  one crisis per corner.
- Later (stage 14): wonders from mixed corners and recovery of lost knowledge.
- Done when: all three parameters affect events; a test that forces every realm into one corner shows measurable
  differences in wars, population and collapses; the number of great mages stays within its set
  range over 500 years.

## Stage 10 - Goods, trade, guilds and slavery (done, v1.10)
- [A] Merchants and guilds trading by land and sea.
- [A] Slavery system.
- [H] Production of goods depends on the three parameters of stage 9 and on the condition of the land.
- [H] Different biomes produce different goods; mines already exist.
- [H] A realm without sea access cannot produce sea fish and has a harder time getting salt,
  unless it has salt mines.
- [H] Realms earn income from trade tax and tariffs.
- [H] Surplus grain from a good harvest can be sold to merchants to fill the treasury.
- [H] Slaves are workers and also merchandise: merchants buy them from one realm and sell them to
  another that needs them.
- [H] Base slavery on research into the historical slave trade and slave revolts.

Items tagged [H] above are requests. The details below are proposed starting points, open to change.

### Goods and where they come from
| Good | Source | Notes |
|---|---|---|
| Grain | Farmland, river plains | Staple; can be stored |
| Livestock, hides, wool | Grassland, hills | |
| Horses | Open plains | Helps armies |
| Timber, furs | Forests, cold woods | Forests can be used up |
| Sea fish | Coast with a port or fishing village | Never inland |
| River and lake fish | Rivers, lakes | Smaller catch |
| Salt | Sea coast, salt mines | Keeps food; shortage shrinks food stores |
| Metals, gems | Existing mines | Can run out |
| Luxuries (spice, dye, silk) | Warm and wet lands, rare places | Light and valuable, travel far |

- Match this list to the game's real biomes and resources first. If there is no salt mine yet, place
  it with its own random stream so a seed keeps the same land.
- Inland realms can still buy salted sea fish and sea salt.

### Production
Output = land (biome, soil, this year's weather, damage) x workers x technology, faith and magic.
- Land damage: blight, burned forests, war, monsters, worked-out mines, felled forests.
- Technology: farm yield, deeper mines, better boats and storage.
- Faith: god blessings on their goods (nature on harvests, sea on fish, storm on losses at sea),
  scaled by faith mastery. Tithes take a share. A faith may forbid some trade.
- Magic: stays rare. A named mage may save one region's harvest; a wild surge blights it.

### Surplus, tax and tariffs
- Each town keeps a food reserve. Grain above it may be sold to merchants; the money goes to the
  treasury. A greedy ruler sells the reserve too and risks famine; a careful one stores more.
- Prices fall when many realms have good harvests and rise in famine. Hungry realms buy grain if
  they have money and a route.
- Trade tax: a share of sales inside the realm.
- Tariff: a charge on goods entering or leaving. Tolls: charges on goods passing straits and passes.
- High rates earn more per load but cut traffic and invite smuggling (hook for stage 11).
- Rulers set rates by temper (`temperOf`). Trade pacts, tariff disputes and embargoes affect
  relations and can become causes of war.

### Merchants and guilds
- Merchants follow price gaps, less travel cost and risk, using `travel` (`src/sim/logistics.js`).
  Sea carriage is cheaper. War, blockade and weak garrisons (`cover`) disrupt routes.
- Guilds form in large, rich towns, gather wealth, lend to the crown and press rulers on war, tax
  and trade. A ruler may favour, squeeze or crush them. Clergy against guilds gives heresy trials.

### Slave trade
- Law per realm: banned, tolerated or state-run, set by ruler, belief, faith and custom. It can
  change through reform or abolition.
- Supply: war captives, raids, debt, sale by desperate families.
- Merchants buy where captives are plentiful and sell where labour is short (mines, farms, losses
  from war or plague) and the law allows. Price follows supply and demand. Taxes and tariffs apply;
  a realm may refuse passage.
- People move between population counts and are never created or counted twice. Losses and escapes
  on the road are recorded.
- Each enslaved group keeps its people and home realm. Home realms may ransom them, and raiding for
  captives leaves a grievance and a cause of war.
- No people is enslaved because of its race by nature: law, war and rulers decide. Undead cannot be
  enslaved; merfolk captives cannot be taken inland.
- Uses: farm and mine labour, households, and in a few realms trained soldiers (counted in
  garrisons plus field army).
- Freeing: by custom over years, by ransom, by reform, or by winning a revolt.

### Revolts
Pressure rises with these conditions, adapted from Genovese's list for the Americas:
1. Enslaved outnumber the free.
2. Many held together in one place (large mines, estates).
3. Terrain to escape into (marsh, jungle, mountains).
4. Newly taken captives outnumber those born into slavery.
5. Owners live elsewhere.
6. The ruling class is divided (succession war, weak ruler).
7. Famine or economic distress.
8. Room for leaders to arise among the enslaved.

Harsh treatment and thin garrisons add to it. Possible outcomes:
| Outcome | Historical model |
|---|---|
| Small rising grows fast when underrated, then is crushed by a great army | Spartacus, 73-71 BC |
| Rebels hold land and a capital for years; soldiers may defect to them | Zanj, 869-883 |
| Escapees found a free settlement in the wilds, raid, bargain by treaty, may survive or fall | Palmares, 17th century |
| Slave soldiers seize the throne | Mamluks, 1250 |

Outside leaders (a prophet or rival) may start or take over a revolt. Revolt leaders can become
legends (stage 14).

### Interface
- Trade route layer with line width showing volume.
- Goods, stores and prices on town cards; tax, tariffs, trade income and slavery law on realm cards.
- Chronicle records, journal matters for revolts and embargoes, dictionary entries and tooltips.

### Scope and risks
- May be too big for one session. Natural split: goods, trade and taxes first; slavery and revolts second.
- Trade makes neighbours friendlier and late wars are already rare, so measure war frequency again.
- Refresh routes every few years, or when war or conquest cuts one, to protect speed.
- Expose route traffic and protection for pirates and bandits (stage 11).
- Done when: trade routes visible; inland realms produce no sea fish and get local salt only from
  mines; goods and people are conserved in transit; tax, tariffs and grain sales show in treasuries;
  slaves are traded between realms; slavery and revolts occur and are recorded; revolts are more
  frequent where more of the conditions hold.

## Stage 11 - Hired and lawless (done, v1.11)
- [A] Mercenaries: paid for with money, low loyalty, flee or betray when losing.
- [A] Pirates and bandits (prey on trade routes and weak garrisons).
- [E] Soldiers can decide to desert and end up joining them.
- [E] When a nation's stability is low, bandits run rampant.
- [E] Stable nations can afford to have their armies patrol the land.
- [E] Bandits raid undefended small villages; pirates raid fishing villages and other villages built
  near the sea.
- [E] Bandits and pirates can capture villagers to sell as slaves.
- [E] Famous mercenaries, bandits and pirates can earn titles.
- [E] Traders can hire mercenary companies to guard them.
- [E] Decided: a successful mercenary captain, bandit chief or pirate lord can found a lasting
  realm, but rarely.

Items tagged [A] and [E] are requests. The details below are proposed starting points, open to change.

### One pool of armed people
- Disbanded soldiers, deserters, survivors of broken realms and the desperate may go home, join a
  company, turn bandit or go to sea. They may later be pardoned or hired back.
- People move between counts and are never created or counted twice.

### Desertion
- Pressure: unpaid wages, defeat, hunger and long marches (supply in `src/sim/logistics.js`), low
  stability, a harsh or incompetent ruler.
- A deserter leaves `garrison` or `field`, so the two still add up to the army. Where deserters go
  depends on what is near: home, a bandit camp, a pirate haven or a mercenary company.

### Bandits and pirates
| | Rise where | Prey on |
|---|---|---|
| Bandits | Low stability, famine, heavy taxes or tolls, after wars, thin garrisons | Caravans, small undefended villages, frontier posts |
| Pirates | Coasts with rich shipping and weak navies, unpaid fleets | Ships, fishing villages and other coastal villages |

- Low stability raises how fast camps form and grow.
- Defence is judged by `cover(settlement)`. Raids take goods, money and people; repeated raids can
  empty a village.
- Brakes, so low stability and banditry do not feed each other without end: camps shrink when little
  is left to rob, villages raise militia, rulers offer amnesty or hire companies to clear camps.
- Merge with the raids stage 5 already has, so villages are not raided twice over by two systems.

### Patrols
- Need stability, soldiers to spare (`realm.stretch`) and money for upkeep (stage 8).
- Cover the roads, villages and waters around their base, lower the chance of raids and wear camps down.
- Patrol soldiers count within garrisons. Unstable or over-stretched realms call their patrols back.

### Captives
- Taken from a village's population, held at the camp or haven, then sold through the stage 10 slave
  trade: openly where law tolerates it, smuggled where it is banned.
- The home realm may pay ransom, destroying the camp frees captives, and some escape.
- Stage 10 rules apply: each group keeps its people and home realm, undead cannot be enslaved,
  merfolk captives cannot be taken inland, and raids leave a grievance.

### Mercenary companies and escorts
- Named companies with a captain, size, purse and reputation; they travel with `travel`.
- Realms hire them for war and to clear camps. Traders and guilds hire them to guard caravans and
  ships. The fee follows cargo value and route danger; guarded loads lose less, and the fee raises
  prices.
- Loyalty falls with unpaid wages and bad odds. A company may flee, change sides, rob its employer or
  seize a town. A company without work may turn bandit or pirate.
- Privateers: a realm licenses pirates against an enemy; some keep raiding after the peace.

### Titles
- Renown comes from raids, battles, convoys saved, betrayals and escapes. Enough renown earns a title
  for a captain, bandit chief, pirate or company.
- Extend the stage 4 nicknames (`src/sim/traits.js`, `fullName`). Titles go in the chronicle and
  tooltips; biographies follow in stage 14.

### Rulers
- Temper decides the response: a greedy ruler withholds pay, a timid one buys raiders off, a bold one
  marches on them.

### Interface
- Markers for companies, camps and havens; patrolled areas as a layer; journal matters, chronicle
  records, dictionary entries and tooltips.

### Founding a realm
The decision is [E]; the conditions below are proposed starting points, open to change.
- Needs a title won through renown, a large and loyal band, a seized town held for several years,
  and a former owner too weak or unstable to take it back.
- The founder becomes a ruler under the stage 4 rules (traits, temper, nickname) and starts a new
  realm line.
- Neighbours may treat the new realm as unlawful at first, giving them a cause of war (stage 6).
  Many such realms fall early; a few last for generations.
- Start tuning at about 1 to 3 foundings per world in 500 years.
- The founding goes in the chronicle; the founder gets a biography in stage 14.

### To research during the stage
From general knowledge, not yet checked against sources: Carthage's Mercenary War (from 241 BC), the
Catalan Company and Byzantium, the free companies of the Hundred Years War, Pompey's campaign against
the Cilician pirates.

### Scope and risks
- May be too big for one session. Natural split: desertion, bandits, pirates, patrols and captives
  first; mercenary companies, escorts, privateers and titles second.
- Measure war frequency and speed again.
- Done when: each occurs at a sensible rate over 500 years; banditry is more common in unstable and
  thinly garrisoned realms; patrolled places are raided less; piracy follows shipping; guarded loads
  lose less; soldiers, people, money and cargo are conserved; captives are sold, ransomed or freed;
  titles are earned and recorded; no band grows unchecked; realms founded by captains, chiefs or
  pirate lords are rare, and some of them last.

## Stage 12 - Apex monsters (done, v1.12)
- [A] Personalities: hunt people for food; rob gold for the lair (like Smaug); kidnap or curse
  princes and princesses.
- [A] Some breed, some come back to life; a mechanism keeps their number balanced.
- [F] Apex monsters can become stronger as they become much older and as they fulfil their desire.
- [F] Apex monsters cannot die of sickness or age.
- [F] After a beast reaches its maximum potential might, further growth scales with the realms, so a
  realm that has grown too strong cannot easily farm apex beasts.
- [F] A realm starts hunting an apex beast only after it knows the beast exists. Witnessing and
  reporting are enough: it may hunt a beast that has not attacked yet.
- [F] A strong apex beast can destroy a weak realm.
- [F] A rampaging beast taking revenge first attacks settlements near and around its lair, from any
  realm, without regard to which nation attacked it. This can open a revenge cause of war.
- [F] A weak realm can send tribute to a stronger realm for protection from a beast, or to ask it to
  attack the beast.
- [F] A cunning ruler can provoke a beast on purpose to ravage a rival near its lair, at the risk of
  being found out and facing revenge.
- [F] More apex beast types, inspired by mythological beasts.

Items tagged [A] and [F] are requests. The details below are proposed starting points, open to change.
Numbers are tuning guesses.

### Growth
1. Up to potential: as now (0.6% of potential a year). Fulfilled desire adds jumps.
2. Beyond potential (legendary might):
   - target = max(current might, 0.28 x strength of the strongest realm that can reach the lair)
   - each year might closes 1% of the gap (half in about 69 years); fulfilled desire speeds this up
   - might never falls
- "Strength" is `soldiersOf` (`src/sim/war.js`). Since 1.8 it rises and falls with the levy (money
  and war). Beast might never falls, so a short war levy would be locked in: use a multi-year
  average or leave the levy out.
- Reach is judged by the travel model, whether or not that realm knows the beast.
- Heroes, relics and (stage 9) blessings and spells are not counted in the target, so they stay an edge.
- Effect on hunt odds with an average champion, no relic, no travel losses, potential 2,500:
  strength 20,000 or more falls from about 72% to about 35%.
- Consequence to watch: a beast near a great realm becomes deadly to that realm's small neighbours.
- Raid damage needs retuning for very high might.

### Knowledge
- Each realm keeps a list of beasts it knows. No knowledge, no hunt.
- Learned by: a witness whose report reaches the realm (pioneers, frontier posts, patrols, traders,
  sailors, travellers, survivors), being raided, allies passing word, old records.
- A witness must survive to report, and the report takes travel time.
- A realm that has not been attacked may still hunt, led by the ruler's temper: the hoard, glory,
  land to settle or a holy duty.
- Knowledge may fade after a very long sleep; the chronicle keeps the legend.
- Replace the branch in `maybeHunt` (`src/sim/monsters.js`) that lets the realm nearest a beast start
  a hunt without having been raided (0.4% a year) with hunts that need a report.

### Rampage
- v1.8.1 strikes one settlement per feeding (`raidBeast`).
- Provoked rampage (after a failed hunt or a deliberate provocation): strikes settlements nearest the
  lair first, then outward, whatever their realm. The attacker gets no priority.
- A failed hunt does not always provoke one; the chance and the number of places struck rise with might.
- A starving beast may also rampage. Nobody is blamed for that.
- A realm with no places left falls, even if it never attacked. Survivors flee and carry news.
- The beast then sleeps.
- Start tuning at about 1 to 3 realms destroyed per world in 500 years.

### Deliberate provocation
- Who: add a "Cunning" ruler trait (v1.8.1 has none). Just and merciful rulers never do this.
- Needs: the ruler knows the beast and its lair, dislikes the rival, and judges that the rival's places
  lie nearer the lair than the ruler's own.
- How: a small secret band robs or wounds the beast in its lair. It provokes a rampage far more often
  than an honest failed hunt, and few of the band return.
- Backfire: nearest places are struck first, so a misjudged or long rampage can reach the schemer's own.
- Discovery: reuse the rule in `brigands` (`src/sim/finance.js`): 22%, +20 if the rival ruler is
  shrewd or paranoid, -10 if the schemer is shrewd (count Cunning too), +5 for each secret act so far,
  this one included, kept within 5% to 80%. Witnesses near the lair and captured members add to it.
  It may also come out years later.
- Found out: every harmed realm gets a revenge grievance, heavier than for an accidental provocation;
  relations fall with all who learn of it; legitimacy falls at home.
- Not found out: others see only a beast on a rampage. The chronicle tells the viewer who sent the band,
  as the brigand records do.
- Possible scheme: provoke the beast, then accept the victim's tribute for protection.

### Revenge cause of war
- Each provoked rampage records who provoked it.
- Other realms that suffered gain a grievance against the provoker once they learn who it was. Its
  weight follows deaths and places lost, and it fades over time.
- By temper the ruler declares war, demands payment or land, or lets it pass. War reach rules apply.
- Add a kind to `CAUSES` and a motive in `warCauses` (`src/sim/causes.js`); record it in the chronicle.

### Tribute and protection
| Deal | Payment | The stronger realm must |
|---|---|---|
| Protection | Yearly tribute | Station soldiers at threatened places and answer attacks |
| Hunt request | One payment | Attack the beast |

- The weak realm must know the beast; the stronger realm must be able to reach the threatened places
  or the lair.
- The stronger realm accepts or refuses by temper, relations, strength and price.
- Its soldiers come out of its own garrisons, leaving them thinner.
- Move tribute and hoards with `earn`, `spend` and `transferGold` (`src/sim/finance.js`); the 1.8.1
  beast code still changes `treasury` directly.
- On success it keeps the hoard and any relic.
- If its hunt fails it is the provoker; the realm that asked carries a smaller share of the blame
  toward third parties.
- A protector that fails to come gives the payer a grievance. Missed tribute ends the protection.
- Other ways out for a weak realm: abandoning borderland, a joint hunt with allies, hired companies
  (stage 11).

### New kinds
| Kind | Inspiration | Lair biomes | Desire (feeds growth) | Special rule |
|---|---|---|---|---|
| Great Wolf | Fenrir, Norse | Taiga, tundra | Devouring | Dire wolf dens nearby breed faster |
| Iron-hide Lion | Nemean lion, Greek | Hills, steppe | Ruling its range | Ordinary soldiers barely hurt it |
| Phoenix | Greek and Egyptian tradition | Volcanic, desert | Burning and renewal | Returns after slaying unless its ashes are secured |
| Roc | Arabian tales | Peak, highland | Carrying off prey | Very long range |
| Sphinx | Greek and Egyptian | Desert, badlands | New knowledge | A wise ruler or hero can win by riddle |
| Nine-Tailed Fox | Chinese and Japanese | Forest, enchanted | Bringing down crowns | Bewitches a ruler; a tail per realm ruined |
| Forest Warden | Humbaba, Mesopotamian | Ancient forest | Driving off intruders | Wakes when its forest is settled or burned |
| Storm Bird | Anzu, Mesopotamian | Mountain, canyon | Hoarding relics | Steals artifacts |
| Nian | Chinese folklore | Deep sea, mountain | Seasonal feasting | Realms that learn its fear of fire, noise and red can repel it |
| Strait Horror | Scylla, Greek | Narrow straits | Taking ships' crews | Forces ships to risk the strait or go round |

- Avoid duplicating den creatures already in the game (manticores, wyverns, harpies, sea serpents,
  dire wolves, bog hydras, treants and others).
- Each world draws a different subset of all kinds; keep about 7 to 10 alive, as now.
- Place new beasts with their own random stream so a seed keeps the same land.

### Baseline in v1.8.1 (checked against the source)
| Kind | Habitat | At world start | Might at start | Range |
|---|---|---|---|---|
| Dragon | Mountain, peak, volcanic, caldera | 3-4 | 1,500-3,200 | 260 km |
| Frost Wyrm | Ice, tundra | 1 | 1,400-2,400 | 220 km |
| Kraken | Deep sea, ocean | 1-2 | 1,700-3,000 | 300 km |
| Behemoth | Savanna, jungle, steppe | 1 | 1,300-2,400 | 180 km |
| Sand Tyrant | Desert | 1 | 1,200-2,200 | 220 km |
| Elder Hydra | Swamp, mangrove | 0-1 | 1,100-2,000 | 160 km |

- Counts are targets: a world can get fewer if suitable lairs are missing or too close together.
- Range is the figure shown in the game; raids can reach 1.35 times as far.
- Starting age 80-900 years.
- Slaying is the only death in `src/sim/monsters.js`, so "no death from sickness or age" already holds.
- Might grows 0.6% of its ceiling each year. For beasts present at the start the ceiling is 125% of
  starting might (reached in about 33 years). Young dragons start at 500 (600 from an old egg) with
  a ceiling of 1,500-3,200 (reached in about 100-140 years). Fulfilled desire does not raise the
  ceiling, and neither does age.
- Only dragons return: a rare young dragon while 2-4 live, or an old egg hatching when none live.
  With exactly one left, no new dragon appears.
- A realm hunts only if its strength is at least 22% of the beast's might, and sends at most 1.6 times
  that might. Unlimited growth can leave the oldest beasts beyond small realms.

### Still to settle
- Desires and personalities for the six beasts already in the game, including who kidnaps or curses.
- Breeding, resurrection (only the Phoenix has a rule so far) and the mechanism that balances numbers.
- Growth scaling: against the strongest realm in reach (written above), or only against realms that
  have already hunted the beast.

### Scope and risks
- May be too big for one session. Natural split: personalities, growth, knowledge, rampage and new
  kinds first; revenge, tribute and protection, and deliberate provocation second.
- Measure war frequency and speed again.
- Done when: a 500-year balance test passes; no realm hunts a beast it has no report of; strong realms
  do not clear apex beasts easily; rampages hit the nearest places whatever their realm; revenge
  grievances, protection deals and deliberate provocations (some exposed, some not) occur and are
  recorded; realm destruction by beasts happens but is rare.

## Stage 13 - Demon sovereign and calamities (done, v1.13)
- [A] Rare, aggressive demon king or queen who commands monsters and so grows or refills an army
  quickly; can only be defeated by heroes blessed by the gods.
- [A] Global disasters: heatwave, everlasting winter, hurricanes, mega earthquake and tsunami.
- [I] The demon king or queen (the "sovereign") is unique: only one exists at a time.
- [I] The game begins just after the last sovereign died. The first one is born 100 years after the game
  starts. After a sovereign is defeated by heroes, the next is born 100 years later.
- [I] The sovereign is very aggressive. Its mission is to rule the whole world, and it does not stop
  war until everything is under its control.
- [I] The sovereign is invincible except against heroes. Everyone else, including its corrupted
  generals, can be killed by anyone but cannot kill the sovereign.
- [I] The sovereign corrupts people. A corrupted person becomes a general of the sovereign. If the
  corrupted person is a ruler, their realm comes under the sovereign's rule.
- [I] Corruption is gradual: the longer a ruler is exposed to the sovereign, the bigger the chance
  they are corrupted. A corrupt or evil person is easier to rule than a just or good one.
- [I] A realm under the sovereign becomes slaves and food for the monsters.
- [I] Heroes are born when the sovereign starts to become famous. As long as a sovereign lives, heroes
  are born again even if the previous one was killed. They grow quickly to match the sovereign.
- [I] A hero's journey (becoming a hero, saving people, challenging the sovereign) is chronicled and
  has an epic legend summary, whether the hero wins or loses in the end.
- [I] A hero can fall to corruption, though this is unlikely. A fallen hero loses hero status, so
  another hero can rise.
- [I] After the sovereign falls, its corrupted people are treated by how deep their corruption ran
  (three depths, below).
- [I] A freed realm keeps a stigma that lasts for generations, heavier for a realm that joined the
  sovereign of its own will.
- [I] Calamities and global disasters happen by chance. Some come from neglect: for example a forest
  fire that is not handled grows into one that burns all the forest, and its smoke then kills people
  over the years.

Items tagged [A] and [I] are requests or decisions. The details below were the proposed starting points. Numbers are
tuning guesses. What was built, and where it differs, is under "State after stage 13".

### The sovereign [I]
- One per world at a time. Timeline: year 100 first birth; death at the hands of a hero; 100 years
  later the next. The births come from a fixed timer, not from world state.
- Aim: conquest of every realm. It makes no peace and no truce. Its war has no end date.
- Army: commands apex beasts and den monsters (stage 12) and refills its host from them, so ordinary
  realms cannot starve it of men. Reuse `startRampage` for its strikes and `knowsOf` for how word of
  it and its generals spreads.
- Targets: places with thin `cover` and realms with high `realm.stretch` (stage 5), as bandits do.
- Fame: grows with realms taken, places razed and great deeds. Fame is what calls heroes.
- Invincible against everyone but a blessed hero. A hero meeting it decides the fight; allies and
  armies may help the hero reach it but do not kill it.
- Appears in the chronicle: birth, conquests, corruptions, fall.

### Corruption [I]
- Exposure: each ruler gathers exposure every year from nearness to the sovereign's reach (travel
  model, `campaign`), contact with its generals and envoys, and having a dominion as a neighbour.
- Chance: grows with the years of exposure. Evil traits (tyrant, bloodthirsty, bigot and the like)
  raise it; just, pious and wise traits lower it; faith mastery and god blessings (stage 9) lower it.
- Result: the ruler becomes a general (a character role, as `role: 'outlaw'` in stage 11), and the
  realm comes under the sovereign's rule.
- Other people may be corrupted too: great mages, bandit chiefs, mercenary captains, champions.
- A corrupt or evil realm submits with little force; a just realm must be broken by conquest or by
  long exposure.
- Generals can be killed by anyone. A general's death costs the sovereign that realm's loyalty.
- Heroes may fall to corruption, but rarely. The fall removes their hero status and the next hero
  rises.

### Dominion [I]
- A realm under the sovereign loses its ruler's own aims. It pays its people.
- Each year a share of the people becomes slaves (stage 10, `sim.slaves` lots, with the realm as home)
  and a share becomes food for the monsters. The food share lets the sovereign regrow its army.
- The realm's soldiers join the sovereign's host, and its production and population fall.
- Freed when: the general falls, the realm revolts, or the sovereign dies.

### Heroes [I]
- A hero is born when the sovereign's fame passes a threshold, and another is born whenever a hero
  dies or falls, while a sovereign lives.
- Growth: fast, toward the sovereign's might. Gods' blessings (stage 9) are what let a hero kill it.
- Journey, chronicled as stages: the calling, saving villages, slaying monsters and generals,
  gathering allies, the challenge, the end (victory, death or fall to corruption).
- Each hero gets an epic legend summary, whatever the end.
- Stage 13 records the data and the epic text. The clickable biography panel is stage 14 (it may be
  pulled forward if wanted).

### After the sovereign falls [I]
Corrupted people are sorted by depth: years under the sovereign plus evil traits.
| Depth | What happens |
|---|---|
| Shallow (short exposure, good traits) | The hold breaks and they wake. A ruler keeps the throne but loses legitimacy and earns a stigmatizing nickname (such as "the Tainted"). The realm is freed |
| Medium | The hold fades over about 10 years rather than all at once. Some rulers are overthrown or forced to abdicate; some generals desert and flee |
| Deep (long exposure, evil traits) | They stay evil after the sovereign dies. Generals become renegade warlords, bandit chiefs, pirate lords (stage 11) or cult leaders. Anyone can kill them |

- Generals lose their demonic strength and become mortal and killable.
- Realms that suffered gain a grievance against those who served. A realm that joined of its own
  will carries more blame than a realm that was conquered.
- Stigma: a freed realm keeps it for generations. It is heavier for a realm that joined of its own
  will. It fades slowly and may touch opinion, legitimacy and trade, and give neighbours a cause for war.
- Monsters scatter back to their lairs and wild habits (stage 12). They are not wiped out.
- Dominions come out emptied and poor, and recover under the disaster-recovery rules.
- Cults of the deeply corrupted can be a story hook for the next birth. They do not move the timer.

### Calamities [I]
- Chance: earthquake, tsunami, hurricane, heatwave and everlasting winter are rare and happen by
  chance. Treat "global" as a large region rather than the whole map.
- Neglect: some start as a local incident that a realm may handle or ignore. An ignored incident
  escalates through stages. Handling depends on temper, treasury, stability and soldiers nearby.
  - Forest fire left alone: burns all the forest, then smoke kills people over the years.
  - Other candidates: failed harvest into famine, plague, flood.
- Effects use the stage 10 goods and the land-damage rules (blight, burned forest) and the stage 9
  crises; tsunami and hurricane act on coasts, ports and routes; the sea, storm and nature gods can
  tie in.
- Recovery: forests, land and production return slowly over decades, so the world heals.

### Done when
Both occur rarely and the world can recover; the sovereign is born at year 100 and 100 years after each fall,
and only one exists at a time; corruption rises with exposure and is higher for evil rulers; dominions feed
slaves and food to the sovereign; heroes appear with its fame, are replaced, and each has a chronicled journey
and epic summary; a hero who falls to corruption loses status; all three depths of the aftermath occur; stigma
lasts and is heavier for willing realms; neglected incidents sometimes grow into disasters; people are conserved.

## Stage 14 - Biographies (done, v1.14)
- [A] Track legends, heroes and villains; click a name for biography, feats and accomplishments.
- [G] Great mages get biographies.
- [I] Heroes and sovereigns get biographies; stage 13 records the data and the epic summaries.
- Requested 2 Dec: whenever a notable person's name appears in an event card, the name is clickable and opens that
  person's card.
- Wonders and the recovery of lost knowledge were split off as stage 17. The full review and final balance stay in stage 16.
- Done when: every notable person has a card; names of notable people are links in records; a shared name goes to the person
  alive in that year; reading a card changes no history.

## Stage 15 - Settlers (done, v1.15)
Asked for after stage 13: land stays open around realms, and wars are picked without weighing the cheaper choice of settling.
- [A] Each people claims the ground it loves, weighted in `worth()` and in where pioneers look (`frontiers.js`):
  - Human and gnome: strong preference for any open land near their towns; higher base claim chance, a gentler stretch brake.
  - Elf and fae: forest biomes. Dwarf: mountains and hills with mines. Lizardfolk: swamp and fresh water.
  - Merfolk: ocean near the surface (shallows and coast), not the deep.
  - Orc and beastman: little wish to claim; they raid and take, and settle only when driven.
- [A] Peoples move their search range and score weights to match (merfolk and birdmen keep the longer reach).
- [A] War and settling are weighed together: open ground within pioneer reach lowers the desire for a war of
  conquest for settler peoples; hungry or crowded realms push pioneers out first.
- [A] A short explanation in the chronicle claim card ("claimed for its forest", "for its mines").
- Done when: the share of unclaimed habitable land falls for the settler peoples, orcs and beastmen stay
  mostly unchanged, wars do not drop below about 300 per 500 years, and the same seed still gives the same history.
- Costs today, for reference: a claim costs 45 coin times the realm's price index; war costs yearly upkeep of
  soldiers (pay) plus 0.03 coin per soldier per war on campaign, and plunder and ransom move money back.

## Stage 16 - Cohesion and union (done, v1.16)
Asked for after stage 13 and extended on 3 Dec 2026. Tag [J]: cohesion and roads discussion (3 Dec).
Goal: a realm with scattered places prefers to join them into one connected realm. It builds roads and hub cities, takes the
foreign city that stands in the way, attacks a city it has surrounded, and links overseas parts by a chain of ports.
Not split (decided 3 Dec). It is large, so build in this order: measure, roads and hubs, rivers, wars, sea, secession, review.

- [A] Measure connection for each realm: the places reachable from the capital over land (or by its own roads, rivers and
  ports). Others are detached; record how many years each has been detached.
- [A] Fewer detached places: pioneers prefer sites linked to the realm's own land or coast; conquests that would leave a
  lone place weigh less.
- [A] Penalty for places detached for a few years: unrest and tax loss grow, and the chance of independence grows (reuse the
  uprising and `splinter` code in `realms.js`). Detached places with a strong local people may declare a new realm; the parent
  can start an `independence` war, as today.
- [A] The political layer can mark detached places (hatched or paler); inspector shows years detached.
- [J] A realm prioritises union of its scattered parts into one political influence, by roads and hub cities.
- [J] If another realm's city happens to stand on the way, the ruler can declare war to take that city.
- [J] If a realm happens to encircle a city, it is very likely to attack and take it.
- [J] Building a land road costs money. Terrain sets cost and time: mountains are very expensive and slow, and going round
  a range may be cheaper and faster. A tunnel through the mountains is the exception, made by dwarves; only dwarves build
  on mountains easily. Cost follows the builder's people and their preferred ground: on loved ground a road is easy.
- [J] Rivers are roads between inland settlements and sea settlements.
- [J] Parts of a realm separated by ocean are a special case. Research the history of colonisation.
- [A] Final review of every request against the finished game and final balance (moved here from stage 14).

Items tagged [A] and [J] are requests. The details below are proposed starting points, open to change. Numbers are tuning guesses.

### What the code has today (checked in the 1.15 source)
- Rivers are data: `world.rivers` (cells from source to mouth, `flow` per cell), `world.river` (strength 1-8 per cell),
  `world.parent` (downhill), `world.acc`, `world.dRiver`. Rivers only form where temperature is above 0.11. The 30 longest are named.
- Waterfalls (14, `src/gen/features.js`, a drop over 0.07 along a river) and canyons exist only as map labels; they affect nothing.
- Travel (`src/sim/logistics.js`) uses 40 km blocks (`K = 4`). A block holding a river cell gets only a 0.85 walking factor and
  +0.2 forage. Rivers have no direction and carry no boats. Land cost per block is `GROUND` march factor times a per-people `PROFILES`
  factor (dwarf mountains 0.5, elf and fae forest 0.5-0.6, lizardfolk marsh 0.4, orc steppe 0.7). Humans and gnomes (`foot`) have none.
- Edge costs are stored per directed edge in cached arrays (`graph`), so a downstream edge can cost less than the upstream one.
- Roads, trails and sea lanes (`src/render/routes.js`) are pictures. No simulation code reads them.
- Other uses of rivers: river fish (`trade.js`), a "River crossing" label (`war.js`), settlement bonuses for humans and lizardfolk
  (`settlements.js`), floods (`nature.js`).

### Cohesion measure
- Split each realm's places into clusters joined by travel inside its own territory (land, own roads, navigable river, own ports).
  The cluster holding the capital is the core; other clusters are detached. Keep `s.detached` (years) and `realm.clusters`.
- Pull toward union grows with the share of people and tax in detached clusters, and with the ruler's ambition and builder traits
  (`temperOf`). A realm short of money or over-stretched (`realm.stretch`) delays.
- Pioneers and conquests: weigh a site by whether it joins or strands a cluster (hook in `frontiers.js` `claims` and `war.js` targets).

### Link and enclave wars
- Link city: find the cheapest path between two clusters of one realm. If it crosses one or a few foreign places, the weakest
  or most central of them is the link city. New cause of war `link` (add to `CAUSES`, a motive in `warCauses`, `src/sim/causes.js`).
  Weight by the size of the detached part, ambition, boldness and how weak the owner is. A pass or a river mouth held by another
  realm counts as a link city.
- Enclave: a foreign place whose ring (about 80 km) is mostly held by one realm, with no route home that does not cross that
  realm, is encircled. That realm very likely attacks it (new cause `enclave`). The owner cannot reinforce it.
  A rich ruler may buy the place instead (cession for gold, `transferGold`).
- Both causes read `war.js` `declarations` weights like `settleDamp`. Measure war frequency again.

### Roads
All numbers are guesses. Roads are real data from this stage: built segments shorten travel on their blocks.
- Cost per 40 km block, relative to open plain = 1, from `GROUND` and the people's `PROFILES`:
  forest 1.6, hills 2, marsh and jungle 2.5, mountain pass 6, high peak and ice none. Time follows the same shape (pass about 5).
  A river crossing adds a bridge cost.
- Builder: cost is multiplied by 0.5 on ground the people love, 1 on neutral ground, 1.5 on ground they avoid. Use `PROFILES` where
  a people has one, otherwise the `SETTLER` loved ground (stage 15). A segment uses the better of the ruling people and the local
  town's people (local labour). Merfolk and birdmen barely build land roads.
- Tunnel: a straight line through a range, per km 3 for dwarves (time 2) and 12 for anyone else (time 10, only with very high
  technology mastery). A realm may hire dwarves to dig (a deal paid with `spend`; optional).
- Route choice: compare the pass, the way round and a tunnel by cost, time and union value; temper tips it (patient goes round,
  rash or proud pays for the pass). Mountain ranges stay natural borders except for dwarves and those who hire them.
- Money: through `spend` with a `roads` ledger kind, behind an `afford` check; unpaid, roads stop. Yearly upkeep; a road decays when
  the realm is broke or at war, and an enemy can cut it. Roads speed travel for anyone (invaders used Roman roads too); the graph
  is refreshed every few years like trade routes.
- A tunnel is a choke point: it can be held, blocked or collapsed. A tunnel under another realm's mountain needs its consent or a
  war over the pass (a `link` war). Tolls on passes were never built in stage 10; a dwarf realm may charge one. Great tunnels are
  candidates for stage 17 wonders.

### Hubs
- A place on a route becomes a hub (`s.hub`): a garrison, a market and way-stations, and roads radiate from it. Hubs are where
  road, river and sea meet (a river port, an estuary port).
- The union benefit counts only when a road or lane runs end to end, hub to hub. Model: Roman roads linked captured cities to the
  centre and carried post houses and way stations.

### Rivers
- Build the river layer once from `world.rivers` and the travel node of each cell (`net.node`): each step between two different
  nodes downstream is a directed edge. It never changes, so no cache refresh.
- Navigable above a flow threshold. It breaks at a waterfall (same rule as `features.js`) and at a canyon: goods and armies portage.
- Downstream is much faster than walking; upstream only a little faster. Rivers may freeze in cold lands for part of the year
  (a yearly modifier, optional in the first pass).
- First pass: a discount inside the land graph. Later: river craft as a separate leg (land to river port, down river, estuary
  port to sea). The mouth already joins the sea graph through `shore`.
- Canals and locks bypass rapids or join rivers: dearer than a quay, needing technology; dwarves and gnomes get a discount.
- River ports and mouths are link cities. A downstream realm that holds the mouth holds the inland realm's outlet.
- Effects elsewhere: trade (bulk grain, timber; sea salt reaching inland realms), armies move along rivers with smaller craft than
  sea ships (fewer than the 14 soldiers a ship carries), blockades and chains, river bandits through `riskOf` (stage 11).

### Sea and colonisation
Research (search excerpts only, not read in full): Greek colonies (apoikiai) were organised by a mother city but were sovereign and
self-governing, kept cult and cultural ties and often fought each other; Phoenician, Carthaginian and Roman colonies generally
stayed tied to their metropolis; Venice held a chain of ports and islands (Adriatic to Crete and the Aegean) that served its
trade and the logistics of its shipping, with state galley convoys; Portugal held fortified posts at chokepoints (Goa, Malacca,
Hormuz) under a viceroy at Goa, and lost ground through the difficulty of holding ports spread across the globe and a shortage of manpower.
- Realms separated by ocean build a chain of ports (stepping stones within sailing reach), an overseas hub, and convoys; they
  prefer chokepoints (stage 12 straits). Use stage 1 fleets and `hasNavy`.
- Two modes, chosen by ruler, people and government: tied (kept inside the realm, as Phoenicians and Romans did) and sovereign
  daughter realms (as Greek colonies were), bound by faith and opinion, free to fight each other.
- Thin overseas places secede or are conquered (stretch and cover).

### Secession
- Low cohesion over years leads to autonomy, revolt or independence through `splinter`; a strong local people may declare a new realm.
  The old owner may start an `independence` war or a reconquest (`s.lost`). Brakes: a cooldown and a minimum size for the new realm.

### Interface
- Layer for built roads, hubs, navigable rivers and port chains; detached places marked on the political layer; a journal matter
  "Joining the realm" with progress; chronicle records, dictionary entries, tooltips; a realm card line for clusters and detached years.

### Scope and risks
- Large for one stage. Build in the order given at the top; each step must pass its tests before the next.
- Faster rivers and roads change how far armies, envoys and trade reach: rerun `test/reach.mjs` and the balance test.
- Rebuilding the travel graph and clearing `fields` costs time; refresh only every few years.
- New wars (`link`, `enclave`) may raise war frequency, though the late-war check already fails. Measure.
- Guard against chain secession and endless fragmentation.
- Done when: the share of detached places stays low across seeds; long-detached places secede at a visible rate; scattered realms
  build roads and hubs, and mountain roads are rare except for dwarves; link and enclave wars occur and encircled cities are
  attacked far more than others; rivers carry traffic; overseas chains and both colony modes occur; people, soldiers and money are
  conserved; the same seed still gives the same history; the final review lists every request met or noted.

### Sources for the stage 16 design
Read as search excerpts; the pages were not read in full.
- Greek colonisation: https://en.wikipedia.com/wiki/Apoikia and https://www.ebsco.com/research-starters/history/greeks-colonize-mediterranean-and-black-sea-regions
- Colonies in antiquity (tied and sovereign): https://www.wikipedia.com/wiki/Roman_colonies
- Venice, Stato da Mar: https://www.cambridge.org/core/books/italian-renaissance-state/venice-and-the-terraferma/498C1203078F9EEE3572AC42721F3D40
- Roman roads: https://www.history.com/news/8-ways-roads-helped-rome-rule-the-ancient-world and https://britannica.com/technology/Roman-road-system
- Portuguese Estado da India: https://www.worldhistory.org/Estado_da_India/ and https://www.ebsco.com/research-starters/history/portuguese-viceroys-establish-overseas-trade-empire

## Stage 17 - Wonders and lost knowledge (done, v1.17)
- Asked 3 Dec: a wonder for a goddess of love and fertility that raises births, and the world's greatest library that raises technology and magic.
- [J] Great dwarf tunnels, canals and hub cities from stage 16 are candidates for wonders.
Split from the old stage 14 on 2 Dec 2026.
- [A] Wonders of the world and legendary creations, tracked as in use, lost or destroyed (wonders and arms already exist
  in `src/sim/legends.js`; they need a proper lifecycle and cards).
- [G] From stage 9: wonders from mixed triangle corners (cathedral-fortress, golems and skyships, sacred grove, prophecy
  engine); magic wonders are one-offs tied to a named mage. Recovery of lost knowledge: relics, holy sites, sealed spells
  (`sim.relics`, the seats of learning that fell).
- Wonders and their makers get cards like the stage 14 biographies (`personCard`, `timelineOf` in `src/ui/legends.js`).

## State after stage 1
- `src/sim/logistics.js`: travel network, march and sail times, supply and attrition, fleets.
  Entry points: `travel`, `campaign` (can men arrive, how many), `approach`, `envoy`, `canSettle`.
  New systems (frontiers, merchants, pirates, demon armies) should use these.
- Tests: `node test/reach.mjs` (no event links peoples who cannot reach each other),
  `node test/run.mjs <seeds> <years>`, `node build.mjs && node test/ui.cjs [phone]`.
- Open balance item (stage 6): wars per century (5 worlds) about 86, 85, 84, 48, 54; first version
  93, 86, 84, 86, 73. Late neighbours trade more and like each other better, so fewer find a motive.
- Speed: about 45 ms per year in Node (first version about 28).

## State after stage 2
- `src/ui/chronicle.js` (journal, paged records, summaries), `src/ui/summary.js` (history summaries).
- `src/ui/dictionary.js`: all explanations, as data. New markers, lines, categories or terms need an
  entry here (`match` links on-screen words to it); the guide and tooltips pick it up.
  `node test/guide.mjs` fails if a marker, symbol, resource, beast, category or colour mode lacks one.
- `src/ui/tooltip.js`: `describeItem` covers each kind of thing. New kinds need a case there.
- Journal "ongoing matters" are built in `matters()`; add new long-running events there.
- Browser test: `node build.mjs && node test/journal.cjs [phone]`.
- Design inspiration: Victoria 3 journal entries (the idea of ongoing matters with their own
  progress and history); details taken from the announcement summary only.

## State after stage 3
- Names: `src/core/namepools.js` (parts for each people), `src/core/names.js` (`POOLS`).
- Ruler titles: `GOVS` and `TITLE_VARIANTS` in `src/sim/defs.js`; each realm keeps one style
  (`realm.titleRoll`). Always read titles through `titleFor` and names through `fullName`.
- Regnal numbers are set in `crown()` (`ch.reign`). A character crowned in a second realm keeps the
  first number (rare). Nicknames in stage 4 should extend `fullName`.
- Realm name shapes: `src/sim/realmnames.js` (also `shortName` for war names).
- Interface: write any text that may name a ruler through `withRulers` (`src/ui/people.js`).
- Tests: `node test/names.mjs`, `node build.mjs && node test/people.cjs [phone]`.

## State after stage 4
- `src/sim/traits.js`: all traits, beliefs, moods and nicknames, as data (the guide reads it too).
- `src/sim/rulers.js`: the yearly court (`reign`, run after `realms.lifecycle`). `temperOf(sim, realm)`
  returns the multipliers every system reads (war, settle, fort, build and so on). Frontiers and
  garrisons in stage 5 should read `temper.settle` and `temper.fort`.
- New traits or decisions: add them to `TRAITS` or `DECISIONS`; the guide and tooltips follow.
- Interface: `src/ui/court.js` (ruler card, trait chips, fate). Event category `court`.
- Tests: `node test/rulers.mjs` (fixed trait sets give measurably different choices; about 4 minutes),
  `node test/balance.mjs [seeds] [years]`, `node build.mjs && node test/court.cjs [phone]`.
- Balance over 5 worlds, 500 years (1.3 in brackets): wars 390 (340), events 9733 (7844),
  corruption 22 (25), stability 56 (54), legitimacy 61 (60), living realms 43 (42).
- Open balance item (stage 6) still stands. Wars per century for seeds 1, 2, 7, 42, 99:
  88-109-60-71-26, 108-97-68-36-53, 89-63-66-104-99, 93-82-89-56-68, 114-75-85-85-67.
- Speed: about 6% slower than 1.3 in the same test (36.8 against 34.7 ms per year, seed 3).

## State after stage 5
- `src/sim/frontiers.js`: garrisons (`garrisons`, run at the end of `refreshStats`), where a place
  stands, `cover`, marching (`musterPoint`, `available`, `draw`), claims, `raisePost`, `pioneers`,
  border `clashes`, and `postings` for the realm card.
- Always true at year end: a realm's garrisons plus `realm.field` equal `realm.soldiers`. Systems
  that move or kill soldiers should change `garrison` or `field`; they are shared out again yearly.
- `realm.stretch` (soldiers wanted / soldiers at home) and `cover(settlement)` are what mercenaries,
  bandits (stage 11) and demon armies (stage 13) should prey upon.
- Settlement type `post` (900 people and 15 years to take root). Use `type === 'town'` where only
  settled places count.
- Tests: `node test/frontiers.mjs` (about 4 minutes), `node build.mjs && node test/frontiers.cjs [phone]`.
- Over 5 worlds, 400 years, raids per 1,000 place-years: realms with soldiers to spare 1.1 by
  soldiers and 0.1 by monsters; over-stretched realms 3.9 and 2.6. About three realms in four that
  lived 60 years or more claimed open land.
- Balance over 5 worlds, 500 years (1.4 in brackets): wars 365 (390), events 10,341 (9,733),
  settlements at the end 550 (495), population 4.13 million (3.62), stability 54 (56).
- Open balance item (stage 6) still stands. Wars per century for seeds 1, 2, 7, 42, 99:
  77-88-62-77-67, 103-113-77-62-73, 83-60-33-60-36, 97-108-88-56-45, 104-98-56-47-54.
- Speed: about a third slower than 1.4 (about 61 against 46 ms per year, seeds 3, 5, 11, 400 years),
  mostly from more settlements and records.

## State after stage 6
- `src/sim/causes.js`: `CAUSES` (16 kinds of cause, each lawful or not, as data; the guide reads it)
  and `warCauses(sim, A, D, ctx)`, the lawful reasons A has against D. Every war has `war.cause`.
  New causes: add a kind to `CAUSES` and a motive in `warCauses`; `griefKind` maps grievance reasons.
- Settlements taken in war or ceded carry `s.lost = { realm, year, event }` (cleared when the old
  owner gets it back); later stages can read it.
- `src/sim/tribal.js`: rule by strength. `gatherings` (yearly, after `realms.characters`), `elders`
  (called from `succession`), `challenge` (called from `forced` in `rulers.js`; `canBeForced` now
  includes these realms, but not hordes). Champions are `realm.champions`; `might` is fighting strength.
- War type `succession` (claims by marriage). The winner takes a realm under half its size,
  otherwise seats a kinsman and makes it a vassal. `splinter(..., { kind })` tags the cause.
- Balance knobs in `declarations` (`src/sim/war.js`): `restless` (years since the realm's last war)
  and `sim.tension` (wars of the last ten years against 0.55 per unit of warlike peoples, 0.6-2.6).
- Tests: `node test/audit.mjs [seeds] [years] [--quiet]` (causes, succession paths, late wars,
  record text; about 4 minutes). Browser checks were not run this stage (Playwright not installed).
- Over three worlds, 700 years: 16 kinds of cause; lawful 58%; plain ambition 26%, ruler's nature
  15%, broken oath 12%, vengeance 10%, claims to thrones 9%. Leaders keep the seat at 42% of
  gatherings. Wars per warlike realm (weighted by each people's aggression) 5.16 a century in
  years 1-200 and 4.22 in years 301-500.
- Balance over 5 worlds, 500 years (1.5 in brackets): wars 342 (365), events 9,902 (10,341),
  settlements 535 (550), population 4.02 million (4.13), stability 56 (54), living realms 34.
  Wars per century for seeds 1, 2, 7, 42, 99: 82-97-90-75-75, 100-64-64-66-62, 87-72-48-50-33,
  92-81-66-44-37, 111-71-56-41-48.
- Speed: about 10% slower than 1.5 in one world (seed 7, 500 years), from more wars.

## State after stage 7
- Race nature is data in `NATURE` (`src/sim/defs.js`), merged into `RACES` (`lifespan`, `body`,
  `diet`, `brood`, `supremacy`, `creed`); `growth` is now `GROWTH_BASE[lifespan] * BROOD_RATE[brood]`.
  Effects: `brawn` (battle, raids, clashes), `stealth` (raids), `hardiness` (battle and plague
  losses), `dietFood` (inside `raceFood`, which now takes the cell's ley energy).
- Words for the guide and cards: `src/sim/peoples.js` (`LIFESPAN`, `BODY`, `DIET`, `BROOD`, `natureLine`).
- `src/sim/demography.js`: `s.ages` = shares of young, working age, elders. `age` runs in `harvest`,
  `bury` takes battle dead from the working age, `migrate` runs after `harvest`. `hands(s)` is the
  working age scaled by `WORK0` (0.47); soldiers, garrisons, militia and income use it.
  `realm.workers`, `realm.ages` and `realm.moved` are set yearly.
- Racism: every ruler may gain `bigot` on taking the throne (chance 0.6 x supremacy); opinion of
  other peoples drops by 8 x supremacy; minority towns gain unrest each year.
- Stage 14 (biographies) and stage 10 (slavery) can read `supremacy` and minority unrest.
- Tests: `node test/peoples.mjs [seeds] [years]` (age shares valid, racism common, minorities
  restless, growth follows lifespan and brood). Browser checks not run (Playwright not installed).
- Speed: about 4% slower than 1.6 (53 against 51 ms a year, seed 7, 300 years).
- Racist rulers about 46%; unrest in towns of the ruling people about 13, of other peoples about 33.
- Working-age share: about 42-45% for short-lived, high-yield peoples, 50-56% for long-lived and immortal ones.
- Audit, three worlds, 700 years: lawful causes 59%; the ruler's nature 22%, plain ambition 18%;
  wars per warlike realm 5.91 a century in years 1-200 and 4.43 in years 301-500 (75%).
- Balance over 5 worlds, 500 years (1.6 in brackets): wars 382 (342), events 9,978 (9,902),
  settlements 502 (535), population 3.98 million (4.02), stability 54 (56), living realms 38 (34).

## State after stage 8
- `src/sim/finance.js`: the purse. Move money only through `earn` and `spend` (or `transferGold`) so it shows
  in the ledger (`realm.book`); check `afford(sim, realm, cost)` before optional spending. `budget` runs
  before `settle.economy` each year.
- Realm fields: `tax` (0-3), `levy` (multiplies `soldiersOf`), `debt`, `broke` (years of unpaid bills),
  `price`, `upkeep`, `revenue`, `debased`, `defaulted`, `enslaved`, `masked`. Settlement field `works` (0-5).
- `prudence` and `lavishness` describe how the ruler keeps the purse; `warPurse` scales the wish for war.
- Captives: `capture` in a lost battle, `sim.captives`, a captive ruler's realm is run as a regency
  (`temperOf`). New grievances `brigands`, `enslaved`, `captive`; new cause of war `brigands` (lawful).
- For stage 10: `enslave` and `slaverChance` (by people and ruler), `realm.enslaved`, `sim.slavesSold`.
  For stage 11: `brigands` (raiders in disguise), the `mercs` and `hire` ledger lines.
- Event category `economy` (Treasury); journal group "Treasuries" (empty treasuries, captives).
- Tests: `node test/economy.mjs [seeds] [years]` (about 2 minutes). In 1.8.1 the browser checks ui, journal,
  people, court and frontiers passed on desktop and phone, and mouse on desktop. A new journal group must
  also be listed by name where `chronicle.js` draws the groups, or it is never shown.
- Over three worlds, 400 years: realms of careful rulers are broke 3.5% of years, careless 6.0%, lavish
  8.1%; crushing taxes 5.9% against 30.4%. Uprisings per 100 realm-years: light taxes 0.03, fair 0.26,
  heavy 1.00, crushing 1.41. Public works per 100 realm-years: stingy courts 10.4, measured 13.2, lavish 22.0.
- Balance over 5 worlds, 500 years, measured before the last small tuning (1.7 in brackets): wars 364 (382), events 10,460 (9,978),
  settlements 453 (502), population 4.21 million (3.98), stability 54 (54), living realms 33 (38).
  Wars per century for seeds 1, 2, 7, 42, 99: 103-106-66-62-42, 113-83-92-68-48, 107-51-38-34-36,
  108-90-79-62-58, 112-76-56-66-65.
- Speed: about the same as 1.7 (40-55 ms a year in one world).

## State after stage 9
Built in v1.9 (`src/sim/crafts.js`, `src/sim/mages.js`, `src/ui/arcana.js`). Details in
`docs/design-notes.md`.

Measured with `node test/craft.mjs` (2 worlds of 500 years, averages):

| World | Wars | Mean population | Realms fallen | Seats of learning lost | Great mages |
|---|---|---|---|---|---|
| Free | 325 | 2.66M | 85 | 18 | 3 to 8 |
| All technology | 308 | 2.70M | 79 | 23 | 3 to 5 |
| All faith | 393 | 2.73M | 92 | 34 | 3 to 4 |
| All magic | 353 | 2.35M | 97 | 1 | 3 to 7 |

Five worlds of 500 years against 1.8.1 (`test/balance.mjs 1,2,7,42,99`): wars 365 to 373, end population
4.22M to 4.50M, settlements 458 to 456, living realms 31 to 31, mean stability 54 to 54, records
10,173 to 10,745. The simulation is about 10% slower per year (two worlds, same machine).

Differences from the plan:
- Faith spreads between neighbours and between realms of one faith. Royal marriages do not carry it.
- Clergy against guilds (heresy trials) waits for stage 10, which brings guilds.
- Technology costs upkeep money; it does not yet use up materials (stage 10 brings goods).
- "Attacks on several places at once" counters a mage only because a mage fights once a year.

Open points:
- Fae realms end with somewhat fewer settlements than in 1.8.1 (about 10 against 13, five worlds), as
  are elves and gnomes by a little. A small sample; magic gives little everyday food.
- Great spells that slay beasts are very rare (a few across eight test worlds).
- Output per town is shown but feeds nothing yet. Fallen seats are recorded in `sim.relics` for stage 14.
- `test/audit.mjs` reports FAIL on "wars per warlike realm after year 300", as 1.8.1 also does
  (64% of the early rate then, 67% now; the check asks for 70%).

## State after stage 10
Built in v1.10 (`src/sim/trade.js`, `src/sim/slavery.js`, `src/ui/trade.js`). Details in `docs/design-notes.md`.

Measured with `node test/trade.mjs` (3 worlds of 300 years, seeds 7, 42, 99; every check passes):

| Measure | Result |
|---|---|
| Goods moved along routes | 5.73 million units, 2.1% lost on the road, none created or counted twice |
| Trade income | Trade tax, tariffs and grain sales together about 12% of tax income (one world, 200 years) |
| Salt short (realm-decades) | Inland realms 81%, coastal realms 40% |
| Slave trade | 202,000 delivered to buyers; 74,000 died, 26,000 escaped, 15,000 freed, 6,700 ransomed, 2,200 killed putting down risings |
| People conserved by slavery and revolts | Net drift 0.00 among about 3.4 million living |
| Slavery law at the end | 37 banned, 46 tolerated, 9 state-run |
| Revolts | 21 (14 slave risings, 5 free settlements of escapees, 2 slave soldiers seizing the throne); an earlier run also gave a Zanj-style slave war. 18 crushed |
| Revolt risk | 10.9 per 1,000 lot-years where pressure was 30% or more, against 7.3 below |

Balance over 5 worlds, 500 years (1.9 in brackets): wars 346 (373), events 11,234 (10,745), settlements 489 (456),
population 4.59 million (4.50), stability 53 (54), living realms 27 (31). Trade makes neighbours friendlier, so war
frequency fell a little more, as the risks note predicted. Speed: 64 to 69 ms a year (seeds 7, 42, 99, 300 years).

Differences from the plan:
- Trade is carried out between realms, along up to four nearest routes each (`sim.routes`, refreshed every 5
  years), not by individual merchants or caravans. Tolls on straits and passes and tariff disputes are not built;
  embargoes are. An embargo leaves a grievance `embargo` (it counts as vengeance, not a cause of its own).
- Eight goods: grain, fish, salt, timber, hides and wool, horses, metals, luxuries. Livestock, hides and wool are one
  good; silk and dye are not separate (luxuries come from spice, pearls, amber, herbs, gems and lush land).
- Inland realms make no sea fish and get salt only from salt mines, as asked. River and lake fish make a smaller catch.
- Land damage means blight, burned land and war damage; forests are felled bare by timber exports (`s.cut`); mines
  keep the old rule (they run dry in `settlements.js`).
- Faith helps goods through the nature, sea and forge blessings; magic acts through the output of stage 9.
- Slavery's supply is war captives and raids only. Debt bondage and sold children are not modelled. Trained slave
  soldiers counted in garrisons are not built; slave soldiers appear only as the Mamluk-style revolt (state-run law).
- Revolt leaders are names, except a Mamluk leader who becomes a ruler. The Zanj outcome ends with freedom and a
  concession, not a new realm; Palmares is a free settlement tracked as a revolt, not a realm.
- Guilds press for peace through `guildPeace` (lowers the war purse and tariffs), lend through `guildCredit`, and
  meet heresy trials from strong faiths.

Open points:
- War frequency and the number of living realms fell somewhat (see above). Late-war balance still reports FAIL in
  `test/audit.mjs` as in 1.8.1 and 1.9 (check it again if wars matter).
- Revolts are mostly crushed and the rarer kinds are rare. Zanj and Palmares victories need more worlds to judge.
- Salt shortage records are frequent in inland realms (about 70 per world in 300 years). Lower if too noisy.
- Browser checks: `test/trade.cjs` passed on desktop. The older browser checks were not re-run in this stage.

For stage 11:
- `sim.routes` (`a`, `b`, `days`, `mode`, `path`, `volume`, `value`) is what pirates and bandits prey on; guarded loads
  can lower `loss` in `flows` (`src/sim/trade.js`). `realm.smuggled` and `D.duty` are the smuggling hooks.
- Captives from bandits and pirates should enter `sim.slaves` as lots: `{ n, race, home, holder, at: null, taken, fresh,
  from, leader }`; `slavery.year` then sells, ransoms and frees them under the same rules. Banned realms buy none.
- `realm.slavery`, `realm.labourWant`, `heldBy` and `lotsOf` (`src/sim/slavery.js`) say who wants labour.

## State after stage 11
Built in v1.11 (`src/sim/lawless.js`, `src/ui/lawless.js`). Details in `docs/design-notes.md`.

Measured with `node test/lawless.mjs 42,99,5 500` (3 worlds of 500 years; every check passes):

| Measure | Result |
|---|---|
| Desertion | 806,000 left the ranks (towns' working hands); 663,000 drifted home, 113,000 joined existing bands, 189,000 formed new ones |
| Bands formed | 485 bandit camps, 26 pirate havens, 169 mercenary companies (more pirates come from companies that turn to the sea) |
| Raids that struck | 2,927 on land, 332 by sea; 5,219 beaten off. 186,000 villagers killed, 343,000 carried off |
| Raids per 1,000 place-years | unstable realms 29.1 against stable 6.9; thinly held places 21.6 against well held 15.6; patrolled 5.1 against open 8.1 |
| Captives (343,000) | 185,000 sold through the stage 10 trade, 51,000 ransomed, 29,000 freed, 27,000 escaped, the rest died |
| Hired swords | 97 war contracts, 84 contracts to clear camps (75 camps destroyed), 72 escort contracts, 5 privateer licences |
| Betrayals and flights | 14 records of a company leaving, changing sides or robbing its employer |
| Titles | 196 earned and recorded |
| Seized and founded | 26 towns seized, 15 retaken; 3 realms founded (2 pirate lords, 1 bandit chief) lasting 19, 41 and 58 years |
| Conservation | people drift 0 (towns, strays, band members, captives, lots, rebels); goods on routes gap 1e-11; garrisons plus field army equal the army |

Balance over 5 worlds, 500 years (1.10 in brackets), measured before the last small tuning: wars 371 (346),
events 12,632 (11,234), settlements 474 (489), population 4.23 million (4.59), stability 52.5 (53), living realms 31 (27).
About 7% of the records are new (kind "Bandits, pirates & hired swords"). Speed: 85 against 65 ms a year in one world
(seed 42, 300 years), about 30% slower. `lawless.js` itself is about 2% of the time in a profile; the rest comes from a
busier history (that world ended with 48 living realms against 32). Not yet checked on other seeds.

`test/economy.mjs` with its default seeds failed once on "careless courts go broke far more often than careful ones"
(5.6% against 4.8%, ratio 1.17). On other seeds (3, 5, 11; 400 years) it passes both here (ratio 1.8) and on 1.10 (1.5):
the check is noisy around its 1.5 limit. A careful court now also refuses to borrow for hired swords.

Differences from the plan:
- Captives of bandits and pirates are sold only to realms whose law allows it and that want labour; banned realms
  buy none (the stage 10 rule), so nothing is smuggled into them.
- A company's pay is a yearly wage (0.045 a man) for war and camp-clearing; escorts are paid a one-off fee out of the
  richer end of the route; privateers pay a fifth of their loot to the realm that licensed them. The escort fee does not
  raise prices.
- Hired companies add their men to the realm's soldiers (`realm.hired`, read in `soldiersOf`), so they count in
  garrisons plus field army; they also draw the ordinary soldier's pay, so a hired company is expensive.
- Bands are not individual caravans or ships: danger is a share of each trade route's loss (`riskOf` in
  `src/sim/lawless.js`, read by `flows` in `src/sim/trade.js`), taken by the nearest band.
- Settlements taken by deserted armies when a realm falls are not turned into bands; deserters come only from the
  pressure to desert. Disbanded soldiers do not appear after a peace.
- Mercenary captains, chiefs and pirate lords are characters with `role: 'outlaw'`; their titles are a rank-4 epithet,
  so a founder keeps the title as a ruler. Outlaws' titles are in `TITLES` (`src/sim/lawless.js`).
- Founding takes: a title of rank 2 or more, 300 or more men, loyalty 55 or more, eight years holding a seized
  town, and an owner that is unstable or has fewer than twelve soldiers per band member. Up to three weakly held places
  nearby rally to the banner, and the neighbours wait five years (the old owner nine) before a war can start.
- The new cause of war `usurper` (against a realm founded by outlaws, for 40 years) was added but never came up in the
  test worlds; those realms fell to ordinary wars first.
- The historical reading listed under "To research" (Carthage's Mercenary War, the Catalan Company, the free companies,
  Pompey and the Cilician pirates) was not done; the design rests on general knowledge only.
- Browser checks were not run (Playwright could not be installed in this session). The page builds and
  `test/guide.mjs` (dictionary, tooltips, summaries) passes.

Open points:
- Realms founded by captains are fragile (none lasted 60 years in these worlds). Raise their start (more places,
  a treasury, a fleet) or lengthen the truce if they should often last.
- Betrayals, privateers and flights are rare (14, 5 and 5 in three worlds); hiring for war happens six or seven
  times a century per world. Raise the hiring chance in `hiring` if companies should matter more.
- Bandit raids carry off about 340,000 people in three worlds, as many as the whole stage 10 war slave trade there.
  Lower the share in `strike` if the slave market looks flooded.
- Stage 5 raids (`war.raid`) and bandit raids both strike places, though a place is not hit twice in a year by bandits
  (`s.hit`); monster and soldier raids do not set `s.hit` yet.
- Late-war balance still reports FAIL in `test/audit.mjs`, as in 1.8.1 to 1.10. Not re-run this stage.

For stage 12: `sim.bands`, `s.hit`, `s.occupied` and `realm.strays` are the new state. Provoked beast rampages can reuse
`strike`'s way of emptying a village with `destroy`; hired companies (`b.contract.kind === 'clear'`) can be given a
beast as a target the way they are given a camp.

## State after stage 16
Built in v1.16 (`src/sim/cohesion.js`, `src/sim/roads.js`, `src/sim/logistics.js`, `src/sim/war.js`, `src/sim/causes.js`, `src/ui/union.js`). Details in `docs/design-notes.md`.
- Measure: `cohesion.measure` labels same-owner cell patches, joins them by own roads, navigable rivers and own port chains (240 km
  hops, navy needed), and marks places outside the capital's cluster `detached` (years). `realm.scatter` and `sim.union.by` hold the pieces.
- Penalty: revenue -2% per year detached (cap 30%); unrest rises after year 2 (up to +2.2 a year); the existing uprising and
  `splinter` paths carry the independence risk (no separate path was built).
- Roads (`roads.js`): planned with Dijkstra over own or open land; cost and time by ground and builder (`PROFILES`); dwarves tunnel
  for 1.2 a block (others 12 and tech 0.7); paid yearly from the treasury, stall 8 years then abandoned; upkeep 1.2%
  of cost; roads halve travel time; a foreign owner on the way cuts it as a link, tolls it in peace (2.5% of cost a year) and shuts its stretch in war, but never destroys it; hubs at the ends and near the middle.
- Rivers: `riverLayer` in `logistics.js` (runs broken at rapids and falls, downstream x0.4, upstream x0.85); only a minor source of links.
- Wars: `link` (a foreign town on the way) and `enclave` (a small piece ringed by one other realm) motives, with `war.aim`; aim wars
  have a higher chance to start (up to 0.4), the aim town is four times as likely a target, and the war ends when it falls or is held.
- Pioneers prefer sites that join their own ground (gap penalty in `frontiers.js`).
- Measured (3 worlds, 250 years): 13 to 23% of places detached at a given moment, about 100 roads per world, 6 to 15 link or enclave wars per world,
  detached places more restless; 5 worlds of 500 years: wars 413 against 381 in 1.15, independence 67 against 69, places and land the same.
- Not built: sovereign-daughter versus tied colony modes for overseas parts, purchase of enclaves. Tunnels are rare (1 in 2 worlds).
- Test: `node test/cohesion.mjs [seeds] [years]`.

## State after stage 15
Built in v1.15 (`src/sim/frontiers.js`, `src/sim/war.js`, `src/ui/dictionary.js`). Details in `docs/design-notes.md`.
- `SETTLER` (`src/sim/frontiers.js`) is the per-people table: `claim` (x the base claim chance), `gentle` (how little the stretch brake
  bites), `far` (pioneer reach in cells), `damp` (how far open ground cools the wish for conquest), `any` (flat wish for open land),
  `love` and `bonus` (prized biomes), `why` (the words on the claim card), `driven` (orcs, beastmen).
- `love(sim, race, cell)` feeds `worth()`; `worth().why` now says "its forest", "its mountains and hills", "its marsh and fresh
  water", "its sunlit shallows" or "open land beside its towns" when that is what drew the pioneers (mana and ore still come first).
- Hunger (famine in the last 3 years), crowded towns and an overrun frontier push pioneers out first (`push` in `claims`).
- `openRoom(sim, realm)` counts open habitable ground on a fixed grid within pioneer reach of the capital (no random numbers,
  cached 3 years); `settleDamp` multiplies the wish in `declarations` (`war.js`) for conquest motives that are not lawful, free or
  hunger. Settler peoples fight fewer wars of plain conquest while there is land to take.
- Test: `node test/settlers.mjs [seeds] [years]`: claims by people and reason, unclaimed habitable ground within reach of that
  people's towns, wars, and same-seed determinism (about 4.5 minutes for three worlds, 500 years).

Measured over 5 worlds of 500 years (seeds 1, 2, 7, 42, 99), 1.14 in brackets:
| People | Claims | Unclaimed within reach at the end |
|---|---|---|
| Human | 333 (307) | 3.3% (1.0%) |
| Elf | 81 (70) | 11.6% (9.3%) of a small area |
| Dwarf | 47 (31) | 0.8% (0%) |
| Fae | 34 (11) | 2.8% (0%) |
| Lizardfolk | 89 (59) | 3.5% (7.3%) |
| Gnome | 53 (46) | 0% (1.5%) |
| Merfolk | 310 (202) | 10.6% (12.7%) |
| Birdman | 77 (75) | 3.2% (13.9%) |
| Orc | 154 (238) | 15.8% (12.0%) |
| Beastman | 173 (147) | 12.9% (13.3%) |
Wars 381 a world (369). Events 67,271 (64,656), settlements 2,299 (2,270), population 19.1M (20.6M).
`test/frontiers.mjs`, `test/reach.mjs`, `test/guide.mjs` (450 entries) pass.

Open points:
- The unclaimed share at year 500 is a coarse snapshot: three worlds gave different answers from five, since histories diverge.
  Settler peoples claim more in every case, but the share left in reach did not fall for humans, elves, dwarves and fae (small
  areas, a few dozen cells). It did fall for lizardfolk, birdmen, merfolk and gnomes.
- Orcs claim about a third less than in 1.14 (0.7 of the base chance unless driven). Decided 2 Dec: orcs prefer to conquer than to
  claim, so this stays; their unclaimed share is not a goal. Beastmen are unchanged.
- Humans and gnomes are less held back when over-stretched, which may raise raids on their frontier posts a little; not measured separately.
- Browser checks (Playwright) were not run.

## State after stage 14
Built in v1.14 (`src/sim/notable.js`, `src/ui/legends.js`, `src/ui/people.js`). Details in `docs/design-notes.md`. Nothing here
draws random numbers or changes the world, so the same seed gives the same history as 1.13.5.
- `notable(sim)` maps a character id to `{ roles, rank }`. Add a source of notable people there; the index, links, tooltips
  and cards follow. `sovereigns(sim)` lists the demon sovereigns, who are not characters and link to their own card.
- `withRulers(text, { year, realms })` (`src/ui/people.js`) turns names into `<span class="who" data-go="person:ID">` links.
  Pass the record's year and realms when you have them, so a shared name finds the right person. `whoIs` does the same for one name.
- New item kind `person`: card (`personCard`), records (`timelineOf`, also the scope `person:ID`), tooltip, map focus on the
  realm's capital. New dictionary entry `person`.
- Tests: `node test/legends.mjs [seeds] [years]` (cards draw, links resolve, records stay inside a lifetime, reading changes nothing).

## State after stage 13
Measured over 5 worlds of 500 years (1.12 baseline in brackets): wars 368 (375), events 12,945 (12,516), settlements 453
(449), stability 51.4 (51.9). `test/demon.mjs` over seeds 42, 99, 5: all nine sovereigns slain by heroes.
Open tuning: about 17 outlaw generals per world, and the deep aftermath is rare (2 in 3 worlds).

## State after stage 12
Built in v1.12 (`src/sim/apex.js`, `src/ui/apex.js`). Details in `docs/design-notes.md`.

Measured with `node test/apex.mjs 42,99,5 500` (all checks pass) and 5 worlds of 500 years against 1.11:
- Wars 375 against 371; events 12,516 against 12,632; settlements 449 against 474; population 4.09M against 4.23M;
  stability 51.9 against 52.5; living realms 28 against 31. Speed unchanged (about 20 s for 300 years, seed 42).
- About 1.3 realms destroyed per world per 500 years. Hunts made on a report alone: 31 of 148. No blind hunts.
- The `wrath` cause of war is very rare (1 of 1,183 wars); most revenge ends in grievances and reparations.
- `test/guide.mjs` 429 entries, 0 failures; `test/reach.mjs`, `test/frontiers.mjs`, `test/lawless.mjs`, `test/names.mjs` pass.

Open points:
- Strong realms still win hunts fairly often (20,000+ soldiers: about 55% against legendary-state beasts; 10-20k: 19%).
- Living beasts hover around 5 to 8, a little under the intended 7 to 10. The refill chance is in `balance`.
- Browser checks (Playwright) were not run this stage.
- Skipped: hired companies targeting beasts, "joint hunt" and "abandon borderland" choices, a historical reading.
- Late-war balance still reports FAIL in `test/audit.mjs`, as before. Not re-run.

For stage 13: `sim.apexTally`, `sim.pacts`, `sim.plots`, `b.rampage` and `realm.knows` are the new state. A demon king can
reuse `startRampage` for its strikes and `knowsOf` for how word of it spreads.

## Sources for the stage 10 design
Read as search excerpts and one online book review; the books named were not read.
- Genovese's conditions for slave revolt (review): https://www.nybooks.com/articles/1980/04/17/why-didnt-slaves-rebel/
- Zanj rebellion: https://www.britannica.com/event/Zanj-rebellion and https://www.nmc.utoronto.ca/node/872
- Spartacus: https://www.britannica.com/print/article/234712 and https://historycollection.com/spartacus-slave-terrorized-rome/
- Palmares: https://EN.wikipedia.com/wiki/Palmares_(quilombo) and https://kentakepage.com/ngola-janga-or-palmares-of-brazil/
- Mamluks: https://en.wikipedia.org/wiki/Mamluk_Sultanate
- Black Sea and wider slave trades: https://en.wikipedia.com/wiki/Crimean_slave_trade and https://www.britannica.com/topic/slavery-sociology/The-international-slave-trade
- Sources of captives: https://www.cambridge.org/core/books/abs/cambridge-world-history-of-slavery/trade-in-slaves-in-the-black-sea-russia-and-eastern-europe/3864C15075B035E3EC090A1D4D357BF2
- Traffickers and trade routes: https://brewminate.com/medieval-slave-trade-trafficking-networks/
- Religion and who was sold where: https://www.wikipedia.com/wiki/Slavery_in_medieval_Europe
- Debt bondage in Southeast Asia: https://rd.springer.com/chapter/10.1057/978-1-349-95957-0_6

## Sources for the stage 12 design
New beast kinds, read as search excerpts. The other kinds come from general knowledge, not checked.
- Humbaba: https://en.wikipedia.org/wiki/Humbaba
- Anzu: https://oracc.museum.upenn.edu/cams/gkab/scribalapprenticeship/literaryworks/anzu/
- Nine-tailed fox: https://www.nippon.com/en/articles/-/12507
- Nian: https://www.britannica.com/topic/Nian-legendary-beast

## Sources used for stage 6
- Medieval just-war thinking (lawful authority, just cause, right intent):
  https://www.medievalists.net/2025/06/how-medieval-thinkers-justified-war/
- Why medieval wars were fought: https://www.medievalists.net/2025/04/why-medieval-wars-were-fought/
- Dynastic claims as the usual pretext: https://en.wikipedia.org/wiki/List_of_feudal_wars_12th%E2%80%9314th_century
- Tanistry (succession by election among kin, often settled by combat): https://en.wikipedia.org/wiki/Tanistry
  and https://www.britannica.com/EBchecked/topic/582575/tanistry

## Sources used for stage 4
- Stress and traits in Crusader Kings III: https://www.pcgamer.com/crusader-kings-3s-best-feature-is-that-you-can-get-so-stressed-out-you-die
- The "useless king" (rex inutilis) and rule by others: https://blog.oup.com/2017/05/simple-minded-ruler-medieval-solution/
- Deposition of Edward II (only the first part was read): https://en.wikipedia.org/wiki/Parliament_of_1327
- How much rulers' ability matters: https://www.nber.org/digest/202102/do-leaders-matter-historical-impact-european-monarchs

## Sources used for stage 1
- Marching and supply: https://acoup.blog/2022/08/12/collections-logistics-how-did-they-do-it-part-iii-on-the-move/
- Hundred Years War logistics: https://www.macs.hw.ac.uk/~hwloidl/hundredyearswar.com/Books/History/Logistic.htm
- 1066 invasion fleet: https://www.english-heritage.org.uk/learn/histories/1066-and-the-norman-conquest/how-to-organise-a-norman-invasion-fleet/
- Feudal service: https://warhistory.org/de/article/feudalism-and-military-history

## Stages 18 to 22 - Heroes and sovereigns (requested 4 Dec 2026)
- Requested: personality and beliefs steer each hero; the road and feats shown on the map; might and fame; allies from people
  saved or met; 1 to 5 heroes as rivals, friends, enemies or party members; retreat from the sovereign; romance that grows by
  courtship and shared dangers (adults only, told at chronicle level); tragedy cards that give growth or traits; many endings
  (bad, normal, good); a victor who is corrupted takes the sovereign's might and authority at once and loses the blessing;
  sovereigns that move and follow the seven deadly sins.
- Proposed (stage 21): after such a succession generals stay, challenge, rebel, wake or flee by depth and history; dominions
  stay, revolt, splinter or appeal to the former hero; the world reacts unevenly as news travels.
- Done in stage 18: several heroes, natures, beliefs, errands, fame helping to gain backing, roads. Backing is still by realms,
  not by people.
- Open: no hero card choice by the viewer is decided yet for tragedy cards (proposal: automatic, so a seed keeps one history).

## State after stage 20 (v1.20): tragedy cards and hero traits
- `src/sim/herotraits.js` (traits as data), `src/sim/trials.js` (`CARDS`, `omen`, `play`, yearly `year`).
  Hero fields: `traits`, `trials`, `omens`, `strain`, `healed`. Cards resolve by themselves.
- Checked by `test/demon.mjs` (default seeds pass). On seeds 7,1,2 no scar was healed: healing is uncommon.
- Stage 21 (endings, succession by corruption) can read `h.traits`, `h.trials`, `h.harem`, and `c.demon` of spared generals
  (cleared on liberation; the `trial` record with card `face` names them).

## State after stage 21 (v1.21): endings and succession
- `src/sim/endings.js` (`FATES`, `decide`, `capture`, `release`), `src/sim/succession.js` (the handover, `TUNE.lure`),
  `src/sim/reckoning.js` (generals, host, dominions, news, courts, way back; `sim.demon.reckoning`).
- Successions are uncommon: 2 in 12 worlds of 500 years before the aftermath was added, 3 in the 3 default seeds of
  `test/demon.mjs` after it. `test/endings.mjs` raises the pull to test them.
- Simplified: faiths "withdraw" by calling a new hero sooner; rewritten legends are a line added to the epic.
- For stage 22: `S.sin` (`SINS`) is set only on risen sovereigns and does nothing yet; captive fates are not yet tied to sins.

## State after stage 22 (v1.22): sins, servants, castle
- `src/sim/sins.js`: `SIN` data, servants, guards, castle, movement. `S.sin`, `S.guards`, `S.castle`, `S.trail`, `S.known`, `S.wounds`.
- Measured (`test/sins.mjs`, seeds 42, 99, 5, 600 years): 13 wars of 26 to 50 years (mean 36); 3 ended by the last alliance.
- Open: withdrawal after wounds is rare (1); openings are a duel bonus only (no bribing or baiting actions); the final duel is
  fought where the sovereign stands, not always at the castle; the castle is a map marker, not a 3D model.
- Next: stage 23 assassins and redemption; stage 24 demon dynasty (children 10-20, Lust 100-200, Sloth 1-2; Lust mature at 10,
  romance and marriage only from 18).

## State after 1.22.1: pacing and the dark's growth
- `test/sins.mjs` (seeds 42, 99, 5, 600 years): 13 wars of 20 to 40 years (mean 26), longest quiet between attacks 8 years,
  peak share of settled places per sovereign 0 to 58% (4 of 13 at 47% or more). `HALF` = 0.44 stops new wars.

## State after stage 23 (v1.23): assassins and redemption
- `src/sim/assassins.js` (`METHODS`, `OUTCOMES`, `PATHS`, `attempt`, yearly `year`). Hero `knives`, `S.knives`, character `c.assassin`.
- `test/assassins.mjs` (seeds 42, 99, 5, 600 years): 58 attempts in 21 wars, 1 hero killed, 4 of 34 corrupted assassins saved.
- `test/sins.mjs` now leaves redeemed heirs out of the war-length check; `test/demon.mjs` does not count joined assassins as road companions.
- Open: murders are very rare; escaped assassins do not try again; no map marker for attempts (the record has a place).
- Next: stage 24 demon dynasty (children 10-20, Lust 100-200, Sloth 1-2; Lust mature at 10, romance and marriage only from 18).
- 1.23.1: odds raised; 8 worlds of 600 years: 12 heroes killed in 114 attempts (10.5%), 39 wars of 20 to 50 years (mean 26).

## State after stage 24
Built in v1.24 (`src/sim/dynasty.js`). Design notes in `docs/design-notes.md`.
- Measured (`test/dynasty.mjs`, 6 worlds of 600 years): 26 wars, mean 27 years, all with children; 33 named princes and
  princesses; 9 children in disguise (1 murder, 2 turned, 1 unmasked); 11 realms founded by the children; no death from guilt in that run.
- Balance, 5 worlds of 500 years: wars 399, living realms 26, settlements 416, population 3.84M.
- `test/assassins.mjs` on its default 3 seeds fails "rarely saved" (0 of 27 saved); on seeds 3,4,8,9,10,12 all pass (6 of 46).
- Open: realms founded by the children may be too common (about 4 wars in 10); their lasting was not measured.

## State after stage 25
Built in v1.25 (`src/sim/myth.js`, `src/ui/panels.js`, `src/render/overlay.js`). Design: `claude/chronicle-atlas-gods-and-myth.md` and `claude/chronicle-atlas-plan-gods-and-depth.md` (project docs). Notes in `docs/design-notes.md`.
- `sim.cosmos` = `{ frame, label, motifs, sleeper, cast, chapters, marks, lines, views, falseGods }`. `g.real` (false only when `=== false`), `g.truth`, `g.born`, `g.ascended`. Frame effects on the rules (cycle, duel, succession) are NOT built; the frame is lore and marks so far.
- Marks are data for later stages: `line` (named ley lines, used on the map), `site`, `holyday`, `taboo`, `grudge`, `prophecy`, and `sleeper` (a rift or nexus for the outer gods of 1.32).
- Measured (`test/myth.mjs`, 12 worlds for the myth, 4 worlds of 250 years for the runs; all pass): 5 frames seen; false gods per world 0/1/2 = 3/6/3; 130 of 132 versions differ from the true myth; 48 named ley lines; 29 true miracles, no false-god miracle in the runs; 1 false god made true.
- Balance (5 worlds, 500 years, seeds 1, 2, 7, 42, 99; 1.24.8 in brackets): wars 390 (399), living realms 29 (26), settlements 432 (416), population 4.08M (3.84M). Speed baseline: 191 s for 5 worlds of 500 years in the cloud container, about 76 ms a year headless (browser baseline of about 45 ms a year from 1.24.8 was not re-measured).
- Checks that pass: `guide` (498 entries), `voice`, `names`, `myth`. Browser: Gods tab toggle works on desktop (no errors but one blocked font request). Not run: reach, frontiers, economy, rulers, probe3, phone layout, the map labels of named ley lines at close zoom.
- Fixed on the way: `rng.shuffle` shuffles in place, so never shuffle a module-level list; copy it first.
- Open: frames and the marks have no effect on the rules yet (planned for 1.26 holy sites and 1.27 events); the 1.25 change in miracle and hero-blessing rules shifts histories only where a false god exists.
- Next: 1.26 holy sites (including nexuses), pilgrimage, divine relics, with "things with histories" (see the plan doc).

## Voice (v1.24.3): story lines for the chronicle
Built in `src/sim/voice.js` (engine) and `src/sim/voice-lines.js` (words). Hook: `Sim.log()` calls `voice(sim, e)`, which
returns `{ lead, tail }` placed around the dry text.
- Add words: add a line to a family in `FAMILIES` (`'role/tone|text'`, `ruler.fury|` for a temper), by pov (`actor`,
  `victim`, `witness`) and size (`lo` for sizes 0-1, `hi` for 2-3). A sub-family such as `'disaster:flood'` adds to its
  family; `exclusive: true` makes it speak only in its own words. New feelings go in `TONES`, new speakers in `ROLES`.
- Add a kind of record: map it in `classify` (`cat:sub` to a family) and `WHAT_SUB` (what to call it, "the flood").
- A record can pass `voice: { actor, foe, winner, loser, cause }` to `sim.log()` to say who is who; war declarations,
  battles and peaces already do. Tokens in lines: `{what} {What} {actor} {victim} {place} {toll}`.
- Rules: words only, no `sim.rng`, no change to the simulation; `node test/voice.mjs [seeds] [years]` must pass.
- Next steps (each its own small stage): heroes and their deeds (lines by hero traits and by the hero's own voice);
  court traits and decisions with the ruler's own words; the demon sovereign's servants; gods, miracles and rites (with
  the religion stages); a "plain records" switch in the chronicle view that shows `event.plain`; lines that look at a
  realm's past (a second raid, a third war, an old enemy); more own words for the busiest kinds (battles, raids, tax).

### Personal voices (v1.24.4)
Tags after the role pick who may speak: `ruler.<temper|trait|mood|creed|strained|old|young>`, `hero.<nature|belief|trait|situation|renowned|novice|alone|allied>`, `sovereign.<sin>`. All tags must match; more tags = more weight. Add lines to `src/sim/voice-lines.js` (bottom section). Hero records find their hero by name in the title; sovereign lines use `sim.demon.sovereign`. Next: servants/children by name, god and faith voices, lines that remember a realm's past.

## State after stage 26
Built in v1.26 (`src/sim/holy.js`, `src/ui/holy.js`; wired in `engine.js`, `causes.js`). Design: the gods and myth plan docs (project). Notes in `docs/design-notes.md`.
- `sim.holy = { sites, relics, tally }`, drawn from its own stream (`holy:<seed>`). 6-12 holy places per world (ley nexuses, peaks, volcanoes, ancient trees, caves and so on), each with a god, a keeping realm, a history of events and notes. A place is claimed by the god's faiths and by faiths with 40% of the people in nearby towns.
- Pilgrimage: the faithful of a realm walk to claimed places by the travel network; some die, the home realm gains a little legitimacy, the keeper earns offerings (ledger "Pilgrims' offerings"). No journey while at war with the keeper. A great pilgrimage is recorded every 8-20 years per place.
- Shrines change hands with the realm that holds the town; the faithful gain a grievance (cause "Holy place") and may go to war for it. Relics (3-4 per world): kept at a site or by a realm, stolen by bands, carried off, destroyed, sold and bought back, lost and found, or shown to be forgeries (every relic of a false god is fake). A true keeper gains legitimacy from a relic of its own faith.
- UI: holy place and relic cards (Gods tab lists both; fakes show only in the "true" view), tooltips, locate, history by scope, icons. Voices: pilgrim role, six new faith families, recall kinds `shrine-again` and `relic-again`. Dictionary: holy place, pilgrimage, relic.
- Measured (`test/holy.mjs`, 4 worlds of 300 years, passes): 32 places, 20 relics (4 fake), 550 pilgrimage records, 22 shrine and 22 relic records, shrine wars 8 of 1015. Balance (5 worlds, 500 years; 1.25 in brackets): wars 355 (390), living realms 26 (29), settlements 424 (432), population 3.85M (4.08M). Speed about 70 ms per year headless, inside the 15% allowance.
- Checks that pass: `guide` (502 entries), `voice`, `names`, `holy`. Not run: reach, frontiers, rulers, probe3, phone layout.
- Partly done: "things with histories". Relics have makers, owners, losses, thefts and a card; wonders and hero arms keep their existing records and gain no new card yet.
- Next: 1.27 priesthood and orders, the notable tier (see the revised plan doc; the "events and omens" stage moved to 1.28).

## State after stage 27
Built in v1.27 (`src/sim/folk.js`, `src/ui/folk.js`; hooks in `holy.js`, `engine.js`). Plan: `claude/chronicle-atlas-plan-gods-and-depth.md` (revised; the omens stage is now 1.28).
- The notable tier: `sim.folk = { people, heads, orders, tally }`, own stream `folk:<seed>`, own list (not `sim.chars`). People are made only when something needs them (high priest, keeper of a holy place, master of an order, captain of the watch, forger smith, elder), kept once made, and not updated unless they hold a post: age and death are worked out by `stateOf` when read. Cap 2,000 per world. Each has 2-3 traits from `TRAITS`, a home town, deeds with chronicle links.
- High priests: one per faith over 2,000 followers; succession recorded (importance 1 under 40,000 followers, else 2). A zealous head lifts his pilgrimages (factor 0.88-1.2).
- Keepers: an oracle, warden or abbot per holy place held by a faithful realm. When the place falls the keeper is killed, flees, serves the new rulers or is taken in chains; a keeper who fled may come home when it is restored.
- Holy orders: founded by zealous, large faiths at their busiest held holy place, with a master; they make relic theft about three times rarer there; scattered after 25 years without the seat.
- Stage 26 records now name people: the captain who answers for a theft, the smith who forged an exposed relic, the elder who knew a found relic, the priest who led a great pilgrimage.
- UI: person and order cards (kinds `folk` and `order`), Priesthood and Holy orders lists in the Gods tab, keeper and maker rows on holy place and relic cards. Voices: three faith families (new head, order sworn, order scattered) and a recall kind `clergy-again`. Dictionary: high priest, holy order, keeper, named people.
- Measured (`test/folk.mjs`, 4 worlds of 300 years, passes): 515 people, 324 successions, 8 orders (5 still sworn), 3 forgers, 335 clergy records. Balance (5 worlds, 500 years; 1.26 in brackets): wars 372 (355), living realms 24 (26), settlements 429 (424), population 3.98M (3.85M). Speed 74 ms per year headless against 72-75 for 1.26.
- Checks that pass: `guide` (506 entries), `voice`, `names`, `folk`. Two older voice lines that tripped the glad-word check were reworded. Not run: reach, frontiers, rulers, probe3, phone layout.
- Open: wonders and hero arms still have no maker or card; clergy are not yet in the chronicle's name links (only on cards and Gods tab); secular roles appear only inside holy events.
- Next: 1.28 sacred events, divine power, omens, taboos, with named officiants.

## State after stage 28
Built in v1.28 (`src/sim/rites.js`, `src/ui/rites.js`; `folk.js` gained `officiantOf`). Plan: the revised plan doc.
- `sim.rites = { gods, faith, omens, tally }`, own stream `rites:<seed>`. Every god has one signature rite by domain (15 in `RITES`: name, act, good and ill outcomes, taboo, gains) and a season. Each faith over 2,000 followers holds its great rite every 10-30 years at the realm of its high priest (postponed during a war, except for war gods).
- Every rite is led by a named priest (`folk.officiantOf`, role `priest`). The cost comes from the treasury; greedy or thrifty rulers skimp half the time, which weakens the rite and raises the chance of an ill outcome. Divine power: a true god answers fully, a false one at half strength; a holy place of the god within 250 km of the capital adds 40%; pious priests add 10% each.
- Outcomes: blessed (record, gains by domain: legitimacy, stability, calm, stores, gold), ordinary (small gains, no record), ill (legitimacy -2, stability -3, an omen, and the priest may be driven out or stoned).
- Omens foretell a war, a change of crown, a lean year or a sickness within 15 years; they are judged against what really happened (not causes). Settled as true or false with a record each.
- Taboos: each god's rite has one; a greedy, proud or ambitious ruler sometimes breaks it (legitimacy -5, stability -3) and the priest speaks against it.
- UI: rite and omen cards (kinds `rite`, `omen`), Great rites and Omens lists in the Gods tab. Voices: five faith families (rite, omen, omen true, omen false, taboo), recall kinds `omen-proved` and `omen-empty`. Dictionary: great rite, omen, taboo.
- Measured (`test/rites.mjs`, 4 worlds of 300 years, passes): 475 rites held (239 blessed, 93 ill, 114 skimped), 24 omens true and 67 false (26% hit), 49 taboos broken. Balance (5 worlds, 500 years; 1.27 in brackets): wars 342 (372), living realms 28 (24), settlements 422 (429), population 3.91M (3.98M). Speed unchanged within noise (68-76 ms per year headless).
- Checks that pass: `guide` (509 entries), `voice`, `names`, `rites`. Not run: reach, frontiers, rulers, probe3, phone layout.
- Open: ley effects on mages and battle are not built (planned here, moved to a later stage); the world's holy day and taboo marks from 1.25 are not used by the rites; rites bless only the realm of the high priest, not other faithful realms.
- Next: 1.29 heretics, prophets, faith change (a notable's creed can differ from the realm's).

## State after stage 29
Built in v1.29 (`src/sim/creed.js`, `src/ui/creed.js`; hooks in `religion.js`; `folk.js` gained `preacherAt`, `isAlive`, a trait `bias`).
- `sim.creed = { list, tally }`, own stream `creed:<seed>`. A heresy is a record with a named preacher (a person from `folk.js`), a teaching (purity, mercy, authority or vision, from the preacher's traits), a reason (court corruption, famine, sickness, unrest, lax temples, or a personal grievance), followers and towns. Preachers are made from trouble in a realm, or an embittered priest driven from the altar or a keeper who fled (so personal history leads to heresy). At most 8 active at once.
- The realm tries the preacher after 3-9 years: tolerated, recants, exiled or burned (more likely under a zealous, intolerant faith). A burned preacher draws more followers. With enough followers in 3 or more towns, the heretic founds a new faith (made with the creed stream; zeal and tolerance follow the teaching) and takes nearby towns. The founder is stored on the faith (`founder`, `heretic`).
- A vision preacher declares a vision: a true god answers (zeal, legitimacy, calm), a false one gives only hope (stability falls).
- Older paths now name people: every old-style schism names its founding preacher (`founderOf`), and a ruler's change of faith names the missionary (`missionary`). The old die-roll schism chance fell from 6% to 4% because heretics now found faiths too.
- UI: heresy card (kind `creed`), Heretics and prophets list in the Gods tab, a Creed row on person cards. Voices: five faith families (heresy, trial, burning, prophet, false prophet) and recall kind `schism-again`. Dictionary: heretic, prophet, missionary.
- Measured (`test/creed.mjs`, 4 worlds of 300 years, passes): 162 heretics; trials 54 recanted, 25 exiled, 17 burned, 44 tolerated; 16 heretic schisms and 20 older schisms given founders (36 of 36 schism records name one); 8 visions; 6 named missionaries. Balance (5 worlds, 500 years; 1.28 in brackets): wars 380 (342), living realms 25 (28), settlements 429 (422), population 3.83M (3.91M). Speed about 9% slower headless across four paired runs (78 against 71 ms per year, with 10% noise).
- Checks that pass: `guide` (512 entries), `voice`, `names`, `creed`. Not run: reach, frontiers, rulers, probe3, phone layout.
- Open: a heretic's creed is a record, not a belief held by many named people; converts of a heresy are a count, not persons. Prophets are only vision preachers (the dedicated prophecy stage is 1.33). Heresies do not yet start wars (no cause link).
- Next: 1.30 kin, rivalry, debt, vendetta, marriage and friendship between notables.

## State after stage 30
Built in v1.30 (`src/sim/ties.js`, `src/ui/ties.js`; hooks in `engine.js`, `folk.js` (`person` takes `house`; a new high priest may gain a rival) and `causes.js`).
- `sim.ties = { rng, list, seen, tally }`, own stream `ties:<seed>`. A tie is a record `{kind: marriage|rivalry|vendetta|friend|debt, a, b, since, state, history}` between two notables. People gain `kin` (parent, child, sibling, cousin, spouse; links are mutual) and `ties`.
- Kin: about a third of new notables get a named relative of the same house. Marriages join unrelated adults of different houses; across a border they warm the two realms (+6 opinion each way).
- Rivalries start between same-faith notables (often across realms) or when a priest is passed over for the high priest's staff. Each year one may fade, end in a brawl, a duel, a denunciation (`disgraced`, which `creed.embitter` reads), an honour killing that opens a blood feud, or a reconciliation (a friendship).
- Blood feuds (cap 6 active): killings of the rival's kin, unrest +4 in both towns, +0.4 a year while it burns, passed on to kin or a house-mate when a principal dies, ended by peace. A killing across realms gives the dead man's realm a grievance of 24 (`insult`) against the killers' realm, and a feud is a war motive (cause `feud`, "Blood feud").
- Shelter and debt: an exiled notable may be sheltered across the border; after 5-20 years the debt is repaid (friendship, +4 opinion) or broken (rivalry).
- UI: Kin and Ties rows on person cards (kind `folk`), Blood feuds and Recent marriages in the Gods tab. Voices: six faith families (wedding, duel, killing, peace, shelter, broken faith). Dictionary: kin and house, wedding, rivalry, blood feud, shelter and debt, friendship, cause Blood feud.
- Measured (`test/ties.mjs`, 5 worlds of 500 years, passes): 878 relatives, 161 marriages, 246 rivalries (19 duels, 31 denounced, 40 peaces), 148 feud killings (39 across realms, 9 inherited), 52 shelters (21 repaid, 11 broken), 2 wars traced to a tie. Balance (5 worlds, 500 years): wars 388, realms 28, settlements 446, pop 3.97M. Speed about 7% slower than 1.29 (66.5 to 71.0 ms/yr, noisy).
- Checks that pass: `guide` (519 entries), `voice`, `names`, `ties`, `balance`. Not run: reach, frontiers, rulers, probe3, phone layout, browser check.
- Open: only 2 wars across 5 worlds trace to a feud (the 1.35 target of 5 includes revolts and schisms, not yet counted); feuds seldom cross realms (39 of 148 killings); a feud does not yet raise a revolt directly beyond town unrest.
- Next: 1.31 per the revised plan.

## State after stage 31
Built in v1.31 (`src/sim/cults.js`, `src/ui/cults.js`; hooks in `engine.js`, `causes.js`, `folk.js` titles `cultleader` and `cultist`).
- `sim.cults = { rng, list, tally, why }`, own stream `cults:<seed>`. A cult has a sin (the face it shows: noble order, counting-house circle, blood brotherhood, whisper society, masked salon, hunger feast, dream sleepers), a named leader, a seat, a reason it grew, followers, up to 8 named members, a state (hidden, exposed, tolerated, ruling, ended) and a record. At most 5 active.
- Founding needs a land with reasons (famine, a crushed uprising, plague, taxes over 1.3, corruption over 50, a restless town) and picks the sin from the reason; half the time a living sovereign's sin (`herald`).
- Recruits are existing notables with a reason in their own life (a kinsman killed in a feud, a disgrace, exile, a broken debt) or new initiates with a reason read from the land. Exposure grows with size; the court shelters the cult (weak or lenient ruler) or sends inquisitors (members and often the leader die).
- Takeover: size 150 or more, 3 or more named members, 15 or more years old, a realm with stability or legitimacy under 45; 2% a year. It rules in secret 5-15 years (corruption +0.8 a year, wrath tires the realm, sloth lowers stability), then is laid bare (neighbours within 600 km lose 10 opinion) and a neighbour may declare war (cause `cultwar`, "Cult-ridden realm"). It ends by overthrow; the realm keeps `realm.stigma`.
- UI: cult card (kind `cult`), Demon cults list in the Gods tab, a Cult row on person cards. Voices: six faith families. Dictionary: cult, why people join, cult rule, cause.
- Measured (`test/cults.mjs`, 5 worlds of 500 years, passes): 26 cults (2 calling a sovereign master), 143 named recruits, 15 exposed (10 tolerated, 3 crushed, 17 scattered), 3 takeovers (all overthrown), 1 war against a ruling cult, at most 3 active. Balance (5 worlds, 500 years): wars 400, realms 30, settlements 446, pop 4.16M. Speed unchanged within noise (87.6 to 84.2 ms/yr).
- Checks that pass: `guide` (523 entries), `voice`, `names`, `cults`, `ties`, `creed`, `folk`, `holy`. Fixed on the way: relatives and forgers could be older than their people live (a latent forger bug exposed by new draws on the folk stream). Not run: reach, frontiers, rulers, probe3, phone layout, browser check.
- Open: only 2 of 143 recruits join for a reason in their own life (feud deaths are few); a ruling cult does not replace the ruler or change laws beyond corruption and stability; heroes and inquisitors do not hunt a leader on their own; outer-god cults are stage 1.34.
- Next: 1.32 afterlife, saints and ascension.

## State after stage 32
Built in v1.32 (`src/sim/saints.js`, `src/ui/saints.js`; hooks in `engine.js`, `causes.js`, `voice.js`).
- `sim.saints = { rng, list, tally, kinds }`, own stream `saints:<seed>`; `sim.cosmos.afterlife` says what the faiths hold becomes of the dead, by the stage 25 frame (rebirth, judgement, halls of the elders, covenant, no one's keeping). It changes only the words.
- Every 3 years the dead named people are weighed once, 3 to 60 years after death: a burned heretic (folk saint, never named by the faith that burned them unless it later founded one), a founder, a high priest of long service, a keeper or knight killed at a holy place, a blameless feud victim, a good servant of the temple. At most 14 remembered at once.
- A venerated saint gathers fame, miracles (real only where the faith's god is real; false-god tales are marked "viewer only") and may be named by the faith's living high priest (fame 55, 8 years on, 8% a year). A canonized saint's shrine sends pilgrim offerings to the realm that holds the town and the faith keeps a feast every 25-40 years, counted in years since the death. A rare saint of a true god with 3 miracles and long fame ascends as a patron.
- If the shrine town passes to a realm of another faith, the bones are carried to a faith town within 400 km or the shrine is desecrated. A held or lost shrine is a just war cause `saint`, "Saint's shrine".
- UI: saint card (kind `saint`), The dead and the saints list with the afterlife line in the Gods tab, a Saint row on person cards. Voices: six faith families and recall kind `saint-years` (years since a death). Dictionary: saint, shrine and feast, afterlife, ascension, cause.
- Measured (`test/saints.mjs`, 5 worlds of 500 years, passes): 70 venerated (17 martyrs, 30 high priests, 11 founders, 10 servants, 2 victims), 40 named by their faith, 150 real miracles, 269 feasts, 8 shrines moved and 30 desecrated, 5 ascensions, 0 wars over a shrine. Balance (5 worlds, 500 years): wars 380, realms 30, settlements 436, pop 4.06M. Speed 94.4 to 89.4 ms/yr (noise).
- Checks that pass: `guide` (528 entries), `voice`, `names`, `saints`, `folk`, `holy`. Not run: reach, frontiers, rulers, probe3, phone layout, browser check.
- Open: no war has yet been fought over a shrine (30 desecrations); high priests are the commonest saints; forgotten saints are rare; a saint's bones are not a relic in `sim.holy.relics` and cannot be stolen.
- Next: 1.33 prophecies and sacred beasts.

## State after stage 33
Built in v1.33 (`src/sim/prophecy.js`, `src/ui/prophecy.js`; hooks in `engine.js`, `apex.js` (hunters), `saints.js`, `voice.js`).
- `sim.prophecy = { rng, list, sacred, tally }`, own stream `prophecy:<seed>`. A prophecy is spoken by a named notable (an oracle, preacher, priest or abbot of a pious or wise character; one is made if none), 4.5% a year, at most 8 pending. Kinds: a ruler's fall (names the ruler, 8-25 years), a realm's ruin (capital lost or towns halved, 25-60), a long peace (15-30), the fate of a sacred beast. Each has a named doubter (a rival from stage 30 if there is one).
- Judged at its date (a fall or ruin is judged as soon as it holds): came true or came to nothing. A true god leans on the world once, in the last 30% of the window (stability and legitimacy of the realm); a false god never does. A true one raises the faith's zeal (+0.03) and may leave the prophet a saint candidate; a failed one lowers zeal, may disgrace the prophet (feeds `creed.embitter`) and vindicates the doubter. A cruel or paranoid ruler named in a fall prophecy may put the prophet to death (a martyr for saints).
- Sacred beasts: a faith with over 3,000 followers may hold a living beast within 800 km of its seat sacred (2% a year, 6 at a time, one per faith). A named warden keeps the rite; `apex.hunters` skips it for realms of that faith. If it is slain by a realm of another faith, the faith's three nearest realms gain a grievance (`faith`, 14) against the killer.
- UI: prophecy card (kind `prophecy`), Prophecies and Sacred beasts lists in the Gods tab, Prophecy, Doubts rows on person cards, a Sacred row on beast cards. Voices: six families and recall kinds `prophecy-true` and `prophecy-false`. Dictionary: prophecy, sacred beast.
- Measured (`test/prophecy.mjs`, 5 worlds of 500 years, passes): 92 spoken (40 fall, 17 doom, 28 peace, 7 beast), 36 true and 54 false, 56 pushed by a true god, 1 prophet put to death, 27 sacred beasts of which 14 were slain, at most 4 pending. Balance (5 worlds, 500 years): wars 348, realms 26, settlements 420, pop 3.96M. Speed unchanged (94.5 to 95.5 ms/yr).
- Checks that pass: `guide` (530 entries), `voice`, `names`, `prophecy`, `saints`, `folk`, `creed`. Not run: reach, frontiers, rulers, probe3, phone layout, browser check.
- Open: wars fell from 380 to 348 (within the usual band, not explained); sacred beasts are mostly slain (hunters of other faiths and heroes); beast prophecies are rare (7); a prophecy cannot yet name a child or hero; prophets do not yet found a cult or heresy on their own.
- Next: 1.34 outer gods and world ages.

## State after stage 34
- `src/sim/outer.js` (streams `outer:<seed>`, `ages:<seed>`): 0-2 outer gods per world (none in 2 of 5 test worlds), signs, named seers, whisperer cults (madness, blight, new krakens), sealing or delaying, and the rare stars-align calamity (0 in 5 worlds of 500 years; seen in 300-year runs of seeds 2 and 42 before tuning).
- World ages in `sim.ages`: a turn on a sovereign's rise or fall, a calamity, or a long span; each turn event recalls the length and wars of the age before.
- Balance 5x500: wars 378, realms 23, settlements 419, pop 3.93M. Speed 73.1 to 80.7 ms/yr (+10%).
- Open: the calamity path is rarely reached at default odds; feud-led wars and saint wars still few; stage 35 is the final balance review.

## State after stage 35 (depth review, no sim change)
Measured with `test/depth.mjs` (5 worlds, 500 years, seeds 1,2,7,42,99). Balance and speed are as 1.34 (wars 378, realms 23, pop 3.93M, 73 to 81 ms/yr, +10% over 1.33; the 40% total budget is not at risk).
| Target | Result | Met |
|---|---|---|
| Events with a named actor who is not a ruler, hero or mage: 50% | 6.3% of all events, 6.0% of importance 3+ (folk notables only; battles, famine and trade name realms) | No |
| Named people with 3+ deeds per world: 300 | 147 | No |
| Relics with 3+ owners per world: 20 | 1.6 of about 7 relics (wonders and arms not counted) | No |
| Feuds leading to a war, revolt or schism per world: 5 | 1.2 (5 wars, 1 revolt, 0 schisms in 5 worlds; 2 wars carry a feud cause) | No |
| Schisms, cults and prophecies begun by a named person: most | 100% (32 cults, 90 prophecies, 18 schisms) | Yes |
| Speed and war frequency within budget | Yes | Yes |
Proposed next batch (for the user to accept or change):
- 36 Named hands in the common events: a captain, reeve or chronicler named in battles, famines, raids and trade so the share of named actors can reach 50%.
- 37 Things that pass between owners: more relics, gifts, inheritance, spoils and theft, and wonders and arms counted, to reach 20 with 3 or more owners.
- 38 Consequences of a feud: a killing raises a revolt or a schism, and shrine and feud wars become more common, to reach 5 per world.
- 39 More deeds for notables: milestones (marriage, office, journeys, grief) so 300 people have 3 or more deeds.

## Stage 36 - Voices that know the event, named hands, echoes (done, v1.36)

The plan for stages 36 to 44 (agreed 8 Dec 2026) is in the claude.ai project:
`claude/chronicle-atlas-plan-dryness-culture-minds.md`. It replaces the batch proposed after stage 35.

- `src/sim/voice.js`, `voice-facts.js`: a hand-written line or opening is heard once in a world; after that it is
  built from the record's own facts. Rulers, heroes and the sovereign have their own lines.
- `src/sim/hands.js`: captains, reeves, priests, envoys and a chronicler per realm with a leaning.
- `src/sim/echoes.js`: great records are heard again after about 1, 5 and 25 years.
- None of it touches the simulation: `node test/identity.mjs <v1.35 src>` shows the same history, echoes aside.
- `node test/dryness.mjs 7 300` (1.35 in brackets): distinct quotes 100% (45%), quotes used 5+ times 0 (330), records
  opening with the 55 most used lines 0.8% (30%), events naming a non-ruler 50% (6.6%), importance 4+ records echoed
  79% (none). With names and numbers removed, 62% of quotes are distinct sentence shapes.
- Records of importance 2+ rose from 20.6 to 24 a year; the digest of stage 37 is meant to fold them.


## Stage 37 - Stitched stories and pacing (done, v1.37)

- `src/ui/story.js`, `storyview.js`: story cards for a war, a hero's road, a ruling house, a great beast and a realm,
  in chapters joined by the records' cause links. A story can be followed; the journal shows its current chapter.
- Chronicle "Year by year": records of importance 3+ are shown, those of 1-2 fold into one line a year that opens
  into one line for each realm. "All records" is unchanged.
- Records of importance 4+ carry a longer scene: reign, what the place had seen before, causes, consequences, echoes.
- Reads records only; `node test/identity.mjs <v1.36 src> 3,7,11,42` shows the same history.
- `node test/story.mjs` (seeds 7, 4242, 300 years): about 32-37 records a year become 10-11 shown plus one folded line.
- Open: a beast's rampage can be recorded as striking 0 places (sim text, older than this stage);
  `test/journal.cjs` fails "read older entries lists them all" on 1.36 and 1.37 alike (a matter's button counts fewer
  records than the list it opens).

## Stage 38 - Cultures I (done, v1.38)
- `src/sim/culture.js` and `culture-data.js` (own stream `culture:<seed>`): one culture per realm, each town keeping its own;
  ten leanings, 3 to 6 customs, sayings, lineage. Start from people, land and founder noise, or as a copy of the origin.
  Yearly drift by land, life, ruler, faith, contact and chance; a push away after a bitter break; far provinces part.
- UI: culture card, rows on realm and town cards, list on the Realms tab, a Cultures map mode, tooltips, dictionary.
- Culture changes nothing in the history (`node test/identity.mjs <v1.37 src> 3,7,11,42`). Effects are stage 39.
- Choices beyond the plan: a realm later founded in empty country starts fresh, like the first realms; a break counts as
  bitter after a war that year, an uprising, a band's or demon-born seizure; songs are an empty list until stage 43.
- Checks: `test/culture.mjs`, `test/culture.cjs [phone]`.

## Stage 39 - Cultures II (done, v1.39)
- `src/sim/ways.js` (own stream `ways:<seed>`): effects as bounded factors around the world's average culture; a ruler
  against custom; minorities (let be, drawn in, pressed), forbidding, breakaways, a war motive for kin ways; inheritance,
  slave law, witch hunts, mages, refuge, the restless dead.
- `src/sim/coined.js` (words only): sayings, place names, remembrance days and taboos from great records; they are
  inherited and travel; records sometimes quote a people's idiom.
- Choices beyond the plan: a daughter turns away only from ways it actually copied; towns that rise to keep their ways do
  not turn from them. Ways of the body are read from the leanings, not stored. Refuge is only for towns whose unrest is
  high and who find no room at home.
- Left open: remembrance days are described but not celebrated; taboos have no effect.
- Checks: `test/ways.mjs`, `test/culture.mjs`, `test/culture.cjs [phone]`.

Known test faults, older than this stage (1.38 fails them too): `test/legends.mjs` (shared names linked to someone not alive that year) and `test/audit.mjs` (six record kinds with text such as "a idealist" or a double space).

## Stage 40 - Minds I (done, v1.40)
Plan: project doc "plan for dryness, cultures, minds, bodies and songs". Code: `src/sim/mind.js`, `mind-data.js`, `src/ui/mind.js`.

Built as planned: facets, values, needs, a ring of thoughts and stress for every principal; traits stay the effect layer; prose card.

Choices beyond the plan:
- A ruler keeps the old strain meter; the mind adds to or takes from it each year (at most -5 to +2.5). Others have their own strain.
- A ruler's creed, mood and traits still drive war and policy; minds only bend chances by bounded factors.
- A war over an old wrong needs an unforgiving ruler; it is rare (about 1 war in 100).
- The sovereign's mind is shown but has no effects until stage 42.

Left for later stages: goals (42), pain and wounds as thoughts (41), generals as commanders with their own decisions (41), voices
that quote a ruler's own memories (only breakdowns, some court decisions and grudge wars do so now).

Test notes: `legends.mjs` and `audit.mjs` fail as they did before this stage. `names.mjs` fails at its default 400 years on seed 1:
the ruler with the highest numeral was crowned in a succession crisis four years before the end, and that record does not name the
new ruler. It passes at 430 years.

## Stage 41 - Bodies (done, v1.41)
Principals have body-lite: a frame from their people, six or seven regions, a wound ledger, an age curve by lifespan class, healing, and readings of awe and scorn by the audience's culture. See `src/sim/body.js` and `body-data.js`.

Choices made:
- Battle death rates are untouched; wounds fall on those who live (0.07 for a winning commander, 0.17 for a losing one).
- A commander is kept for a war (0.75 chance each battle) and a dead one tells against his side.
- Readings are worked out when asked, not stored. Claim effects are capped at 8.
- Mockery needs a poor opinion already, with a 25-year gap, so it stays a handful per world.
- A lingering wound changes only the words of a cause of death, not when it happens.

Left open from the plan:
- Awe and scorn do not yet affect alliances or marriages.
- No infection after long campaigns; no healing by faith or by a great mage.
- A made hand or leg is a line of text, not a named artifact with a maker.
- Commanders come only from a realm's generals and ruler.
- Sea battles wound no commanders.
- The sovereign's servants do not read its marks, and mage persecution takes no account of changed bodies.

## Stage 42 - Minds II (done, v1.42)
One life aim per principal, mages' obsessions, heroes meeting cultures, and a sovereign whose mind acts. See `src/sim/aim.js` and `abroad.js`.

Choices made:
- One aim for life; no new one after it is reached or lost.
- Captains' aims move their own mind but make no record.
- A culture is listed once per hero, twelve at most.
- The sovereign's effects are small factors, so war lengths stay as they were.

Left open from the plan:
- A mage's values do not yet decide whom they serve, whether they hide their work, or whether they join a hero.
- Aims do not steer where a hero travels or what a ruler decides; they are judged by what happens.
- Exposure does not carry customs, only sayings.
- Whether a hero flees is unchanged; courage only moves when they strike.
- The sovereign's generals have aims but no new choices.


### After 1.42 (v1.42.1)
- Fixed: sworn companions whose realm cannot raise a hero; "a idealist" and "a ambitious"; a double space in a failed prophecy's record; the courage centre.
- `audit` passes again. `demon` ("nature steers the errands", "heroes both win and lose") and `endings` ("companions follow, flee or swear", "generals meet the newcomer in different ways") still fail on their default worlds. They count a handful of events on three worlds; in 24 other worlds of 600 years victories (90 against 92) and successions (11 against 12) did not move. Not tuned to those worlds.
- Open: against 1.41.1, 24 worlds of 600 years show about 10% fewer companions (1557 to 1384), romances (848 to 761) and sworn hearts (303 to 236), and hero careers about 1 year shorter (13.4 to 12.3 over 12 worlds). Switching off either the welcome and affinity effects or the reception effects brought careers back, but 12 worlds are too few to say which. Deaths in a duel with the sovereign fell from 64 to 48 (10% to 8% of heroes).

### After 1.42.1 (v1.42.2)
- `demon` and `endings` now run eight worlds of 600 years by default (seeds 101 to 108) and pass. A separate block (seeds 201 to 208) also passes. The checks themselves are unchanged. Time for each test is about 10 minutes.
- The 10% drop in companions, romances and sworn hearts against 1.41.1 stays open (see above).

## Stage 43 - Songs (done, v1.43)
Songs about lives, battles, disasters, saints, founders, reigns, works and scars; how they travel, drift and fade; and the small things they do. See `src/sim/song.js`, `song-data.js`, `src/ui/song.js`.

Choices made:
- A song is a title, a form (ballad, lament, hymn, marching song, satire, lullaby of dread), a culture, a named maker (bard, skald, soldier-singer, pilgrim or chronicler), its subjects, a refrain and at most two verse lines built from real facts. No full lyrics.
- Songs are made at the end of the year from a queue; hooks in other modules only add a job, so no record is written inside another record and no other random stream is touched (own stream `song:<seed>`, plus hashed rolls).
- Lives of heroes (a lament for those who fell), founders, long reigns, saints, great disasters, battles (with the general and host), mages' works, grave scars (praised or mocked by the culture's ways) and the dark sovereign are sung.
- Spread: to neighbouring realms of near ways (distance under 0.3, faster by trade), with a hero's road, and to daughter cultures at their parting. A culture keeps at most 20 songs, the weakest let go; at most 420 in a world.
- Retelling every generation (28 years, scaled by the people's lifespan) up to three times: numbers grow, enemies darken, another sung hero is mixed in. The card shows "as it was made" and "as it is sung now". Retelling changes only words.
- Effects, all small and capped: fame in a culture follows the songs it knows (-0.2 to +0.3 on a hero's welcome); up to two marching songs lift an army by 1.2% each; a sung ruler or founder adds at most 4 legitimacy; a song of a scar adds awe and a satire adds scorn (each at most 0.3); a loved refrain becomes a saying; a great disaster or saint can start a day of remembrance; what a people sings about deepens the way it already leans by 0.004 a song, at most 0.03 on any one way (a song never turns a people the other way; an earlier try that pushed every people the same way made eldest-born inheritance far commoner than before).
- Satires are sung in secret where rulers are touchy; forgotten songs are sometimes found again.
- Fixed on the way: a crash in `holy.js` (`shrineChange` sorted by the capital of a realm that had none), which different histories exposed.

Left open from the plan:
- Songs do not yet travel on pilgrim roads or with armies that march, only by neighbours, trade, heroes and kinship.
- Rebel songs and cult songs are not made; only satires are banned.
- A sovereign's lullaby and a saint's hymn have no effect beyond the words and the saying; fear and faith are unchanged.
- Songs of generals are made only for battles they won.
- Drift changes the words only; it does not change what a culture believes of the person.

