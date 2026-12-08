// Application shell: builds a world from a seed, lets years pass and wires up the panels.
import { hashStr } from '../core/rng.js';
import { generateTerrain } from '../gen/terrain.js';
import { generateFeatures } from '../gen/features.js';
import { BIOMES } from '../gen/constants.js';
import { createSim } from '../sim/engine.js';
import { CATS, RACES } from '../sim/defs.js';
import { createMap } from '../render/map.js';
import { ICON_GROUPS, LAYERS } from '../render/overlay.js';
import { BIOME_FLAT, MODES, STYLES } from '../render/terrain.js';
import { CORNERS, CORNER_COLORS } from '../sim/crafts.js';
import { useWorld, withRulers } from './people.js';
import { view, setPlain } from './view.js';
import { esc, short, cap, img, swatch } from './html.js';
import { inspect, locate } from './inspector.js';
import { realmsPanel, godsPanel, censusPanel, drawCharts } from './panels.js';
import { createChronicle, resetChronicle, renderChronicle, chronicleClick, chronicleInput, chronicleChange } from './chronicle.js';
import { guidePanel, guideList } from './guide.js';
import { createTooltips } from './tooltip.js';
import { VERSION } from '../version.js';
import { families } from './culture.js';
import { colour } from '../sim/culture.js';

const $ = (id) => document.getElementById(id);
const MODE_NAMES = { atlas: 'Painted atlas', biome: 'Biomes', political: 'Political realms', race: 'Peoples', religion: 'Faiths', elevation: 'Elevation', temperature: 'Temperature', moisture: 'Rainfall', danger: 'Danger', population: 'Population density', craft: 'Technology, faith & magic', culture: 'Cultures' };
const GROUP_ICONS = {
  capitals: { t: 'settlement', race: 'human', tier: 3, kind: 'capital', color: '#b5432f' }, cities: { t: 'settlement', race: 'human', tier: 3, kind: 'town', color: '#b5432f' }, towns: { t: 'settlement', race: 'human', tier: 2, kind: 'town', color: '#b5432f' },
  forts: { t: 'settlement', race: 'human', tier: 1, kind: 'fort', color: '#b5432f' }, posts: { t: 'settlement', race: 'human', tier: 0, kind: 'post', color: '#b5432f' }, villages: { t: 'settlement', race: 'human', tier: 0, kind: 'town', color: '#b5432f' }, ruins: { t: 'settlement', race: 'human', tier: 2, kind: 'ruin', color: '#777' },
  mages: { t: 'badge', sym: 'wand', ring: '#6b2f9c', tint: '#7c3aa8' },
  wonders: { t: 'badge', sym: 'wonder', ring: '#c99a1e' }, beasts: { t: 'badge', sym: 'dragon', ring: '#8a1f14', tint: '#b32a1a' }, dens: { t: 'badge', sym: 'den', ring: '#7a2a1a' }, magic: { t: 'badge', sym: 'ley_rift', ring: '#7b49a8' },
  bands: { t: 'badge', sym: 'mask', ring: '#5a2a1a', tint: '#7a3a22' },
  nature: { t: 'badge', sym: 'peak', ring: '#6b5636' }, landmarks: { t: 'badge', sym: 'shrine', ring: '#6b5636' }, resources: { t: 'badge', sym: 'iron', ring: '#6b5636' }, mana: { t: 'badge', sym: 'mana', ring: '#3d62b8' }, events: { t: 'seal', sym: 'war', color: '#a8271c' },
};

let world = null, feat = null, sim = null, map = null, seed = 0;
let playing = false, playTimer = 0, speed = 600, job = null, building = false;
let tips = null, guideQuery = '';
let tabSnap = null; // where the reader was in a tab when a card was opened from it
let tab = 'chronicle', detail = null, trail = [], sideOpen = window.innerWidth > 820, layersOpen = false, lastPanel = 0, toastTimer = 0, seen = 0;
const chron = createChronicle();
const realmFilter = { race: '' };
let mythView = 'true'; // whose telling of the myth the Gods tab shows

