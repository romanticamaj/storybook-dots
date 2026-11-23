(() => {
'use strict';
// p17 — the big blue dot cries 「喔…」 (book photo 1000084989)
const D = { x: 960, y: 470, r: 320 };
// sob onsets (spectral flux + RMS segmentation of the OS track)
const SOBS = [303.27, 304.06, 304.82, 305.18, 305.50, 305.77, 306.11, 306.51, 306.74];
// where each tear ends up: the dotted trails of the book, lowest slot first
const SLOT_L = [[508, 880], [512, 790], [524, 700], [546, 612], [584, 532]];
const SLOT_R = [[1412, 880], [1408, 790], [1396, 700], [1374, 612], [1338, 534]];
const TEARS = SOBS.map((tb, i) => ({ tb, side: i % 2, slot: (i % 2 ? SLOT_R : SLOT_L)[i >> 1] }));
TEARS.push({ tb: 310.6, side: 1, slot: SLOT_R[4] });   // one last sniffle in the pause
function eye(ctx, cx, cy, w, sq) {
  // closed lid: a shallow U with five lashes hanging from it
  const cyc = cy + 34 + sq * 16;
  const P = u => { const a = 1 - u; return [a * a * (cx - w) + 2 * a * u * cx + u * u * (cx + w), a * a * (cy - 14) + 2 * a * u * cyc + u * u * (cy - 14)]; };
  ctx.beginPath(); ctx.moveTo(cx - w, cy - 14); ctx.quadraticCurveTo(cx, cyc, cx + w, cy - 14); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const u = .12 + i * .19, [x, y] = P(u), a = Math.PI / 2 + (u - .5) * -1.1, L = 30 + sq * 12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
  }
}
SCENES.push({
  id: 'p17', t0: 296.5, t1: 314.2, bg: 'paper',
  beats: SOBS,
  cam: camKeys([HOLD(296.5, 960, 520, 1.0), HOLD(302.3, 960, 520, 1.0), HOLD(303.4, 960, 530, 1.12), HOLD(307.2, 960, 530, 1.12), HOLD(308.6, 960, 520, 1.0)]),
  draw(ctx, t) {
    let sob = 0; for (const s of SOBS) sob += Math.max(0, bump(t, s, .5));
    const crying = t > 303.1 && t < 307.1;
    const shake = crying ? Math.sin(t * 62) * (3 + env(t) * 9) : 0;
    const droop = E.inOut(seg(t, 299.0, 300.4)) * 14;           // the dot sags a little before it cries
    const tilt = Math.sin(t * 1.3) * .012 + (t > 307.6 && t < 309.2 ? Math.sin((t - 307.6) * 4) * .05 : 0);
    const r = D.r * (1 + (crying ? env(t) * .03 : 0));
    // tears first, so they slide out from behind the rim
    for (const k of TEARS) {
      const p = seg(t, k.tb, k.tb + .6); if (p <= 0) continue;
      const sx = k.side ? D.x + 250 : D.x - 250, sy = D.y + 150;
      const x = lerp(sx, k.slot[0], E.out(p)), y = lerp(sy, k.slot[1], p * p) - Math.max(0, bump(t, k.tb + .6, .4)) * 14;
      dot(ctx, x, y, 21 * E.out(seg(t, k.tb, k.tb + .2)), '#2f63c8', 1700 + k.slot[1] + k.side);
    }
    ctx.save(); ctx.translate(D.x + shake, D.y + droop); ctx.rotate(tilt);
    popDot(ctx, t, 296.7, 0, 0, r, C.blue, 1701, SOBS);
    const ea = seg(t, 297.5, 298.2);
    if (ea > 0) {
      ctx.save(); ctx.globalAlpha = ea; ctx.strokeStyle = C.white; ctx.lineWidth = 8; ctx.lineCap = 'round';
      eye(ctx, -165, -95, 62, sob); eye(ctx, 105, -80, 62, sob);
      ctx.restore();
    }
    ctx.restore();
    HITS.push({ x: D.x, y: D.y, r: D.r, color: C.blue });
    SOBS.forEach((s, i) => shout(ctx, t, s, i === 0 ? '喔——' : '喔…', i % 2 ? 1400 : 520, 190 + (i % 3) * 40, 62 + env(s + .08) * 60, { rot: i % 2 ? .1 : -.1, life: i === 0 ? .9 : .6 }));
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 296.85, t1: 300.1, s: '哎，你會哭著說「喔！」嗎？', x: GX, y: 985, size: 58, out: 302.6 });
    cue(ctx, t, { t0: 307.67, t1: 308.9, s: '我跟你有像嗎？', x: GX, y: 985, size: 60, out: 313.2 });
  },
});
})();
