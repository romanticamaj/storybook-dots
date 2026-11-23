"""Patch 2: gates move into the child's-turn pauses the narrator left; the narration itself is never cut.

Every interaction in the OS follows: instruction → the narrator's guiding 喔 → a pause for the child → praise.
The story stops at the start of that pause; the child's tap answers with a 喔 cut from the narration (loudness
chosen for the moment), then the narration resumes just before the praise.
"""
import sys, re
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

a = s.index("  // ---------- gates: the story waits for the child")
b = s.index("  // ---------- immersive controls ----------")
s = s[:a] + r"""  // ---------- gates: the story waits in the pauses the narrator left for the child ----------
  // The narration plays complete (instruction → guiding 喔 → pause → praise). A gate stops at the start of the
  // child's-turn pause; each tap answers with a 喔/啊/哇嗚 cut from this page's own narration, at the loudness
  // the moment calls for (q: 0 = the page's softest … 1 = its loudest); then the story resumes before the praise.
  //   kind: tap · hold (ms, pressure ring) · multi (n taps) · seq (steps in order, each with its own target + loudness)
  //   pick: 'any' · 'near:x,y' (screen px in the 1920×1080 frame) · '#rrggbb' (dot colour) · 'largest'
  //   say:false → no tap sound (the narrator's own next syllable is the answer, e.g. the longest 喔)
  const GATE_PLAN = [
    { at: 27.15,  resume: 30.15,  kind: 'tap',  q: .5, hint: '換你！按一下說「喔！」' },
    { at: 37.45,  resume: 39.6,   kind: 'tap',  q: 0,  hint: '輕輕點，小聲說「喔」' },
    { at: 46.2,   resume: 48.55,  kind: 'hold', ms: 900, q: 1, pick: 'largest', hint: '用力按住，大聲說「喔！」' },
    { at: 60.95,  resume: 66.5,   kind: 'seq',  hint: '換你囉！一個一個按',
      steps: [{ pick: 'near:628,540', q: .15 }, { pick: 'near:925,540', q: .15 }, { pick: 'near:1310,540', q: 1 }] },
    { at: 79.55,  resume: 80.65,  kind: 'seq',  hint: '換你！越來越大聲',
      steps: [{ pick: 'near:150,510', q: .1 }, { pick: 'near:440,510', q: .4 }, { pick: 'near:860,510', q: .75 }, { pick: 'near:1500,510', q: 1 }] },
    { at: 95.65,  resume: 100.6,  kind: 'seq',  hint: '換你！越來越小聲',
      steps: [{ pick: 'near:238,312', q: 1 }, { pick: 'near:960,550', q: .6 }, { pick: 'near:1340,778', q: .3 }, { pick: 'near:1549,943', q: 0 }] },
    { at: 119.3,  resume: 127.8,  kind: 'seq',  hint: '換你囉！用力按，數三個「喔」',
      steps: [{ pick: 'near:970,880', q: .8 }, { pick: 'near:970,720', q: .8 }, { pick: 'near:970,560', q: .8 }] },
    { at: 137.45, resume: 138.45, kind: 'tap',  pick: 'near:240,560', say: false, hint: '把手指放在第一個點' },
    { at: 183.85, resume: 185.05, kind: 'multi', n: 5, hint: '好多「喔！」快快按' },
    { at: 209.6,  resume: 210.8,  kind: 'hold', ms: 2000, say: false, hint: '深吸一口氣……按住不放！' },
    { at: 237.25, resume: 238.05, kind: 'tap',  say: false, hint: '準備跳水！按一下' },
    { at: 259.55, resume: 261.0,  kind: 'multi', n: 4, hint: '把「喔」戳破！' },
    { at: 293.1,  resume: 296.7,  kind: 'hold', ms: 1200, q: .6, hint: '按住，抖抖抖說「喔～」' },
    { at: 308.9,  resume: 314.3,  kind: 'hold', ms: 1000, q: .5, hint: '按住，哭著說「喔……」' },
    { at: 327.4,  resume: 330.0,  kind: 'tap',  q: 1, pick: '#d7281f', hint: '按紅色點點，說「啊！」' },
    { at: 345.3,  resume: 348.7,  kind: 'seq',  hint: '找朋友一起玩！',
      steps: [{ pick: '#1c46a8', q: .6 }, { pick: '#d7281f', q: .6 }] },
    { at: 365.3,  resume: 367.0,  kind: 'seq',  hint: '用機器人的聲音說話',
      steps: [{ pick: '#1c46a8', q: .6 }, { pick: '#d7281f', q: .6 }] },
    { at: 370.8,  resume: 371.7,  kind: 'multi', n: 4, hint: '搔搔癢！快快按' },
    { at: 417.7,  resume: 427.4,  kind: 'multi', n: 6, hint: '編一首自己的歌！' },
    { at: 471.1,  resume: 472.6,  kind: 'hold', ms: 1200, say: false, pick: '#1c46a8', hint: '按住藍色選手，準備吼！' },
    { at: 492.45, resume: 492.95, kind: 'multi', n: 6, hint: '吵架囉！快快按' },
    { at: 512.1,  resume: 515.7,  kind: 'seq',  hint: '用最溫柔的聲音說',
      steps: [{ pick: '#1c46a8', q: 0 }, { pick: '#d7281f', q: 0 }] },
    { at: 530.1,  resume: 532.1,  kind: 'tap',  pick: '#f2be1a', hint: '跟黃色朋友問好！' },
    { at: 534.95, resume: 535.95, kind: 'multi', n: 3, hint: '帶它們去散步' },
    { at: 594.2,  resume: 599.5,  kind: 'multi', n: 5, hint: '換你！一起跳' },
    { at: 605.65, resume: 606.7,  kind: 'tap',  hint: '開車囉！按一下' },
    { at: 644.45, resume: 647.1,  kind: 'multi', n: 3, hint: '你家的小鳥怎麼唱？' },
    { at: 663.65, resume: 666.6,  kind: 'multi', n: 3, hint: '說一句沒人聽得懂的話' },
    { at: 673.0,  resume: 673.95, kind: 'hold', ms: 800, say: false, hint: '按住扭蛋機，轉一下！' },
    { at: 690.2,  resume: 691.95, kind: 'multi', n: 3, hint: '放煙火！' },
  ];
  const GATES = GATE_PLAN.map(g => ({ pick: 'any', say: true, n: g.kind === 'multi' ? g.n : g.kind === 'seq' ? g.steps.length : 1, ...g,
    scene: (PAGES.find(p => g.at >= p.t0 && g.at < p.t1) || {}).id }));
  let gateOn = true, gi = 0, gate = null, hold = null, holdP = 0, step = 0, gateAt = 0, resumeAt = 0;
  const syncGate = () => { gi = GATES.findIndex(g => g.at > os.currentTime + .02); if (gi < 0) gi = GATES.length; gate = null; resumeAt = 0; };
  os.addEventListener('seeked', () => { if (!gate && !resumeAt) syncGate(); });
  const visible = () => B.HITS.filter(h => h.x + h.r > 0 && h.x - h.r < B.W && h.y + h.r > 0 && h.y - h.r < B.H);
  const curPick = () => gate.kind === 'seq' ? gate.steps[step].pick : gate.pick;
  const curQ = () => gate.kind === 'seq' ? gate.steps[step].q : gate.q;
  function gateTargets() {
    const V = visible(); if (!V.length) return [];
    const pk = curPick();
    if (pk === 'largest') return [V.reduce((a, b) => (b.r > a.r ? b : a))];
    if (pk.startsWith('near:')) { const [x, y] = pk.slice(5).split(',').map(Number); return [V.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a))]; }
    if (pk[0] === '#') { const c = V.filter(h => h.color === pk); return c.length ? c : V; }
    return V;
  }
  // one interaction landed: the dot answers (this page's voice, at the gate's loudness)
  function answer(h) {
    const k = KIND(h.color), q = curQ();
    live.push({ x: h.x, y: h.y, r: h.r, color: h.color, at: performance.now() / 1000, text: gate.say ? WORD[k] : ' ' });
    navigator.vibrate?.(18);
    if (gate.say) return playTap(gate.scene, k, q != null ? q : sizeQ(h));
    return Promise.resolve(0);
  }
  async function stepDone(h) {
    const dur = await answer(h);
    step++;
    if (step >= gate.n) {
      const g = gate; gate = null; hold = null; holdP = 0; step = 0; gi++;
      resumeAt = performance.now() / 1000 + (dur || 0) + .15;          // let the child's 喔 finish, then carry on
      os.currentTime = g.resume;
    }
  }
  // overlay: pulsing invitation, pressure ring (hold) or step ring (multi / seq)
  function drawGate(ctx, now) {
    const T = gateTargets(), k = (Math.sin((now - gateAt) * 4.2) + 1) / 2;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round';
    const free = !T.length, list = free ? [{ x: B.W / 2, y: B.H / 2, r: 110, color: B.C.blue }] : (gate.kind === 'multi' && T.length > 6 ? [] : T);
    list.forEach(h => {
      const rr = Math.max(h.r, 36);
      ctx.strokeStyle = h.color; ctx.globalAlpha = .25 + .35 * k; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(h.x, h.y, Math.min(rr * (1.18 + .1 * k), rr + 26 + 14 * k), 0, 7); ctx.stroke();
      if (gate.kind === 'hold') {
        const R = Math.min(rr * 1.32, rr + 56);
        ctx.globalAlpha = .18; ctx.strokeStyle = B.C.ink; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(h.x, h.y, R, 0, 7); ctx.stroke();
        if (holdP > 0) {
          ctx.globalAlpha = .9; ctx.strokeStyle = h.color; ctx.lineWidth = 14 + 6 * holdP;
          ctx.beginPath(); ctx.arc(h.x, h.y, R, -Math.PI / 2, -Math.PI / 2 + holdP * Math.PI * 2); ctx.stroke();
          const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, rr);
          g.addColorStop(0, 'rgba(0,0,0,' + (.28 * holdP).toFixed(3) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, rr * (1 - .05 * holdP), 0, 7); ctx.fill();
        }
      }
    });
    // progress pips for multi / seq (how many more), centred under the hint
    const big = list.length === 1 && list[0].r > 200;
    const anchor = list.length === 1 ? list[0] : { x: B.W / 2, y: B.H * .5, r: 0 };
    const hy = list.length === 1 ? (big ? anchor.y + anchor.r * .55 : anchor.y - Math.min(Math.max(anchor.r, 36) * 1.45, Math.max(anchor.r, 36) + 80) - 46) : 150;
    const onBlue = big || PAGES[pageAt(os.currentTime)].bg === 'blue';
    const hx = Math.min(B.W - 260, Math.max(260, anchor.x)), hyC = Math.max(80, hy);
    STYLE.paintText(ctx, gate.hint, hx, hyC, big ? 72 : 60,
      { align: 'center', color: onBlue ? B.C.white : B.C.ink, alpha: .6 + .4 * k, halo: onBlue ? null : 'rgba(245,242,235,.85)', seed: 77 });
    if (gate.n > 1) {
      for (let i = 0; i < gate.n; i++) {
        ctx.globalAlpha = 1; ctx.fillStyle = i < step ? B.C.red : 'rgba(33,30,27,.18)';
        ctx.beginPath(); ctx.arc(hx + (i - (gate.n - 1) / 2) * 30, hyC + 52, 9, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
  function hitGate(x, y) {
    const T = gateTargets();
    if (!T.length) return { x, y, r: 70, color: B.C.blue };
    let best = null;
    for (const h of T) { const d = Math.hypot(h.x - x, h.y - y); if (d < Math.max(h.r * 1.3, 60) && (!best || d < best.d)) best = { ...h, d }; }
    return best;
  }

""" + s[b:]

