import { generateTerrain } from '../src/gen/terrain.js';
import { generateFeatures } from '../src/gen/features.js';
const w = generateTerrain(1), f = generateFeatures(w);
let m = 0; for (const v of w.shoreDist) m = Math.max(m, v);
console.log('rivers', w.rivers.length, w.rivers.reduce((t, r) => t + r.cells.length, 0), Math.max(...w.rivers.map(r=>Math.max(...r.flow))), 'shoreMax', m, w.shoreDist.constructor.name, [0,1,2,500,40000,80000].map(i=>[w.h[i].toFixed(2), w.shoreDist[i]]));
console.log(JSON.stringify(f.pois[0]), JSON.stringify(f.resources[0]), JSON.stringify(f.regions[0]).slice(0, 300));
const c = {}; for (const p of f.pois) { const k = p.type + (p.local ? ':L' : '') + (p.major ? ':M' : ''); c[k] = (c[k] || 0) + 1; } console.log(JSON.stringify(c));
const t = {}; for (const r of f.regions) t[r.type] = (t[r.type] || 0) + 1; console.log(t, w.leyLines.length, w.leyLines[0].slice(0, 3));
