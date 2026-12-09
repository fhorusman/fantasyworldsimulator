import { PATHS } from '../sim/assassins.js';
import { songsAboutCard } from './song.js';
import { aimCard } from './aim.js';
import { bodyCard } from './body.js';
import { mindCard } from './mind.js';
import { FATES as DFATES, STATUS as DSTATUS } from '../sim/dynasty.js';
import { sovLink } from './demon.js';
// Biographies: a card for any notable person, and the records that name them.
import { STATUS, statusOf } from '../sim/wonders.js';
import { notable, formsOf } from '../sim/notable.js';
import { fullName } from '../sim/realms.js';
import { RACES } from '../sim/defs.js';
import { CREEDS } from '../sim/traits.js';
import { esc, num, cap, img, link, rows } from './html.js';
import { sexIcon, whoIs } from './people.js';
import { characterTags } from './court.js';
import { END, roadList } from './demon.js';

const BADGE = { hero: ['star', '#a87a00'], demon: ['mask', '#5a1a6a'], mage: ['wand', '#7c3aa8'], outlaw: ['camp', '#7a2a1a'], ruler: ['crown', '#a8271c'] };

function kindOf(sim, c) {
  if ((c.hero != null && sim.demon?.heroes[c.hero]) || c.companionOf != null) return 'hero';
  if (c.demon || c.assassin || c.demonborn || c.consort) return 'demon';
  if (c.mage?.great) return 'mage';
  if (c.role === 'outlaw') return 'outlaw';
  return 'ruler';
}

// every record that names this person, oldest to newest: those the simulation filed for them, and those
// that write their name inside the years they lived
const cached = new Map();
export function timelineOf(sim, id) {
  const key = `${id}:${sim.events.length}`;
  const hit = cached.get(id);
  if (hit?.key === key && hit.sim === sim) return hit.ids;
  const c = sim.chars[id];
  if (!c) return [];
  const ids = new Set(c.record || []);
  if (c.hero != null) for (const e of sim.demon?.heroes[c.hero]?.events || []) ids.add(e);
  for (const e of c.mage?.history || []) ids.add(e);
  const forms = formsOf(c);
  const last = c.died ?? Infinity;
  for (const e of sim.events) {
    if (e.year < c.born - 1) continue;
    if (e.year > last + 1 && e.sub !== 'epic') break;
    if (ids.has(e.id)) continue;
    const hay = `${e.title} ${e.text} ${e.fields.map((f) => f[1]).join(' ')}`;
    for (const f of forms) {
      let at = hay.indexOf(f);
      while (at >= 0 && (/[\p{L}-]$/u.test(hay.slice(Math.max(0, at - 1), at)) || /^[\p{L}-]/u.test(hay.slice(at + f.length, at + f.length + 1)))) at = hay.indexOf(f, at + 1);
      if (at < 0) continue;
      const who = whoIs(f, e.year, e.realms);
      if (who?.kind === 'person' && who.id === id) { ids.add(e.id); break; }
    }
  }
  // a band outlives its leaders, so take its records only from the first one that names this leader
  const named = [...ids].map((i) => sim.events[i]?.year).filter((y) => y != null);
  const from = named.length ? Math.min(...named) : Infinity;
  for (const b of sim.bands || []) if (b.leader === id) for (const e of b.history || []) if (sim.events[e] && sim.events[e].year >= from && sim.events[e].year <= last + 1) ids.add(e);
  const out = [...ids].filter((i) => sim.events[i]).sort((a, b) => a - b);
  cached.set(id, { key, sim, ids: out });
  return out;
}

const who = (sim, id) => {
  const c = sim.chars[id];
  if (!c) return '';
  return notable(sim).has(id) ? `${link('person', id, fullName(c))}${sexIcon(c.female)}` : `${esc(fullName(c))}${sexIcon(c.female)}`;
};

function works(sim, c) {
  const made = [...sim.wonders.filter((w) => w.builder === c.id || w.mage === c.id).map((w) => `${link('wonder', w.id, w.name)} <small>${esc(STATUS[statusOf(w)])}</small>`),
    ...sim.artifacts.filter((a) => a.maker === c.id).map((a) => `${link('artifact', a.id, a.name)} <small>${a.destroyed ? 'destroyed' : a.lost ? 'lost' : 'in use'}</small>`)];
  return made.length ? `<h4>Works</h4><ul class="plain">${made.map((m) => `<li>${m}</li>`).join('')}</ul>` : '';
}

function companionRow(sim, c) {
  const h = sim.demon.heroes[c.companionOf], m = h?.company.find((x) => x.ch === c.id);
  if (!m) return '';
  return `${link('hero', h.id, esc(fullName(sim.chars[h.ch])))} <small>${m.lover ? 'sweetheart' : m.status === 'with' ? 'on the road' : { fell: 'died', left: 'left', betrayed: 'betrayed the hero', parted: 'parted' }[m.status]}</small>`;
}

