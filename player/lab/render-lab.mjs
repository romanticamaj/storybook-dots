// Render style-board stills from lab.html.
//   node render-lab.mjs [--only hero,press] [--bench]
// Uses playwright-core from the repo's storybook-dots work dir.
import { createRequire } from 'node:module';
import path from 'node:path'; import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire('D:/ulovemusic/ulove-story/work/storybook-dots/');
const { chromium } = require('playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const SHOTS = [
  ['hero', 'flat', 1.32, 'hero-A-flat'], ['hero', 'photo', 1.32, 'hero-B-photo'], ['hero', 'impasto', 1.32, 'hero-C-impasto'],
  ['quarrel', 'photo', 6, 'quarrel'], ['quarrel', 'photo', 3.1, 'quarrel-mid'], ['press', 'photo', 1.3, 'press'], ['press', 'photo', 2.6, 'press-after'],
  ['roar', 'photo', 4, 'roar'], ['blue', 'photo', 1, 'blue'],
];
const only = opt('only') && String(opt('only')).split(',');
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', m => m.type() === 'error' && console.error('[page]', m.text()));
page.on('pageerror', e => console.error('[pageerror]', e.message));
await page.goto(pathToFileURL(path.join(here, 'lab.html')).href);
await page.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
console.log('init ms', Math.round(await page.evaluate(() => window.INIT_MS)));
fs.mkdirSync(path.join(here, 'board'), { recursive: true });
for (const [scene, variant, t, name] of SHOTS) {
  if (only && !only.some(o => name.startsWith(o))) continue;
  const t0 = Date.now();
  const u = await page.evaluate(([s, v, t]) => { window.frame(s, v, t); return document.getElementById('cv').toDataURL('image/jpeg', 0.95); }, [scene, variant, t]);
  fs.writeFileSync(path.join(here, 'board', name + '.jpg'), Buffer.from(u.split(',')[1], 'base64'));
  console.log(name, Date.now() - t0, 'ms (first frame incl. texture bake + jpeg)');
}
if (opt('bench')) for (const [s, t0, t1] of [['hero', 1, 3], ['quarrel', 0, 6], ['press', 1, 3], ['roar', 0, 4], ['blue', 0, 1]]) console.log('bench', s, (await page.evaluate(([s, a, b]) => window.bench(s, 'photo', 90, a, b), [s, t0, t1])).toFixed(2), 'ms/frame');
await browser.close();
