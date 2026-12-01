// Stage 4 in the browser: the ruler's card, trait tooltips, court records and the guide.
// node build.mjs && node test/court.cjs [phone]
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
  const tag = phone ? 'cp' : 'c';
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const count = (s) => p.locator(s).count();
  if (phone) { if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }
  await p.click('#tabs [data-tab="chronicle"]');
  check((await count('#body h4:has-text("Courts")')) === 1, 'the journal follows troubled courts'); await shot('1journal');
  await p.click('#tabs [data-tab="realms"]');
  // the living ruler with the most to show
  const id = await p.evaluate(() => { const s = window.fws.sim; const v = (r) => { const c = s.chars[r.ruler]; return (c.epithet ? 100 : 0) + c.traits.length * 3 + Math.min(9, c.record.length); }; return s.aliveRealms().filter((r) => r.race !== 'undead').sort((a, b) => v(b) - v(a))[0].id; });
  await p.click(`#body .realm[data-go="realm:${id}"]`);
  check((await count('#body h4:has-text("The ruler")')) === 1, 'ruler section on the realm card');
  const chips = await count('#body p.traits .trait');
  check(chips >= 2, 'trait chips', chips);
  const labels = (await p.locator('#body dl.facts dt').allTextContents()).join(',');
  check(/Belief/.test(labels) && /Disposition/.test(labels), 'belief and disposition', labels);
  check((await count('#body .meter:has-text("Strain")')) === 1, 'strain meter');
  const chip = p.locator('#body p.traits .trait').first(); await chip.scrollIntoViewIfNeeded(); await shot('2card');
  if (phone) { const r = await chip.boundingBox(); const c = await p.context().newCDPSession(p); const pt = [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt }); await p.waitForTimeout(900); await shot('3tip'); const t = await p.evaluate(() => document.querySelector('#tip').textContent); check(/(strength|failing|Neither)/.test(t), 'trait explains itself', t.slice(0, 90)); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await chip.hover(); await p.waitForTimeout(900); await shot('3tip'); const t = await p.evaluate(() => { const e = document.querySelector('#tip'); return e.hidden ? '' : e.textContent; }); check(/(strength|failing|Neither)/.test(t), 'trait explains itself', t.slice(0, 90)); }
  await p.mouse.move(5, 400);
  await p.click('#body details summary:has-text("This reign")'); check((await count('#body details[data-keep="reign"] .ev')) >= 1, 'records of the reign');
  await p.click('#body details summary:has-text("Line of rulers")');
  check((await count('#body details:has(summary:has-text("Line of rulers")) .trait')) >= 2, 'traits in the line of rulers'); await shot('4line');
  const wide = await p.evaluate(() => document.querySelector('#body').scrollWidth - document.querySelector('#body').clientWidth);
  check(wide <= 1, 'card fits the panel', wide);
  await p.click('#tabs [data-tab="chronicle"]'); await p.click('#body [data-view="annals"]');
  await p.click('#body details[data-keep="filters"] summary'); await p.click('#body [data-chron="nocats"]'); await p.click('#body .chip[data-cat="court"]'); await p.waitForTimeout(300);
  check((await count('#body #chron .ev')) >= 10, 'court records can be read on their own', await count('#body #chron .ev')); await shot('5court');
  await p.click('#body #chron .ev >> nth=0'); check((await count('#body .story')) === 1 && (await count('#body dl.facts')) >= 1, 'court record opens'); await shot('6record');
  await p.click('#tabs [data-tab="chronicle"]'); await p.click('#body [data-view="summaries"]');
  check((await count('#body dt:has-text("Rulers")')) === 1, 'summary remembers rulers');
  await p.click('#tabs [data-tab="guide"]');
  for (const [q, n] of [['Philanderer', 1], ['Forced abdication', 1], ['Belief: Destiny', 1], ['Disposition: Broken', 1], ['Racist', 1]]) { await p.fill('#gq', q); check((await count('#guide .entry')) >= n, `guide explains ${q}`); }
  await shot('7guide');
  const bad = errs.filter((e) => !/font/i.test(e));
  check(!bad.length, 'no page errors', bad.join('; '));
  console.log(fails ? `${fails} failures` : 'court: all passed'); await b.close(); process.exit(fails ? 1 : 0);
})();
