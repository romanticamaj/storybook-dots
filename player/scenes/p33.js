(() => {
'use strict';
// p33 — the language nobody understands: one target per gibberish syllable
const ARCH = [[110, 1130], [110, 760], [112, 420], [140, 240], [280, 130], [420, 240], [448, 420], [450, 760], [450, 1130]];
const ON = [653.57, 653.72, 653.95, 654.15, 654.80, 655.18, 655.46, 656.15, 656.35, 656.54, 656.71, 657.18, 657.94, 658.29, 658.54, 658.67];
const b = '#1c46a8', r = '#d7281f', y = '#f2be1a', p = null;   // p = paper
// [x, y, radius, layers outer→inner]
const TG = [
  [280, 310, 100, [b, p, p, b, p]], [280, 800, 64, [b, p, r, p, y]], [455 + 85, 815, 30, [r]], [680, 790, 72, [r, p, y, p, b]],
  [800, 690, 46, [b, p, r]], [870, 610, 38, [r, p, b, p]], [945, 550, 34, [b, p, r, p]], [1035, 540, 50, [r, p, y, r]],
  [1115, 590, 28, [r, p, r]], [1170, 655, 34, [r]], [1250, 730, 46, [r, p, b]], [1370, 750, 80, [r, p, b]],
  [1480, 660, 42, [b, p, y]], [1550, 560, 70, [r, p, y, b]], [1640, 480, 30, [b, p, r]], [1640, 300, 150, null],
];
const PHRASE = [[653.57, '喔啊！', 560, 560], [654.80, '哇嗚喔啊', 760, 400], [656.15, '啊哇哇喔喔', 1180, 400], [657.94, '哇喔喔？', 1280, 560]];
function target(ctx, t, tb, x, y0, R, cols, seed, pulse) {
  const n = cols.length;
  cols.forEach((c, i) => popDot(ctx, t, tb + i * .035, x, y0, R * (n - i) / n * (1 + pulse * .06), c || C.paper, seed + i, [tb]));
}
SCENES.push({
  id: 'p33', t0: 646.5, t1: 665.0, bg: 'paper',
  beats: ON.slice(),
  cam: camKeys([HOLD(646.5, 960, 540, 1.0), HOLD(652.9, 960, 540, 1.0), HOLD(653.7, 620, 570, 1.25), HOLD(654.4, 640, 580, 1.25), HOLD(655.6, 900, 600, 1.3), HOLD(657.2, 1200, 600, 1.3), HOLD(658.6, 1400, 520, 1.3), HOLD(659.4, 1400, 500, 1.3), HOLD(660.6, 960, 540, 1.0)]),
  draw(ctx, t) {
    STYLE.paintStroke(ctx, ARCH, 9, C.blue, 3301, E.inOut(seg(t, 647.2, 649.2)), { dry: .1, sheer: 0 });
    const tail = t > 658.6 && t < 660 ? env(t) : 0;
    TG.forEach(([x, y0, R, cols], i) => {
      const tb = ON[i], wig = t > 661.2 && t < 663.7 ? Math.sin(t * 14 + i) * 5 * env(t) : 0;
      if (cols) target(ctx, t, tb, x, y0 + wig, R, cols, 3310 + (i % 4) * 5, 0);
      else {   // the big one at the end: three overlapping discs
        popDot(ctx, t, tb, x, y0 + wig, R * (1 + tail * .08), C.red, 3340, [tb]);
        popDot(ctx, t, tb + .06, x + 8, y0 + 30 + wig, R * .66 * (1 + tail * .08), C.blue, 3341, [tb]);
        popDot(ctx, t, tb + .12, x + 18, y0 + 44 + wig, R * .42 * (1 + tail * .08), C.yellow, 3342, [tb]);
      }
      HITS.push({ x, y: y0, r: R, color: i % 2 ? C.red : C.blue });
    });
    for (const [tb, s, x, y0] of PHRASE) shout(ctx, t, tb, s, x, y0, 74, { rot: -.05, life: 1.25 });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { size: 56, x: 1010, y: 990, ...o });
    c({ t0: 647.34, t1: 648.1, s: '哎呦喂呀！', out: 648.2, size: 62 });
    c({ t0: 648.38, t1: 651.7, s: '他們還發明了一種沒有人能聽得懂的話語', size: 52, out: 651.9 });
    c({ t0: 652.18, t1: 652.8, s: '這是什麼？', out: 653.5, size: 62 });
    c({ t0: 661.27, t1: 663.0, s: '太困難了吧！', size: 64 });
  },
});
})();
