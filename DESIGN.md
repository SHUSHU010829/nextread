# DESIGN.md — SHUSHU Design System

> 這份文件是本專案 UI 的唯一依據。寫任何畫面、元件、樣式前先讀這份；需要新的顏色、字級或間距時，**先改 design system，再改程式碼**，不要在元件裡自己發明值。
>
> 來源：SHUSHU Design System v0.3（2026-12-11）

---

## 1. 一句話

溫暖、安靜、有留白。像一間文青風的住宅或咖啡廳：**奶油白牆、淺色原木、暖灰布面、藤編與棉麻，局部露出清水模或紅磚**。光線柔和，東西不多，每一樣都有質感。

### 設計原則

1. **溫暖但克制**：底色全部偏暖（奶油、燕麥、暖灰），文字用暖炭黑。不用純黑 `#000`、純白 `#fff`、冷灰。
2. **綠是唯一主角**：`brand` 鼠尾草綠只用在最重要的一兩處（主要按鈕、選取、連結、focus）。`navy` 是配角，材質色是背景裡的家具。
3. **低飽和**：所有顏色都像加了一點灰。**禁止**鮮豔色、漸層、霓虹、發光、玻璃擬態。
4. **留白是設計的一部分**：寧可少放一點東西、多留一點空間。
5. **淺色優先，深色同等完整**：深色主題是「夜晚開著暖燈的木頭房間」，不是冷黑。兩個主題都要過對比度。
6. **中文是一等公民**：字級、行高、字距以繁體中文閱讀舒適為準。

---

## 2. 色彩 Tokens

CSS 變數名 = token 名（`var(--bg-surface)`）。**元件裡不准寫死 hex。**

### 2.1 背景、線、文字

| Token | Light | Dark | 用途 |
| --- | --- | --- | --- |
| `bg-canvas` | `#f5f1e8` | `#1b1a17` | 頁面最底層：奶油白 |
| `bg-surface` | `#fbf9f4` | `#23221e` | 卡片、面板、輸入框、彈窗底色 |
| `bg-sunken` | `#ebe5d8` | `#151412` | 燕麥色凹陷區：程式碼區塊、表頭、側欄、hover 列 |
| `border-subtle` | `#ddd5c5` | `#34322d` | 裝飾性細線：卡片外框、分隔線、表格格線 |
| `border-control` | `#8f877b` | `#716b61` | 控制項邊框（input、checkbox、select），對底色 ≥ 3:1 |
| `ink` | `#2b2a26` | `#ede8de` | 主要文字、標題 |
| `ink-muted` | `#5c5850` | `#b5aea2` | 次要文字、說明、label（≥ 5.6:1） |
| `ink-subtle` | `#6b665d` | `#958e82` | 時間戳、placeholder、metadata；最小 12px（≥ 4.5:1） |

### 2.2 主色、輔色、狀態

| Token | Light | Dark | 用途 |
| --- | --- | --- | --- |
| `brand` | `#4a6b4f` | `#9cbf9a` | 鼠尾草綠：主要按鈕、連結、選取、focus、成功 |
| `brand-hover` | `#3c5841` | `#b3d1b0` | brand 的 hover / pressed |
| `brand-subtle` | `#e1e9db` | `#273325` | 淡綠底：選取列、成功提示背景 |
| `on-brand` | `#fbf9f4` | `#16201a` | brand（及 danger）實色上的文字 / icon |
| `focus-ring` | = `brand` | = `brand` | 2px 實線 + 2px offset |
| `navy` | `#34465f` | `#a3b6d1` | 輔色：次要強調、資訊提示、外部連結、圖表第二序列 |
| `navy-subtle` | `#e1e6ed` | `#1f2632` | 資訊提示框背景 |
| `danger` | `#a8352a` | `#e8907f` | 錯誤、破壞性動作 |
| `danger-subtle` | `#f6e3dd` | `#33201b` | 錯誤提示框背景 |
| `warning` | `#85590f` | `#d9b064` | 警告、待處理（文字或 icon 色） |
| `warning-subtle` | `#f3e8d2` | `#30271a` | 警告提示框背景 |

### 2.3 材質色（只當裝飾）

