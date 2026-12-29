"use client";

// 手帳檢視：一本攤開的布面精裝本。兩頁一個跨頁，翻頁時那張紙會捲著翻過去（見 lib/page-curl.ts）。
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPaper, easeTurn, foldSheet, settled, shades, stepPaper, type Fold, type Paper } from "@/lib/page-curl";
import { formatDay } from "@/lib/shelf";
import type { Book } from "@/lib/types";
import JournalEntry from "./JournalEntry";
import { NARROW, useMedia } from "./useMedia";

/**
 * 一頁的版面，全部用「行」算（一行就是紙上的一格點）。
 * 估得比實際略寬沒關係，超出的部分交給 useFitText 把字縮到剛好。
 */
interface Sheet {
  /** 一頁最多放幾本書。 */
  books: number;
  /** 一頁寫得下幾行。 */
  lines: number;
  /** 一行寫得下幾個字。 */
  chars: number;
  /** 貼上去的封面佔幾行高、擠掉旁邊幾個字。 */
  coverLines: number;
  coverChars: number;
}
const SPREAD: Sheet = { books: 4, lines: 30, chars: 35, coverLines: 6, coverChars: 8 };
const NARROW_SHEET: Sheet = { books: 3, lines: 24, chars: 18, coverLines: 5, coverChars: 7 };
/** 翻一頁時手要動多久；紙會再晚一點才躺平。 */
const HAND_MS = 700;
/** 紙最久多久一定要躺平，免得卡住（ms）。 */
const TURN_LIMIT_MS = 2400;
/** 滑超過這麼多像素才算在拖紙，不然就當成點一下。 */
const DRAG_SLOP = 6;
/** 放手時翻過這個比例就翻過去，否則彈回原頁。 */
const DRAG_COMMIT = 0.3;
/** 字最小只縮到原本的幾成；再多就只能像寫到頁尾一樣被切掉。 */
const MIN_FIT = 0.56;
/** 找字級時二分幾次；次數越多越貼近頁尾。 */
const FIT_STEPS = 7;
/** 書頁側邊那疊紙的厚度：最少、以及翻到底時最多再加多少（px）。 */
const STACK_MIN = 3;
const STACK_GROW = 9;

type Turn = "next" | "prev";
/** 正在翻的那張紙：往哪翻、書脊在哪一側、摺線怎麼走。 */
interface Turning {
  dir: Turn;
  hinge: "l" | "r";
  folds: Fold[];
  width: number;
}
/** 一頁的內容：幾本書，或是跨頁模式第一頁的扉頁。 */
type Page = Book[] | "title";

/** 這本書大約要寫幾行（含跟下一本之間空的一行）。 */
function measure(b: Book, sheet: Sheet): number {
  // 書名、作者、天數與標記，再加上最後那行「還沒寫下」
  let lines = 4;
  const write = (text: string, prefix = 0) => {
    if (!text.trim()) return;
    for (const row of text.trim().split("\n")) {
      const width = lines < sheet.coverLines ? sheet.chars - sheet.coverChars : sheet.chars;
      lines += Math.max(1, Math.ceil((row.length + prefix) / width));
    }
  };
  write(b.highlight);
  // 前面還有「為什麼想讀」這種小標
  for (const answer of [b.why_read, b.one_line, b.recommend_to]) write(answer, 6);
  write(b.note);
  return Math.max(sheet.coverLines, lines) + 1;
}