const store = {
  get() { try { return JSON.parse(localStorage.getItem('fws-prefs') || '{}'); } catch { return {}; } },
  set(v) { try { localStorage.setItem('fws-prefs', JSON.stringify(v)); } catch { /* private window */ } },
};
const savePrefs = () => store.set({ mode: map.opts.mode, style: map.opts.style, layers: map.opts.layers, groups: [...map.opts.groups], known: ICON_GROUPS.map(([k]) => k), eventYears: map.opts.eventYears, eventCats: [...map.opts.eventCats], cats: Object.keys(CATS), speed });

// ---- world lifecycle ----------------------------------------------------------
const parseSeed = (text) => { const t = String(text).trim(); return /^\d{1,9}$/.test(t) ? Number(t) : hashStr(t) % 1000000000; };
const randomSeed = () => 1 + Math.floor(Math.random() * 999999);
const hashSeed = () => { const m = /^#seed-([A-Za-z0-9_-]{1,40})$/.exec(location.hash); return m ? parseSeed(m[1]) : null; };
const pause = (ms = 30) => new Promise((r) => setTimeout(r, ms));

async function build(newSeed) {
  if (building) return;
  building = true;
  setPlaying(false);
  if (job) job.stop = true;
  seed = newSeed;
  $('loading').hidden = false;
  const say = async (t) => { $('stage').textContent = t; await pause(40); };
  try {
    await say('Raising continents and oceans…');
    const w = generateTerrain(seed);
    await say('Carving rivers, naming mountains, hiding wonders…');
    const f = generateFeatures(w);
    await say('Waking the gods and founding the first realms…');
    const s = createSim(w, f);
    world = w; feat = f; sim = s;
    detail = null; trail = []; seen = sim.events.length; resetChronicle(chron); realmFilter.race = '';
    tips.hide();
    $('body').innerHTML = '';
    $('toast').hidden = true;
    $('seed').value = seed;
    try { history.replaceState(null, '', `#seed-${seed}`); } catch { /* sandboxed frame */ }
    layout();
    map.setWorld(world, feat, sim);
    updateBar(); renderPanel(); renderKey();
    $('loading').hidden = true;
  } catch (err) {
    console.error(err);
    $('stage').textContent = `This world could not be made (${err.message}). Try another seed.`;
    $('retry').hidden = false;
  }
  building = false;
}

const worldName = () => {
  let best = null;
  for (const r of feat.regions) if (r.type === 'continent' && (!best || r.size > best.size)) best = r;
  return best ? `The World of ${best.name.replace(/^The /, '')}` : 'The Known World';
};

function updateBar() {
  if (!sim) return;
  $('world').textContent = worldName();
  const p = sim.population();
  const wars = sim.wars.filter((w) => w.active).length;
  $('stats').textContent = `${short(p.living)} souls · ${sim.aliveRealms().length} realms · ${wars} war${wars === 1 ? '' : 's'}${p.undead > 0 ? ` · ${short(p.undead)} undead` : ''}`;
  $('year').textContent = `Year ${sim.year}`;
}

function afterYears(full = true) {
  updateBar();
  map.refresh();
  const now = performance.now();
  if (full || now - lastPanel > 1200) { renderPanel(true, !full); renderKey(); lastPanel = now; }
  announce();
}

function announce() {
  useWorld(sim);
  let big = null;
  for (let i = seen; i < sim.events.length; i++) { const e = sim.events[i]; if (e.importance >= 5 && (!big || e.importance >= big.importance)) big = e; }
  seen = sim.events.length;
  if (!big) return;
  const t = $('toast');
  t.dataset.go = `event:${big.id}`;
  t.innerHTML = `${img({ t: 'seal', sym: big.cat, color: CATS[big.cat].color }, 28)}<span><b>${withRulers(big.title)}</b><small>Year ${big.year} · tap to read</small></span>`;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 7000);
}

function setPlaying(v) {
  playing = v && !!sim;
  $('play').textContent = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-pressed', String(playing));
  clearTimeout(playTimer);
  if (playing) {
    const step = () => {
      if (!playing) return;
      if (!document.hidden) { sim.tick(); afterYears(false); }
      playTimer = setTimeout(step, speed);
    };
    playTimer = setTimeout(step, 80);
  } else if (sim && !job) { renderPanel(true); renderKey(); }
}

