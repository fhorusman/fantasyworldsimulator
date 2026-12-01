const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 750 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  await p.goto('file://' + path.resolve('test/map.html')); await p.waitForFunction('window.ready', null, { timeout: 90000 });
  for (const [name, where, vw, extra] of JSON.parse(process.argv[2])) {
    const ms = await p.evaluate(async ([where, vw, extra]) => { const q = typeof where === 'string' ? window[where] : where; return window.draw(q[0], q[1], vw, extra); }, [where, vw, extra]);
    await p.screenshot({ path: `test/${name}.png` }); console.log(name, ms);
  }
  await b.close();
})();
