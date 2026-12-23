# 星雲小水滴：水循環大冒險

一款使用 **p5.js 2D 圖片精靈**製作的教育電玩，適合國小五年級學生練習自然科學「水循環」概念：蒸發、凝結、降水與集水。

玩家要在橫向捲軸世界中走過湖畔、雲端與山坡，依序遇見三位提問者。每位提問者會從題庫隨機抽出 2 題，共 6 題；不知道答案時，可以呼叫提示角色「朵朵」取得兩階段提示。答對至少 4 題可進入成功結局，否則進入失敗／再挑戰結局。

## 快速開始

### 方法一：使用 Live Server（建議）

1. 用 VS Code 開啟本資料夾。
2. 安裝或啟用 Live Server 擴充功能。
3. 對 `index.html` 按右鍵，選擇 **Open with Live Server**。
4. 瀏覽器開啟後即可遊玩。

### 方法二：使用 Python 本機伺服器

在專案資料夾執行：

```bash
python3 -m http.server 8000
```

再開啟：

```text
http://localhost:8000
```

### 方法三：直接開啟 index.html

也可以直接雙擊 `index.html`。若瀏覽器阻擋讀取本機 CSV，遊戲會自動改用 `data/questions-fallback.js` 的備援題庫；正式繳交與 GitHub Pages 仍以 `data/questions.csv` 為主要題庫。

## 操作方式

| 動作 | 電腦 | 手機／平板 |
|---|---|---|
| 左右移動 | `←`、`→` 或 `A`、`D` | 按住左下角方向按鈕 |
| 跳躍 | `Space`、`W` 或 `↑` | 點右下角「跳」按鈕 |
| 作答 | 滑鼠點選，或按 `1`～`4` | 點選答案 |
| 呼叫提示角色 | 按 `H` 或點提示按鈕 | 點提示按鈕 |
| 暫停 | `P` 或 `Esc` | 點右上角暫停按鈕 |
| 音效開關 | `M` | 點右上角音效按鈕 |

## 遊戲規則與計分

- 三位提問者各出 2 題，共 6 題。
- 題庫共有 18 題：蒸發 6 題、凝結 6 題、降水與集水 6 題。
- 每局從每個分類隨機抽 2 題，選項順序也會洗牌。
- 答對基本分 100 分，另有速度獎勵與連對獎勵。
- 第一次提示扣 10 分；第二次提示扣 15 分，並刪掉一個錯誤選項。
- 沿路可收集 12 顆水滴，每顆 +10 分。
- 答對至少 4 題進入成功結局，並獲得完成獎勵 100 分；答對 3 題以下進入失敗結局。
- 結局畫面會顯示總分、答對題數、水滴數、時間、三個概念掌握度與每題解析。

## 專案結構

```text
water-cycle-adventure/
├── index.html                    # 遊戲頁面與介面結構
├── style.css                     # 響應式介面樣式
├── sketch.js                     # p5.js 遊戲主程式
├── data/
│   ├── questions.csv             # 主要題庫（18 題）
│   └── questions-fallback.js     # 直接開啟檔案時的備援題庫
├── assets/
│   ├── images/                   # 背景、主角與提問者精靈圖
│   └── sounds/                   # 答對、答錯音效
├── lib/
│   └── p5.min.js                 # 課程提供的 p5.js
├── images/                       # 報告書與 HackMD 使用的遊戲截圖
├── 專案報告書.md
├── HackMD版.md
├── AI協作歷程.md
├── 繳交檢查清單.md
└── README.md
```

## 修改題目

主要題庫位於 `data/questions.csv`，欄位如下：

```csv
題目,選項A,選項B,選項C,選項D,答案,提示,分類,難度,提示2,解析
```

注意事項：

- `答案` 必須填 `A`、`B`、`C` 或 `D`。
- `分類` 必須是 `蒸發`、`凝結` 或 `降水與集水`，每個分類至少 2 題。
- 題目或選項若包含半形逗號，請用雙引號包住整個欄位。
- 修改 CSV 後若也要支援直接雙擊開啟，請同步更新 `data/questions-fallback.js`。

## 部署到 GitHub Pages

1. 在 GitHub 建立新的 repository，例如 `edu-game`。
2. 把本資料夾的全部檔案上傳到 repository 根目錄，確認 `index.html` 在最外層。
3. 進入 repository 的 **Settings → Pages**。
4. 在 **Build and deployment** 選擇 **Deploy from a branch**。
5. Branch 選擇 `main`，資料夾選擇 `/ (root)`，按 **Save**。
6. 等待部署完成後，開啟 GitHub Pages 提供的網址測試。
7. 用電腦與手機各玩一次，確認題目、圖片、音效與觸控按鈕正常。

## 展示／截圖模式

為了方便製作報告書與課堂展示，可在網址後加上參數快速開啟指定畫面：

```text
?demo=title
?demo=playing
?demo=zone2
?demo=zone3
?demo=question
?demo=hint
?demo=feedback
?demo=ending-success
?demo=ending-fail
```

正常遊玩不需要加任何參數。

## 素材來源

- 主角、提問者、背景與答對／答錯音效：課程提供的範例素材，依說明可直接使用或修改。
- 雲朵提示角色、水滴、湖泊、天氣站、山坡、水晶、粒子特效與介面：使用 p5.js、HTML 與 CSS 程式繪製。
- p5.js：課程資料夾提供的 `lib/p5.min.js`，不使用 CDN。
- 題目、劇本與角色台詞：依國小五年級水循環概念原創撰寫。
