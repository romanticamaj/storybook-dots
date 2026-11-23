import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = process.argv[2], times = process.argv[3].split(',').map(Number);
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(dir, 'player', 'index.html')).href + '?render=1');
await p.waitForFunction(() => window.READY === true, null, { timeout: 90000 });
for (const t of times) {
  const h = await p.evaluate(t => { window.frame(t); return window.BOOK.HITS.filter(h => h.x + h.r > 0 && h.x - h.r < 1920 && h.y + h.r > 0 && h.y - h.r < 1080).map(h => `${Math.round(h.x)},${Math.round(h.y)},r${Math.round(h.r)},${{ '#1c46a8': 'B', '#d7281f': 'R', '#f2be1a': 'Y' }[h.color] || h.color}`).sort((a, b) => parseInt(a) - parseInt(b)); }, t);
  console.log(t, h.length, h.join(' | '));
}
await b.close();
