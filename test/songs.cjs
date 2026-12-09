// Stage 43 in the browser: song cards, song lists on cultures and people, and the dictionary. node test/songs.cjs [phone]
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_/.test(m.text())) errs.push(m.text()); });
  let fails = 0; const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 120000 });
  await p.evaluate(() => window.fws.advance(250)); await p.waitForFunction('window.fws.sim.year>=250 && !document.querySelector("#play").disabled', null, { timeout: 300000 }); await p.waitForTimeout(800);
  const tag = phone ? 'sp' : 's';
  const shot = async (n) => { await p.waitForTimeout(1200); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const count = (s) => p.locator(s).count();
  if (phone) { await p.tap('#sidebtn').catch(() => {}); if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }
  const pick = await p.evaluate(() => {
    const s = window.fws.sim, cs = s.culture.list.filter((c) => c.lost == null && c.songs.length).sort((a, b) => b.songs.length - a.songs.length);
    return { culture: cs[0]?.id, songs: cs[0]?.songs.length || 0, total: s.song.list.length };
  });
  check(pick.total > 20 && pick.songs > 0, 'songs exist after 250 years', JSON.stringify(pick));
  await p.evaluate((id) => window.fws.go?.(`culture:${id}`), pick.culture).catch(() => {});
  await p.evaluate((id) => { const b = document.createElement('button'); b.dataset.go = `culture:${id}`; b.className = 'lnk'; b.id = 'tmpgo'; document.body.appendChild(b); b.click(); b.remove(); }, pick.culture);
  await p.waitForTimeout(500);
  const sum = p.locator('#body details[data-keep="songs"] summary');
  check((await sum.count()) === 1, 'the culture card lists its songs', await sum.first().textContent().catch(() => ''));
  await sum.first().click(); await sum.first().scrollIntoViewIfNeeded(); await shot('1culture');
  await p.locator('#body details[data-keep="songs"] button.lnk').first().click(); await p.waitForTimeout(400);
  check((await count('#body h3')) === 1 && (await count('#body h4')) >= 2, 'a song card opens with its lines', await text('#body h3'));
  check(/As it was made/.test(await text('#body')), 'the song shows the lines as made');
  check((await count('#body ul.plain li')) >= 1, 'the card says who sings it');
  await shot('2song');
  // the retold version for a song that has drifted
  const drift = await p.evaluate(() => { const s = window.fws.sim.song.list.find((q) => q.drift > 0 && q.lost == null && /sov|foe|mates|host/.test(JSON.stringify(q.tpl))); return s ? s.id : null; });
  if (drift != null) {
    await p.evaluate((id) => { const b = document.createElement('button'); b.dataset.go = `song:${id}`; b.className = 'lnk'; document.body.appendChild(b); b.click(); b.remove(); }, drift);
    await p.waitForTimeout(400);
    check(/As it is sung now/.test(await text('#body')), 'a retold song shows how it is sung now');
    await shot('3drift');
  }
  // a tip on the form
  const tip = p.locator('#body .term[data-tip^="song-form"]').first();
  if (await tip.count()) { await tip.hover().catch(() => {}); await p.waitForTimeout(500); check(/\w{4,}/.test(await text('#tip')), 'the form has a tooltip', (await text('#tip')).slice(0, 60)); }
  const wide = await p.evaluate(() => { const e = document.querySelector('#body'); return e.scrollWidth - e.clientWidth; });
  check(wide <= 1, 'no sideways scroll', wide);
  check(!/undefined|NaN|\[object/.test(await text('#body')), 'no broken words');
  // a hero with songs
  const hero = await p.evaluate(() => { const s = window.fws.sim; const q = s.song.list.find((x) => x.kind === 'life'); return q ? q.subjects[0].id : null; });
  if (hero != null) {
    await p.evaluate((id) => { const b = document.createElement('button'); b.dataset.go = `hero:${id}`; b.className = 'lnk'; document.body.appendChild(b); b.click(); b.remove(); }, hero);
    await p.waitForTimeout(500);
    check(/Songs about this person/.test(await text('#body')), 'a sung hero lists the songs about them');
    await shot('4hero');
  }
  check(!errs.length, 'no page errors', errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();