// skip many years in short slices so the page stays responsive
async function advance(years) {
  if (!sim || job) { if (job) job.stop = true; return; }
  setPlaying(false);
  const current = { stop: false }, owner = sim;
  job = current;
  const buttons = [...document.querySelectorAll('[data-years]')];
  const pressed = buttons.find((b) => +b.dataset.years === years);
  buttons.forEach((b) => (b.disabled = b !== pressed || years < 10));
  if (years >= 10 && pressed) pressed.textContent = 'Stop';
  $('play').disabled = true;
  // while years are skipped the map is redrawn only now and then; the work goes to the years themselves
  map.hold(true);
  let done = 0, drawn = performance.now();
  while (done < years && !current.stop && sim === owner) {
    const t = performance.now();
    do { sim.tick(); done++; } while (done < years && performance.now() - t < 120);
    updateBar();
    if (performance.now() - drawn > 2500) { map.refresh(); drawn = performance.now(); }
    await pause(0);
  }
  map.hold(false);
  job = null;
  buttons.forEach((b) => { b.disabled = false; b.textContent = `+${b.dataset.years}`; });
  $('play').disabled = false;
  if (sim === owner) afterYears(true);
}

// ---- panels -------------------------------------------------------------------
const keyOf = (d) => d.dataset.keep || d.querySelector('summary').textContent.replace(/\d+/g, '');
function renderPanel(keepScroll = false, passing = false) {
  if (!sim || !sideOpen) return;
  const body = $('body');
  const scroll = body.scrollTop;
  const reading = passing && playing && scroll > 220; // do not pull the page from under a reader
  const open = new Set([...body.querySelectorAll('details[open]')].map(keyOf));
  for (const b of $('tabs').children) b.setAttribute('aria-selected', String(!detail && b.dataset.tab === tab));
  if (detail) {
    body.innerHTML = `<button type="button" class="btn" id="back" data-act="back">← Back</button>${inspect(sim, detail, chron)}`;
  } else if (tab === 'chronicle') {
    if (reading && body.querySelector('#chron')) return;
    renderChronicle(body, sim, chron);
  } else if (tab === 'realms') body.innerHTML = realmsPanel(sim, realmFilter);
  else if (tab === 'gods') body.innerHTML = godsPanel(sim, mythView);
  else if (tab === 'guide') { if (!body.querySelector('#guide')) body.innerHTML = guidePanel(guideQuery); else return; }
  else { body.innerHTML = censusPanel(sim); drawCharts(body, sim, null); }
  for (const d of body.querySelectorAll('details')) if (open.has(keyOf(d))) d.open = true;
  body.scrollTop = keepScroll ? scroll : 0;
}

function showTab(name) {
  tab = name; detail = null; trail = []; chron.back = null;
  map.select(null);
  $('body').innerHTML = '';
  openSide(true);
  renderPanel();
}

function openSide(v) {
  sideOpen = v;
  $('side').hidden = !v;
  $('sidebtn').setAttribute('aria-pressed', String(v));
  if (v && window.innerWidth <= 820) openLayers(false);
  layout();
}
function openLayers(v) {
  layersOpen = v;
  $('layers').hidden = !v;
  $('legendbtn').addEventListener('click', toggleLegend);
  $('layerbtn').setAttribute('aria-pressed', String(v));
  if (v && window.innerWidth <= 820 && sideOpen) openSide(false);
  layout();
}

// where the reader is in the side panel (scroll and open sections), so a back button can return to it
const snap = () => { const body = $('body'); return { top: body.scrollTop, open: [...body.querySelectorAll('details[open]')].map(keyOf) }; };
function restore(s) {
  if (!s) return;
  const body = $('body');
  for (const d of body.querySelectorAll('details')) if (s.open.includes(keyOf(d))) d.open = true;
  body.scrollTop = s.top;
}

