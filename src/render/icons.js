// Every map symbol is drawn with vector paths and cached at the exact pixel size
// it is shown, so nothing is ever scaled up from a bitmap.
import { CATS } from '../sim/defs.js';
import { RESOURCES } from '../gen/features.js';

const INK = '#2b2218';
const PARCH = '#f3e7c6';

function pen(g) {
  const o = {
    poly(pts, fill, stroke = INK, w = 3.2) {
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
    },
    line(pts, w = 4, c = INK) { o.poly(pts, null, c, w); },
    rect(x, y, w, h, fill, stroke = INK, lw = 3) { o.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], fill, stroke, lw); },
    oval(x, y, rx, ry, fill, stroke = INK, w = 3) {
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
    },
    arc(x, y, r, a0, a1, fill, stroke = INK, w = 3) {
      g.beginPath(); g.arc(x, y, r, a0, a1);
      if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
    },
    star(x, y, r, fill, n = 5, inner = 0.45) {
      const pts = [];
      for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n; const q = i % 2 ? r * inner : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
      o.poly([...pts, pts[0]], fill, INK, 2.6);
    },
    spiral(x, y, r, c, w = 5) { g.beginPath(); for (let i = 0; i <= 50; i++) { const a = i * 0.27, q = (r * i) / 50; const px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); },
    g,
  };
  return o;
}

// ---- settlements (box -50..50, ground near y = 34) ---------------------------
const house = (p, x, y, w, h, roof, wall = PARCH) => {
  p.rect(x - w / 2, y - h * 0.55, w, h * 0.55, wall);
  p.poly([[x - w * 0.62, y - h * 0.55], [x, y - h], [x + w * 0.62, y - h * 0.55], [x - w * 0.62, y - h * 0.55]], roof);
  p.rect(x - w * 0.11, y - h * 0.28, w * 0.22, h * 0.28, INK, null);
};
const tower = (p, x, y, w, h, roof, wall = PARCH, flat = false) => {
  p.rect(x - w / 2, y - h, w, h, wall);
  if (flat) for (let i = 0; i < 3; i++) p.rect(x - w / 2 - 1 + i * (w * 0.4), y - h - 7, w * 0.24, 7, wall);
  else p.poly([[x - w * 0.7, y - h], [x, y - h - w * 1.15], [x + w * 0.7, y - h], [x - w * 0.7, y - h]], roof);
  p.rect(x - 2, y - h * 0.7, 4, 8, INK, null);
};
const wall = (p, y, w, color = '#e4d6b0') => {
  p.rect(-w / 2, y - 13, w, 13, color);
  for (let x = -w / 2; x < w / 2 - 4; x += 11) p.rect(x, y - 19, 6, 6, color, INK, 2.4);
  p.arc(0, y, 7, Math.PI, 0, INK, INK, 2);
};
const flag = (p, x, y, color) => { p.line([[x, y], [x, y - 24]], 3); p.poly([[x, y - 24], [x + 20, y - 19], [x, y - 12], [x, y - 24]], color, INK, 2.2); };

