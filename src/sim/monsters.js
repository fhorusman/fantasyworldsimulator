// Monster dens that breed and overflow, and the great beasts that rule their own territory.
import { temperOf } from './rulers.js';
import { clamp } from '../core/rng.js';
import { ADJ } from '../core/names.js';
import { GW, GH, N, CELL, B, isWaterBiome, cellCenterKm } from '../gen/constants.js';
import { RACES, SPECIES, APEX } from './defs.js';
import { grace, level, nearMana, TECH, FAITH } from './crafts.js';
import { wardAt, summon, battleRisk, mageName, noted } from './mages.js';
import { destroy, aroundCell, createSettlement, suitability, spacingOk, canLive } from './settlements.js';
import { newCharacter, fullName, kill } from './realms.js';
import { soldiersOf, activeWarsOf } from './war.js';
import { ignite } from './nature.js';
import { forgeArtifact } from './legends.js';
import { campaign, canSettle } from './logistics.js';
import { stationed, cover, raisePost } from './frontiers.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');

function habitatCells(sim, hab) {
  if (!sim.habitatCache) sim.habitatCache = {};
  const key = hab.join(',');
  if (!sim.habitatCache[key]) {
    const set = new Set(hab.map((h) => B[h]));
    const list = [];
    for (let i = 0; i < N; i += 1) {
      const x = i % GW, y = (i / GW) | 0;
      if (x > 3 && y > 3 && x < GW - 4 && y < GH - 4 && set.has(sim.world.biome[i])) list.push(i);
    }
    sim.habitatCache[key] = list;
  }
  return sim.habitatCache[key];
}

function addDen(sim, key, cell, pop) {
  const sp = SPECIES[key];
  const [x, y] = cellCenterKm(cell);
  const d = { id: sim.dens.length, key, species: sp, cell, x: x + sim.rng.range(-3, 3), y: y + sim.rng.range(-3, 3), pop, cap: sp.cap, alive: true, cooldown: sim.rng.int(0, 12), displaced: null, since: sim.year, name: `${sim.namer.word(sim.rng.pick(['orc', 'dwarf', 'human', 'beastman']))} ${key === 'serpent' ? 'Deeps' : sim.rng.pick(['Den', 'Lair', 'Warrens', 'Nest', 'Hollow'])}` };
  sim.dens.push(d);
  return d;
}

const denFar = (sim, cell, d) => {
  const [x, y] = cellCenterKm(cell);
  return !sim.dens.some((o) => o.alive && Math.abs(o.x - x) < d * CELL && Math.abs(o.y - y) < d * CELL);
};

export function initMonsters(sim) {
  const { rng } = sim;
  for (const [kind, def] of Object.entries(APEX)) {
    const want = rng.int(def.count[0], def.count[1]);
    let made = 0;
    const cells = habitatCells(sim, def.hab);
    for (let t = 0; t < 600 && made < want && cells.length; t++) {
      const c = rng.pick(cells);
      const [x, y] = cellCenterKm(c);
      if (sim.beasts.some((b) => Math.hypot(b.x - x, b.y - y) < 450)) continue;
      addBeast(sim, kind, c, rng.int(def.power[0], def.power[1]), rng.int(80, 900));
      made++;
    }
  }
  for (const [key, sp] of Object.entries(SPECIES)) {
    const cells = habitatCells(sim, sp.hab);
    let made = 0;
    for (let t = 0; t < sp.dens * 40 && made < sp.dens && cells.length; t++) {
      const c = rng.pick(cells);
      if (!denFar(sim, c, 6)) continue;
      addDen(sim, key, c, Math.round(sp.cap * rng.range(0.4, 0.9)));
      made++;
    }
  }
  sim.initialDens = sim.dens.length;
}

export function settleBeasts(sim) {
  // peoples drive off the packs that were living where they built
  for (const d of sim.dens) {
    if (sim.settlements.some((s) => s.state === 'alive' && Math.hypot(s.x - d.x, s.y - d.y) < 45)) d.alive = false;
  }
}

