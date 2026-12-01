# Chronicle Atlas: enhancement roadmap (updated 1 Dec 2026, version 1.8)

Playable page: https://claude.ai/artifact/EZ95PLATnyo9hFvza5LMwf

## How to resume
Say "continue with stage N". If the working files are gone, attach the latest
`chronicle-atlas-source-v<version>.tar.gz`. One stage per session, to stay within the usage limit.

Every stage ends with: tests pass, new terms added to the dictionary and tooltips (from stage 2 on),
page rebuilt and republished, source archive saved, this file and CHANGELOG.md updated.

## Version numbers
Every checkpoint is labelled. Stage N is released as version 1.N; a fix between stages is 1.N.1.
The number is set in `src/version.js`, shown in the page, and used in file names and publish labels.

Tags: [A] first request (30 Nov, morning), [B] second request (30 Nov, afternoon), [C] third request (1 Dec),
[D] fourth request (1 Dec, the economy).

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
| 9 | Technology, faith and magic | 8 | 1.9 | Next |
| 10 | Merchants, guilds, slavery | 8 | 1.10 | To do |
| 11 | Mercenaries, pirates, bandits | 5, 8, 10 | 1.11 | To do |
| 12 | Apex monsters | - | 1.12 | To do |
| 13 | Demon king and global disasters | 5, 12 | 1.13 | To do |
| 14 | Biographies, wonders, final balance | 4, 12, 13 | 1.14 | To do |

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

## Stage 9 - Technology, faith and magic
- [A] Technology, faith and magic as a triangle of parameters.
- Found in v1.2: the blessings of the sea, storm, moon and nature gods are described but have no
  effect, and mana nodes do nothing. Give them effects here and update the dictionary.
- [C] Decided: magic is rare and mighty.

### Core model [C]
- Focus: each realm has a point inside the triangle (three shares adding up to 100%). Rulers,
  peoples, land and events pull it around.
- Mastery: a separate level for each corner. It grows with focus and decays when neglected.
  Focus shows where effort goes; mastery shows how far the realm has got. Decay gives dark ages.

### The three corners [C]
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
The decision is [C]; the details below are proposed starting points, open to change.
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

### Effects on the simulation [C]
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

### Mixes and tensions [C]
| Mix | Identity | Possible wonder |
|---|---|---|
| Technology + faith | Monastic engineers | Great cathedral-fortress |
| Technology + magic | Artificers | Golems, skyships |
| Faith + magic | Oracles and saints | Sacred grove, prophecy engine |
| Balanced centre | Stable, rarely brilliant | Few extremes, few crises |

With rare magic, wonders that need it should be one-off works tied to a particular mage.
Tensions: clergy against mages (witch hunts), clergy against guilds (heresy trials), engineers
against mages (mining that damages mana nodes).

### Rise and fall [C]
1. A realm specialises and grows strong.
2. High mastery raises upkeep and the risk of that corner's crisis.
3. The crisis or a conquest destroys the capital, and mastery drops.
4. Knowledge stays in the ruins as relics, holy sites or sealed spells.
5. A later hero or realm recovers it (stage 14).

### Interface [C]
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

## Stage 10 - Trade
- [A] Merchants and guilds trading by land and sea.
- [A] Slavery system.
- [D] Production of goods depends on the three parameters of stage 8 and on the condition of the land.
- [D] Different biomes produce different goods; mines already exist.
- [D] A realm without sea access cannot produce sea fish and has a harder time getting salt,
  unless it has salt mines.
- [D] Realms earn income from trade tax and tariffs.
- [D] Surplus grain from a good harvest can be sold to merchants to fill the treasury.
- [D] Slaves are workers and also merchandise: merchants buy them from one realm and sell them to
  another that needs them.
- [D] Base slavery on research into the historical slave trade and slave revolts.

Items tagged [D] above are requests. The details below are proposed starting points, open to change.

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
- High rates earn more per load but cut traffic and invite smuggling (hook for stage 10).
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
legends (stage 13).

### Interface
- Trade route layer with line width showing volume.
- Goods, stores and prices on town cards; tax, tariffs, trade income and slavery law on realm cards.
- Chronicle records, journal matters for revolts and embargoes, dictionary entries and tooltips.

### Scope and risks
- May be too big for one session. Natural split: goods, trade and taxes first; slavery and revolts second.
- Trade makes neighbours friendlier and late wars are already rare, so measure war frequency again.
- Refresh routes every few years, or when war or conquest cuts one, to protect speed.
- Expose route traffic and protection for pirates and bandits (stage 10).
- Done when: trade routes visible; inland realms produce no sea fish and get local salt only from
  mines; goods and people are conserved in transit; tax, tariffs and grain sales show in treasuries;
  slaves are traded between realms; slavery and revolts occur and are recorded; revolts are more
  frequent where more of the conditions hold.

## Stage 11 - Hired and lawless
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
- Taken from a village's population, held at the camp or haven, then sold through the stage 9 slave
  trade: openly where law tolerates it, smuggled where it is banned.
- The home realm may pay ransom, destroying the camp frees captives, and some escape.
- Stage 9 rules apply: each group keeps its people and home realm, undead cannot be enslaved,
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
  tooltips; biographies follow in stage 13.

### Rulers
- Temper decides the response: a greedy ruler withholds pay, a timid one buys raiders off, a bold one
  marches on them.

### Interface
- Markers for companies, camps and havens; patrolled areas as a layer; journal matters, chronicle
  records, dictionary entries and tooltips.

### Open question
- May a successful captain, bandit chief or pirate lord found a lasting realm? yes, but rarely.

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
  titles are earned and recorded; no band grows unchecked.

## Stage 12 - Apex monsters
- [A] Personalities: hunt people for food; rob gold for the lair (like Smaug); kidnap or curse
  princes and princesses.
- [A] Some breed, some come back to life; a mechanism keeps their number balanced.
- Done when: 500-year balance test.

## Stage 13 - Calamities
- [A] Rare, aggressive demon king or queen who commands monsters and so grows or refills an army
  quickly; can only be defeated by heroes blessed by the gods.
- [A] Global disasters: heatwave, everlasting winter, hurricanes, mega earthquake and tsunami.
- Done when: both occur rarely and the world can recover.

## Stage 14 - Legends
- [A] Track legends, heroes and villains; click a name for biography, feats and accomplishments.
- [A] Wonders of the world and legendary creations, tracked as in use, lost or destroyed.
- Full review of every request against the finished game; final balance.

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

## Sources for the stage 9 design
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
