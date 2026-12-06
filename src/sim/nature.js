// Weather, disasters, plague and the slow healing of the land.
import { clamp } from '../core/rng.js';
import { ADJ } from '../core/names.js';
import { GW, GH, N, CELL, B, N8, isForestBiome, isWaterBiome, kmToCell, cellCenterKm } from '../gen/constants.js';
import { RACES, hardiness } from './defs.js';
import { grace, level, FAITH } from './crafts.js';
import { destroy, aroundCell, refreshLand } from './settlements.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const scaleName = (n) => (n > 6000 ? 'Catastrophic' : n > 2000 ? 'Severe' : n > 400 ? 'Serious' : 'Minor');

export function climateAt(sim, x, y) {
  let harvest = 0, event = null, worst = 0;
  for (const w of sim.weather) {
    const d = Math.hypot(w.x - x, w.y - y) / w.r;
    if (d >= 1) continue;
    const v = w.harvest * (1 - d * d);
    harvest += v;
    if (v < worst) { worst = v; event = w.event; }
  }
  return { harvest: clamp(harvest, -0.55, 0.1), event };
}

export function randomLand(sim, test = () => true) {
  for (let t = 0; t < 300; t++) {
    const i = sim.rng.int(0, N - 1);
    if (!isWaterBiome(sim.world.biome[i]) && test(i)) return i;
  }
  return null;
}

export function realmsOf(list) { return [...new Set(list.map((s) => s.realm))]; }

// apply losses to a list of {s, frac}; returns tallies
export function strike(sim, hits, cause, { obliterate = false } = {}) {
  let victims = 0;
  const ruined = [];
  for (const h of hits) {
    const heals = 1 - (cause === 'plague' ? 0.4 : 0.15) * level(sim.realms[h.s.realm], FAITH); // temple healers
    const dead = Math.round(h.s.pop * clamp(h.frac * heals * (cause === 'plague' ? hardiness(h.s.race) : 1), 0, 0.97)); // tough peoples shrug off sickness better
    if (dead <= 0) continue;
    h.s.pop -= dead; victims += dead;
    h.s.damage = Math.min(0.45, h.s.damage + h.frac);
    h.s.unrest = Math.min(100, h.s.unrest + h.frac * 60);
    if (h.s.pop < 120 || h.frac > 0.62) ruined.push(h);
  }
  return {
    victims,
    ruined,
    finish(eventId) {
      for (const h of hits) h.s.lastHarm = { event: eventId, year: sim.year };
      for (const id of realmsOf(hits.map((h) => h.s))) { sim.remember(sim.realms[id], 'disaster', eventId); sim.realms[id].stability -= 3; }
      for (const h of ruined) {
        h.s.pop += 0;
        destroy(sim, h.s, { cause, event: eventId, obliterate: obliterate && h.s.tier === 0 });
      }
    },
  };
}

export function disasterEvent(sim, { sub, title, text, x, y, hits, tally, scale, causes = [], importance, extra = [] }) {
  const lost = tally.ruined.map((h) => h.s.name);
  const id = sim.log({
    cat: 'disaster', sub, title,
    text: `${text}${tally.victims ? ` ${fmt(tally.victims)} people died.` : ' No lives are recorded lost.'}${lost.length ? ` ${lost.join(', ')} ${lost.length > 1 ? 'were' : 'was'} destroyed.` : ''}`,
    x, y, settlements: hits.slice().sort((a, b) => b.frac - a.frac).slice(0, 6).map((h) => h.s.id), realms: realmsOf(hits.map((h) => h.s)).slice(0, 6), causes,
    importance: importance ?? (tally.victims > 4000 ? 5 : tally.victims > 1200 ? 4 : tally.victims > 200 ? 3 : 2),
    fields: [['Disaster', sub[0].toUpperCase() + sub.slice(1)], ['Scale', scale || scaleName(tally.victims)], ['Victims', fmt(tally.victims)], ['Settlements struck', String(hits.length)], ...(lost.length ? [['Destroyed', lost.join(', ')]] : []), ...extra],
  });
  tally.finish(id);
  return id;
}

