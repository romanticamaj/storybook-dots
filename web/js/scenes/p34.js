(() => {
'use strict';
// p34 — the sound gacha machine: every new sound drops a capsule
const GREEN = '#3f9443', ORANGE = '#e2802b', PURPLE = '#6b3b93';
const M = { x: 700, y: 440, R: 330 }, FLOOR = 905, CR = 36;
const DROPS = [674.11, 674.9, 677.0, 678.0, 679.05, 680.69, 681.6];
const SLOT = [1010, 1150, 1290, 1430, 1570, 1710, 330];
const FLOORLINE = [[-200, FLOOR + 26], [500, FLOOR + 30], [1100, FLOOR + 24], [1700, FLOOR + 30], [2200, FLOOR + 26]];
const BALLS = [];
{
  const R = rng(3407), cols = ['#d7281f', '#f2be1a', '#1c46a8'];
  let guard = 0;
  while (BALLS.length < 46 && guard++ < 4000) {
    const x = M.x + (R() * 2 - 1) * (M.R - 40), y = M.y - 16 - R() * (M.R - 46);
    if (Math.hypot(x - M.x, y - M.y) > M.R - 40) continue;
    if (BALLS.some(q => Math.hypot(q.x - x, q.y - y) < 46)) continue;
    BALLS.push({ x, y, c: cols[BALLS.length % 3], k: BALLS.length });
  }
}
SCENES.push({
  id: 'p34', t0: 665.0, t1: 683.0, bg: 'paper',
  beats: DROPS.slice(),
  cam: camKeys([HOLD(665.0, 860, 560, 1.15), HOLD(673.6, 860, 560, 1.15), HOLD(675.2, 960, 540, 1.0)]),
  draw(ctx, t) {
    const live = t > 673.9 && t < 682.4 ? env(t) : 0;
    let kick = 0; for (const dt of DROPS) kick += bump(t, dt, .4);
    // floor
    ctx.fillStyle = C.blue; ctx.fillRect(-400, FLOOR + 26, 2800, 400);
    STYLE.paintStroke(ctx, FLOORLINE, 54, C.blue, 3401, 1, { dry: 0, sheer: 0 });
    // machine
    ctx.save(); ctx.translate(M.x + Math.sin(t * 47) * live * 7, M.y + M.R); ctx.scale(1 + kick * .03, 1 - kick * .03); ctx.translate(-M.x, -M.y - M.R);
    const built = E.back(seg(t, 665.2, 665.9));
    ctx.save(); ctx.translate(M.x, M.y); ctx.scale(built, built); ctx.translate(-M.x, -M.y);
    ctx.fillStyle = C.blue; ctx.fillRect(M.x - 30, M.y + M.R - 14, 60, 62);
    ctx.save(); ctx.beginPath(); ctx.rect(M.x - M.R - 30, M.y, M.R * 2 + 60, M.R + 30); ctx.clip();
    dot(ctx, M.x, M.y, M.R, C.blue, 3402); ctx.restore();
    for (const q of BALLS) {
      const j = live * 9, tb = 665.8 + q.k * .035;
      popDot(ctx, t, tb, q.x + Math.sin(t * 31 + q.k * 1.7) * j, q.y + Math.cos(t * 27 + q.k * 2.3) * j, 31, q.c, 3410 + (q.k % 6));
    }
    ctx.strokeStyle = C.blue; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(M.x, M.y, M.R - 3, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.restore(); ctx.restore();
    HITS.push({ x: M.x, y: M.y, r: M.R, color: C.blue });
    // capsules: pop out of the chute, drop, roll to their place in the row
    const cc = [ORANGE, PURPLE, GREEN];
    DROPS.forEach((tb, k) => {
      if (t < tb) return;
      const fall = seg(t, tb + .08, tb + .34), tx = SLOT[k], dur = .45 + Math.abs(tx - M.x) / 1900;
      const roll = E.out(seg(t, tb + .34, tb + .34 + dur));
      const y0 = M.y + M.R + 70, y1 = FLOOR - CR + 4;
      const hop = Math.abs(Math.sin(roll * Math.PI * 3)) * 34 * (1 - roll);
      popDot(ctx, t, tb, lerp(M.x, tx, roll), lerp(y0, y1, fall * fall) - hop, CR, cc[k % 3], 3420 + k, [tb + .34]);
      STYLE.paintSplatter(ctx, M.x, y0, 90, cc[k % 3], 3430 + k, seg(t, tb, tb + .3), { n: 7 });
    });
    shout(ctx, t, 674.9, '哇喔！', 1330, 500, 120, { rot: -.06, life: 1.3 });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 668.06, t1: 669.2, s: '聲音扭蛋機', x: 1490, y: 470, size: 90, out: 669.5 });
    cue(ctx, t, { t0: 669.82, t1: 672.5, s: '讓我們一起發明更多的新聲音，好嗎？', x: GX, y: 1012, size: 54, color: C.white, out: 673.4 });
  },
});
})();