export function personCard(sim, c, historyHtml = '') {
  const info = notable(sim).get(c.id);
  const kind = kindOf(sim, c);
  const [sym, ring] = BADGE[kind];
  const realm = c.realm != null ? sim.realms[c.realm] : null;
  const h = c.hero != null ? sim.demon?.heroes[c.hero] : null;
  const band = (sim.bands || []).find((b) => b.leader === c.id);
  const ruled = sim.realms.filter((r) => r.rulers.includes(c.id));
  const slain = h ? sim.demon.reigns.find((r) => r.slayer === h.id) : null;
  const children = (c.children || []).filter((i) => sim.chars[i]);
  const role = info?.roles[0] || cap(c.role || 'Noble');
  return `<header class="card-head">${img({ t: 'badge', sym, ring, tint: ring }, 54)}<div><h3>${esc(fullName(c))}${sexIcon(c.female)}</h3><p>${esc(role)}${c.alive ? '' : ' · dead'}</p></div></header>`
    + (info && info.roles.length > 1 ? `<p class="sub">${info.roles.slice(1).map(esc).join(' · ')}</p>` : '')
    + (c.traits?.length ? characterTags(c) : '')
    + rows([
      ['People', RACES[c.race]?.name], ['House', esc(c.house)],
      ['Born', `Year ${num(c.born)}`],
      [c.alive ? 'Age' : 'Died', c.alive ? num(sim.age(c)) : `Year ${num(c.died)}${c.cause ? `, of ${esc(c.cause)}` : ''} <small>aged ${num(c.died - c.born)}</small>`],
      [c.alive ? 'Serves' : 'Served', realm ? link('realm', realm.id, realm.name) : ''],
      ['Ruled', ruled.length ? ruled.map((r) => `${link('realm', r.id, r.name)}${c.since != null && r.rulers.includes(c.id) ? ` <small>from year ${num(c.since)}</small>` : ''}`).join(', ') : ''],
      ['Belief', c.creed && CREEDS[c.creed] ? `${esc(CREEDS[c.creed].label)} <small>“${esc(CREEDS[c.creed].motto)}”</small>` : ''],
      ['Nickname', c.epithet ? `${esc(cap(c.epithet.text))} <small>for ${esc(c.epithet.why)}</small>` : ''],
      ['Parent', c.parent != null ? who(sim, c.parent) : ''],
      ['Children', children.length ? children.slice(0, 6).map((i) => who(sim, i)).join(', ') + (children.length > 6 ? ` <small>and ${children.length - 6} more</small>` : '') : ''],
      ['Child of', c.demonborn ? sovLink(sim, c.demonborn.sovereign) : ''],
      ['Loyalty to the parent', c.demonborn && c.alive && c.demonborn.status !== 'free' ? `${Math.round(c.demonborn.loyalty)} of 100` : ''],
      ['In the war', c.demonborn && !c.demonborn.fate ? esc(DSTATUS[c.demonborn.status]) : ''],
      ['Consort of', c.consort ? `${sovLink(sim, c.consort.sovereign)} <small>from year ${num(c.consort.year)}, ${c.consort.willing ? 'willingly' : 'against their will'}</small>` : ''],
      ['After the fall', (c.demonborn || c.consort)?.fate ? `${esc(DFATES[(c.demonborn || c.consort).fate])} <small>year ${num((c.demonborn || c.consort).fated)}</small>` : ''],
      ['Married to', c.spouse != null && sim.chars[c.spouse] ? who(sim, c.spouse) : ''],
      ['Sent as assassin', c.assassin ? `Year ${c.assassin.year}, against ${link('hero', c.assassin.hero, fullName(sim.chars[sim.demon.heroes[c.assassin.hero].ch]))}${c.assassin.saved != null ? ` <small>saved · ${esc(PATHS[c.assassin.path].toLowerCase())}</small>` : ''}` : ''],
      ['Hero', h ? `${link('hero', h.id, 'The hero’s journey')} <small>${esc(h.status === 'rising' ? 'still on the road' : END[h.end] || h.end)}</small>` : ''],
      ['Companion of', c.companionOf != null ? companionRow(sim, c) : ''],
      ['Slew', slain ? link('sovereign', slain.id, `${slain.name} ${slain.by}`) : ''],
      ['Mage', c.mage ? `${link('mage', c.id, 'The mage’s card')} <small>${num(c.mage.workings)} great working${c.mage.workings === 1 ? '' : 's'}</small>` : ''],
      ['Leads', band ? link('band', band.id, band.name) : ''],
      ['Under the sovereign', c.demon ? `Since year ${num(c.demon.year)}${c.demon.free ? ', now free of it' : ''}${c.demon.fallen ? ', a fallen hero' : ''}` : ''],
    ])
    + mindCard(c.mind, { female: c.female, alive: c.alive })
    + aimCard(sim, c)
    + songsAboutCard(sim, c.id)
    + bodyCard(sim, c)
    + works(sim, c)
    + (c.deeds?.length ? `<h4>Deeds</h4><ul class="plain">${c.deeds.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '')
    + (h ? roadList(h) : '')
    + (h?.epic ? `<h4>The epic</h4><p>${esc(h.epic)}</p>` : '')
    + historyHtml;
}
