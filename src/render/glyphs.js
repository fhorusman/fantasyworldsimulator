// Hand-drawn terrain symbols (mountains, woods, dunes...) in the manner of old
// fantasy maps. Drawn once into an atlas, then scattered for whatever is in view.
import * as THREE from 'three';
import { B, CELL, WORLD_W, WORLD_H } from '../gen/constants.js';
import { coastValue, warpedCell, lattice } from '../gen/noisetex.js';
import { hash01 } from '../core/rng.js';

const S = 128, COLS = 8, ROWS = 4;
export const G = { MTN: 0, MTN2: 1, SNOWMTN: 2, HILL: 3, OAK: 4, PINE: 5, PALM: 6, JUNGLE: 7, DEAD: 8, PETRIFIED: 9, ENCHANTED: 10, ANCIENT: 11, DUNE: 12, REEDS: 13, GRASS: 14, CRYSTAL: 15, VOLCANO: 16, ICE: 17, CACTUS: 18, STUMP: 19, CORAL: 20, MANGROVE: 21, MESA: 22, CRACK: 23, BONES: 24, ISLE: 25, FIELD: 26, SNOWPINE: 27, SKULL: 28, WAVE: 29, SWIRL: 30, EMBER: 31 };

const INK = '#3a2f22';

function paintAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = S * COLS; canvas.height = S * ROWS;
  const g = canvas.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  // every symbol is drawn in a 100x100 box standing on y = 90
  const poly = (pts, fill, stroke = INK, w = 3.5) => {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
  };
  const line = (pts, w = 3, c = INK) => poly(pts, null, c, w);
  const oval = (x, y, rx, ry, fill, stroke = INK, w = 3) => {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
  };
  const shadow = (rx = 30, y = 90) => oval(50, y, rx, rx * 0.18, 'rgba(40,30,15,0.22)', null);
  const mountain = (ridge, light, dark, snow) => {
    shadow(46);
    const peak = ridge.reduce((a, b) => (b[1] < a[1] ? b : a));
    poly(ridge, light, null);
    const k = ridge.indexOf(peak);
    poly([peak, ...ridge.slice(k + 1), [peak[0] + 6, 90], [peak[0] - 3, 70], [peak[0] + 4, 52]], dark, null);
    if (snow) {
      const l = ridge[k - 1], r = ridge[k + 1];
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      poly([peak, lerp(peak, r, 0.55), lerp(peak, [peak[0] + 4, 56], 0.7), lerp(peak, [peak[0] - 2, 68], 0.8), lerp(peak, [peak[0] - 9, 58], 0.9), lerp(peak, l, 0.5)], '#f4f1e8', null);
    }
    line(ridge, 3.6);
    line([peak, [peak[0] + 4, 52], [peak[0] - 3, 70], [peak[0] + 1, 80]], 2.4);
    for (let i = 0; i < 4; i++) line([[peak[0] + 12 + i * 7, 56 + i * 9], [peak[0] + 7 + i * 5, 70 + i * 6]], 1.7);
    line([[peak[0] - 14, 54], [peak[0] - 22, 70]], 1.5);
  };
  const tree = (x, y, r, fill, shade) => {
    line([[x, y], [x, y - r * 0.9]], 4);
    g.beginPath();
    for (let i = 0; i <= 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const px = x + Math.cos(a) * r, py = y - r * 1.45 + Math.sin(a) * r * 0.92;
      if (!i) g.moveTo(px, py); else { const m = a - Math.PI / 7; g.quadraticCurveTo(x + Math.cos(m) * r * 1.3, y - r * 1.45 + Math.sin(m) * r * 1.2, px, py); }
    }
    g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    oval(x + r * 0.28, y - r * 1.2, r * 0.55, r * 0.5, shade, null);
  };
  const pine = (x, y, w, h, fill, shade, snow) => {
    line([[x, y], [x, y - h * 0.2]], 4);
    const pts = [[x, y - h], [x + w * 0.3, y - h * 0.68], [x + w * 0.18, y - h * 0.68], [x + w * 0.42, y - h * 0.42], [x + w * 0.28, y - h * 0.43], [x + w * 0.55, y - h * 0.14], [x - w * 0.55, y - h * 0.14], [x - w * 0.28, y - h * 0.43], [x - w * 0.42, y - h * 0.42], [x - w * 0.18, y - h * 0.68], [x - w * 0.3, y - h * 0.68]];
    poly(pts, fill, null);
    poly([[x, y - h], [x + w * 0.3, y - h * 0.68], [x + w * 0.42, y - h * 0.42], [x + w * 0.55, y - h * 0.14], [x, y - h * 0.14]], shade, null);
    if (snow) poly([[x, y - h], [x + w * 0.25, y - h * 0.72], [x, y - h * 0.62], [x - w * 0.25, y - h * 0.72]], '#f1f3f1', null);
    poly([...pts, pts[0]], null, INK, 2.8);
  };
  const crystal = (x, y, w, h, fill) => {
    poly([[x - w, y], [x - w, y - h * 0.7], [x, y - h], [x + w, y - h * 0.7], [x + w, y]], fill, INK, 2.6);
    line([[x, y - h], [x, y - 2]], 1.6);
  };
  const draw = [];
  draw[G.MTN] = () => mountain([[6, 90], [28, 56], [36, 62], [52, 16], [68, 46], [76, 42], [95, 90]], '#d8c9a4', '#9a8566', false);
  draw[G.MTN2] = () => mountain([[8, 90], [34, 30], [46, 48], [60, 28], [78, 62], [92, 90]], '#cdbb97', '#8f7a5f', false);
  draw[G.SNOWMTN] = () => mountain([[5, 90], [27, 54], [34, 60], [50, 8], [66, 44], [75, 38], [96, 90]], '#c3bbae', '#857a70', true);
  draw[G.HILL] = () => {
    shadow(40);
    g.beginPath(); g.moveTo(10, 90); g.bezierCurveTo(24, 48, 62, 40, 90, 90); g.fillStyle = '#c6b678'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke();
    line([[58, 62], [66, 74]], 2); line([[68, 68], [75, 80]], 2); line([[50, 60], [55, 70]], 1.6);
  };
  draw[G.OAK] = () => { shadow(28); tree(50, 90, 27, '#7f9a45', '#5d7a31'); };
  draw[G.PINE] = () => { shadow(24); pine(50, 90, 48, 76, '#5d7c4a', '#3f5c37'); };
  draw[G.PALM] = () => {
    shadow(24);
    g.beginPath(); g.moveTo(46, 90); g.quadraticCurveTo(58, 62, 52, 34); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    for (const [x, y, cx, cy] of [[18, 40, 28, 18], [84, 42, 76, 18], [30, 14, 40, 16], [76, 14, 62, 16], [26, 56, 22, 32]]) {
      g.beginPath(); g.moveTo(52, 34); g.quadraticCurveTo(cx, cy, x, y); g.quadraticCurveTo(cx + 6, cy + 16, 52, 36); g.fillStyle = '#6f9a3f'; g.fill(); g.lineWidth = 2.4; g.stroke();
    }
  };
  draw[G.JUNGLE] = () => { shadow(36); tree(34, 88, 19, '#55812f', '#3c611f'); tree(66, 84, 21, '#669138', '#456b24'); tree(49, 92, 22, '#4f7a2c', '#35581c'); };
  draw[G.DEAD] = () => { shadow(18); line([[50, 90], [49, 50], [52, 22]], 5); line([[49, 62], [30, 44], [26, 30]], 3.4); line([[50, 48], [68, 34], [72, 18]], 3.4); line([[30, 44], [18, 40]], 2.4); line([[66, 36], [82, 36]], 2.4); };
  draw[G.PETRIFIED] = () => { shadow(26); poly([[38, 90], [42, 40], [36, 22], [48, 34], [54, 16], [60, 38], [72, 28], [62, 52], [64, 90]], '#bdb8ac', INK, 3); line([[49, 80], [51, 48]], 2); line([[20, 90], [26, 66], [32, 90]], 2.6); };
  draw[G.ENCHANTED] = () => { shadow(28); tree(50, 90, 27, '#4fae94', '#31876f'); for (const [x, y] of [[36, 42], [60, 32], [66, 56], [44, 60]]) { oval(x, y, 3.4, 3.4, '#fff4b8', null); } };
  draw[G.ANCIENT] = () => { shadow(36); poly([[38, 90], [44, 66], [44, 50], [56, 50], [57, 66], [66, 90]], '#7a5c3a', INK, 3); tree(50, 66, 25, '#4f7436', '#335226'); tree(31, 74, 15, '#5c8340', '#3d5f2b'); tree(71, 72, 16, '#587e3c', '#3a5a29'); };
  draw[G.DUNE] = () => { g.beginPath(); g.moveTo(8, 84); g.quadraticCurveTo(40, 46, 62, 62); g.quadraticCurveTo(76, 72, 94, 84); g.fillStyle = 'rgba(226,196,130,0.85)'; g.fill(); g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; g.stroke(); line([[62, 62], [52, 70], [46, 84]], 2.4, '#8a6a3a'); };
  draw[G.REEDS] = () => { for (const [x, h] of [[28, 30], [40, 46], [52, 34], [64, 50], [74, 28]]) line([[x, 88], [x + (x - 50) * 0.18, 88 - h]], 3.2, '#3f5230'); oval(40, 40, 3.4, 8, '#6b4a2a', null); oval(67, 36, 3.4, 8, '#6b4a2a', null); line([[14, 90], [86, 90]], 3, '#3d6a6a'); };
  draw[G.GRASS] = () => { line([[34, 86], [30, 70]], 2.6, '#5d6630'); line([[42, 86], [42, 64]], 2.6, '#5d6630'); line([[50, 86], [55, 70]], 2.6, '#5d6630'); line([[64, 80], [62, 70]], 2.2, '#5d6630'); line([[70, 80], [74, 70]], 2.2, '#5d6630'); };
  draw[G.CRYSTAL] = () => { shadow(32); crystal(32, 90, 9, 40, '#b9c8f2'); crystal(52, 90, 12, 70, '#cdb4f5'); crystal(70, 90, 8, 34, '#a8e0ea'); };
  draw[G.VOLCANO] = () => {
    shadow(46);
    poly([[6, 90], [34, 34], [42, 40], [50, 34], [60, 40], [66, 33], [95, 90]], '#8a6f5c', null);
    poly([[60, 40], [66, 33], [95, 90], [54, 90], [64, 66]], '#5a463b', null);
    poly([[34, 34], [42, 40], [50, 34], [60, 40], [66, 33], [57, 44], [55, 62], [50, 46], [44, 56], [42, 44]], '#e8581c', null);
    line([[6, 90], [34, 34], [42, 40], [50, 34], [60, 40], [66, 33], [95, 90]], 3.6);
    for (const [x, y, r] of [[48, 22, 9], [60, 14, 10], [72, 8, 7]]) oval(x, y, r, r * 0.82, 'rgba(110,100,95,0.75)', INK, 2);
  };
  draw[G.ICE] = () => { shadow(32); poly([[18, 88], [36, 50], [44, 62], [56, 34], [68, 64], [82, 88]], '#e8f4f8', '#587a8c', 3); poly([[56, 34], [68, 64], [82, 88], [58, 88]], '#bcdbe6', null); };
  draw[G.CACTUS] = () => { shadow(16); line([[50, 88], [50, 32]], 12, INK); line([[50, 62], [34, 58], [34, 42]], 9, INK); line([[50, 56], [66, 50], [66, 34]], 9, INK); line([[50, 88], [50, 32]], 7, '#7d9a4a'); line([[50, 62], [34, 58], [34, 42]], 4.6, '#7d9a4a'); line([[50, 56], [66, 50], [66, 34]], 4.6, '#7d9a4a'); };
  draw[G.STUMP] = () => { shadow(34); for (const [x, y, h] of [[32, 88, 18], [58, 82, 30], [72, 90, 13]]) { poly([[x - 7, y], [x - 5, y - h], [x - 1, y - h + 6], [x + 2, y - h - 5], [x + 6, y - h + 2], [x + 8, y]], '#2c211b', '#14100c', 2); } line([[20, 90], [80, 92]], 2); };
  draw[G.CORAL] = () => { for (const [x, c] of [[34, '#e0786a'], [54, '#e9a35c'], [70, '#c97ab0']]) { line([[x, 86], [x, 62], [x - 8, 50]], 5, c); line([[x, 70], [x + 9, 56]], 5, c); } };
  draw[G.MANGROVE] = () => { for (const x of [-16, 0, 16]) line([[50, 66], [50 + x, 88]], 3); tree(50, 72, 22, '#587f43', '#3d5e2f'); line([[16, 91], [84, 91]], 2.6, '#3d6a6a'); };
  draw[G.MESA] = () => { shadow(40); poly([[10, 90], [24, 48], [58, 46], [66, 62], [80, 62], [92, 90]], '#c68a58', INK, 3.2); poly([[58, 46], [66, 62], [80, 62], [92, 90], [62, 90]], '#965f39', null); line([[22, 62], [58, 60]], 2); line([[18, 74], [64, 74]], 2); };
  draw[G.CRACK] = () => { line([[10, 70], [28, 62], [38, 72], [56, 52], [68, 60], [90, 44]], 6, '#4a2c1c'); line([[38, 72], [44, 86]], 3, '#4a2c1c'); line([[68, 60], [76, 74]], 3, '#4a2c1c'); };
  draw[G.BONES] = () => { line([[24, 82], [70, 72]], 5, '#5a5046'); line([[24, 82], [70, 72]], 2.6, '#e6dfcc'); for (let i = 0; i < 4; i++) line([[34 + i * 9, 80 - i * 2], [30 + i * 9, 60 - i * 2]], 2.4, '#4a4036'); oval(76, 70, 9, 8, '#e6dfcc', '#4a4036', 2.4); };
  draw[G.ISLE] = () => {
    oval(50, 92, 24, 5, 'rgba(30,25,40,0.28)', null);
    poly([[18, 38], [82, 36], [66, 54], [58, 74], [50, 62], [40, 70], [34, 52]], '#8a755c', INK, 3);
    g.beginPath(); g.ellipse(50, 37, 33, 10, 0, 0, 7); g.fillStyle = '#8fae5c'; g.fill(); g.strokeStyle = INK; g.stroke();
    tree(38, 36, 9, '#5d8a45', '#3f662f'); tree(62, 37, 11, '#5d8a45', '#3f662f');
    line([[66, 44], [68, 76]], 2.4, '#7fc4d8');
  };
  draw[G.FIELD] = () => { poly([[14, 74], [46, 62], [86, 72], [54, 88]], '#d9c36a', '#7a6430', 2.4); for (let i = 1; i < 5; i++) line([[14 + i * 8, 74 + i * 2.8], [46 + i * 8, 62 + i * 2.4]], 1.5, '#8a7038'); };
  draw[G.SNOWPINE] = () => { shadow(24); pine(50, 90, 46, 72, '#6d8a76', '#4d6a5c', true); };
  draw[G.SKULL] = () => { shadow(20); oval(50, 62, 18, 17, '#d9d2c4', INK, 3); poly([[40, 74], [42, 86], [58, 86], [60, 74]], '#d9d2c4', INK, 3); oval(43, 62, 5, 6, INK, null); oval(58, 62, 5, 6, INK, null); line([[46, 80], [46, 86]], 1.8); line([[54, 80], [54, 86]], 1.8); };
  draw[G.WAVE] = () => { g.beginPath(); g.moveTo(14, 66); g.quadraticCurveTo(30, 48, 46, 64); g.quadraticCurveTo(62, 80, 86, 60); g.strokeStyle = 'rgba(45,70,75,0.75)'; g.lineWidth = 3.4; g.stroke(); };
  draw[G.SWIRL] = () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i * 0.24, r = 3 + i * 0.52; const x = 50 + Math.cos(a) * r, y = 62 + Math.sin(a) * r * 0.62; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = '#7b3fa6'; g.lineWidth = 5; g.stroke(); };
  draw[G.EMBER] = () => { g.beginPath(); g.moveTo(50, 88); g.bezierCurveTo(24, 80, 34, 54, 46, 48); g.bezierCurveTo(42, 62, 54, 62, 52, 36); g.bezierCurveTo(72, 52, 76, 82, 50, 88); g.fillStyle = '#e8701c'; g.fill(); g.strokeStyle = '#7a2a0a'; g.lineWidth = 3; g.stroke(); oval(51, 76, 6, 9, '#ffd75a', null); };

  draw.forEach((fn, i) => {
    g.save();
    g.translate((i % COLS) * S + S * 0.06, Math.floor(i / COLS) * S + S * 0.06);
    g.scale(S * 0.0088, S * 0.0088);
    g.lineJoin = 'round'; g.lineCap = 'round';
    fn();
    g.restore();
  });
  return canvas;
}

