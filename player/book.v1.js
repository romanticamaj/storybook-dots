// 點點玩聲音 — interactive storybook renderer.
// Everything is a pure function of audio time t (seconds into the OS track):
//   renderAt(t) paints one frame, so the same code drives live playback,
//   click-to-play interaction, and frame-exact MP4 export.
'use strict';

const W = 1920, H = 1080, GX = 960;
const C = {
  blue: '#1d47a8', red: '#d92a2a', yellow: '#f3c31c',
  paper: '#f6f3eb', ink: '#1b1a18', purple: '#5a3a98', white: '#fbfaf6',
};
const FONT = '"LXGW WenKai TC", "Microsoft JhengHei", sans-serif';

// ---------- math helpers ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: t => { const c = 1.9, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  spring: t => (t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(14 * t)),
};
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(h, k, a = 1) {
  const [r, g, b] = hexRgb(h);
  const f = v => Math.round(clamp(k >= 0 ? v + (255 - v) * k : v * (1 + k), 0, 255));
  return `rgba(${f(r)},${f(g)},${f(b)},${a})`;
}
// voice loudness 0..1 (60 Hz envelope of the OS track, lightly smoothed)
function env(t) {
  const A = window.ENV || [], i = Math.floor(t * 60);
  let s = 0, n = 0;
  for (let k = -3; k <= 3; k++) { const v = A[i + k]; if (v != null) { s += v; n++; } }
  return n ? s / n : 0;
}
// squash/bounce after a hit at tb
function bump(t, tb, dur = .45) {
  const p = (t - tb) / dur;
  if (p < 0 || p > 1) return 0;
  return Math.sin(p * Math.PI * 3) * Math.exp(-4 * p);
}
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------- paper ----------
let PAPER, GRAIN, BLUEPAGE;
function buildPaper() {
  PAPER = mk(W, H);
  const g = PAPER.getContext('2d');
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  const R = rng(7);
  // soft blotches
  for (let i = 0; i < 90; i++) {
    const x = R() * W, y = R() * H, r = 80 + R() * 260;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const d = R() < .5 ? '120,105,80' : '255,255,250';
    gr.addColorStop(0, `rgba(${d},0.035)`); gr.addColorStop(1, `rgba(${d},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // fibres
  g.lineCap = 'round';
  for (let i = 0; i < 700; i++) {
    const x = R() * W, y = R() * H, a = R() * Math.PI, l = 4 + R() * 18;
    g.strokeStyle = `rgba(110,95,70,${.03 + R() * .05})`; g.lineWidth = .6 + R() * .7;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + R() * 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  GRAIN = mk(W, H);
  const gg = GRAIN.getContext('2d'), id = gg.createImageData(W, H);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 128 + (R() - .5) * 70;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
  }
  gg.putImageData(id, 0, 0);
  // blue gouache page (cover / page 26)
  BLUEPAGE = mk(W, H);
  const b = BLUEPAGE.getContext('2d');
  b.fillStyle = '#2a55b5'; b.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) {
    const y = R() * H, x = R() * W - 200, l = 300 + R() * 900, w = 18 + R() * 70;
    b.strokeStyle = shade('#2a55b5', (R() - .5) * .22, .08 + R() * .12);
    b.lineWidth = w;
    b.beginPath(); b.moveTo(x, y); b.bezierCurveTo(x + l * .3, y + (R() - .5) * 60, x + l * .7, y + (R() - .5) * 60, x + l, y + (R() - .5) * 40); b.stroke();
  }
}
function gutter(ctx, dark = false) {
  const gr = ctx.createLinearGradient(GX - 70, 0, GX + 70, 0);
  const a = dark ? .32 : .16;
  gr.addColorStop(0, 'rgba(60,45,30,0)');
  gr.addColorStop(.42, `rgba(60,45,30,${a * .5})`);
  gr.addColorStop(.5, `rgba(40,30,20,${a})`);
  gr.addColorStop(.53, 'rgba(255,255,255,0.10)');
  gr.addColorStop(.6, `rgba(60,45,30,${a * .35})`);
  gr.addColorStop(1, 'rgba(60,45,30,0)');
  ctx.fillStyle = gr; ctx.fillRect(GX - 70, 0, 140, H);
  // gentle page curvature at the outer edges
  const v = ctx.createRadialGradient(W / 2, H / 2, H * .55, W / 2, H / 2, W * .62);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,20,0.10)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
function paperBg(ctx) { ctx.drawImage(PAPER, 0, 0); }
function blueBg(ctx) { ctx.drawImage(BLUEPAGE, 0, 0); }

// ---------- gouache dot ----------
const SPR = new Map();
function dotSprite(color, seed, res) {
  const key = color + '|' + seed + '|' + res;
  if (SPR.has(key)) return SPR.get(key);
  const cv = mk(res, res), g = cv.getContext('2d'), R = rng(seed + 11);
  const r = res * .43, c = res / 2;
  const harm = [];
  for (let k = 2; k <= 7; k++) harm.push([k, (R() - .5) * .022 / Math.sqrt(k - 1), R() * 6.28]);
  for (let k = 0; k < 6; k++) harm.push([14 + Math.floor(R() * 20), (R() - .5) * .006, R() * 6.28]);
  const path = new Path2D();
  for (let i = 0; i <= 240; i++) {
    const a = i / 240 * Math.PI * 2;
    let m = 1; for (const [k, amp, ph] of harm) m += amp * Math.sin(k * a + ph);
    const x = c + Math.cos(a) * r * m, y = c + Math.sin(a) * r * m;
    i ? path.lineTo(x, y) : path.moveTo(x, y);
  }
  path.closePath();
  g.fillStyle = color; g.fill(path);
  g.save(); g.clip(path);
  // brush strokes in a dominant direction, like a hand-painted gouache disc
  const dir = R() * Math.PI, n = 70;
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = dir + (R() - .5) * .9, l = r * (.6 + R() * 1.4);
    const x0 = c + (R() - .5) * 2.2 * r, y0 = c + (R() - .5) * 2.2 * r;
    g.strokeStyle = shade(color, (R() - .45) * .22, .10 + R() * .22);
    g.lineWidth = r * (.03 + R() * .14);
    g.beginPath(); g.moveTo(x0, y0);
    g.quadraticCurveTo(x0 + Math.cos(a) * l * .5 + (R() - .5) * r * .3, y0 + Math.sin(a) * l * .5 + (R() - .5) * r * .3, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l);
    g.stroke();
  }
  for (let i = 0; i < res * 2; i++) {
    g.fillStyle = shade(color, R() < .5 ? .25 : -.25, .05 + R() * .06);
    g.fillRect(R() * res, R() * res, 1 + R() * 2, 1 + R() * 2);
  }
  const rim = g.createRadialGradient(c, c, r * .82, c, c, r * 1.03);
  rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, shade(color, -.35, .35));
  g.fillStyle = rim; g.fillRect(0, 0, res, res);
  g.restore();
  g.strokeStyle = shade(color, -.25, .35); g.lineWidth = Math.max(1, res / 300); g.stroke(path);
  const s = { cv, r }; SPR.set(key, s); return s;
}
function dot(ctx, x, y, r, color, seed, o = {}) {
  if (r <= .5) return;
  const res = r > 260 ? 1024 : r > 90 ? 512 : r > 36 ? 192 : 96;
  const s = dotSprite(color, seed, res), k = r / s.r;
  ctx.save();
  ctx.globalAlpha *= (o.alpha ?? 1);
  ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
  ctx.scale(o.sx ?? 1, o.sy ?? 1);
  ctx.drawImage(s.cv, -res / 2 * k, -res / 2 * k, res * k, res * k);
  ctx.restore();
}
// a dot that pops in at tb (elastic) and squashes on hits
function popDot(ctx, t, tb, x, y, r, color, seed, hits = [], o = {}) {
  const p = seg(t, tb, tb + .5);
  if (p <= 0) return;
  let s = E.back(p);
  let sq = 0; for (const h of hits) sq += bump(t, h) * .22;
  dot(ctx, x, y, r * s, color, seed, { sx: 1 + sq, sy: 1 - sq, ...o });
}

// ---------- scribble ring (page 24) ----------
function scribbleSprite(color, seed, res = 200) {
  const key = 'scr' + color + seed;
  if (SPR.has(key)) return SPR.get(key);
  const cv = mk(res, res), g = cv.getContext('2d'), R = rng(seed + 99), c = res / 2, r = res * .42;
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let loop = 0; loop < 9; loop++) {
    g.strokeStyle = shade(color, (R() - .5) * .3, .55 + R() * .4);
    g.lineWidth = 1.4 + R() * 2.2;
    const rr = r * (.55 + R() * .45), ox = (R() - .5) * r * .2, oy = (R() - .5) * r * .2, ph = R() * 6.28, ell = .85 + R() * .3;
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = ph + i / 60 * Math.PI * 2.1, j = 1 + (R() - .5) * .05;
      const x = c + ox + Math.cos(a) * rr * j, y = c + oy + Math.sin(a) * rr * ell * j;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  const s = { cv, r }; SPR.set(key, s); return s;
}
function scribble(ctx, x, y, r, color, seed, alpha = 1) {
  const s = scribbleSprite(color, seed), k = r / s.r;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.drawImage(s.cv, x - s.cv.width / 2 * k, y - s.cv.height / 2 * k, s.cv.width * k, s.cv.height * k);
  ctx.restore();
}

// ---------- bristle brush stroke ----------
function catmull(pts, n = 24) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([
        .5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const STROKES = new Map();
function prepStroke(id, ctrl, width, seed) {
  if (STROKES.has(id)) return STROKES.get(id);
  const P = catmull(ctrl, 30), N = [], L = [0];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    N.push([-dy / d, dx / d]);
    if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  }
  const R = rng(seed), nb = Math.max(6, Math.round(width / 3.2)), br = [];
  for (let b = 0; b < nb; b++) br.push({ off: (b / (nb - 1) - .5) * width * (.8 + R() * .3), w: width / nb * (1.2 + R() * 1.4), a: .55 + R() * .45, k: R() * 1000, dry: .55 + R() * .45, sh: (R() - .5) * .25 });
  const s = { P, N, L, total: L[L.length - 1], br, width };
  STROKES.set(id, s); return s;
}
// progress p 0..1 paints the stroke along its length; taper at both ends; dry-brush tail
function brush(ctx, st, color, p) {
  if (p <= 0) return;
  const lim = st.total * clamp(p);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const b of st.br) {
    ctx.strokeStyle = shade(color, b.sh, b.a);
    ctx.lineWidth = b.w;
    ctx.beginPath(); let pen = false;
    for (let i = 0; i < st.P.length && st.L[i] <= lim; i++) {
      const u = st.L[i] / st.total;
      const taper = Math.min(1, u * 8, (1 - u) * 5 + .25);
      const gap = u > b.dry && Math.sin(i * .9 + b.k) > .35; // dry-brush streak breaks
      const o = b.off * taper;
      const x = st.P[i][0] + st.N[i][0] * o, y = st.P[i][1] + st.N[i][1] * o;
      if (gap) { pen = false; continue; }
      pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true;
    }
    ctx.stroke();
  }
  ctx.restore();
}
function strokeHead(st, p) {
  const lim = st.total * clamp(p);
  let i = 0; while (i < st.L.length - 1 && st.L[i + 1] <= lim) i++;
  return st.P[i];
}

// ---------- text ----------
function txt(ctx, s, x, y, size, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 700} ${size}px ${FONT}`;
  ctx.fillStyle = o.color || C.ink; ctx.textBaseline = 'middle';
  ctx.globalAlpha *= (o.alpha ?? 1);
  const chars = [...s], ws = chars.map(ch => ctx.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0);
  let cx = o.align === 'center' ? x - tw / 2 : o.align === 'right' ? x - tw : x;
  const rev = o.reveal ?? chars.length;
  chars.forEach((ch, i) => {
    const k = clamp(rev - i);
    if (k > 0) {
      ctx.save(); ctx.globalAlpha *= k; ctx.fillText(ch, cx, y + (1 - k) * size * .25); ctx.restore();
    }
    cx += ws[i];
  });
  ctx.restore();
  return tw;
}
// book-text cue: characters ink in across [t0, t1] (the narrator's pace), fade at out
function cue(ctx, t, c) {
  const out = c.out ?? Infinity;
  if (t < c.t0 || t > out + .4) return;
  const len = [...c.s].length, dur = Math.max(.3, (c.t1 - c.t0) * .92);
  const reveal = (t - c.t0) / dur * len;
  const a = 1 - seg(t, out, out + .4);
  txt(ctx, c.s, c.x, c.y, c.size || 46, { align: c.align || 'center', reveal: reveal * 1.0 + .5, alpha: a, color: c.color });
}
// 「喔！」 burst: overshoot pop, drift up, fade
function shout(ctx, t, tb, s, x, y, size, o = {}) {
  const p = (t - tb) / (o.life || 1.1);
  if (p < 0 || p > 1) return;
  const sc = E.back(clamp(p / .22));
  const a = 1 - seg(p, .7, 1);
  ctx.save();
  ctx.translate(x, y - p * size * .5);
  ctx.rotate(o.rot || 0);
  ctx.scale(sc, sc);
  txt(ctx, s, 0, 0, size, { align: 'center', alpha: a, color: o.color || C.ink, weight: 700 });
  ctx.restore();
}
// fingertip: translucent pad with a soft shadow, presses on hits
function finger(ctx, x, y, press = 0, alpha = 1) {
  if (alpha <= 0) return;
  // a simple drawn index finger reaching in from the lower right; (x,y) = fingertip pad
  const lift = (1 - press) * 22;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.translate(x + lift * .5, y + lift); ctx.rotate(-.55);
  ctx.fillStyle = 'rgba(40,25,10,0.16)';
  ctx.beginPath(); ctx.ellipse(16 + lift * .6, 30 + lift * .8, 40, 34, 0, 0, 7); ctx.fill();
  const body = new Path2D();
  body.moveTo(-38, 30); body.lineTo(-38, -10); body.arc(0, -10, 38, Math.PI, 0); body.lineTo(38, 520); body.lineTo(-38, 520); body.closePath();
  ctx.translate(0, 34);
  ctx.fillStyle = '#f3c8a6'; ctx.fill(body);
  ctx.strokeStyle = '#8a5a40'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke(body);
  ctx.fillStyle = '#fbe3d2'; ctx.strokeStyle = '#b98266'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -14, 21, 26, 0, 0, 7); ctx.fill(); ctx.stroke();      // nail
  ctx.strokeStyle = 'rgba(138,90,64,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 78, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();    // knuckle
  ctx.restore();
}
function ripple(ctx, t, tb, x, y, r, color = C.ink) {
  const p = (t - tb) / .7; if (p < 0 || p > 1) return;
  ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = (1 - p) * .35; ctx.lineWidth = 4 * (1 - p) + 1;
  ctx.beginPath(); ctx.arc(x, y, r * (1 + E.out(p) * .9), 0, 7); ctx.stroke(); ctx.restore();
}

// ================= SCENES =================
// Each scene: { t0, t1, bg, draw(ctx,t) }. Times are seconds in the OS track.
const SCENES = [];
const HITS = []; // live hit-test targets, rebuilt each frame [{x,y,r,color}]

// ---------- A1: cover ----------
SCENES.push({
  id: 'A1', t0: 0, t1: 11.5, bg: 'blue',
  draw(ctx, t) {
    const R = rng(3);
    // crescent + sun like the cover
    ctx.save(); ctx.globalAlpha = seg(t, .2, 1.2);
    ctx.strokeStyle = C.yellow; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(230, 210, 110, 1.1, 5.3); ctx.stroke();
    ctx.restore();
    popDot(ctx, t, .9, 1640, 190, 120, C.yellow, 5);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, p = seg(t, 1.2 + i * .03, 1.6 + i * .03); popDot(ctx, t, 1.2 + i * .04, 1640 + Math.cos(a) * 158, 190 + Math.sin(a) * 158, 10 * p, C.yellow, 40 + i); }
    popDot(ctx, t, 1.5, 1830, 940, 300, C.red, 6);
    // trail of small dots in the narrator's rhythm (嗨，小朋友…)
    const trail = [[330, 900, 22, C.red], [420, 935, 16, C.yellow], [500, 955, 26, '#6f8fd6'], [590, 960, 14, C.red], [670, 950, 20, C.yellow], [760, 930, 30, C.red], [860, 900, 18, '#6f8fd6'], [950, 870, 24, C.yellow], [1040, 840, 16, C.red]];
    trail.forEach(([x, y, r, c], i) => popDot(ctx, t, 1.0 + i * .38, x, y, r, c, 60 + i, [7.76 + i * .1]));
    // line + arc from the cover
    ctx.save(); ctx.globalAlpha = seg(t, 2, 3) * .9; ctx.strokeStyle = C.white; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(120, 640); ctx.lineTo(120 + 1500 * E.out(seg(t, 2, 3.5)), 640 - 330 * E.out(seg(t, 2, 3.5))); ctx.stroke();
    ctx.beginPath(); ctx.arc(860, 520, 250, Math.PI * 1.05, Math.PI * 1.05 + Math.PI * .95 * E.out(seg(t, 2.4, 4))); ctx.stroke();
    ctx.restore();
    // title 點點玩聲音 — each character lands on the word the narrator says
    const title = [['點', 4.72, 640, 470, 150], ['點', 6.08, 800, 445, 170], ['玩', 6.56, 960, 400, 140], ['聲', 6.90, 1110, 380, 150], ['音', 7.26, 1260, 300, 150]];
    title.forEach(([ch, tb, x, y, s], i) => {
      const p = seg(t, tb - .05, tb + .4); if (p <= 0) return;
      const sq = bump(t, tb + .02) * .12;
      ctx.save(); ctx.translate(x, y); ctx.rotate((i - 2) * -.06); ctx.scale(E.back(p) * (1 + sq), E.back(p) * (1 - sq));
      txt(ctx, ch, 0, 0, s, { align: 'center', color: C.white });
      ctx.restore();
    });
    // 「一起來玩聲音吧」 — confetti dots burst (page 2)
    const Rc = rng(21), cols = [C.red, C.yellow, '#3d69c9'];
    for (let i = 0; i < 90; i++) {
      const x = 60 + Rc() * 1800, y = 60 + Rc() * 960, r = 20 + Rc() * 14, c = cols[i % 3], tb = 8.0 + Rc() * 3.0;
      popDot(ctx, t, tb, x, y, r, c, 200 + i, [], { alpha: .95 });
    }
    cue(ctx, t, { t0: .84, t1: 7.6, s: '嗨，小朋友！你現在拿的書是《點點玩聲音》', x: GX, y: 1010, size: 48, color: C.white, out: 9.6 });
  },
});

