// Stage 37 in the browser: year by year, story cards, following and longer scenes.
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = process.argv[2] === 'phone';
  const p = await b.newPage(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  let fails = 0; const check = (ok, what, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, extra); if (!ok) fails++; };
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 });
  await p.evaluate(() => window.fws.advance(150)); await p.waitForFunction('window.fws.sim.year>=150 && !document.querySelector("#play").disabled', null, { timeout: 150000 }); await p.waitForTimeout(800);
  const tag = phone ? 'sp' : 's';
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `test/${tag}_${n}.png` }); };
  const text = (s) => p.locator(s).first().textContent({ timeout: 3000 }).catch(() => '');
  const count = (s) => p.locator(s).count();
  const wide = () => p.evaluate(() => { const e = document.querySelector('#body'); return e.scrollWidth - e.clientWidth; });
  if (phone) { await p.tap('#sidebtn').catch(() => {}); if (!(await p.locator('#side').isVisible())) await p.tap('#sidebtn'); }

  await p.click('#body [data-view="years"]');
  check((await count('#body h5')) === 2, 'two years to a page');
  check((await count('#body .scene')) > 0, 'longer scenes', await count('#body .scene'));
  check((await count('#body details.lesser')) > 0, 'lesser matters folded'); await shot('1years');
  await p.click('#body details.lesser > summary >> nth=0'); await p.click('#body details.fold > summary >> nth=0');
  check((await count('#body details.fold[open] li')) > 0, 'a realm line opens'); await shot('2fold');
  check((await wide()) <= 1, 'no sideways scroll in years', await wide());
  await p.click('#body [data-upto="148"]'); check((await text('#body h5')) === 'Year 148', 'earlier years', await text('#body h5'));
  await p.fill('#body [data-jump="upto"]', '40'); await p.press('#body [data-jump="upto"]', 'Enter'); check((await text('#body h5')) === 'Year 40', 'jump to a year', await text('#body h5'));
  await p.click('#body [data-upto="latest"]'); check((await text('#body h5')) === 'Year 150', 'back to the latest');

  await p.click('#tabs [data-tab="realms"]'); await p.click('#body .realm >> nth=0');
  await p.click('#body [data-story^="realm:"]');
  const title = await text('#body h3');
  check(title.startsWith('The story of'), 'realm story', title);
  check((await count('#body .chapter')) >= 2, 'chapters', await count('#body .chapter')); await shot('3realm');
  check((await wide()) <= 1, 'no sideways scroll in a story', await wide());
  await p.click('#body [data-chron="follow"]'); check((await text('#body [data-chron="follow"]')).includes('Following'), 'follow a story');
  check((await text('#body h3')) === title, 'still on the story');
  await p.click('#body .chapter .more >> nth=0'); check((await count('#body .story')) === 1, 'a sentence opens its record');
  await p.click('#back'); check((await text('#body h3')) === title, 'back to the story');
  await p.click('#back'); await p.click('#body [data-story^="house:"]');
  check((await text('#body h3')).startsWith('The House of'), 'house story', await text('#body h3'));
  await p.click('#body [data-chron="follow"]'); await shot('4house');

  await p.click('#tabs [data-tab="chronicle"]'); await p.click('#body [data-view="journal"]');
  check((await text('#body')).includes('Stories you follow (2)'), 'journal lists followed stories');
  check((await count('#body .followed .chapter')) === 2, 'each with its chapter'); await shot('5followed');
  await p.click('#body .followed [data-chron="follow"] >> nth=0'); check((await count('#body .followed')) === 1, 'stop following');
  const war = '#body .matter:has([data-story^="war:"])';
  if (await count(war)) {
    await p.click(`${war} summary >> nth=0`); await p.click(`${war}[open] [data-chron="pin"]`);
    check((await count(`${war}[open] .chapter`)) > 0 || (await count(`${war} .chapter`)) > 0, 'a pinned war shows its chapter');
    await p.locator(`${war} [data-story^="war:"]`).first().evaluate((e) => e.click()); check((await count('#body .chapter')) >= 2, 'war story', await text('#body h3')); await shot('6war');
  } else console.log('--  no war on this year');
  check(!errs.length, 'no page errors', errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILURES` : 'ok');
  await b.close(); process.exit(fails ? 1 : 0);
})();
