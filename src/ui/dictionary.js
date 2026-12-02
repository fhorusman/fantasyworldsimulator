// Every symbol, line and word the atlas uses, in plain language.
// Pure data: later stages add entries here and the guide and tooltips pick them up.
//   what: what it is        game: what it means for the world's logic
//   icon: a marker drawn beside the entry    line: a line style drawn beside it
//   syms: painted symbols it explains         match: other labels on screen that mean the same
import { CATS, RACES } from '../sim/defs.js';
import { LIFESPAN, BODY, DIET, BROOD, natureLine } from '../sim/peoples.js';
import { TRAITS, CREEDS, MOODS } from '../sim/traits.js';
import { CAUSES } from '../sim/causes.js';
import { GATHER_EVERY } from '../sim/tribal.js';
import { TAXES } from '../sim/finance.js';
import { GOODS, DUTIES } from '../sim/trade.js';
import { LAWS, REVOLTS, CONDITIONS } from '../sim/slavery.js';
import { CORNERS, MIXES, RACE_PULL, CRISIS_FROM } from '../sim/crafts.js';
import { MIN_GREAT, MAX_GREAT, HOW_FAR } from '../sim/mages.js';
import { KINDS, WAGE, TITLES } from '../sim/lawless.js';

const badge = (sym, ring = '#6b5636', tint) => ({ t: 'badge', sym, ring, ...(tint ? { tint } : {}) });
const town = (tier, kind = 'town', color = '#b5432f') => ({ t: 'settlement', race: 'human', tier, kind, color });
const seal = (sym, color = '#a8271c') => ({ t: 'seal', sym, color });
const E = (id, term, what, game = '', extra = {}) => ({ id, term, what, game, ...extra });
const poi = (type, term, what, game = 'A named place from the world’s making. It has no rule of its own beyond the land it stands on.', ring = '#6b5636') => E(`poi-${type}`, term, what, game, { icon: badge(type, ring), syms: [type] });
const res = (kind, term, sym, what, game) => E(`res-${kind}`, term, what, game, { icon: badge(sym), syms: [sym] });
const beast = (kind, term, what, game = '') => E(`beast-${kind}`, term, what, `${game}${game ? ' ' : ''}A legendary beast: it raids settlements within its range, grows a hoard, and may be slain by a hero.`, { icon: badge(kind, '#8a1f14', '#b32a1a'), syms: [kind] });
const cat = (k, what, game = '', sym) => E(`cat-${k}`, CATS[k].label, what, game, { icon: seal(sym, CATS[k].color), syms: [sym] });
const omen = (sym, term, what, game, color = '#7a5a1e') => E(`sym-${sym}`, term, what, game, { icon: seal(sym, color), syms: [sym] });

const MINED = 'Mined by whoever rules the ground (not by elves, fae or undead). Each year of digging adds crowns to the treasury until the vein is empty. Dwarves dig fastest. Mining near elves or fae sours relations. A mineral deposit also makes a site more attractive to settle. A realm may stake a claim just to reach it, and mines let nearby towns feed more people.';
const GOOD = 'Makes a site a little more attractive to settle, and can appear among the goods a realm trades. It does not run out.';

// built from the same data the simulation uses, so the two cannot drift apart
const KIND = { good: 'A strength.', mixed: 'Neither good nor bad in itself.', bad: 'A failing.' };
const signed = (mods) => Object.entries(mods).map(([k, v]) => `${k} ${v > 0 ? 'up' : 'down'}`).join(', ');
const traitEntry = ([k, t]) => E(`tr-${k}`, t.label, `${KIND[t.kind]} ${t.what}`, `${t.effect}${Object.keys(t.mods).length ? ` Talents: ${signed(t.mods)}.` : ''}${t.cripple >= 1.4 ? ' A serious fault: it can cost a ruler the throne.' : ''}`);
const creedEntry = ([k, c]) => E(`creed-${k}`, `Belief: ${c.label}`, `“${c.motto}.” ${c.what}`, 'Weighs on the ruler’s choices alongside their traits. Great events can change it.');
const MOOD_EFFECT = { steady: 'Slightly steadier and less corrupt.', warlike: 'Far readier to declare war; builds and gives less.', guarded: 'Avoids war, raises walls and seeks allies.', devout: 'Sends missionaries and goes on pilgrimage.', builder: 'Starts more great works and settlements, at a cost in gold.', revel: 'Drains the treasury and lets corruption grow, but eases strain.', purge: 'Likely to execute or dismiss commanders; fewer allies, more unrest.', broken: 'Lasts at least three years: erratic, withdrawn and unsteady.' };
const moodEntry = ([k, m]) => E(`mood-${k}`, `Disposition: ${m.label}`, m.what, MOOD_EFFECT[k] || '');