function addBeast(sim, kind, cell, power, age) {
  const def = APEX[kind];
  const [x, y] = cellCenterKm(cell);
  const used = new Set(sim.beasts.map((b) => b.title));
  const titles = def.titles.filter((t) => !used.has(t));
  const title = sim.rng.pick(titles.length ? titles : def.titles);
  const own = sim.rng.pick(['Vha', 'Ska', 'Iz', 'Thra', 'Mor', 'Aza', 'Ny', 'Ur', 'Kae', 'Gor', 'Sy', 'Ola']) + sim.rng.pick(['zaroth', 'thrax', 'mordin', 'ghul', 'raxis', 'vyr', 'nax', 'thuun', 'ragul', 'issa']);
  const b = { id: sim.beasts.length, kind, label: def.label, name: `${own} ${title}`, title, x, y, cell, power, maxPower: Math.round(power * 1.25), radius: def.radius, born: sim.year - age, alive: true, hunger: sim.rng.range(0, 0.7), hoard: sim.rng.int(100, 900), raids: 0, sleepUntil: 0, history: [] };
  sim.beasts.push(b);
  return b;
}

function defence(sim, t) {
  const realm = sim.realms[t.realm];
  // the soldiers stationed there matter most; the townsfolk help
  let d = (t.pop * 0.04 + stationed(t) * 0.8) * RACES[t.race].q * (1 + t.walls * 0.42) * (t.type === 'fort' ? 2.2 : 1);
  const cap = sim.capital(realm);
  if (cap && Math.hypot(cap.x - t.x, cap.y - t.y) < 190) d += (realm.soldiers || 0) * 0.07;
  d *= 1 + 0.1 * Math.max(grace(sim, realm, 'hunt'), grace(sim, realm, 'war'));
  d *= 1 + 0.07 * grace(sim, realm, 'moon') + wardAt(sim, t);
  if (t.forest?.length > 8) d *= 1 + 0.08 * grace(sim, realm, 'nature');
  if (t.wonders.some((w) => sim.wonders[w].alive)) d *= 1.2;
  return d;
}

function heroFor(sim, realm) {
  const h = newCharacter(sim, realm.race, { realm: realm.id, role: 'hero' });
  h.martial = clamp(h.martial + 0.3, 0, 1);
  return h;
}