// show the card for an item; move the camera when the request came from outside the map
function select(item, { move = true, push = true, again = false } = {}) {
  if (item.kind === 'god') {
    showTab('gods');
    const el = $(`god-${item.id}`);
    if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
    return;
  }
  if (detail) detail.snap = snap(); else tabSnap = snap();
  if (push && detail) { trail.push(detail); if (trail.length > 40) trail.shift(); }
  detail = item;
  openSide(true);
  $('body').innerHTML = '';
  renderPanel();
  if (again) restore(item.snap);
  const at = locate(sim, item);
  map.select(item.kind === 'cluster' || item.kind === 'story' ? null : { kind: item.kind, id: item.id, x: at?.x, y: at?.y });
  if (move && at) map.focus(at.x, at.y, at.width || undefined);
}

function back() {
  const prev = trail.pop();
  if (prev) select(prev, { push: false, move: prev.kind !== 'cluster', again: true });
  else { detail = null; map.select(null); $('body').innerHTML = ''; renderPanel(); restore(tabSnap); }
}

// ---- map key & layers ---------------------------------------------------------
// the colour legend can be put away; phones start without it
let legendOn = (() => { try { const v = localStorage.getItem('fws-legend'); if (v != null) return v === '1'; } catch { /* no storage */ } return window.innerWidth > 820; })();
function toggleLegend() {
  legendOn = !legendOn;
  try { localStorage.setItem('fws-legend', legendOn ? '1' : '0'); } catch { /* kept for this visit only */ }
  renderKey();
}
function renderKey() {
  if (!sim) return;
  const key = $('key'), mode = map.opts.mode;
  const list = (title, items) => `<b>${title}</b>${items.map(([c, n]) => `<div>${swatch(c)}${esc(n)}</div>`).join('')}`;
  const grad = (title, colors, lo, hi) => `<b>${title}</b><div class="grad" style="background:linear-gradient(90deg,${colors})"></div><div class="ends"><span>${lo}</span><span>${hi}</span></div>`;
  let html = '';
  if (mode === 'biome') {
    const seenB = new Set(world.biome);
    html = list('Biomes', [...seenB].sort((a, b) => a - b).map((i) => [BIOME_FLAT[i], cap(String(BIOMES[i].name))]));
  } else if (mode === 'political') html = list('Largest realms', sim.aliveRealms().slice().sort((a, b) => b.area - a.area).slice(0, 14).map((r) => [r.color, r.name]));
  else if (mode === 'race') html = list('Peoples', [...new Set(sim.aliveRealms().map((r) => r.race))].map((k) => [RACES[k].color, RACES[k].name]));
  else if (mode === 'religion') html = list('State faiths', [...new Set(sim.aliveRealms().map((r) => r.religion))].map((i) => [sim.religions[i].color, sim.religions[i].name]));
  else if (mode === 'culture') html = `${list('Culture families', families(sim).slice(0, 14).map((f) => [colour(f.members[0]), f.members[0].name]))}<div class="ends"><span>Shades of one colour are branches of one family.</span></div>`;
  else if (mode === 'elevation') html = grad('Elevation', '#4d8c4d,#dbc973,#a36139,#f7f5f2', 'Lowland', 'Peaks');
  else if (mode === 'temperature') html = grad('Temperature', '#4559b8,#8cd1d9,#f7d66b,#bf331f', 'Frozen', 'Scorching');
  else if (mode === 'moisture') html = grad('Rainfall', '#c7995c,#ebde99,#73b880,#1f5c9e', 'Arid', 'Drenched');
  else if (mode === 'danger') html = grad('Danger', '#80b36b,#f2d157,#d95729,#57081f', 'Safe', 'Deadly');
  else if (mode === 'craft') html = `${list('Technology, faith and magic', CORNERS.map((c, k) => [CORNER_COLORS[k], c]))}<div class="ends"><span>Blended by each realm’s focus; pale where little is mastered.</span></div>`;
  else if (mode === 'population') html = grad('Population density', '#f2e69e,#f5a140,#c73352,#4d0d6b', 'Sparse', 'Crowded');
  key.innerHTML = html;
  key.hidden = !html || !legendOn;
  const b = $('legendbtn');
  b.hidden = !html;
  b.setAttribute('aria-pressed', String(legendOn));
}

