// Determinism check: a frame reached incrementally (export order) must equal the same frame painted cold.
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire('D:/ulovemusic/ulove-story/work/storybook-dots/')('playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(pathToFileURL(path.join(here, 'lab.html')).href);
await page.waitForFunction(() => window.READY === true);
const r = await page.evaluate(() => {
  const ctx = document.getElementById('cv').getContext('2d');
  const grab = () => ctx.getImageData(0, 0, 1920, 1080).data;
  const diff = (a, b) => { let m = 0, n = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) { n++; if (d > m) m = d; } } return { maxDiff: m, differingBytes: n }; };
  const out = {};
  for (const [scene, t] of [['quarrel', 3.1], ['press', 1.3], ['hero', 1.32], ['roar', 2]]) {
    for (let k = 0; k <= 30; k++) window.frame(scene, 'photo', t * k / 30);      // forwards, like an export
    const a = grab();
    window.frame(scene, 'photo', t + 2); window.frame(scene, 'photo', t);           // scrub away and back
    out[scene] = diff(a, grab());
  }
  return out;
});
console.log(JSON.stringify(r));
await browser.close();
