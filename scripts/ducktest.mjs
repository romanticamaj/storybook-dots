import { chromium } from 'playwright-core';
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage();
await p.goto(process.argv[2]);
await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(1500);
// silence 12.5–15.9 s, speech 16.0–17.6 s: sample the BGM gain through the transition
await p.evaluate(() => { document.querySelectorAll('audio'); });
await p.evaluate(() => { const a = [...document.querySelectorAll('*')]; });
const os = await p.evaluateHandle(() => window.__duck);
await p.evaluate(() => { window.__os = null; });
await p.evaluate(() => { const au = performance; });
await p.evaluate(() => { const el = window.__osEl; });
const rows = [];
await p.evaluate(() => window.__seek && window.__seek(15.3));
for (let i = 0; i < 24; i++) { rows.push(await p.evaluate(() => window.__duck())); await p.waitForTimeout(100); }
console.log(rows.map(r => `${r.t}s gain=${r.gain}${r.ducked ? ' (ducked)' : ''}`).join('\n'));
await b.close();
