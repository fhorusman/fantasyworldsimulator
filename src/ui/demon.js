// What the cards and the journal say about the demon sovereign, its dominions, the heroes who answer it,
// and the realms still carrying the stain of having served it.
import { songsAboutCard } from './song.js';
import { aimCard, metCard, heartCard } from './aim.js';
import { bodyCard, marksList } from './body.js';
import { mindCard } from './mind.js';
import { CATS } from '../sim/defs.js';
import { fullName } from '../sim/realms.js';
import { REBIRTH } from '../sim/demon.js';
import { NATURES, BELIEFS } from '../sim/heroes.js';
import { CLASSES, TONES, FATES } from '../sim/endings.js';
import { SIN, WAR_MIN, WAR_MAX } from '../sim/sins.js';
import { ANSWERS } from '../sim/reckoning.js';
import { OUTCOMES as KNIFE, METHODS } from '../sim/assassins.js';
import { CARDS } from '../sim/trials.js';
import { HERO_TRAITS, traitsOf, STRAIN_BREAK } from '../sim/herotraits.js';
import { withHero, sweethearts, inHarem, HEARTS, STATES, pairOf } from '../sim/company.js';
import { OUTCOMES } from '../sim/summit.js';
import { nameOf, powOf, strength } from '../sim/legion.js';
import { esc, num, link, rows, img, meter, table } from './html.js';

const SEAL = (sym) => ({ t: 'seal', sym, color: CATS.demon.color });
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const END = { maimed: 'Could go no farther', victory: 'Victory over the sovereign', 'victory-death': 'Victory, at the cost of life', defeat: 'Slain by the sovereign', broken: 'Broken by the sovereign', corruption: 'Fell to corruption', faded: 'Died with the sovereign unbeaten', peace: 'The sovereign fell to another hand', beast: 'Slain by a great beast', assassinated: 'Murdered by an assassin', shared: 'Victory, beside another hero', summit: 'Slain at the summit of heroes', backstab: 'Victory, then betrayal', captured: 'Taken alive by the sovereign', succession: 'Became the next sovereign' };
const STANDING = { rising: 'Hero of the gods', fallen: 'Fallen hero', captive: 'Captive hero', sovereign: 'Hero turned sovereign', redeemed: 'Hero brought back' };

const personLink = (sim, id) => link('person', id, fullName(sim.chars[id]));

export const sovereignOf = (sim, id) => {
  const D = sim.demon;
  if (D?.sovereign && D.sovereign.id === +id) return { s: D.sovereign, alive: true };
  const r = D?.reigns.find((x) => x.id === +id);
  return r ? { s: r, alive: false } : null;
};