// ---------- A2: one blue dot — small / big / loud / quiet ----------
const A2 = { x: 1440, y: 470 };
SCENES.push({
  id: 'A2', t0: 11.5, t1: 45.6, bg: 'paper',
  draw(ctx, t) {
    // radius story: 80 → small 38 (小點點) → big 360 (大點點); breathes with the voice
    let r = 80;
    r = lerp(r, 40, E.inOut(seg(t, 33.0, 33.9)));
    r = lerp(r, 350, E.back(seg(t, 42.1, 43.0)));
    r *= 1 + env(t) * (r > 200 ? .025 : .08);
    const hits = [24.96, 35.72, 44.64];
    const shake = t > 44.6 && t < 45.4 ? Math.sin(t * 90) * 14 * (1 - seg(t, 44.6, 45.4)) : 0;
    ctx.save(); ctx.translate(shake, shake * .4);
    popDot(ctx, t, 11.9, A2.x, A2.y, r, C.blue, 1, hits);
    HITS.push({ x: A2.x, y: A2.y, r, color: C.blue });
    ripple(ctx, t, 22.3, A2.x, A2.y, r);
    ripple(ctx, t, 33.45, A2.x, A2.y, r);
    ripple(ctx, t, 42.4, A2.x, A2.y, r);
    // finger visits (按著…)
    const fa = Math.max(seg(t, 21.5, 21.9) * (1 - seg(t, 25.6, 26.0)), seg(t, 32.9, 33.2) * (1 - seg(t, 36.4, 36.8)), seg(t, 40.9, 41.3) * (1 - seg(t, 45.0, 45.4)));
    const fpress = Math.max(seg(t, 22.1, 22.35) * (1 - seg(t, 25.0, 25.3)), seg(t, 33.3, 33.5) * (1 - seg(t, 35.8, 36.1)), seg(t, 42.2, 42.5) * (1 - seg(t, 44.7, 45.0)));
    finger(ctx, A2.x + r * .15, A2.y + Math.min(r * .25, 60), fpress, fa);
    shout(ctx, t, 24.96, '喔！', A2.x, A2.y - 200, 96, { rot: -.08 });
    shout(ctx, t, 35.72, '喔！', A2.x, A2.y - 110, 44, { rot: .06, color: '#55524d' });
    shout(ctx, t, 44.64, '喔！', A2.x - 20, A2.y - 40, 260, { rot: -.05, color: C.white, life: 1.4 });
    ctx.restore();
    const y = 1000, A2c = (o) => cue(ctx, t, { size: 38, ...o });
    A2c({ t0: 11.44, t1: 17.5, s: '嗨，想一起玩嗎？', x: A2.x, y, out: 17.7 });
    A2c({ t0: 17.86, t1: 25.0, s: '現在，用手指按著藍色點點，然後說「喔！」。', x: A2.x, y, out: 26.6 });
    A2c({ t0: 26.88, t1: 35.8, s: '很棒！再用手指按著小點點，小聲的說「喔！」。', x: A2.x, y, out: 37.0 });
    A2c({ t0: 39.82, t1: 44.7, s: '接下來，按著這個大點點，大聲的說「喔！」。', x: A2.x, y, out: 45.4 });
  },
});

