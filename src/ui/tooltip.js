// The tooltip balloon: a name and a short note for whatever the pointer rests on
// (press and hold on a touch screen). Words come from the dictionary and the world.
import { relicHolderText } from '../sim/holy.js';
import { titleOf, fullName as personName, traitText } from '../sim/folk.js';
import { RITES, OMENS } from '../sim/rites.js';
import { KINDS as CREEDS } from '../sim/creed.js';
import { FACES as CULTFACES } from '../sim/cults.js';
import { HERO_TRAITS } from '../sim/herotraits.js';
import { STATUS, statusOf } from '../sim/wonders.js';
import { mageName, powerWord, loyaltyWord } from '../sim/mages.js';
const KINDS_LABEL = { bandit: 'Bandit camp', pirate: 'Pirate haven', company: 'Mercenary company' };
import { CATS, RACES, NATURES, tierName } from '../sim/defs.js';
import { handName, handTitle } from '../sim/hands.js';
import { RESOURCES } from '../gen/features.js';
import { BIOMES, CELL } from '../gen/constants.js';
import { BY_ID, HELP, lookup, bySymbol, byGroup } from './dictionary.js';
import { esc, num, cap } from './html.js';
import { leanings } from './culture.js';
import { sexSign } from './people.js';
import { said } from './view.js';
import { notable } from '../sim/notable.js';
import { fullName } from '../sim/realms.js';
import { traitNames } from '../sim/rulers.js';
import { natureLine } from '../sim/peoples.js';
import { strength } from '../sim/legion.js';
import { cover, coverWord, STANDS } from '../sim/frontiers.js';

const clip = (s, n = 150) => { const t = String(s || ''); if (t.length <= n) return t; const cut = t.slice(0, n); return `${cut.slice(0, cut.lastIndexOf(' '))}…`; };
const note = (title, text = '', kind = '') => ({ title, kind, text });
export const fromEntry = (id, full = true) => {
  const e = BY_ID.get(id);
  return e ? note(e.term, full && e.game ? `${e.what} ${e.game}` : e.what) : null;
};

const settlementEntry = (tier, kind) => (kind === 'capital' ? 'set-capital' : kind === 'ruin' ? 'set-ruin' : kind === 'fort' ? 'set-fort' : kind === 'post' ? 'set-post' : +tier === 3 ? 'set-city' : +tier === 2 ? 'set-town' : 'set-village');
// what a painted marker means
export function describeIcon(code) {
  if (!code) return null;
  if (code.startsWith('set:')) { const [, tier, kind] = code.split(':'); return fromEntry(settlementEntry(tier, kind), false); }
  const e = bySymbol(code);
  return e ? fromEntry(e.id, false) : null;
}