| Token | Light | Dark | 意象 |
| --- | --- | --- | --- |
| `material-oat` | `#dccfb6` | `#4a4336` | 燕麥、亞麻 |
| `material-khaki` | `#b5a684` | `#7d7259` | 卡其、藤編 |
| `material-wood` | `#c7a47c` | `#9a7b57` | 淺原木 |
| `material-concrete` | `#a9a59d` | `#6e6b65` | 清水模 |
| `material-brick` | `#b5684e` | `#a8624b` | 紅磚（點綴，**不是錯誤色**） |
| `material-dusty-blue` | `#9aa9b6` | `#5f6e7c` | 莫蘭迪霧藍 |
| `material-dusty-rose` | `#c9aaa2` | `#866c66` | 莫蘭迪乾燥玫瑰 |
| `cover-spine` | `rgba(43,42,38,.08)` | `rgba(237,232,222,.08)` | 書封左側書背條，壓在材質色上的一層薄影 |

### 2.4 手帳材質（只給閱讀手帳）

閱讀手帳要像一本攤開的布面精裝手帳：書衣、紙的厚度、書溝的陰影、紙膠帶、螢光筆、手寫字。
這幾個 token 只在 `.j-*` 裡用，其他畫面不准用。漸層與陰影的禁令在這裡例外，只用來表現紙的弧度與厚度。

| Token | Light | Dark | 用途 |
| --- | --- | --- | --- |
| `paper` | `#fbf6ea` | `#2b2822` | 手帳紙張底色（奶油色道林紙） |
| `paper-dot` | `#d9cfba` | `#423d33` | 紙上印的點格 |
| `paper-edge` | `#cfc3aa` | `#4a4438` | 頁緣那疊紙的線、折角的背面 |
| `paper-shade` | `74 56 32` | `8 6 3` | 紙彎下去的陰影；只寫 RGB，用 `rgb(var(--paper-shade) / .2)` 配透明度 |
| `ink-pen` | `#2a3040` | `#e6dfd0` | 寫在紙上的鋼筆字 |
| `ink-pen-blend` | `multiply` | `screen` | 墨水怎麼吃進紙裡，讓紙紋從筆畫透出來 |
| `book-cloth` | `#a58f70` | `#5a4a37` | 布面書衣 |
| `marker` | `#f0dc92` | `#6a5a2a` | 螢光筆（畫線句） |
| `marker-alt` | `#e8c3b8` | `#6b4a40` | 第二支螢光筆 |
| `crayon` | `#e9bd3c` | `#c79a2e` | 色鉛筆（超級喜歡的星星） |

字體 `font-hand`（Caveat + 芫荽 Iansui）同樣只給手帳。

**紙的素材圖。** 手帳紙面不是純色，是素材圖鋪出來的（`public/textures/`，512×512 無縫接圖）。

| Token | Light | Dark | 用途 |
| --- | --- | --- | --- |
| `paper-texture` | `url("/textures/paper.webp")` | `url("/textures/paper-dark.webp")` | 紙的素材圖 |
| `paper-texture-size` | `256px` | 同左 | 一塊材質鋪多大 |
| `book-cloth-texture` | `url("/textures/cloth.webp")` | 同左 | 書衣的織紋（256×256），固定用 multiply |
| `paper-texture-blend` | `multiply` | `screen` | 素材圖和 `paper` 怎麼混 |

規則：

- **素材圖只帶明暗，不帶顏色。** 一律存灰階，顏色由 `--paper` 透過 `background-blend-mode` 混出來。帶顏色的素材圖會把 `--paper` 染掉。
- **淺色是亮紋 ×multiply，深色是暗紋 ＋screen。** 同一張紋路在深色底上用 multiply 會完全看不見（暗處沒對比），所以 `paper-dark.webp` 是把 `paper.webp` 明暗反過來、振幅壓到 0–18 的版本，用 screen 疊成「暗紙上的提亮」。深色不要改用 soft-light，那會把整頁洗成灰色。
- **要能無縫接圖**（上下左右接得起來），因為它是 `repeat` 鋪滿整頁的。接不起來的圖會看到一條一條的接縫。
- **明暗幅度壓在 10% 以內**（淺色這張是 236–255）。紙紋是手感不是花紋，壓過頭字就不好讀。
- 換紙就覆蓋這兩個檔，元件和 token 都不用動；深色版可以從淺色版直接算出來。單檔控制在 ~30 KB 以內。

**版面規則：**

