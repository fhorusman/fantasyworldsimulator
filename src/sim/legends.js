// Wonders, legendary arms, inventions and the heroes people sing about.
import { temperOf } from './rulers.js';
import { clamp } from '../core/rng.js';
import { WONDERS, RACES } from './defs.js';
import { grace, level, TECH } from './crafts.js';
import { newCharacter, fullName } from './realms.js';
import { activeWarsOf } from './war.js';

export function forgeArtifact(sim, { realm, holder, creator, origin, cause = null, x, y, power }) {
  const { rng } = sim;
  let name;
  do name = rng.pick(['Dawn', 'Storm', 'Wyrm', 'Oath', 'Grave', 'Star', 'Frost', 'Ember', 'Night', 'Sun', 'Moon', 'Thorn', 'Tide', 'Iron', 'Sorrow', 'Blood', 'Gloom', 'Hearth', 'King', 'Raven', 'Winter', 'Oak', 'Ash', 'Silver', 'Doom', 'Hope', 'Serpent']) + rng.pick(['breaker', 'fang', 'song', 'cleaver', 'bane', 'light', 'edge', 'warden', 'reaver', 'heart', 'call', 'rend', 'ward', 'spark', 'thorn', 'keeper', 'howl', 'shard', 'vow', 'biter']);
  while (sim.artifacts.some((a) => a.name === name) && sim.artifacts.length < 120);
  const kind = rng.pick({ dwarf: ['Warhammer', 'Great Axe', 'Shield'], elf: ['Longbow', 'Blade', 'Spear'], merfolk: ['Trident', 'Spear'], gnome: ['Lantern', 'Gauntlet'], fae: ['Needle-Blade', 'Crown'] }[creator.race] || ['Sword', 'Spear', 'Axe', 'Blade', 'Bow']);
  const a = { id: sim.artifacts.length, name, kind, power: power ?? rng.int(35, 70), creator: fullName(creator), maker: creator.id, year: sim.year, holder: holder.id, realm: realm.id, lost: false, origin, event: null };
  sim.artifacts.push(a);
  const cap = sim.capital(realm);
  a.event = sim.log({
    cat: 'legend', sub: 'weapon', title: `${name} is forged`,
    text: `From ${origin}, the legendary ${kind.toLowerCase()} ${name} was made. ${fullName(holder)} of ${realm.name} bears it.`,
    x: x ?? cap?.x, y: y ?? cap?.y, settlements: cap ? [cap.id] : [], realms: [realm.id], causes: [cause], importance: 3,
    fields: [['Legend', `${name}, a ${kind.toLowerCase()}`], ['Creator', fullName(creator)], ['Bearer', fullName(holder)], ['Power', `Might ${a.power}: strengthens the armies of its realm and aids those who hunt great beasts`]],
  });
  return a;
}

