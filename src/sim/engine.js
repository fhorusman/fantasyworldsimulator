// Simulation core: shared state, the event chronicle and the one-year tick.
import { RNG, clamp } from '../core/rng.js';
import { Namer } from '../core/names.js';
import { GW, GH, N, CELL, B, isForestBiome } from '../gen/constants.js';
const GB = 160, GBX = Math.ceil((GW * CELL) / GB), GBY = Math.ceil((GH * CELL) / GB);
const bucketOf = (x, y) => Math.min(GBY - 1, Math.max(0, Math.floor(y / GB))) * GBX + Math.min(GBX - 1, Math.max(0, Math.floor(x / GB)));
import { RACES } from './defs.js';
import * as religion from './religion.js';
import * as myth from './myth.js';
import * as holy from './holy.js';
import * as folk from './folk.js';
import * as rites from './rites.js';
import * as creed from './creed.js';
import * as ties from './ties.js';
import * as cults from './cults.js';
import * as saints from './saints.js';
import * as prophecy from './prophecy.js';
import * as outer from './outer.js';
import * as culture from './culture.js';
import * as ways from './ways.js';
import * as mind from './mind.js';
import * as aim from './aim.js';
import * as body from './body.js';
import * as settle from './settlements.js';
import * as realms from './realms.js';
import * as tribal from './tribal.js';
import { voice, VOICE } from './voice.js';
import { handsFor, handName } from './hands.js';
import * as echoes from './echoes.js';
import * as coined from './coined.js';
import * as song from './song.js';
import * as demography from './demography.js';
import * as diplomacy from './diplomacy.js';
import * as war from './war.js';
import * as logistics from './logistics.js';
import * as nature from './nature.js';
import * as monsters from './monsters.js';
import * as apex from './apex.js';
import * as demon from './demon.js';
import * as calamity from './calamity.js';
import * as undead from './undead.js';
import * as legends from './legends.js';
import * as rulers from './rulers.js';
import * as frontiers from './frontiers.js';
import * as finance from './finance.js';
import * as crafts from './crafts.js';
import * as mages from './mages.js';
import * as trade from './trade.js';
import * as slavery from './slavery.js';
import * as lawless from './lawless.js';
import * as cohesion from './cohesion.js';
import * as roads from './roads.js';
import * as greatWorks from './wonders.js';

// records about what heroes do are filed apart from what the sovereign does
const HERO_SUBS = new Set(['hero-called', 'assassin', 'assassin-saved', 'assassin-after', 'hero-deed', 'hero-death', 'hero-fall', 'hero-meeting', 'hero-duel', 'heroes-friend', 'heroes-rival', 'heroes-party', 'heroes-enemy', 'party-split', 'summit', 'companion', 'companion-fell', 'parting', 'betrayal', 'sabotage', 'romance', 'heart-rivals', 'heart-split', 'sworn-hearts', 'harem', 'harem-broken', 'trial', 'redemption', 'redemption-refused', 'breaking', 'guard', 'hero-raid', 'duel', 'retreat', 'epic', 'sacrifice', 'backstab', 'hero-crowned', 'hero-freed', 'hero-captive', 'hero-captive-death', 'disguise', 'child-turns', 'unmasked', 'child-strikes']);

// small grammar fixes applied to every record: war names that already carry "The", counts of one, empty spans
const tidy = (t) => typeof t !== 'string' ? t : t
  .replace(/\b([Tt])he The\b/g, '$1he')
  .replace(/\bof the The\b/g, 'of the')
  .replace(/(^|[^\d,.])1 (year|day|settlement|place|realm|soldier|warrior|companion)s\b/g, '$11 $2')
  .replace(/^0 years?$/, 'less than a year')
  .replace(/\b0 people (died|perished)\./g, 'No one $1.')
  .replace(/\bAfter 0 years and\b/g, 'Within a year and for');

const NO_TABLES = Object.freeze([]); // most records have no tables; they share one empty list

