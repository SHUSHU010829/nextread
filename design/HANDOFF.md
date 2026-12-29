# NextRead 改版 — 給 Claude Code 的實作說明

把 NextRead 的 UI 換成 SHUSHU design system 的樣式。**只換外觀與版面，資料、API、推薦邏輯都不動。**

設計稿（Claude Design 畫布）：https://claude.ai/code/artifact/c55872e8-7eeb-4cff-b0d8-3712b8b77135

## 這個資料夾裡有什麼

| 檔案 | 內容 |
| --- | --- |
| `Main.dc.html` | 推薦頁（幫我挑書 / 這本我會喜歡嗎？、評價過的書） |
| `Shelf-Journal.dc.html` | 書櫃・手帳視圖 |
| `Shelf-List.dc.html` | 書櫃・清單視圖（搜尋、篩選、排序、表格） |
| `Me.dc.html` | 我的閱讀（統計、評價分布、資料與設定） |
| `shushu/tokens.json` | design system 的所有 token（顏色含 light/dark、字級、間距、圓角、陰影） |
| `shushu/bundle.css` | SHUSHU 元件的精確 CSS（`.ss-*` class），實作元件時照抄數值 |
| `shushu/bundle.js` | SHUSHU 元件的參考實作（React，無 JSX） |

`.dc.html` 是 Claude Design 的格式，**不能直接執行**：`{{hole}}`、`<sc-for>`、`<sc-if>` 是模板語法，`<x-import component-from-global-scope="SHUSHU.Button">` 代表「這裡用 SHUSHU 的 Button 元件」。讀它來拿結構、文案、inline style 的 token 和 `<script>` 裡的假資料／互動邏輯。

## 1. Design tokens

寫成 CSS 變數放在全域 CSS，變數名就是 token 名。主題用 `<html data-theme="light|dark">` 切換；預設跟隨 `prefers-color-scheme`，使用者手動選的存在 localStorage。

```css
:root, [data-theme="light"] {
  --bg-canvas:#f5f1e8; --bg-surface:#fbf9f4; --bg-sunken:#ebe5d8;
  --border-subtle:#ddd5c5; --border-control:#8f877b;
  --ink:#2b2a26; --ink-muted:#5c5850; --ink-subtle:#6b665d;
  --brand:#4a6b4f; --brand-hover:#3c5841; --brand-subtle:#e1e9db; --on-brand:#fbf9f4; --focus-ring:#4a6b4f;
  --navy:#34465f; --navy-subtle:#e1e6ed;
  --danger:#a8352a; --danger-subtle:#f6e3dd; --warning:#85590f; --warning-subtle:#f3e8d2;
  --material-oat:#dccfb6; --material-khaki:#b5a684; --material-wood:#c7a47c; --material-concrete:#a9a59d;
  --material-brick:#b5684e; --material-dusty-blue:#9aa9b6; --material-dusty-rose:#c9aaa2;
  --shadow-sm:0 1px 2px rgba(74,62,44,.06); --shadow-lg:0 10px 30px rgba(74,62,44,.12);
}
[data-theme="dark"] {
  --bg-canvas:#1b1a17; --bg-surface:#23221e; --bg-sunken:#151412;
  --border-subtle:#34322d; --border-control:#716b61;
  --ink:#ede8de; --ink-muted:#b5aea2; --ink-subtle:#958e82;
  --brand:#9cbf9a; --brand-hover:#b3d1b0; --brand-subtle:#273325; --on-brand:#16201a; --focus-ring:#9cbf9a;
  --navy:#a3b6d1; --navy-subtle:#1f2632;
  --danger:#e8907f; --danger-subtle:#33201b; --warning:#d9b064; --warning-subtle:#30271a;
  --material-oat:#4a4336; --material-khaki:#7d7259; --material-wood:#9a7b57; --material-concrete:#6e6b65;
  --material-brick:#a8624b; --material-dusty-blue:#5f6e7c; --material-dusty-rose:#866c66;
  --shadow-sm:0 1px 2px rgba(0,0,0,.4); --shadow-lg:0 10px 30px rgba(0,0,0,.5);
}
:root {
  --font-serif:"Noto Serif TC","Songti TC",Georgia,serif;
  --font-sans:"Noto Sans TC",system-ui,-apple-system,"PingFang TC",sans-serif;
  --font-mono:"IBM Plex Mono","Noto Sans TC",ui-monospace,Menlo,monospace;
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-6:24px; --space-8:32px; --space-12:48px; --space-16:64px;
  --radius-sm:2px; --radius-md:4px; --radius-lg:6px; --radius-full:9999px;
}
```

用 Tailwind v4 的話，在 `@theme` 把這些變數對應成 `--color-*`、`--spacing-*`、`--radius-*`、`--font-*`，class 保持語意名（`bg-surface`、`text-ink-muted`、`border-subtle`、`font-serif`）。**元件裡不要寫死 hex。**