export function stampede(sim, den, first) {
  const { rng } = sim;
  const sp = den.species;
  let n = Math.max(3, Math.round(den.pop * 0.72));
  const total = n;
  let target = first;
  const causes = [den.displaced];
  const why = den.displaced != null ? 'Driven from their burned homes,' : `Their numbers had swollen to ${fmt(den.pop)}, more than the land could feed, and`;
  let victims = 0;
  const hit = [], destroyed = [], heroes = [];
  let repelled = false, prior = null;
  for (let wave = 0; wave < 2 && target; wave++) {
    const realm = sim.realms[target.realm];
    const power = n * sp.pow * rng.range(0.9, 1.35) * 1.2;
    const guard = defence(sim, target);
    const ratio = (guard * rng.range(0.75, 1.35)) / power;
    hit.push(target);
    if (ratio >= 1) {
      const dead = Math.round(Math.min(target.pop * 0.08, (power * 0.25) / ratio));
      target.pop -= dead; victims += dead;
      const hero = heroFor(sim, realm);
      hero.deeds.push(`Broke the stampede of ${sp.name} at ${target.name} in year ${sim.year}`);
      heroes.push({ hero, realm, at: target });
      n = Math.round(n * rng.range(0.05, 0.25));
      repelled = true;
      realm.stability = Math.min(100, realm.stability + 3); realm.prestige += 3;
      break;
    }
    const frac = clamp(0.28 + (1 / ratio - 1) * 0.3, 0.22, 0.94);
    const dead = Math.round(target.pop * frac);
    target.pop -= dead; victims += dead;
    target.damage = 0.45; target.walls = Math.max(0, target.walls - 1);
    if (frac > 0.6 || target.pop < 200) destroyed.push(target);
    n = Math.round(n * rng.range(0.55, 0.8));
    prior = target;
    target = destroyed.includes(prior) ? sim.nearestSettlement(prior.x, prior.y, (s) => s !== prior && !hit.includes(s) && (sp.sea ? s.port || s.race === 'merfolk' : s.race !== 'merfolk'), 90) : null;
  }
  den.pop = Math.max(sp.cap * 0.2, den.pop - total + n);
  den.cooldown = 30; den.displaced = null; den.boom = 0;
  const outcome = repelled ? (hit.length > 1 ? `Stopped at ${hit[hit.length - 1].name}` : 'Driven back') : destroyed.length ? 'The stampede was not stopped' : 'The beasts took their fill and withdrew';
  const heroNames = heroes.map((h) => `${fullName(h.hero)} of ${h.realm.name}`);
  const id = sim.log({
    cat: 'stampede', title: `${sp.name} stampede ${repelled && hit.length === 1 ? 'broken at' : 'overruns'} ${hit[0].name}`,
    text: `${why} some ${fmt(total)} ${sp.name} poured out of the ${den.name} toward ${hit[0].name}. ${repelled ? `${heroNames.join(' and ')} led the defence and turned them back.` : destroyed.length ? `${destroyed.map((s) => s.name).join(' and ')} could not hold.` : 'The settlement survived, barely.'} ${fmt(victims)} people died.`,
    x: hit[0].x, y: hit[0].y, settlements: hit.map((s) => s.id), realms: [...new Set(hit.map((s) => s.realm))], causes, importance: destroyed.length ? 4 : victims > 400 ? 3 : 2,
    fields: [['Monsters', sp.name], ['Number', fmt(total)], ['From', den.name], ['Victims', fmt(victims)], ['Outcome', outcome], ['Destroyed', destroyed.map((s) => s.name).join(', ') || 'None'], ['Heroes', heroNames.join(', ') || 'None']],
  });
  (den.history ||= []).push(id);
  for (const s of hit) { s.lastHarm = { event: id, year: sim.year }; sim.remember(sim.realms[s.realm], 'stampede', id); sim.remember(sim.realms[s.realm], 'disaster', id); }
  for (const s of destroyed) destroy(sim, s, { cause: `a stampede of ${sp.name}`, event: id, obliterate: s.tier === 0 });
  return id;
}

// packs test the places that are poorly guarded: small raids, far short of a stampede
export function prowl(sim) {
  const { rng } = sim;
  for (const den of sim.dens) {
    const sp = den.species;
    if (!den.alive || sp.guardian || den.pop < sp.cap * 0.25) continue;
    const near = sim.settlementsNear(den.x, den.y, 150, (s) => s.race !== 'undead' && (sp.sea ? s.port || s.race === 'merfolk' : s.race !== 'merfolk'));
    if (!near.length) continue;
    // the weaker the watch, the more tempting the prey
    const weak = (s) => clamp(1.3 - cover(s), 0.03, 1.3) ** 2;
    const t = rng.weighted(near, (s) => (weak(s) * (s.type === 'post' ? 1.5 : 1)) / (1 + Math.hypot(s.x - den.x, s.y - den.y) / 60));
    if (!t || !rng.chance(0.13 * clamp(den.pop / den.cap, 0.3, 1.5) * clamp(weak(t) * 1.6, 0.03, 1.5))) continue;
    denRaid(sim, den, t);
  }
}

