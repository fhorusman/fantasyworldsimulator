// The painted ground: one full-screen shader that rebuilds the land from data
// textures at whatever scale is on screen, so it stays sharp at every zoom.
import { colour } from '../sim/culture.js';
import * as THREE from 'three';
import { GW, GH, N, CELL, B, BIOMES, WORLD_W, WORLD_H } from '../gen/constants.js';
import { OCT_L, OCT_A, OCT_OFF } from '../gen/noisetex.js';
import { RACES } from '../sim/defs.js';
import { CORNER_COLORS } from '../sim/crafts.js';

// one colour for each realm: the corners blended by focus, strong where mastery is high
const CRAFT_PALE = [0.78, 0.75, 0.66];
export function craftColor(realm) {
  if (!realm.focus || realm.race === 'undead') return [0.42, 0.4, 0.38];
  const weight = realm.focus.map((v) => v * v * v); // sharpened, so a lean reads at a glance
  const total = weight[0] + weight[1] + weight[2];
  const best = Math.max(...realm.mastery);
  const strength = Math.min(1, 0.3 + best / 80);
  const hues = CORNER_COLORS.map((c) => rgb(c));
  return [0, 1, 2].map((a) => {
    const v = hues.reduce((t, h, k) => t + h[a] * weight[k], 0) / total;
    return CRAFT_PALE[a] + (v - CRAFT_PALE[a]) * strength;
  });
}

export const MODES = ['atlas', 'biome', 'political', 'race', 'religion', 'elevation', 'temperature', 'moisture', 'danger', 'population', 'craft', 'culture'];
export const STYLES = {
  atlas: { label: 'Atlas', river: '#35687a', deep: '#4b7f8d', mid: '#659ca2', shallow: '#8fbfb4', glow: '#cbe3cd', ink: '#3b3327', paper: '#d9c9a0', land: '#e4d5a8', wash: 0.06, bg: '#2f5560', glyph: '#ffffff' },
  parchment: { label: 'Parchment', river: '#6d6248', deep: '#b3ad8d', mid: '#bfb898', shallow: '#cdc5a2', glow: '#e3d9b4', ink: '#4a3520', paper: '#e2cfa0', land: '#dcc58d', wash: 0.68, bg: '#a8966c', glyph: '#f3dfb4' },
  midnight: { label: 'Midnight', river: '#5da4bd', deep: '#0b1526', mid: '#12243c', shallow: '#1d3d5c', glow: '#3d7a90', ink: '#b8d8d6', paper: '#56626a', land: '#39464f', wash: 0.42, bg: '#060b14', glyph: '#a9bccb' },
};
// distinct flat colours for the biome view
export const BIOME_FLAT = ['#1f4e79', '#2b6a99', '#5ea8c8', '#6fd0c0', '#4f93d1', '#f4f8fb', '#cfe6f2', '#a9b39a', '#356b52', '#a6c94f', '#3f8f3a', '#126b2f', '#d8b93f', '#f1d88a', '#c2a866', '#c06f3a', '#516b45', '#2f8a6a', '#9c8a45', '#8d7a5b', '#6f6259', '#c9c2bd', '#a94b28', '#7d6b78', '#17b8a0', '#a8a29a', '#b79cf0', '#4a3b38', '#e0431f', '#d6e04a', '#0f4f2a', '#b04fd0'];

export const RHUMB = [[WORLD_W * 0.21, WORLD_H * 0.31], [WORLD_W * 0.76, WORLD_H * 0.66]];
const CHANNELS = [
  ...OCT_L.map((l, k) => [l, OCT_OFF[k][0], OCT_OFF[k][1]]),
  [23, 5, 9], [6.3, 71, 3], [23, 131, 47], [6.3, 17, 199],
  // detail octaves are turned against one another so the lattice never shows
  [2.1, 201, 33, 0.62], [0.55, 13, 157, 1.93], [0.15, 99, 211, 0.31], [0.041, 177, 77, 2.51], [0.0115, 55, 121, 1.17],
  [90, 41, 43, 0.8],
  [19, 7, 211, 0.47], [8.3, 131, 5, 2.04], [3.9, 61, 87, 1.36], [0.93, 19, 233, 2.83],
];

const vert = /* glsl */`
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const frag = /* glsl */`
precision highp float;
precision highp int;
uniform sampler2D uT0, uT1, uT2, uNoise, uPal;
uniform vec2 uRes;
uniform float uKpp, uDpr;
uniform ivec2 uCell;
uniform vec2 uFrac;
uniform vec2 uPhase;
uniform vec3 uCh[${CHANNELS.length}];
uniform vec2 uRot[${CHANNELS.length}];
uniform vec3 uBiome[32];
uniform vec3 uFlat[32];
uniform vec3 uDeep, uMid, uShallow, uGlow, uInk, uPaper, uLandTint, uBg;
uniform float uWash;
uniform int uMode, uStyle;
uniform float uBorders, uRhumbOn;
uniform vec2 uRhumb[2];
out vec4 outColor;