// ---------- A3: row of dots, chant (page 7) ----------
const A3dots = [[150, 30], [330, 30], [520, 62], [700, 30], [860, 30], [1080, 60], [1260, 30], [1420, 30], [1650, 62]];
const A3beats = [53.02, 54.64, 55.36, 56.08, 57.42, 58.12, 59.15];
SCENES.push({
  id: 'A3', t0: 45.6, t1: 62.6, bg: 'paper',
  draw(ctx, t) {
    A3dots.forEach(([x, r], i) => {
      const hb = A3beats[i];
      const lift = hb ? -Math.max(0, bump(t, hb, .5)) * 26 : 0;
      popDot(ctx, t, 46.0 + i * .12, x, 540 + lift, r * (1 + (hb && t > hb && t < hb + .25 ? .12 : 0)), C.blue, 300 + i, hb ? [hb] : []);
      HITS.push({ x, y: 540, r, color: C.blue });
      if (hb) shout(ctx, t, hb, '喔！', x, 540 - r - 60, r > 40 ? 86 : 56, { rot: (i % 2 ? .07 : -.07) });
    });
    // 換你！ — finger waits on the next dot
    const fa = seg(t, 60.3, 60.7);
    finger(ctx, A3dots[7][0] + 6, 552, .4 + .4 * Math.sin(t * 6), fa);
    cue(ctx, t, { t0: 45.7, t1: 49.6, s: '還要繼續玩嗎？', x: 90, y: 110, align: 'left', size: 44 });
    cue(ctx, t, { t0: 49.76, t1: 53.0, s: '請你跟著點點一起說：喔！喔！喔！……', x: 90, y: 1000, align: 'left', size: 44 });
    cue(ctx, t, { t0: 60.3, t1: 61.0, s: '換你！', x: 1600, y: 1000, align: 'center', size: 52 });
  },
});

