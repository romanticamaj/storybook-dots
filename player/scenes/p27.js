(() => {
'use strict';
// p27 — a new friend: the yellow sun-dot 「哇嗚！」
const SUN = { x: 1380, y: 500, r: 185 };
const T_WOW = 518.72, T_SAY = 522.8, T_PRESS = 528.87;
const RAYS = 14;
SCENES.push({
  id: 'p27', t0: 515.0, t1: 532.0, bg: 'paper',
  beats: [519.3, T_SAY, T_PRESS],   // (the 「哇」 at 518.72 has no detected onset; it is still hit visually)
  cam: camKeys([HOLD(515.0, 960, 540, 1.0), HOLD(518.9, 960, 540, 1.0), HOLD(520.3, 1300, 500, 1.45), HOLD(530.0, 1300, 500, 1.45), HOLD(531.3, 960, 540, 1.0)]),
  draw(ctx, t) {
    // the blue shape hanging from the top-left corner of the spread
    dot(ctx, 230, -330, 540, C.blue, 2701);
    dot(ctx, 800, -400, 500, C.blue, 2702);
    // blue and red wait while the newcomer is greeted
    const oa = lerp(1, .3, seg(t, 519.3, 520.2)) + .7 * seg(t, 530.0, 530.9);
    const peek = [T_WOW], bye = [530.6, 530.75];
    popDot(ctx, t, 514.4, 700, 345, 96, C.blue, 2703, [...peek, bye[0]], { alpha: oa });
    popDot(ctx, t, 514.4, 430, 660, 128, C.red, 2704, [...peek, bye[1]], { alpha: oa });
    HITS.push({ x: 700, y: 345, r: 96, color: C.blue }, { x: 430, y: 660, r: 128, color: C.red });
    // the sun
    const loud = (t > T_SAY - .1 && t < T_SAY + 1.4) || (t > T_PRESS - .1 && t < T_PRESS + 1.7) ? env(t) : 0;
    const r = SUN.r * (1 + loud * .07);
    const pr = E.out(seg(t, 527.7, 527.95)) * (1 - seg(t, 529.9, 530.2));
    popDot(ctx, t, 519.3, SUN.x, SUN.y, r, C.yellow, 2705, [T_SAY, T_PRESS], { press: pr * .6 });
    for (let i = 0; i < RAYS; i++) {
      const a = i / RAYS * Math.PI * 2 - 1.2, d = r * (1.3 + loud * .12);
      popDot(ctx, t, 520.82 + i * .05, SUN.x + Math.cos(a) * d, SUN.y + Math.sin(a) * d, 15 * (1 + loud * .5), C.yellow, 2710 + (i % 5), [T_SAY + i * .012, T_PRESS + i * .012]);
    }
    HITS.push({ x: SUN.x, y: SUN.y, r: SUN.r, color: C.yellow });
    press(ctx, t, SUN.x, SUN.y, r, 527.8, false, { color: C.yellow, rings: 0 });
    press(ctx, t, SUN.x, SUN.y, r * 1.35, T_SAY, false, { color: C.yellow, loud: .5, rings: 2 });
    press(ctx, t, SUN.x, SUN.y, r * 1.35, T_PRESS, false, { color: C.yellow, loud: 1, rings: 3 });
    shout(ctx, t, T_WOW, '哇！', 1020, 300, 120, { rot: -.08, life: 1.0 });
    shout(ctx, t, T_SAY, '哇嗚！', SUN.x - 20, SUN.y, 110, { rot: -.06, life: 1.5 });
    shout(ctx, t, T_PRESS, '哇嗚！', SUN.x - 10, SUN.y, 150, { rot: .05, life: 1.8 });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { size: 58, x: GX, y: 985, ...o });
    c({ t0: 516.45, t1: 517.8, s: '還要繼續玩嗎？', out: 518.5 });
    c({ t0: 518.77, t1: 520.6, s: '哇，又來了一個新的朋友', out: 520.65 });
    c({ t0: 520.7, t1: 521.8, s: '是黃色的！', out: 524.3 });
    c({ t0: 525.07, t1: 527.5, s: '用你的手指按他，跟他問好吧', out: 530.6 });
  },
});
})();
