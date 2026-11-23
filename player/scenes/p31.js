(() => {
'use strict';
// p31 — cars: the voice drives each car-blob along the looping blue road
const ROAD = [[-60, 345], [400, 270], [900, 215], [1400, 225], [1730, 330], [1830, 540], [1680, 720], [1320, 710], [960, 570], [620, 455], [320, 440], [140, 560], [120, 730], [270, 850], [600, 880], [1000, 850], [1400, 790], [1990, 740]];
for (let i = 1; i < ROAD.length - 1; i++) ROAD[i][0] = 960 + (ROAD[i][0] - 960) * .9;
// arc-length sampler over a Catmull-Rom through ROAD
const SP = [], SL = [0];
(() => {
  const P = ROAD;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    for (let k = 0; k < 24; k++) {
      const u = k / 24, u2 = u * u, u3 = u2 * u, f = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3);
      SP.push([f(0), f(1)]);
    }
  }
  SP.push(P[P.length - 1]);
  for (let i = 1; i < SP.length; i++) SL.push(SL[i - 1] + Math.hypot(SP[i][0] - SP[i - 1][0], SP[i][1] - SP[i - 1][1]));
})();
function at(u) {
  const L = clamp(u) * SL[SL.length - 1]; let i = 1; while (i < SL.length - 1 && SL[i] < L) i++;
  const f = (L - SL[i - 1]) / (SL[i] - SL[i - 1] || 1), a = SP[i - 1], b = SP[i];
  return { x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
const cums = {};
function prog(t, a, b) {
  const k = a + '|' + b; let c = cums[k];
  if (!c) { c = cums[k] = []; let s = 0; for (let x = a; x <= b + .01; x += 1 / 60) { s += Math.pow(env(x), 1.2) + .02; c.push(s); } }
  const i = Math.floor((t - a) * 60); if (i < 0) return 0;
  return clamp(c[Math.min(i, c.length - 1)] / c[c.length - 1]);
}
const SA = [606.85, 609.3], SB = [609.6, 613.3], SC = [613.72, 619.05], SE = [619.9, 620.45], SF = [621.05, 624.9];
const uY = t => .045 + .2 * prog(t, ...SA) + .1 * prog(t, ...SF);
const uB = t => .665 + .2 * prog(t, ...SB) + .16 * prog(t, ...SF);
const uR = t => .33 + .19 * prog(t, ...SC) + .02 * prog(t, ...SE) + .1 * prog(t, ...SF);
const ON_Y = [606.85, 607.8, 608.15, 608.83], ON_B = [609.83, 610.04, 610.38, 610.58, 610.91, 611.22, 611.51, 611.71, 611.96, 612.41, 612.59], ON_R = [613.72, 613.98, 614.13, 614.26, 614.39, 615.29, 615.77, 616.25, 616.69, 617.16, 617.59, 617.93, 618.25, 619.9], ON_F = [621.06, 621.58, 622.06, 622.53, 622.98, 623.46];
const HORN = [613.72, 613.98, 614.26, 619.9];
function car(ctx, t, u, r, color, seed, hits, alpha, tb) {
  const p = at(u), fl = Math.cos(p.ang) < 0 ? -1 : 1, ang = fl < 0 ? p.ang + Math.PI : p.ang;
  let sq = 0; for (const h of hits) sq += bump(t, h) * .1;
  const s = E.back(seg(t, tb, tb + .5)); if (s <= 0) return p;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(p.x, p.y); ctx.rotate(ang); ctx.scale(fl * s, s); ctx.translate(0, -r * .98 - 6);
  dot(ctx, -r * .42, r * .86, r * .2, color, seed + 1); dot(ctx, r * .5, r * .86, r * .2, color, seed + 2);
  dot(ctx, 0, 0, r, color, seed, { sx: 1.2 + sq, sy: 1 - sq });
  ctx.fillStyle = C.paper; ctx.beginPath(); ctx.ellipse(r * .66, -r * .2, r * .27, r * .16, -.25, 0, 7); ctx.fill();
  ctx.restore();
  return { x: p.x - Math.sin(p.ang) * -1 * 0, y: p.y, cx: p.x + Math.sin(ang) * r, cy: p.y - Math.cos(ang) * r, ang, fl };
}
function trail(ctx, t, ufn, ons, color, seed, alpha) {
  ons.forEach((b, i) => {
    if (t < b) return;
    const p = at(ufn(b) - .012), fl = Math.cos(p.ang) < 0 ? -1 : 1, r = 9 + env(b + .05) * 22;
    popDot(ctx, t, b, p.x + Math.sin(p.ang) * 42 * fl, p.y - Math.cos(p.ang) * 42 * fl, r, color, seed + (i % 5), [], { alpha });
  });
}
const PY = at(.15), PB = at(.77), PR = at(.44);
SCENES.push({
  id: 'p31', t0: 601.5, t1: 625.5, bg: 'paper',
  beats: [601.7, ...ON_Y, ...ON_B, ...ON_R, ...ON_F],
  cam: camKeys([HOLD(601.5, 960, 540, 1.0), HOLD(605.8, 960, 540, 1.0), HOLD(606.8, PY.x + 60, PY.y + 60, 1.45), HOLD(609.3, PY.x + 120, PY.y + 60, 1.45), HOLD(610.0, PB.x, PB.y - 60, 1.4), HOLD(613.3, PB.x + 80, PB.y - 60, 1.4), HOLD(614.0, PR.x + 60, PR.y - 20, 1.4), HOLD(620.4, PR.x - 60, PR.y - 20, 1.4), HOLD(621.4, 960, 540, 1.0)]),
  draw(ctx, t) {
    STYLE.paintStroke(ctx, ROAD, 10, C.blue, 3101, E.inOut(seg(t, 601.6, 603.6)), { dry: .1, sheer: 0 });
    const who = t < 606.5 || t > 620.8 ? 'all' : t < 609.45 ? 'y' : t < 613.5 ? 'b' : 'r';
    const al = k => (who === 'all' || who === k ? 1 : .3);
    trail(ctx, t, uY, ON_Y, C.yellow, 3110, al('y'));
    trail(ctx, t, uB, ON_B, C.blue, 3120, al('b'));
    trail(ctx, t, uR, ON_R, C.red, 3130, al('r'));
    const rumble = k => ((who === k || (t > SF[0] && t < SF[1])) ? env(t) * 5 * Math.sin(t * 70 + k.charCodeAt(0)) : 0);
    ctx.save(); ctx.translate(0, rumble('y'));
    const cy = car(ctx, t, uY(t), 62, C.yellow, 3140, ON_Y, al('y'), 603.36); ctx.restore();
    ctx.save(); ctx.translate(0, rumble('r'));
    const cr = car(ctx, t, uR(t), 72, C.red, 3150, HORN, al('r'), 603.6); ctx.restore();
    ctx.save(); ctx.translate(0, rumble('b'));
    const cb = car(ctx, t, uB(t), 80, C.blue, 3160, [609.83], al('b'), 603.84); ctx.restore();
    // red car's horn: little arcs on each honk
    for (const h of HORN) {
      const q = (t - h) / .5; if (q < 0 || q > 1) continue;
      ctx.save(); ctx.strokeStyle = C.red; ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.globalAlpha = 1 - q;
      for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) { const rr = 26 + k * 20 + q * 30, ox = cr.cx + sd * 120, oy = cr.cy - 110; ctx.beginPath(); ctx.arc(ox, oy, rr, sd > 0 ? -1.2 : Math.PI - .3, sd > 0 ? .3 : Math.PI + 1.2); ctx.stroke(); }
      ctx.restore();
    }
    shout(ctx, t, 606.85, '哇嗚！', PY.x - 40, PY.y - 190, 84, { rot: -.08, life: 1.0 });
    shout(ctx, t, 608.15, '哇嗚——！', PY.x + 260, PY.y - 200, 90, { rot: .06, life: 1.0 });
    shout(ctx, t, 609.83, '喔喔喔喔——！', PB.x - 10, PB.y - 235, 80, { rot: -.05, life: 3.2 });
    shout(ctx, t, 613.72, '啊啊！啊啊！', cr.cx - 330, cr.cy + 40, 80, { rot: .07, life: 1.3 });
    shout(ctx, t, 615.29, '啊——！', cr.cx - 40, cr.cy - 210, 96, { rot: -.06, life: 3.4 });
    shout(ctx, t, 621.06, '哇嗚——！', 1290, 420, 120, { rot: -.05, life: 3.6 });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 601.8, t1: 605.1, s: '哇，接下來他們會發出車子的聲音喔', x: GX, y: 990, size: 56, out: 606.3 });
  },
});
})();
