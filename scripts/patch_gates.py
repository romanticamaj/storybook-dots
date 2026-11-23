"""One-off patch: add the gate engine (tap / hold / multi) to web/index.html."""
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def R(a, b):
    global s
    assert s.count(a) == 1, (a[:70], s.count(a))
    s = s.replace(a, b)

R("  // ---------- immersive controls ----------", r"""  // ---------- gates: the story waits for the child at every 「…然後說」 ----------
  // A gate sits on the first syllable of each response group (beats ≥ 1 s apart) — but only where the narrator
  // has really paused (0.5 s of silence before it), so the story never stops mid-sentence.
  // tap  = touch the glowing dot · hold = press until the pressure ring fills · multi = tap n times quickly.
  const OVERRIDE = [
    [37.17,  { pick: 'smallest', hint: '輕輕點一下' }],
    [45.62,  { kind: 'hold', ms: 900,  pick: 'largest', hint: '用力按住！' }],
    [212.53, { kind: 'hold', ms: 2600, hint: '深吸一口氣……按住不放！' }],
    [287.51, { kind: 'hold', ms: 1200, hint: '按住，讓它發抖' }],
    [303.27, { kind: 'hold', ms: 1000, hint: '按住，跟它一起哭' }],
    [472.8,  { kind: 'hold', ms: 1200, pick: '#1c46a8', hint: '按住藍色選手！' }],
    [475.5,  { kind: 'hold', ms: 1200, pick: '#d7281f', hint: '換紅色選手！按住！' }],
    [478.4,  { kind: 'multi', n: 4, hint: '一起吼！快快按' }],
    [493.08, { kind: 'multi', n: 6, hint: '吵架囉！快快按' }],
    [674.11, { kind: 'hold', ms: 800, hint: '按住扭蛋機' }],
  ];
  const silentBefore = b => { for (let t = b - .55; t < b - .08; t += 1 / 60) if (env(t) > .15) return false; return true; };
  const GATES = [];
  for (const p of PAGES) {
    let prev = -9;
    for (const b of (p.beats || []).slice().sort((x, y) => x - y)) {
      if (b - prev >= 1.0 && silentBefore(b)) {
        const o = (OVERRIDE.find(([t]) => Math.abs(t - b) < .15) || [0, {}])[1];
        GATES.push({ t: b, scene: p.id, kind: 'tap', ms: 0, n: 1, pick: 'any', hint: '點點看！', ...o });
      }
      prev = b;
    }
  }
  let gateOn = true, gi = 0, gate = null, hold = null, holdP = 0, multi = 0, gateAt = 0;
  const syncGate = () => { gi = GATES.findIndex(g => g.t > os.currentTime + .02); if (gi < 0) gi = GATES.length; gate = null; };
  os.addEventListener('seeked', () => { if (!gate) syncGate(); });
  function gateTargets() {
    const VIS = B.HITS.filter(h => h.x + h.r > 0 && h.x - h.r < B.W && h.y + h.r > 0 && h.y - h.r < B.H);
    if (!VIS.length) return [];
    const pk = gate.pick;
    if (pk === 'largest') return [VIS.reduce((a, b) => (b.r > a.r ? b : a))];
    if (pk === 'smallest') return [VIS.reduce((a, b) => (b.r < a.r ? b : a))];
    if (pk[0] === '#') { const c = VIS.filter(h => h.color === pk); return c.length ? c : VIS; }
    return VIS;
  }
  function passGate(x, y, r, color) {
    live.push({ x, y, r, color, at: performance.now() / 1000, text: ' ' });
    navigator.vibrate?.(25);
    gate = null; hold = null; holdP = 0; multi = 0; gi++;
    os.play();
  }
  // overlay: pulsing invitation, pressure ring for holds, segment ring for multi-taps
  function drawGate(ctx, now) {
    const T = gateTargets(), k = (Math.sin((now - gateAt) * 4.2) + 1) / 2;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round';
    const free = !T.length, list = free ? [{ x: B.W / 2, y: B.H / 2, r: 110, color: B.C.blue }] : T;
    list.forEach((h, idx) => {
      const rr = Math.max(h.r, 36);
      ctx.strokeStyle = h.color; ctx.globalAlpha = .25 + .35 * k; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(h.x, h.y, rr * (1.18 + .1 * k), 0, 7); ctx.stroke();
      if (gate.kind !== 'tap') {
        // the pressure ring: grey track + colour fill showing how much longer to press
        const p = gate.kind === 'hold' ? holdP : multi / gate.n, R = rr * 1.32;
        ctx.globalAlpha = .18; ctx.strokeStyle = B.C.ink; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(h.x, h.y, R, 0, 7); ctx.stroke();
        if (gate.kind === 'multi') {
          ctx.globalAlpha = .9; ctx.strokeStyle = h.color;
          for (let i = 0; i < multi; i++) { const a0 = -Math.PI / 2 + i / gate.n * Math.PI * 2; ctx.beginPath(); ctx.arc(h.x, h.y, R, a0 + .06, a0 + Math.PI * 2 / gate.n - .06); ctx.stroke(); }
        } else if (p > 0) {
          ctx.globalAlpha = .9; ctx.strokeStyle = h.color; ctx.lineWidth = 14 + 6 * p;
          ctx.beginPath(); ctx.arc(h.x, h.y, R, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
          // pressing in: the paint darkens under the finger as pressure builds
          const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, rr);
          g.addColorStop(0, 'rgba(0,0,0,' + (.28 * p).toFixed(3) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, rr * (1 - .05 * p), 0, 7); ctx.fill();
        }
      }
      if (idx === 0) {
        const hy = h.y - rr * 1.45 - 46, onBlue = PAGES[pageAt(os.currentTime)].bg === 'blue';
        const label = free ? (gate.kind === 'hold' ? '按住畫面' : gate.kind === 'multi' ? '快快按畫面' : '點一下畫面') : gate.hint;
        STYLE.paintText(ctx, label, Math.min(B.W - 240, Math.max(240, h.x)), Math.max(70, hy), 60,
          { align: 'center', color: onBlue ? B.C.white : B.C.ink, alpha: .55 + .45 * k, halo: onBlue ? null : 'rgba(245,242,235,.85)', seed: 77 });
      }
    });
    ctx.restore();
  }
  function hitGate(x, y) {
    const T = gateTargets();
    if (!T.length) return { x, y, r: 80, color: B.C.blue };
    let best = null;
    for (const h of T) { const d = Math.hypot(h.x - x, h.y - y); if (d < Math.max(h.r * 1.3, 60) && (!best || d < best.d)) best = { ...h, d }; }
    return best;
  }

  // ---------- immersive controls ----------""")

