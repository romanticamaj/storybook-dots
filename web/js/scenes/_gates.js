// Child's-turn stops — ONE table shared by the interactive web book and the video.
// at = start of the pause the narrator left for the child · resume = where the narration continues.
// Web: the story stops at `at`, waits for the interaction, then jumps to `resume`.
// Video: the picture freezes on the page in its complete state for the whole pause (`still` = OS time of
//        that state when it differs from the stop frame) with a glowing target + hint, then cross-fades back.
// Every interaction is a plain tap (no long-press).
window.GATE_PLAN = [
  { at: 27.15,  resume: 30.15,  kind: 'tap',  q: .5, hint: '換你！按一下說「喔！」' },
  { at: 37.45,  resume: 39.6,   kind: 'tap',  q: 0,  hint: '輕輕點，小聲說「喔」' },
  { at: 46.2,   resume: 48.55,  kind: 'tap',  q: 1, pick: 'largest', hint: '用力按，大聲說「喔！」' },
  { at: 60.95,  resume: 66.5,   kind: 'seq',  hint: '換你囉！一個一個按',
    steps: [{ pick: 'near:628,540', q: .15 }, { pick: 'near:925,540', q: .15 }, { pick: 'near:1310,540', q: 1 }] },
  { at: 79.7,   resume: 80.65,  still: 80.6,   kind: 'seq',  hint: '換你！越來越大聲',
    // f: the narrator's own 喔 in the order she said them (her 4th is shouted but measures a hair quieter than her 3rd)
    steps: [{ pick: 'near:150,510', q: .1, f: 'p08-o0.mp3' }, { pick: 'near:440,510', q: .4, f: 'p08-o1.mp3' }, { pick: 'near:860,510', q: .75, f: 'p08-o3.mp3' }, { pick: 'near:1500,510', q: 1, f: 'p08-o2.mp3' }] },
  { at: 99.3,   resume: 100.6,  still: 103.45, kind: 'seq',  hint: '換你！越來越小聲',
    // web: the camera first pulls back to the whole page, then leans in one dot at a time as the voice gets smaller
    // (cams[i] = camera while waiting for step i — same framings as the narration); resumeWeb lets it glide back out
    resumeWeb: 99.85, cams: [[960, 520, 1.0], [990, 500, 1.4], [1370, 620, 1.9], [1560, 730, 2.5], [1670, 815, 3.2]],
    steps: [{ pick: 'idx:0', q: 1 }, { pick: 'idx:1', q: .75 }, { pick: 'idx:2', q: .5 }, { pick: 'idx:3', q: .25 }, { pick: 'idx:4', q: 0 }] },
  { at: 119.3,  resume: 127.8,  still: 127.45, kind: 'seq',  hint: '用力按，數三個「喔」',
    steps: [{ pick: 'near:970,880', q: .8 }, { pick: 'near:970,720', q: .8 }, { pick: 'near:970,560', q: .8 }] },
  { at: 137.45, resume: 138.45, still: 138.4,  kind: 'tap',  pick: 'near:240,560', say: false, hint: '把手指放在第一個點' },
  { at: 184.05, resume: 185.05, kind: 'multi', q: 0.55, n: 5, hint: '好多「喔！」快快按' },
  { at: 209.6,  resume: 210.8,  kind: 'tap',  say: false, hint: '深吸一口氣……按下去！' },
  { at: 237.25, resume: 238.05, kind: 'tap',  say: false, hint: '準備跳水！按一下' },
  { at: 259.55, resume: 261.0,  kind: 'multi', q: 0.5, n: 4, hint: '把「喔」戳破！' },
  { at: 293.1,  resume: 296.7,  kind: 'tap',  q: .6, hint: '按一下，抖抖抖說「喔～」' },
  { at: 308.9,  resume: 314.3,  kind: 'tap',  q: .5, hint: '按一下，哭著說「喔……」' },
  { at: 327.4,  resume: 330.0,  still: 329.95, kind: 'tap',  q: 1, pick: '#d7281f', hint: '按紅色點點，說「啊！」' },
  { at: 345.3,  resume: 348.7,  kind: 'seq',  hint: '找朋友一起玩！', free: true,
    steps: [{ pick: '#1c46a8', q: .6 }, { pick: '#d7281f', q: .6 }] },
  { at: 365.3,  resume: 367.0,  kind: 'seq',  hint: '用機器人的聲音說話', free: true,
    steps: [{ pick: '#1c46a8', q: .6 }, { pick: '#d7281f', q: .6 }] },
  { at: 370.8,  resume: 371.7,  kind: 'multi', q: 0.62, n: 4, hint: '搔搔癢！快快按' },
  { at: 417.7,  resume: 427.4,  kind: 'multi', q: 0.55, n: 6, hint: '編一首自己的歌！' },
  { at: 471.1,  resume: 472.6,  kind: 'tap',  say: false, pick: '#1c46a8', hint: '按藍色選手，準備吼！' },
  { at: 492.45, resume: 492.95, kind: 'multi', q: 0.9, n: 6, hint: '吵架囉！快快按' },
  { at: 512.1,  resume: 515.7,  kind: 'seq',  hint: '用最溫柔的聲音說', free: true,
    steps: [{ pick: '#1c46a8', q: 0 }, { pick: '#d7281f', q: 0 }] },
  { at: 530.1,  resume: 532.1,  kind: 'tap',  pick: '#f2be1a', hint: '跟黃色朋友問好！' },
  { at: 534.95, resume: 535.95, still: 551.45, kind: 'multi', q: 0.5, n: 3, hint: '帶它們去散步' },
  { at: 594.2,  resume: 599.5,  kind: 'multi', q: 0.7, n: 5, hint: '換你！一起跳' },
  { at: 605.65, resume: 606.7,  kind: 'tap', q: 0.6,  hint: '開車囉！按一下' },
  { at: 644.45, resume: 647.1,  kind: 'multi', q: 0.5, n: 3, hint: '你家的小鳥怎麼唱？' },
  { at: 663.65, resume: 666.6,  kind: 'multi', q: 0.5, n: 3, hint: '說一句沒人聽得懂的話' },
  { at: 673.0,  resume: 673.95, kind: 'tap',  say: false, hint: '按扭蛋機，轉一下！' },
  { at: 690.2,  resume: 691.95, kind: 'multi', q: 0.75, n: 3, hint: '放煙火！' },
];