def R(a, b_):
    global s
    assert s.count(a) == 1, (a[:70], s.count(a))
    s = s.replace(a, b_)

# playTap returns the sample duration so the gate can wait for it; size→q helper
R("""  async function playTap(sceneId, kind, q) {
    if (!AC) return;""", """  const sizeQ = h => { const V = B.HITS.filter(v => v.x + v.r > 0 && v.x - v.r < B.W); const rs = V.map(v => v.r), lo = Math.min(...rs, h.r), hi = Math.max(...rs, h.r); return hi - lo < 8 ? Math.min(1, h.r / 220) : (h.r - lo) / (hi - lo); };
  async function playTap(sceneId, kind, q) {
    if (!AC) return 0;""")
R("    const buf = await load(s.f); if (!buf) return;", "    const buf = await load(s.f); if (!buf) return 0;")
R("    tapUntil = performance.now() / 1000 + buf.duration;\n  }", "    tapUntil = performance.now() / 1000 + buf.duration;\n    return buf.duration;\n  }")

# gate toggle / reset helpers
R("if (!gateOn && gate) { gate = null; gi++; os.play(); }", "if (!gateOn && gate) { os.currentTime = gate.resume; gate = null; step = 0; gi++; os.play(); }")
R("    gate = null; hold = null; holdP = 0; multi = 0;\n", "    gate = null; hold = null; holdP = 0; step = 0; resumeAt = 0;\n")

