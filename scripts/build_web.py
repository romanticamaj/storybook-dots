"""Assemble the standalone interactive storybook site from the shared player code.

    python build_web.py

storybook/player/{core.js, env.js, scenes/*, lab/style.js, lab/tex.js, fonts/*}  →  storybook/web/
Audio: OS → web/audio/os.mp3 (mono 96 kb/s), BGM loop → web/audio/bgm.mp3, tap samples cut from the OS.
web/index.html is the hand-written app shell (not overwritten).
"""
import os, shutil, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # repo root: player/ web/ asr/ youtube/
# audio masters (os_norm.wav, bgm.wav, os.mp3, mix.mp3) stay on Google Drive, not in git
MASTER = os.environ.get('STORYBOOK_MASTER', r"D:/ulove-gdrive/01_專案_樂佬說故事/20261112 點點玩聲音/storybook")
D = ROOT
P, Wd = os.path.join(D, 'player'), os.path.join(D, 'web')
for sub in ('js/scenes', 'lab', 'fonts', 'audio'):
    os.makedirs(os.path.join(Wd, sub), exist_ok=True)

shutil.copy(os.path.join(P, 'core.js'), os.path.join(Wd, 'js/core.js'))
shutil.copy(os.path.join(P, 'env.js'), os.path.join(Wd, 'js/env.js'))
for f in os.listdir(os.path.join(P, 'scenes')):
    if f.endswith('.js'): shutil.copy(os.path.join(P, 'scenes', f), os.path.join(Wd, 'js/scenes', f))
for f in ('style.js', 'tex.js'):
    shutil.copy(os.path.join(P, 'lab', f), os.path.join(Wd, 'lab', f))
# subset the 9.5 MB handwriting font to the characters the book actually uses
from fontTools import subset
chars = set(map(chr, range(0x20, 0x7f))) | set('，。！？、：；「」『』《》（）……—～·・／ ')
for root in (os.path.join(P, 'scenes'), P, Wd):
    for f in os.listdir(root):
        if f.endswith(('.js', '.html')) and f not in ('env.js', 'tex.js'):
            chars |= set(open(os.path.join(root, f), encoding='utf-8').read())
opt = subset.Options(); opt.flavor = None; opt.layout_features = ['*']
font = subset.load_font(os.path.join(P, 'fonts', 'ChenYuluoyan-2.0-Thin.ttf'), opt)
sub = subset.Subsetter(opt); sub.populate(text=''.join(c for c in chars if c.isprintable())); sub.subset(font)
subset.save_font(font, os.path.join(Wd, 'fonts', 'ChenYuluoyan-2.0-Thin.ttf'), opt)

A = os.path.join(Wd, 'audio')
def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
# narration: two-pass loudness-normalised master (−16 LUFS, TP −1.5; made from audio/os.mp3, timing verified 0 ms)
ff('-i', os.path.join(MASTER, 'audio/os_norm.wav'), '-ac', '1', '-b:a', '112k', os.path.join(A, 'os.mp3'))
if not os.path.exists(os.path.join(A, 'bgm.mp3')):
    ff('-i', os.path.join(MASTER, 'audio/bgm.wav'), '-b:a', '160k', os.path.join(A, 'bgm.mp3'))
# tap samples: the narrator's own 喔 (big dot, 45.62 s) and 啊 (red dot, 326.9 s)
ff('-ss', '45.58', '-t', '0.62', '-i', os.path.join(MASTER, 'audio/os.mp3'), '-af', 'afade=t=in:d=0.01,afade=t=out:st=0.5:d=0.12', '-ac', '1', '-b:a', '96k', os.path.join(A, 'tap-o.mp3'))
ff('-ss', '326.85', '-t', '0.55', '-i', os.path.join(MASTER, 'audio/os.mp3'), '-af', 'afade=t=in:d=0.01,afade=t=out:st=0.43:d=0.12', '-ac', '1', '-b:a', '96k', os.path.join(A, 'tap-a.mp3'))

# end card: the episode's YouTube cover (640 px is plenty for a 168 px card at 3× DPR)
os.makedirs(os.path.join(Wd, 'img'), exist_ok=True)
ff('-i', os.path.join(D, 'youtube/cover.jpg'), '-vf', 'scale=640:-2', '-q:v', '3', os.path.join(Wd, 'img/cover.jpg'))

tot = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(Wd) for f in fs)
print(f'web/ built — {tot / 1e6:.1f} MB')
