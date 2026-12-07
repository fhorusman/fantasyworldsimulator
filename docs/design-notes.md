# Chronicle Atlas: design notes (updated 2 Dec 2026, version 1.15)

Playable page: https://claude.ai/artifact/EZ95PLATnyo9hFvza5LMwf

The stage plan and all requested enhancements are in `ROADMAP.md`. Stages 1 to 12 are done; stage 13 (demon king and global disasters) is next. For stages 6 and 7, see "State after stage 6" and "State after stage 7" in the roadmap.

## How stage 18 works (v1.18, `src/sim/heroes.js`)
All numbers are tuning choices. `demon.year` calls `heroes.year` after the dominions; it draws from `sim.demonRng`.
- `wanted(S)` = 1 + (fame - 14) / 30 + dominions / 3, at most 5; a new hero at most every 3 to 8 years.
- `NATURES` and `BELIEFS` hold errand weights, `dare` (share of the sovereign's might at which the throne is challenged),
  `patience`, growth and pull of the dark. Growth is divided by 1 + 0.12 for each other living hero.
- A hero attempts one errand in three years of four. One challenge per sovereign per year.
- Beast hunts use `huntBy` with the hero as champion and a 0.25 edge.
- `h.road`: stops `{year, settlement, name, x, y, path, sea, feats}`; paths come from `travel`. Drawn in `overlay.js` on the
  ink canvas (not a three.js line), like army routes.
- Test: `node test/demon.mjs`.

## Version numbers
Stage N is released as 1.N, a fix between stages as 1.N.1 (1.0 first release, 1.1 distance, 1.2 reading the world, 1.3 names and crowns, 1.4 rulers, 1.5 frontiers and garrisons, 1.6 war and succession, 1.7 peoples, 1.8 economy, 1.8.1 fixes, 1.9 technology, faith and magic, 1.10 goods, trade, guilds and slavery, 1.11 mercenaries, pirates and bandits, 1.12 apex monsters). Set in `src/version.js`; history in `CHANGELOG.md`.

## How stage 14 works (v1.14, `src/sim/notable.js`, `src/ui/legends.js`, `src/ui/people.js`)
All of it is read-only; nothing draws random numbers.
- Notable people (`notable`): heroes and fallen heroes (`c.hero`), demon generals and freed generals (`c.demon`), great mages,
  outlaw leaders (`role: 'outlaw'`), anyone with a nickname (`c.epithet`), generals with deeds, smiths, inventors and architects,
  and every ruler in `realm.rulers`. The first role listed is the main one (hero 90, general 85, mage 75, outlaw 65, ruler 50).
- Name forms (`formsOf`): full name, name and house, with regnal number, and each nickname the person has had. The demon sovereigns
  are linked by "Name the Epithet" and by the bare name.
- Links (`withRulers`): the text is scanned for capitalised words; a word that starts a known form, ending at a word boundary,
  becomes a link. Longer forms win. If several people share the form, `choose` prefers one alive in the record's year (+2), then
  one of a realm the record is about (+1), then the newest.
- Card (`personCard`): header and roles, traits, facts (people, house, born, died or age, realm served, realms ruled, belief,
  nickname with its reason, parent and children, the hero's journey and outcome, the sovereign slain, the mage's card and
  workings, the band led, years under the sovereign), deeds, the hero's feats and epic, then the person's records.
- Records (`timelineOf`): what the simulation filed (`c.record`, hero events, mage history), plus every event that writes one of the
  person's names inside their years (epic songs may come later), plus the band's records from the first one naming the leader.
  Cached by event count.
- Tests: `node test/legends.mjs` (about 3 minutes for two worlds of 300 years).

## How stage 16 works (v1.16, `src/sim/cohesion.js`, `src/sim/roads.js`, `src/sim/logistics.js`)
- **Pieces.** `label` flood-fills same-owner cells into patches; `measure` joins patches by own open roads (`roadLinks`), navigable river
  runs with no foreign owner between (`riverLinks`) and same-realm ports within `PORT_HOP` = 240 km when the realm has a navy (merfolk always).
  The cluster holding the capital is the core; every other place is `detached`, counted in years. Measured every year, relabelled when
  ownership changes or every 4 years, so a check right after a tick can lag a year behind; `measure(sim)` refreshes it.
- **Penalty.** Revenue x (1 - min(0.3, 0.02 x years)); unrest +0.22 per year beyond 2, up to +2.2 per year. Independence uses the old uprising and `splinter` code.
- **Roads.** `planRoad` is a binary-heap Dijkstra over land nodes owned by the realm or unowned; a step costs km/40 x (cost + 0.5 time).
  `blockWork` gives cost, time and kind for one 40 km block: ground tables, the builder's `PROFILES` multiplier, tunnels only where rock is
  at least 45% of the block, bridge +0.3 on rivers. `UNIT` = 9 crowns a block, `WORK` = 2.4 time units a year, refused if dearer than 8 years of revenue.
  Built blocks cost `ROAD_MUL` = 0.55 of the travel time (`graph()`); caches are flushed every 10 years when roads changed.
- **Rivers.** `riverLayer` builds navigable runs from `world.rivers` (flow at least 120, broken at drops above 0.07 over two cells) and a directed
  edge multiplier map: down 0.4, up 0.85. Mostly a travel bonus; rarely the only link.
- **Wars.** `motives` (every third year) finds link towns (1 to 4 foreign nodes on the march path, foreign non-capital town) and enclaves
  (patch of at most 700 cells whose border is 70% one realm). `startWar` keeps `war.aim`; `battle` weights the aim town x4; `wage` ends
  the war once it is destroyed or held.
- **Dwarf tunnels (1.16.2).** `TUNNEL.dwarf` = [1.2, 0.8] a block (others [12, 10]). **Foreign ground (1.16.2).** A road with a foreign-owned middle block is `cut`; each such owner earns `TOLL` (2.5% of cost a year, split by blocks held, income `tolls`) in peace, or is put in `p.shut` when at war with the builder, and `sync` then skips its blocks so travel loses the bonus there. Nothing destroys a road except neglect.
- **Cost.** About 15% slower for 300 years of one world than 1.15.
- **Known limits.** Tunnels are rare. Link and enclave wars are a few a century in a world, not "very likely" for every enclave (a realm
  must also want and afford the war). Roads of dead realms stay open for travel.

## How stage 15 works (v1.15, `src/sim/frontiers.js`, `src/sim/war.js`)
All numbers are tuning choices.
- `SETTLER` holds, for each people, `claim` (x the base claim chance), `gentle` (scales the stretch brake: 0.65 for humans and gnomes,
  0.8 to 0.85 for others that love a kind of ground), `far` (pioneer reach: 21 to 24 cells, merfolk 30, birdmen 28, orcs and beastmen 18),
  `damp`, `any`, `love` and `bonus` (a biome test and its worth, weighted by the share of that biome within two cells), `water`
  (lizardfolk, near a river) and `why`.
- Claim chance in `claims`: base x `claim` x (1 + 0.6 x push). `push` = 0.5 for a famine in the last 3 years + 0.8 x the share of
  source towns above 85% of capacity + 0.2 for an overrun in the last 8 years. Orcs and beastmen (`driven`) use `claim` + 0.9 x push.
- `worth` adds `love().bonus` to the score. Because a post is raised only where the score tops 0.92, a bonus makes loved ground pass
  the bar. The words on the claim card come from the loved ground unless mana or ore is the bigger draw.
- War: `settleDamp(sim, realm)` = 1 - room x (1 - `damp`), where room (0 to 1) is the open habitable ground on a 4-cell grid
  within `far` of the capital, over half the grid points or six, whichever is more. It multiplies the wish for a conquest motive that
  is not free, not lawful and not hunger. Humans 0.5, gnomes 0.55, elves 0.7, dwarves 0.7, fae 0.75, lizardfolk 0.75, merfolk 0.8,
  birdmen 0.85, orcs and beastmen none.
- Orcs and beastmen: `claim` 0.7 and `driven`. Decided 2 Dec: orcs prefer to conquer than to claim, so a lower orc claim rate is intended.
- `realm.room` and `realm.roomYear` cache the count for three years. It uses no random numbers.

## How stage 12 works (v1.12, `src/sim/apex.js`, `src/sim/monsters.js`, `src/ui/apex.js`)
All numbers are tuning choices. `apex.year` runs right after `monsters.expeditions` in the yearly tick; `monsters.beasts` calls
`apex.grow`, `apex.rampageYear` and `apex.hunters` for each living beast.
- Kinds and data: `APEX` in `src/sim/defs.js` has 16 kinds. Each has `desire` (the deeds that feed it, `DEEDS`), `nature` (weights of
  the four temperaments in `NATURES`), `draw` and `max` (how a world picks it), `wants` and `inspired` (text), and special flags
  (`breeds`, `returns`, `riddle`, `bewitches`, `sleeper`, `steals`, `seasonal`). The ten new kinds are Great Wolf, Iron-hide Lion,
  Phoenix, Roc, Sphinx, Nine-Tailed Fox, Forest Warden, Storm Bird, Nian and Strait Horror (habitat `'strait'`: water cells with land
  within five cells on both sides, `straitCells`).
- The world draws 7 to 10 beasts from its own random stream (`sim.apexRng`, seeded `apex:<seed>`), two dragons first, then by `draw`.
  `addBeast` gives each a temperament by weight. Temperaments: devourer (raids kill 20% more, take 0.4 of the loot), hoarder (3.2 times
  the loot and prefers rich places), abductor (30% of raids carry off a child of the ruler, 15% when the place is destroyed) and
  cursebringer (30% of raids curse a child or the ruler).
- Growth (`grow`): up to its potential (`maxPower`) a beast gains 0.6% of it a year, plus 1% of it for each point of `drive`. Potential
  itself rises with great age (`basePower` x up to 1.5 after age 200, full at 1,000). Deeds it wants add `drive` (at most 4, decays
  25% a year) and a jump (`fulfil`). Past its potential it grows by 3% (plus drive) of the gap to `LEGEND_SHARE` (0.4) of the strongest
  realm that can reach its lair (`reach`, by `campaign`, every 5 years; `realm.apexStrength` is a ten-year average of `realm.soldiers`).
  Might never falls. Heroes, relics and blessings are not counted in the target, so they stay an edge.
- Knowledge (`learn`, `knowsOf`, `realm.knows`): word of a beast stays fresh 90 years. Sources: the realms of the region at the start
  (`oldRecords`); a witness near the lair (places within 0.9 range + 50 km, chance 0.02 scaled by kind of place, patrol, nearness and
  whether the beast is awake, 75% to survive and report, a report over 200 days away arrives next year; `sim.sightings`); being raided;
  refugees to neighbours; allies (`passLore`); trade routes; a neighbour's plea; returning hunters. A realm that knows a beast may
  hunt it (`hunters` and `motive`: 0.08 a year if wronged in the last 9 years, 0.12 if a child is held in the lair, otherwise a small chance from greed,
  ambition, bravery, piety and the hoard, times `temper.hunt`, times 0.3). `huntBy` is the old hunt, now with kind rules
  and results `'won'`, `'lost'` or `null` (could not set out). `test/apex.mjs` counts hunts made without a report (`blind`) and expects 0.
- Rampage (`startRampage`, `rampageYear`, `endRampage`): causes are a failed hunt (chance 0.1 + might/12,000, at most 0.45), a
  deliberate provocation (0.75), starving (nothing eaten for 70 years, 8% a year) and a violated forest (warden). The queue is
  the 2 to 12 nearest places (about might/850, plus 0 to 2) of any realm; 1 + might/2,400 are struck a year, nearest first, with 1.35 times the
  damage. After it the beast sleeps 25 to 70 years. Realms left with no place fall through the usual lifecycle.
- Blame (`blame`, `respond`): a failed hunt or an exposed plot makes every other victim realm hold the provoker responsible
  (grievance reason `provoked`, cause of war `wrath`, weight from deaths and places lost, 0.9 for a failed hunt, 1.5 for a goaded beast; a
  hunt request's payer carries 0.35 of it). The wronged ruler answers by temper: wrathful, proud and brave rulers add 15 to the
  grievance; timid, merciful, patient, just and cautious ones let it pass (x0.4); the rest demand payment (the provoker pays 60% of the
  time) or add 8.
- Deals (`pacts`, `offer`, `upkeep`, `answer`; `sim.pacts`): a realm with places in a beast's reach that knows it and has fewer soldiers than half its might
  may seek a stronger realm that can reach the lair (`b.reachers`). Acceptance rests on opinion, greed, pride,
  justice, how stretched the protector is and whether it goaded the beast itself (plotted: +0.35). A hunt request (protector can match 0.8 of the might)
  is one payment and must be fulfilled in 4 years; protection is a yearly tribute with the protector's soldiers promised to up to six places (`s.shield`,
  `defence` in `monsters.js`) and counted in the protector's `guardDuty`, which raises its `stretch`. Two missed payments end the deal; a struck place whose protector
  does not come ends it and leaves the payer with an oath grievance. Money moves by `transferGold`.
- Provocation (`schemes`; `sim.plots`): a realm whose ruler is Cunning (or Shrewd and Ambitious at a quarter of the rate) and not
  Just or Merciful may send a secret band to rob a beast it knows. It needs a rival with places in the beast's reach and nearer the lair than
  its own by a quarter, and pays 50 + might/40 crowns. Discovery: 22%, +20 if the rival ruler is shrewd or paranoid, -10 if the schemer is shrewd
  or cunning, +5 for each earlier scheme, +4 for witnesses near the lair, +10 if a member was captured, within 5% to 80%. A secret can
  come out any year for 15 years (4% a year). Found out: the realm loses 8 legitimacy, every neighbour's opinion falls by 6,
  and the victims blame it at 1.5 times weight. Not found out: the chronicle shows the sender in the plot's record.
- Hostages and curses (`abduct`, `curse`, `household`): `ch.kidnapped` takes a child out of succession (`heirFor`, `succession`); the
  home realm hunts to rescue (`huntBy` with `rescue`, +0.08 odds); after 8 years the beast may devour the child (12% a year). `ch.cursed`
  wastes a child away (6% a year) and wears down a reigning ruler (legitimacy and stress, never killing the ruler mid-year). Slaying
  frees hostages and lifts curses (`afterSlaying`).
- Special rules: lion (soldiers count 0.3 without a way, relic or artifact; defence x1.4 against it); sphinx (a wise ruler or a champion with wisdom over
  0.62 faces the riddle instead of a battle; a wrong answer kills the party); phoenix (returns in 20 to 60 years unless ashes are secured: 25% base, +30% with a mage, +25% with a blessed
  blade); hydra (40% to regrow in 25 to 70 years unless a great spell slew it); fox (bewitches a ruler with the `enthralled` trait: war x1.5, income x0.8,
  stability -6, 5% of the treasury a year to the fox, 6% a year to wear off, one tail for each realm ruined or halved, up to nine); warden (`sleeper`;
  `wardens` wakes it when a place is founded within 75 km or fire scars its forest); storm bird (steals one artifact per raid, returned when slain); nian
  (raids about every 2 to 3 years; a realm that survived a raid may learn its fear of fire, noise and red, `realm.nianLore`, and then faces it at 0.3 of the strength; lore spreads by allies
  and traders); strait horror (`horrorLoss` in `src/sim/apex.js`, read by `trade.flows`: sea routes within its range lose 4% to 14% more); great wolf (dire wolf dens near it grow 45% faster); roc (range 400 km, kills fewer
  people, does not wreck a place unless it was already small); dragon, behemoth and phoenix still set forests alight.
- Numbers of beasts (`balance`, `revive`): below 8 beasts (counting those due to return) a new one stirs by its kind's `draw`
  (7% a year for each beast short of 8); breeding kinds (dragon as before, great wolf, roc) breed when two live and fewer than 10 do. Dragons keep their old rules
  plus a cap of 10 living beasts in all.
- Interface: `src/ui/apex.js` (`beastCard`, `apexCard` on the realm card, `apexMatters` for the journal group "Great beasts"), ten new icons
  in `src/render/icons.js` and tints in `src/render/overlay.js`, dictionary entries (new kinds, temperament, desire, legendary might, reports,
  rampage, beast set loose, protection, hostages and curses, returning beasts), a "Great beasts" line in summaries.
- Test hooks: `sim.apexTally` (counts), `sim.apexLog.hunts` (year, beast, realm, power, strength, `known`, `won`) and `sim.apexLog.rampages` (distances in strike order, realms, kills).

## How stage 11 works (v1.11, `src/sim/lawless.js`, `src/ui/lawless.js`)
All numbers are tuning choices. `lawless.year` runs right after `finance.budget` in the yearly tick.
- The armed pool: `people(sim)` counts every band member, every captive in a band and every stray (`realm.strays`).
  Nobody is made or lost unrecorded; `sim.lawLeak` is the yearly drift (it stays 0) and `sim.lawTally` counts what moved.
- Desertion: `pressure(sim, realm)` adds unpaid wages (`realm.broke`), a recent defeat, low stability, a harsh or
  incompetent ruler, war weariness, crushing tax and a low levy. Above 0.12 a share of the army (at most 5% a year)
  leaves from the working hands of towns with unrest. They wait as strays: 55% join a band of their people within 260 km
  of the capital; with 55 or more, and while there is room (`capFor`: 4 plus half the living realms), they form a camp,
  a haven (coastal realms with few ships) or a free company (15%, when any war is on); otherwise about a fifth go home each year.
- Bands (`sim.bands`): `kind` bandit, pirate or company; `n`, `purse`, `leader` (a character with `role: 'outlaw'`),
  `renown`, `rank`, `title`, `captives`, `loyalty`, `contract`, `holds`, `history`. A camp stands 20 to 55 km from a
  troubled town, a haven 6 to 30 km from a port. At most 900 members; members recruit from nearby towns when the purse allows.
- Raids (`strike`): each year a free band raids with chance 0.12 plus n/900 (at most 0.5), once, or twice when large.
  Prey are villages and posts within 75 km (bandits) or ports within 170 km (pirates), weighted by how thinly held,
  how small, whether patrolled and (for pirates) how weak the navy. The fight is a chance of force against guard;
  a win kills 0.5 to 2% of the people (at most 90), carries off 1.5 to 5% (at most 140) and takes loot. A village left
  with under 70 people may be emptied with `destroy`. A place is not raided twice in a year (`s.hit`).
- Patrols: a realm with stability 52 or more, stretch of 1.15 or less and no unpaid bills sends patrols from up to four
  towns of 1,500 or more people, at 0.45 crowns a base; places within 95 km get `s.patrol = year`, which cuts raids to 30%
  and gives the guard +40%. Camps within 100 km lose 5 to 14% with chance 0.28 a year.
- Brakes: camps lose 1.5% a year, and 6.5% when they have robbed little in over six years; the purse is drained;
  a gentle or lucky ruler may pardon 70% of a camp; the number of camps and havens is capped.
- Captives (`captives`): held at the band, lose 4% to death and 3% to escape a year, may be ransomed by the home realm
  (0.15 a head), and after a year are sold to the nearest realm that allows slavery and wants labour (`saleOf`, into
  `sim.slaves` as a lot with `bandit` set), or freed after six years or when the camp falls.
- Routes: `risks` gives each route a danger (the nearest unhired bandit or pirate camp, by size and distance from the line
  between the two capitals, sea routes only by pirates, land by bandits, at most 0.15), kept in `sim.routeRisk`.
  `trade.flows` adds it to the loss on the road (`riskOf`) and hands half of what is lost to the band (`loot`).
  An escort (`sim.escorts`) cuts the danger to a fifth.
- Hiring (`hiring`): realms at war with 200 or more crowns hire a free company (chance 0.3, a careful court needs
  more in the chest); realms with a camp within 90 km hire a company to clear it every second year; the richer end of a
  dangerous route hires an escort; a realm at war with a coastal enemy may license pirates as privateers.
  Contracts: `war` (the company's men join `realm.hired`, read by `soldiersOf`; casualties 3 to 9% a year), `clear`
  (they fight the camp each year), `escort`, `privateer` (a fifth of loot to the realm).
- Loyalty (`companyPay`): +3 when paid, -14 when owed, -5 when the employer is losing; below 25 a company turns
  (`turn`): flees, changes sides, robs the employer or seizes a town. A war contract also has a 2.5% yearly chance (12% more when losing) of turning.
  Idle companies drain their purse, then turn bandit or pirate (or disband when the cap is full).
- Titles: `TITLES` by kind and rank (renown 6, 14, 28); a leader's `epithet` (rank 4, `outlaw`) goes into `fullName`
  and the summaries. A leader dies of age or in a skirmish (0.012 a year for a famous one); a band of 50 or more picks a
  successor with 60% of the renown.
- Seizure and founding (`holds`): a band of 110 or more with renown 8 or more may take a weakly held town of an unstable,
  thin or broke realm (3% a year); a hired company may seize one it was sent to guard. The old owner retakes it with a
  chance that follows its soldiers and stability. After eight years, with a rank of 2 or more, 300 or more men, loyalty 55
  or more and a weak owner, the leader proclaims a realm (`proclaim`): the men settle in the town, up to three weakly held
  places nearby rally to the banner, the old owner is shaken and truces run for 5 years (9 for the old owner), and
  the realm carries `usurper` (year) and `foundedBy`, which feed the cause of war `usurper`.
- Interface: map group "Bandits, pirates & companies" (`bands`), a "Patrols" layer, `bandCard`, `lawCard`, `lawRow` and
  `lawMatters` in `src/ui/lawless.js`, event category `lawless`, journal group "Outlaws and hired swords", an "Outlaws" line
  in summaries, and a guide section.
- Test hooks: `sim.lawTally`, `sim.lawLeak`, `sim.bands`, `sim.routeRisk`, `sim.escorts`.

## How stage 10 works (v1.10, `src/sim/trade.js`, `src/sim/slavery.js`, `src/ui/trade.js`)
All numbers are tuning choices. In the yearly tick, `trade.year` and `slavery.year` run after the harvest and before `finance.budget`.
- Goods: `produce(sim, s, realm)` splits a town's `s.output` into fish, salt, timber, hides, horses, metals and
  luxuries by the land within two cells (`setting`, cached as `s.set`), mines within three cells, blight, burn and
  damage, and the nature, sea and forge blessings. Sea fish and sea salt need a coast (`s.set.coast`); inland salt
  comes only from a salt resource. Grain is handled as granary surplus, not as output.
- Market: each realm keeps `realm.mk` (`prod`, `need`, `price`, `imp`, `exp`, `grainSurplus`, `grainWant`, `short`).
  Need is per person, plus metal and horses for soldiers. Price is the base price scaled by need over supply (0.55 to 2.8).
- Routes: every 5 years each realm gets its four nearest realms by capital distance, kept if `envoy` finds a way within
  110 days (`sim.routes`). Each year, along each route and for each good, the seller's spare goes to the buyer's lack,
  up to a capacity that falls with days and rises by sea, scaled by the buyer's tariff and by regard between the realms.
  Each load loses 1 to 8% on the road. Embargoes (`sim.embargoes`) and war stop a route.
- Money: trade tax (3% of the value at a tax rate of 1) on both ends, and a tariff on goods that enter
  (`realm.duty`: free 0%, low 5%, high 11%, prohibitive 20%; set by `dutyFor` from temper, traits and money). Over 15%
  traffic falls and a share is smuggled (`realm.smuggled`). The ledger kinds are `trade`, `tariffs`, `grain`, `levies`.
- Grain: stores above a reserve (0.55 to 0.85, higher for careful rulers) are surplus; towns below 0.35 are hungry.
  Hungry realms with coin buy along routes at three times the usual price; what is left is sold to merchants at
  60% of the price (`wholesale`). Selling lowers stores; buying raises the hungriest towns.
- Salt: a realm short of 20% or more loses stores each year and a little stability.
- Guilds (`s.guild`): founded in towns of tier 2 and above. They share the year's trade margin, pay dues, lend to the
  crown (`realm.guildCredit` raises `creditLimit`), and press for peace and low tariffs (`realm.guildPeace`, used in
  `warPurse` and `dutyFor`). A shrewd, wise, just or generous ruler favours them (and takes bribes); a greedy or
  tyrannical one, or a broke crown, squeezes them; a tyrant, paranoid or proud ruler may crush one that grows strong
  (the town gets `s.market` 0.8 and no guild for 25 years). A pious ruler of a strong faith may hold a heresy trial.
- Slavery law (`realm.slavery`): `banned`, `tolerated` or `state`, from `slaverChance` (people and ruler). A new ruler may
  move it one step with chance 0.3; otherwise custom holds. Abolition frees the held by 30% a year.
- Lots (`sim.slaves`): `finance.enslave` takes people out of a town and makes a lot held by the captor, with a small bounty.
  Each year a lot loses people to death, escape (back to the home realm if possible) and freedom by custom, may be
  ransomed by its home realm, and may be sold to a realm on a route that allows slavery and needs labour (road losses
  are recorded). Merfolk captives are not sold inland and the undead are never taken. Held people pay the crown a little.
- Revolts (`sim.revolts`): `pressure()` adds eight conditions with weights (outnumber 0.20, crowded 0.12, terrain 0.10,
  fresh captives 0.14, owners far away or at war 0.08, divided ruling class 0.12, distress 0.14, leader 0.10), plus a
  little for state-run law, a cruel ruler and thin garrisons. The yearly chance per lot of 120 or more is 0.0012 + 0.075 x P^2.
  Kinds: Mamluk (state-run law, 300 or more, weak throne), Palmares (much wild country), Zanj (450 or more and high
  pressure in a weak realm), otherwise Spartacus. Rebels recruit from other bondsmen and the town's poor, never from nothing.
- Conservation: `people(sim)` counts townsfolk, lots and rebels; `sim.slaveLeak` is the yearly drift after known deaths. It stays 0.
- Interface: `src/ui/trade.js` gives the realm card, town card and journal matters; the "Trade routes" layer
  (`line-trade`, off by default) draws `sim.routes` by volume; the guide has a "Goods, trade and slavery" section;
  event category `trade` ("Trade & slavery"); journal group "Revolts".
- Test hooks: `sim.tradeLedger` (moved, lost, received, smuggled per year), `sim.slaveTally`, `sim.revoltLog`.

## How stage 9 works (v1.9, `src/sim/crafts.js` and `src/sim/mages.js`)
All numbers are tuning choices.
- `realm.focus` is three shares adding to 1 (technology, faith, magic); `realm.mastery` is 0-100 for each.
  `level(realm, k)` gives mastery as 0-1 and is what other modules read. The dead have none.
- `target()` builds the pull from the people (`RACE_PULL`), ore, towns, trade, zeal, hardship, mana, mages,
  the god's domain and the ruler (`pt`, `pf`, `pm` in `traits.js`, through `temperOf`), then sharpens it
  (power 1.6). Focus moves 7% of the way each year. A swing within ten years adds unrest.
- Technology and faith mastery grow by focus and feeding, toward 100, and decay faster when focus is under a
  third. Magic mastery has a ceiling set by living mages, apprentices and mana nodes (`loreCap`).
- Crises start above 48 mastery (38 for magic), likelier the higher it is, at most one per corner per 70 years.
- `grace(sim, realm, domain)` replaces the old yes-or-no blessing: 0 without that god, else 0.5 + faith level.
- Mages are characters with `ch.mage`; `sim.mages` lists the living. `year()` handles deaths, training,
  ambition and workings; `replenish()` at the end of the tick keeps at least 3 great mages. A pupil's chance
  of becoming great falls as the number of great mages rises, and none can pass 8.
- `summon()` finds a mage within 45 days of travel who has not acted this year (battles and beast hunts).
  `mageAid()` in `war.js` turns one into battle strength.
- Test hook: `sim.forceCorner = 0 | 1 | 2` holds every realm at 80% in one corner.
- For stage 10: `output(sim, s)` gives `{ land, workers, tech, faith, magic, total }`, stored as `s.output`.
  Heresy trials need guilds. Material costs of technology need goods.
- For stage 14: `sim.relics` lists seats where learning was lost (`settlement`, `corner`, `level`, `year`).

## How stage 8 works (v1.8, `src/sim/finance.js`)
- Every crown moves through `earn(sim, realm, kind, v)` or `spend(sim, realm, kind, v)`, which keep the year's
  ledger in `realm.book` (`in`, `out`, `unpaid`). `spend` borrows what the coffers lack while lenders allow
  (`creditLimit`: about three years of revenue, scaled by legitimacy; none for 30 years after a default).
- `budget` runs early each year (before `settle.economy`): prices, taxes, trade, then upkeep (pay, war chest,
  ships, posts and forts, court, interest). Unpaid bills set `realm.broke`: soldiers desert (`realm.levy` falls),
  stability, legitimacy and war weariness suffer, and public works decay.
- The ruler's way with money is two numbers: `prudence` (wisdom and thrift; careful to reckless) and
  `lavishness` (generosity and vanity; stingy to lavish). Careful courts change taxes early and by one step,
  keep a reserve, repay debts and weigh the war chest before declaring (`warPurse`). Careless ones act only
  once the coffers are bare and then raise taxes by one or two steps.
- `realm.tax` is 0-3 (light, fair, heavy, crushing): it scales revenue and adds unrest and granary losses each
  year; it also raises the spark of an uprising in `realms.internalPolitics`.
- `realm.levy` multiplies `soldiersOf`: about 1 in peace, up to 1.35 at war, down to 0.4 when soldiers desert.
- Public works (`s.works`, 0-5) raise a town's food capacity and tax by 4% each.
- Plunder (`plunder`), slave sales (`enslave`), captives held for ransom (`capture`, `sim.captives`) and
  raiders in disguise (`brigands`, cause of war `brigands`) are the dark incomes. Stage 10 (slavery) can read
  `realm.enslaved` and `sim.slavesSold`; stage 11 (bandits, pirates, mercenaries) can build on `brigands` and
  the `mercs`/`hire` ledger lines.
- Old fixed sums elsewhere (legends, beasts, expeditions) still change `treasury` directly; they show in the
  treasury but not in the ledger.

## How stage 5 works (v1.5, `src/sim/frontiers.js`)
- Claims: most peoples stake claims, restless ones more often. A claim sends pioneers and a small escort from a town to raise a frontier post. Open ground is sought first; now and then a village is laid out inside the borders instead. Soil weighs most in choosing ground; minerals draw dwarves, gnomes, humans and some others.
- Posts: more pioneers follow each year, fewer if the post is poorly guarded or lately attacked. A post with 900 people that has stood 15 years takes root as a village.
- Garrisons: at each year's end every realm's army is shared among its places, and in wartime 30% is held back as the field army. Garrisons plus field army always equal the army. Each place needs a number of soldiers that depends on its size, kind, distance from the capital and where it stands (heartland, wild frontier, post, border, hostile border).
- Over-stretch: soldiers needed divided by soldiers at home. Over-stretched realms claim less (bold rulers less so) and their thin places are picked for raids.
- Marching: armies muster where soldiers are and draw them from nearby garrisons, which stay thinner until the next year's sharing out.
- Dangers: monster raids from dens, raids on thinly guarded borders, and border clashes without war near young settlements. A clash needs a route to the place and leaves a grievance.
- Rulers: the `settle`, `war` and `bold` parts of a ruler's temper steer claims and clashes.
- The same seed grows the same land as 1.4, but history differs.

### Modelling choices
- Posts, garrison needs, the 30% field army, the 900 people and 15 years to take root are game tuning, not historical figures.
- Soldiers return to the yearly sharing out; there is no multi-year march or recovery of a single garrison.
- Mines add to how many people nearby towns can feed (except for elves and fae).
- Villages founded inside a realm's own borders need no post.

### Measured effect
Five worlds, 400 years, raids per 1,000 place-years: realms with soldiers to spare suffered 1.1 raids by soldiers and 0.1 by monsters; over-stretched realms 3.9 and 2.6. This is a comparison, not a controlled trial: realms on hostile borders need more soldiers and also attract raiders. Claimed ground had a farm value of 0.57 against 0.40 for ordinary ground nearby. About three realms in four that lived 60 years or more claimed open land (five worlds, 500 years); about 8% of claims were chiefly for mines. About 12 posts stand in a world at any one time.

## How stage 4 works (v1.4)
- Each head of state holds up to five of 36 traits (10 good, 8 mixed, 18 bad), one of 8 beliefs and one of 8 dispositions. The data is in `src/sim/traits.js`.
- Together these make a "temper": multipliers and bonuses read by war, diplomacy, trade, settlement, forts, great works, monster hunts, income, corruption, stability, legitimacy and unrest. Traits also shift the seven talents (martial, wisdom, ambition and so on).
- The disposition is the state machine: it changes with events, character and chance (steady, warlike, guarded, devout, builder, revel, purge, broken).
- Traits change with age and events, at most one a year. Strain rises with defeats, disasters, plots, grief and acting against one's nature; at 100 the ruler breaks down.
- Rulers make personal decisions (15 kinds) at most once in six years, weighted by character and not by what is best. They may also refuse a war.
- War motives come from character: scorn for another people, bloodlust, envy, honour, insecurity, dreams, rescuing a neighbour, or the belief that conquest will save their own realm. Rash wars note that captains advised against them.
- Nicknames (54, six ranks) are earned from deeds, some only after death or removal. About one ruler in ten gets one, and it replaces the house name.
- Forced abdication needs a heavy load of crippling traits, and is likelier when legitimacy and stability are low. Outcomes: a council rules in the ruler's name, abdication under pressure, deposition by force (death, prison, or flight and civil war), or the ruler crushes the plot.
- Children rule through regents.
- The same seed grows the same land as 1.3, but history differs.

### Modelling choices
- Forced abdication applies to hereditary realms and theocracies. Trial-by-strength realms are left for stage 6. Other elected offices are simply renewed less often for a faulty holder.
- Undead rulers have traits that never change.
- Only heads of state have traits.
- "Invade to save" covers both saving the other people and saving one's own realm.
- The trait asked for as "racist" carries that label (its key in code is `bigot`).

### Measured effect
Wars per 1,000 realm-years in test worlds where every ruler is given the same traits and belief: no traits 16, bloodthirsty and brave 38, timid and merciful 4, idealist 24, racist 36. Diligent and wise rulers started more than twice as many great works, and about twice as many towns, as rulers with no traits. These are results of this game's tuning.

Research used: [stress and traits in Crusader Kings III](https://www.pcgamer.com/crusader-kings-3s-best-feature-is-that-you-can-get-so-stressed-out-you-die), [the "useless king" and rule by others](https://blog.oup.com/2017/05/simple-minded-ruler-medieval-solution/), [the deposition of Edward II](https://en.wikipedia.org/wiki/Parliament_of_1327) (first part only), [how much rulers' ability matters](https://www.nber.org/digest/202102/do-leaders-matter-historical-impact-european-monarchs). Rates and thresholds are game tuning, not historical figures.

## How stage 3 works (v1.3)
- Each people keeps its own sound. Given, house and place names are hand-written lists plus combinations of parts (`src/core/namepools.js`). A name belongs to men or to women within a people, never both.
- Added per people: at least 137 names for each sex, 120 house names and 970 place names. Added overall: about 1,000 god names, 112 god titles, 2,600 faith names, 193 ruler titles, 112 descriptive place words, and many realm name shapes (`src/sim/realmnames.js`).
- About two realms in five use the plain title of their government (King, Chieftain). The rest keep their own style for life (Kaisar, Great Khatun), which follows a change of government.
- Regnal numbers are counted per realm and name, for hereditary crowns and theocracies only (a modelling choice). The first of a name shows "I" only once a second reigns.
- A drawn mars or venus mark follows rulers' names in cards, lists, records, summaries and news.

## How stage 2 works (v1.2)
- Chronicle has three views: Journal (latest news plus ongoing wars, threats, troubled courts and wonders being built; cards can be pinned and realms followed), All records (12 per page, picked by century, decade, year, search or kind), and Summaries (whole story, centuries, decades, with turning points).
- Realm, town, beast, den and war histories show a short preview, then "Read older entries" opens all of them.
- Dictionary is plain data in `src/ui/dictionary.js` (271 entries in v1.5), shown in the Guide tab and used by tooltips. New stages add entries there; `test/guide.mjs` checks coverage.
- Tooltips cover markers, names, buttons, terms, map lines, rivers, borders and terrain; press and hold on touch screens.
- Inspired by Victoria 3's journal entries. Only the announcement summary was consulted: [Dev Diary 31](https://forum.paradoxplaza.com/forum/developer-diary/victoria-3-dev-diary-31-journal-entries.1508059/post-28039462), [AltChar](https://www.altchar.com/game-news/vic-3-journal-entry-mechanic-will-add-replace-the-usual-event-pop-ups-aXjGR7X4I17i).

## How stage 1 works (`src/sim/logistics.js`)
- Travel network of 40 km blocks that keeps straits and isthmuses; each people has its own pace per terrain.
- About 20 km a day on easy ground; sailing is fast but needs time to gather ships.
- A campaign has a time limit (ordinary war 75 days, hordes 110, crusades 160, undead 240, raids 32).
- The number of soldiers that arrive depends on forage, treasury, days beyond two weeks of carried food, terrain harshness and ship capacity (14 soldiers per ship).
- Fleets are built from port population and money. Enemy fleets can block a landing with a sea battle.
- Sea folk can attack coasts but fight at reduced strength and cannot go far inland. Of the land peoples only lizardfolk, gnomes and fae, with a navy, can assault shallow undersea towns.
- Allies join only if they can arrive; those who cannot are listed with the reason and are not blamed.
- Treaties, marriages, alliances, colonies, monster hunts and crusades are all limited by travel time.
- Selecting an event draws the route on the map.

Research used: [ACOUP on marching and supply](https://acoup.blog/2022/08/12/collections-logistics-how-did-they-do-it-part-iii-on-the-move/), [Hundred Years War logistics](https://www.macs.hw.ac.uk/~hwloidl/hundredyearswar.com/Books/History/Logistic.htm), [English Heritage on the 1066 fleet](https://www.english-heritage.org.uk/learn/histories/1066-and-the-norman-conquest/how-to-organise-a-norman-invasion-fleet/), [feudal service](https://warhistory.org/de/article/feudalism-and-military-history). Day limits and capacities are game tuning, not historical figures.

## Build and test
- `npm i three@0.169.0 esbuild@0.23.1`, then `node build.mjs` -> `dist/chronicle-atlas.html` (and a `-standalone.html`)
- `node test/frontiers.mjs` (garrisons add up; over-stretched realms raided more; claims favour good land; clashes; about 4 minutes)
- `node test/rulers.mjs` (different rulers choose differently; court invariants; about 4 minutes)
- `node test/balance.mjs [seeds] [years]` (pace of history over several worlds)
- `node test/guide.mjs` (dictionary coverage, every record reachable, summaries, tooltips)
- `node test/names.mjs` (name pool counts, regnal numbering)
- `node test/peoples.mjs [seeds] [years]` (age groups, racism, minorities, growth by lifespan and brood)
- `node test/craft.mjs [years] [seeds]` (forced-corner worlds differ; 3 to 8 great mages; every crisis occurs; about 6 minutes)
- `node test/economy.mjs [seeds] [years]` (the purse follows the ruler; every new income occurs; about 2 minutes)
- `node test/apex.mjs [seeds] [years]` (reports before hunts, growth past potential, rampages nearest first, revenge, deals, provocations, the ten new kinds; about 3 minutes for three worlds of 500 years)
- `node test/lawless.mjs [seeds] [years]` (desertion, bandits, pirates, patrols, captives, hired swords, escorts, titles, founding; about 4 minutes for three worlds of 500 years)
- `node test/trade.mjs [seeds] [years]` (goods, trade, tariffs, grain, guilds, slavery, revolts; about 3 minutes)
- `node test/cohesion.mjs [seeds] [years]` (pieces partition each realm, roads, river speed, unrest, link and enclave wars, determinism; about 2 minutes)
- `node test/reach.mjs` (no event links peoples who cannot reach each other)
- `node test/run.mjs <seeds> <years>` (stability), `node test/audit.mjs [seeds] [years] [--quiet]` (event details; causes of war, succession paths and late-war balance; about 4 minutes)
- `node test/frontiers.cjs [phone]`, `node test/court.cjs [phone]`, `node test/journal.cjs [phone]`, `node test/people.cjs [phone]`, `node test/ui.cjs [phone]`, `node test/mouse.cjs` (browser tests, need Playwright)

## Layout
- `src/core` seeded RNG, names
- `src/gen` world generation: 512 x 320 cells, 10 km each
- `src/sim` yearly simulation: realms, rulers and traits, war, diplomacy, logistics, religion, nature, monsters, undead, legends, settlements, frontiers and garrisons, the economy, causes of war, rule by strength (gatherings, elders, challenges), the nature of peoples and age groups, technology, faith and magic, mages
- `src/render` three.js terrain shader, rivers, terrain symbols, icons, routes, street-level detail, ink overlay, camera
- `src/ui` top bar, layers, chronicle, summaries, dictionary, guide, tooltips, ruler marks and cards, realms, gods, census, detail cards

## Decisions
- The same seed always produces the same world and history within a version.
- Terrain is drawn per pixel, so it stays sharp from the whole world down to 1 km.
- Town streets, buildings and wayside landmarks are generated when viewed and do not affect the simulation.
- Roads, trails and ship lanes are pictures of connections; armies use the travel model instead. The dictionary says so.
- Court records are kept off the map unless switched on, so they do not crowd it.

## Known limits
- No save/load. A world is recovered by seed, then advancing to the same year. Followed realms are forgotten on reload.
- A town's yearly output is split into goods (stage 10), but goods do not yet feed technology costs beyond a small workshop surcharge when metals are short.
- Late worlds have fewer, larger realms, so the raw number of wars per century still falls; per living realm it now holds steady (stage 6).
- Wars of succession by marriage claim are rare (a few per world), because most heirless crowns pass to distant kin first.
- v1.4 writes about a quarter more records than 1.3 (9,700 against 7,800 per 500-year world in a five-world test).
- The yearly simulation is about 6% slower than 1.3 in the same test.
- v1.5 is about a third slower per simulated year than 1.4 (about 61 against 46 ms, three worlds, 400 years), mostly because there are more settlements. Its worlds end 500 years with about 11% more settlements, 14% more people and 6% more records (five worlds).
- Nearly all soldiers are posted on borders, frontiers, forts and cities; ordinary heartland places hold about 5%.
- Many places count as being on a hostile border, since any disliked neighbour within about 100 km makes one.
- The garrison counts on the map are off until switched on under Layers; zoomed out they can crowd.
- A person crowned in a second realm keeps the number from the first (rare).
- The original brief's sentence "toggle to color the map based on political area, biome, ..." was cut off. Modes provided: atlas, biome, political, peoples, faiths, elevation, temperature, rainfall, danger, population, technology/faith/magic.

## Ideas for later
Save/load, per-realm population charts, richer building art.

## Stage 13 (1.13): demon sovereign and calamities
- Separate RNG streams (`demonRng`, `calamityRng`) keep seeds deterministic. Sovereign birth is a fixed timer (year 100, then 100 years after each fall).
- Corruption chance = exposure x 0.0035 x evil factor x (1 - 0.45 x faith). Aftermath depth = years/40 + 0.35 evil - 0.3 good + 0.4 if willing.
- Calamities reuse the nature helpers (`ignite`, `strike`); a fire not contained grows through four sizes and then smokes.

## How stage 17 works
- `src/sim/wonders.js` has its own stream (`sim.wrng`). `GREAT` is the table of great wonders; `holds`, `births` and `room` are the hooks.
- A wonder's state comes from `statusOf`. Lost means its town died (restorable); destroyed is for good.
- `sim.relics` are recovered after 20 years by expedition (`recover`).
- Effect checks over 5 worlds: 30 years after completion, the temple holder's towns grew clearly more than in a run with the effect off.
  Realms holding the library averaged technology 69 against 45 and magic 27 against 15 (4 worlds, measured before the temple was strengthened; larger realms build it).
- Open: `test/legends.mjs` still misses its shared-name tolerance on seed 99, as in 1.15. Canals and skyships are not built.

## Stage 19 (v1.19): companions, romance, hero relations, retreat
- `src/sim/company.js`, run before the heroes each year; draws from `sim.demonRng`. State: `h.company`, `h.party`, `h.retreats`,
  `h.weakness`, `h.rest`, `sim.demon.pairs`, `c.companionOf`, `c.record`.
- Challenge: might x (1 + backing + companions (up to 10%) + party (up to 20%)) x (1 + 7% per weakness) x 1.03 (was 1.12).
- Flight chance follows nature (cautious 80%, avenger 12%), more with a friend near or a sweetheart; 3 years' rest after.
- Parties split below regard 12 or on a rare quarrel; party members end as victors if the leader wins.
- `test/demon.mjs` judges the nature check only with 5 or more heroes of both natures.
- Not done: tragedy cards and traits (stage 20), endings and corrupted victor (stage 21).

## v1.19.1: meetings, summits, shared assaults
- `src/sim/summit.js`. Summit: 40% a year when 2 or more walk, 7 years apart. Mean regard 14+ alliance (oath 10 years),
  -6+ pact (oath 5), lower divided; worst pair -35 or less may draw blood (15% death).
- Answer chance to the throne: party or sworn 95%, friend 85%, rival or stranger 45%, enemy 8%; each adds up to 0.16 x might ratio (cap 50%).

## v1.19.4: harems
- In `src/sim/company.js` (`heartsYear`, `h.hearts`, `h.harem`). Many hearts: romancer or charisma 0.66+ (heroes get +0.15).
- Sweethearts need love 55 and bond 45 (30 for many-hearted). Pair regard 35+ sworn, -25 or less rivals.
- Stage 21 can read `h.harem` for the harem ending.

## v1.20: tragedy cards
- Cards queue as omens and resolve at year's end, one per hero per year, each once. The face of the enemy resolves at once.
- Automatic answers keep one history per seed.

## v1.21: endings, succession by corruption, the world's reaction
- A beaten hero who would die is taken alive 35% of the time. Living captives are released when a sovereign truly falls.
- Lure of a surviving victor: 0.17 x nature x belief x traits + 1.5% per doubt (up to 10), kept within 4% to 90%.
- The news reaches a court after 1 year plus 1 per 600 km; proof is never earlier than the second year.
- Window of weakness: 80% might for 4 years, heroes dare 0.1 sooner. Distrust: 30 years.
- Way back, per redeemer and year after the third: 0.4%, +0.6% for a sweetheart, +0.004% per point of bond.

## Stage 23: assassins and redemption (v1.23)
- `src/sim/assassins.js`. Heard: fame 3+, 2 years after calling plus 1 per 600 km. Yearly chance 0.3 x sin, 3-7 years apart.
- Foil: 0.44 + companions (to 0.25) + might ratio (to 0.2) + paranoid, cautious, named sin; clamp 0.2-0.92.
- Failed defence weights: slain 0.3, companion shields 0.35, bought (Greed) 0.45, wounded 0.45.
- 1.23.1: foil is now 0.34 + companions (to 0.2) + might ratio (to 0.15), clamp 0.2-0.85; slain weight 0.4.
- Save: 0.1 x traits and nature, kept within 1% to 35%, only for corrupted assassins. Seducers and all others are adults.

## Stage 22: sins (v1.22)
- War window 20-50 years; guards 3, a fallen one returns after 12 years at the castle. Duel win chance 0.45 + 1.3 x (ratio - 1), kept in 5%-85%, zero without allies and backing. Throne edge 1.1.
- Backing: a free allied realm, or a god-believing hero whose home realm is free.

## Stage 24: the demon dynasty (`src/sim/dynasty.js`)
- Consorts from year 1 of a war; births from year 3, paced so a long war nears the lifetime total.
- Named people of the dynasty are always 18 or more; younger children exist only as counted cohorts. Their peoples are
  those whose own grown age is 18 or less.
- Counted children add to the sovereign's might when ready (5 each for Lust, 40 otherwise); a named one adds 220.
- Disguise: at most 3 a war. The child joins the hero's company (`m.child`) and skips ordinary betrayal rules.
- The aftermath is spread over a few years so a hero's own ending is settled first.

## Voice (v1.24.3)
- Why: the records were accurate and flat. The reader could not feel the raid behind the war.
- Shape of a story: lead (narration by the size of the event) + the dry record + up to two spoken lines. The speakers are
  named with their place in the world ("A farmer of Hartefield", "The Archduchess") and speak for their own side.
- Two points of view: families with two sides (battle, raid, war, peace, hostile diplomacy, unrest) give one line to the actor
  (victor, raider, demander) and one to the victim (vanquished, raided, payer, crown). `sides()` decides who is who: the hints
  passed to `sim.log()` first, then the order of `e.realms`, with the insulted and the demander swapped for insults and refusals.
- Size: 0 small, 1 notable, 2 grave, 3 epic. From deaths in the text, army size for battles, and `importance`. Quiet families
  (gossip, boons, markets, faith, settlements) are held down unless the record is very important.
- Temper: the first of the ruler's traits that has a temper decides it. Wrathful, bloodthirsty, tyrant, cruel, proud, brave:
  fury; merciful, timid, melancholic, pious, idealist, generous: soft; the rest, and unknown: cold.
- Variety: own lines first (a record's own kind counts double), then reactions built from `TEMPLATES` by the feeling of one
  of its own lines (a raider's pride stays pride, not joy). More templates the fewer own lines a kind has. A window of recent
  lines per family, and a window of the last 14 heard for each kind, make a repeat rare.
- Choice: a hash of the world seed, the record's number and the pool's key. No simulation random numbers are used.
- Known limits: templates read best for events already past, so war declarations use only own lines; a war's cause event is
  sometimes an older, different quarrel (playtest v1.24, B1), so only a raid by the foe on the actor names a town.

### Personal voices (v1.24.4)
Tags after the role pick who may speak: `ruler.<temper|trait|mood|creed|strained|old|young>`, `hero.<nature|belief|trait|situation|renowned|novice|alone|allied>`, `sovereign.<sin>`. All tags must match; more tags = more weight. Add lines to `src/sim/voice-lines.js` (bottom section). Hero records find their hero by name in the title; sovereign lines use `sim.demon.sovereign`. Next: servants/children by name, god and faith voices, lines that remember a realm's past.

### Strict voices (v1.24.5)
A kind with `strict: true` never borrows words: no templates, no generic leads. Hero records are routed by `heroKind()` in voice.js (by outcome, not by cast). `SUB_VALENCE` marks kinds glad or grim; VALENCE sets (pos, neg, grim) filter tagged lines and template tones. Add lines with a tone that fits the whole event, since a line the event cannot hold is dropped.

### Servants and heirs (v1.24.6)
The record's own named servant speaks via the `named` role (`named.<sin>`; the name comes from the title in voice.js). Next: god and faith voices, lines that remember a realm's past.

### Gods, faith and memory (v1.24.7)
Faith kinds are `faith:<festival|mission|martyr|schism|adopt|purge|miracle>`; `{god}` and `{faith}` come from the religion named in the title. Memory is `recallStep()` in voice.js: it keeps the last years of each place and each pair of realms, and returns a kind (`recall:again-near|again-grim|again-glad|rivalry|long-war|old-realm`) with a chance of being heard. Add lines to the matching `recall:*` set in voice-lines.js. Next ideas: memory for rulers and heroes, a plain-records switch in the chronicle UI.

### Plain switch and people's memory (v1.24.8)
The UI reads event text through `said(e)` in src/ui/view.js (voiced text, or `plain` when the switch is on). New memory kinds in voice.js `recallStep()`: `hero-return`, `crown-shaken`, `ruler-again`. Next ideas: memory for gods and creeds, a voice for the census and trade panels.


### The making of the world (v1.25)
`initMyth(sim)` runs right after `initFaith`, with `new RNG('myth:'+seed)`; `year(sim)` runs after `religion.faith` and may make a false god true (needs more than 12% of the world's followers for 100 years, then 3% a year, after year 150). Nothing in it touches `sim.rng`; `test/myth.mjs` counts the draws. Chapters are templates in `MOTIFS` by motif and slot, filled with gods cast by role (`ROLES`: deep, maker, breath, light, end, strife, heart). A people's version re-fills the same template with gods swapped (credit, blame) or replaces the chapter text (omit, kin, ending). To add a motif: add a block to `MOTIFS` (five slots) and list it in the frames that may use it. To add a bend: add it to `BENDS` and handle it in the version loop. False gods are `g.real === false`; always test with `=== false`, since older code and test worlds have no `real` field.

## Stage 26: holy places and relics (`src/sim/holy.js`)
- Sites come from `sim.feat.pois`; the god is picked from the domain pool 55% of the time. `claimSet(sim, site)` is cached per year in `site._c` and is also used by the shrine cause of war.
- First pass of `refreshHolders` is silent (`site.seen`) so the world starts without invented shrine losses.
- Relic holder is `{t:'site'|'realm'|'band'|'lost'}`; a relic that is ended (destroyed) keeps its card. Fakes are never marked in the default view.
- Never draw from `sim.rng` here; copy any module-level list before `rng.shuffle`.
- Tuning: pilgrims = faithful * 0.004 per year, pay 0.6 or 0.25 per pilgrim; a great pilgrimage every 8-20 years.

## Stage 27: the notable tier (`src/sim/folk.js`)
- People live in `sim.folk.people`, not `sim.chars`, so ids of rulers and heroes do not move. Link kind is `folk` (`person` already means a character).
- `stateOf` computes age and death without storing; posts (`heads`, site keepers, order masters) call `settle` to record it.
- Sentences are added to an existing record with `addToEvent`, which must edit `plain` and `text` together (the voice wraps the plain text; `test/voice.mjs` checks this).
- Effects are small: `priestFactor` (0.88-1.2) on pilgrim numbers, `guardFactor` (0.35) on theft chance. Neither changes how many random numbers holy.js draws.

## Stage 28: rites, omens, taboos (`src/sim/rites.js`)
- One rite per god by domain, held per faith (not per realm) at the realm of the high priest's town, so the record count stays near 1 in 40 of all events.
- Omens are graded, not causal: `OMENS[kind].test` looks at war starts, ruler count, famine and plague memory after the omen's year. Hit rate is about one in four; do not tune it up by making omens causal.
- Voice recall for an opening omen reads the faith's last settled omen (`omen-proved` or `omen-empty`).
- Priests are made through `folk.officiantOf` (role `priest`); a disgraced one is replaced at the next rite.

## Stage 29: heretics and prophets (`src/sim/creed.js`)
- A heresy record has a person, never a bare die roll. Founding a faith swaps `sim.rng` for the creed stream around `makeReligion` and restores it in `finally`, so the history stream is untouched.
- Old schisms and conversions are given people after the fact (`founderOf`, `missionary`); the voice recall for a split reads `rel.lastSchism`, which must be set after `sim.log` (the voice runs inside the log call).
- `trade.js` already uses `sub: 'heresy'` for guilds under `cat: 'trade'`; religion records use the same sub under `cat: 'religion'`, so filter by both.

## Stage 30: ties between notables (`src/sim/ties.js`)
- Ties are records between folk people, never a second kind of person. `person()` takes a `house` so relatives share a family name; kin links are always written in both directions.
- The ties feed existing readers instead of new ones: `grievance(..., 'insult', event)` for the war code, `unrest` on the two towns for uprisings, `disgraced` for `creed.embitter`, `addOpinion` for marriages and repaid debts. `causes.js` imports `feudBetween` and adds a `feud` motive for an active feud with a killing in the last 40 years.
- Feuds must keep a living relative on each side (`ensureKin`), else the victim is the principal and the feud dies in a year; a first version had cross-realm feuds ending after one killing.
- The voice classifier maps `sub: 'tie'` to six faith families by title words (weds, duel, killed in a blood feud, reconciled or peace, shelters, else broken faith). A new title wording needs its regex updated.



## Stage 31: demon cults (`src/sim/cults.js`)
- The older `sim.demon.cults` (a dead sovereign's general) is unchanged; `sim.cults` is the folk-based system and runs with or without a sovereign. Both use `cat` and `sub: 'cult'` but under different cats (`demon` and `religion`).
- Cult records link to folk people (leader `p.cult`, members `{id, why, year}`); ending a cult clears `p.cult`. Reasons are read from a person's `kin`, `disgraced`, `exile` and `ties` (stage 30).
- `realm.cultRule` marks a ruling cult; `cultRuling(sim, D)` returns it only once the rule is open, which is when `causes.js` offers the `cultwar` motive.
- The voice classifier maps `sub: 'cult'` to six faith families by title words (gathers, joins, exposed or shelters, crushed or scatters, overthrown, else rule). New title wording needs its regex updated.
\n

## Stage 32: saints and the dead (`src/sim/saints.js`)
- Candidates are people already in `sim.folk.people`; each death is weighed once (`p._weighed`) so cost stays flat. Dormant people are settled when a saint is made.
- `c.folk` marks a folk saint (a burned heretic whose followers never founded a faith): venerated, never canonized. `shrineHeldBy` gives `causes.js` the shrine war cause for a held or lost shrine (`c.lost`).
- Saints are not entries in `sim.holy.relics`: a bones relic there would take part in the theft and fake-exposure rules, which assume a god made the relic.
- The voice classifier maps `sub: 'saint'` to six faith families by title words (venerated, miracle, named a saint, feast, ascends, else lost). A feast title must contain the years since death, which the `saint-years` recall reads from the field of that name.

## Stage 33: prophecies and sacred beasts (`src/sim/prophecy.js`)
- Prophecies use `sub: 'prophecy'` and sacred beasts `sub: 'sacred'`, both under `cat: 'religion'`; the older stage 29 visions keep `sub: 'prophet'`. A person's `prophet` and `doubts` fields hold a prophecy id while it is pending; `prophecies` counts the true ones, which `saints.js` reads.
- `shielded(sim, b, realm)` is called from `apex.hunters` and counts a withheld hunt in `tally.shielded` each time it is asked, so the figure counts checks, not hunts.
- A true god's push is applied once, to realm stability and legitimacy only, never to a ruler directly, so a prophecy cannot kill anyone.
- The voice classifier maps prophecy titles to four families (foretells, comes true, comes to nothing, put to death) and sacred titles to two; a recall reads the faith's last judged prophecy within 40 years.


## Stage 34: outer gods and ages (`src/sim/outer.js`)
- Outer gods are not in `sim.gods`, so no true/false-god, blessing or relic rule touches them. They use `sub: 'outer'` events (`cat: 'religion'`); ages use `sub: 'age'`.
- `stir` rises 0 to 0.25 a year and 0.07 more with a cult; signs add 2 to 5. Sealing needs stir 40; odds grow with seers and a great mage and fall with a cult. Calamity at 100 lasts 12 to 20 years and ends with the god asleep again and a scar.
- Seers are notables (`seer` title, `p.sees`); `p.mad` takes a person out of sealing. Cult leaders carry `p.outer`. These cults are not in `sim.cults`.
- A turn of the age fires when the demon sovereign's id changes (age at least 20 years), at a calamity's first year, or after 220 years (or 140 with 0.4% a year). The recall reads the `Lasted` field of the turn event.

## Stage 35: depth review (`test/depth.mjs`)
- 'Named actor' counts events that appear in a notable's `history` (set by `folk.deed`), so rulers, heroes and mages are excluded by construction; battles and trade name realms and are not counted.
- A war, revolt or schism is 'tie-led' when a `sub: 'tie'` event is among its causes within two links; wars with a feud, cult or saint cause are counted separately.
- Relics are `sim.holy.relics` with `owners`; wonders and hero arms are not yet counted.
