// Dump scene metadata (id, t0, t1, bg, beats, dot colours present) from the player for build steps.
//   node export_meta.mjs --dir <storybook dir>  → <dir>/asr/scenes_meta.json
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const dir = process.argv[process.argv.indexOf('--dir') + 1];
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(dir, 'player', 'index.html')).href + '?render=1');
await p.waitForFunction(() => window.READY === true, null, { timeout: 90000 });
const meta = await p.evaluate(() => window.BOOK.SCENES.map(s => {
  const colors = new Set();
  for (let t = s.t0; t < s.t1; t += .5) { window.frame(t); for (const h of window.BOOK.HITS) colors.add(h.color); }
  return { id: s.id, t0: s.t0, t1: s.t1, bg: s.bg, beats: s.beats || [], colors: [...colors] };
}));
fs.writeFileSync(path.join(dir, 'asr', 'scenes_meta.json'), JSON.stringify(meta, null, 1));
console.log(meta.map(m => `${m.id}:${m.beats.length}b:${m.colors.join('/')}`).join(' '));
await b.close();
