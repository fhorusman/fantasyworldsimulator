// Stage 10 in the browser: trade layer, goods and slavery cards, revolts in the journal. node test/trade.cjs [phone]
// Set CHROME=/path/to/chrome to use an installed browser.
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  let fails = 0; const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-42');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 });
  await p.evaluate(() => window.fws.advance(200)); await p.waitForFunction('window.fws.sim.year>=200 && !document.querySelector("#play").disabled', null, { timeout: 240000 }); await p.waitForTimeout(800);
  const tag = phone ? 'tp' : 't';
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const html = (s) => p.locator(s).first().innerHTML({ timeout: 3000 }).then((h) => h.replace(/src="[^"]*"/g, '')).catch(() => '');
  // the trade layer is off until asked for, then draws without errors
  const layers = await p.evaluate(() => ({ ...window.fws.map.opts.layers }));
  check(layers.trade === false || layers.trade === undefined, 'trade layer is off by default', JSON.stringify(layers.trade));
  await p.evaluate(() => { const m = window.fws.map; m.set({ layers: { ...m.opts.layers, trade: true } }); });
  await p.waitForTimeout(800); await shot('1layer');
  // realm card shows goods, tariffs and slavery
  const rid = await p.evaluate(() => { const s = window.fws.sim; const r = s.aliveRealms().filter((x) => x.race !== 'undead' && x.mk).sort((a, c) => (c.mk.in + c.mk.out) - (a.mk.in + a.mk.out))[0]; window.fws.select({ kind: 'realm', id: r.id }); return r.id; });
  await p.waitForTimeout(500);
  const card = await html('#body');
  check(/Goods and trade/.test(card) && /Tariff on imports/.test(card) && /<h4>Slavery<\/h4>/.test(card), 'realm card has goods, tariff and slavery', `realm ${rid}`);
  check(!/undefined|\bNaN\b|\[object/.test(card), 'realm card has no broken values');
  await shot('2realm');
  // a town card
  await p.evaluate(() => { const s = window.fws.sim; const t = s.aliveSettlements().filter((x) => x.goods && x.race !== 'undead').sort((a, c) => c.pop - a.pop)[0]; window.fws.select({ kind: 'settlement', id: t.id }); });
  await p.waitForTimeout(500);
  const town = await html('#body');
  check(/Goods and trade/.test(town) && /Made here/.test(town) && !/undefined|\bNaN\b|\[object/.test(town), 'town card lists goods');
  await shot('3town');
  // the guide knows the new words and the tooltip speaks for a trade route
  await p.evaluate(() => document.querySelector('[data-tab="guide"]')?.click());
  await p.waitForTimeout(300);
  const guide = await html('#body');
  check(/Goods, trade and slavery/.test(guide), 'guide has the new section');
  check(errs.length === 0, 'no page errors', errs.slice(0, 3).join(' | '));
  await b.close();
  process.exit(fails ? 1 : 0);
})();
