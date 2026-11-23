(() => {
'use strict';
// p36 — goodbye: a joyful field of many-coloured dots, then the end credit
const GREEN = '#3f9443', ORANGE = '#e2802b', PURPLE = '#6b3b93';
// one pop per narrated syllable (syllable onsets)
const SYL = [694.69, 694.86, 695.19, 695.32, 695.52, 695.64, 695.81, 695.97, 696.66, 696.80, 697.00, 697.27, 697.43, 697.62, 697.81, 698.36, 698.66, 698.90, 699.26, 699.40, 699.63, 699.89, 700.04];
const CALM = 700.9, CREDIT = 702.4, FADE = [722.2, 724.2];
const FIELD = [];
{
  const R = rng(3607), cols = ['#d7281f', '#f2be1a', '#1c46a8', '#d7281f', '#f2be1a', '#1c46a8', GREEN, PURPLE, ORANGE];
  let guard = 0;
  while (FIELD.length < 118 && guard++ < 20000) {
    const x = 50 + R() * 1820, y = 46 + R() * 800;
    if (FIELD.some(q => Math.hypot(q.x - x, q.y - y) < 92)) continue;
    FIELD.push({ x, y, c: cols[FIELD.length % cols.length], k: FIELD.length, ph: R() * 6.28 });
  }
  // sparse first (the quiet last page of the book), then the whole field fills in syllable by syllable
  FIELD.forEach((q, i) => { q.tb = SYL[Math.min(SYL.length - 1, Math.floor(i / FIELD.length * SYL.length))] + (i % 6) * .012; });
}
SCENES.push({
  id: 'p36', t0: 693.8, t1: 725.7, bg: 'paper',
  beats: SYL.slice(),
  cam: camKeys([HOLD(693.8, 960, 500, 1.12), HOLD(700.6, 960, 540, 1.0)]),
  draw(ctx, t) {
    const calm = E.inOut(seg(t, CALM, CALM + 1.6));
    for (const q of FIELD) {
      // the lower third empties out to make room for the credit
      const low = q.y > 645 ? 1 : 0, a = 1 - low * calm;
      if (a <= 0.01) continue;
      const bob = Math.sin(t * 1.6 + q.ph) * 5, wave = Math.max(0, bump(t, 700.2 + q.x / 1920 * .9, .6)) * -26;
      const cheer = t < 700.9 ? env(t) * .1 : 0;
      popDot(ctx, t, q.tb, q.x, q.y + bob + wave + low * calm * 60, 34 * (1 + cheer), q.c, 3610 + (q.k % 7), [q.tb], { alpha: a });
      HITS.push({ x: q.x, y: q.y, r: 34, color: q.c });
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 694.69, t1: 695.9, s: '我們下次再一起來', x: GX, y: 990, size: 60, out: 696.3 });
    cue(ctx, t, { t0: 696.69, t1: 698.2, s: '點點玩聲音', x: GX, y: 985, size: 84, out: 698.4 });
    cue(ctx, t, { t0: 698.74, t1: 700.2, s: '聲音大冒險吧！', x: GX, y: 985, size: 84, out: 700.9 });
    const ca = seg(t, CREDIT, CREDIT + 1.2);
    if (ca > 0) {
      txt(ctx, '《點點玩聲音》', GX, 790, 60, { align: 'center', alpha: ca });
      txt(ctx, '文・圖／赫威・托雷（Hervé Tullet）　譯／周婉湘　出版／上誼文化', GX, 868, 40, { align: 'center', alpha: ca });
      txt(ctx, '如果孩子喜歡這個故事，歡迎支持正版繪本！', GX, 950, 44, { align: 'center', alpha: seg(t, CREDIT + .8, CREDIT + 2.0) });
    }
    const f = E.inOut(seg(t, FADE[0], FADE[1]));
    if (f > 0) { ctx.save(); ctx.globalAlpha = f; ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  },
});
})();
