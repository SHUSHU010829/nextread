"use client";

// 手帳檢視：一本攤開的布面精裝本。兩頁一個跨頁，翻頁時那張紙會彎著翻過去（見 lib/page-curl.ts）。
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { curl, easeTurn, STRIPS } from "@/lib/page-curl";
import { formatDay } from "@/lib/shelf";
import type { Book } from "@/lib/types";
import JournalEntry from "./JournalEntry";
import { NARROW, useMedia } from "./useMedia";

/** 一頁最多放幾本書（跨頁的紙比較大，手機單頁放少一點）。 */
const PER_PAGE = 2;
const PER_PAGE_NARROW = 2;
/**
 * 一頁大概寫得下多少字（含封面、日期那排佔掉的位置換算成的字數）。
 * 寫很多的書會自己佔一頁，剩下的交給 useFitText 把字縮到剛好。
 */
const PAGE_BUDGET = 800;
const PAGE_BUDGET_NARROW = 500;
/** 一本書的封面、書名、日期那一排，大約佔掉這麼多字的高度。 */
const ENTRY_HEAD = 150;
/** 點一下翻頁要多久。 */
const FLIP_MS = 900;
/** 放手後轉完（或彈回去）最多要多久，剩的路越短就越快。 */
const RELEASE_MS = 520;
/** 滑超過這麼多像素才算在拖紙，不然就當成點一下。 */
const DRAG_SLOP = 6;
/** 放手時翻過這個比例就翻過去，否則彈回原頁。 */
const DRAG_COMMIT = 0.4;
/** 字最小只縮到原本的幾成；再多就只能像寫到頁尾一樣被切掉。 */
const MIN_FIT = 0.56;
/** 找字級時二分幾次；次數越多越貼近頁尾。 */
const FIT_STEPS = 7;
/** 書頁側邊那疊紙的厚度：最少、以及翻到底時最多再加多少（px）。 */
const STACK_MIN = 3;
const STACK_GROW = 9;

type Turn = "next" | "prev";
/** 一頁的內容：幾本書，或是跨頁模式第一頁的扉頁。 */
type Page = Book[] | "title";

/** 這本書大約要寫多少字。 */
function weigh(b: Book): number {
  const text = b.highlight.length + b.why_read.length + b.one_line.length + b.recommend_to.length + b.note.length;
  return ENTRY_HEAD + text;
}

/** 把書分頁：一頁最多 perPage 本，心得寫很多的書就讓它自己佔一頁。 */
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

interface Fit {
  size: string;
  scale: number;
  clipped: boolean;
  /** 手寫字型載完之後量的才算數。 */
  settled: boolean;
}
/**
 * 每一頁量好的字級。翻頁時同一頁會複製成好幾條紙條，共用這份結果就不用各量一次，
 * 翻完換回正常頁面時字也不會跳。
 */
const fitCache = new WeakMap<Book[], Fit>();

/**
 * 手帳的頁面高度是固定的，寫不完不會把紙撐長，而是把字寫小一點塞進去。
 * 這裡量 .j-entries 有沒有超出頁面，再二分找出塞得下的最大 --fit（整頁字級與間距的倍率）。
 */
function useFitText(list: Book[] | null) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !list) return;
    let live = true;
    const overflows = () => el.scrollHeight > el.clientHeight + 1;
    // 寫在整頁上：紙上的點格要跟著行高一起縮，字才會繼續踩在格子上
    const apply = (scale: number) => el.parentElement?.style.setProperty("--fit", scale.toFixed(3));
    const fits = (scale: number) => {
      apply(scale);
      return !overflows();
    };
    const fit = (settled: boolean) => {
      if (!live) return;
      const size = `${el.clientWidth}x${el.clientHeight}`;
      let hit = fitCache.get(list);
      if (!hit || hit.size !== size || (settled && !hit.settled)) {
        let scale = 1;
        if (!fits(1)) {
          // 二分找「塞得下的最大字級」：lo 一定塞得下（最小值除外），hi 一定塞不下
          let lo = MIN_FIT;
          let hi = 1;
          for (let i = 0; i < FIT_STEPS; i++) {
            const mid = (lo + hi) / 2;
            if (fits(mid)) lo = mid;
            else hi = mid;
          }
          scale = lo;
          apply(scale);
        }
        hit = { size, scale, clipped: overflows(), settled: settled || !!hit?.settled };
        fitCache.set(list, hit);
      }
      apply(hit.scale);
      // 縮到最小還是寫不完，就讓頁尾淡出，提示下面還有字
      el.classList.toggle("clipped", hit.clipped);
    };
    fit(false);
    // 版面寬度變了要重算；手寫字型晚一點才載入，載完也要再量一次
    const ro = new ResizeObserver(() => fit(false));
    ro.observe(el);
    document.fonts?.ready.then(() => fit(true)).catch(() => {});
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [list]);
  return ref;
}