- **不加框。** 一本書就是貼在紙上的封面加上繞著它寫的字，不要卡片、外框、表單式的欄位標籤。
- **不整齊但固定。** 歪斜角度與膠帶顏色由書的 id 雜湊決定，封面左右輪流貼；重新整理不能變。歪斜文字 ≤ 0.2°、封面 ≤ 3.5°。
- **字踩在點格上。** `--line` 同時是行高和點距，手帳裡的垂直間距只用它的整數倍；字縮小時點格一起縮。
- **字是墨水。** 文字套 `#j-ink` 濾鏡（邊緣暈開不到 1px、濃淡微微不均）。紋理只能輕，不能吃掉筆畫；封面與膠帶不套。
- **評價只標特別的。** 超級喜歡在書名旁畫一顆星（色鉛筆塗、鋼筆勾邊，三種畫法由 id 決定），不喜歡與棄讀蓋文字印章，喜歡與沒想法不標。
- **沒寫的不提醒。** 空白欄位直接不出現，手帳上只有寫下來的東西；要補就點書名。
- **紙是軟的。** 翻頁用 `lib/page-curl.ts` 沿著斜摺線把紙切片、用彈性與重量推動：被抓的角先翹起，書脊最後才躺平。不要整塊硬板旋轉，也不要用固定的 keyframe。
- 頁碼是印上去的，用 mono，不用手寫體。
- `prefers-reduced-motion` 時直接換頁，不播翻頁。

### 2.5 用色規則

- **比例**：底色與留白約 80%、文字 15%、`brand` / `navy` / 材質色合計 5%。
- 材質色只用在插畫、封面、作品卡封面底、分類色、圖表序列。**不放小字**；只可放 24px 以上、`ink` 色的大標題。
- 材質色一個畫面最多 2–3 種；`material-brick` 一個畫面最多一處。
  - **例外：書封 fallback。**書格一次會出現十幾本書，每本用 id 雜湊挑一個材質色（六色，不含 brick），
    所以一個畫面會同時出現六種。這是 `design/HANDOFF.md` §4「書封」指定的做法，設計稿 `Main.dc.html` 也是這樣。
- `danger` 與 `brand` 明度接近 → **狀態一定搭配 icon 或文字**（「失敗」「已完成」），不能只靠紅綠。
- 狀態提示框 = `*-subtle` 背景 + 對應色 icon 與標題 + `ink` 內文。**不用左側粗色條。**
- 圖表序列順序：`brand` → `navy` → `material-khaki` → `material-dusty-rose` → `material-dusty-blue` → `material-concrete`。
- 照片可疊一層 `rgba(245, 241, 232, 0.08)` 奶油色濾鏡，讓它融入底色。

---

## 3. 字體

| 變數 | 字族 | 用在 |
| --- | --- | --- |
| `--font-serif` | `"Noto Serif TC", "Songti TC", Georgia, serif` | `display`、`h1`、`h2` |
| `--font-sans` | `"Noto Sans TC", system-ui, -apple-system, "PingFang TC", sans-serif` | 介面與內文（預設） |
| `--font-mono` | `"IBM Plex Mono", "Noto Sans TC", ui-monospace, Menlo, monospace` | 程式碼、金額、數字、ID、時間 |

### 字級

| Style | 字族 | Size / Line-height | Weight | Letter-spacing | 用途 |
| --- | --- | --- | --- | --- | --- |
| `display` | serif | 44 / 56 | 600 | 0.02em | 首頁 hero，每頁最多一次 |
| `h1` | serif | 30 / 42 | 600 | 0.02em | 頁面標題 |
| `h2` | serif | 22 / 32 | 600 | 0.02em | 區塊標題 |
| `h3` | sans | 17 / 26 | 500 | — | 卡片、彈窗、表單群組標題 |
| `body` | sans | 15 / 26 | 400 | 0.02em | 預設內文 |
| `body-sm` | sans | 13 / 21 | 400 | 0.02em | 表格、側欄、密集介面 |
| `label` | sans | 13 / 20 | 500 | 0.02em | 表單 label、按鈕、tab |
| `code` | mono | 13 / 20 | 400 | — | 程式碼、指令、檔名、API 路徑 |
| `data` | mono | 14 / 20 | 500 | — | 金額、數量、ID、時間（`tabular-nums`） |
| `overline` | mono | 11 / 16 | 500 | 0.12em | 英文小標籤，全大寫，`ink-muted` |

### 字體規則

- 宋體**只用在標題**，不用在按鈕、表單、表格。
- **不使用 700 以上的字重。**
- 段落最大寬度 `max-width: 36em`（約 36 個中文字）。
- 金額、數量、ID、時間一律 `data` 樣式；表格數字欄**靠右**。
- `overline` 只放英文（`NOW READING`、`LAST COMMIT`）。

