import { chromium } from 'playwright-core';
const [url, shot] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(2500);
const st = () => p.evaluate(() => ({ t: window.__duck().t, ...window.__gate() }));
const scr = (x, y) => p.evaluate(([x, y]) => { const r = document.getElementById('cv').getBoundingClientRect(); return { x: r.left + x / 1920 * r.width, y: r.top + y / 1080 * r.height }; }, [x, y]);
console.log('gates:', (await st()).n);
// A2: narration plays through the guiding 喔 (26.86) and stops at 27.15
await p.evaluate(() => window.__seek(25.0)); await p.waitForTimeout(800);
const trace = []; for (let i = 0; i < 14; i++) { const s = await st(); trace.push(`${s.t}${s.gate ? '■' : ''}`); await p.waitForTimeout(250); }
console.log('trace 25→:', trace.join(' '));
await p.screenshot({ path: shot + '-a2.jpg', type: 'jpeg', quality: 75 });
let pt = await scr(960, 525); await p.mouse.click(pt.x, pt.y);
await p.waitForTimeout(150); let s = await st(); console.log('after tap: t', s.t, 'gate', !!s.gate, 'resumeAt', s.resumeAt > 0);
await p.waitForTimeout(1400); s = await st(); console.log('1.5 s later: t', s.t, '(should be ≥ 30.15, praise 很棒耶)');
// A3 seq at 60.95: wrong dot first, then the right order
await p.evaluate(() => window.__seek(59.5)); await p.waitForTimeout(2200);
s = await st(); console.log('seq gate:', JSON.stringify(s.gate), 'step', s.step);
await p.screenshot({ path: shot + '-seq.jpg', type: 'jpeg', quality: 75 });
pt = await scr(1310, 540); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(200);
console.log('tapped the big dot first → step', (await st()).step, '(should stay 0)');
for (const [x, y] of [[628, 540], [925, 540], [1310, 540]]) { pt = await scr(x, y); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(450); console.log('  step →', (await st()).step, JSON.stringify(await p.evaluate(() => window.__lastTap))); }
await p.waitForTimeout(1200); s = await st(); console.log('after seq: t', s.t, 'gate', !!s.gate, '(resume 66.5)');
console.log('errors:', errs.join('\n') || 'none'); await b.close();