function denRaid(sim, den, t) {
  const { rng } = sim;
  const sp = den.species, realm = sim.realms[t.realm];
  const band = Math.max(2, Math.round(den.pop * rng.range(0.07, 0.18)));
  const power = band * sp.pow * rng.range(0.8, 1.3);
  const ratio = (defence(sim, t) * rng.range(0.7, 1.3)) / power;
  if (ratio >= 1.25) { den.pop = Math.max(sp.cap * 0.1, den.pop - band * 0.35); return; } // seen off at the palisade
  const dead = Math.round(Math.min(t.pop * (t.type === 'post' ? 0.4 : 0.1), (power * 0.45) / (ratio + 0.35)));
  const lost = t.type === 'post' ? ratio < 0.55 : false;
  t.pop -= dead; t.damage = Math.min(0.45, t.damage + 0.2); t.unrest += 6;
  t.garrison = Math.max(0, Math.round(stationed(t) * (ratio < 0.7 ? 0.55 : 0.8)));
  den.pop = Math.max(sp.cap * 0.1, den.pop - band * clamp(ratio * 0.25, 0.05, 0.3));
  if (!lost && dead < 20) return;
  const guard = Math.round(t.garrison);
  const id = sim.log({
    cat: 'monster', sub: 'den-raid', title: lost ? `${sp.name} overrun ${t.name}` : `${sp.name} raid ${t.name}`,
    text: `${sp.name} from the ${den.name} found ${t.name} ${cover(t) < 0.75 ? 'thinly guarded' : 'and fell upon it by night'}. ${fmt(dead)} people died${lost ? ', and the survivors abandoned the post' : ''}.`,
    settlements: [t.id], realms: [realm.id], importance: lost ? 2 : 1,
    fields: [['Monsters', sp.name], ['From', den.name], ['Number', fmt(band)], ['Victims', fmt(dead)], ['Soldiers left on watch', fmt(guard)], ['Outcome', lost ? 'The post is lost' : 'The place was damaged']],
  });
  t.lastHarm = { event: id, year: sim.year };
  sim.remember(realm, 'overrun', id);
  (den.history ||= []).push(id);
  if (lost) destroy(sim, t, { cause: `a raid by ${sp.name}`, event: id, obliterate: false });
}

export function ecology(sim) {
  const { rng } = sim;
  let alive = 0;
  for (const den of sim.dens.slice()) {
    if (!den.alive) continue;
    alive++;
    const sp = den.species;
    let scorch = 0, blight = 0, count = 0;
    aroundCell(den.cell, 2, (i) => { scorch += sim.scorch[i]; blight += sim.blight[i]; count++; });
    const near = sim.settlementsNear(den.x, den.y, 85, (s) => (sp.sea ? s.port || s.race === 'merfolk' : s.race !== 'merfolk'));
    const habitat = clamp(1 - (scorch / count) * 0.85 - (blight / count) * 0.5 - near.length * 0.07, 0.3, 1);
    den.cap = sp.cap * habitat;
    // now and then a brood season sends numbers far past what the land can feed
    if (den.boom > 0) den.boom--;
    else if (rng.chance(0.0045)) den.boom = rng.int(5, 11);
    const ceiling = den.cap * (den.boom > 0 ? 1.8 : 1.12);
    den.pop += sp.g * (den.boom > 0 ? 1.5 : 1) * den.pop * (1 - den.pop / ceiling) * rng.range(0.45, 1.45);
    // townsfolk and soldiers keep the numbers down
    let hunters = 0;
    for (const s of near) hunters += s.pop * RACES[s.race].mob * (1 + 0.7 * grace(sim, sim.realms[s.realm], 'hunt'));
    den.pop *= 1 - Math.min(0.13, hunters / (sp.cap * sp.pow * 55));
    den.pop = Math.max(0, den.pop);
    if (den.pop < sp.cap * 0.1) { den.alive = false; continue; }
    den.cooldown--;
    const ratio = den.pop / den.cap;
    const angry = sp.guardian ? den.displaced != null : ratio > 1.25 || (den.displaced != null && ratio > 0.8);
    if (angry && den.cooldown <= 0) {
      const target = sim.nearestSettlement(den.x, den.y, (s) => s.race !== 'undead' && (sp.sea ? s.port || s.race === 'merfolk' : s.race !== 'merfolk'), 210);
      if (target && rng.chance(den.displaced != null ? 0.35 : 0.2)) { stampede(sim, den, target); continue; }
    }
    // overflowing dens send off a new brood
    if (ratio > 1.02 && alive < sim.initialDens * 1.15 && rng.chance(0.012)) {
      const cells = habitatCells(sim, sp.hab);
      for (let t = 0; t < 40; t++) {
        const x = (den.cell % GW) + rng.int(-16, 16), y = ((den.cell / GW) | 0) + rng.int(-16, 16);
        if (x < 3 || y < 3 || x >= GW - 3 || y >= GH - 3) continue;
        const c = y * GW + x;
        if (!sp.hab.some((h) => B[h] === sim.world.biome[c]) || !denFar(sim, c, 5) || sim.nearestSettlement((x + 0.5) * CELL, (y + 0.5) * CELL, () => true, 50) || !cells.length) continue;
        const brood = den.pop * 0.35;
        den.pop -= brood;
        addDen(sim, den.key, c, brood);
        alive++;
        break;
      }
    }
  }
  // the wilds refill themselves
  if (alive < sim.initialDens * 0.85 && rng.chance(0.6)) {
    const key = rng.pick(Object.keys(SPECIES));
    const cells = habitatCells(sim, SPECIES[key].hab);
    for (let t = 0; t < 60 && cells.length; t++) {
      const c = rng.pick(cells);
      const [x, y] = cellCenterKm(c);
      if (sim.owner[c] >= 0 || !denFar(sim, c, 6) || sim.nearestSettlement(x, y, () => true, 80)) continue;
      addDen(sim, key, c, SPECIES[key].cap * 0.45);
      break;
    }
  }
  if (sim.year % 25 === 0) sim.dens = compactDens(sim);
}

