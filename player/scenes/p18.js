(() => {
'use strict';
// p18 — a new friend: the red dot (book photo 1000084990)
const B = { x: 560, y: 540, r: 165 }, R = { x: 1380, y: 540, r: 122 };
const AH = 326.98;   // the demo 「啊！」 (after the pause that follows 「然後說」)
SCENES.push({
  id: 'p18', t0: 314.2, t1: 331.5, bg: 'paper',
  beats: [316.86, AH],
  cam: camKeys([HOLD(314.2, 640, 540, 1.4), HOLD(317.1, 640, 540, 1.4), HOLD(318.7, 960, 540, 1.0), HOLD(320.7, 960, 540, 1.0), HOLD(322.2, R.x, 540, 1.7), HOLD(328.7, R.x, 540, 1.7), HOLD(329.9, 960, 540, 1.0)]),
  draw(ctx, t) {
    // blue: steps back while we deal with the newcomer
    const ba = 1 - .68 * vis(t, 321.6, 328.8, .6);
    const peek = E.inOut(seg(t, 318.0, 318.5)) * (1 - E.inOut(seg(t, 319.6, 320.2)));   // leans toward the newcomer
    popDot(ctx, t, 314.25, B.x + peek * 26, B.y, B.r, C.blue, 1801, [316.86, 319.05, 330.04], { alpha: ba });
    shout(ctx, t, 316.86, '喔！', B.x + 150, B.y - B.r - 40, 80, { rot: .08, life: .9 });
    // red rolls in from the right on 「來了」 and lands with a bounce
    const p = seg(t, 318.1, 319.0);
    if (p > 0) {
      const x = lerp(2150, R.x, E.out(p)), roll = (x - R.x) / R.r;
      const hop = Math.max(0, bump(t, 330.04, .5)) * 30;
      const r = R.r * (1 + (t > AH - .05 && t < 328.6 ? env(t) * .10 : 0));
      const pr = E.out(seg(t, 326.37, 326.5)) * (1 - seg(t, 328.3, 328.5));
      const sq = bump(t, 319.0) * .2 + bump(t, AH) * .22 + bump(t, 330.04) * .18;
      dot(ctx, x, R.y - hop, r, C.red, 1802, { rot: roll, sx: 1 + sq, sy: 1 - sq, press: pr });
      if (t > 322.4 && t < 324.2) press(ctx, t, R.x, R.y, R.r, 322.62, false, { color: C.red, rings: 1, loud: .2 });
      press(ctx, t, R.x, R.y, r, 326.45, false, { color: C.red, rings: 0 });
      press(ctx, t, R.x, R.y, r, AH, false, { color: C.red, loud: 1, rings: 3 });
      if (t < 329.2) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 328.4, 329.2); STYLE.paintSplatter(ctx, R.x, R.y, R.r * 1.9, C.red, 1805, seg(t, AH, AH + .35), { n: 14 }); ctx.restore(); }
      shout(ctx, t, AH, '啊！', R.x + 10, R.y - R.r - 62, 118, { rot: -.07, life: 1.5 });
      HITS.push({ x: R.x, y: R.y, r: R.r, color: C.red });
    }
    HITS.push({ x: B.x, y: B.y, r: B.r, color: C.blue });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { x: GX, y: 985, size: 58, ...o });
    c({ t0: 314.42, t1: 315.6, s: '還要繼續玩嗎？', out: 316.5 });
    c({ t0: 317.02, t1: 319.7, s: '你看，來了一個新的朋友耶！', out: 320.5 });
    c({ t0: 320.88, t1: 325.3, s: '請你用手指按著右邊紅色的點點', out: 325.2 });
    c({ t0: 325.34, t1: 326.1, s: '然後說「啊！」', size: 64, out: 328.8 });
    c({ t0: 330.04, t1: 330.8, s: '很好喔！', size: 72 });
  },
});
})();