const int GW = ${GW};
const int GH = ${GH};
const float CELL = ${CELL.toFixed(1)};

float lat(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  ivec2 a = ivec2(i) & 255, b = (a + 1) & 255;
  float v00 = texelFetch(uNoise, a, 0).r, v10 = texelFetch(uNoise, ivec2(b.x, a.y), 0).r;
  float v01 = texelFetch(uNoise, ivec2(a.x, b.y), 0).r, v11 = texelFetch(uNoise, b, 0).r;
  return mix(mix(v00, v10, f.x), mix(v01, v11, f.x), f.y);
}
float nz(int k, vec2 rel) { vec2 q = uRot[k]; return lat(uCh[k].xy + vec2(rel.x * q.x - rel.y * q.y, rel.x * q.y + rel.y * q.x) * uCh[k].z); }
// how much of an octave of wavelength L can be seen at this scale
float vis(float L) { return clamp((L / uKpp - 1.5) / 3.0, 0.0, 1.0); }

ivec2 cl(ivec2 p) { return clamp(p, ivec2(0), ivec2(GW - 1, GH - 1)); }
vec4 t0(ivec2 p) { return texelFetch(uT0, cl(p), 0); }
vec4 t1(ivec2 p) { return texelFetch(uT1, cl(p), 0); }
vec4 t2(ivec2 p) { return texelFetch(uT2, cl(p), 0); }
int biomeAt(ivec2 p) { return int(t1(p).r * 255.0 + 0.5); }
bool wet(int b) { return b <= ${B.LAKE} || b == ${B.SEAICE}; }
bool isForest(int b) { return b == ${B.FOREST} || b == ${B.TAIGA} || b == ${B.JUNGLE} || b == ${B.ENCHANTED} || b == ${B.ANCIENT} || b == ${B.MANGROVE}; }
int ownerAt(ivec2 p) { vec4 v = t2(p); return int(v.r * 255.0 + 0.5) + int(v.g * 255.0 + 0.5) * 256; }

vec3 ramp3(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
  t = clamp(t, 0.0, 1.0) * 3.0;
  if (t < 1.0) return mix(a, b, t);
  if (t < 2.0) return mix(b, c, t - 1.0);
  return mix(c, d, t - 2.0);
}

void bsw(float t, out vec4 w, out vec4 d) {
  float t2_ = t * t, t3 = t2_ * t, m = 1.0 - t;
  w = vec4(m * m * m, 3.0 * t3 - 6.0 * t2_ + 4.0, -3.0 * t3 + 3.0 * t2_ + 3.0 * t + 1.0, t3) / 6.0;
  d = vec4(-m * m, 3.0 * t2_ - 4.0 * t, -3.0 * t2_ + 2.0 * t + 1.0, t2_) / 2.0;
}

// crests are sharp among mountains and rounded away to nothing on the plains
float ridge(float n, float soft) { float d = n * 2.0 - 1.0; float a = 1.0 + sqrt(soft) - sqrt(d * d + soft); return a * a; }
float detailHeight(vec2 rel, float rough) {
  float s = 0.0;
  float soft = mix(0.6, 0.002, clamp(rough - 0.1, 0.0, 1.0));
  s += ridge(nz(17, rel), soft) * 0.062 * vis(19.0);
  s += ridge(nz(18, rel), soft) * 0.03 * vis(8.3);
  s += ridge(nz(19, rel), soft) * 0.014 * vis(3.9);
  s += nz(11, rel) * 0.007 * vis(2.1);
  s += nz(20, rel) * 0.003 * vis(0.93);
  s += nz(13, rel) * 0.0008 * vis(0.15);
  s += nz(14, rel) * 0.0002 * vis(0.041);
  return s * rough;
}