// what grows where: [chance, relative size, glyph choices]
const COVER = {
  [B.MOUNTAIN]: [0.8, 1.75, [G.MTN, G.MTN2]], [B.PEAK]: [0.85, 2.1, [G.SNOWMTN]], [B.HILLS]: [0.52, 1.25, [G.HILL]],
  [B.HIGHLAND]: [0.45, 1.3, [G.HILL, G.HILL, G.MTN2]], [B.FOREST]: [0.88, 1.12, [G.OAK, G.OAK, G.OAK, G.PINE]], [B.TAIGA]: [0.82, 1.1, [G.PINE]],
  [B.JUNGLE]: [0.9, 1.2, [G.JUNGLE, G.JUNGLE, G.PALM]], [B.ENCHANTED]: [0.85, 1.15, [G.ENCHANTED, G.ENCHANTED, G.OAK]], [B.ANCIENT]: [0.82, 1.45, [G.ANCIENT]],
  [B.MANGROVE]: [0.7, 1.05, [G.MANGROVE]], [B.SWAMP]: [0.55, 1.0, [G.REEDS, G.REEDS, G.DEAD]], [B.DESERT]: [0.28, 1.25, [G.DUNE, G.DUNE, G.DUNE, G.CACTUS]],
  [B.BADLANDS]: [0.34, 1.2, [G.MESA, G.CRACK]], [B.CANYON]: [0.6, 1.3, [G.CRACK, G.MESA]], [B.GRASS]: [0.07, 0.8, [G.GRASS]], [B.BASIN]: [0.16, 0.9, [G.GRASS, G.FIELD]],
  [B.SAVANNA]: [0.13, 0.95, [G.GRASS, G.GRASS, G.OAK]], [B.STEPPE]: [0.11, 0.85, [G.GRASS]], [B.TUNDRA]: [0.07, 0.8, [G.GRASS, G.SNOWPINE, G.ICE]], [B.ICE]: [0.1, 1.2, [G.ICE]],
  [B.WASTE]: [0.2, 1.0, [G.BONES, G.DEAD, G.CRACK]], [B.PETRIFIED]: [0.72, 1.2, [G.PETRIFIED]], [B.CRYSTAL]: [0.62, 1.15, [G.CRYSTAL]],
  [B.VOLCANIC]: [0.25, 1.15, [G.CRACK, G.MESA, G.EMBER]], [B.CALDERA]: [0.35, 1.2, [G.EMBER]], [B.RIFT]: [0.38, 1.2, [G.SWIRL, G.CRYSTAL]],
  [B.REEF]: [0.22, 0.8, [G.CORAL]],
};
const SPACING = [48, 24, 12, 6, 3, 1.5, 0.75, 0.375, 0.1875, 0.09, 0.045, 0.0225];
const OPEN = new Set([B.GRASS, B.STEPPE, B.SAVANNA, B.BASIN, B.HILLS, B.TUNDRA]);

