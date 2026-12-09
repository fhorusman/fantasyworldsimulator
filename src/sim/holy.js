// Stage 26: holy places, pilgrimage and divine relics, each with a history of its own.
// Draws only from its own stream (`holy:<seed>`), never from `sim.rng`. Holy sites come from the myth (stage 25) and from
// the strong places of the land (nexuses, ancient trees, caverns); relics are things the gods left, true or false.
import { RNG } from '../core/rng.js';
import { earn, spend, afford } from './finance.js';
import { grievance } from './diplomacy.js';
import { travel } from './logistics.js';
import { activeWarsOf } from './war.js';
import * as folk from './folk.js';

const SITE_TYPES = { ley_nexus: ['knowledge', 'moon', 'sky'], peak: ['sun', 'storm', 'sky'], volcano: ['forge'], caldera: ['forge'], ancient_tree: ['nature', 'harvest'], petrified_grove: ['nature', 'death'], crystal_cavern: ['moon', 'knowledge'], waterfall: ['sea', 'sky'], floating_isle: ['sky', 'storm'] };
const KINDS = { sun: ['Mantle of Dawn', 'Everburning Lamp'], war: ['Broken Spear', 'Blooded Banner'], sea: ['Pearl Shell', 'Drowned Bell'], death: ['Bone Flute', 'Black Bell'], forge: ['Anvil Chip', 'Quenching Tongs'], harvest: ['First Sheaf', 'Golden Ploughshare'], nature: ['Heartwood Staff', 'Seed of the First Tree'], love: ['Marriage Girdle', 'Ring of Vows'], hunt: ['Horn', 'White Hide'], knowledge: ['Tablet', 'Reading Lamp'], trickery: ['Mask', 'Two-Faced Coin'], storm: ['Thunder Drum', 'Storm Feather'], moon: ['Silver Mirror', 'Dream Veil'], sky: ['Wind Feather', 'Star Compass'], serpent: ['Great Fang', 'Shed Scale'] };
const WHY = ['where the god is said to have first touched the world', 'where the god’s voice is said to carry on still nights', 'where the god’s blood, tears or breath fell in the first age', 'where the faithful say the god rested after the shaping', 'where the first prophet of the god was found'];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const living = (sim) => sim.aliveRealms().filter((r) => r.race !== 'undead');
// the faiths that hold a place holy: the god's own, and any faith that most of the people nearby keep
export function claimSet(sim, site) {
  if (site._c?.y === sim.year) return site._c.s;
  const set = new Set(sim.religions.filter((r) => r.god === site.god).map((r) => r.id));
  const by = new Map(); let tot = 0;
  for (const t of sim.settlements) { if (t.type !== 'town' || !(t.pop > 0) || dist(t, site) > 300) continue; by.set(t.religion, (by.get(t.religion) || 0) + t.pop); tot += t.pop; }
  for (const [rel, n] of by) if (tot && n / tot >= 0.4) set.add(rel);
  site._c = { y: sim.year, s: set };
  return set;
}

