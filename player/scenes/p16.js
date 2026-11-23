(() => {
'use strict';
// p16 — 好冷喔: a white snowy page under a starry blue band; one snow-speckled dot shivers with the voice.
const BAND = [[-900, 96], [-300, 92], [200, 100], [700, 88], [1200, 102], [1700, 90], [2240, 98], [2800, 94]];
const DX = 1200, DY = 690, DR = 125;
const OH = [287.51, 288.57, 289.20, 290.12];
const SNOW = [], SPECK = [];
{
  const R = rng(1601);
  for (let i = 0; i < 46; i++) SNOW.push([R() * 1920, 18 + R() * 150, 3 + Math.pow(R(), 2.2) * 13, R() * 6.28, 279.3 + R() * 1.8]);
  for (let i = 0; i < 54; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * .88; SPECK.push([Math.cos(a) * d, Math.sin(a) * d, 2.5 + Math.pow(R(), 2) * 7]); }
}
SCENES.push({
  id: 'p16', t0: 278.5, t1: 296.5, bg: 'paper',
  beats: OH.concat([292.48]),   // faint last shiver: drives the env shake
  cam: camKeys([HOLD(278.5, 960, 540, 1.0), HOLD(282.7, 960, 540, 1.0), HOLD(284.7, 1130, 640, 1.45)]),
  draw(ctx, t) {
    const bp = E.inOut(seg(t, 278.6, 280.2));
    if (bp > 0) { ctx.fillStyle = C.blue; ctx.fillRect(-900, -300, lerp(0, 3700, bp) - 30, 460); }   // solid under-coat: no paper peeking through the band
    STYLE.paintStroke(ctx, BAND, 215, C.blue, 1602, bp, { dry: .25 });
    for (const [x, y, r, ph, tb] of SNOW) popDot(ctx, t, tb, x + Math.sin(t * .7 + ph) * 7, y + Math.sin(t * .5 + ph * 2) * 5, r * (1 + Math.sin(t * 2.3 + ph) * .08), C.white, 5 + (r | 0));
    // shiver: always a little once it is cold, a lot with the trembling voice
    const voiced = t > 287.3 && t < 293.3, cold = seg(t, 283.3, 284.2);
    const A = cold * (2.2 + (voiced ? env(t) * 30 : 0) + (t > 293.6 ? 3.5 * (.5 + .5 * Math.sin(t * 5.2)) : 0));
    const sx = Math.sin(t * 61) * A, sy = Math.cos(t * 47) * A * .35;
    const p = seg(t, 282.95, 283.45);
    if (p > 0) {
      const s = E.back(p), x = DX + sx, y = DY + sy;
      let sq = 0; for (const h of OH) sq += bump(t, h) * .1;
      dot(ctx, x, y, DR * s, C.blue, 1603, { sx: 1 + sq });
      for (const [u, v, r] of SPECK) dot(ctx, x + u * DR * s * (1 + sq), y + v * DR * s * (1 - sq), r * s, C.white, 7);
      HITS.push({ x: DX, y: DY, r: DR, color: C.blue });
      // shiver marks: dashed arcs at the corners, flickering with the tremble
      const k = clamp(A / 9) * cold;
      if (k > .02) {
        ctx.save(); ctx.strokeStyle = C.blue; ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.setLineDash([13, 15]);
        for (const [ang, n] of [[-.78, 3], [2.36, 3], [.8, 1], [-2.36, 1]]) for (let j = 0; j < n; j++) {
          const rr = DR + 26 + j * 22, fl = .55 + .45 * Math.sin(t * 38 + j * 2 + ang * 3);
          ctx.globalAlpha = k * fl; ctx.lineDashOffset = j * 9;
          ctx.beginPath(); ctx.arc(DX - sx * .6, DY - sy * .6, rr, ang - .36 + j * .03, ang + .36 - j * .03); ctx.stroke();
        }
        ctx.restore();
      }
      OH.forEach((tb, i) => {
        const j = t > tb && t < tb + 1.2 ? Math.sin(t * 55 + i) * 7 : 0;
        shout(ctx, t, tb, i === 3 ? '喔～～' : '喔～', DX + (i % 2 ? 250 : -250) + j, DY - 150 - (i > 1 ? 70 : 0), i === 3 ? 92 : 76, { rot: i % 2 ? .1 : -.1, life: i === 3 ? 1.8 : 1.0 });
      });
      if (t > 293.6) press(ctx, t, x, y, DR, 293.6, true, { loud: .2, rings: 1 });
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 280.21, t1: 281.9, s: '接下來，白茫茫的一片', x: GX, y: 985, size: 56, out: 282.0 });
    cue(ctx, t, { t0: 282.21, t1: 284.1, s: '看起來好冷喔！', x: GX, y: 985, size: 64, out: 284.6 });
    cue(ctx, t, { t0: 284.87, t1: 287.0, s: '那我們一起用發抖的聲音說', x: GX, y: 985, size: 56, out: 293.4 });
  },
});
})();