/** 扉頁：貼在第一頁的標籤，寫著這本手帳從哪天記到哪天。 */
function TitlePage({ pages }: { pages: Page[] }) {
  const books = pages.flatMap((p) => (p === "title" ? [] : p));
  const dates = books.flatMap((b) => (b.finished_at ? [b.finished_at] : [])).sort();
  const from = dates[0];
  const to = dates[dates.length - 1];
  return (
    <div className="j-page j-l">
      <div className="j-label">
        <span className="name">閱讀手帳</span>
        {from && <span className="line">{from === to ? formatDay(from) : `${formatDay(from)} — ${formatDay(to)}`}</span>}
        <span className="line">記了 {books.length} 本書</span>
      </div>
    </div>
  );
}

function JournalPage({
  index,
  side,
  pages,
  onOpen,
}: {
  index: number;
  side: "l" | "r";
  pages: Page[];
  onOpen: (b: Book) => void;
}) {
  const content = index >= 0 && index < pages.length ? pages[index] : null;
  const list = content === "title" ? null : content;
  const entries = useFitText(list);
  if (content === "title") return <TitlePage pages={pages} />;
  // 還沒寫到的頁、紙的背面：就是一張空白的紙
  if (!list) return <div className={`j-page j-${side}`} aria-hidden />;
  return (
    <div className={`j-page j-${side}`}>
      <div className="j-entries" ref={entries}>
        {list.map((b) => (
          <JournalEntry key={b.id} book={b} onOpen={onOpen} />
        ))}
      </div>
      {/* 扉頁不編頁碼 */}
      <span className="j-folio">{pages[0] === "title" ? index : index + 1}</span>
    </div>
  );
}

/**
 * 正在翻的那張紙：切成 STRIPS 條，一條接一條往外巢狀，每條露出頁面的一小段。
 * hinge 是書脊在紙的哪一側；彎曲的角度由 Journal 的 paint 直接寫到 style，不經過 React。
 */
function Leaf({ hinge, front, back }: { hinge: "l" | "r"; front: React.ReactNode; back: React.ReactNode }) {
  const slice = (i: number) => ({ "--slice": i }) as React.CSSProperties;
  let strip: React.ReactNode = null;
  for (let i = STRIPS - 1; i >= 0; i--) {
    const fromLeft = hinge === "l" ? i : STRIPS - 1 - i;
    strip = (
      <div className="j-strip">
        <div className="j-face front" style={slice(fromLeft)}>
          <div className="j-slice">{front}</div>
        </div>
        <div className="j-face back" style={slice(STRIPS - 1 - fromLeft)}>
          <div className="j-slice">{back}</div>
        </div>
        {strip}
      </div>
    );
  }
  return (
    <div className={`j-leaf hinge-${hinge}`} style={{ "--strips": STRIPS } as React.CSSProperties} aria-hidden inert>
      {strip}
    </div>
  );
}

/**
 * 墨水濾鏡：先用低頻雜訊把筆畫邊緣推歪不到 1px，再用高頻雜訊讓濃淡不均，
 * 像筆尖劃過有纖維的紙。文字本身還是文字，可以選取、可以被朗讀。
 */
function InkFilter() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <filter id="j-ink" x="-2%" y="-10%" width="104%" height="120%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="4" result="grain" />
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="0.9" xChannelSelector="R" yChannelSelector="G" result="rough" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1.3 0 0.3" result="dry" />
        <feComposite in="rough" in2="dry" operator="in" />
      </filter>
    </svg>
  );
}

