(() => {
'use strict';
// p28 — take them for a walk: 喔 = blue, 啊 = red, 哇嗚 = yellow sun, one dot per voiced sound
const YS = [610, 650, 690, 715, 705, 650, 575, 515, 490, 515, 575, 650, 705, 730, 760, 800, 850];
const SEQ = 'bry' + 'bry' + 'bry' + 'rby' + 'bry' + 'rb';
const T = [536.04, 536.68, 537.45, 538.39, 538.97, 539.47, 540.52, 541.12, 541.70, 542.65, 543.22, 543.72, 544.78, 545.31, 546.17, 547.19, 547.74];
const WALK = YS.map((y, i) => ({ x: 110 + 106 * i, y, k: SEQ[i], tb: T[i], i }));
const BIG = [[330, 120, 360], [960, -150, 330], [1640, 170, 360], [960, 900, 330], [50, 1020, 300], [1930, 1100, 190]];
const SHOUT_AT = d => {
  for (const [dx, dy] of [[0, -108], [0, 118], [80, -100], [-80, -100], [90, 105], [-90, 105]]) {
    const x = d.x + dx, y = d.y + dy;
    if (x > 100 && x < 1820 && BIG.every(([bx, by, br]) => Math.hypot(x - bx, y - by) > br + 62)) return [x, y];
  }
  return [d.x, d.y - 108];
};
WALK.forEach(d => { d.sh = SHOUT_AT(d); });
const camK = [HOLD(532.0, 960, 540, 1.0), HOLD(535.2, 960, 540, 1.0)];
WALK.forEach(d => camK.push(HOLD(d.tb, clamp(d.x, 640, 1280), clamp(d.y - 30, 400, 700), 1.5)));
camK.push(HOLD(548.0, 1280, 700, 1.5), HOLD(549.1, 960, 540, 1.0));
SCENES.push({
  id: 'p28', t0: 532.0, t1: 551.5, bg: 'paper',
  beats: T.slice(),
  cam: camKeys(camK),
  draw(ctx, t) {
    BIG.forEach(([x, y, r], i) => dot(ctx, x, y, r, C.blue, 2801 + i));
    for (const d of WALK) {
      const lit = t >= d.tb, col = d.k === 'b' ? C.blue : d.k === 'r' ? C.red : C.yellow;
      const a = lit ? 1 : .3;
      const wave = -Math.max(0, bump(t, 550.25 + d.i * .045, .5)) * 26;
      const hop = -Math.max(0, bump(t, d.tb, .5)) * 22;
      const y = d.y + wave + hop, tb = 533.9 + d.i * .05, hits = [d.tb];
      const r = d.k === 'r' ? 37 : d.k === 'b' ? 34 : 31;
      const g = lit ? 1 + .12 * (1 - seg(t, d.tb, d.tb + .6)) : 1;
      popDot(ctx, t, tb, d.x, y, r * g, col, 2820 + (d.i % 6), hits, { alpha: a });
      if (d.k === 'y') for (let j = 0; j < 10; j++) {
        const an = j / 10 * Math.PI * 2 + .3, rr = r * 1.48 * g;
        popDot(ctx, t, tb + .1, d.x + Math.cos(an) * rr, y + Math.sin(an) * rr, 5.5, col, 2830 + (j % 4), hits, { alpha: a });
      }
      HITS.push({ x: d.x, y: d.y, r, color: col });
      press(ctx, t, d.x, y, r * (d.k === 'y' ? 1.5 : 1), d.tb, false, { color: col, loud: .45, rings: 2 });
      const s = d.k === 'b' ? '喔！' : d.k === 'r' ? '啊！' : '哇嗚！';
      shout(ctx, t, d.tb, s, d.sh[0], d.sh[1], 66, { rot: (d.i % 2 ? .07 : -.07), life: .62 });
    }
  },
  text(ctx, t) {
    // both captions sit on the big blue shape at the bottom of the frame
    cue(ctx, t, { t0: 532.28, t1: 534.7, s: '用手指帶他們去散步吧', x: GX, y: 985, size: 58, color: C.white, out: 535.3 });
    cue(ctx, t, { t0: 548.57, t1: 549.9, s: '天啊，好難啊！', x: GX, y: 985, size: 62, color: C.white, out: 550.8 });
  },
});
})();