---

## 4. 間距、圓角、陰影、版面

### 間距（4px 格線）

| Token | 值 | 常見用途 |
| --- | --- | --- |
| `space-1` | 4px | icon 與文字、tag 內距 |
| `space-2` | 8px | 相關元素、按鈕垂直內距 |
| `space-3` | 12px | 輸入框 / 按鈕水平內距、表格儲存格 |
| `space-4` | 16px | 密集卡片內距、表單欄位之間 |
| `space-6` | 24px | 標準卡片內距、群組之間 |
| `space-8` | 32px | 區塊之間（最少） |
| `space-12` | 48px | 頁面大區塊之間 |
| `space-16` | 64px | 頁面上下留白、hero 前後 |

**只用上表的值**（Tailwind：`1 2 3 4 6 8 12 16`），不要用 5、7、10 這類。

### 圓角（小而克制）

| Token | 值 | 用在 |
| --- | --- | --- |
| `radius-sm` | 2px | tag、checkbox、inline code、tooltip、選單選項 |
| `radius-md` | 4px | 按鈕、輸入框、select、dropdown、Alert（**預設**） |
| `radius-lg` | 6px | 卡片、面板、modal、作品縮圖（**最大值**） |
| `radius-full` | 9999px | 只給頭像、狀態圓點、switch 軌道 |

**禁止** pill 形按鈕或 tag，**禁止** 8px 以上的圓角。

### 陰影

| Token | Light | Dark | 用在 |
| --- | --- | --- | --- |
| `shadow-sm` | `0 1px 2px rgba(74,62,44,.06)` | `0 1px 2px rgba(0,0,0,.4)` | 少數需要浮起的卡片 |
| `shadow-lg` | `0 10px 30px rgba(74,62,44,.12)` | `0 10px 30px rgba(0,0,0,.5)` | dropdown、popover、modal |

卡片**預設不加陰影**，用 `border-subtle` 就好。

### 版面

- 控制項高度：`sm` 28px · `md` 36px（預設）· `lg` 44px（觸控目標至少 44px）。
- 內容最大寬度：閱讀型 680px · 工具 / 後台型 1200px · 後台側欄 240px。
- 斷點：640 / 768 / 1024 / 1280（同 Tailwind 預設）。

---

## 5. 動態

- 時長：微互動 `150ms`、展開 / 浮層 `240ms`。
- 緩動：`cubic-bezier(0.25, 0.1, 0.25, 1)`。
- 只做位移 ≤ 8px 與透明度。**禁止**彈跳、發光、glitch、scale 放大。
- `prefers-reduced-motion: reduce` → 關閉位移，只保留透明度（或完全不動）。

---

## 6. 圖示與圖像

- 使用 **Lucide**（`lucide-react`），`strokeWidth={1.5}`，尺寸 16（密集）/ 20（預設），顏色跟隨文字、預設 `ink-muted`。
- 只有 icon 的按鈕必須有 `aria-label` + tooltip。
- **不用 emoji** 當 icon 或裝飾。
- 插畫：材質色平面色塊、簡單幾何，不用描邊卡通角色。
- 目前沒有 logo：品牌名用宋體 `h2` 或 `display` 樣式的文字「SHUSHU」。

---

## 7. 內容與語氣

- 介面預設 **繁體中文（台灣用語）**；技術名詞保留英文（API、commit、token）。
- 中英文、中文與數字之間**加半形空格**：`上傳 3 個檔案`、`使用 Supabase 儲存`。
- 語氣溫和、簡短，像朋友留的便條：「已經存好了」「這裡還沒有東西，先寫第一筆吧」。不浮誇、不連發驚嘆號。
- 按鈕用動詞開頭、2–6 字：「新增筆記」「匯出 CSV」「刪除」。
- 破壞性動作明說後果：「刪除後就找不回來了」。
- 錯誤訊息 = 發生什麼 + 怎麼辦：「連不上伺服器，晚點再試一次。」「請輸入 8 碼統一編號」（不要只寫「格式錯誤」）。
- 格式：金額 `NT$ 1,280` · 時間 24 小時制 `14:05` · 日期 `2026-12-11` 或 `12 月 11 日` · 千分位逗號。

---

## 8. 元件規格

照以下規格用 Tailwind 或自己的 React 元件實作即可；class 名與 token 對應。

