"""Per-page tap sounds cut from the narrator's own voice on that page.

    python build_taps.py      (after export_meta.mjs)

For every scene, pick one 喔 (blue), one 啊 (red) and one 哇嗚 (yellow) syllable from that scene's declared
beats, so a tap sounds like the page it is on (shivering 喔 on the cold page, robot 喔 on the robot page, a
whisper on the 'quieter and quieter' page). Vowel class by spectral centroid (喔 low, 啊 high).
Natural loudness is kept but compressed toward −22 dBFS (60 %), so whispers stay soft and shouts stay big
without either being inaudible or deafening. The client adds a size gain (bigger dot → louder).
Writes web/audio/taps/<scene>-<o|a|w>.mp3 and web/js/taps.js.
"""
import json, os, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # repo root: player/ web/ asr/ youtube/
# audio masters (os_norm.wav, bgm.wav, os.mp3, mix.mp3) stay on Google Drive, not in git
MASTER = os.environ.get('STORYBOOK_MASTER', r"D:/ulove-gdrive/01_專案_樂佬說故事/20261112 點點玩聲音/storybook")
D = ROOT
OUT = os.path.join(D, 'web', 'audio', 'taps'); os.makedirs(OUT, exist_ok=True)
SR = 24000
SRC = os.path.join(MASTER, 'audio/os_norm.wav')          # loudness-normalised narration (−16 LUFS, same timing)
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                                 capture_output=True).stdout, np.int16).astype(np.float32) / 32768
env = np.array(json.load(open(os.path.join(D, 'asr/envelope.json')))['env'])
meta = json.load(open(os.path.join(D, 'asr/scenes_meta.json'), encoding='utf-8'))

def syllable(t, nxt):
    """[start, end] of the syllable starting at t: until the envelope stays < .12 for 60 ms, capped by the next beat."""
    i = int(t * 60); j = i + 3; quiet = 0
    while j < len(env) and j < i + 60:
        quiet = quiet + 1 if env[j] < .12 else 0
        if quiet >= 4: break
        j += 1
    end = min(j / 60, (nxt - .02) if nxt else 1e9, t + 1.0)
    return max(0, t - .02), max(end, t + .28)

def stats(a, b):
    s = x[int(a * SR):int(b * SR)]
    if len(s) < 256: return None
    rms = 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    head = s[:min(len(s), int(.25 * SR))]
    S = np.abs(np.fft.rfft(head * np.hanning(len(head)))); f = np.fft.rfftfreq(len(head), 1 / SR)
    band = (f > 200) & (f < 2000)
    return rms, float((S[band] * f[band]).sum() / (S[band].sum() + 1e-9))

# typical narration level (median RMS of voiced 20 ms frames) — taps sit 3 dB under it
_fr = x[:len(x) // 480 * 480].reshape(-1, 480); _db = 20 * np.log10(np.sqrt((_fr ** 2).mean(1)) + 1e-9)
REF = float(np.median(_db[_db > -45]))
LV_REF = float(np.percentile(_db[_db > -45], 90))
def level(path):
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(np.float32) / 32768
    fr = y[:len(y) // 480 * 480].reshape(-1, 480); d = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9); v = d[d > -45]
    pk = 20 * np.log10(np.abs(y).max() + 1e-9)
    return (float(np.percentile(v, 90)) if len(v) else -60.0), pk
print(f'narration median RMS {REF:.1f} dBFS')
def cut(a, b, db, name):
    gain = (REF - 3 + .5 * (db - REF)) - db         # keep half of the natural soft/loud range, centred 3 dB under the voice
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', SRC,
                    '-af', f'volume={gain:.1f}dB,alimiter=limit=0.84:attack=2:release=40:level=disabled,afade=t=in:d=0.008,afade=t=out:st={max(0, b - a - .08):.3f}:d=0.08', '-ac', '1', '-b:a', '96k',
                    os.path.join(OUT, name)], check=True)
    return name

# explicit picks for scenes whose syllables are not declared beats
EXTRA = {'C3': [510.02, 510.82], 'C2': [492.6, 493.4, 494.3, 495.2, 496.2, 497.0, 497.9, 498.8], 'A1': [],
         'p27': [528.87]}