export function climate(sim) {
  const { rng, world } = sim;
  if (!sim.weather) sim.weather = [];
  sim.weather = sim.weather.filter((w) => w.until >= sim.year);
  const spawn = (type, test, rr, h, dur) => {
    const c = randomLand(sim, test);
    if (c == null) return;
    const [x, y] = cellCenterKm(c);
    const w = { type, x, y, r: rng.range(...rr), harvest: h, until: sim.year + rng.int(...dur) - 1, event: null, cell: c };
    sim.weather.push(w);
    return w;
  };
  if (rng.chance(0.24)) {
    const sev = rng.range(0.2, 0.46);
    const w = spawn('drought', (i) => world.temp[i] > 0.42 && sim.owner[i] >= 0, [220, 520], -sev, [1, 3]);
    if (w) {
      const hit = sim.settlementsNear(w.x, w.y, w.r * 0.75, (s) => s.race !== 'merfolk' && s.race !== 'undead');
      if (sev > 0.28 && hit.length >= 3) {
        const where = sim.placeName(w.cell);
        w.event = sim.log({ cat: 'disaster', sub: 'drought', title: `Drought grips ${where}`, text: `The rains failed over ${where}. Wells sank and fields cracked across ${hit.length} settlements.`, x: w.x, y: w.y, settlements: hit.slice(0, 6).map((s) => s.id), realms: realmsOf(hit).slice(0, 6), importance: sev > 0.38 ? 3 : 2, fields: [['Disaster', 'Drought'], ['Scale', sev > 0.38 ? 'Severe' : 'Serious'], ['Radius', `${Math.round(w.r)} km`], ['Expected length', `${w.until - sim.year + 1} year(s)`], ['Victims', 'Counted in any famine that follows']] });
      }
    }
  }
  if (rng.chance(0.22)) spawn('wet', (i) => world.dRiver[i] < 3 && world.temp[i] > 0.35, [180, 420], 0.05, [1, 2]);
  if (rng.chance(0.13)) spawn('cold', (i) => world.temp[i] < 0.45 && sim.owner[i] >= 0, [250, 600], -rng.range(0.14, 0.34), [1, 2]);
}

export function ignite(sim, cell, { size = 30, cause = 'lightning', causes = [], culprit = null } = {}) {
  const { rng, world } = sim;
  if (!isForestBiome(world.biome[cell]) || sim.scorch[cell] > 0.4) return null;
  const burned = [];
  const queue = [cell];
  const seen = new Set(queue);
  while (queue.length && burned.length < size) {
    const k = rng.int(0, queue.length - 1);
    const c = queue[k]; queue[k] = queue[queue.length - 1]; queue.pop();
    burned.push(c);
    const x = c % GW, y = (c / GW) | 0;
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (seen.has(j) || !isForestBiome(world.biome[j]) || sim.scorch[j] > 0.4) continue;
      seen.add(j);
      if (rng.chance(world.biome[j] === B.ENCHANTED || world.biome[j] === B.ANCIENT ? 0.6 : 0.82)) queue.push(j);
    }
  }
  if (burned.length < 4) return null;
  for (const c of burned) sim.burn(c, 1);
  const mid = burned[0];
  const [x, y] = cellCenterKm(mid);
  const box = new Set(burned);
  const hits = [];
  for (const s of sim.settlements) {
    if (s.state !== 'alive' || s.race === 'merfolk') continue;
    let touch = 0;
    aroundCell(s.cell, 2, (i) => { if (box.has(i)) touch++; });
    if (touch) hits.push({ s, frac: clamp(touch * 0.012 * rng.range(0.5, 1.5), 0.005, 0.3) });
  }
  // beasts that lose their homes go looking for new ones
  const tally = strike(sim, hits, 'wildfire');
  const where = sim.placeName(mid);
  const area = burned.length * CELL * CELL;
  const id = disasterEvent(sim, {
    sub: 'wildfire', title: `Wildfire in ${where}`,
    text: `Fire raced through ${where}, started by ${cause}. Some ${fmt(area)} square kilometres of forest are now ash.`,
    x, y, hits, tally, causes, scale: burned.length > 60 ? 'Catastrophic' : burned.length > 28 ? 'Severe' : 'Serious',
    importance: burned.length > 45 ? 4 : 2,
    extra: [['Forest burned', `${fmt(area)} km²`], ['Cause', cause]],
  });
  for (const d of sim.dens) if (d.alive && box.has(d.cell)) d.displaced = id;
  const elves = sim.settlementsNear(x, y, 130, (s) => s.race === 'elf' || s.race === 'fae');
  for (const e of elves) {
    const r = sim.realms[e.realm];
    sim.remember(r, 'disaster', id);
    if (culprit && culprit.alive && culprit.id !== r.id) { const g = sim.grievance(r, culprit, 14, 'forest'); g.event = id; }
  }
  for (const h of hits) refreshLand(sim, h.s);
  return id;
}

