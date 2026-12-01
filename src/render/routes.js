// Roads, rough trails and ship lanes found over the actual terrain.
import { GW, GH, N, CELL, B, isWaterBiome } from '../gen/constants.js';
import { Heap } from '../gen/terrain.js';

const LAND_COST = { [B.GRASS]: 1, [B.BASIN]: 1, [B.STEPPE]: 1.1, [B.SAVANNA]: 1.2, [B.HILLS]: 1.7, [B.FOREST]: 1.9, [B.ANCIENT]: 2.6, [B.ENCHANTED]: 2.4, [B.TAIGA]: 2, [B.JUNGLE]: 2.8, [B.DESERT]: 2.2, [B.BADLANDS]: 2, [B.TUNDRA]: 2, [B.HIGHLAND]: 2.8, [B.MOUNTAIN]: 7, [B.PEAK]: 14, [B.CANYON]: 4.5, [B.SWAMP]: 3.4, [B.MANGROVE]: 3.4, [B.ICE]: 8, [B.VOLCANIC]: 5, [B.CALDERA]: 20, [B.WASTE]: 2.5, [B.LAKE]: 9 };

export function createRouter(world) {
  const g = new Float32Array(N), from = new Int32Array(N), mark = new Int32Array(N);
  let stamp = 0;
  const cache = new Map();

  function search(a, b, sea) {
    stamp++;
    const open = new Heap();
    const bx = b % GW, by = (b / GW) | 0;
    g[a] = 0; from[a] = -1; mark[a] = stamp;
    open.push(0, a);
    let steps = 0;
    while (open.size && steps++ < 9000) {
      const c = open.pop();
      if (c === b) {
        const path = [];
        for (let k = b; k >= 0; k = from[k]) path.push(k);
        return path.reverse();
      }
      const x = c % GW, y = (c / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx;
        const bi = world.biome[j];
        let cost;
        if (sea) {
          if (j !== b && !(isWaterBiome(bi) && bi !== B.LAKE)) continue;
          cost = bi === B.SEAICE ? 6 : world.shoreDist[j] < 1.5 ? 1.8 : 1;
        } else {
          if (j !== b && isWaterBiome(bi) && bi !== B.LAKE) continue;
          cost = LAND_COST[bi] || 2;
          if (world.river[c] && world.river[j]) cost *= 0.85;
        }
        const nd = g[c] + cost * (dx && dy ? 1.414 : 1);
        if (mark[j] !== stamp || nd < g[j]) {
          mark[j] = stamp; g[j] = nd; from[j] = c;
          open.push(nd + Math.hypot(nx - bx, ny - by) * 1.05, j);
        }
      }
    }
    return null;
  }

  // a port's nearest stretch of open water
  function harbour(cell) {
    const x = cell % GW, y = (cell / GW) | 0;
    for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const bi = world.biome[ny * GW + nx];
      if (isWaterBiome(bi) && bi !== B.LAKE && bi !== B.SEAICE) return ny * GW + nx;
    }
    return null;
  }

  function line(a, b, sea) {
    const key = `${sea ? 's' : 'l'}${a.cell}:${b.cell}`;
    if (cache.has(key)) return cache.get(key);
    let ca = a.cell, cb = b.cell;
    if (sea) { ca = harbour(ca); cb = harbour(cb); }
    let pts = null;
    const path = ca != null && cb != null ? search(ca, cb, sea) : null;
    if (path) {
      pts = path.map((c) => [(c % GW + 0.5) * CELL, (((c / GW) | 0) + 0.5) * CELL]);
      pts[0] = [a.x, a.y]; pts[pts.length - 1] = [b.x, b.y];
      // relax the staircase
      for (let pass = 0; pass < 2; pass++) pts = pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : [(pts[i - 1][0] + p[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + p[1] * 2 + pts[i + 1][1]) / 4]));
      // add a little wander between cell centres
      const fine = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, y1 - y0) || 1, wob = Math.sin((x0 + y1) * 1.7) * (sea ? 0.6 : 1.6);
        fine.push(pts[i], [(x0 + x1) / 2 - ((y1 - y0) / len) * wob, (y0 + y1) / 2 + ((x1 - x0) / len) * wob]);
      }
      fine.push(pts[pts.length - 1]);
      pts = fine;
    }
    const result = pts ? { pts, minX: Math.min(...pts.map((p) => p[0])), maxX: Math.max(...pts.map((p) => p[0])), minY: Math.min(...pts.map((p) => p[1])), maxY: Math.max(...pts.map((p) => p[1])) } : null;
    if (cache.size > 4000) cache.clear();
    cache.set(key, result);
    return result;
  }

  // returns [{kind:'road'|'trail'|'sea', pts, minX..}]
  function build(sim) {
    const routes = [];
    const alive = sim.aliveSettlements();
    const seen = new Set();
    const add = (a, b, kind) => {
      const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      const l = line(a.id < b.id ? a : b, a.id < b.id ? b : a, kind === 'sea');
      if (l) routes.push({ ...l, kind });
      return !!l;
    };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    for (const realm of sim.aliveRealms()) {
      if (realm.race === 'merfolk' || realm.race === 'fae' || realm.race === 'undead') continue;
      const places = alive.filter((s) => s.realm === realm.id);
      if (places.length < 2) continue;
      // spanning tree grown outwards from the capital
      const cap = sim.capital(realm) || places[0];
      const done = [cap];
      const rest = places.filter((s) => s !== cap);
      while (rest.length) {
        let best = null;
        for (let i = 0; i < rest.length; i++) for (const d of done) { const v = dist(rest[i], d); if (!best || v < best.v) best = { v, i, d }; }
        const s = rest.splice(best.i, 1)[0];
        done.push(s);
        if (best.v < 220) add(best.d, s, best.d.tier >= 2 && s.tier >= 1 || s.tier >= 2 ? 'road' : 'trail');
      }
    }
    // trade roads and sea lanes between partners
    for (const realm of sim.aliveRealms()) {
      const home = sim.capital(realm);
      if (!home) continue;
      for (const id of realm.trade) {
        if (id < realm.id || !sim.realms[id].alive) continue;
        const other = sim.capital(sim.realms[id]);
        if (!other) continue;
        const d = dist(home, other);
        const ports = (r) => alive.filter((s) => s.realm === r.id && s.port && s.race !== 'merfolk').sort((a, b) => b.pop - a.pop)[0];
        const pa = ports(realm), pb = ports(sim.realms[id]);
        if (pa && pb && dist(pa, pb) < 900 && dist(pa, pb) > 90) add(pa, pb, 'sea');
        else if (d < 320 && realm.race !== 'merfolk' && sim.realms[id].race !== 'merfolk') add(home, other, 'road');
      }
      // a realm spread over islands links its harbours
      const own = alive.filter((s) => s.realm === realm.id && s.port && s !== home && s.race !== 'merfolk');
      if (home.port && home.race !== 'merfolk') for (const s of own.filter((q) => world.landmass.id[q.cell] !== world.landmass.id[home.cell]).slice(0, 3)) if (dist(home, s) < 700) add(home, s, 'sea');
    }
    return routes;
  }

  return { build, line };
}
