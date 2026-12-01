// Seeded terrain: continents -> mountains -> climate -> water -> biomes -> magic.
import { RNG, makeNoise, clamp, lerp, hash01 } from '../core/rng.js';
import { GW, GH, N, CELL, B, N8, N4, isWaterBiome, COAST_GAP } from './constants.js';
import { makeNoiseLattice } from './noisetex.js';

class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.v.length; }
  push(key, val) {
    const k = this.k, v = this.v;
    let i = v.length;
    k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; v[i] = v[p]; i = p;
    }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v;
    const top = v[0];
    const lk = k.pop(), lv = v.pop();
    const n = v.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
}
export { Heap };

// distance (in cells, chamfer) from every cell to the nearest source cell
export function distanceField(isSource, max = 1e9) {
  const d = new Float32Array(N).fill(max);
  for (let i = 0; i < N; i++) if (isSource(i)) d[i] = 0;
  const pass = (ys, ye, dy, xs, xe, dx) => {
    for (let y = ys; y !== ye; y += dy) for (let x = xs; x !== xe; x += dx) {
      const i = y * GW + x;
      let v = d[i];
      if (x - dx >= 0 && x - dx < GW) v = Math.min(v, d[i - dx] + 1);
      if (y - dy >= 0 && y - dy < GH) {
        const j = i - dy * GW;
        v = Math.min(v, d[j] + 1);
        if (x > 0) v = Math.min(v, d[j - 1] + 1.414);
        if (x < GW - 1) v = Math.min(v, d[j + 1] + 1.414);
      }
      d[i] = v;
    }
  };
  pass(0, GH, 1, 0, GW, 1);
  pass(GH - 1, -1, -1, GW - 1, -1, -1);
  return d;
}

export function components(test) {
  const id = new Int32Array(N).fill(-1);
  const list = [];
  const stack = [];
  for (let s = 0; s < N; s++) {
    if (id[s] >= 0 || !test(s)) continue;
    const cells = [];
    id[s] = list.length;
    stack.push(s);
    while (stack.length) {
      const c = stack.pop();
      cells.push(c);
      const x = c % GW, y = (c / GW) | 0;
      for (const [dx, dy] of N8) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const n = ny * GW + nx;
        if (id[n] < 0 && test(n)) { id[n] = list.length; stack.push(n); }
      }
    }
    list.push(cells);
  }
  return { id, list };
}

function disc(cx, cy, r, fn) {
  const r2 = r * r;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(GH - 1, Math.ceil(cy + r)); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(GW - 1, Math.ceil(cx + r)); x++) {
      const d2 = (x - cx) ** 2 + (y - cy) ** 2;
      if (d2 <= r2) fn(y * GW + x, Math.sqrt(d2) / r, x, y);
    }
  }
}