// ---------- B1: hop along the lines, faster and faster (page 11) ----------
const B_ROWS = [
  { y: 330, sp: 375, label: '不要太快。', lt: 139.1, beats: [142.67, 144.68, 147.80, 149.98, 152.05] },
  { y: 495, sp: 300, label: '加快一點點。', lt: 153.5, beats: [156.84, 158.47, 160.09, 161.72, 163.06] },
  { y: 660, sp: 205, label: '再快一點點。', lt: 164.9, beats: [167.50, 168.34, 169.39, 170.37, 171.40] },
  { y: 825, sp: 74, label: '超級快！', lt: 173.0, beats: [174.67, 174.88, 175.06, 175.23, 175.44] },
];
const B_DOTS = [];
B_ROWS.forEach((row, ri) => row.beats.forEach((b, i) => B_DOTS.push({ x: 340 + i * row.sp, y: row.y, r: 36, beat: b, ri, i })));
SCENES.push({
  id: 'B1', t0: 127.5, t1: 179.6, bg: 'paper',
  draw(ctx, t) {
    // lines painted left→right
    B_ROWS.forEach((row, ri) => {
      const p = E.inOut(seg(t, 129.0 + ri * .45, 130.6 + ri * .45));
      ctx.save(); ctx.strokeStyle = C.blue; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(290, row.y + 2); ctx.lineTo(290 + (W - 350) * p, row.y + 2 + Math.sin(ri) * 3); ctx.stroke(); ctx.restore();
      cue(ctx, t, { t0: row.lt, t1: row.lt + 1.1, s: row.label, x: 60, y: row.y, align: 'left', size: 34 });
    });
    const wow = 176.1;
    B_DOTS.forEach((d, k) => {
      const jig = t > wow ? Math.sin((t - wow) * 18 + k) * 6 * (1 - seg(t, wow, wow + 2.5)) : 0;
      popDot(ctx, t, 131.0 + k * .17, d.x, d.y + jig, d.r, C.blue, 500 + k, [d.beat]);
      HITS.push({ x: d.x, y: d.y, r: d.r, color: C.blue });
      ripple(ctx, t, d.beat, d.x, d.y, d.r);
      shout(ctx, t, d.beat, '喔！', d.x, d.y - 78, d.ri === 3 ? 40 : 52, { rot: (k % 2 ? .08 : -.08), life: d.ri === 3 ? .55 : 1.0 });
    });
    // fingertip hops dot → dot, landing on each 喔
    const beats = B_DOTS.map(d => d.beat);
    let fx = B_DOTS[0].x, fy = B_DOTS[0].y, press = 0;
    const appear = seg(t, 139.3, 139.9) * (1 - seg(t, 176.6, 177.3));
    if (t >= beats[0]) {
      let i = beats.length - 1; while (i > 0 && beats[i] > t) i--;
      const a = B_DOTS[i], b = B_DOTS[Math.min(i + 1, B_DOTS.length - 1)];
      const gap = b.beat - a.beat, jd = Math.min(gap, .62), js = b.beat - jd;
      if (i < B_DOTS.length - 1 && t > js) {
        const p = (t - js) / jd, dist = Math.hypot(b.x - a.x, b.y - a.y);
        fx = lerp(a.x, b.x, E.inOut(p)); fy = lerp(a.y, b.y, p) - Math.sin(p * Math.PI) * Math.max(40, dist * .32);
        press = 0;
      } else { fx = a.x; fy = a.y; press = 1 - seg(t, a.beat + .08, a.beat + .3) * .6; }
    } else {
      const p = seg(t, beats[0] - .5, beats[0]);
      fx = B_DOTS[0].x - 90 * (1 - p); fy = B_DOTS[0].y - Math.sin(p * Math.PI) * 60 - 80 * (1 - p); press = p > .95 ? 1 : 0;
    }
    finger(ctx, fx + 4, fy + 4, press, appear);
    cue(ctx, t, { t0: 128.86, t1: 136.3, s: '用你的手指頭，從一個點跳到下一個點，一邊說「喔！」。', x: 80, y: 110, align: 'left', size: 44 });
    shout(ctx, t, 176.14, '哇！', 1500, 470, 120, { life: 1.2, rot: -.06 });
    cue(ctx, t, { t0: 177.35, t1: 178.2, s: '真厲害！', x: 1700, y: 1000, size: 60 });
  },
});

