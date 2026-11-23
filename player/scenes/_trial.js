(() => {
'use strict';
// ---------- A1: cover ----------
SCENES.push({
  id: 'A1', t0: 0, t1: 11.5, bg: 'blue',
  cam: camKeys([HOLD(0, 960, 540, 1.12), HOLD(7.6, 960, 540, 1.0)]),
  draw(ctx, t) {
    ctx.save(); ctx.globalAlpha = seg(t, .2, 1.2);
    ctx.strokeStyle = C.yellow; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(230, 210, 110, 1.1, 5.3); ctx.stroke();
    ctx.restore();
    popDot(ctx, t, .9, 1640, 190, 120, C.yellow, 5);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; popDot(ctx, t, 1.2 + i * .04, 1640 + Math.cos(a) * 158, 190 + Math.sin(a) * 158, 10, C.yellow, 40 + i); }
    popDot(ctx, t, 1.5, 1830, 940, 300, C.red, 6);
    const trail = [[330, 900, 22, C.red], [420, 935, 16, C.yellow], [500, 955, 26, '#6f8fd6'], [590, 960, 14, C.red], [670, 950, 20, C.yellow], [760, 930, 30, C.red], [860, 900, 18, '#6f8fd6'], [950, 870, 24, C.yellow], [1040, 840, 16, C.red]];
    trail.forEach(([x, y, r, c], i) => popDot(ctx, t, 1.0 + i * .38, x, y, r, c, 60 + i, [7.76 + i * .1]));
    ctx.save(); ctx.globalAlpha = seg(t, 2, 3) * .9; ctx.strokeStyle = C.white; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(120, 640); ctx.lineTo(120 + 1500 * E.out(seg(t, 2, 3.5)), 640 - 330 * E.out(seg(t, 2, 3.5))); ctx.stroke();
    ctx.beginPath(); ctx.arc(860, 520, 250, Math.PI * 1.05, Math.PI * 1.05 + Math.PI * .95 * E.out(seg(t, 2.4, 4))); ctx.stroke();
    ctx.restore();
    const title = [['點', 4.72, 640, 470, 170], ['點', 6.08, 800, 445, 190], ['玩', 6.56, 960, 400, 160], ['聲', 6.90, 1110, 380, 170], ['音', 7.26, 1260, 300, 170]];
    title.forEach(([ch, tb, x, y, s], i) => {
      const p = seg(t, tb - .05, tb + .4); if (p <= 0) return;
      const sq = bump(t, tb + .02) * .12;
      ctx.save(); ctx.translate(x, y); ctx.rotate((i - 2) * -.06); ctx.scale(E.back(p) * (1 + sq), E.back(p) * (1 - sq));
      txt(ctx, ch, 0, 0, s, { align: 'center', color: C.white });
      ctx.restore();
    });
    const Rc = rng(21), cols = [C.red, C.yellow, '#3d69c9'];
    for (let i = 0; i < 90; i++) {
      const x = 60 + Rc() * 1800, y = 60 + Rc() * 960, r = 20 + Rc() * 14, c = cols[i % 3], tb = 8.0 + Rc() * 3.0;
      popDot(ctx, t, tb, x, y, r, c, 200 + i, [], { alpha: .95 });
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 1.35, t1: 7.7, s: '嗨，小朋友！你現在拿的書是《點點玩聲音》', x: GX, y: 1000, size: 58, color: C.white, out: 9.3 });
    cue(ctx, t, { t0: 9.7, t1: 11.4, s: '讓我們一起來玩聲音吧！', x: GX, y: 1000, size: 58, color: C.white });
  },
});

