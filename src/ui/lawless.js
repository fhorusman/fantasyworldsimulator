// What the cards and the journal say about bandits, pirates, mercenary companies, patrols and desertion.
import { RACES, CATS } from '../sim/defs.js';
import { KINDS, WAGE, bandsOf, pressure } from '../sim/lawless.js';
import { fullName } from '../sim/realms.js';
import { esc, num, link, rows, meter, img } from './html.js';

export const BAND_SYM = { bandit: 'mask', pirate: 'skull', company: 'swords' };
export const BAND_TINT = { bandit: '#7a4a2a', pirate: '#2a4a6a', company: '#8a6a1a' };
export const bandSpec = (b) => ({ t: 'badge', sym: BAND_SYM[b.kind], ring: BAND_TINT[b.kind], tint: BAND_TINT[b.kind] });
const SEAL = (sym) => ({ t: 'seal', sym, color: CATS.lawless.color });

const CONTRACT = { war: 'Fighting for', clear: 'Hired to clear camps by', escort: 'Guarding the caravans of', privateer: 'Licensed as privateers by' };
export const bandWord = (b) => (b.holds != null ? 'Holds a town' : b.contract ? `${CONTRACT[b.contract.kind]} ${'its employer'}` : KINDS[b.kind].word);
export const loyaltyLine = (v) => (v >= 75 ? 'Loyal while the pay comes' : v >= 50 ? 'Bought, for now' : v >= 25 ? 'Restless' : 'Ready to turn on its master');

// ---- the card of one band --------------------------------------------------------------------------
export function bandCard(sim, b, historyHtml) {
  const leader = sim.chars[b.leader];
  const employer = b.contract ? sim.realms[b.contract.realm] : null;
  const place = b.holds != null ? sim.settlements[b.holds] : null;
  const home = sim.realms[b.home];
  const held = b.captives.reduce((t, c) => t + c.n, 0);
  return `<header class="card-head">${img(bandSpec(b), 54)}<div><h3>${esc(b.name)}</h3><p>${esc(KINDS[b.kind].label)}${b.state === 'active' ? '' : ` · ended in year ${b.ended}`}</p></div></header>`
    + rows([
      ['Led by', leader ? `${esc(fullName(leader))}${leader.alive ? '' : ' (dead)'}` : ''],
      ['People', RACES[b.race].name], ['Members', b.state === 'active' ? num(b.n) : ''],
      ['Since', `Year ${b.since}`], ['Ended', b.state === 'active' ? '' : `${esc(b.endWhy || '')} (year ${b.ended})`],
      ['Came from', home ? link('realm', home.id, home.name) : ''],
      [b.contract ? CONTRACT[b.contract.kind] : '', employer ? `${link('realm', employer.id, employer.name)} <small>until year ${b.contract.until}</small>` : ''],
      ['Holds', place ? `${link('settlement', place.id, place.name)} <small>since year ${b.holdSince}</small>` : ''],
      ['Wage when hired', b.kind === 'company' ? `${(WAGE).toFixed(3)} crowns a man a year` : ''],
      ['Purse', b.state === 'active' ? `${num(b.purse)} crowns` : ''], ['Renown', num(b.renown)],
      ['Captives held', held ? num(held) : ''], ['Raids', b.raids ? num(b.raids) : ''],
      ['Betrayals', b.betrayed ? num(b.betrayed) : ''],
    ])
    + (b.kind === 'company' && b.state === 'active' ? meter('Loyalty', b.loyalty / 100) + `<p class="sub">${esc(loyaltyLine(b.loyalty))}.${b.owed ? ' Wages are owed.' : ''}</p>` : '')
    + (historyHtml || '');
}

// ---- a realm: desertion, patrols, camps in its reach ---------------------------------------------------
export function lawCard(sim, r) {
  if (!r.alive || r.race === 'undead') return '';
  const P = r.pressure ?? pressure(sim, r);
  const near = bandsOf(sim).filter((b) => b.realm === r.id || sim.placesOf(r).some((s) => Math.hypot(s.x - b.x, s.y - b.y) < KINDS[b.kind === 'company' ? 'bandit' : b.kind].reach));
  const mine = bandsOf(sim).filter((b) => b.contract?.realm === r.id);
  if (!near.length && !mine.length && !(r.strays > 0) && !r.patrol && P < 0.25) return '';
  const list = (bs) => bs.slice(0, 6).map((b) => `${link('band', b.id, b.name)} <small>${num(b.n)}</small>`).join(' · ');
  return `<h4>Order and the lawless</h4>${meter('Pressure to desert', Math.min(1, P))}`
    + rows([
      ['Soldiers on patrol', r.patrol ? `${num(r.patrol)} base${r.patrol > 1 ? 's' : ''}; places near them are raided far less` : (r.stability < 52 ? 'Patrols are called back: the realm is too unsteady' : '')],
      ['Deserters wandering', r.strays > 0 ? num(r.strays) : ''],
      ['Camps and havens near its land', near.length ? list(near) : ''],
      ['Hired swords', mine.length ? list(mine) : ''],
      ['Mercenaries in the ranks', r.hired ? num(r.hired) : ''],
    ]);
}

// ---- one place -------------------------------------------------------------------------------------------
export function lawRow(sim, s) {
  if (s.state !== 'alive') return '';
  const b = s.occupied != null ? sim.bands[s.occupied] : null;
  if (!b && s.patrol !== sim.year && s.hit !== sim.year) return '';
  return `<h4>Order</h4>${rows([
    ['Patrolled', s.patrol === sim.year ? 'Yes: soldiers ride the roads around it' : ''],
    ['Raided this year', s.hit === sim.year ? 'Yes' : ''],
    ['Held by outlaws', b ? `${link('band', b.id, b.name)} since year ${b.holdSince}` : ''],
  ])}`;
}

// ---- the journal ------------------------------------------------------------------------------------------
export function lawMatters(sim) {
  const out = [];
  for (const b of bandsOf(sim)) {
    const notable = b.holds != null || b.rank >= 1 || b.n >= 300 || b.contract?.kind === 'war';
    if (!notable) continue;
    const place = b.holds != null ? sim.settlements[b.holds] : null;
    const emp = b.contract ? sim.realms[b.contract.realm] : null;
    const leader = sim.chars[b.leader];
    out.push({
      key: `band:${b.id}`, group: 'Outlaws and hired swords', scope: `realm:${b.realm}`, title: b.holds != null ? `${b.name} hold ${place.name}` : `${b.name}${b.title ? `, led by ${leader.name} ${b.title}` : ''}`, icon: SEAL(BAND_SYM[b.kind]),
      status: `${num(b.n)} ${b.kind === 'company' ? 'swords' : b.kind === 'pirate' ? 'pirates' : 'bandits'} · year ${sim.year - b.since + 1}${emp ? ` · for ${emp.name}` : ''}`, ids: b.history, show: b.history[b.history.length - 1],
      body: `<p>${link('band', b.id, b.name)}${place ? ` hold ${link('settlement', place.id, place.name)}` : ''}${emp ? `, hired by ${link('realm', emp.id, emp.name)}` : ''}.</p><p class="sub">${esc(loyaltyLine(b.loyalty))}. ${num(b.captives.reduce((t, c) => t + c.n, 0))} captives held.</p>`,
    });
  }
  return out;
}
export const LAW_GROUPS = ['Outlaws and hired swords'];