// ---------- C1: roaring contest (page 24) ----------
function buildChain(t0, t1, from, to, bend, seed, color) {
  const out = []; let acc = 0, s = 0; const R = rng(seed);
  for (let t = t0; t < t1; t += 1 / 30) {
    const e = env(t); acc += e;
    if (acc > 2.6 && e > .25) {
      acc = 0; const r = 12 + e * 70;
      out.push({ t, r, s, seed: Math.floor(R() * 1e6) });
      s += r * .9 + 14;
    }
  }
  const total = s || 1;
  for (const c of out) {
    const u = c.s / total;
    c.x = lerp(from[0], to[0], u) + Math.sin(u * Math.PI) * bend[0];
    c.y = lerp(from[1], to[1], u) + Math.sin(u * Math.PI) * bend[1];
    c.color = color;
  }
  return out;
}
let C1chains = null;
function creature(ctx, t, x, y, r, color, seed, face, open, legs) {
  dot(ctx, x, y, r, color, seed);
  // zig-zag mouth bitten out of the disc
  const ang = .38 + open * .32, m = 1 + Math.floor(5);
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.fillStyle = C.paper; ctx.beginPath(); ctx.moveTo(r * .05, 0);
  const tip = r * 1.12, steps = 5;
  for (let i = 0; i <= steps; i++) { const a = -ang + (i / steps) * ang; ctx.lineTo(Math.cos(a) * (i % 2 ? r * .62 : tip), Math.sin(a) * (i % 2 ? r * .62 : tip)); }
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * ang; ctx.lineTo(Math.cos(a) * (i % 2 ? r * .62 : tip), Math.sin(a) * (i % 2 ? r * .62 : tip)); }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [lx, ly] of legs) { ctx.beginPath(); ctx.moveTo(x + lx * r, y + ly * r); ctx.lineTo(x + lx * r * 1.25 - 8 * face, y + ly * r * 1.32); ctx.stroke(); }
  ctx.restore();
}
SCENES.push({
  id: 'C1', t0: 457.4, t1: 485.4, bg: 'paper',
  draw(ctx, t) {
    if (!C1chains) C1chains = [
      ...buildChain(470.4, 476.6, [520, 500], [1030, 300], [0, -60], 7, C.blue),
      ...buildChain(476.6, 481.2, [1420, 640], [1010, 330], [0, -40], 9, C.red),
    ];
    // grass
    const Rg = rng(41);
    ctx.save(); ctx.strokeStyle = C.blue; ctx.lineCap = 'round';
    for (let i = 0; i < 64; i++) {
      const x = 30 + i * 29 + Rg() * 12, h = 70 + Rg() * 110, tb = 457.8 + Rg() * 2.2, p = E.out(seg(t, tb, tb + .5));
      ctx.lineWidth = 3 + Rg() * 3; ctx.beginPath(); ctx.moveTo(x, 1075); ctx.quadraticCurveTo(x + (Rg() - .5) * 20, 1075 - h * .5 * p, x + (Rg() - .5) * 24, 1075 - h * p); ctx.stroke();
    }
    ctx.restore();
    const blueOpen = t > 470 && t < 477 ? env(t) : 0, redOpen = t > 476.4 && t < 481.4 ? env(t) : 0;
    const pin = E.back(seg(t, 459.5, 460.2)), pin2 = E.back(seg(t, 460.0, 460.7));
    ctx.save(); ctx.translate(330, 560); ctx.scale(pin, pin); ctx.translate(-330, -560);
    creature(ctx, t, 330, 560, 150 * (1 + blueOpen * .05), C.blue, 801, 1, blueOpen, [[-.5, .85], [-.1, .98], [.3, .92]]);
    ctx.restore();
    ctx.save(); ctx.translate(1600, 650); ctx.scale(pin2, pin2); ctx.translate(-1600, -650);
    creature(ctx, t, 1600, 650, 125 * (1 + redOpen * .05), C.red, 802, -1, redOpen, [[-.3, .92], [.1, .98], [.5, .85]]);
    ctx.restore();
    HITS.push({ x: 330, y: 560, r: 150, color: C.blue }, { x: 1600, y: 650, r: 125, color: C.red });
    for (const c of C1chains) {
      const p = seg(t, c.t, c.t + .18); if (p <= 0) continue;
      scribble(ctx, c.x, c.y, c.r * E.back(p), c.color, c.seed);
    }
    // contestant names
    const nb = seg(t, 465.0, 465.4), nr = seg(t, 466.5, 466.9);
    if (nb) { txt(ctx, '喔——', 250, 340, 64, { alpha: nb }); }
    if (nr) { txt(ctx, '啊——', 1560, 450, 64, { alpha: nr }); }
    cue(ctx, t, { t0: 457.8, t1: 461.8, s: '注意喔！動物們的吼叫比賽，你準備好了嗎？', x: 80, y: 90, align: 'left', size: 44 });
    cue(ctx, t, { t0: 467.5, t1: 469.0, s: '預備，開始！', x: 80, y: 155, align: 'left', size: 52 });
    shout(ctx, t, 482.2, '真是可愛極了！', GX, 1000, 52, { life: 2.6 });
  },
});

