"use client";

// 手帳檢視：兩頁一個跨頁，翻頁時那張紙會沿著書脊 3D 翻過去。
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Book } from "@/lib/types";
import JournalEntry from "./JournalEntry";

/** 一頁最多放幾本書。 */
const PER_PAGE = 2;
/**
 * 一頁大概寫得下多少字（含封面、日期那排佔掉的位置換算成的字數）。
 * 寫很多的書會自己佔一頁，剩下的交給 useFitText 把字縮到剛好。
 */
const PAGE_BUDGET = 560;
/** 一本書的封面、書名、日期那一排，大約佔掉這麼多字的高度。 */
const ENTRY_HEAD = 110;
/** 翻頁動畫長度，要跟 globals.css 的 j-leaf 動畫一致。 */
const FLIP_MS = 620;
/** 字最小只縮到原本的幾成；再多就只能像寫到頁尾一樣被切掉。 */
const MIN_FIT = 0.56;
/** 找字級時二分幾次；次數越多越貼近頁尾。 */
const FIT_STEPS = 7;

type Turn = "next" | "prev";

/** 這本書大約要寫多少字。 */
function weigh(b: Book): number {
  const text = b.highlight.length + b.why_read.length + b.one_line.length + b.recommend_to.length + b.note.length;
  return ENTRY_HEAD + text;
}

/** 把書分頁：一頁最多兩本，心得寫很多的書就讓它自己佔一頁。 */
function paginate(books: Book[]): Book[][] {
  const out: Book[][] = [];
  let page: Book[] = [];
  let used = 0;
  for (const b of books) {
    const w = weigh(b);
    if (page.length && (page.length >= PER_PAGE || used + w > PAGE_BUDGET)) {
      out.push(page);
      page = [];
      used = 0;
    }
    page.push(b);
    used += w;
  }
  if (page.length) out.push(page);
  return out.length ? out : [[]];
}

/**
 * 手帳的頁面高度是固定的，寫不完不會把紙撐長，而是把字寫小一點塞進去。
 * 這裡量 .j-entries 有沒有超出頁面，再二分找出塞得下的最大 --fit（整頁字級與間距的倍率）。
 */
function useFitText(list: Book[] | null) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    const fits = (scale: number) => {
      el.style.setProperty("--fit", scale.toFixed(3));
      return el.scrollHeight <= el.clientHeight + 1;
    };
    const fit = () => {
      if (!live) return;
      if (!fits(1)) {
        // 二分找「塞得下的最大字級」：lo 一定塞得下（最小值除外），hi 一定塞不下
        let lo = MIN_FIT;
        let hi = 1;
        for (let i = 0; i < FIT_STEPS; i++) {
          const mid = (lo + hi) / 2;
          if (fits(mid)) lo = mid;
          else hi = mid;
        }
        fits(lo);
      }
      // 縮到最小還是寫不完，就讓頁尾淡出，提示下面還有字
      el.classList.toggle("clipped", el.scrollHeight > el.clientHeight + 1);
    };
    fit();
    // 版面寬度變了要重算；手寫字型晚一點才載入，載完也要再量一次
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [list]);
  return ref;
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
  const entries = useFitText(list);
  if (!list) return <div className={`j-page j-${side} blank`} aria-hidden />;
  return (
    <div className={`j-page j-${side}`}>
      <div className="j-entries" ref={entries}>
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
  // 固定住每頁的內容，翻頁重繪時才不會重新量一次字級
  const pages = useMemo(() => paginate(books), [books]);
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
  // 用函式而不是內層元件，元件型別才不會每次 render 都換掉、把量好的字級重算一遍
  const page = (index: number, side: "l" | "r") => <JournalPage index={index} side={side} pages={pages} onOpen={onOpen} />;

  return (
    <div className="journal">
      <div className={"j-book" + (single ? " single" : "")}>
        {page(baseLeft, "l")}
        {!single && page(baseRight, "r")}

        {turning && (
          <div className={`j-leaf ${turning}` + (single ? " single" : "")} aria-hidden>
            <div className="j-face front">{page(leafFront, turning === "next" && !single ? "r" : "l")}</div>
            <div className="j-face back">{page(leafBack, turning === "next" ? "l" : "r")}</div>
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