// ---------- A2: one blue dot, centred — small / big ----------
const A2 = { x: 960, y: 470 };
SCENES.push({
  id: 'A2', t0: 11.5, t1: 47.2, bg: 'paper',
  beats: [26.86, 37.17, 45.62],
  // push in on the little dot, pull back as it grows huge
  cam: camKeys([HOLD(11.5, 960, 500, 1.35), HOLD(24.0, 960, 480, 1.5), HOLD(31.0, 960, 480, 1.5), HOLD(33.6, 960, 470, 2.1), HOLD(37.0, 960, 470, 2.1), HOLD(41.8, 960, 500, 1.0)]),
  draw(ctx, t) {
    let r = 80;
    r = lerp(r, 40, E.inOut(seg(t, 33.0, 33.9)));
    r = lerp(r, 380, E.back(seg(t, 42.1, 43.0)));
    r *= 1 + env(t) * (r > 200 ? .025 : .08);
    const hits = [26.86, 37.17, 45.62];
    const shake = t > 45.6 && t < 46.4 ? Math.sin(t * 90) * 14 * (1 - seg(t, 45.6, 46.4)) : 0;
    ctx.save(); ctx.translate(shake, shake * .4);
    popDot(ctx, t, 15.98, A2.x, A2.y, r, C.blue, 1, hits);
    HITS.push({ x: A2.x, y: A2.y, r, color: C.blue });
    press(ctx, t, A2.x, A2.y, r, 22.3);
    press(ctx, t, A2.x, A2.y, r, 33.45);
    press(ctx, t, A2.x, A2.y, r, 42.4);
    press(ctx, t, A2.x, A2.y, r, 45.62, false, { loud: 1, rings: 3 });
    STYLE.paintSplatter(ctx, A2.x, A2.y, r * 1.6, C.blue, 5, seg(t, 45.62, 45.94), { n: 16 });
    shout(ctx, t, 26.86, '喔！', A2.x, A2.y - 175, 96, { rot: -.08 });
    shout(ctx, t, 37.17, '喔！', A2.x, A2.y - 85, 34, { rot: .06, color: '#55524d' });
    shout(ctx, t, 45.62, '喔！', A2.x - 20, A2.y - 30, 300, { rot: -.05, color: C.white, life: 1.4 });
    ctx.restore();
  },
  text(ctx, t) {
    const y = 985, c = o => cue(ctx, t, { size: 56, x: GX, y, ...o });
    // carry the opening line through the cross-fade from the cover, then let it go
    c({ t0: 9.7, t1: 11.4, s: '讓我們一起來玩聲音吧！', out: 14.6 });
    c({ t0: 15.98, t1: 17.6, s: '嗨，想一起玩嗎？', out: 20.1 });
    c({ t0: 20.46, t1: 25.0, s: '現在，用手指按著藍色點點，然後說「喔！」', out: 29.9 });
    c({ t0: 30.36, t1: 35.8, s: '很棒耶！再用手指按著小點點，小聲的說「喔！」', out: 39.5 });
    c({ t0: 40.11, t1: 44.6, s: '接下來，按著這個大點點，大聲的說「喔！」', out: 46.8 });
  },
});

// ---------- A3: chant — the camera walks along the row ----------
const A3dots = [[260, 30], [430, 30], [640, 62], [850, 30], [1020, 30], [1240, 60], [1450, 30], [1620, 30], [1840, 62]];
const A3beats = [54.64, 55.36, 56.08, 57.42, 58.12, 58.98, null, null, null];
SCENES.push({
  id: 'A3', t0: 47.2, t1: 62.6, bg: 'paper',
  beats: [54.64, 55.36, 56.08, 57.42, 58.12, 58.98],
  cam: camKeys([HOLD(47.2, 1050, 540, 1.0), HOLD(52.4, 1050, 540, 1.0), HOLD(54.3, 345, 530, 1.7), HOLD(55.0, 430, 530, 1.7), HOLD(55.9, 640, 530, 1.7), HOLD(57.2, 850, 530, 1.7), HOLD(57.9, 1020, 530, 1.7), HOLD(58.75, 1240, 530, 1.7), HOLD(59.6, 1240, 530, 1.7), HOLD(60.6, 1640, 540, 1.75)]),
  draw(ctx, t) {
    A3dots.forEach(([x, r], i) => {
      const hb = A3beats[i];
      const lift = hb ? -Math.max(0, bump(t, hb, .5)) * 26 : 0;
      // the dot being chanted is solid; the others wait quietly
      const active = hb && t > hb - .4 && t < hb + .9;
      const yourTurn = i >= 6 && t > 59.9;
      const a = t < 53.3 ? 1 : active || yourTurn ? 1 : .28;
      popDot(ctx, t, 47.4 + i * .12, x, 540 + lift, r * (active ? 1.08 : 1), C.blue, 300 + i, hb ? [hb] : [], { alpha: a });
      HITS.push({ x, y: 540, r, color: C.blue });
      if (hb) shout(ctx, t, hb, '喔！', x, 540 - r - 60, r > 40 ? 90 : 62, { rot: (i % 2 ? .07 : -.07) });
    });
    // 換你囉: the three waiting dots (small, small, BIG) glow in turn, inviting the child's 喔
    if (t > 60.3) {
      const k = Math.floor((t - 60.3) / .8) % 3, tb = 60.3 + Math.floor((t - 60.3) / .8) * .8;
      press(ctx, t, A3dots[6 + k][0], 540, A3dots[6 + k][1], tb, false, { rings: 1, loud: A3dots[6 + k][1] > 40 ? .7 : .25 });
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 48.76, t1: 49.9, s: '還要繼續玩嗎？', x: GX, y: 985, size: 56, out: 51.2 });
    cue(ctx, t, { t0: 51.56, t1: 53.1, s: '請你跟著點點一起說：喔！喔！喔！', x: GX, y: 985, size: 56, out: 59.6 });
    cue(ctx, t, { t0: 60.23, t1: 60.6, s: '換你囉！', x: GX, y: 985, size: 72 });
  },
});

