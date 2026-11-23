"""Show what the narrator does in an OS time range, for timing scene events.

    python inspect_audio.py <t0> <t1>

Prints (all times = seconds in the OS track):
  ALIGNED   whisperx forced-aligned characters (best timing)
  WORDS     word-level ASR (incredibly-fast-whisper, start times; text can be noisy,
            runs of chanted 喔 are often missing or compressed — trust ONSETS/ENV for beats)
  SENT      sentence-level ASR (whisperx; better text, coarse times)
  ONSETS    spectral-flux syllable onsets (good for 喔！ beats)
  ENV       loudness at 10 Hz, one char per 0.1 s: ' .:-=+*#%@' (silence → loud)
"""
import json, sys, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # repo root: player/ web/ asr/ youtube/
# audio masters (os_norm.wav, bgm.wav, os.mp3, mix.mp3) stay on Google Drive, not in git
MASTER = os.environ.get('STORYBOOK_MASTER', r"D:/ulove-gdrive/01_專案_樂佬說故事/20261112 點點玩聲音/storybook")
D = ROOT
t0, t1 = float(sys.argv[1]), float(sys.argv[2])
sys.stdout.reconfigure(encoding='utf-8')

words = json.load(open(os.path.join(D, 'asr/words_full.json'), encoding='utf-8'))
ws = [w for w in words if t0 <= w[0] < t1]
print('WORDS:')
line = []
for w in ws:
    line.append(f"{w[2]}@{w[0]:.2f}")
    if len(line) == 8: print('  ' + ' '.join(line)); line = []
if line: print('  ' + ' '.join(line))

al = json.load(open(os.path.join(D, 'asr/words_aligned.json'), encoding='utf-8'))
print('ALIGNED (whisperx forced alignment, char-level start times — MOST RELIABLE timing; score<0.3 = guessed):')
line = []
for w in [w for w in al if t0 <= w[0] < t1]:
    line.append(f"{w[2]}@{w[0]:.2f}")
    if len(line) == 10: print('  ' + ' '.join(line)); line = []
if line: print('  ' + ' '.join(line))
print('SENT:')
for l in open(os.path.join(D, 'asr/segments.txt'), encoding='utf-8'):
    m = re.match(r'\s*([\d.]+)-\s*([\d.]+)', l)
    if m and float(m.group(2)) > t0 and float(m.group(1)) < t1: print('  ' + l.rstrip()[:300])

on = json.load(open(os.path.join(D, 'asr/onsets.json')))
print('ONSETS:', ' '.join(f"{o:.2f}" for o in on if t0 <= o < t1))

e = json.load(open(os.path.join(D, 'asr/envelope.json')))['env']
print('ENV (10 Hz):')
k = int(t0 * 10)
while k < int(t1 * 10):
    row = ''.join(" .:-=+*#%@"[min(9, int(max(e[int(j / 10 * 60):int((j + 1) / 10 * 60)] or [0]) * 9.99))] for j in range(k, min(k + 50, int(t1 * 10))))
    print(f"  {k / 10:7.1f} |{row}|")
    k += 50
