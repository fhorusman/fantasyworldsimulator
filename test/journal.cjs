// Stage 2 in the browser: journal, paged records, summaries, guide and tooltips.
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  let fails = 0; const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 });
  await p.evaluate(() => window.fws.advance(150)); await p.waitForFunction('window.fws.sim.year>=150 && !document.querySelector("#play").disabled', null, { timeout: 150000 }); await p.waitForTimeout(800);
  const tag = phone ? 'jp' : 'j';
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const count = (s) => p.locator(s).count();
  const tip = () => p.evaluate(() => { const t = document.querySelector('#tip'); return t.hidden ? '' : [...t.children].map((c) => c.textContent).join(' | '); });
  if (phone) { await p.tap('#sidebtn').catch(() => {}); if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }

  await p.click('#body [data-view="journal"]');
  check((await count('#body .matter')) > 0, 'journal shows ongoing matters', await count('#body .matter'));
  await p.click('#body .matter summary >> nth=0'); await shot('1journal');
  const older = await text('#body .matter[open] [data-chron="scope"]');
  const n = Number((older.match(/\(([\d,]+)\)/) || [])[1]?.replace(',', ''));
  await p.click('#body .matter[open] [data-chron="scope"]');
  check((await text('#body .count')).includes(`of ${n} record`), 'read older entries lists them all', `${older} -> ${await text('#body .count')}`);
  await p.click('#body [data-chron="unscope"]');
  const total = await p.evaluate(() => window.fws.sim.events.length);
  check((await text('#body .count')).includes(total.toLocaleString('en-US')), 'all records', await text('#body .count'));
  check((await count('#body #chron .ev')) === 12, 'a page holds twelve');
  await shot('2annals');
  await p.click('#body .pager [aria-label="Last page"]');
  check((await text('#body #chron h5')) === 'Year 0', 'last page reaches the founding', await text('#body #chron h5'));
  await p.fill('#body .pager input', '3'); await p.press('#body .pager input', 'Enter');
  check((await text('#body .count')).startsWith('25–'), 'jump to a page', await text('#body .count'));
  await p.selectOption('[data-period="century"]', '0'); await p.selectOption('[data-period="decade"]', '4'); await p.selectOption('[data-period="year"]', '47');
  check((await text('#body #chron h5')) === 'Year 47', 'any year in three picks', await text('#body .count'));
  await p.selectOption('[data-period="century"]', '');
  await p.fill('#q', 'war'); await p.waitForTimeout(150);
  check((await p.evaluate(() => document.activeElement.id)) === 'q' && (await text('#body .count')).includes('record'), 'search keeps focus', await text('#body .count'));
  await p.fill('#q', '');
  await p.click('#body details[data-keep="filters"] summary'); await p.click('#body [data-cat="war"]');
  check(await p.locator('#body details[data-keep="filters"]').getAttribute('open') !== null, 'filters stay open');
  await p.click('#body [data-chron="allcats"]'); await p.click('#major'); check((await text('#body .count')).includes('record'), 'major only', await text('#body .count'));

  await p.click('#body [data-view="summaries"]'); await shot('3summaries');
  await p.click('#body [data-sum="century:0"]'); check((await text('#body h4')).includes('Century 1'), 'century summary'); await shot('4century');
  await p.click('#body [data-sum="decade:3"]'); check((await text('#body h4')).includes('31–40'), 'decade summary');
  await p.click('#body [data-chron="read"]'); check((await text('#body #chron h5')) === 'Year 31', 'read a decade from its start', await text('#body .count'));

  await p.click('#tabs [data-tab="realms"]'); await p.click('#body .realm >> nth=0');
  const card = await text('#body h3');
  await p.click('#body [data-chron="pin"]');
  check((await text('#body [data-chron="pin"]')).includes('Following'), 'follow a realm');
  await p.click('#body [data-chron="scope"]'); check((await text('#body .scope')).includes(card), 'realm history opens in records', await text('#body .count'));
  await p.click('#body [data-act="return"]'); check((await text('#body h3')) === card, 'back to the card');
  await p.click('#tabs [data-tab="chronicle"]'); await p.click('#body [data-view="journal"]');
  check((await text('#body')).includes('Pinned (1)'), 'pinned in journal'); await shot('5pinned');
  await p.click('#tabs [data-tab="guide"]'); await p.fill('#gq', 'ley'); await shot('6guide');
  check((await count('#guide .entry')) >= 3, 'guide search', await count('#guide .entry'));
  await p.fill('#gq', ''); await p.click('#guide summary >> nth=1'); await shot('7lines');

  // where on screen are things?
  const spots = await p.evaluate(() => {
    const { sim, map } = window.fws, v = map.view, W = innerWidth, H = innerHeight;
    const L = map.opts.insets;
    const at = (x, y) => ({ x: (x - v.x) / v.kpp + W / 2, y: (y - v.y) / v.kpp + H / 2 });
    const open = (q) => q.x > L.left + 20 && q.x < W - L.right - 60 && q.y > L.top + 20 && q.y < H - L.bottom - 80;
    const cap = sim.aliveSettlements().filter((s) => s.capital).sort((a, c) => c.pop - a.pop).map((s) => at(s.x, s.y)).filter(open)[0];
    return { cap, ley: sim.world.leyLines.flat().map(([x, y]) => at(x, y)).filter(open).slice(0, 400), L, W, H };
  });
  if (!phone) {
    const hover = async (sel) => { await p.mouse.move(1, 1); await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(150); await p.hover(sel); await p.waitForTimeout(450); return tip(); };
    await p.click('#tabs [data-tab="realms"]');
    for (const s of ['#play', '#layerbtn', '#tabs [data-tab="guide"]', '#body .realm >> nth=0', '#body [data-race="human"]', '#zin', '#version']) { const t = await hover(s); check(!!t, `tooltip ${s}`, t.slice(0, 90)); }
    await p.click('#body .realm >> nth=0');
    for (const s of ['#body dt >> nth=0', '#body .meter span >> nth=0', '#body .ev img >> visible=true >> nth=0', '#body .ev b >> visible=true >> nth=0']) { const t = await hover(s); check(!!t, `tooltip ${s}`, t.slice(0, 90)); }
    await shot('8tip');
    await p.click('#layerbtn');
    for (const s of ['#layers label >> nth=0', '#mode', '[data-mapcat="war"]']) { const t = await hover(s); check(!!t, `tooltip ${s}`, t.slice(0, 90)); }
    await p.click('#layerbtn'); await p.click('#back').catch(() => {}); await p.keyboard.press('Escape');
    await p.mouse.move(spots.cap.x, spots.cap.y); await p.waitForTimeout(1200); { const t = await tip(); check(!!t, 'map marker', t); } await shot('9marker');
    // sweep the open map and collect everything that explains itself
    const found = new Map();
    const probe = async (x, y, wait = 300) => { await p.mouse.move(x, y); await p.waitForTimeout(wait); const t = await tip(); if (t) found.set(t.split(' | ')[0], [x, y]); return t; };
    await probe(spots.L.left + 62, spots.H - 64); await probe((spots.W - spots.L.right) / 2, spots.H - 24);
    for (let i = 0; i < spots.ley.length && ![...found.keys()].includes('Ley line (purple dots)'); i += 9) await probe(spots.ley[i].x, spots.ley[i].y);
    const classes = await p.evaluate(() => {
      const { map } = window.fws, c = document.querySelector('#map canvas:last-child'), out = {};
      for (let y = 100; y < innerHeight - 90; y += 7) for (let x = 10; x < innerWidth - 400; x += 7) {
        c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true }));
        const f = map.probe(x, y); if (f) (out[f] ||= []).push([x, y]);
      }
      return out;
    });
    for (const [k, v] of Object.entries(classes)) await probe(v[v.length >> 1][0], v[v.length >> 1][1], 750);
    console.log('map features:', Object.keys(classes).join(' '));
    console.log('map titles:', [...found.keys()].join(' ; '));
    for (const want of ['Compass rose', 'Scale bar', 'Ley line (purple dots)', 'Solid dark border']) check(found.has(want), `map explains ${want}`);
    // zoom in for roads
    await p.evaluate(() => { const s = window.fws.sim.aliveSettlements().filter((q) => q.capital).sort((a, c) => c.pop - a.pop)[0]; window.fws.map.focus(s.x, s.y, 420, 0); }); await p.waitForTimeout(900);
    const near = await p.evaluate(() => { const out = {}; for (let y = 100; y < innerHeight - 90; y += 5) for (let x = 10; x < innerWidth - 400; x += 5) { const f = window.fws.map.probe(x, y); if (f) (out[f] ||= []).push([x, y]); } return out; });
    console.log('near features:', Object.entries(near).map(([k, v]) => `${k}:${v.length}`).join(' '));
    check(near['line-road'] || near['line-trail'], 'map explains roads');
    const road = (near['line-road'] || near['line-trail'])?.[0]; if (road) { await probe(road[0], road[1], 500); await shot('10road'); }
  } else {
    const cdp = await p.context().newCDPSession(p);
    const hold = async (x, y, ms = 1100) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(ms); const t = await tip(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(250); return t; };
    await p.tap('#tabs [data-tab="realms"]'); await p.waitForTimeout(600);
    const before = await text('#body h4');
    await p.locator('#body .realm >> nth=0').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); const box = await p.locator('#body .realm >> nth=0').boundingBox();
    const t = await hold(box.x + 60, box.y + box.height / 2); check(!!t, 'long press in panel', t);
    check((await count('#back')) === 0, 'long press does not open the card'); await shot('8tip');
    await p.tap('#body .realm >> nth=0'); check((await count('#back')) === 1, 'a tap still opens it');
    await p.tap('#sidebtn'); await p.evaluate(() => window.fws.map.overview(0)); await p.waitForTimeout(900);
    const q = await p.evaluate(() => { const { sim, map } = window.fws, v = map.view; return sim.aliveSettlements().filter((s) => s.capital).map((s) => ({ x: (s.x - v.x) / v.kpp + innerWidth / 2, y: (s.y - v.y) / v.kpp + innerHeight / 2 })).find((a) => a.x > 30 && a.x < innerWidth - 70 && a.y > 160 && a.y < innerHeight - 120); });
    const m = await hold(q.x, q.y); check(!!m, 'long press on map', m); check(!(await p.locator('#side').isVisible()), 'long press does not select'); await shot('9marker');
  }
  check((await p.evaluate('document.documentElement.scrollWidth')) <= (phone ? 390 : 1360), 'no sideways scroll');
  console.log('errors', errs, 'failures', fails);
  await b.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
