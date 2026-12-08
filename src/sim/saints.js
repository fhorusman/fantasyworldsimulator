// Stage 32: the dead, saints and ascension. A named person who dies in a way people remember (a heretic burned, a founder, a high
// priest of long service, a keeper killed at a shrine, an innocent killed in a feud) may be venerated, and a venerated one may be
// named a saint by their faith's high priest. A saint has a shrine that draws offerings, miracles (real only if the god is real),
// jubilee feasts counted in years since the death, and, rarely, an ascension. What the faithful say of the dead comes from the
// world's cosmos. Own stream `saints:<seed>`.
import { RNG } from '../core/rng.js';
import { RACES } from './defs.js';
import * as folk from './folk.js';
import { earn } from './finance.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const MAX_ACTIVE = 14;
const GOOD = ['pious', 'merciful', 'just', 'wise', 'idealist', 'generous', 'patient'];
const HOLY_ROLES = ['head', 'abbot', 'oracle', 'warden', 'master', 'knight', 'priest', 'preacher'];
// what each world's faiths say becomes of the dead, by the cosmic frame of stage 25
export const AFTERLIFE = {
  cycle: { label: 'rebirth', says: 'The dead are born again, higher or lower by their deeds, and a saint is one who has no more rebirths to make.', fate: 'is said to have stepped off the wheel and will not be born again' },
  duel: { label: 'judgement', says: 'The dead are weighed. The just stand with the light and the cruel with the dark, and a saint is one the light has named.', fate: 'is said to stand with the light' },
  succession: { label: 'the halls of the elders', says: 'The dead go down to the halls the old gods left, and a saint is one the living gods have called up out of them.', fate: 'is said to have been called up from the halls of the dead' },
  hidden: { label: 'the covenant', says: 'The dead sleep until the Maker calls them, and a saint is one who is promised to wake first.', fate: 'is said to be promised the first waking' },
  none: { label: 'no one’s keeping', says: 'No power keeps the dead. A saint is a name the living keep alive, and some say that is all any afterlife is.', fate: 'is remembered by the living, which some say is all there is' },
};

export function initSaints(sim) {
  const frame = sim.cosmos?.frame || 'none';
  if (sim.cosmos) sim.cosmos.afterlife = AFTERLIFE[frame];
  sim.saints = { rng: new RNG(`saints:${sim.world.seed}`), list: [], tally: { acclaimed: 0, canonized: 0, miracles: 0, falseMiracles: 0, feasts: 0, forgotten: 0, translated: 0, desecrated: 0, ascended: 0 }, kinds: {} };
}

const F = (sim) => sim.folk, nm = (p) => folk.fullName(p);
const isAlive = (sim, p) => folk.isAlive(sim, p);
const after = (sim) => AFTERLIFE[sim.cosmos?.frame || 'none'];
const active = (sim) => sim.saints.list.filter((c) => c.state !== 'forgotten');

function log(sim, c, { title, text, at, realms = [], importance = 2, fields = [] }) {
  const faith = c.faith != null ? sim.religions[c.faith] : null;
  const id = sim.log({ cat: 'religion', sub: 'saint', title, text, x: at?.x, y: at?.y, realms: realms.filter((v) => v != null), settlements: at?.id != null && at.type ? [at.id] : [], importance, fields: [['Saint', nm(F(sim).people[c.person])], ...(faith ? [['Faith', faith.name]] : []), ...fields] });
  c.history.push(id); c.lastEvent = id;
  return id;
}
const KIND_TEXT = { martyr: 'burned for what they taught', prophet: 'a prophet whose words came true', founder: 'who founded the faith', head: 'high priest of long service', defender: 'killed keeping a holy place', holy: 'a servant of the temple', victim: 'killed in a blood feud with no fault of their own' };

// ---- candidates ----------------------------------------------------------------------------------------------
function kindOf(sim, p, s) {
  const cause = s.cause || p.cause || '';
  const rel = p.faith != null ? sim.religions[p.faith] : null;
  const good = p.traits.some((t) => GOOD.includes(t));
  if (/prophesying/.test(cause)) return { kind: 'martyr', w: 0.45, fame: 24 };
  if ((p.prophecies || 0) >= 1 && p.faith != null) return { kind: 'prophet', w: 0.3, fame: 26 };
  if (/burned for heresy/.test(cause)) return { kind: 'martyr', w: 0.6, fame: 25, folk: true };
  if (rel && rel.founder === p.id) return { kind: 'founder', w: 0.5, fame: 30 };
  if (p.role === 'head' && sim.year - p.since >= 0 && s.age - (p.since - p.born) >= 15) return { kind: 'head', w: good ? 0.1 : 0.03, fame: 22 };
  if (['warden', 'knight'].includes(p.role) && /kill|slain|slew|hang|rope/.test(cause)) return { kind: 'defender', w: 0.25, fame: 20 };
  if (/blood feud/.test(cause) && p.traits.some((t) => GOOD.includes(t))) return { kind: 'victim', w: 0.05, fame: 14 };
  if (HOLY_ROLES.includes(p.role) && p.deeds.length >= 2 && good) return { kind: 'holy', w: 0.07, fame: 12 };
  return null;
}