### Button
- `primary`：`brand` 實心 + `on-brand` 字，**每個畫面最多一個**。
- `secondary`（預設）：`bg-surface` + `border-control` 邊框 + `ink` 字；hover `bg-sunken`。
- `ghost`：無底無框、`ink-muted` 字；hover `bg-sunken` + `ink`。用在工具列、表格列內操作。
- `danger`：`danger` 實心，**只在確認對話框**用；列表中改用 ghost + 文字說明。
- 尺寸 sm 28 / md 36 / lg 44；水平內距 12 / 16 / 24；`label` 字級（lg 用 15px）；`radius-md`。
- icon 放文字前，間距 8px。disabled：`opacity: .45`、`cursor: not-allowed`。

### TextField / Textarea
- 一定有 `label`（`label` 字級、`ink`）；`placeholder` 只放範例，不取代 label。
- 輸入框：高 36、`bg-surface`、1px `border-control`、`radius-md`、水平內距 12、15px 字。
- `hint`：`body-sm` + `ink-subtle`。有 error 時取代 hint：`danger` 色 + icon，邊框變 `danger`，`aria-invalid="true"`。
- textarea 最小高 96px，可垂直拉伸。label / 輸入框 / hint 間距 4px。

### Select（自訂下拉）
- 觸發按鈕外觀同輸入框；展開時邊框 `brand`、chevron 轉 180°。未選顯示 placeholder（預設「請選擇…」，`ink-subtle`）。
- 選單：`bg-surface` + 1px `border-subtle` + `radius-md` + `shadow-lg`，距觸發 4px，最高 280px 後捲動，內距 4px。
- 選項：hover / 鍵盤目前項 `bg-sunken`；已選項文字 `brand` + 左側勾；可帶 `description`（第二行 `body-sm` `ink-subtle`）與 `meta`（右側 mono 數字）。
- 淡入 + 下移 4px（150ms）。鍵盤：↑↓ 移動、Enter / Space 選、Esc 關、Tab 離開；點外面關閉。
- 選項 < 5 且要一眼看完 → 改用 radio 或 Tabs。行動裝置超長清單可用原生 `<select>`。

### Choice（表單單選）
- 2–5 個選項、要「填一個答案」時用（狀態、評價）。切換檢視或篩選才用 Tabs，兩者不混用。
- 每個選項一格：高 36、`border-control`、`radius-md`、`label` 字級、`ink-muted`，前面 12px 圓點；格子間距 8，放不下就換行。
- 選中：`brand-subtle` 底 + `brand` 外框與文字 + 實心圓點，不只靠顏色。用原生 radio，方向鍵可以切換。

### DateField（日期）
- 不用瀏覽器內建的日期選擇器。欄位外觀同輸入框，日期用 `data` 樣式（`2026-12-11`），右側 16px 月曆 icon；展開時邊框 `brand`。
- 月曆：浮層樣式同 Select 選單，寬 288、每格高 36、從星期日開始、固定六週。選中 `brand` 實心，今天 `border-control` 外框，其他月份 `ink-subtle`。
- 點標題的年月可以改成選月份，箭頭變成換年。底部「清除」「今天」用 ghost 按鈕。
- 鍵盤：方向鍵移動、PageUp / PageDown 換月、Enter 選、Esc 只關月曆。

### 編輯視窗
- 關閉是右上角的 X，標題列黏在上緣；底部只有「刪除」與「儲存」。
- 書名、作者、簡介等書籍資料放同一塊，編輯時預設收成一行（封面、書名、作者），新增時攤開。
- 引導問題只當提示，放在輸入框底下（`body-sm` + `ink-subtle`），不做成欄位。

### Checkbox
- 18×18、`radius-sm`、`border-control`；勾選時 `brand` 底 + `on-brand` 勾。
- label 用肯定句（「寄送每週摘要」）。需要按「儲存」才生效的設定用 Checkbox。

### Switch
- 軌道 36×20、`radius-full`；關閉 `border-control`，開啟 `brand`；圓鈕 16px `bg-surface`。
- **立即生效**的設定才用 Switch。label 描述開啟時的狀態（「深色模式」）。

### Tag（純文字標籤）
- 預設樣式 `# 文字`：**沒有背景、沒有外框**。`#` 用 mono + `ink-subtle`，文字 `body-sm` + `ink-muted`。
- `dot` 樣式：表格 / 列表裡的狀態，前面 6px 圓點，不用 `#`。
- tone：`neutral`（分類）· `brand`（完成、成功）· `navy`（資訊、進行中）· `warning`（待處理）· `danger`（失敗、逾期）。有 tone 時 `#` / 圓點與文字一起變色。
- 1–4 字，不加標點；多個標籤橫排間距 12px；可點的標籤 hover 加底線。

