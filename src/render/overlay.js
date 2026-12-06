// Everything inked over the land: routes, names, symbols, clusters, scale and compass.
import { GW, GH, N, CELL } from '../gen/constants.js';
import { RESOURCES } from '../gen/features.js';
import { tierName } from '../sim/defs.js';
import { sprite, settlementSpec, eventSpec, resourceSpec, poiSpec } from './icons.js';
import { townLayout, townRadius, microFeatures } from './detail.js';
import { cover } from '../sim/frontiers.js';
import { allMages, mageName } from '../sim/mages.js';
import { createRouter } from './routes.js';

export const ICON_GROUPS = [
  ['capitals', 'Capitals'], ['cities', 'Cities'], ['towns', 'Towns'], ['forts', 'Forts'], ['posts', 'Frontier posts'], ['villages', 'Villages & hamlets'], ['ruins', 'Ruins'],
  ['wonders', 'Wonders'], ['beasts', 'Legendary beasts'], ['dens', 'Monster dens'], ['magic', 'Magical places'], ['nature', 'Peaks, waters & landforms'],
  ['landmarks', 'Local landmarks'], ['resources', 'Minerals & resources'], ['mana', 'Mana nodes'], ['mages', 'Mages'], ['bands', 'Bandits, pirates & companies'], ['events', 'Event markers'],
];
export const LAYERS = [['union', 'Hubs & cut-off places'], ['patrols', 'Patrols'], ['labels', 'Place names'], ['realmNames', 'Realm names'], ['borders', 'Borders'], ['roads', 'Roads & trails'], ['sea', 'Ship lanes'], ['trade', 'Trade routes'], ['ley', 'Ley lines'], ['art', 'Terrain symbols'], ['rhumb', 'Compass & rhumb lines'], ['garrisons', 'Garrison counts']];
export const LAYERS_OFF = new Set(['garrisons', 'trade', 'patrols', 'union']); // shown only when asked for

// widest view (km) at which each kind of marker appears
export const TIER_VIEW = { global: Infinity, city: 3200, town: 1600, ruin: 1200, village: 800, hamlet: 320, local: 80, micro: 12 };

const SERIF = '"IM Fell English", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
const CAPS = '"Cinzel", "Trajan Pro", "Palatino Linotype", Georgia, serif';
const MAGIC = new Set(['floating_isle', 'ley_rift', 'crystal_cavern', 'petrified_grove', 'ley_nexus', 'ancient_tree']);