function earthquake(sim) {
  const { rng, world } = sim;
  if (!sim.faults) {
    sim.faults = world.ridges.map((pts) => ({ pts, stress: rng.range(0, 0.8), rate: rng.range(0.006, 0.022) }));
    for (let k = 0; k < 7; k++) {
      for (let t = 0; t < 200; t++) {
        const x = rng.int(20, GW - 21), y = rng.int(20, GH - 21);
        if (world.ocean[y * GW + x] && world.dOcean && world.h[y * GW + x] < 0) { sim.faults.push({ pts: [[x, y], [x + rng.range(-12, 12), y + rng.range(-12, 12)]], stress: rng.range(0, 0.8), rate: rng.range(0.006, 0.018), sea: true }); break; }
      }
    }
  }
  for (const f of sim.faults) {
    f.stress += f.rate * rng.range(0.4, 1.6);
    if (f.stress < 1) continue;
    const [px, py] = rng.pick(f.pts);
    const cx = clamp(Math.round(px), 1, GW - 2), cy = clamp(Math.round(py), 1, GH - 2);
    const cell = cy * GW + cx;
    const mag = Math.round((5.6 + f.rate * 60 + rng.range(0, 1.4)) * 10) / 10;
    f.stress = rng.range(0, 0.2);
    const [x, y] = cellCenterKm(cell);
    const radius = (mag - 5) * 75;
    const hits = sim.settlementsNear(x, y, radius, (s) => s.race !== 'merfolk' || f.sea).map((s) => {
      const d = Math.hypot(s.x - x, s.y - y) / radius;
      return { s, frac: ((mag - 5.4) ** 2) * 0.034 * (1 - d) * (s.race === 'dwarf' ? 0.55 : 1) };
    }).filter((h) => h.frac > 0.004);
    let quake = null;
    const where = sim.placeName(cell);
    if (hits.length) {
      for (const h of hits) if (mag > 7 && h.s.walls > 0 && rng.chance(0.5)) h.s.walls--;
      const tally = strike(sim, hits, 'an earthquake');
      quake = disasterEvent(sim, { sub: 'earthquake', title: `Earthquake ${f.sea ? 'beneath' : 'in'} ${where}`, text: `The ground ${f.sea ? 'under the sea' : ''} heaved with great violence ${f.sea ? 'near' : 'in'} ${where}.`.replace('  ', ' '), x, y, hits, tally, scale: `Magnitude ${mag}`, extra: [['Magnitude', String(mag)]] });
      if (mag >= 7.5) for (const h of hits) for (const w of h.s.wonders) {
        const wonder = sim.wonders[w];
        if (wonder.alive && rng.chance(0.2)) { wonder.alive = false; wonder.lostYear = sim.year; sim.log({ cat: 'legend', sub: 'wonder-lost', title: `The ${wonder.name} collapses`, text: `The earthquake brought down the ${wonder.name}, raised by ${wonder.builderName} in year ${wonder.year}.`, settlements: [h.s.id], realms: [h.s.realm], causes: [quake], importance: 4, fields: [['Wonder', wonder.name], ['Fate', 'Earthquake']] }); }
      }
    }
    // a great shock can split the land open
    if (!f.sea && mag >= 7.7 && world.h[cell] > 0 && rng.chance(0.55)) {
      let ax = cx, ay = cy; const ang = rng.range(0, 6.28); let cut = 0;
      for (let k = 0; k < 9; k++) {
        const i = clamp(Math.round(ay), 1, GH - 2) * GW + clamp(Math.round(ax), 1, GW - 2);
        if (!isWaterBiome(world.biome[i]) && world.biome[i] !== B.CALDERA && !sim.settlements.some((s) => s.state === 'alive' && s.cell === i)) { world.biome[i] = B.CANYON; cut++; }
        ax += Math.cos(ang) + rng.range(-0.4, 0.4); ay += Math.sin(ang) + rng.range(-0.4, 0.4);
      }
      if (cut > 3) { sim.version.terrain++; sim.log({ cat: 'disaster', sub: 'rift', title: `A chasm opens in ${where}`, text: `The earth split for ${cut * CELL} kilometres, leaving a raw new canyon.`, x, y, causes: [quake], importance: 3, fields: [['Disaster', 'Rift'], ['Length', `${cut * CELL} km`], ['Victims', '0']] }); }
    }
    // shocks at sea or on the shore raise the sea
    if (mag >= 6.9 && (f.sea || world.dOcean[cell] < 5)) {
      const reach = (mag - 5.5) * 230;
      const coast = sim.settlementsNear(x, y, reach, (s) => s.port).map((s) => ({ s, frac: clamp((mag - 6.5) * 0.28 * (1 - Math.hypot(s.x - x, s.y - y) / reach) * (1 - 0.3 * grace(sim, sim.realms[s.realm], 'sea')), 0, 0.85) })).filter((h) => h.frac > 0.02);
      if (coast.length) {
        const tally = strike(sim, coast, 'a tsunami', { obliterate: true });
        disasterEvent(sim, { sub: 'tsunami', title: `Tsunami strikes the coasts of ${sim.placeName(coast[0].s.cell)}`, text: 'A wall of water followed the shaking of the earth and broke over the harbours.', x: coast[0].s.x, y: coast[0].s.y, hits: coast, tally, causes: [quake], extra: [['Wave height', `${Math.round((mag - 6) * 14)} m`]] });
      }
    }
  }
}

