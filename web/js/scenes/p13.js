(() => {
'use strict';
// p13 — the longest 喔 in the world: a rectangular spiral of shrinking dots. The voice itself pushes the
// paint along the path (progress = cumulative loudness of the long 喔), the camera leans after the head.
const WP = [[150, 175], [1770, 175], [1770, 800], [190, 800], [190, 490], [1400, 490]];
const RK = [[94, 90], [90, 86], [86, 78], [74, 60], [58, 3]];
const SL = [], CUM = [0];
for (let i = 0; i < WP.length - 1; i++) { SL.push(Math.hypot(WP[i + 1][0] - WP[i][0], WP[i + 1][1] - WP[i][1])); CUM.push(CUM[i] + SL[i]); }
const LEN = CUM[CUM.length - 1];
function locate(s) { s = clamp(s, 0, LEN - .001); let i = 0; while (i < SL.length - 1 && s > CUM[i + 1]) i++; return [i, (s - CUM[i]) / SL[i]]; }
function posAt(s) { const [i, u] = locate(s); return [lerp(WP[i][0], WP[i + 1][0], u), lerp(WP[i][1], WP[i + 1][1], u)]; }
function radAt(s) { const [i, u] = locate(s); return lerp(RK[i][0], RK[i][1], u); }
const DOTS = [{ s: 0, r: 108, x: WP[0][0], y: WP[0][1] }];
for (let s = 162; s < LEN;) { const r = radAt(s), p = posAt(s); DOTS.push({ s, r, x: p[0], y: p[1] }); s += Math.max(r * 1.42, 7); }
const T0 = 212.53, T1 = 226.71;
let cum = null;
function prep() {
  cum = []; let s = 0;
  for (let x = T0; x <= T1 + .001; x += 1 / 60) { s += .15 + env(x); cum.push(s); }
  const tot = cum[cum.length - 1];
  for (let k = 0; k < cum.length; k++) cum[k] /= tot;
  let k = 0;
  for (const d of DOTS) { const u = d.s / LEN * .985; while (k < cum.length - 1 && cum[k] < u) k++; d.t = T0 + k / 60; }
  DOTS[0].t = T0;
}
function prog(t) { if (!cum) prep(); const i = Math.floor((t - T0) * 60); return i < 0 ? 0 : cum[Math.min(i, cum.length - 1)]; }
const head = t => posAt(prog(t) * LEN);
const keysA = camKeys([HOLD(193, 400, 290, 1.55), HOLD(202.9, 400, 290, 1.55), HOLD(205.2, 960, 540, 1.0), HOLD(208.2, 960, 540, 1.0), HOLD(209.4, 430, 300, 1.45), HOLD(211.6, 430, 300, 1.45)]);
const follow = t => { const h = head(t); return { x: lerp(960, h[0], .45), y: lerp(500, h[1], .45), z: 1.22 }; };
const mix = (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z, b.z, p) });
const TAIL = { x: 1150, y: 400, z: 1.55 }, WIDE = { x: 960, y: 540, z: 1.0 };
SCENES.push({
  id: 'p13', t0: 193.0, t1: 231.2, bg: 'paper',
  beats: [199.31, 210.95, 212.53],
  cam(t) {
    if (t < 211.6) return keysA(t);
    if (t < 213.0) return mix(keysA(211.6), follow(t), E.inOut(seg(t, 211.6, 213.0)));
    if (t < 226.8) return follow(t);
    if (t < 229.0) return mix(follow(226.8), TAIL, E.inOut(seg(t, 226.8, 227.9)));
    return mix(TAIL, WIDE, E.inOut(seg(t, 229.0, 230.3)));
  },
  draw(ctx, t) {
    const P = prog(t);
    // ghost of the whole path: shows where the sound will travel
    for (let i = DOTS.length - 1; i >= 1; i--) {
      const d = DOTS[i], g = 203.9 + d.s / LEN * 2.0;
      if (t > g && t < d.t + .25) dot(ctx, d.x, d.y, d.r * E.out(seg(t, g, g + .3)), C.blue, 1400 + i, { alpha: .2 * (1 - seg(t, d.t, d.t + .25)) });
    }
    // the painted path so far
    for (let i = DOTS.length - 1; i >= 1; i--) {
      const d = DOTS[i]; if (t < d.t - .05) continue;
      popDot(ctx, t, d.t - .05, d.x, d.y, d.r, C.blue, 1400 + i, [227.72 + i * .012]);
      if (d.r > 18 && t < d.t + 2.4) press(ctx, t, d.x, d.y, d.r, d.t, false, { loud: .15, rings: 1 });
    }
    // the first dot: finger rests on it, it breathes in, then lets the sound go
    const d0 = DOTS[0];
    const breath = 1 + .1 * Math.sin(Math.PI * seg(t, 200.7, 202.9)) + .17 * E.inOut(seg(t, 208.4, 209.5)) * (1 - E.inOut(seg(t, 212.5, 214.5)));
    popDot(ctx, t, 193.6, d0.x, d0.y, d0.r * breath, C.blue, 1400, [199.31, 210.95, 212.53]);
    HITS.push({ x: d0.x, y: d0.y, r: d0.r, color: C.blue });
    press(ctx, t, d0.x, d0.y, d0.r, 197.32);
    press(ctx, t, d0.x, d0.y, d0.r, 199.31);
    press(ctx, t, d0.x, d0.y, d0.r * breath, 212.53, false, { loud: .8, rings: 3 });
    // the long 喔———— grows with the voice, inside the spiral
    const a = vis(t, 212.55, 226.9, .3);
    if (a > 0) txt(ctx, '喔———————————', 330, 335, 100, { reveal: 1 + P * 12, alpha: a });
    STYLE.paintSplatter(ctx, 1405, 490, 70, C.blue, 31, seg(t, T1 - .1, T1 + .5), { n: 7, dir: 0, cone: 1.4 });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { x: GX, y: 985, size: 56, ...o });
    c({ t0: 195.5, t1: 199.97, s: '接下來，把你的手指放在左上角的點點上', out: 200.3 });
    c({ t0: 200.67, t1: 202.1, s: '深吸一口氣', size: 64, out: 203.0 });
    c({ t0: 203.39, t1: 206.2, s: '我們要發出全世界最長的「喔——」', out: 206.7 });
    c({ t0: 207.09, t1: 208.0, s: '準備好了嗎？', size: 64, out: 208.1 });
    c({ t0: 208.39, t1: 209.2, s: '來，吸氣！', size: 64, out: 210.5 });
    c({ t0: 210.95, t1: 211.4, s: '開始！', size: 84, out: 212.2 });
    c({ t0: 227.72, t1: 228.75, s: '我沒氣了耶', size: 60, out: 228.9 });
    c({ t0: 229.19, t1: 230.15, s: '你還有氣嗎？', size: 60 });
  },
});
})();