// ---------- B1: one row at a time, faster and faster ----------
const B_ROWS = [
  { sp: 360, label: '一開始，不要太快', say: 138.55, lt: 127.5, end: 153.3, beats: [142.67, 144.68, 147.80, 149.98, 152.05] },
  { sp: 300, label: '第二行，加快一點點', say: 153.59, lt: 153.3, end: 164.7, beats: [156.84, 158.47, 160.09, 161.72, 163.06] },
  { sp: 230, label: '第三行，再快一點點', say: 164.95, lt: 164.7, end: 172.8, beats: [167.50, 168.34, 169.39, 170.37, 171.40] },
  { sp: 118, label: '最後一個，超級快！', say: 173.08, lt: 172.8, end: 179.6, beats: [174.67, 174.88, 175.06, 175.23, 175.44] },
];
const B_DOTS = [];
B_ROWS.forEach((row, ri) => {
  const x0 = GX - row.sp * 2;
  row.beats.forEach((b, i) => B_DOTS.push({ x: x0 + i * row.sp, r: 52, beat: b, ri, i }));
});
SCENES.push({
  id: 'B1', t0: 127.5, t1: 179.6, bg: 'paper',
  beats: B_DOTS.map(d => d.beat).concat([176.87, 136.69, 137.30]),
  cam: camKeys([HOLD(127.5, 960, 540, 1.0), HOLD(172.6, 960, 540, 1.0), HOLD(174.3, 960, 540, 1.35), HOLD(176.0, 960, 540, 1.35), HOLD(177.2, 960, 540, 1.0)]),
  draw(ctx, t) {
    const Y = 560;
    B_ROWS.forEach((row, ri) => {
      // each row slides up into place, then leaves upward when the next one arrives
      const inP = E.out(seg(t, row.lt, row.lt + .7)), outP = E.inOut(seg(t, row.end - .1, row.end + .6));
      const a = (ri === 0 ? seg(t, 128.6, 129.2) : inP) * (1 - outP);
      if (a <= 0) return;
      const dy = (1 - inP) * 260 - outP * 260;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(0, dy);
      const p = ri === 0 ? E.inOut(seg(t, 129.0, 131.0)) : 1;
      ctx.strokeStyle = C.blue; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(120, Y + 2); ctx.lineTo(120 + (W - 240) * p, Y + 2); ctx.stroke();
      const wow = 176.87;
      B_DOTS.filter(d => d.ri === ri).forEach((d, k) => {
        const jig = t > wow ? Math.sin((t - wow) * 18 + k) * 8 * (1 - seg(t, wow, wow + 2.5)) : 0;
        const tb = ri === 0 ? 131.0 + k * .35 : row.lt + .2 + k * .06;
        popDot(ctx, t, tb, d.x, Y + jig, d.r, C.blue, 500 + ri * 10 + k, [d.beat]);
        HITS.push({ x: d.x, y: Y + dy, r: d.r, color: C.blue });
        press(ctx, t, d.x, Y, d.r, d.beat);
        shout(ctx, t, d.beat, '喔！', d.x, Y - 120, ri === 3 ? 58 : 74, { rot: (k % 2 ? .08 : -.08), life: ri === 3 ? .55 : 1.0 });
      });
      ctx.restore();
    });
    shout(ctx, t, 176.87, '哇！', 960, 330, 150, { life: 1.2, rot: -.06 });
    // 「一邊說『喔！』」 — the narrator demos 喔喔 on the first dot
    for (const tb of [136.69, 137.30]) { press(ctx, t, B_DOTS[0].x, 560, 52, tb, false, { rings: 1, loud: .4 }); shout(ctx, t, tb, '喔！', B_DOTS[0].x + (tb > 137.1 ? 70 : -40), 440, 66, { rot: tb > 137.1 ? .08 : -.08, life: .8 }); }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 130.76, t1: 134.8, s: '用你的手指頭，從一個點跳到下一個點', x: GX, y: 150, size: 54, out: 138.3 });
    cue(ctx, t, { t0: 135.81, t1: 136.8, s: '一邊說「喔！」', x: GX, y: 225, size: 54, out: 138.3 });
    B_ROWS.forEach(row => cue(ctx, t, { t0: row.say, t1: row.say + 1.3, s: row.label, x: GX, y: 230, size: 76, out: row.end - .2 }));
    cue(ctx, t, { t0: 177.69, t1: 178.3, s: '真厲害！', x: GX, y: 900, size: 96 });
  },
});