// Web: every `multi` stop and every `free: true` pair is free play — tap as long as you like (blue or red, any order);
// a 「下一段」 button appears once n taps are in. The video ignores `free`.
// ---------- shared prompt drawing (web + video) ----------
(() => {
'use strict';
const G = window.GATE_PLAN;
window.gateAtTime = t => G.find(g => t >= g.at && t < g.resume) || null;
window.gateJustEnded = (t, win) => G.find(g => t >= g.resume && t < g.resume + win) || null;
// the picture holds once the narrator's last hit has played out (at most 1 s into the pause)
window.gateFreezeTime = (g, el) => g.at + Math.min(Math.max(0, el), Math.min(1.0, (g.resume - g.at) * .4));
const nOf = g => (g.kind === 'multi' ? g.n : g.kind === 'seq' ? g.steps.length : 1);
window.gateSteps = nOf;
const visible = () => HITS.filter(h => h.x + h.r > 0 && h.x - h.r < W && h.y + h.r > 0 && h.y - h.r < H);
window.gateTargets = (g, step = 0) => {
  const V = visible(); if (!V.length) return [];
  const pk = g.kind === 'seq' ? g.steps[Math.min(step, g.steps.length - 1)].pick : (g.pick || 'any');
  if (pk.startsWith('idx:')) { const h = HITS[+pk.slice(4)]; return h && V.includes(h) ? [h] : []; }
  if (pk === 'largest') return [V.reduce((a, b) => (b.r > a.r ? b : a))];
  if (pk.startsWith('near:')) { const [x, y] = pk.slice(5).split(',').map(Number); return [V.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a))]; }
  if (pk[0] === '#') { const c = V.filter(h => h.color === pk); return c.length ? c : V; }
  return V;
};
// demo rhythm for the video: n presses spread over the middle 70 % of the pause
window.gateEvents = (g, dur) => { const n = nOf(g); return Array.from({ length: n }, (_, k) => dur * (.15 + .7 * (k + .5) / n)); };
const HAND = '"ChenYuluoyan 2.0 Thin", "Microsoft JhengHei", sans-serif';