export function sovereignCard(sim, id) {
  const f = sovereignOf(sim, id);
  if (!f) return '';
  const { s, alive } = f;
  const doms = alive ? s.dominions.map((i) => sim.realms[i]) : [];
  const gens = alive ? s.generals.map((i) => sim.chars[i]).filter((c) => c.alive) : [];
  const walking = sim.demon.heroes.filter((h) => h.status === 'rising' && h.sovereign === s.id);
  return `<header class="card-head">${img({ t: 'badge', sym: 'skull', ring: '#6b1030', tint: '#6b1030' }, 54)}<div><h3>${esc(s.name)} ${esc(s.by)}</h3><p>${esc(s.title)}${alive ? '' : ` · slain in year ${s.died}`}</p></div></header>`
    + rows([
      [s.formerHero != null ? 'Rose' : 'Born', `Year ${s.born} <small>${esc(s.seat || sim.placeName(s.cell ?? 0))}</small>`],
      ['Once the hero', s.formerHero != null ? heroLink(sim, sim.demon.heroes[s.formerHero]) : ''],
      ['Ruling sin', s.sin ? `${esc(SIN[s.sin].name)} <small>${alive && s.known == null ? 'not yet known to the world' : esc(SIN[s.sin].opening)}</small>` : ''],
      ['Strength', s.mighty ? 'Exceptional' : ''],
      ['World held', alive ? `${Math.round(s.share * 100)}% of settled places` : s.peak != null ? `${Math.round(s.peak * 100)}% at its height` : ''],
      ['Servants', s.sin ? esc(SIN[s.sin].servants) : ''],
      ['Guards', s.guards ? esc(s.guards.map((g) => `${g.name}${g.alive ? '' : ' (broken)'}`).join(', ')) : ''],
      ['Castle', s.castle ? link('castle', s.id, s.castle.kind) : ''],
      ['Now at', alive && s.trail ? `${esc(s.trail[s.trail.length - 1].name)}${s.wounds ? ' <small>wounded and healing</small>' : ''}` : ''],
      ['War', alive ? `<small>no throne falls before year ${s.born + WAR_MIN}; none lasts past ${s.born + WAR_MAX}</small>` : ''],
      ['Reign', alive ? `${sim.year - s.born} years and counting` : `${s.died - s.born} years`],
      ['Might', alive ? num(s.power) : num(s.power)],
      ['Host', alive ? `${num(s.host)} <small>of ${num(s.reach || 0)} that the dens and beasts in its reach could field</small>` : ''],
      ['Fame', num(s.fame)],
      ['Dominions', alive ? (doms.length ? listOf(doms.map((r) => link('realm', r.id, r.name))) : 'None yet') : `${s.dominions ?? 0} at the end`],
      ['Generals', alive ? (gens.length ? esc(listOf(gens.slice(0, 6).map((c) => fullName(c)))) : '') : ''],
      ['Consorts', s.family?.consorts ? `${s.family.consorts}${s.family.spouses.length ? ` <small>${s.family.spouses.map((p) => personLink(sim, p.ch)).join(', ')}</small>` : ''}` : ''],
      ['Children', s.family?.born ? `${s.family.born} <small>${s.family.grown} grown${s.sin === 'lust' ? `, ${s.family.ready} fit for war duty` : ''}</small>` : ''],
      ['Princes and princesses', s.family?.children.length ? s.family.children.map((i) => `${personLink(sim, i)}${sim.chars[i].alive ? '' : ' <small>dead</small>'}`).join(', ') : ''],
      ['Young at the fall', s.family?.after?.young ? `${s.family.after.young} <small>${s.family.after.hidden} hidden, ${s.family.after.fostered} fostered, ${s.family.after.shunned} shunned</small>` : ''],
      ['Assassins', s.sin && s.knives ? `${s.knives} sent <small>${esc(METHODS[s.sin].label.toLowerCase())}</small>` : ''],
      ['Fronts', alive && s.fronts?.length ? listOf(s.fronts.map((f) => `${link('camp', f.id, f.general.name)} <small>against ${esc(sim.realms[f.realm].name)}</small>`)) : alive ? 'None at the moment' : ''],
      ['In reserve', alive && s.reserve ? esc(compLine(s.reserve)) : ''],
      ['Realms taken', num(s.taken)],
      ['People eaten', num(s.eaten)], ['People enslaved', num(s.enslaved)], ['Killed in its wars', num(s.killed)],
      ['Answered by', walking.length ? listOf(walking.map((h) => link('hero', h.id, fullName(sim.chars[h.ch])))) : alive ? 'No hero yet: heroes come as its fame grows' : ''],
      ['Slain by', !alive && s.slayer != null ? link('hero', s.slayer, fullName(sim.chars[sim.demon.heroes[s.slayer].ch])) : ''],
      ['Throne', alive && s.weakUntil ? `Not yet in hand <small>weakened until year ${s.weakUntil}</small>` : ''],
      ['Laid it down', !alive && s.redeemed ? `Year ${s.died}` : ''],
      ['Succeeded by', !alive && s.heir != null ? sovLink(sim, s.heir) : ''],
      ['Next born', !alive && s.heir == null ? `Year ${s.died + REBIRTH}` : ''],
    ])
    + mindCard(s.mind, { female: s.female, alive, title: 'What it carries', strain: false })
    + marksList(s)
    + heartCard(sim, s);
}

