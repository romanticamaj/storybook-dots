(() => {
'use strict';
// p09 — 越來越小聲: five dots, huge → tiny, stepping down to the right. The camera leans in as the voice fades.
const D = [
  { x: 390, y: 440, r: 310, tb: 90.97, tin: 84.0, sz: 240 },
  { x: 990, y: 500, r: 180, tb: 92.93, tin: 86.9, sz: 120 },
  { x: 1370, y: 625, r: 92, tb: 95.07, tin: 87.3, sz: 70 },
  { x: 1570, y: 745, r: 48, tb: 96.84, tin: 87.7, sz: 40 },
  { x: 1680, y: 832, r: 16, tb: 98.64, tin: 88.1, sz: 22 },
];
SCENES.push({
  id: 'p09', t0: 83.5, t1: 103.5, bg: 'paper',
  beats: D.map(d => d.tb),
  cam: camKeys([HOLD(83.5, 960, 520, 1.0), HOLD(90.2, 960, 520, 1.0), HOLD(90.9, 760, 480, 1.08), HOLD(92.1, 760, 480, 1.08),
    HOLD(92.85, 990, 500, 1.4), HOLD(94.2, 990, 500, 1.4), HOLD(95.0, 1370, 620, 1.9), HOLD(96.1, 1370, 620, 1.9),
    HOLD(96.8, 1560, 730, 2.5), HOLD(97.9, 1560, 730, 2.5), HOLD(98.6, 1670, 815, 3.2), HOLD(99.8, 1670, 815, 3.2), HOLD(100.9, 960, 520, 1.0)]),
  draw(ctx, t) {
    D.forEach((d, i) => {
      const live = seg(t, d.tb - .1, d.tb + .05);
      const a = i === 0 ? 1 : lerp(.28, 1, live);
      const act = t > d.tb && t < d.tb + 1.0 ? env(t) : 0;
      const r = d.r * (1 + act * (i === 0 ? .03 : .07));
      let sx = 0;
      if (i === 0 && t > d.tb && t < d.tb + .8) sx = Math.sin(t * 90) * 11 * (1 - seg(t, d.tb, d.tb + .8));
      popDot(ctx, t, d.tin, d.x + sx, d.y, r, C.blue, 830 + i, [d.tb, 101.35 + i * .07], { alpha: a });
      HITS.push({ x: d.x, y: d.y, r: d.r, color: C.blue });
      press(ctx, t, d.x + sx, d.y, r, d.tb, false, { loud: Math.max(.05, .9 - i * .22), rings: i === 0 ? 3 : i < 3 ? 2 : 1 });
      if (i === 0) shout(ctx, t, d.tb, '喔！', d.x - 10 + sx, d.y - 20, d.sz, { rot: -.05, color: C.white, life: 1.4 });
      else shout(ctx, t, d.tb, '喔！', d.x + (i > 2 ? -d.r - d.sz * 1.3 : 0), d.y - (i > 2 ? 0 : d.r + 26 + d.sz * .45), d.sz, { rot: i % 2 ? .07 : -.07, color: i > 2 ? '#55524d' : C.ink });
    });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 85.5, t1: 88.6, s: '現在，要越來越小聲囉！', x: GX, y: 985, size: 56, out: 90.3 });
    cue(ctx, t, { t0: 100.71, t1: 102.0, s: '太棒了！', x: GX, y: 985, size: 84 });
  },
});
})();
