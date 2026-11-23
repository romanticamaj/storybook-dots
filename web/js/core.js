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

// scenes live in scenes/*.js and push into SCENES

// ================= compositor: camera + crossfade (no page turn) =================
const XFADE = .5;
let SCRATCH = null;
function sceneAt(t) { return SCENES.findIndex(s => t >= s.t0 && t < s.t1); }
function paintScene(ctx, sc, t) {
  sc.bg === 'blue' ? blueBg(ctx) : paperBg(ctx);
  let c = sc.cam ? sc.cam(t) : { x: GX, y: H / 2, z: 1 };
  if (window.CAM_OVERRIDE) c = window.CAM_OVERRIDE(sc, c);      // web: a stop can move the camera (e.g. p09 zooms back out)
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
  sc.draw(ctx, t);
  ctx.restore();
  // map world hit targets into screen space for live taps
  for (const h of HITS) if (!h.s) { h.x = (h.x - c.x) * c.z + W / 2; h.y = (h.y - c.y) * c.z + H / 2; h.r *= c.z; h.s = 1; }
  sc.text && sc.text(ctx, TEXT_T ?? t);
  grain(ctx);
}
// Video: during a child's-turn pause the picture freezes on the stop frame and shows the interaction prompt
// (scenes/_gates.js); afterwards it cross-fades back to the live picture. The web sets VIDEO_GATES = false.
let FROZEN = null, TEXT_T = null;
// a freeze shows the page in its complete state (gate.still) with the caption that was up when the pause began
function renderFrozen(ctx, g, live) {
  TEXT_T = window.gateFreezeTime(g, 99);
  renderLive(ctx, g.still ?? TEXT_T, live);
  TEXT_T = null;
}
function renderAt(ctx, t, live = []) {
  const vg = window.VIDEO_GATES !== false && window.gateAtTime ? window.gateAtTime(t) : null;
  if (vg) { renderFrozen(ctx, vg, live); window.drawVideoGate(ctx, vg, t); return; }
  const ended = window.VIDEO_GATES !== false && window.gateJustEnded ? window.gateJustEnded(t, .45) : null;
  if (ended) {
    if (!FROZEN) FROZEN = mk(W, H);
    const f = FROZEN.getContext('2d');
    renderFrozen(f, ended, []); window.drawVideoGate(f, ended, ended.resume - .001);
    renderLive(ctx, t, live);
    ctx.save(); ctx.globalAlpha = 1 - E.inOut((t - ended.resume) / .45); ctx.drawImage(FROZEN, 0, 0); ctx.restore();
    return;
  }
  renderLive(ctx, t, live);
}
function renderLive(ctx, t, live = []) {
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
    shout(ctx, p * 1.1, 0, L.text || (L.color === C.red ? '啊！' : '喔！'), L.x, L.y - L.r - 50, Math.max(56, Math.min(170, L.r * .7)), { color: L.color === C.blue && L.r > 200 ? C.white : C.ink });
  }
}

const SEGMENTS = {
  A: { t0: 0.0, t1: 62.6, name: '開場：一顆藍點點（小聲／大聲）' },
  B: { t0: 127.5, t1: 179.6, name: '跳點點：越來越快' },
  C: { t0: 457.4, t1: 515.0, name: '吼叫比賽 → 吵架 → 和好' },
  FULL: { t0: -6, t1: 725.7, name: '全集' },
};
window.BOOK = { W, H, SCENES, SEGMENTS, HITS, renderAt, buildPaper, C };
// helpers exposed for scene files
Object.assign(window, { W, H, GX, C, E, clamp, lerp, seg, rng, env, bump, mk, SCENES, HITS, camKeys, HOLD, vis,
  dot, popDot, txt, cue, shout, ripple, press, scribble, stroke });
// keep SCENES sorted after all scene files have loaded
window.sortScenes = () => SCENES.sort((a, b) => a.t0 - b.t0);
