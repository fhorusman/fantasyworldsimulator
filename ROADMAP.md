# Chronicle Atlas: enhancement roadmap (updated 1 Dec 2026, version 1.7)

Playable page: https://claude.ai/artifact/EZ95PLATnyo9hFvza5LMwf

## How to resume
Say "continue with stage N". If the working files are gone, attach the latest
`chronicle-atlas-source-v<version>.tar.gz`. One stage per session, to stay within the usage limit.

Every stage ends with: tests pass, new terms added to the dictionary and tooltips (from stage 2 on),
page rebuilt and republished, source archive saved, this file and CHANGELOG.md updated.

## Version numbers
Every checkpoint is labelled. Stage N is released as version 1.N; a fix between stages is 1.N.1.
The number is set in `src/version.js`, shown in the page, and used in file names and publish labels.

Tags: [A] first request (30 Nov, morning), [B] second request (30 Nov, afternoon).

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
| 8 | Economy; technology, faith and magic | - | 1.8 | Next |
| 9 | Merchants, guilds, slavery | 8 | 1.9 | To do |
| 10 | Mercenaries, pirates, bandits | 5, 8, 9 | 1.10 | To do |
| 11 | Apex monsters | - | 1.11 | To do |
| 12 | Demon king and global disasters | 5, 11 | 1.12 | To do |
| 13 | Biographies, wonders, final balance | 4, 11, 12 | 1.13 | To do |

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

## Stage 8 - Wealth and power
- [A] Economic system (income, upkeep, prices).
- [A] Technology, faith and magic as a triangle of parameters.
- Found in v1.2: the blessings of the sea, storm, moon and nature gods are described but have no
  effect, and mana nodes do nothing. Give them effects here and update the dictionary.
- Done when: all three parameters affect events; armies and frontiers cost upkeep (garrisons are
  not paid by posting yet).

## Stage 9 - Trade
- [A] Merchants and guilds trading by land and sea.
- [A] Slavery system.
- Done when: trade routes visible; slavery and revolts occur and are recorded.

## Stage 10 - Hired and lawless
- [A] Mercenaries: paid for with money, low loyalty, flee or betray when losing.
- [A] Pirates and bandits (prey on trade routes and weak garrisons).
- Done when: each occurs at a sensible rate over 500 years.

## Stage 11 - Apex monsters
- [A] Personalities: hunt people for food; rob gold for the lair (like Smaug); kidnap or curse
  princes and princesses.
- [A] Some breed, some come back to life; a mechanism keeps their number balanced.
- Done when: 500-year balance test.

## Stage 12 - Calamities
- [A] Rare, aggressive demon king or queen who commands monsters and so grows or refills an army
  quickly; can only be defeated by heroes blessed by the gods.
- [A] Global disasters: heatwave, everlasting winter, hurricanes, mega earthquake and tsunami.
- Done when: both occur rarely and the world can recover.

## Stage 13 - Legends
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
  bandits (stage 10) and demon armies (stage 12) should prey upon.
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
- Stage 13 (biographies) and stage 9 (slavery) can read `supremacy` and minority unrest.
- Tests: `node test/peoples.mjs [seeds] [years]` (age shares valid, racism common, minorities
  restless, growth follows lifespan and brood). Browser checks not run (Playwright not installed).
- Speed: about 4% slower than 1.6 (53 against 51 ms a year, seed 7, 300 years).
- Racist rulers about 46%; unrest in towns of the ruling people about 13, of other peoples about 33.
- Working-age share: about 42-45% for short-lived, high-yield peoples, 50-56% for long-lived and immortal ones.
- Audit, three worlds, 700 years: lawful causes 59%; the ruler's nature 22%, plain ambition 18%;
  wars per warlike realm 5.91 a century in years 1-200 and 4.43 in years 301-500 (75%).
- Balance over 5 worlds, 500 years (1.6 in brackets): wars 382 (342), events 9,978 (9,902),
  settlements 502 (535), population 3.98 million (4.02), stability 54 (56), living realms 38 (34).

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
