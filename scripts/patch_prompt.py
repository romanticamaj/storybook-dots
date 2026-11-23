"""Shared gate prompt (web + video): settle-then-freeze, legible hint pill, hint never covers a dot."""
import sys
G, CORE = sys.argv[1], sys.argv[2]
s = open(G, encoding='utf-8').read()
a = s.index("// ---------- video: freeze + prompt during each pause ----------")
s = s[:a] + r"""// ---------- shared prompt drawing (web + video) ----------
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
  const T = window.gateTargets(g, st.step || 0), k = (Math.sin(st.el * 4.2) + 1) / 2;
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
  const big = list.length === 1 && list[0].r > 200, a = list.length === 1 ? list[0] : null;
  const size = big ? 72 : 60;
  ctx.font = '400 ' + size + 'px ' + HAND;
  const tw = ctx.measureText(g.hint).width + 48, th = size + 30;
  const V = visible();
  const clash = (x, y) => V.some(h => h !== a && Math.abs(h.x - x) < tw / 2 + h.r * .9 && Math.abs(h.y - y) < th / 2 + h.r * .9);
  let hx = a ? a.x : W / 2, hy;
  if (a && big) hy = a.y + a.r * .55;
  else if (a) {
    const ar = Math.max(a.r, 36), below = a.y + Math.min(ar * 1.32, ar + 56) + 58, above = a.y - Math.min(ar * 1.32, ar + 56) - 52;
    hy = below < 900 && !clash(hx, below) ? below : above > 80 && !clash(hx, above) ? above : 120;
  } else hy = 120;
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
  if (n > 1) for (let i = 0; i < n; i++) {
    ctx.globalAlpha = fade; ctx.fillStyle = i < (st.done || 0) ? C.red : 'rgba(33,30,27,.22)';
    ctx.beginPath(); ctx.arc(hx + (i - (n - 1) / 2) * 30, hy + th / 2 + 18, 9, 0, 7); ctx.fill();
  }
  ctx.restore();
};

// video: the prompt is a pure function of time inside the pause (demo presses on the rhythm, hold ring fills)
window.drawVideoGate = (ctx, g, t) => {
  const dur = g.resume - g.at, el = t - g.at, ev = window.gateEvents(g, dur), done = ev.filter(e => el >= e).length;
  const holdP = g.kind === 'hold' ? clamp((el - dur * .15) / (dur * .6)) : 0;
  window.gatePrompt(ctx, g, { el, step: g.kind === 'seq' ? Math.min(done, g.steps.length - 1) : 0, done: g.kind === 'hold' ? 0 : done,
    holdP, doneAt: dur * .75, demo: g.kind === 'hold' ? null : ev, fade: clamp(el / .35) * (1 - clamp((el - dur + .3) / .3)) });
};
})();
"""
open(G, 'w', encoding='utf-8').write(s)

c = open(CORE, encoding='utf-8').read()
for x, y in [("  if (vg) { renderLive(ctx, vg.at, live); window.drawVideoGate(ctx, vg, t); return; }",
              "  if (vg) { renderLive(ctx, window.gateFreezeTime(vg, t - vg.at), live); window.drawVideoGate(ctx, vg, t); return; }"),
             ("    renderLive(f, ended.at, []); window.drawVideoGate(f, ended, ended.resume - .001);",
              "    renderLive(f, window.gateFreezeTime(ended, 99), []); window.drawVideoGate(f, ended, ended.resume - .001);")]:
    assert c.count(x) == 1, x[:50]
    c = c.replace(x, y)
open(CORE, 'w', encoding='utf-8').write(c)
print('ok')