function volcanoes(sim) {
  const { rng, world } = sim;
  for (const p of sim.feat.pois) {
    if (p.type !== 'volcano' && p.type !== 'caldera') continue;
    p.pressure += rng.range(0.001, 0.012);
    if (p.pressure < 1) continue;
    p.pressure = rng.range(0, 0.15); p.eruptions++; p.lastEruption = sim.year;
    const size = rng.int(1, p.type === 'caldera' ? 4 : 3);
    const r = 30 + size * 24;
    const hits = sim.settlementsNear(p.x, p.y, r * 1.6, (s) => s.race !== 'merfolk').map((s) => {
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      return { s, frac: d < r ? clamp(0.35 + size * 0.17 * (1 - d / r), 0, 0.95) : 0.05 * size * (1 - (d - r) / (r * 0.6)) };
    }).filter((h) => h.frac > 0.003);
    const tally = strike(sim, hits, `the eruption of ${p.name}`, { obliterate: true });
    const id = disasterEvent(sim, { sub: 'eruption', title: `${p.name} erupts`, text: `Fire and ash burst from ${p.name}. Lava ran down its flanks and the sky stayed dark for weeks.`, x: p.x, y: p.y, hits, tally, scale: ['', 'Minor', 'Serious', 'Severe', 'Catastrophic'][size], importance: size >= 3 ? 4 : 3, extra: [['Volcano', p.name]] });
    const vc = p.cell;
    aroundCell(vc, 1 + size, (i, d) => {
      if (isWaterBiome(world.biome[i])) return;
      if (isForestBiome(world.biome[i])) sim.burn(i, 1);
      else if (d <= size * 0.8 && world.biome[i] !== B.CALDERA && rng.chance(0.5)) { world.biome[i] = B.VOLCANIC; sim.version.terrain++; }
      sim.scorch[i] = Math.max(sim.scorch[i], 0.8 * (1 - d / (2 + size)));
    });
    sim.version.terrain++;
    sim.weather.push({ type: 'ash', x: p.x, y: p.y, r: r * 3.2, harvest: -0.1 - size * 0.07, until: sim.year + Math.ceil(size / 2), event: id, cell: vc });
  }
}