### Alert
- 背景：info `navy-subtle` · success `brand-subtle` · warning `warning-subtle` · danger `danger-subtle`。
- icon + 標題用對應色（標題 15/24 500），內文 `body-sm` + `ink`；`radius-md`；內距 12 / 16。
- 標題一句話說發生什麼，內文說怎麼辦。`danger` 用 `role="alert"`，其他 `role="status"`。
- 一個區塊最多一個 Alert；短暫回饋（「已儲存」）用 toast。

### Card
- `bg-surface` + 1px `border-subtle` + `radius-lg`，內距 24（`sm` 為 16），**無陰影**。
- 標題 `h3`；說明 `body-sm` + `ink-muted`；footer 放按鈕、靠右、上方一條 `border-subtle`。
- **不要卡片裡再包卡片。**

### ProjectCard（作品卡）
- 封面 16:10。有截圖用圖片；沒有就用 `material-*` 當底，左下角放宋體作品名（24/32 600、`ink`）。
- 下方內距 16：標題、說明、Tag 列。
- 同一列最多 3 種材質色；`brick` 一頁最多一張。可點時 hover 外框加深為 `border-control`。

### Tabs
- 底線式（不用膠囊、卡片式）：選中 `ink` 字 + 2px `brand` 底線；未選 `ink-muted`。
- `label` 字級、分頁間距 24px、容器底部一條 `border-subtle`。2–6 個分頁，標籤 2–4 字。
- 切換內容不換網址時才用 Tabs。

### Table
- 外框 `border-subtle` + `radius-lg`，`bg-surface`；表頭 `bg-sunken` + `ink-muted` 500。
- 列高 40px、儲存格水平內距 12、`body-sm`；只用細線，**不做斑馬紋**。
- hover 列 `bg-sunken`；選取列 `brand-subtle`。
- 金額 / 數量欄：`data` 樣式 + 靠右；日期與 ID 可靠左。狀態欄放 `dot` Tag。

### EmptyState
- 置中：20px Lucide icon（`ink-subtle`）→ `h3` 標題 → `body` + `ink-muted` 說明（max 28em）→ 最多一個主要動作。
- 上下內距 48px。搜尋無結果時不放主要動作，改給調整建議。

### 尚未定義（需要時先補進 design system）
Dialog、Toast、Dropdown menu、Avatar、Pagination、Tooltip、Logo、材質紋理背景。

---

## 9. 實作

### 9.1 `tokens.css`

```css
:root,
[data-theme="light"] {
  color-scheme: light;
  --bg-canvas: #f5f1e8;
  --bg-surface: #fbf9f4;
  --bg-sunken: #ebe5d8;
  --border-subtle: #ddd5c5;
  --border-control: #8f877b;
  --ink: #2b2a26;
  --ink-muted: #5c5850;
  --ink-subtle: #6b665d;
  --brand: #4a6b4f;
  --brand-hover: #3c5841;
  --brand-subtle: #e1e9db;
  --on-brand: #fbf9f4;
  --focus-ring: var(--brand);
  --navy: #34465f;
  --navy-subtle: #e1e6ed;
  --danger: #a8352a;
  --danger-subtle: #f6e3dd;
  --warning: #85590f;
  --warning-subtle: #f3e8d2;
  --material-oat: #dccfb6;
  --material-khaki: #b5a684;
  --material-wood: #c7a47c;
  --material-concrete: #a9a59d;
  --material-brick: #b5684e;
  --material-dusty-blue: #9aa9b6;
  --material-dusty-rose: #c9aaa2;
  --cover-spine: rgba(43, 42, 38, 0.08);
  --shadow-sm: 0 1px 2px rgba(74, 62, 44, 0.06);
  --shadow-lg: 0 10px 30px rgba(74, 62, 44, 0.12);
}

[data-theme="dark"] {
  color-scheme: dark;
  --bg-canvas: #1b1a17;
  --bg-surface: #23221e;
  --bg-sunken: #151412;
  --border-subtle: #34322d;
  --border-control: #716b61;
  --ink: #ede8de;
  --ink-muted: #b5aea2;
  --ink-subtle: #958e82;
  --brand: #9cbf9a;
  --brand-hover: #b3d1b0;
  --brand-subtle: #273325;
  --on-brand: #16201a;
  --navy: #a3b6d1;
  --navy-subtle: #1f2632;
  --danger: #e8907f;
  --danger-subtle: #33201b;
  --warning: #d9b064;
  --warning-subtle: #30271a;
  --material-oat: #4a4336;
  --material-khaki: #7d7259;
  --material-wood: #9a7b57;
  --material-concrete: #6e6b65;
  --material-brick: #a8624b;
  --material-dusty-blue: #5f6e7c;
  --material-dusty-rose: #866c66;
  --cover-spine: rgba(237, 232, 222, 0.08);
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 10px 30px rgba(0, 0, 0, 0.5);
}

:root {
  --font-serif: "Noto Serif TC", "Songti TC", Georgia, serif;
  --font-sans: "Noto Sans TC", system-ui, -apple-system, "PingFang TC", sans-serif;
  --font-mono: "IBM Plex Mono", "Noto Sans TC", ui-monospace, Menlo, monospace;

  --space-1: 4px;  --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
  --space-6: 24px; --space-8: 32px;  --space-12: 48px; --space-16: 64px;

  --radius-sm: 2px; --radius-md: 4px; --radius-lg: 6px; --radius-full: 9999px;

  --duration-fast: 150ms;
  --duration-base: 240ms;
  --ease-soft: cubic-bezier(0.25, 0.1, 0.25, 1);
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--ink);
  font: 400 15px/26px var(--font-sans);
  letter-spacing: 0.02em;
  -webkit-font-smoothing: antialiased;
}

:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
```