function scan(sim) {
  const S = sim.saints, rng = S.rng;
  if (active(sim).length >= MAX_ACTIVE) return;
  for (const p of F(sim).people) {
    if (p._weighed || p.saint != null || p.cult != null || p.disgraced) continue;
    const s = folk.stateOf(sim, p);
    if (s.alive) continue;
    const years = sim.year - s.died;
    if (years < 3) continue;
    p._weighed = true; // each death is weighed once
    if (years > 60) continue;
    const k = kindOf(sim, p, s);
    if (!k || !rng.chance(k.w)) continue;
    if (!p.alive) { /* settled */ } else { p.alive = false; p.died = s.died; p.cause = s.cause; F(sim).tally.deaths++; }
    acclaim(sim, p, s, k);
    if (active(sim).length >= MAX_ACTIVE) return;
  }
}

function acclaim(sim, p, s, k) {
  const S = sim.saints, rng = S.rng, town = sim.settlements[p.town];
  const realm = town && town.realm != null ? sim.realms[town.realm] : null;
  const rel = p.faith != null ? sim.religions[p.faith] : null;
  const pr = sim.creed?.list.find((h) => h.person === p.id);
  const faith = k.kind === 'martyr' ? (pr?.newFaith ?? p.faith) : p.faith;
  const c = { id: S.list.length, person: p.id, faith, town: town.id, realm: realm?.id ?? null, kind: k.kind, folk: !!k.folk && pr?.newFaith == null, died: s.died, since: sim.year, state: 'venerated', fame: k.fame, miracles: 0, canonized: null, feasts: 0, nextFeast: null, history: [], lastEvent: null, ascended: null, shrine: null, bones: true, patron: false };
  S.list.push(c); S.tally.acclaimed++; S.kinds[k.kind] = (S.kinds[k.kind] || 0) + 1; p.saint = c.id;
  const a = after(sim), fa = faith != null ? sim.religions[faith] : null;
  const id = log(sim, c, { title: `${nm(p)} is venerated at ${town.name}`, at: town, realms: [realm?.id], importance: 2,
    text: `${s.died === sim.year ? 'Newly dead' : `${sim.year - s.died} years dead`}, ${folk.titleOf(p)} ${nm(p)} of ${town.name}, ${KIND_TEXT[k.kind]}, is now prayed to by the people of ${town.name}. They say ${p.female ? 'she' : 'he'} ${a.fate}.${c.folk ? ' The temple has not named ' + (p.female ? 'her' : 'him') + ', and does not mean to.' : ''}`,
    fields: [['Died', `Year ${s.died}${s.cause ? `, ${s.cause}` : ''}`], ['Why remembered', KIND_TEXT[k.kind]], ['Town', town.name], ['What the faithful say', a.says]] });
  folk.deed(sim, p, `Venerated after death at ${town.name}.`, id);
  void rel; void fa;
}