# pointer handling
a = s.index("    if (gate) {\n      const h = hitGate(x, y);")
b = s.index("      return;\n    }", a) + len("      return;\n    }")
s = s[:a] + """    if (gate) {
      const h = hitGate(x, y);
      if (!h) { wake(); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      if (gate.kind === 'hold') hold = { h };
      else stepDone(h);
      return;
    }""" + s[b:]

# frame loop
a = s.index("    // reach a gate → stop")
b = s.index("    if (gate) drawGate(ctx, nowS);") + len("    if (gate) drawGate(ctx, nowS);")
s = s[:a] + """    const nowS = performance.now() / 1000;
    // after the child's answer: resume the narration once their 喔 has finished
    if (resumeAt && nowS >= resumeAt && started) { resumeAt = 0; os.play(); }
    // reach a gate → stop at the start of the child's-turn pause and wait
    if (started && gateOn && !gate && !resumeAt && !os.paused && gi < GATES.length && t >= GATES[gi].at) {
      if (t > GATES[gi].at + .6) syncGate();               // jumped past it (seek) — don't rewind
      else { gate = GATES[gi]; step = 0; holdP = 0; os.pause(); os.currentTime = gate.at; gateAt = nowS; }
    }
    if (gate && gate.kind === 'hold') {
      holdP = hold ? Math.min(1, holdP + 1000 / 60 / gate.ms) : Math.max(0, holdP - 2000 / 60 / gate.ms);
      if (hold && holdP >= 1) { const h = hold.h; hold = null; stepDone(h); }
    }
    B.renderAt(ctx, Math.min(gate ? gate.at : t, END - .01), live);
    if (gate) drawGate(ctx, nowS);""" + s[b:]
s = s.replace("    const nowS = performance.now() / 1000;\n    const nowS = performance.now() / 1000;", "    const nowS = performance.now() / 1000;")
R("  window.__gate = () => ({ n: GATES.length, gi, gate: gate && { t: gate.t, kind: gate.kind, hint: gate.hint }, holdP: +holdP.toFixed(2), multi, list: GATES.map(g => g.t + g.kind[0]).join(' '), kinds:",
  "  window.__gate = () => ({ n: GATES.length, gi, gate: gate && { at: gate.at, kind: gate.kind, hint: gate.hint }, holdP: +holdP.toFixed(2), step, resumeAt, kinds:")
open(p, 'w', encoding='utf-8').write(s)
print('patched;', len(re.findall(r"\{ at: ", s)), 'gates')
