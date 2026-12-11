"use client";

// 手帳檢視：兩頁一個跨頁，翻頁時那張紙會沿著書脊 3D 翻過去。
import { useCallback, useEffect, useRef, useState } from "react";
import type { Book } from "@/lib/types";
import JournalEntry from "./JournalEntry";

/** 一頁放幾本書。 */
const PER_PAGE = 2;
/** 翻頁動畫長度，要跟 globals.css 的 j-leaf 動畫一致。 */
const FLIP_MS = 620;

type Turn = "next" | "prev";

function chunk(books: Book[], size: number): Book[][] {
  const out: Book[][] = [];
  for (let i = 0; i < books.length; i += size) out.push(books.slice(i, i + size));
  return out.length ? out : [[]];
}

/** 監看 media query（SSR 時一律回傳 false，掛載後才更新）。 */
function useMedia(query: string): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  return on;
}

function JournalPage({
  index,
  side,
  pages,
  onOpen,
}: {
  index: number;
  side: "l" | "r";
  pages: Book[][];
  onOpen: (b: Book) => void;
}) {
  const list = index >= 0 && index < pages.length ? pages[index] : null;
  if (!list) return <div className={`j-page j-${side} blank`} aria-hidden />;
  return (
    <div className={`j-page j-${side}`}>
      <div className="j-entries">
        {list.length ? (
          list.map((b) => <JournalEntry key={b.id} book={b} onOpen={onOpen} />)
        ) : (
          <p className="j-blank">這一頁還是空白的。</p>
        )}
      </div>
      <span className="j-folio">{index + 1}</span>
    </div>
  );
}

export default function Journal({ books, onOpen }: { books: Book[]; onOpen: (b: Book) => void }) {
  const single = useMedia("(max-width: 760px)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const pages = chunk(books, PER_PAGE);
  // 單頁模式一張紙一頁，跨頁模式一張紙兩頁
  const sheets = single ? pages.length : Math.ceil(pages.length / 2);

  const [sheet, setSheet] = useState(0);
  const [turning, setTurning] = useState<Turn | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  // 篩選條件或版面寬度改變後，回到第一頁並取消進行中的翻頁
  useEffect(() => {
    stop();
    setTurning(null);
    setSheet(0);
  }, [books, single]);

  useEffect(() => stop, []);

  const go = useCallback(
    (dir: Turn) => {
      const target = sheet + (dir === "next" ? 1 : -1);
      if (turning || target < 0 || target >= sheets) return;
      if (reduced) {
        setSheet(target);
        return;
      }
      setTurning(dir);
      timer.current = setTimeout(() => {
        setSheet(target);
        setTurning(null);
        timer.current = null;
      }, FLIP_MS);
    },
    [reduced, sheet, sheets, turning],
  );

  // 左右方向鍵翻頁（輸入中或有對話框開著時不攔）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      go(e.key === "ArrowRight" ? "next" : "prev");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (!books.length) return null;

  // 這張紙現在的頁碼；單頁模式只有左頁
  const left = single ? sheet : sheet * 2;
  const right = single ? -1 : sheet * 2 + 1;

  /**
   * 翻頁時底下那層先換成「翻完以後會看到的那一頁」，上面那張紙的正面是翻走的頁、
   * 背面是翻出來的頁，轉到一半剛好交接。
   */
  const baseLeft = turning === "prev" ? left - (single ? 1 : 2) : left;
  const baseRight = turning === "next" ? (single ? -1 : right + 2) : right;
  const leafFront = turning === "next" && !single ? right : left;
  const leafBack = turning === "next" ? (single ? left + 1 : left + 2) : left - 1;
  const Page = (p: { index: number; side: "l" | "r" }) => <JournalPage {...p} pages={pages} onOpen={onOpen} />;

  return (
    <div className="journal">
      <div className={"j-book" + (single ? " single" : "")}>
        <Page index={baseLeft} side="l" />
        {!single && <Page index={baseRight} side="r" />}

        {turning && (
          <div className={`j-leaf ${turning}` + (single ? " single" : "")} aria-hidden>
            <div className="j-face front">
              <Page index={leafFront} side={turning === "next" && !single ? "r" : "l"} />
            </div>
            <div className="j-face back">
              <Page index={leafBack} side={turning === "next" ? "l" : "r"} />
            </div>
          </div>
        )}
      </div>

      <div className="j-controls">
        <button className="btn small" onClick={() => go("prev")} disabled={sheet === 0 || !!turning}>
          ← 上一頁
        </button>
        <span className="muted">
          {single ? `第 ${sheet + 1} / ${sheets} 頁` : `第 ${sheet + 1} / ${sheets} 跨頁`} · 共 {books.length} 本
        </span>
        <button className="btn small" onClick={() => go("next")} disabled={sheet >= sheets - 1 || !!turning}>
          下一頁 →
        </button>
      </div>
    </div>
  );
}