function floods(sim) {
  const { rng, world } = sim;
  for (const w of sim.weather) {
    if (w.type !== 'wet' || !rng.chance(0.4)) continue;
    const hits = sim.settlementsNear(w.x, w.y, w.r, (s) => s.race !== 'merfolk' && world.dRiver[s.cell] < 2.2).map((s) => ({ s, frac: rng.range(0.01, 0.12) * (s.race === 'lizardfolk' ? 0.15 : 1) * (1 - 0.4 * grace(sim, sim.realms[s.realm], 'serpent')) * (s.wonders.some((q) => sim.wonders[q].alive && sim.wonders[q].name.includes('Sluice')) ? 0.2 : 1) }));
    if (!hits.length) continue;
    for (const h of hits) aroundCell(h.s.cell, 3, (i) => { if (!isWaterBiome(world.biome[i]) && world.dRiver[i] < 2.5) sim.flood[i] = 1; });
    sim.version.terrain++;
    const tally = strike(sim, hits, 'a flood');
    const worst = hits.slice().sort((a, b) => b.frac - a.frac)[0].s;
    disasterEvent(sim, { sub: 'flood', title: `Floods drown the lands around ${worst.name}`, text: `Weeks of rain burst the riverbanks of ${sim.placeName(worst.cell)}.`, x: worst.x, y: worst.y, hits, tally });
  }
}

function hurricanes(sim) {
  const { rng, world } = sim;
  const heat = 0.5 + 0.5 * Math.sin(sim.year / 6.3 + (world.nexus[0]?.cx || 0));
  if (!rng.chance(0.05 + heat * 0.13)) return;
  const ports = sim.aliveSettlements().filter((s) => s.port && world.temp[s.cell] > 0.6);
  if (!ports.length) return;
  const eye = rng.pick(ports);
  const cat = rng.int(1, 5);
  const radius = 70 + cat * 28;
  const hits = sim.settlementsNear(eye.x, eye.y, radius, (s) => s.race !== 'merfolk').map((s) => ({ s, frac: 0.016 * cat * (1 - Math.hypot(s.x - eye.x, s.y - eye.y) / radius) * rng.range(0.5, 1.7) * (1 - 0.45 * Math.max(grace(sim, sim.realms[s.realm], 'sea'), grace(sim, sim.realms[s.realm], 'storm'))) })).filter((h) => h.frac > 0.003);
  if (!hits.length) return;
  const tally = strike(sim, hits, 'a hurricane');
  const name = `${rng.pick(ADJ)} Gale`;
  disasterEvent(sim, { sub: 'hurricane', title: `Hurricane “${name}” batters ${eye.name}`, text: `A storm the sailors named the ${name} tore along the coast near ${eye.name}.`, x: eye.x, y: eye.y, hits, tally, scale: `Category ${cat}` });
}

function wildfiresAndWinters(sim) {
  const { rng, world } = sim;
  for (const w of sim.weather) {
    if (w.type === 'drought' && rng.chance(Math.min(0.7, -w.harvest * 1.4))) {
      for (let t = 0; t < 60; t++) {
        const ang = rng.range(0, Math.PI * 2), rad = w.r * Math.sqrt(rng.next()); // within the drought, not its corners
        const c = kmToCell(w.x + Math.cos(ang) * rad, w.y + Math.sin(ang) * rad);
        if (!isForestBiome(world.biome[c])) continue;
        ignite(sim, c, { size: Math.round(rng.range(10, 120) * -w.harvest * 2), cause: 'drought and dry lightning', causes: [w.event] });
        break;
      }
    }
    if (w.type === 'cold' && w.harvest < -0.2 && w.until === sim.year) {
      const hits = sim.settlementsNear(w.x, w.y, w.r, (s) => s.race !== 'merfolk' && s.race !== 'undead' && world.temp[s.cell] < 0.5).map((s) => ({ s, frac: rng.range(0.008, 0.06) * (s.race === 'dwarf' ? 0.4 : 1) }));
      if (hits.length >= 2) {
        const tally = strike(sim, hits, 'a killing winter');
        w.event = disasterEvent(sim, { sub: 'winter', title: `The ${rng.pick(['Long', 'White', 'Hungry', 'Black', 'Wolf'])} Winter in ${sim.placeName(w.cell)}`, text: 'Snow lay deep past midsummer and herds froze where they stood.', x: w.x, y: w.y, hits, tally });
      }
    }
  }
  if (rng.chance(0.1)) {
    for (let t = 0; t < 80; t++) {
      const c = rng.int(0, N - 1);
      if (isForestBiome(world.biome[c])) { ignite(sim, c, { size: rng.int(6, 36), cause: 'a lightning strike' }); break; }
    }
  }
}

export function disasters(sim) {
  earthquake(sim);
  volcanoes(sim);
  floods(sim);
  hurricanes(sim);
  wildfiresAndWinters(sim);
}

