// Stage 41 in the browser: wounds, readings and strength on the cards, and the dictionary. node test/body.cjs [phone]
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
  const tag = phone ? 'bp' : 'b';
  const shot = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const count = (s) => p.locator(s).count();
  if (phone) { await p.tap('#sidebtn').catch(() => {}); if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }
  // the realm whose ruler or general carries the most
  const pick = await p.evaluate(() => {
    const s = window.fws.sim, n = (c) => (c?.body?.wounds.filter((w) => w.sev >= 2).length || 0);
    return s.aliveRealms().filter((r) => r.race !== 'undead').map((r) => ({ id: r.id, ruler: n(s.ruler(r)), general: Math.max(0, ...r.generals.map((g) => n(s.chars[g]))) }))
      .sort((a, b) => b.ruler * 3 + b.general - a.ruler * 3 - a.general)[0];
  });
  await p.click('#tabs [data-tab="realms"]'); await p.click(`#body .realm[data-go="realm:${pick.id}"]`);
  check((await count('#body .bodyline')) === 1, 'the ruler’s body in a sentence', await text('#body .bodyline'));
  await p.locator('#body .bodyline').scrollIntoViewIfNeeded(); await shot('1ruler');
  if (pick.ruler) { await p.click('#body summary:has-text("Wounds and changes")'); await p.locator('#body summary:has-text("Wounds and changes")').scrollIntoViewIfNeeded(); await shot('2wounds'); }
  await p.click('#body summary:has-text("Strength and health")');
  check((await count('#body details[data-keep="frame"] .meter')) === 5, 'five measures of strength');
  await p.locator('#body summary:has-text("Strength and health")').scrollIntoViewIfNeeded(); await shot('3frame');
  const wide = await p.evaluate(() => { const e = document.querySelector('#body'); return e.scrollWidth - e.clientWidth; });
  check(wide <= 1, 'no sideways scroll', wide);
  await p.locator('#body dt:has-text("Generals") + dd button').first().click();
  check((await count('#body .bodyline')) === 1, 'a general has a body', await text('#body .bodyline'));
  await p.locator('#body .bodyline').scrollIntoViewIfNeeded(); await shot('4general');
  check(!/undefined|NaN|\[object/.test(await text('#body')), 'no broken words');
  check(!errs.length, 'no page errors', errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();
