(() => {
'use strict';
// p08 — 越來越大聲: four dots, small → huge. The camera starts on the little one and widens with the voice.
const Y = 490;
const D = [
  { x: 150, r: 44, tb: 74.14, tin: 63.2, sz: 56 },
  { x: 440, r: 112, tb: 75.41, tin: 70.65, sz: 90 },
  { x: 860, r: 180, tb: 76.87, tin: 71.13, sz: 132 },
  { x: 1500, r: 345, tb: 78.48, tin: 71.63, sz: 250 },
];
SCENES.push({
  id: 'p08', t0: 62.6, t1: 83.5, bg: 'paper',
  beats: D.map(d => d.tb),
  cam: camKeys([HOLD(62.6, 330, 490, 1.7), HOLD(68.6, 330, 490, 1.7), HOLD(70.9, 960, 520, 1.0), HOLD(72.7, 960, 520, 1.0),
    HOLD(73.9, 330, 490, 1.8), HOLD(74.8, 330, 490, 1.8), HOLD(75.35, 470, 490, 1.6), HOLD(76.3, 470, 490, 1.6),
    HOLD(76.85, 760, 490, 1.3), HOLD(77.9, 760, 490, 1.3), HOLD(78.6, 960, 520, 1.0)]),
  draw(ctx, t) {
    D.forEach((d, i) => {
      const live = seg(t, d.tb - .1, d.tb + .05);
      const a = i === 0 ? 1 : lerp(.28, 1, live);
      const act = t > d.tb && t < d.tb + 1.3 ? env(t) : 0;
      const r = d.r * (1 + act * (i === 3 ? .03 : .08));
      let sx = 0, sy = 0;
      if (i === 3 && t > d.tb && t < d.tb + 1.2) { const k = 1 - seg(t, d.tb, d.tb + 1.2); sx = Math.sin(t * 90) * 13 * k; sy = Math.cos(t * 70) * 5 * k; }
      popDot(ctx, t, d.tin, d.x + sx, Y + sy, r, C.blue, 810 + i, [d.tb, 81.25 + i * .07], { alpha: a });
      HITS.push({ x: d.x, y: Y, r: d.r, color: C.blue });
      press(ctx, t, d.x + sx, Y + sy, r, d.tb, false, { loud: .2 + i * .27, rings: i === 3 ? 3 : 2 });
      if (i < 3) shout(ctx, t, d.tb, '喔！', d.x + (i === 2 ? -30 : 0), Y - d.r - 30 - d.sz * .45, d.sz, { rot: i % 2 ? .07 : -.07 });
      else {
        ctx.save(); ctx.globalAlpha = 1 - seg(t, d.tb + .9, d.tb + 1.8);
        STYLE.paintSplatter(ctx, d.x, Y, d.r * 1.45, C.blue, 8, seg(t, d.tb, d.tb + .4), { n: 14 });
        ctx.restore();
        shout(ctx, t, d.tb, '喔！', d.x - 10 + sx, Y - 20 + sy, d.sz, { rot: -.05, color: C.white, life: 1.5 });
      }
    });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { x: GX, y: 985, size: 56, ...o });
    c({ t0: 66.73, t1: 67.5, s: '很棒喔！', size: 72, out: 68.0 });
    c({ t0: 68.43, t1: 72.2, s: '再來試試看，越來越大聲呢？', out: 73.5 });
    c({ t0: 80.85, t1: 81.9, s: '好棒喔！', size: 84 });
  },
});
})();
