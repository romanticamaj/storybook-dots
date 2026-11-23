# 點點玩聲音 — scene authoring guide

A narrator (OS audio, 12 min) reads Hervé Tullet's picture book 點點玩聲音 with a child. We re-draw every spread with
code, synced to the voice. The look is APPROVED by the channel owner ("超棒，這就是我要的") — match it exactly.

## Reference — look at these first
- Approved look: `trial/v2_segA.mp4` frames are not viewable for you, so view these stills instead:
  `player/lab/board/_style-board.jpg` and existing scenes in `player/scenes/_trial.js` (A1 cover, A2 one dot,
  A3 chant row, B1 hop-along lines, C1 roaring contest, C2 quarrel, C3 make-up). Copy their patterns.
- Book photos (one spread per photo): `book/10000849xx.jpg` / `book/10000850xx.jpg` (4000×3000, read them —
  a downscaled copy is fine; contact sheets: see your brief).
- All paths are relative to `D:/ulove-gdrive/01_專案_樂佬說故事/20261112 點點玩聲音/storybook/`.

## Contract
One file per spread: `player/scenes/pXX.js`, an IIFE pushing ONE (or a few contiguous) scene objects:

```js
(() => {
'use strict';
const POINTS = [[...], ...];            // module-scope arrays for paintStroke (memoised on the array object!)
SCENES.push({
  id: 'p14', t0: 231.2, t1: 251.5,      // OS seconds; MUST equal the range in your brief (contiguous pages)
  bg: 'paper',                          // or 'blue'
  beats: [239.9, 240.6],                // every voice-synced visual hit (喔！ pops, presses, jumps) — used by the sync checker
  cam: camKeys([HOLD(231.2, 960, 540, 1.0), HOLD(240, 700, 500, 1.6)]),   // camera: centre x,y + zoom per keyframe (eased)
  draw(ctx, t) { /* world space (camera applied) */ },
  text(ctx, t) { /* screen space: captions */ },
});
})();
```

Globals available (defined in `player/core.js`, do not edit it):
- Paint (premium kit, wraps `STYLE.*` from `lab/style.js`): `dot(ctx,x,y,r,color,seed,{sx,alpha,rot,press})`,
  `popDot(ctx,t,tb,x,y,r,color,seed,hits[],o)` (elastic pop-in at tb, squash on each hit time),
  `press(ctx,t,x,y,r,tb,loop=false,{color,loud,rings})` (finger press = dent + fingerprint + sound rings; NO cartoon finger),
  `stroke(ctx,id,points,width,seed,color,progress,dry)` (flat-brush ribbon), `scribble(ctx,x,y,r,color,seed,progress)` (ball-pen scribble ring),
  `shout(ctx,t,tb,'喔！',x,y,size,{rot,color,life})` (handwritten pop that floats up), `ripple`,
  `cue(ctx,t,{t0,t1,s,x,y,size,align,color,out})` (caption inks in char by char across t0..t1, fades at out).
- Direct kit: `STYLE.paintSplatter(ctx,x,y,spread,color,seed,progress,{n})`, `STYLE.paintText`, `STYLE.paintScribbleRing`,
  `STYLE.paintStroke(ctx,points,width,color,seed,progress,{dry,sheer})` (returns brush head [x,y]). Read the header
  comments of `player/lab/style.js` for every option.
- Math/time: `seg(t,a,b)` 0..1, `E.out/inOut/back/spring`, `lerp`, `clamp`, `bump(t,tb)` (squash wave), `rng(seed)`,
  `env(t)` (voice loudness 0..1 at time t — drive growth/size/stroke speed with it), `vis(t,a,b)` fade in/out.
- Colours: `C.blue C.red C.yellow C.purple C.paper C.ink C.white` (+ book's green/orange/purple where the page uses them).
- Canvas is 1920×1080, frame = pure function of t (seeded randomness only — never Math.random / Date).

## Art direction (approved — follow strictly)
1. Full frame, NO book gutter / page-turn. Faithful to the spread's composition, colours and motifs, but re-framed for 16:9.
2. Only the element being talked about / interacted with is in focus. Push the camera in on it (zoom 1.3–2.2), let the
   others fade to ~0.3 alpha or not exist yet. Things appear when the narrator introduces them.
3. Every 喔/啊/哇 the narrator (or the "child" moment) voices gets a visual hit exactly on the syllable onset:
   squash/pop/press rings/shout. Chants: one hit per syllable. Loudness → size (use env()).
4. Captions = the narration, cleaned, Traditional Chinese, using the book's 「喔！」/「啊！」 spelling
   (ASR writes 哦/O/歐 → 喔, 阿/R → 啊). Drop trailing ，。、；： at caption end, keep ？！. ≤ 20 chars per line;
   split long sentences into consecutive cues. Placement: top `y:120` or bottom `y:985`, `x:GX`, size 54–64
   (title-ish words up to 84). Each cue's t0 = the aligned start of its first character, t1 ≈ start of its last
   character + 0.3, out = just before the next cue (or when the narrator moves on).
   Use `color: C.white` on blue backgrounds.
5. Chanted sounds the narrator makes (喔喔喔, 哇嗚…) are shouts in world space, not captions.
6. Keep frames cheap (< 40 ms): no per-frame image baking, fixed stroke point arrays at module scope.

## Timing tools
```
cd D:/ulovemusic/ulove-story/work/storybook-dots
python inspect_audio.py 231 252        # ALIGNED chars (best), WORDS, sentences, ONSETS, loudness graph
node render.mjs --dir "D:/ulove-gdrive/01_專案_樂佬說故事/20261112 點點玩聲音/storybook" --scenes p14 --stills 235.0,240.6 --outdir <your scratch dir>
```
`--scenes` loads only your files, so other authors' work-in-progress can't break your renders (and vice versa).
A render exits with code 2 and prints `[pageerror]` if your file throws — fix before you finish.
Look at your stills at full size (Read the jpg). Iterate until each beat is clearly readable and the frame
looks as premium as the style board. Check at least: first frame, each cue, each beat cluster, last frame.

## Do not touch
`core.js`, `index.html`, `scenes/_trial.js`, `scenes/manifest.js`, `lab/*`, other authors' `pXX.js`.
Need a helper? Define it inside your own file's IIFE.