export function heroCard(sim, id) {
  const h = sim.demon.heroes[id];
  if (!h) return '';
  const c = sim.chars[h.ch], home = sim.settlements[h.home], god = sim.gods[h.god], S = sim.demon.sovereign;
  return `<header class="card-head">${img({ t: 'badge', sym: 'star', ring: '#a87a00', tint: '#a87a00' }, 54)}<div><h3>${esc(fullName(c))}</h3><p>${esc(STANDING[h.status] || 'Hero')} · called in year ${h.called}</p></div></header>`
    + rows([
      ['Home', `${link('settlement', home.id, home.name)}, ${link('realm', h.realm, sim.realms[h.realm].name)}`],
      ['Blessed by', `${esc(god.name)} <small>${esc(god.title)}</small>`],
      ['Nature', `${esc(NATURES[h.nature].label)} <small>${esc(NATURES[h.nature].what)}</small>`],
      ['Believes in', `${esc(BELIEFS[h.belief].label)} <small>${esc(BELIEFS[h.belief].what)}</small>`],
      ['Now at', h.status === 'rising' ? stopName(h.road[h.road.length - 1]) : ''],
      ['Fame', num(h.renown)],
      ['Strain', h.status === 'rising' && h.strain ? `${h.strain} of ${STRAIN_BREAK} <small>at ${STRAIN_BREAK} the hero breaks</small>` : ''],
      ['Might', h.status === 'rising' ? `${num(h.might)}${S ? ` <small>of ${num(S.power)}, the sovereign’s</small>` : ''}` : num(h.might)],
      ['Allies', h.allies.length ? listOf(h.allies.map((i) => link('realm', i, sim.realms[i].name))) : ''],
      ['Deeds', num(h.feats.length)],
      ['Fled the throne', h.retreats ? `${h.retreats} time${h.retreats === 1 ? '' : 's'} <small>knows ${h.weakness} weakness${h.weakness === 1 ? '' : 'es'} of the enemy</small>` : ''],
      ['Party', partyOf(sim, h)],
      ['Harem', inHarem(h) ? `${sweethearts(h).length} sweethearts <small>since year ${h.harem}</small>` : ''],
      ['Sworn with', h.status === 'rising' && sim.demon.oath?.until >= sim.year && sim.demon.oath.ids.includes(h.id) ? listOf(sim.demon.oath.ids.filter((i) => i !== h.id && sim.demon.heroes[i].status === 'rising').map((i) => heroLink(sim, sim.demon.heroes[i]))) : ''],
      ['Summits', (sim.demon.summits || []).filter((m) => m.heroes.includes(h.id)).map((m) => link('event', m.event, `Year ${m.year}: ${OUTCOMES[m.kind].toLowerCase()}`)).join(', ')],
      ['Promised', h.promise ? `${link('person', h.promise.ch, fullName(sim.chars[h.promise.ch]))} <small>and the crown of ${esc(sim.realms[h.promise.realm].name)}, since year ${h.promise.year}</small>` : ''],
      ['Outcome', h.status === 'rising' ? 'Still on the road' : esc(END[h.end] || h.end)],
      ['Ending', h.fate ? `${esc(CLASSES[h.fate.cls])}: ${esc(FATES[h.fate.key].label)} <small>told as ${esc(TONES[h.fate.tone].toLowerCase())}. ${esc(h.fate.text)}</small>` : ''],
      ['Became', h.became != null ? sovLink(sim, h.became) : ''],
    ])
    + mindCard(c.mind, { female: c.female, alive: c.alive, strain: false })
    + aimCard(sim, c)
    + songsAboutCard(sim, c.id)
    + bodyCard(sim, c)
    + metCard(sim, h)
    + traitList(h)
    + trialList(h)
    + knifeList(h)
    + companyList(sim, h)
    + heartList(sim, h)
    + heroList(sim, h)
    + roadList(h)
    + (h.epic ? `<h4>The epic</h4><p>${esc(h.epic)}</p>` : '');
}

export const sovLink = (sim, id) => { const f = sovereignOf(sim, id); return f ? link('sovereign', id, `${f.s.name} ${f.s.by}`) : ''; };

const heroLink = (sim, h) => link('hero', h.id, fullName(sim.chars[h.ch]));

function partyOf(sim, h) {
  const D = sim.demon;
  if (h.status !== 'rising') return '';
  if (h.party != null) return `Follows ${heroLink(sim, D.heroes[h.party])}`;
  const f = D.heroes.filter((o) => o.status === 'rising' && o.party === h.id);
  return f.length ? `Leads ${listOf(f.map((o) => heroLink(sim, o)))}` : '';
}

function traitList(h) {
  const list = traitsOf(h);
  if (!list.length) return '';
  return `<h4>Traits</h4><ul class="plain">${list.map((t) => `<li><b>${esc(HERO_TRAITS[t.key].label)}</b> <small>${HERO_TRAITS[t.key].kind === 'scar' ? 'scar · ' : ''}since year ${t.year}. ${esc(HERO_TRAITS[t.key].what)}</small></li>`).join('')}</ul>`;
}