export class Sim {
  constructor(world, feat) {
    this.world = world;
    this.feat = feat;
    this.rng = new RNG(`history:${world.seed}`);
    this.namer = feat.namer;
    this.year = 0;
    this.settlements = [];
    this.realms = [];
    this.chars = [];
    this.gods = [];
    this.religions = [];
    this.dens = [];
    this.bands = [];
    this.beasts = [];
    this.wars = [];
    this.alliances = [];
    this.events = [];
    this.retired = []; // rulers who gave up a throne and still live
    this.wonders = [];
    this.captives = []; // characters of rank held for ransom
    this.artifacts = [];
    this.deathSites = [];
    this.history = [];
    this.owner = new Int32Array(N).fill(-1);
    this.blight = new Float32Array(N);
    this.scorch = new Float32Array(N);
    this.flood = new Float32Array(N);
    this.cleared = new Uint8Array(N);
    this.danger = new Float32Array(N);
    this.resourceByCell = new Map();
    for (const r of feat.resources) this.resourceByCell.set(r.cell, r);
    this.version = { terrain: 1, owner: 1, places: 1 };
    this.adj = new Map();
    this.touched = true;
  }

  init() {
    religion.initFaith(this);
    myth.initMyth(this);
    monsters.initMonsters(this);
    this.weather = [];
    this.computeDanger();
    settle.initRealms(this);
    monsters.settleBeasts(this);
    this.computeDanger();
    settle.computeTerritory(this);
    logistics.initNavies(this);
    diplomacy.initDiplomacy(this);
    greatWorks.initWonders(this);
    crafts.initCrafts(this);
    mages.initMages(this);
    holy.initHoly(this);
    folk.initFolk(this);
    rites.initRites(this);
    creed.initCreed(this);
    ties.initTies(this);
    cults.initCults(this);
    saints.initSaints(this);
    prophecy.initProphecy(this);
    outer.initOuter(this);
    culture.initCulture(this);
    ways.initWays(this);
    mind.initMinds(this);
    body.initBodies(this);
    aim.initAims(this);
    song.initSongs(this);
    this.refreshStats();
    this.noteTerritories();
    this.record();
    return this;
  }

  opinion(a, b) { return diplomacy.opinion(this, a, b); }
  addOpinion(a, b, v) { diplomacy.addOpinion(this, a, b, v); }
  grievance(a, b, value, reason) { return diplomacy.grievance(this, a, b, value, reason); }
  climateAt(x, y) { return nature.climateAt(this, x, y); }

