<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 設計系統

`DESIGN.md` 是本專案 UI 的唯一依據。寫任何畫面、元件、樣式前先讀它。
需要新的顏色、字級或間距時，先改 `DESIGN.md` 與 `app/tokens.css`，再改元件——不要在元件裡寫死值。
