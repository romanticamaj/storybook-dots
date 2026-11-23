(() => {
'use strict';
// p21 — tickle page: dots laughing in wiggly curved strokes (book photo 1000084993)
// laughter syllables (喔呼呼 = blue, 啊哈哈 = red), from spectral-flux onsets + vowel classification
const OL = [371.80, 372.02, 372.14, 372.28, 372.52, 374.78, 375.08, 375.24, 375.39, 375.63, 375.73, 375.93, 376.16];
const AL = [373.22, 373.38, 373.52, 373.66, 373.84, 376.46, 376.61, 376.77, 377.01, 377.25, 377.47, 377.92, 378.11];
const TICKLE = [368.53, 368.73, 368.93, 369.5, 369.77, 370.07, 370.4, 370.75, 371.1, 371.4];
const DOTS = [], ARCS = [];
{
  const R = rng(2121);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
    const blue = (row + col) % 2 === 0;
    DOTS.push({ x: 190 + col * 308 + (R() - .5) * 120, y: 165 + row * 285 + (R() - .5) * 100, r: 36 + R() * 8, blue, seed: 2130 + row * 6 + col, ph: R() * 6.28, tin: 367.3 + R() * 1.0 });
  }
  // two "laugh lines" hugging each dot, like brackets shaking around it
  const cnt = [0, 0];
  DOTS.forEach((d, i) => {
    const a0 = R() * 6.28;
    for (let k = 0; k < 2; k++) {
      const a = a0 + k * (2.4 + R() * 1.4), rad = 78 + R() * 62, span = 1.2 + R() * 1.0;
      ARCS.push({ d, a, rad, span, w: 8 + R() * 3, ph: R() * 6.28, off: (R() - .5) * 30, n: cnt[d.blue ? 0 : 1]++ });
    }
  });
  for (const a of ARCS) { const L = a.d.blue ? OL : AL, tot = cnt[a.d.blue ? 0 : 1]; a.tb = L[Math.floor(a.n * L.length / tot)] + (a.n % 2) * .03; }
}
const kick = (t, L) => { let k = 0; for (const b of L) if (t >= b) k += Math.max(0, 1 - (t - b) / .4); return Math.min(1.4, k); };
const SH = [[371.80, '喔呼呼！', 520, 318, 84, -.08, 1.2], [373.22, '啊哈哈！', 1390, 322, 84, .08, 1.2], [374.78, '喔呼呼呼！', 640, 610, 84, .06, 1.5], [376.46, '啊哈哈哈！', 1290, 600, 84, -.07, 1.0], [377.47, '啊——！', 960, 460, 150, -.04, 1.2]];
SCENES.push({
  id: 'p21', t0: 367.0, t1: 383.6, bg: 'paper',
  beats: [...OL, ...AL].sort((a, b) => a - b),
  cam: camKeys([HOLD(367.0, 960, 500, 1.0), HOLD(371.5, 960, 500, 1.0), HOLD(372.0, 780, 470, 1.2), HOLD(373.0, 780, 470, 1.2), HOLD(373.5, 1140, 470, 1.2), HOLD(374.5, 1140, 470, 1.2), HOLD(375.0, 780, 520, 1.2), HOLD(376.3, 780, 520, 1.2), HOLD(376.8, 1140, 520, 1.2), HOLD(377.4, 1100, 500, 1.2), HOLD(378.2, 960, 500, 1.0)]),
  draw(ctx, t) {
    const kb = kick(t, OL), kr = kick(t, AL);
    const after = t > 378.6 ? .12 + env(t) * .5 : 0;        // still giggling under the last line
    const bluePh = (t > 371.7 && t < 373.1) || (t > 374.6 && t < 376.4), redPh = (t >= 373.1 && t < 374.6) || (t >= 376.4 && t < 378.5);
    const scream = t > 377.47 && t < 378.4 ? env(t) : 0;
    ctx.lineCap = 'round';
    for (const a of ARCS) {
      const p = E.out(seg(t, a.tb, a.tb + .22)); if (p <= 0) continue;
      const k = (a.d.blue ? kb : kr) + after + (a.d.blue ? 0 : scream * .6);
      const rot = Math.sin(t * 31 + a.ph) * .17 * k, rad = a.rad * (1 + Math.sin(t * 26 + a.ph * 2) * .06 * k);
      const cx = a.d.x + Math.cos(a.a) * a.off, cy = a.d.y + Math.sin(a.a) * a.off;
      ctx.save(); ctx.globalAlpha = a.d.blue ? (redPh ? .4 : 1) : (bluePh ? .4 : 1);
      ctx.strokeStyle = a.d.blue ? C.blue : C.red; ctx.lineWidth = a.w;
      ctx.beginPath(); ctx.arc(cx, cy, rad, a.a + rot - a.span / 2 * p, a.a + rot + a.span / 2 * p); ctx.stroke();
      ctx.restore();
    }
    DOTS.forEach((d, i) => {
      const L = d.blue ? OL : AL, k = (d.blue ? kb : kr) + after + (d.blue ? 0 : scream * .6);
      const jx = Math.sin(t * 37 + d.ph) * 7 * k, jy = Math.cos(t * 33 + d.ph) * 7 * k;
      const al = d.blue ? (redPh ? .4 : 1) : (bluePh ? .4 : 1);
      // being tickled: a quick wriggle under the finger
      const tk = TICKLE.map((tb, n) => (n * 7 + 3) % DOTS.length === i ? tb : 0).filter(Boolean);
      let wr = 0; for (const tb of tk) wr += t >= tb ? Math.max(0, 1 - (t - tb) / .5) : 0;
      popDot(ctx, t, d.tin, d.x + jx + Math.sin(t * 50) * 5 * wr, d.y + jy, d.r * (1 + k * .08), d.blue ? C.blue : C.red, d.seed, [...L, ...tk], { alpha: al });
      for (const tb of tk) if (t < tb + 1.2) press(ctx, t, d.x, d.y, d.r, tb, false, { color: d.blue ? C.blue : C.red, rings: 1, loud: .25 });
      HITS.push({ x: d.x, y: d.y, r: d.r, color: d.blue ? C.blue : C.red });
    });
    for (const [tb, s, x, y, size, rot, life] of SH) shout(ctx, t, tb, s, x, y, size, { rot, life });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 368.07, t1: 370.8, s: '給他們搔搔癢，讓他們笑個不停，好嗎？', x: GX, y: 990, size: 58, out: 371.5 });
    cue(ctx, t, { t0: 380.07, t1: 381.9, s: '實在是太好笑了啦！', x: GX, y: 990, size: 66 });
  },
});
})();
