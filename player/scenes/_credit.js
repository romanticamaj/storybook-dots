// Opening source card (before the narration, OS time −6 … 0).
// Illustrations and text belong to the original book; only narration and music are ours.
(() => {
'use strict';
const CREDIT = {
  title: '點點玩聲音',
  lines: [
    '文・圖／赫威・托雷（Hervé Tullet）　譯／周婉湘',
    '出版／上誼文化實業股份有限公司',
    'Oh! Un livre qui fait des sons © Éditions Bayard, 2017',
    '繁體中文版 © Hsinex International Corporation, 2017',
  ],
  note: '插畫與文字版權屬原作者及出版社所有　口白・配樂／樂佬說故事',
};
window.CREDIT = CREDIT;
SCENES.push({
  id: 'credit', t0: -6, t1: 0, bg: 'paper',
  cam: camKeys([HOLD(-6, 960, 540, 1.04), HOLD(0, 960, 540, 1.0)]),
  draw(ctx, t) {
    // the three friends of the book arrive one by one
    popDot(ctx, t, -5.6, 700, 300, 46, C.blue, 3101);
    popDot(ctx, t, -5.35, 960, 270, 46, C.red, 3102);
    popDot(ctx, t, -5.1, 1220, 300, 46, C.yellow, 3103);
  },
  text(ctx, t) {
    const a = seg(t, -5.2, -4.6);
    STYLE.paintText(ctx, '《' + CREDIT.title + '》', GX, 470, 108, { align: 'center', alpha: a, seed: 11 });
    CREDIT.lines.forEach((s, i) => STYLE.paintText(ctx, s, GX, 620 + i * 66, i < 2 ? 46 : 36, {
      align: 'center', alpha: seg(t, -4.6 + i * .2, -4.1 + i * .2), color: i < 2 ? C.ink : '#6b655d', weight: i < 2 ? .042 : .03, seed: 20 + i,
    }));
    STYLE.paintText(ctx, CREDIT.note, GX, 930, 34, { align: 'center', alpha: seg(t, -3.6, -3.0), color: '#6b655d', weight: .03, seed: 31 });
  },
});
})();