// ---------- C1: roaring contest — camera on whoever is roaring ----------
function buildChain(t0, t1, from, to, bend, seed, color) {
  const out = []; let acc = 0, s = 0; const R = rng(seed);
  for (let t = t0; t < t1; t += 1 / 30) {
    const e = env(t); acc += e;
    if (acc > 2.6 && e > .25) { acc = 0; const r = 12 + e * 70; out.push({ t, r, s, seed: Math.floor(R() * 1e6) }); s += r * .9 + 14; }
  }
  const total = s || 1;
  for (const c of out) {
    const u = c.s / total;
    c.x = lerp(from[0], to[0], u) + Math.sin(u * Math.PI) * bend[0];
    c.y = lerp(from[1], to[1], u) + Math.sin(u * Math.PI) * bend[1];
    c.color = color;
  }
  return out;
}
let C1chains = null;
function creature(ctx, t, x, y, r, color, seed, face, open, legs) {
  dot(ctx, x, y, r, color, seed);
  const ang = .38 + open * .32;
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.fillStyle = C.paper; ctx.beginPath(); ctx.moveTo(r * .05, 0);
  const tip = r * 1.12, steps = 5;
  for (let i = 0; i <= steps; i++) { const a = -ang + (i / steps) * ang; ctx.lineTo(Math.cos(a) * (i % 2 ? r * .62 : tip), Math.sin(a) * (i % 2 ? r * .62 : tip)); }
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * ang; ctx.lineTo(Math.cos(a) * (i % 2 ? r * .62 : tip), Math.sin(a) * (i % 2 ? r * .62 : tip)); }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [lx, ly] of legs) { ctx.beginPath(); ctx.moveTo(x + lx * r, y + ly * r); ctx.lineTo(x + lx * r * 1.25 - 8 * face, y + ly * r * 1.32); ctx.stroke(); }
  ctx.restore();
}
SCENES.push({
  id: 'C1', t0: 456.5, t1: 485.4, bg: 'paper',
  // blue roars 喔 (472.8–474.8), red roars 啊 (475.5–477.9), both clash (478.4–480.6) — split by formant centroid
  beats: [465.19, 466.67, 470.5, 472.8, 475.5, 478.4, 482.08, 482.94, 483.46],
  cam: camKeys([HOLD(456.5, 960, 560, 1.0), HOLD(464.6, 960, 560, 1.0), HOLD(465.3, 480, 560, 1.5), HOLD(466.3, 480, 560, 1.5), HOLD(466.9, 1440, 600, 1.5), HOLD(467.6, 1440, 600, 1.5), HOLD(468.6, 960, 560, 1.0), HOLD(470.0, 960, 560, 1.0),
    HOLD(470.8, 600, 480, 1.45), HOLD(474.9, 760, 430, 1.45), HOLD(475.6, 1320, 520, 1.45), HOLD(478.0, 1200, 470, 1.45), HOLD(478.6, 980, 420, 1.3), HOLD(480.8, 980, 420, 1.3), HOLD(482.0, 960, 540, 1.0)]),
  draw(ctx, t) {
    if (!C1chains) {
      const clash = buildChain(478.3, 480.7, [900, 360], [1060, 360], [0, -70], 11, C.blue);
      clash.forEach((c, i) => { c.color = i % 2 ? C.red : C.blue; });
      C1chains = [
        ...buildChain(470.4, 475.2, [520, 500], [900, 330], [0, -60], 7, C.blue),
        ...buildChain(475.3, 478.2, [1420, 640], [1080, 360], [0, -40], 9, C.red),
        ...clash,
      ];
    }
    const Rg = rng(41);
    ctx.save(); ctx.strokeStyle = C.blue; ctx.lineCap = 'round';
    for (let i = 0; i < 64; i++) {
      const x = 30 + i * 29 + Rg() * 12, h = 70 + Rg() * 110, tb = 456.9 + Rg() * 2.2, p = E.out(seg(t, tb, tb + .5));
      ctx.lineWidth = 3 + Rg() * 3; ctx.beginPath(); ctx.moveTo(x, 1075); ctx.quadraticCurveTo(x + (Rg() - .5) * 20, 1075 - h * .5 * p, x + (Rg() - .5) * 24, 1075 - h * p); ctx.stroke();
    }
    ctx.restore();
    const clashing = t > 478.3 && t < 480.7;
    const blueOpen = (t > 470.4 && t < 475.2) || clashing ? env(t) : 0, redOpen = (t > 475.3 && t < 478.2) || clashing ? env(t) : 0;
    // the one not roaring steps back so the eye stays on the roarer
    const blueA = t > 475.3 && t < 478.2 ? .35 : 1, redA = t > 470.4 && t < 475.2 ? .35 : 1;
    const pin = E.back(seg(t, 458.97, 459.6)), pin2 = E.back(seg(t, 459.2, 459.9));
    ctx.save(); ctx.globalAlpha = blueA; ctx.translate(330, 560); ctx.scale(pin, pin); ctx.translate(-330, -560);
    creature(ctx, t, 330, 560, 150 * (1 + blueOpen * .05), C.blue, 801, 1, blueOpen, [[-.5, .85], [-.1, .98], [.3, .92]]);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = redA; ctx.translate(1600, 650); ctx.scale(pin2, pin2); ctx.translate(-1600, -650);
    creature(ctx, t, 1600, 650, 125 * (1 + redOpen * .05), C.red, 802, -1, redOpen, [[-.3, .92], [.1, .98], [.5, .85]]);
    ctx.restore();
    HITS.push({ x: 330, y: 560, r: 150, color: C.blue }, { x: 1600, y: 650, r: 125, color: C.red });
    for (const c of C1chains) {
      const p = seg(t, c.t, c.t + .5); if (p <= 0) continue;
      scribble(ctx, c.x, c.y, c.r, c.color, c.seed, p);
    }
    // after the clash both burst out 喔喔喔 (482.1 / 482.9 / 483.5)
    [[482.08, 760, 300, -.08], [482.94, 980, 250, .06], [483.46, 1200, 300, -.05]].forEach(([tb, x, y, r]) => shout(ctx, t, tb, '喔！', x, y, 80, { rot: r, life: .9 }));
    const nb = seg(t, 465.0, 465.4), nr = seg(t, 466.5, 466.9);
    if (nb) txt(ctx, '喔——', 250, 340, 72, { alpha: nb });
    if (nr) txt(ctx, '啊——', 1560, 450, 72, { alpha: nr });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 456.93, t1: 460.4, s: '注意囉！這個是動物的吼叫比賽', x: GX, y: 120, size: 56, out: 460.9 });
    cue(ctx, t, { t0: 461.11, t1: 462.1, s: '你準備好了嗎？', x: GX, y: 120, size: 56, out: 464.6 });
    cue(ctx, t, { t0: 464.65, t1: 467.3, s: '左邊是「喔」選手，右邊是「啊」選手', x: GX, y: 985, size: 54, out: 468.2 });
    cue(ctx, t, { t0: 468.43, t1: 470.3, s: '預備……開始！', x: GX, y: 120, size: 72, out: 470.9 });
  },
});

