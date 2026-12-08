// The interactive chart: one camera shared by the GPU terrain and the inked overlay.
import * as THREE from 'three';
import { WORLD_W, WORLD_H, kmToCell } from '../gen/constants.js';
import { createTerrain, STYLES, MODES, RHUMB } from './terrain.js';
import { coastValue } from '../gen/noisetex.js';
import { createRivers } from './rivers.js';
import { createGlyphs } from './glyphs.js';
import { createOverlay, ICON_GROUPS, LAYERS, LAYERS_OFF } from './overlay.js';
import { townRadius } from './detail.js';
import { CATS } from '../sim/defs.js';

const MIN_KM = 1; // closest view: about one kilometre across the shorter side

export function createMap(container, { onPick = () => {}, onHover = () => {}, onView = () => {} } = {}) {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const gl = renderer.domElement;
  const top = document.createElement('canvas');
  for (const c of [gl, top]) { c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; container.appendChild(c); }
  top.style.touchAction = 'none';
  top.setAttribute('role', 'application');
  top.setAttribute('aria-label', 'World map. Drag to pan, scroll or pinch to zoom, arrow keys and plus or minus also work.');
  top.tabIndex = 0;

  const terrain = createTerrain(), rivers = createRivers(), glyphs = createGlyphs(), overlay = createOverlay(top);
  const scene = new THREE.Scene();
  scene.add(terrain.mesh, rivers.mesh, glyphs.mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const view = { x: WORLD_W / 2, y: WORLD_H / 2, kpp: 5 };
  const opts = {
    mode: 'atlas', style: 'atlas', layers: Object.fromEntries(LAYERS.map(([k]) => [k, !LAYERS_OFF.has(k)])), groups: new Set(ICON_GROUPS.map(([k]) => k)),
    eventYears: 1, eventCats: new Set(Object.keys(CATS).filter((k) => k !== 'settlement' && k !== 'diplomacy' && k !== 'religion' && k !== 'court' && k !== 'echo')), insets: { left: 0, right: 0, top: 0, bottom: 0 }, selected: null,
  };
  let W = 1, H = 1, dpr = 1, world = null, sim = null, dirtyData = true, queued = false, anim = null, started = false;

  const maxKpp = () => Math.max(WORLD_W / Math.max(200, W - opts.insets.left - opts.insets.right), WORLD_H / Math.max(200, H - opts.insets.top - opts.insets.bottom)) * 1.15;
  const minKpp = () => MIN_KM / Math.max(200, Math.min(W, H));

  function clampView() {
    view.kpp = Math.max(minKpp(), Math.min(maxKpp(), view.kpp));
    view.x = Math.max(0, Math.min(WORLD_W, view.x));
    view.y = Math.max(0, Math.min(WORLD_H, view.y));
  }

  // the selection halo animates on the ink layer only, so the terrain is not redrawn for it
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let stale = true, lastInk = 0, held = false; // held: years are being skipped, so nothing animates
  function request() {
    stale = true;
    schedule();
  }
  function schedule() {
    if (queued || !started) return;
    queued = true;
    requestAnimationFrame(render);
  }

  function clearings() {
    const out = [];
    if (!sim) return out;
    for (const s of sim.settlements) {
      if (s.state === 'gone') continue;
      const icon = (s.capital ? 22 : 16) * view.kpp, town = townRadius(s);
      const showsTown = town / view.kpp >= 24;
      const V = W * view.kpp;
      const visible = s.capital || (s.tier === 3 && V < 3200) || (s.tier >= 2 && V < 1600) || (s.tier === 1 && V < 800) || V < 320;
      if (showsTown) out.push({ x: s.x, y: s.y, r: town * 2.15 });
      else if (visible) out.push({ x: s.x, y: s.y, r: Math.max(town * 1.4, icon) });
    }
    return out;
  }

  function render(time) {
    queued = false;
    if (!world || !sim) return;
    if (anim) {
      const t = Math.min(1, (time - anim.start) / anim.ms), e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      // zoom in log space, and move faster while zoomed out
      view.kpp = Math.exp(Math.log(anim.from.kpp) * (1 - e) + Math.log(anim.to.kpp) * e);
      const k = Math.abs(anim.to.kpp - anim.from.kpp) < 1e-9 ? e : (view.kpp - anim.from.kpp) / (anim.to.kpp - anim.from.kpp);
      const m = anim.to.kpp < anim.from.kpp ? 1 - (1 - k) : k;
      view.x = anim.from.x + (anim.to.x - anim.from.x) * m;
      view.y = anim.from.y + (anim.to.y - anim.from.y) * m;
      if (t >= 1) { view.x = anim.to.x; view.y = anim.to.y; view.kpp = anim.to.kpp; anim = null; }
      clampView();
    }
    const V = W * view.kpp;
    let full = false;
    if (!stale && !anim) {
      if (time - lastInk < 32) { schedule(); return; } // thirty frames a second is plenty for the halo
    } else {
      stale = false; full = true;
      const mode = MODES.indexOf(opts.mode), style = STYLES[opts.style];
      if (dirtyData) {
        terrain.update(sim, opts.mode);
        dirtyData = false;
      }
      terrain.setStyle(opts.style);
      terrain.uniforms.uMode.value = mode;
      terrain.uniforms.uBorders.value = opts.layers.borders ? 1 : 0;
      terrain.uniforms.uRhumbOn.value = opts.layers.rhumb ? Math.max(0, Math.min(1, (V - 500) / 900)) : 0;
      rivers.setStyle(style, mode);
      glyphs.setStyle(style.glyph, !opts.layers.art ? 0 : mode === 0 ? 1 : mode === 1 || (mode >= 5 && mode <= 9) ? 0 : 0.45);
      const pw = gl.width, ph = gl.height;
      terrain.setView(view, pw, ph, dpr);
      rivers.setView(view, pw, ph, dpr);
      if (opts.layers.art) glyphs.scatter({ world, sim, clear: clearings() }, view, W, H);
      glyphs.setView(view, pw, ph, dpr);
      renderer.render(scene, camera);
    }
    lastInk = time;

    const sel = opts.selected;
    let selectedPos = null, selectedRadius = 0, links = [], route = null, road = null;
    const hero = sel?.kind === 'hero' ? sim.demon?.heroes[sel.id] : sel?.kind === 'person' ? sim.demon?.heroes[sim.chars[sel.id]?.hero] : null;
    if (hero) road = { stops: hero.road, feats: hero.feats };
    if (sel?.kind === 'sovereign') {
      const s = sim.demon?.sovereign?.id === sel.id ? sim.demon.sovereign : sim.demon?.reigns.find((r) => r.id === sel.id);
      if (s?.trail?.length > 1) road = { stops: s.trail, feats: [] };
    }
    if (sel) {
      if (sel.kind === 'beast') { const b = sim.beasts[sel.id]; if (b) { selectedPos = [b.x, b.y]; selectedRadius = b.alive ? b.radius * 10 : 0; } }
      else if (sel.kind === 'mage') { const s = sim.settlements[sim.chars[sel.id]?.mage?.at]; if (s) selectedPos = [s.x, s.y]; }
      else if (sel.kind === 'settlement') { const s = sim.settlements[sel.id]; if (s && s.state !== 'gone') selectedPos = [s.x, s.y]; else if (s) selectedPos = [s.x, s.y]; }
      else if (sel.kind === 'event') { const e = sim.events[sel.id]; route = e?.route || null; if (e && e.x != null) { selectedPos = [e.x, e.y]; links = e.settlements.slice(0, 8).map((i) => sim.settlements[i]).filter((s) => Math.hypot(s.x - e.x, s.y - e.y) > 15).map((s) => [s.x, s.y]); } }
      else if (sel.x != null) selectedPos = [sel.x, sel.y];
    }
    const info = overlay.draw(sim, view, W, H, dpr, { ...opts, selectedPos, selectedRadius, links, route, road, time, inkOnly: !full });
    onView({ km: V, ...info });
    if (anim) request();
    else if (selectedPos && !calm.matches && !held) schedule();
  }

  function resize() {
    W = Math.max(1, container.clientWidth); H = Math.max(1, container.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    top.width = Math.round(W * dpr); top.height = Math.round(H * dpr);
    clampView(); glyphs.invalidate(); request();
  }
  new ResizeObserver(resize).observe(container);
  gl.addEventListener('webglcontextrestored', () => { dirtyData = true; request(); });

  // what lies under a point that has nothing to click: a line, some lettering, or the land itself
  function feature(px, py) {
    const found = overlay.explain(px, py);
    if (found) return found;
    const [x, y] = [view.x + (px - W / 2) * view.kpp, view.y + (py - H / 2) * view.kpp];
    if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return null;
    const k = view.kpp, wet = (ax, ay) => coastValue(world, ax, ay) < 0;
    if (!wet(x, y) && rivers.near(x, y, Math.max(1.2, 6 * k))) return { id: 'line-river' };
    const owner = (ax, ay) => (ax < 0 || ay < 0 || ax >= WORLD_W || ay >= WORLD_H ? -1 : sim.owner[kmToCell(ax, ay)]);
    if (opts.layers.borders) {
      const reach = Math.max(4, 6 * k);
      const around = new Set([[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]].map(([dx, dy]) => owner(x + dx, y + dy)));
      if (around.size > 1) return { id: wet(x, y) ? 'line-seaborder' : around.has(-1) ? 'line-frontier' : 'line-border' };
    }
    if (wet(x, y)) {
      if (opts.layers.rhumb && W * k > 900) {
        const seg = Math.PI / 8;
        for (const [ox, oy] of RHUMB) {
          const r = Math.hypot(x - ox, y - oy), a = Math.atan2(y - oy, x - ox);
          if (r < 1900 && Math.abs(a - Math.round(a / seg) * seg) * r < 4 * k) return { id: 'line-rhumb' };
        }
      }
      const d = 11 * k;
      if (W * k < 2600 && Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).some((a) => !wet(x + d * Math.cos(a), y + d * Math.sin(a)))) return { id: 'ripples' };
    }
    return { terrain: kmToCell(x, y), x, y };
  }

  // ---- input -------------------------------------------------------------------
  const pointers = new Map();
  let drag = null, pinch = null, press = 0;
  const hover = (x, y, held = false) => {
    const hit = overlay.pick(x, y);
    // the compass and scale sit above the map, so they answer first
    const extra = hit ? null : feature(x, y);
    onHover(hit || extra ? { hit, feature: extra } : null, x, y, held);
    return hit;
  };
  const local = (e) => { const r = top.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const toWorld = (px, py) => [view.x + (px - W / 2) * view.kpp, view.y + (py - H / 2) * view.kpp];

  function zoomAt(px, py, factor) {
    anim = null;
    const [wx, wy] = toWorld(px, py);
    view.kpp = Math.max(minKpp(), Math.min(maxKpp(), view.kpp * factor));
    view.x = wx - (px - W / 2) * view.kpp; view.y = wy - (py - H / 2) * view.kpp;
    clampView(); request();
  }
  function flyTo(x, y, kpp, ms = 800) {
    const to = { x, y, kpp: Math.max(minKpp(), Math.min(maxKpp(), kpp)) };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { Object.assign(view, to); clampView(); request(); return; }
    anim = { from: { ...view }, to, start: performance.now(), ms };
    request();
  }
  // centre a point in the part of the screen not covered by panels
  function focus(x, y, widthKm, ms) {
    const { left, right, top: t, bottom } = opts.insets;
    const usable = Math.max(240, W - left - right);
    const kpp = widthKm ? Math.max(minKpp(), Math.min(maxKpp(), widthKm / usable)) : view.kpp;
    flyTo(x - ((left - right) / 2) * kpp, y - ((t - bottom) / 2) * kpp, kpp, ms);
  }

  top.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [x, y] = local(e);
    const unit = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? 240 : 1;
    onHover(null);
    zoomAt(x, y, Math.exp(Math.max(-240, Math.min(240, e.deltaY * unit)) * (e.ctrlKey ? 0.009 : 0.0019)));
  }, { passive: false });

  top.addEventListener('pointerdown', (e) => {
    top.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    anim = null;
    clearTimeout(press);
    onHover(null);
    if (pointers.size === 1) {
      const [x, y] = local(e);
      drag = { x, y, sx: x, sy: y, moved: false };
      // a long press on a touch screen explains instead of selecting
      if (e.pointerType !== 'mouse') press = setTimeout(() => { if (drag && !drag.moved && pointers.size === 1 && world) { drag.held = true; hover(drag.x, drag.y, true); } }, 480);
    }
    else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; drag = null; }
  });
  top.addEventListener('pointermove', (e) => {
    const [x, y] = local(e);
    if (!pointers.has(e.pointerId)) {
      if (!world || e.pointerType !== 'mouse') return;
      top.style.cursor = hover(x, y) ? 'pointer' : 'grab';
      return;
    }
    pointers.set(e.pointerId, [x, y]);
    if (pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      view.x -= (mx - pinch.x) * view.kpp; view.y -= (my - pinch.y) * view.kpp;
      if (d > 8) zoomAt(mx, my, pinch.d / d);
      pinch = { d, x: mx, y: my };
      request();
    } else if (drag) {
      if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) > 5) { drag.moved = true; onHover(null); }
      if (drag.moved) { view.x -= (x - drag.x) * view.kpp; view.y -= (y - drag.y) * view.kpp; top.style.cursor = 'grabbing'; clampView(); request(); }
      drag.x = x; drag.y = y;
    }
  });
  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size < 2) pinch = null;
    clearTimeout(press);
    if (e.type === 'pointerup' && drag && !drag.moved && !drag.held) click(...local(e));
    if (!pointers.size) drag = null;
    else if (pointers.size === 1) { const [x, y] = [...pointers.values()][0]; drag = { x, y, sx: x, sy: y, moved: true }; }
  };
  top.addEventListener('pointerup', release);
  top.addEventListener('pointercancel', release);
  top.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') onHover(null); });
  top.addEventListener('dblclick', (e) => { const [x, y] = local(e); const [wx, wy] = toWorld(x, y); flyTo((wx + view.x) / 2, (wy + view.y) / 2, view.kpp * 0.45, 400); });
  top.addEventListener('keydown', (e) => {
    const step = 80 * view.kpp;
    const act = { ArrowLeft: () => (view.x -= step), ArrowRight: () => (view.x += step), ArrowUp: () => (view.y -= step), ArrowDown: () => (view.y += step), '+': () => zoomAt(W / 2, H / 2, 0.7), '=': () => zoomAt(W / 2, H / 2, 0.7), '-': () => zoomAt(W / 2, H / 2, 1.4), 0: () => overview() }[e.key];
    if (act) { e.preventDefault(); act(); clampView(); request(); }
  });

  function click(x, y) {
    onHover(null);
    const hit = overlay.pick(x, y);
    const [wx, wy] = toWorld(x, y);
    if (hit?.cluster) {
      const m = hit.cluster;
      const xs = m.map((i) => i.x), ys = m.map((i) => i.y);
      const spread = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * (W / H));
      const usable = Math.max(240, W - opts.insets.left - opts.insets.right);
      const target = (spread * 1.7) / usable;
      // zoom to open the bunch, or list it when zooming further would not help
      if (spread > 0.4 && target < view.kpp * 0.72) focus((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, target * usable);
      else onPick({ kind: 'cluster', members: m, x: hit.at[0], y: hit.at[1] }, [x, y]);
      return;
    }
    if (hit) { onPick(hit.item, [x, y]); return; }
    if (wx >= 0 && wy >= 0 && wx < WORLD_W && wy < WORLD_H) onPick({ kind: 'terrain', id: kmToCell(wx, wy), x: wx, y: wy }, [x, y]);
  }

  function overview(ms = 700) {
    const { left, right, top: t, bottom } = opts.insets;
    const kpp = Math.max(WORLD_W / Math.max(200, W - left - right), WORLD_H / Math.max(200, H - t - bottom)) * 1.02;
    flyTo(WORLD_W / 2 - ((left - right) / 2) * kpp, WORLD_H / 2 - ((t - bottom) / 2) * kpp, kpp, ms);
  }

  return {
    // names what is under a screen point (used by the tests)
    probe: (x, y) => (overlay.pick(x, y) ? null : feature(x, y)?.id || null),
    view, opts, focus, overview, request, resize,
    zoomBy: (f) => { const { left, right } = opts.insets; flyTo(view.x, view.y, view.kpp * f, 260); return [left, right]; },
    setWorld(w, feat, s) {
      world = w; sim = s;
      resize();
      terrain.setWorld(w); rivers.setWorld(w); overlay.setWorld(w, feat); glyphs.invalidate();
      opts.selected = null; dirtyData = true; started = true;
      overview(0);
      Object.assign(view, anim?.to || view); anim = null; request();
    },
    refresh() { dirtyData = true; overlay.invalidate(); request(); },
    hold(on) { held = !!on; if (!held) request(); },
    set(patch) {
      if (patch.mode && patch.mode !== opts.mode) dirtyData = true;
      Object.assign(opts, patch);
      overlay.invalidate(); glyphs.invalidate(); request();
    },
    select(sel) { opts.selected = sel; request(); },
    widthKm: () => W * view.kpp,
  };
}
