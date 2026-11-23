(() => {
'use strict';
// p12 — 好多好多的「喔！」: one big round crowd of dots; the rapid-fire chant makes the whole crowd bounce.
const CXc = 960, CYc = 490, RAD = 360, N = 76;
const CHANT = [185.18, 185.34, 185.51, 185.66, 185.78, 185.93, 186.08, 186.21, 186.45, 186.58, 186.72, 187.14, 187.27, 187.52, 187.66, 187.88, 188.07, 188.22, 188.34, 188.47, 188.67];
const DOTS = [];
{
  const R = rng(1201);
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 + (R() - .5) * .18, d = RAD * Math.sqrt((i + .6) / N);
    DOTS.push({ x: CXc + Math.cos(a) * d + (R() - .5) * 8, y: CYc + Math.sin(a) * d + (R() - .5) * 8, r: 29 + R() * 4, tin: 181.62 + (d / RAD) * 1.7 + R() * .25, hits: [], ph: R() * 6.28, seed: 1300 + i });
  }
  CHANT.forEach(b => { let n = 0; DOTS.forEach(d => { if (R() < .3) { d.hits.push(b); if (n++ < 2) (d.press = d.press || []).push(b); } }); });
  DOTS.forEach(d => d.hits.push(190.5 + (d.x - 600) / 3000));
}
const SH = [];
{
  const R = rng(1207);
  CHANT.forEach((b, i) => { const side = i % 2 ? 1 : -1; SH.push([b, CXc + side * (RAD + 150 + R() * 230), 190 + ((i * 7) % 11) / 10 * 620 + R() * 30, 52 + R() * 34, side * (.04 + R() * .08)]); });
}
SCENES.push({
  id: 'p12', t0: 179.6, t1: 193.0, bg: 'paper',
  beats: CHANT.concat([179.67]),
  cam: camKeys([HOLD(179.6, 960, 540, 1.0), HOLD(184.7, 960, 540, 1.0), HOLD(185.5, 960, 505, 1.12), HOLD(188.7, 960, 505, 1.12), HOLD(189.7, 960, 540, 1.0)]),
  draw(ctx, t) {
    const on = t > 185.1 && t < 188.9 ? env(t) : 0;
    for (const d of DOTS) {
      const jx = Math.sin(t * 31 + d.ph) * on * 5, jy = Math.cos(t * 27 + d.ph * 1.7) * on * 5;
      popDot(ctx, t, d.tin, d.x + jx, d.y + jy, d.r * (1 + on * .06), C.blue, d.seed, d.hits);
      HITS.push({ x: d.x, y: d.y, r: d.r, color: C.blue });
      if (d.press) for (const b of d.press) if (t >= b && t < b + 1.4) press(ctx, t, d.x, d.y, d.r, b, false, { loud: .3, rings: 1 });
    }
    shout(ctx, t, 179.67, '哇！', 960, 470, 170, { rot: -.06, life: 1.3 });
    for (const [b, x, y, s, rot] of SH) shout(ctx, t, b, '喔！', x, y, s, { rot, life: .75 });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 180.88, t1: 183.0, s: '現在，這裡有好多好多的「喔！」', x: GX, y: 985, size: 56, out: 183.1 });
    cue(ctx, t, { t0: 183.3, t1: 183.8, s: '怎麼辦？', x: GX, y: 985, size: 64, out: 184.9 });
    cue(ctx, t, { t0: 189.86, t1: 190.8, s: '做得真棒！', x: GX, y: 985, size: 84 });
  },
});
})();
