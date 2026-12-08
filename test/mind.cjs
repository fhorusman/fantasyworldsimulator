// Stage 40 in the browser: minds on the realm, person, mage and hero cards. node test/mind.cjs [phone]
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
  const tag = phone ? 'mp' : 'm';
  const shot = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const count = (s) => p.locator(s).count();
  if (phone) { await p.tap('#sidebtn').catch(() => {}); if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }
  const realm = await p.evaluate(() => { const s = window.fws.sim; return s.aliveRealms().filter((r) => r.race !== 'undead' && s.ruler(r).mind && r.generals.length).sort((a, b) => s.ruler(b).mind.thoughts.length - s.ruler(a).mind.thoughts.length)[0].id; });
  await p.click('#tabs [data-tab="realms"]'); await p.click(`#body .realm[data-go="realm:${realm}"]`);
  check((await count('#body .mindline')) === 1, 'the ruler’s mind in a sentence', await text('#body .mindline'));
  await p.locator('#body .mindline').scrollIntoViewIfNeeded(); await shot('1ruler');
  await p.click('#body summary:has-text("Temperament, values and needs")');
  check((await count('#body details[data-keep="mindnumbers"] .meter')) === 38, 'eighteen facets, twelve values, eight needs');
  await p.locator('#body summary:has-text("Temperament")').scrollIntoViewIfNeeded(); await shot('2numbers');
  const wide = await p.evaluate(() => { const e = document.querySelector('#body'); return e.scrollWidth - e.clientWidth; });
  check(wide <= 1, 'no sideways scroll', wide);
  await p.locator('#body dt:has-text("Generals") + dd button').first().click();
  check((await count('#body .mindline')) === 1, 'a general has a mind', await text('#body .mindline')); await shot('3general');
  check(!/undefined|NaN|\[object/.test(await text('#body')), 'no broken words');
  check(!errs.length, 'no page errors', errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();
