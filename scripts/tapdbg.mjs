import { chromium } from 'playwright-core';
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(process.argv[2]);
await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(3000);
await p.evaluate(() => window.__seek(326.5)); await p.waitForTimeout(1200);
await p.evaluate(() => document.getElementById('play').click()); await p.waitForTimeout(300);
const info = await p.evaluate(() => { const r = document.getElementById('cv').getBoundingClientRect(); return { t: window.__duck().t, hits: window.BOOK.HITS.map(h => ({ x: Math.round(h.x), y: Math.round(h.y), r: Math.round(h.r), c: h.color })), rect: [r.left, r.top, r.width, r.height] }; });
console.log(JSON.stringify(info));
for (const h of info.hits) {
  const x = info.rect[0] + h.x / 1920 * info.rect[2], y = info.rect[1] + h.y / 1080 * info.rect[3];
  const el = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e.id || e.tagName; }, [x, y]);
  await p.mouse.click(x, y); await p.waitForTimeout(200);
  console.log(h.c, 'element:', el, JSON.stringify(await p.evaluate(() => window.__lastTap)));
}
await b.close();
