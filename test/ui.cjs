const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true } : { viewport: { width: 1360, height: 820 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  let t = Date.now();
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 }); console.log('build ms', Date.now() - t);
  const tag = phone ? 'p' : 'u';
  const shot = async (n) => { await p.waitForTimeout(900); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  await shot('1start');
  t = Date.now(); await p.click('[data-years="100"]'); await p.waitForFunction('window.fws.sim.year>=100 && !document.querySelector("#play").disabled', null, { timeout: 120000 }); console.log('100y ms', Date.now() - t);
  await shot('2chron');
  if (phone) { await p.click('#sidebtn'); await shot('2panel'); }
  await p.click('#body .ev >> nth=3'); await shot('3event');
  await p.click('#tabs [data-tab="realms"]'); await shot('4realms');
  await p.click('#body .realm >> nth=0'); await shot('5realm');
  await p.click('#tabs [data-tab="gods"]'); await shot('6gods');
  await p.click('#tabs [data-tab="census"]'); await p.waitForTimeout(300);
  const box = await p.locator('figure.big canvas').boundingBox(); await p.mouse.move(box.x + box.width * 0.4, box.y + 50); await shot('7census');
  await p.click('#layerbtn'); await shot('8layers');
  if (!phone) {
    await p.selectOption('#mode', 'religion'); await shot('9religion'); await p.selectOption('#mode', 'atlas');
    await p.click('[data-act="noicons"]'); await p.click('[data-act="allicons"]');
  }
  await p.click('#layerbtn');
  await p.click('#play'); await p.waitForTimeout(2500); await p.click('#play'); console.log('year after play', await p.evaluate('window.fws.sim.year'));
  await p.click('#tabs [data-tab="chronicle"]').catch(() => {});
  if (await p.locator('#q').isVisible().catch(() => false)) { await p.fill('#q', 'war'); await p.waitForTimeout(200); await p.fill('#q', ''); }
  // every card type must render
  const bad = await p.evaluate(() => {
    const s = window.fws.sim, out = [];
    const items = [];
    s.settlements.forEach((x) => items.push(['settlement', x.id])); s.realms.forEach((x) => items.push(['realm', x.id])); s.events.forEach((x) => items.push(['event', x.id]));
    s.feat.pois.forEach((x) => items.push(['poi', x.id])); s.feat.resources.forEach((x) => items.push(['resource', x.id])); s.dens.forEach((x) => items.push(['den', x.id])); s.beasts.forEach((x) => items.push(['beast', x.id])); s.wonders.forEach((x) => items.push(['wonder', x.id]));
    items.push(['terrain', 5000], ['terrain', 80000]);
    for (const [kind, id] of items) {
      try { window.fws.select({ kind, id, x: 100, y: 100 }, { move: false }); const h = document.querySelector('#body').innerHTML; if (/undefined|NaN|\[object/.test(h.replace(/src="data:[^"]+"/g, ''))) out.push(`${kind} ${id}: ` + h.replace(/src="data:[^"]+"/g, '').match(/.{80}(undefined|NaN|\[object).{40}/)?.[0]); }
      catch (e) { out.push(`${kind} ${id}: ${e.message}`); }
      if (out.length > 8) break;
    }
    return { n: items.length, out };
  });
  console.log('cards', JSON.stringify(bad, null, 1));
  // click a settlement on the map and open its street view
  await p.evaluate(() => { const s = window.fws.sim.aliveSettlements().sort((a, b) => b.pop - a.pop)[0]; window.fws.select({ kind: 'settlement', id: s.id }); });
  await p.waitForTimeout(1200); await p.click('[data-act="street"]'); await p.waitForTimeout(2000); await shot('10street');
  await p.click('#zall'); await p.waitForTimeout(1200); await shot('11all');
  console.log('scrollW', await p.evaluate('document.documentElement.scrollWidth'), 'errors', errs.slice(0, 8));
  await b.close();
})();
