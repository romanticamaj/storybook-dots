import { chromium } from 'playwright-core';
const [url, shot] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(2500);
const st = () => p.evaluate(() => ({ t: window.__duck().t, ...window.__gate() }));
const scr = (x, y) => p.evaluate(([x, y]) => { const r = document.getElementById('cv').getBoundingClientRect(); return { x: r.left + x / 1920 * r.width, y: r.top + y / 1080 * r.height }; }, [x, y]);
// longest-喔 hold (say:false → the narrator's own long 喔 is the answer)
await p.evaluate(() => window.__seek(208.6)); await p.waitForTimeout(1600);
let s = await st(); console.log('hold gate', JSON.stringify(s.gate), 't', s.t);
let pt = await scr(554, 359); await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.waitForTimeout(1000);
console.log('1 s into the press: holdP', (await st()).holdP); await p.screenshot({ path: shot + '-hold.jpg', type: 'jpeg', quality: 75 });
await p.waitForTimeout(1200); await p.mouse.up(); await p.waitForTimeout(600);
s = await st(); console.log('after 2.2 s press: gate', !!s.gate, 't', s.t, '(resumed at 210.8 → narrator 喔 210.95)');
// page without dots: tap anywhere five times
await p.evaluate(() => window.__seek(593.4)); await p.waitForTimeout(1500);
s = await st(); console.log('free gate', JSON.stringify(s.gate));
await p.screenshot({ path: shot + '-free.jpg', type: 'jpeg', quality: 75 });
for (let i = 0; i < 5; i++) { await p.mouse.click(300 + i * 150, 400); await p.waitForTimeout(250); }
await p.waitForTimeout(1200); s = await st(); console.log('after 5 taps: gate', !!s.gate, 't', s.t, '(resume 599.5 → 太酷了啦)');
console.log('errors:', errs.join('\n') || 'none'); await b.close();
