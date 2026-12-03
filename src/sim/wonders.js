// Stage 17: the great wonders of the world, the life of every wonder, and the recovery of lost knowledge.
// Draws from its own random stream (sim.wrng).
import { RNG, clamp } from '../core/rng.js';
import { newCharacter, fullName } from './realms.js';
import { activeWarsOf } from './war.js';
import { envoy } from './logistics.js';
import { level, TECH, FAITH, MAGIC, CORNERS } from './crafts.js';
import { greatMages, mageName } from './mages.js';

// one of each may stand (or be rising) in the world; `once` ones are never made again
export const GREAT = {
  love: { type: 'Great Temple of Love', effect: 'cradles are never empty in the lands of its keepers', cost: 450, years: [8, 16], pop: 3500,
    can: (sim, r) => r.stability >= 55, wish: (sim, r) => (domainOfRealm(sim, r) === 'love' ? 0.08 : 0.004),
    gives: 'Far more births in the realm that holds it (growth +60%, room for 25% more people). Realms keeping the faith of love gain a little from pilgrimage.' },
  library: { type: 'Great Library', effect: 'every book in the world has a copy on its shelves', cost: 600, years: [12, 24], pop: 4500,
    can: (sim, r) => Math.max(level(r, TECH), level(r, MAGIC)) >= 0.4, wish: (sim, r) => (domainOfRealm(sim, r) === 'knowledge' ? 0.05 : 0.012),
    gives: 'Technology and magic grow faster, magic lore can reach higher, pupils of magic are found more often and lost knowledge is recovered more readily.' },
  cathedral: { type: 'Cathedral-Fortress', mix: 'Technology and faith', effect: 'prayer and masonry have made it impossible to break', cost: 550, years: [10, 20], pop: 4000,
    can: (sim, r) => level(r, TECH) >= 0.42 && level(r, FAITH) >= 0.42, wish: () => 0.012, gives: 'Its town is far harder to take; the crown gains legitimacy every year.' },
  golem: { type: 'Golem Foundry', mix: 'Technology and magic', mage: true, once: true, effect: 'sentinels of stone and brass walk its walls', cost: 550, years: [8, 15], pop: 4000,
    can: (sim, r) => level(r, TECH) >= 0.35 && level(r, MAGIC) >= 0.35, wish: () => 0.03, gives: 'Golems guard its town; mines and workshops raise the realm’s technology.' },
  grove: { type: 'Sacred Grove', mix: 'Faith and magic', mage: true, once: true, effect: 'no sickness lingers under its boughs', cost: 450, years: [6, 12], pop: 3000,
    can: (sim, r) => level(r, FAITH) >= 0.4 && level(r, MAGIC) >= 0.3, wish: () => 0.03, gives: 'The realm’s towns have room for 8% more people and grow a little faster.' },
  engine: { type: 'Prophecy Engine', mix: 'Faith and magic', mage: true, once: true, effect: 'it murmurs of troubles before they arrive', cost: 500, years: [8, 16], pop: 4000,
    can: (sim, r) => level(r, FAITH) >= 0.35 && level(r, MAGIC) >= 0.4, wish: () => 0.02, gives: 'Forewarned rulers keep the realm steadier.' },
};
export const STATUS = { building: 'Being built', abandoned: 'Left unfinished', use: 'In use', damaged: 'Damaged', lost: 'Lost in ruins', destroyed: 'Destroyed' };
export const statusOf = (w) => (w.building ? 'building' : w.abandoned ? 'abandoned' : w.alive ? (w.damaged ? 'damaged' : 'use') : w.status || 'destroyed');

const domainOfRealm = (sim, r) => sim.gods[sim.religions[r.religion].god].domain;
// the realm that holds a working great wonder of this kind
export function holds(sim, realm, key) {
  return sim.wonders.some((w) => w.key === key && w.alive && !w.damaged && sim.settlements[w.settlement].realm === realm.id);
}
export function births(sim, realm) {
  let k = 1;
  if (holds(sim, realm, 'love')) k += 0.6;
  else if (domainOfRealm(sim, realm) === 'love' && sim.wonders.some((w) => w.key === 'love' && w.alive && !w.damaged)) k += 0.08;
  if (holds(sim, realm, 'grove')) k += 0.1;
  return k;
}
export const room = (sim, realm) => (holds(sim, realm, 'love') ? 1.25 : 1) * (holds(sim, realm, 'grove') ? 1.08 : 1);

export function initWonders(sim) {
  sim.wrng = new RNG(`${sim.world.seed}:wonders`);
  sim.wonderTally = { begun: 0, damaged: 0, repaired: 0, restored: 0, expeditions: 0, recovered: 0, failed: 0, tunnels: 0 };
}