// a particular thing in the world
export function describeItem(sim, item) {
  if (!item) return null;
  const { feat } = sim;
  const ref = item.ref;
  switch (item.kind) {
    case 'settlement': {
      const s = sim.settlements[item.id], r = sim.realms[s.realm];
      if (s.state !== 'alive') return note(s.name, `${cap(s.cause || 'abandoned')}. Empty since year ${s.stateYear}.`, 'Ruins');
      return note(s.name, `${num(s.pop)} people of the ${RACES[s.race].name}, ruled by ${r.name}.${s.need ? ` ${num(s.garrison)} soldiers on watch: ${coverWord(cover(s)).toLowerCase()}.` : ''}`, `${s.capital ? 'Capital ' : ''}${tierName(s)}`);
    }
    case 'realm': {
      const r = sim.realms[item.id];
      const who = r.alive ? sim.ruler(r) : null;
      return note(r.name, r.alive ? `${who ? `${sim.rulerTitle(r)} ${sexSign(who.female)} rules ` : ''}${num(r.population)} people in ${num(r.places)} settlement${r.places === 1 ? '' : 's'}.${who?.traits?.length ? ` Ruler: ${traitNames(who).join(', ').toLowerCase()}.` : ''}` : `Fell in year ${r.fallen}.`, `${r.gov} of the ${RACES[r.race].name}`);
    }
    case 'event': { const e = sim.events[item.id]; return note(e.title, clip(said(e)), `Year ${e.year} · ${CATS[e.cat].label}`); }
    case 'sovereign': { const f = sim.demon?.sovereign?.id === item.id ? sim.demon.sovereign : sim.demon?.reigns.find((r) => r.id === item.id); return f ? note(`${f.name} ${f.by}`, f.died != null ? `${f.title}, slain in year ${f.died}.` : `${f.title} of might ${num(f.power)}. It corrupts rulers and feeds on the people of its dominions, and only a blessed hero can kill it.`, 'The demon sovereign') : null; }
    case 'castle': { const s = sim.demon?.sovereign?.id === item.id ? sim.demon.sovereign : sim.demon?.reigns.find((r) => r.id === item.id), C = s?.castle; return C ? note(C.kind, C.ruin ? `The ruined seat of ${s.name}.` : C.done != null ? `The seat of ${s.name}, held by its servants.` : `Being built for ${s.name}: ${Math.round(C.progress * 100)}% done.`, 'Demon sovereign') : null; }
    case 'camp': { const S = sim.demon?.sovereign, f = S?.fronts?.find((x) => x.id === item.id); return f ? note(`Host of ${f.general.name}`, `${f.state === 'marching' ? 'Marching on' : 'Camped before'} ${sim.realms[f.realm].name}, ${num(strength(f.army))} strong.`, 'Demon sovereign') : note('Camp', 'Struck.'); }
    case 'hero': { const h = sim.demon?.heroes[item.id]; const c = h && sim.chars[h.ch]; return h ? note(c.name, h.status === 'rising' ? `A hero marked by ${sim.gods[h.god].name}, still on the road.${h.traits?.length ? ` Called ${h.traits.map((t) => HERO_TRAITS[t.key].label.toLowerCase()).join(', ')}.` : ''}` : clip(h.epic || ''), `Hero · called in year ${h.called}`) : null; }
    case 'beast': { const b = sim.beasts[item.id]; return note(b.name, b.alive ? `A ${NATURES[b.nature].label.toLowerCase()} of might ${num(b.power)}${b.rampage ? ', on a rampage' : ''}. It raids lands within ${num(b.radius * CELL)} km of its lair.` : `Slain by ${b.slainBy || 'persons unknown'}${b.rebirth ? '. It will return.' : '.'}`, b.label); }
    case 'den': { const d = sim.dens[item.id]; return note(d.species.name, d.alive ? `${num(d.pop)} creatures on land that feeds ${num(d.cap)}.${d.pop > d.cap * 1.15 ? ' Overcrowded: a stampede threatens.' : ''}` : 'Wiped out.', `Monster den · ${d.name}`); }
    case 'poi': { const p = feat.pois.find((q) => q.id === item.id); return note(p.name, clip(p.desc), BY_ID.get(`poi-${p.type}`)?.term || cap(p.type.replace(/_/g, ' '))); }
    case 'resource': { const r = feat.resources.find((q) => q.id === item.id); const e = BY_ID.get(`res-${r.kind}`); return note(r.vein || RESOURCES[r.kind].name, e ? e.what : '', RESOURCES[r.kind].name); }
    case 'outer': { const g = sim.outer.gods[item.id]; return note(`${g.name} ${g.epithet}`, `An outer god, outside the pantheon, ${g.state}. It gives no blessing and takes no side. ${g.signs} signs seen.`, 'outer'); }
    case 'age': { const a = sim.ages.list[item.id]; return note(a.name, a.end == null ? `The present age, begun in year ${a.start}.` : `Year ${a.start} to ${a.end}, ${a.end - a.start} years.`, 'age'); }
    case 'prophecy': { const x = sim.prophecy.list[item.id], p = sim.folk.people[x.prophet]; return note(`Prophecy of ${p.name} ${p.house}`, `Foretells ${x.text}. ${x.state === 'pending' ? `Due in year ${x.due}.` : x.state === 'fulfilled' ? 'It came true.' : 'It came to nothing.'}`, 'prophecy'); }
    case 'saint': { const c = sim.saints.list[item.id], p = sim.folk.people[c.person]; return note(`${c.state === 'venerated' ? '' : 'Saint '}${p.name} ${p.house}`, `Dead ${sim.year - c.died} years. ${c.state === 'forgotten' ? 'Forgotten.' : c.state === 'venerated' ? 'Prayed to by the people, not yet named by the temple.' : c.state === 'ascended' ? 'Ascended, and now a patron.' : 'Named a saint; a shrine draws offerings.'} ${c.miracles} miracle${c.miracles === 1 ? '' : 's'} told.`, 'saint'); }
    case 'cult': { const c = sim.cults.list[item.id], L = sim.folk.people[c.leader]; return note(`The ${CULTFACES[c.sin].face} of ${L.name}`, `A cult of ${c.sin}, about ${c.followers ?? c.size} followers. ${c.state === 'ended' ? `It ended: ${c.how}.` : c.state === 'ruling' ? `It rules ${sim.realms[c.realm].name}.` : `It is ${c.state}.`}`, 'cult'); }
    case 'creed': { const h = sim.creed.list[item.id], p = sim.folk.people[h.person]; return note(`${p.name}, preacher of ${CREEDS[h.kind].label}`, `Teaches against the ${sim.religions[h.faith].name}. ${h.ended ? 'It has ended.' : `${h.followers.toLocaleString('en')} followers.`}`, 'Heresy'); }
    case 'rite': { const r = sim.rites.gods[item.id]; return note(RITES[r.domain][0], `Kept ${r.held} times by the faithful of ${sim.gods[r.god].name}, ${r.season}.`, 'Great rite'); }
    case 'omen': { const o = sim.rites.omens[item.id]; return note(`Omen of ${o.rite}`, `Foretold that ${OMENS[o.kind].text}. ${o.resolved ? (o.resolved === 'true' ? 'It came true.' : 'It did not come to pass.') : 'Not yet settled.'}`, 'Omen'); }
    case 'culture': { const c = sim.culture.list[item.id]; return note(c.name, `${cap(leanings(c, 2).join('; '))}.${c.lost != null ? ` Lost in year ${c.lost}.` : ''}`, `Culture of the ${RACES[c.people].name}`); }
    case 'hand': { const p = sim.hands.people[item.id]; const r = sim.realms[p.realm]; return note(handName(p), `${handTitle(p)}${p.role === 'reeve' ? ` of ${sim.settlements[p.town]?.name}` : r ? ` of ${r.name}` : ''}, in office from year ${p.since}.`, 'Named person'); }
    case 'folk': { const p = sim.folk.people[item.id]; return note(personName(p), `${titleOf(p)}${p.faith != null ? ` of ${sim.religions[p.faith].name}` : ''}, a ${traitText(p)} ${RACES[p.race].one.toLowerCase()}.`, 'Person'); }
    case 'order': { const o = sim.folk.orders[item.id]; return note(o.name, `Sworn at ${sim.holy.sites[o.seat].name} in year ${o.founded}${o.active ? '' : `, scattered in year ${o.ended}`}.`, 'Holy order'); }
    case 'holy': { const h = sim.holy.sites[item.id]; return note(h.name, `Holy to ${sim.gods[h.god].name}, ${h.why}.${h.holder != null ? ` Kept by ${sim.realms[h.holder].name}.` : ''}`, 'Holy place'); }
    case 'relic': { const r = sim.holy.relics[item.id]; return note(r.name, `A relic of ${sim.gods[r.god].name}. ${relicHolderText(sim, r)}.`, 'Relic'); }
    case 'band': {
      const b = sim.bands[item.id];
      return note(b.name, `${num(b.n)} ${b.kind === 'company' ? 'hired swords' : b.kind === 'pirate' ? 'pirates' : 'bandits'}${b.title ? `, led by ${sim.chars[b.leader].name} ${b.title}` : ''}.${b.holds != null ? ` They hold ${sim.settlements[b.holds].name}.` : ''}${b.contract ? ` Under contract to ${sim.realms[b.contract.realm].name}.` : ''}`, KINDS_LABEL[b.kind]);
    }
    case 'person': {
      const c = sim.chars[item.id];
      if (!c) return null;
      const info = notable(sim).get(c.id);
      return note(fullName(c), `${info?.roles[0] || 'A notable person'}${c.realm != null ? `, of ${sim.realms[c.realm].name}` : ''}. ${c.alive ? `Alive, aged ${num(sim.age(c))}.` : `Died in year ${c.died}${c.cause ? `, of ${c.cause}` : ''}.`} Click for the biography.`, 'Notable person');
    }
    case 'mage': {
      const c = sim.chars[item.id], r = sim.realms[c.realm];
      return note(mageName(c), `${c.mage.great ? `${powerWord(c.mage.power)} great mage` : 'Apprentice'} in the service of ${r.name}${c.alive ? '' : ', now dead'}.${c.alive && c.mage.great ? ` ${loyaltyWord(c.mage.loyalty)}.` : ''}`, c.mage.great ? 'Mage' : 'Pupil');
    }
    case 'wonder': { const w = sim.wonders[item.id]; return note(w.name, `It is said ${w.effect}.`, `Wonder · ${STATUS[statusOf(w)]}`); }
    case 'artifact': { const a = sim.artifacts[item.id]; return note(a.name, `A legendary ${a.kind.toLowerCase()} made by ${a.creator}.`, a.destroyed ? 'Destroyed' : a.lost ? 'Lost' : 'In use'); }
    case 'god': { const g = sim.gods[item.id]; return note(g.name, `${g.female ? 'Goddess' : 'God'} of ${g.domain}. ${g.blessing}${g.real === false ? ' (A false god: no one answers its prayers.)' : ''}`, g.title); }
    case 'watch': {
      const s = sim.settlements[item.id];
      return note(`${num(s.garrison)} soldiers at ${s.name}`, `It needs about ${num(s.need)} to feel safe. ${STANDS[s.stand] || ''}.`, coverWord(cover(s)));
    }
    case 'patrol': { const s = sim.settlements[item.id]; return note(`Patrols from ${s.name}`, `Soldiers ride the roads and villages within about 95 km. Raiders strike places they cover far less often and camps near them are worn down.`, 'Patrol'); }
    case 'detached': { const s = sim.settlements[item.id]; return note(`${s.name} is cut off`, `No land, river or port chain of its own realm joins it to the capital. For ${num(s.detached)} years it has grown restless and sent less tax, and its realm may build a road, fight for the town in the way, or lose it.`, 'Cut off'); }
    case 'hub': { const s = sim.settlements[item.id]; return note(`${s.name}, a hub`, `A way-station and market on a road its realm built. It has paved streets and, in time of trouble, a place for the road crews and caravans.`, 'Hub'); }
    case 'building': return note(ref.name, clip(ref.desc), 'Notable place');
    case 'micro': return note(ref.name, clip(ref.desc), 'Wayside place');
    default: return null;
  }
}