export function initHoly(sim) {
  const rng = new RNG(`holy:${sim.world.seed}`);
  sim.holyRng = rng;
  const sites = [], relics = [];
  sim.holy = { sites, relics, tally: { pilgrims: 0, died: 0, pay: 0 } };
  const gods = sim.gods;
  const godFor = (type) => {
    const doms = SITE_TYPES[type] || [];
    const pool = gods.filter((g) => doms.includes(g.domain));
    return rng.pick(pool.length && rng.chance(0.55) ? pool : gods);
  };
  // the myth's own site first, then the strong places of the land
  const picks = [];
  const mark = sim.cosmos?.marks.find((m) => m.kind === 'site');
  const mythPoi = mark && sim.feat.pois.find((p) => p.id === mark.poi);
  if (mythPoi) picks.push({ poi: mythPoi, god: sim.cosmos.cast[sim.cosmos.chapters[1].lead || 'maker'] ?? null, myth: true });
  const rest = (type, n) => rng.shuffle(sim.feat.pois.filter((p) => p.type === type && !picks.some((q) => q.poi.id === p.id) && p.id !== sim.cosmos?.sleeper.poi)).slice(0, n);
  for (const p of rest('ley_nexus', 4)) picks.push({ poi: p });
  for (const t of rng.shuffle(['ancient_tree', 'crystal_cavern', 'petrified_grove', 'waterfall', 'floating_isle', 'peak']).slice(0, 3)) for (const p of rest(t, 1)) picks.push({ poi: p });
  for (const { poi, god } of picks) {
    const g = typeof god === 'number' ? gods[god] : god ?? godFor(poi.type);
    sites.push({ id: sites.length, name: poi.name, type: poi.type, poi: poi.id, x: poi.x, y: poi.y, cell: poi.cell, god: g.id, why: rng.pick(WHY), holder: null, town: null, history: [], notes: [], nextGreat: rng.int(5, 14), lastShrine: -99, pilgrims: 0, great: 0 });
  }
  // relics: things the gods left behind. Gods that do not exist leave only fakes.
  const reals = rng.shuffle(gods.filter((g) => g.real !== false)).slice(0, rng.int(3, 5));
  const fakes = gods.filter((g) => g.real === false);
  const make = (g, real, home, since) => {
    const kinds = KINDS[g.domain] || ['Relic'];
    let name = `${kinds[0]} of ${g.name}`;
    if (relics.some((r) => r.name === name)) name = `${kinds[1] || kinds[0]} of ${g.name}`;
    const r = { id: relics.length, name, kind: kinds[name.startsWith(kinds[0]) ? 0 : 1] || kinds[0], god: g.id, real, home: home?.id ?? null, holder: home ? { t: 'site', id: home.id } : { t: 'lost', x: 0, y: 0 }, since, history: [], notes: [], owners: 0, exposed: null, ended: null, checked: null };
    relics.push(r); return r;
  };
  for (const g of reals) {
    const home = sites.find((s) => s.god === g.id) || rng.pick(sites);
    const r = make(g, true, home, 0); r.notes.push({ year: 0, text: `Left by ${g.name} ${g.title} in the first age, and kept at ${home.name}.` });
  }
  for (const g of fakes.slice(0, 2)) {
    const home = sites.find((s) => s.god === g.id) || rng.pick(sites);
    const r = make(g, false, home, 0); r.notes.push({ year: 0, text: `Said to have been left by ${g.name} ${g.title}, and kept at ${home.name}. No god ever touched it.` });
  }
  for (const s of sites) s.notes.push({ year: 0, text: `Held holy to ${gods[s.god].name}, ${s.why}.` });
  refreshHolders(sim, true);
}

const ownerOf = (sim, site) => { const o = sim.owner[site.cell]; const r = o >= 0 ? sim.realms[o] : null; return r && r.alive ? r : null; };
function nearestPlace(sim, realm, at) {
  let best = null, bd = 1e9;
  for (const s of sim.placesOf(realm)) { const d = dist(s, at); if (d < bd) { bd = d; best = s; } }
  return best && bd < 350 ? best : null;
}

function refreshHolders(sim, first = false) {
  for (const site of sim.holy.sites) {
    const o = ownerOf(sim, site);
    const id = o ? o.id : null;
    if (id === site.holder && site.seen) continue;
    const old = site.holder != null ? sim.realms[site.holder] : null;
    site.prev = site.holder;
    site.holder = id; site.town = o ? nearestPlace(sim, o, site)?.id ?? null : null;
    if (first || !site.seen) { site.seen = true; continue; }
    site.notes.push({ year: sim.year, text: o ? `Came under ${o.name}.` : `Fell out of any realm’s hands.` });
    shrineChange(sim, site, old, o);
  }
}

