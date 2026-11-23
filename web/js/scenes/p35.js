(() => {
'use strict';
// p35 — fireworks on blue: dotted bursts
const TAU = Math.PI * 2;
const SKY = '#8fd0ea', GREEN = '#57b05a', ORANGE = '#f08a35', PURPLE = '#7b4fb0', PINK = '#f29bb0';
const T_A = 683.7, T_B = 685.13, T_C = 692.1;
const FA = { x: 470, y: 420 }, FB = { x: 960, y: 500 }, FC = { x: 1450, y: 470 };
const CDOTS = [];
{
  const R = rng(3507), pal = ['#d7281f', '#f2be1a', C.white, GREEN, ORANGE, PURPLE, SKY, PINK, '#f2be1a', '#d7281f'];
  CDOTS.push({ a: 0, d: 0, c: C.white, r: 13, j: 0, s: 0 });
  for (let j = 1; j <= 10; j++) {
    const d = j * 27, n = Math.round(TAU * d / 30);
    for (let i = 0; i < n; i++) CDOTS.push({ a: i / n * TAU + j * .37, d, c: j < 2 ? C.white : pal[Math.floor(R() * pal.length)], r: 9.5 + R() * 2.5, j, s: Math.floor(R() * 4) });
  }
}
function tail(ctx, t, tb, x, y, color, n) {   // dotted trail climbing from the ground just before the burst
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), yy = lerp(1110, y + 60, u), ta = tb - .55 + u * .5;
    const a = seg(t, ta, ta + .08) * (1 - seg(t, tb + 1.2 + (1 - u) * .8, tb + 2.2 + (1 - u) * .8));
    if (a > 0) dot(ctx, x + Math.sin(u * 5 + x) * 16 * (1 - u), yy, 7 - u * 2, color, 3560 + (i % 3), { alpha: a });
  }
}
SCENES.push({
  id: 'p35', t0: 683.0, t1: 693.8, bg: 'blue',
  beats: [T_A, T_B, T_C],
  cam: camKeys([HOLD(683.0, 640, 500, 1.3), HOLD(685.0, 700, 500, 1.3), HOLD(687.2, 960, 540, 1.0)]),
  draw(ctx, t) {
    const tw = k => .8 + .2 * Math.sin(t * 7 + k * 1.3);
    // A — pale-blue heart with white dotted spiral arms; it swells with the voice
    tail(ctx, t, T_A, FA.x, FA.y, C.white, 13);
    const ea = t > T_A && t < 686 ? env(t) : 0, pa = E.out(seg(t, T_A, T_A + 1.1));
    if (pa > 0) {
      for (let a = 0; a < 9; a++) for (let j = 1; j <= 13; j++) {
        const q = seg(t, T_A + j * .04, T_A + j * .04 + .25); if (q <= 0) continue;
        const d = (44 + j * 31) * (.25 + .75 * pa) * (1 + ea * .08), an = a / 9 * TAU + j * .085;
        dot(ctx, FA.x + Math.cos(an) * d, FA.y + Math.sin(an) * d, 6.2 - j * .12, C.white, 3510 + (j % 3), { alpha: q * tw(a + j) });
      }
      popDot(ctx, t, T_A, FA.x, FA.y, 40 * (1 + ea * .5), SKY, 3501, [T_A]);
    }
    // B — nested yellow rings inside a dotted yellow circle
    tail(ctx, t, T_B, FB.x, FB.y + 150, '#f2be1a', 10);
    const pb = E.out(seg(t, T_B, T_B + .9));
    if (pb > 0) {
      ctx.save(); ctx.strokeStyle = '#f2be1a'; ctx.lineWidth = 3.5;
      for (let i = 0; i < 8; i++) { const q = seg(t, T_B + i * .07, T_B + i * .07 + .3); if (q <= 0) continue; const rr = (14 + i * 19) * E.back(q); ctx.globalAlpha = q; ctx.beginPath(); ctx.arc(FB.x, FB.y + 150 - rr, rr, 0, TAU); ctx.stroke(); }
      ctx.restore();
      for (let i = 0; i < 44; i++) { const an = i / 44 * TAU - Math.PI / 2, q = seg(t, T_B + .35 + i * .008, T_B + .6 + i * .008); if (q > 0) dot(ctx, FB.x + Math.cos(an) * 172 * pb, FB.y + Math.sin(an) * 172 * pb, 5.2, '#f2be1a', 3520 + (i % 3), { alpha: q * tw(i) }); }
    }
    // C — the big many-coloured chrysanthemum on 「哇！」
    tail(ctx, t, T_C, FC.x, FC.y + 180, PINK, 9);
    const pc = E.out(seg(t, T_C, T_C + .8));
    if (pc > 0) for (const q of CDOTS) {
      const a = seg(t, T_C + q.j * .035, T_C + q.j * .035 + .2); if (a <= 0) continue;
      const dd = q.d * (.3 + .7 * pc) * (1 + bump(t, T_C + .15, .6) * .05);
      dot(ctx, FC.x + Math.cos(q.a) * dd, FC.y + Math.sin(q.a) * dd, q.r * E.back(a), q.c, 3530 + q.s, { alpha: a });
    }
    // sparks drifting in the night
    const Rs = rng(3590);
    for (let i = 0; i < 60; i++) {
      const x = Rs() * 1920, y = Rs() * 1000, tb = (i % 3 === 0 ? T_A : i % 3 === 1 ? T_B : T_C) + .5 + Rs() * 2.5, c = [C.white, '#f2be1a', SKY][i % 3];
      const a = seg(t, tb, tb + .3); if (a > 0) dot(ctx, x, y + (t - tb) * 6, 3.5 + Rs() * 2.5, c, 3595 + (i % 3), { alpha: a * tw(i) * .9 });
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 688.02, t1: 690.0, s: '有沒有跟煙火的聲音很像呢？', x: GX, y: 990, size: 58, color: C.white, out: 691.6 });
    cue(ctx, t, { t0: 692.1, t1: 693.7, s: '哇，好多聲音喔！', x: GX, y: 990, size: 64, color: C.white });
  },
});
})();
