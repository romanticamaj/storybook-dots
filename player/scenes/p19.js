(() => {
'use strict';
// p19 — 喔 and 啊 chat in speech bubbles (book photo 1000084991)
const B = { x: 360, y: 830, r: 125 }, R = { x: 1560, y: 840, r: 125 };
const OB = [336.99, 337.15, 337.29, 337.46, 337.64, 338.26, 339.05];                                   // 喔 chant
const RA = [339.59, 339.69, 339.80, 339.94, 340.07, 340.17, 340.37, 340.52, 340.76];           // 啊 chant, first breath
const RB = [341.11, 341.21, 341.47, 341.68, 341.98, 342.25];                                           // 啊 chant, second breath
function row(times, radii, x0, y, gap, color, seed) {
  let x = x0; return times.map((tb, i) => { const r = radii[i]; x += r; const d = { tb, x, y: y + (i % 2 ? 5 : -5), r, color, seed: seed + i }; x += r + gap; return d; });
}
const BUB = [
  { c: C.blue, cx: 760, cy: 330, rx: 470, ry: 115, ang: 2.45, dl: .09, tip: [402, 668], a: 336.3, b: 336.95, dots: row(OB, [44, 44, 44, 44, 64, 80, 34], 340, 330, 22, C.blue, 1910) },
  { c: C.red, cx: 1180, cy: 590, rx: 380, ry: 85, ang: .78, dl: .1, tip: [1548, 702], a: 339.1, b: 339.56, dots: row(RA, [30, 30, 30, 32, 32, 30, 36, 32, 34], 826, 590, 16, C.red, 1930) },
  { c: C.red, cx: 985, cy: 862, rx: 250, ry: 68, ang: 0, dl: .22, tip: [1405, 852], a: 340.88, b: 341.12, dots: row(RB, [26, 26, 30, 34, 26, 38], 765, 862, 16, C.red, 1950) },
];
function bubble(ctx, b, p) {
  if (p <= 0) return;
  const L = Math.PI * (3 * (b.rx + b.ry) - Math.sqrt((3 * b.rx + b.ry) * (b.rx + 3 * b.ry))) + 2 * Math.hypot(b.tip[0] - b.cx - Math.cos(b.ang) * b.rx, b.tip[1] - b.cy - Math.sin(b.ang) * b.ry);
  ctx.save(); ctx.strokeStyle = b.c; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (p < 1) ctx.setLineDash([L * p, L * 2]);
  ctx.beginPath(); ctx.ellipse(b.cx, b.cy, b.rx, b.ry, 0, b.ang + b.dl, b.ang - b.dl + Math.PI * 2); ctx.lineTo(b.tip[0], b.tip[1]); ctx.closePath(); ctx.stroke();
  ctx.restore();
}
const ALL_O = [333.88, ...OB], ALL_A = [334.24, ...RA, ...RB];
const joy = (t, ph) => (t > 343.4 ? Math.max(0, Math.sin((t - 343.4) * 5.2 + ph)) * 16 * (1 - seg(t, 345.2, 346.2)) : 0);   // happy bounce on 「一起來玩」
SCENES.push({
  id: 'p19', t0: 331.5, t1: 348.0, bg: 'paper',
  beats: [333.02, 333.88, 334.24, ...OB, ...RA, ...RB],
  cam: camKeys([HOLD(331.5, 960, 700, 1.2), HOLD(335.9, 960, 700, 1.2), HOLD(336.8, 720, 570, 1.3), HOLD(339.0, 760, 570, 1.3), HOLD(339.7, 1200, 640, 1.3), HOLD(340.8, 1200, 660, 1.3), HOLD(341.4, 1160, 740, 1.3), HOLD(342.6, 1160, 740, 1.3), HOLD(343.8, 960, 540, 1.0)]),
  draw(ctx, t) {
    const blueTalk = t > 336.5 && t < 339.3, redTalk = t >= 339.3 && t < 342.7;
    const ba = redTalk ? .32 : 1, ra = blueTalk ? .32 : 1;
    const wow = Math.max(0, bump(t, 333.02, .5)) * 34;
    for (const b of BUB) {
      const dim = b.c === C.blue ? (redTalk ? .45 : 1) : (blueTalk ? .45 : 1);
      ctx.save(); ctx.globalAlpha = dim;
      bubble(ctx, b, E.inOut(seg(t, b.a, b.b)));
      for (const d of b.dots) popDot(ctx, t, d.tb, d.x, d.y, d.r, d.color, d.seed, [d.tb + .02]);
      ctx.restore();
    }
    popDot(ctx, t, 331.6, B.x, B.y - wow - joy(t, 0), B.r, C.blue, 1901, ALL_O, { alpha: ba });
    popDot(ctx, t, 331.75, R.x, R.y - wow * .9 - joy(t, 1.2), R.r, C.red, 1902, ALL_A, { alpha: ra });
    HITS.push({ x: B.x, y: B.y, r: B.r, color: C.blue }, { x: R.x, y: R.y, r: R.r, color: C.red });
    shout(ctx, t, 333.02, '哇！', 960, 640, 120, { rot: -.05, life: .9 });
    OB.forEach((tb, i) => shout(ctx, t, tb, '喔', B.x + 170 + (i % 3) * 46, B.y - 60 - (i % 2) * 70, i > 3 ? 70 : 52, { rot: i % 2 ? .1 : -.08, life: i > 3 ? .7 : .4 }));
    [...RA, ...RB].forEach((tb, i) => shout(ctx, t, tb, '啊', R.x + 130 + (i % 2) * 70, R.y - 130 - (i % 3) * 44, 54, { rot: i % 2 ? -.1 : .08, life: .36 }));
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 333.88, t1: 335.5, s: '「喔」跟「啊」在說什麼呢？', x: GX, y: 110, size: 60, out: 336.5 });
    cue(ctx, t, { t0: 343.45, t1: 345.1, s: '可以找朋友一起來玩喔！', x: GX, y: 110, size: 60, out: 347.3 });
  },
});
})();
