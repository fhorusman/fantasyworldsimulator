// The Blighted Remnants: they rise from mass death and the living unite to end them.
import { restless } from './ways.js';
import { clamp } from '../core/rng.js';
import { GW, GH, CELL, isWaterBiome, kmToCell, cellCenterKm } from '../gen/constants.js';
import { createRealm, newCharacter, realmFounded, fullName, kill } from './realms.js';
import { createSettlement, aroundCell, nameRealm, destroy } from './settlements.js';
import { startWar, endWar, soldiersOf, activeWarsOf } from './war.js';
import { forgeArtifact } from './legends.js';
import { approach, canSettle } from './logistics.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const COOLDOWN = 55;

const current = (sim) => (sim.undeadRealm != null ? sim.realms[sim.undeadRealm] : null);

export function undead(sim) {
  const { rng } = sim;
  for (const d of sim.deathSites) d.dead *= 0.9;
  sim.deathSites = sim.deathSites.filter((d) => d.dead > 150);
  const realm = current(sim);
  if (realm && realm.alive && sim.placesOf(realm).length) { reign(sim, realm); return; }
  if (realm) cleansed(sim, realm);
  if (sim.year < 25 || sim.year - (sim.undeadEnded ?? -COOLDOWN) < COOLDOWN) return;

  let best = null;
  for (const a of sim.deathSites) {
    if (a.sea) continue;
    const group = sim.deathSites.filter((b) => !b.sea && Math.hypot(a.x - b.x, a.y - b.y) < 260);
    const sum = group.reduce((t, b) => t + b.dead, 0);
    const ley = sim.world.ley[kmToCell(a.x, a.y)];
    const score = sum * (1 + ley * 0.5) * restless(sim, a.x, a.y);
    if (!best || score > best.score) best = { a, group, sum, score };
  }
  const deathFaith = sim.religions.find((r) => sim.gods[r.god].domain === 'death');
  const threshold = deathFaith && deathFaith.followers > 15000 ? 2600 : 3400;
  if (best && best.score > threshold && rng.chance(clamp(0.05 + (best.score - threshold) / 60000, 0, 0.2))) {
    const plague = best.group.some((g) => g.plague);
    rise(sim, best.a.x, best.a.y, best.sum, plague ? 'plague' : 'battlefield', best.group.sort((x, y) => y.dead - x.dead).slice(0, 3).map((g) => g.event));
    return;
  }
  // a dark miracle answers a cruel and devout ruler
  for (const r of sim.aliveRealms()) {
    const ruler = sim.ruler(r);
    if (!ruler || r.race === 'undead' || sim.gods[sim.religions[r.religion].god].domain !== 'death') continue;
    if (ruler.cruelty > 0.62 && ruler.piety > 0.55 && rng.chance(0.004)) {
      const s = rng.pick(sim.placesOf(r));
      rise(sim, s.x, s.y, 6000, 'dark miracle', [sim.recall(r, 'conversion', 40)?.event, sim.recall(r, 'famine', 10)?.event]);
      return;
    }
  }
}

function findGround(sim, x, y) {
  for (let r = 2; r < 40; r += 1) {
    for (let t = 0; t < 12; t++) {
      const ang = sim.rng.range(0, 6.283);
      const cx = Math.round(x / CELL + Math.cos(ang) * r), cy = Math.round(y / CELL + Math.sin(ang) * r);
      if (cx < 4 || cy < 4 || cx >= GW - 4 || cy >= GH - 4) continue;
      const c = cy * GW + cx;
      if (isWaterBiome(sim.world.biome[c])) continue;
      const [px, py] = cellCenterKm(c);
      if (!sim.nearestSettlement(px, py, () => true, 38)) return c;
    }
  }
  return null;
}

