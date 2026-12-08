// The standing panels for realms, gods and census.
import { holyPanel } from './holy.js';
import { folkPanel } from './folk.js';
import { ritesPanel } from './rites.js';
import { creedPanel } from './creed.js';
import { feudPanel } from './ties.js';
import { cultPanel } from './cults.js';
import { saintPanel } from './saints.js';
import { prophecyPanel } from './prophecy.js';
import { outerPanel } from './outer.js';
import { CATS, RACES } from '../sim/defs.js';
import { soldiersOf } from '../sim/war.js';
import { esc, num, short, cap, img, link, swatch } from './html.js';
import { sexIcon } from './people.js';
import { culturePanel } from './culture.js';

export function realmsPanel(sim, f) {
  const alive = sim.aliveRealms().slice().sort((a, b) => b.population - a.population);
  const wars = sim.wars.filter((w) => w.active);
  const alliances = sim.alliances.filter((a) => sim.aliveRealms().some((r) => r.alliance === a.id));
  const fallen = sim.realms.filter((r) => !r.alive).sort((a, b) => b.fallen - a.fallen);
  const row = (r) => `<button type="button" class="realm" data-go="realm:${r.id}">${swatch(r.color)}<span><b>${esc(r.name)}</b><small>${esc(r.gov)} · ${RACES[r.race].name} · ${r.alive ? `${num(r.places)} settlement${r.places === 1 ? '' : 's'}` : `fell in year ${r.fallen}`}</small>${r.alive && sim.ruler(r) ? `<small class="who">${esc(sim.rulerTitle(r))}${sexIcon(sim.ruler(r).female)}</small>` : ''}</span>${r.alive ? `<em>${short(r.population)}</em>` : ''}</button>`;
  return `${wars.length ? `<h4>Wars being fought</h4><ul class="plain">${wars.map((w) => `<li>${img({ t: 'seal', sym: 'war', color: CATS.war.color }, 18)} ${link('event', w.event, w.name)} <small>since year ${w.start}</small></li>`).join('')}</ul>` : '<h4>Wars being fought</h4><p class="empty">The world is at peace.</p>'}
    ${alliances.length ? `<h4>Alliances</h4><ul class="plain">${alliances.map((a) => `<li><b>${esc(a.name)}</b><br><small>${sim.aliveRealms().filter((r) => r.alliance === a.id).map((r) => link('realm', r.id, r.name)).join(', ')}</small></li>`).join('')}</ul>` : ''}
    <h4>Living realms (${alive.length})</h4>
    <div class="chips"><button type="button" class="chip" data-race="" aria-pressed="${!f.race}">All</button>${Object.entries(RACES).filter(([k]) => alive.some((r) => r.race === k)).map(([k, d]) => `<button type="button" class="chip" data-race="${k}" aria-pressed="${f.race === k}" style="--c:${d.color}">${d.name}</button>`).join('')}</div>
    <div class="list">${alive.filter((r) => !f.race || r.race === f.race).map(row).join('')}</div>
    ${culturePanel(sim)}
    ${fallen.length ? `<details data-keep="fallen"><summary>Fallen realms (${fallen.length})</summary><div class="list">${fallen.map(row).join('')}</div></details>` : ''}`;
}