const SETTLE = {
  human(p, t, c) {
    if (t === 0) house(p, 0, 30, 30, 34, c);
    else if (t === 1) { house(p, -19, 28, 26, 30, c); house(p, 20, 30, 24, 28, c); house(p, 2, 36, 22, 26, c); }
    else if (t === 2) { tower(p, 8, 28, 17, 40, c); house(p, -22, 32, 26, 30, c); house(p, 28, 34, 22, 24, c); house(p, -1, 38, 24, 22, c); }
    else { tower(p, -26, 22, 16, 34, c); tower(p, 26, 22, 16, 34, c); tower(p, 0, 18, 22, 44, c); house(p, -13, 26, 20, 22, c); house(p, 14, 26, 20, 22, c); wall(p, 38, 76); }
  },
  elf(p, t, c) {
    const tree = (x, y, r) => { p.rect(x - r * 0.18, y - r, r * 0.36, r, '#8a6a45'); p.oval(x, y - r * 1.45, r, r * 0.8, '#5f9a62'); p.poly([[x - r * 0.4, y - r * 1.35], [x, y - r * 2.1], [x + r * 0.4, y - r * 1.35], [x - r * 0.4, y - r * 1.35]], c, INK, 2.4); p.oval(x, y - r * 1.1, 3, 3, '#fff3b0', null); };
    if (t === 0) tree(0, 32, 20); else if (t === 1) { tree(-18, 30, 18); tree(18, 34, 17); } else { tree(-24, 30, 17); tree(24, 30, 17); tree(0, 34, t === 3 ? 27 : 22); }
    if (t === 3) { p.line([[-30, 36], [0, 28], [30, 36]], 4); }
  },
  dwarf(p, t, c) {
    p.poly([[-42, 36], [-20, -4], [-8, 6], [4, -22], [24, 2], [42, 36], [-42, 36]], '#a79c8b');
    p.rect(-13, 14, 26, 22, '#d8c8a4'); p.arc(0, 24, 8, Math.PI, 0, INK, INK, 2); p.rect(-8, 24, 16, 12, INK, null);
    p.poly([[-17, 14], [0, 3], [17, 14], [-17, 14]], c);
    if (t >= 1) tower(p, -27, 36, 13, 24, c, '#d8c8a4', true);
    if (t >= 2) tower(p, 27, 36, 13, 24, c, '#d8c8a4', true);
    if (t >= 3) flag(p, 4, -22, c);
  },
  orc(p, t, c) {
    const tent = (x, y, w, h) => { p.poly([[x - w / 2, y], [x, y - h], [x + w / 2, y], [x - w / 2, y]], '#b98e62'); p.poly([[x - w * 0.12, y], [x, y - h * 0.45], [x + w * 0.12, y]], INK, INK, 1.5); p.line([[x, y - h], [x - 6, y - h - 10]], 3); p.line([[x, y - h], [x + 6, y - h - 10]], 3); p.line([[x - w * 0.28, y - h * 0.45], [x + w * 0.28, y - h * 0.45]], 4, c); };
    if (t === 0) tent(0, 32, 38, 36); else if (t === 1) { tent(-18, 30, 32, 30); tent(17, 34, 32, 30); } else { tent(-24, 28, 28, 28); tent(24, 28, 28, 28); tent(0, 28, 38, 42); for (let x = -38; x <= 34; x += 9) p.poly([[x, 40], [x + 3.5, 24], [x + 7, 40], [x, 40]], '#8a6440', INK, 2); }
    if (t === 3) flag(p, 30, 8, c);
  },
  fae(p, t, c) {
    const shroom = (x, y, s) => { p.rect(x - s * 0.22, y - s * 0.7, s * 0.44, s * 0.7, PARCH); p.arc(x, y - s * 0.65, s * 0.62, Math.PI, 0, c); p.oval(x - s * 0.22, y - s * 0.95, s * 0.09, s * 0.09, '#fff', null); p.oval(x + s * 0.2, y - s * 0.85, s * 0.07, s * 0.07, '#fff', null); };
    if (t === 0) shroom(0, 32, 32); else if (t === 1) { shroom(-18, 30, 28); shroom(17, 34, 24); } else { shroom(-24, 30, 24); shroom(24, 30, 24); shroom(0, 34, t === 3 ? 44 : 36); }
    for (const [x, y] of [[-34, -6], [32, -12], [4, -28]]) p.star(x, y, 5, '#fff2a6', 4, 0.35);
  },
  birdman(p, t, c) {
    const spire = (x, y, h) => { p.poly([[x - 9, y], [x - 3, y - h], [x + 3, y - h], [x + 9, y], [x - 9, y]], '#c9b99c'); p.arc(x, y - h, 12, 0, Math.PI, '#9b7648'); p.poly([[x - 7, y - h], [x, y - h - 14], [x + 7, y - h], [x - 7, y - h]], c); };
    if (t === 0) spire(0, 34, 34); else if (t === 1) { spire(-17, 34, 30); spire(17, 36, 40); } else { spire(-25, 36, 30); spire(25, 36, 36); spire(0, 36, t === 3 ? 58 : 48); p.line([[-25, 6], [0, -8], [25, 0]], 2.4); }
  },
  lizardfolk(p, t, c) {
    const hut = (x, y, w) => { p.line([[x - w * 0.35, y], [x - w * 0.35, y - 14]], 3.4); p.line([[x + w * 0.35, y], [x + w * 0.35, y - 14]], 3.4); p.rect(x - w / 2, y - 20, w, 7, '#9b7648'); p.arc(x, y - 20, w * 0.45, Math.PI, 0, c); p.rect(x - 3, y - 26, 6, 6, INK, null); };
    if (t === 0) hut(0, 32, 32); else if (t === 1) { hut(-18, 30, 28); hut(18, 34, 28); } else { hut(-25, 32, 24); hut(25, 32, 24); if (t === 3) { for (let i = 0; i < 4; i++) p.rect(-22 + i * 6, 22 - i * 12, 44 - i * 12, 12, '#b9b186'); p.rect(-4, -26, 8, 10, c); } else hut(0, 36, 34); }
    p.line([[-40, 38], [-20, 35], [0, 39], [22, 35], [40, 38]], 3, '#2f6a70');
  },
  gnome(p, t, c) {
    const mound = (x, y, r) => { p.arc(x, y, r, Math.PI, 0, '#8fae5c'); p.oval(x, y - r * 0.34, r * 0.32, r * 0.32, c); p.oval(x + 3, y - r * 0.34, 1.8, 1.8, INK, null); p.rect(x + r * 0.42, y - r * 1.1, 7, r * 0.5, '#a8663f'); };
    if (t === 0) mound(0, 32, 24); else if (t === 1) { mound(-18, 30, 20); mound(18, 36, 18); } else { mound(-24, 28, 18); mound(24, 30, 17); mound(0, 38, 24); }
    if (t >= 2) { const x = 0, y = -8; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; p.line([[x, y], [x + Math.cos(a) * 16, y + Math.sin(a) * 16]], 6); } p.oval(x, y, 11, 11, '#d9a83c'); p.oval(x, y, 4, 4, INK, null); }
    if (t === 3) tower(p, 31, 8, 11, 24, c);
  },
  beastman(p, t, c) {
    const lodge = (x, y, w) => { p.poly([[x - w / 2, y], [x - w * 0.36, y - w * 0.4], [x, y - w * 0.68], [x + w * 0.36, y - w * 0.4], [x + w / 2, y], [x - w / 2, y]], '#a98256'); p.arc(x, y, w * 0.14, Math.PI, 0, INK, INK, 1.5); };
    if (t === 0) lodge(4, 32, 38); else if (t === 1) { lodge(-17, 30, 30); lodge(18, 35, 32); } else { lodge(-25, 28, 28); lodge(24, 30, 28); lodge(0, 38, t === 3 ? 48 : 38); }
    if (t >= 1) { p.rect(-4, -30, 8, 34, '#8a5a34'); for (let i = 0; i < 3; i++) p.poly([[-12, -26 + i * 11], [0, -21 + i * 11], [12, -26 + i * 11], [0, -30 + i * 11], [-12, -26 + i * 11]], i % 2 ? PARCH : c, INK, 2); }
  },
  merfolk(p, t, c) {
    const dome = (x, y, r) => { p.arc(x, y, r, Math.PI, 0, '#bfe6e0'); p.line([[x, y - r], [x, y - r - 9]], 3); p.oval(x, y - r - 11, 3.5, 3.5, c); for (let i = -1; i <= 1; i++) p.line([[x, y - r], [x + i * r * 0.6, y]], 2, '#4f8f8c'); };
    if (t === 0) dome(0, 30, 20); else if (t === 1) { dome(-18, 28, 17); dome(18, 34, 18); } else { dome(-25, 30, 17); dome(25, 30, 17); dome(0, 34, 24); }
    if (t >= 2) { tower(p, -9, 8, 8, 20, c, '#e8c6c0'); if (t === 3) tower(p, 12, 12, 9, 34, c, '#e8c6c0'); }
    p.line([[-40, 40], [-26, 35], [-13, 40], [0, 35], [13, 40], [26, 35], [40, 40]], 3.4, '#1f5f74');
  },
  undead(p, t) {
    const spike = (x, y, w, h) => { p.poly([[x - w / 2, y], [x - w * 0.3, y - h * 0.55], [x - w * 0.5, y - h * 0.72], [x, y - h], [x + w * 0.2, y - h * 0.66], [x + w * 0.5, y - h * 0.78], [x + w * 0.35, y - h * 0.4], [x + w / 2, y], [x - w / 2, y]], '#4a3a58'); p.oval(x, y - h * 0.38, 3.5, 5, '#8dff9a', null); };
    if (t === 0) spike(0, 34, 24, 44); else if (t === 1) { spike(-17, 32, 20, 36); spike(16, 36, 24, 48); } else { spike(-26, 34, 19, 36); spike(26, 34, 19, 40); spike(0, 36, 30, t === 3 ? 68 : 54); }
    if (t >= 2) { p.oval(0, 32, 10, 9, '#ddd6c6'); p.oval(-4, 31, 2.6, 3, INK, null); p.oval(4, 31, 2.6, 3, INK, null); }
  },
};