// ---------- C2: the quarrel — brush strokes painted by the shouting (page 25) ----------
const FIGHT = [492.3, 499.8];
const C2_STROKES = [
  { id: 'b1', c: C.blue, w: 34, ctrl: [[330, 880], [600, 700], [980, 560], [1350, 420], [1560, 360]] },
  { id: 'r1', c: C.red, w: 30, ctrl: [[1400, 760], [1000, 640], [420, 520], [260, 330], [620, 230], [1150, 330], [1260, 520], [820, 640], [380, 540], [500, 300], [900, 250]] },
  { id: 'b2', c: '#2f78c8', w: 46, ctrl: [[360, 850], [700, 640], [1100, 500], [1500, 380], [1700, 330]] },
  { id: 'r2', c: C.red, w: 22, ctrl: [[1380, 700], [900, 720], [520, 600], [470, 420], [800, 330], [1200, 420], [1100, 600], [700, 560], [640, 420]] },
  { id: 'b3', c: C.blue, w: 18, ctrl: [[420, 820], [760, 600], [1200, 430], [1650, 300], [1780, 250]] },
  { id: 'r3', c: '#e04030', w: 26, ctrl: [[1420, 730], [1150, 780], [760, 760], [520, 680], [600, 560], [980, 520], [1280, 600], [1220, 720]] },
];
let fightCum = null;
function fightProgress(t) {
  if (!fightCum) {
    fightCum = []; let s = 0;
    for (let x = FIGHT[0]; x <= FIGHT[1] + .01; x += 1 / 60) { s += Math.pow(env(x), 1.5); fightCum.push(s); }
  }
  const i = Math.floor((t - FIGHT[0]) * 60);
  if (i < 0) return 0;
  return clamp(fightCum[Math.min(i, fightCum.length - 1)] / fightCum[fightCum.length - 1]);
}
const C2_POPS = [[492.6, '喔喔喔！', 300, 760, C.blue], [493.4, '啊！', 1480, 600, C.red], [494.3, '喔！', 520, 360, C.blue], [495.2, '啊啊啊！', 1320, 870, C.red], [496.2, '喔喔！', 260, 640, C.blue], [497.0, '啊！', 1580, 420, C.red], [497.9, '喔喔喔！', 640, 880, C.blue], [498.8, '啊啊！', 1240, 260, C.red]];
SCENES.push({
  id: 'C2', t0: 485.4, t1: 503.4, bg: 'paper',
  draw(ctx, t) {
    const P = fightProgress(t), n = C2_STROKES.length;
    C2_STROKES.forEach((s, i) => {
      const st = prepStroke(s.id, s.ctrl, s.w, i * 17 + 3);
      const p = clamp(P * n - i * .75);
      brush(ctx, st, s.c, p);
      if (p > 0 && p < 1) {
        // splatter flicked off the brush head
        const R = rng(i * 31 + Math.floor(t * 12)), h = strokeHead(st, p);
        for (let k = 0; k < 3; k++) dot(ctx, h[0] + (R() - .5) * 120, h[1] + (R() - .5) * 120, 3 + R() * 9, s.c, 900 + i * 10 + k);
      }
    });
    // permanent splatter drops
    const Rs = rng(77);
    for (let k = 0; k < 40; k++) {
      const tb = FIGHT[0] + Rs() * 7.4, x = 200 + Rs() * 1500, y = 160 + Rs() * 760, r = 3 + Rs() * 14, c = Rs() < .5 ? C.red : C.blue;
      popDot(ctx, t, tb, x, y, r, c, 1000 + k);
    }
    const sh = t > FIGHT[0] && t < FIGHT[1] ? env(t) * 14 : 0;
    popDot(ctx, t, 485.8, 300 + Math.sin(t * 40) * sh, 880 + Math.cos(t * 33) * sh, 90, C.blue, 1101);
    popDot(ctx, t, 486.1, 1420 + Math.cos(t * 37) * sh, 760 + Math.sin(t * 29) * sh, 100, C.red, 1102);
    HITS.push({ x: 300, y: 880, r: 90, color: C.blue }, { x: 1420, y: 760, r: 100, color: C.red });
    for (const [tb, s, x, y, c] of C2_POPS) shout(ctx, t, tb, s, x, y, 70, { life: 1.4, rot: (x > GX ? .1 : -.1) });
    cue(ctx, t, { t0: 485.6, t1: 489.4, s: '哎呀！這個「喔」跟「啊」吵架了！', x: 80, y: 90, align: 'left', size: 46 });
    cue(ctx, t, { t0: 489.8, t1: 492.2, s: '吵架的時候，會發出什麼聲音呢？', x: 80, y: 155, align: 'left', size: 46 });
    cue(ctx, t, { t0: 500.1, t1: 502.9, s: '不錯嘛……真的有點吵呢！', x: 1840, y: 1010, align: 'right', size: 44 });
  },
});