/** 把書分頁：寫得少的書擠在同一頁，心得寫很多的書就讓它自己佔一頁。 */
function paginate(books: Book[], sheet: Sheet): Book[][] {
  const out: Book[][] = [];
  let page: Book[] = [];
  let used = 0;
  for (const b of books) {
    const lines = measure(b, sheet);
    if (page.length && (page.length >= sheet.books || used + lines > sheet.lines)) {
      out.push(page);
      page = [];
      used = 0;
    }
    page.push(b);
    used += lines;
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

const px = (n: number) => `${n.toFixed(2)}px`;

/** 一片紙的一面：外接框裡裁出摺片的形狀，裡面是整頁內容往回推到對的位置。背面左右相反。 */
function Face({ fold, width, back, children }: { fold: Fold; width: number; back?: boolean; children: React.ReactNode }) {
  const { box, polygon, shade } = fold;
  const flip = (x: number) => (back ? box.w - x : x);
  const ramp = (inner: number, outer: number) =>
    `linear-gradient(${(back ? -shade.angle : shade.angle).toFixed(2)}deg, rgb(var(--paper-shade) / ${inner}) ${shade.from.toFixed(1)}%, rgb(var(--paper-shade) / ${outer}) ${shade.to.toFixed(1)}%)`;
  return (
    <div
      className={`j-face ${back ? "back" : "front"}`}
      style={{
        left: px(box.x),
        top: px(box.y),
        width: px(box.w),
        height: px(box.h),
        clipPath: `polygon(${polygon.map(([x, y]) => `${px(flip(x))} ${px(y)}`).join(", ")})`,
      }}
    >
      <div className="j-slice" style={{ width: px(width), left: px(back ? box.x + box.w - width : -box.x), top: px(-box.y) }}>
        {children}
      </div>
      {/* 內緣、外緣各一層漸層，濃淡只動 opacity，翻頁時就不用一直重畫整頁的字 */}
      <span className="j-shade" style={{ backgroundImage: ramp(1, 0) }} />
      <span className="j-shade" style={{ backgroundImage: ramp(0, 1) }} />
    </div>
  );
}

/**
 * 正在翻的那張紙：沿著斜的摺線切成幾片，一片接一片往外巢狀，每片繞著自己的摺線轉。
 * 角度由 Journal 的 paint 直接寫到 style，不經過 React。
 */
function Leaf({ turning, front, back }: { turning: Turning; front: React.ReactNode; back: React.ReactNode }) {
  const { folds, hinge, width } = turning;
  const strips = folds.reduceRight<React.ReactNode>(
    (outer, fold) => (
      <div className="j-strip" style={{ transformOrigin: `${px(fold.origin[0])} ${px(fold.origin[1])}` }}>
        <Face fold={fold} width={width}>
          {front}
        </Face>
        <Face fold={fold} width={width} back>
          {back}
        </Face>
        {outer}
      </div>
    ),
    null,
  );
  return (
    <div className={`j-leaf hinge-${hinge}`} aria-hidden inert>
      {strips}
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
    const written = paginate(books, single ? NARROW_SHEET : SPREAD);
    return single ? written : ["title", ...written];
  }, [books, single]);
  // 單頁模式一張紙一頁，跨頁模式一張紙兩頁
  const sheets = single ? pages.length : Math.ceil(pages.length / 2);

  const [sheet, setSheet] = useState(0);
  const [turning, setTurning] = useState<Turning | null>(null);
  const block = useRef<HTMLDivElement>(null);
  /** 紙和手現在的樣子。每一格都在變，所以不放 state。 */
  const paper = useRef<Paper | null>(null);
  const hand = useRef(0);
  const frame = useRef(0);
  const dragRef = useRef<{ dir: Turn; x0: number; grab: number; span: number; id: number; moved: boolean } | null>(null);

  /** 照紙現在的角度把每一片擺好。 */
  const paint = useCallback(() => {
    const el = block.current;
    if (!el || !paper.current || !turning) return;
    const { angle } = paper.current;
    const { hinge, folds } = turning;
    const sign = hinge === "l" ? -1 : 1;
    const shade = shades(paper.current);
    el.querySelectorAll<HTMLElement>(".j-strip").forEach((strip, i) => {
      const [ax, ay] = folds[i].axis;
      const turn = angle[i] - (i > 0 ? angle[i - 1] : 0);
      strip.style.transform = `rotate3d(${ax.toFixed(4)}, ${ay.toFixed(4)}, 0, ${(sign * turn).toFixed(2)}deg)`;
    });
    // 每片依序是正面的內緣、外緣，背面的內緣、外緣
    el.querySelectorAll<HTMLElement>(".j-shade").forEach((layer, k) => {
      layer.style.opacity = shade[Math.floor(k / 4) + (k % 2)].toFixed(3);
    });
    // 影子跟著紙的外緣走：外緣在書脊的哪一側、離多遠，紙離桌面越高影子越淡越散
    const rad = angle.map((a) => (a * Math.PI) / 180);
    const reach = (rad.reduce((sum, a) => sum + Math.cos(a), 0) / rad.length) * -sign;
    const height = rad.reduce((sum, a) => sum + Math.sin(a), 0) / rad.length;
    const cast = el.querySelector<HTMLElement>(".j-cast");
    if (cast) {
      cast.style.transform = `scaleX(${(Math.sign(reach) * (Math.abs(reach) + 0.05 + height * 0.18)).toFixed(3)})`;
      cast.style.opacity = (Math.min(1, height * 3) * (1 - height * 0.45)).toFixed(3);
    }
  }, [turning]);

  const paintRef = useRef(paint);
  // 紙一出現就先擺好，不然第一格會閃一下；動畫也要一直拿到最新的 paint
  useLayoutEffect(() => {
    paintRef.current = paint;
    paint();
  }, [paint]);

  const stop = () => cancelAnimationFrame(frame.current);

  /** 開始翻一張紙。grab 是抓在多高的地方（-1 上緣、1 下緣），那一側的角會先翹起來。 */
  function pickUp(dir: Turn, grab: number) {
    const el = block.current;
    if (!el) return;
    const width = single ? el.clientWidth : el.clientWidth / 2;
    // 單頁模式的書脊永遠在左邊，所以往回翻是把翻過去的那張紙放回來
    const from = dir === "prev" && single ? 180 : 0;
    const hinge = dir === "prev" && !single ? "r" : "l";
    paper.current = createPaper(from);
    hand.current = from;
    setTurning({ dir, hinge, width, folds: foldSheet(width, el.clientHeight, hinge, grab) });
  }

  /** 讓紙一直跟著手動；給了 end 就會在紙躺平之後收尾。 */
  function run(move?: (elapsed: number) => void, end?: { at: 0 | 180; ms: number; done: () => void }) {
    stop();
    let start: number | null = null;
    let last = 0;
    const tick = (now: number) => {
      start ??= last = now;
      const elapsed = now - start;
      move?.(elapsed);
      if (paper.current) stepPaper(paper.current, hand.current, (now - last) / 1000);
      last = now;
      paintRef.current();
      if (end && ((elapsed >= end.ms && paper.current && settled(paper.current, end.at)) || elapsed > TURN_LIMIT_MS)) {
        end.done();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  /** 手從現在的位置把紙帶到底（commit）或放回去，紙躺平之後才真的換頁。 */
  function letGo(dir: Turn, commit: boolean) {
    const rewind = dir === "prev" && single;
    const at = commit !== rewind ? 180 : 0;
    const from = hand.current;
    // 已經拉了一段的話，剩下的路比較短
    const ms = Math.max(160, HAND_MS * Math.sqrt(Math.abs(at - from) / 180));
    // 從靜止開始是慢慢掀起；拖到一半放手則是順著原本的速度滑過去
    const ease = from === 0 || from === 180 ? easeTurn : (t: number) => 1 - (1 - t) * (1 - t);
    run((elapsed) => (hand.current = from + (at - from) * ease(Math.min(1, elapsed / ms))), {
      at,
      ms,
      done: () => {
        if (commit) setSheet((n) => n + (dir === "next" ? 1 : -1));
        setTurning(null);
        paper.current = null;
      },
    });
  }

  // 內容或版面寬度改變後，回到第一頁並取消進行中的翻頁
  useEffect(() => {
    stop();
    paper.current = null;
    dragRef.current = null;
    setTurning(null);
    setSheet(0);
  }, [books, single]);

  useEffect(() => stop, []);

  const go = (dir: Turn) => {
    const target = sheet + (dir === "next" ? 1 : -1);
    if (turning || target < 0 || target >= sheets) return;
    if (reduced) {
      setSheet(target);
      return;
    }
    // 每次抓的地方都差一點，翻起來才不會一模一樣
    pickUp(dir, 0.5 + Math.random() * 0.45);
    letGo(dir, true);
  };
  const goRef = useRef(go);
  useLayoutEffect(() => {
    goRef.current = go;
  });

  // 左右方向鍵翻頁（輸入中或有對話框開著時不攔）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      goRef.current(e.key === "ArrowRight" ? "next" : "prev");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /**
   * 用手把紙拉過去：按在右半邊往左拉就是下一頁，按在左半邊往右拉就是上一頁。
   * 拉到哪紙就轉到哪，放手時拉得夠遠就翻過去，不夠就落回原頁（點一下翻頁仍然可用）。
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
      grab: ((e.clientY - box.top) / box.height) * 2 - 1,
      // 跨頁的紙要拉過書脊才算翻完，所以比一頁寬一點
      span: single ? box.width : box.width * 0.7,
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
      pickUp(d.dir, d.grab);
      run();
    }
    // next 是往左拉、prev 是往右拉
    const pulled = 180 * Math.max(0, Math.min(1, (d.dir === "next" ? -dx : dx) / d.span));
    hand.current = d.dir === "prev" && single ? 180 - pulled : pulled;
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || e.pointerId !== d.id) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d.moved) return; // 沒拉動就是點一下，交給 .j-turn 的 onClick
    const pulled = d.dir === "prev" && single ? 180 - hand.current : hand.current;
    letGo(d.dir, pulled / 180 >= DRAG_COMMIT);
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
  const baseLeft = turning?.dir === "prev" ? left - step : left;
  const baseRight = turning?.dir === "next" ? right + step : right;
  const leafFront = turning?.dir === "next" ? right : single ? right - 1 : left;
  const leafBack = single ? -1 : turning?.dir === "next" ? left + step : right - step;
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
                turning={turning}
                front={page(leafFront, turning.hinge === "l" ? "r" : "l")}
                back={page(leafBack, turning.hinge === "l" ? "l" : "r")}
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
