import { chromium } from 'playwright-core';
const b = await chromium.launch(); const p = await b.newPage();
await p.goto(process.argv[2]); await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(1500);
console.log((await p.evaluate(() => window.__gate())).list); await b.close();