export function godsPanel(sim, view = 'true') {
  const followers = new Array(sim.religions.length).fill(0);
  for (const s of sim.aliveSettlements()) followers[s.religion] += s.pop;
  const total = followers.reduce((a, b) => a + b, 0) || 1;
  const gods = sim.gods.map((g) => ({ g, faiths: sim.religions.filter((r) => r.god === g.id), sum: sim.religions.reduce((t, r) => t + (r.god === g.id ? followers[r.id] : 0), 0) })).sort((a, b) => b.sum - a.sum);
  return `${mythPanel(sim, view)}${holyPanel(sim, view)}${folkPanel(sim)}${ritesPanel(sim)}${creedPanel(sim)}${feudPanel(sim)}${cultPanel(sim)}${saintPanel(sim)}${prophecyPanel(sim)}${outerPanel(sim)}<h4>The gods</h4>${gods.map(({ g, faiths, sum }) => `<article class="god" id="god-${g.id}">
    <h3>${esc(g.name)} <small>${esc(g.title)}</small></h3>
    <p class="sub">${g.female ? 'Goddess' : 'God'} of ${esc(g.domain)} · ${esc(g.nature)}${view === 'true' && g.real === false ? ' · <b>false god</b>' : view === 'true' && g.ascended ? ' · <b>made true</b>' : ''} · worshipped by ${short(sum)} (${Math.round((sum / total) * 100)}%)</p>
    <p>${esc(g.myth)}</p>${view === 'true' && g.truth ? `<p class="sub"><i>${esc(g.truth)}</i></p>` : ''}<p><b>Blessing.</b> ${esc(g.blessing)}</p>
    ${g.rivals.length ? `<p><b>Rivals.</b> ${g.rivals.map((i) => link('god', i, sim.gods[i].name)).join(', ')}</p>` : ''}
    ${faiths.map((r) => { const realms = sim.aliveRealms().filter((q) => q.religion === r.id); return `<details data-keep="rel${r.id}"><summary>${swatch(r.color)}${esc(r.name)} · ${short(followers[r.id])}</summary><p class="sub">Zeal ${Math.round(r.zeal * 100)} · Tolerance ${Math.round(r.tolerance * 100)} · founded year ${r.founded}${r.parent != null ? ` from the ${esc(sim.religions[r.parent].name)}` : ''}</p><ul class="plain">${(r.tenets || []).slice(0, 2).map((t) => `<li><i>${esc(cap(t))}</i></li>`).join('')}</ul>${realms.length ? `<p><b>State faith of</b> ${realms.map((q) => link('realm', q.id, q.name)).join(', ')}</p>` : '<p class="empty">No realm holds it as its own.</p>'}</details>`; }).join('')}
  </article>`).join('')}`;
}

// the making of the world: the true telling, or the version of one people (the reader can switch)
function mythPanel(sim, view) {
  const c = sim.cosmos;
  if (!c) return `<h4>The making of the world</h4><p class="story">${esc(sim.myth.join ? sim.myth.join(' ') : sim.myth)}</p>`;
  const races = Object.keys(c.views);
  const v = view !== 'true' ? c.views[view] : null;
  const chips = `<div class="chips" role="group" aria-label="Whose telling">
    <button type="button" class="chip" data-myth="true" aria-pressed="${!v}">The true myth</button>
    ${races.map((k) => `<button type="button" class="chip" data-myth="${k}" aria-pressed="${view === k}" style="--c:${RACES[k].color}">${RACES[k].name}</button>`).join('')}</div>`;
  let body;
  if (v) {
    const pat = sim.gods[v.patron];
    body = `<p class="sub">As the ${esc(RACES[v.race].name)} tell it. Their patron is ${link('god', pat.id, pat.name)}.${v.notes.length ? ` Compared with the true telling, this version ${esc(v.notes.join('; '))}.` : ''}</p>
      ${v.lines.map((l) => `<p class="story"${l.changed ? ' data-changed="1"' : ''}><b>${esc(l.name)}.</b> ${esc(l.text)}${l.changed ? ' <small>(bent)</small>' : ''}</p>`).join('')}`;
  } else {
    body = `<p class="sub"><b>${esc(c.label)}.</b> ${esc(c.about)}</p>
      ${c.chapters.map((l) => `<p class="story"><b>${esc(l.name)}.</b> ${esc(l.text)}</p>`).join('')}
      <details data-keep="marks"><summary>What the myth left on the world (${c.marks.length})</summary><ul class="plain">${c.marks.map((m) => `<li>${esc(m.text)}${m.kind === 'holyday' ? ` <i>${esc(cap(m.name))}.</i>` : ''}</li>`).join('')}</ul></details>
      ${c.falseGods.length ? `<p class="sub">False gods in this world: ${c.falseGods.map((i) => link('god', i, sim.gods[i].name)).join(', ')}. Mortals cannot tell.</p>` : '<p class="sub">Every god in this world is true.</p>'}`;
  }
  return `<h4>The making of the world</h4>${chips}${body}`;
}

