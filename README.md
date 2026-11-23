# 點點玩聲音 — 互動繪本

樂佬說故事《點點玩聲音》的互動網頁版：跟著口白翻頁，停點時點畫面上的點點會發出口白本人的「喔／啊」。
上線位置：garyhsieh.com `/storybook/dots/`（由本站 `website/scripts/` 建置時複製 `web/`）。

## 結構

| 路徑 | 內容 |
|---|---|
| `player/` | Canvas 2D 場景原始碼（`core.js`、`scenes/*.js`、停點設計 `scenes/_gates.js`），影片與網頁共用 |
| `web/` | **建置產物**（commit 進來，站方直接複製；Vercel 不跑 Python）。`web/index.html` 是手寫的，build 不會覆蓋 |
| `asr/` | 口白對齊、envelope、`scenes_meta.json`（`build_taps.py` 讀） |
| `scripts/` | 建置與測試腳本 |
| `youtube/` | 封面與上片文案（`build_web.py` 取 `cover.jpg`） |

## 母帶（不進 git）

口白母帶 `audio/`（os_norm.wav、bgm.wav、os.mp3、mix.mp3）、成片 `final/`、`trial/`、`clips/` 留在 Google Drive：
`D:/ulove-gdrive/01_專案_樂佬說故事/20261112 點點玩聲音/storybook`。
腳本用環境變數 `STORYBOOK_MASTER` 找它（預設即上述路徑）。

## 常用指令

```bash
cd scripts && npm install
python scripts/build_web.py            # player/ → web/（字型子集化、音訊重編碼、封面）
python scripts/build_taps.py           # 重切點擊音 → web/audio/taps + web/js/taps.js（ONLY=p19,p22 只重做指定頁）
node scripts/export_meta.mjs --dir .   # 改場景後先重出 asr/scenes_meta.json
npx http-server web -p 50888 -c-1      # 本機預覽
node scripts/gatetest5.mjs http://127.0.0.1:50888/index.html   # 30 個停點回歸測試（failures: 0）
node scripts/render.mjs --dir . ...    # 出影片（需母帶）
```

## 調整點擊音的注意事項

- 「越來越大聲／小聲」頁依口白**時間序**指定樣本（`_gates.js` 的 `f:`），不依 RMS 排序。
- 喔不可取自句中的字或快速連喔；用 `build_taps.py` 的 `EXCLUDE` / `VOWEL` 指定。
- 停點開始時若鏡頭放大，要給 gate `cams`，確保所有目標都在畫面內。