export function legends(sim) {
  const { rng } = sim;
  wonders(sim);
  artifacts(sim);
  for (const realm of sim.aliveRealms()) {
    if (realm.race === 'undead') continue;
    const cap = sim.capital(realm);
    if (!cap) continue;
    if ((realm.race === 'dwarf' || realm.race === 'gnome' || realm.race === 'elf') && realm.treasury > 280 && realm.stability > 55 && !sim.recall(realm, 'forge', 70) && rng.chance(0.007 * (1 + grace(sim, realm, 'forge')) * (0.5 + level(realm, TECH)))) {
      const smith = newCharacter(sim, realm.race, { realm: realm.id, role: 'smith' });
      realm.treasury -= 150;
      const a = forgeArtifact(sim, { realm, holder: sim.ruler(realm) || smith, creator: smith, origin: realm.race === 'dwarf' ? 'seven years at the anvil' : realm.race === 'elf' ? 'a branch of living silverwood' : 'a thousand tiny moving parts' });
      sim.remember(realm, 'forge', a.event);
    }
    if (realm.race === 'gnome' && realm.stability > 50 && !sim.recall(realm, 'invention', 25) && rng.chance(0.03 * (1 + 0.8 * grace(sim, realm, 'knowledge')) * (0.45 + level(realm, TECH)))) {
      const who = newCharacter(sim, 'gnome', { realm: realm.id, role: 'inventor' });
      const [thing, effect] = rng.pick([['the self-turning seed drill', 'larger harvests'], ['the weather-glass', 'fewer losses to storms'], ['the lamp that burns without oil', 'safer mines'], ['the clockwork loom', 'rich trade'], ['the printing wheel', 'calmer, better-informed towns']]);
      const share = [realm.id, ...[...realm.trade].sort((a, b) => a - b).slice(0, 4)];
      for (const id of share) { const r = sim.realms[id]; r.treasury = Math.min(4000, r.treasury + 90); r.stability = Math.min(100, r.stability + 5); for (const s of sim.placesOf(r)) { s.stores = Math.min(1, s.stores + 0.4); s.unrest *= 0.8; } }
      const id = sim.log({ cat: 'legend', sub: 'invention', title: `${who.name} invents ${thing}`, text: `In ${cap.name}, ${fullName(who)} unveiled ${thing}. Traders are already carrying copies abroad, bringing ${effect}.`, settlements: [cap.id], realms: share, importance: 3, fields: [['Legend', thing], ['Creator', fullName(who)], ['Effect', `Brings ${effect} to the realm and its trading partners`]] });
      sim.remember(realm, 'invention', id);
    }
  }
  if (rng.chance(0.035)) {
    const realm = rng.pick(sim.aliveRealms().filter((r) => r.race !== 'undead'));
    if (!realm) return;
    const places = sim.placesOf(realm);
    if (!places.length) return;
    const at = rng.pick(places);
    const hero = newCharacter(sim, realm.race, { age: rng.int(RACES[realm.race].adult, RACES[realm.race].adult + 12), realm: realm.id, role: 'general' });
    hero.martial = clamp(0.82 + rng.range(0, 0.18), 0, 1);
    hero.ambition = clamp(hero.ambition + 0.1, 0, 1);
    realm.generals.push(hero.id);
    const deed = rng.pick(['drove a river pirate fleet onto the rocks single-handed', 'held a mountain pass alone for a night', 'brought a lost caravan out of the wilds', 'bested every champion at the midsummer games', 'tamed a beast no one could approach']);
    hero.deeds.push(`${deed[0].toUpperCase()}${deed.slice(1)} (year ${sim.year})`);
    sim.log({ cat: 'legend', sub: 'hero', title: `The legend of ${fullName(hero)} begins`, text: `At ${at.name}, a young warrior named ${fullName(hero)} ${deed}. ${realm.name} has taken the newcomer into its service as a general.`, settlements: [at.id], realms: [realm.id], importance: 2, fields: [['Legend', fullName(hero)], ['From', at.name], ['Gift', 'A commander of rare skill'], ['Ambition', hero.ambition > 0.65 ? 'Burning' : 'Modest']] });
  }
}