// ---------- C3: making up — red and blue overlap into purple (page 26) ----------
SCENES.push({
  id: 'C3', t0: 503.4, t1: 515.0, bg: 'blue',
  draw(ctx, t) {
    const L = { x: 760, y: 560, r: 290 };
    const meet = E.inOut(seg(t, 505.4, 509.0));
    const Rr = { x: lerp(1560, 1200, meet), y: 560, r: 285 };
    const breathe = 1 + Math.sin(t * 2.2) * .006;
    // red disc
    dot(ctx, Rr.x, Rr.y, Rr.r * breathe * E.back(seg(t, 503.9, 504.5)), '#ea4a24', 1201);
    // purple where they overlap
    const d = Math.hypot(Rr.x - L.x, Rr.y - L.y);
    if (d < L.r + Rr.r) {
      ctx.save();
      ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, 7); ctx.clip();
      ctx.beginPath(); ctx.arc(Rr.x, Rr.y, Rr.r * breathe, 0, 7); ctx.clip();
      ctx.fillStyle = C.purple; ctx.globalAlpha = .92; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = .25; ctx.drawImage(BLUEPAGE, 0, 0);
      ctx.restore();
    }
    // white outline of the blue friend
    const op = E.out(seg(t, 503.6, 504.6));
    ctx.save(); ctx.strokeStyle = C.white; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(L.x, L.y, L.r * breathe, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * op); ctx.stroke(); ctx.restore();
    HITS.push({ x: L.x, y: L.y, r: L.r, color: C.blue }, { x: Rr.x, y: Rr.y, r: Rr.r, color: C.red });
    // closed, content eye on the overlap (appears on the soft 喔…啊)
    const ea = seg(t, 509.6, 510.4);
    if (ea > 0) {
      const ex = (L.x + L.r + Rr.x - Rr.r) / 2, ey = 470;
      ctx.save(); ctx.globalAlpha = ea; ctx.strokeStyle = C.white; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey - 30, 52, .35, Math.PI - .35); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = .5 + i / 5 * (Math.PI - 1); const x0 = ex + Math.cos(a) * 52, y0 = ey - 30 + Math.sin(a) * 52; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(a) * 20, y0 + Math.sin(a) * 20); ctx.stroke(); }
      ctx.restore();
    }
    cue(ctx, t, { t0: 504.4, t1: 506.1, s: '讓他們和好吧！', x: 80, y: 420, align: 'left', size: 50, color: C.white });
    cue(ctx, t, { t0: 506.16, t1: 509.0, s: '用最溫柔的聲音說', x: 80, y: 500, align: 'left', size: 44, color: C.white });
    cue(ctx, t, { t0: 509.04, t1: 511.5, s: '「喔！」和「啊！」，好嗎？', x: 80, y: 565, align: 'left', size: 44, color: C.white });
  },
});

