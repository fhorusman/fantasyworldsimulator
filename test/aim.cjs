// Stage 42 in the browser: aims, journeys and the sovereign's heart on the cards. node test/aim.cjs [phone]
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
  const tag = phone ? 'ap' : 'a';
  const shot = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const count = (s) => p.locator(s).count();
  const open = async (kind, id) => { await p.evaluate(([kind, id]) => window.fws.select({ kind, id }), [kind, id]); await p.waitForTimeout(500); };
  const sound = async (what) => { check(!/undefined|NaN|\[object/.test(await text('#body')), `no broken words: ${what}`); const wide = await p.evaluate(() => { const e = document.querySelector('#body'); return e.scrollWidth - e.clientWidth; }); check(wide <= 1, `no sideways scroll: ${what}`, wide); };
  if (phone) { await p.tap('#sidebtn').catch(() => {}); if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }
  const pick = await p.evaluate(() => {
    const s = window.fws.sim, D = s.demon;
    const hero = D.heroes.slice().sort((a, b) => (b.met?.length || 0) - (a.met?.length || 0))[0];
    const S = D.sovereign || D.reigns[D.reigns.length - 1];
    return { hero: hero?.id, sov: S?.id, realm: s.aliveRealms().find((r) => s.ruler(r)?.aim).id };
  });
  await p.click('#tabs [data-tab="realms"]'); await p.click(`#body .realm[data-go="realm:${pick.realm}"]`);
  check((await count('#body .aimline')) === 1, 'the ruler’s aim', await text('#body .aimline'));
  await p.locator('#body .aimline').scrollIntoViewIfNeeded(); await shot('1ruler'); await sound('realm');
  await open('hero', pick.hero);
  check((await count('#body summary:has-text("Cultures met")')) === 1, 'a hero lists the cultures met');
  await p.click('#body summary:has-text("Cultures met")');
  await p.locator('#body summary:has-text("Cultures met")').scrollIntoViewIfNeeded(); await shot('2hero'); await sound('hero');
  await open('sovereign', pick.sov);
  check((await text('#body')).includes('Its heart'), 'the sovereign’s heart');
  await p.locator('#body .aimline').first().scrollIntoViewIfNeeded(); await shot('3sovereign'); await sound('sovereign');
  check(!errs.length, 'no page errors', errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();
