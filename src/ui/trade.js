// What the cards and the journal say about goods, trade, guilds, slavery and revolts.
import { RACES, CATS } from '../sim/defs.js';
import { GOODS, GOOD_KEYS, DUTIES } from '../sim/trade.js';
import { LAWS, REVOLTS, CONDITIONS, lotsOf, heldBy, revoltsOf, pressure } from '../sim/slavery.js';
import { esc, num, link, rows, table, meter } from './html.js';

const SEAL = (sym) => ({ t: 'seal', sym, color: CATS.trade.color });
const dec = (v) => (v >= 100 ? num(v) : v >= 10 ? v.toFixed(0) : v.toFixed(1));

// ---- a town: what it makes, its guild, and the bondsmen held there ------------------------------
export function goodsRow(sim, s) {
  if (s.state !== 'alive' || s.race === 'undead' || !s.goods) return '';
  const made = GOOD_KEYS.filter((k) => s.goods[k] >= 1).sort((a, b) => s.goods[b] * GOODS[b].base - s.goods[a] * GOODS[a].base);
  const held = (sim.slaves || []).filter((l) => l.n >= 1 && l.at === s.id);
  const holding = held.reduce((t, l) => t + l.n, 0);
  const g = s.guild;
  const revolt = revoltsOf(sim).find((r) => r.at === s.id && (r.kind === 'zanj' || r.kind === 'spartacus'));
  return `<h4>Goods and trade</h4>${rows([
    ['Made here', made.length ? made.map((k) => `${GOODS[k].name} ${dec(s.goods[k])}`).join(' · ') : 'Little beyond food'],
    ['Guild', g ? `${esc(g.name)}, ${g.stance > 0 ? 'favoured' : g.stance < 0 ? 'squeezed' : 'tolerated'}, ${g.power > 0.9 ? 'very powerful' : g.power > 0.45 ? 'powerful' : 'small'}` : s.banned ? `Crushed in year ${s.banned}` : ''],
    ['Market', s.market != null && s.market < 1 ? `Depressed (${Math.round(s.market * 100)}% of usual)` : ''],
    ['Forest cut', s.cut > 0.05 ? `${Math.round(s.cut * 100)}% felled` : ''],
    ['Bondsmen held', holding ? num(holding) : ''],
    ['Rebels', revolt ? link('event', revolt.event, `${REVOLTS[revolt.kind].label}, since year ${revolt.start}`) : ''],
  ])}`;
}

// ---- a realm: goods, tariffs, guilds, slavery -------------------------------------------------------
export function tradeCard(sim, r) {
  if (!r.alive || r.race === 'undead' || !r.mk) return '';
  const mk = r.mk;
  const row = (k) => {
    const have = mk.prod[k] + mk.imp[k] - mk.exp[k], need = mk.need[k];
    if (mk.prod[k] < 1 && need < 1 && mk.imp[k] < 1) return null;
    const state = need < 1 ? '' : have >= need * 1.05 ? 'Plenty' : have >= need * 0.9 ? 'Enough' : have >= need * 0.5 ? 'Short' : 'Scarce';
    return [GOODS[k].name, dec(mk.prod[k]), dec(need), mk.imp[k] >= 1 ? dec(mk.imp[k]) : '', mk.exp[k] >= 1 ? dec(mk.exp[k]) : '', `${Math.round((mk.price[k] / GOODS[k].base) * 100)}%`, state];
  };
  const guilds = sim.placesOf(r).filter((s) => s.guild);
  const partners = (sim.routes || []).filter((x) => (x.a === r.id || x.b === r.id) && x.value > 0);
  const held = heldBy(sim, r), lots = lotsOf(sim, r);
  const rebels = revoltsOf(sim).filter((x) => x.realm === r.id);
  const law = LAWS[r.slavery || 'tolerated'];
  const grainLine = mk.grainOut > 5 ? `Sold ${num(mk.grainOut)} loads from full granaries` : mk.grainIn > 5 ? `Bought ${num(mk.grainIn)} loads for hungry towns` : '';
  const shortages = Object.entries(mk.short || {}).filter(([, v]) => v > 0.3).sort((a, b) => b[1] - a[1]).map(([k]) => GOODS[k].name.toLowerCase());
  return `<h4>Goods and trade</h4>`
    + `<p class="sub">${shortages.length ? `Short of ${esc(shortages.join(', '))}. ` : 'Needs are met. '}${r.saltShort > 0.2 ? '<b class="warn">Salt is short and stores are spoiling.</b> ' : ''}${partners.length ? `${partners.length} trade route${partners.length === 1 ? '' : 's'}, ${num(partners.reduce((t, x) => t + x.value, 0))} crowns of goods moved last year.` : 'No trade routes reach this realm.'}</p>`
    + table('', ['Good', 'Made', 'Needed', 'Bought', 'Sold', 'Price', 'Supply'], GOOD_KEYS.map(row).filter(Boolean))
    + rows([
      ['Tariff on imports', `${DUTIES[r.duty ?? 1].label} (${Math.round(DUTIES[r.duty ?? 1].rate * 100)}%). ${esc(DUTIES[r.duty ?? 1].text)}`],
      ['Grain', grainLine],
      ['Smuggled in', r.smuggled > 1 ? `${num(r.smuggled)} crowns of goods untaxed` : ''],
      ['Guilds', guilds.length ? guilds.sort((x, y) => y.guild.power - x.guild.power).slice(0, 5).map((s) => `${link('settlement', s.id, s.guild.name)} <small>(${s.guild.power > 0.9 ? 'very strong' : s.guild.power > 0.45 ? 'strong' : 'small'})</small>`).join(', ') + (guilds.length > 5 ? ` and ${guilds.length - 5} more` : '') : ''],
      ['Guild loans to the crown', r.guildCredit > 10 ? `up to ${num(r.guildCredit)} crowns` : ''],
    ])
    + `<h4>Slavery</h4>${rows([
      ['Law', `${law.label}: ${esc(law.text)}`],
      ['Held in bondage', held ? `${num(held)} people${lots.length > 1 ? ` in ${lots.length} lots` : ''}` : ''],
      ['Labour wanted', r.slavery !== 'banned' && r.labourWant ? num(r.labourWant) : ''],
    ])}`
    + (lots.length ? `<details><summary>Who is held (${lots.length} lots)</summary>${table('', ['Taken from', 'People', 'Held at', 'Since'], lots.sort((a, b) => b.n - a.n).slice(0, 12).map((l) => [{ html: sim.realms[l.home] ? link('realm', l.home, sim.realms[l.home].name) : 'A fallen realm' }, num(l.n), l.at != null && sim.settlements[l.at] ? { html: link('settlement', l.at, sim.settlements[l.at].name) } : '', `Year ${l.taken}${l.resold ? `, sold ${l.resold}×` : ''}`]))}</details>` : '')
    + (rebels.length ? rebels.map((x) => `<p class="sub"><b class="warn">${esc(REVOLTS[x.kind].label)}</b> under ${esc(x.leader.name)} ${esc(x.leader.house)}: ${num(x.n)} rebels since year ${x.start}. ${link('event', x.event, 'Read the record')}</p>`).join('') : '');
}

