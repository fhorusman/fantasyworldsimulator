// The Plain switch hides the spoken voices and shows the bare record: node test/plain.cjs after a build
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.goto('file://' + path.resolve('dist/chronicle-atlas-standalone.html') + '#seed-4242');
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 120000 });
  await p.click('[data-years="100"]');
  await p.waitForFunction('window.fws.sim.year>=100 && !document.querySelector("#play").disabled', null, { timeout: 280000 });
  const spoken = () => p.evaluate(() => [...document.querySelectorAll('#body .snip')].filter((s) => /“/.test(s.textContent)).length);
  const total = await p.evaluate(() => document.querySelectorAll('#body .snip').length);
  const voiced = await spoken();
  await p.click('#plainbtn');
  await p.waitForTimeout(400);
  const plain = await spoken();
  await p.screenshot({ path: 'test/plain_on.png' });
  await p.click('#plainbtn');
  await p.waitForTimeout(400);
  const back = await spoken();
  console.log(`rows ${total}; with a spoken line: voiced ${voiced}, plain ${plain}, back ${back}`);
  let bad = 0;
  if (!total || !voiced) { console.log('FAIL no voiced rows to compare'); bad++; }
  if (plain) { console.log('FAIL plain still shows spoken lines'); bad++; }
  if (back !== voiced) { console.log('FAIL switching back does not restore the voices'); bad++; }
  if (errs.length) { console.log('FAIL page errors:', errs.slice(0, 3)); bad++; }
  console.log(bad ? `${bad} FAILED` : 'ok');
  await b.close(); process.exit(bad ? 1 : 0);
})();
