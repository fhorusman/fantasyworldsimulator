// Stage 38 in the browser: the culture map mode, the cards and the list. node test/culture.cjs [phone]
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_/.test(m.text())) errs.push(m.text()); });
  let fails = 0; const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 120000 });
  await p.evaluate(() => window.fws.advance(200)); await p.waitForFunction('window.fws.sim.year>=200 && !document.querySelector("#play").disabled', null, { timeout: 300000 }); await p.waitForTimeout(800);
  const tag = phone ? 'kp' : 'k';
  const shot = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const count = (s) => p.locator(s).count();
  await p.evaluate(() => { const s = document.querySelector('#mode'); s.value = 'culture'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  check((await text('#key b')) === 'Culture families', 'map key for cultures', await text('#key b')); await shot('1map');
  if (phone) { await p.tap('#sidebtn').catch(() => {}); if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }
  await p.click('#tabs [data-tab="realms"]');
  await p.click('#body details[data-keep="cultures"] > summary');
  check((await count('#body details[data-keep="cultures"] [data-go^="culture:"]')) > 10, 'the list of cultures');
  await p.click('#body .realm >> nth=0');
  check((await count('#body [data-go^="culture:"]')) > 0, 'a realm card names its culture'); await shot('2realm');
  await p.click('#body [data-go^="culture:"] >> nth=0');
  check((await text('#body .card-head p')).startsWith('Culture of'), 'the culture card', await text('#body h3'));
  check((await count('#body .meter')) === 10, 'ten leanings'); await shot('3card');
  const wide = await p.evaluate(() => { const e = document.querySelector('#body'); return e.scrollWidth - e.clientWidth; });
  check(wide <= 1, 'no sideways scroll', wide);
  const kid = await p.evaluate(() => window.fws.sim.culture.list.find((c) => c.parent != null && c.lost == null).id);
  await p.click('#tabs [data-tab="realms"]'); await p.click('#body details[data-keep="cultures"] > summary').catch(() => {});
  if (!(await count(`#body [data-go="culture:${kid}"]:visible`))) await p.click('#body details[data-keep="cultures"] > summary');
  await p.click(`#body [data-go="culture:${kid}"]`);
  check((await text('#body')).includes('Descends from'), 'lineage on a daughter');
  await p.locator('#body h4', { hasText: 'Customs' }).scrollIntoViewIfNeeded(); await shot('4customs');
  check(!/undefined|NaN|\[object/.test(await text('#body')), 'no broken words');
  check(!errs.length, 'no page errors', errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();