### 9.2 Tailwind v4（`app/globals.css`）

```css
@import "tailwindcss";
@import "./tokens.css";

/* dark: 變體跟著 data-theme 走 */
@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));

@theme inline {
  /* 清掉 Tailwind 預設色票，只允許用 SHUSHU tokens */
  --color-*: initial;
  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-sunken: var(--bg-sunken);
  --color-subtle: var(--border-subtle);
  --color-control: var(--border-control);
  --color-ink: var(--ink);
  --color-ink-muted: var(--ink-muted);
  --color-ink-subtle: var(--ink-subtle);
  --color-brand: var(--brand);
  --color-brand-hover: var(--brand-hover);
  --color-brand-subtle: var(--brand-subtle);
  --color-on-brand: var(--on-brand);
  --color-navy: var(--navy);
  --color-navy-subtle: var(--navy-subtle);
  --color-danger: var(--danger);
  --color-danger-subtle: var(--danger-subtle);
  --color-warning: var(--warning);
  --color-warning-subtle: var(--warning-subtle);
  --color-oat: var(--material-oat);
  --color-khaki: var(--material-khaki);
  --color-wood: var(--material-wood);
  --color-concrete: var(--material-concrete);
  --color-brick: var(--material-brick);
  --color-dusty-blue: var(--material-dusty-blue);
  --color-dusty-rose: var(--material-dusty-rose);

  /* 與 tokens.css 同名，寫字面值避免 var() 自我參照 */
  --font-serif: "Noto Serif TC", "Songti TC", Georgia, serif;
  --font-sans: "Noto Sans TC", system-ui, -apple-system, "PingFang TC", sans-serif;
  --font-mono: "IBM Plex Mono", "Noto Sans TC", ui-monospace, Menlo, monospace;

  --radius-*: initial;
  --radius-sm: 2px;
  --radius-md: 4px;
  --radius-lg: 6px;
  --radius-full: 9999px;

  /* 陰影隨主題變，直接用 shadow-(--shadow-sm) / shadow-(--shadow-lg) */

  --ease-soft: cubic-bezier(0.25, 0.1, 0.25, 1);

  --text-display: 44px;  --text-display--line-height: 56px;
  --text-h1: 30px;       --text-h1--line-height: 42px;
  --text-h2: 22px;       --text-h2--line-height: 32px;
  --text-h3: 17px;       --text-h3--line-height: 26px;
  --text-body: 15px;     --text-body--line-height: 26px;
  --text-body-sm: 13px;  --text-body-sm--line-height: 21px;
  --text-label: 13px;    --text-label--line-height: 20px;
  --text-code: 13px;     --text-code--line-height: 20px;
  --text-data: 14px;     --text-data--line-height: 20px;
  --text-overline: 11px; --text-overline--line-height: 16px;
}
```