// ================= compositor =================
const FLIP = .9;
let SCRATCH = [];
function sceneAt(t) { let i = SCENES.findIndex(s => t >= s.t0 && t < s.t1); return i; }
function paintScene(ctx, sc, t) {
  sc.bg === 'blue' ? blueBg(ctx) : paperBg(ctx);
  sc.draw(ctx, t);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .10; ctx.drawImage(GRAIN, 0, 0); ctx.restore();
  gutter(ctx, sc.bg === 'blue');
}
// page turn: the right page of the old spread swings over the gutter
function renderAt(ctx, t, live = []) {
  HITS.length = 0;
  const i = sceneAt(t);
  if (i < 0) { paperBg(ctx); gutter(ctx); return; }
  const sc = SCENES[i], prev = SCENES[i - 1];
  const contiguous = prev && Math.abs(prev.t1 - sc.t0) < .01;
  if (contiguous && t < sc.t0 + FLIP) {
    if (!SCRATCH.length) SCRATCH = [mk(W, H), mk(W, H)];
    const [A, B] = SCRATCH, a = A.getContext('2d'), b = B.getContext('2d');
    paintScene(a, prev, sc.t0 - .001);
    HITS.length = 0;
    paintScene(b, sc, t);
    const p = E.inOut((t - sc.t0) / FLIP);
    ctx.drawImage(A, 0, 0, GX, H, 0, 0, GX, H);
    ctx.drawImage(B, GX, 0, GX, H, GX, 0, GX, H);
    if (p < .5) {
      const k = Math.cos(p * Math.PI);
      ctx.save(); ctx.translate(GX, 0); ctx.scale(k, 1);
      ctx.drawImage(A, GX, 0, GX, H, 0, 0, GX, H);
      ctx.fillStyle = `rgba(30,20,10,${(1 - k) * .35})`; ctx.fillRect(0, 0, GX, H);
      ctx.restore();
      ctx.fillStyle = `rgba(30,20,10,${(1 - k) * .25})`; ctx.fillRect(GX, 0, GX * (1 - k) * .6, H);
    } else {
      const k = -Math.cos(p * Math.PI);
      ctx.save(); ctx.translate(GX, 0); ctx.scale(-k, 1);
      ctx.drawImage(B, 0, 0, GX, H, 0, 0, GX, H);
      ctx.fillStyle = `rgba(30,20,10,${(1 - k) * .35})`; ctx.fillRect(0, 0, GX, H);
      ctx.restore();
    }
  } else {
    paintScene(ctx, sc, t);
  }
  // live interaction: taps make the dot sing (ripple + 喔/啊)
  const now = performance.now() / 1000;
  for (const L of live) {
    const p = (now - L.at) / .9; if (p > 1) continue;
    ripple(ctx, p * .7, 0, L.x, L.y, L.r, L.color);
    shout(ctx, p * 1.1, 0, L.color === C.red ? '啊！' : '喔！', L.x, L.y - L.r - 50, Math.max(48, Math.min(160, L.r * .7)), { color: L.color === C.blue && L.r > 200 ? C.white : C.ink });
  }
}

// trial segments (OS seconds)
const SEGMENTS = {
  A: { t0: 0.0, t1: 62.6, name: '開場：一顆藍點點（小聲／大聲）' },
  B: { t0: 127.5, t1: 179.6, name: '跳點點：越來越快' },
  C: { t0: 457.4, t1: 515.0, name: '吼叫比賽 → 吵架 → 和好' },
};
window.BOOK = { W, H, SCENES, SEGMENTS, HITS, renderAt, buildPaper, C };