const place = (sim, w) => sim.settlements[w.settlement];
function note(sim, w, sub, title, text, extra = {}) {
  const s = place(sim, w);
  const id = sim.log({ cat: 'legend', sub, title, text, settlements: [s.id], realms: [s.realm], importance: 3, fields: [['Wonder', w.name], ['State', STATUS[statusOf(w)]]], ...extra });
  (w.history ||= []).push(id);
  return id;
}

function upkeep(sim) {
  const rng = sim.wrng;
  for (const w of sim.wonders) {
    const s = place(sim, w), realm = sim.realms[s.realm];
    if (w.building) continue;
    if (!w.alive) {
      if (w.abandoned || w.status) continue;
      w.status = s.state === 'alive' ? 'destroyed' : 'lost';
      continue;
    }
    if (!w.damaged) {
      if (s.lastHarm && sim.year - s.lastHarm.year <= 1 && rng.chance(0.12)) {
        w.damaged = sim.year; sim.wonderTally.damaged++;
        note(sim, w, 'wonder-damaged', `The ${w.name} is damaged`, `Trouble at ${s.name} left the ${w.name} broken. Until it is repaired its gifts are gone.`, { causes: [s.lastHarm.event] });
      }
    } else if (realm.treasury > 220 && !activeWarsOf(sim, realm).length && rng.chance(0.15)) {
      realm.treasury -= 150; w.damaged = 0; sim.wonderTally.repaired++;
      note(sim, w, 'wonder-repaired', `The ${w.name} is repaired`, `Masons of ${realm.name} made the ${w.name} whole again.`, { importance: 2 });
    } else if (sim.year - w.damaged > 60 && rng.chance(0.04)) {
      w.alive = false; w.status = 'destroyed'; w.lostYear = sim.year;
      note(sim, w, 'wonder-lost', `The ${w.name} falls into ruin`, `Left broken for two generations, the ${w.name} came down.`);
    }
    if (w.alive && !w.damaged) {
      if (w.key === 'cathedral') realm.legitimacy = Math.min(100, realm.legitimacy + 0.8);
      if (w.key === 'engine') realm.stability = Math.min(100, realm.stability + 0.8);
    }
  }
}

function begin(sim) {
  const rng = sim.wrng;
  for (const [key, g] of Object.entries(GREAT)) {
    if (sim.wonders.some((w) => w.key === key && (g.once || w.alive || w.building))) continue;
    for (const realm of sim.aliveRealms()) {
      if (realm.race === 'undead' || !realm.mastery || realm.treasury < g.cost + 60 || activeWarsOf(sim, realm).length) continue;
      const cap = sim.capital(realm);
      if (!cap || cap.pop < g.pop || !g.can(sim, realm) || sim.wonders.some((w) => w.building && place(sim, w).realm === realm.id)) continue;
      const mage = g.mage ? greatMages(sim).find((c) => c.realm === realm.id) : null;
      if (g.mage && !mage) continue;
      if (!rng.chance(g.wish(sim, realm))) continue;
      const builder = mage || newCharacter(sim, realm.race, { realm: realm.id, role: 'architect' });
      const years = rng.int(g.years[0], g.years[1]);
      realm.treasury -= g.cost;
      const god = sim.gods.find((q) => q.domain === 'love');
      const name = key === 'love' ? `Great Temple of ${god.name} at ${cap.name}` : `${g.type} of ${cap.name}`;
      const w = { id: sim.wonders.length, key, type: g.type, name, effect: g.effect, settlement: cap.id, realm: realm.id, builder: builder.id, mage: mage?.id ?? null, builderName: mage ? mageName(mage) : fullName(builder), patron: sim.rulerTitle(realm), started: sim.year, finish: sim.year + years, building: true, alive: false, year: null };
      sim.wonders.push(w); sim.wonderTally.begun++;
      w.startEvent = sim.log({ cat: 'legend', sub: 'construction', title: `Work begins on the ${name}`, text: `${w.patron} has ordered ${w.builderName} to raise the ${name}, a work with no equal in the world.${key === 'love' ? ` It is raised to ${god.name} ${god.title}, goddess of love and fertility.` : ''}`, settlements: [cap.id], realms: [realm.id], importance: 4, fields: [['Legend', name], ['Creator', w.builderName], ['Expected completion', `Year ${w.finish}`], ['Gift when finished', g.gives]] });
      break;
    }
  }
}