function trialList(h) {
  if (!h.trials?.length) return '';
  const row = (t) => `<li>${link('event', t.event, CARDS[t.card].title)} <small>year ${t.year} · ${esc(CARDS[t.card].answers.find((a) => a.key === t.answer).label)} → ${esc(HERO_TRAITS[t.trait].label)}</small></li>`;
  return `<h4>Trials</h4><ul class="plain">${h.trials.map(row).join('')}</ul>`;
}

function knifeList(h) {
  if (!h.knives?.length) return '';
  return `<h4>Assassins</h4><ul class="plain">${h.knives.map((k) => `<li>${link('event', k.saved ?? k.event, KNIFE[k.outcome])} <small>year ${k.year}</small></li>`).join('')}</ul>`;
}

const FATE = { with: '', fell: 'died', left: 'left', betrayed: 'betrayed the hero', parted: 'parted at the road’s end' };

function companyList(sim, h) {
  if (!h.company?.length) return '';
  const row = (m) => {
    const c = sim.chars[m.ch];
    const state = m.status === 'with' ? `${m.lover ? 'sweetheart · ' : ''}bond ${Math.round(m.bond)} · grievance ${Math.round(m.grievance)}` : `${FATE[m.status]} in year ${m.ended}`;
    return `<li>${link('person', c.id, fullName(c))} <small>${esc(m.why)}, from year ${m.joined} · ${state}</small></li>`;
  };
  return `<h4>Companions${h.status === 'rising' ? ` <small>${withHero(h).length} on the road</small>` : ''}</h4><ul class="plain">${h.company.map(row).join('')}</ul>`;
}

function heartList(sim, h) {
  const loves = sweethearts(h), rows = [];
  for (let i = 0; i < loves.length; i++) for (let j = i + 1; j < loves.length; j++) {
    const a = loves[i], b = loves[j], t = h.hearts?.[a.ch < b.ch ? `${a.ch}:${b.ch}` : `${b.ch}:${a.ch}`];
    if (t) rows.push(`<li>${link('person', a.ch, fullName(sim.chars[a.ch]))} and ${link('person', b.ch, fullName(sim.chars[b.ch]))} <small>${esc(HEARTS[t.state])} · regard ${Math.round(t.regard)}</small></li>`);
  }
  return rows.length ? `<h4>Between the sweethearts</h4><ul class="plain">${rows.join('')}</ul>` : '';
}

function heroList(sim, h) {
  const list = sim.demon.heroes.filter((o) => o !== h).map((o) => ({ o, p: pairOf(sim.demon, h, o) })).filter((x) => x.p && x.p.state !== 'stranger');
  if (!list.length) return '';
  return `<h4>Other heroes</h4><ul class="plain">${list.map(({ o, p }) => `<li>${heroLink(sim, o)} <small>${esc(STATES[p.state])} since year ${p.since} · regard ${Math.round(p.regard)}${o.status === 'rising' ? '' : ' · road ended'}</small></li>`).join('')}</ul>`;
}

const stopName = (s) => (s.settlement != null ? link('settlement', s.settlement, s.name) : esc(s.name));