// a holy place changes hands: a record only when faith is touched
function shrineChange(sim, site, old, now) {
  const god = sim.gods[site.god], claim = claimSet(sim, site);
  const oldFaith = old ? claim.has(old.religion) : false, nowFaith = now ? claim.has(now.religion) : false;
  if (!now || oldFaith === nowFaith || sim.year - site.lastShrine < 8) return;
  site.lastShrine = sim.year;
  const fell = oldFaith && !nowFaith;
  const faithful = living(sim).filter((r) => claim.has(r.religion) && r.id !== (now?.id) && dist(sim.capital(r) || site, site) < 700).sort((a, b) => dist(sim.capital(a) || site, site) - dist(sim.capital(b) || site, site)).slice(0, 3);
  const at = site.town != null ? sim.settlements[site.town] : site;
  const id = sim.log({
    cat: 'religion', sub: 'shrine', title: fell ? `${site.name} falls to unbelievers` : `${site.name} is restored to the faithful`,
    text: fell
      ? `${site.name}, held holy to ${god.name} ${god.title}, ${site.why}, passed into the hands of ${now.name}, whose people keep other gods. ${faithful.length ? `The faithful of ${faithful.map((r) => r.name).join(' and ')} will not forget it.` : 'Those who kept it were scattered.'}`
      : `${site.name}, held holy to ${god.name} ${god.title}, ${site.why}, is again in the hands of ${now.name}, whose people keep the old faith.`,
    x: at.x, y: at.y, realms: [now?.id, old?.id, ...faithful.map((r) => r.id)].filter((v) => v != null), settlements: site.town != null ? [site.town] : [], importance: 3,
    fields: [['Holy place', site.name], ['God', `${god.name} ${god.title}`], ['Now held by', now ? now.name : 'no one'], ['Before', old ? old.name : 'no one']],
  });
  site.history.push(id); site.lastEvent = id;
  if (sim.folk) { if (fell) folk.keeperFalls(sim, site, now, id); else folk.keeperReturns(sim, site, id); }
  if (fell) for (const r of faithful) grievance(sim, r, now, 14, 'faith', id);
  if (!fell && old) grievance(sim, now, old, 6, 'faith', id);
  for (const r of sim.holy.relics) if (r.holder.t === 'site' && r.holder.id === site.id) r.checked = null;
}

function relicHolderRealm(sim, r) {
  if (r.holder.t === 'realm') { const q = sim.realms[r.holder.id]; return q?.alive ? q : null; }
  if (r.holder.t === 'site') { const s = sim.holy.sites[r.holder.id]; return s.holder != null ? sim.realms[s.holder] : null; }
  return null;
}
const heldAt = (sim, r) => { const q = relicHolderRealm(sim, r); const c = q && sim.capital(q); return c || (r.holder.t === 'site' ? sim.holy.sites[r.holder.id] : r.holder); };

function logRelic(sim, r, { title, text, realms = [], fields = [], importance = 3, at }) {
  const p = at || heldAt(sim, r);
  const id = sim.log({ cat: 'religion', sub: 'relic', title, text, x: p?.x, y: p?.y, realms: realms.filter((v) => v != null), settlements: [], importance, fields: [['Relic', r.name], ['God', `${sim.gods[r.god].name} ${sim.gods[r.god].title}`], ['Truth', r.real ? 'A true relic' : 'A fake'], ...fields] });
  r.history.push(id);
  return id;
}
const note = (r, sim, text) => r.notes.push({ year: sim.year, text });

export function year(sim) {
  if (!sim.holy) return;
  refreshHolders(sim);
  pilgrimage(sim);
  relics(sim);
}

