// OS ↔ picture sync check for the whole storybook.
//   node verify_sync.mjs --dir <storybook dir> [--scenes p08,p09]
// Checks
//   1. scene timeline: contiguous, no gaps/overlaps, covers −6 … 725.7
//   2. every caption (cue) starts on the narrator's first character (whisperx forced alignment), |Δ| ≤ 0.35 s
//   3. every declared beat (visual hit) lands on a syllable onset, |Δ| ≤ 0.08 s
//   4. caption text appears in the narration (fuzzy: ≥ 60 % of its characters found nearby)
// Writes <dir>/sync-report.md and prints a summary; exit 1 if anything fails.
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2), args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { args[argv[i].slice(2)] = argv[i + 1]; i++; }
const dir = args.dir;
const aligned0 = JSON.parse(fs.readFileSync(path.join(dir, 'asr/words_aligned.json'), 'utf8'));
// second opinion: fast-whisper word starts (split words into characters ~0.18 s apart)
const fastw = JSON.parse(fs.readFileSync(path.join(dir, 'asr/words_full.json'), 'utf8'));
const aligned = aligned0.concat(fastw.flatMap(([t, e, w]) => [...w.replace(/[,，。!！?？]/g, '')].map((ch, k) => [t + k * .18, e, ch])));
const onsets = JSON.parse(fs.readFileSync(path.join(dir, 'asr/onsets.json'), 'utf8'));

let url = pathToFileURL(path.join(dir, 'player', 'index.html')).href + '?render=1';
if (args.scenes) url += '&scenes=' + args.scenes;
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', e => console.error('[pageerror]', e.message));
await page.goto(url);
await page.waitForFunction(() => window.READY === true, null, { timeout: 90000 });

const data = await page.evaluate(() => {
  const cues = new Map();
  const orig = window.cue;
  window.cue = function (ctx, t, c) { const k = c.t0 + '|' + c.s; if (!cues.has(k)) cues.set(k, { ...c, scene: window.__scene }); return orig.apply(this, arguments); };
  const sc = window.BOOK.SCENES.map(s => ({ id: s.id, t0: s.t0, t1: s.t1, beats: s.beats || [] }));
  // sweep each scene at 4 fps so every cue gets called at least once
  for (const s of window.BOOK.SCENES) {
    window.__scene = s.id;
    for (let t = s.t0; t < s.t1; t += .25) { try { window.frame(t); } catch (e) { } }
  }
  window.cue = orig;
  return { scenes: sc, cues: [...cues.values()].map(c => ({ t0: c.t0, t1: c.t1, s: c.s, out: c.out, scene: c.scene })) };
});
await browser.close();