  // ---- lookups --------------------------------------------------------------
  aliveRealms() { return this.realms.filter((r) => r.alive); }
  // a realm's living places in id order, rebuilt only after some place changed hands or state
  placesIndex() {
    if (this._placesAt !== settle.placesClock.n || this._placesLen !== this.settlements.length) {
      const by = new Map(), alive = [];
      for (const s of this.settlements) {
        if (s.state !== 'alive') continue;
        alive.push(s);
        let a = by.get(s.realm); if (!a) by.set(s.realm, (a = [])); a.push(s);
      }
      this._places = by; this._alive = alive; this._placesAt = settle.placesClock.n; this._placesLen = this.settlements.length;
    }
    return this._places;
  }
  placesOf(realm) { const a = this.placesIndex().get(realm.id); return a ? a.slice() : []; }
  countPlaces(realm) { return this.placesIndex().get(realm.id)?.length ?? 0; }
  aliveSettlements() { this.placesIndex(); return this._alive.slice(); }
  ruler(realm) { return realm.ruler != null ? this.chars[realm.ruler] : null; }
  capital(realm) {
    const c = this.settlements[realm.capital];
    return c && c.state === 'alive' && c.realm === realm.id ? c : null;
  }
  age(ch) { return this.year - ch.born; }
  rulerTitle(realm, ch = this.ruler(realm)) {
    if (!ch) return 'no ruler';
    return `${realms.titleFor(realm, ch)} ${realms.fullName(ch)}`;
  }
  placeName(i) {
    const r = this.feat.regions[this.feat.regionOf[i]];
    if (r) return r.name;
    const l = this.feat.regions[this.feat.landRegion[i]];
    return l ? l.name : 'the wilds';
  }
  // places sit still, so a coarse grid of 160 km squares finds the near ones without walking the whole list
  grid() {
    const G = this._grid || (this._grid = { cells: Array.from({ length: GBX * GBY }, () => []), n: 0 });
    for (; G.n < this.settlements.length; G.n++) {
      const s = this.settlements[G.n];
      G.cells[bucketOf(s.x, s.y)].push(s);
    }
    return G.cells;
  }
  // is any living place strictly within a square of half-width h around (x, y)?
  anyPlaceInBox(x, y, h) {
    const cells = this.grid();
    const x0 = Math.max(0, Math.floor((x - h) / GB)), x1 = Math.min(GBX - 1, Math.floor((x + h) / GB));
    const y0 = Math.max(0, Math.floor((y - h) / GB)), y1 = Math.min(GBY - 1, Math.floor((y + h) / GB));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (const s of cells[j * GBX + i]) if (s.state === 'alive' && Math.abs(s.x - x) < h && Math.abs(s.y - y) < h) return true;
    return false;
  }
  nearestSettlement(x, y, test = () => true, maxD = 1e9) {
    const cells = this.grid();
    const bx = Math.min(GBX - 1, Math.max(0, Math.floor(x / GB))), by = Math.min(GBY - 1, Math.max(0, Math.floor(y / GB)));
    const kMax = Math.max(bx, GBX - 1 - bx, by, GBY - 1 - by) + 1 + Math.ceil(Math.max(-x, x - GBX * GB, -y, y - GBY * GB, 0) / GB);
    let best = null, bd = maxD;
    for (let k = 0; k <= kMax; k++) {
      for (let j = by - k; j <= by + k; j++) {
        if (j < 0 || j >= GBY) continue;
        const edge = j === by - k || j === by + k;
        for (let i = bx - k; i <= bx + k; i += edge ? 1 : 2 * k || 1) {
          if (i < 0 || i >= GBX) continue;
          for (const s of cells[j * GBX + i]) {
            if (s.state !== 'alive') continue;
            const d = Math.hypot(s.x - x, s.y - y);
            // the same pick as a walk in id order: the nearest, and of equals the oldest
            if ((d < bd || (best && d === bd && s.id < best.id)) && test(s)) { bd = d; best = s; }
          }
        }
      }
      if (k * GB > bd) break; // every square further out lies beyond the best found
    }
    return best;
  }
  settlementsNear(x, y, radius, test = () => true) {
    const cells = this.grid(), out = [];
    const x0 = Math.max(0, Math.floor((x - radius) / GB)), x1 = Math.min(GBX - 1, Math.floor((x + radius) / GB));
    const y0 = Math.max(0, Math.floor((y - radius) / GB)), y1 = Math.min(GBY - 1, Math.floor((y + radius) / GB));
    const cand = [];
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (const s of cells[j * GBX + i]) if (s.state === 'alive' && Math.abs(s.x - x) <= radius && Math.abs(s.y - y) <= radius) cand.push(s);
    cand.sort((a, b) => a.id - b.id); // in id order, as before, so the test runs in the same order
    for (const s of cand) if (Math.hypot(s.x - x, s.y - y) <= radius && test(s)) out.push(s);
    return out;
  }