function drawSettlement(p, { race, tier, kind, color }) {
  p.oval(0, 36, 40, 7, 'rgba(30,20,8,0.28)', null);
  if (kind === 'ruin') {
    const stone = '#b7ab94';
    p.poly([[-34, 36], [-34, 6], [-27, 11], [-22, -2], [-18, 36]], stone);
    p.poly([[-8, 36], [-8, 14], [-2, 20], [4, 8], [10, 24], [10, 36]], stone);
    p.poly([[18, 36], [18, -8], [24, 0], [30, -4], [30, 36]], stone);
    for (const [x, y] of [[-40, 38], [-13, 40], [14, 39], [38, 36]]) p.oval(x, y, 5, 3.4, stone, INK, 2);
    return;
  }
  if (kind === 'post') {
    // a ring of sharpened stakes round a watch tower and a pioneer's tent
    const wood = race === 'undead' ? '#6a5a78' : race === 'dwarf' || race === 'gnome' ? '#b0987a' : race === 'merfolk' ? '#8fc4b4' : '#b8874f';
    p.rect(9, -16, 8, 40, wood); p.rect(3, -28, 20, 13, wood); p.poly([[0, -28], [13, -42], [26, -28], [0, -28]], color);
    p.poly([[-34, 30], [-18, -2], [-2, 30], [-34, 30]], '#efe4c4'); p.poly([[-23, 30], [-18, 12], [-13, 30]], INK, INK, 1.5);
    for (let x = -36; x <= 28; x += 11) p.poly([[x, 38], [x, 22], [x + 4.5, 15], [x + 9, 22], [x + 9, 38], [x, 38]], wood, INK, 2);
    flag(p, -31, 2, color);
    return;
  }
  if (kind === 'fort') {
    const stone = race === 'undead' ? '#5a4a66' : race === 'orc' || race === 'beastman' ? '#a98256' : '#d6c9a8';
    tower(p, -23, 36, 17, 34, color, stone, true); tower(p, 23, 36, 17, 34, color, stone, true);
    p.rect(-17, 12, 34, 24, stone); p.arc(0, 28, 8, Math.PI, 0, INK, INK, 2); p.rect(-8, 28, 16, 8, INK, null);
    flag(p, 0, 12, color);
    return;
  }
  (SETTLE[race] || SETTLE.human)(p, tier, color);
  if (kind === 'capital') {
    flag(p, -31, -12, color);
    p.poly([[-14, -32], [-16, -48], [-6, -40], [0, -50], [6, -40], [16, -48], [14, -32], [-14, -32]], '#f2c14e', INK, 2.8);
  }
}

