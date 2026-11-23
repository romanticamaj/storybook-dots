import { chromium } from 'playwright-core';
const [url, out, ...ts] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(4000);
for (const t of ts) { await p.evaluate(t => window.__seek(+t), t); await p.waitForTimeout(1200); await p.screenshot({ path: `${out}-${t}.jpg`, type: 'jpeg', quality: 75 }); console.log(t, JSON.stringify(await p.evaluate(() => window.__duck()))); }
console.log('errors:', errs.join('\n') || 'none'); await b.close();