// a long dwarf-style tunnel, once finished, is counted among the wonders
function tunnels(sim) {
  for (const r of sim.roads || []) {
    if (r.wonder != null || r.tunnels < 3 || r.done < r.steps.length) continue;
    r.wonder = -1;
    if (sim.wonders.some((w) => w.key === 'tunnel' && w.alive)) continue;
    const s = sim.settlements[r.b], realm = sim.realms[r.realm];
    if (s.state !== 'alive') continue;
    const w = { id: sim.wonders.length, key: 'tunnel', type: 'Great Tunnel', name: `Great Tunnel of ${s.name}`, effect: 'a whole caravan may pass beneath the mountains without seeing snow', settlement: s.id, realm: s.realm, builderName: `the road crews of ${realm.name}`, patron: sim.rulerTitle(realm), started: r.start, finish: sim.year, building: false, alive: true, year: sim.year };
    sim.wonders.push(w); s.wonders.push(w.id); r.wonder = w.id; sim.wonderTally.tunnels++;
    w.startEvent = w.event = note(sim, w, 'wonder', `The ${w.name} is opened`, `With ${r.tunnels} borings under the rock, the road to ${s.name} is counted among the wonders of the world.`, { importance: 4 });
    sim.version.places++;
  }
}

// lost knowledge: the seats of learning that fell, and wonders lying in ruins
function recover(sim) {
  const rng = sim.wrng, T = sim.wonderTally;
  for (const q of sim.relics) {
    if (q.found != null || sim.year - q.year < 20 || !rng.chance(0.02)) continue;
    const site = sim.settlements[q.settlement];
    const able = sim.aliveRealms().filter((r) => {
      const cap = sim.capital(r);
      return r.race !== 'undead' && r.mastery && cap && r.treasury > 200 && r.mastery[q.corner] < q.level - 6 && (sim.owner[site.cell] === r.id || (Math.hypot(cap.x - site.x, cap.y - site.y) < 700 && envoy(sim, cap, site) != null));
    });
    if (!able.length) continue;
    const realm = rng.weighted(able, (r) => (holds(sim, r, 'library') ? 4 : 1) * (0.3 + r.focus[q.corner]));
    const leader = newCharacter(sim, realm.race, { realm: realm.id, role: 'hero' });
    const what = ['the buried workshops and archives', 'the holy site and its books', 'the sealed spells'][q.corner];
    realm.treasury -= 120; T.expeditions++;
    const odds = clamp(0.5 + (holds(sim, realm, 'library') ? 0.25 : 0) + (sim.owner[site.cell] === realm.id ? 0.15 : 0), 0, 0.92);
    const base = { cat: 'craft', settlements: [site.id], realms: [realm.id], causes: [q.event], importance: 3 };
    if (rng.chance(odds)) {
      const gain = Math.max(5, (q.level - realm.mastery[q.corner]) * (holds(sim, realm, 'library') ? 0.65 : 0.45));
      realm.mastery[q.corner] = Math.min(100, realm.mastery[q.corner] + gain);
      realm.prestige += 8; q.found = sim.year; q.by = realm.id; T.recovered++;
      leader.deeds.push(`Recovered ${what} at ${site.name} (year ${sim.year})`);
      sim.log({ ...base, sub: 'recovered', title: `${realm.name} recovers lost knowledge at ${site.name}`, text: `${fullName(leader)} led diggers and scholars to ${site.name} and brought home ${what}.`, fields: [['Craft', CORNERS[q.corner]], ['Gained', String(Math.round(gain))], ['Led by', fullName(leader)]] });
    } else {
      T.failed++;
      const cap = sim.capital(realm);
      if (q.corner === MAGIC) { realm.stability -= 5; cap.unrest = Math.min(100, cap.unrest + 12); }
      sim.log({ ...base, sub: 'expedition-failed', title: `An expedition to ${site.name} fails`, text: `${fullName(leader)} of ${realm.name} sought ${what} at ${site.name} and came back with nothing${q.corner === MAGIC ? ' but a fear of what stirred there' : ''}.`, importance: 2, fields: [['Craft', CORNERS[q.corner]], ['Led by', fullName(leader)]] });
    }
  }
  for (const w of sim.wonders) {
    if (statusOf(w) !== 'lost' || place(sim, w).state !== 'alive' || sim.year - w.lostYear < 20) continue;
    const s = place(sim, w), realm = sim.realms[s.realm];
    if (realm.race === 'undead' || realm.treasury < 450 || (w.key && sim.wonders.some((o) => o !== w && o.key === w.key && (o.alive || o.building))) || !rng.chance(0.02)) continue;
    realm.treasury -= 300; w.alive = true; w.status = null; w.damaged = 0; w.restored = sim.year; T.restored++;
    note(sim, w, 'wonder-restored', `The ${w.name} rises again`, `${realm.name} cleared the rubble at ${s.name} and restored the ${w.name}.`, { importance: 4 });
    sim.version.places++;
  }
}

export function year(sim) {
  upkeep(sim);
  begin(sim);
  tunnels(sim);
  recover(sim);
}