function wonders(sim) {
  const { rng } = sim;
  for (const w of sim.wonders) {
    if (!w.building) continue;
    const s = sim.settlements[w.settlement];
    if (s.state !== 'alive') { w.building = false; w.abandoned = true; continue; }
    if (sim.year < w.finish) continue;
    const realm = sim.realms[s.realm];
    w.building = false; w.alive = true; w.year = sim.year; w.realm = realm.id;
    if (w.key === 'cathedral' || w.key === 'golem') s.walls = 3;
    s.wonders.push(w.id); s.walls = Math.max(s.walls, /Gate|Wall/.test(w.name) ? 3 : s.walls);
    realm.stability = Math.min(100, realm.stability + 14); realm.legitimacy = Math.min(100, realm.legitimacy + 12); realm.prestige += 25;
    for (const p of sim.placesOf(realm)) p.unrest *= 0.6;
    for (const o of sim.aliveRealms()) if (o !== realm) sim.addOpinion(o, realm, 2);
    w.event = sim.log({ cat: 'legend', sub: 'wonder', title: `The ${w.name} is completed`, text: `After ${w.finish - w.started} years of labour, ${w.builderName} finished the ${w.name}. It is said ${w.effect}.`, settlements: [s.id], realms: [realm.id], causes: [w.startEvent], importance: 5, fields: [['Legend', w.name], ['Creator', w.builderName], ['Commissioned by', w.patron], ['Years to build', String(w.finish - w.started)], ['Power', `It is said ${w.effect}. Raises stability, prosperity and cultural influence.`]] });
    sim.remember(realm, 'wonder', w.event);
    sim.version.places++;
  }
  const standing = sim.wonders.filter((w) => !w.key && (w.alive || w.building)).length;
  if (standing >= 45) return;
  for (const realm of sim.aliveRealms()) {
    if (realm.treasury < 380 || realm.stability < 56 || activeWarsOf(sim, realm).length) continue;
    const cap = sim.capital(realm);
    if (!cap || cap.pop < 3000 || cap.wonders.some((i) => sim.wonders[i].alive) || sim.wonders.some((w) => w.building && sim.settlements[w.settlement].realm === realm.id)) continue;
    const chance = { dwarf: 0.04, human: 0.014, elf: 0.012, gnome: 0.018, merfolk: 0.016 }[realm.race] ?? 0.009;
    if (!rng.chance(chance * temperOf(sim, realm).build)) continue;
    const taken = new Set(sim.wonders.filter((w) => w.settlement === cap.id).map((w) => w.type));
    const options = (WONDERS[realm.race] || WONDERS.human).filter(([t]) => !taken.has(t));
    if (!options.length) continue;
    const [type, effect] = rng.pick(options);
    const builder = newCharacter(sim, realm.race, { realm: realm.id, role: 'architect' });
    const years = Math.max(3, Math.round(rng.int(5, 18) * (1 - 0.35 * Math.min(1, grace(sim, realm, 'forge'))) * (1.18 - 0.35 * level(realm, TECH)) * (realm.race === 'dwarf' ? 0.8 : 1)));
    realm.treasury -= 300;
    const w = { id: sim.wonders.length, builder: builder.id, type, name: `${type} of ${cap.name}`, effect, settlement: cap.id, realm: realm.id, builderName: fullName(builder), patron: sim.rulerTitle(realm), started: sim.year, finish: sim.year + years, building: true, alive: false, year: null };
    sim.wonders.push(w);
    w.startEvent = sim.log({ cat: 'legend', sub: 'construction', title: `Work begins on the ${w.name}`, text: `${w.patron} has ordered ${w.builderName} to raise ${/^[aeiou]/i.test(type) ? 'an' : 'a'} ${type.toLowerCase()} at ${cap.name}. It will take years.`, settlements: [cap.id], realms: [realm.id], importance: 2, fields: [['Legend', w.name], ['Creator', w.builderName], ['Expected completion', `Year ${w.finish}`]] });
  }
}

function artifacts(sim) {
  const { rng } = sim;
  for (const a of sim.artifacts) {
    if (a.destroyed) continue;
    if (a.lost) {
      if (sim.events[a.lostEvent] && sim.year - sim.events[a.lostEvent].year > 150 && sim.wrng.chance(0.004)) {
        a.destroyed = true;
        a.endEvent = sim.log({ cat: 'legend', sub: 'destroyed', title: `${a.name} is gone for ever`, text: `Rust, flood or fire has finished the lost ${a.kind.toLowerCase()} ${a.name}. No one will find it now.`, causes: [a.lostEvent], importance: 2, fields: [['Legend', a.name]] });
        continue;
      }
      if (rng.chance(0.004)) {
        const realms = sim.aliveRealms().filter((r) => r.race !== 'undead');
        if (!realms.length) continue;
        const realm = rng.pick(realms);
        const finder = newCharacter(sim, realm.race, { realm: realm.id, role: 'hero' });
        a.lost = false; a.realm = realm.id; a.holder = finder.id;
        sim.log({ cat: 'legend', sub: 'found', title: `${a.name} is found again`, text: `${fullName(finder)} of ${realm.name} recovered the lost ${a.kind.toLowerCase()} ${a.name} from an old ruin.`, realms: [realm.id], causes: [a.lostEvent], importance: 3, fields: [['Legend', a.name], ['Found by', fullName(finder)]] });
      }
      continue;
    }
    const realm = sim.realms[a.realm];
    const holder = sim.chars[a.holder];
    if (!realm.alive) {
      a.lost = true;
      a.lostEvent = sim.log({ cat: 'legend', sub: 'lost', title: `${a.name} passes out of knowledge`, text: `In the ruin of ${realm.name}, the ${a.kind.toLowerCase()} ${a.name} disappeared.`, realms: [realm.id], causes: [realm.fallEvent], importance: 2, fields: [['Legend', a.name]] });
    } else if (!holder.alive) {
      const next = sim.ruler(realm);
      if (next) a.holder = next.id;
    }
  }
}