// ---------- C2: the quarrel ----------
const FIGHT = [492.3, 499.8];
const C2_STROKES = [
  { id: 'b1', c: C.blue, w: 74, s: 11, dry: .75, ctrl: [[330, 850], [560, 690], [900, 520], [1280, 400], [1640, 330], [1830, 318]] },
  { id: 'r1', c: C.red, w: 46, s: 21, dry: .35, ctrl: [[1380, 800], [1120, 720], [760, 610], [420, 500], [300, 370], [480, 250], [860, 215], [1180, 300], [1280, 450], [1080, 590], [700, 640], [380, 560], [330, 420], [560, 320], [900, 300], [1120, 380], [1090, 500], [840, 540]] },
  { id: 'b2', c: '#1f5fc4', w: 56, s: 12, dry: .9, ctrl: [[620, 760], [900, 610], [1250, 500], [1560, 470], [1790, 500]] },
  { id: 'r2', c: C.red, w: 34, s: 22, dry: .55, ctrl: [[1340, 760], [1000, 760], [640, 700], [470, 600], [560, 470], [860, 410], [1150, 470], [1230, 600], [1010, 690], [720, 660]] },
  { id: 'b3', c: C.blue, w: 30, s: 13, dry: .6, ctrl: [[520, 640], [860, 470], [1240, 350], [1540, 300], [1700, 270]] },
  { id: 'b4', c: '#2a6fd0', w: 40, s: 14, dry: .95, ctrl: [[1000, 650], [1250, 610], [1500, 640], [1720, 720]] },
];
let fightCum = null;
function fightProgress(t) {
  if (!fightCum) { fightCum = []; let s = 0; for (let x = FIGHT[0]; x <= FIGHT[1] + .01; x += 1 / 60) { s += Math.pow(env(x), 1.5); fightCum.push(s); } }
  const i = Math.floor((t - FIGHT[0]) * 60);
  if (i < 0) return 0;
  return clamp(fightCum[Math.min(i, fightCum.length - 1)] / fightCum[fightCum.length - 1]);
}
const C2_POPS = [[493.08, '喔喔！', 300, 700], [493.78, '喔！', 520, 360], [494.42, '啊！', 1480, 600], [495.16, '喔喔！', 260, 560], [495.84, '喔！', 640, 880], [496.6, '啊啊！', 1320, 900], [497.06, '啊———！', 1240, 260]];
SCENES.push({
  id: 'C2', t0: 485.4, t1: 503.4, bg: 'paper',
  beats: [493.08, 493.78, 494.42, 495.16, 495.84, 496.6, 497.06],
  // close on the two balls glaring, then pull wide for the brawl
  cam: camKeys([HOLD(485.4, 860, 760, 1.2), HOLD(491.6, 860, 740, 1.2), HOLD(492.8, 960, 540, 1.0)]),
  draw(ctx, t) {
    const P = fightProgress(t), n = C2_STROKES.length;
    C2_STROKES.forEach((s, i) => {
      const p = clamp(P * n - i * .75);
      stroke(ctx, s.id, s.ctrl, s.w, s.s, s.c, p, s.dry);
    });
    const Rs = rng(77);
    for (let k = 0; k < 40; k++) {
      const tb = FIGHT[0] + Rs() * 7.4, x = 200 + Rs() * 1500, y = 160 + Rs() * 760, r = 3 + Rs() * 14, c = Rs() < .5 ? C.red : C.blue;
      popDot(ctx, t, tb, x, y, r, c, 1000 + k);
    }
    const sh = t > FIGHT[0] && t < FIGHT[1] ? env(t) * 14 : 0;
    popDot(ctx, t, 485.8, 300 + Math.sin(t * 40) * sh, 880 + Math.cos(t * 33) * sh, 90, C.blue, 1101, [493.08, 493.78, 495.16, 495.84]);
    popDot(ctx, t, 486.1, 1420 + Math.cos(t * 37) * sh, 760 + Math.sin(t * 29) * sh, 100, C.red, 1102, [494.42, 496.6, 497.06]);
    HITS.push({ x: 300, y: 880, r: 90, color: C.blue }, { x: 1420, y: 760, r: 100, color: C.red });
    for (const [tb, s, x, y] of C2_POPS) shout(ctx, t, tb, s, x, y, 80, { life: 1.4, rot: (x > GX ? .1 : -.1) });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 485.49, t1: 486.0, s: '哎喲喂啊！', x: GX, y: 120, size: 64, out: 487.0 });
    cue(ctx, t, { t0: 487.19, t1: 489.9, s: '這個「喔」跟「啊」吵架了耶！怎麼辦？', x: GX, y: 120, size: 60, out: 490.4 });
    cue(ctx, t, { t0: 490.57, t1: 492.3, s: '吵架的時候，會發出什麼聲音呢？', x: GX, y: 120, size: 60, out: 492.8 });
    cue(ctx, t, { t0: 500.43, t1: 503.0, s: '不錯嘛，真的是有點吵呀！', x: GX, y: 985, size: 56 });
  },
});

