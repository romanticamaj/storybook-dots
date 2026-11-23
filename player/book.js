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
const FONT = '"ChenYuluoyan 2.0 Thin", "Microsoft JhengHei", sans-serif';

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
  ctx.font = `400 ${size}px ${FONT}`;
  ctx.fillStyle = o.color || C.ink; ctx.textBaseline = 'middle';
  ctx.globalAlpha *= (o.alpha ?? 1);
  const chars = [...s], ws = chars.map(ch => ctx.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0);
  let cx = o.align === 'center' ? x - tw / 2 : o.align === 'right' ? x - tw : x;
  const rev = o.reveal ?? chars.length;
  chars.forEach((ch, i) => {
    const k = clamp(rev - i);
    if (k > 0) {
      ctx.save(); ctx.globalAlpha *= k; const yy = y + (1 - k) * size * .25;
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1 + size * (o.bold ?? .016); ctx.lineJoin = 'round';
      ctx.strokeText(ch, cx, yy); ctx.fillText(ch, cx, yy); ctx.restore();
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


// ---------- v2 helpers (swap in premium versions from lab/style.js) ----------
function grain(ctx) { ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .10; ctx.drawImage(GRAIN, 0, 0); ctx.restore(); }
// the press of a (child's) finger shown on the dot itself: dent shadow + ripple
function press(ctx, t, x, y, r, tb, loop = false) {
  const p = loop ? ((t - tb) % 1.1) / 1.1 : (t - tb) / .8;
  if (t < tb || p < 0 || p > 1) return;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * .6);
  g.addColorStop(0, `rgba(0,0,0,${.22 * (1 - p)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * .6, 0, 7); ctx.fill();
  ctx.restore();
  ripple(ctx, p * .7, 0, x, y, r, C.ink);
}
function stroke(ctx, id, ctrl, w, seed, color, p) {
  const st = prepStroke(id, ctrl, w, seed);
  brush(ctx, st, color, p);
  if (p > 0 && p < 1) {
    const R = rng(seed * 31 + Math.floor(p * 400)), h = strokeHead(st, p);
    for (let k = 0; k < 3; k++) dot(ctx, h[0] + (R() - .5) * 120, h[1] + (R() - .5) * 120, 3 + R() * 9, color, 900 + seed + k);
  }
}


// ---------- premium paint kit (lab/style.js by the art-direction pass) ----------
// These redefinitions override the procedural v1 helpers above (later declarations win).
if (window.STYLE) Object.assign(C, { blue: STYLE.PAL.blue, red: STYLE.PAL.red, yellow: STYLE.PAL.yellow, paper: STYLE.PAL.paper, ink: STYLE.PAL.ink, purple: STYLE.PAL.purple, white: STYLE.PAL.white });
function paperBg(ctx) { STYLE.paintBackground(ctx, 'paper'); }
function blueBg(ctx) { STYLE.paintBackground(ctx, 'blue'); }
function grain(ctx) { STYLE.paintFinish(ctx); }
function dot(ctx, x, y, r, color, seed, o = {}) {
  const sq = o.sx != null ? (o.sx - 1) : 0;
  STYLE.paintDot(ctx, x, y, r, color, seed, { squash: sq, alpha: o.alpha ?? 1, rot: o.rot || 0, press: o.press || 0 });
}
function strHash(s) { let h = 7; for (const ch of s) h = (h * 31 + ch.codePointAt(0)) | 0; return Math.abs(h); }
function txt(ctx, s, x, y, size, o = {}) {
  return STYLE.paintText(ctx, s, x, y, size, { color: o.color, align: o.align || 'left', reveal: o.reveal, alpha: o.alpha ?? 1, seed: strHash(s) % 997 });
}
function press(ctx, t, x, y, r, tb, loop = false, o = {}) {
  if (t < tb) return;
  const b = loop ? tb + Math.floor((t - tb) / 1.1) * 1.1 : tb;
  STYLE.paintPress(ctx, x, y, r, t, b, { color: o.color || C.blue, loud: o.loud ?? .35, rings: o.rings ?? 2 });
}
function scribble(ctx, x, y, r, color, seed, progress = 1) { STYLE.paintScribbleRing(ctx, x, y, r, color, seed, progress); }
function stroke(ctx, id, ctrl, w, seed, color, p, dry = .5) {
  const head = STYLE.paintStroke(ctx, ctrl, w, color, seed, p, { dry });
  if (head && p < 1) STYLE.paintSplatter(ctx, ctrl[0][0] * .3 + head[0] * .7, ctrl[0][1] * .3 + head[1] * .7, 300, color, seed * 7, p, { n: 9 });
}

// ================= SCENES (v2: full-frame, camera follows the active element) =================
// scene = { t0, t1, bg, cam(t) -> {x,y,z}, draw(ctx,t) world-space, text(ctx,t) screen-space }
const SCENES = [];
const HITS = [];
// smooth camera through keyframes [[t,x,y,z],...]
function camKeys(keys) {
  return t => {
    if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], z: keys[0][3] };
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t <= b[0]) { const p = E.inOut(seg(t, a[0], b[0])); return { x: lerp(a[1], b[1], p), y: lerp(a[2], b[2], p), z: lerp(a[3], b[3], p) }; }
    }
    const k = keys[keys.length - 1]; return { x: k[1], y: k[2], z: k[3] };
  };
}
const HOLD = (t, x, y, z) => [t, x, y, z];
// fade an element in at a, out at b
const vis = (t, a, b, f = .35) => seg(t, a - f, a) * (1 - seg(t, b, b + f));

// ---------- A1: cover ----------
SCENES.push({
  id: 'A1', t0: 0, t1: 11.5, bg: 'blue',
  cam: camKeys([HOLD(0, 960, 540, 1.12), HOLD(7.6, 960, 540, 1.0)]),
  draw(ctx, t) {
    ctx.save(); ctx.globalAlpha = seg(t, .2, 1.2);
    ctx.strokeStyle = C.yellow; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(230, 210, 110, 1.1, 5.3); ctx.stroke();
    ctx.restore();
    popDot(ctx, t, .9, 1640, 190, 120, C.yellow, 5);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; popDot(ctx, t, 1.2 + i * .04, 1640 + Math.cos(a) * 158, 190 + Math.sin(a) * 158, 10, C.yellow, 40 + i); }
    popDot(ctx, t, 1.5, 1830, 940, 300, C.red, 6);
    const trail = [[330, 900, 22, C.red], [420, 935, 16, C.yellow], [500, 955, 26, '#6f8fd6'], [590, 960, 14, C.red], [670, 950, 20, C.yellow], [760, 930, 30, C.red], [860, 900, 18, '#6f8fd6'], [950, 870, 24, C.yellow], [1040, 840, 16, C.red]];
    trail.forEach(([x, y, r, c], i) => popDot(ctx, t, 1.0 + i * .38, x, y, r, c, 60 + i, [7.76 + i * .1]));
    ctx.save(); ctx.globalAlpha = seg(t, 2, 3) * .9; ctx.strokeStyle = C.white; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(120, 640); ctx.lineTo(120 + 1500 * E.out(seg(t, 2, 3.5)), 640 - 330 * E.out(seg(t, 2, 3.5))); ctx.stroke();
    ctx.beginPath(); ctx.arc(860, 520, 250, Math.PI * 1.05, Math.PI * 1.05 + Math.PI * .95 * E.out(seg(t, 2.4, 4))); ctx.stroke();
    ctx.restore();
    const title = [['點', 4.72, 640, 470, 170], ['點', 6.08, 800, 445, 190], ['玩', 6.56, 960, 400, 160], ['聲', 6.90, 1110, 380, 170], ['音', 7.26, 1260, 300, 170]];
    title.forEach(([ch, tb, x, y, s], i) => {
      const p = seg(t, tb - .05, tb + .4); if (p <= 0) return;
      const sq = bump(t, tb + .02) * .12;
      ctx.save(); ctx.translate(x, y); ctx.rotate((i - 2) * -.06); ctx.scale(E.back(p) * (1 + sq), E.back(p) * (1 - sq));
      txt(ctx, ch, 0, 0, s, { align: 'center', color: C.white });
      ctx.restore();
    });
    const Rc = rng(21), cols = [C.red, C.yellow, '#3d69c9'];
    for (let i = 0; i < 90; i++) {
      const x = 60 + Rc() * 1800, y = 60 + Rc() * 960, r = 20 + Rc() * 14, c = cols[i % 3], tb = 8.0 + Rc() * 3.0;
      popDot(ctx, t, tb, x, y, r, c, 200 + i, [], { alpha: .95 });
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: .84, t1: 7.6, s: '嗨，小朋友！你現在拿的書是《點點玩聲音》', x: GX, y: 1000, size: 58, color: C.white, out: 9.6 });
  },
});

// ---------- A2: one blue dot, centred — small / big ----------
const A2 = { x: 960, y: 470 };
SCENES.push({
  id: 'A2', t0: 11.5, t1: 45.6, bg: 'paper',
  // push in on the little dot, pull back as it grows huge
  cam: camKeys([HOLD(11.5, 960, 500, 1.35), HOLD(24.0, 960, 480, 1.5), HOLD(31.0, 960, 480, 1.5), HOLD(33.6, 960, 470, 2.1), HOLD(37.0, 960, 470, 2.1), HOLD(41.8, 960, 500, 1.0)]),
  draw(ctx, t) {
    let r = 80;
    r = lerp(r, 40, E.inOut(seg(t, 33.0, 33.9)));
    r = lerp(r, 380, E.back(seg(t, 42.1, 43.0)));
    r *= 1 + env(t) * (r > 200 ? .025 : .08);
    const hits = [24.96, 35.72, 44.64];
    const shake = t > 44.6 && t < 45.4 ? Math.sin(t * 90) * 14 * (1 - seg(t, 44.6, 45.4)) : 0;
    ctx.save(); ctx.translate(shake, shake * .4);
    popDot(ctx, t, 11.9, A2.x, A2.y, r, C.blue, 1, hits);
    HITS.push({ x: A2.x, y: A2.y, r, color: C.blue });
    press(ctx, t, A2.x, A2.y, r, 22.3);
    press(ctx, t, A2.x, A2.y, r, 33.45);
    press(ctx, t, A2.x, A2.y, r, 42.4);
    press(ctx, t, A2.x, A2.y, r, 44.64, false, { loud: 1, rings: 3 });
    STYLE.paintSplatter(ctx, A2.x, A2.y, r * 1.6, C.blue, 5, seg(t, 44.64, 44.96), { n: 16 });
    shout(ctx, t, 24.96, '喔！', A2.x, A2.y - 175, 96, { rot: -.08 });
    shout(ctx, t, 35.72, '喔！', A2.x, A2.y - 85, 34, { rot: .06, color: '#55524d' });
    shout(ctx, t, 44.64, '喔！', A2.x - 20, A2.y - 30, 300, { rot: -.05, color: C.white, life: 1.4 });
    ctx.restore();
  },
  text(ctx, t) {
    const y = 985, c = o => cue(ctx, t, { size: 56, x: GX, y, ...o });
    c({ t0: 11.44, t1: 17.5, s: '嗨，想一起玩嗎？', out: 17.7 });
    c({ t0: 17.86, t1: 25.0, s: '現在，用手指按著藍色點點，然後說「喔！」', out: 26.6 });
    c({ t0: 26.88, t1: 35.8, s: '再用手指按著小點點，小聲的說「喔！」', out: 37.0 });
    c({ t0: 39.82, t1: 44.7, s: '接下來，按著這個大點點，大聲的說「喔！」', out: 45.4 });
  },
});

// ---------- A3: chant — the camera walks along the row ----------
const A3dots = [[260, 30], [430, 30], [640, 62], [850, 30], [1020, 30], [1240, 60], [1450, 30], [1620, 30], [1840, 62]];
const A3beats = [53.02, 54.64, 55.36, 56.08, 57.42, 58.12, 59.15];
SCENES.push({
  id: 'A3', t0: 45.6, t1: 62.6, bg: 'paper',
  cam: camKeys([HOLD(45.6, 1050, 540, 1.0), HOLD(51.0, 1050, 540, 1.0), HOLD(52.8, 450, 530, 1.7), HOLD(55.4, 640, 530, 1.7), HOLD(56.2, 850, 530, 1.7), HOLD(57.5, 1030, 530, 1.7), HOLD(58.3, 1240, 530, 1.7), HOLD(59.3, 1450, 530, 1.7), HOLD(60.6, 1550, 540, 1.9)]),
  draw(ctx, t) {
    A3dots.forEach(([x, r], i) => {
      const hb = A3beats[i];
      const lift = hb ? -Math.max(0, bump(t, hb, .5)) * 26 : 0;
      // the dot being chanted is solid; the others wait quietly
      const active = hb && t > hb - .4 && t < hb + .9;
      const a = t < 51 ? 1 : active ? 1 : .28;
      popDot(ctx, t, 46.0 + i * .12, x, 540 + lift, r * (active ? 1.08 : 1), C.blue, 300 + i, hb ? [hb] : [], { alpha: a });
      HITS.push({ x, y: 540, r, color: C.blue });
      if (hb) shout(ctx, t, hb, '喔！', x, 540 - r - 60, r > 40 ? 90 : 62, { rot: (i % 2 ? .07 : -.07) });
    });
    press(ctx, t, A3dots[7][0], 540, 30, 60.6, true);
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 45.7, t1: 49.6, s: '還要繼續玩嗎？', x: GX, y: 985, size: 56, out: 49.7 });
    cue(ctx, t, { t0: 49.76, t1: 53.0, s: '請你跟著點點一起說：喔！喔！喔！', x: GX, y: 985, size: 56, out: 59.9 });
    cue(ctx, t, { t0: 60.3, t1: 61.0, s: '換你！', x: GX, y: 985, size: 72 });
  },
});

// ---------- B1: one row at a time, faster and faster ----------
const B_ROWS = [
  { sp: 360, label: '不要太快', lt: 127.5, end: 153.3, beats: [142.67, 144.68, 147.80, 149.98, 152.05] },
  { sp: 300, label: '加快一點點', lt: 153.3, end: 164.7, beats: [156.84, 158.47, 160.09, 161.72, 163.06] },
  { sp: 230, label: '再快一點點', lt: 164.7, end: 172.8, beats: [167.50, 168.34, 169.39, 170.37, 171.40] },
  { sp: 118, label: '超級快！', lt: 172.8, end: 179.6, beats: [174.67, 174.88, 175.06, 175.23, 175.44] },
];
const B_DOTS = [];
B_ROWS.forEach((row, ri) => {
  const x0 = GX - row.sp * 2;
  row.beats.forEach((b, i) => B_DOTS.push({ x: x0 + i * row.sp, r: 52, beat: b, ri, i }));
});
SCENES.push({
  id: 'B1', t0: 127.5, t1: 179.6, bg: 'paper',
  cam: camKeys([HOLD(127.5, 960, 540, 1.0), HOLD(172.6, 960, 540, 1.0), HOLD(174.3, 960, 540, 1.35), HOLD(176.0, 960, 540, 1.35), HOLD(177.2, 960, 540, 1.0)]),
  draw(ctx, t) {
    const Y = 560;
    B_ROWS.forEach((row, ri) => {
      // each row slides up into place, then leaves upward when the next one arrives
      const inP = E.out(seg(t, row.lt, row.lt + .7)), outP = E.inOut(seg(t, row.end - .1, row.end + .6));
      const a = (ri === 0 ? seg(t, 128.6, 129.2) : inP) * (1 - outP);
      if (a <= 0) return;
      const dy = (1 - inP) * 260 - outP * 260;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(0, dy);
      const p = ri === 0 ? E.inOut(seg(t, 129.0, 131.0)) : 1;
      ctx.strokeStyle = C.blue; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(120, Y + 2); ctx.lineTo(120 + (W - 240) * p, Y + 2); ctx.stroke();
      const wow = 176.1;
      B_DOTS.filter(d => d.ri === ri).forEach((d, k) => {
        const jig = t > wow ? Math.sin((t - wow) * 18 + k) * 8 * (1 - seg(t, wow, wow + 2.5)) : 0;
        const tb = ri === 0 ? 131.0 + k * .35 : row.lt + .2 + k * .06;
        popDot(ctx, t, tb, d.x, Y + jig, d.r, C.blue, 500 + ri * 10 + k, [d.beat]);
        HITS.push({ x: d.x, y: Y + dy, r: d.r, color: C.blue });
        press(ctx, t, d.x, Y, d.r, d.beat);
        shout(ctx, t, d.beat, '喔！', d.x, Y - 120, ri === 3 ? 58 : 74, { rot: (k % 2 ? .08 : -.08), life: ri === 3 ? .55 : 1.0 });
      });
      ctx.restore();
    });
    shout(ctx, t, 176.14, '哇！', 960, 330, 150, { life: 1.2, rot: -.06 });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 128.86, t1: 136.3, s: '用你的手指頭，從一個點跳到下一個點', x: GX, y: 150, size: 54, out: 138.6 });
    cue(ctx, t, { t0: 133.9, t1: 136.3, s: '一邊說「喔！」', x: GX, y: 225, size: 54, out: 138.6 });
    B_ROWS.forEach(row => cue(ctx, t, { t0: row.lt === 127.5 ? 139.1 : row.lt + .2, t1: (row.lt === 127.5 ? 139.1 : row.lt + .2) + .9, s: row.label, x: GX, y: 230, size: 84, out: row.end - .2 }));
    cue(ctx, t, { t0: 177.35, t1: 178.2, s: '真厲害！', x: GX, y: 900, size: 96 });
  },
});

// ---------- C1: roaring contest — camera on whoever is roaring ----------
function buildChain(t0, t1, from, to, bend, seed, color) {
  const out = []; let acc = 0, s = 0; const R = rng(seed);
  for (let t = t0; t < t1; t += 1 / 30) {
    const e = env(t); acc += e;
    if (acc > 2.6 && e > .25) { acc = 0; const r = 12 + e * 70; out.push({ t, r, s, seed: Math.floor(R() * 1e6) }); s += r * .9 + 14; }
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
  const ang = .38 + open * .32;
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
  cam: camKeys([HOLD(457.4, 960, 560, 1.0), HOLD(464.4, 960, 560, 1.0), HOLD(465.4, 480, 560, 1.5), HOLD(466.2, 480, 560, 1.5), HOLD(466.9, 1440, 600, 1.5), HOLD(467.4, 1440, 600, 1.5), HOLD(468.6, 960, 560, 1.0), HOLD(470.0, 960, 560, 1.0), HOLD(471.0, 640, 470, 1.4), HOLD(476.0, 780, 430, 1.4), HOLD(477.0, 1300, 520, 1.4), HOLD(480.6, 1180, 480, 1.4), HOLD(481.8, 960, 540, 1.0)]),
  draw(ctx, t) {
    if (!C1chains) C1chains = [
      ...buildChain(470.4, 476.6, [520, 500], [1030, 300], [0, -60], 7, C.blue),
      ...buildChain(476.6, 481.2, [1420, 640], [1010, 330], [0, -40], 9, C.red),
    ];
    const Rg = rng(41);
    ctx.save(); ctx.strokeStyle = C.blue; ctx.lineCap = 'round';
    for (let i = 0; i < 64; i++) {
      const x = 30 + i * 29 + Rg() * 12, h = 70 + Rg() * 110, tb = 457.8 + Rg() * 2.2, p = E.out(seg(t, tb, tb + .5));
      ctx.lineWidth = 3 + Rg() * 3; ctx.beginPath(); ctx.moveTo(x, 1075); ctx.quadraticCurveTo(x + (Rg() - .5) * 20, 1075 - h * .5 * p, x + (Rg() - .5) * 24, 1075 - h * p); ctx.stroke();
    }
    ctx.restore();
    const blueOpen = t > 470 && t < 477 ? env(t) : 0, redOpen = t > 476.4 && t < 481.4 ? env(t) : 0;
    // the one not roaring steps back (fades) so the eye stays on the roarer
    const blueA = t > 476.8 && t < 481.2 ? .35 : 1, redA = t > 470.2 && t < 476.6 ? .35 : 1;
    const pin = E.back(seg(t, 459.5, 460.2)), pin2 = E.back(seg(t, 460.0, 460.7));
    ctx.save(); ctx.globalAlpha = blueA; ctx.translate(330, 560); ctx.scale(pin, pin); ctx.translate(-330, -560);
    creature(ctx, t, 330, 560, 150 * (1 + blueOpen * .05), C.blue, 801, 1, blueOpen, [[-.5, .85], [-.1, .98], [.3, .92]]);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = redA; ctx.translate(1600, 650); ctx.scale(pin2, pin2); ctx.translate(-1600, -650);
    creature(ctx, t, 1600, 650, 125 * (1 + redOpen * .05), C.red, 802, -1, redOpen, [[-.3, .92], [.1, .98], [.5, .85]]);
    ctx.restore();
    HITS.push({ x: 330, y: 560, r: 150, color: C.blue }, { x: 1600, y: 650, r: 125, color: C.red });
    for (const c of C1chains) {
      const p = seg(t, c.t, c.t + .5); if (p <= 0) continue;
      scribble(ctx, c.x, c.y, c.r, c.color, c.seed, p);
    }
    const nb = seg(t, 465.0, 465.4), nr = seg(t, 466.5, 466.9);
    if (nb) txt(ctx, '喔——', 250, 340, 72, { alpha: nb });
    if (nr) txt(ctx, '啊——', 1560, 450, 72, { alpha: nr });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 457.8, t1: 461.8, s: '注意喔！動物們的吼叫比賽，你準備好了嗎？', x: GX, y: 120, size: 54, out: 464.3 });
    cue(ctx, t, { t0: 467.5, t1: 469.0, s: '預備，開始！', x: GX, y: 120, size: 72, out: 470.6 });
    cue(ctx, t, { t0: 482.2, t1: 483.5, s: '真是可愛極了！', x: GX, y: 980, size: 60 });
  },
});

// ---------- C2: the quarrel ----------
const FIGHT = [492.3, 499.8];
const C2_STROKES = [
  { id: 'b1', c: C.blue, w: 74, s: 11, dry: .75, ctrl: [[330, 850], [560, 690], [900, 520], [1280, 400], [1640, 330], [1830, 318]] },
  { id: 'r1', c: C.red, w: 46, s: 21, dry: .35, ctrl: [[1380, 800], [1120, 720], [760, 610], [420, 500], [300, 370], [480, 250], [860, 215], [1180, 300], [1280, 450], [1080, 590], [700, 640], [380, 560], [330, 420], [560, 320], [900, 300], [1120, 380], [1090, 500], [840, 540]] },
  { id: 'b2', c: '#1f5fc4', w: 56, s: 12, dry: .9, ctrl: [[620, 760], [900, 610], [1250, 500], [1560, 470], [1790, 500]] },
  { id: 'r2', c: C.red, w: 34, s: 22, dry: .55, ctrl: [[1340, 760], [1000, 760], [640, 700], [470, 600], [560, 470], [860, 410], [1150, 470], [1230, 600], [1010, 690], [720, 660]] },
  { id: 'b3', c: C.blue, w: 30, s: 13, dry: .6, ctrl: [[520, 640], [860, 470], [1240, 350], [1540, 300], [1700, 270]] },
  { id: 'b4', c: '#2a6fd0', w: 40, s: 14, dry: .95, ctrl: [[1000, 650], [1250, 610], [1500, 640], [1720, 720]] },
];
let fightCum = null;
function fightProgress(t) {
  if (!fightCum) { fightCum = []; let s = 0; for (let x = FIGHT[0]; x <= FIGHT[1] + .01; x += 1 / 60) { s += Math.pow(env(x), 1.5); fightCum.push(s); } }
  const i = Math.floor((t - FIGHT[0]) * 60);
  if (i < 0) return 0;
  return clamp(fightCum[Math.min(i, fightCum.length - 1)] / fightCum[fightCum.length - 1]);
}
const C2_POPS = [[492.6, '喔喔喔！', 300, 760], [493.4, '啊！', 1480, 600], [494.3, '喔！', 520, 360], [495.2, '啊啊啊！', 1320, 870], [496.2, '喔喔！', 260, 640], [497.0, '啊！', 1580, 420], [497.9, '喔喔喔！', 640, 880], [498.8, '啊啊！', 1240, 260]];
SCENES.push({
  id: 'C2', t0: 485.4, t1: 503.4, bg: 'paper',
  // close on the two balls glaring, then pull wide for the brawl
  cam: camKeys([HOLD(485.4, 860, 760, 1.2), HOLD(491.6, 860, 740, 1.2), HOLD(492.8, 960, 540, 1.0)]),
  draw(ctx, t) {
    const P = fightProgress(t), n = C2_STROKES.length;
    C2_STROKES.forEach((s, i) => {
      const p = clamp(P * n - i * .75);
      stroke(ctx, s.id, s.ctrl, s.w, s.s, s.c, p, s.dry);
    });
    const Rs = rng(77);
    for (let k = 0; k < 40; k++) {
      const tb = FIGHT[0] + Rs() * 7.4, x = 200 + Rs() * 1500, y = 160 + Rs() * 760, r = 3 + Rs() * 14, c = Rs() < .5 ? C.red : C.blue;
      popDot(ctx, t, tb, x, y, r, c, 1000 + k);
    }
    const sh = t > FIGHT[0] && t < FIGHT[1] ? env(t) * 14 : 0;
    popDot(ctx, t, 485.8, 300 + Math.sin(t * 40) * sh, 880 + Math.cos(t * 33) * sh, 90, C.blue, 1101);
    popDot(ctx, t, 486.1, 1420 + Math.cos(t * 37) * sh, 760 + Math.sin(t * 29) * sh, 100, C.red, 1102);
    HITS.push({ x: 300, y: 880, r: 90, color: C.blue }, { x: 1420, y: 760, r: 100, color: C.red });
    for (const [tb, s, x, y] of C2_POPS) shout(ctx, t, tb, s, x, y, 80, { life: 1.4, rot: (x > GX ? .1 : -.1) });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 485.6, t1: 489.4, s: '哎呀！「喔」跟「啊」吵架了！', x: GX, y: 120, size: 60, out: 489.6 });
    cue(ctx, t, { t0: 489.8, t1: 492.2, s: '吵架的時候，會發出什麼聲音呢？', x: GX, y: 120, size: 60, out: 492.6 });
    cue(ctx, t, { t0: 500.1, t1: 502.9, s: '不錯嘛……真的有點吵呢！', x: GX, y: 985, size: 56 });
  },
});

// ---------- C3: making up ----------
SCENES.push({
  id: 'C3', t0: 503.4, t1: 515.0, bg: 'blue',
  cam: camKeys([HOLD(503.4, 1060, 560, 1.0), HOLD(509.0, 980, 540, 1.08), HOLD(511.5, 980, 500, 1.3)]),
  draw(ctx, t) {
    const L = { x: 760, y: 560, r: 290 };
    const meet = E.inOut(seg(t, 505.4, 509.0));
    const Rr = { x: lerp(1560, 1200, meet), y: 560, r: 285 };
    const breathe = 1 + Math.sin(t * 2.2) * .006;
    dot(ctx, Rr.x, Rr.y, Rr.r * breathe * E.back(seg(t, 503.9, 504.5)), '#ea4a24', 1201);
    const d = Math.hypot(Rr.x - L.x, Rr.y - L.y);
    if (d < L.r + Rr.r) {
      ctx.save();
      ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, 7); ctx.clip();
      ctx.beginPath(); ctx.arc(Rr.x, Rr.y, Rr.r * breathe, 0, 7); ctx.clip();
      ctx.fillStyle = C.purple; ctx.globalAlpha = .92; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    const op = E.out(seg(t, 503.6, 504.6));
    ctx.save(); ctx.strokeStyle = C.white; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(L.x, L.y, L.r * breathe, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * op); ctx.stroke(); ctx.restore();
    HITS.push({ x: L.x, y: L.y, r: L.r, color: C.blue }, { x: Rr.x, y: Rr.y, r: Rr.r, color: C.red });
    const ea = seg(t, 509.6, 510.4);
    if (ea > 0) {
      const ex = (L.x + L.r + Rr.x - Rr.r) / 2, ey = 470;
      ctx.save(); ctx.globalAlpha = ea; ctx.strokeStyle = C.white; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey - 30, 52, .35, Math.PI - .35); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = .5 + i / 5 * (Math.PI - 1); const x0 = ex + Math.cos(a) * 52, y0 = ey - 30 + Math.sin(a) * 52; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(a) * 20, y0 + Math.sin(a) * 20); ctx.stroke(); }
      ctx.restore();
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 504.4, t1: 506.1, s: '讓他們和好吧！', x: GX, y: 120, size: 64, color: C.white, out: 506.2 });
    cue(ctx, t, { t0: 506.16, t1: 509.0, s: '用最溫柔的聲音說', x: GX, y: 120, size: 56, color: C.white, out: 509.0 });
    cue(ctx, t, { t0: 509.04, t1: 511.5, s: '「喔！」和「啊！」，好嗎？', x: GX, y: 120, size: 60, color: C.white });
  },
});

// ================= compositor: camera + crossfade (no page turn) =================
const XFADE = .5;
let SCRATCH = null;
function sceneAt(t) { return SCENES.findIndex(s => t >= s.t0 && t < s.t1); }
function paintScene(ctx, sc, t) {
  sc.bg === 'blue' ? blueBg(ctx) : paperBg(ctx);
  const c = sc.cam ? sc.cam(t) : { x: GX, y: H / 2, z: 1 };
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
  sc.draw(ctx, t);
  ctx.restore();
  // map world hit targets into screen space for live taps
  for (const h of HITS) if (!h.s) { h.x = (h.x - c.x) * c.z + W / 2; h.y = (h.y - c.y) * c.z + H / 2; h.r *= c.z; h.s = 1; }
  sc.text && sc.text(ctx, t);
  grain(ctx);
}
function renderAt(ctx, t, live = []) {
  HITS.length = 0;
  const i = sceneAt(t);
  if (i < 0) { paperBg(ctx); return; }
  const sc = SCENES[i], prev = SCENES[i - 1];
  if (prev && Math.abs(prev.t1 - sc.t0) < .01 && t < sc.t0 + XFADE) {
    if (!SCRATCH) SCRATCH = mk(W, H);
    const s = SCRATCH.getContext('2d');
    paintScene(ctx, prev, sc.t0 - .001);
    HITS.length = 0;
    paintScene(s, sc, t);
    ctx.save(); ctx.globalAlpha = E.inOut((t - sc.t0) / XFADE); ctx.drawImage(SCRATCH, 0, 0); ctx.restore();
  } else paintScene(ctx, sc, t);
  const now = performance.now() / 1000;
  for (const L of live) {
    const p = (now - L.at) / .9; if (p > 1) continue;
    ripple(ctx, p * .7, 0, L.x, L.y, L.r, L.color);
    shout(ctx, p * 1.1, 0, L.color === C.red ? '啊！' : '喔！', L.x, L.y - L.r - 50, Math.max(56, Math.min(170, L.r * .7)), { color: L.color === C.blue && L.r > 200 ? C.white : C.ink });
  }
}

const SEGMENTS = {
  A: { t0: 0.0, t1: 62.6, name: '開場：一顆藍點點（小聲／大聲）' },
  B: { t0: 127.5, t1: 179.6, name: '跳點點：越來越快' },
  C: { t0: 457.4, t1: 515.0, name: '吼叫比賽 → 吵架 → 和好' },
};
window.BOOK = { W, H, SCENES, SEGMENTS, HITS, renderAt, buildPaper, C };