export default function Journal({ books, onOpen }: { books: Book[]; onOpen: (b: Book) => void }) {
  const single = useMedia(NARROW);
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  // 固定住每頁的內容，翻頁重繪時才不會重新量一次字級
  const pages = useMemo<Page[]>(() => {
    const written = paginate(books, single ? PER_PAGE_NARROW : PER_PAGE, single ? PAGE_BUDGET_NARROW : PAGE_BUDGET);
    return single ? written : ["title", ...written];
  }, [books, single]);
  // 單頁模式一張紙一頁，跨頁模式一張紙兩頁
  const sheets = single ? pages.length : Math.ceil(pages.length / 2);

  const [sheet, setSheet] = useState(0);
  const [turning, setTurning] = useState<Turn | null>(null);
  const block = useRef<HTMLDivElement>(null);
  /** 這張紙翻到哪了：0 是還沒翻、1 是翻完。每一格都在變，所以不放 state。 */
  const progress = useRef(0);
  const frame = useRef(0);
  const dragRef = useRef<{ dir: Turn; x0: number; span: number; id: number; moved: boolean } | null>(null);

  // 單頁模式的書脊永遠在左邊，所以往回翻是把翻過去的那張紙放回來（倒著播）
  const hinge = turning === "prev" && !single ? "r" : "l";
  const rewind = turning === "prev" && single;

  /** 照目前的進度把紙彎好。 */
  const paint = useCallback(() => {
    const el = block.current;
    if (!el) return;
    const p = rewind ? 1 - progress.current : progress.current;
    const sign = hinge === "l" ? -1 : 1;
    const poses = curl(p);
    el.querySelectorAll<HTMLElement>(".j-strip").forEach((strip, i) => {
      const { turn, shadeIn, shadeOut } = poses[i];
      strip.style.transform = `rotateY(${(sign * turn).toFixed(2)}deg)`;
      strip.style.setProperty("--shade-in", shadeIn.toFixed(3));
      strip.style.setProperty("--shade-out", shadeOut.toFixed(3));
    });
    el.style.setProperty("--lift", Math.sin(Math.PI * p).toFixed(3));
  }, [hinge, rewind]);

  // 紙一出現就先擺好，不然第一格會閃一下
  useLayoutEffect(paint, [paint, turning]);

  const stop = () => cancelAnimationFrame(frame.current);

  /** 從現在的位置自己翻到 to（0 或 1），翻完才真的換頁。 */
  function settle(dir: Turn, to: 0 | 1, ms: number, ease: (t: number) => number) {
    stop();
    const from = progress.current;
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / ms);
      progress.current = from + (to - from) * ease(t);
      paintRef.current();
      if (t < 1) {
        frame.current = requestAnimationFrame(step);
        return;
      }
      if (to === 1) setSheet((n) => n + (dir === "next" ? 1 : -1));
      setTurning(null);
      progress.current = 0;
    };
    frame.current = requestAnimationFrame(step);
  }
  // 動畫跑到一半 hinge 才 render 出來，所以每一格都要拿最新的 paint
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  }, [paint]);

  // 內容或版面寬度改變後，回到第一頁並取消進行中的翻頁
  useEffect(() => {
    stop();
    progress.current = 0;
    dragRef.current = null;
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
      progress.current = 0;
      setTurning(dir);
      settle(dir, 1, FLIP_MS, easeTurn);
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

  /**
   * 用手把紙拉過去：按在右半邊往左拉就是下一頁，按在左半邊往右拉就是上一頁。
   * 拉到哪紙就轉到哪，放手時過半就翻過去，沒過就彈回原頁（點一下翻頁仍然可用）。
   */
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (turning || reduced) return;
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
      setTurning(d.dir);
    }
    // next 是往左拉、prev 是往右拉
    progress.current = Math.max(0, Math.min(1, (d.dir === "next" ? -dx : dx) / d.span));
    paintRef.current();
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || e.pointerId !== d.id) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d.moved) return; // 沒拉動就是點一下，交給 .j-turn 的 onClick
    const to = progress.current >= DRAG_COMMIT ? 1 : 0;
    const rest = Math.abs(to - progress.current);
    settle(d.dir, to, Math.max(1, RELEASE_MS * Math.sqrt(rest)), (t) => 1 - Math.pow(1 - t, 3));
  }

  if (!books.length) return null;

  // 現在攤開的頁碼；單頁模式只有書脊右邊那一頁
  const left = single ? -1 : sheet * 2;
  const right = single ? sheet : sheet * 2 + 1;
  const step = single ? 1 : 2;

  /**
   * 翻頁時底下那層先換成「翻完以後會看到的那一頁」，上面那張紙的正面是翻走的頁、
   * 背面是翻出來的頁。單頁模式看不到左頁，紙的背面就留白。
   */
  const baseLeft = turning === "prev" ? left - step : left;
  const baseRight = turning === "next" ? right + step : right;
  const leafFront = turning === "next" ? right : single ? right - 1 : left;
  const leafBack = single ? -1 : turning === "next" ? left + step : right - step;
  // 用函式而不是內層元件，元件型別才不會每次 render 都換掉、把量好的字級重算一遍
  const page = (index: number, side: "l" | "r") => <JournalPage index={index} side={side} pages={pages} onOpen={onOpen} />;

  // 讀到越後面，左邊那疊紙越厚、右邊越薄
  const read = sheets > 1 ? sheet / (sheets - 1) : 0;
  const stack = (ratio: number) => ({ width: STACK_MIN + Math.round(STACK_GROW * ratio) });

  return (
    <div className="journal">
      <InkFilter />
      <div className={"j-book" + (single ? " single" : "")}>
        <span className="j-ribbon" aria-hidden />
        <div
          ref={block}
          className="j-block"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {!single && <span className="j-stack l" style={stack(read)} aria-hidden />}
          <span className="j-stack r" style={stack(1 - read)} aria-hidden />

          {!single && page(baseLeft, "l")}
          {page(baseRight, "r")}

          {turning && (
            <>
              <span className="j-cast" aria-hidden />
              <Leaf
                hinge={hinge}
                front={page(leafFront, hinge === "l" ? "r" : "l")}
                back={page(leafBack, hinge === "l" ? "l" : "r")}
              />
            </>
          )}

          {/* 翻頁也可以用點的：左頁的左半邊回上一頁，右頁的右半邊翻下一頁；外側頁角會翹起來 */}
          {!turning && sheet > 0 && (
            <button className="j-turn prev" onClick={() => go("prev")} aria-label="上一頁" title="上一頁">
              <span aria-hidden />
            </button>
          )}
          {!turning && sheet < sheets - 1 && (
            <button className="j-turn next" onClick={() => go("next")} aria-label="下一頁" title="下一頁">
              <span aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