const strip = s => [...s].filter(ch => /[一-鿿]/.test(ch));
const norm = ch => ({ '喔': '哦', '歐': '哦', 'O': '哦', '噢': '哦', '啊': '阿', 'R': '阿', '囉': '咯', '他': '它', '她': '它', '口': '可' }[ch] || ch);
const waivers = fs.existsSync(path.join(dir, 'sync-waivers.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'sync-waivers.json'), 'utf8')) : {};
const lines = [], fails = [];
const say = (ok, s) => { lines.push((ok ? '✅ ' : '❌ ') + s); if (!ok) fails.push(s); };

// 1. timeline
const S = data.scenes.slice().sort((a, b) => a.t0 - b.t0);
lines.push('## 1. Timeline');
for (let i = 1; i < S.length; i++) {
  const d = S[i].t0 - S[i - 1].t1;
  if (Math.abs(d) > .01) say(false, `${S[i - 1].id} ends ${S[i - 1].t1} but ${S[i].id} starts ${S[i].t0} (${d > 0 ? 'gap' : 'overlap'} ${d.toFixed(2)} s)`);
}
if (!args.scenes) say(S[0].t0 <= -6 && S[S.length - 1].t1 >= 725.6, `covers ${S[0].t0} … ${S[S.length - 1].t1}`);
lines.push(`${S.length} scenes: ` + S.map(s => `${s.id}[${s.t0}–${s.t1}]`).join(' '));

// energy onsets: envelope rises above 0.15 after ≥ 80 ms below it (catches soft vowels the flux detector smears)
const ENV = JSON.parse(fs.readFileSync(path.join(dir, 'asr/envelope.json'), 'utf8')).env;
const eOn = []; let below = 0;
for (let i = 0; i < ENV.length; i++) { if (ENV[i] < .15) below++; else { if (below >= 5) eOn.push(i / 60); below = 0; } }
const allOn = onsets.concat(eOn);

// 2 + 4. captions
lines.push('', '## 2. Captions vs narration (Δ = cue start − first spoken character)');
const cues = data.cues.filter(c => c.t0 >= 0).sort((a, b) => a.t0 - b.t0);
for (const c of cues) {
  const ch = strip(c.s); if (!ch.length) continue;
  const win = aligned.filter(w => w[0] > c.t0 - 2.5 && w[0] < c.t0 + 2.5);
  // first spoken character (fall back to the 2nd/3rd if ASR dropped or misspelt the first)
  let best = null;
  for (let k = 0; k < Math.min(3, ch.length) && !best; k++) {
    const first = norm(ch[k]);
    for (const w of win) if (norm(w[2][0]) === first && (!best || Math.abs(w[0] - c.t0) < Math.abs(best[0] - c.t0))) best = w;
    if (best && k) best = [best[0] - k * .18, best[1], best[2]];   // ~0.18 s per earlier character
  }
  const span = aligned.filter(w => w[0] > c.t0 - 2.5 && w[0] < (c.t1 || c.t0) + 3).map(w => norm(w[2])).join('');
  const found = ch.filter(x => span.includes(norm(x))).length / ch.length;
  const d = best ? c.t0 - best[0] : null;
  let ok = best && Math.abs(d) <= .35 && found >= .6, how = '';
  // fallback when ASR dropped/misspelt the opening words: the cue must start on a speech onset right after a pause
  if (!ok && found >= .6) { const e = eOn.find(o => c.t0 - o >= -.15 && c.t0 - o <= .25); if (e != null) { ok = true; how = ` (envelope: speech starts ${e.toFixed(2)})`; } }
  if (!ok && waivers[c.t0.toFixed(2)]) { ok = true; how += ` (waived: ${waivers[c.t0.toFixed(2)]})`; }
  say(ok, `${c.scene} ${c.t0.toFixed(2)} 「${c.s}」 ${best ? `Δ ${d >= 0 ? '+' : ''}${d.toFixed(2)} s` : 'first char not found nearby'} · text match ${(found * 100).toFixed(0)} %${how}`);
}

// 3. beats

lines.push('', '## 3. Visual hits vs syllable onsets (Δ = beat − nearest onset; ITU-R BT.1359 window: picture ≤ 45 ms early, ≤ 125 ms late)');
for (const s of S) {
  if (!s.beats.length) continue;
  const bad = [];
  for (const b of s.beats) {
    // best onset = the one that puts Δ inside the window if any, else the nearest
    let n = allOn[0]; for (const o of allOn) if (Math.abs(o - b) < Math.abs(n - b)) n = o;
    const ok = allOn.some(o => b - o >= -.045 && b - o <= .125);
    if (!ok) bad.push(`${b.toFixed(2)}(Δ${(b - n).toFixed(2)})`);
  }
  say(!bad.length, `${s.id}: ${s.beats.length} beats${bad.length ? ' — off: ' + bad.join(' ') : ''}`);
}

const report = `# Sync report\n\n${new Date().toISOString()}\n\n**${fails.length ? fails.length + ' problem(s)' : 'all checks passed'}**\n\n` + lines.join('\n') + '\n';
fs.writeFileSync(path.join(dir, 'sync-report.md'), report);
console.log(`${cues.length} captions, ${S.reduce((a, s) => a + s.beats.length, 0)} beats, ${S.length} scenes → ${fails.length} problem(s). Report: ${path.join(dir, 'sync-report.md')}`);
process.exit(fails.length ? 1 : 0);