export function censusPanel(sim) {
  const now = sim.history[sim.history.length - 1];
  const pop = sim.population();
  const soldiers = sim.aliveRealms().reduce((t, r) => t + soldiersOf(sim, r), 0);
  const monsters = sim.dens.reduce((t, d) => t + (d.alive ? d.pop : 0), 0);
  const tile = (k, v) => `<div class="tile"><small>${k}</small><b>${v}</b></div>`;
  const races = Object.keys(RACES).map((k) => ({ k, now: pop.byRace[k] || 0, peak: sim.history.reduce((m, h) => Math.max(m, h.byRace[k] || 0), pop.byRace[k] || 0) })).filter((r) => r.peak > 0).sort((a, b) => b.now - a.now);
  return `<div class="tiles">${tile('Living souls', short(pop.living))}${tile('Realms', num(sim.aliveRealms().length))}${tile('Settlements', num(sim.aliveSettlements().length))}${tile('Soldiers', short(soldiers))}${tile('Warships', short(sim.aliveRealms().reduce((t, r) => t + (r.ships >= 6 ? r.ships : 0), 0)))}${tile('Monsters', short(monsters))}${tile('Wars', num(now.wars))}</div>
    <figure class="chart big" data-series="living"><figcaption><span>Living population</span><b></b></figcaption><canvas role="img" aria-label="Living population over the years"></canvas></figure>
    <h4>By people</h4><p class="sub">Each chart has its own height scale. Point at a chart to read any year.</p>
    <div class="multiples">${races.map((r) => `<figure class="chart" data-series="${r.k}"><figcaption><span>${RACES[r.k].name}</span><b></b></figcaption><canvas role="img" aria-label="${RACES[r.k].name} population over the years"></canvas></figure>`).join('')}</div>
    <section class="tbl"><div class="scroll"><table><thead><tr><th>People</th><th>Now</th><th>Peak</th></tr></thead><tbody>${races.map((r) => `<tr><td>${RACES[r.k].name}</td><td>${num(r.now)}</td><td>${num(r.peak)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

// single-series line charts with a year cursor shared between them
export function drawCharts(root, sim, year) {
  const styles = getComputedStyle(root);
  const line = styles.getPropertyValue('--series').trim(), grid = styles.getPropertyValue('--rule').trim(), ink = styles.getPropertyValue('--muted').trim(), surface = styles.getPropertyValue('--panel').trim();
  const H = sim.history;
  const at = year == null ? H.length - 1 : Math.max(0, Math.min(H.length - 1, year));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const fig of root.querySelectorAll('figure.chart')) {
    const key = fig.dataset.series;
    const get = (h) => (key === 'living' ? h.living : key === 'undead' ? h.byRace.undead || 0 : h.byRace[key] || 0);
    const c = fig.querySelector('canvas');
    const w = c.clientWidth, h = c.clientHeight;
    if (!w) continue;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const big = fig.classList.contains('big');
    const max = H.reduce((m, q) => Math.max(m, get(q)), 1);
    const top = big ? 14 : 4, bot = big ? 16 : 3, left = 1, right = 5;
    const X = (i) => left + (i / Math.max(1, H.length - 1)) * (w - left - right);
    const Y = (v) => h - bot - (v / max) * (h - bot - top);
    g.strokeStyle = grid; g.lineWidth = 1;
    for (const f of big ? [0, 0.5, 1] : [0]) { g.beginPath(); g.moveTo(0, Math.round(Y(max * f)) + 0.5); g.lineTo(w, Math.round(Y(max * f)) + 0.5); g.stroke(); }
    if (big) {
      g.fillStyle = ink; g.font = '11px system-ui, sans-serif'; g.textBaseline = 'bottom';
      g.textAlign = 'left'; g.fillText(short(max), 2, Y(max) - 1); g.fillText(short(max / 2), 2, Y(max / 2) - 1);
      g.textBaseline = 'alphabetic'; g.fillText('Year 0', 2, h - 3); g.textAlign = 'right'; g.fillText(`Year ${sim.year}`, w - 2, h - 3);
    }
    g.beginPath();
    const step = Math.max(1, Math.floor(H.length / (w * 1.5)));
    for (let i = 0; i < H.length; i += step) (i ? g.lineTo(X(i), Y(get(H[i]))) : g.moveTo(X(i), Y(get(H[i]))));
    g.lineTo(X(H.length - 1), Y(get(H[H.length - 1])));
    g.strokeStyle = line; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
    if (year != null) { g.beginPath(); g.moveTo(X(at), 0); g.lineTo(X(at), h - bot); g.strokeStyle = ink; g.lineWidth = 1; g.stroke(); }
    g.beginPath(); g.arc(X(at), Y(get(H[at])), 4, 0, 7); g.fillStyle = line; g.fill(); g.strokeStyle = surface; g.lineWidth = 2; g.stroke();
    fig.querySelector('figcaption b').textContent = year == null ? short(get(H[at])) : `${short(get(H[at]))} · yr ${H[at].year}`;
  }
}
