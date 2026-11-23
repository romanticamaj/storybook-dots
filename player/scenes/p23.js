(() => {
'use strict';
// p23 — taking the dots for a walk: up the slope on 喔 (blue), down on 啊 (red) (book photo 1000084995)
const BASE = 1000;
const MTN = [[560, 600, 215, 439.39], [1290, 520, 205, 439.69], [2060, 600, 215, 440.07]];   // centre x, height, width, rise time (上/上/下)
const ridge = (x, k = [1, 1, 1]) => BASE - MTN.reduce((s, [c, A, w], i) => s + A * k[i] * Math.exp(-(((x - c) / w) ** 2)), 0);
function along(x0, x1, n, r, color, times, seed) {
  // n dots at equal arc-length steps on the ridge between x0 and x1, sitting half-sunk on the outside of the slope
  const pts = [[x0, ridge(x0)]], acc = [0];
  for (let x = x0 + 1; x <= x1; x++) { const y = ridge(x); acc.push(acc[acc.length - 1] + Math.hypot(1, y - pts[pts.length - 1][1])); pts.push([x, y]); }
  const L = acc[acc.length - 1], out = [];
  for (let k = 0, j = 0; k < n; k++) {
    const s = L * k / (n - 1); while (j < acc.length - 2 && acc[j + 1] < s) j++;
    const [x, y] = pts[j], dy = (ridge(x + 2) - ridge(x - 2)) / 4, m = Math.hypot(1, dy);
    out.push({ x: x + dy / m * r * .55, y: y - 1 / m * r * .55, r, color, tb: times[k], seed: seed + k });
  }
  return out;
}
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const T1 = [441.25, 441.55, 441.85, 442.15, 442.54, 442.76, 443.00, 443.21];                 // long 喔—— then 喔喔喔喔
const T2 = lin(443.41, 445.0, 13);                                                             // 啊—— slide down
const T3 = [445.95, 446.10, 446.26, 446.42, 446.62, 446.74, 446.85];                           // 喔 喔 喔 (two steps each) + summit
const T4 = [447.11, 447.22, 447.32, 447.42, 447.53, 447.65, 447.80, 447.95, 448.08, 448.22, 448.36, 448.53, 448.7, 449.05, 449.4, 449.75];   // 啊啊啊… then a long slide
const T5 = [450.07, 450.45, 450.84, 451.3];                                                    // 喔—— up the next hill
const TRAIL = [
  ...along(215, 560, 8, 31, C.blue, T1, 2300), ...along(612, 915, 13, 28, C.red, T2, 2320),
  ...along(952, 1290, 7, 31, C.blue, T3, 2340), ...along(1338, 1662, 16, 27, C.red, T4, 2360), ...along(1702, 1885, 4, 31, C.blue, T5, 2380),
];
const SH = [
  [441.25, '喔——', 250, 560, 84, -.5, 1.3], [442.54, '喔！', 330, 400, 60, -.1, .4], [442.76, '喔！', 380, 330, 60, .1, .4], [443.00, '喔！', 430, 270, 60, -.1, .4], [443.21, '喔！', 500, 220, 66, .1, .6],
  [443.41, '啊——', 900, 480, 96, .5, 1.6],
  [445.95, '喔！', 870, 740, 64, -.1, .5], [446.26, '喔！', 950, 600, 64, .1, .5], [446.62, '喔！', 1060, 440, 64, -.1, .5], [446.85, '喔！', 1200, 330, 70, .08, .6],
  [447.11, '啊！', 1500, 400, 60, .1, .4], [447.42, '啊！', 1560, 480, 60, -.1, .4], [447.95, '啊！', 1600, 560, 60, .1, .4], [448.36, '啊——', 1720, 700, 90, .4, 1.6],
  [450.07, '喔——', 1640, 640, 84, -.3, 1.4],
];
SCENES.push({
  id: 'p23', t0: 433.5, t1: 456.5, bg: 'paper',
  // T4 steps 447.80 / 448.08 / 448.22 are in-between glide steps (no separate onset), so they are not declared as beats
  beats: [441.25, 442.54, 442.76, 443.00, 443.21, 443.41, 445.95, 446.26, 446.62, 446.85, ...T4.slice(0, 6), 447.95, 448.36, 450.07],
  cam: camKeys([HOLD(433.5, 520, 800, 1.5), HOLD(437.3, 560, 800, 1.5), HOLD(438.9, 960, 540, 1.0), HOLD(440.9, 960, 540, 1.0), HOLD(441.8, 420, 700, 1.35), HOLD(443.3, 600, 520, 1.35), HOLD(445.1, 880, 720, 1.35), HOLD(445.9, 960, 740, 1.35), HOLD(446.9, 1260, 560, 1.35), HOLD(448.4, 1480, 660, 1.35), HOLD(450.0, 1620, 740, 1.35), HOLD(451.6, 1660, 720, 1.35), HOLD(453.4, 960, 540, 1.0)]),
  draw(ctx, t) {
    const k = MTN.map(m => E.back(seg(t, m[3], m[3] + .7)));
    // the walkers wait at the foot of the hill, then the trail of their steps takes over
    const wk = 1 - seg(t, 441.0, 441.4);
    if (wk > 0) {
      [[330, C.blue, 434.3, 0], [450, C.red, 434.6, 1.3], [570, C.blue, 434.9, 2.4], [690, C.red, 435.2, 3.3]].forEach(([x, c, tb, ph], i) => {
        const hop = Math.abs(Math.sin((t - tb) * 5 + ph)) * 26 * seg(t, tb + .4, tb + .8);
        ctx.save(); ctx.globalAlpha = wk; popDot(ctx, t, tb, x + seg(t, 435.5, 438.5) * 60 - E.inOut(seg(t, 438.6, 439.5)) * (x - 120 - i * 30) , 948 - hop, 40 - E.inOut(seg(t, 438.6, 439.5)) * 12, c, 2290 + i); ctx.restore();
      });
    }
    // mountains
    ctx.save(); ctx.fillStyle = C.blue; ctx.beginPath(); ctx.moveTo(-600, 1400);
    for (let x = -600; x <= 2600; x += 6) ctx.lineTo(x, ridge(x, k) + (k[0] > 0 ? 0 : 200));
    ctx.lineTo(2600, 1400); ctx.closePath(); ctx.globalAlpha = seg(t, 438.9, 439.4); ctx.fill(); ctx.restore();
    const wave = t > 452.2 ? 1 - seg(t, 455.2, 456.2) : 0;
    for (const d of TRAIL) {
      const p = seg(t, d.tb, d.tb + .3); if (p <= 0) continue;
      const newest = Math.max(0, 1 - (t - d.tb) / .35);
      const lift = wave * Math.max(0, Math.sin(t * 5 - d.x / 130)) * 12;
      popDot(ctx, t, d.tb, d.x, d.y - lift, d.r * (1 + newest * .3), d.color, d.seed, [d.tb + .03]);
      HITS.push({ x: d.x, y: d.y, r: d.r, color: d.color });
    }
    for (const [tb, s, x, y, size, rot, life] of SH) shout(ctx, t, tb, s, x, y, size, { rot, life });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 434.29, t1: 436.2, s: '我們要帶點點們去散步囉！', x: GX, y: 120, size: 60, out: 437.1 });
    cue(ctx, t, { t0: 437.47, t1: 440.7, s: '小心喔，山路上上又下下的', x: GX, y: 120, size: 60, out: 441.1 });
  },
});
})();
