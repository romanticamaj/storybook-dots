// Every stop in the web book is passable with plain taps (no long-press anywhere).
//   node gatetest4.mjs <url>
import { chromium } from 'playwright-core';
const [url] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(2000);
const kinds = await p.evaluate(() => window.__gate().kinds);
console.log('kinds', JSON.stringify(kinds));
let fail = 0;
const n = await p.evaluate(() => window.GATE_PLAN.length);
for (let i = 0; i < n; i++) {
  const g = await p.evaluate(i => window.GATE_PLAN[i], i);
  await p.evaluate(t => window.__seek(t), g.at - .6);
  await p.waitForFunction(() => !!window.__gate().gate, null, { timeout: 8000 }).catch(() => {});
  if (!(await p.evaluate(() => !!window.__gate().gate))) { console.log(g.at, 'gate never opened'); fail++; continue; }
  await p.waitForTimeout(300);
  const taps = g.kind === 'multi' ? g.n : g.kind === 'seq' ? g.steps.length : 1;
  for (let k = 0; k < taps; k++) {
    const pt = await p.evaluate(k => {
      const G = window.GATE_PLAN.find(x => x.at === window.__gate().gate.at);
      const T = window.gateTargets(G, G.kind === 'seq' ? window.__gate().step : 0);
      const h = T.length ? T[k % T.length] : { x: 960, y: 540 };
      const r = document.getElementById('cv').getBoundingClientRect();
      return { x: r.left + h.x / 1920 * r.width, y: r.top + h.y / 1080 * r.height };
    }, k);
    await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(g.kind === 'seq' ? 450 : 220);
  }
  const ok = await p.waitForFunction(at => { const s = window.__gate(); return !s.gate || s.gate.at !== at; }, g.at, { timeout: 6000 }).then(() => true).catch(() => false);
  const t = await p.evaluate(() => window.__duck().t);
  console.log(String(g.at).padEnd(7), g.kind.padEnd(5), taps, 'taps →', ok ? `passed, t=${t.toFixed(2)} (resume ${g.resume})` : 'STUCK');
  if (!ok) fail++;
}
console.log('failures:', fail, '· errors:', errs.join('\n') || 'none'); await b.close();
