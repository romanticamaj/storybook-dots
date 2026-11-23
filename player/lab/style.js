// 點點玩聲音 — premium paint style kit (Canvas2D, deterministic, cache-heavy).
//
// Load order:  <script src="lab/tex.js"></script>  (photo-derived gouache detail map; optional)
//              <script src="lab/style.js"></script>
// Then:        await STYLE.initStyle();            // fonts + textures, ~1-2 s once
//
// Everything below is a pure function of its arguments (seeded hashes only, no Math.random,
// no clock), so renderAt(ctx,t) stays frame-exact. Expensive pixels are baked once into
// sprite / strip textures and memoised; per-frame work is drawImage calls only.
//
// API (all coordinates in the caller's current ctx transform, so camera push-ins "just work"):
//   initStyle(opts)                                   async; opts {variant, fontUrl}
//   paintBackground(ctx, kind)                        'paper' | 'blue'   (full frame, ignores transform)
//   paintFinish(ctx)                                  paper-tooth + vignette grade, call last per frame
//   paintDot(ctx,x,y,r,color,seed,{squash,press,alpha,rot,px,py})
//   paintPress(ctx,x,y,r,t,tb,{color,hold,print,rings,px,py})
//   paintStroke(ctx,points,width,color,seed,progress,{dry,sheer})
//   paintScribbleRing(ctx,x,y,r,color,seed,progress)
//   paintSplatter(ctx,x,y,spread,color,seed,progress,{n,dir})
//   paintText(ctx,str,x,y,size,{color,reveal,align,weight,rot,halo,wobble,seed,alpha})
//   withCamera(ctx,cx,cy,zoom,fn)                     push-in helper: zoom about (cx,cy) → frame centre
(function () {
  'use strict';
  const TAU = Math.PI * 2, W = 1920, H = 1080;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---------- seeded noise ----------
  function hash(ix, iy, s) {
    let n = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s | 0, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function vn(x, y, s) {            // smooth value noise 0..1
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(x, y, s, o = 4) { let v = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { v += a * vn(x, y, s + i * 17); n += a; x *= 2.03; y *= 2.03; a *= .5; } return v / n; }
  const rnd = (seed, k) => hash(seed | 0, k | 0, 9173);   // k-th random number of a seed
  function hexRgb(h) {
    if (h[0] !== '#') { const g = mk(1, 1).getContext('2d'); g.fillStyle = h; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
    if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255];
  }
  const rgbCss = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  // the pale "thin paint" tint of a pigment: lighter and a touch cleaner, like gouache dragged dry
  function thinTint(c, k = .5) { return [lerp(c[0], 255, k * .82), lerp(c[1], 255, k * .9), lerp(c[2], 255, k)]; }

  const S = {
    variant: 'photo',               // 'flat' | 'photo' | 'impasto'  (see README in lab.html / final report)
    PAL: { blue: '#1c46a8', red: '#d7281f', yellow: '#f2be1a', orange: '#ea4a24', purple: '#5a3a98', paper: '#f5f2eb', ink: '#211e1b', white: '#fbfaf6' },
    FONT: '"ChenYuluoyan 2.0 Thin", "LXGW WenKai TC", "Microsoft JhengHei", sans-serif',
    ready: false, stats: { sprites: 0, strips: 0 },
  };
  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || location.href;

  // ---------- photo-derived detail map ----------
  let DET = null, DN = 0, EDGE = null;
  function det(u, v) {              // u,v in [-1,1] over the painted disc → -0.5..0.5 (0 = flat paint, + = dry streak)
    if (!DET) return 0;
    const x = clamp((u * .5 + .5) * (DN - 1), 0, DN - 1.001), y = clamp((v * .5 + .5) * (DN - 1), 0, DN - 1.001);
    const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = iy * DN + ix;
    return (DET[i] * (1 - fx) + DET[i + 1] * fx) * (1 - fy) + (DET[i + DN] * (1 - fx) + DET[i + DN + 1] * fx) * fy;
  }
  function edgeProfile(th) {        // real hand-painted outline: radius deviation vs angle (≈ ±1 %)
    if (!EDGE) return 0;
    const n = EDGE.length, x = ((th / TAU) % 1 + 1) % 1 * n, i = x | 0, f = x - i;
    return EDGE[i % n] * (1 - f) + EDGE[(i + 1) % n] * f;
  }
  async function loadDetail() {
    const T = window.LAB_TEX; if (!T) return;
    EDGE = T.edge;
    const img = new Image(); img.src = T.detail; await img.decode();
    DN = img.width; const c = mk(DN, DN), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, DN, DN).data; DET = new Float32Array(DN * DN);
    for (let i = 0; i < DN * DN; i++) DET[i] = d[i * 4] / 255 - .5;
  }

  // =====================================================================
  //  DOT — an opaque gouache disc
  // =====================================================================
  // What the book's dots actually look like (see book/1000084978.jpg): dense flat pigment, a
  // crisp but hand-wobbled edge, a pale under-layer peeking out along parts of the rim, and a
  // few light "dragged dry" streaks. No gradient, no outline, no gloss.
  const SPR = new Map();
  const DOT_RES = [48, 96, 192, 384, 768, 1280], DOT_K = .46;   // sprite radius = res * DOT_K
  function dotSprite(color, seed, res, variant) {
    const key = color + '|' + seed + '|' + res + '|' + variant;
    let s = SPR.get(key); if (s) return s;
    const cv = mk(res, res), g = cv.getContext('2d'), id = g.createImageData(res, res), px = id.data;
    const R = res * DOT_K, c = res / 2, base = hexRgb(color), tint = thinTint(base, .55), under = thinTint(base, .62);
    const photo = variant !== 'flat' && DET, relief = variant === 'impasto';
    const rot = rnd(seed, 1) * TAU, cr = Math.cos(rot), sr = Math.sin(rot), flip = rnd(seed, 2) < .5 ? -1 : 1;
    const dir = rnd(seed, 3) * Math.PI, cd = Math.cos(dir), sd = Math.sin(dir);
    const erot = rnd(seed, 4) * TAU, big = R > 150 ? 1 : R / 150;     // small dots: calmer interior
    // procedural edge harmonics for the 'flat' variant (or when tex.js is absent)
    const harm = []; for (let k = 3; k <= 9; k++) harm.push([k, (rnd(seed, 10 + k) - .5) * .014 / Math.sqrt(k - 2), rnd(seed, 30 + k) * TAU]);
    const edge = th => { if (photo) return edgeProfile(th * flip + erot) * .9; let m = 0; for (const [k, a, p] of harm) m += a * Math.sin(k * th + p); return m; };
    const hgt = (u, v, x, y) => {   // paint "height" for the impasto relief
      const sx = u * cd + v * sd, sy = -u * sd + v * cd;
      const bend = sy + .25 * Math.sin(sx * 1.7 + seed) + (vn(sx * 1.5, sy * 1.5, seed + 12) - .5) * .5;   // brush passes curve a little
      return det((u * cr - v * sr) * flip, u * sr + v * cr) * 1.6 + (vn(sx * 1.6, bend * 30, seed + 5) - .5) * .07 * sstep(.25, .6, vn(sx * 1.1 + 4, sy * 1.1, seed + 13)) + (fbm(x * .5, y * .5, seed + 6, 2) - .5) * .04;
    };
    for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
      const u = (x + .5 - c) / R, v = (y + .5 - c) / R, d = Math.hypot(u, v);
      if (d > 1.07) continue;
      const th = Math.atan2(v, u);
      const tooth = (vn(x * .22, y * .22, seed + 1) - .5) * 1.5 + (vn(x * .06, y * .06, seed + 2) - .5) * 2.2;   // px
      const sdist = (d - 1 - edge(th)) * R + tooth * Math.min(1, R / 120);
      const a = clamp(.5 - sdist);
      // pale under-layer sliver that shows where the top coat stopped short
      const e2 = .004 + (vn(th * 1.9 + 40, 0, seed + 3) - .42) * .030;
      const a2 = clamp(.5 - (d - 1 - edge(th) - e2) * R) * sstep(.35, .6, vn(th * 2.6, 3, seed + 4)) * .85 * big;
      const A = a + (1 - a) * a2; if (A <= 0) continue;
      // interior
      const ru = (u * cr - v * sr) * flip, rv = u * sr + v * cr;
      let light, dark = 0;
      if (photo) { const D = det(ru, rv); light = clamp(D * 2.6 - .06, 0, .9); dark = Math.min(0, D) * .9; }
      else { const sx = u * cd + v * sd, sy = -u * sd + v * cd; light = sstep(.62, .82, vn(sx * 2.6, sy * 34, seed + 7) * .65 + vn(sx * 1.3 + 9, sy * 1.6, seed + 8) * .5) * .3; }
      light *= big;
      const mott = fbm(u * 2.1 + 3, v * 2.1, seed + 9, 3) - .5;
      let val = 1 + mott * .075 + dark - sstep(.90, 1.0, d) * .035 + (vn(x * .9, y * .9, seed + 11) - .5) * .022;
      if (relief) {
        const e = 1.5 / R, hx = hgt(u + e, v, x + 1.5, y) - hgt(u - e, v, x - 1.5, y), hy = hgt(u, v + e, x, y + 1.5) - hgt(u, v - e, x, y - 1.5);
        val += clamp((-hx * .7 - hy * .7) * 2.4, -.14, .2) * big;
      }
      let r = base[0] * val, gg = base[1] * val, b = base[2] * val;
      r = lerp(r, tint[0], light); gg = lerp(gg, tint[1], light); b = lerp(b, tint[2], light);
      const w1 = a / A, i = (y * res + x) * 4;
      px[i] = clamp(r * w1 + under[0] * (1 - w1), 0, 255); px[i + 1] = clamp(gg * w1 + under[1] * (1 - w1), 0, 255); px[i + 2] = clamp(b * w1 + under[2] * (1 - w1), 0, 255); px[i + 3] = A * 255;
    }
    g.putImageData(id, 0, 0);
    s = { cv, R }; SPR.set(key, s); S.stats.sprites++; return s;
  }
  const devScale = ctx => { const m = ctx.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); };

  // paintDot — one gouache dot.
  //   x,y,r   centre and radius (user space)       color  '#rrggbb'       seed  int: which "hand-painted copy"
  //   o.squash  -1..1   volume-preserving squash (+ = wider & flatter); feed your bump()/spring here
  //   o.press   0..1    finger pressure: dot sinks 4 %, soft dent shading under the finger at (o.px,o.py)
  //                     (offset from centre, user px; default centre)
  //   o.alpha   0..1    o.rot  radians (spins the texture; use for rolling)
  function paintDot(ctx, x, y, r, color, seed, o = {}) {
    if (!(r > .4)) return;
    const al = o.alpha ?? 1; if (al <= 0) return;
    const p = clamp(o.press || 0), sq = o.squash || 0;
    ctx.save(); ctx.globalAlpha *= al; ctx.translate(x, y);
    if (r < 2.2) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore(); return; }
    const need = r * devScale(ctx) / DOT_K; let res = DOT_RES[DOT_RES.length - 1];
    for (const q of DOT_RES) if (q >= need * .98) { res = q; break; }
    const s = dotSprite(color, seed | 0, res, S.variant), k = r / s.R * (1 - .04 * p);
    ctx.scale(1 + sq, 1 - sq);
    if (S.variant === 'impasto') {      // contact shadow: the paint sits on the paper
      const gr = ctx.createRadialGradient(r * .012, r * .03 + 3, r * .9, r * .012, r * .03 + 3, r * 1.03 + 9);
      gr.addColorStop(0, 'rgba(40,30,20,.22)'); gr.addColorStop(1, 'rgba(40,30,20,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(r * .012, r * .03 + 3, r * 1.03 + 9, 0, TAU); ctx.fill();
    }
    if (o.rot) ctx.rotate(o.rot);
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(s.cv, -res / 2 * k, -res / 2 * k, res * k, res * k);
    if (o.rot) ctx.rotate(-o.rot);
    if (p > 0) {                        // dent: darker under the fingertip, never outside the paint
      const fx = o.px || 0, fy = o.py || 0, fr = clamp(r * .55, 28, 130);
      ctx.beginPath(); ctx.arc(0, 0, r * .975 * (1 - .04 * p), 0, TAU); ctx.clip();
      const gr = ctx.createRadialGradient(fx, fy, fr * .15, fx, fy, fr);
      gr.addColorStop(0, `rgba(8,10,40,${.15 * p})`); gr.addColorStop(.55, `rgba(8,10,40,${.05 * p})`); gr.addColorStop(1, 'rgba(8,10,40,0)');
      ctx.fillStyle = gr; ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    }
    ctx.restore();
  }

  // =====================================================================
  //  PRESS — no cartoon finger: the paint itself shows the touch
  // =====================================================================
  let PRINT = null; const RINGS = new Map();
  function printSprite() {              // a fingertip print lifted out of wet paint (white ridges, alpha)
    if (PRINT) return PRINT;
    const w = 300, h = 380, cv = mk(w, h), g = cv.getContext('2d'), id = g.createImageData(w, h), px = id.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x + .5 - w / 2) / (w * .46), v = (y + .5 - h / 2) / (h * .46), d = Math.hypot(u, v);
      if (d > 1.05) continue;
      const wob = (fbm(u * 1.6 + 5, v * 1.6, 77, 3) - .5) * .5;
      const cy = v + .18, f = Math.hypot(u * 1.25, cy * (cy > 0 ? .62 : 1.0)) + wob * .22;      // whorl: tight above, open arches below
      const ridge = .5 + .5 * Math.cos(f * TAU * 6.4);
      const mask = sstep(1.0, .72, d + (fbm(u * 3, v * 3, 78, 2) - .5) * .35);
      const broken = sstep(.2, .45, vn(x * .11, y * .11, 79)) * (0.75 + .25 * vn(x * .5, y * .5, 80));
      const a = sstep(.52, .78, ridge) * mask * broken, i = (y * w + x) * 4;
      px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = a * 255;
    }
    g.putImageData(id, 0, 0); return (PRINT = cv);
  }
  function ringSprite(color) {          // one dry-brushed ring (for the "sound" ripples)
    let s = RINGS.get(color); if (s) return s;
    const res = 640, cv = mk(res, res), g = cv.getContext('2d'), id = g.createImageData(res, res), px = id.data, c = res / 2, R = res * .46, col = hexRgb(color);
    for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
      const u = (x + .5 - c) / R, v = (y + .5 - c) / R, d = Math.hypot(u, v); if (d > 1.06 || d < .9) continue;
      // a round brush swept in a circle: a few bristle lanes that run WITH the arc, and the ring
      // breaks into separate arcs where the brush is dry
      const th = Math.atan2(v, u), wdt = .010 + .011 * vn(th * 1.7 + 50, 0, 5), lane = (d - .975 - (vn(th * 2.2, 1, 6) - .5) * .014) / wdt, al = Math.abs(lane);
      if (al > 1) continue;
      const dry = vn(th * 1.25 + 9, 2, 7) * .75 + vn(th * 4.3, 3, 10) * .25;
      const load = vn(lane * 2.6 + 10, th * 1.4, 8) * .7 + vn(lane * 6 + 3, th * 5, 11) * .3;
      const cover = load + .66 - dry * 1.6, thin = 1 - sstep(.05, .4, cover);
      const tooth = vn(x * .42, y * .42, 9);
      const a = sstep(1, .7, al) * sstep(0, .12, cover) * lerp(1, sstep(.4, .62, tooth + cover), thin), i = (y * res + x) * 4;
      px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = a * 255;
    }
    g.putImageData(id, 0, 0); s = { cv, R: R * .98 }; RINGS.set(color, s); return s;
  }
  // paintPress — the touch, drawn ON TOP of the dot you already painted with paintDot(...,{press}).
  //   t   now (s)        tb  moment the finger lands (s)
  //   o.hold   seconds the finger stays (default .6). Suggested pairing in the scene:
  //            press = ease(seg(t,tb-.08,tb+.06)) * (1-seg(t,tb+hold,tb+hold+.18)) → paintDot's o.press
  //   o.color  the dot's colour (rings are painted in it; default blue)
  //   o.print  true: a pale fingerprint stays in the paint and fades ~1.6 s after release
  //   o.rings  how many "sound" rings leave the rim at tb (default 2; 0 = silent press)
  //   o.px,o.py  press point offset from centre (default 0,0)   o.loud 0..1 scales ring travel
  function paintPress(ctx, x, y, r, t, tb, o = {}) {
    const dt = t - tb; if (dt < -.1) return;
    const hold = o.hold ?? .6, color = o.color || S.PAL.blue, loud = o.loud ?? .5;
    // 1. fingerprint (clipped to the paint)
    if (o.print !== false) {
      const a = sstep(-.02, .08, dt) * (1 - sstep(hold + .3, hold + 1.9, dt));
      if (a > 0) {
        const P = printSprite(), fw = clamp(r * .66, 26, 130), fh = fw * P.height / P.width, grow = lerp(.86, 1, sstep(-.02, .12, dt));
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * .97, 0, TAU); ctx.clip();
        ctx.translate(x + (o.px || 0), y + (o.py || 0)); ctx.rotate(-.32); ctx.scale(grow, grow);
        ctx.globalAlpha *= a * .42; ctx.imageSmoothingQuality = 'medium';
        ctx.drawImage(P, -fw / 2, -fh / 2, fw, fh);
        ctx.restore();
      }
    }
    // 2. sound rings: dry-brushed circles that leave the rim and thin out
    const n = o.rings ?? 2;
    for (let k = 0; k < n; k++) {
      const p = (dt - k * .13) / (.75 + loud * .5); if (p <= 0 || p >= 1) continue;
      const e = 1 - Math.pow(1 - p, 3), rr = r * (1.06 + e * (.22 + loud * .55)) + 10 + e * 30, s = ringSprite(color), kk = rr / s.R;
      ctx.save(); ctx.translate(x, y); ctx.rotate(k * 2.1 + r); ctx.globalAlpha *= Math.pow(1 - p, 1.4) * .7; ctx.imageSmoothingQuality = 'low';
      ctx.drawImage(s.cv, -s.cv.width / 2 * kk, -s.cv.height / 2 * kk, s.cv.width * kk, s.cv.height * kk);
      ctx.restore();
    }
  }

  // =====================================================================
  //  STROKE — a loaded flat brush dragged along a path
  // =====================================================================
  // The ribbon is textured with a baked "strip" (u = along the stroke, v = across the bristles):
  // wet opaque body, bristle streaks that open up as the brush runs dry, ragged dry tail,
  // darker ridge where paint is pushed to the sides. Drawn as ~2.5 px affine slices.
  function catmull(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const n = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step * 1.6));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  const GEO = new WeakMap(), STEP = 2.5, TW = 2048, TH = 96;
  function strokeGeo(points, width, seed) {
    let m = GEO.get(points); if (!m) GEO.set(points, m = new Map());
    const key = width + '|' + seed; let g = m.get(key); if (g) return g;
    const raw = catmull(points, STEP), acc = [0];
    for (let i = 1; i < raw.length; i++) acc.push(acc[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const L = acc[acc.length - 1], n = Math.max(2, Math.round(L / STEP)), P = new Float32Array((n + 1) * 5); // x,y,nx,ny,hw
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = i / n * L; while (j < acc.length - 2 && acc[j + 1] < s) j++;
      const f = (s - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]);
      P[i * 5] = lerp(raw[j][0], raw[j + 1][0], f); P[i * 5 + 1] = lerp(raw[j][1], raw[j + 1][1], f);
    }
    const nib = rnd(seed, 50) * Math.PI;
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 2), b = Math.min(n, i + 2), dx = P[b * 5] - P[a * 5], dy = P[b * 5 + 1] - P[a * 5 + 1], d = Math.hypot(dx, dy) || 1;
      P[i * 5 + 2] = -dy / d; P[i * 5 + 3] = dx / d;
      const u = i / n;   // pressure: confident body, slight swell and breath, lifts off toward the end
      // flat brush held at a fixed angle: full width across the nib, thinner when dragged along it (calligraphic thick/thin)
      const nibF = Math.abs(Math.sin(Math.atan2(dy, dx) - nib));
      P[i * 5 + 4] = width / 2 * (.90 + .20 * vn(u * 5.3, 0, seed + 21) + .08 * vn(u * 17, 1, seed + 22)) * lerp(.46, 1.06, sstep(0, 1, nibF)) * lerp(1, .85, sstep(.75, 1, u));
    }
    g = { P, n, L, tex: new Map() }; m.set(key, g); return g;
  }
  function stripTex(geo, width, color, seed, dryK, sheer) {
    const key = color + '|' + dryK + '|' + sheer; let t = geo.tex.get(key); if (t) return t;
    const L = geo.L, base = hexRgb(color), tint = thinTint(base, .5), nb = Math.max(7, width / 2.3);
    const cvA = mk(TW, TH), gA = cvA.getContext('2d'), idA = gA.createImageData(TW, TH), A = idA.data;
    const cvM = sheer > 0 ? mk(TW, TH) : null, idM = cvM && gA.createImageData(TW, TH), M = idM && idM.data;
    const hwpx = width / 2;
    for (let x = 0; x < TW; x++) {
      const u = (x + .5) / TW, du = u * L;
      // how dry the brush is at u: loaded at the start, a couple of mid-stroke lean patches, ragged tail
      let dry = Math.pow(sstep(.42, 1, u), 1.35) * (.62 + dryK * .5) + Math.max(0, vn(du / 420, 0, seed + 31) - .5) * 1.5 * (.35 + dryK) * sstep(.04, .14, u);
      dry = clamp(dry + sstep(.965, 1, u) * .8, 0, 1.25);
      const cap = du < hwpx ? Math.sqrt(1 - Math.pow(1 - du / hwpx, 2)) : 1;      // rounded, paint-heavy start
      const eTop = .03 + vn(du / 46, 0, seed + 32) * .09 + dry * .10, eBot = .03 + vn(du / 46, 5, seed + 33) * .09 + dry * .10;
      const wander = (vn(u * 6, 2, seed + 34) - .5) * .10;
      for (let y = 0; y < TH; y++) {
        const v = (y + .5) / TH * 2 - 1, vv = v + wander, e = cap - Math.abs(v);
        if (e <= 0) continue;
        const load = .72 * vn(vv * nb * .26 + 50, du / 900, seed + 35) + .28 * vn(vv * nb * .85 + 90, du / 500, seed + 36);   // clumped bristles, not hairs
        const streak = vn(du / 240, vv * nb * .45 + 20, seed + 37) * .6 + vn(du / 95, vv * nb * .55 + 60, seed + 38) * .4;
        let cover = load * .8 + streak * .5 + .62 - dry * 1.62 - sstep(.3, 0, e) * dry * .5 - sstep(.9, 1, u) * 1.1;
        const edgeA = sstep(0, .045, e - (du < hwpx ? 0 : v < 0 ? eTop : eBot));   // ragged sides (clean inside the start cap)
        let a = sstep(0, .13, cover) * edgeA;
        const thin = 1 - sstep(.08, .5, cover);
        if (thin > 0) { const g = vn(du / 2.1, vv * hwpx / 2.1, seed + 39) * .7 + vn(du / 5.5, vv * hwpx / 4.5, seed + 40) * .3; a *= lerp(1, sstep(.38, .62, g + cover * .9), thin); }
        if (a <= 0) continue;
        const ridge = sstep(.10, .02, e) * .035 * (1 - thin);
        const val = 1 - .07 * (load - .5) - ridge + (vn(du / 3, y * .7, seed + 41) - .5) * .03, lt = thin * .2;
        const i = (y * TW + x) * 4, r = lerp(base[0] * val, tint[0], lt), g2 = lerp(base[1] * val, tint[1], lt), b = lerp(base[2] * val, tint[2], lt);
        // sheer bands: paint thin enough that whatever is underneath shows through, darkened (red over blue → maroon)
        const op = sheer > 0 ? 1 - sheer * sstep(.40, .78, vn(du / 420 + 9, vv * nb * .2, seed + 42) * .65 + vn(du / 120, vv * nb * .6, seed + 43) * .35) : 1;
        // every point of the ribbon is covered by exactly two overlapping slices → bake alpha' = 1-√(1-α)
        A[i] = r; A[i + 1] = g2; A[i + 2] = b; A[i + 3] = (1 - Math.sqrt(1 - a * op)) * 255;
        if (M) { M[i] = r; M[i + 1] = g2; M[i + 2] = b; M[i + 3] = (1 - Math.sqrt(1 - a)) * 255; }
      }
    }
    gA.putImageData(idA, 0, 0); if (cvM) cvM.getContext('2d').putImageData(idM, 0, 0);
    t = { a: cvA, m: cvM }; geo.tex.set(key, t); S.stats.strips++; return t;
  }
  // paintStroke — a brush stroke painted from points[0] to the last point.
  //   points    [[x,y],…] control points (Catmull-Rom through them). KEEP THE SAME ARRAY OBJECT between
  //             frames (define it once at module scope): geometry + texture are memoised on it.
  //   width     brush width in px (30–70 reads as the book's flat brush)
  //   progress  0..1 how much of the stroke has been painted (drive it with the voice envelope)
  //   o.dry     0..1 how early/hard the brush runs dry (default .5; 0 = juicy, 1 = scratchy)
  //   o.sheer   0..1 translucent bands that darken what lies underneath (default .4; 0 = fully opaque, faster)
  // Returns the brush-head position [x,y] (for splatter / camera follow), or null if progress<=0.
  function paintStroke(ctx, points, width, color, seed, progress = 1, o = {}) {
    const p = clamp(progress); if (p <= 0) return null;
    const dryK = o.dry ?? .5, sheer = o.sheer ?? .4, g = strokeGeo(points, width, seed | 0), T = stripTex(g, width, color, seed | 0, dryK, sheer);
    const P = g.P, n = g.n, end = Math.max(1, Math.round(n * p)), B = ctx.getTransform(), du = TW / n;
    // slice i spans path samples i-1 → i+1 (two steps), so neighbours overlap by exactly one step:
    // no gaps on the outside of curves, and uniform double coverage (compensated in the texture alpha).
    const slice = (c, tex, i, ex, ey) => {
      const i0 = i > 0 ? i - 1 : 0, i1 = Math.min(n, i + 1), k = i * 5, x0 = P[i0 * 5], y0 = P[i0 * 5 + 1], nx = P[k + 2], ny = P[k + 3], hw = P[k + 4];
      const ax = P[i1 * 5] - x0, ay = P[i1 * 5 + 1] - y0, bx = nx * hw * 2, by = ny * hw * 2, ox = x0 - nx * hw, oy = y0 - ny * hw;
      c.setTransform(B.a * ax + B.c * ay, B.b * ax + B.d * ay, B.a * bx + B.c * by, B.b * bx + B.d * by, B.a * ox + B.c * oy + B.e - ex, B.b * ox + B.d * oy + B.f - ey);
      c.drawImage(tex, i0 * du, 0, (i1 - i0) * du, TH, 0, 0, 1, 1);
    };
    // Memo: the painted ribbon lives in a bbox-sized layer per stroke and only NEW slices are added when
    // progress moves forward under the same transform (the normal case in playback/export). Scrubbing
    // backwards or moving the camera simply repaints it — the pixels are identical either way.
    const key = [B.a, B.b, B.c, B.d, B.e, B.f].map(v => v.toFixed(3)).join() + '|' + color + '|' + dryK + '|' + sheer;
    let Ly = g.layer;
    if (!Ly || Ly.key !== key) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const sc = devScale(ctx);
      for (let i = 0; i <= n; i++) { const x = B.a * P[i * 5] + B.c * P[i * 5 + 1] + B.e, y = B.b * P[i * 5] + B.d * P[i * 5 + 1] + B.f, r = P[i * 5 + 4] * sc + 3; if (x - r < x0) x0 = x - r; if (y - r < y0) y0 = y - r; if (x + r > x1) x1 = x + r; if (y + r > y1) y1 = y + r; }
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(ctx.canvas.width, Math.ceil(x1)); y1 = Math.min(ctx.canvas.height, Math.ceil(y1));
      const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
      if (Ly && Ly.a.width === w && Ly.a.height === h) { Ly.key = key; Ly.x0 = x0; Ly.y0 = y0; Ly.end = -1; }
      else Ly = g.layer = { key, x0, y0, end: -1, a: mk(w, h), m: mk(w, h) };
    }
    const ca = Ly.a.getContext('2d'), cm = Ly.m.getContext('2d');
    if (end < Ly.end || Ly.end < 0) { for (const c of [ca, cm]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, Ly.a.width, Ly.a.height); c.imageSmoothingQuality = 'medium'; } Ly.end = 0; }
    for (let i = Ly.end; i < end; i++) { slice(ca, T.a, i, Ly.x0, Ly.y0); if (T.m) slice(cm, T.m, i, Ly.x0, Ly.y0); }
    Ly.end = end;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    // sheer bands: first 'darken' whatever is underneath with the full ribbon, then lay the (partly translucent) paint on top
    if (T.m) { ctx.globalCompositeOperation = 'darken'; ctx.drawImage(Ly.m, Ly.x0, Ly.y0); ctx.globalCompositeOperation = 'source-over'; }
    ctx.drawImage(Ly.a, Ly.x0, Ly.y0);
    ctx.restore();
    return [P[end * 5], P[end * 5 + 1]];
  }

  // paintSplatter — flecks thrown off a brush / a shout.
  //   x,y origin, spread px radius, progress 0..1 (drops fly out and land; stay at 1)
  //   o.n count (default 14)   o.dir radians + o.cone radians to bias the throw (default all round)
  function paintSplatter(ctx, x, y, spread, color, seed, progress = 1, o = {}) {
    const n = o.n ?? 14, p = clamp(progress); if (p <= 0) return;
    const e = 1 - Math.pow(1 - p, 3);
    for (let i = 0; i < n; i++) {
      const a = o.dir != null ? o.dir + (rnd(seed, i * 4) - .5) * (o.cone ?? 1.2) : rnd(seed, i * 4) * TAU;
      const dist = spread * (.25 + .75 * Math.pow(rnd(seed, i * 4 + 1), .7)), rr = 1.6 + Math.pow(rnd(seed, i * 4 + 2), 4) * spread * .05;   // many specks, rare fat drop
      const born = rnd(seed, i * 4 + 3) * .35; if (p < born) continue;
      const q = clamp((e - born) / (1 - born) * 1.15);
      paintDot(ctx, x + Math.cos(a) * dist * q, y + Math.sin(a) * dist * q, rr * Math.min(1, q * 3), color, seed * 31 + i);
    }
  }

  // =====================================================================
  //  SCRIBBLE RING — the roar bubbles: two pen rings + ball-point scribble fill
  // =====================================================================
  // paintScribbleRing(ctx,x,y,r,color,seed,progress)
  //   progress 0..1 draws it in order: outer ring → inner ring → scribble (1 = finished).
  //   Vector strokes, so it stays crisp under any camera zoom. r < 14: rings only.
  function paintScribbleRing(ctx, x, y, r, color, seed, progress = 1) {
    const p = clamp(progress); if (p <= 0 || r < 1) return;
    seed |= 0;
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ring = (rr, lw, k, pr) => {       // hand-drawn circle: slight ellipse, start/end overshoot
      if (pr <= 0) return;
      const a0 = rnd(seed, k) * TAU, ell = 1 + (rnd(seed, k + 1) - .5) * .05, tilt = rnd(seed, k + 2) * Math.PI, sweep = (TAU + .22) * clamp(pr), N = 72;
      ctx.lineWidth = lw; ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const a = a0 + sweep * i / N, w = 1 + (vn(a * 1.2, k, seed) - .5) * .035 + (i / N) * .012;
        const px = Math.cos(a) * rr * w * ell, py = Math.sin(a) * rr * w / ell, ct = Math.cos(tilt), st = Math.sin(tilt);
        i ? ctx.lineTo(px * ct - py * st, px * st + py * ct) : ctx.moveTo(px * ct - py * st, px * st + py * ct);
      }
      ctx.stroke();
    };
    const lw = Math.max(1.6, r * .034);
    ring(r, lw, 1, p / .22);
    ring(r * .86, lw * .8, 5, (p - .14) / .22);
    const ps = (p - .3) / .7;
    if (ps > 0 && r >= 14) {
      // ball-point scribble: tight loops whose centre wanders all over the disc (dense, like the book)
      const loops = Math.round(12 + r * .42), PER = 14, N = loops * PER, M = Math.round(N * clamp(ps)), R1 = r * .80;
      const ph = rnd(seed, 10) * TAU, dirn = rnd(seed, 11) < .5 ? -1 : 1;
      ctx.lineWidth = clamp(r * .013, 1.1, 2.6); ctx.globalAlpha *= .88;
      ctx.beginPath();
      let lx = 0, ly = 0;
      for (let i = 0; i <= M; i++) {
        const s = i / N, a = ph + dirn * i / PER * TAU, q = s * loops;
        const rho = .30 + .22 * vn(q * .37, 0, seed + 3), ecc = .55 + .45 * vn(q * .21, 1, seed + 4), tl = vn(q * .13, 2, seed + 5) * TAU;
        // wandering centre: a slow Lissajous sweep (covers the whole disc) plus jitter
        const cxn = Math.sin(q * .83 + ph * 3) * .82 + (vn(q * .4, 3, seed + 6) - .5) * .5, cyn = Math.sin(q * 1.31 + ph * 5) * .82 + (vn(q * .4, 4, seed + 7) - .5) * .5;
        const ex = Math.cos(a) * rho, ey = Math.sin(a) * rho * ecc;
        let px = cxn * (1 - rho) + ex * Math.cos(tl) - ey * Math.sin(tl), py = cyn * (1 - rho) + ex * Math.sin(tl) + ey * Math.cos(tl);
        const d = Math.hypot(px, py); if (d > 1) { px /= d; py /= d; }
        px *= R1; py *= R1;
        if (!i) ctx.moveTo(px, py); else ctx.quadraticCurveTo(lx, ly, (lx + px) / 2, (ly + py) / 2);
        lx = px; ly = py;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // =====================================================================
  //  TEXT — ChenYuluoyan (thin pen font) made to read at 1080p
  // =====================================================================
  // The font is hairline-thin: we thicken it with a same-colour round stroke (weight ≈ 4 % of size)
  // so it reads like a felt-pen line, and optionally lay a paper-coloured halo under it.
  // paintText(ctx,str,x,y,size,o) → total width
  //   o.color   default ink     o.align 'left'|'center'|'right'     o.alpha
  //   o.reveal  number of characters written so far (fractional → the next char is fading/rising in)
  //   o.weight  stroke thickness as a fraction of size (default .042; .03 lighter, .06 marker-bold)
  //   o.rot     radians (about x,y)       o.wobble 0..1 per-char baseline/tilt jitter (default .35)
  //   o.halo    css colour: soft outline under the glyphs so text can sit on paint (default none)
  //   o.seed    varies the wobble
  function paintText(ctx, str, x, y, size, o = {}) {
    const chars = [...str], color = o.color || S.PAL.ink, wgt = (o.weight ?? .042) * size, wob = o.wobble ?? .35, seed = o.seed | 0;
    ctx.save();
    ctx.font = `400 ${size}px ${S.FONT}`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha *= o.alpha ?? 1;
    const track = size * .02, ws = chars.map(ch => ctx.measureText(ch).width + track), tw = ws.reduce((a, b) => a + b, 0);
    ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
    let cx = o.align === 'center' ? -tw / 2 : o.align === 'right' ? -tw : 0;
    const rev = o.reveal ?? chars.length;
    for (let pass = o.halo ? 0 : 1; pass < 2; pass++) {
      let px = cx;
      chars.forEach((ch, i) => {
        const k = clamp(rev - i);
        if (k > 0 && ch.trim()) {
          const e = 1 - Math.pow(1 - k, 3);
          ctx.save();
          ctx.translate(px + ws[i] / 2, (rnd(seed + 7, i) - .5) * size * .07 * wob + (1 - e) * size * .16);
          ctx.rotate((rnd(seed + 8, i) - .5) * .09 * wob); ctx.scale(lerp(.9, 1, e), lerp(.9, 1, e));
          ctx.globalAlpha *= k; ctx.textAlign = 'center';
          if (pass === 0) { ctx.strokeStyle = o.halo; ctx.lineWidth = wgt + size * .16; ctx.strokeText(ch, 0, 0); }
          else { ctx.fillStyle = ctx.strokeStyle = color; ctx.lineWidth = wgt; ctx.strokeText(ch, 0, 0); ctx.fillText(ch, 0, 0); }
          ctx.restore();
        }
        px += ws[i];
      });
    }
    ctx.restore();
    return tw;
  }

  // =====================================================================
  //  BACKGROUND + FINISH
  // =====================================================================
  const BG = {}; let TOOTH = null;
  function buildBackgrounds() {
    // paper: warm white board, soft mottling, fine tooth — no gutter, no page edge
    const pc = hexRgb(S.PAL.paper);
    let cv = mk(W, H), g = cv.getContext('2d'), id = g.createImageData(W, H), px = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = 1 + (fbm(x / 520, y / 520, 3, 3) - .5) * .026 + (vn(x / 1.7, y / 1.7, 4) - .5) * .010 + (vn(x / 7, y / 7, 5) - .5) * .008;
      const i = (y * W + x) * 4; px[i] = clamp(pc[0] * v, 0, 255); px[i + 1] = clamp(pc[1] * v, 0, 255); px[i + 2] = clamp(pc[2] * v * (1 - (fbm(x / 800 + 9, y / 800, 6, 2) - .5) * .012), 0, 255); px[i + 3] = 255;
    }
    g.putImageData(id, 0, 0); BG.paper = cv;
    // blue: a full sheet brushed in gouache (cover / making-up page): broad horizontal passes + the photo streaks
    const bc = hexRgb('#2450b4'), bt = thinTint(bc, .5);
    cv = mk(W, H); g = cv.getContext('2d'); id = g.createImageData(W, H); px = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const yy = y + (vn(x / 600, y / 300, 11) - .5) * 60;
      const pass = (vn(x / 900 + 3, yy / 34, 12) - .5) * .085 + (vn(x / 260, yy / 9, 13) - .5) * .05 + (fbm(x / 700, y / 700, 14, 3) - .5) * .09;
      const tx = ((x / 1500) % 2 + 2) % 2, ty = ((y / 1500 + .2) % 2 + 2) % 2, D = det((tx > 1 ? 2 - tx : tx) * 1.3 - .65, (ty > 1 ? 2 - ty : ty) * 1.3 - .65);
      const light = clamp(D * 2.2 - .05, 0, .7) + sstep(.66, .8, vn(x / 420, yy / 6, 15) * .7 + vn(x / 150, yy / 40, 16) * .3) * .22;
      const v = 1 + pass + (vn(x / 1.6, y / 1.6, 17) - .5) * .03, i = (y * W + x) * 4;
      px[i] = clamp(lerp(bc[0] * v, bt[0], light), 0, 255); px[i + 1] = clamp(lerp(bc[1] * v, bt[1], light), 0, 255); px[i + 2] = clamp(lerp(bc[2] * v, bt[2], light), 0, 255); px[i + 3] = 255;
    }
    g.putImageData(id, 0, 0); BG.blue = cv;
    // finish: paper tooth multiplied over everything (so paint sits IN the paper) + a breath of vignette
    cv = mk(W, H); g = cv.getContext('2d'); id = g.createImageData(W, H); px = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = 1 - Math.max(0, vn(x / 1.4, y / 1.4, 21) * .6 + vn(x / 3.1, y / 3.1, 22) * .4 - .52) * .09;
      const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2), vg = 1 - sstep(.75, 1.5, Math.hypot(dx, dy)) * .07;
      const i = (y * W + x) * 4, v = 255 * t * vg; px[i] = v; px[i + 1] = v * .997; px[i + 2] = v * .99; px[i + 3] = 255;
    }
    g.putImageData(id, 0, 0); TOOTH = cv;
  }
  // paintBackground(ctx,'paper'|'blue') — fills the whole 1920×1080 frame; ignores the current transform.
  function paintBackground(ctx, kind = 'paper') { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(BG[kind] || BG.paper, 0, 0); ctx.restore(); }
  // paintFinish(ctx) — call once after the scene: multiplies paper tooth + faint vignette over the frame.
  function paintFinish(ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(TOOTH, 0, 0); ctx.restore(); }
  // withCamera(ctx,cx,cy,zoom,fn) — draw fn() as seen by a camera centred on (cx,cy) at `zoom`.
  function withCamera(ctx, cx, cy, zoom, fn) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy); fn(); ctx.restore(); }

  // initStyle({variant,fontUrl}) — load the handwriting font, decode the photo detail map, bake
  // the backgrounds. Await it before the first frame. Safe to call twice.
  async function initStyle(o = {}) {
    if (o.variant) S.variant = o.variant;
    if (S.ready) return S;
    const fontUrl = o.fontUrl || new URL('../fonts/ChenYuluoyan-2.0-Thin.ttf', SCRIPT_SRC).href;
    try { const ff = new FontFace('ChenYuluoyan 2.0 Thin', `url("${fontUrl}")`); await ff.load(); document.fonts.add(ff); }
    catch (e) { console.warn('STYLE: handwriting font failed to load', e); }
    await loadDetail();
    buildBackgrounds(); printSprite();
    S.ready = true; return S;
  }

  Object.assign(S, { initStyle, paintBackground, paintFinish, paintDot, paintPress, paintStroke, paintSplatter, paintScribbleRing, paintText, withCamera, _noise: { vn, fbm, rnd } });
  window.STYLE = S;
})();