// ---- symbols shown inside round badges (box -30..30) --------------------------
const SYM = {
  peak: (p) => { p.poly([[-24, 17], [0, -22], [24, 17], [-24, 17]], '#a89a86'); p.poly([[-8, -9], [0, -22], [8, -9], [3, -5], [-2, -10]], '#fff', INK, 2); },
  volcano: (p) => { p.poly([[-23, 19], [-9, -7], [9, -7], [23, 19], [-23, 19]], '#7a5a4a'); p.poly([[-9, -7], [-3, 4], [1, -3], [5, 8], [9, -7]], '#f06a1e', INK, 2); p.oval(0, -17, 7, 6, '#9a8f88'); p.oval(9, -23, 5, 4, '#b5aca5'); },
  caldera: (p) => { p.oval(0, 4, 23, 13, '#6b4a3c'); p.oval(0, 4, 13, 7, '#ff7a1e'); p.oval(-3, 2, 5, 3, '#ffd35a', null); },
  floating_isle: (p) => { p.poly([[-20, -6], [20, -7], [8, 6], [4, 17], [-4, 7], [-10, 9], [-20, -6]], '#8a755c'); p.oval(0, -7, 21, 6, '#8fb55c'); p.oval(5, -15, 6, 6, '#4f8a45'); p.line([[-8, 24], [8, 24]], 3); },
  ley_rift: (p) => { p.poly([[-6, -24], [8, -8], [-3, -2], [9, 10], [-1, 24], [-7, 8], [2, 3], [-12, -7], [-6, -24]], '#b25cf0'); },
  ley_nexus: (p) => { p.star(0, 0, 23, '#c78bf5', 8, 0.42); p.oval(0, 0, 5, 5, '#fff', null); },
  crystal_cavern: (p) => { p.poly([[-16, 18], [-20, -4], [-12, -13], [-6, -2], [-7, 18]], '#9fd8ec'); p.poly([[-5, 18], [-6, -14], [2, -25], [10, -14], [9, 18]], '#cbb2f6'); p.poly([[11, 18], [10, 0], [17, -9], [22, 1], [18, 18]], '#a9c0f6'); },
  petrified_grove: (p) => { for (const [x, h] of [[-13, 30], [3, 42], [17, 24]]) p.poly([[x - 5, 19], [x - 2, 19 - h], [x + 2, 19 - h * 0.7], [x + 6, 19 - h * 0.9], [x + 5, 19]], '#c2bdb1'); },
  ancient_tree: (p) => { p.rect(-5, 3, 10, 18, '#7a5534'); p.oval(0, -6, 20, 15, '#4f7a34'); p.oval(-13, 1, 10, 8, '#5c8a3c'); p.oval(13, 1, 10, 8, '#5c8a3c'); },
  sacred_tree: (p) => { p.rect(-3, 4, 6, 17, '#7a5534'); p.oval(0, -6, 16, 15, '#74a84a'); p.oval(-5, -9, 3, 3, '#fff2a0', null); p.oval(6, -3, 3, 3, '#fff2a0', null); },
  canyon: (p) => { p.poly([[-24, -14], [-8, -10], [-3, 18], [-24, 18]], '#c27a48'); p.poly([[24, -14], [8, -9], [3, 18], [24, 18]], '#a25c32'); },
  crater: (p) => { p.oval(0, 3, 23, 14, '#9a8670'); p.oval(0, 5, 13, 7, '#4a3c30'); },
  river: (p) => { p.line([[-8, -23], [8, -10], [-8, 6], [8, 23]], 8, '#2f7fa0'); },
  waterfall: (p) => { p.rect(-22, -20, 44, 10, '#8a755c'); p.rect(-9, -12, 18, 30, '#9fdcec'); p.line([[-3, -10], [-3, 15]], 2, '#fff'); p.line([[4, -6], [4, 17]], 2, '#fff'); p.oval(0, 19, 18, 5, '#e8f8fc'); },
  lake: (p) => { p.oval(0, 3, 24, 14, '#5aa9c4'); p.line([[-12, 2], [-4, -1], [4, 2], [12, -1]], 2.4, '#fff'); },
  atoll: (p) => { p.oval(0, 3, 23, 15, '#efd9a0'); p.oval(0, 3, 13, 8, '#57c4c0'); },
  standing_stones: (p) => { p.rect(-20, -6, 8, 24, '#a9a49a'); p.rect(-4, -16, 9, 34, '#bcb7ad'); p.rect(13, -3, 8, 21, '#a9a49a'); p.rect(-22, -13, 26, 7, '#bcb7ad'); },
  shrine: (p) => { p.rect(-15, -2, 30, 20, PARCH); p.poly([[-22, -2], [0, -19], [22, -2], [-22, -2]], '#b5432f'); p.rect(-5, 5, 10, 13, INK, null); },
  cave: (p) => { p.poly([[-24, 18], [-14, -12], [4, -19], [20, -6], [25, 18], [-24, 18]], '#9a8a74'); p.arc(1, 18, 11, Math.PI, 0, '#1c140e'); },
  hot_spring: (p) => { p.oval(0, 12, 20, 8, '#59c0c4'); for (const x of [-9, 1, 11]) p.line([[x, 3], [x - 5, -5], [x + 1, -12], [x - 3, -20]], 3, '#5a6a70'); },
  obelisk: (p) => { p.poly([[-9, 20], [-5, -15], [0, -23], [5, -15], [9, 20], [-9, 20]], '#6d6580'); p.oval(0, -2, 3, 5, '#d8c8ff', null); },
  barrow: (p) => { p.arc(0, 16, 24, Math.PI, 0, '#8aa05c'); p.rect(-7, 2, 14, 14, '#2a2018'); p.rect(-11, -2, 22, 5, '#a9a49a'); },
  hermit: (p) => { house(p, 0, 19, 28, 34, '#7a6438'); p.line([[12, -8], [12, -18], [17, -22]], 3, '#6a6a6a'); },
  oasis: (p) => { p.oval(0, 13, 21, 7, '#59b6d0'); p.line([[4, 12], [1, -9]], 5, '#7a5534'); for (const [x, y] of [[-17, -8], [-8, -20], [12, -19], [17, -5]]) p.line([[1, -9], [x, y]], 5, '#4f8f3a'); },
  wreck: (p) => { p.poly([[-23, 2], [22, -6], [12, 16], [-14, 17], [-23, 2]], '#8a5f38'); p.line([[-2, -1], [3, -23]], 4); p.poly([[3, -22], [17, -13], [2, -9]], PARCH, INK, 2); },
  camp: (p) => { p.poly([[-22, 17], [-3, -15], [16, 17], [-22, 17]], '#c9a26a'); p.poly([[-8, 17], [-3, 1], [2, 17]], INK, INK, 1.5); p.poly([[13, 17], [19, 3], [25, 17], [13, 17]], '#f07a1e', INK, 2); },
  ice_arch: (p) => { p.poly([[-22, 18], [-16, -12], [0, -21], [17, -12], [23, 18], [9, 18], [6, -1], [0, -6], [-7, -1], [-9, 18], [-22, 18]], '#cdeef6'); },
  landmark: (p) => { p.poly([[0, -22], [14, 0], [0, 22], [-14, 0], [0, -22]], '#d9b46a'); },
  // resources
  ore: (p, c) => { p.poly([[-20, 12], [-14, -8], [0, -17], [17, -7], [20, 13], [4, 19], [-20, 12]], '#8d8174'); for (const [x, y] of [[-8, -2], [6, -7], [8, 7], [-4, 9]]) p.poly([[x - 5, y], [x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y]], c, INK, 1.6); },
  gem: (p, c) => { p.poly([[-19, -6], [-10, -17], [10, -17], [19, -6], [0, 19], [-19, -6]], c); p.line([[-19, -6], [19, -6]], 2); p.line([[-10, -17], [-4, -6], [0, 19], [4, -6], [10, -17]], 2); },
  timber: (p, c) => { for (const [x, y] of [[-9, 8], [9, 8], [0, -7]]) { p.oval(x, y, 10, 10, c); p.oval(x, y, 4, 4, '#e8cf9a', INK, 1.5); } },
  fish: (p, c) => { p.poly([[-20, 0], [-6, -11], [10, -6], [21, -13], [18, 0], [21, 13], [10, 6], [-6, 11], [-20, 0]], c); p.oval(-10, -2, 2.4, 2.4, INK, null); },
  pearl: (p, c) => { p.arc(0, 8, 22, Math.PI, 0, '#d9a7b4'); p.oval(0, 10, 10, 10, c); },
  fur: (p, c) => { p.poly([[-18, -16], [-6, -8], [6, -8], [18, -16], [14, -2], [20, 16], [6, 10], [0, 19], [-6, 10], [-20, 16], [-14, -2], [-18, -16]], c); },
  herb: (p, c) => { p.line([[0, 21], [0, -17]], 4, '#4a6a2a'); for (const [x, y] of [[-11, -9], [11, -3], [-11, 6], [9, 12], [1, -18]]) p.oval(x, y, 8, 5, c, INK, 2); },
  horse: (p, c) => { p.poly([[-15, 20], [-9, 0], [-18, -5], [-6, -17], [-2, -24], [3, -16], [16, -2], [17, 20], [-15, 20]], c); p.oval(-3, -8, 2.2, 2.2, INK, null); },
  wheat: (p, c) => { for (const x of [-10, 0, 10]) { p.line([[x * 0.5, 21], [x, -8]], 3, '#8a6a20'); p.oval(x, -13, 5, 10, c, INK, 2); } },
  mana: (p, c) => { p.star(0, 0, 24, c, 6, 0.5); p.oval(0, 0, 8, 8, '#fff', null); },
  // monsters
  den: (p) => { p.oval(0, 8, 12, 10, '#3a2a20', null); for (const [x, y] of [[-15, -5], [-6, -15], [6, -15], [15, -5]]) p.oval(x, y, 5, 6.5, '#3a2a20', null); },
  dragon: (p, c) => { p.poly([[0, -4], [-10, -17], [-27, -19], [-22, -8], [-26, -2], [-16, -2], [-17, 6], [-7, 2], [-5, 13], [-12, 22], [1, 17], [6, 8], [8, 2], [17, 6], [16, -2], [26, -2], [22, -8], [27, -19], [10, -17], [3, -6], [8, -14], [4, -24], [-3, -18], [-1, -10], [0, -4]], c); p.oval(1, -18, 2, 2, '#fff', null); },
  kraken: (p, c) => { p.arc(0, -3, 14, Math.PI, 0, c); for (const [a, b] of [[-24, 12], [-14, 23], [0, 17], [14, 23], [24, 12]]) p.line([[a * 0.35, -3], [a * 0.8, b * 0.4], [a, b], [a + (a < 0 ? -3 : 3), b - 9]], 6, c); p.oval(-5, -8, 3, 4, '#fff', INK, 1.5); p.oval(5, -8, 3, 4, '#fff', INK, 1.5); },
  behemoth: (p, c) => { p.poly([[-21, 18], [-17, -8], [-5, -16], [12, -13], [22, -1], [20, 18], [8, 18], [6, 8], [-8, 8], [-9, 18], [-21, 18]], c); p.line([[-14, -9], [-25, -21]], 5); p.line([[2, -14], [8, -26]], 5); p.oval(-11, -3, 2.4, 2.4, '#fff', null); },
  tyrant: (p, c) => { p.poly([[-9, 22], [-11, 4], [2, -4], [0, -13], [-9, -17], [3, -25], [18, -18], [17, -4], [5, 8], [9, 22], [-9, 22]], c); p.poly([[-9, -17], [-3, -12], [0, -18], [4, -11]], '#fff', INK, 1.5); p.line([[-24, 22], [24, 22]], 4); },
  hydra: (p, c) => { for (const [x, y] of [[-18, -12], [0, -21], [18, -12]]) { p.line([[0, 14], [x * 0.7, 0], [x, y]], 7, c); p.oval(x, y, 7, 6, c); p.oval(x, y - 1, 1.8, 1.8, '#fff', null); } p.oval(0, 16, 16, 9, c); },
  // stage 12 beasts
  wolf: (p, c) => { p.poly([[-21, 11], [-13, -3], [-8, -19], [-2, -7], [6, -7], [12, -19], [15, -3], [23, 6], [10, 12], [-1, 21], [-12, 18], [-21, 11]], c); p.oval(-4, -2, 2.4, 2.4, '#fff', null); p.oval(9, -1, 2.4, 2.4, '#fff', null); p.poly([[-6, 12], [-3, 17], [0, 12]], '#fff', INK, 1); },
  lion: (p, c) => { p.star(0, 0, 24, c, 14, 0.78); p.oval(0, 2, 11, 12, '#f3e7c9', INK, 1.5); p.oval(-4, -2, 1.8, 1.8, INK, null); p.oval(4, -2, 1.8, 1.8, INK, null); p.line([[0, 2], [0, 7], [-3, 10]], 2, INK); p.line([[0, 7], [3, 10]], 2, INK); },
  phoenix: (p, c) => { p.poly([[0, -21], [-8, -9], [-25, -15], [-17, 1], [-27, 11], [-11, 8], [-7, 22], [0, 12], [7, 22], [11, 8], [27, 11], [17, 1], [25, -15], [8, -9], [0, -21]], c); p.oval(0, -12, 3, 3, '#fff', null); },
  roc: (p, c) => { p.poly([[0, -6], [-14, -19], [-27, -11], [-21, -4], [-27, 4], [-12, 2], [-4, 17], [0, 21], [4, 17], [12, 2], [27, 4], [21, -4], [27, -11], [14, -19], [0, -6]], c); p.oval(0, -10, 5, 5, c, INK, 1.5); p.poly([[-1, -8], [0, -3], [2, -8]], '#e0b020', INK, 1); },
  sphinx: (p, c) => { p.poly([[-24, 17], [-24, 5], [-11, -1], [2, -3], [8, -13], [17, -19], [25, -9], [19, 1], [15, 17], [-24, 17]], c); p.poly([[9, -14], [14, -22], [22, -13]], '#e0b020', INK, 1.2); p.oval(17, -8, 1.8, 1.8, '#fff', null); },
  fox: (p, c) => { for (const [a, b] of [[-22, 2], [-17, -8], [22, 2], [17, -8], [0, -16]]) p.line([[0, 14], [a * 0.6, 12], [a, b]], 6, c); p.poly([[-12, -3], [-15, -19], [-5, -10], [5, -10], [15, -19], [12, -3], [7, 12], [0, 20], [-7, 12], [-12, -3]], c); p.oval(-4, 0, 1.8, 1.8, '#fff', null); p.oval(4, 0, 1.8, 1.8, '#fff', null); },
  warden: (p, c) => { p.rect(-6, -2, 12, 24, '#5a3a1e'); p.oval(0, -10, 17, 13, c); p.oval(-5, -9, 3, 3.6, '#fff', null); p.oval(5, -9, 3, 3.6, '#fff', null); p.line([[-4, 2], [0, 5], [4, 2]], 2, INK); },
  stormbird: (p, c) => { p.poly([[-25, -9], [-9, -15], [0, -5], [9, -15], [25, -9], [11, 3], [0, 0], [-11, 3], [-25, -9]], c); p.poly([[3, 0], [-4, 11], [2, 11], [-2, 22], [9, 6], [3, 6], [3, 0]], '#f4d03a', INK, 1.2); },
  nian: (p, c) => { p.poly([[-21, -19], [-12, -6], [-15, 12], [0, 21], [15, 12], [12, -6], [21, -19], [8, -12], [-8, -12], [-21, -19]], c); p.oval(-5, -2, 2.4, 2.4, '#fff', null); p.oval(5, -2, 2.4, 2.4, '#fff', null); for (const x of [-6, -2, 2, 6]) p.poly([[x - 1.5, 10], [x, 15], [x + 1.5, 10]], '#fff', null); },
  horror: (p, c) => { p.poly([[-24, 22], [-15, 7], [0, 1], [15, 7], [24, 22], [-24, 22]], '#6b5a48'); for (const [x, y] of [[-16, -13], [0, -21], [16, -13]]) { p.line([[0, 4], [x * 0.7, -4], [x, y]], 6, c); p.oval(x, y, 6, 5, c); p.oval(x, y - 1, 1.6, 1.6, '#fff', null); } },
  wonder: (p) => { p.star(0, -18, 10, '#ffe27a'); p.poly([[-20, -2], [0, -12], [20, -2], [-20, -2]], '#f2c14e'); for (const x of [-15, -5, 5, 15]) p.rect(x - 2.6, -2, 5.2, 17, PARCH, INK, 2); p.rect(-23, 15, 46, 7, '#f2c14e'); },
  // events (white on a coloured seal)
  swords: (p) => { for (const s of [1, -1]) { p.line([[-18 * s, 18], [17 * s, -17]], 8); p.line([[-18 * s, 18], [17 * s, -17]], 4, '#fff'); p.line([[-18 * s, 7], [-7 * s, 18]], 5, '#fff'); } },
  burst: (p) => { p.star(0, 0, 23, '#fff', 8, 0.45); },
  dove: (p) => { p.poly([[-22, 2], [-6, -2], [-10, -19], [8, -4], [16, -9], [23, -5], [15, 0], [10, 12], [-6, 12], [-22, 2]], '#fff'); },
  flame: (p) => { p.poly([[0, 22], [-15, 12], [-14, -3], [-6, -9], [-5, 2], [3, -10], [0, -23], [13, -9], [16, 8], [10, 19], [0, 22]], '#fff'); },
  quake: (p) => { p.line([[-24, 4], [-12, 4], [-6, -15], [2, 18], [9, -6], [14, 4], [24, 4]], 6, '#fff'); },
  wave: (p) => { for (const y of [-9, 5, 18]) p.line([[-22, y], [-11, y - 9], [0, y], [11, y - 9], [22, y]], 5, '#fff'); },
  storm: (p) => { p.spiral(0, 0, 23, '#fff', 6); },
  sun: (p) => { p.star(0, 0, 24, '#fff', 12, 0.6); },
  snow: (p) => { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; p.line([[0, 0], [Math.cos(a) * 21, Math.sin(a) * 21]], 5, '#fff'); } },
  skull: (p) => { p.oval(0, -5, 17, 16, '#fff'); p.rect(-9, 7, 18, 13, '#fff'); p.oval(-7, -5, 5, 6, INK, null); p.oval(7, -5, 5, 6, INK, null); },
  claw: (p) => { for (const x of [-13, 0, 13]) p.line([[x - 5, -19], [x + 3, 0], [x + 1, 20]], 6, '#fff'); },
  scroll: (p) => { p.rect(-15, -17, 30, 34, '#fff'); for (const y of [-8, 0, 8]) p.line([[-8, y], [8, y]], 3); },
  rings: (p) => { p.oval(-8, 2, 12, 12, null, '#fff', 5); p.oval(8, 2, 12, 12, null, '#fff', 5); },
  star: (p) => { p.star(0, 1, 23, '#fff'); },
  wand: (p) => { p.poly([[-18, 20], [-13, 24], [7, 0], [2, -4]], '#fff', null); p.star(10, -9, 14, '#fff', 4, 0.36); p.star(-12, -14, 6, '#fff', 4, 0.4); },
  crown: (p) => { p.poly([[-20, 14], [-23, -14], [-10, -3], [0, -20], [10, -3], [23, -14], [20, 14], [-20, 14]], '#fff'); },
  broken: (p) => { p.poly([[-21, 15], [-24, -13], [-11, -3], [-3, -17], [-6, 0], [-1, 15], [-21, 15]], '#fff'); p.poly([[5, 17], [2, 3], [10, -2], [23, -11], [21, 17], [5, 17]], '#fff'); },
  fist: (p) => { p.line([[-12, 22], [-12, -22]], 5, '#fff'); p.poly([[-12, -21], [19, -12], [-12, -1]], '#fff', INK, 2); },
  mask: (p) => { p.poly([[-18, -17], [0, -12], [18, -17], [15, 8], [0, 21], [-15, 8], [-18, -17]], '#fff'); for (const x of [-7.5, 7.5]) p.rect(x - 4, -5, 8, 5, INK, INK, 1); p.line([[-7, 9], [0, 12], [7, 9]], 3, INK); },
  temple: (p) => { p.poly([[-21, -5], [0, -19], [21, -5], [-21, -5]], '#fff'); for (const x of [-13, 0, 13]) p.rect(x - 3.5, -5, 7, 19, '#fff', INK, 2); p.rect(-22, 14, 44, 6, '#fff', INK, 2); },
  coins: (p) => { for (const [x, y] of [[-9, 13], [-9, 4], [-9, -5], [9, 13], [9, 4]]) p.oval(x, y, 11, 5, '#fff', INK, 2.4); p.oval(4, -14, 9, 9, '#fff', INK, 2.4); },
  chain: (p) => { for (const [x, y] of [[-14, 12], [0, 0], [14, -12]]) p.oval(x, y, 10, 7, null, '#fff', 5); },
  castle: (p) => { p.rect(-18, -2, 36, 23, '#fff'); for (const x of [-21, -6, 9]) p.rect(x, -19, 12, 18, '#fff'); p.rect(-5, 7, 10, 14, INK); },
  home: (p) => { p.poly([[-20, -1], [0, -20], [20, -1], [14, -1], [14, 19], [-14, 19], [-14, -1], [-20, -1]], '#fff'); },
};

