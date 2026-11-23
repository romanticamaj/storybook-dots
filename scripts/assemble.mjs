// Full-episode render: N parallel video-only chunks split at scene boundaries → concat → mux audio.
//   node assemble.mjs --dir <storybook dir> [--jobs 4] [--audio mix] [--out final.mp4]
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
const argv = process.argv.slice(2), args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { args[argv[i].slice(2)] = argv[i + 1]; i++; }
const dir = args.dir, jobs = +(args.jobs || 4), T0 = -6, T1 = 725.7, fps = 30;
const out = args.out || path.join(dir, 'final', '點點玩聲音_full.mp4');
const tmp = path.join(dir, 'final', 'chunks'); fs.mkdirSync(tmp, { recursive: true });
// cut points on whole frames
const step = Math.round((T1 - T0) * fps / jobs);
const cuts = Array.from({ length: jobs + 1 }, (_, i) => i === jobs ? T1 : T0 + i * step / fps);
const run = (a, b, f) => new Promise((res, rej) => {
  const p = spawn('node', ['render.mjs', '--dir', dir, '--range', `${a},${b}`, '--video-only', '1', '--out', f], { stdio: ['ignore', 'ignore', 'inherit'] });
  p.on('close', c => c ? rej(new Error('chunk failed ' + f)) : res());
});
const t = Date.now();
const files = cuts.slice(0, -1).map((a, i) => path.join(tmp, `c${i}.mp4`));
await Promise.all(cuts.slice(0, -1).map((a, i) => run(a.toFixed(4), cuts[i + 1].toFixed(4), files[i])));
console.log(`chunks done in ${((Date.now() - t) / 60000).toFixed(1)} min`);
fs.writeFileSync(path.join(tmp, 'list.txt'), files.map(f => `file '${f.split(path.sep).join('/')}'`).join('\n'));
const audio = path.join(dir, 'audio', (args.audio || 'mix') + (args.audio && args.audio.includes('.') ? '' : '.mp3'));
const dur = T1 - T0, lead = -T0;
const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-i', audio,
  '-filter_complex', `[0:v]fade=t=in:st=0:d=0.6,fade=t=out:st=${(dur - 1.2).toFixed(2)}:d=1.2[v];[1:a]adelay=${lead * 1000}:all=1,afade=t=out:st=${(dur - 1.2).toFixed(2)}:d=1.2,apad[a]`,
  '-map', '[v]', '-map', '[a]', '-t', String(dur), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], { stdio: 'inherit' });
if (r.status) process.exit(1);
console.log(`✓ ${out} (${((Date.now() - t) / 60000).toFixed(1)} min)`);
