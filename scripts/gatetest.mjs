import { chromium } from 'playwright-core';
const [url, shot] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(2500);
console.log('gates', JSON.stringify(await p.evaluate(() => window.__gate())));
const G = () => p.evaluate(() => window.__gate());
const T = () => p.evaluate(() => window.__duck().t);
const target = () => p.evaluate(() => { const H = window.BOOK.HITS.filter(h => h.x > 0 && h.x < 1920); const h = H.sort((a, b) => b.r - a.r)[0]; const r = document.getElementById('cv').getBoundingClientRect(); return h ? { x: r.left + h.x / 1920 * r.width, y: r.top + h.y / 1080 * r.height } : { x: 640, y: 360 }; });
// 1. tap gate at 26.86
await p.evaluate(() => window.__seek(25.6)); await p.waitForTimeout(2200);
let g = await G(); console.log('waiting at', await T(), JSON.stringify(g.gate));
await p.waitForTimeout(1500); console.log('still waiting after 1.5 s at', await T());
await p.screenshot({ path: shot + '-tap.jpg', type: 'jpeg', quality: 75 });
let pt = await target(); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(800);
console.log('after tap: t=', await T(), 'gate=', JSON.stringify((await G()).gate));
// 2. hold gate at 45.62: short press fails, long press passes
await p.evaluate(() => window.__seek(44.9)); await p.waitForTimeout(1500);
console.log('hold gate:', JSON.stringify((await G()).gate));
pt = await target(); await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.waitForTimeout(400);
console.log('pressing 0.4 s → holdP', (await G()).holdP); await p.screenshot({ path: shot + '-hold.jpg', type: 'jpeg', quality: 75 });
await p.mouse.up(); await p.waitForTimeout(300); console.log('released → holdP', (await G()).holdP, 'gate still', !!(await G()).gate);
await p.mouse.down(); await p.waitForTimeout(1300); await p.mouse.up(); await p.waitForTimeout(400);
console.log('long press → gate', JSON.stringify((await G()).gate), 't=', await T());
// 3. multi gate at 493.08
await p.evaluate(() => window.__seek(492.4)); await p.waitForTimeout(1600);
console.log('multi gate:', JSON.stringify((await G()).gate));
pt = await target(); for (let i = 0; i < 6; i++) { await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(120); }
await p.waitForTimeout(300); console.log('after 6 taps → gate', JSON.stringify((await G()).gate), 't=', await T());
console.log('errors:', errs.join('\n') || 'none'); await b.close();
