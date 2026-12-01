import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
import { BIOMES, GW, GH, B } from '../src/gen/constants.js';
import fs from 'fs';
for (const seed of [1, 12345, 777, 4242]) {
  let t = Date.now();
  const w = generateTerrain(seed);
  const t1 = Date.now() - t; t = Date.now();
  const f = generateFeatures(w);
  console.log(seed, 'terrain', t1, 'features', Date.now() - t, 'regions', f.regions.length, 'pois', f.pois.length, 'res', f.resources.length, 'rivers', w.rivers.length);
  const counts = {}; for (const b of w.biome) counts[BIOMES[b].name] = (counts[BIOMES[b].name] || 0) + 1;
  if (seed === 1) console.log(counts);
  const buf = Buffer.alloc(GW * GH * 3);
  for (let i = 0; i < GW * GH; i++) {
    const c = BIOMES[w.biome[i]].color; let [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
    const x = i % GW, y = (i / GW) | 0;
    if (w.h[i] > 0 && x > 0 && y > 0) { const s = Math.max(0.55, Math.min(1.45, 1 + (w.h[i] - w.h[i - GW - 1]) * 5)); r *= s; g *= s; b *= s; }
    if (w.river[i]) { r = 40; g = 90; b = 200; }
    buf.set([Math.min(255, r), Math.min(255, g), Math.min(255, b)], i * 3);
  }
  fs.writeFileSync(`test/w${seed}.ppm`, Buffer.concat([Buffer.from(`P6 ${GW} ${GH} 255\n`), buf]));
}