# beats that are words inside a sentence, not a 喔/啊 on its own (p19 「喔」跟「啊」在說什麼呢 → the cut said 喔跟)
EXCLUDE = {'p19': [333.02, 333.88, 334.24]}
# scenes where the 喔/啊 split is known from the script: centroid sorting put p19's red 啊 chant into the blue 喔 set
VOWEL = {'p19': {'o': [339.05],     # the chant's last syllable: the only one that cuts as a single 喔 (the others run into the next)
                 'a': [340.76, 342.25]},
         # p22 is sung: pitch fools the centroid split (404.78 is a sung 啊). Labels from p22.js SONG; 喔 only ≥ 0.4 s long
         'p22': {'o': [394.61, 395.27, 398.10, 398.82, 407.83, 412.97], 'a': [396.49, 401.18, 408.83]}}
# ONLY=p19,p20 → rebuild just these scenes and keep every other entry of the existing taps.js untouched
ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]
manifest, fallback = {}, {}
for m in meta:
    if m['id'] == 'credit' or (ONLY and m['id'] not in ONLY): continue
    beats = sorted(set(m['beats'] + EXTRA.get(m['id'], [])) - set(EXCLUDE.get(m['id'], [])))
    cands = []
    for k, t in enumerate(beats):
        a, b = syllable(t, beats[k + 1] if k + 1 < len(beats) else None)
        st = stats(a, b)
        if st and st[0] > -45: cands.append((t, a, b, st[0], st[1]))
    if not cands: continue
    cands.sort(key=lambda c: c[4])                 # by centroid: low = 喔, high = 啊
    has_red = '#d7281f' in m['colors'] or m['id'] in ('C2', 'C3')
    lo = cands[:max(1, (len(cands) * 2) // 3)] if has_red else cands     # blue-only page: every syllable is a 喔
    hi = cands[-max(1, len(cands) // 3):]
    if m['id'] in VOWEL:
        lo = [c for c in cands if c[0] in VOWEL[m['id']]['o']]; hi = [c for c in cands if c[0] in VOWEL[m['id']]['a']]
    def ladder(cs, n, tag):
        # up to n syllables spread from the page's softest to its loudest (sorted quiet → loud)
        cs = sorted(cs, key=lambda c: c[3])
        k = min(n, len(cs)); idx = sorted(set(round(i * (len(cs) - 1) / max(1, k - 1)) for i in range(k)))
        out = []
        for k, i in enumerate(idx):
            f = cut(cs[i][1], cs[i][2], cs[i][3], f"{m['id']}-{tag}{k}.mp3"); lv, pk = level(os.path.join(OUT, f))
            out.append({'f': f, 'db': round(cs[i][3], 1), 'lv': round(lv, 1), 'pk': round(pk, 1), 't': cs[i][0]})
        return out
    entry = {'o': ladder(lo, 5, 'o')}
    if has_red:
        entry['a'] = ladder(hi, 3, 'a')
    manifest[m['id']] = entry
if ONLY:
    TJ = os.path.join(D, 'web', 'js', 'taps.js'); old = open(TJ, encoding='utf-8').read()
    cur = json.loads(old[old.index('{'):old.rindex('}') + 1]); cur['scenes'].update(manifest)
    open(TJ, 'w', encoding='utf-8').write('window.TAPS = ' + json.dumps(cur, ensure_ascii=False, indent=1) + ';\n')
    print('updated', ', '.join(f"{k}: " + ' '.join(f"{z['f']}@{z['t']}" for v in e.values() for z in v) for k, e in manifest.items())); raise SystemExit
# 哇嗚 (yellow): the sun's greeting on p27
w = 528.87
a, b = syllable(w, None); st = stats(a, b)
_lv, _pk = level(os.path.join(OUT, cut(a, b + .25, st[0], 'w.mp3')))
fallback['w'] = [{'f': 'w.mp3', 'db': round(st[0], 1), 'lv': round(_lv, 1), 'pk': round(_pk, 1), 't': w}]
fallback['o'] = manifest['A2']['o']; fallback['a'] = manifest['p18']['a']
js = 'window.TAPS = ' + json.dumps({'ref': round(LV_REF, 1), 'scenes': manifest, 'fallback': fallback}, ensure_ascii=False, indent=1) + ';\n'
open(os.path.join(D, 'web', 'js', 'taps.js'), 'w', encoding='utf-8').write(js)
print(len(manifest), 'scenes;', ' '.join(f"{k}:" + '/'.join(v + ','.join(str(z['db']) for z in e[v]) for v in e) for k, e in manifest.items()))