const vert = /* glsl */`
attribute vec4 aInst;   // x, y offset from the anchor (km), size (km), glyph
attribute float aAlpha;
uniform vec2 uShift, uRes;
uniform float uKpp;
varying vec2 vUv;
varying float vAlpha;
void main() {
  vec2 corner = position.xy;                       // x in -0.5..0.5, y in 0..1
  vec2 p = (aInst.xy + uShift) / uKpp + vec2(corner.x, 0.12 - corner.y) * aInst.z / uKpp;
  float idx = aInst.w;
  vec2 cell = vec2(mod(idx, ${COLS.toFixed(1)}), floor(idx / ${COLS.toFixed(1)}));
  vUv = (cell + vec2(corner.x + 0.5, 1.0 - corner.y)) / vec2(${COLS.toFixed(1)}, ${ROWS.toFixed(1)});
  vAlpha = aAlpha;
  gl_Position = vec4(p.x / uRes.x * 2.0, -p.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
const frag = /* glsl */`
precision highp float;
uniform sampler2D uMap;
uniform vec3 uTint;
uniform float uOpacity;
varying vec2 vUv;
varying float vAlpha;
void main() {
  vec4 t = texture2D(uMap, vUv);
  float a = t.a * uOpacity * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(t.rgb * uTint, a);
}
`;

export function createGlyphs() {
  const tex = new THREE.CanvasTexture(paintAtlas());
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  const uniforms = { uMap: { value: tex }, uShift: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) }, uKpp: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uOpacity: { value: 1 } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const MAX = 14000;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const inst = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  const alpha = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
  inst.setUsage(THREE.DynamicDrawUsage); alpha.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aInst', inst);
  geo.setAttribute('aAlpha', alpha);
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  let built = null;

  // ctx: { world, sim, clear: [{x, y, r}] places kept free for settlement art }
  function scatter(ctx, view, w, h) {
    const { world, sim } = ctx;
    const want = view.kpp * 19;
    let spacing = SPACING[0];
    for (const s of SPACING) if (s >= want) spacing = s;
    if (want > SPACING[0]) spacing = want;
    const halfW = (w * view.kpp) / 2, halfH = (h * view.kpp) / 2;
    const mx = halfW * 0.3 + spacing * 3, my = halfH * 0.3 + spacing * 3;
    const key = `${spacing}|${sim.version.terrain}|${sim.version.places}`;
    if (built && built.key === key && Math.abs(view.x - built.x) < built.mx * 0.8 && Math.abs(view.y - built.y) < built.my * 0.8 && halfW <= built.halfW * 1.08 && halfH <= built.halfH * 1.08) return;
    built = { key, x: view.x, y: view.y, mx, my, halfW, halfH };
    const x0 = Math.floor(Math.max(0, view.x - halfW - mx) / spacing), x1 = Math.ceil(Math.min(WORLD_W, view.x + halfW + mx) / spacing);
    const y0 = Math.floor(Math.max(0, view.y - halfH - my) / spacing), y1 = Math.ceil(Math.min(WORLD_H, view.y + halfH + my) / spacing);
    const seed = (spacing * 1000) | 0;
    // places that must stay readable
    const keep = [];
    const margin = spacing * 3;
    for (const c of ctx.clear) if (c.x > x0 * spacing - margin && c.x < x1 * spacing + margin && c.y > y0 * spacing - margin && c.y < y1 * spacing + margin) keep.push(c);
    const a = inst.array, al = alpha.array;
    let n = 0;
    for (let gy = y0; gy < y1 && n < MAX; gy++) {
      const stagger = (gy & 1) * 0.5;
      for (let gx = x0; gx < x1 && n < MAX; gx++) {
        const r1 = hash01(gx, gy, seed), r2 = hash01(gx, gy, seed + 1), r3 = hash01(gx, gy, seed + 2), r4 = hash01(gx, gy, seed + 3);
        const x = (gx + stagger + (r1 - 0.5) * 0.7) * spacing, y = (gy + (r2 - 0.5) * 0.65) * spacing;
        if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) continue;
        const cell = warpedCell(world, x, y);
        const biome = world.biome[cell];
        const sea = biome === B.REEF;
        const coast = coastValue(world, x, y);
        if (sea ? coast > -0.004 : coast < 0.0045) continue;
        let cover = COVER[biome];
        const scorch = sim.scorch[cell], blight = sim.blight[cell];
        if (scorch > 0.32 && !sea) cover = [scorch > 0.75 ? 0.8 : 0.55, 1.0, scorch > 0.82 ? [G.STUMP, G.STUMP, G.EMBER] : [G.STUMP]];
        else if (blight > 0.4 && !sea) cover = [0.35, 1.05, [G.DEAD, G.DEAD, G.SKULL, G.BONES]];
        else if (sim.cleared[cell] && !sea) cover = [0.45, 1.0, [G.FIELD, G.FIELD, G.GRASS]];
        // up close, open country breaks into copses, boulders and tufts
        let chance = cover ? cover[0] : 0;
        if (cover === COVER[biome] && spacing <= 1.5 && OPEN.has(biome)) {
          if (lattice(world.noiseLat, x / 0.9 + 61, y / 0.9 + 17) > 0.7) { cover = [0.7, 1.15, [G.OAK, G.OAK, G.PINE]]; chance = 0.7; if (world.temp[cell] > 0.75) cover[2] = [G.OAK, G.PALM]; }
          else chance = Math.min(0.3, chance * 2.6);
        }
        if (!cover || r3 > chance) continue;
        let glyph = cover[2][Math.floor(r4 * cover[2].length)];
        let size = spacing * cover[1] * (0.82 + r4 * 0.36);
        if ((biome === B.MOUNTAIN || biome === B.PEAK) && cover === COVER[biome]) {
          const hh = world.h[cell];
          size *= 0.72 + hh * 0.7;
          if (hh > 0.68 || world.temp[cell] < 0.24) glyph = G.SNOWMTN;
          // up close the great symbols give way to crags
          if (spacing < 1) { size *= 0.65; glyph = r4 < 0.5 ? G.MESA : G.MTN2; if (r3 > 0.3) continue; }
        }
        if (glyph === G.PINE && world.temp[cell] < 0.22) glyph = G.SNOWPINE;
        let blocked = false;
        for (const c of keep) { const dx = x - c.x, dy = y - c.y - size * 0.1; if (dx * dx + dy * dy < (c.r + size * 0.22) ** 2) { blocked = true; break; } }
        if (blocked) continue;
        a[n * 4] = x - view.x; a[n * 4 + 1] = y - view.y; a[n * 4 + 2] = size; a[n * 4 + 3] = glyph;
        al[n] = biome === B.GRASS || biome === B.STEPPE || biome === B.TUNDRA ? 0.75 : 1;
        n++;
      }
    }
    geo.instanceCount = n;
    inst.clearUpdateRanges(); alpha.clearUpdateRanges();
    inst.needsUpdate = true; alpha.needsUpdate = true;
  }

  function setView(view, width, height, dpr) {
    if (built) uniforms.uShift.value.set(built.x - view.x, built.y - view.y);
    uniforms.uRes.value.set(width, height);
    uniforms.uKpp.value = view.kpp / dpr;
  }

  function setStyle(tint, opacity) {
    const n = parseInt(tint.slice(1), 16);
    uniforms.uTint.value.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    uniforms.uOpacity.value = opacity;
  }

  return { mesh, scatter, setView, setStyle, invalidate() { built = null; }, atlas: tex.image, CELL };
}
