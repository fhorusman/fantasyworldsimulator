// Rivers as ribbons that keep a readable width from the world view down to the bank.
import * as THREE from 'three';
import { CELL, GW } from '../gen/constants.js';
import { coastValue, lattice } from '../gen/noisetex.js';

const vert = /* glsl */`
attribute vec2 aNormal;
attribute vec3 aData;   // half width in km, side (-1..1), size class 0..1
uniform vec2 uCenter, uRes;
uniform float uKpp, uDpr;
varying float vSide, vPx, vSize;
void main() {
  float minPx = (0.35 + aData.z * 1.5) * uDpr;
  float px = max(aData.x / uKpp, minPx);
  vec2 p = (position.xy - uCenter) / uKpp + aNormal * aData.y * (px + 1.0);
  vSide = aData.y * (px + 1.0);
  vPx = px; vSize = aData.z;
  gl_Position = vec4(p.x / uRes.x * 2.0, -p.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
const frag = /* glsl */`
precision highp float;
uniform vec3 uWater, uBank;
uniform float uOpacity, uKpp, uDpr;
varying float vSide, vPx, vSize;
void main() {
  float d = abs(vSide);
  float a = 1.0 - smoothstep(vPx - 0.7, vPx + 0.7, d);
  if (a <= 0.0) discard;
  float bank = smoothstep(vPx - 2.0 * uDpr, vPx - 0.4, d) * smoothstep(1.2, 3.5, vPx);
  vec3 col = mix(uWater, uBank, bank);
  // thin headwaters read as ink lines
  col = mix(col, uBank, 1.0 - smoothstep(0.7, 2.2, vPx / uDpr));
  // small streams stay quiet in the world view
  float fade = mix(smoothstep(6.0, 1.8, uKpp), 1.0, smoothstep(0.18, 0.55, vSize));
  gl_FragColor = vec4(col, a * uOpacity * fade);
}
`;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

// meander depends only on position, so tributaries still meet their trunk
function meander(n, x, y) {
  const dx = (lattice(n, x / 11 + 3, y / 11 + 77) - 0.5) * 5.2 + (lattice(n, x / 3.1 + 91, y / 3.1 + 13) - 0.5) * 1.5 + (lattice(n, x / 0.8 + 7, y / 0.8 + 201) - 0.5) * 0.34;
  const dy = (lattice(n, x / 11 + 151, y / 11 + 29) - 0.5) * 5.2 + (lattice(n, x / 3.1 + 33, y / 3.1 + 171) - 0.5) * 1.5 + (lattice(n, x / 0.8 + 119, y / 0.8 + 63) - 0.5) * 0.34;
  return [x + dx, y + dy];
}

export function riverPaths(world) {
  const paths = [];
  for (const r of world.rivers) {
    const pts = r.cells.map((c) => [(c % GW + 0.5) * CELL, (((c / GW) | 0) + 0.5) * CELL]);
    const flows = r.flow.slice();
    for (let k = flows.length - 1; k >= 0; k--) if (!flows[k]) flows[k] = flows[k - 1] || 60;
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const steps = 22;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const [x, y] = meander(world.noiseLat, catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t));
        out.push([x, y, flows[i] + (flows[i + 1] - flows[i]) * t]);
      }
    }
    const last = pts[pts.length - 1];
    out.push([...meander(world.noiseLat, last[0], last[1]), flows[flows.length - 1]]);
    // stop at the first point that is out in open water
    let end = out.length;
    for (let i = 6; i < out.length; i++) if (coastValue(world, out[i][0], out[i][1]) < -0.012) { end = i + 1; break; }
    let start = 0;
    while (start < end - 2 && coastValue(world, out[start][0], out[start][1]) < -0.008) start++;
    if (end - start > 3) paths.push(out.slice(start, end));
  }
  return paths;
}

export function createRivers() {
  const uniforms = { uCenter: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) }, uKpp: { value: 1 }, uDpr: { value: 1 }, uWater: { value: new THREE.Color() }, uBank: { value: new THREE.Color() }, uOpacity: { value: 1 } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  let paths = [];

  function setWorld(world) {
    paths = riverPaths(world);
    const pos = [], nor = [], dat = [], idx = [];
    let base = 0;
    for (const p of paths) {
      for (let i = 0; i < p.length; i++) {
        const a = p[Math.max(0, i - 2)], b = p[Math.min(p.length - 1, i + 2)];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const size = Math.max(0, Math.min(1, Math.log2(Math.max(1, p[i][2] / 55)) / 5));
        const half = 0.03 + Math.sqrt(p[i][2]) * 0.014;
        const taper = Math.min(1, 0.25 + i / 30);
        for (const side of [-1, 1]) {
          pos.push(p[i][0], p[i][1], 0);
          nor.push(-dy / l, dx / l);
          dat.push(half * taper, side, size * taper);
        }
        if (i) idx.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2 - 1, base + i * 2 + 1, base + i * 2);
      }
      base += p.length * 2;
    }
    mesh.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aNormal', new THREE.Float32BufferAttribute(nor, 2));
    g.setAttribute('aData', new THREE.Float32BufferAttribute(dat, 3));
    g.setIndex(idx);
    mesh.geometry = g;
  }

  function setStyle(style, mode) {
    // colours are written straight to the screen, so keep them unconverted
    uniforms.uWater.value.setStyle(style.shallow, THREE.LinearSRGBColorSpace).lerp(new THREE.Color().setStyle(style.mid, THREE.LinearSRGBColorSpace), 0.5);
    uniforms.uBank.value.setStyle(style.river, THREE.LinearSRGBColorSpace);
    uniforms.uOpacity.value = mode >= 5 && mode <= 7 ? 0.5 : 1;
  }

  function setView(view, width, height, dpr) {
    uniforms.uCenter.value.set(view.x, view.y);
    uniforms.uRes.value.set(width, height);
    uniforms.uKpp.value = view.kpp / dpr;
    uniforms.uDpr.value = dpr;
  }

  // is a drawn river within `reach` kilometres of this spot?
  const near = (x, y, reach) => paths.some((p) => p.some(([px, py]) => Math.abs(px - x) < reach && Math.abs(py - y) < reach));

  return { near, mesh, setWorld, setStyle, setView, get paths() { return paths; } };
}
