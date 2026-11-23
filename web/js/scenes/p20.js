(() => {
'use strict';
// p20 — robot voices: two dome heads talk in square / round pixels (book photo 1000084992)
const SQ = '#2f6fc9';
const O_T = [354.10, 354.43, 355.28, 357.80, 358.85, 359.10, 359.35, 359.65, 360.04, 360.39, 364.17, 364.49];
const A_T = [356.23, 356.71, 357.17, 358.08, 361.27, 361.63, 361.96, 362.30, 362.63, 363.07, 363.51, 363.74, 364.77];
const O_P = [[760, 925], [824, 925], [888, 925], [952, 925], [952, 861], [952, 797], [952, 733], [952, 669], [1016, 669], [1080, 669], [1080, 605], [1080, 541]];
const A_P = [[1210, 925], [1146, 925], [1146, 861], [1146, 797], [1146, 733], [1146, 669], [1146, 605], [1146, 541], [1146, 477], [1082, 477], [1018, 477], [1018, 413], [1018, 349]];
const BL = { x: 400, base: 960, r: 330, ant: 170, ball: 30, face: 1, color: C.blue, seed: 2001 };
const RD = { x: 1540, base: 960, r: 280, ant: 140, ball: 24, face: -1, color: C.red, seed: 2002 };
const O_SEG = [[353.8, 355.9], [357.65, 357.98], [358.6, 360.95], [364.05, 364.7]];
const A_SEG = [[355.9, 357.65], [357.98, 358.6], [360.95, 364.05], [364.7, 365.5]];
const talk = (t, S) => S.reduce((m, [a, b]) => Math.max(m, vis(t, a, b, .18)), 0);
function robot(ctx, t, o, hits, alpha, tin) {
  let sq = 0, last = -9; for (const h of hits) { sq += bump(t, h, .3) * .05; if (h <= t) last = h; }
  const rise = E.back(seg(t, tin, tin + .6)); if (rise <= 0) return;
  const flash = 1 - seg(t, last, last + .22);
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(o.x, o.base + 130 + (1 - rise) * 600); ctx.scale(1 + sq, 1 - sq); ctx.translate(0, -130);
  // antenna
  ctx.strokeStyle = o.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const top = -o.r - o.ant, wob = Math.sin((t - last) * 40) * 10 * (1 - seg(t, last, last + .3));
  ctx.beginPath(); ctx.moveTo(0, -o.r + 6); ctx.quadraticCurveTo(wob * .4, (-o.r + top) / 2, wob, top); ctx.stroke();
  dot(ctx, wob, top, o.ball * (1 + flash * .35), o.color, o.seed + 5);
  // dome = top half of a painted disc, on a short striped base
  ctx.save(); ctx.beginPath(); ctx.rect(-o.r - 30, -o.r - 30, o.r * 2 + 60, o.r + 30); ctx.clip(); dot(ctx, 0, 0, o.r, o.color, o.seed); ctx.restore();
  ctx.fillStyle = o.color; ctx.fillRect(-o.r * .992, 0, o.r * 1.984, 300);
  ctx.strokeStyle = C.white; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-o.r, 34 + i * 20); ctx.lineTo(o.r, 34 + i * 20); ctx.stroke(); }
  // eye
  const ex = o.face * o.r * .56, ey = -o.r * .56;
  ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(ex, ey, o.r * .085 * (1 + flash * .2), 0, 7); ctx.fill();
  ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(ex + o.face * 5, ey + 2, o.r * .034, 0, 7); ctx.fill();
  // mouth grille opens on each syllable
  const mx = o.face * o.r * .86, my = -o.r * .16, mh = 20 + flash * 22;
  ctx.strokeStyle = C.white; ctx.lineWidth = 5; ctx.lineCap = 'butt';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(mx + (i - 1.5) * 10, my - mh / 2); ctx.lineTo(mx + (i - 1.5) * 10, my + mh / 2); ctx.stroke(); }
  ctx.restore();
}
const pix = (t, tb) => { const p = seg(t, tb, tb + .14); return p <= 0 ? 0 : p < 1 ? .6 + .55 * p : 1 + .15 * (1 - seg(t, tb + .14, tb + .3)); };
SCENES.push({
  id: 'p20', t0: 348.0, t1: 367.0, bg: 'paper',
  beats: [348.83, ...O_T, ...A_T.filter(x => x !== 363.74)].sort((a, b) => a - b),
  cam: camKeys([HOLD(348.0, 960, 540, 1.0), HOLD(353.4, 960, 540, 1.0), HOLD(354.2, 800, 650, 1.22), HOLD(355.7, 800, 650, 1.22), HOLD(356.3, 1130, 650, 1.22), HOLD(357.5, 1130, 650, 1.22), HOLD(358.7, 960, 640, 1.18), HOLD(360.8, 900, 620, 1.18), HOLD(361.5, 1100, 600, 1.18), HOLD(363.9, 1100, 580, 1.18), HOLD(365.5, 960, 540, 1.0)]),
  draw(ctx, t) {
    const talking = t > 353.8 && t < 365.5;
    const oa = talking ? .42 + .58 * talk(t, O_SEG) : 1, aa = talking ? .42 + .58 * talk(t, A_SEG) : 1;
    robot(ctx, t, BL, O_T, oa, 348.5);
    robot(ctx, t, RD, A_T, aa, 349.2);
    HITS.push({ x: BL.x, y: BL.base - 120, r: 240, color: C.blue }, { x: RD.x, y: RD.base - 110, r: 210, color: C.red });
    // pixel trails: one square per 喔, one round per 啊
    O_P.forEach(([x, y], i) => {
      const k = pix(t, O_T[i]); if (!k) return;
      const s = 46 * k, R = rng(2100 + i);
      ctx.save(); ctx.translate(x, y); ctx.rotate((R() - .5) * .1); ctx.fillStyle = SQ; ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore();
    });
    A_P.forEach(([x, y], i) => { const k = pix(t, A_T[i]); if (k) dot(ctx, x, y, 25 * k, C.red, 2200 + i); });
    shout(ctx, t, 348.83, '哇！', 960, 420, 130, { rot: -.05, life: 1.0 });
    O_T.forEach((tb, i) => shout(ctx, t, tb, '喔', BL.x - 150 + (i % 2) * 300, BL.base - BL.r - 120 + (i % 3) * 30, 64, { life: .42, rot: 0 }));
    A_T.forEach((tb, i) => tb !== 363.74 && shout(ctx, t, tb, '啊', RD.x - 130 + (i % 2) * 260, RD.base - RD.r - 110 + (i % 3) * 30, 64, { life: .42, rot: 0 }));
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 350.11, t1: 352.5, s: '你會用機器人的聲音說話嗎？', x: GX, y: 120, size: 60, out: 353.5 });
  },
});
})();
