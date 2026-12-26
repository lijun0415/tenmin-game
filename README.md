# 十分鐘遊戲中心

打開就能玩的網頁小遊戲，每局十分鐘內結束，不用註冊或下載。紀錄只存在玩家自己的瀏覽器。

目前可以玩「打小人」，其餘五款製作中。設計方向與規則見 [docs/design.md](docs/design.md)。

## 啟動

需要 Node.js 22 以上。

```bash
npm install
npm run dev       # 開發，同網段的手機可開終端機列出的 Network 網址
npm run build     # 型別檢查並輸出到 dist/
npm run preview   # 預覽 dist/
```

## 測試

```bash
npm test          # 遊戲規則、存檔、解析度調節的單元測試
npm run e2e       # Playwright，390×844 與 1280×800，截圖在 test-results/
```

`npm run e2e` 會自己建置並啟動網站。第一次使用前先執行 `npx playwright install chromium`。

## 部署

`dist/` 是純靜態檔，放到任何靜態主機都能用，路徑都是相對的，子目錄也可以。
Vercel：匯入這個儲存庫即可，會自動認出 Vite。

## 新增一款遊戲

1. 建立 `src/games/<id>/index.ts`，匯出 `cover`（封面 SVG 字串）、`meta`（名稱、類型、時間、玩法、操作、計分）和 `load`。沒有 `load` 會顯示「製作中」。`meta.photo` 可省略，填了玩家就能上傳圖片，遊戲從 `ctx.photo` 取得。
2. `load` 載入的檔案預設匯出 `{ mount(el, ctx) }`，回傳 `pause`、`resume`、`destroy`。介面定義在 `src/core/types.ts`。
3. 在 `src/games/registry.ts` 加一行。
4. 介面用到新的標題字時執行 `npm run fonts`，重新產生字型子集。

規則寫在 `rules.ts`，用純函式 `step(state, dt, rnd)` 推進，時間單位是秒，不碰畫面。畫面可用 `src/engine/` 的舞台、粒子、彈簧與貼圖工具。`destroy()` 要收掉所有計時器、監聽與貼圖。

## 重新產生打小人的美術

圖都由 `art/` 裡的程式建模、打光並算圖，成品已放在 `src/games/hit/img`，平常不需要重跑。要改造型時：

```bash
python3.11 -m venv .venv && .venv/bin/pip install bpy==4.5.* pillow scipy scikit-image
export ART_OUT=$PWD/.cache/art ART_SPP=80 ART_FONT=$PWD/.cache/wdxl-lubrifont-tc.ttf   # 字型由 npm run fonts 下載
.venv/bin/python art/doll.py            # 可加名稱只算幾張，例如 head arm
.venv/bin/python art/props.py; .venv/bin/python art/stage.py wall; .venv/bin/python art/stage.py words; .venv/bin/python art/fx.py
.venv/bin/python art/pack.py .cache/art src/games/hit/img
```

## 授權

- 標題字型：[滑油字 WDXL Lubrifont](https://github.com/NightFurySL2001/WD-XL-font)，SIL Open Font License 1.1
- 符紙上的字：[霞鶩文楷 LXGW WenKai TC](https://github.com/lxgw/LxgwWenkaiTC)，SIL Open Font License 1.1
- 圖像以程式建模算圖或 SVG 自繪，音效與音樂以 Web Audio 即時合成，沒有使用外部素材
