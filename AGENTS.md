<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 設計系統

本專案 UI 的唯一依據有兩份，寫任何畫面、元件、樣式前都先讀：

- `DESIGN.md` — 設計語彙與規則（顏色、字級、間距、元件原則、禁止事項）。
- `design/HANDOFF.md` — 實作規格（token 對照表、版面骨架、各頁結構、建置順序）。
  `design/shushu/bundle.css` 是元件樣式的原始定義，`design/*.dc.html` 是四張設計稿。

需要新的顏色、字級或間距時，先改 `DESIGN.md` 與 `app/tokens.css`，再改元件——不要在元件裡寫死值。