// dead dens are dropped so the list does not grow forever
function compactDens(sim) {
  const list = sim.dens.filter((d) => d.alive);
  list.forEach((d, i) => { d.id = i; });
  return list;
}

export function beasts(sim) {
  const { rng, world } = sim;
  for (const b of sim.beasts.slice()) {
    if (!b.alive) continue;
    const def = APEX[b.kind];
    b.power = Math.min(b.maxPower, b.power + b.maxPower * 0.006);
    if (b.sleepUntil > sim.year) continue;
    b.hunger += rng.range(0.015, 0.1);
    if (b.hunger >= 1) {
      const targets = sim.settlementsNear(b.x, b.y, b.radius * CELL * 1.35, (s) => (def.sea ? s.port || s.race === 'merfolk' : s.race !== 'merfolk') && s.race !== 'undead');
      if (!targets.length) b.hunger = 0.4;
      else {
        const t = rng.weighted(targets, (s) => Math.sqrt(s.pop) / (1 + Math.hypot(s.x - b.x, s.y - b.y) / 100));
        raidBeast(sim, b, t);
        b.hunger = 0;
        if (rng.chance(0.35)) b.sleepUntil = sim.year + rng.int(10, 55);
      }
    }
    if (b.alive) maybeHunt(sim, b);
  }
  breeding(sim);
}

function raidBeast(sim, b, t) {
  const { rng, world } = sim;
  const realm = sim.realms[t.realm];
  const strength = (b.power * rng.range(0.5, 1.2)) / (defence(sim, t) * 1.5 + b.power * 0.25);
  const frac = clamp(strength * 0.3, 0.04, 0.85);
  const dead = Math.round(t.pop * frac);
  t.pop -= dead; t.damage = 0.4; t.unrest += 14;
  const loot = Math.min(realm.treasury, rng.int(20, 90));
  realm.treasury -= loot; b.hoard += loot; b.raids++;
  const gone = frac > 0.6 || t.pop < 150;
  const verb = { dragon: 'descended in flame upon', frostwyrm: 'breathed killing cold across', kraken: 'rose from the deep and tore at', behemoth: 'trampled through', tyrant: 'burst from the sands beneath', hydra: 'crawled out of the mire into' }[b.kind];
  const id = sim.log({
    cat: 'monster', sub: 'beast-raid', title: `${b.name} ravages ${t.name}`,
    text: `The ${b.label.toLowerCase()} ${b.name} ${verb} ${t.name}. ${fmt(dead)} died${gone ? ' and nothing of the place was left standing' : ''}.`,
    settlements: [t.id], realms: [realm.id], importance: gone ? 4 : 3, causes: [b.lastEvent],
    fields: [['Beast', b.name], ['Kind', b.label], ['Victims', fmt(dead)], ['Gold carried off', `${loot} crowns`], ['Outcome', gone ? `${t.name} destroyed` : 'Settlement damaged']],
  });
  b.lastEvent = id; b.history.push(id);
  t.lastHarm = { event: id, year: sim.year };
  sim.remember(realm, 'beast', id, { beast: b.id });
  sim.remember(realm, 'disaster', id);
  if (gone) destroy(sim, t, { cause: `the wrath of ${b.name}`, event: id, obliterate: t.tier <= 1 });
  if ((b.kind === 'dragon' || b.kind === 'behemoth') && t.forest?.length && rng.chance(0.5)) {
    const c = rng.pick(t.forest);
    ignite(sim, c, { size: rng.int(8, 40), cause: `${b.name}`, causes: [id] });
  }
}