function rise(sim, x, y, dead, kind, causes) {
  const { rng } = sim;
  const cell = findGround(sim, x, y);
  if (cell == null) return;
  const faith = sim.religions.find((r) => sim.gods[r.god].domain === 'death');
  const lich = newCharacter(sim, 'undead', { age: rng.int(100, 900), role: 'ruler' });
  lich.martial = clamp(lich.martial + 0.2, 0, 1);
  const realm = createRealm(sim, { race: 'undead', religion: faith.id, ruler: lich, color: '#4b2a5e' });
  lich.realm = realm.id;
  const seat = createSettlement(sim, { cell, race: 'undead', realm, pop: Math.round(clamp(dead * 0.35, 1800, 6500)) });
  seat.capital = true; seat.walls = 3; realm.capital = seat.id;
  realm.name = nameRealm(sim, realm, seat);
  realm.risen = Math.round(clamp(dead * 0.8, 4500, 11000));
  sim.undeadRealm = realm.id;
  sim.undeadSince = sim.year;
  sim.version.places++;
  for (let k = 0; k < 2; k++) {
    const c = findGround(sim, seat.x + rng.range(-120, 120), seat.y + rng.range(-120, 120));
    if (c != null) createSettlement(sim, { cell: c, race: 'undead', realm, pop: rng.int(700, 1800) }).walls = 1;
  }
  const origin = kind === 'plague' ? 'From the plague pits' : kind === 'battlefield' ? 'From fields where too many died unburied' : 'In answer to a forbidden prayer';
  const rid = realmFounded(sim, realm, { sub: 'undead', causes, founder: lich, title: `The dead rise: ${realm.name}`, text: `${origin} near ${sim.placeName(cell)}, the dead stood up. ${fullName(lich)} gathers them at ${seat.name}, and a grey blight creeps outward across the soil.` });
  sim.events[rid].importance = 5;
  // the living need a few years to believe the stories and gather their hosts
  sim.undeadMuster = sim.year + rng.int(4, 8);
  hunger(sim, realm, rid);
}

// before anyone is ready for them, the dead fall upon their nearest neighbour
function hunger(sim, dead, cause) {
  const seat = sim.capital(dead);
  if (!seat) return;
  const prey = sim.settlementsNear(seat.x, seat.y, 700, (s) => s.race !== 'undead' && s.race !== 'merfolk').sort((a, b) => Math.hypot(a.x - seat.x, a.y - seat.y) - Math.hypot(b.x - seat.x, b.y - seat.y));
  // the nearest neighbour the dead can actually march or sail to
  for (const id of [...new Set(prey.map((s) => s.realm))].slice(0, 5)) if (startWar(sim, dead, sim.realms[id], { type: 'conquest', cb: 'the hunger of the dead', cause: 'dead', causes: [cause] })) return;
}

function crusade(sim, dead, riseEvent) {
  const seat = sim.capital(dead);
  if (!seat) return;
  const living = sim.aliveRealms().filter((r) => r.race !== 'undead').map((r) => {
    const near = sim.nearestSettlement(seat.x, seat.y, (s) => s.realm === r.id);
    return { r, d: near ? Math.hypot(near.x - seat.x, near.y - seat.y) : 1e9 };
  }).filter((o) => o.d < 1700 && o.r.race !== 'fae' && approach(sim, o.r, dead, { kind: 'crusade' }).ok).sort((a, b) => a.d - b.d).slice(0, 14).map((o) => o.r);
  if (!living.length) return;
  for (const w of sim.wars) if (w.active && (w.att.includes(dead.id) || w.def.includes(dead.id))) endWar(sim, w, null, 'a struggle swallowed by the greater war', riseEvent);
  // old quarrels are set aside
  const set = new Set(living.map((r) => r.id));
  for (const w of sim.wars) {
    if (w.active && w.type !== 'crusade' && w.att.some((i) => set.has(i)) && w.def.some((i) => set.has(i))) endWar(sim, w, null, 'a truce sworn in the face of the dead', riseEvent);
  }
  const lead = living.slice().sort((a, b) => soldiersOf(sim, b) - soldiersOf(sim, a))[0];
  const war = startWar(sim, lead, dead, { type: 'crusade', cb: 'the living will not share the world with the walking dead', causes: [riseEvent], extraAtt: living });
  if (!war) return;
  const sworn = living.filter((r) => war.att.includes(r.id));
  for (const r of sworn) for (const o of sworn) if (r !== o) { r.truce[o.id] = sim.year + 10; sim.addOpinion(r, o, 2); }
  sim.log({ cat: 'diplomacy', sub: 'covenant', title: 'The Covenant of the Living is sworn', text: `${sworn.map((r) => r.name).join(', ')} swore to march together until ${dead.name} is no more.`, settlements: [seat.id], realms: sworn.map((r) => r.id), causes: [war.event, riseEvent], importance: 5, fields: [['Members', sworn.map((r) => r.name).join(', ')], ['Against', dead.name]] });
}