字體：Next.js 用 `next/font/google` 的 `Noto_Serif_TC`（600）、`Noto_Sans_TC`（400、500）、`IBM_Plex_Mono`（400、500）。

| 樣式 | 規格 | 用在 |
| --- | --- | --- |
| display | serif 600 44/56, 字距 .02em | 每頁大標（今天想讀什麼？／書櫃／我的閱讀） |
| h1 | serif 600 30/42 | 統計數字 |
| h2 | serif 600 22/32 | 區塊標題、側欄品牌字 NextRead |
| h3 | sans 500 17/26 | 卡片標題、手帳書名、設定列標題 |
| body | sans 400 15/26, .02em | 內文、心得 |
| body-sm | sans 400 13/21, .02em | 作者、說明、hint |
| label | sans 500 13/20 | 按鈕、tab、表單 label |
| data | mono 500 14/20, tabular-nums | 日期、數量 |
| overline | mono 500 11/16, .12em, 大寫, ink-muted | RECOMMEND / BOOKSHELF / UNDERLINED |

規則：宋體只用在標題；不用 700 以上字重；中英文、中文與數字之間加半形空格。

## 2. 元件

照 `shushu/bundle.css` 的數值寫成專案自己的 React 元件（或直接移植 `bundle.js`）：

| 元件 | 重點 |
| --- | --- |
| `Button` | `primary`（綠實心，每畫面最多一個）/ `secondary`（預設，米白底 + 暖灰框）/ `ghost` / `danger`；`sm` 28、`md` 36、`lg` 44；`radius-md`；可帶 Lucide icon |
| `TextField` | 必有 label；hint 用 ink-subtle；`multiline` → textarea 最小 96px |
| `Select` | 自訂 listbox（鍵盤可操作），選中項 brand 色 + check icon |
| `Switch` | 36×20 圓軌道，開啟為 brand |
| `Tag` | 純文字無底色。`dot` 模式：6px 圓點 + 文字，tone 決定顏色 |
| `Card` | bg-surface + 1px border-subtle + radius-lg，**不加陰影**；padding 24（`sm` 16） |
| `Tabs` | 底線式，選中 ink 色 + 2px brand 底線 |
| `Table` | 燕麥色表頭、40px 列高、數字欄 mono 靠右 |
| `EmptyState` | 20px icon + 一句標題 + 一句說明，置中 |

Icon 用 `lucide-react`，stroke 1.5，16 / 20px。側欄用 `Sparkles`（推薦）、`Library`（書櫃）、`User`（我的）。

## 3. 共用版面

- 外層：一個 `flex-wrap: wrap` 的列。
- **側欄**：`flex: 1 1 232px`，bg-sunken，右側 1px border-subtle，padding 32/12，內部間距 24。
  - 上方品牌：「NextRead」（h2 宋體）+ overline「READING LOG」，連回推薦頁。
  - 導覽項目：高 44px、radius-md、20px icon + 15px 500 文字、ink-muted；hover 底色 bg-surface；**目前頁面** bg brand-subtle + 文字 brand，並加 `aria-current="page"`。
  - 手機寬度時側欄自然換到上方。
- **主內容**：`flex: 999 1 560px`，padding 48/32，內容 `max-width: 1080px` 置中，區塊之間 32。
- **頁首**：左邊 overline + display 標題 + body ink-muted 副標（數字用 data 樣式）；右邊 secondary 按鈕「新增書籍」（plus icon）。

## 4. 各頁

### 推薦（`Main.dc.html`）
- 一張 Card，裡面先放 Tabs：「幫我挑書」「這本我會喜歡嗎？」，用 state 切換內容。
  - 幫我挑書：TextField multiline（label「想找什麼樣的書？」），四個 sm secondary 按鈕當建議問句（「或從這裡開始」），右下 primary「幫我挑書」。
  - 這本我會喜歡嗎：TextField（label「書名」），右下 primary「推測喜歡程度」。
- **評價過的書**：h2 + 說明，右邊 Tabs 依評價篩選（`全部 12`、`超級喜歡 2`…，數字即時計算）。
- 書格：`grid-template-columns: repeat(auto-fill, minmax(150px, 1fr))`，欄距 16、列距 24。每張：書封 → 書名（15px 500，單行省略）→ 作者（body-sm ink-muted）→ 評價 Tag（＋棄讀 Tag）。

### 書封（有封面圖就用圖，沒有就用這個）
- `aspect-ratio: 2/3`、radius-lg、1px border-subtle、padding 16。
- 背景是材質色之一：oat、khaki、wood、concrete、dusty-blue、dusty-rose（**不要用 brick**），用書的 id hash 固定挑一個。
- 左側 8px 書背條 `rgba(43,42,38,.08)`。
- 書名直排：`writing-mode: vertical-rl`、宋體 600 24/32、字距 .08em、ink 色，靠右上。
- 材質色上只能放 ≥24px 的 ink 字，不放小字。

### 評價對照（全站一致）