function maybeHunt(sim, b) {
  const { rng } = sim;
  const wronged = sim.aliveRealms().filter((r) => { const m = sim.recall(r, 'beast', 9); return m && m.beast === b.id; });
  let realm = wronged.length ? rng.pick(wronged) : null;
  if (!realm) {
    if (!rng.chance(0.004)) return;
    const s = sim.nearestSettlement(b.x, b.y, (q) => q.race !== 'undead', 500);
    if (!s) return;
    realm = sim.realms[s.realm];
  } else if (!rng.chance(0.14)) return;
  if (sim.recall(realm, 'hunt', 6)) return;
  const army = soldiersOf(sim, realm);
  if (army < b.power * 0.22) return;
  const artifact = sim.artifacts.find((a) => !a.lost && a.realm === realm.id);
  const champ = heroFor(sim, realm);
  // the hunters must be able to reach the lair, and not all of them will
  const lair = { cell: b.cell, x: b.x, y: b.y };
  const start = sim.placesOf(realm).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
  const road = campaign(sim, realm, start, lair, Math.round(Math.min(army * 0.22, b.power * 1.6)));
  if (!road.ok) return;
  const party = road.arrive;
  const way = slayingWay(sim, realm, lair);
  const p = clamp((party * RACES[realm.race].q * (1 + champ.martial * 0.8) + (artifact ? artifact.power * 9 : 0)) / (b.power * 3.1) + (way?.edge || 0), 0.04, 0.85);
  if (way?.mage) way.mage.mage.fought = sim.year;
  const base = sim.capital(realm);
  if (rng.chance(p)) {
    b.alive = false; b.slain = sim.year;
    const dead = Math.round(party * rng.range(0.2, 0.55));
    realm.losses = Math.min(0.8, realm.losses + dead / (army + 100) * 0.6);
    champ.deeds.push(`Slew ${b.name} in year ${sim.year}`);
    realm.treasury = Math.min(4000, realm.treasury + b.hoard);
    realm.stability = Math.min(100, realm.stability + 16); realm.legitimacy = Math.min(100, realm.legitimacy + 14); realm.prestige += 28;
    const id = sim.log({
      cat: 'legend', sub: 'slain', title: `${champ.name} slays ${b.name}${way ? way.title : ''}`,
      text: `${fullName(champ)} of ${realm.name} led ${fmt(party)} warriors into the lair of ${b.name}${artifact ? `, bearing ${artifact.name}` : ''}.${way ? ` ${way.tale(b)}` : ''} ${fmt(dead)} did not return, but the ${b.label.toLowerCase()} is dead and its hoard of ${fmt(b.hoard)} crowns is won.`,
      x: b.x, y: b.y, realms: [realm.id], settlements: base ? [base.id] : [], causes: [b.lastEvent], importance: 5,
      fields: [['Legend', `The slaying of ${b.name}`], ['Hero', fullName(champ)], ['Realm', realm.name], ...(way ? [['Means', way.name]] : []), ['Warriors lost', fmt(dead)], ['Hoard', `${fmt(b.hoard)} crowns`], ['Effect', 'Great prestige, stability and legitimacy'], ['Journey', road.text]], route: road.travel.path,
    });
    b.slainEvent = id; b.slainBy = fullName(champ); b.history.push(id);
    forgeArtifact(sim, { realm, holder: champ, creator: champ, origin: `the remains of ${b.name}`, cause: id, x: b.x, y: b.y, power: 60 + Math.round(b.power / 60) });
    sim.remember(realm, 'victory', id);
    if (way?.mage) noted(way.mage, id);
    if (way?.mage) battleRisk(sim, way.mage, false, id);
  } else {
    const dead = Math.round(party * rng.range(0.35, 0.8));
    realm.losses = Math.min(0.8, realm.losses + dead / (army + 100) * 0.7);
    kill(sim, champ, `the jaws of ${b.name}`);
    realm.stability -= 4;
    const id = sim.log({ cat: 'monster', sub: 'failed-hunt', title: `The hunt for ${b.name} ends in ruin`, text: `${fullName(champ)} marched against ${b.name} with ${fmt(party)} warriors. ${fmt(dead)} perished, the champion among them.`, x: b.x, y: b.y, realms: [realm.id], causes: [b.lastEvent], importance: 3, fields: [['Champion', `${fullName(champ)} (slain)`], ...(way ? [['Means tried', way.name]] : []), ['Warriors lost', fmt(dead)], ['Beast', b.name], ['Journey', road.text]], route: road.travel.path });
    b.history.push(id); b.hunger = Math.min(1, b.hunger + 0.3);
    if (way?.mage) { noted(way.mage, id); battleRisk(sim, way.mage, true, id); }
  }
  sim.remember(realm, 'hunt', sim.events.length - 1);
}