R('''  <button class="tool" id="music" title="背景音樂" aria-label="背景音樂">''',
  '''  <button class="tool" id="gateBtn" title="互動模式：故事會停下來等你按（關掉＝自動播放）" aria-label="互動模式"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.9-2.5L4.3 14a1.5 1.5 0 0 1 2.4-1.8L9 15"/></svg></button>
  <button class="tool" id="music" title="背景音樂" aria-label="背景音樂">''')
R("  $('music').onclick = e =>",
  "  $('gateBtn').onclick = e => { e.stopPropagation(); gateOn = !gateOn; $('gateBtn').classList.toggle('off', !gateOn); if (!gateOn && gate) { gate = null; gi++; os.play(); } wake(); };\n  $('music').onclick = e =>")
R('''  os.onpause = () => { $('playIcon').innerHTML = '<path d="M8 5v14l11-7z"/>'; document.body.classList.remove('idle'); };''',
  '''  os.onpause = () => { $('playIcon').innerHTML = '<path d="M8 5v14l11-7z"/>'; if (!gate) document.body.classList.remove('idle'); };''')
R("  $('play').onclick = e => { e.stopPropagation(); os.paused ? os.play() : os.pause(); wake(); };",
  "  $('play').onclick = e => { e.stopPropagation(); if (gate) return; os.paused ? os.play() : os.pause(); wake(); };")
R("    os.currentTime = PAGES[i].t0 + .001; $('next').classList.remove('wait');",
  "    gate = null; hold = null; holdP = 0; multi = 0;\n    os.currentTime = PAGES[i].t0 + .001; $('next').classList.remove('wait'); syncGate();")

R("""  cv.addEventListener('pointerdown', e => {
    if (!started) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * B.W, y = (e.clientY - r.top) / r.height * B.H;""",
"""  const toWorld = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * B.W, (e.clientY - r.top) / r.height * B.H]; };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, () => { hold = null; });
  cv.addEventListener('pointerdown', e => {
    if (!started) return;
    const [x, y] = toWorld(e);
    if (gate) {
      const h = hitGate(x, y);
      if (!h) { wake(); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      if (gate.kind === 'tap') passGate(h.x, h.y, h.r, h.color);
      else if (gate.kind === 'hold') hold = { h };
      else {
        multi++; navigator.vibrate?.(10);
        live.push({ x: h.x, y: h.y, r: h.r, color: h.color, at: performance.now() / 1000, text: WORD[KIND(h.color)] });
        if (multi >= gate.n) passGate(h.x, h.y, h.r, h.color);
      }
      return;
    }""")

R("""    if (started && !os.paused && t >= END - .05) { os.pause(); $('next').classList.add('wait'); }
    B.renderAt(ctx, Math.min(t, END - .01), live);""",
"""    if (started && !os.paused && t >= END - .05) { os.pause(); $('next').classList.add('wait'); }
    // reach a gate → stop just before the syllable (inside the narrator's pause) and wait
    if (started && gateOn && !gate && !os.paused && gi < GATES.length && t >= GATES[gi].t - .12) {
      if (t > GATES[gi].t + .3) syncGate();               // jumped past it (seek) — don't rewind
      else { gate = GATES[gi]; os.pause(); os.currentTime = gate.t - .12; gateAt = performance.now() / 1000; }
    }
    const nowS = performance.now() / 1000;
    if (gate && gate.kind === 'hold') {
      holdP = hold ? Math.min(1, holdP + 1000 / 60 / gate.ms) : Math.max(0, holdP - 2000 / 60 / gate.ms);
      if (hold && holdP >= 1) passGate(hold.h.x, hold.h.y, hold.h.r, hold.h.color);
    }
    B.renderAt(ctx, Math.min(gate ? gate.t - .12 : t, END - .01), live);
    if (gate) drawGate(ctx, nowS);""")
R("    os.currentTime = 0; os.play(); wake();", "    os.currentTime = 0; syncGate(); os.play(); wake();")
R("  window.__seek = t => { os.currentTime = t; };",
  "  window.__seek = t => { os.currentTime = t; };\n  window.__gate = () => ({ n: GATES.length, gi, gate: gate && { t: gate.t, kind: gate.kind, hint: gate.hint }, holdP: +holdP.toFixed(2), multi, kinds: GATES.reduce((a, g) => (a[g.kind] = (a[g.kind] || 0) + 1, a), {}) });")
open(p, 'w', encoding='utf-8').write(s)
print('patched')
