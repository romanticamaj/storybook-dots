(() => {
'use strict';
// p14 — diving: the dot bounces on the board (一、二、三), then leaps: each 喔！ is one stop-motion position
// of the arc (earlier positions stay as pale prints), the last one lands in the water with a splash.
const BOARD = [[-260, 452], [200, 452], [560, 452], [940, 452]];
const WATER = [[-300, 965], [-40, 975], [220, 958], [480, 972], [760, 956], [1040, 972], [1300, 957], [1560, 973], [1820, 958], [2060, 970], [2300, 960], [2800, 966]];
const POS = [[850, 390], [915, 295], [1010, 212], [1130, 178], [1245, 212], [1330, 298], [1380, 408], [1400, 530], [1405, 660], [1405, 815]];
const OH = [243.45, 244.01, 244.48, 244.91, 245.29, 245.66, 245.96, 246.24, 246.46, 246.69];
const COUNT = [[238.22, '一'], [239.53, '二'], [240.34, '三']];
const JUMP = 241.03, GO = 241.77, SPLASH = OH[9], R = 50;
const ARCS = [[-340, 310], [-160, 200], [160, 200], [340, 310]];
SCENES.push({
  id: 'p14', t0: 231.2, t1: 251.5, bg: 'paper',
  beats: [238.22, 239.53, 240.34, JUMP, ...OH],
  cam: camKeys([HOLD(231.2, 960, 540, 1.0), HOLD(237.3, 960, 540, 1.0), HOLD(238.1, 800, 420, 1.5), HOLD(242.7, 800, 420, 1.5),
    HOLD(243.9, 1040, 520, 1.12), HOLD(246.2, 1100, 560, 1.12), HOLD(247.5, 960, 540, 1.0)]),
  draw(ctx, t) {
    // board
    STYLE.paintStroke(ctx, BOARD, 26, C.blue, 1451, E.inOut(seg(t, 233.5, 234.7)), { dry: .25 });
    // pale prints of the positions already passed (they turn solid for the final picture)
    const fin = seg(t, 247.85, 248.3);
    for (let k = 0; k < 9; k++) if (t >= OH[k + 1]) dot(ctx, POS[k][0], POS[k][1], R, C.blue, 1460 + k, { alpha: lerp(.26, 1, fin) });
    // the diver
    let k = -1; for (let i = 0; i < 10; i++) if (t >= OH[i]) k = i;
    let x = POS[0][0], y = POS[0][1], sq = 0;
    if (k < 0) {
      for (const [tb] of COUNT) { const p = (t - tb) / .42; if (p > 0 && p < 1) y -= Math.sin(p * Math.PI) * 34; sq += bump(t, tb + .38) * .2; }
      sq += E.out(seg(t, JUMP, JUMP + .25)) * .2 * (1 - seg(t, OH[0] - .08, OH[0]));     // crouch on 跳
      sq += bump(t, GO, .6) * .12;
    } else {
      [x, y] = POS[k];
      const nx = POS[k + 1], tn = OH[k + 1];
      if (nx) { const p = E.inOut(seg(t, Math.max(OH[k] + .05, tn - .16), tn)); x = lerp(x, nx[0], p); y = lerp(y, nx[1], p); }
      sq = bump(t, OH[k], .3) * .16;
      if (k === 9) y += E.inOut(seg(t, SPLASH + .25, SPLASH + .9)) * 150;
    }
    popDot(ctx, t, 235.93, x, y + sq * R * .8, R, C.blue, 1459, [], { sx: 1 + sq });
    HITS.push({ x, y, r: R, color: C.blue });
    press(ctx, t, POS[0][0], POS[0][1], R, GO, false, { loud: .6, rings: 2 });
    // water (drawn over the diver so the last position is half under)
    const wp = E.inOut(seg(t, 231.5, 233.2));
    STYLE.paintStroke(ctx, WATER, 150, C.blue, 1452, wp, { dry: .2 });
    if (wp >= 1) { ctx.fillStyle = C.blue; ctx.fillRect(-400, 1010, 2800, 500); }
    // splash: fountains of droplets
    ARCS.forEach(([dx, h], a) => {
      for (let i = 1; i <= 9; i++) {
        const u = i / 9.6, tb = SPLASH + .02 + u * .42 + a * .02;
        popDot(ctx, t, tb, 1405 + dx * u, 905 - h * 4 * u * (1 - u), 5 + (i * 7 + a * 3) % 5, C.blue, 1480 + a * 10 + i);
      }
    });
    ripple(ctx, t, SPLASH, 1405, 890, 90, C.blue);
    // voices
    for (const [tb, s] of COUNT) shout(ctx, t, tb, s, 850, 235, 110, { life: .8 });
    shout(ctx, t, JUMP, '跳囉！', 850, 220, 120, { life: 1.6, rot: -.06 });
    OH.forEach((tb, i) => {
      const [px, py] = POS[i], side = i < 3 ? -1 : 1;
      shout(ctx, t, tb, '喔！', px + side * 120, py - (i === 3 ? 30 : 20) + (i === 9 ? -60 : 0), i === 9 ? 84 : 58, { rot: side * .08, life: i === 9 ? 1.0 : .7 });
    });
    shout(ctx, t, 247.85, '耶！', 1690, 400, 170, { rot: .08, life: 1.9 });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 231.43, t1: 234.3, s: '好，那接下來要幹嘛呀？', x: GX, y: 120, size: 56, out: 234.8 });
    cue(ctx, t, { t0: 235.37, t1: 236.95, s: '我們來玩跳水吧！', x: GX, y: 120, size: 64, out: 237.9 });
    cue(ctx, t, { t0: 248.82, t1: 249.6, s: '真好玩！', x: 520, y: 250, size: 96 });
  },
});
})();
