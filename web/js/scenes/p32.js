(() => {
'use strict';
// p32 — the blue bird sings a looping line; every warble closes a loop around a coloured dot
const ON = [633.03, 634.28, 634.71, 635.54, 636.05, 636.58, 637.47, 637.91, 638.73, 639.12, 639.88, 640.44], END = 641.2;
const A = [560, 600], B = [1800, 150], N = ON.length;
const dl = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / dl, (B[1] - A[1]) / dl], n = [d[1], -d[0]];
const LINE = [[462, 578], [510, 590]], LOOPS = [], START = [];
{
  let s = 26;
  for (let k = 0; k < N; k++) {
    const r = 24 + k * 6.4, wob = 34 * Math.sin(k * .9 + .5);
    const b = [A[0] + d[0] * s + n[0] * wob, A[1] + d[1] * s + n[1] * wob], c = [b[0] + n[0] * r, b[1] + n[1] * r];
    START.push(LINE.length);
    for (let j = 0; j <= 8; j++) { const ph = j / 8 * Math.PI * 2; LINE.push([c[0] + r * (-n[0] * Math.cos(ph) + d[0] * Math.sin(ph)), c[1] + r * (-n[1] * Math.cos(ph) + d[1] * Math.sin(ph))]); }
    LOOPS.push({ x: c[0], y: c[1], r });
    s += (r + (24 + (k + 1) * 6.4)) * .95;
  }
  LINE.push([B[0] + 90, B[1] - 70], [B[0] + 200, B[1] - 60]);
}
const CL = [0]; for (let i = 1; i < LINE.length; i++) CL.push(CL[i - 1] + Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]));
const F = START.map(i => CL[i] / CL[CL.length - 1]);
const KEYS = [[ON[0] - .3, 0], ...ON.map((t, k) => [t, F[k]]), [END, 1]];
const kp = t => { if (t <= KEYS[0][0]) return 0; for (let i = 0; i < KEYS.length - 1; i++) if (t <= KEYS[i + 1][0]) return lerp(KEYS[i][1], KEYS[i + 1][1], seg(t, KEYS[i][0], KEYS[i + 1][0])); return 1; };
const COLS = () => [C.red, C.yellow, C.blue];
const BIRD = { x: 330, y: 655, r: 108 };
SCENES.push({
  id: 'p32', t0: 625.5, t1: 646.5, bg: 'paper',
  beats: [626.3, ...ON],
  cam: camKeys([HOLD(625.5, 1000, 520, 1.1), HOLD(633.0, 1000, 520, 1.1), HOLD(635.6, 960, 540, 1.0)]),
  draw(ctx, t) {
    const sing = t > ON[0] - .1 && t < END + .2 ? env(t) : 0, cols = COLS();
    // the hill it stands on
    dot(ctx, 300, 1190, 340, C.blue, 3201);
    // song line + the dots it wraps
    STYLE.paintStroke(ctx, LINE, 9, C.blue, 3202, kp(t), { dry: .1, sheer: 0 });
    LOOPS.forEach((L, k) => {
      const tb = lerp(ON[k], ON[k + 1] ?? END, .55);
      popDot(ctx, t, tb, L.x, L.y, L.r * .56, cols[k % 3], 3210 + (k % 6), [tb + .02]);
    });
    // bird
    const s = E.back(seg(t, 626.3, 626.8)); if (s <= 0) return;
    let sq = 0; for (const b of ON) sq += bump(t, b) * .06;
    ctx.save(); ctx.translate(BIRD.x, BIRD.y + BIRD.r); ctx.scale(s * (1 + sq), s * (1 - sq)); ctx.translate(-BIRD.x, -BIRD.y - BIRD.r);
    ctx.strokeStyle = C.blue; ctx.fillStyle = C.blue; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(305, 750); ctx.lineTo(298, 868); ctx.moveTo(352, 750); ctx.lineTo(356, 866); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(250, 690); ctx.lineTo(150, 790); ctx.lineTo(275, 745); ctx.closePath(); ctx.fill();   // tail
    const open = .1 + sing * .5;
    for (const sd of [-1, 1]) {   // beak: two mandibles that open with the song
      ctx.save(); ctx.translate(BIRD.x + 78, BIRD.y - 52); ctx.rotate(-.42 + sd * open * .5);
      ctx.beginPath(); ctx.moveTo(-10, sd * 2); ctx.lineTo(0, sd * 34); ctx.lineTo(96, sd * 3); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    dot(ctx, BIRD.x, BIRD.y, BIRD.r, C.blue, 3203);
    ctx.restore();
    HITS.push({ x: BIRD.x, y: BIRD.y, r: BIRD.r, color: C.blue });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 628.2, t1: 631.5, s: '接下來他們還會發出鳥兒唱歌的聲音喔', x: 1070, y: 990, size: 54, out: 632.5 });
    cue(ctx, t, { t0: 642.36, t1: 644.2, s: '你家的小鳥是這樣唱的嗎？', x: 1070, y: 990, size: 58 });
  },
});
})();