// what the map pointer rests on
export function describeMap(sim, world, feat, found) {
  const { hit, feature } = found;
  if (hit?.cluster) return note(`${hit.cluster.length} places here`, `${hit.cluster.slice(0, 4).map((c) => c.name).join(', ')}${hit.cluster.length > 4 ? '…' : ''}. Click to open them.`);
  if (hit) return describeItem(sim, hit.item);
  if (!feature) return null;
  if (feature.item) return describeItem(sim, feature.item);
  if (feature.kind === 'herostop') return note(feature.name, feature.feats.length ? `${feature.feats.slice(-4).join(' ')}${feature.feats.length > 4 ? ` And ${feature.feats.length - 4} more on the hero’s card.` : ''}` : 'The hero passed through; no feat is recorded here.', 'A stop on the hero’s road');
  if (feature.region) return note(feature.region.name, `A named ${feature.region.type.replace(/_/g, ' ')}.`);
  if (feature.id) return fromEntry(feature.id);
  const i = feature.terrain, owner = sim.owner[i];
  const region = feat.regions[feat.regionOf[i]] || feat.regions[feat.landRegion[i]];
  const biome = String(BIOMES[world.biome[i]].name);
  return note(region?.name || biome, owner >= 0 ? `Claimed by ${sim.realms[owner].name}.` : world.h[i] < 0 ? 'Open water.' : 'Unclaimed wilds.', region ? biome : '');
}