function pilgrimage(sim) {
  const rng = sim.holyRng, T = sim.holy.tally;
  const realms = living(sim);
  for (const site of sim.holy.sites) {
    const claim = claimSet(sim, site), holder = site.holder != null ? sim.realms[site.holder] : null;
    const great = sim.year >= site.nextGreat;
    let total = 0, died = 0, far = 0, from = [];
    const sources = realms.filter((r) => claim.has(r.religion) && r.id !== site.holder && sim.capital(r) && dist(sim.capital(r), site) < 900).sort((a, b) => dist(sim.capital(a), site) - dist(sim.capital(b), site)).slice(0, 4);
    for (const r of sources) {
      if (holder && activeWarsOf(sim, r).some((w) => (w.att.includes(r.id) && w.def.includes(holder.id)) || (w.def.includes(r.id) && w.att.includes(holder.id)))) continue;
      const t = travel(sim, r, sim.capital(r), site);
      if (!t || t.days > 220) continue;
      const faithful = sim.placesOf(r).filter((s) => claim.has(s.religion)).reduce((n, s) => n + s.pop, 0);
      let n = Math.round(faithful * 0.004 * (0.6 + sim.religions[r.religion].zeal) * (great ? 3.5 : 1) * Math.max(0.25, 1 - t.days / 260) * folk.priestFactor(sim, r.religion));
      n = Math.min(great ? 6000 : 1500, n);
      if (n < 20) continue;
      const lose = Math.round(n * Math.min(0.12, 0.0001 * t.days * (1 + (1 - Math.min(1, r.stability / 100)))));
      total += n - lose; died += lose; far = Math.max(far, t.days); from.push(r);
      if (n - lose > 150) r.legitimacy = Math.min(100, r.legitimacy + (great ? 4 : 0.4));
    }
    site.pilgrims += total; T.pilgrims += total; T.died += died;
    if (holder && total > 0) { const pay = earn(sim, holder, 'pilgrims', total * (great ? 0.6 : 0.25)); T.pay += pay; }
    if (great && total > 0) {
      site.nextGreat = sim.year + rng.int(8, 20); site.great++;
      const god = sim.gods[site.god], at = site.town != null ? sim.settlements[site.town] : site;
      const id = sim.log({
        cat: 'religion', sub: 'pilgrimage', title: `The great pilgrimage to ${site.name}`,
        text: `${total.toLocaleString('en')} of the faithful of ${from.slice(0, 3).map((r) => r.name).join(', ')} walked for up to ${Math.round(far)} days to ${site.name}, held holy to ${god.name} ${god.title}. ${died ? `${died.toLocaleString('en')} did not reach home.` : 'All came home.'} ${holder ? `${holder.name}, which keeps the place, took the offerings.` : 'No realm keeps the place, and the pilgrims came and went unguarded.'}`,
        x: at.x, y: at.y, realms: [...from.map((r) => r.id), holder?.id].filter((v) => v != null), settlements: site.town != null ? [site.town] : [], importance: 3,
        fields: [['Holy place', site.name], ['God', `${god.name} ${god.title}`], ['Pilgrims', total.toLocaleString('en')], ['Longest journey', `${Math.round(far)} days`], ['Died on the road', String(died)], ['Keeper', holder ? holder.name : 'No one']],
      });
      site.history.push(id); folk.leadsPilgrims(sim, site, from, id);
    } else if (great) site.nextGreat = sim.year + 3;
  }
}