// pressure on one holder, for the card of a revolt record (conditions that hold now)
export function pressureNote(sim, r) {
  const lot = lotsOf(sim, r).sort((a, b) => b.n - a.n)[0];
  if (!lot || lot.n < 120) return '';
  const { P, v } = pressure(sim, r, lot);
  const top = CONDITIONS.filter(([k]) => v[k] > 0.4).map(([, l]) => l.toLowerCase());
  return `${meter('Pressure to revolt', P)}${top.length ? `<p class="sub">Tinder: ${esc(top.join('; '))}.</p>` : ''}`;
}

// ---- the journal ------------------------------------------------------------------------------------
export function tradeMatters(sim) {
  const out = [];
  for (const rv of revoltsOf(sim)) {
    const realm = sim.realms[rv.realm], at = sim.settlements[rv.at];
    out.push({
      key: `revolt:${rv.id}`, group: 'Revolts', scope: `realm:${rv.realm}`, title: `${REVOLTS[rv.kind].label} in ${realm.name}`, icon: SEAL('fist'),
      status: `Year ${sim.year - rv.start + 1} · ${num(rv.n)} rebels under ${rv.leader.name} ${rv.leader.house}`, ids: rv.events, show: rv.event,
      body: `<p>${esc(REVOLTS[rv.kind].text)} <small>(like ${esc(REVOLTS[rv.kind].model)})</small></p><p>${at ? `Centred on ${link('settlement', at.id, at.name)} in ` : 'In '}${link('realm', realm.id, realm.name)}.${rv.backer != null ? ` Backed by ${link('realm', rv.backer, sim.realms[rv.backer].name)}.` : ''}</p>`,
    });
  }
  const walled = [...(sim.embargoes || [])].filter(([, until]) => until > sim.year);
  for (const [key, until] of walled) {
    const a = sim.realms[Math.floor(key / 4096)], b = sim.realms[key % 4096];
    if (!a?.alive || !b?.alive) continue;
    const ev = a.memory.embargo || b.memory.embargo;
    out.push({ key: `embargo:${key}`, group: 'Treasuries', scope: `realm:${a.id}`, title: `Embargo between ${a.name} and ${b.name}`, icon: SEAL('chain'), status: `Lifts in year ${until}`, ids: ev ? [ev.event] : [], show: ev?.event, body: '<p>No merchant may carry goods between them while it lasts. Both treasuries lose trade tax and tariffs.</p>' });
  }
  return out;
}
export const TRADE_GROUPS = ['Revolts'];
