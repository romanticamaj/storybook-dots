(() => {
'use strict';
// p30 — "again!": all three colours bounce at once, a wild tangle drawn by the voice
const GO = [581.6, 592.9];
const zig = (x0, x1, yT, yB, n, seed) => { const R = rng(seed), o = []; for (let i = 0; i <= n; i++) o.push([lerp(x0, x1, i / n) + (R() - .5) * 24, i % 2 ? yB - R() * (yB - yT) * .22 : yT + R() * (yB - yT) * .28]); return o; };
const vwave = (x, y0, y1, amp, n, seed) => { const R = rng(seed), o = []; for (let i = 0; i <= n; i++) o.push([x + Math.sin(i * Math.PI / 2 + seed) * amp * (.6 + R() * .6) + i * 4, lerp(y0, y1, i / n)]); return o; };
const tangle = (cx, cy, r, n, seed) => { const R = rng(seed), o = []; for (let i = 0; i <= n; i++) { const a = i * .78 + seed, rr = r * (.35 + R() * .65); o.push([cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr * .8]); } return o; };
const coil = (x, y0, y1, n) => { const o = []; for (let k = 0; k <= n * 8; k++) { const u = k / (n * 8), th = u * n * Math.PI * 2; o.push([x + 46 * Math.sin(th) + u * 60, lerp(y0, y1, u) - 30 * Math.cos(th)]); } return o; };
const arch = (xl, xr, yT, yB, seed) => {
  const R = rng(seed), w = xr - xl, o = [[xl, yB], [xl + w * .05, yT + (yB - yT) * .35], [xl + w * .5, yT], [xr - w * .05, yT + (yB - yT) * .35], [xr, yB]];
  for (let i = 1; i <= 9; i++) o.push([i % 2 ? xl + 40 + R() * 60 : xr - 20 - R() * 80, yB + i * 38 + (R() - .5) * 20]);
  return o;
};
const LANES = [
  { c: C.red, s: [zig(40, 560, 730, 880, 13, 11), zig(170, 640, 190, 650, 6, 12), vwave(800, 140, 760, 60, 12, 13), tangle(740, 800, 115, 18, 14), zig(1010, 1300, 300, 870, 5, 15), arch(1440, 1800, 190, 520, 16)] },
  { c: C.yellow, s: [zig(110, 590, 150, 610, 6, 21), vwave(700, 180, 780, 50, 12, 22), tangle(730, 790, 100, 16, 23), zig(1060, 1340, 260, 880, 5, 24), arch(1470, 1850, 150, 500, 25)] },
  { c: C.blue, s: [zig(50, 530, 120, 660, 6, 31), coil(930, 130, 610, 5), tangle(750, 800, 125, 18, 33), zig(1040, 1320, 230, 860, 5, 34), arch(1400, 1760, 110, 480, 35)] },
];
let cum = null;
function P(t) {
  if (!cum) { cum = []; let s = 0; for (let x = GO[0]; x <= GO[1] + .01; x += 1 / 60) { s += Math.pow(env(x), 1.5); cum.push(s); } }
  const i = Math.floor((t - GO[0]) * 60); if (i < 0) return 0;
  return clamp(cum[Math.min(i, cum.length - 1)] / cum[cum.length - 1]);
}
const POPS = [[581.6, '啊！', 330, 420, 110], [582.74, '喔！', 620, 330, 100], [583.42, '哇嗚！', 300, 800, 100], [585.6, '啊！', 940, 400, 110], [586.1, '啊啊！', 1180, 620, 96], [587.0, '啊啊啊！', 760, 560, 120], [588.6, '喔喔！', 1250, 300, 100], [590.18, '哇嗚！', 1560, 700, 110], [591.45, '喔——！', 1500, 360, 130]];
const STARS = [[300, 110, C.red], [960, 95, C.yellow], [1620, 100, C.blue]];
SCENES.push({
  id: 'p30', t0: 576.0, t1: 601.5, bg: 'paper',
  beats: [576.87, 579.13, ...POPS.map(p => p[0])],
  cam: camKeys([HOLD(576.0, 960, 540, 1.0), HOLD(579.0, 960, 460, 1.18), HOLD(581.4, 960, 460, 1.18), HOLD(583.0, 960, 540, 1.0)]),
  draw(ctx, t) {
    const p = P(t);
    LANES.forEach((L, li) => {
      const n = L.s.length;
      L.s.forEach((pts, j) => {
        const q = clamp((p * (n + .6) - j) / 1.6);
        if (q <= 0) return;
        const head = STYLE.paintStroke(ctx, pts, 11, L.c, 3000 + li * 10 + j, q, { dry: .15, sheer: 0 });
        if (head && q < 1) dot(ctx, head[0], head[1], 17 + env(t) * 12, L.c, 3041 + li);
        else { const e = pts[pts.length - 1]; dot(ctx, e[0], e[1], 14, L.c, 3041 + li); }
      });
    });
    const Rs = rng(3050), cols = [C.red, C.yellow, C.blue];
    for (let k = 0; k < 36; k++) {
      const tb = GO[0] + .3 + Rs() * 10.6, x = 60 + Rs() * 1800, y = 120 + Rs() * 760, r = 4 + Rs() * 11;
      popDot(ctx, t, tb, x, y, r, cols[k % 3], 3060 + (k % 5));
    }
    // the three contestants line up, then leap in together
    const gone = seg(t, GO[0], GO[0] + .35);
    STARS.forEach(([x, y, c], i) => {
      if (gone < 1) {
        ctx.save(); ctx.globalAlpha = 1 - gone;
        popDot(ctx, t, 576.2 + i * .12, x, y + gone * 240, 44, c, 3070 + i, [576.87, 579.13, 579.6]);
        if (i === 1) for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283; popDot(ctx, t, 576.5, x + Math.cos(a) * 66, y + gone * 240 + Math.sin(a) * 66, 7, c, 3075 + (j % 3)); }
        ctx.restore();
      }
    });
    shout(ctx, t, 576.87, '哇！', 960, 470, 190, { rot: -.07, life: 1.0 });
    for (const [tb, s, x, y, size] of POPS) shout(ctx, t, tb, s, x, y, size, { life: 1.3, rot: (x > GX ? .1 : -.1) });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { size: 60, x: GX, y: 990, ...o });
    c({ t0: 577.34, t1: 578.1, s: '這個太可怕了！', out: 578.7 });
    c({ t0: 579.02, t1: 579.8, s: '再來一次！', size: 80, out: 581.2 });
    c({ t0: 593.16, t1: 594.2, s: '你講得怎麼樣呢？', out: 599.3 });
    c({ t0: 599.68, t1: 600.8, s: '太酷了啦！', size: 76 });
  },
});
})();