const PICK = '[data-tip], img[data-icon], [data-go], [data-cat], [data-mapcat], [data-race], [data-tab], [data-view], button, select, label.check, .chip, dt, .meter > span, .tile small, th, h4, summary';

export function createTooltips({ balloon, getSim, getMapMode }) {
  let timer = 0, over = null, touch = null, swallow = false;

  function describe(el) {
    const sim = getSim();
    const d = el.dataset;
    if (d.tip) return fromEntry(d.tip);
    if (el.tagName === 'IMG') return describeIcon(d.icon);
    if (d.go && sim) { const [kind, id] = d.go.split(':'); return describeItem(sim, { kind, id: Number(id) }); }
    const category = d.cat || d.mapcat;
    if (category) return fromEntry(`cat-${category}`);
    if (d.race !== undefined) { const r = RACES[d.race]; return r ? note(r.name, `${natureLine(d.race)}. At home in ${r.likes}. ${r.lifespan === 'immortal' ? 'Does not die of age' : `Lives about ${r.life[0]}–${r.life[1]} years`}. Believes: “${r.creed}”`) : note('All peoples', 'Show every realm.'); }
    const key = d.tab ? `tab-${d.tab}` : d.years ? `y${d.years}` : el.id;
    if (HELP[key]) return note(...HELP[key]);
    if (el.id === 'mode') return fromEntry(`mode-${getMapMode()}`);
    if (el.id === 'style') return fromEntry('style');
    if (el.tagName === 'LABEL') {
      const group = el.querySelector('[data-group]')?.dataset.group;
      const e = (group && byGroup(group)) || lookup(el.textContent);
      return e ? note(e.term, e.what) : null;
    }
    if (el.tagName === 'SELECT') return null;
    // otherwise match the words themselves against the dictionary
    const words = el.tagName === 'SUMMARY' && el.querySelector('b') ? '' : el.textContent;
    const e = words && words.length < 60 ? lookup(words) : null;
    return e ? fromEntry(e.id) : null;
  }

  function place(x, y) {
    const w = balloon.offsetWidth, h = balloon.offsetHeight;
    balloon.style.left = `${Math.max(8, Math.min(x - w / 2, window.innerWidth - w - 8))}px`;
    const below = y + 20 + h < window.innerHeight - 6;
    balloon.style.top = `${below ? y + 20 : Math.max(6, y - h - 16)}px`;
    balloon.classList.toggle('above', !below);
    balloon.style.setProperty('--tail', `${Math.max(12, Math.min(w - 12, x - parseFloat(balloon.style.left)))}px`);
  }
  function show(info, x, y) {
    if (!info) return hide();
    balloon.innerHTML = `<b>${esc(info.title)}</b>${info.kind ? `<small>${esc(info.kind)}</small>` : ''}${info.text ? `<span>${esc(info.text)}</span>` : ''}`;
    balloon.hidden = false;
    place(x, y);
  }
  function hide() { clearTimeout(timer); balloon.hidden = true; }
  function later(info, x, y, wait) { clearTimeout(timer); balloon.hidden = true; timer = setTimeout(() => show(info(), x, y), wait); }

  // ---- panels and buttons ------------------------------------------------------
  const target = (node) => {
    // climb until something has something to say
    for (let el = node?.closest?.(PICK); el; el = el.parentElement?.closest(PICK)) {
      const info = describe(el);
      if (info) return { el, info: () => describe(el) };
    }
    return null;
  };
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || e.target.closest('#map')) return;
    const found = target(e.target);
    if (found?.el === over) return;
    over = found?.el || null;
    if (!found) return hide();
    const r = found.el.getBoundingClientRect();
    const x = Math.min(e.clientX, r.right), y = Math.max(r.top, Math.min(e.clientY, r.bottom - 14));
    later(found.info, x, y, 280);
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#map')) return;
    hide(); over = null; swallow = false;
    if (e.pointerType === 'mouse') return;
    const found = target(e.target);
    if (!found) return;
    touch = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => { show(found.info(), touch.x, touch.y); swallow = true; }, 500);
  });
  document.addEventListener('pointermove', (e) => { if (touch && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 10) { touch = null; clearTimeout(timer); } });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, (e) => { if (touch && !e.target.closest('#map')) { touch = null; if (!swallow) clearTimeout(timer); } });
  // the click that ends a long press only closes the press
  document.addEventListener('click', (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (swallow || touch) e.preventDefault(); });
  document.addEventListener('scroll', () => { over = null; hide(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });

  // ---- the map -----------------------------------------------------------------
  let mapKey = '';
  function map(sim, world, feat, found, x, y, held) {
    if (!found) { mapKey = ''; over = null; return hide(); }
    const f = found.feature;
    const key = found.hit ? `h${found.hit.cluster ? found.hit.x : `${found.hit.item.kind}${found.hit.item.id}`}` : f.item ? `h${f.item.kind}${f.item.id}` : f.region ? f.region.name : f.id || `t${f.terrain}`;
    if (key === mapKey) { if (!balloon.hidden) place(x, y); return; }
    mapKey = key;
    // markers answer quickly; open country waits until the pointer settles
    const wait = held ? 0 : found.hit || f.item ? 90 : f.id ? 250 : 650;
    if (!wait) show(describeMap(sim, world, feat, found), x, y); else later(() => describeMap(sim, world, feat, found), x, y, wait);
  }

  return { hide, map };
}