// the road, stop by stop, numbered as on the map, with what was done at each
export function roadList(h) {
  return `<h4>The road</h4><ol class="road">${h.road.map((s, i) => `<li>${stopName(s)} <small>${i ? `year ${s.year}${s.sea ? ', by water' : ''}${s.retreat ? ', in flight' : ''}` : `home, year ${s.year}`}</small>${s.feats.length ? `<ul class="plain">${s.feats.map((k) => `<li>${link('event', h.feats[k].event, h.feats[k].text)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>`;
}

// the realm card: dominion, exposure, stigma
export function demonCard(sim, r) {
  const D = sim.demon, dom = r.dominion, ruler = sim.ruler(r);
  const exp = ruler?.exposure || 0, st = r.stigma;
  const heard = D?.reckoning?.sovereign === D?.sovereign?.id && D?.reckoning?.answers[r.id];
  if (!dom && !st && exp < 1.5 && !r.fading && !r.renegade && !heard) return '';
  const S = D?.sovereign;
  return `<h4>The demon sovereign</h4>${rows([
    ['Under the sovereign', dom ? `${S ? link('sovereign', S.id, `${S.name} ${S.by}`) : 'the dead sovereign'} since year ${dom.year} <small>${dom.willing ? 'joined willingly' : 'taken by force'}</small>` : ''],
    ['General', dom ? esc(fullName(sim.chars[dom.general])) : ''],
    ['Eaten and enslaved', dom ? `${num(dom.eaten)} eaten, ${num(dom.slaves)} in bondage` : ''],
    ['The hold is fading', r.fading ? `Ends in year ${r.fading.until}` : ''],
    ['Kept faith with the dead', r.renegade ? `Since year ${r.renegade.year}: the ruler never let the oath go` : ''],
    ['News of the new sovereign', S && D.reckoning?.sovereign === S.id && D.reckoning.answers[r.id] ? ANSWERS[D.reckoning.answers[r.id]] : ''],
    ['Stigma', st ? `${st.heavy ? 'Heavy' : 'Light'}: ${Math.round(st.value * 100)}% <small>since year ${st.year}. ${st.heavy ? 'It joined of its own will.' : 'It was taken against its will.'}</small>` : ''],
  ])}${!dom && exp >= 1.5 ? meter('Ruler’s exposure to the dark', Math.min(1, exp / 25)) : ''}`;
}

// ongoing matters for the journal
export function demonMatters(sim) {
  const out = [], D = sim.demon;
  if (!D) return out;
  const S = D.sovereign;
  if (S) {
    out.push({ key: `sovereign:${S.id}`, group: 'The demon sovereign', scope: `sovereign:${S.id}`, title: `${S.title} ${S.name}`, icon: SEAL('skull'), status: `${S.dominions.length} dominion${S.dominions.length === 1 ? '' : 's'} · host ${num(S.host)}`, ids: S.events, show: S.events[S.events.length - 1],
      body: `<p>${link('sovereign', S.id, `${S.name} ${S.by}`)} has ruled the dark for ${sim.year - S.born} years and wants the whole world under its hand. It corrupts rulers, takes realms and feeds on their people, and only a blessed hero can kill it.</p>` });
    for (const id of S.dominions) {
      const r = sim.realms[id], d = r.dominion;
      if (!d) continue;
      out.push({ key: `dominion:${id}`, group: 'The demon sovereign', scope: `realm:${id}`, title: `${r.name} under the dark`, icon: SEAL('mask'), status: `Since year ${d.year} · ${d.willing ? 'joined willingly' : 'taken by force'}`, ids: r.history, show: d.event,
        body: `<p>${link('realm', id, r.name)} answers to ${link('sovereign', S.id, S.name)}. Each year its people are eaten by the host or driven into bondage.</p>` });
    }
  } else if (sim.year < D.nextBirth && D.reigns.length) {
    const last = D.reigns[D.reigns.length - 1];
    out.push({ key: 'sovereign-wait', group: 'The demon sovereign', scope: `sovereign:${last.id}`, title: 'The quiet after the dark', icon: SEAL('dove'), status: `Next born in year ${D.nextBirth}`, ids: last.events, show: last.events[last.events.length - 1], body: `<p>${esc(last.name)} ${esc(last.by)} is dead. Another will be born in year ${D.nextBirth}.</p>` });
  }
  for (const h of D.heroes) {
    if (h.status !== 'rising') continue;
    const c = sim.chars[h.ch];
    out.push({ key: `hero:${h.id}`, group: 'Heroes', scope: `hero:${h.id}`, title: `The road of ${fullName(c)}`, icon: SEAL('star'), status: `${h.feats.length} deed${h.feats.length === 1 ? '' : 's'} · ${withHero(h).length} companion${withHero(h).length === 1 ? '' : 's'} · might ${num(h.might)}`, ids: h.events, show: h.events[h.events.length - 1],
      body: `<p>${link('hero', h.id, fullName(c))} of ${link('realm', h.realm, sim.realms[h.realm].name)} walks out against the sovereign, with the blessing of ${esc(sim.gods[h.god].name)}. Nature: ${esc(NATURES[h.nature].label.toLowerCase())}. Now at ${stopName(h.road[h.road.length - 1])}.</p>` });
  }
  for (const f of sim.calamity?.fires || []) {
    if (f.out) continue;
    out.push({ key: `fire:${f.id}`, group: 'Threats', scope: `realm:${f.realm}`, title: `Fire near ${sim.placeName(f.cell)}`, icon: eventSpec('flame'), status: `Burning since year ${f.start} · ${num(f.burned * 100)} km² lost`, ids: f.events, show: f.events[f.events.length - 1], body: `<p>A forest fire burns in the lands of ${link('realm', f.realm, sim.realms[f.realm].name)}.</p>` });
  }
  for (const m of sim.calamity?.smoke || []) {
    if (m.done) continue;
    out.push({ key: `smoke:${m.fire}`, group: 'Threats', scope: `event:${m.event}`, title: `Smoke over ${m.name}`, icon: eventSpec('sun'), status: `Clears in year ${m.until + 1} · ${num(m.dead)} dead so far`, ids: [m.event], show: m.event, body: '<p>The smoke of a forest fire nobody fought lies on the land and kills the old and the young.</p>' });
  }
  return out;
}
const eventSpec = (sym) => ({ t: 'seal', sym, color: CATS.disaster.color });

const compLine = (comp, n = 4) => Object.entries(comp).sort((a, b) => b[1] * powOf(b[0]) - a[1] * powOf(a[0])).slice(0, n).map(([k, c]) => `${num(c)} ${nameOf(k).toLowerCase()}`).join(', ') || 'nothing';

export function castleCard(sim, id) {
  const f = sovereignOf(sim, id), C = f?.s.castle;
  if (!C) return '<p>No such castle.</p>';
  const { s, alive } = f;
  return `<header class="card-head">${img({ t: 'badge', sym: 'castle', ring: '#4a0a3a', tint: '#4a0a3a' }, 54)}<div><h3>${esc(C.kind)}</h3><p>${C.ruin ? 'In ruins' : C.done != null ? 'Seat of the sovereign' : 'Being built'}</p></div></header>`
    + rows([
      ['Master', link('sovereign', s.id, `${s.name} ${s.by}`)],
      ['Stands in', esc(C.place)],
      ['Finished', C.done != null ? `Year ${C.done}` : `${Math.round(C.progress * 100)}% built`],
      ['Held by', s.sin ? esc(SIN[s.sin].servants) : ''],
      ['Guards standing', alive ? `${s.guards.filter((g) => g.alive).length} of ${s.guards.length}` : ''],
    ]);
}

export const frontOf = (sim, id) => {
  const S = sim.demon?.sovereign;
  const f = S?.fronts?.find((x) => x.id === +id);
  return f ? { f, S } : null;
};

// the card for a camp: the host in it, its commander, what it has done
export function frontCard(sim, id) {
  const o = frontOf(sim, id);
  if (!o) return '<p>This camp has been struck. The host moved on or was destroyed.</p>';
  const { f, S } = o, r = sim.realms[f.realm];
  const body = Object.entries(f.army).sort((a, b) => b[1] * powOf(b[0]) - a[1] * powOf(a[0])).map(([k, n]) => [nameOf(k), num(n), num(n * powOf(k))]);
  return `<header class="card-head">${img({ t: 'badge', sym: 'den', ring: '#6b1030', tint: '#6b1030' }, 54)}<div><h3>Host of ${esc(f.general.name)}</h3><p>${f.state === 'marching' ? 'On the march' : 'In camp'} for ${esc(S.name)} ${esc(S.by)}</p></div></header>`
    + rows([
      ['Against', link('realm', r.id, r.name)],
      ['Commander', esc(f.general.name) + (f.general.warlord ? ' <small>a warlord raised from the host</small>' : '')],
      ['Strength', num(strength(f.army))],
      ['Fed', f.starved ? 'Hungry, fighting badly' : f.food > 0 ? 'Fed' : 'Short of food'],
      ['Battles', `${f.won} won, ${f.lost} lost, ${f.drawn} held off, since year ${f.start}`],
      ['Places held', String(f.held.length)],
      ['People eaten', num(f.eaten)],
      ['Eaten of its own', f.ate ? num(f.ate) : ''],
      ['Route', f.state === 'marching' ? `${num(f.route.km)} km by ${esc(f.route.how)}` : ''],
    ]) + table('The host', ['Kind', 'Creatures', 'Strength'], body);
}
