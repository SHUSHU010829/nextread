"use client";

// 手帳檢視：兩頁一個跨頁，翻頁時那張紙會沿著書脊 3D 翻過去。
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Book } from "@/lib/types";
import JournalEntry from "./JournalEntry";
import { NARROW, useMedia } from "./useMedia";

/** 一頁最多放幾本書（跨頁的紙比較大，手機單頁放少一點）。 */
const PER_PAGE = 3;
const PER_PAGE_NARROW = 2;
/**
 * 一頁大概寫得下多少字（含封面、日期那排佔掉的位置換算成的字數）。
 * 寫很多的書會自己佔一頁，剩下的交給 useFitText 把字縮到剛好。
 */
const PAGE_BUDGET = 740;
const PAGE_BUDGET_NARROW = 560;
/** 一本書的封面、書名、日期那一排，大約佔掉這麼多字的高度。 */
const ENTRY_HEAD = 110;
/** 翻頁動畫長度，要跟 globals.css 的 j-leaf 動畫一致。 */
const FLIP_MS = 620;
/** 放手後轉完（或彈回去）的長度，要跟 globals.css 的 .j-leaf.releasing 一致。 */
const RELEASE_MS = 240;
/** 滑超過這麼多像素才算在拖紙，不然就當成點一下。 */
const DRAG_SLOP = 6;
/** 放手時翻過這個比例就翻過去，否則彈回原頁。 */
const DRAG_COMMIT = 0.4;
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
function paginate(books: Book[], perPage: number, budget: number): Book[][] {
  const out: Book[][] = [];
  let page: Book[] = [];
  let used = 0;
  for (const b of books) {
    const w = weigh(b);
    if (page.length && (page.length >= perPage || used + w > budget)) {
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
  const single = useMedia(NARROW);
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  // 固定住每頁的內容，翻頁重繪時才不會重新量一次字級
  const pages = useMemo(
    () => paginate(books, single ? PER_PAGE_NARROW : PER_PAGE, single ? PAGE_BUDGET_NARROW : PAGE_BUDGET),
    [books, single],
  );
  // 單頁模式一張紙一頁，跨頁模式一張紙兩頁
  const sheets = single ? pages.length : Math.ceil(pages.length / 2);

  const [sheet, setSheet] = useState(0);
  const [turning, setTurning] = useState<Turn | null>(null);
  // 用手拖的翻頁：progress 0 是還沒翻、1 是翻完；releasing 是放手後自己轉完的那段
  const [drag, setDrag] = useState<{ dir: Turn; progress: number; releasing: boolean } | null>(null);
  const dragRef = useRef<{ dir: Turn; x0: number; span: number; id: number; moved: boolean; progress: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  // 篩選條件或版面寬度改變後，回到第一頁並取消進行中的翻頁
  useEffect(() => {
    stop();
    setTurning(null);
    setDrag(null);
    dragRef.current = null;
    setSheet(0);
  }, [books, single]);

  useEffect(() => stop, []);

  const go = useCallback(
    (dir: Turn) => {
      const target = sheet + (dir === "next" ? 1 : -1);
      if (turning || drag || target < 0 || target >= sheets) return;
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
    [drag, reduced, sheet, sheets, turning],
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

  /**
   * 用手把紙拉過去：按在右半邊往左拉就是下一頁，按在左半邊往右拉就是上一頁。
   * 拉到哪紙就轉到哪，放手時過半就翻過去，沒過就彈回原頁（點一下翻頁仍然可用）。
   */
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (turning || drag || reduced) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // 點書名是打開那本書，不是翻頁
    if ((e.target as HTMLElement).closest(".j-open")) return;
    const box = e.currentTarget.getBoundingClientRect();
    const dir: Turn = e.clientX - box.left > box.width / 2 ? "next" : "prev";
    const target = sheet + (dir === "next" ? 1 : -1);
    if (target < 0 || target >= sheets) return;
    dragRef.current = {
      dir,
      x0: e.clientX,
      span: single ? box.width : box.width / 2,
      id: e.pointerId,
      moved: false,
      progress: 0,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < DRAG_SLOP) return;
      d.moved = true;
      // 真的開始拉了才抓住指標：按下去就抓的話，click 會被轉到書本身，
      // 點擊翻頁的按鈕就收不到了。
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    // next 是往左拉、prev 是往右拉
    d.progress = Math.max(0, Math.min(1, (d.dir === "next" ? -dx : dx) / d.span));
    setDrag({ dir: d.dir, progress: d.progress, releasing: false });
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || e.pointerId !== d.id) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d.moved) return; // 沒拉動就是點一下，交給 .j-turn 的 onClick
    const commit = d.progress >= DRAG_COMMIT;
    setDrag({ dir: d.dir, progress: commit ? 1 : 0, releasing: true });
    stop();
    timer.current = setTimeout(() => {
      if (commit) setSheet((n) => n + (d.dir === "next" ? 1 : -1));
      setDrag(null);
      timer.current = null;
    }, RELEASE_MS);
  }

  if (!books.length) return null;

  // 這張紙現在的頁碼；單頁模式只有左頁
  const left = single ? sheet : sheet * 2;
  const right = single ? -1 : sheet * 2 + 1;

  /**
   * 翻頁時底下那層先換成「翻完以後會看到的那一頁」，上面那張紙的正面是翻走的頁、
   * 背面是翻出來的頁，轉到一半剛好交接。
   */
  // 點擊翻頁和拖曳翻頁用同一套頁碼
  const dir: Turn | null = turning ?? drag?.dir ?? null;
  const baseLeft = dir === "prev" ? left - (single ? 1 : 2) : left;
  const baseRight = dir === "next" ? (single ? -1 : right + 2) : right;
  const leafFront = dir === "next" && !single ? right : left;
  const leafBack = dir === "next" ? (single ? left + 1 : left + 2) : left - 1;
  const angle = drag ? drag.progress * 180 * (drag.dir === "next" ? -1 : 1) : 0;
  // 用函式而不是內層元件，元件型別才不會每次 render 都換掉、把量好的字級重算一遍
  const page = (index: number, side: "l" | "r") => <JournalPage index={index} side={side} pages={pages} onOpen={onOpen} />;

  return (
    <div className="journal">
      <div
        className={"j-book" + (single ? " single" : "") + (drag && !drag.releasing ? " grabbing" : "")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {page(baseLeft, "l")}
        {!single && page(baseRight, "r")}

        {dir && (
          <div
            className={
              `j-leaf ${dir}` +
              (single ? " single" : "") +
              (drag ? " dragging" : "") +
              (drag?.releasing ? " releasing" : "")
            }
            style={drag ? { transform: `rotateY(${angle}deg)` } : undefined}
            aria-hidden
          >
            <div className="j-face front">{page(leafFront, dir === "next" && !single ? "r" : "l")}</div>
            <div className="j-face back">{page(leafBack, dir === "next" ? "l" : "r")}</div>
          </div>
        )}

        {/* 翻頁也可以用點的：左頁的左半邊回上一頁，右頁的右半邊翻下一頁 */}
        {!dir && sheet > 0 && (
          <button className="j-turn prev" onClick={() => go("prev")} aria-label="上一頁" title="上一頁">
            <span aria-hidden>←</span>
          </button>
        )}
        {!dir && sheet < sheets - 1 && (
          <button className="j-turn next" onClick={() => go("next")} aria-label="下一頁" title="下一頁">
            <span aria-hidden>→</span>
          </button>
        )}
      </div>
    </div>
  );
}
