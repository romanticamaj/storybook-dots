// Frame-exact export of the storybook player.
//   node render.mjs --dir <storybook dir> --seg A                      # named segment (SEGMENTS in core.js)
//   node render.mjs --dir <dir> --range 62.6,83.5 [--out f.mp4]       # any OS time range (t0 may be negative: credit card)
//   node render.mjs --dir <dir> --stills 24.9,44.8 --outdir <dir>     # QA stills
//   --scenes p08,p09   load only these scene files (others are skipped) — use while authoring
//   --audio os|mix     audio track for video export (default mix)
//   --fps 30
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2), args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2), v = argv[i + 1]; if (v === undefined || v.startsWith('--') && !/^--?\d/.test(v)) args[k] = true; else { args[k] = v; i++; } }
const dir = args.dir, fps = +(args.fps || 30);
let url = pathToFileURL(path.join(dir, 'player', 'index.html')).href + '?render=1';
if (args.scenes) url += '&scenes=' + encodeURIComponent(args.scenes);

const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
let pageErr = 0;
page.on('console', m => (m.type() === 'error' || m.type() === 'warning') && console.error('[page]', m.text()));
page.on('pageerror', e => { pageErr++; console.error('[pageerror]', e.message); });
await page.goto(url);
await page.waitForFunction(() => window.READY === true, null, { timeout: 90000 });
if (args.nogates) await page.evaluate(() => { window.VIDEO_GATES = false; });   // QA: the live picture under the freezes
const grab = t => page.evaluate(t => { window.frame(t); return document.getElementById('cv').toDataURL('image/jpeg', 0.94); }, t)
  .then(u => Buffer.from(u.split(',')[1], 'base64'));

if (args.stills) {
  fs.mkdirSync(args.outdir, { recursive: true });
  for (const s of String(args.stills).split(',')) fs.writeFileSync(path.join(args.outdir, `t${(+s).toFixed(2)}.jpg`), await grab(+s));
  await browser.close(); process.exit(pageErr ? 2 : 0);
}

let seg;
if (args.range) { const [a, b] = String(args.range).split(',').map(Number); seg = { t0: a, t1: b }; }
else seg = await page.evaluate(k => window.BOOK.SEGMENTS[k], args.seg);
const out = args.out || path.join(dir, 'trial', `seg${args.seg || 'range'}.mp4`);
fs.mkdirSync(path.dirname(out), { recursive: true });
const dur = seg.t1 - seg.t0, n = Math.round(dur * fps);
const audio = path.join(dir, 'audio', (args.audio || 'mix') + '.mp3');
// audio: OS time t0 may be negative (credit card before the narration) → pad silence in front
const lead = Math.max(0, -seg.t0), ss = Math.max(0, seg.t0);
const af = `${lead ? `adelay=${Math.round(lead * 1000)}:all=1,` : ''}afade=t=in:st=${lead.toFixed(2)}:d=0.3,afade=t=out:st=${(dur - .8).toFixed(2)}:d=0.8,apad`;
// --video-only: no audio, no fades (chunks for parallel full renders; assemble.mjs joins + muxes)
const vargs = args['video-only'] ? ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), out] : null;
const ff = vargs ? spawn('ffmpeg', vargs, { stdio: ['pipe', 'inherit', 'inherit'] }) : spawn('ffmpeg', ['-y', '-v', 'error',
  '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-ss', String(ss), '-t', String(dur - lead), '-i', audio,
  '-filter_complex', `[0:v]fade=t=in:st=0:d=0.4,fade=t=out:st=${(dur - .8).toFixed(2)}:d=0.8[v];[1:a]${af}[a]`,
  '-map', '[v]', '-map', '[a]', '-t', String(dur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  const buf = await grab(seg.t0 + i / fps);
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (i % 300 === 0) process.stdout.write(`\r${i}/${n} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await browser.close();
console.log(`\n✓ ${out}`);
