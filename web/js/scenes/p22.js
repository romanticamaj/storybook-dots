(() => {
'use strict';
// p22 — the staff: the narrator SINGS 喔/啊, every sung syllable lights its note (book photo 1000084994)
// [onset, vowel ('o' = 喔 blue, 'a' = 啊 red), sung pitch (MIDI, autocorrelation), length s] — measured from the OS track
const SONG = [
  [394.61, 'o', 62, .54], [395.27, 'o', 65, .55], [396.49, 'a', 65, .2], [396.79, 'a', 70.7, .63], [398.10, 'o', 62, .59],
  [398.82, 'o', 65, .44], [400.22, 'a', 63.5, .34], [400.85, 'o', 70, .22], [401.18, 'a', 70.7, .18], [401.39, 'a', 73.5, .83],
  // second phrase: low 喔 / high 啊 see-saw
  [403.53, 'o', 55, .14], [403.82, 'a', 71, .41], [404.44, 'o', 54, .14], [404.78, 'a', 70.7, .44], [405.96, 'o', 63, .14], [406.30, 'a', 71, .28],
  [406.89, 'o', 66, .17], [407.22, 'a', 72, .27], [407.83, 'o', 68, .5], [408.49, 'o', 59.5, .18], [408.83, 'a', 71, .28], [409.47, 'o', 65, .18],
  [409.77, 'a', 70.4, .36], [411.04, 'o', 57, .16], [411.40, 'a', 70.7, .29], [412.04, 'o', 62, .15], [412.36, 'a', 72, .33], [412.97, 'o', 67, .64],
];
const STAFF = [{ y: 306, x0: 150, x1: 1770, n0: 0, n1: 10, a: 384.4 }, { y: 676, x0: 150, x1: 1770, n0: 10, n1: 28, a: 385.0 }];
const SP = 28;   // line spacing
const NOTES = SONG.map(([tb, v, midi, dur], i) => {
  const si = i < 10 ? 0 : 1, S = STAFF[si], n = S.n1 - S.n0, k = i - S.n0;
  const ta = SONG[S.n0][0], tz = SONG[S.n1 - 1][0], xa = S.x0 + 110, xz = S.x1 - 110;
  const x = lerp(lerp(xa, xz, k / (n - 1)), lerp(xa, xz, (tb - ta) / (tz - ta)), .4);
  const y = S.y + Math.round((64 - clamp(midi, 54, 74)) * 9 / 14) * 14;
  const r = si ? clamp(19 + dur * 44, 21, 44) : clamp(22 + dur * 44, 26, 58);
  return { tb, v, dur, x, y, r, si, color: v === 'o' ? C.blue : C.red, seed: 2200 + i, tin: (si ? 386.5 + k * .06 : 385.6 + k * .11), hint: 418.2 + i * .32 };
});
const T_END = 413.61;
function head(t) {           // where the song is on the page at time t
  if (t <= NOTES[0].tb) return [NOTES[0].x, STAFF[0].y];
  for (let i = 0; i < NOTES.length - 1; i++) {
    const a = NOTES[i], b = NOTES[i + 1];
    if (t < b.tb) { const p = a.si === b.si ? seg(t, a.tb, b.tb) : E.inOut(seg(t, a.tb + a.dur, b.tb)); return [lerp(a.x, b.x, p), lerp(STAFF[a.si].y, STAFF[b.si].y, a.si === b.si ? 0 : p)]; }
  }
  const l = NOTES[NOTES.length - 1]; return [l.x, STAFF[1].y];
}
function cam(t) {
  const w = E.inOut(seg(t, 393.3, 394.5)) * (1 - E.inOut(seg(t, T_END - .1, T_END + 1.2)));
  if (w <= 0) return { x: 960, y: 540, z: 1 };
  let x = 0, y = 0, n = 0; for (let d = -.35; d <= .55; d += .1) { const h = head(t + d); x += h[0]; y += h[1]; n++; }
  x = clamp(x / n, 520, 1400); y = y / n + 12;
  return { x: lerp(960, x, w), y: lerp(540, y, w), z: lerp(1, 1.42, w) };
}
const ENCORE = [[429.91, 'o'], [430.16, 'a'], [430.38, 'o'], [430.61, 'a']];
SCENES.push({
  id: 'p22', t0: 383.6, t1: 433.5, bg: 'paper',
  beats: [383.76, ...SONG.map(n => n[0]), 427.56],
  cam,
  draw(ctx, t) {
    // staves ink in left → right
    ctx.save(); ctx.strokeStyle = C.blue; ctx.lineCap = 'round';
    for (const S of STAFF) {
      const p = E.inOut(seg(t, S.a, S.a + 1.3)); if (p <= 0) continue;
      const top = S.y - SP * 2;
      ctx.lineWidth = 5;
      for (let i = 0; i < 5; i++) {
        const y = top + i * SP, q = clamp(p * 1.25 - i * .06);
        ctx.beginPath(); ctx.moveTo(S.x0, y); ctx.lineTo(lerp(S.x0, S.x1, q), y + Math.sin(i * 2.1) * 2); ctx.stroke();
      }
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(S.x0, top - 2); ctx.lineTo(S.x0, top + SP * 4 * clamp(p * 3) + 2); ctx.stroke();
    }
    ctx.restore();
    const dimK = seg(t, 393.5, 394.3) * (1 - seg(t, T_END, T_END + .8));
    for (const n of NOTES) {
      const sung = t >= n.tb;
      const alpha = sung ? 1 : 1 - .7 * dimK;
      const hold = sung && t < n.tb + n.dur + .1 ? 1 : 0;
      const pulse = sung ? Math.max(0, 1 - (t - n.tb) / .3) * .22 : 0;
      const hint = Math.max(0, bump(t, n.hint, .5));
      let hop = hint * 16;
      if (t > 427.4) { hop += Math.max(0, bump(t, 427.56 + (n.x - 150) / 1620 * .25, .5)) * 26; for (const [tb, v] of ENCORE) if (v === n.v) hop += Math.max(0, bump(t, tb, .4)) * 22; }
      const r = n.r * (1 + pulse + hold * env(t) * .12 + hint * .1);
      popDot(ctx, t, n.tin, n.x, n.y - hop, r, n.color, n.seed, [n.tb], { alpha });
      if (sung && t < n.tb + 1.4) press(ctx, t, n.x, n.y, n.r, n.tb, false, { color: n.color, rings: 2, loud: .3 + n.dur * .5 });
      const below = n.si === 1 && n.v === 'o' && n.y > STAFF[1].y;   // low 喔 of the see-saw: label underneath, clear of the 啊 above
      shout(ctx, t, n.tb, n.v === 'o' ? '喔' : '啊', n.x, below ? n.y + n.r + 62 : n.y - n.r - 44, 56 + n.r * .7, { rot: n.v === 'o' ? -.06 : .06, life: Math.max(.55, n.dur + .3) });
      HITS.push({ x: n.x, y: n.y, r: Math.max(n.r, 30), color: n.color });
    }
    // "press a dot while you sing": the first note gets pressed as the narrator explains
    if (t < 391) { const n = NOTES[0]; press(ctx, t, n.x, n.y, n.r, 388.43, false, { color: n.color, rings: 1, loud: .25 }); }
    if (t < 392.5) { const n = NOTES[2]; press(ctx, t, n.x, n.y, n.r, 389.53, false, { color: n.color, rings: 1, loud: .25 }); }
    shout(ctx, t, 383.76, '哇！', 960, 500, 130, { rot: -.05, life: 1.0 });
  },
  text(ctx, t) {
    const c = o => cue(ctx, t, { x: GX, y: 965, size: 58, ...o });
    c({ t0: 385.22, t1: 387.2, s: '這個看起來好像五線譜喔', out: 387.6 });
    c({ t0: 387.91, t1: 390.2, s: '我們一邊按著點點，一邊唱', out: 390.3 });
    c({ t0: 390.60, t1: 392.2, s: '來編一首自己的歌吧！', out: 393.6 });
    c({ t0: 414.70, t1: 417.4, s: '好聽嗎？你也編一首自己的歌吧！', out: 426.6 });
    c({ t0: 427.77, t1: 429.2, s: '太好聽了吧！', size: 66, out: 429.6 });
    c({ t0: 429.91, t1: 431.0, s: '安可！安可！', size: 76 });
  },
});
})();
