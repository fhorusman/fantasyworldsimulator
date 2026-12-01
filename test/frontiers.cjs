// Stage 5 in the browser: posts on the map, garrison counts, frontier cards, quarrels and the guide.
// node build.mjs && node test/frontiers.cjs [phone]
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  let fails = 0; const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
  // preferences saved by 1.4, which knew nothing of frontier posts
  await p.addInitScript(() => { try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('fws-prefs', JSON.stringify({ groups: ['capitals', 'cities', 'towns', 'forts', 'villages'] })); } } catch { /* no storage */ } });
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 });
  check((await p.evaluate(() => window.fws.map.opts.groups.has('posts') && !window.fws.map.opts.groups.has('ruins'))), 'old preferences keep their choices and show the new posts');
  await p.evaluate(() => window.fws.advance(120)); await p.waitForFunction('window.fws.sim.year>=120 && !document.querySelector("#play").disabled', null, { timeout: 200000 });
  // go on until posts stand and a quarrel has been fought
  await p.evaluate(() => { const s = window.fws.sim; const ok = () => s.aliveSettlements().filter((q) => q.type === 'post').length >= 3 && s.events.some((e) => e.sub === 'clash' && s.year - e.year < 6 && e.realms.every((i) => s.realms[i].alive)); for (let k = 0; k < 150 && !ok(); k++) s.tick(); window.fws.advance(1); });
  await p.waitForTimeout(1200);
  const tag = phone ? 'fp' : 'f';
  const shot = async (n) => { await p.waitForTimeout(700); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const count = (s) => p.locator(s).count();
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const tip = () => p.evaluate(() => { const t = document.querySelector('#tip'); return t.hidden ? '' : [...t.children].map((c) => c.textContent).join(' | '); });
  const open = async () => { if (phone && !(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); };
  const shut = async () => { if (phone && (await p.locator('#side').isVisible())) await p.tap('#sidebtn'); };

  // ---- the map
  await p.click('#layerbtn');
  check((await count('#layers label:has-text("Frontier posts")')) === 1, 'posts have their own marker switch');
  const gl = p.locator('#layers [data-layer="garrisons"]');
  check((await gl.count()) === 1 && !(await gl.isChecked()), 'garrison counts start switched off');
  await gl.check(); await p.click('#layerbtn'); await shut();
  const post = await p.evaluate(() => { const s = window.fws.sim; const q = s.aliveSettlements().filter((t) => t.type === 'post').sort((a, b) => b.pop - a.pop)[0]; window.fws.map.focus(q.x, q.y, 420, 0); return { id: q.id, name: q.name, x: q.x, y: q.y }; });
  await shot('1map');
  // find the post's marker and its soldiers by sweeping the pointer around the middle of the map
  const seen = { post: '', watch: '' };
  if (!phone) {
    const box = await p.locator('#map').boundingBox();
    const mid = await p.evaluate(({ x, y }) => { const v = window.fws.map.view, e = document.querySelector('#map'); return [(x - v.x) / v.kpp + e.clientWidth / 2, (y - v.y) / v.kpp + e.clientHeight / 2]; }, post);
    const cx = box.x + mid[0], cy = box.y + mid[1];
    for (const [dy, key, re] of [[0, 'post', /Frontier Post|Camp|Outpost|Wayglade|Ring|Roost/], [18, 'watch', /soldiers at/]]) {
      for (const off of [0, 3, -3, 6, -6, 9]) {
        await p.mouse.move(cx, cy + dy + off); await p.waitForTimeout(450);
        const t = await tip(); if (re.test(t)) { seen[key] = t; break; }
      }
      await p.mouse.move(5, 500); await p.waitForTimeout(150);
    }
    check(/soldiers on watch/.test(seen.post), 'post marker tooltip', seen.post);
    check(/needs about/.test(seen.watch), 'garrison badge tooltip', seen.watch);
  }

  // ---- the settlement card of a post
  await p.evaluate((id) => window.fws.select({ kind: 'settlement', id }), post.id); await open(); await p.waitForTimeout(500);
  const body = await text('#body');
  const labels = (await p.locator('#body dl.facts dt').allTextContents()).join(',');
  check(/Soldiers on watch/.test(labels) && /Soldiers needed/.test(labels) && /Stands/.test(labels), 'garrison on the settlement card', labels);
  check(/Claimed for/.test(labels) && /Pioneers who came/.test(labels) && (await count('#body .meter:has-text("Taking root")')) === 1, 'pioneers and progress', body.slice(0, 60));
  await shot('2post');
  const dt = p.locator('#body dt:has-text("Soldiers on watch")'); await dt.scrollIntoViewIfNeeded();
  if (!phone) { await dt.hover(); await p.waitForTimeout(700); check(/Garrison/.test(await tip()), 'garrison explains itself', (await tip()).slice(0, 80)); await p.mouse.move(5, 500); }

  // ---- the realm card of the most stretched realm
  const rid = await p.evaluate(() => { const s = window.fws.sim; return s.aliveRealms().filter((r) => r.race !== 'undead' && r.places > 4).sort((a, b) => b.stretch - a.stretch)[0].id; });
  await p.evaluate((id) => window.fws.select({ kind: 'realm', id }), rid); await p.waitForTimeout(500);
  check((await count('#body h4:has-text("Army posted")')) === 1, 'army posted on the realm card');
  const sum = await p.evaluate((id) => { const rows = [...document.querySelectorAll('#body h4')].find((h) => h.textContent === 'Army posted'); let el = rows.nextElementSibling; while (el && !el.querySelector('table')) el = el.nextElementSibling; const total = [...el.querySelectorAll('tbody tr')].reduce((t, tr) => t + Number(tr.children[1].textContent.replace(/,/g, '')), 0); return { total, army: window.fws.sim.realms[id].soldiers }; }, rid);
  check(sum.total === sum.army, 'the posted soldiers add up to the army', `${sum.total} = ${sum.army}`);
  await p.locator('#body h4:has-text("Army posted")').scrollIntoViewIfNeeded(); await shot('3realm');
  const wide = await p.evaluate(() => document.querySelector('#body').scrollWidth - document.querySelector('#body').clientWidth);
  check(wide <= 1, 'card fits the panel', wide);

  // ---- the journal
  await p.click('#tabs [data-tab="chronicle"]'); await p.click('#body [data-view="journal"]');
  check((await count('#body h4:has-text("Frontiers")')) === 1, 'the journal has a frontier section');
  const quarrel = p.locator('#body .matter:has-text("Border quarrel"), #body .matter:has-text("Now at open war")').first();
  check((await quarrel.count()) === 1, 'a frontier quarrel is followed');
  await quarrel.locator('summary').click(); await quarrel.scrollIntoViewIfNeeded(); await shot('4journal');
  await quarrel.locator('[data-chron="scope"]').click();
  check(/frontier quarrel/.test(await text('#body .scope')) && (await count('#body #chron .ev')) >= 1, 'its records can be read', await text('#body .count'));
  await p.locator('#body #chron .ev:has-text("clash")').first().click();
  check((await count('#body .story')) === 1 && /Border clash/i.test(await text('#body')), 'a clash record opens');
  await shot('5clash');
  await p.click('#tabs [data-tab="chronicle"]'); await p.click('#body [data-view="journal"]');
  const pio = p.locator('#body .matter:has-text("Pioneers on the frontier")');
  check((await pio.count()) === 1, 'posts under way are listed'); await pio.locator('summary').click();
  check((await pio.locator('li .progress').count()) >= 3, 'each with its progress'); await pio.scrollIntoViewIfNeeded(); await shot('6pioneers');

  // ---- summaries and guide
  await p.click('#body [data-view="summaries"]');
  check((await count('#body dt:has-text("Frontiers")')) === 1, 'summaries tell of the frontiers', await text('#body dt:has-text("Frontiers") + dd'));
  await p.click('#tabs [data-tab="guide"]');
  for (const q of ['Frontier post', 'Garrison', 'Field army', 'Border clash', 'Over-stretched', 'Pioneers', 'Prospect Camp']) { await p.fill('#gq', q); check((await count('#guide .entry')) >= 1, `guide explains ${q}`); }
  await p.fill('#gq', 'Frontier post'); await shot('7guide');
  const bad = errs.filter((e) => !/font|ERR_|Failed to load resource/i.test(e));
  check(!bad.length, 'no page errors', bad.join('; '));
  console.log(fails ? `${fails} failures` : 'frontiers: all passed'); await b.close(); process.exit(fails ? 1 : 0);
})();