> Tailwind 預設 `--spacing` 為 4px 倍數，`p-4` = 16px = `space-4`，不用改；但**只用 `1 2 3 4 6 8 12 16`**。

Class 對照：

| Token | Tailwind |
| --- | --- |
| `bg-canvas` / `bg-surface` / `bg-sunken` | `bg-canvas` / `bg-surface` / `bg-sunken` |
| `border-subtle` / `border-control` | `border-subtle` / `border-control` |
| `ink` / `ink-muted` / `ink-subtle` | `text-ink` / `text-ink-muted` / `text-ink-subtle` |
| `brand` 系列 | `bg-brand` `hover:bg-brand-hover` `bg-brand-subtle` `text-on-brand` |
| `material-wood` 等 | `bg-wood` `bg-oat` `bg-brick` … |
| 字級 | `text-h1 font-serif font-semibold`、`text-body`、`text-data font-mono tabular-nums` |
| 圓角 | `rounded-sm` / `rounded-md` / `rounded-lg` |
| 陰影（浮層） | `shadow-(--shadow-lg)` |

常用組合：

```tsx
// Card
<div className="rounded-lg border border-subtle bg-surface p-6" />

// Primary button
<button className="inline-flex h-9 items-center gap-2 rounded-md bg-brand px-4 text-label font-medium text-on-brand transition-colors duration-150 ease-soft hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45" />

// Input
<input className="h-9 w-full rounded-md border border-control bg-surface px-3 text-body text-ink placeholder:text-ink-subtle aria-[invalid=true]:border-danger" />

// 頁面標題
<h1 className="font-serif text-h1 font-semibold tracking-[0.02em] text-ink" />

// 金額
<span className="font-mono text-data font-medium tabular-nums">NT$ 128,450</span>
```

### 9.3 Next.js 字體

```tsx
// app/layout.tsx
import { Noto_Serif_TC, Noto_Sans_TC, IBM_Plex_Mono } from "next/font/google";

const serif = Noto_Serif_TC({ weight: "600", subsets: ["latin"], variable: "--font-noto-serif", display: "swap" });
const sans = Noto_Sans_TC({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });
const mono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-plex-mono", display: "swap" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-TW" className={`${serif.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
```

用 `next/font` 時，把 `tokens.css` 與 `@theme inline` 裡 `--font-*` 的第一個字族換成對應變數，例如：
`--font-sans: var(--font-noto-sans), system-ui, -apple-system, "PingFang TC", sans-serif;`

純 HTML：

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600&family=Noto+Sans+TC:wght@400;500&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
```

### 9.4 主題切換

- `<html data-theme="light|dark">`；預設跟隨 `prefers-color-scheme`，使用者手動選擇後存 `localStorage`。
- 為避免閃爍，在 `<head>` 最前面放一段 inline script 先設好 `data-theme`（或使用 `next-themes`，`attribute="data-theme"`）。

```html
<script>
  (function () {
    try {
      var t = localStorage.getItem("theme");
      if (t !== "light" && t !== "dark") {
        t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      document.documentElement.dataset.theme = t;
    } catch (e) {}
  })();
</script>
```

---

## 10. 開發 / AI 檢查清單

送出任何 UI 改動前逐項確認：

- [ ] 沒有寫死 hex、`#000`、`#fff`、Tailwind 預設色（`gray-500`、`green-600`…）
- [ ] 一個畫面最多一個 primary button；`brand` 只出現在最重要的一兩處
- [ ] 沒有漸層、霓虹、發光、玻璃擬態、彈跳動畫
- [ ] 圓角只用 2 / 4 / 6px（圓形元素除外）；沒有 pill 按鈕或 tag
- [ ] 卡片沒有陰影（浮層才用 `shadow-lg`）；沒有卡片包卡片
- [ ] 宋體只出現在 `display` / `h1` / `h2`；沒有 700 以上字重
- [ ] 金額、數字、ID、時間用 mono + `tabular-nums`，表格數字欄靠右
- [ ] 狀態都有文字或 icon，不只靠顏色
- [ ] 材質色沒放小字；`brick` 一畫面最多一處
- [ ] 間距只用 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64
- [ ] 淺色、深色兩個主題都檢查過
- [ ] 所有互動元件有 `:focus-visible` 外框；icon-only 按鈕有 `aria-label`
- [ ] 有尊重 `prefers-reduced-motion`
- [ ] 文案是台灣繁中、中英 / 數字間有半形空格、按鈕動詞開頭、沒有 emoji