// st = { el: seconds into the pause, step, done: completed presses, holdP: 0..1, demo: [press times], doneAt, fade }
window.gatePrompt = (ctx, g, st) => {
  // st.all (video): ring every dot of a sequence at once — the picture is still, so there is no step to follow
  const T = st.all && g.kind === 'seq' ? [...new Set(g.steps.flatMap((_, i) => window.gateTargets(g, i)))] : window.gateTargets(g, st.step || 0);
  const k = (Math.sin(st.el * 4.2) + 1) / 2;
  const free = !T.length, many = g.kind === 'multi' && T.length > 6;
  const list = free ? [{ x: W / 2, y: H / 2, r: 110, color: C.blue }] : many ? [] : T;
  const holdP = st.holdP || 0;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round';
  for (const h of list) {
    const rr = Math.max(h.r, 36);
    ctx.strokeStyle = h.color; ctx.globalAlpha = .3 + .4 * k; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(h.x, h.y, Math.min(rr * (1.18 + .1 * k), rr + 26 + 14 * k), 0, 7); ctx.stroke();
    if (g.kind === 'hold') {
      const R = Math.min(rr * 1.32, rr + 56);
      ctx.globalAlpha = .18; ctx.strokeStyle = C.ink; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(h.x, h.y, R, 0, 7); ctx.stroke();
      if (holdP > 0) {
        ctx.globalAlpha = .9; ctx.strokeStyle = h.color; ctx.lineWidth = 14 + 6 * holdP;
        ctx.beginPath(); ctx.arc(h.x, h.y, R, -Math.PI / 2, -Math.PI / 2 + holdP * Math.PI * 2); ctx.stroke();
        const gr = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, rr);
        gr.addColorStop(0, 'rgba(0,0,0,' + (.28 * holdP).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(h.x, h.y, rr * (1 - .05 * holdP), 0, 7); ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  if (st.demo) st.demo.forEach((e, i) => {
    const tg = g.kind === 'seq' ? window.gateTargets(g, i)[0] : (T.length ? T[(i * 7) % T.length] : list[0]);
    if (tg) ripple(ctx, st.el, e, tg.x, tg.y, Math.max(tg.r, 36), tg.color);
  });
  if (g.kind === 'hold' && holdP >= 1 && st.doneAt != null && list[0]) ripple(ctx, st.el, st.doneAt, list[0].x, list[0].y, Math.max(list[0].r, 36), list[0].color);

  // hint: under a single target, on the paint for a huge dot, else top — never on top of another dot
  const a = list.length === 1 ? list[0] : null;
  ctx.font = '400 72px ' + HAND;
  // write on the paint only when the words fit comfortably inside the dot
  const big = !!a && a.r > 200 && ctx.measureText(g.hint).width < a.r * 1.5;
  const size = big ? 72 : 60;
  ctx.font = '400 ' + size + 'px ' + HAND;
  const tw = ctx.measureText(g.hint).width + 48, th = size + 30;
  const V = visible();
  const clash = (x, y) => V.some(h => h !== a && Math.abs(h.x - x) < tw / 2 + h.r * .9 && Math.abs(h.y - y) < th / 2 + h.r * .9);
  let hx = a ? a.x : W / 2, hy;
  if (a && big) hy = a.y + a.r * .55;
  else if (a) {
    const ar = Math.max(a.r, 36), below = a.y + Math.min(ar * 1.32, ar + 56) + 58, above = a.y - Math.min(ar * 1.32, ar + 56) - 52;
    // captions live at y≈120 (top) and y≈985 (bottom): keep the hint out of both rows and off every dot
    hy = [below < 900 && below, above > 200 && above, 235, 860].find(y => y && !clash(hx, y)) || 235;
  } else hy = [235, 860].find(y => !clash(hx, y)) || 235;
  hx = Math.min(W - tw / 2 - 20, Math.max(tw / 2 + 20, hx)); hy = Math.max(70, hy);
  const scene = SCENES.find(s => g.at >= s.t0 && g.at < s.t1), onBlue = big || (scene && scene.bg === 'blue');
  const fade = st.fade == null ? 1 : st.fade;
  if (!big) {   // soft pill behind the words so they read on any page
    ctx.globalAlpha = .85 * fade; ctx.fillStyle = onBlue ? 'rgba(28,70,168,.92)' : 'rgba(250,248,242,.95)';
    const x0 = hx - tw / 2, y0 = hy - th / 2, r = th / 2;
    ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.arcTo(x0 + tw, y0, x0 + tw, y0 + th, r); ctx.arcTo(x0 + tw, y0 + th, x0, y0 + th, r);
    ctx.arcTo(x0, y0 + th, x0, y0, r); ctx.arcTo(x0, y0, x0 + tw, y0, r); ctx.fill();
  }
  ctx.globalAlpha = 1;
  STYLE.paintText(ctx, g.hint, hx, hy, size, { align: 'center', color: onBlue ? C.white : C.ink, alpha: fade * (.85 + .15 * k), weight: .05, seed: 77 });
  const n = nOf(g);
  if (n > 1 && st.pips !== false) for (let i = 0; i < n; i++) {
    ctx.globalAlpha = fade; ctx.fillStyle = i < (st.done || 0) ? C.red : 'rgba(33,30,27,.22)';
    ctx.beginPath(); ctx.arc(hx + (i - (n - 1) / 2) * 30, hy + th / 2 + 18, 9, 0, 7); ctx.fill();
  }
  ctx.restore();
};

// video: the prompt is a pure function of time inside the pause (demo presses on the rhythm, hold ring fills)
window.drawVideoGate = (ctx, g, t) => {
  const dur = g.resume - g.at, el = t - g.at;
  window.gatePrompt(ctx, g, { el, step: 0, done: 0, pips: false, all: g.kind === 'seq', fade: clamp(el / .35) * (1 - clamp((el - dur + .3) / .3)) });
};
})();
