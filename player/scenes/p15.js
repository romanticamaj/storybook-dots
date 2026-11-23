(() => {
'use strict';
// p15 — underwater: three dot-fish and 22 bubbles. Every 喔！ pops one bubble (a dotted ring is left behind).
const SEA = [[-300, 1012], [-40, 1000], [240, 1022], [520, 1000], [800, 1024], [1080, 1000], [1360, 1022], [1640, 1000], [1900, 1020], [2200, 1004], [2800, 1012]];
const FISH = [[540, 650, 200, 1501, 252.0], [1200, 470, 86, 1502, 252.3], [1480, 890, 36, 1503, 252.5]];
const POPS = [261.16, 262.03, 262.76, 264.00, 264.80, 265.19, 265.55, 266.89, 267.60, 267.91, 268.23, 268.92, 269.19, 269.52, 269.79, 270.10, 270.38, 270.68, 271.29, 271.57, 272.12, 272.72];
// [x, y, r] in popping order
const BUB = [[830, 330, 56], [1330, 255, 46], [860, 480, 34], [1325, 372, 34], [110, 330, 22], [1110, 860, 22], [1740, 330, 16],
  [840, 580, 18], [1305, 455, 14], [100, 640, 18], [270, 290, 13], [1010, 265, 14], [1620, 270, 11], [1570, 470, 12],
  [1630, 560, 13], [1510, 640, 11], [1570, 725, 12], [1680, 800, 14], [980, 770, 12], [900, 905, 14], [200, 900, 11], [1790, 620, 10]];
function fish(ctx, t, x, y, r, seed, tin) {
  const p = seg(t, tin, tin + .5); if (p <= 0) return;
  const s = E.back(p), by = Math.sin(t * 1.3 + seed) * 7, wag = Math.sin(t * 3.1 + seed) * .16;
  ctx.save(); ctx.translate(x, y + by); ctx.scale(s, s);
  ctx.save(); ctx.translate(-r * .9, 0); ctx.rotate(wag);
  ctx.fillStyle = C.blue; ctx.beginPath(); ctx.moveTo(r * .12, 0); ctx.lineTo(-r * .62, -r * .44); ctx.lineTo(-r * .46, 0); ctx.lineTo(-r * .62, r * .44); ctx.closePath(); ctx.fill();
  ctx.restore();
  dot(ctx, 0, 0, r, C.blue, seed);
  ctx.restore();
}
const WIDE = { x: 960, y: 540, z: 1.0 };
const tgt = i => ({ x: lerp(960, BUB[i][0], .34), y: lerp(540, BUB[i][1], .34), z: 1.16 });
const mix = (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z, b.z, p) });
SCENES.push({
  id: 'p15', t0: 251.5, t1: 278.5, bg: 'paper',
  beats: POPS.concat([252.22, 274.18]),
  cam(t) {
    if (t < POPS[0]) return mix(WIDE, tgt(0), E.inOut(seg(t, 259.8, 260.9)));
    const n = POPS.length;
    if (t >= POPS[n - 1]) return mix(tgt(n - 1), WIDE, E.inOut(seg(t, 273.0, 274.3)));
    let k = 0; while (k < n - 2 && t >= POPS[k + 1]) k++;
    const gap = POPS[k + 1] - POPS[k], mv = Math.min(.45, gap * .8);
    return mix(tgt(k), tgt(k + 1), E.inOut(seg(t, POPS[k + 1] - mv - .04, POPS[k + 1] - .04)));
  },
  draw(ctx, t) {
    const sp = E.inOut(seg(t, 251.6, 252.8));
    STYLE.paintStroke(ctx, SEA, 120, C.blue, 1510, sp, { dry: .2 });
    if (sp >= 1) { ctx.fillStyle = C.blue; ctx.fillRect(-400, 1045, 2800, 400); }
    for (const f of FISH) fish(ctx, t, ...f);
    HITS.push({ x: 540, y: 650, r: 200, color: C.blue });
    BUB.forEach(([x, y, r], i) => {
      const tp = POPS[i], tin = 252.5 + ((i * 5) % 22) * .07, by = Math.sin(t * 1.1 + i * 1.7) * 5;
      if (t < tp + .1) {
        const sw = 1 + E.out(seg(t, tp, tp + .1)) * .35;
        popDot(ctx, t, tin, x, y + by, r * sw, C.blue, 1520 + i, [], { alpha: 1 - seg(t, tp + .03, tp + .1) });
        HITS.push({ x, y, r, color: C.blue });
      }
      if (t >= tp) {
        // popped: burst of droplets + the dotted outline the book shows
        if (t < tp + 1.4) { ctx.save(); ctx.globalAlpha = 1 - seg(t, tp + .55, tp + 1.4); STYLE.paintSplatter(ctx, x, y + by, r * 2.0 + 26, C.blue, 1550 + i, seg(t, tp, tp + .45), { n: 9 }); ctx.restore(); }
        ripple(ctx, t, tp, x, y + by, r, C.blue);
        const n = Math.max(6, Math.round(r / 3.2)), a = seg(t, tp + .05, tp + .25) * .55;
        for (let j = 0; j < n; j++) { const an = j / n * 6.283 + i; dot(ctx, x + Math.cos(an) * r, y + by + Math.sin(an) * r, Math.max(1.6, r * .07), C.blue, 3, { alpha: a }); }
        shout(ctx, t, tp, '喔！', x + (x > 1500 ? -r - 60 : r + 60), y - r * .5 - 20, clamp(r * 1.5, 44, 84), { rot: i % 2 ? .08 : -.08, life: .65 });
      }
    });
    shout(ctx, t, 252.22, '哇！', 960, 250, 150, { rot: -.06, life: 1.3 });
    shout(ctx, t, 274.18, '哇！', 560, 290, 130, { rot: -.06, life: 1.4 });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 253.8, t1: 256.5, s: '接下來，要用你的小手指頭', x: GX, y: 120, size: 56, out: 256.6 });
    cue(ctx, t, { t0: 256.85, t1: 259.2, s: '把所有的「喔！」都戳破喲！', x: GX, y: 120, size: 56, out: 260.5 });
    cue(ctx, t, { t0: 275.79, t1: 276.7, s: '成功了！', x: GX, y: 150, size: 96 });
  },
});
})();
