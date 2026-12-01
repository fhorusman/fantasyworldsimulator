// A single noise lattice shared by the GPU terrain shader and the CPU, so that
// coastlines computed in JavaScript match the coastlines drawn on screen.
import { hash01 } from '../core/rng.js';
import { CELL, GW, GH, COAST_GAP } from './constants.js';

export const NSIZE = 256;
// wavelength (km) and amplitude of each coastline octave; amplitudes sum < COAST_GAP
export const OCT_L = [38, 17, 7.7, 3.5, 1.55, 0.7, 0.31];
export const OCT_A = [0.017, 0.0102, 0.0058, 0.0031, 0.0017, 0.0009, 0.0005];
export const OCT_OFF = [[0, 0], [37, 91], [113, 17], [59, 151], [191, 73], [23, 211], [149, 129]];

export function makeNoiseLattice(seed) {
  const data = new Float32Array(NSIZE * NSIZE);
  for (let y = 0; y < NSIZE; y++) for (let x = 0; x < NSIZE; x++) data[y * NSIZE + x] = hash01(x, y, seed ^ 0x5eed);
  return data;
}

export function lattice(data, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = xi & 255, y0 = yi & 255, x1 = (xi + 1) & 255, y1 = (yi + 1) & 255;
  const a = data[y0 * 256 + x0], b = data[y0 * 256 + x1], c = data[y1 * 256 + x0], d = data[y1 * 256 + x1];
  const top = a + (b - a) * fx;
  return top + (c + (d - c) * fx - top) * fy;
}

export function coastDetail(data, xkm, ykm) {
  let s = 0;
  for (let k = 0; k < OCT_L.length; k++) {
    s += (lattice(data, xkm / OCT_L[k] + OCT_OFF[k][0], ykm / OCT_L[k] + OCT_OFF[k][1]) * 2 - 1) * OCT_A[k];
  }
  return s;
}

// coast field value at a point; > 0 means dry land
export function coastValue(world, xkm, ykm) {
  const gx = xkm / CELL - 0.5, gy = ykm / CELL - 0.5;
  const xi = Math.floor(gx), yi = Math.floor(gy);
  let fx = gx - xi, fy = gy - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const c = world.coast;
  const at = (x, y) => c[Math.max(0, Math.min(GH - 1, y)) * GW + Math.max(0, Math.min(GW - 1, x))];
  const a = at(xi, yi), b = at(xi + 1, yi), cc = at(xi, yi + 1), d = at(xi + 1, yi + 1);
  const top = a + (b - a) * fx;
  return top + (cc + (d - cc) * fx - top) * fy + coastDetail(world.noiseLat, xkm, ykm);
}

// warped cell lookup used for biome patches (mirrors the shader)
export function warpedCell(world, xkm, ykm) {
  const n = world.noiseLat;
  const wx = (lattice(n, xkm / 23 + 5, ykm / 23 + 9) - 0.5) * 0.9 + (lattice(n, xkm / 6.3 + 71, ykm / 6.3 + 3) - 0.5) * 0.35;
  const wy = (lattice(n, xkm / 23 + 131, ykm / 23 + 47) - 0.5) * 0.9 + (lattice(n, xkm / 6.3 + 17, ykm / 6.3 + 199) - 0.5) * 0.35;
  const gx = Math.max(0, Math.min(GW - 1, Math.round(xkm / CELL - 0.5 + wx)));
  const gy = Math.max(0, Math.min(GH - 1, Math.round(ykm / CELL - 0.5 + wy)));
  return gy * GW + gx;
}

export const COAST_CLAMP = [COAST_GAP, 0.072];