function relics(sim) {
  const rng = sim.holyRng, H = sim.holy;
  const realms = living(sim);
  // now and then a faithful realm brings a relic to light; most of those found late are fakes
  if (sim.year > 40 && rng.chance(0.004)) {
    const r = rng.pick(realms.filter((q) => sim.capital(q) && sim.religions[q.religion].zeal > 0.4));
    if (r) {
      const g = sim.gods[sim.religions[r.religion].god];
      const real = g.real !== false && rng.chance(0.3);
      const kinds = KINDS[g.domain] || ['Relic'];
      const name = `${rng.pick(kinds)} of ${g.name}`;
      if (!H.relics.some((x) => x.name === name)) {
        const rel = { id: H.relics.length, name, kind: name.split(' of ')[0], god: g.id, real, home: null, holder: { t: 'realm', id: r.id }, since: sim.year, history: [], notes: [{ year: sim.year, text: `Brought to light in ${r.name}, and said to be the work of ${g.name}.` }], owners: 1, exposed: null, ended: null, checked: null };
        H.relics.push(rel);
        logRelic(sim, rel, { title: `${name} is brought to light`, text: `In ${sim.capital(r).name}, the priests of ${r.name} announced that ${name} had been found, and that it was left in the first age by ${g.name} ${g.title}. The faithful came in thousands to see it.`, realms: [r.id], fields: [['Found by', r.name]] });
      }
    }
  }
  for (const rel of H.relics) {
    if (rel.ended) continue;
    const god = sim.gods[rel.god];
    const keeper = relicHolderRealm(sim, rel);
    const key = keeper ? keeper.id : -1;
    // change of keeper through war or the fall of a realm
    if (rel.checked != null && rel.checked !== key && rel.holder.t !== 'band' && rel.holder.t !== 'lost') {
      if (keeper) {
        const before = rel.checked >= 0 ? sim.realms[rel.checked] : null;
        rel.owners++;
        const hostile = !!(before && sim.religions[keeper.religion].god !== rel.god && sim.religions[keeper.religion].zeal > 0.65 && rng.chance(0.15));
        note(rel, sim, hostile ? `Taken with the town by ${keeper.name} and destroyed as an idol.` : `Passed to ${keeper.name}${before ? `, taken from ${before.name}` : ''}.`);
        if (hostile) {
          rel.ended = sim.year;
          logRelic(sim, rel, { title: `${rel.name} is destroyed`, text: `When ${keeper.name} took the place where ${rel.name} was kept, its zealots broke the relic as an idol. ${rel.real ? `The faithful of ${god.name} say that ${god.name} will not forget it.` : `Some say the relic was never what it was said to be.`}`, realms: [keeper.id, before?.id], fields: [['Destroyed by', keeper.name]], importance: 4 });
          if (before) grievance(sim, before, keeper, 18, 'faith', rel.history.at(-1));
          continue;
        }
        if (before && rng.chance(0.5)) { const id = logRelic(sim, rel, { title: `${rel.name} is carried off`, text: `${keeper.name} took ${rel.name} from ${before.name} among the spoils. ${before.name} has not forgotten whose hands it is in.`, realms: [keeper.id, before.id], fields: [['Taken by', keeper.name], ['Taken from', before.name]] }); grievance(sim, before, keeper, 10, 'conquest', id); }
      } else { note(rel, sim, 'Left without a keeper when its realm fell.'); }
    }
    rel.checked = key;
    if (keeper) {
      const faith = sim.religions[keeper.religion].god === rel.god;
      if (faith) { keeper.legitimacy = Math.min(100, keeper.legitimacy + 0.5); keeper.stability = Math.min(100, keeper.stability + 0.15); }
    }
    // theft
    if (keeper && (rel.holder.t === 'site' || rel.holder.t === 'realm')) {
      const weak = keeper.stability < 40 ? 2 : 1;
      if (rng.chance(0.003 * weak * (rel.holder.t === 'site' ? folk.guardFactor(sim, sim.holy.sites[rel.holder.id]) : 1))) {
        const where = heldAt(sim, rel), band = (sim.bands || []).filter((b) => b.state === 'active' && dist(b, where) < 320).sort((a, b) => dist(a, where) - dist(b, where))[0];
        if (band) {
          const fromSite = rel.holder.t === 'site' ? sim.holy.sites[rel.holder.id] : null;
          rel.holder = { t: 'band', id: band.id }; rel.checked = null;
          note(rel, sim, `Stolen from ${keeper.name} by ${band.name}.`);
          const sid = logRelic(sim, rel, { title: `${rel.name} is stolen`, text: `Thieves out of ${band.name} broke into the keep of ${rel.name} at night and were gone before the watch was raised. ${keeper.name} has put a price on the relic.`, realms: [keeper.id], fields: [['Stolen from', keeper.name], ['Thieves', band.name]], at: where });
          if (fromSite) folk.watchAnswers(sim, fromSite, sid);
          continue;
        }
      }
    }
    // in the hands of a band: it is sold back, taken by a realm of the faith, or lost when the band ends
    if (rel.holder.t === 'band') {
      const b = sim.bands?.[rel.holder.id];
      const sell = rng.chance(0.1) || !b || b.state !== 'active';
      if (sell) {
        const where = b || { x: 0, y: 0 };
        const buyers = realms.filter((q) => sim.capital(q) && sim.religions[q.religion].god === rel.god && dist(sim.capital(q), where) < 700 && afford(sim, q, 150)).sort((x, y) => dist(sim.capital(x), where) - dist(sim.capital(y), where));
        const buyer = buyers[0];
        if (buyer) {
          spend(sim, buyer, 'relic', 150);
          rel.holder = { t: 'realm', id: buyer.id }; rel.checked = null; rel.owners++;
          note(rel, sim, `Bought back from ${b ? b.name : 'its thieves'} by ${buyer.name}.`);
          logRelic(sim, rel, { title: `${rel.name} is bought back`, text: `${buyer.name} paid ${b ? b.name : 'the thieves'} for ${rel.name}, and the relic is again in faithful hands.`, realms: [buyer.id], fields: [['Bought by', buyer.name], ['Price', '150 gold']] });
        } else if (!b || b.state !== 'active') {
          rel.holder = { t: 'lost', x: where.x, y: where.y }; note(rel, sim, 'Lost when its thieves were scattered.');
        }
      }
      continue;
    }
    // lost relics are sometimes found again
    if (rel.holder.t === 'lost') {
      if (rel.holder.x === 0 && rel.holder.y === 0) { const s = sim.settlements[rng.int(0, sim.settlements.length - 1)]; rel.holder.x = s.x; rel.holder.y = s.y; }
      if (rng.chance(0.012)) {
        const who = realms.filter((q) => sim.capital(q) && dist(sim.capital(q), rel.holder) < 500).sort((a, b) => dist(sim.capital(a), rel.holder) - dist(sim.capital(b), rel.holder))[0];
        if (who) {
          const lostAt = { x: rel.holder.x, y: rel.holder.y };
          rel.holder = { t: 'realm', id: who.id }; rel.checked = null; rel.owners++;
          note(rel, sim, `Found again by people of ${who.name}.`);
          const fid = logRelic(sim, rel, { title: `${rel.name} is found again`, text: `Shepherds of ${who.name} dug up a casket with ${rel.name} in it, lost for generations. The priests of ${god.name} came at once.`, realms: [who.id], fields: [['Found by', who.name]] });
          folk.elderFinds(sim, rel, lostAt, fid);
        }
      }
      continue;
    }
    // a fake is sometimes unmasked
    if (!rel.real && !rel.exposed && keeper && rng.chance(0.01)) {
      rel.exposed = sim.year; note(rel, sim, 'Shown to be a forgery.');
      keeper.legitimacy = Math.max(0, keeper.legitimacy - 6);
      const xid = logRelic(sim, rel, { title: `${rel.name} is shown to be a fake`, text: `A scholar of ${keeper.name} proved that ${rel.name} was made, not given: the tool marks are plain, and the wood was cut within living memory. The faithful are divided between shame and denial.`, realms: [keeper.id], fields: [['Held by', keeper.name]], importance: 3 });
      folk.exposeForger(sim, rel, heldAt(sim, rel), xid);
    }
  }
}

// words for the interface
export const relicHolderText = (sim, r) => {
  if (r.ended) return `Destroyed in year ${r.ended}`;
  if (r.holder.t === 'band') return sim.bands?.[r.holder.id]?.name ? `Stolen, held by ${sim.bands[r.holder.id].name}` : 'Stolen';
  if (r.holder.t === 'lost') return 'Lost';
  const q = relicHolderRealm(sim, r);
  return q ? `${q.name}${r.holder.t === 'site' ? `, at ${sim.holy.sites[r.holder.id].name}` : ''}` : 'No keeper';
};