export const SYMBOLS = Object.keys(SYM);
export const EVENT_SYM = { war: 'swords', battle: 'burst', peace: 'dove', disaster: 'quake', stampede: 'claw', monster: 'claw', diplomacy: 'scroll', legend: 'star', rise: 'crown', fall: 'broken', politics: 'fist', court: 'mask', religion: 'temple', settlement: 'home', economy: 'coins', craft: 'wand', trade: 'chain', lawless: 'camp', demon: 'skull', hero: 'star', echo: 'scroll' };
export const SUB_SYM = { consort: 'rings', dynasty: 'crown', prince: 'crown', 'prince-fell': 'broken', disguise: 'mask', 'child-turns': 'dove', unmasked: 'mask', 'child-strikes': 'swords', 'brood-after': 'scroll', surfaced: 'mask', 'fate-revenge': 'swords', 'fate-hide': 'mask', 'fate-shunned': 'broken', 'fate-killed': 'swords', 'fate-executed': 'broken', 'fate-married': 'rings', 'fate-fled': 'mask', 'fate-grief': 'broken', 'hero-raid': 'swords', castle: 'castle', guard: 'castle', move: 'skull', 'sin-known': 'mask', camp: 'den', cannibal: 'skull', war: 'swords', battle: 'burst', 'war-won': 'crown', 'hero-called': 'star', 'hero-deed': 'star', 'hero-fall': 'broken', epic: 'scroll', duel: 'swords', freed: 'dove', birth: 'skull', corruption: 'mask', general: 'mask', renegade: 'mask', cult: 'mask', assault: 'swords', repelled: 'dove', fading: 'dove', woke: 'dove', coup: 'fist', 'fire-start': 'flame', 'fire-neglect': 'flame', 'fire-out': 'dove', 'fire-end': 'flame', smoke: 'flame', 'smoke-end': 'sun', heatwave: 'sun', 'heat-end': 'sun', thaw: 'sun', hire: 'coins', betrayal: 'mask', cleared: 'swords', retaken: 'swords', captives: 'chain', seize: 'fist', title: 'star', amnesty: 'dove', turn: 'skull', wildfire: 'flame', earthquake: 'quake', eruption: 'flame', tsunami: 'wave', flood: 'wave', hurricane: 'storm', drought: 'sun', winter: 'snow', plague: 'skull', famine: 'skull', rift: 'quake', marriage: 'rings', raid: 'swords', slain: 'swords', undead: 'skull', lich: 'skull', abdication: 'crown', council: 'crown', epithet: 'star', ransom: 'chain', captive: 'chain', brigands: 'mask', surge: 'storm', darkage: 'broken', exhaustion: 'broken', assassination: 'swords', witchhunt: 'flame', 'mage-throne': 'crown', 'node-damaged': 'quake', schism: 'temple', ascent: 'sun', shrine: 'temple', clergy: 'temple', rite: 'sun', tie: 'rings', cult: 'flame', saint: 'star', prophecy: 'sun', outer: 'star', age: 'crown', sacred: 'peak', heresy: 'star', trial: 'temple', prophet: 'sun', omen: 'star', taboo: 'temple', pilgrimage: 'temple', relic: 'star', purge: 'flame', guild: 'coins', crush: 'broken', heresy: 'flame', grain: 'wheat', salt: 'ore', embargo: 'fist', revolt: 'fist', 'revolt-turn': 'fist', 'revolt-end': 'broken', abolition: 'dove', law: 'scroll', slavetrade: 'chain' };
export const eventSymbol = (e) => SUB_SYM[e.sub] || EVENT_SYM[e.cat] || 'star';
const RES_SYM = { iron: 'ore', copper: 'ore', silver: 'ore', gold: 'ore', mithril: 'ore', coal: 'ore', marble: 'ore', obsidian: 'ore', salt: 'ore', peat: 'ore', gems: 'gem', amber: 'gem', timber: 'timber', fish: 'fish', pearls: 'pearl', furs: 'fur', spice: 'herb', herbs: 'herb', horses: 'horse', basin: 'wheat', mana: 'mana' };
export const resourceSymbol = (kind) => RES_SYM[kind] || 'ore';

