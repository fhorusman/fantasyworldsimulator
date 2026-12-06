// Monster dens that breed and overflow, and the great beasts that rule their own territory.
import { temperOf } from './rulers.js';
import { clamp } from '../core/rng.js';
import { ADJ } from '../core/names.js';
import { GW, GH, N, CELL, B, isWaterBiome, cellCenterKm } from '../gen/constants.js';
import { RACES, SPECIES, APEX, NATURES } from './defs.js';
import { grace, level, nearMana, TECH, FAITH } from './crafts.js';
import { wardAt, summon, battleRisk, mageName, noted } from './mages.js';
import { destroy, aroundCell, createSettlement, suitability, spacingOk, canLive } from './settlements.js';
import { newCharacter, fullName, kill } from './realms.js';
import { soldiersOf, activeWarsOf } from './war.js';
import { ignite } from './nature.js';
import { forgeArtifact } from './legends.js';
import { campaign, canSettle } from './logistics.js';
import { stationed, cover, raisePost } from './frontiers.js';
import { earn, spend } from './finance.js';
import * as apex from './apex.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function habitatCells(sim, hab) {
  if (hab === 'strait') return apex.straitCells(sim);
  if (!sim.habitatCache) sim.habitatCache = {};
  const key = hab.join(',');
  if (!sim.habitatCache[key]) {
    const set = new Set(hab.map((h) => B[h]));
    const list = [];
    for (let i = 0; i < N; i += 1) {
      const x = i % GW, y = (i / GW) | 0;
      if (x > 3 && y > 3 && x < GW - 4 && y < GH - 4 && set.has(sim.world.biome[i])) list.push(i);
    }
    sim.habitatCache[key] = Int32Array.from(list); // a compact list of cells, half the size of a plain array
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

export const lairName = (sim, b) => sim.placeName(b.cell);

export function initMonsters(sim) {
  const { rng } = sim;
  apex.init(sim);
  // the beasts come from their own random stream, so the same seed keeps the same land
  apex.drawBeasts(sim, (kind, arng) => {
    const def = APEX[kind];
    const cells = habitatCells(sim, def.hab);
    for (let t = 0; t < 600 && cells.length; t++) {
      const c = arng.pick(cells);
      const [x, y] = cellCenterKm(c);
      if (sim.beasts.some((b) => Math.hypot(b.x - x, b.y - y) < 450)) continue;
      const b = addBeast(sim, kind, c, arng.int(def.power[0], def.power[1]), arng.int(80, 900), arng);
      if (def.sleeper) b.sleepUntil = 99999;
      return b;
    }
    return null;
  });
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

export function addBeast(sim, kind, cell, power, age, rng = sim.rng) {
  const def = APEX[kind];
  const [x, y] = cellCenterKm(cell);
  const used = new Set(sim.beasts.map((b) => b.title));
  const titles = def.titles.filter((t) => !used.has(t));
  const title = rng.pick(titles.length ? titles : def.titles);
  const own = rng.pick(['Vha', 'Ska', 'Iz', 'Thra', 'Mor', 'Aza', 'Ny', 'Ur', 'Kae', 'Gor', 'Sy', 'Ola']) + rng.pick(['zaroth', 'thrax', 'mordin', 'ghul', 'raxis', 'vyr', 'nax', 'thuun', 'ragul', 'issa']);
  const nature = rng.weighted(Object.keys(NATURES), (k) => def.nature?.[k] ?? 1);
  const sea = !!def.sea || isWaterBiome(sim.world.biome[cell]);
  const b = { id: sim.beasts.length, kind, label: def.label, name: `${own} ${title}`, title, x, y, cell, power, basePower: Math.round(power * 1.25), maxPower: Math.round(power * 1.25), radius: def.radius, born: sim.year - age, alive: true, hunger: rng.range(0, 0.7), hoard: rng.int(100, 900), raids: 0, sleepUntil: 0, history: [],
    nature, desire: def.desire || [], sea, drive: 0, fed: sim.year, satisfied: 0, tails: 0, captives: [], relics: [], rampage: null, conspicuous: ['dragon', 'phoenix', 'roc', 'stormbird'].includes(kind) };
  sim.beasts.push(b);
  return b;
}

export function defence(sim, t) {
  const realm = sim.realms[t.realm];
  // the soldiers stationed there matter most; the townsfolk help
  let d = (t.pop * 0.04 + stationed(t) * 0.8) * RACES[t.race].q * (1 + t.walls * 0.42) * (t.type === 'fort' ? 2.2 : 1);
  const cap = sim.capital(realm);
  if (cap && Math.hypot(cap.x - t.x, cap.y - t.y) < 190) d += (realm.soldiers || 0) * 0.07;
  d *= 1 + 0.1 * Math.max(grace(sim, realm, 'hunt'), grace(sim, realm, 'war'));
  d *= 1 + 0.07 * grace(sim, realm, 'moon') + wardAt(sim, t);
  if (t.forest?.length > 8) d *= 1 + 0.08 * grace(sim, realm, 'nature');
  if (t.wonders.some((w) => sim.wonders[w].alive)) d *= 1.2;
  if (t.shield && t.shield.year >= sim.year - 1 && sim.realms[t.shield.keeper]?.alive) d += t.shield.men * 0.8 * RACES[sim.realms[t.shield.keeper].race].q; // soldiers of a protector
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
    den.pop += sp.g * (den.boom > 0 ? 1.5 : 1) * (den.key === 'wolf' && sim.beasts.some((q) => q.alive && q.kind === 'wolf' && Math.hypot(q.x - den.x, q.y - den.y) < q.radius * CELL) ? 1.45 : 1) * den.pop * (1 - den.pop / ceiling) * rng.range(0.45, 1.45);
    // townsfolk and soldiers keep the numbers down
    let hunters = 0;
    for (const s of near) hunters += s.pop * RACES[s.race].mob * (1 + 0.7 * grace(sim, sim.realms[s.realm], 'hunt'));
    den.pop *= 1 - Math.min(0.13, hunters / (sp.cap * sp.pow * 55));
    den.pop = Math.max(0, den.pop);
    if (den.pop < sp.cap * 0.1) { den.alive = false; continue; }
    den.cooldown--;
    const ratio = den.pop / den.cap;
    if (den.displaced != null && sim.year - (sim.events[den.displaced]?.year ?? 0) > 8) den.displaced = null; // the burned homes grow back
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
  const { rng } = sim;
  for (const b of sim.beasts.slice()) {
    if (!b.alive) continue;
    const def = APEX[b.kind];
    apex.grow(sim, b);
    if (b.rampage) apex.rampageYear(sim, b);
    else if (b.sleepUntil <= sim.year) {
      b.hunger += rng.range(0.015, 0.1) * (b.nature === 'devourer' ? 1.15 : 1) + (def.seasonal ? 0.3 : 0);
      if (b.hunger >= 1) {
        if (sim.year - b.fed > 70 && rng.chance(0.08) && apex.startRampage(sim, b, { kind: 'hunger' })) { /* starving: nobody is blamed */ }
        else if (def.bewitches) { b.hunger = apex.bewitch(sim, b) ? 0 : 0.4; if (rng.chance(0.3)) b.sleepUntil = sim.year + rng.int(8, 30); }
        else {
          const targets = sim.settlementsNear(b.x, b.y, b.radius * CELL * 1.35, (s) => (b.sea ? s.port || s.race === 'merfolk' : s.race !== 'merfolk') && s.race !== 'undead');
          if (!targets.length) b.hunger = 0.4;
          else {
            const rich = b.nature === 'hoarder';
            const t = rng.weighted(targets, (s) => Math.sqrt(s.pop) / (1 + Math.hypot(s.x - b.x, s.y - b.y) / 100) * (rich ? 1 + Math.max(0, sim.realms[s.realm].treasury) / 300 : 1) * (def.steals && sim.artifacts.some((a) => a.realm === s.realm && !a.lost) ? 3 : 1));
            raidBeast(sim, b, t);
            b.hunger = 0;
            if (rng.chance(0.35)) b.sleepUntil = sim.year + rng.int(10, 55);
          }
        }
      }
    }
    if (b.alive) apex.hunters(sim, b);
  }
  breeding(sim);
}

const VERBS = { dragon: 'descended in flame upon', frostwyrm: 'breathed killing cold across', kraken: 'rose from the deep and tore at', behemoth: 'trampled through', tyrant: 'burst from the sands beneath', hydra: 'crawled out of the mire into',
  wolf: 'ran down the herds and folk of', lion: 'padded unhurt through the spears into', phoenix: 'fell in a blaze of wings upon', roc: 'stooped out of the clouds on', sphinx: 'came to the gates of', fox: 'slipped into', warden: 'rose out of the roots to drive out', stormbird: 'broke in thunder over', nian: 'came for the feast in', horror: 'rose from the strait and seized the ships of' };

export function raidBeast(sim, b, t, opts = {}) {
  const { rng, world } = sim;
  const realm = sim.realms[t.realm];
  let strength = (b.power * rng.range(0.5, 1.2)) / (defence(sim, t) * 1.5 + b.power * 0.25);
  if (b.kind === 'nian' && realm.nianLore?.[b.id]) strength *= 0.3; // fire, noise and red cloth
  if (b.kind === 'lion') strength *= 1.4; // ordinary soldiers barely hurt it
  let frac = clamp(strength * 0.3, 0.04, 0.85);
  frac *= (opts.rampage ? 1.35 : 1) * (b.nature === 'devourer' ? 1.2 : 1) * (b.kind === 'roc' || b.kind === 'stormbird' ? 0.6 : 1);
  frac = clamp(frac, 0.03, 0.9);
  const dead = Math.round(t.pop * frac);
  t.pop -= dead; t.damage = 0.4; t.unrest += 14;
  const want = rng.int(20, 90) * (b.nature === 'hoarder' ? 3.2 : b.nature === 'devourer' ? 0.4 : 1);
  const loot = Math.round(spend(sim, realm, 'plundered', Math.min(Math.max(0, realm.treasury), want), { borrow: false }));
  b.hoard += loot; b.raids++;
  const gone = (frac > 0.6 && b.kind !== 'roc') || t.pop < 150;
  const verb = VERBS[b.kind];
  const id = sim.log({
    cat: 'monster', sub: 'beast-raid', title: `${b.name} ravages ${t.name}`,
    text: `The ${b.label.toLowerCase()} ${b.name} ${verb} ${t.name}. ${fmt(dead)} ${b.kind === 'roc' ? 'were carried off or killed' : 'died'}${gone ? ' and nothing of the place was left standing' : ''}.`,
    settlements: [t.id], realms: [realm.id], importance: gone ? 4 : 3, causes: [b.rampage?.start_event ?? apex.freshDeed(sim, b, 10)],
    fields: [['Beast', b.name], ['Kind', b.label], ['Nature', NATURES[b.nature].label], ['Victims', fmt(dead)], ['Gold carried off', `${loot} crowns`], ['Outcome', gone ? `${t.name} destroyed` : 'Settlement damaged']],
  });
  b.lastEvent = id; b.history.push(id);
  t.lastHarm = { event: id, year: sim.year };
  sim.remember(realm, 'beast', id, { beast: b.id });
  sim.remember(realm, 'disaster', id);
  apex.answered(sim, b, t);
  apex.afterRaid(sim, b, t, { dead, gone, loot, id, rampage: !!opts.rampage });
  if (gone) destroy(sim, t, { cause: `the wrath of ${b.name}`, event: id, obliterate: t.tier <= 1 });
  if (['dragon', 'behemoth', 'phoenix'].includes(b.kind) && t.forest?.length && rng.chance(0.5)) {
    const c = rng.pick(t.forest);
    ignite(sim, c, { size: rng.int(8, 40), cause: `${b.name}`, causes: [id] });
  }
}

// the chance a hunting party of this effective strength slays a beast of this might
export const huntOdds = (force, might, edge = 0) => clamp(force / (might * 3.1) + edge, 0.04, 0.85);

// A realm goes after a beast it has heard of. Returns 'won', 'lost' or null (it could not set out).
export function huntBy(sim, b, realm, opts = {}) {
  const { rng } = sim;
  if (!b.alive) return null;
  const def = APEX[b.kind];
  const army = soldiersOf(sim, realm);
  if (army < b.power * 0.22) return null;
  const artifact = sim.artifacts.find((a) => !a.lost && a.realm === realm.id);
  // the hunters must be able to reach the lair, and not all of them will
  const lair = { cell: b.cell, x: b.x, y: b.y };
  const start = sim.placesOf(realm).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
  if (!start) return null;
  const road = campaign(sim, realm, start, lair, Math.round(Math.min(army * 0.22, b.power * 1.6)));
  if (!road.ok) return null;
  const champ = opts.champ || heroFor(sim, realm);
  const party = road.arrive;
  const ruler = sim.ruler(realm);
  const base = sim.capital(realm);
  const asked = opts.requester ? ` at the request of ${opts.requester.name}, which paid for it` : opts.answer ? ' as protector of a threatened realm' : opts.rescue ? ` to bring home ${fullName(opts.rescue)}` : '';
  apex.tally(sim, 'hunts'); if (opts.unprovoked) apex.tally(sim, 'unraided');
  // a sphinx is beaten by wits, not spears
  let riddle = null;
  if (def.riddle && (champ.wisdom > 0.62 || (ruler?.traits && ruler.traits.some((k) => k === 'wise' || k === 'shrewd')))) riddle = rng.chance(clamp(0.2 + champ.wisdom * 0.7 + (ruler?.traits?.includes('wise') ? 0.12 : 0), 0.1, 0.9));
  const way = riddle == null ? slayingWay(sim, realm, lair) : null;
  const armor = b.kind === 'lion' && !way && !artifact ? 0.3 : 1;
  const p = huntOdds(party * RACES[realm.race].q * (1 + champ.martial * 0.8) * armor + (artifact ? artifact.power * 9 : 0), b.power, (way?.edge || 0) + (opts.rescue ? 0.08 : 0) + (opts.edge || 0));
  if (way?.mage) way.mage.mage.fought = sim.year;
  const known = !!apex.knowsOf(sim, realm, b);
  if (!known) apex.tally(sim, 'blind');
  apex.learn(sim, realm, b, 'hunt', { quiet: true });
  const logRow = { year: sim.year, beast: b.id, kind: b.kind, realm: realm.id, power: Math.round(b.power), maxPower: b.maxPower, legendary: apex.legendary(b), strength: Math.round(realm.apexStrength ?? 0), known, unprovoked: !!opts.unprovoked, way: way?.name || (riddle != null ? 'riddle' : null), won: false };
  sim.apexLog.hunts.push(logRow);
  if (riddle === true || (riddle == null && rng.chance(p))) {
    b.alive = false; b.slain = sim.year; apex.tally(sim, 'hunted'); logRow.won = true;
    const dead = riddle ? 0 : Math.round(party * rng.range(0.2, 0.55));
    realm.losses = Math.min(0.8, realm.losses + dead / (army + 100) * 0.6);
    champ.deeds.push(`${riddle ? 'Answered the riddle of' : 'Slew'} ${b.name} in year ${sim.year}`);
    earn(sim, realm, 'plunder', b.hoard);
    realm.stability = Math.min(100, realm.stability + 16); realm.legitimacy = Math.min(100, realm.legitimacy + 14); realm.prestige += 28;
    const after = apex.afterSlaying(sim, b, realm, champ, way, null);
    const id = sim.log({
      cat: 'legend', sub: 'slain', title: `${champ.name} ${riddle ? 'answers' : 'slays'} ${b.name}${way ? way.title : ''}`,
      text: `${fullName(champ)} of ${realm.name} ${riddle ? `came before ${b.name} with the answer none had given. The ${b.label.toLowerCase()} could not bear it and fell. ` : `led ${fmt(party)} warriors into the lair of ${b.name}${artifact ? `, bearing ${artifact.name}` : ''}${asked}.${way ? ` ${way.tale(b)}` : ''} ${fmt(dead)} did not return, but the ${b.label.toLowerCase()} is dead and `}${riddle ? 'Its' : 'its'} hoard of ${fmt(b.hoard)} crowns is won.${after.text}`,
      x: b.x, y: b.y, realms: [realm.id], settlements: base ? [base.id] : [], causes: [apex.freshDeed(sim, b, 30)], importance: 5,
      fields: [['Legend', riddle ? `The riddle of ${b.name}` : `The slaying of ${b.name}`], ['Hero', fullName(champ)], ['Realm', realm.name], ...(opts.requester ? [['Paid by', opts.requester.name]] : []), ...(way ? [['Means', way.name]] : riddle ? [['Means', 'A riddle answered']] : []), ['Warriors lost', fmt(dead)], ['Hoard', `${fmt(b.hoard)} crowns`], ...after.fields, ['Effect', 'Great prestige, stability and legitimacy'], ['Journey', road.text]], route: road.travel.path,
    });
    b.slainEvent = id; b.slainBy = fullName(champ); b.history.push(id);
    forgeArtifact(sim, { realm, holder: champ, creator: champ, origin: `the remains of ${b.name}`, cause: id, x: b.x, y: b.y, power: 60 + Math.round(b.power / 60) });
    sim.remember(realm, 'victory', id);
    if (way?.mage) noted(way.mage, id);
    if (way?.mage) battleRisk(sim, way.mage, false, id);
    sim.remember(realm, 'hunt', id);
    return 'won';
  }
  const dead = riddle === false ? party : Math.round(party * rng.range(0.35, 0.8));
  realm.losses = Math.min(0.8, realm.losses + dead / (army + 100) * 0.7);
  kill(sim, champ, riddle === false ? `the riddle of ${b.name}` : `the jaws of ${b.name}`);
  realm.stability -= 4;
  if (riddle === false) apex.fulfil(sim, b, 'lore', 1.5);
  else apex.fulfil(sim, b, 'repel', 1.2);
  const id = sim.log({ cat: 'monster', sub: 'failed-hunt', title: riddle === false ? `${champ.name} cannot answer ${b.name}` : `The hunt for ${b.name} ends in ruin`, text: riddle === false ? `${fullName(champ)} of ${realm.name} went to ${b.name} with ${fmt(party)} companions and could not answer. None came back.` : `${fullName(champ)} marched against ${b.name} with ${fmt(party)} warriors${asked}. ${fmt(dead)} perished, the champion among them.`, x: b.x, y: b.y, realms: [realm.id], causes: [apex.freshDeed(sim, b, 30)], importance: 3, fields: [['Champion', `${fullName(champ)} (slain)`], ...(way ? [['Means tried', way.name]] : []), ...(opts.requester ? [['Paid by', opts.requester.name]] : []), ['Warriors lost', fmt(dead)], ['Beast', b.name], ['Journey', road.text]], route: road.travel.path });
  b.history.push(id); b.hunger = Math.min(1, b.hunger + 0.3);
  if (way?.mage) { noted(way.mage, id); battleRisk(sim, way.mage, true, id); }
  sim.remember(realm, 'hunt', id);
  // a failed hunt may rouse the beast against every place around its lair
  if (riddle == null && rng.chance(clamp(0.1 + b.power / 12000, 0.1, 0.45))) apex.startRampage(sim, b, { kind: 'hunt', by: realm.id, requester: opts.requester?.id ?? null });
  return 'lost';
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
    d.maxPower = d.basePower = rng.int(APEX.dragon.power[0], APEX.dragon.power[1]);
    const id = sim.log({ cat: 'monster', sub: 'hatch', title: `A young dragon takes wing: ${d.name}`, text, x: d.x, y: d.y, importance: 3, causes, fields: [['Beast', d.name], ['Lair', sim.placeName(cell)]] });
    d.history.push(id);
  };
  if (dragons.length >= 2 && dragons.length < 5 && sim.beasts.filter((q) => q.alive).length < apex.MAX_BEASTS && rng.chance(0.006)) {
    const parent = rng.pick(dragons.filter((d) => sim.year - d.born > 100).length ? dragons.filter((d) => sim.year - d.born > 100) : dragons);
    const cells = habitatCells(sim, APEX.dragon.hab);
    for (let t = 0; t < 60 && cells.length; t++) {
      const c = rng.pick(cells);
      const [x, y] = cellCenterKm(c);
      if (sim.beasts.some((b) => b.alive && Math.hypot(b.x - x, b.y - y) < 160)) continue;
      hatch(c, 500, `The brood of ${parent.name} has grown. A young dragon has claimed a lair in ${sim.placeName(c)}.`, [], x, y);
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