export function plagues(sim) {
  const { rng } = sim;
  if (sim.year - (sim.lastPlague ?? -10) < 9) return;
  const weak = sim.aliveSettlements().filter((s) => {
    if (s.tier < 2 || s.race === 'undead' || s.race === 'merfolk') return false;
    const r = sim.realms[s.realm];
    return sim.recall(r, 'famine', 3) || sim.recall(r, 'defeat', 2) || s.tier === 3;
  });
  if (!weak.length || !rng.chance(0.04)) return;
  const origin = rng.weighted(weak, (s) => (sim.recall(sim.realms[s.realm], 'famine', 3) ? 3 : 1) * (s.pop / 10000));
  if (!origin) return;
  sim.lastPlague = sim.year;
  const virulence = rng.range(0.06, 0.24);
  const infected = [origin];
  const seen = new Set([origin.id]);
  for (let k = 0; k < infected.length && infected.length < 22; k++) {
    const a = infected[k];
    for (const b of sim.settlementsNear(a.x, a.y, a.port ? 190 : 120, (s) => s.race !== 'undead' && !seen.has(s.id))) {
      seen.add(b.id);
      const link = b.realm === a.realm || sim.realms[a.realm].trade.has(b.realm);
      if (rng.chance(link ? 0.42 : 0.14)) infected.push(b);
    }
  }
  const hits = infected.map((s) => ({ s, frac: virulence * rng.range(0.4, 1.4) * (s.tier >= 2 ? 1.2 : 0.8) * (s.race === 'elf' || s.race === 'fae' ? 0.4 : 1) }));
  const tally = strike(sim, hits, 'plague');
  const name = rng.pick(['the Grey Cough', 'the Weeping Pox', 'the Black Sweat', 'the Hollow Fever', 'the Salt Rot', 'the Dancing Sickness', 'the Pale Death']);
  const causes = [...sim.causesOf(sim.realms[origin.realm], ['famine', 'defeat'], 3)];
  const id = disasterEvent(sim, { sub: 'plague', title: `${name[0].toUpperCase()}${name.slice(1)} breaks out at ${origin.name}`, text: `A sickness called ${name} began in the crowded lanes of ${origin.name} and travelled the roads to ${hits.length - 1} other places.`, x: origin.x, y: origin.y, hits, tally, causes, extra: [['Sickness', name], ['Origin', origin.name]] });
  for (const rid of realmsOf(infected)) sim.remember(sim.realms[rid], 'plague', id);
  const dead = tally.victims;
  sim.deathSites.push({ x: origin.x, y: origin.y, dead: dead * 0.8, year: sim.year, event: id, plague: true });
}

export function recover(sim) {
  const { world } = sim;
  let changed = false;
  const undeadSeats = sim.settlements.filter((s) => s.state === 'alive' && s.race === 'undead');
  const fed = undeadSeats.length > 0;
  for (let i = 0; i < N; i++) {
    if (sim.scorch[i] > 0) {
      const slow = world.biome[i] === B.ANCIENT ? 0.5 : world.biome[i] === B.ENCHANTED ? 1.6 : 1;
      const before = sim.scorch[i];
      sim.scorch[i] = Math.max(0, before - 0.04 * slow);
      if ((before * 4 | 0) !== (sim.scorch[i] * 4 | 0)) changed = true;
    }
    if (sim.flood[i] > 0) { sim.flood[i] = sim.flood[i] < 0.3 ? 0 : sim.flood[i] * 0.4; changed = true; }
    if (!fed && sim.blight[i] > 0) {
      const before = sim.blight[i];
      sim.blight[i] = Math.max(0, before - 0.05);
      if ((before * 5 | 0) !== (sim.blight[i] * 5 | 0)) changed = true;
    }
  }
  if (sim.year % 12 === 0) {
    // forests creep back over abandoned fields
    for (let i = 0; i < N; i++) {
      if (!sim.cleared[i]) continue;
      const [x, y] = cellCenterKm(i);
      if (!sim.settlements.some((s) => s.state === 'alive' && Math.abs(s.x - x) < 45 && Math.abs(s.y - y) < 45) && sim.rng.chance(0.45)) {
        sim.cleared[i] = 0; world.biome[i] = world.baseBiome[i]; changed = true;
      }
    }
  }
  if (changed) sim.version.terrain++;
}

export { RACES };
