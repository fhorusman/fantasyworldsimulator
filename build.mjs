// Bundles everything into one self-contained page: node build.mjs
import { build } from 'esbuild';
import fs from 'node:fs';
const out = await build({ entryPoints: ['src/ui/app.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'inline', charset: 'utf8' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const css = fs.readFileSync('src/ui/style.css', 'utf8');
const page = fs.readFileSync('src/ui/page.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/chronicle-atlas.html', page);
// a stand-alone copy that opens directly from disk
fs.writeFileSync('dist/chronicle-atlas-standalone.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>${page}</body></html>`);
console.log('dist/chronicle-atlas.html', (page.length / 1024).toFixed(0), 'KB');
