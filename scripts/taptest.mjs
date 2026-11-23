import { chromium } from 'playwright-core';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(url);
await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
await p.click('#go'); await p.waitForTimeout(3000);
async function tapAt(t, pick) {
  await p.evaluate(t => window.__seek(t), t); await p.waitForTimeout(900);
  await p.evaluate(() => document.getElementById('play').click()); await p.waitForTimeout(200);   // pause so dots stay put
  const pt = await p.evaluate(pick => {
    const H = window.BOOK.HITS.slice().sort((a, b) => a.r - b.r); const h = pick === 'big' ? H[H.length - 1] : H[0];
    if (!h) return null; const r = document.getElementById('cv').getBoundingClientRect();
    return { x: r.left + h.x / 1920 * r.width, y: r.top + h.y / 1080 * r.height, n: H.length, r: Math.round(h.r) };
  }, pick);
  if (!pt) { console.log(t, 'no hits'); return; }
  await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(250);
  console.log(t, pick, `r=${pt.r} of ${pt.n}`, JSON.stringify(await p.evaluate(() => window.__lastTap)));
  await p.evaluate(() => document.getElementById('play').click());
}
await tapAt(70.5, 'small'); await tapAt(70.5, 'big'); await tapAt(290.0, 'big'); await tapAt(326.5, 'big'); await tapAt(360.0, 'small');
await p.screenshot({ path: out, type: 'jpeg', quality: 75 });
console.log('errors:', errs.join('\n') || 'none'); await b.close();