const dark = (hex, k = 0.5) => { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) * k) | 0},${(((n >> 8) & 255) * k) | 0},${((n & 255) * k) | 0})`; };

export function createOverlay(canvas) {
  const g = canvas.getContext('2d');
  let world = null, feat = null, router = null;
  let staticItems = [], dynItems = [], dynKey = '', routes = [], routeKey = '', realmSpots = [], wilds = [], spotKey = '';
  let hits = [];
  // for tooltips: the lines drawn this frame (screen pixels) and lettering that explains itself
  let lines = [], notes = [];
  const trace2 = (id, pts, reach = 6) => lines.push({ id, pts, reach });
  const ring = (cx, cy, r, n = 48) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);

  function setWorld(w, f) {
    world = w; feat = f; router = createRouter(w);
    dynKey = routeKey = spotKey = '';
    staticItems = [];
    for (const p of f.pois) {
      const volcanic = p.type === 'volcano' || p.type === 'caldera';
      const magic = MAGIC.has(p.type);
      const group = p.local ? 'landmarks' : magic ? 'magic' : 'nature';
      const maxV = p.local ? TIER_VIEW.local : (p.major && (magic || volcanic)) || volcanic ? TIER_VIEW.city : p.type === 'peak' ? (p.major ? TIER_VIEW.town : TIER_VIEW.village) : magic ? TIER_VIEW.ruin : TIER_VIEW.hamlet;
      const prio = p.local ? 15 : volcanic ? 62 : magic ? 60 : p.type === 'peak' ? 42 : 22;
      staticItems.push({ kind: 'poi', id: p.id, ref: p, x: p.x, y: p.y, group, maxV, prio, size: p.local ? 20 : p.major ? 28 : 23, spec: poiSpec(p), name: p.name });
    }
  }

  function buildDynamic(sim, opts) {
    const picked = opts.selected?.kind === 'event' ? opts.selected.id : -1;
    const key = `${sim.year}|${sim.version.places}|${sim.events.length}|${opts.eventYears}|${[...opts.eventCats].join()}|${picked}`;
    if (key === dynKey) return;
    dynKey = key;
    dynItems = [];
    // the sixteen mightiest realms, and the foremost realm of every people, count as major
    const ranked = sim.aliveRealms().slice().sort((a, b) => b.population - a.population);
    const major = new Set();
    const peoples = new Set();
    ranked.forEach((r, i) => { if (i < 16 || !peoples.has(r.race)) major.add(r.capital); peoples.add(r.race); });
    for (const s of sim.settlements) {
      if (s.state === 'gone') continue;
      const ruin = s.state === 'ruin';
      const group = ruin ? 'ruins' : s.capital ? 'capitals' : s.type === 'fort' ? 'forts' : s.type === 'post' ? 'posts' : s.tier === 3 ? 'cities' : s.tier === 2 ? 'towns' : 'villages';
      const maxV = ruin ? TIER_VIEW.ruin : s.capital ? (major.has(s.id) ? Infinity : TIER_VIEW.city) : s.tier === 3 ? TIER_VIEW.city : s.type === 'fort' || s.type === 'post' || s.tier === 2 ? TIER_VIEW.town : s.tier === 1 ? TIER_VIEW.village : TIER_VIEW.hamlet;
      const prio = ruin ? 30 : s.capital ? 100 + Math.log10(10 + s.pop) : s.tier === 3 ? 80 + Math.log10(s.pop) : s.tier === 2 ? 56 : s.type === 'fort' ? 50 : s.type === 'post' ? 46 : s.tier === 1 ? 40 : 25;
      const size = ruin ? 26 : s.capital ? 38 : s.tier === 3 ? 34 : s.tier === 2 || s.type === 'fort' ? 29 : s.type === 'post' ? 28 : s.tier === 1 ? 25 : 21;
      dynItems.push({ kind: 'settlement', id: s.id, ref: s, x: s.x, y: s.y, group, maxV, prio, size, spec: settlementSpec(s, null, sim), name: s.name });
    }
    for (const w of sim.wonders) {
      if (!w.alive) continue;
      const s = sim.settlements[w.settlement];
      const R = townRadius(s);
      dynItems.push({ kind: 'wonder', id: w.id, ref: w, x: s.x + R * 0.5, y: s.y - R * 0.35, anchor: s, group: 'wonders', maxV: Infinity, prio: 96, size: 27, spec: { t: 'badge', sym: 'wonder', ring: '#c99a1e' }, name: w.name });
    }
    // mages stand beside the town where they are staying
    const lodged = new Map();
    for (const c of allMages(sim)) {
      const s = sim.settlements[c.mage.at];
      if (!s || s.state !== 'alive') continue;
      const n = lodged.get(s.id) || 0; lodged.set(s.id, n + 1);
      const R = townRadius(s), great = c.mage.great;
      dynItems.push({ kind: 'mage', id: c.id, ref: c, x: s.x - R * (0.55 + n * 0.45), y: s.y - R * 0.45, anchor: s, group: 'mages', maxV: great ? Infinity : TIER_VIEW.town, prio: great ? 93 : 33, size: great ? 27 : 20, spec: { t: 'badge', sym: 'wand', ring: great ? '#c99a1e' : '#6b2f9c', tint: '#7c3aa8' }, name: mageName(c) });
    }
    for (const b of sim.bands || []) {
      if (b.state !== 'active') continue;
      const tint = { bandit: '#7a4a2a', pirate: '#2a4a6a', company: '#8a6a1a' }[b.kind];
      dynItems.push({ kind: 'band', id: b.id, ref: b, x: b.x, y: b.y, group: 'bands', maxV: b.rank >= 1 || b.holds != null ? TIER_VIEW.city : TIER_VIEW.village, prio: 40 + b.rank * 10, size: 24, spec: { t: 'badge', sym: { bandit: 'mask', pirate: 'skull', company: 'swords' }[b.kind], ring: tint, tint }, name: b.name });
    }
    for (const b of sim.beasts) if (b.alive) dynItems.push({ kind: 'beast', id: b.id, ref: b, x: b.x, y: b.y, group: 'beasts', maxV: Infinity, prio: 92, size: 36, spec: { t: 'badge', sym: b.kind, ring: '#8a1f14', tint: { dragon: '#b32a1a', frostwyrm: '#3f86b8', kraken: '#5a3a8a', behemoth: '#6a4a2a', tyrant: '#b07a2a', hydra: '#3f7a4a', wolf: '#5a6a7a', lion: '#b08a2a', phoenix: '#d2601a', roc: '#7a5a3a', sphinx: '#b89a5a', fox: '#c0702a', warden: '#2f6a3a', stormbird: '#4a5a9a', nian: '#a02a3a', horror: '#3a5a6a' }[b.kind] }, name: b.name });
    for (const f of sim.demon?.sovereign?.fronts || []) dynItems.push({ kind: 'camp', id: f.id, ref: f, x: f.camp?.x ?? f.x, y: f.camp?.y ?? f.y, group: 'beasts', maxV: Infinity, prio: 60, size: 26, spec: { t: 'badge', sym: 'den', ring: '#6b1030', tint: '#6b1030' }, name: f.state === 'marching' ? `Host of ${f.general.name}` : `Camp of ${f.general.name}` });
    // the sovereign's castle, standing or in ruins
    for (const S of [...(sim.demon?.reigns || []), ...(sim.demon?.sovereign ? [sim.demon.sovereign] : [])]) {
      const C = S.castle;
      if (!C || C.owner !== S.id) continue;
      if (C.ruin && sim.demon.sovereign?.castle?.cell === C.cell) continue;
      const tint = C.ruin ? '#6a625c' : C.done != null ? '#4a0a3a' : '#8a5a7a';
      dynItems.push({ kind: 'castle', id: S.id, ref: C, x: C.x, y: C.y, group: 'beasts', maxV: Infinity, prio: C.ruin ? 35 : 95, size: C.ruin ? 24 : 36, spec: { t: 'badge', sym: 'castle', ring: tint, tint }, name: `${C.ruin ? 'Ruined ' : ''}${C.kind}${C.done == null && !C.ruin ? ' (building)' : ''}` });
    }
    if (sim.demon?.sovereign) { const S = sim.demon.sovereign; dynItems.push({ kind: 'sovereign', id: S.id, ref: S, x: S.x, y: S.y, group: 'beasts', maxV: Infinity, prio: 99, size: 40, spec: { t: 'badge', sym: 'skull', ring: '#6b1030', tint: '#6b1030' }, name: `${S.name} ${S.by}` }); }
    for (const d of sim.dens) if (d.alive) dynItems.push({ kind: 'den', id: d.id, ref: d, x: d.x, y: d.y, group: 'dens', maxV: TIER_VIEW.village, prio: 28, size: 22, spec: { t: 'badge', sym: 'den', ring: '#7a2a1a' }, name: `${d.species.name} (${d.name})` });
    for (const r of feat.resources) {
      if (r.amount <= 0) continue;
      const mana = r.kind === 'mana';
      dynItems.push({ kind: 'resource', id: r.id, ref: r, x: r.x, y: r.y, group: mana ? 'mana' : 'resources', maxV: TIER_VIEW.village, prio: mana ? 27 : 20, size: 20, spec: resourceSpec(r), name: r.vein || RESOURCES[r.kind].name });
    }
    const from = sim.year - opts.eventYears + 1;
    const shown = [];
    for (let i = sim.events.length - 1; i >= 0; i--) {
      const e = sim.events[i];
      if (e.year < from) break;
      if (e.x != null && opts.eventCats.has(e.cat)) shown.push(e);
    }
    const chosen = sim.events[picked];
    if (chosen && chosen.x != null && !shown.includes(chosen)) shown.push(chosen); // an older entry opened from the chronicle
    for (const e of shown) {
      const i = e.id;
      const big = e.importance >= 4;
      dynItems.push({ kind: 'event', id: e.id, ref: e, x: e.x, y: e.y, group: 'events', maxV: big ? Infinity : e.importance >= 2 ? TIER_VIEW.town : TIER_VIEW.village, prio: big ? 84 + e.importance + i / 1e7 : 43 + e.importance * 2 + i / 1e7, size: big ? 28 : 23, spec: eventSpec(e), name: e.title, event: true });
    }
  }

  function buildSpots(sim) {
    const key = `${sim.year >> 1}|${sim.aliveRealms().length}`;
    if (key === spotKey) return;
    spotKey = key;
    const sx = new Float64Array(sim.realms.length), sy = new Float64Array(sim.realms.length), n = new Float64Array(sim.realms.length);
    for (let i = 0; i < N; i += 1) { const o = sim.owner[i]; if (o >= 0) { sx[o] += i % GW; sy[o] += (i / GW) | 0; n[o]++; } }
    realmSpots = [];
    for (const r of sim.aliveRealms()) {
      if (!n[r.id]) continue;
      let x = sx[r.id] / n[r.id], y = sy[r.id] / n[r.id];
      if (sim.owner[Math.round(y) * GW + Math.round(x)] !== r.id) { const c = sim.capital(r); if (!c) continue; x = c.x / CELL; y = c.y / CELL + 3; }
      realmSpots.push({ r, x: x * CELL, y: y * CELL, size: Math.sqrt(n[r.id]) * CELL });
    }
    realmSpots.sort((a, b) => b.size - a.size);
    wilds = [];
    const BW = 26;
    for (let by = 0; by < GH; by += BW) for (let bx = 0; bx < GW; bx += BW) {
      let bad = 0, total = 0, mx = 0, my = 0;
      for (let y = by; y < Math.min(GH, by + BW); y++) for (let x = bx; x < Math.min(GW, bx + BW); x++) {
        const i = y * GW + x;
        total++;
        if (world.h[i] > 0 && sim.owner[i] < 0 && sim.danger[i] > 0.5) { bad++; mx += x; my += y; }
      }
      if (bad > total * 0.3) wilds.push({ x: (mx / bad) * CELL, y: (my / bad) * CELL, size: Math.sqrt(bad) * CELL });
    }
    wilds.sort((a, b) => b.size - a.size);
    const picked = [];
    for (const w of wilds) if (picked.every((p) => Math.hypot(p.x - w.x, p.y - w.y) > 420)) picked.push(w);
    wilds = picked.slice(0, 14);
  }

  // ---- frame -------------------------------------------------------------------
  // the finished picture without the pulsing rings, so a frame that only moves the rings is one copy and two arcs
  let base = null, baseInfo = null, ringAt = null;
  function rings(X, Y, time) {
    const t = (time / 1000) % 1.4 / 1.4;
    for (const k of [t, (t + 0.5) % 1]) { g.beginPath(); g.arc(X, Y, 16 + k * 30, 0, 7); g.strokeStyle = `rgba(190,34,16,${0.9 * (1 - k)})`; g.lineWidth = 3; g.stroke(); }
  }
  function draw(sim, view, W, H, dpr, opts) {
    if (opts.inkOnly && base && baseInfo && base.width === canvas.width && base.height === canvas.height) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(base, 0, 0);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (ringAt) rings(ringAt[0], ringAt[1], opts.time);
      return baseInfo;
    }
    ringAt = null;
    buildDynamic(sim, opts);
    buildSpots(sim);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round'; g.lineCap = 'round';
    hits = []; lines = []; notes = [];
    const kpp = view.kpp, V = W * kpp;
    const sx = (x) => (x - view.x) / kpp + W / 2, sy = (y) => (y - view.y) / kpp + H / 2;
    const inView = (x, y, m = 60) => { const X = sx(x), Y = sy(y); return X > -m && Y > -m && X < W + m && Y < H + m; };
    const { layers, groups, style } = opts;
    const night = style === 'midnight';
    const ink = night ? '#e8f1f0' : '#2d2216', halo = night ? 'rgba(5,10,18,0.85)' : 'rgba(245,234,204,0.86)';
    const boxes = [];
    const free = (x0, y0, x1, y1) => !boxes.some((b) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]);
    const claim = (x0, y0, x1, y1) => boxes.push([x0, y0, x1, y1]);
    const viewBox = [view.x - (W / 2) * kpp, view.y - (H / 2) * kpp, view.x + (W / 2) * kpp, view.y + (H / 2) * kpp];

    // ley lines
    if (layers.ley) {
      g.save();
      const names = new Map((sim.cosmos?.lines || []).map((l) => [l.i, l.name]));
      for (const [li, pts] of world.leyLines.entries()) {
        trace2('line-ley', pts.map(([x, y]) => [sx(x), sy(y)]));
        g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(sx(x), sy(y)) : g.moveTo(sx(x), sy(y))));
        g.strokeStyle = 'rgba(176,96,230,0.2)'; g.lineWidth = 7; g.stroke();
        g.strokeStyle = night ? 'rgba(208,160,255,0.75)' : 'rgba(110,48,170,0.6)'; g.lineWidth = 1.3; g.setLineDash([2, 6]); g.stroke(); g.setLineDash([]);
        // the myth names its great lines
        const nm = names.get(li);
        if (nm && V < 5200 && pts.length > 3) {
          const a = pts[Math.floor(pts.length * 0.45)], b = pts[Math.floor(pts.length * 0.55)];
          const X = sx((a[0] + b[0]) / 2), Y = sy((a[1] + b[1]) / 2);
          if (X > 20 && Y > 20 && X < W - 20 && Y < H - 20) {
            let ang = Math.atan2(sy(b[1]) - sy(a[1]), sx(b[0]) - sx(a[0])); if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
            g.save(); g.translate(X, Y); g.rotate(ang); g.font = `italic 600 12px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
            g.lineWidth = 3; g.strokeStyle = halo; g.strokeText(nm, 0, -3); g.fillStyle = night ? '#e2c6ff' : '#4d1f80'; g.fillText(nm, 0, -3); g.restore();
          }
        }
      }
      g.restore();
    }

    // town layouts (before routes so roads run up to their gates)
    const showTown = new Set();
    if (V < 90) {
      for (const s of sim.settlements) {
        if (s.state === 'gone') continue;
        const R = townRadius(s);
        if (R / kpp < 24 || !inView(s.x, s.y, (R * 2.4) / kpp)) continue;
        showTown.add(s.id);
      }
    }

    // roads, trails and ship lanes
    if ((layers.roads || layers.sea) && V < 4200) {
      const key = `${sim.year >> 2}|${world.seed}`;
      if (key !== routeKey) { routeKey = key; routes = router.build(sim); }
      for (const r of routes) {
        if (r.kind === 'sea' ? !layers.sea : !layers.roads) continue;
        if (r.kind === 'road' && V > 2300) continue;
        if (r.kind === 'trail' && V > 800) continue;
        if (r.maxX < viewBox[0] || r.minX > viewBox[2] || r.maxY < viewBox[1] || r.minY > viewBox[3]) continue;
        g.beginPath();
        const p = r.pts;
        trace2(`line-${r.kind}`, p.map(([x, y]) => [sx(x), sy(y)]));
        g.moveTo(sx(p[0][0]), sy(p[0][1]));
        for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(sx(p[i][0]), sy(p[i][1]), sx((p[i][0] + p[i + 1][0]) / 2), sy((p[i][1] + p[i + 1][1]) / 2));
        g.lineTo(sx(p[p.length - 1][0]), sy(p[p.length - 1][1]));
        if (r.kind === 'sea') { g.strokeStyle = night ? 'rgba(150,210,230,0.55)' : 'rgba(28,62,78,0.5)'; g.lineWidth = 1.3; g.setLineDash([9, 6]); g.stroke(); }
        else {
          const wide = Math.min(16, 0.014 / kpp);
          if (wide > 2.6) {
            g.setLineDash([]); g.strokeStyle = 'rgba(80,55,30,0.75)'; g.lineWidth = wide + 2; g.stroke();
            g.strokeStyle = r.kind === 'road' ? '#d9c49a' : '#bda67c'; g.lineWidth = wide * (r.kind === 'road' ? 1 : 0.7); g.stroke();
          } else {
            g.strokeStyle = night ? 'rgba(232,214,170,0.7)' : 'rgba(84,52,24,0.75)'; g.lineWidth = r.kind === 'road' ? 1.7 : 1.1; g.setLineDash(r.kind === 'road' ? [6, 3] : [1.5, 3.5]); g.stroke();
          }
        }
        g.setLineDash([]);
      }
    }

    // trade routes between realms: the thicker the band, the more goods it carried last year
    if (layers.trade && sim.routes) {
      g.lineCap = 'round';
      for (const r of sim.routes) {
        if (!(r.value > 0)) continue;
        const p = r.path;
        let lo = 1e9, hi = -1e9, lo2 = 1e9, hi2 = -1e9;
        for (const [x, y] of p) { lo = Math.min(lo, x); hi = Math.max(hi, x); lo2 = Math.min(lo2, y); hi2 = Math.max(hi2, y); }
        if (hi < viewBox[0] || lo > viewBox[2] || hi2 < viewBox[1] || lo2 > viewBox[3]) continue;
        g.beginPath();
        g.moveTo(sx(p[0][0]), sy(p[0][1]));
        for (let i = 1; i < p.length; i++) g.lineTo(sx(p[i][0]), sy(p[i][1]));
        trace2('line-trade', p.map(([x, y]) => [sx(x), sy(y)]), 7);
        g.strokeStyle = night ? 'rgba(90,210,222,0.7)' : 'rgba(15,123,138,0.62)';
        g.lineWidth = 1.6 + Math.min(7, r.value / 90);
        g.setLineDash(r.mode === 'sea' ? [10, 6] : []);
        g.stroke();
      }
      g.setLineDash([]); g.lineCap = 'butt';
    }

    for (const id of showTown) drawTown(sim, sim.settlements[id], view, sx, sy, kpp, W, H);

    // ---- markers: tiers, priority and clustering ---------------------------------
    const sel = opts.selected;
    const list = [];
    const consider = (it) => {
      const chosen = sel && sel.kind === it.kind && sel.id === it.id;
      if (!chosen) {
        if (!groups.has(it.group) || V > it.maxV) return;
        if (it.kind === 'settlement' && showTown.has(it.id)) return;
        if ((it.kind === 'wonder' || it.kind === 'mage') && showTown.has(it.anchor.id)) return;
      }
      if (!inView(it.x, it.y, 30)) return;
      list.push(chosen ? { ...it, prio: 1000, chosen: true } : it);
    };
    staticItems.forEach(consider);
    dynItems.forEach(consider);
    list.sort((a, b) => b.prio - a.prio);
    const cellPx = 44, grid = new Map(), placed = [];
    for (const it of list) {
      const X = sx(it.x), Y = sy(it.y), r = it.size * 0.42;
      const gx = Math.floor(X / cellPx), gy = Math.floor(Y / cellPx);
      let host = null;
      for (let dy = -1; dy <= 1 && !host; dy++) for (let dx = -1; dx <= 1 && !host; dx++) {
        for (const o of grid.get(`${gx + dx},${gy + dy}`) || []) if (Math.hypot(o.X - X, o.Y - Y) < (o.r + r) * 0.98) { host = o; break; }
      }
      if (host) { host.members.push(it); continue; }
      const node = { it, X, Y, r, members: [it] };
      const key = `${gx},${gy}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(node);
      placed.push(node);
    }
    // keep names and region lettering off the major symbols
    for (const n of placed) claim(n.X - n.r, n.Y - n.r, n.X + n.r, n.Y + n.r);

    // region lettering
    const text = (str, x, y, font, color, haloColor, haloW = 3) => {
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (haloColor) { g.strokeStyle = haloColor; g.lineWidth = haloW; g.strokeText(str, x, y); }
      g.fillStyle = color; g.fillText(str, x, y);
    };
    const arcText = (str, x, y, angle, size, spacing, color, haloColor, font, bend = 0.16) => {
      g.font = font;
      const widths = [...str].map((ch) => g.measureText(ch).width + spacing);
      const total = widths.reduce((a, b) => a + b, 0) - spacing;
      const ext = Math.abs(Math.cos(angle)) * total / 2 + size, eyt = Math.abs(Math.sin(angle)) * total / 2 + size;
      if (!free(x - ext, y - eyt * 0.7, x + ext, y + eyt * 0.7)) return false;
      claim(x - ext * 0.92, y - eyt * 0.6, x + ext * 0.92, y + eyt * 0.6);
      g.save(); g.translate(x, y); g.rotate(angle); g.textAlign = 'center'; g.textBaseline = 'middle';
      let run = -total / 2;
      [...str].forEach((ch, i) => {
        const mid = run + (widths[i] - spacing) / 2;
        run += widths[i];
        const t = total ? mid / (total / 2 || 1) : 0;
        g.save(); g.translate(mid, t * t * total * bend * 0.25); g.rotate(t * bend);
        g.strokeStyle = haloColor; g.lineWidth = 3; g.strokeText(ch, 0, 0); g.fillStyle = color; g.fillText(ch, 0, 0);
        g.restore();
      });
      g.restore();
      return true;
    };

    if (layers.realmNames && V > 260 && V < 6500) {
      for (const spot of realmSpots) {
        const px = spot.size / kpp;
        if (px < 52 || px > W * 2.2 || !inView(spot.x, spot.y, 100)) continue;
        const name = spot.r.name.toUpperCase();
        const size = Math.max(10, Math.min(21, (px / name.length) * 1.15));
        const color = night ? '#fff2d8' : dark(spot.r.color, 0.42);
        const font = `700 ${size}px ${CAPS}`;
        g.globalAlpha = 0.92;
        for (const off of [0, 24, -24, 42]) if (arcText(name, sx(spot.x), sy(spot.y) + off, 0, size, size * 0.12, color, halo, font, 0.12)) { hits.push({ x: sx(spot.x), y: sy(spot.y) + off, w: Math.min(260, name.length * size * 0.75), h: size + 8, item: { kind: 'realm', id: spot.r.id, ref: spot.r, x: spot.x, y: spot.y } }); break; }
        g.globalAlpha = 1;
      }
    }

    if (layers.labels) {
      const order = { continent: 0, ocean: 1, range: 2 };
      for (const r of [...feat.regions].sort((a, b) => (order[a.type] ?? 3) - (order[b.type] ?? 3) || b.size - a.size)) {
        const px = r.len / kpp;
        if (px < 74 || px > W * (r.type === 'continent' || r.type === 'ocean' ? 3.2 : 2) || !inView(r.x, r.y, 120)) continue;
        if (r.type === 'continent' && V < 900) continue;
        const sea = r.type === 'ocean' || r.type === 'lake' || r.type === 'reef';
        const size = Math.max(10.5, Math.min(sea ? 26 : r.type === 'continent' ? 28 : 18, (px / r.name.length) * 0.95));
        const big = r.type === 'continent' || r.type === 'ocean';
        const font = `${big ? '600' : 'italic 400'} ${size}px ${big ? CAPS : SERIF}`;
        g.globalAlpha = r.type === 'continent' ? 0.62 : 0.88;
        const wide = Math.min(px, r.name.length * size * (big ? 0.95 : 0.55));
        if (arcText(big ? r.name.toUpperCase() : r.name, sx(r.x), sy(r.y), r.angle || 0, size, size * (big ? 0.34 : 0.1), sea ? (style === 'parchment' ? '#3f3420' : '#eef8f4') : ink, sea ? (style === 'parchment' ? 'rgba(226,214,170,0.7)' : 'rgba(18,48,62,0.62)') : halo, font)) notes.push({ x: sx(r.x), y: sy(r.y), w: wide * Math.max(0.4, Math.abs(Math.cos(r.angle || 0))), h: Math.max(size + 8, wide * Math.abs(Math.sin(r.angle || 0))), region: r });
        g.globalAlpha = 1;
      }
      if (V > 220 && V < 3600) for (const w of wilds) {
        if (w.size / kpp < 46 || !inView(w.x, w.y)) continue;
        const size = Math.max(10, Math.min(15, w.size / kpp / 9));
        if (arcText('Uncharted Wilds', sx(w.x), sy(w.y), -0.06, size, 1.5, night ? '#ffb4a0' : '#7a1f12', halo, `italic 700 ${size}px ${SERIF}`, 0.1)) notes.push({ x: sx(w.x), y: sy(w.y), w: size * 8, h: size + 8, id: 'wilds' });
      }
    }

    // the road an army, fleet or embassy took
    if (sel && opts.route && opts.route.length > 1) {
      const pts = opts.route.map(([x, y]) => [sx(x), sy(y)]);
      const trace = () => {
        g.beginPath(); g.moveTo(...pts[0]);
        for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        g.lineTo(...pts[pts.length - 1]);
      };
      g.lineCap = 'round'; g.lineJoin = 'round';
      trace(); g.strokeStyle = halo; g.lineWidth = 6.5; g.stroke();
      trace(); g.setLineDash([9, 7]); g.strokeStyle = night ? '#ff8f70' : '#a8271c'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
      const end = pts[pts.length - 1];
      trace2('line-route', pts, 8);
      let k = pts.length - 2; while (k > 0 && Math.hypot(end[0] - pts[k][0], end[1] - pts[k][1]) < 14) k--;
      const a = Math.atan2(end[1] - pts[k][1], end[0] - pts[k][0]);
      g.beginPath(); g.moveTo(...end); g.lineTo(end[0] - 15 * Math.cos(a - 0.45), end[1] - 15 * Math.sin(a - 0.45)); g.lineTo(end[0] - 15 * Math.cos(a + 0.45), end[1] - 15 * Math.sin(a + 0.45)); g.closePath(); g.fillStyle = night ? '#ff8f70' : '#a8271c'; g.fill();
      g.beginPath(); g.arc(pts[0][0], pts[0][1], 5, 0, 7); g.fill(); g.strokeStyle = halo; g.lineWidth = 1.5; g.stroke();
      g.lineCap = 'butt'; g.lineJoin = 'miter';
    }

    // a hero's road: solid on land, dashed over water, with a numbered stop wherever the hero stayed
    if (sel && opts.road) {
      const ink = night ? '#ffd35a' : '#8a5a00';
      const { stops, feats } = opts.road;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (let i = 1; i < stops.length; i++) {
        const pts = stops[i].path.map(([x, y]) => [sx(x), sy(y)]);
        const trace = () => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); };
        trace(); g.strokeStyle = halo; g.lineWidth = 6; g.stroke();
        trace(); g.setLineDash(stops[i].sea ? [3, 7] : []); g.strokeStyle = stops[i].retreat ? (night ? '#ff7a66' : '#a8271c') : ink; g.lineWidth = 2.6; g.stroke(); g.setLineDash([]);
        trace2('line-hero', pts, 8);
      }
      // a place visited more than once shows all its numbers together
      const at = new Map();
      stops.forEach((s, i) => { const k = `${s.x},${s.y}`; if (!at.has(k)) at.set(k, { s, nums: [], done: [] }); const o = at.get(k); o.nums.push(i + 1); o.done.push(...s.feats.map((n) => feats[n].text)); });
      g.font = `700 11px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const { s, nums, done } of at.values()) {
        const X = sx(s.x), Y = sy(s.y), label = nums.length > 3 ? `${nums.slice(0, 2).join('·')}…${nums[nums.length - 1]}` : nums.join('·');
        const w = Math.max(18, g.measureText(label).width + 10);
        g.beginPath(); g.roundRect(X - w / 2, Y - 9, w, 18, 9); g.fillStyle = ink; g.fill(); g.strokeStyle = halo; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = night ? '#241800' : '#fff8e6'; g.fillText(label, X, Y + 0.5);
        notes.push({ x: X, y: Y, w, h: 18, kind: 'herostop', name: s.name, feats: done });
      }
      g.lineCap = 'butt'; g.lineJoin = 'miter';
    }

    // selection halo
    if (sel && opts.selectedPos) {
      const X = sx(opts.selectedPos[0]), Y = sy(opts.selectedPos[1]);
      ringAt = [X, Y]; // the rings themselves are drawn last, over the finished picture
      if (opts.selectedRadius) trace2('line-range', ring(X, Y, opts.selectedRadius / kpp), 7);
      for (const [x, y] of opts.links || []) trace2('line-link', [[X, Y], [sx(x), sy(y)]], 6);
      if (opts.selectedRadius) { g.beginPath(); g.arc(X, Y, opts.selectedRadius / kpp, 0, 7); g.setLineDash([7, 6]); g.strokeStyle = 'rgba(150,30,14,0.75)'; g.lineWidth = 1.6; g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(180,40,20,0.07)'; g.fill(); }
      for (const [x, y] of opts.links || []) { g.beginPath(); g.moveTo(X, Y); g.lineTo(sx(x), sy(y)); g.setLineDash([4, 5]); g.strokeStyle = 'rgba(150,30,14,0.6)'; g.lineWidth = 1.4; g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(sx(x), sy(y), 5, 0, 7); g.fillStyle = '#a8271c'; g.fill(); }
    }

    // symbols, painted back to front
    for (const n of [...placed].sort((a, b) => (a.it.chosen - b.it.chosen) || (a.it.event ? 1 : 0) - (b.it.event ? 1 : 0) || a.Y - b.Y)) {
      const it = n.it;
      const size = it.size * (it.chosen ? 1.2 : 1);
      const img = sprite(it.spec, size, dpr);
      const lift = it.event ? size * 0.36 : 0;
      g.drawImage(img, Math.round((n.X - size / 2) * dpr) / dpr, Math.round((n.Y - size / 2 - lift) * dpr) / dpr, img.width / dpr, img.height / dpr);
      if (it.kind === 'settlement' && it.ref.state === 'alive' && sim.wars.length && it.ref.lastHarm?.year === sim.year && V < 1600) { g.drawImage(sprite({ t: 'sym', sym: 'camp' }, 13, dpr), n.X + size * 0.18, n.Y - size * 0.55, 13, 13); }
      hits.push({ x: n.X, y: n.Y - lift, w: Math.max(22, size * 0.9), h: Math.max(22, size * 0.9), item: it });
    }

    // soldiers on watch under each place, coloured by how well it is held
    const watch = (X, Y, s) => {
      const c = cover(s), label = Math.round(s.garrison).toLocaleString('en-US');
      g.font = `700 10px system-ui, sans-serif`;
      const w = g.measureText(label).width + 20, x = X - w / 2;
      claim(x, Y - 8, x + w, Y + 8);
      g.beginPath(); g.roundRect(x, Y - 7.5, w, 15, 4); g.fillStyle = c >= 0.85 ? '#2f5a34' : c >= 0.6 ? '#8a5a10' : '#8f2418'; g.fill(); g.strokeStyle = '#f5e8c4'; g.lineWidth = 1.2; g.stroke();
      // a small shield, notched when the place is short of soldiers
      g.beginPath(); g.moveTo(x + 4, Y - 4.5); g.lineTo(x + 12, Y - 4.5); g.lineTo(x + 12, Y); g.lineTo(x + 8, Y + 4.5); g.lineTo(x + 4, Y); g.closePath(); g.fillStyle = '#fff6de'; g.fill();
      if (c < 0.85) { g.beginPath(); g.moveTo(x + 8, Y - 4.5); g.lineTo(x + 6.6, Y - 1); g.lineTo(x + 9.4, Y + 0.5); g.lineTo(x + 8, Y + 4.5); g.strokeStyle = '#2c2117'; g.lineWidth = 1.2; g.stroke(); }
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff6de'; g.fillText(label, x + 15, Y + 0.5);
      notes.push({ x: X, y: Y, w, h: 17, item: { kind: 'watch', id: s.id, ref: s, x: s.x, y: s.y, name: s.name } });
    };
    if (layers.garrisons) for (const n of placed) {
      const s = n.it.ref;
      if (n.it.kind === 'settlement' && s.state === 'alive' && s.garrison != null && s.need) watch(n.X, n.Y + n.it.size / 2 + 5, s);
    }

    // places cut off from their realm, and hubs: a small tag under each
    if (layers.union) for (const n of placed) {
      const s = n.it.ref;
      if (n.it.kind !== 'settlement' || s.state !== 'alive' || !(s.detached >= 3 || s.hub)) continue;
      const word = s.detached >= 3 ? 'cut off' : 'hub', X = n.X, Y = n.Y + n.it.size / 2 + 6;
      g.font = '700 10px system-ui, sans-serif';
      const w = g.measureText(word).width + 12;
      claim(X - w / 2, Y - 8, X + w / 2, Y + 8);
      g.beginPath(); g.roundRect(X - w / 2, Y - 7.5, w, 15, 4); g.fillStyle = s.detached >= 3 ? '#8a3a2a' : '#7a5a1e'; g.fill(); g.strokeStyle = '#f5e8c8'; g.lineWidth = 1; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6de'; g.fillText(word, X, Y + 0.5);
      notes.push({ x: X, y: Y, w, h: 15, item: { kind: s.detached >= 3 ? 'detached' : 'hub', id: s.id, ref: s, x: s.x, y: s.y, name: s.name } });
    }

    // soldiers on patrol: a small green tag under each base
    if (layers.patrols) for (const n of placed) {
      const s = n.it.ref;
      if (n.it.kind === 'settlement' && s.state === 'alive' && s.patrolYear === sim.year) {
        const X = n.X, Y = n.Y + n.it.size / 2 + 6;
        g.font = '700 10px system-ui, sans-serif';
        const w = g.measureText('patrol').width + 12;
        claim(X - w / 2, Y - 8, X + w / 2, Y + 8);
        g.beginPath(); g.roundRect(X - w / 2, Y - 7.5, w, 15, 4); g.fillStyle = '#2f5a34'; g.fill(); g.strokeStyle = '#f5e8c8'; g.lineWidth = 1; g.stroke();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6de'; g.fillText('patrol', X, Y + 0.5);
        notes.push({ x: X, y: Y, w, h: 15, item: { kind: 'patrol', id: s.id, ref: s, x: s.x, y: s.y, name: s.name } });
      }
    }

    // names beside symbols
    if (layers.labels) {
      for (const n of placed) {
        const it = n.it;
        if (it.event && !it.chosen) continue;
        const s = it.ref;
        let size = 11, weight = '400', fam = SERIF;
        if (it.kind === 'settlement') {
          if (s.capital) { size = 13.5; weight = '700'; } else if (s.tier === 3) { size = 13; weight = '700'; } else if (s.tier === 2) size = 12; else if (s.state === 'ruin') { size = 10.5; weight = 'italic 400'; }
        } else if (it.kind === 'beast' || it.kind === 'sovereign' || it.kind === 'camp') { size = 12; weight = 'italic 700'; }
        else if (it.kind === 'poi') { if (V > (s.local ? 30 : 900) && !s.major && !it.chosen) continue; size = 11; weight = 'italic 400'; }
        else if (it.kind === 'resource' || it.kind === 'den') { if (V > 130 && !it.chosen) continue; size = 10.5; weight = 'italic 400'; }
        else if (it.kind === 'wonder') { if (V > 900 && !it.chosen) continue; weight = 'italic 700'; }
        else if (it.kind === 'mage') { if (V > 900 && !it.chosen) continue; weight = 'italic 700'; }
        const label = it.kind === 'settlement' && s.state === 'ruin' ? `Ruins of ${s.name}` : it.kind === 'den' ? it.ref.species.name : it.name;
        g.font = `${weight} ${size}px ${fam}`;
        const w = g.measureText(label).width + 4, h = size + 2, half = it.size / 2;
        const spots = [[n.X, n.Y + half + h * 0.4], [n.X, n.Y - half - h * 0.4], [n.X + half + w / 2, n.Y + 2], [n.X - half - w / 2, n.Y + 2]];
        const clear = ([x, y]) => free(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
        // the chosen place is always named, on open paper if there is any
        for (const [x, y] of it.chosen ? [spots.find(clear) || spots[1]] : spots) {
          if (!it.chosen && !clear([x, y])) continue;
          claim(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
          text(label, x, y, `${weight} ${size}px ${fam}`, it.kind === 'beast' || it.kind === 'sovereign' || it.kind === 'camp' ? (night ? '#ffb4a0' : '#7a150a') : ink, halo, 3.4);
          notes.push({ x, y, w, h: h + 2, item: it });
          break;
        }
      }
    }

    // cluster badges
    for (const n of placed) {
      if (n.members.length < 2) continue;
      const count = n.members.length - 1;
      const label = `+${count > 99 ? '99' : count}`;
      const x = n.X + n.it.size * 0.4, y = n.Y - n.it.size * 0.44 - (n.it.event ? n.it.size * 0.36 : 0);
      g.font = `700 10px system-ui, sans-serif`;
      const w = Math.max(17, g.measureText(label).width + 9);
      g.beginPath(); g.roundRect(x - w / 2, y - 8, w, 16, 8); g.fillStyle = '#2c2117'; g.fill(); g.strokeStyle = '#f5e8c4'; g.lineWidth = 1.5; g.stroke();
      text(label, x, y + 0.5, `700 10px system-ui, sans-serif`, '#fff6de', null);
      hits.push({ x, y, w: w + 6, h: 22, cluster: n.members, at: [n.it.x, n.it.y] });
    }

    // buildings and wayside places at the closest tiers
    for (const id of showTown) {
      const s = sim.settlements[id];
      const L = townLayout(world, sim, s);
      for (const b of L.notable) {
        if (!inView(b.x, b.y, 20)) continue;
        const px = b.size / kpp;
        if (px < 6 && b.sym !== 'wonder') continue;
        const X = sx(b.x), Y = sy(b.y), size = Math.max(18, Math.min(44, px * 1.4));
        if (!groups.has('landmarks') && b.sym !== 'wonder') continue;
        g.drawImage(sprite({ t: 'badge', sym: b.sym, ring: b.sym === 'wonder' ? '#c99a1e' : '#6b5636' }, size, dpr), X - size / 2, Y - size / 2, size, size);
        hits.push({ x: X, y: Y, w: size, h: size, item: { kind: 'building', id: b.id, ref: b, x: b.x, y: b.y, name: b.name } });
        if (layers.labels && V < 6) { const w = b.name.length * 6; if (free(X - w / 2, Y + size / 2, X + w / 2, Y + size / 2 + 13)) { claim(X - w / 2, Y + size / 2, X + w / 2, Y + size / 2 + 13); text(b.name, X, Y + size / 2 + 7, `italic 11.5px ${SERIF}`, ink, halo); } }
      }
      if (layers.labels) {
        const X = sx(s.x), Y = Math.max(24 + (opts.insets?.top || 0), sy(s.y - L.R * 1.15) - 10);
        const label = s.state === 'ruin' ? `Ruins of ${s.name}` : s.name;
        text(label, X, Y, `700 17px ${CAPS}`, ink, halo, 4);
        if (V < 40) text(s.state === 'ruin' ? 'abandoned' : `${tierName(s)} · ${Math.round(s.pop).toLocaleString('en-US')} souls · ${Math.round(s.garrison || 0).toLocaleString('en-US')} soldiers`, X, Y + 15, `italic 12px ${SERIF}`, ink, halo);
        hits.push({ x: X, y: Y + 6, w: 150, h: 30, item: { kind: 'settlement', id: s.id, ref: s, x: s.x, y: s.y, name: s.name } });
      }
    }
    if (V < TIER_VIEW.micro && groups.has('landmarks')) {
      for (const m of microFeatures(world, viewBox[0], viewBox[1], viewBox[2], viewBox[3])) {
        if (sim.settlements.some((s) => showTown.has(s.id) && Math.hypot(s.x - m.x, s.y - m.y) < townRadius(s) * 1.5)) continue;
        const X = sx(m.x), Y = sy(m.y), size = V < 3 ? 28 : 20;
        if (!free(X - size / 2, Y - size / 2, X + size / 2, Y + size / 2)) continue;
        claim(X - size / 2, Y - size / 2, X + size / 2, Y + size / 2);
        g.drawImage(sprite({ t: 'badge', sym: m.sym }, size, dpr), X - size / 2, Y - size / 2, size, size);
        hits.push({ x: X, y: Y, w: size, h: size, item: { kind: 'micro', id: m.id, ref: m, x: m.x, y: m.y, name: m.name } });
        if (layers.labels && V <= 5.5) text(m.name, X, Y + size / 2 + 8, `italic 11px ${SERIF}`, ink, halo);
      }
    }

    if (layers.rhumb) compass(opts.insets, W, H, night);
    scaleBar(opts.insets, kpp, W, H, ink, halo);
    if (!base) base = document.createElement('canvas');
    if (base.width !== canvas.width || base.height !== canvas.height) { base.width = canvas.width; base.height = canvas.height; }
    const bg = base.getContext('2d');
    bg.clearRect(0, 0, base.width, base.height);
    bg.drawImage(canvas, 0, 0);
    if (ringAt) rings(ringAt[0], ringAt[1], opts.time);
    return (baseInfo = { towns: showTown.size, markers: placed.length });
  }

  function drawTown(sim, s, view, sx, sy, kpp, W, H) {
    const L = townLayout(world, sim, s);
    const path = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(sx(x), sy(y)) : g.moveTo(sx(x), sy(y)))); };
    const px = (km) => km / kpp;
    for (const f of L.fields) {
      const X = sx(f.x), Y = sy(f.y), w = px(f.w), h = px(f.h);
      if (X < -w || Y < -w || X > W + w || Y > H + w || w < 3) continue;
      g.save(); g.translate(X, Y); g.rotate(f.a);
      g.fillStyle = f.c; g.globalAlpha = 0.82; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(90,70,30,0.65)'; g.lineWidth = 1; g.strokeRect(-w / 2, -h / 2, w, h);
      if (w > 24) { g.beginPath(); for (let y = -h / 2 + 4; y < h / 2; y += Math.max(4, h / 10)) { g.moveTo(-w / 2 + 2, y); g.lineTo(w / 2 - 2, y); } g.strokeStyle = 'rgba(110,86,36,0.35)'; g.stroke(); }
      g.restore();
    }
    // trodden ground
    const cx = sx(s.x), cy = sy(s.y);
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, px(L.R * 1.2));
    const earth = s.race === 'merfolk' ? (s.state === 'ruin' ? '112,148,148' : '190,226,214') : s.state === 'ruin' ? '120,108,92' : s.race === 'undead' ? '60,48,70' : '203,178,132';
    grad.addColorStop(0, `rgba(${earth},0.8)`); grad.addColorStop(0.75, `rgba(${earth},0.55)`); grad.addColorStop(1, `rgba(${earth},0)`);
    g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, px(L.R * 1.2), 0, 7); g.fill();
    g.globalAlpha = s.state === 'ruin' ? 0.4 : 1;
    for (const st of L.streets) {
      path(st);
      g.strokeStyle = 'rgba(92,66,38,0.7)'; g.lineWidth = Math.max(1.2, px(0.011)) + 1.4; g.stroke();
      g.strokeStyle = '#e6d6ae'; g.lineWidth = Math.max(1, px(0.011)); g.stroke();
    }
    g.globalAlpha = 1;
    for (const b of L.buildings) {
      const X = sx(b.x), Y = sy(b.y), w = px(b.w), h = px(b.h);
      if (X < -w || Y < -w || X > W + w || Y > H + w) continue;
      if (w < 1.6) { g.fillStyle = b.broken ? '#6e655a' : b.c; g.fillRect(X - 1, Y - 1, 2, 2); continue; }
      g.save(); g.translate(X, Y);
      g.fillStyle = 'rgba(30,20,10,0.3)';
      if (b.round) { g.beginPath(); g.arc(w * 0.12, w * 0.14, w * 0.5, 0, 7); g.fill(); } else { g.rotate(b.a); g.fillRect(-w / 2 + w * 0.12, -h / 2 + h * 0.18, w, h); }
      g.strokeStyle = '#33261a'; g.lineWidth = Math.min(1.8, Math.max(0.6, w * 0.06));
      if (b.broken) {
        g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w * 0.1, -h / 2); g.lineTo(-w * 0.05, 0); g.lineTo(w / 2, h * 0.2); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); g.fillStyle = '#9c917f'; g.fill(); g.stroke();
      } else if (b.round) {
        g.beginPath(); g.arc(0, 0, w * 0.5, 0, 7); g.fillStyle = b.c; g.fill(); g.stroke();
        g.beginPath(); g.arc(-w * 0.1, -w * 0.1, w * 0.2, 0, 7); g.fillStyle = 'rgba(255,248,220,0.35)'; g.fill();
      } else {
        g.fillStyle = b.c; g.fillRect(-w / 2, -h / 2, w, h);
        g.fillStyle = 'rgba(255,240,210,0.28)'; g.fillRect(-w / 2, -h / 2, w, h / 2);
        g.strokeRect(-w / 2, -h / 2, w, h);
        if (w > 7) { g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke(); }
      }
      g.restore();
    }
    if (L.wall) {
      path(L.wall);
      g.strokeStyle = '#33281c'; g.lineWidth = Math.max(2.5, px(0.016)); g.stroke();
      g.strokeStyle = s.race === 'orc' || s.race === 'beastman' ? '#a07a4c' : s.race === 'elf' || s.race === 'fae' ? '#7fa36a' : '#cabfa4'; g.lineWidth = Math.max(1.2, px(0.009)); g.stroke();
      for (const [x, y] of L.wall) { g.beginPath(); g.arc(sx(x), sy(y), Math.max(2.2, px(0.017)), 0, 7); g.fillStyle = '#d8ccae'; g.fill(); g.strokeStyle = '#33281c'; g.lineWidth = 1.2; g.stroke(); }
    }
  }

  function compass(insets, W, H, night) {
    const R = W < 640 ? 24 : 40;
    const x = (insets?.left || 0) + R + 22, y = H - (insets?.bottom || 0) - R - 24;
    notes.push({ x, y, w: R * 2, h: R * 2, id: 'compass', box: true });
    g.save(); g.translate(x, y); g.globalAlpha = 0.9;
    g.beginPath(); g.arc(0, 0, R * 0.62, 0, 7); g.strokeStyle = night ? '#cfe0e0' : '#3a2c1a'; g.lineWidth = 1; g.stroke();
    for (let i = 7; i >= 0; i--) {
      const a = (i * Math.PI) / 4 - Math.PI / 2, major = i % 2 === 0, r = major ? R : R * 0.55;
      for (const side of [-1, 1]) {
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + side * 0.5) * R * 0.2, Math.sin(a + side * 0.5) * R * 0.2); g.closePath();
        g.fillStyle = side < 0 ? '#f1e2b8' : i === 0 ? '#9c2a18' : '#3d2e1c'; g.fill(); g.strokeStyle = '#2d2116'; g.lineWidth = 0.8; g.stroke();
      }
    }
    g.font = `700 ${R < 30 ? 10 : 13}px ${CAPS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = night ? '#f3e9cc' : '#2d2116'; g.strokeStyle = night ? '#08101c' : '#f1e5c4'; g.lineWidth = 3;
    g.strokeText('N', 0, -R - 9); g.fillText('N', 0, -R - 9);
    g.restore();
  }

  function scaleBar(insets, kpp, W, H, ink, halo) {
    const max = Math.min(170, W * 0.3) * kpp;
    const p = 10 ** Math.floor(Math.log10(max));
    const len = max / p >= 5 ? 5 * p : max / p >= 2 ? 2 * p : p;
    const px = len / kpp;
    const cx = (insets?.left || 0) + (W - (insets?.left || 0) - (insets?.right || 0)) / 2;
    const x = cx - px / 2, y = H - (insets?.bottom || 0) - 20;
    notes.push({ x: cx, y: y - 5, w: px + 24, h: 34, id: 'scale', box: true });
    g.fillStyle = halo; g.beginPath(); g.roundRect(x - 12, y - 21, px + 24, 33, 7); g.fill();
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f4e8c6' : '#33271a'; g.fillRect(x + (px * i) / 4, y - 1, px / 4, 6); }
    g.strokeStyle = '#33271a'; g.lineWidth = 1; g.strokeRect(x, y - 1, px, 6);
    g.font = `12px ${SERIF}`; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(len < 1 ? `${Math.round(len * 1000)} m` : `${len.toLocaleString('en-US')} km`, cx, y - 10);
  }

  function pick(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2) return h;
    }
    return null;
  }

  const inBox = (x, y, b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2;
  const away = (x, y, [ax, ay], [bx, by]) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };
  // what a pointer rests on that is not itself clickable: furniture, lettering or a line
  function explain(x, y) {
    for (let i = notes.length - 1; i >= 0; i--) if (notes[i].box && inBox(x, y, notes[i])) return { id: notes[i].id };
    for (let i = notes.length - 1; i >= 0; i--) if (inBox(x, y, notes[i])) return notes[i];
    let best = null;
    // later lines are drawn on top, so they win ties
    for (const l of lines) {
      for (let i = 0; i < l.pts.length - 1; i++) {
        const d = away(x, y, l.pts[i], l.pts[i + 1]);
        if (d <= l.reach && (!best || d <= best.d + 1)) best = { d, id: l.id };
      }
    }
    return best && { id: best.id };
  }

  return { setWorld, draw, pick, explain, invalidate() { dynKey = routeKey = spotKey = ''; baseInfo = null; } };
}