// ---------- C3: making up ----------
SCENES.push({
  id: 'C3', t0: 503.4, t1: 515.0, bg: 'blue',
  beats: [510.0, 511.04],
  cam: camKeys([HOLD(503.4, 1060, 560, 1.0), HOLD(509.0, 980, 540, 1.08), HOLD(511.5, 980, 500, 1.3)]),
  draw(ctx, t) {
    const L = { x: 760, y: 560, r: 290 };
    const meet = E.inOut(seg(t, 505.4, 509.0));
    const Rr = { x: lerp(1560, 1200, meet), y: 560, r: 285 };
    const breathe = 1 + Math.sin(t * 2.2) * .006, softO = 1 + bump(t, 510.0, .7) * .035, softA = 1 + bump(t, 511.04, .7) * .035;
    dot(ctx, Rr.x, Rr.y, Rr.r * breathe * softA * E.back(seg(t, 503.9, 504.5)), '#ea4a24', 1201);
    const d = Math.hypot(Rr.x - L.x, Rr.y - L.y);
    if (d < L.r + Rr.r) {
      ctx.save();
      ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, 7); ctx.clip();
      ctx.beginPath(); ctx.arc(Rr.x, Rr.y, Rr.r * breathe, 0, 7); ctx.clip();
      ctx.fillStyle = C.purple; ctx.globalAlpha = .92; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    const op = E.out(seg(t, 503.6, 504.6));
    ctx.save(); ctx.strokeStyle = C.white; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(L.x, L.y, L.r * breathe * softO, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * op); ctx.stroke(); ctx.restore();
    HITS.push({ x: L.x, y: L.y, r: L.r, color: C.blue }, { x: Rr.x, y: Rr.y, r: Rr.r, color: C.red });
    const ea = seg(t, 510.0, 510.8);
    if (ea > 0) {
      const ex = (L.x + L.r + Rr.x - Rr.r) / 2, ey = 470;
      ctx.save(); ctx.globalAlpha = ea; ctx.strokeStyle = C.white; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey - 30, 52, .35, Math.PI - .35); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = .5 + i / 5 * (Math.PI - 1); const x0 = ex + Math.cos(a) * 52, y0 = ey - 30 + Math.sin(a) * 52; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(a) * 20, y0 + Math.sin(a) * 20); ctx.stroke(); }
      ctx.restore();
    }
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 505.03, t1: 506.3, s: '拜託讓他們和好吧！', x: GX, y: 120, size: 64, color: C.white, out: 506.2 });
    cue(ctx, t, { t0: 507.46, t1: 509.0, s: '我們用最溫柔的聲音說', x: GX, y: 120, size: 56, color: C.white, out: 509.0 });
    cue(ctx, t, { t0: 510.02, t1: 511.8, s: '「喔！」和「啊！」，好嗎？', x: GX, y: 120, size: 60, color: C.white });
  },
});


})();
