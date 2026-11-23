"""Reverse sync check: every short isolated syllable in the OS (a 喔/啊/哇 between pauses) must have a visual hit.

    python check_coverage.py        (after export_meta.mjs)

A "syllable event" = audio above −45 dBFS for 0.08–1.2 s, with ≥ 0.25 s of quiet before it (chants and
interjections; continuous sentences are longer and are covered by captions). An event is covered when a
declared beat lies within [onset − 0.10, onset + 0.25] or a caption starts within ±0.4 s.
Prints the uncovered ones with their loudness so they can be inspected (inspect_audio.py) and fixed or justified.
"""
import json, os, subprocess, sys
import numpy as np
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # repo root: player/ web/ asr/ youtube/
# audio masters (os_norm.wav, bgm.wav, os.mp3, mix.mp3) stay on Google Drive, not in git
MASTER = os.environ.get('STORYBOOK_MASTER', r"D:/ulove-gdrive/01_專案_樂佬說故事/20261112 點點玩聲音/storybook")
D = ROOT
SR, H = 16000, 320            # 20 ms frames
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(MASTER, 'audio/os.mp3'), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                                 capture_output=True).stdout, np.int16).astype(np.float32) / 32768
n = len(x) // H
db = 20 * np.log10(np.sqrt((x[:n * H].reshape(n, H) ** 2).mean(1)) + 1e-9)
on = db > -45
events, i = [], 0
while i < n:
    if on[i]:
        j = i
        while j < n and (on[j] or (j + 3 < n and on[j + 1:j + 4].any() and (j - i) * .02 < 1.2)): j += 1
        quiet_before = i == 0 or not on[max(0, i - 12):i].any()
        dur = (j - i) * .02
        if quiet_before and .08 <= dur <= 1.2: events.append((i * .02, dur, float(db[i:j].max())))
        i = j
    else: i += 1
meta = json.load(open(os.path.join(D, 'asr/scenes_meta.json'), encoding='utf-8'))
beats = sorted(b for m in meta for b in m['beats'])
cues = []
rep = os.path.join(D, 'sync-report.md')
if os.path.exists(rep):
    import re
    cues = [float(m) for m in re.findall(r'^\S+ \S+ ([\d.]+) 「', open(rep, encoding='utf-8').read(), re.M)]
scene_of = lambda t: next((m['id'] for m in meta if m['t0'] <= t < m['t1']), '?')
miss = []
for t, d, pk in events:
    if any(t - .10 <= b <= t + .25 for b in beats): continue
    if any(abs(c - t) <= .4 for c in cues): continue
    miss.append((t, d, pk))
print(f'{len(events)} isolated syllables, {len(events) - len(miss)} covered, {len(miss)} uncovered:')
for t, d, pk in miss:
    print(f'  {scene_of(t):6s} {t:7.2f}s  {d:.2f}s  peak {pk:5.1f} dB')