export const SECTIONS = [
  { id: 'court', title: 'The character of rulers', entries: [
    E('character', 'Character of a ruler', 'Traits, one belief, a present disposition and seven talents make up each ruler.', 'These steer decisions on war, diplomacy, building and the treatment of subjects. Choices follow the ruler’s nature, so they are not always the wisest ones.', { match: ['character of the ruler', 'character', 'character of the attacker', 'character of the new ruler', 'character now'] }),
    E('disposition', 'Disposition', 'The state a ruler is in for some years: governing, warlike, on guard, devout, building, indulging, hunting traitors or broken.', 'It changes with the ruler’s traits, beliefs and the events of the reign.'),
    E('belief', 'Belief', 'What a ruler holds to be true above other things.', 'Shaped by the realm’s faith and the ruler’s nature.', { match: ['beliefs', 'old belief', 'new belief'] }),
    E('stress', 'Strain', 'How heavily the crown weighs on a ruler, 0 to 100.', 'Grows with defeats, calamities, the death of a child and acting against one’s own nature (a gentle ruler waging war). Eases with peace, victory and indulgence. At 100 the ruler breaks and picks up a way to cope, often a vice, and may die sooner.'),
    E('decision', 'Court decision', 'Something a ruler chose to do because of who they are: a purge, a feast, a new tax, a pardon and so on.', 'Recorded in the chronicle under Court with its effect.'),
    E('war-motive', 'Wars born of character', 'Some wars start from the ruler’s nature: thirst for blood, envy, wounded pride, scorn for another people, a dream, or the belief that conquest will save someone.', 'A would-be saviour may attack against bad odds. The record notes when advisers warned against a war.', { match: ['counsel'] }),
    E('epithet', 'Nickname', 'A name earned by deeds or faults, such as “the Great” or “the Unready”. It takes the place of the house name.', 'Only some rulers earn one, a few after the reign is over. A greater name may replace a lesser one.', { match: ['nickname', 'known from now as', 'earned by'] }),
    E('abdication', 'Forced abdication', 'The lords of a crown or theocracy demand that a ruler with crippling faults give up the throne.', 'Likelier when the realm is unstable, defeated or doubts the ruler. The ruler may yield, be dragged from the throne, escape and start a civil war, or crush the plotters. Tribes led by strength use the challenge instead, and elected offices do not use it; electors are simply slower to renew a faulty ruler.', { match: ['abdication', 'complaint', 'deposed'] }),
    E('council', 'Council rule', 'A council governs in the name of a ruler who is unable to rule and has no grown heir.', 'The ruler’s own character stops steering the realm until their death.', { match: ['under a council'] }),
  ] },
  { id: 'traits', title: 'Traits of rulers', entries: Object.entries(TRAITS).map(traitEntry) },
  { id: 'beliefs', title: 'Beliefs and dispositions', entries: [...Object.entries(CREEDS).map(creedEntry), ...Object.entries(MOODS).map(moodEntry)] },

  { id: 'places', title: 'Settlements', entries: [
    E('set-capital', 'Capital', 'The seat of a realm’s ruler.', 'Feeds far more people than an ordinary town. A settlement more than 15 days’ travel from it grows restless. Taking an enemy’s capital counts heavily towards winning a war.', { icon: town(3, 'capital'), group: 'capitals', match: ['capitals'] }),
    E('set-city', 'City', 'A settlement of 12,000 people or more. Each people has its own word for it, such as a dwarven Great Hold.', 'Large settlements pay more tax and raise more soldiers.', { icon: town(3), group: 'cities', match: ['cities'] }),
    E('set-town', 'Town', 'A settlement of 2,600 to 12,000 people.', 'Tax and soldiers come from its people. Roads link it to its neighbours.', { icon: town(2), group: 'towns', match: ['towns'] }),
    E('set-village', 'Village or hamlet', 'A village holds 500 to 2,600 people; a hamlet fewer than 500.', 'Grows while the land can feed it and may become a town. The smallest places only show when you zoom in.', { icon: town(0), group: 'villages', match: ['villages & hamlets', 'village', 'hamlet'] }),
    E('set-fort', 'Fortress', 'A stronghold built to guard land. Dwarves call it a Bastion, orcs a War Fort, elves a Ward-Tower.', 'Feeds few people, but its walls make it hard to storm, and a large garrison is posted there.', { icon: town(1, 'fort'), group: 'forts', match: ['forts'] }),
    E('set-post', 'Frontier post', 'A stockade, a watch tower and the tents of pioneers on newly claimed ground. Each people has its own word for it, such as a dwarven Prospect Camp.', 'More pioneers follow each year if the way is safe. A post that reaches 900 people after at least 15 years takes root and becomes a village. Until then it is easy to burn, overrun or seize.', { icon: town(0, 'post'), group: 'posts', match: ['frontier posts', 'prospect camp', 'outrider camp', 'wayglade', 'outer ring', 'far roost', 'reef outpost', 'stilt outpost', 'survey camp', 'far camp', 'new frontier post'] }),
    E('set-ruin', 'Ruins', 'What is left of a settlement that was sacked, starved, cursed or abandoned.', 'Holds no one and pays nothing. Colonists may resettle it later.', { icon: town(2, 'ruin', '#777'), group: 'ruins', match: ['ruins'] }),
    E('sym-camp', 'Tent beside a settlement', 'This place suffered harm this year: battle, raid, disaster or monster.', 'Damage lowers the harvest and eases over the following years.', { icon: badge('camp'), syms: ['camp'] }),
    E('cluster', 'Number badge (+3)', 'Several markers sit too close to draw one by one.', 'Click the badge to list them, or zoom in to separate them.'),
    E('harbour', 'Harbour', 'A coastal settlement with docks.', 'Harbours build the realm’s ships and feed a little more than inland towns.'),
    E('population', 'Population', 'The number of living people.', 'The source of tax and soldiers. A settlement grows while its food exceeds its mouths, and starves in bad years once its stores are gone.', { match: ['people', 'souls'] }),
    E('unrest', 'Unrest', 'How angry the people of a settlement are, from 0 to 100.', 'Rises with famine, distance from the capital, a foreign faith and war damage. Angry towns can rise in revolt and form their own realm.'),
    E('food', 'Food stores', 'Grain put by in good years.', 'Spent first when a harvest fails, so a full store can prevent a famine.'),
    E('damage', 'Damage', 'Harm to buildings and fields.', 'Lowers the harvest; roughly half heals each year.'),
  ] },

  { id: 'frontiers', title: 'Frontiers and garrisons', entries: [
    E('claim', 'Claim', 'A realm staking its right to open ground by sending pioneers to raise a frontier post.', 'Nearly every people claims land nearby, restless peoples most often. Good soil counts for most; ore, gems and other minerals draw diggers such as dwarves. A realm that cannot guard what it already holds claims less, unless its ruler is bold.', { icon: town(0, 'post'), match: ['claimed for', 'staking claims', 'set out from'] }),
    E('pioneers', 'Pioneers', 'People who leave an older town to live on claimed ground.', 'They are counted out of the town they leave. More follow each year while the post is guarded; raids frighten them off for a while.', { match: ['pioneers who came', 'years as a post', 'takes root', 'took root', 'escort'] }),
    E('garrison', 'Garrison', 'The soldiers stationed in a town, fortress or frontier post.', 'Every soldier of a realm is either in a garrison or with the field army. The army is shared out again each year, forts, capitals and troubled borders first. Garrisons defend against raids and monsters, and armies march from where soldiers are stationed.', { match: ['garrisons', 'soldiers on watch', 'stationed there', 'army posted', 'soldiers left on watch', 'raiders drawn from', 'marched from', 'in garrison'] }),
    E('layer-garrisons', 'Garrison counts', 'A small shield and number under each settlement on the map.', 'Green is held well enough, amber is thin and red is barely held. Off until switched on under Layers.'),
    E('field-army', 'Field army', 'Soldiers who march with the banners rather than guard a town.', 'A realm at war holds back about three soldiers in ten for the field. Marches use them first, then draw on garrisons near the target, which stay thinner for the rest of the year.', { match: ['in the field'] }),
    E('militia', 'Militia', 'Townsfolk who snatch up arms when their own home is attacked.', 'They fight beside the garrison and are not counted in the army.'),
    E('watch', 'Watch', 'How well a place is guarded: its garrison compared with the soldiers it needs to feel safe.', 'Well held, held, thinly held or barely held. Raiders and monsters pick on thinly held places.', { match: ['well held', 'held', 'thinly held', 'barely held', 'soldiers needed', 'thinly held places', 'places short of soldiers'] }),
    E('stand', 'Where a place stands', 'Heartland, wild frontier, frontier post, border or hostile border, judged from the land within about 100 km.', 'Places facing another realm, monster country or a foe need more soldiers than those deep inside their own lands.', { match: ['stands', 'heartland', 'wild frontier', 'border', 'hostile border', 'cities of the interior'] }),
    E('stretch', 'Over-stretched', 'A realm whose places together need more soldiers than it can post.', 'Over-stretched realms are raided far more often, by soldiers and monsters alike. This risk is what holds expansion in check. From best to worst: soldiers to spare, fully committed, over-stretched, badly over-stretched.', { match: ['frontiers', 'soldiers to spare', 'fully committed', 'badly over-stretched', 'army stretch', 'realms stretched thin'] }),
    E('clash', 'Border clash', 'Fighting between two realms over ground both are reaching for, without a declaration of war.', 'Happens near young settlements. The weaker side may be driven off its fields, lose the place or see the post burned. It leaves a grudge that can later lead to war. Allies, vassals and realms under truce do not clash.', { icon: seal('swords', CATS.battle.color), match: ['frontier quarrels', 'border clashes', 'border clash, no war declared', 'quarrel'] }),
    E('thinraid', 'Raid on a thin border', 'A quick strike on a poorly guarded place, with no war declared.', 'Aggressive realms look for these within about 330 km.'),
    E('denraid', 'Monster raid', 'Monsters from a nearby den falling on a thinly guarded place.', 'Garrisons and walls drive them off. A weakly held frontier post may be lost altogether.'),
  ] },

  { id: 'lines', title: 'Lines and shading on the map', entries: [
    E('line-border', 'Solid dark border', 'The boundary between two realms, with a band of each realm’s colour beside it.', 'Land claimed by a realm counts towards its size and gives it the resources there. Borders move through war, growth and collapse.', { line: 'border', match: ['borders'] }),
    E('line-frontier', 'Coloured frontier line', 'The edge of a realm where it meets unclaimed wild land.', 'Beyond it no one rules: monsters den there and realms stake claims on it.', { line: 'frontier' }),
    E('line-seaborder', 'Dashed line on water', 'The edge of waters claimed by an undersea realm or along a coast.', 'Merfolk rule the sea floor inside it.', { line: 'seaborder' }),
    E('line-road', 'Road (long dashes, or a broad tan band up close)', 'A well-used way between larger settlements, or between trading partners.', 'Roads picture how places are connected. Armies and envoys work out their own way over the terrain, so a missing road does not stop them.', { line: 'road', match: ['roads & trails'] }),
    E('line-trail', 'Trail (dotted brown line)', 'A rough path between small settlements.', 'Shown only when zoomed in. Like roads, it pictures connections.', { line: 'trail' }),
    E('line-sea', 'Ship lane (long dashes over water)', 'A sailing route between the harbours of trading partners, or between a realm’s own islands.', 'Each trade partner adds income. War ends trade.', { line: 'sea', match: ['ship lanes'] }),
    E('line-ley', 'Ley line (purple dots)', 'A river of magic running under the world.', 'Magical places lie along ley lines. Battlefields near strong ley energy are more likely to stir the dead.', { line: 'ley', match: ['ley lines', 'ley energy'] }),
    E('line-river', 'River (blue line)', 'Fresh water flowing from the highlands to the sea.', 'Settlements near rivers are favoured, especially by humans and lizardfolk; floods strike beside them.', { line: 'river' }),
    E('line-route', 'Red dashed arrow', 'The way an army, fleet or embassy travelled for the record you are reading. The dot marks where it set out.', 'The longer and rougher this road, the more supplies were needed.', { line: 'route' }),
    E('line-link', 'Thin red dashes to red dots', 'Joins the selected record to the other places it involved.', '', { line: 'link' }),
    E('line-range', 'Red dashed circle', 'The hunting range of a selected legendary beast.', 'Settlements inside it can be raided.', { line: 'range' }),
    E('line-rhumb', 'Faint rays across the sea', 'Rhumb lines, the compass bearings drawn on old sea charts.', 'Decoration only.', { line: 'rhumb', match: ['compass & rhumb lines'] }),
    E('compass', 'Compass rose', 'Shows north, which is the top of the map.', 'Decoration only.', { line: 'compass' }),
    E('scale', 'Scale bar', 'How far that length is on the ground, in kilometres.', 'Distance matters: it limits war, trade, marriage, missions and rule.', { line: 'scale' }),
    E('ripples', 'Rings around coasts', 'Water lines, the old mapmaker’s way of marking a shore.', 'Decoration only.', { line: 'ripple' }),
    E('wilds', 'Uncharted Wilds', 'A wide land that no realm claims and monsters roam.', 'Settling here is risky.'),
    E('layer-labels', 'Place and realm names', 'Writing on the map: names of seas, ranges, settlements and realms.', 'Switch them off under Layers.', { match: ['place names', 'realm names'] }),
    E('layer-art', 'Terrain drawings', 'Little drawn mountains, trees, dunes and marsh tufts.', 'They show the kind of land, which sets how much food it gives and how hard it is to cross.', { match: ['terrain symbols'] }),
  ] },

  { id: 'colours', title: 'Map colour modes', entries: [
    E('mode-atlas', 'Painted atlas', 'The land as a hand-painted map, with realm colours along the borders.', '', { match: ['colour the map by'] }),
    E('mode-biome', 'Biomes', 'Each colour is a kind of country: forest, desert, swamp and so on.', 'The biome decides food, travel speed and which people thrive there.', { match: ['terrain'] }),
    E('mode-political', 'Political realms', 'Each realm filled with its own colour.', ''),
    E('mode-race', 'Peoples', 'Colours show which people rule each land.', 'Peoples differ in where they thrive, how fast they grow and how they fight. See “Peoples and age groups”.'),
    E('mode-religion', 'Faiths', 'Colours show each realm’s state faith.', 'Shared faith draws realms together; rival gods push them apart.', { match: ['state faiths'] }),
    E('mode-elevation', 'Elevation', 'Height of the land, green lowlands to white peaks.', 'High ground slows armies and favours defenders.'),
    E('mode-temperature', 'Temperature', 'Blue is frozen, red is scorching.', 'Shapes the biomes.', { match: ['height', 'temperature'] }),
    E('mode-moisture', 'Rainfall', 'Brown is dry, blue is wet.', 'Shapes the biomes.', { match: ['yearly rain'] }),
    E('mode-danger', 'Danger', 'How threatened the land is by monsters and horrors.', 'Settlers avoid dangerous ground.'),
    E('mode-population', 'Population density', 'Where people live most thickly.', ''),
    E('mode-craft', 'Technology, faith & magic', 'Orange realms lean to technology, gold to faith, violet to magic; mixed leanings give mixed colours.', 'The colour grows stronger as the realm masters more. Grey is the realm of the dead.', { match: ['technology, faith and magic'] }),
    E('style', 'Paper style', 'The look of the map: Atlas, Parchment or Midnight.', 'Appearance only.'),
  ] },

  { id: 'realms', title: 'Realms and rulers', entries: [
    E('realm', 'Realm', 'A kingdom, empire, republic, clan or other state with a ruler, a capital and a faith.', 'Realms grow, trade, marry, fight, split and fall.', { match: ['realms', 'living realms'] }),
    E('ruler', 'Ruler', 'The person who leads a realm.', 'Their character weighs on choices of war and peace, and on how the realm is governed.', { match: ['ruled by'] }),
    E('sex-m', 'Man (♂)', 'The circle with an arrow beside a name marks a ruler who is a man.', '', { sex: 'm' }),
    E('sex-f', 'Woman (♀)', 'The circle with a cross beside a name marks a ruler who is a woman.', '', { sex: 'f' }),
    E('title', 'Ruler’s title', 'What a ruler is called, such as King, Empress, Doge or Great Khatun. It follows the kind of government.', 'Many realms keep a style of their own for as long as they last, so two kingdoms may name their monarchs differently.', { match: ['title'] }),
    E('regnal', 'Regnal number', 'The Roman numeral after a ruler’s name, as in Aldric II. It counts those of that name who have held the same crown.', 'Only crowns that pass by blood, and theocracies, count their rulers. The first of a name is called “I” only once a second has reigned. Royal families often give their children the names of earlier rulers.', { match: ['line of rulers'] }),
    E('trait-martial', 'Martial', 'Skill at war.', 'Helps heroes against monsters and commanders in battle. A very martial, ambitious orc chief can gather a horde.'),
    E('trait-wisdom', 'Wisdom', 'Judgement and prudence.', 'Wiser rulers keep their realms steadier and less corrupt.'),
    E('trait-ambition', 'Ambition', 'Hunger for more.', 'Ambitious rulers seek war; ambitious generals plot coups.'),
    E('trait-charisma', 'Charisma', 'The gift of winning people over.', 'Raises the ruler’s legitimacy.'),
    E('trait-greed', 'Greed', 'Love of wealth.', 'Greedy rulers let corruption spread.'),
    E('trait-cruelty', 'Cruelty', 'Willingness to do harm.', 'Cruel conquerors are harsher to captured towns, cruel plotters likelier to kill in a coup, and a cruel, devout ruler may wake the dead.'),
    E('trait-piety', 'Piety', 'Devotion to the gods.', 'Pious rulers may change their realm’s faith, are likelier to see miracles, and, if cruel too, may wake the dead.'),
    E('stability', 'Stability', 'How well the realm holds together, 0 to 100.', 'Below 30 a realm will not declare war. Low stability invites coups, revolts and splintering, and slows growth.'),
    E('legitimacy', 'Legitimacy', 'How rightful people think the ruler is, 0 to 100.', 'A coup becomes possible below 44 when stability is also under 55 and an ambitious general is at hand.'),
    E('corruption', 'Corruption', 'How much wealth and justice leak away, 0 to 100.', 'Cuts tax income. Above 62 it can break out as scandal, and it can feed revolt and schism.'),
    E('weariness', 'War weariness', 'How tired of fighting the realm is.', 'Grows with losses. A weary realm will not start new wars and seeks peace.'),
    E('treasury', 'Treasury', 'Crowns in the realm’s coffers, up to 4,000.', 'Filled by taxes, trade, mines, tribute and plunder; emptied by soldiers’ pay, the fleet, the court, war, building and festivals. Without money a realm cannot raise posts, forts, ships or public works, and an empty treasury leaves soldiers unpaid. See “Treasury and taxes”.', { match: ['crowns'] }),
    E('prestige', 'Prestige', 'Fame of the realm.', 'Won by victories, heroes, wonders and size; it slowly fades.'),
    E('territory', 'Territory', 'Land and water the realm claims, in square kilometres.', ''),
    E('settlements', 'Settlements', 'The towns, villages and forts a realm holds.', 'A realm with none left has fallen.'),
    E('alliance', 'Alliance', 'A named league of realms sworn to help each other.', 'Allies are called to war, but only help if their armies can get there.', { match: ['alliances', 'ally'] }),
    E('overlord', 'Overlord and vassal', 'A vassal is a realm that serves a stronger one, its overlord.', 'A vassal pays 8% of its treasury each year. The overlord must be able to reach it.', { match: ['overlord', 'vassal'] }),
    E('gov', 'Government', 'The kind of rule: kingdom, republic, theocracy, clan and so on.', 'It sets the ruler’s title and how the next ruler is chosen.'),
    E('succession', 'Succession', 'How power passes on. By blood: an heir inherits. By election: the realm votes after a set term. By strength: champions fight at the great gathering and the winner may challenge the leader.', 'A weak realm with a rival heir may break apart; a crown with no heir may be claimed by kin abroad. See “Causes of war and succession”.', { match: ['by blood', 'by election', 'by strength'] }),
    E('horde', 'Horde', 'Orc clans united under one great warlord.', 'Fields 40% more soldiers that fight 12% better, may wage two wars at once, and breaks apart when the warlord dies.'),
    E('uprising', 'Coup, uprising and civil war', 'A coup seizes the throne; an uprising is the people rebelling; a civil war splits the realm.', 'Successful rebels found new realms.'),
    E('follow', 'Following a realm', 'Pin a realm so it stays at the top of the journal.', 'Pins last until you make a new world or close the page.', { match: ['follow in the journal', 'pinned', 'pin'] }),
  ] },

  { id: 'war', title: 'War, travel and supply', entries: [
    E('war', 'War', 'Open fighting between two sides, each possibly with allies.', 'A realm declares war only with stability of at least 30, little war weariness and a way to reach the enemy. Normally a realm fights one war at a time (a horde two).', { icon: seal('swords', CATS.war.color), match: ['wars', 'wars being fought'] }),
    E('attacker', 'Attackers and defenders', 'Attackers declared the war; defenders are those it was declared upon.', ''),
    E('warscore', 'Fortune of war', 'The tug-of-war bar in the journal. It leans towards whoever is winning.', 'A side far enough ahead, against a weary enemy, forces surrender. If both tire, 11 years pass, or 3 years go quiet (6 for a crusade), peace is made with no victor.'),
    E('battle', 'Battle, siege and raid', 'A clash of armies, the storming of walls, or a quick strike for loot.', 'Terrain, walls, numbers, skill and blessings decide it. Walled towns may be besieged.'),
    E('crusade', 'Crusade', 'A holy war, often against the undead or a hostile faith.', 'Armies will march farther for it.'),
    E('soldiers', 'Soldiers', 'The fighting strength a realm can raise from its people.', 'Each people raises a different share. Pay costs crowns. Soldiers are posted in garrisons across the realm, with part held in the field in wartime.', { match: ['army', 'the armies', 'losses'] }),
    E('distance', 'Distance and travel', 'Every march crosses real terrain: mountains, marsh, desert and sea slow it.', 'Armies, envoys and allies only act where they can get. The farther away, the fewer arrive.'),
    E('supply', 'Supply', 'Soldiers carry about 14 days of food; beyond that they depend on supply lines or on the land.', 'Well supplied, living off the land, strained or starved: hunger kills soldiers before any battle. Campaigns normally reach 75 days away, orcs and nomads 110, crusades 160, the undead 240, relief armies 75, raids 32. The undead need no supply.', { match: ['well supplied', 'starved of supply', 'living off the land', 'strained', 'needs none'] }),
    E('fleet', 'Fleet and navy', 'A realm’s ships.', 'At least 6 ships make a war fleet, each carrying 14 soldiers. Without one an army cannot cross the ocean. Fleets are built in harbours and can be sunk. Merfolk need none: they swim.', { match: ['fleet', 'warships', 'ships', 'no navy'] }),
    E('seawar', 'War between sea and land', 'Merfolk fight from the water; land folk fight from the shore.', 'Merfolk fight at 60% strength ashore, and land armies at 50% against the deep. Only lizardfolk, gnomes and fae with a navy can storm shallow undersea towns.'),
    E('peace', 'Peace', 'The end of a war, by victory or by agreement.', 'A victor may take land, tribute or vassals.', { icon: seal('dove', CATS.peace.color) }),
  ] },

  { id: 'economy', title: 'Treasury and taxes', entries: [
    E('taxes', 'Taxes', 'What the realm takes from its people each year: light, fair, heavy or crushing.', `${TAXES.map((t) => `${t.label}: ${t.text}`).join(' ')} Tax is paid by the working age, less what corrupt officials skim. Heavy and crushing taxes raise unrest every year, and crushing ones make uprisings far likelier.`, { match: ['tax', 'light', 'fair', 'heavy', 'crushing'] }),
    E('upkeep', 'Upkeep', 'The bills a realm must pay every year whatever its ruler wants.', 'Soldiers’ pay, the war chest in wartime, ships, frontier posts and forts, the court, and interest on debts. Prices raise them all.', { match: ['soldiers’ pay', 'war chest', 'interest', 'recruiting'] }),
    E('prices', 'Prices', 'How dear things are in the realm, 100% being usual.', 'They climb when granaries are bare, in wartime and after the coin is debased, making every bill bigger.'),
    E('debt', 'Debts', 'Money a court has borrowed from lenders.', 'Lenders allow about three years of revenue, less to a ruler of doubtful legitimacy. Interest is about 8% a year. Careful courts pay debts back in good years.', { match: ['debts', 'owes', 'borrowed', 'lenders'] }),
    E('bankrupt', 'Empty treasury', 'The coffers are bare and no one will lend more, so the year’s bills go unpaid.', 'Unpaid soldiers desert, so the army shrinks; stability and legitimacy fall; a realm at war tires of it quickly and is likely to lose; public works fall into ruin. The ruler suffers strain. Most rulers answer by raising taxes, which can bring revolt.', { icon: seal('coins', CATS.economy.color), match: ['the treasury is empty and bills go unpaid'] }),
    E('purse', 'How a court keeps the purse', 'Careful, steady, careless or reckless; and stingy, measured, open-handed or lavish.', 'Wisdom and traits decide it. A careful ruler keeps a reserve, changes taxes early and by a little, repays debts and will not start a war it cannot pay for. A careless one notices only when the coffers are bare, then raises taxes too far. A lavish court spends on festivals and works and may borrow for them; a stingy one saves, but its towns develop slowly.', { match: ['keeps the purse', 'careful', 'steady', 'careless', 'reckless', 'stingy', 'measured', 'open-handed', 'lavish'] }),
    E('levy', 'Under arms', 'How many of the people able to fight the realm keeps as soldiers, 100% being usual.', 'More in wartime and next to hostile neighbours, which costs recruiting money and pay; fewer when soldiers cannot be paid and desert.', { match: ['levy'] }),
    E('works', 'Public works', 'Granaries, paved roads and bridges, a market hall, an aqueduct and cisterns, schools and hospices: built one after another in a town when the court pays for them.', 'Each one lets the town feed 4% more people, adds 4% to its taxes and calms it a little. A town can hold one more than its size rank (a capital two more). They decay when the treasury is empty and suffer when the town is sacked.', { match: ['public works', 'granaries'] }),
    E('festival', 'Festival', 'Fairs, games and feasts paid for by the court.', 'Raises stability and legitimacy and calms the towns. Lavish courts hold them often and grandly, sometimes on borrowed money.', { match: ['festivals'] }),
    E('plunder', 'Plunder', 'Silver and goods carried off by a victorious army.', 'A raid brings a little, a captured town more, and a sacked town most, above all a capital with the treasury inside. Greedy or penniless rulers sack captured towns more often.', { match: ['lost to plunder', 'ransack'] }),
    E('ransom', 'Ransom', 'Gold paid to free a commander or ruler taken captive in battle.', 'A beaten general or ruler may be taken alive. A ruler’s ransom is far dearer. Courts pay if they can and value the captive; a ruler in captivity is replaced by a regency meanwhile. Captives no one pays for may be freed, or put to death by a cruel captor, which leaves a lasting grudge.', { icon: seal('chain', CATS.economy.color), syms: ['chain'], match: ['ransoms', 'held for ransom', 'prisoners', 'captive'] }),
    E('slaves', 'Sold as slaves', 'Townsfolk carried off by raiders or conquerors and sold.', 'Orcs, lizardfolk and beastmen do it most, gentle peoples hardly ever; cruel and greedy rulers more, merciful and just ones almost never. The victims’ realm holds a grudge.', { match: ['slaves sold', 'slaves'] }),
    E('brigands', 'Masked raiders', 'Soldiers sent out as bandits or pirates to rob a neighbour’s merchants in secret.', 'Penniless, greedy or cruel rulers do it. If the trick comes out, the victim has a lawful cause for war.', { icon: seal('mask', CATS.economy.color), match: ['bandits', 'pirates', 'in the pay of'] }),
    E('debase', 'Debased coin', 'Silver cut with lead in the royal mint.', 'Brings quick money, but prices rise for 15 years, trade earns less and corruption grows.', { match: ['coin debased'] }),
    E('default', 'Refusing the debts', 'A ruler declares the crown’s debts void.', 'The debts vanish, but no lender will help the realm for 30 years and legitimacy falls.'),
  ] },
  { id: 'causes', title: 'Causes of war and succession', entries: [
    E('war-cause', 'Kind of cause', 'Every war is declared for a reason. Most are ones the world accepts as lawful: winning back lost towns, avenging raids, a claim to a throne, defending an ally.', 'A ruler weighs every reason they have and names the strongest, preferring a lawful one. Wars of plain ambition are less likely, and every court nearby thinks worse of the realm that wages one. After a long peace, restless captains make any war more likely, and in a quiet age, when fewer wars have broken out over the last ten years than the world’s warlike peoples usually start, rulers grow bolder and take worse odds (and a little more careful when there are more).', { match: ['causes of war'] }),
    ...Object.entries(CAUSES).map(([k, c]) => E(`cause-${k}`, c.label, c.text, c.just ? 'Counted as a lawful cause.' : 'Not counted as a lawful cause: neighbours grow warier of the attacker.')),
    E('lost-towns', 'Lost towns', 'A settlement captured from a realm in war or ceded at the peace.', 'For 150 years the realm that lost it may go to war to win it back, more eagerly while the loss is fresh.'),
    E('throne-claim', 'Throne claimed by marriage', 'When a crown passes by blood and the ruler dies with no heir, realms joined to it by a royal marriage may claim it.', 'Sometimes the crown passes peacefully. Otherwise the lords crown one of their own and the claimants may declare a war of succession. A claimant who wins takes the crown and all its land if the realm is less than half its own size; otherwise it seats a kinsman there and holds the realm as a vassal.', { match: ['foreign claimants', 'war of succession', 'crowned by the lords'] }),
    E('succession-war', 'Succession war', 'Fighting over who should rule: a rival heir, a great captain who will not serve a child, rival houses after a ruler dies without heir, or kin abroad pressing a marriage claim.', 'Rival heirs and captains split off part of the realm and fight for it.', { match: ['disputed inheritance'] }),
    E('gathering', 'Great gathering', `Every ${GATHER_EVERY} years the tribes of a realm ruled by strength meet. Their champions fight one another, strongest against weakest, until one stands.`, 'The winner then challenges the leader. Beating the leader is the rightful way to take the seat, and brings high legitimacy; a leader who wins gains legitimacy. Fighters can die of their wounds. Hordes hold none: a horde breaks apart when its warlord dies.', { match: ['next great gathering', 'bouts', 'emergency gathering'] }),
    E('champion', 'Champion', 'A renowned warrior of one of the tribes of a realm ruled by strength. Generals fight as champions too.', 'Strength comes from martial skill, renown from bouts won, and age: fighters are at their best between youth and middle age. Crippling faults weaken them.', { match: ['champions of the tribes', 'challenger', 'bouts won'] }),
    E('elders', 'Council of elders', 'If the leader of a realm ruled by strength dies between gatherings, the elders hold the seat for a short while.', 'When one champion is clearly the strongest (a fifth stronger than the next), the elders name them leader. Otherwise they call an emergency gathering, and its winner takes the empty seat.', { match: ['named by the elders'] }),
    E('challenge', 'Challenge', 'A leader of a realm ruled by strength who has crippling faults may be challenged at once, without waiting for the gathering.', 'The strongest champion fights the leader. The winner keeps or takes the seat. It takes the place of forced abdication for these realms.', { match: ['right of challenge'] }),
  ] },

  { id: 'peoples', title: 'Peoples and age groups', entries: [
    E('nature', 'Nature of a people', 'Each people has a lifespan, a body, a diet and a rate of bearing young.', 'These set how fast it grows, how it fights and raids, and what land feeds it. Shown on realm cards and in the tooltip of each people.', { match: ['nature'] }),
    ...Object.entries(RACES).map(([k, r]) => E(`people-${k}`, r.name, `${natureLine(k)}. At home in ${r.likes}.`, `Believes: “${r.creed}”`)),
    ...Object.entries(LIFESPAN).map(([k, v]) => E(`life-${k}`, v.label, v.text, v.game)),
    ...Object.entries(BODY).map(([k, v]) => E(`body-${k}`, v.label, v.text, v.game)),
    ...Object.entries(DIET).map(([k, v]) => E(`diet-${k}`, v.label, v.text, v.game)),
    ...Object.entries(BROOD).map(([k, v]) => E(`brood-${k}`, v.label, v.text, v.game)),
    E('supremacy', 'Belief in supremacy', 'Every people believes it stands above all the others.', 'It makes every realm think less of realms of other peoples, makes racist rulers common (about half of them), and leaves towns ruled by another people restless.', { match: ['belief of the people'] }),
    E('age-groups', 'Age groups', 'The share of a town’s people who are young, of working age, or elders.', 'Births follow the town’s growth; the young come of age, workers grow old, and elders die or, among immortals, fade. Hunger takes the young and old first; soldiers who die in battle are taken from the working age.', { match: ['young', 'elders'] }),
    E('working-age', 'Working age', 'Those old enough to work and fight and not yet elders.', 'They earn the realm’s income and fill its ranks: the more of them, the more crowns and soldiers. A town full of children or elders yields less than one of the same size in its prime.', { match: ['of working age'] }),
    E('migration', 'Moving to towns with room', 'People of working age leaving a crowded or troubled town for a town of their own people with room to spare, in the same realm and within about 450 km.', 'Up to 4% of the working age moves each year.', { match: ['moved to towns with room'] }),
  ] },

  { id: 'diplomacy', title: 'Diplomacy', entries: [
    E('regard', 'Regard', 'What one realm thinks of another. Positive is friendly, negative hostile.', 'Shaped by peoples, faiths, borders, gifts and old wrongs. It drives alliances and wars.', { match: ['relations', 'bonds'] }),
    E('trade', 'Trade', 'An agreement to exchange goods.', 'Adds income to both. Only between realms within about 90 days’ travel.'),
    E('marriage', 'Royal marriage', 'A match between two ruling houses.', 'Warms relations. Needs envoys able to travel within about 60 days.', { icon: seal('rings', CATS.diplomacy.color), syms: ['rings'] }),
    E('envoys', 'Gifts, missions and alliances', 'Gifts buy goodwill, missions carry a faith abroad, alliances promise help.', 'Gifts reach about 90 days away, missions 70, alliances 45, and allies’ armies must be able to reach each other.'),
    E('tribute', 'Tribute', 'Payment demanded under threat.', 'Only asked where the demanding realm could actually march.', { match: ['neighbour'] }),
  ] },

  { id: 'faith', title: 'Gods and faith', entries: [
    E('god', 'God', 'A divine power from the world’s making, with a domain such as war, harvest or sea.', 'Each god grants a blessing to realms of its faith.', { match: ['gods', 'the gods'] }),
    E('faith', 'Faith', 'A religion that worships one god. One god may have several faiths.', 'Settlements of another faith than their realm may convert or grow restless.', { icon: seal('temple', CATS.religion.color) }),
    E('blessing', 'Blessings', 'What a god’s favour does. War: better fighters. Sun: firmer rule. Harvest and serpent: more food. Sky: richer trade. Knowledge: less corruption, more invention. Forge: faster wonders and more masterworks. Hunt and war: better against monsters. Trickery: more plots. Death: the dead rise more readily.', 'Given by the state faith, and stronger the more the realm has mastered faith (about half as strong at none, one and a half times at full). Sea: storms and waves do less harm, richer fishing, better crews. Storm: milder bad years, fewer losses at sea, bolder attacks. Moon: stronger wards against monsters, fae and elves defend better. Nature: burned land heals sooner, better defence in forests.', { match: ['blessing.'] }),
    E('zeal', 'Zeal', 'How fiercely a faith is held, 0 to 100.', 'Zealous faiths convert faster, quarrel harder and can split under a corrupt crown.'),
    E('tolerance', 'Tolerance', 'How well a faith bears other beliefs, 0 to 100.', 'Low tolerance breeds unrest among other believers and enmity between realms.'),
    E('schism', 'Schism', 'A faith splitting in two.', 'The two halves often become rivals.'),
  ] },

  { id: 'crafts', title: 'Technology, faith and magic', entries: [
    E('craft-focus', 'Focus', 'Where a realm puts its effort: three shares of technology, faith and magic that add up to 100%. The triangle on a realm card shows it, with the path taken over the centuries.', 'It drifts slowly toward what the ruler favours, what the people lean to, what the land offers (ore and towns, temples, mana) and what has lately happened. A sharp turn within ten years stirs unrest.', { match: ['focus'] }),
    E('craft-mastery', 'Mastery', 'How far a realm has got in each corner, 0 to 100.', 'It grows with focus and good feeding, fades when neglected or when the treasury is empty, and a realm that loses its seat of government loses much of it.', { match: ['technology mastery', 'faith mastery', 'magic mastery'] }),
    E('craft-tech', 'Technology', 'Tools, engineering and craft.', 'Fed by ore, towns and trade. More food from the same land, better engines and walls, longer campaigns, stronger fleets, cheaper armies and forts, faster great works. Costs upkeep. Spreads along trade routes and with captured towns. Its crisis: mines and forests run out.', { icon: seal('forge', '#d9822b') }),
    E('craft-faith', 'Faith (as a craft)', 'The reach of temples and clergy.', 'Fed by zeal, temples and hard times. Steadier and more legitimate rule, healers who save lives, holy ground defended fiercely, fiercer crusaders and stronger god blessings. Costs tithes taken from taxes. Spreads quickly between realms of one faith and to neighbours. Its crisis: schism, purge or holy war.', { icon: seal('temple', '#b89a14') }),
    E('craft-magic', 'Magic', 'The art of the gifted few. There is no everyday magic: it acts only through named mages.', 'A realm cannot buy a mage; magic focus raises the chance of finding and training one. Mastery rests on living mages and the lore they keep, and mana nodes help. It hardly spreads except from master to apprentice or when a mage moves. Its crisis: a wild surge.', { icon: seal('wand', '#7c3aa8') }),
    E('craft-mix', 'Leanings', `${Object.values(MIXES).map((m) => `${m.label}: ${m.text.replace(/\.$/, '').toLowerCase()}`).join('; ')}.`, 'Shown on the realm card. A name only; the three shares and masteries do the work.', { match: Object.values(MIXES).map((m) => m.label.toLowerCase()) }),
    E('craft-peoples', 'How peoples lean', Object.entries(RACE_PULL).map(([k, v]) => `${RACES[k].name}: ${CORNERS[v.indexOf(Math.max(...v))].toLowerCase()}`).join('; ') + '.', 'A soft pull, not a lock: land, rulers and events can carry any people elsewhere.'),
    E('craft-crisis', 'Crises of mastery', `Past ${CRISIS_FROM} mastery (${CRISIS_FROM - 10} for magic) each corner carries a risk that rises with mastery.`, 'Technology: deposits drained, forests felled, workshops closed. Faith: a schism, a purge of other believers, or a holy war. Magic: a wild surge. A realm is spared the same crisis for seventy years.', { match: ['crisis'] }),
    E('craft-tension', 'Tensions', 'The corners quarrel with one another.', 'A strong, zealous clergy hunts mages, who flee or burn. Mining near a mana node can damage it and sour the court’s mages.'),
    E('craft-lore', 'Scattered learning', 'What is lost when a realm’s seat of government falls.', 'All mastery drops by almost a third. A later stage will let others recover what lies in the ruins.', { match: ['lore lost'] }),
    E('craft-output', 'Yearly output', 'What a settlement produces in a year, from its land, its workers and the three crafts.', 'Shown on the settlement card. It is split into goods (see Goods, trade and slavery), shaped by the land around the town.', { match: ['output'] }),
    E('mage', 'Mages', `Named people of rare gift. ${MIN_GREAT} to ${MAX_GREAT} great mages are alive at any time, with a few apprentices.`, 'Each is in one place, ages, travels, and has loyalty and ambition. Drawing on mana wears them down, so few die old.', { icon: badge('wand', '#c99a1e', '#7c3aa8'), group: 'mages', syms: ['wand'], match: ['mages', 'mages in service', 'great mage'] }),
    E('apprentice', 'Apprentice', 'A pupil studying the art.', 'Few ever become great. If a great mage dies with a pupil who has studied five years, the art passes on; otherwise, if no other great mage serves the realm, half its magic mastery is lost.', { match: ['taught by'] }),
    E('mage-loyalty', 'Loyalty and ambition', 'How content a mage is: devoted, loyal, restless or disaffected.', 'Neglect, an empty treasury, a powerful clergy or a cruel ruler sour them. A disaffected mage may leave for a rival; a hungry one may try to seize a weak throne.', { match: ['loyalty', 'ambition'] }),
    E('great-working', 'Great working', 'A rare, mighty act of magic: calling weather, healing a plague, raising wards or opening far sight.', 'Weaker mages risk failing, and a failed working becomes a wild surge. Wards make a realm’s places harder for monsters; far sight uncovers secret paymasters.', { match: ['great workings', 'working'] }),
    E('wild-surge', 'Wild surge', 'Magic breaking loose.', 'Blights the land for about twenty years, kills people nearby, swells monster dens and may kill the mage. The dead may later rise.', { match: ['wild surge'] }),
    E('mage-battle', 'Mages in battle', `A great mage within ${HOW_FAR} days’ travel may join a battle, once a year.`, 'The side gains strength, much more beside a mana node, less on long campaigns far from one. The enemy may answer with a champion blessed by strong faith, or with assassins beforehand. Mages can fall in battle.', { match: ['attacking mage', 'defending mage', 'decided by'] }),
  ] },
  { id: 'trade', title: 'Goods, trade and slavery', entries: [
    E('goods', 'Goods', `A town turns its output into goods by what its land offers: ${Object.values(GOODS).map((g) => g.name.toLowerCase()).join(', ')}.`, 'A realm adds up what its towns make, keeps what it needs and offers the rest to merchants. Damaged, blighted or burned land makes less. Faith blessings help their own goods and a realm’s tools and mages shape the whole output.', { match: ['made here', 'goods and trade', 'yearly output'] }),
    ...Object.entries(GOODS).map(([k, g]) => E(`good-${k}`, g.name, g.text, k === 'grain' ? 'Sold only from the surplus above a realm’s reserve; hungry realms with money and a route buy it.' : `Every thousand people use about ${+(g.need * 1000).toFixed(1)} units a year; armies need more metal and horses. Prices rise where it is scarce and fall where it is plentiful.`, { match: k === 'fish' ? ['sea fish'] : [] })),
    E('trade-routes', 'Trade routes', 'The ways merchants carry goods between two realms, by road or by sea, up to about 110 days apart.', 'Redrawn every few years and cut by war or embargo. Sea carriage moves more, and each load loses a little on the road. Switch on “Trade routes” under Layers to see them; the thicker the line, the more it carried.', { match: ['trade route', 'trade routes', 'goods moved'] }),
    E('line-trade', 'Trade route (teal band)', 'A teal band between two realms; the thicker it is, the more goods it carried last year.', 'Off until switched on under Layers.', { line: 'trade', match: ['trade routes'] }),
    E('trade-tax', 'Trade tax and tariffs', 'A realm earns a trade tax on foreign goods sold at either end, and a tariff on goods that come in.', `Tariffs are set by the ruler: ${DUTIES.map((d) => `${d.label.toLowerCase()} (${Math.round(d.rate * 100)}%)`).join(', ')}. High tariffs earn more per load but fewer loads come, and some are smuggled.`, { match: ['tariff', 'tariffs', 'tariff on imports', 'trade taxes', 'smuggled in'] }),
    E('grain-sale', 'Grain sales', 'Grain above a realm’s reserve is sold to merchants when the harvest is good.', 'A careful ruler keeps a larger reserve; a greedy one sells the reserve too and risks famine. Hungry realms with coin and a route buy grain, and are grateful.', { match: ['grain sold', 'grain bought', 'loads of grain'] }),
    E('salt', 'Salt', 'The one good a realm cannot do without: it keeps food.', 'Made on sea shores and mined from salt deposits. A realm with neither must buy it, or its stores spoil and its people grumble.', { match: ['salt is short', 'runs short of salt'] }),
    E('guild', 'Guilds', 'Merchants and craftsmen of a large, rich town bound together.', 'They grow rich on trade, lend to the crown and press for peace and low tariffs. A shrewd or just ruler favours them (and takes bribes); a greedy or tyrannical one squeezes them, or may crush them. The clergy of a strong faith may bring a heresy trial.', { match: ['guild', 'guild loans to the crown', 'guild levies and fines', 'heresy trial'] }),
    E('embargo', 'Embargo', 'A realm bars its merchants from dealing with another.', 'Both lose trade tax and tariffs while it lasts, and the realm shut out holds it against the other, a possible cause of war.', { match: ['embargo'] }),
    E('slavery-law', 'Slavery law', Object.values(LAWS).map((l) => `${l.label}: ${l.text}`).join(' '), 'Set by the ruler’s character and the custom of the realm, and slow to change. No people is enslaved by nature: law, war and rulers decide. The dead cannot be enslaved, and sea folk captives are not taken inland.', { match: ['banned', 'tolerated', 'state-run', 'bans slavery', 'allows slavery'] }),
    E('slave-trade', 'The slave trade', 'Captives taken in raids and wars are held by their captor or sold by merchants to realms short of labour.', 'People are carried between realms, never made or counted twice. Some die on the road, some escape, some are freed by custom, bought back by their home realm or freed by reform. Raiding for captives leaves a grievance.', { match: ['carried off as slaves', 'held in bondage', 'bondsmen held', 'labour wanted', 'who is held', 'captives'] }),
    E('revolt-pressure', 'Pressure to revolt', `Eight conditions raise the risk of a rising: ${CONDITIONS.map(([, l]) => l.toLowerCase()).join('; ')}.`, 'Adapted from Eugene Genovese’s list for the Americas. Harsh treatment and thin garrisons add to it.', { match: ['pressure to revolt', 'tinder'] }),
    ...Object.entries(REVOLTS).map(([k, r]) => E(`revolt-${k}`, r.label, r.text, `Modelled on ${r.model}.`, { icon: seal('fist', '#0f7b8a'), match: [r.label.toLowerCase()] })),
  ] },

  { id: 'lawless', title: 'Bandits, pirates and hired swords', entries: [
    E('desertion', 'Desertion', 'Soldiers leave the ranks when they are unpaid, beaten, hungry, ruled harshly or the realm is unsteady.', 'Deserters leave their town’s working hands, so the army shrinks. They wander as strays, join a camp or haven nearby, band together into a new one, or give up and go home within a few years. Nobody is made or counted twice.', { match: ['desert', 'deserters wandering', 'pressure to desert', 'strays'] }),
    E('band', 'Bandits, pirates and companies', 'Armed bands outside the law or for hire: bandit camps in the wilds, pirate havens on the coast and mercenary companies.', 'Each has a named leader, members, a purse, renown and a leader’s title once famous. Bands raid, are hired, are hunted by patrols and hired swords, and are wiped out or pardoned. Select one to read its story.', { icon: badge('mask', '#7a4a2a', '#7a4a2a'), group: 'bands', match: ['camps and havens near its land', 'bands'] }),
    E('bandit-camp', 'Bandit camp', `A band of deserters in the wilds. It raids small villages and posts within about ${KINDS.bandit.reach} km and caravans on nearby roads.`, 'Rises where stability is low, wages unpaid or the army thin. Poorly held places are raided first. Camps shrink when little is left to rob, villages raise militias, and a gentle ruler may offer amnesty.', { icon: badge('mask', '#7a4a2a', '#7a4a2a'), syms: [], match: ['bandit camp', 'bandits'] }),
    E('pirate-haven', 'Pirate haven', `A hidden cove where pirates gather. They raid coastal villages and fishing ports within about ${KINDS.pirate.reach} km and ships on the sea lanes.`, 'Strong at coasts with rich shipping and weak navies. A realm with many ships is raided far less.', { icon: badge('skull', '#2a4a6a', '#2a4a6a'), match: ['pirate haven', 'pirates'] }),
    E('mercenaries', 'Mercenary company', `Soldiers for hire, led by a named captain. A realm at war pays about ${(WAGE * 1000).toFixed(0)} crowns a year for each thousand swords.`, 'They add strength to the army while paid. Loyalty falls with unpaid wages and bad odds: a company may flee, change sides, rob its employer, or seize a town. A company with no work and an empty purse turns bandit or pirate.', { icon: badge('swords', '#8a6a1a', '#8a6a1a'), match: ['mercenaries', 'hired swords', 'sell-swords', 'free company', 'mercenaries in the ranks'] }),
    E('escort', 'Escorts', 'Realms and merchants hire companies to guard dangerous trade routes.', 'Bandits and pirates near a route take a share of the goods that pass. A guarded route loses far less, and the fee comes from the realm that pays.', { match: ['escorts', 'guarding'] }),
    E('privateer', 'Privateers', 'A realm at war licenses pirates to prey on its enemy’s ships and harbours.', 'The pirates pass part of their loot to the realm. Some keep raiding after the peace, and the harmed realm holds it against the one that licensed them.', { match: ['privateers', 'letter of marque'] }),
    E('patrol', 'Patrols', 'A stable realm with soldiers to spare and money in the treasury sends them out along roads and coasts from its larger towns.', 'Places near a patrol are raided far less, and camps near one are worn down. Patrol soldiers are counted in garrisons and cost a little extra. An unstable or over-stretched realm calls them back. Switch on “Patrols” under Layers to see where they ride.', { match: ['soldiers on patrol', 'patrolled', 'patrol'] }),
    E('captives-band', 'Captives of bandits', 'People carried off from raided villages and held at a camp or haven.', 'Sold through the slave trade to a realm that tolerates it and needs labour, ransomed by their home realm, freed when the camp falls, or escaped. Realms that ban slavery buy none.', { match: ['captives held', 'carried off'] }),
    E('outlaw-title', 'Titles of outlaws and captains', `Fame earns a leader a title in the tavern songs, such as ${TITLES.bandit[1].names[0]}, ${TITLES.pirate[1].names[0]} or ${TITLES.company[1].names[0]}.`, 'Renown comes from raids, convoys, battles won and betrayals. The title becomes part of the leader’s name in the chronicle and the summaries.', { match: ['known as', 'known from now as'] }),
    E('seized-town', 'A town held by outlaws', 'A large band can take a weakly held town, from a realm that is unstable, unpaid or thinly garrisoned.', 'The old owner tries to win it back. If a titled captain with a large, loyal band holds it for years while the old owner is weak, a new realm may be proclaimed. This is rare.', { match: ['held by outlaws', 'holds a town'] }),
    E('usurper', 'Realm of a captain', 'A realm founded by a mercenary captain, bandit chief or pirate lord.', 'Neighbours and the old owner may call it unlawful and give it a cause of war for about forty years. Many fall early; a few last for generations.', { match: ['realm of a captain', 'usurper'] }),
  ] },

  { id: 'land', title: 'Land, nature and disaster', entries: [
    E('biome', 'Biome', 'A kind of country, such as taiga, steppe or rainforest.', 'Sets the food each people can draw from it and the speed of travel.'),
    E('claimed', 'Claimed land and wilds', 'Claimed land belongs to a realm; wilds belong to no one.', '', { match: ['claimed by', 'unclaimed'] }),
    poi('peak', 'Peak', 'A famous mountain.'), poi('volcano', 'Volcano', 'A mountain of fire.', 'Can erupt, burying fields in ash and ruining harvests.'),
    poi('caldera', 'Caldera', 'The great bowl of a collapsed volcano.', 'No one can settle inside it.'), poi('canyon', 'Canyon', 'A deep gorge.'), poi('crater', 'Crater', 'The scar of a fallen star.'),
    poi('river', 'Named river', 'A great river with a history of its own.', 'Rivers favour settlement and can flood.'), poi('waterfall', 'Waterfall', 'Where a river drops from a height.'), poi('lake', 'Lake', 'A great body of fresh water.'),
    poi('atoll', 'Atoll', 'A ring of coral around a lagoon.'),
    poi('floating_isle', 'Floating isle', 'Rock that hangs in the sky.', undefined, '#7b49a8'), poi('ley_rift', 'Ley rift', 'A crack where raw magic leaks out.', 'A place of strong ley energy.', '#7b49a8'),
    poi('ley_nexus', 'Ley nexus', 'Where ley lines cross.', 'The strongest magic in the world.', '#7b49a8'), poi('crystal_cavern', 'Crystal cavern', 'A cave of singing crystal.', undefined, '#7b49a8'),
    poi('petrified_grove', 'Petrified grove', 'A forest turned to stone.', undefined, '#7b49a8'), poi('ancient_tree', 'Ancient tree', 'A tree older than any kingdom.', undefined, '#7b49a8'),
    poi('sacred_tree', 'Sacred tree', 'A tree honoured by those living near.'), poi('standing_stones', 'Standing stones', 'A ring of old stones.'), poi('shrine', 'Shrine', 'A small holy place.'),
    poi('cave', 'Cave', 'A cave with its own tales.'), poi('hot_spring', 'Hot spring', 'Warm water from the deep.'), poi('obelisk', 'Obelisk', 'A carved pillar from a forgotten age.'),
    poi('barrow', 'Barrow', 'An ancient burial mound.'), poi('hermit', 'Hermit’s hut', 'The home of a solitary.'), poi('oasis', 'Oasis', 'Water in the desert.'), poi('wreck', 'Wreck', 'The remains of a lost ship.'),
    poi('ice_arch', 'Ice arch', 'A bridge of ancient ice.'), E('poi-camp', 'Camp', 'A small camp of travellers, hunters or workers.', 'Seen only up close. It has no rule of its own.', { icon: badge('camp') }), poi('landmark', 'Landmark', 'A local sight visible only up close.'),
    res('iron', 'Iron', 'ore', 'Ore for tools and arms.', MINED), res('copper', 'Copper', 'ore', 'A common metal.', MINED), res('silver', 'Silver', 'ore', 'A precious metal.', MINED), res('gold', 'Gold', 'ore', 'The richest common metal.', MINED),
    res('mithril', 'Mithril', 'ore', 'A rare, light, very strong metal.', MINED), res('coal', 'Coal', 'ore', 'Fuel for forges.', MINED), res('marble', 'Marble', 'ore', 'Fine building stone.', MINED), res('obsidian', 'Obsidian', 'ore', 'Black volcanic glass.', MINED),
    res('salt', 'Salt', 'ore', 'Keeps food from spoiling.', MINED), res('peat', 'Peat', 'ore', 'Fuel cut from bogs.', MINED), res('gems', 'Gemstones', 'gem', 'Precious stones.', MINED), res('amber', 'Amber', 'gem', 'Golden fossil resin.', GOOD),
    res('timber', 'Fine timber', 'timber', 'Tall, sound trees.', GOOD), res('fish', 'Fishing grounds', 'fish', 'Waters rich in fish.', GOOD), res('pearls', 'Pearl beds', 'pearl', 'Shellfish that bear pearls.', GOOD), res('furs', 'Furs', 'fur', 'Herds and trapping country.', GOOD),
    res('spice', 'Spices', 'herb', 'Costly spices.', GOOD), res('herbs', 'Healing herbs', 'herb', 'Meadows of medicine plants.', GOOD), res('horses', 'Wild horses', 'horse', 'Herds to break and ride.', GOOD), res('basin', 'Fertile soil', 'wheat', 'Unusually rich farmland.', GOOD),
    res('mana', 'Mana node', 'mana', 'A place where magic gathers.', 'Realms that seek magic claim them, send pioneers to them and fight border clashes over them. They feed magic focus and mastery, and a great mage fighting nearby is far stronger. Deep mining can damage one.'),
    omen('flame', 'Fire or eruption', 'Wildfire or volcanic eruption.', 'Burned land gives less food until it regrows.'),
    omen('quake', 'Earthquake or chasm', 'The ground breaks.', 'Damages towns and can bring down wonders.'),
    omen('wave', 'Flood or tsunami', 'Water overruns the land.', 'Ruins harvests and kills.'),
    omen('storm', 'Hurricane', 'A great storm from the sea.', 'Batters coasts. Undersea towns are spared.'),
    omen('sun', 'Drought', 'Years without rain.', 'Harvests fail and fires become likely.'),
    omen('snow', 'Harsh winter', 'Cold beyond memory.', 'Harvests shrink.'),
    omen('skull', 'Plague, famine or the dead', 'Mass death, or the dead rising.', 'Great numbers of dead can wake an undead realm.'),
    E('scars', 'Blight, burn and flood', 'Marks left on the land by the undead, fire and water.', 'Each lowers the food that nearby settlements can grow, and fades with time. Blight lasts as long as the undead do.', { match: ['blight', 'burned', 'flooded', 'danger', 'fire-scarred', 'under water'] }),
  ] },

  { id: 'monsters', title: 'Monsters, heroes and legends', entries: [
    E('slaying', 'Ways to slay a great beast', 'Besides warriors and heroic weapons, a hunt may bring one great means.', 'Siege engines from skilled technology, a blessed blade from strong faith, or a great spell from a mage who can reach the lair. Each is told as its own legend.', { match: ['means', 'means tried'] }),
    E('den', 'Monster den', 'A breeding ground of lesser monsters.', 'Numbers grow with what the land can feed. An overcrowded den spills out in a stampede. Armies and hunters can wipe it out.', { icon: badge('den', '#7a2a1a'), syms: ['den'], group: 'dens', match: ['monster dens', 'crowding', 'numbers', 'land can feed', 'mood'] }),
    beast('dragon', 'Dragon', 'A winged terror of mountains and volcanoes.'), beast('frostwyrm', 'Frost wyrm', 'A serpent of the ice.'), beast('kraken', 'Kraken', 'A horror of the deep sea.'),
    beast('behemoth', 'Behemoth', 'A walking hill of flesh.'), beast('tyrant', 'Sand tyrant', 'The master of the dunes.'), beast('hydra', 'Elder hydra', 'A many-headed beast of the mire.'),
    beast('wolf', 'Great wolf', 'A Fenrir-like wolf of the cold north (from Norse myth).', 'The dire wolf dens near it breed faster.'),
    beast('lion', 'Iron-hide lion', 'A lion whose hide turns spears, like the Nemean lion of Greek myth.', 'Ordinary soldiers barely hurt it; it falls to a blessed blade, a great spell, siege engines or a relic.'),
    beast('phoenix', 'Phoenix', 'A bird of fire that is reborn from its ashes (Greek and Egyptian tradition).', 'When slain it returns after twenty to sixty years unless its ashes are secured, which a blessed blade or a mage makes likelier.'),
    beast('roc', 'Roc', 'A vast bird that carries off prey (Arabian tales).', 'It has a very long range and kills fewer people than it carries away. Two rocs may breed.'),
    beast('sphinx', 'Sphinx', 'A riddling beast of the desert (Greek and Egyptian myth).', 'A wise ruler or a hero of great wisdom can win by answering its riddle, with no battle. A wrong answer costs the whole party.'),
    beast('fox', 'Nine-tailed fox', 'A fox spirit that brings down crowns (Chinese and Japanese lore).', 'It does not raid. It bewitches a ruler, who makes rash wars while the court bleeds gold. A tail grows for each realm it ruins.'),
    beast('warden', 'Forest warden', 'The guardian of an ancient forest, after Humbaba of Mesopotamian myth.', 'It sleeps until its forest is settled or burned, then drives out everything near its lair.'),
    beast('stormbird', 'Storm bird', 'A thunder bird that steals relics (after Anzu, Mesopotamian myth).', 'It takes artifacts from the realms it raids and hoards them. Slaying it brings them back.'),
    beast('nian', 'Nian', 'A beast that comes at the turning of the year (Chinese folklore).', 'It feasts often. A realm that has survived it learns its fear of fire, noise and red, and then fights it far better.'),
    beast('horror', 'Strait horror', 'A many-headed monster of a narrow strait (after Scylla, Greek myth).', 'Ships that pass its strait lose more of their cargo, so the sea routes there pay a toll in goods.'),
    E('nature-beast', 'Temperament of a beast', 'Each great beast has one: devourer, hoarder, abductor or cursebringer.', 'A devourer kills more and takes little gold. A hoarder robs the richest places for its lair. An abductor carries off princes and princesses and keeps them in its lair. A cursebringer curses a royal house, which wastes away until the beast is slain.', { match: ['temperament', 'devourer', 'hoarder', 'abductor', 'cursebringer'] }),
    E('desire', 'What a beast wants', 'The deeds that feed a beast: gold, deaths, burned places, beaten hunters and more, by kind.', 'Each deed it does that it wants speeds its growth. Its potential also rises slowly once it is very old. Beasts cannot die of sickness or age.', { match: ['wants', 'feeds on', 'potential'] }),
    E('legendary', 'Legendary might', 'Might beyond a beast’s potential.', 'After a beast reaches its potential it keeps growing toward a share (40%) of the strongest realm that can reach its lair, closing 3% of the gap a year. A realm that grows too strong cannot easily farm the beasts near it. Might never falls.', { match: ['beyond its potential', 'legendary might'] }),
    E('report', 'Report of a beast', 'Word that a beast exists, carried by a witness, a refugee, an ally or a merchant.', 'A realm hunts a beast only after it knows of it. A witness must live to report, and the report takes time to arrive. A realm that has not been raided may still hunt, for the hoard, glory or a holy duty. Word of a beast that sleeps for ninety years fades.', { match: ['known to', 'known beasts', 'report'] }),
    E('rampage', 'Rampage', 'A provoked or starving beast that strikes every place around its lair, nearest first, whatever the realm.', 'A failed hunt, a secret provocation, hunger or a violated forest can start one. The number of places struck rises with the beast’s might. A realm that loses every place is destroyed, even if it never attacked. The realms that suffered hold the provoker responsible once they learn who it was.', { match: ['rampage', 'set off by'] }),
    E('provoked', 'Beast set loose', 'A grievance against a realm that provoked a beast that ravaged others.', 'The wronged ruler decides by temper: war, a demand for payment, or letting it pass. It is a lawful cause of war.', { match: ['goaded', 'goading', 'beast set loose'] }),
    E('protection', 'Protection and hunt request', 'A weak realm pays a stronger one to guard it from a beast, or to destroy it.', 'Protection costs yearly tribute and puts the protector’s soldiers in the threatened places, which leaves its own garrisons thinner. If the beast strikes and the protector does not come, the deal ends and the payer holds a grievance. A hunt request is a single payment.', { match: ['protection', 'hunt request', 'tribute'] }),
    E('hostage', 'Hostage and curse', 'A prince or princess carried off or cursed by a beast.', 'A hostage cannot inherit while held. Heroes of the realm may go to rescue; after years the beast may devour its captive. A curse wears a royal down until the beast is slain.', { match: ['hostages', 'under its curse', 'cursed by'] }),
    E('returns', 'Beasts that return', 'Some beasts come back to life, and new ones stir when too few remain.', 'A phoenix returns unless its ashes are secured. A hydra may regrow unless slain by a great spell. Dragons, great wolves and rocs may breed. About seven to ten great beasts live in a world at once.', { match: ['due to return', 'it will return'] }),
    E('might', 'Might', 'A beast’s strength.', 'Higher might means deadlier raids and a harder fight to slay it.', { match: ['might', 'territory', 'raids', 'lair', 'slain by', 'age'] }),
    E('hoard', 'Hoard', 'Treasure a beast has gathered from its raids.', 'It goes to the treasury of the realm that slays the beast.'),
    E('hero', 'Hero', 'A champion of renown.', 'Heroes lead hunts and quests; slaying a beast lifts a realm’s stability, legitimacy and prestige.'),
    E('wonder', 'Wonder of the world', 'A great work that takes years to build.', 'A town with a wonder can feed more people. Gates, walls, labyrinths and sanctums help it defend. It is lost if the town perishes.', { icon: badge('wonder', '#c99a1e'), syms: ['wonder'], group: 'wonders', match: ['wonders', 'great works'] }),
    E('weapon', 'Legendary creation', 'A famous weapon or work made by a master.', 'Recorded in the chronicle.'),
    E('curse', 'Curse', 'A doom laid upon a realm, such as by angered fae.', 'Harvests suffer for six years.'),
    E('undead', 'Undead dominion', 'A realm of the walking dead, born where great numbers have died.', 'Needs no food or supply, spreads blight, and draws crusades.', { match: ['undead'] }),
    E('ward', 'Ward', 'A protection that elves sing over their forests.', 'Their towns are much harder to attack for 30 years.'),
  ] },

  { id: 'chronicle', title: 'The chronicle', entries: [
    E('journal', 'Journal', 'The front page of the chronicle: latest news and the matters still unfolding, each with its own short history.', 'Open a matter to see its latest records; “Read older entries” shows them all.', { match: ['latest news', 'threats', 'concluded wars'] }),
    E('annals', 'All records', 'Every record ever written, a page at a time.', 'Jump to any century, decade or year, search by word, or filter by kind.', { match: ['read older entries'] }),
    E('summaries', 'Summaries', 'History told briefly: the whole story, each century and each decade, with its turning points.', ''),
    E('major', 'Major events', 'Records of high importance, such as wars, fallen realms and great deeds.', '', { match: ['major events only', 'turning points'] }),
    cat('war', 'A declaration of war.', 'Names the cause and the road the attacker must take.', 'swords'),
    cat('battle', 'A battle, siege or raid.', 'Shows both armies, their losses and supply.', 'burst'),
    cat('peace', 'A war coming to an end.', '', 'dove'),
    cat('disaster', 'Fire, quake, flood, storm, drought, winter, plague or famine.', '', 'quake'),
    cat('stampede', 'Monsters spilling out of an overcrowded den.', '', 'claw'),
    cat('monster', 'Deeds of the great beasts and those who hunt them.', '', 'claw'),
    cat('diplomacy', 'Trade, marriage, gifts, alliances, tribute and vassals.', '', 'scroll'),
    cat('legend', 'Heroes, wonders and marvels.', '', 'star'),
    cat('rise', 'A new power arising.', '', 'crown'),
    cat('fall', 'A realm coming to an end.', '', 'broken'),
    cat('politics', 'Successions, abdications, coups, revolts and scandals.', '', 'fist'),
    cat('court', 'The lives of rulers: changes of character, decisions and nicknames.', 'Hidden from the map unless switched on under Layers.', 'mask'),
    cat('religion', 'Faiths spreading, splitting and working miracles.', '', 'temple'),
    cat('craft', 'Mages rising, working, defecting and dying; wild surges, exhausted mines, scattered learning and sudden turns of policy.', 'Holy wars are filed under War, and schisms and purges under Faith.', 'wand'),
    cat('settlement', 'Towns founded, grown, emptied or resettled.', '', 'home'),
    cat('trade', 'Merchants, grain sales, salt shortages, guilds and heresy trials, embargoes, the slave trade, ransoms of the enslaved, slavery laws and slave revolts.', 'Revolts that are still going on appear in the journal under Revolts.', 'chain'),
    cat('lawless', 'Deserters, bandit camps, pirate havens, patrols, hired companies, titles of famous outlaws and captains, and the rare realm that one of them founds.', '', 'camp'),
    cat('demon', 'The demon sovereign: its birth, its corruptions, its wars and battles, the realms it takes, the heroes called against it, their epics and the aftermath when it falls.', 'Rare and large. Only one sovereign lives at a time.', 'skull'),
    cat('economy', 'Money matters: crushing taxes, empty treasuries, debased coin, ransoms, great festivals and works, and raiders in a ruler’s secret pay.', '', 'coins'),
    E('causes', 'Caused by and Led to', 'Links between records: what brought an event about and what followed.', 'History is a chain of causes; follow it in either direction.', { match: ['caused by', 'led to'] }),
    E('markers', 'Event markers', 'Round seals on the map showing where recent things happened.', 'Choose how many years and which kinds under Layers.', { icon: seal('swords'), group: 'events', match: ['event markers', 'event markers on the map'] }),
  ] },

  { id: 'demon', title: 'The demon sovereign and calamities', entries: [
    E('demon-sovereign', 'Demon sovereign', 'A demon king or queen: one born in the wilds that wants the whole world under its hand and never makes peace.', 'Only one lives at a time. It commands the monsters of the wild, corrupts rulers and takes realms, and cannot be killed by anyone but a hero blessed by the gods. The first is born in year 100; after a fall the next is born 100 years later.', { icon: seal('skull', CATS.demon.color), syms: ['skull'], match: ['demon king', 'demon queen', 'demon sovereign', 'sovereign'] }),
    E('demon-host', 'Host', 'The sovereign’s army of monsters, called from the dens and lairs near its seat, plus the soldiers of its dominions. It marches on one realm at a time and fights it battle after battle until the realm falls or the host is spent.', 'Every year the host fills a little toward the strength of the dens and great beasts within reach of the sovereign’s seat and dominions. The creatures it musters leave their dens, so clearing dens or slaying great beasts near it starves the host. Battles kill monsters for good. The people eaten in dominions fatten the dens nearby. A small host cannot go to war.', { match: ['host'] }),
    E('demon-fame', 'Fame', 'How widely the sovereign is feared.', 'Heroes are born as fame grows. Every realm it takes, every place it strikes and every hero it beats adds to it.', { match: ['fame'] }),
    E('demon-exposure', 'Exposure to the dark', 'How long a ruler has lived near the sovereign’s reach.', 'Each year near the sovereign (its seat or the capital of a dominion) adds exposure and the chance of corruption rises with it. Evil traits (tyrant, cruel, bloodthirsty, racist, greedy, paranoid, wrathful, maniac) raise it, and just, wise, pious, merciful and generous rulers resist. Strong faith helps.', { match: ['exposure', 'exposed to the dark'] }),
    E('demon-corruption', 'Corruption', 'A ruler sworn to the sovereign, by years of exposure or by defeat.', 'The ruler becomes a general (trait Corrupted) and the realm comes under the sovereign: it leaves its alliances and trade, makes no wars of its own, and each year part of its people are eaten or enslaved. An evil ruler is far easier to turn than a good one.', { match: ['corrupted', 'corruption of'] }),
    E('demon-general', 'General', 'A corrupted person who serves the sovereign.', 'A general is usually the ruler of a dominion. Others are outlaw captains or fallen heroes. Anyone can kill a general, though only a blessed hero can kill the sovereign. When a general dies the dominion is freed.', { match: ['general of the host', 'generals'] }),
    E('demon-dominion', 'Dominion', 'A realm under the sovereign. On the political map it is painted dark plum, the sovereign’s colour.', 'Every year about one person in a hundred is eaten by the monsters of the host and almost as many are driven into bondage. Production and stability fall and the realm’s soldiers join the host. A dominion is freed when its general falls, when its people revolt, or when the sovereign dies.', { match: ['dominion', 'dominions', 'under the dark'] }),
    E('demon-hero', 'Hero', 'A person marked by a god to answer the sovereign.', 'A hero rises when the sovereign becomes famous, and another rises when one dies or falls, for as long as it lives. They grow fast toward its might. Their road (saving villages, breaking its host, slaying generals, finding allies) is chronicled, and ends with a challenge. A hero wins more often than not, but can be beaten, and in rare cases falls to corruption and loses the blessing.', { icon: seal('star', CATS.demon.color), syms: ['star'], match: ['hero of the gods', 'the road of'] }),
    E('demon-epic', 'Epic', 'The summary of a hero’s journey, written when it ends.', 'Told for every hero, whether they win, lose, fall or fade.', { match: ['the song of'] }),
    E('demon-aftermath', 'After the sovereign falls', 'What becomes of those who served it.', 'By depth of corruption (years under it, evil traits, joining willingly): shallow, the hold breaks at once; medium, it fades over about ten years and some rulers are overthrown; deep, the ruler keeps faith with the dead sovereign and generals become renegades and cult leaders. Anyone can kill them.', { match: ['depth of corruption', 'fading', 'keeps faith'] }),
    E('demon-stigma', 'Stigma', 'The stain on a realm that served the sovereign.', 'Neighbours like it less for generations; the ruler may be called “the Tainted”. A realm that joined of its own will carries it much longer than one taken by force, and neighbours who suffered gain a grievance against it.', { match: ['stigma', 'the tainted'] }),
    E('calamity-great', 'Great calamity', 'A rare, wide disaster: great heatwave, everlasting winter, great hurricane, mega earthquake or great tsunami.', 'Each lasts a few years (heat), up to a decade (winter) or strikes at once. They kill many people over a wide region and blight the harvest, and the lands recover over decades.', { match: ['great heatwave', 'everlasting winter', 'great storm', 'mega earthquake', 'great wave'] }),
    E('calamity-fire', 'Neglected fire', 'A forest fire that nobody fought.', 'A realm tries to put out a fire in its lands, and its chance rises with a full treasury, steady rule and a diligent ruler, and falls with a slothful one. An unfought fire grows each year, can cross into other lands, and can become a firestorm.', { match: ['forest fire', 'is left to burn'] }),
    E('calamity-smoke', 'Smoke pall', 'The smoke of a very large fire.', 'It lies over the land for years, ruins harvests and kills people, mostly the old and young, until it clears.', { match: ['pall of smoke', 'smoke'] }),
  ] },

  { id: 'controls', title: 'Controls and panels', entries: [
    E('year', 'Year', 'The world advances one year at a time.', 'Every realm, town and beast acts once each year.'),
    E('seed', 'Seed', 'The number a world is grown from.', 'The same seed always makes the same world and the same history in the same version of the atlas.', { match: ['new random world', 'generate'] }),
    E('census', 'Census', 'Counts and charts of the world over time.', 'Drag along a chart to read any year.'),
    E('layers', 'Layers', 'Chooses the map’s colouring, markers, lines and paper.', '', { match: ['markers & map key', 'map layers'] }),
    E('landforms', 'Peaks, waters and landforms', 'Markers for mountains, rivers, lakes and other natural sights.', '', { icon: badge('peak'), group: 'nature', match: ['peaks, waters & landforms'] }),
    E('magicplaces', 'Magical places', 'Markers for sites touched by magic.', '', { icon: badge('ley_rift', '#7b49a8'), group: 'magic' }),
    E('locallandmarks', 'Local landmarks', 'Small sights that appear when you zoom in.', '', { icon: badge('shrine'), group: 'landmarks' }),
    E('resources', 'Minerals and resources', 'Markers for things the land offers.', 'See “Land, nature and disaster” for each kind.', { icon: badge('ore'), group: 'resources', match: ['minerals & resources', 'reserves', 'remaining'] }),
    E('beasts', 'Legendary beasts', 'Markers for the great monsters.', '', { icon: badge('dragon', '#8a1f14', '#b32a1a'), group: 'beasts' }),
    E('mananodes', 'Mana nodes', 'Markers for wells of magic.', '', { icon: badge('mana', '#3d62b8'), group: 'mana' }),
    E('version', 'Version', 'Each published stage of the atlas has a version number, such as 1.5.', 'A world’s history may differ between versions as rules improve.'),
  ] },
];