function renderLayers() {
  const o = map.opts;
  const check = (attr, key, label, on, icon = '') => `<label class="check"><input type="checkbox" ${attr}="${key}"${on ? ' checked' : ''}>${icon}<span>${esc(label)}</span></label>`;
  $('layers').innerHTML = `<h4>Colour the map by</h4><select id="mode" aria-label="Colour mode">${MODES.map((m) => `<option value="${m}"${o.mode === m ? ' selected' : ''}>${MODE_NAMES[m]}</option>`).join('')}</select>
    <h4>Paper style</h4><select id="style" aria-label="Paper style">${Object.entries(STYLES).map(([k, s]) => `<option value="${k}"${o.style === k ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select>
    <h4>Markers &amp; map key</h4><div class="row"><button type="button" class="lnk" data-act="allicons">Show all</button><button type="button" class="lnk" data-act="noicons">Hide all</button></div>
    <div class="checks">${ICON_GROUPS.map(([k, l]) => check('data-group', k, l, o.groups.has(k), img(GROUP_ICONS[k], 20))).join('')}</div>
    <h4>Event markers on the map</h4><select id="years" aria-label="How long events stay on the map">${[[1, 'This year only'], [5, 'Last 5 years'], [20, 'Last 20 years'], [100, 'Last 100 years']].map(([v, l]) => `<option value="${v}"${o.eventYears === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <div class="chips">${Object.entries(CATS).map(([k, c]) => `<button type="button" class="chip" data-mapcat="${k}" aria-pressed="${o.eventCats.has(k)}" style="--c:${c.color}">${esc(c.label)}</button>`).join('')}</div>
    <h4>Map layers</h4><div class="checks two">${LAYERS.map(([k, l]) => check('data-layer', k, l, o.layers[k])).join('')}</div>`;
}

// keep the camera aware of which parts of the map the panels cover
function layout() {
  const barH = $('bar').offsetHeight;
  const narrow = window.innerWidth <= 820;
  $('side').style.top = narrow ? 'auto' : `${barH}px`;
  $('layers').style.top = `${barH + 10}px`;
  $('layers').style.maxHeight = `${window.innerHeight - barH - 20}px`;
  const right = !narrow && sideOpen ? 380 : 0;
  const bottom = narrow && sideOpen ? $('side').offsetHeight : 0;
  const left = !narrow && layersOpen ? 290 : 0;
  $('zoom').style.right = `${right + 10}px`;
  $('zoom').style.bottom = `${bottom + 14}px`;
  $('legendbtn').style.right = `${right + 10}px`;
  $('legendbtn').style.bottom = `${bottom + 150}px`;
  $('key').style.right = `${right + 70}px`;
  $('key').style.bottom = `${bottom + 14}px`;
  $('toast').style.left = `${left + (window.innerWidth - left - right) / 2}px`;
  $('toast').style.top = `${barH + 10}px`;
  if (map) { map.opts.insets = { left, right, top: barH, bottom }; map.request(); }
}

// ---- wiring -------------------------------------------------------------------
function start() {
  const prefs = store.get();
  try {
    map = createMap($('map'), {
      onPick: (item) => select(item, { move: false }),
      onHover: (found, x, y, held) => tips?.map(sim, world, feat, found, x, y, held),
    });
  } catch (err) {
    console.error(err);
    $('stage').textContent = 'This map needs WebGL 2, which this browser or device has turned off. Try another browser, or enable hardware acceleration.';
    document.querySelector('#loading .spin').hidden = true;
    return;
  }
  if (MODES.includes(prefs.mode)) map.opts.mode = prefs.mode;
  if (STYLES[prefs.style]) map.opts.style = prefs.style;
  if (prefs.layers) Object.assign(map.opts.layers, prefs.layers);
  // kinds of marker added since the preferences were saved start out shown
  if (prefs.groups) map.opts.groups = new Set([...prefs.groups, ...ICON_GROUPS.map(([k]) => k).filter((k) => !(prefs.known || ICON_GROUPS.map((q) => q[0]).filter((q) => q !== 'posts')).includes(k))]);
  if (prefs.eventYears) map.opts.eventYears = prefs.eventYears;
  // kinds of record added since the preferences were saved start out shown
  if (prefs.eventCats) map.opts.eventCats = new Set([...prefs.eventCats, ...(prefs.cats ? Object.keys(CATS).filter((k) => !prefs.cats.includes(k)) : ['craft'])]);
  if (prefs.speed) speed = prefs.speed;
  $('speed').value = String(speed);
  renderLayers();
  tips = createTooltips({ balloon: $('tip'), getSim: () => sim, getMapMode: () => map.opts.mode });
  $('stage').dataset.version = VERSION;
  $('version').textContent = `v${VERSION}`;

  $('play').addEventListener('click', () => setPlaying(!playing));
  $('speed').addEventListener('change', (e) => { speed = +e.target.value; savePrefs(); if (playing) setPlaying(true); });
  document.querySelectorAll('[data-years]').forEach((b) => b.addEventListener('click', () => advance(+b.dataset.years)));
  $('seedform').addEventListener('submit', (e) => { e.preventDefault(); build($('seed').value.trim() ? parseSeed($('seed').value) : randomSeed()); });
  $('random').addEventListener('click', () => build(randomSeed()));
  $('retry').addEventListener('click', () => { $('retry').hidden = true; build(randomSeed()); });
  $('seedtoggle').addEventListener('click', () => { const on = $('bar').classList.toggle('seedopen'); $('seedtoggle').setAttribute('aria-pressed', String(on)); layout(); });
  $('layerbtn').addEventListener('click', () => openLayers(!layersOpen));
  $('plainbtn').setAttribute('aria-pressed', String(view.plain));
  $('plainbtn').addEventListener('click', () => { setPlain(!view.plain); $('plainbtn').setAttribute('aria-pressed', String(view.plain)); renderPanel(true); });
  $('sidebtn').addEventListener('click', () => { openSide(!sideOpen); renderPanel(); });
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
  $('zin').addEventListener('click', () => map.zoomBy(0.5));
  $('zout').addEventListener('click', () => map.zoomBy(2));
  $('zall').addEventListener('click', () => map.overview());

  document.addEventListener('click', (e) => {
    if (e.target.closest('#side')) {
      const did = chronicleClick(e.target, sim, chron);
      if (did) {
        tips.hide();
        // leaving a record card or another tab for the chronicle
        if (detail || tab !== 'chronicle') { if (e.target.closest('[data-chron="pin"], [data-chron="follow"]')) { renderPanel(true); return; } if (detail) detail.snap = snap(); chron.back = detail; tab = 'chronicle'; detail = null; trail = []; map.select(null); $('body').innerHTML = ''; }
        renderPanel(did === 'keep');
        return;
      }
    }
    const story = e.target.closest('[data-story]');
    if (story) { tips.hide(); select({ kind: 'story', id: story.dataset.story }); return; }
    const go = e.target.closest('[data-go]');
    if (go) {
      const [kind, id] = go.dataset.go.split(':');
      if (go.id === 'toast') go.hidden = true;
      const item = { kind, id: Number(id) };
      if (detail?.kind === 'cluster') { const m = detail.members.find((q) => q.kind === kind && String(q.id) === id); if (m) Object.assign(item, { ref: m.ref, id: m.id }); }
      select(item);
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') back();
    else if (act === 'return') { const item = chron.back; chron.back = null; tab = 'chronicle'; if (item) select(item, { move: false, push: false, again: true }); }
    else if (act === 'locate') { const at = locate(sim, detail); if (at) { if (window.innerWidth <= 820) layout(); map.focus(at.x, at.y, at.width); } }
    else if (act === 'street') { const at = locate(sim, { kind: 'street', id: detail.id }); map.focus(at.x, at.y, at.width, 1300); }
    else if (act === 'allicons' || act === 'noicons') { map.set({ groups: new Set(act === 'allicons' ? ICON_GROUPS.map(([k]) => k) : []) }); renderLayers(); savePrefs(); }
    const mv = e.target.closest('[data-myth]');
    if (mv) { mythView = mv.dataset.myth; renderPanel(true); }
    const race = e.target.closest('[data-race]');
    if (race) { realmFilter.race = race.dataset.race; renderPanel(true); }
    const mc = e.target.closest('[data-mapcat]');
    if (mc) { const k = mc.dataset.mapcat, s = new Set(map.opts.eventCats); s.has(k) ? s.delete(k) : s.add(k); map.set({ eventCats: s }); mc.setAttribute('aria-pressed', String(s.has(k))); savePrefs(); }
  });
  document.addEventListener('input', (e) => {
    if (chronicleInput(e.target, sim, chron)) renderPanel();
    else if (e.target.id === 'gq') { guideQuery = e.target.value; $('guide').innerHTML = guideList(guideQuery); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    const did = chronicleChange(t, sim, chron);
    if (did) { renderPanel(did === 'keep'); return; }
    if (t.id === 'mode') map.set({ mode: t.value });
    else if (t.id === 'style') map.set({ style: t.value });
    else if (t.id === 'years') map.set({ eventYears: +t.value });
    else if (t.dataset.group) { const s = new Set(map.opts.groups); t.checked ? s.add(t.dataset.group) : s.delete(t.dataset.group); map.set({ groups: s }); }
    else if (t.dataset.layer) map.set({ layers: { ...map.opts.layers, [t.dataset.layer]: t.checked } });
    else return;
    renderKey(); savePrefs();
  });
  let cursorYear = null;
  const chartMove = (e) => {
    if (tab !== 'census' || detail) return;
    const c = e.target.closest?.('figure.chart canvas');
    let year = null;
    if (c) { const r = c.getBoundingClientRect(); year = Math.round(((e.clientX - r.left - 1) / (r.width - 6)) * (sim.history.length - 1)); }
    if (year !== cursorYear) { cursorYear = year; drawCharts($('body'), sim, year); }
  };
  $('body').addEventListener('pointermove', chartMove);
  $('body').addEventListener('pointerdown', chartMove);
  $('body').addEventListener('pointerleave', () => { if (tab === 'census' && !detail && cursorYear != null) { cursorYear = null; drawCharts($('body'), sim, null); } });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, select, textarea')) return;
    if (e.key === 'Enter' && e.target.classList?.contains('who')) { e.preventDefault(); e.target.click(); return; }
    if (e.key === ' ' && !e.target.closest?.('button, summary')) { e.preventDefault(); setPlaying(!playing); }
    else if (e.key === 'Escape') { if (layersOpen) openLayers(false); else if (detail) back(); }
  });
  // the top bar can wrap to a second line as its figures grow; the panels below must move with it
  if (window.ResizeObserver) new ResizeObserver(() => layout()).observe($('bar'));
  window.addEventListener('resize', () => { layout(); if (tab === 'census' && !detail) drawCharts($('body'), sim, null); });
  window.addEventListener('hashchange', () => { const s = hashSeed(); if (s != null && s !== seed) build(s); });
  const redrawTheme = () => { if (tab === 'census' && !detail && sim) drawCharts($('body'), sim, null); };
  new MutationObserver(redrawTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', redrawTheme);
  document.fonts?.ready.then(() => map.request());
  document.fonts?.addEventListener?.('loadingdone', () => map.request());
  for (const f of ['16px "IM Fell English"', 'italic 16px "IM Fell English"', '700 16px "Cinzel"']) document.fonts?.load(f).then(() => map.request()).catch(() => {});

  openSide(sideOpen);
  window.fws = { get sim() { return sim; }, get map() { return map; }, get seed() { return seed; }, select, advance, build };
  build(hashSeed() ?? randomSeed());
}

try { start(); } catch (err) {
  console.error(err);
  const st = document.getElementById('stage');
  if (st) st.textContent = `The atlas could not start (${err && err.message}). ${String(err && err.stack).split('\n').slice(1, 3).join(' ')}`;
}
window.addEventListener('error', (e) => { const st = document.getElementById('stage'); if (st && !document.getElementById('loading').hidden) st.textContent = `Error: ${e.message} at ${e.filename}:${e.lineno}`; });