  // ---- chronicle ------------------------------------------------------------
  log(e) {
    // the chronicle's voice wraps the dry record in a reaction and a spoken line; the record itself stays whole (see voice.js)
    this._spoke = [];
    const v = e.sub === 'echo' ? { lead: '', tail: e.say } : voice(this, e.cat === 'demon' && HERO_SUBS.has(e.sub) ? { ...e, cat: 'hero' } : e);
    // an echo tells itself (echoes.js)
    const echo = e.sub === 'echo';
    const hands = echo ? null : handsFor(this, e, this.events.length);
    const spoke = this._spoke || [];
    const said = VOICE.on ? coined.idiom(this, e, this.events.length) : null; // a people's own idiom (coined.js)
    this._spoke = [];
    const ev = {
      id: this.events.length, year: this.year, cat: e.cat === 'demon' && HERO_SUBS.has(e.sub) ? 'hero' : e.cat, sub: e.sub || null, title: tidy(e.title), text: tidy([v?.lead, e.text, hands?.text, v?.tail, said].filter(Boolean).join(' ')), plain: v || said ? tidy(e.text) : undefined,
      x: e.x ?? null, y: e.y ?? null, fields: (e.fields || []).map((f) => (Array.isArray(f) ? [f[0], tidy(f[1])] : f)), tables: e.tables?.length ? e.tables : NO_TABLES,
      causes: [...new Set((e.causes || []).filter((c) => c != null && c >= 0 && c < this.events.length))],
      effects: [], realms: [...new Set((e.realms || []).filter((r) => r != null))],
      settlements: [...new Set((e.settlements || []).filter((s) => s != null))],
      importance: e.importance || 2,
      // the road an army or fleet took, drawn on the map; whole km are plenty for a line on the map and keep it small
      route: e.route ? e.route.map((p) => [Math.round(p[0]), Math.round(p[1])]) : null,
    };
    if ((ev.x == null || ev.y == null) && ev.settlements.length) {
      const s = this.settlements[ev.settlements[0]];
      ev.x = s.x; ev.y = s.y;
    }
    if ((ev.x == null || ev.y == null) && ev.realms.length) {
      const r = this.realms[ev.realms[0]];
      const s = this.settlements[r.capital];
      if (s) { ev.x = s.x; ev.y = s.y; }
    }
    if (ev.cat === 'rise' && ev.realms.length) { const par = this.realms[ev.realms[0]]?.parent; if (par != null && !ev.realms.includes(par)) ev.realms.push(par); } // a breakaway shares its record with the realm it left
    // the named people in this record: those who had a hand in it, and those whose words are in the final text
    const named = new Set([...(hands?.ids || []), ...(e.hands || []), ...spoke.filter((p) => ev.text.includes(handName(p))).map((p) => p.id)]);
    if (named.size) { ev.hands = [...named]; for (const id of ev.hands) this.hands.people[id].history.push(ev.id); }
    this.events.push(ev);
    if (!echo) { echoes.note(this, ev, e.voice); coined.note(this, ev, e.voice); song.note(this, ev, e.voice); }
    if (ev.cat === 'rise') this.territoryDirty = true;
    for (const c of ev.causes) this.events[c].effects.push(ev.id);
    for (const r of ev.realms) {
      const h = this.realms[r].history;
      h.push(ev.id);
    }
    for (const s of ev.settlements) this.settlements[s].history.push(ev.id);
    return ev.id;
  }

  // a realm remembers what hurt or helped it, so later events can cite causes
  remember(realm, key, eventId, extra = {}) { realm.memory[key] = { event: eventId, year: this.year, ...extra }; }
  recall(realm, key, within = 12) {
    const m = realm.memory[key];
    return m && this.year - m.year <= within ? m : null;
  }
  causesOf(realm, keys, within = 12) {
    return keys.map((k) => this.recall(realm, k, within)?.event).filter((v) => v != null);
  }

