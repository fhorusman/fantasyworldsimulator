// Stage 3 in the browser: gender marks beside rulers' names, their tooltips and the guide.
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  let fails = 0; const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 });
  await p.evaluate(() => window.fws.advance(200)); await p.waitForFunction('window.fws.sim.year>=200 && !document.querySelector("#play").disabled', null, { timeout: 200000 }); await p.waitForTimeout(800);
  const tag = phone ? 'pp' : 'p';
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const count = (s) => p.locator(s).count();
  if (phone) { if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }
  await p.click('#tabs [data-tab="realms"]');
  const rows = await count('#body .realm small.who');
  check(rows > 10 && (await count('#body .realm small.who .sex')) === rows, 'realm list names each ruler with a mark', rows); await shot('1realms');
  // the realm whose ruler bears the highest number
  const id = await p.evaluate(() => { const s = window.fws.sim; return s.aliveRealms().sort((a, b) => (s.chars[b.ruler].reign?.shown ? s.chars[b.ruler].reign.n : 0) - (s.chars[a.ruler].reign?.shown ? s.chars[a.ruler].reign.n : 0))[0].id; });
  await p.click(`#body .realm[data-go="realm:${id}"]`);
  const ruler = (await p.locator('#body dl.facts dd').first().textContent()).trim();
  check(/ (II|III|IV|V|VI|VII|VIII|IX|X) /.test(ruler), 'a numbered ruler', ruler);
  check((await count('#body dl.facts dd:first-of-type .sex')) >= 1, 'mark on the realm card');
  await p.click('#body details summary:has-text("Line of rulers")');
  const lines = await count('#body details:has(summary:has-text("Line of rulers")) tbody tr');
  check((await count('#body details:has(summary:has-text("Line of rulers")) tbody .sex')) === lines, 'every ruler in the line is marked', lines);
  const icon = p.locator('#body dl.facts dd .sex').first(); await icon.scrollIntoViewIfNeeded();
  if (phone) { const r = await icon.boundingBox(); const c = await p.context().newCDPSession(p); const pt = [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt }); await p.waitForTimeout(900); await shot('2tip'); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await icon.hover(); await p.waitForTimeout(900); await shot('2tip'); }
  const tip = await p.evaluate(() => { const t = document.querySelector('#tip'); return t.hidden ? '' : t.textContent; });
  check(/^(Man|Woman)/.test(tip), 'mark explains itself', tip);
  await p.click('#tabs [data-tab="chronicle"]'); await p.click('#body [data-view="annals"]');
  await p.click('#body details[data-keep="filters"] summary'); await p.click('#body [data-chron="allcats"]').catch(() => {});
  await p.fill('#q', 'succeeds in'); await p.waitForTimeout(300);
  check((await count('#body #chron .ev .sex')) > 3, 'marks in the records', await count('#body #chron .ev .sex')); await shot('3records');
  await p.click('#body #chron .ev >> nth=0');
  check((await count('#body h3 .sex')) >= 1 && (await count('#body .story .sex')) >= 1, 'marks on the record card'); await shot('4record');
  await p.click('#tabs [data-tab="guide"]'); await p.fill('#gq', 'regnal'); check((await count('#guide .entry')) >= 1, 'guide explains regnal numbers');
  await p.fill('#gq', '(♀)'); check((await count('#guide .entry .sex')) === 1, 'guide shows the mark'); await shot('5guide');
  const bad = errs.filter((e) => !/font/i.test(e));
  check(!bad.length, 'no page errors', bad.join('; '));
  console.log(fails ? `${fails} failures` : 'people: all passed'); await b.close(); process.exit(fails ? 1 : 0);
})();
