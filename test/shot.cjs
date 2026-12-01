const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 750 } });
  const logs = [];
  p.on('console', (m) => logs.push(m.text().slice(0, 3000)));
  p.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
  await p.goto('file://' + path.resolve(process.env.PAGE || 'test/harness.html'));
  try { await p.waitForFunction('window.ready', null, { timeout: 60000 }); } catch (e) { console.log(logs.join('\n')); process.exit(1); }
  const town = await p.evaluate('window.town');
  const shots = JSON.parse(process.argv[2]);
  for (const [name, x, y, w, mode, style] of shots) {
    const ms = await p.evaluate(([x, y, w, m, s]) => window.draw(x, y, w, m, s), [x ?? town[0], y ?? town[1], w, mode || 0, style || 'atlas']);
    await p.screenshot({ path: `test/${name}.png` });
    console.log(name, ms, 'ms');
  }
  console.log(logs.slice(0, 8).join('\n'));
  await b.close();
})();