// three ways to slay a great beast, each with its own legend: the strongest one at hand is used
function slayingWay(sim, realm, lair) {
  const T = level(realm, TECH), F = level(realm, FAITH);
  const ways = [];
  if (T > 0.4) ways.push({ edge: (T - 0.32) * 0.3, name: 'Siege engines', title: ' with the great engines', tale: (b) => `Engineers hauled bolt-throwers into the wild and pinned the ${b.label.toLowerCase()} where it lay.` });
  if (F > 0.52) {
    const g = sim.gods[sim.religions[realm.religion].god];
    ways.push({ edge: (F - 0.4) * (['sun', 'war', 'hunt'].includes(g.domain) ? 0.36 : 0.28), name: 'Blessed blade', title: ' with a blessed blade', tale: () => `The blade had lain seven nights on the altar of ${g.name} ${g.title}, and it did not fail.` });
  }
  const q = summon(sim, realm, lair);
  if (q) ways.push({ edge: 0.07 + q.c.mage.power * (nearMana(sim, lair.x, lair.y) ? 0.3 : 0.2), mage: q.c, name: `Great spell of ${mageName(q.c)}`, title: ' by a great spell', tale: (b) => `${mageName(q.c)} spoke a word that held the ${b.label.toLowerCase()} fast until the spears went home.` });
  return sim.rng.weighted(ways, (w) => w.edge ** 2) || null;
}

function breeding(sim) {
  const { rng } = sim;
  const dragons = sim.beasts.filter((b) => b.alive && b.kind === 'dragon');
  const hatch = (cell, power, text, causes, x, y) => {
    const d = addBeast(sim, 'dragon', cell, power, 1);
    d.maxPower = rng.int(APEX.dragon.power[0], APEX.dragon.power[1]);
    const id = sim.log({ cat: 'monster', sub: 'hatch', title: `A young dragon takes wing: ${d.name}`, text, x: d.x, y: d.y, importance: 3, causes, fields: [['Beast', d.name], ['Lair', sim.placeName(cell)]] });
    d.history.push(id);
  };
  if (dragons.length >= 2 && dragons.length < 5 && rng.chance(0.006)) {
    const parent = rng.pick(dragons.filter((d) => sim.year - d.born > 100).length ? dragons.filter((d) => sim.year - d.born > 100) : dragons);
    const cells = habitatCells(sim, APEX.dragon.hab);
    for (let t = 0; t < 60 && cells.length; t++) {
      const c = rng.pick(cells);
      const [x, y] = cellCenterKm(c);
      if (sim.beasts.some((b) => b.alive && Math.hypot(b.x - x, b.y - y) < 160)) continue;
      hatch(c, 500, `The brood of ${parent.name} has grown. A young dragon has claimed a lair in ${sim.placeName(c)}.`, [parent.lastEvent], x, y);
      break;
    }
  } else if (!dragons.length && rng.chance(0.008)) {
    const cells = habitatCells(sim, APEX.dragon.hab);
    if (cells.length) { const c = rng.pick(cells); hatch(c, 600, `Deep under ${sim.placeName(c)}, an egg that had slept through the ages cracked open.`, [], 0, 0); }
  }
}

