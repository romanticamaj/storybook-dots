(() => {
'use strict';
// p29 — trampoline contest: each contestant's bouncing line is drawn by the voice
const TAU = Math.PI * 2;
// red: tall bounces with a loop at every landing (4 landings = 4 「啊！」)
const RED = [];
for (let k = 0; k <= 96; k++) { const th = -Math.PI + k / 96 * 8 * Math.PI; RED.push([200 + 19 * (th + Math.PI) - 52 * Math.sin(th), 495 + 310 * Math.cos(th)]); }
// yellow: a coil that spirals down (5 curls = 5 「哇嗚！」)
const YEL = [];
for (let k = 0; k <= 90; k++) { const u = k / 90, th = u * 5 * TAU; YEL.push([960 + (55 + 85 * u) * Math.sin(th), 205 + 590 * u - (38 + 50 * u) * Math.cos(th)]); }
// blue: drops like a stone, then a scratchy zigzag
const BLU = [[1650, 170], [1610, 330], [1565, 520], [1515, 720], [1490, 830]];
{ const R = rng(2907); for (let k = 0; k < 22; k++) BLU.push([1480 - k * 13 + (k % 2 ? 78 : -60) * (.7 + R() * .5), 800 + (k % 2 ? -70 : 50) * (.6 + R() * .7) + k * 2]); }
const KR = [[563.2, 0], [563.45, .125], [564.3, .375], [564.91, .625], [565.49, .875], [565.9, 1]];
const KY = [[566.5, 0], [566.75, .1], [567.3, .3], [567.85, .5], [568.15, .7], [568.4, .9], [569.3, 1]];
const KB = [[569.72, 0], [570.0, .42], [572.2, 1]];
const kp = (t, K) => { if (t <= K[0][0]) return 0; for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], seg(t, K[i][0], K[i + 1][0])); return 1; };
const B_RED = [563.45, 564.3, 564.91, 565.49], B_YEL = [566.6, 567.25, 567.8, 568.12, 568.35], B_BLU = [569.73, 569.86, 570.03, 570.18, 570.33, 570.47, 570.64];
const POPS = [553.3, 553.56, 553.82];
function rider(ctx, t, pts, K, color, seed, tb, r, hits, alpha, sun) {
  const p = kp(t, K);
  const head = STYLE.paintStroke(ctx, pts, 15, color, seed, p, { dry: .12, sheer: 0 }) || pts[0];
  const live = p > 0 && p < 1 ? env(t) : 0, rr = r * (1 + live * .18);
  popDot(ctx, t, tb, head[0], head[1], rr, color, seed + 1, hits, { alpha });
  if (sun) for (let j = 0; j < 10; j++) { const a = j / 10 * TAU + t * (p > 0 && p < 1 ? 5 : 0); popDot(ctx, t, tb + .12, head[0] + Math.cos(a) * rr * 1.5, head[1] + Math.sin(a) * rr * 1.5, 6, color, seed + 2 + (j % 3), hits, { alpha }); }
  return head;
}
SCENES.push({
  id: 'p29', t0: 551.5, t1: 576.0, bg: 'paper',
  beats: [...POPS, 559.46, 561.95, ...B_RED, ...B_YEL, ...B_BLU, 573.25],
  cam: camKeys([HOLD(551.5, 960, 540, 1.0), HOLD(560.0, 960, 540, 1.0), HOLD(561.0, 500, 540, 1.28), HOLD(566.0, 500, 540, 1.28), HOLD(566.6, 960, 540, 1.28), HOLD(569.4, 960, 540, 1.28), HOLD(569.95, 1420, 540, 1.28), HOLD(572.4, 1420, 540, 1.28), HOLD(573.5, 960, 540, 1.0)]),
  draw(ctx, t) {
    const turn = t < 560.2 || t > 572.6 ? -1 : t < 566.2 ? 0 : t < 569.55 ? 1 : 2;
    const al = i => (turn < 0 || turn === i ? 1 : .3);
    const ready = [559.46, 561.95];
    rider(ctx, t, RED, KR, C.red, 2910, POPS[0], 40, [POPS[0], POPS[1], POPS[2], ...ready, ...B_RED], al(0), false);
    rider(ctx, t, YEL, KY, C.yellow, 2920, POPS[1], 36, [POPS[1], POPS[2], ready[0], ...B_YEL], al(1), true);
    rider(ctx, t, BLU, KB, C.blue, 2930, POPS[2], 38, [POPS[2], ready[0], ...B_BLU], al(2), false);
    B_RED.forEach((b, i) => { const x = 200 + 19 * (i * TAU + Math.PI); shout(ctx, t, b, '啊！', x + 6, 905, 76, { rot: (i % 2 ? .08 : -.08), life: .8 }); STYLE.paintSplatter(ctx, x, 805, 70, C.red, 2940 + i, seg(t, b, b + .3), { n: 6 }); });
    B_YEL.forEach((b, i) => { const u = (2 * i + 1) / 10; shout(ctx, t, b, '哇嗚！', 960 + 270 + 50 * u + (i % 2) * 40, 215 + 590 * u, 70, { rot: (i % 2 ? -.08 : .08), life: .8 }); });
    const Rb = rng(2950);
    B_BLU.forEach((b, i) => shout(ctx, t, b, '喔！', 1130 + i * 72, (i % 2 ? 540 : 650) + Rb() * 20, 58, { rot: (Rb() - .5) * .3, life: .6 }));
    STYLE.paintSplatter(ctx, 1400, 830, 190, C.blue, 2951, seg(t, 570.0, 572.2), { n: 14 });
    shout(ctx, t, 573.25, '哇！', 1300, 330, 150, { rot: -.06, life: 1.3 });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { size: 58, x: GX, y: 990, ...o });
    c({ t0: 552.4, t1: 554.9, s: 'OK，彈跳床大賽開始囉！', out: 555.6 });
    c({ t0: 555.86, t1: 557.6, s: '這個速度會有點快喔', out: 558.5 });
    c({ t0: 558.86, t1: 559.8, s: '我們來預備……', out: 560.2 });
    c({ t0: 560.32, t1: 561.2, s: '「啊」選手先囉', out: 561.8 });
    c({ t0: 561.95, t1: 562.3, s: '開始！', size: 84, out: 563.0 });
    c({ t0: 573.86, t1: 575.3, s: '實在是太厲害了！', size: 62 });
  },
});
})();