const POI_RING = { floating_isle: '#8a4fc0', ley_rift: '#8a4fc0', ley_nexus: '#8a4fc0', crystal_cavern: '#8a4fc0', petrified_grove: '#8a4fc0', ancient_tree: '#3f7a34', volcano: '#a83a1c', caldera: '#a83a1c' };
export const poiRing = (type) => POI_RING[type] || '#6b5636';

const cache = new Map();

// spec: {t:'settlement', race, tier, kind, color} | {t:'badge', sym, ring, fill, tint} | {t:'seal', sym, color} | {t:'sym', sym, tint}
export function sprite(spec, size, dpr) {
  const px = Math.max(8, Math.round(size * dpr));
  const key = `${spec.t}|${spec.race || ''}|${spec.tier ?? ''}|${spec.kind || ''}|${spec.color || ''}|${spec.sym || ''}|${spec.ring || ''}|${spec.tint || ''}|${px}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(px / 2, px / 2);
  const p = pen(g);
  if (spec.t === 'settlement') {
    g.scale(px / 108, px / 108); g.translate(0, 4);
    drawSettlement(p, spec);
  } else if (spec.t === 'badge') {
    g.scale(px / 76, px / 76);
    p.oval(0, 2, 35, 35, 'rgba(20,12,4,0.32)', null);
    p.oval(0, 0, 34, 34, PARCH, spec.ring || '#6b5636', 5);
    g.scale(0.92, 0.92);
    (SYM[spec.sym] || SYM.landmark)(p, spec.tint || '#b5432f');
  } else if (spec.t === 'seal') {
    g.scale(px / 76, px / 76);
    p.oval(0, 2, 34, 34, 'rgba(20,12,4,0.35)', null);
    p.poly([[0, 37], [-15, 25], [-27, 15], [-33, 0], [-27, -19], [-13, -30], [0, -33], [13, -30], [27, -19], [33, 0], [27, 15], [15, 25], [0, 37]], spec.color, '#fff8e4', 4.5);
    g.scale(0.82, 0.82); g.translate(0, -1);
    (SYM[spec.sym] || SYM.star)(p, '#fff');
  } else {
    g.scale(px / 64, px / 64);
    (SYM[spec.sym] || SYM.landmark)(p, spec.tint || '#b5432f');
  }
  if (cache.size > 1400) cache.clear();
  cache.set(key, c);
  return c;
}

export const iconURL = (spec, size = 36) => sprite(spec, size, 2).toDataURL();

export const settlementSpec = (s, color, sim) => ({ t: 'settlement', race: s.race, tier: s.tier, kind: s.state === 'ruin' ? 'ruin' : s.capital ? 'capital' : s.type === 'fort' ? 'fort' : s.type === 'post' ? 'post' : 'town', color: color || sim?.realms[s.realm]?.color });
export const eventSpec = (e) => ({ t: 'seal', sym: eventSymbol(e), color: CATS[e.cat]?.color || '#555' });
export const resourceSpec = (r) => ({ t: 'badge', sym: resourceSymbol(r.kind), ring: RESOURCES[r.kind].color, tint: RESOURCES[r.kind].color });
export const poiSpec = (p) => ({ t: 'badge', sym: SYM[p.type] ? p.type : 'landmark', ring: poiRing(p.type) });