| 評價 | Tag tone | 顏色 token |
| --- | --- | --- |
| 超級喜歡 | brand | `--brand` |
| 喜歡 | navy | `--navy` |
| 沒想法 | neutral | `--ink-muted` |
| 不喜歡 | danger | `--danger` |
| 棄讀（狀態） | warning | `--warning` |

一定是「圓點 + 文字」，不能只靠顏色。

### 書櫃・手帳（`Shelf-Journal.dc.html`）

> 手帳已改成獨立頁面 `/journal` 的實體書樣式，視覺以 `DESIGN.md` §2.4 為準，下面是當初的設計稿規格。

- 頁首副標：`共 12 本・完讀 11・在讀 0・想讀 0`。
- **未讀書單**：h2 + 右側 body-sm 說明；沒資料時，bordered 容器裡放 EmptyState（inbox icon，「還沒有想讀的書」「在推薦頁按「加入想讀」，推薦分數和理由會一起存下來。」）。
- **閱讀手帳**：h2 + 說明，右邊 Tabs「手帳 / 清單」（切換兩種視圖，可以用 query string 或 state）。
- 手帳本體：一個 bordered 容器，`grid-template-columns: repeat(auto-fit, minmax(380px, 1fr))`，左頁右邊有 1px 分隔線；每頁 padding 24、每筆間距 24、筆與筆之間 1px 分隔線。
- 每一筆：56×84 小書封（材質色＋書背條，不放字）| 書名 h3 + 右側日期（data, ink-subtle）、作者、評價 Tag。
  - 有畫線句：overline「UNDERLINED」+ 句子用 `background: var(--brand-subtle)` 當螢光筆（`box-decoration-break: clone`）。
  - 沒畫線句：body-sm ink-subtle「還沒畫下代表這本書的句子」。
  - 心得：body，`max-width: 36em`。
  - 缺欄位提示列：body-sm ink-subtle「還沒寫下「為什麼想讀」「一句話說明」「推薦給」」+ ghost sm 按鈕「補上筆記」。
- 頁碼（data, ink-subtle），下方置中翻頁：ghost「上一頁」、`1 / 3`、secondary「下一頁」。一個跨頁放 4 本，從最早讀的開始。

### 書櫃・清單（`Shelf-List.dc.html`）
- 篩選列（flex-wrap）：TextField「搜尋」（書名或作者，`flex: 2 1 280px`）、Select「狀態」「評價」「排序」（各 `flex: 1 1 160px`）。排序選項：完讀日期、新增時間、書名、評價高到低。
- Table 欄位：書名、作者、評價、狀態、日期（mono 靠右）。外面包 `overflow-x: auto`，表格 `min-width: 720px`。
- 沒結果：EmptyState「找不到符合的書」「換個關鍵字，或把篩選條件放寬一點試試看。」（不放按鈕）。
- 底部：`顯示 N 本，共 12 本`。

### 我的閱讀（`Me.dc.html`）
- 頁首：overline「MY READING」+「我的閱讀」+「2026 年已完讀 11 本」，沒有右側按鈕。
- **總覽**：6 張 Card（sm）`repeat(auto-fit, minmax(150px, 1fr))`，間距 12：數字用 h1 宋體 + body-sm 標籤（全部、完讀、在讀、想讀、棄讀、已評價）。
- **評價分布** Card：12px 高的分段條（段間 2px、radius-sm），順序與顏色：超級喜歡 `brand` → 喜歡 `navy` → 沒想法 `material-khaki` → 不喜歡 `material-dusty-rose`；下方圖例：10px 色塊 + 名稱 + 數字（mono）。分段條要有 `role="img"` 和完整的 `aria-label`。
- **資料與設定**：一個 bordered 清單，每列 padding 12/16、列間 1px 分隔線，左邊 h3 + body-sm 說明，右邊控制項：
  - 夜晚模式 → Switch「深色主題」（切換 `data-theme`）
  - 補資料 → 已完成時顯示 brand dot Tag「已完成」，未完成時改成按鈕
  - 匯入 → secondary「選擇檔案」
  - 匯出 JSON 備份 → secondary + download icon「匯出 JSON」
  - 登出 → ghost「登出」，說明「登出後，這台裝置需要重新輸入密碼。」

## 5. 建議實作順序

1. tokens CSS + 字體 + 主題切換
2. 基礎元件（Button、Tag、Card、Tabs、TextField、Select、Switch、Table、EmptyState）
3. 共用版面（側欄 + 主內容 + 頁首）
4. 書封 fallback 元件
5. 推薦頁 → 書櫃手帳 → 書櫃清單 → 我的
6. 檢查：深色主題、手機寬度（側欄換到上方、表格可橫向捲動）、鍵盤 focus（2px brand outline + 2px offset）、文字對比

## 6. 不要做的事

- 不加漸層、陰影卡片、pill 形按鈕或 tag、emoji 當 icon、左側粗色條。
- 不自己調新顏色；需要新色先回 design system 加 token。
- 不改資料模型、API 或推薦演算法。