// short help for buttons, keyed by element id or action
export const HELP = {
  play: ['Play or pause', 'Let the years pass one by one. The space bar does the same.'],
  speed: ['Speed', 'How quickly years pass while playing.'],
  y1: ['Pass one year', ''], y10: ['Pass ten years', ''], y100: ['Pass a hundred years', 'Press again to stop.'],
  layerbtn: ['Layers', 'Map colours, markers and lines.'], sidebtn: ['Records', 'Show or hide the side panel.'], seedtoggle: ['Seed', 'Choose or share a world.'],
  random: ['New random world', 'Start a fresh history.'],
  zin: ['Zoom in', ''], zout: ['Zoom out', ''], zall: ['Whole world', 'Zoom out to see everything.'],
  'tab-chronicle': ['Chronicle', 'Journal, all records and summaries.'], 'tab-realms': ['Realms', 'Every realm, its wars and alliances.'], 'tab-gods': ['Gods', 'The creation myth, gods and faiths.'], 'tab-census': ['Census', 'Population and other figures over time.'], 'tab-guide': ['Guide', 'What every symbol, line and word means.'],
};

export const ENTRIES = SECTIONS.flatMap((s) => s.entries);
export const BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));
const clean = (s) => String(s).toLowerCase().replace(/[★⇅]/g, '').replace(/\([^)]*\)/g, '').replace(/[\d,]+/g, '').replace(/\s+/g, ' ').trim();
const INDEX = new Map();
for (const e of ENTRIES) for (const key of [e.term, ...(e.match || [])]) if (!INDEX.has(clean(key))) INDEX.set(clean(key), e);
// the entry a label on screen is talking about, if any
export const lookup = (label) => INDEX.get(clean(label)) || null;
export const bySymbol = (sym) => ENTRIES.find((e) => e.syms?.includes(sym)) || null;
export const byGroup = (g) => ENTRIES.find((e) => e.group === g) || null;
export const byLine = (l) => ENTRIES.find((e) => e.line === l) || null;