  // ---- territory-wide helpers ----------------------------------------------
  computeDanger() {
    this.danger.fill(0);
    const stamp = (x, y, radius, value) => {
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        const X = cx + dx, Y = cy + dy;
        if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
        const d = Math.hypot(dx, dy) / radius;
        if (d <= 1) this.danger[Y * GW + X] += value * (1 - d * d);
      }
    };
    for (const d of this.dens) if (d.alive) {
      const sp = d.species;
      stamp(d.x, d.y, 11, clamp((d.pop / sp.cap) * 0.55, 0.05, 0.85));
    }
    for (const b of this.beasts) if (b.alive) stamp(b.x, b.y, Math.round(b.radius * 1.15), 1.25);
  }

  burn(cell, severity = 1) {
    if (!isForestBiome(this.world.biome[cell])) return false;
    this.scorch[cell] = Math.max(this.scorch[cell], severity);
    this.version.terrain++;
    return true;
  }

  population() {
    let living = 0, dead = 0;
    const byRace = {};
    for (const s of this.settlements) {
      if (s.state !== 'alive') continue;
      byRace[s.race] = (byRace[s.race] || 0) + s.pop;
      if (s.race === 'undead') dead += s.pop; else living += s.pop;
    }
    return { living: Math.round(living), undead: Math.round(dead), byRace };
  }

  refreshStats() {
    for (const r of this.realms) { r.population = 0; r.places = 0; r.area = 0; r.workers = 0; r.ages = [0, 0, 0]; }
    for (const s of this.settlements) {
      if (s.state !== 'alive') continue;
      const r = this.realms[s.realm];
      r.population += s.pop; r.places++;
      const a = demography.agesOf(s);
      r.workers += demography.hands(s); for (let k = 0; k < 3; k++) r.ages[k] += s.pop * a[k];
    }
    for (let i = 0; i < N; i++) { const o = this.owner[i]; if (o >= 0) this.realms[o].area++; }
    for (const r of this.realms) { r.area *= CELL * CELL; r.soldiers = r.alive ? war.soldiersOf(this, r) : 0; }
    frontiers.garrisons(this);
  }

  // a new realm's extent is only known once the borders have been drawn that year
  noteTerritories() {
    for (let i = this.events.length - 1; i >= 0; i--) {
      const e = this.events[i];
      if (e.year < this.year) break;
      const area = e.cat === 'rise' && this.realms[e.realms[0]]?.area;
      if (area && !e.fields.some((f) => f[0] === 'Territory')) e.fields.push(['Territory', `${Math.round(area).toLocaleString('en-US')} km²`]);
    }
  }

  record() {
    const p = this.population();
    let monsterCount = 0;
    for (const d of this.dens) if (d.alive) monsterCount += d.pop;
    // the most populous realm of the year, kept for the summaries
    let top = null;
    for (const r of this.realms) if (r.alive && r.race !== 'undead' && (!top || r.population > top.population)) top = r;
    this.history.push({
      top: top ? [top.id, Math.round(top.population)] : null,
      year: this.year, living: p.living, undead: p.undead, byRace: Object.fromEntries(Object.entries(p.byRace).map(([k, v]) => [k, Math.round(v)])),
      realms: this.aliveRealms().length, settlements: this.aliveSettlements().length, monsters: Math.round(monsterCount), wars: this.wars.filter((w) => w.active).length, mages: mages.greatMages(this).length,
    });
  }

  // ---- one year --------------------------------------------------------------
  tick() {
    this.year++;
    this.yearStart = this.events.length;
    settle.refreshCache(this);
    nature.climate(this);
    nature.disasters(this);
    calamity.year(this);
    settle.harvest(this);
    demography.migrate(this);
    nature.plagues(this);
    trade.year(this);
    slavery.year(this);
    finance.budget(this);
    lawless.year(this);
    settle.economy(this);
    logistics.navies(this);
    realms.characters(this);
    tribal.gatherings(this);
    cohesion.year(this);
    roads.year(this);
    ways.year(this);
    realms.internalPolitics(this);
    religion.faith(this);
    myth.year(this);
    holy.year(this);
    folk.year(this);
    rites.year(this);
    creed.year(this);
    ties.year(this);
    cults.year(this);
    saints.year(this);
    prophecy.year(this);
    outer.year(this);
    crafts.year(this);
    mages.year(this);
    diplomacy.diplomacy(this);
    war.declarations(this);
    war.wage(this);
    realms.hordes(this);
    undead.undead(this);
    monsters.ecology(this);
    monsters.prowl(this);
    monsters.beasts(this);
    monsters.expeditions(this);
    apex.year(this);
    demon.year(this);
    legends.legends(this);
    greatWorks.year(this);
    frontiers.claims(this);
    settle.fortify(this);
    frontiers.pioneers(this);
    frontiers.clashes(this);
    settle.lifecycle(this);
    realms.lifecycle(this);
    rulers.reign(this);
    mages.replenish(this);
    mind.year(this);
    body.year(this);
    aim.year(this);
    nature.recover(this);
    echoes.year(this);
    coined.year(this);
    // no realm ends the year with a dead ruler on its throne
    for (const r of this.realms) if (r.alive && !this.ruler(r)?.alive) realms.succession(this, r, this.ruler(r), null);
    if (this.year % 3 === 0) this.computeDanger();
    if (this.territoryDirty || this.year % 4 === 0) settle.computeTerritory(this);
    culture.year(this); // after the year's borders and realms are settled (stage 38)
    song.year(this);    // songs are made, sung, spread and forgotten once the year's lives and records are in (stage 43)
    this.refreshStats();
    this.noteTerritories();
    this.record();
    this.version.places++;
  }
}

export function createSim(world, feat) { return new Sim(world, feat).init(); }
export { RACES };
