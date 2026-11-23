"""Hint fallback below the top caption row; web uses the shared prompt + settle-then-freeze."""
import sys
G, WEB = sys.argv[1], sys.argv[2]
s = open(G, encoding='utf-8').read()
old = """    hy = below < 900 && !clash(hx, below) ? below : above > 80 && !clash(hx, above) ? above : 120;
  } else hy = 120;"""
new = """    // captions live at y≈120 (top) and y≈985 (bottom): keep the hint out of both rows and off every dot
    hy = [below < 900 && below, above > 200 && above, 235, 860].find(y => y && !clash(hx, y)) || 235;
  } else hy = [235, 860].find(y => !clash(hx, y)) || 235;"""
assert s.count(old) == 1
s = s.replace(old, new)
open(G, 'w', encoding='utf-8').write(s)

w = open(WEB, encoding='utf-8').read()
# web: same targets + same prompt drawing as the video
a = w.index("  function gateTargets() {")
b = w.index("  // one interaction landed")
w = w[:a] + "  const gateTargets = () => window.gateTargets(gate, gate.kind === 'seq' ? step : 0);\n" + w[b:]
a = w.index("  // overlay: pulsing invitation, pressure ring (hold) or step ring (multi / seq)")
b = w.index("  function hitGate(x, y) {")
w = w[:a] + "  const drawGate = (ctx, now) => window.gatePrompt(ctx, gate, { el: now - gateAt, step: gate.kind === 'seq' ? step : 0, done: step, holdP });\n" + w[b:]
old = "    B.renderAt(ctx, Math.min(gate ? gate.at : t, END - .01), live);"
assert w.count(old) == 1
w = w.replace(old, "    // while waiting, let the narrator's last hit play out (≤ 1 s), then hold the frame — same rule as the video\n    B.renderAt(ctx, Math.min(gate ? window.gateFreezeTime(gate, nowS - gateAt) : t, END - .01), live);")
open(WEB, 'w', encoding='utf-8').write(w)
print('ok')
