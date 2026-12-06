// Simulation core: shared state, the event chronicle and the one-year tick.
import { RNG, clamp } from '../core/rng.js';
import { Namer } from '../core/names.js';
import { GW, GH, N, CELL, B, isForestBiome } from '../gen/constants.js';
import { RACES } from './defs.js';
import * as religion from './religion.js';
import * as settle from './settlements.js';
import * as realms from './realms.js';
import * as tribal from './tribal.js';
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
  placesOf(realm) { return this.settlements.filter((s) => s.state === 'alive' && s.realm === realm.id); }
  aliveSettlements() { return this.settlements.filter((s) => s.state === 'alive'); }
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
  nearestSettlement(x, y, test = () => true, maxD = 1e9) {
    let best = null, bd = maxD;
    for (const s of this.settlements) {
      if (s.state !== 'alive' || !test(s)) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  settlementsNear(x, y, radius, test = () => true) {
    const out = [];
    for (const s of this.settlements) {
      if (s.state === 'alive' && Math.abs(s.x - x) <= radius && Math.abs(s.y - y) <= radius && Math.hypot(s.x - x, s.y - y) <= radius && test(s)) out.push(s);
    }
    return out;
  }

  // ---- chronicle ------------------------------------------------------------
  log(e) {
    const ev = {
      id: this.events.length, year: this.year, cat: e.cat === 'demon' && HERO_SUBS.has(e.sub) ? 'hero' : e.cat, sub: e.sub || null, title: tidy(e.title), text: tidy(e.text),
      x: e.x ?? null, y: e.y ?? null, fields: (e.fields || []).map((f) => (Array.isArray(f) ? [f[0], tidy(f[1])] : f)), tables: e.tables || [],
      causes: [...new Set((e.causes || []).filter((c) => c != null && c >= 0 && c < this.events.length))],
      effects: [], realms: [...new Set((e.realms || []).filter((r) => r != null))],
      settlements: [...new Set((e.settlements || []).filter((s) => s != null))],
      importance: e.importance || 2,
      route: e.route || null, // the road an army or fleet took, drawn on the map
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
    this.events.push(ev);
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
    realms.internalPolitics(this);
    religion.faith(this);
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
    nature.recover(this);
    // no realm ends the year with a dead ruler on its throne
    for (const r of this.realms) if (r.alive && !this.ruler(r)?.alive) realms.succession(this, r, this.ruler(r), null);
    if (this.year % 3 === 0) this.computeDanger();
    if (this.territoryDirty || this.year % 4 === 0) settle.computeTerritory(this);
    this.refreshStats();
    this.noteTerritories();
    this.record();
    this.version.places++;
  }
}

export function createSim(world, feat) { return new Sim(world, feat).init(); }
export { RACES };