export function generateTerrain(seed, progress = () => {}) {
  const rng = new RNG(`terrain:${seed}`);
  const noise = makeNoise(`noise:${seed}`);
  const noise2 = makeNoise(`noise2:${seed}`);
  const e = new Float32Array(N);

  // ---- continents ----------------------------------------------------------
  progress('Raising continents');
  const blobs = [];
  const nMajor = rng.int(4, 6);
  const sectors = rng.shuffle([0, 1, 2, 3, 4, 5]);
  for (let k = 0; k < nMajor; k++) {
    const s = sectors[k];
    const sx = s % 3, sy = (s / 3) | 0;
    const cx = (sx + rng.range(0.2, 0.8)) * (GW / 3);
    const cy = (sy + rng.range(0.25, 0.75)) * (GH / 2);
    const a = rng.range(55, 105), bb = a * rng.range(0.45, 0.8);
    blobs.push({ x: cx, y: cy, a, b: bb, ang: rng.range(-1.1, 1.1), s: rng.range(0.9, 1.1), major: true });
    const subs = rng.int(2, 4);
    for (let j = 0; j < subs; j++) {
      const th = rng.range(0, Math.PI * 2), rr = rng.range(0.6, 1.0) * a;
      blobs.push({ x: cx + Math.cos(th) * rr, y: cy + Math.sin(th) * rr * 0.7, a: a * rng.range(0.3, 0.55), b: a * rng.range(0.2, 0.35), ang: rng.range(-3.14, 3.14), s: rng.range(0.75, 0.95) });
    }
  }
  for (let k = rng.int(5, 9); k > 0; k--) {
    blobs.push({ x: rng.range(20, GW - 20), y: rng.range(20, GH - 20), a: rng.range(8, 22), b: rng.range(5, 14), ang: rng.range(-3.14, 3.14), s: rng.range(0.65, 0.85) });
  }
  // island arcs
  const arcs = [];
  for (let k = rng.int(3, 5); k > 0; k--) {
    let x = rng.range(30, GW - 30), y = rng.range(40, GH - 40), ang = rng.range(0, 6.28);
    const turn = rng.range(-0.22, 0.22);
    const arc = [];
    for (let j = rng.int(10, 20); j > 0; j--) {
      arc.push([x, y]);
      if (rng.chance(0.85)) blobs.push({ x: x + rng.range(-3.5, 3.5), y: y + rng.range(-3.5, 3.5), a: rng.range(2, 8), b: rng.range(1.2, 4.5), ang: ang + rng.range(-1.1, 1.1), s: rng.range(0.58, 0.82) });
      if (rng.chance(0.4)) blobs.push({ x: x + rng.range(-9, 9), y: y + rng.range(-9, 9), a: rng.range(1.2, 3), b: rng.range(1, 2.4), ang: rng.range(-3, 3), s: rng.range(0.6, 0.78) });
      x += Math.cos(ang) * rng.range(6, 11); y += Math.sin(ang) * rng.range(6, 11); ang += turn;
    }
    arcs.push(arc);
  }
  // polar masses
  for (const py of [-4, GH + 4]) {
    if (rng.chance(0.8)) {
      for (let j = rng.int(2, 4); j > 0; j--) blobs.push({ x: rng.range(40, GW - 40), y: py, a: rng.range(40, 90), b: rng.range(16, 30), ang: rng.range(-0.2, 0.2), s: 0.85 });
    }
  }

  for (const bl of blobs) {
    const c = Math.cos(bl.ang), s = Math.sin(bl.ang);
    const R = Math.max(bl.a, bl.b) * 1.9 + 4;
    for (let y = Math.max(0, Math.floor(bl.y - R)); y < Math.min(GH, bl.y + R); y++) {
      for (let x = Math.max(0, Math.floor(bl.x - R)); x < Math.min(GW, bl.x + R); x++) {
        const wx = x + noise.fbm(x / 46, y / 46, 4) * 24 * Math.min(1, bl.a / 30);
        const wy = y + noise2.fbm(x / 46, y / 46, 4) * 24 * Math.min(1, bl.a / 30);
        const dx = wx - bl.x, dy = wy - bl.y;
        const u = (dx * c + dy * s) / bl.a, v = (-dx * s + dy * c) / bl.b;
        const d = Math.sqrt(u * u + v * v);
        const val = bl.s * Math.max(0, 1 - d * 0.62);
        const i = y * GW + x;
        if (val > e[i]) e[i] = val;
      }
    }
  }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    e[i] += noise.fbm(x / 34, y / 34, 6, 0.55) * 0.27 + noise2.fbm(x / 9, y / 9, 3) * 0.05;
    const edge = Math.min(x, GW - 1 - x);
    if (edge < 26) e[i] -= (1 - edge / 26) ** 2 * 0.6;
    const vedge = Math.min(y, GH - 1 - y);
    if (vedge < 5) e[i] -= (1 - vedge / 5) * 0.12;
  }

  // ---- mountain ridges -----------------------------------------------------
  progress('Folding mountain ranges');
  const mount = new Float32Array(N);
  const ridges = [];
  const addRidge = (x, y, ang, len, width, strength) => {
    const pts = [[x, y]];
    for (let j = 0; j < len; j += 5) {
      ang += rng.range(-0.38, 0.38);
      x += Math.cos(ang) * 5; y += Math.sin(ang) * 5;
      pts.push([x, y]);
    }
    ridges.push(pts);
    const R = width * 2.6;
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, ay] = pts[s], [bx, by] = pts[s + 1];
      const taper = Math.sin(Math.PI * (s + 0.5) / (pts.length - 1)) * 0.6 + 0.4;
      for (let yy = Math.max(0, Math.floor(Math.min(ay, by) - R)); yy <= Math.min(GH - 1, Math.max(ay, by) + R); yy++) {
        for (let xx = Math.max(0, Math.floor(Math.min(ax, bx) - R)); xx <= Math.min(GW - 1, Math.max(ax, bx) + R); xx++) {
          const px = xx + noise2.n2(xx / 11, yy / 11) * 4, py = yy + noise.n2(xx / 11, yy / 11) * 4;
          const vx = bx - ax, vy = by - ay;
          const t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1);
          const d = Math.hypot(px - ax - vx * t, py - ay - vy * t);
          const val = Math.exp(-((d / (width * taper)) ** 2)) * strength * taper;
          const i = yy * GW + xx;
          if (val > mount[i]) mount[i] = val;
        }
      }
    }
  };
  for (const bl of blobs) {
    if (!bl.major) continue;
    const n = rng.int(1, 3);
    for (let k = 0; k < n; k++) {
      const off = rng.range(-0.55, 0.55) * bl.b;
      const along = rng.range(-0.7, -0.1) * bl.a;
      const c = Math.cos(bl.ang), s = Math.sin(bl.ang);
      addRidge(bl.x + c * along - s * off, bl.y + s * along + c * off, bl.ang + rng.range(-0.7, 0.7), bl.a * rng.range(0.7, 1.35), rng.range(2.8, 5.5), rng.range(0.65, 1));
    }
  }
  for (let k = rng.int(3, 6); k > 0; k--) addRidge(rng.range(40, GW - 40), rng.range(30, GH - 30), rng.range(0, 6.28), rng.range(25, 60), rng.range(2, 3.6), rng.range(0.5, 0.8));

  const sorted = Float32Array.from(e).sort();
  const landFrac = rng.range(0.36, 0.43);
  const T = sorted[Math.floor(N * (1 - landFrac))];
  const h = new Float32Array(N);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    const rough = noise.ridged(x / 13, y / 13, 4);
    const m = mount[i] * (0.35 + 0.85 * rough * rough);
    let base = e[i] - T + m * 0.1;
    if (base > 0) {
      let v = 0.05 + 0.2 * Math.sqrt(base) + Math.max(0, noise2.fbm(x / 22, y / 22, 4)) * 0.17;
      v += m * 0.8 * clamp(base * 9, 0.15, 1);
      h[i] = Math.min(1, v);
    } else {
      h[i] = -Math.min(1, 0.045 - base * 1.2);
    }
  }

  // ---- lake basins ---------------------------------------------------------
  for (let k = rng.int(16, 26), tries = 0; k > 0 && tries < 600; tries++) {
    const x = rng.int(20, GW - 21), y = rng.int(20, GH - 21);
    const i = y * GW + x;
    if (h[i] < 0.1 || h[i] > 0.36) continue;
    const r = rng.range(1.8, 5.2);
    disc(x, y, r * 1.5, (j, t, xx, yy) => {
      if (h[j] <= 0) return;
      const w = 1 - t + noise.n2(xx / 3.1, yy / 3.1) * 0.35;
      if (w > 0.3) h[j] = Math.max(0.045, h[j] - w * 0.22);
    });
    k--;
  }

  // ---- ocean connectivity --------------------------------------------------
  const ocean = new Uint8Array(N);
  {
    const st = [];
    const seedCell = (i) => { if (h[i] < 0 && !ocean[i]) { ocean[i] = 1; st.push(i); } };
    for (let x = 0; x < GW; x++) { seedCell(x); seedCell((GH - 1) * GW + x); }
    for (let y = 0; y < GH; y++) { seedCell(y * GW); seedCell(y * GW + GW - 1); }
    while (st.length) {
      const c = st.pop(), x = c % GW, y = (c / GW) | 0;
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < GW && ny < GH) seedCell(ny * GW + nx);
      }
    }
  }

  // ---- climate -------------------------------------------------------------
  progress('Setting winds and seasons');
  const temp = new Float32Array(N);
  const eqShift = rng.range(-0.04, 0.04);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    const lat = Math.abs(y / (GH - 1) - 0.5 - eqShift) * 2;
    let t = 1.04 - lat * 1.06 + noise.fbm(x / 70 + 40, y / 70, 3) * 0.14;
    t -= Math.max(0, h[i] - 0.25) * 0.5;
    temp[i] = clamp(t, 0, 1);
  }
  const dOcean = distanceField((i) => ocean[i] === 1, 400);
  const rain = new Float32Array(N);
  for (let y = 0; y < GH; y++) {
    const lat = Math.abs(y / (GH - 1) - 0.5 - eqShift) * 2;
    const dir = lat < 0.34 || lat > 0.68 ? -1 : 1;
    let hum = 0.6, prev = 0;
    for (let k = 0; k < GW; k++) {
      const x = dir > 0 ? k : GW - 1 - k;
      const i = y * GW + x;
      if (h[i] < 0) { hum = Math.min(1, hum + 0.05); rain[i] = hum; prev = 0; continue; }
      const climb = Math.max(0, h[i] - prev);
      const p = Math.min(hum, hum * (0.016 + climb * 1.5));
      hum -= p * 0.75;
      rain[i] = clamp(p * 12 + hum * 0.45, 0, 1);
      prev = h[i];
    }
  }
  const rainB = new Float32Array(N);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let s = 0, c = 0;
    for (let dy = -4; dy <= 4; dy += 2) for (let dx = -2; dx <= 2; dx += 2) {
      const yy = y + dy, xx = x + dx;
      if (yy >= 0 && yy < GH && xx >= 0 && xx < GW) { s += rain[yy * GW + xx]; c++; }
    }
    rainB[y * GW + x] = s / c;
  }
  const moist = new Float32Array(N);
  const landCells = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    const lat = Math.abs(y / (GH - 1) - 0.5 - eqShift) * 2;
    const dry = Math.exp(-(((lat - 0.33) / 0.11) ** 2));
    const wet = Math.exp(-((lat / 0.13) ** 2));
    moist[i] = rainB[i] * 0.55 + Math.exp(-dOcean[i] / 22) * 0.28 + noise2.fbm(x / 44 + 9, y / 44, 4) * 0.42 - dry * 0.3 + wet * 0.24;
    if (h[i] >= 0) landCells.push(i);
  }
  {
    const order = landCells.slice().sort((a, b) => moist[a] - moist[b]);
    for (let r = 0; r < order.length; r++) moist[order[r]] = r / (order.length - 1 || 1);
    for (let i = 0; i < N; i++) if (h[i] < 0) moist[i] = 1;
  }

  // ---- hydrology (priority flood) -----------------------------------------
  progress('Tracing rivers and lakes');
  const filled = new Float32Array(N);
  const parent = new Int32Array(N).fill(-1);
  const order = new Int32Array(N);
  let nOrder = 0;
  {
    const seen = new Uint8Array(N);
    const heap = new Heap();
    for (let i = 0; i < N; i++) if (ocean[i]) { seen[i] = 1; filled[i] = 0; heap.push(0, i); }
    while (heap.size) {
      const c = heap.pop();
      order[nOrder++] = c;
      const x = c % GW, y = (c / GW) | 0;
      for (const [dx, dy] of N8) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const n = ny * GW + nx;
        if (seen[n]) continue;
        seen[n] = 1;
        const routed = h[n] + noise.n2(nx / 4.2, ny / 4.2) * 0.012;
        filled[n] = Math.max(routed, filled[c] + 1e-5);
        parent[n] = c;
        heap.push(filled[n], n);
      }
    }
  }
  const lake = new Uint8Array(N);
  {
    const dep = components((i) => !ocean[i] && (h[i] < 0 || filled[i] - h[i] > 0.012));
    for (const cells of dep.list) {
      if (cells.length < 3) continue;
      let m = 0, t = 0;
      for (const c of cells) { m += moist[c]; t += temp[c]; }
      m /= cells.length; t /= cells.length;
      if (m < 0.22 && t > 0.5) continue; // dry basin
      let use = cells;
      if (cells.length > 420) use = cells.slice().sort((a, b) => (filled[b] - h[b]) - (filled[a] - h[a])).slice(0, 420);
      for (const c of use) lake[c] = 1;
    }
    for (let i = 0; i < N; i++) {
      if (lake[i]) h[i] = -0.07;
      else if (!ocean[i] && h[i] < 0) h[i] = 0.05;
    }
  }
  const acc = new Float32Array(N);
  for (let i = 0; i < N; i++) acc[i] = ocean[i] ? 0 : 0.12 + moist[i] * moist[i] * 1.9;
  for (let k = nOrder - 1; k >= 0; k--) {
    const c = order[k];
    if (parent[c] >= 0) acc[parent[c]] += acc[c];
  }
  const RIVER_T = 55;
  const isRiverCell = (i) => !ocean[i] && !lake[i] && acc[i] > RIVER_T && temp[i] > 0.11;
  const hasUp = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (isRiverCell(i) && parent[i] >= 0) hasUp[parent[i]] = 1;
  const upLen = new Int32Array(N);
  for (let k = nOrder - 1; k >= 0; k--) {
    const c = order[k], p = parent[c];
    if (p >= 0 && isRiverCell(c)) upLen[p] = Math.max(upLen[p], upLen[c] + 1);
  }
  const sources = [];
  for (let i = 0; i < N; i++) if (isRiverCell(i) && !hasUp[i]) sources.push(i);
  const downLen = (s) => { let c = s, n = 0; while (c >= 0 && isRiverCell(c) && n < 2000) { c = parent[c]; n++; } return n; };
  sources.sort((a, b) => downLen(b) - downLen(a) || a - b);
  const visited = new Uint8Array(N);
  const rivers = [];
  for (const s of sources) {
    let c = s;
    const path = [];
    while (c >= 0) {
      path.push(c);
      if (visited[c] || ocean[c] || lake[c]) break;
      visited[c] = 1;
      c = parent[c];
    }
    if (path.length >= 4) rivers.push({ cells: path, flow: path.map((p) => (ocean[p] || lake[p] ? 0 : acc[p])) });
  }
  const river = new Uint8Array(N);
  for (const r of rivers) for (let k = 0; k < r.cells.length; k++) {
    const c = r.cells[k];
    if (!ocean[c] && !lake[c]) river[c] = Math.max(river[c], clamp(Math.floor(Math.sqrt(acc[c] / RIVER_T) * 2), 1, 8));
  }
  const dRiver = distanceField((i) => river[i] > 0 || lake[i] > 0, 200);

  // ---- biomes --------------------------------------------------------------
  progress('Growing forests and deserts');
  const biome = new Uint8Array(N);
  const dLand = distanceField((i) => h[i] >= 0, 400);
  const dSea = dOcean;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    const t = temp[i] + noise.n2(x / 6.5, y / 6.5) * 0.025;
    if (h[i] < 0) {
      if (lake[i]) { biome[i] = t < 0.12 ? B.SEAICE : B.LAKE; continue; }
      if (t < 0.045 + noise2.fbm(x / 18, y / 18, 3) * 0.085) biome[i] = B.SEAICE;
      else if (dLand[i] <= 2.1) biome[i] = t > 0.72 && noise2.n2(x / 8, y / 8) > 0.24 ? B.REEF : B.SHALLOW;
      else if (dLand[i] <= 10 + noise.n2(x / 25, y / 25) * 6) biome[i] = B.OCEAN;
      else biome[i] = B.DEEP;
      continue;
    }
    const m = clamp(moist[i] + noise2.n2(x / 7.5, y / 7.5) * 0.07 + (dRiver[i] < 3 ? 0.07 : 0), 0, 1);
    const hv = h[i];
    const hilly = noise.fbm(x / 17 + 200, y / 17, 3);
    let b;
    if (hv > 0.7) b = B.PEAK;
    else if (hv > 0.47) b = B.MOUNTAIN;
    else if (t < 0.13) b = B.ICE;
    else if (hv > 0.37) b = t < 0.24 ? B.TUNDRA : B.HIGHLAND;
    else if (t < 0.24) b = B.TUNDRA;
    else if (t < 0.40) b = m > 0.38 ? B.TAIGA : m > 0.2 ? B.TUNDRA : B.STEPPE;
    else if (t < 0.70) b = m < 0.1 ? B.DESERT : m < 0.2 ? (hilly > 0.08 ? B.BADLANDS : B.STEPPE) : m < 0.33 ? B.STEPPE : m < 0.63 ? B.GRASS : B.FOREST;
    else b = m < 0.27 ? B.DESERT : m < 0.36 ? (hilly > 0 ? B.BADLANDS : B.SAVANNA) : m < 0.58 ? B.SAVANNA : m < 0.68 ? B.GRASS : B.JUNGLE;
    if (hv <= 0.37 && t >= 0.22) {
      if (hilly > 0.23 && (b === B.GRASS || b === B.STEPPE)) b = B.HILLS;
      else if (hv > 0.27 && (b === B.GRASS || b === B.STEPPE || b === B.SAVANNA)) b = B.HILLS;
    }
    const wetNoise = noise2.fbm(x / 12 + 77, y / 12, 3);
    if (hv < 0.17 && t > 0.34 && m > 0.6 && wetNoise > 0.16 && (dRiver[i] < 5 || dSea[i] < 4)) b = t > 0.7 && dSea[i] < 4 ? B.MANGROVE : B.SWAMP;
    else if (t > 0.72 && dSea[i] <= 1.5 && m > 0.45 && wetNoise > -0.05) b = B.MANGROVE;
    else if (hv < 0.2 && dRiver[i] < 3.2 && m > 0.28 && t > 0.38 && t < 0.82 && wetNoise < -0.02 && (b === B.GRASS || b === B.STEPPE || b === B.SAVANNA)) b = B.BASIN;
    biome[i] = b;
  }

  // ---- volcanoes, ley lines and strange places -----------------------------
  progress('Awakening old magic');
  const features = [];
  const farFrom = (list, x, y, d) => list.every((f) => Math.hypot(f.cx - x, f.cy - y) > d);
  const pickCells = (test, n, spacing, avoid = features) => {
    const out = [];
    for (let tries = 0; tries < 40000 && out.length < n; tries++) {
      const x = rng.int(6, GW - 7), y = rng.int(6, GH - 7);
      const i = y * GW + x;
      if (!test(i, x, y)) continue;
      if (!farFrom(out, x, y, spacing) || !farFrom(avoid, x, y, spacing * 0.5)) continue;
      out.push({ cx: x, cy: y, i });
    }
    return out;
  };

  const volcanoes = pickCells((i) => h[i] > 0.4, rng.int(4, 7), 40);
  for (const arc of arcs) {
    for (const [ax, ay] of arc) {
      const x = Math.round(ax), y = Math.round(ay);
      if (x > 5 && y > 5 && x < GW - 6 && y < GH - 6 && h[y * GW + x] > 0 && farFrom(volcanoes, x, y, 30) && rng.chance(0.5)) volcanoes.push({ cx: x, cy: y, i: y * GW + x });
    }
  }
  for (const v of volcanoes) {
    v.type = 'volcano'; v.r = rng.range(3, 6.5); v.big = rng.chance(0.4);
    features.push(v);
    disc(v.cx, v.cy, v.r, (j, t, x, y) => {
      if (h[j] < 0) return;
      if (t + noise.n2(x / 2.7, y / 2.7) * 0.4 < 0.85) biome[j] = B.VOLCANIC;
      h[j] = Math.min(1, h[j] + (1 - t) ** 2 * 0.28);
      river[j] = 0;
    });
    if (v.big) disc(v.cx, v.cy, 1.3, (j) => { if (h[j] > 0) { biome[j] = B.CALDERA; h[j] = Math.max(0.3, h[j] - 0.18); } });
    else biome[v.i] = B.VOLCANIC;
  }

  // ley network
  const nexus = pickCells((i) => h[i] > 0.05 && temp[i] > 0.16, rng.int(7, 9), 62, []);
  for (const s of pickCells((i) => ocean[i] === 1 && dLand[i] > 8, 2, 90, [])) nexus.push(s);
  const leyEdges = [];
  {
    const inTree = [0];
    const rest = nexus.map((_, k) => k).slice(1);
    while (rest.length) {
      let best = null;
      for (const a of inTree) for (const b of rest) {
        const d = Math.hypot(nexus[a].cx - nexus[b].cx, nexus[a].cy - nexus[b].cy);
        if (!best || d < best.d) best = { a, b, d };
      }
      leyEdges.push([best.a, best.b]);
      inTree.push(best.b);
      rest.splice(rest.indexOf(best.b), 1);
    }
    for (let k = 0; k < 3; k++) {
      const a = rng.int(0, nexus.length - 1);
      const near = nexus.map((n, j) => ({ j, d: Math.hypot(n.cx - nexus[a].cx, n.cy - nexus[a].cy) }))
        .filter((o) => o.j !== a && !leyEdges.some(([p, q]) => (p === a && q === o.j) || (q === a && p === o.j)))
        .sort((p, q) => p.d - q.d)[0];
      if (near) leyEdges.push([a, near.j]);
    }
  }
  const ley = new Float32Array(N);
  const leyLines = [];
  for (const [a, b] of leyEdges) {
    const A = nexus[a], Bn = nexus[b];
    const mx = (A.cx + Bn.cx) / 2 + rng.range(-18, 18), my = (A.cy + Bn.cy) / 2 + rng.range(-18, 18);
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, u = 1 - t;
      pts.push([u * u * A.cx + 2 * u * t * mx + t * t * Bn.cx, u * u * A.cy + 2 * u * t * my + t * t * Bn.cy]);
    }
    leyLines.push(pts.map(([x, y]) => [(x + 0.5) * CELL, (y + 0.5) * CELL]));
    for (let k = 0; k <= 160; k++) {
      const t = k / 160, u = 1 - t;
      const x = u * u * A.cx + 2 * u * t * mx + t * t * Bn.cx, y = u * u * A.cy + 2 * u * t * my + t * t * Bn.cy;
      disc(x, y, 7, (j, d) => { ley[j] = Math.max(ley[j], 1 - d); });
    }
  }
  const degree = nexus.map((_, k) => leyEdges.filter((ed) => ed.includes(k)).length);

  const patch = (cx, cy, r, b, test, wob = 0.45) => {
    let count = 0;
    disc(cx, cy, r * 1.35, (j, t, x, y) => {
      if (t * 1.35 + noise2.n2(x / 3.4 + 12, y / 3.4) * wob < 1 && test(j)) { biome[j] = b; count++; }
    });
    return count;
  };
  const solid = (j) => h[j] > 0 && biome[j] !== B.CALDERA;

  // enchanted forests along ley lines
  for (let i = 0; i < N; i++) {
    if ((biome[i] === B.FOREST || biome[i] === B.TAIGA || biome[i] === B.JUNGLE) && ley[i] > 0.5) {
      const x = i % GW, y = (i / GW) | 0;
      if (noise.fbm(x / 21 + 300, y / 21, 2) > 0.04) biome[i] = B.ENCHANTED;
    }
  }
  // guarantee enchanted and ancient woods
  for (const n of nexus.slice(0, 3)) {
    if (h[n.i] > 0 && h[n.i] < 0.4 && temp[n.i] > 0.28) patch(n.cx, n.cy, rng.range(8, 13), B.ENCHANTED, (j) => solid(j) && h[j] < 0.42);
  }
  const ancients = pickCells((i) => (biome[i] === B.FOREST || biome[i] === B.JUNGLE || biome[i] === B.TAIGA), rng.int(4, 6), 48);
  if (ancients.length < 3) {
    for (const c of pickCells((i) => (biome[i] === B.GRASS || biome[i] === B.TAIGA) && moist[i] > 0.4, 3 - ancients.length, 48)) ancients.push(c);
  }
  for (const a of ancients) {
    a.type = 'ancient_forest'; a.r = rng.range(8, 15);
    patch(a.cx, a.cy, a.r, B.ANCIENT, (j) => solid(j) && h[j] < 0.42 && biome[j] !== B.DESERT && biome[j] !== B.ENCHANTED);
    features.push(a);
  }
  const rifts = [];
  nexus.forEach((n, k) => {
    if (h[n.i] > 0 && (degree[k] >= 3 || rifts.length < 2) && rifts.length < 4 && biome[n.i] !== B.ENCHANTED) {
      patch(n.cx, n.cy, rng.range(3, 5), B.RIFT, solid);
      rifts.push(n);
      features.push({ ...n, type: 'ley_rift' });
    }
  });
  const crystals = pickCells((i) => (biome[i] === B.HILLS || biome[i] === B.HIGHLAND || biome[i] === B.MOUNTAIN) && ley[i] > 0.25, rng.int(3, 5), 35);
  if (crystals.length < 3) crystals.push(...pickCells((i) => biome[i] === B.HILLS || biome[i] === B.HIGHLAND || biome[i] === B.MOUNTAIN, 3 - crystals.length, 45));
  for (const c of crystals) {
    patch(c.cx, c.cy, rng.range(2.4, 4), B.CRYSTAL, solid);
    features.push({ ...c, type: 'crystal_cavern' });
  }
  const petrified = pickCells((i) => h[i] > 0 && h[i] < 0.45 && volcanoes.some((v) => Math.hypot(v.cx - (i % GW), v.cy - ((i / GW) | 0)) < v.r + 14) && biome[i] !== B.VOLCANIC && biome[i] !== B.CALDERA, rng.int(2, 3), 25, []);
  if (petrified.length < 2) petrified.push(...pickCells((i) => h[i] > 0 && h[i] < 0.4 && ley[i] > 0.3, 2 - petrified.length, 30));
  for (const p of petrified) {
    patch(p.cx, p.cy, rng.range(3.5, 6), B.PETRIFIED, (j) => solid(j) && biome[j] !== B.VOLCANIC);
    features.push({ ...p, type: 'petrified_grove' });
  }
  const wastes = pickCells((i) => h[i] > 0 && (biome[i] === B.DESERT || biome[i] === B.BADLANDS || biome[i] === B.STEPPE), rng.int(2, 3), 60);
  if (!wastes.length) wastes.push(...pickCells((i) => h[i] > 0 && h[i] < 0.4, 1, 40));
  for (const w of wastes) {
    w.r = rng.range(6, 11);
    patch(w.cx, w.cy, w.r, B.WASTE, (j) => solid(j) && biome[j] !== B.MOUNTAIN && biome[j] !== B.PEAK, 0.6);
    features.push({ ...w, type: 'wasteland' });
  }
  // canyons: deeply cut rivers through high ground
  const canyonCand = rivers.map((r) => {
    const hi = r.cells.filter((c) => !ocean[c] && h[c] > 0.24 && h[c] < 0.6);
    return { r, hi };
  }).filter((o) => o.hi.length >= 6).sort((a, b) => b.hi.length - a.hi.length || a.hi[0] - b.hi[0]);
  const canyons = [];
  const carve = (cells) => {
    for (const c of cells) {
      disc(c % GW, (c / GW) | 0, 1.7, (j, t) => {
        if (h[j] > 0 && biome[j] !== B.CALDERA) { biome[j] = B.CANYON; h[j] = Math.max(0.08, h[j] - (1 - t) * 0.12); }
      });
    }
    const mid = cells[cells.length >> 1];
    canyons.push({ cx: mid % GW, cy: (mid / GW) | 0, i: mid, type: 'canyon', length: cells.length * CELL });
  };
  for (const o of canyonCand) {
    if (canyons.length >= 4) break;
    const cells = o.hi.slice(0, 22);
    const mid = cells[cells.length >> 1];
    if (farFrom(canyons, mid % GW, (mid / GW) | 0, 30)) carve(cells);
  }
  if (!canyons.length) {
    const s = pickCells((i) => h[i] > 0.2 && h[i] < 0.6, 1, 10, [])[0];
    if (s) {
      const cells = [];
      let x = s.cx, y = s.cy, ang = rng.range(0, 6.28);
      for (let k = 0; k < 18; k++) {
        const xi = Math.round(x), yi = Math.round(y);
        if (xi < 1 || yi < 1 || xi >= GW - 1 || yi >= GH - 1 || h[yi * GW + xi] <= 0) break;
        cells.push(yi * GW + xi); ang += rng.range(-0.5, 0.5); x += Math.cos(ang); y += Math.sin(ang);
      }
      if (cells.length > 3) carve(cells);
    }
  }
  features.push(...canyons);
  const isles = nexus.filter((n) => ocean[n.i]).concat(rng.sample(nexus.filter((n) => !ocean[n.i]), 2));
  for (const n of isles.slice(0, 4)) features.push({ ...n, type: 'floating_isle' });

  // ---- coast field and final arrays ----------------------------------------
  const coast = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const v = h[i];
    coast[i] = v >= 0 ? clamp(COAST_GAP + v * 0.14, COAST_GAP + 0.001, 0.07) : -clamp(COAST_GAP + (-v - 0.045) * 0.3, COAST_GAP + 0.001, 0.072);
    if (lake[i]) coast[i] = -(COAST_GAP + 0.001 + hash01(i % GW, (i / GW) | 0, 77) * 0.03);
  }
  // distance to shore (cells) for water depth tinting
  const shoreDist = distanceField((i) => h[i] >= 0, 400);
  const landmass = components((i) => h[i] >= 0);

  return {
    seed, h, coast, temp, moist, biome, baseBiome: Uint8Array.from(biome), river, rivers, lake, ocean, parent, acc, ley, leyLines,
    nexus, volcanoes, features, ridges, shoreDist, dRiver, landmass,
    dOcean: distanceField((i) => ocean[i] === 1, 400),
    noiseLat: makeNoiseLattice(Number.isFinite(+seed) ? +seed >>> 0 : 1),
    isWater: (i) => isWaterBiome(biome[i]),
  };
}
