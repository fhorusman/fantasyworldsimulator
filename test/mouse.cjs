// drives the map with the real mouse: icons, clusters, wheel zoom to street level, drag
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-777');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 });
  await p.evaluate(() => window.fws.advance(150)); await p.waitForFunction('window.fws.sim.year>=150', null, { timeout: 120000 }); await p.waitForTimeout(800);
  await p.screenshot({ path: 'test/m_1world.png' });
  const km = () => p.evaluate(() => Math.round(window.fws.map.widthKm() * 100) / 100);
  const toScreen = (kind) => p.evaluate((kind) => {
    const { sim, map } = window.fws; const v = map.view; const W = innerWidth, H = innerHeight;
    const list = kind === 'beast' ? sim.beasts.filter((q) => q.alive) : kind === 'event' ? sim.events.filter((e) => e.year === sim.year && e.importance >= 4) : sim.aliveSettlements().filter((s) => s.capital).sort((a, b) => b.pop - a.pop);
    for (const s of list) { const x = (s.x - v.x) / v.kpp + W / 2, y = (s.y - v.y) / v.kpp + H / 2; if (x > 40 && x < W - 440 && y > 100 && y < H - 100) return { x, y, name: s.name || s.title, wx: s.x, wy: s.y }; }
    return null;
  }, kind);
  for (const kind of ['capital', 'beast', 'event']) {
    const t = await toScreen(kind); if (!t) { console.log(kind, 'none in view'); continue; }
    await p.mouse.click(t.x, t.y); await p.waitForTimeout(500);
    console.log(kind, 'wanted', t.name, '-> card', await p.locator('#body h3').first().textContent().catch(() => 'NONE'));
  }
  // a cluster badge opens up
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  const c = await toScreen('capital');
  await p.mouse.move(c.x, c.y);
  const before = await km();
  for (let i = 0; i < 40; i++) await p.mouse.wheel(0, -240);
  await p.waitForTimeout(1500); console.log('wheel zoom', before, '->', await km(), 'km wide'); await p.screenshot({ path: 'test/m_2max.png' });
  await p.mouse.move(500, 400); await p.mouse.down(); await p.mouse.move(700, 520, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
  await p.mouse.move(600, 400); for (let i = 0; i < 6; i++) await p.mouse.wheel(0, 240);
  await p.waitForTimeout(800); console.log('zoomed back to', await km()); await p.screenshot({ path: 'test/m_3near.png' });
  await p.click('#zall'); await p.waitForTimeout(1200);
  // find a cluster by hovering the map
  let found = null;
  for (let y = 120; y < 760 && !found; y += 12) for (let x = 20; x < 920; x += 12) { await p.mouse.move(x, y); if (!(await p.evaluate(() => document.querySelector('#map canvas:last-child').style.cursor === 'pointer'))) continue; await p.waitForTimeout(220); const s = await p.evaluate(() => { const t = document.querySelector('#tip'); return t.hidden ? '' : t.textContent; }); if (/places here/.test(s)) { found = [x, y, s]; break; } }
  if (found) { const k0 = await km(); await p.mouse.click(found[0], found[1]); await p.waitForTimeout(1500); console.log('cluster', found[2], '|', k0, '->', await km(), '| card', await p.locator('#body h3').first().textContent().catch(() => '-')); }
  else console.log('no cluster found');
  // forest fire shows on the map
  const f = await p.evaluate(() => { const s = window.fws.sim; const e = [...s.events].reverse().find((q) => q.sub === 'wildfire'); if (!e) return null; window.fws.select({ kind: 'event', id: e.id }); return e.title; });
  await p.waitForTimeout(1500); console.log('fire', f); await p.screenshot({ path: 'test/m_4fire.png' });
  console.log('errors', errs); await b.close();
})();