void main() {
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 rel = (fc - uRes * 0.5) * uKpp;          // km from the view centre
  vec2 gf = uFrac + rel / CELL;                 // grid units from the centre cell
  ivec2 gi = uCell + ivec2(floor(gf));
  vec2 f = fract(gf);
  vec2 grid = vec2(uCell) + gf;

  // beyond the edge of the known world
  vec2 edge = max(-(grid + 0.5), grid + 0.5 - vec2(float(GW), float(GH)));
  float outside = max(edge.x, edge.y) * CELL / uKpp;
  if (outside > 0.0) {
    vec3 bg = uBg * (0.96 + 0.08 * nz(16, rel));
    float frame = 1.0 - smoothstep(1.0 * uDpr, 2.0 * uDpr, abs(outside - 5.0 * uDpr));
    outColor = vec4(mix(bg, uPaper, frame * 0.8), 1.0);
    return;
  }

  // ---- coastline -----------------------------------------------------------
  vec2 sf = f * f * (3.0 - 2.0 * f);
  vec4 a00 = t0(gi), a10 = t0(gi + ivec2(1, 0)), a01 = t0(gi + ivec2(0, 1)), a11 = t0(gi + ivec2(1, 1));
  vec4 fld = mix(mix(a00, a10, sf.x), mix(a01, a11, sf.x), sf.y);
  float c = fld.r;
  ${OCT_L.map((l, k) => `c += (nz(${k}, rel) * 2.0 - 1.0) * ${OCT_A[k].toFixed(5)} * vis(${l.toFixed(3)});`).join('\n  ')}
  float fw = max(fwidth(c), 1e-7);
  float land = smoothstep(-0.7, 0.7, c / fw);

  // ---- organic cell lookup ---------------------------------------------------
  vec2 warp = vec2((nz(7, rel) - 0.5) * 0.9 + (nz(8, rel) - 0.5) * 0.35, (nz(9, rel) - 0.5) * 0.9 + (nz(10, rel) - 0.5) * 0.35);
  vec2 fine = vec2(nz(11, rel) - 0.5, nz(11, rel + vec2(0.9, 1.3)) - 0.5) * 0.16 * vis(2.1)
            + vec2(nz(12, rel) - 0.5, nz(12, rel + vec2(0.21, 0.33)) - 0.5) * 0.045 * vis(0.55);
  vec2 wg = gf + warp + fine;
  ivec2 wi = uCell + ivec2(floor(wg));
  vec2 wf = fract(wg);
  vec2 ws = smoothstep(0.0, 1.0, wf);

  float n11 = nz(11, rel), n12 = nz(12, rel), n13 = nz(13, rel), n14 = nz(14, rel), n15 = nz(15, rel), nBig = nz(16, rel);

  vec3 landCol = vec3(0.0), flatCol = vec3(0.0);
  float lw = 0.0, forest = 0.0, desert = 0.0, rift = 0.0, volcanic = 0.0, crystal = 0.0, ice = 0.0, marsh = 0.0;
  vec3 state = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    float w = (o.x == 1 ? ws.x : 1.0 - ws.x) * (o.y == 1 ? ws.y : 1.0 - ws.y);
    vec4 v = t1(wi + o);
    state += w * v.gba;
    int b = int(v.r * 255.0 + 0.5);
    if (wet(b)) continue;
    landCol += w * uBiome[b];
    flatCol += w * uFlat[b];
    lw += w;
    if (isForest(b)) forest += w;
    if (b == ${B.DESERT}) desert += w;
    if (b == ${B.RIFT}) rift += w;
    if (b == ${B.VOLCANIC} || b == ${B.CALDERA}) volcanic += w;
    if (b == ${B.CRYSTAL}) crystal += w;
    if (b == ${B.ICE}) ice += w;
    if (b == ${B.SWAMP} || b == ${B.MANGROVE}) marsh += w;
  }
  if (lw < 0.001) {
    // coast detail can push land into a water cell: borrow a neighbour's cover
    for (int r = 1; r <= 2 && lw < 0.001; r++) for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
      int b = biomeAt(wi + ivec2(dx, dy) * r);
      if (!wet(b)) { landCol += uBiome[b]; flatCol += uFlat[b]; lw += 1.0; }
    }
    if (lw < 0.001) { landCol = uBiome[${B.GRASS}]; flatCol = uFlat[${B.GRASS}]; lw = 1.0; }
  }
  landCol /= lw; flatCol /= lw;
  forest /= max(lw, 0.001); desert /= max(lw, 0.001); marsh /= max(lw, 0.001);

  // ---- relief -----------------------------------------------------------------
  vec4 wx, dx_, wy, dy_;
  bsw(f.x, wx, dx_); bsw(f.y, wy, dy_);
  float h = 0.0; vec2 hg = vec2(0.0);
  for (int j = 0; j < 4; j++) {
    float rv = 0.0, rd = 0.0;
    for (int i = 0; i < 4; i++) {
      float v = max(t0(gi + ivec2(i - 1, j - 1)).g, 0.0);
      rv += v * wx[i]; rd += v * dx_[i];
    }
    h += rv * wy[j]; hg.x += rd * wy[j]; hg.y += rv * dy_[j];
  }
  float rough = 0.035 + smoothstep(0.13, 0.62, h) * 1.15;
  float eps = max(uKpp * 0.9, 0.003);
  float d0 = detailHeight(rel, rough);
  vec2 dg = vec2(detailHeight(rel + vec2(eps, 0.0), rough) - d0, detailHeight(rel + vec2(0.0, eps), rough) - d0) / eps * CELL;
  vec2 slope = hg * 9.0 + dg * 5.5;
  vec3 nrm = normalize(vec3(-slope, 1.0));
  vec3 sun = normalize(vec3(-0.62, -0.62, 0.55));
  float lit = (dot(nrm, sun) - sun.z) * smoothstep(0.004, 0.05, c);
  float hi = max(h + d0 - rough * 0.03, 0.0);

  // ---- land painting ------------------------------------------------------------
  vec3 col = landCol;
  float temp = fld.b, moist = fld.a;
  float grain = (nBig - 0.5) * 0.09 + (n11 - 0.5) * 0.075 * vis(2.1) + (n12 - 0.5) * 0.065 * vis(0.55) + (n13 - 0.5) * 0.055 * vis(0.15) + (n14 - 0.5) * 0.05 * vis(0.041) + (n15 - 0.5) * 0.04 * vis(0.0115);
  col *= 1.0 + grain;
  // canopy clumps, dune ripples and marsh pools appear as the viewer descends
  float canopy = smoothstep(0.44, 0.7, n12) * vis(0.55) * 0.55 + smoothstep(0.42, 0.72, n13) * vis(0.15) * 0.45;
  col = mix(col, col * vec3(0.72, 0.78, 0.66), forest * canopy);
  float ripple = sin(rel.x * 9.0 + uPhase.x + n11 * 22.0 + nz(2, rel) * 30.0);
  col *= 1.0 + desert * ripple * 0.035 * vis(0.7);
  col = mix(col, uShallow * 0.9, marsh * smoothstep(0.66, 0.74, n11) * vis(2.1) * 0.75);
  col = mix(col, vec3(0.92, 0.9, 0.86), smoothstep(0.45, 0.85, hi) * 0.38);
  float snow = max(smoothstep(0.62, 0.8, hi + (n11 - 0.5) * 0.12), smoothstep(0.26, 0.16, temp) * smoothstep(0.34, 0.55, hi));
  col = mix(col, vec3(0.95, 0.96, 0.96), snow * 0.85);
  col += volcanic * smoothstep(0.72, 0.84, 1.0 - abs(nz(3, rel) * 2.0 - 1.0)) * smoothstep(0.55, 0.7, n11) * vec3(0.55, 0.16, 0.02);
  col += crystal * smoothstep(0.74, 0.9, n12) * vec3(0.22, 0.2, 0.34);
  col += rift * smoothstep(0.86, 0.98, 1.0 - abs(nz(2, rel) * 2.0 - 1.0)) * vec3(0.42, 0.18, 0.58);

  vec3 shaded = col * (1.0 + lit * (lit > 0.0 ? 0.55 : 0.72));

  // ---- map modes ------------------------------------------------------------------
  float lum = dot(shaded, vec3(0.3, 0.55, 0.15));
  if (uMode == 1) shaded = flatCol * (1.0 + lit * 0.3 + grain * 0.4);
  else if (uMode == 5) shaded = ramp3(sqrt(max(h, 0.0)) * 1.08, vec3(0.30, 0.55, 0.30), vec3(0.86, 0.79, 0.45), vec3(0.64, 0.38, 0.23), vec3(0.97, 0.96, 0.95)) * (1.0 + lit * 0.45);
  else if (uMode == 6) shaded = ramp3(temp, vec3(0.27, 0.35, 0.72), vec3(0.55, 0.82, 0.85), vec3(0.97, 0.84, 0.42), vec3(0.75, 0.2, 0.12)) * (1.0 + lit * 0.2);
  else if (uMode == 7) shaded = ramp3(moist, vec3(0.78, 0.6, 0.36), vec3(0.92, 0.87, 0.6), vec3(0.45, 0.72, 0.5), vec3(0.12, 0.36, 0.62)) * (1.0 + lit * 0.2);
  else if (uMode >= 2) shaded = mix(vec3(lum), vec3(0.80, 0.76, 0.64), 0.62) * (1.0 + lit * 0.16);

  // smooth fields
  vec4 s00 = t2(wi), s10 = t2(wi + ivec2(1, 0)), s01 = t2(wi + ivec2(0, 1)), s11 = t2(wi + ivec2(1, 1));
  vec4 soft = mix(mix(s00, s10, wf.x), mix(s01, s11, wf.x), wf.y);
  if (uMode == 8) shaded = mix(shaded, ramp3(soft.a, vec3(0.50, 0.70, 0.42), vec3(0.95, 0.82, 0.34), vec3(0.85, 0.34, 0.16), vec3(0.34, 0.03, 0.12)), 0.8) * (1.0 + lit * 0.2);

  // ---- realm ownership -----------------------------------------------------------
  vec2 bg2 = gf + warp * 0.75 + fine;
  ivec2 bi = uCell + ivec2(floor(bg2));
  vec2 bf = fract(bg2);
  int ids[4]; float wts[4];
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    ids[k] = ownerAt(bi + o);
    wts[k] = (o.x == 1 ? bf.x : 1.0 - bf.x) * (o.y == 1 ? bf.y : 1.0 - bf.y);
  }
  int top = 0, second = -1; float w1 = -1.0, w2 = 0.0;
  for (int k = 0; k < 4; k++) {
    float s = 0.0;
    for (int m = 0; m < 4; m++) if (ids[m] == ids[k]) s += wts[m];
    if (s > w1) { w1 = s; top = ids[k]; }
  }
  for (int k = 0; k < 4; k++) {
    if (ids[k] == top) continue;
    float s = 0.0;
    for (int m = 0; m < 4; m++) if (ids[m] == ids[k]) s += wts[m];
    if (s > w2) { w2 = s; second = ids[k]; }
  }
  float borderPx = second < 0 ? 1e5 : (w1 - w2) * 0.5 * CELL / uKpp;
  int palRow = uMode == 3 ? 1 : uMode == 4 ? 2 : uMode == 10 ? 3 : 0;
  vec3 realm = texelFetch(uPal, ivec2(top & 1023, palRow), 0).rgb;
  bool political = (uMode >= 2 && uMode <= 4) || uMode == 10 || uMode == 11;
  float lineW = uDpr * clamp(1.7 - uKpp * 0.22, 0.7, 1.7);

  // ---- wounds on the land -----------------------------------------------------------
  float blight = state.x, scorch = state.y, flood = state.z;
  float bAmt = smoothstep(0.03, 0.65, blight + ((n11 - 0.5) * 0.18 + (nBig - 0.5) * 0.1) * smoothstep(0.0, 0.2, blight));
  vec3 blighted = mix(vec3(0.34, 0.27, 0.37), vec3(0.16, 0.11, 0.2), smoothstep(0.35, 0.75, nz(2, rel))) * (1.0 + lit * 0.4);
  blighted += smoothstep(0.9, 0.985, 1.0 - abs(nz(3, rel) * 2.0 - 1.0)) * vec3(0.12, 0.3, 0.1) * vis(1.0);
  float sAmt = smoothstep(0.05, 0.6, scorch + ((n11 - 0.5) * 0.35 + (n12 - 0.5) * 0.2) * smoothstep(0.0, 0.2, scorch));
  vec3 burnt = mix(vec3(0.27, 0.19, 0.15), vec3(0.13, 0.11, 0.1), n12) * (1.0 + lit * 0.4);
  burnt += step(0.8, scorch) * smoothstep(0.76, 0.9, n13 * 0.55 + n11 * 0.45) * vec3(0.75, 0.28, 0.03);

  float unlitMix = political ? 0.78 : 1.0;
  if (political && top > 0) shaded = mix(shaded, realm * (0.92 + 0.35 * lum) * (1.0 + lit * 0.2), 0.7);
  shaded = mix(shaded, burnt, sAmt * 0.9 * unlitMix);
  shaded = mix(shaded, blighted, bAmt * 0.88 * unlitMix);
  shaded = mix(shaded, uShallow, smoothstep(0.1, 0.9, flood + (n11 - 0.5) * 0.6 * smoothstep(0.0, 0.2, flood)) * 0.65);
  if (uMode == 9) shaded = mix(shaded, ramp3(soft.a, vec3(0.95, 0.9, 0.62), vec3(0.96, 0.63, 0.25), vec3(0.78, 0.2, 0.32), vec3(0.3, 0.05, 0.42)), smoothstep(0.02, 0.22, soft.a) * 0.9) * (1.0 + lit * 0.2);

  // style wash
  if (uMode <= 1) shaded = mix(shaded, uLandTint * (0.55 + dot(shaded, vec3(0.3, 0.55, 0.15)) * 0.72), uMode == 1 ? 0.0 : uWash);

  if (uBorders > 0.5 && top + max(second, 0) > 0) {
    if (!political && top > 0) {
      float band = 1.0 - smoothstep(0.0, 11.0 * uDpr, borderPx);
      shaded = mix(shaded, realm, (second >= 0 ? band * 0.42 : 0.0) + 0.07);
    }
    if (second >= 0) {
      vec3 other = texelFetch(uPal, ivec2(second & 1023, palRow), 0).rgb;
      bool frontier = top == 0 || second == 0;
      float line = 1.0 - smoothstep(lineW * 0.45, lineW * 0.45 + 1.1, borderPx);
      if (political && ((uMode > 2 && uMode < 10) || uMode == 11) && all(lessThan(abs(other - realm), vec3(0.004)))) line = 0.0;
      vec3 ink = frontier ? (top == 0 ? other : realm) * 0.5 : uInk * (uStyle == 2 ? 0.9 : 0.8);
      float dash = frontier ? 0.75 : 0.95;
      shaded = mix(shaded, ink, line * dash);
    }
  }

  // ---- water -----------------------------------------------------------------------
  float sd = mix(mix(t2(gi).b, t2(gi + ivec2(1, 0)).b, f.x), mix(t2(gi + ivec2(0, 1)).b, t2(gi + ivec2(1, 1)).b, f.x), f.y) * 127.5;
  float far = sd * CELL + (nBig - 0.5) * 38.0 + (nz(1, rel) - 0.5) * 9.0;
  vec3 water = mix(uShallow, uMid, smoothstep(6.0, 62.0, far));
  water = mix(water, uDeep, smoothstep(55.0, 330.0, far));
  float near = smoothstep(-0.047, 0.0, c);
  water = mix(water, uGlow, near * near * 0.8);
  // concentric shore ripples, the old cartographer's habit
  float rings = 0.0;
  for (int k = 1; k <= 3; k++) {
    float level = -0.0105 * float(k) - 0.0015 * float(k * k);
    float dpx = abs(c - level) / fw;
    float room = clamp((0.011 / fw - 3.0) / 5.0, 0.0, 1.0);
    rings += (1.0 - smoothstep(0.4 * uDpr, 0.4 * uDpr + 1.0, dpx)) * room * (0.4 - float(k) * 0.09);
  }
  water = mix(water, uInk, rings * 0.55);
  water *= 1.0 + (nz(11, rel) - 0.5) * 0.045 * vis(2.1) + (n12 - 0.5) * 0.04 * vis(0.55) + (nBig - 0.5) * 0.06;
  float wave = sin(rel.y * 26.0 + uPhase.y + n12 * 9.0 + n13 * 4.0);
  water += smoothstep(0.95, 1.0, wave) * vis(0.35) * 0.028 * smoothstep(0.55, 0.75, n11) * smoothstep(0.5, 0.7, n13);
  int wb = biomeAt(wi);
  if (wb == ${B.REEF}) water = mix(water, uStyle == 0 ? vec3(0.58, 0.82, 0.68) : uGlow, smoothstep(0.35, 0.8, n11) * 0.7);
  // drifting ice
  float iceW = 0.0;
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    if (biomeAt(wi + o) == ${B.SEAICE}) iceW += (o.x == 1 ? ws.x : 1.0 - ws.x) * (o.y == 1 ? ws.y : 1.0 - ws.y);
  }
  float floe = smoothstep(0.42, 0.56, iceW + (nz(2, rel) - 0.5) * 0.45 + (n11 - 0.5) * 0.2);
  water = mix(water, uStyle == 2 ? vec3(0.45, 0.56, 0.66) : vec3(0.88, 0.92, 0.92), floe);

  if (uRhumbOn > 0.0) {
    float rl = 0.0;
    for (int k = 0; k < 2; k++) {
      vec2 v = rel + uRhumb[k];
      float r = length(v), ang = atan(v.y, v.x);
      float seg = 0.39269908;
      float d = abs(mod(ang + seg * 0.5, seg) - seg * 0.5) * r / uKpp;
      rl = max(rl, (1.0 - smoothstep(0.35 * uDpr, 0.35 * uDpr + 0.9, d)) * (1.0 - smoothstep(900.0, 2300.0, r)));
    }
    water = mix(water, uInk, rl * 0.17 * uRhumbOn);
  }
  if (uMode >= 2) water = mix(water, vec3(dot(water, vec3(0.33))), 0.25);
  if (uMode == 5) water = mix(vec3(0.62, 0.82, 0.9), vec3(0.06, 0.16, 0.36), clamp(-fld.g * 1.15, 0.0, 1.0));
  if (uMode == 6) water = mix(water, ramp3(temp, vec3(0.27, 0.35, 0.72), vec3(0.55, 0.82, 0.85), vec3(0.97, 0.84, 0.42), vec3(0.75, 0.2, 0.12)), 0.5);
  // sea realms
  if (top > 0 && (political || uBorders > 0.5)) {
    water = mix(water, realm, political ? 0.34 : 0.1);
  }
  if (second >= 0 && uBorders > 0.5) {
    float line = 1.0 - smoothstep(lineW * 0.4, lineW * 0.4 + 1.0, borderPx);
    float dash = step(0.5, fract((gl_FragCoord.x - gl_FragCoord.y) / (9.0 * uDpr)));
    vec3 sc = texelFetch(uPal, ivec2(max(top, second) & 1023, 0), 0).rgb;
    water = mix(water, sc * 0.72, line * 0.55 * (uKpp < 0.4 ? 1.0 : dash));
  }

  vec3 final = mix(water, shaded, land);
  float coastW = uDpr * clamp(0.75 - uKpp * 0.1, 0.25, 0.75);
  float coastLine = 1.0 - smoothstep(coastW, coastW + 1.0, abs(c) / fw);
  final = mix(final, uInk, coastLine * (uStyle == 2 ? 0.55 : 0.78));

  // paper tooth
  vec2 pp = gl_FragCoord.xy / uDpr;
  float tooth = fract(sin(dot(floor(pp), vec2(12.9898, 78.233))) * 43758.5453);
  final *= 1.0 + (tooth - 0.5) * (uStyle == 1 ? 0.07 : 0.028);
  outColor = vec4(clamp(final, 0.0, 1.0), 1.0);
}
`;

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const vec3 = (hex) => new THREE.Vector3(...rgb(hex));

function dataTex(data, w, h, type) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export function createTerrain() {
  const t0 = dataTex(new Float32Array(N * 4), GW, GH, THREE.FloatType);
  const t1 = dataTex(new Uint8Array(N * 4), GW, GH, THREE.UnsignedByteType);
  const t2 = dataTex(new Uint8Array(N * 4), GW, GH, THREE.UnsignedByteType);
  const noise = new THREE.DataTexture(new Float32Array(256 * 256), 256, 256, THREE.RedFormat, THREE.FloatType);
  noise.minFilter = noise.magFilter = THREE.NearestFilter;
  const pal = dataTex(new Uint8Array(1024 * 4 * 4), 1024, 4, THREE.UnsignedByteType);
  const uniforms = {
    uT0: { value: t0 }, uT1: { value: t1 }, uT2: { value: t2 }, uNoise: { value: noise }, uPal: { value: pal },
    uRes: { value: new THREE.Vector2(1, 1) }, uKpp: { value: 1 }, uDpr: { value: 1 }, uCell: { value: new THREE.Vector2(0, 0) }, uFrac: { value: new THREE.Vector2() }, uPhase: { value: new THREE.Vector2() },
    uCh: { value: CHANNELS.map(() => new THREE.Vector3()) }, uRot: { value: CHANNELS.map(([, , , a = 0]) => new THREE.Vector2(Math.cos(a), Math.sin(a))) },
    uBiome: { value: BIOMES.map((b) => vec3(b.color)) }, uFlat: { value: BIOME_FLAT.map(vec3) },
    uDeep: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uShallow: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() }, uInk: { value: new THREE.Vector3() }, uPaper: { value: new THREE.Vector3() }, uLandTint: { value: new THREE.Vector3() }, uBg: { value: new THREE.Vector3() },
    uWash: { value: 0 }, uMode: { value: 0 }, uStyle: { value: 0 }, uBorders: { value: 1 }, uRhumbOn: { value: 1 }, uRhumb: { value: [new THREE.Vector2(), new THREE.Vector2()] },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0;
  // an integer-vector uniform for the centre cell
  uniforms.uCell.value = new Int32Array(2);

  let world = null;

  function setWorld(w) {
    world = w;
    const d = t0.image.data;
    for (let i = 0; i < N; i++) {
      let relief = w.h[i];
      // lakes borrow the height of their shores so no false cliffs are shaded around them
      if (w.lake[i]) {
        let sum = 0, n = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = (i % GW) + dx, y = ((i / GW) | 0) + dy, j = y * GW + x; if (x >= 0 && y >= 0 && x < GW && y < GH && !w.lake[j] && w.h[j] > 0) { sum += w.h[j]; n++; } }
        if (n) relief = sum / n;
      }
      d[i * 4] = w.coast[i]; d[i * 4 + 1] = relief; d[i * 4 + 2] = w.temp[i]; d[i * 4 + 3] = w.moist[i]; }
    t0.needsUpdate = true;
    noise.image.data.set(w.noiseLat);
    noise.needsUpdate = true;
  }

  // everything that changes as history is made
  function update(sim, mode) {
    const a = t1.image.data, b = t2.image.data;
    let popField = null;
    if (mode === 'population') {
      popField = new Float32Array(N);
      for (const s of sim.settlements) {
        if (s.state !== 'alive') continue;
        const cx = s.cell % GW, cy = (s.cell / GW) | 0, R = 7;
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
          const x = cx + dx, y = cy + dy, d2 = (dx * dx + dy * dy) / (R * R);
          if (x < 0 || y < 0 || x >= GW || y >= GH || d2 > 1) continue;
          popField[y * GW + x] += s.pop * (1 - d2) ** 2;
        }
      }
    }
    // places the sovereign's host has taken in a war still under way are painted in its colour
    const held = new Set();
    for (const W of sim.demon?.sovereign?.fronts || []) for (const id of W.held) {
      const s = sim.settlements[id]; if (!s) continue;
      const cx = s.cell % GW, cy = (s.cell / GW) | 0, R = 4;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= GW || y >= GH || dx * dx + dy * dy > R * R) continue;
        if (sim.owner[y * GW + x] === W.realm) held.add(y * GW + x);
      }
    }
    // a texture goes to the graphics card again only when one of its pixels changed
    let d1 = false, d2 = false;
    const biome = world.biome, blight = sim.blight, scorch = sim.scorch, flood = sim.flood, owner = sim.owner, shore = world.shoreDist, danger = sim.danger;
    const anyHeld = held.size > 0;
    // the culture view paints by the ways people keep, not by who rules them: the realm's, except around towns that keep others
    const ways = mode === 'culture' && sim.culture ? waysField(sim) : null;
    for (let i = 0, k = 0; i < N; i++, k += 4) {
      const v0 = biome[i], v1 = Math.min(255, blight[i] * 255) | 0, v2 = Math.min(255, scorch[i] * 255) | 0, v3 = Math.min(255, flood[i] * 255) | 0;
      if (a[k] !== v0 || a[k + 1] !== v1 || a[k + 2] !== v2 || a[k + 3] !== v3) { a[k] = v0; a[k + 1] = v1; a[k + 2] = v2; a[k + 3] = v3; d1 = true; }
      const o = anyHeld && held.has(i) ? 1023 : ways ? ways[i] : owner[i] + 1;
      // the last channel carries whichever scalar field is being mapped
      const w0 = o & 255, w1 = o >> 8, w2 = Math.min(255, shore[i] * 2) | 0;
      const w3 = (popField ? Math.min(255, Math.log2(1 + popField[i] / 60) * 30) : Math.min(255, danger[i] * 190)) | 0;
      if (b[k] !== w0 || b[k + 1] !== w1 || b[k + 2] !== w2 || b[k + 3] !== w3) { b[k] = w0; b[k + 1] = w1; b[k + 2] = w2; b[k + 3] = w3; d2 = true; }
    }
    if (d1) t1.needsUpdate = true;
    if (d2) t2.needsUpdate = true;
    const p = pal.image.data;
    p.fill(0);
    if (ways) for (const c of sim.culture.list) { const [cr, cg, cb] = rgb(colour(c)); p.set([cr * 255, cg * 255, cb * 255, 255], cultureSlot(c.id) * 4); }
    else for (const r of sim.realms) {
      const slot = (r.id + 1) & 1023;
      const colors = [r.dominion ? '#4a0d2a' : r.color, RACES[r.race].color, sim.religions[r.religion].color || '#888888'];
      colors.forEach((c, row) => { const [cr, cg, cb] = rgb(c); p.set([cr * 255, cg * 255, cb * 255, 255], (row * 1024 + slot) * 4); });
      p.set([...craftColor(r).map((v) => v * 255), 255], (3 * 1024 + slot) * 4);
    }
    for (let row = 0; row < 4; row++) p.set([74, 13, 42, 255], (row * 1024 + 1023) * 4);
    const neutral = [200, 190, 160, 255];
    for (let row = 0; row < 4; row++) p.set(neutral, row * 1024 * 4);
    pal.needsUpdate = true;
  }

  // slots 1 to 1022 of the palette; 0 is unclaimed and 1023 the sovereign's
  const cultureSlot = (id) => (id % 1022) + 1;
  function waysField(sim) {
    const K = sim.culture, owner = sim.owner, out = new Uint16Array(N);
    for (let i = 0; i < N; i++) { const o = owner[i], id = o >= 0 ? K.ofRealm[o] : null; if (id != null) out[i] = cultureSlot(id); }
    for (const s of sim.settlements) {
      const id = s.state === 'alive' ? K.ofTown[s.id] : null;
      if (id == null || id === K.ofRealm[s.realm]) continue;
      const cx = s.cell % GW, cy = (s.cell / GW) | 0, R = 5;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= GW || y >= GH || dx * dx + dy * dy > R * R) continue;
        if (owner[y * GW + x] === s.realm) out[y * GW + x] = cultureSlot(id);
      }
    }
    return out;
  }

  function setStyle(name) {
    const s = STYLES[name] || STYLES.atlas;
    uniforms.uDeep.value.copy(vec3(s.deep)); uniforms.uMid.value.copy(vec3(s.mid)); uniforms.uShallow.value.copy(vec3(s.shallow));
    uniforms.uGlow.value.copy(vec3(s.glow)); uniforms.uInk.value.copy(vec3(s.ink)); uniforms.uPaper.value.copy(vec3(s.paper));
    uniforms.uLandTint.value.copy(vec3(s.land)); uniforms.uBg.value.copy(vec3(s.bg)); uniforms.uWash.value = s.wash;
    uniforms.uStyle.value = Object.keys(STYLES).indexOf(name);
  }

  function setView(view, width, height, dpr) {
    const kpp = view.kpp / dpr;
    uniforms.uRes.value.set(width, height);
    uniforms.uKpp.value = kpp;
    uniforms.uDpr.value = dpr;
    // grid coordinate of the view centre, split to keep precision at deep zoom
    const gx = view.x / CELL - 0.5, gy = view.y / CELL - 0.5;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    uniforms.uCell.value[0] = ix; uniforms.uCell.value[1] = iy;
    uniforms.uFrac.value.set(gx - ix, gy - iy);
    uniforms.uPhase.value.set((view.x * 9) % (Math.PI * 2), (view.y * 26) % (Math.PI * 2));
    CHANNELS.forEach(([L, ox, oy, a = 0], k) => {
      const wrap = (v) => ((v % 256) + 256) % 256;
      const rx = view.x * Math.cos(a) - view.y * Math.sin(a), ry = view.x * Math.sin(a) + view.y * Math.cos(a);
      uniforms.uCh.value[k].set(wrap(rx / L + ox), wrap(ry / L + oy), 1 / L);
    });
    RHUMB.forEach(([x, y], k) => uniforms.uRhumb.value[k].set(view.x - x, view.y - y));
  }

  return { mesh, uniforms, setWorld, update, setStyle, setView };
}