// ---- veneration, miracles, canonization ----------------------------------------------------------------------
function godReal(sim, c) {
  const rel = c.faith != null ? sim.religions[c.faith] : null;
  return !!rel && sim.gods[rel.god].real !== false;
}
function headOf(sim, c) {
  const id = sim.folk.heads[c.faith];
  const h = id != null ? F(sim).people[id] : null;
  return h && isAlive(sim, h) ? h : null;
}
function step(sim, c) {
  const S = sim.saints, rng = S.rng, p = F(sim).people[c.person], town = sim.settlements[c.town];
  const realm = town.realm != null && sim.realms[town.realm]?.alive ? sim.realms[town.realm] : null;
  // the shrine changes hands: the faithful lose or keep it
  if (c.state === 'canonized' || c.state === 'ascended') {
    if (realm && c.realm !== realm.id) shrineMoved(sim, c, town, realm);
    if (realm && c.shrine) earn(sim, realm, 'pilgrims', Math.min(40, c.fame * (c.patron ? 0.9 : 0.5)));
  }
  c.fame = Math.max(0, c.fame + (c.state === 'venerated' ? rng.range(-0.8, 1.4) : rng.range(-0.3, 0.5)));
  // miracles at the tomb: real ones only where the god is
  if (c.fame > 8 && rng.chance(0.006)) {
    const real = godReal(sim, c);
    if (real || rng.chance(0.5)) {
      c.miracles++; c.fame += real ? 12 : 5; S.tally[real ? 'miracles' : 'falseMiracles']++;
      const what = rng.pick(['a lame boy walked from the tomb', 'a dry spring ran at the foot of the tomb', 'the sick were healed who touched the tomb', 'a blind woman saw at the tomb', 'oil rose from the tomb in a drought']);
      log(sim, c, { title: `A miracle is told at the tomb of ${nm(p)}`, at: town, realms: [realm?.id], importance: 2,
        text: `At ${town.name} it was told that ${what}. The faithful of ${sim.religions[c.faith]?.name || 'the town'} came in crowds to pray to ${nm(p)}.${real ? '' : ' No god answered; the tale grew by itself.'}`,
        fields: [['Told', what], ['Truth', real ? 'the god answered' : 'No god answered (viewer only)'], ['Miracles so far', String(c.miracles)]] });
    }
  }
  // the faith names a saint
  if (c.state === 'venerated' && !c.folk && c.faith != null && c.fame >= 55 && sim.year - c.since >= 8) {
    const head = headOf(sim, c);
    if (head && rng.chance(0.08)) canonize(sim, c, head, town, realm);
  }
  // forgotten
  if (c.state === 'venerated' && c.fame <= 0 && sim.year - c.since > 20) forget(sim, c, town, 'no one came to the tomb', realm);
  if ((c.state === 'canonized') && c.fame < 8 && rng.chance(0.03)) forget(sim, c, town, 'the shrine fell quiet', realm);
  // jubilee feasts: counted in years since the death
  if (c.state === 'canonized' || c.state === 'ascended') {
    if (c.nextFeast != null && sim.year >= c.nextFeast) feast(sim, c, p, town, realm);
    if (c.state === 'canonized' && sim.year - c.canonized >= 70 && godReal(sim, c) && c.fame >= 120 && c.miracles >= 3 && rng.chance(0.008)) ascend(sim, c, p, town, realm);
  }
}
function canonize(sim, c, head, town, realm) {
  const S = sim.saints, rng = S.rng, p = F(sim).people[c.person], fa = sim.religions[c.faith];
  c.state = 'canonized'; c.canonized = sim.year; c.shrine = `${town.name} shrine of ${p.name}`; c.nextFeast = sim.year + rng.int(25, 40); S.tally.canonized++;
  fa.zeal = Math.min(1, fa.zeal + 0.01);
  const id = log(sim, c, { title: `${nm(p)} is named a saint of the ${fa.name}`, at: town, realms: [realm?.id], importance: 3,
    text: `${folk.titleOf(head)} ${nm(head)} named ${nm(p)} a saint of the ${fa.name}, ${sim.year - c.died} years after ${p.female ? 'her' : 'his'} death. A shrine will stand at ${town.name}, and the bones, ${c.miracles ? `where ${c.miracles} miracle${c.miracles === 1 ? ' was' : 's were'} told,` : 'long prayed to,'} will rest there. Pilgrims will bring offerings to ${realm ? realm.name : 'the town'}.`,
    fields: [['Named by', nm(head)], ['Years since death', String(sim.year - c.died)], ['Shrine', c.shrine], ['Miracles told', String(c.miracles)]] });
  folk.deed(sim, head, `Named ${nm(p)} a saint.`, id); folk.deed(sim, p, `Named a saint of the ${fa.name}.`, id);
  c.realm = realm?.id ?? null;
}
function feast(sim, c, p, town, realm) {
  const S = sim.saints, rng = S.rng, yrs = sim.year - c.died;
  c.feasts++; S.tally.feasts++; c.nextFeast = sim.year + rng.int(25, 40);
  const rel = sim.religions[c.faith];
  c.fame += 6;
  log(sim, c, { title: `The feast of ${nm(p)}, ${yrs} years since ${p.female ? 'her' : 'his'} death`, at: town, realms: [realm?.id], importance: 2,
    text: `The ${rel.name} kept the feast of ${nm(p)} at ${town.name}, ${yrs} years since ${p.female ? 'her' : 'his'} death. ${c.bones ? 'The bones were carried through the streets.' : 'The shrine was empty, and the feast was kept without them.'}`,
    fields: [['Years since death', String(yrs)], ['Shrine', c.shrine || ''], ['Feasts so far', String(c.feasts)]] });
}
function ascend(sim, c, p, town, realm) {
  const S = sim.saints;
  c.state = 'ascended'; c.ascended = sim.year; c.patron = true; S.tally.ascended++;
  const fa = sim.religions[c.faith];
  log(sim, c, { title: `${nm(p)} ascends and is made a patron`, at: town, realms: [realm?.id], importance: 4,
    text: `After ${c.miracles} miracles and ${sim.year - c.died} years, the ${fa.name} hold that ${nm(p)} has been taken up and now stands beside ${sim.gods[fa.god].name} as the patron of ${town.name}. The shrine's offerings double.`,
    fields: [['Years since death', String(sim.year - c.died)], ['Miracles', String(c.miracles)], ['Patron of', town.name]] });
  if (realm) realm.legitimacy = Math.min(100, (realm.legitimacy || 50) + 3);
}
function forget(sim, c, town, why, realm) {
  const p = F(sim).people[c.person];
  c.state = 'forgotten'; c.forgotten = sim.year; sim.saints.tally.forgotten++;
  log(sim, c, { title: `${nm(p)} is forgotten at ${town.name}`, at: town, realms: [realm?.id], importance: 1,
    text: `${why[0].toUpperCase()}${why.slice(1)}, and ${nm(p)}, dead ${sim.year - c.died} years, is prayed to no more at ${town.name}.`, fields: [['Years since death', String(sim.year - c.died)]] });
}
function shrineMoved(sim, c, town, realm) {
  const S = sim.saints, p = F(sim).people[c.person], fa = sim.religions[c.faith];
  const from = c.realm != null ? sim.realms[c.realm] : null;
  c.realm = realm.id;
  if (realm.religion === c.faith) return; // a realm of the same faith keeps the shrine
  const home = sim.settlements.filter((s) => s.type === 'town' && s.pop > 0 && s.realm != null && s.id !== town.id && sim.realms[s.realm]?.alive && sim.realms[s.realm].religion === c.faith && dist(s, town) < 400).sort((a, b) => dist(a, town) - dist(b, town))[0];
  if (home) { // the faithful carry the bones away
    c.town = home.id; c.realm = home.realm; c.shrine = `${home.name} shrine of ${p.name}`; S.tally.translated++;
    c.fame = Math.max(0, c.fame - 8);
    log(sim, c, { title: `The bones of ${nm(p)} are carried from ${town.name}`, at: home, realms: [home.realm, realm.id], importance: 3,
      text: `When ${town.name} passed to ${realm.name}, which does not hold the ${fa.name}, the faithful took the bones of ${nm(p)} by night to ${home.name}, and the shrine now stands there.`, fields: [['From', town.name], ['To', home.name]] });
  } else {
    c.fame = Math.max(0, c.fame - 15); c.bones = false; c.shrine = null; c.lost = { realm: realm.id, year: sim.year }; S.tally.desecrated++;
    log(sim, c, { title: `The shrine of ${nm(p)} is desecrated`, at: town, realms: [realm.id, from?.id], importance: 3,
      text: `When ${town.name} passed to ${realm.name}, the shrine of ${nm(p)} was stripped and the bones scattered. The ${fa.name} will not forget it.`, fields: [['Taken by', realm.name]] });
    if (from && from.alive && realm.religion !== c.faith) { /* the grievance of the faith is carried by the saint war cause */ }
  }
}
// a canonized saint's shrine in a foreign hand: read by the war code as a cause (causes.js)
export function shrineHeldBy(sim, D, A) {
  if (!sim.saints) return null;
  for (const c of sim.saints.list) {
    if ((c.state !== 'canonized' && c.state !== 'ascended') || c.faith !== A.religion || c.fame < (c.lost ? 8 : 25)) continue;
    const t = sim.settlements[c.town];
    if (t && t.realm === D.id && D.religion !== c.faith) return { c, t };
  }
  return null;
}

export function year(sim) {
  if (!sim.saints || !sim.folk?.started) return;
  const S = sim.saints;
  if (sim.year % 3 === 0) scan(sim);
  for (const c of S.list) if (c.state !== 'forgotten') step(sim, c);
}