function reign(sim, realm) {
  const { rng } = sim;
  const age = sim.year - sim.undeadSince;
  const seats = sim.placesOf(realm);
  // blight spreads from every necropolis
  for (const s of seats) {
    const R = Math.min(15, 3 + (sim.year - Math.max(sim.undeadSince, s.stateYear)) * 0.45);
    aroundCell(s.cell, Math.ceil(R), (i, d) => {
      if (isWaterBiome(sim.world.biome[i]) || d > R) return;
      const target = clamp(1.15 - d / R, 0, 1);
      if (sim.blight[i] < target) sim.blight[i] = Math.min(target, sim.blight[i] + 0.22);
    });
  }
  sim.version.terrain++;
  // the fallen swell its ranks, and old magic slowly fails
  let harvested = 0;
  for (const d of sim.deathSites) if (seats.some((s) => Math.hypot(s.x - d.x, s.y - d.y) < 250)) { const take = d.dead * 0.1; d.dead -= take; harvested += take; }
  realm.risen = Math.max(0, (realm.risen || 0) + harvested * 0.7 + (age < 20 ? seats.length * 70 : 0));
  if (age > 25) { realm.risen *= 0.93; for (const s of seats) s.pop *= 0.975; }
  realm.risen = Math.min(realm.risen, 17000);
  const war = sim.wars.find((w) => w.active && w.type === 'crusade' && w.def.includes(realm.id));
  if (!war) {
    if (sim.year >= sim.undeadMuster) { if ((sim.year - sim.undeadMuster) % 3 === 0) crusade(sim, realm, realm.foundingEvent); }
    else if (!activeWarsOf(sim, realm).length) hunger(sim, realm, realm.foundingEvent);
  } else {
    for (const r of sim.aliveRealms()) {
      if (r.race === 'undead' || r.race === 'fae' || war.att.includes(r.id) || war.att.length >= 18) continue;
      if (!seats.some((s) => sim.nearestSettlement(s.x, s.y, (q) => q.realm === r.id, 420)) || !approach(sim, r, realm, { kind: 'crusade' }).ok) continue;
      war.att.push(r.id); war.initial[r.id] = { soldiers: soldiersOf(sim, r), ruler: sim.rulerTitle(r), side: 0 }; war.dead[r.id] = 0;
      sim.log({ cat: 'diplomacy', sub: 'covenant', title: `${r.name} joins the Covenant of the Living`, text: `With the blight at its door, ${r.name} took up the common cause.`, realms: [r.id, realm.id], causes: [war.event], importance: 2, fields: [['Joins', r.name]] });
    }
  }
  // a champion may reach the lich itself
  if (age > 14 && rng.chance(0.012 + Math.max(0, age - 40) * 0.003)) {
    const seat = sim.capital(realm) || seats[0];
    const near = sim.nearestSettlement(seat.x, seat.y, (s) => s.race !== 'undead' && s.race !== 'merfolk' && canSettle(sim, sim.realms[s.realm], s, seat.cell), 900);
    if (!near) return;
    const home = sim.realms[near.realm];
    const hero = newCharacter(sim, home.race, { realm: home.id, role: 'hero' });
    const lich = sim.ruler(realm);
    if (lich) kill(sim, lich, `the blade of ${fullName(hero)}`);
    hero.deeds.push(`Destroyed ${lich ? fullName(lich) : 'the master of the dead'} in year ${sim.year}`);
    const id = sim.log({ cat: 'legend', sub: 'lich', title: `${hero.name} destroys the master of ${realm.name}`, text: `${fullName(hero)} of ${home.name} walked into ${seat.name} and broke the vessel that held ${lich ? fullName(lich) : 'its master'}. Across the blighted land the dead fell where they stood.`, settlements: [seat.id], realms: [home.id, realm.id], causes: [realm.foundingEvent], importance: 5, fields: [['Hero', fullName(hero)], ['Realm', home.name], ['Effect', `${realm.name} collapses`]] });
    forgeArtifact(sim, { realm: home, holder: hero, creator: hero, origin: 'the crown of the lich', cause: id, x: seat.x, y: seat.y, power: 90 });
    home.prestige += 30; home.stability = Math.min(100, home.stability + 15);
    realm.risen = 0;
    for (const s of seats) destroy(sim, s, { cause: `the fall of ${realm.name}`, event: id });
    if (war) endWar(sim, war, 0, `the destruction of the master of the dead by ${fullName(hero)}`, id);
  }
}

function cleansed(sim, realm) {
  sim.undeadRealm = null;
  sim.undeadEnded = sim.year;
  const war = sim.wars.find((w) => w.active && w.type === 'crusade' && w.def.includes(realm.id));
  if (war) endWar(sim, war, 0, 'total conquest');
  sim.log({ cat: 'legend', sub: 'cleansing', title: `The blight of ${realm.name} is broken`, text: `After ${sim.year - sim.undeadSince} years, the walking dead have been returned to rest. Green shoots are already pushing through the grey soil.`, realms: [realm.id], causes: [realm.fallEvent, realm.foundingEvent], importance: 4, fields: [['Reign of the dead', `${sim.year - sim.undeadSince} years`], ['Effect', 'The land begins to heal']] });
}

export { fmt };