// realms push into the wilds and claim them
export function expeditions(sim) {
  const { rng } = sim;
  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead' || realm.treasury < 160 || realm.stability < 48 || activeWarsOf(sim, realm).length) continue;
    const ruler = sim.ruler(realm);
    if (!ruler || sim.recall(realm, 'expedition', 12) || !rng.chance((0.016 + ruler.ambition * 0.035) * temperOf(sim, realm).hunt)) continue;
    const places = sim.placesOf(realm);
    const options = sim.dens.filter((d) => d.alive && (realm.race === 'merfolk') === !!d.species.sea && places.some((s) => Math.hypot(s.x - d.x, s.y - d.y) < 150 && canSettle(sim, realm, s, d.cell)));
    if (!options.length) continue;
    const den = options.sort((a, b) => b.pop * b.species.pow - a.pop * a.species.pow || a.id - b.id)[rng.int(0, Math.min(2, options.length - 1))];
    const army = soldiersOf(sim, realm);
    const force = Math.round(army * rng.range(0.16, 0.32));
    const threat = den.pop * den.species.pow;
    if (force * RACES[realm.race].q < threat * 0.55) continue;
    realm.treasury -= 110;
    const hero = heroFor(sim, realm);
    const p = clamp((force * RACES[realm.race].q * (1 + hero.martial * 0.5)) / (threat * 1.7), 0.15, 0.9);
    const [dx, dy] = cellCenterKm(den.cell);
    const where = sim.placeName(den.cell);
    if (rng.chance(p)) {
      const lost = Math.round(Math.min(force * 0.5, threat * rng.range(0.08, 0.3)));
      den.alive = false;
      realm.losses = Math.min(0.8, realm.losses + lost / (army + 100) * 0.5);
      hero.deeds.push(`Cleared the ${den.name} in year ${sim.year}`);
      realm.prestige += 5; realm.stability = Math.min(100, realm.stability + 4);
      let colony = null;
      if (!den.species.sea && rng.chance(0.6)) {
        const src = places.filter((s) => s.pop > 700).sort((a, b) => Math.hypot(a.x - dx, a.y - dy) - Math.hypot(b.x - dx, b.y - dy))[0];
        if (src && canLive(sim, realm.race, den.cell) && suitability(sim, realm.race, den.cell) > 0.4 && spacingOk(sim, den.cell, 4)) {
          colony = raisePost(sim, realm, src, den.cell, 'the cleared ground', Math.round(Math.min(350, src.pop * 0.1)));
          colony.founder = fullName(hero);
        }
      }
      const id = sim.log({ cat: 'monster', sub: 'conquest', title: `${realm.name} reclaims the ${den.name}`, text: `${fullName(hero)} led ${fmt(force)} into ${where} and destroyed the ${den.species.name} of the ${den.name}.${colony ? ` On the cleared ground a frontier post was raised at ${colony.name}.` : ''}`, x: dx, y: dy, realms: [realm.id], settlements: colony ? [colony.id] : [], importance: colony ? 3 : 2, fields: [['Expedition leader', fullName(hero)], ['Force', fmt(force)], ['Losses', fmt(lost)], ['Monsters destroyed', `${fmt(den.pop)} ${den.species.name}`], ['New frontier post', colony ? colony.name : 'None']] });
      sim.remember(realm, 'expedition', id);
    } else {
      const lost = Math.round(force * rng.range(0.3, 0.7));
      realm.losses = Math.min(0.8, realm.losses + lost / (army + 100) * 0.6);
      den.pop *= 0.82;
      kill(sim, hero, `the ${den.species.name} of the ${den.name}`);
      const id = sim.log({ cat: 'monster', sub: 'failed-hunt', title: `Expedition lost in ${where}`, text: `${fullName(hero)} led ${fmt(force)} against the ${den.species.name} of the ${den.name}. ${fmt(lost)} never came home.`, x: dx, y: dy, realms: [realm.id], importance: 2, fields: [['Expedition leader', `${fullName(hero)} (slain)`], ['Force', fmt(force)], ['Losses', fmt(lost)]] });
      sim.remember(realm, 'expedition', id);
    }
  }
}

export { ADJ, GH, isWaterBiome, createSettlement };
