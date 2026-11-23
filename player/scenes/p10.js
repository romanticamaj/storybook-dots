(() => {
'use strict';
// p10 — counting with 喔: a staircase of 1,2,3,4,5 dots. The narrator counts columns 1 and 2, then it is the child's turn.
const CX = [330, 650, 970, 1290, 1610], R = 54, rowY = k => 880 - k * 160;
const VOICE = [[113.95], [116.11, 116.67]];
// silent prompts for the child's turn (no narration → not in beats)
const TURN = [[], [], [120.2, 120.8, 121.4], [122.3, 122.85, 123.4, 123.95], [124.8, 125.3, 125.8, 126.3, 126.8]];
const TIN = [[104.3], [107.53, 107.85], [110.39, 110.47, 110.55], [110.63, 110.7, 110.77, 110.84], [110.9, 110.97, 111.04, 111.11, 111.18]];
SCENES.push({
  id: 'p10', t0: 103.5, t1: 127.5, bg: 'paper',
  beats: [113.95, 116.11, 116.67],
  cam: camKeys([HOLD(103.5, 560, 700, 1.45), HOLD(109.4, 560, 700, 1.45), HOLD(111.0, 960, 540, 1.0), HOLD(112.6, 960, 540, 1.0),
    HOLD(113.7, 430, 760, 1.6), HOLD(115.0, 430, 760, 1.6), HOLD(115.9, 600, 720, 1.6), HOLD(117.6, 600, 720, 1.6), HOLD(118.7, 960, 540, 1.0)]),
  draw(ctx, t) {
    CX.forEach((x, c) => {
      for (let k = 0; k <= c; k++) {
        const y = rowY(k), hit = (VOICE[c] || TURN[c])[k], first = (VOICE[c] || TURN[c])[0];
        // a column is solid once its turn starts; before that it waits quietly
        const a = c === 0 ? 1 : lerp(.28, 1, seg(t, first - .25, first));
        popDot(ctx, t, TIN[c][k], x, y, R, C.blue, 850 + c * 6 + k, [hit], { alpha: a });
        HITS.push({ x, y, r: R, color: C.blue });
        if (VOICE[c]) {
          press(ctx, t, x, y, R, hit, false, { loud: .7, rings: 3 });
          shout(ctx, t, hit, '喔！', x + (c === 1 ? -150 : 0), y - (c === 1 ? 10 : 130), 78, { rot: k % 2 ? .07 : -.07 });
        } else press(ctx, t, x, y, R, hit, false, { loud: .3, rings: 2 });
      }
    });
  },
  text(ctx, t) {
    cue(ctx, t, { t0: 105.37, t1: 108.8, s: '那我們用「喔！」來數數吧？', x: GX, y: 120, size: 56, out: 109.2 });
    cue(ctx, t, { t0: 109.53, t1: 111.4, s: '你可以用力按每一個點點喔', x: GX, y: 120, size: 56, out: 113.2 });
    cue(ctx, t, { t0: 118.31, t1: 119.0, s: '換你囉！', x: 760, y: 150, size: 80, out: 126.9 });
  },
});
})();
