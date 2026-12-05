// Who counts as a notable person. Read-only: it never draws random numbers or changes the world,
// so adding it cannot change a history. The interface uses it to link names to biographies.
import { fullName } from './realms.js';
import { roman } from '../core/names.js';

const MAKERS = new Set(['smith', 'inventor', 'architect']);
let cache = null;

// id of a character -> { roles: [text], rank }, the higher rank is the main reason they are notable
export function notable(sim) {
  const stamp = `${sim.year}:${sim.chars.length}:${sim.realms.length}:${sim.bands?.length || 0}`;
  if (cache && cache.sim === sim && cache.stamp === stamp) return cache.map;
  const map = new Map();
  const add = (id, rank, role) => {
    let e = map.get(id);
    if (!e) map.set(id, (e = { roles: [], rank: 0 }));
    if (!e.roles.includes(role)) e.roles.push(role);
    if (rank > e.rank) { e.rank = rank; e.roles = [role, ...e.roles.filter((r) => r !== role)]; }
  };
  const D = sim.demon;
  for (const c of sim.chars) {
    if (c.hero != null && D?.heroes[c.hero]) {
      const h = D.heroes[c.hero];
      add(c.id, 90, h.status === 'fallen' ? 'Fallen hero' : h.status === 'sovereign' ? 'Hero who became a demon sovereign' : h.status === 'redeemed' ? 'Hero brought back from the dark' : 'Hero of the gods');
    }
    if (c.companionOf != null) add(c.id, 55, 'Companion of a hero');
    if (c.demon) add(c.id, c.demon.free ? 70 : 85, c.demon.free ? 'Former general of the demon sovereign' : 'General of the demon sovereign');
    if (c.demonborn) add(c.id, 80, c.female ? 'Demon princess' : 'Demon prince');
    if (c.consort) add(c.id, 60, 'Consort of a demon sovereign');
    if (c.assassin) add(c.id, 50, c.assassin.saved != null ? 'Assassin brought back from the dark' : 'Assassin of the demon sovereign');
    if (c.mage?.great) add(c.id, 75, 'Great mage');
    if (c.role === 'outlaw') add(c.id, 65, 'Outlaw leader');
    if (c.epithet) add(c.id, 40, 'Known by a nickname');
    if (c.role === 'general' && c.deeds?.length) add(c.id, 45, 'Legendary general');
    if (MAKERS.has(c.role)) add(c.id, 30, c.role === 'smith' ? 'Smith of a legendary arm' : c.role === 'inventor' ? 'Inventor' : 'Builder of a wonder');
  }
  for (const realm of sim.realms) for (const id of realm.rulers) add(id, 50, 'Ruler');
  cache = { sim, stamp, map };
  return map;
}

// every way the chronicle has written a person's name
export function formsOf(c) {
  const forms = new Set([fullName(c), `${c.name} ${c.house}`]);
  if (c.reign) forms.add(`${c.name} ${roman(c.reign.n)} ${c.house}`);
  for (const nick of [c.epithet?.text, ...(c.formerly || [])]) {
    if (!nick) continue;
    forms.add(`${c.name} ${nick}`);
    if (c.reign) forms.add(`${c.name} ${roman(c.reign.n)} ${nick}`);
  }
  return [...forms];
}

// the demon sovereigns are not characters; they are written as "Name the Epithet"
export function sovereigns(sim) {
  const D = sim.demon;
  if (!D) return [];
  const list = D.reigns.map((r) => ({ id: r.id, name: r.name, by: r.by, female: r.female }));
  if (D.sovereign) list.push({ id: D.sovereign.id, name: D.sovereign.name, by: D.sovereign.by, female: D.sovereign.female });
  return list;
}
