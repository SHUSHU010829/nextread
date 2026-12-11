"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { BookRow, WantRow } from "@/components/BookBits";
import { IconPlus } from "@/components/icons";
import Journal from "@/components/Journal";
import Seg from "@/components/Seg";
import {
  applyFilter,
  DEFAULT_FILTER,
  journalList,
  shelfStats,
  wantList,
  type RatingFilter,
  type ShelfFilter,
  type SortKey,
  type StatusFilter,
} from "@/lib/shelf";

const STATUS_OPTS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "read", label: "完讀" },
  { value: "reading", label: "在讀" },
  { value: "want", label: "想讀" },
  { value: "dropped", label: "棄讀" },
];
const RATING_OPTS: { value: RatingFilter; label: string }[] = [
  { value: "all", label: "所有評價" },
  { value: "2", label: "超級喜歡" },
  { value: "1", label: "喜歡" },
  { value: "0", label: "沒想法" },
  { value: "-1", label: "不喜歡" },
  { value: "none", label: "未評價" },
];
const SORT_OPTS: { value: SortKey; label: string }[] = [
  { value: "finished", label: "完讀日期" },
  { value: "created", label: "新增時間" },
  { value: "title", label: "書名" },
];

type View = "journal" | "list";
const VIEW_OPTS: { value: View; label: string }[] = [
  { value: "journal", label: "手帳" },
  { value: "list", label: "清單" },
];
const VIEW_KEY = "shelf-view";

export default function ShelfPage() {
  const { books, loadError, reload, openEditor } = useApp();
  const [filter, setFilter] = useState<ShelfFilter>(DEFAULT_FILTER);
  const [view, setView] = useState<View>("journal");
  // 清單吃篩選條件；手帳固定是所有讀完和棄讀的書，從最早讀的排到最近
  const visible = useMemo(() => (books ? applyFilter(books, filter) : []), [books, filter]);
  const journal = useMemo(() => (books ? journalList(books) : []), [books]);
  const shown = view === "journal" ? journal : visible;
  const wants = useMemo(() => (books ? wantList(books) : []), [books]);
  const stats = shelfStats(books ?? []);
  const set = <K extends keyof ShelfFilter>(k: K) => (v: ShelfFilter[K]) => setFilter((f) => ({ ...f, [k]: v }));

  // 記住上次看的是手帳還是清單（掛載後才讀，避免 SSR 內容對不上）
  useEffect(() => {
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved === "journal" || saved === "list") setView(saved);
  }, []);
  function pickView(v: View) {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">nextread</p>
          <h1>書櫃</h1>
          <p className="sub">
            {books ? `共 ${stats.total} 本 · 完讀 ${stats.read} · 在讀 ${stats.reading} · 想讀 ${stats.want}` : " "}
          </p>
        </div>
        <button className="btn primary" onClick={() => openEditor(null)}>
          <IconPlus /> 新增書籍
        </button>
      </header>

      <section className="section">
        <div className="section-head">
          <h2>未讀書單</h2>
          <span className="muted">手上還沒讀的書 {wants.length} 本 · 有推薦分數的排前面</span>
        </div>
        {!books ? null : !wants.length ? (
          <div className="empty small">還沒有想讀的書。在推薦頁按「加入想讀」，推薦分數和理由會一起存下來。</div>
        ) : (
          <div className="list">
            {wants.map((b) => (
              <WantRow key={b.id} book={b} onClick={() => openEditor(b)} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="marked">閱讀手帳</h2>
          <div className="section-head-right">
            {view === "journal" && <span className="muted">讀完和棄讀的書，從最早讀的開始往後翻</span>}
            <Seg label="檢視" options={VIEW_OPTS} value={view} onChange={pickView} />
          </div>
        </div>
        {view === "list" && (
          <>
            <div className="toolbar">
              <input
                className="search"
                placeholder="搜尋書名或作者"
                value={filter.q}
                onChange={(e) => set("q")(e.target.value)}
                aria-label="搜尋書名或作者"
              />
              <Seg label="狀態" options={STATUS_OPTS} value={filter.status} onChange={set("status")} />
            </div>
            <div className="toolbar">
              <Seg label="評價" options={RATING_OPTS} value={filter.rating} onChange={set("rating")} />
              <Seg label="排序" options={SORT_OPTS} value={filter.sort} onChange={set("sort")} />
            </div>
          </>
        )}

        {loadError ? (
          <div className="list">
            <div className="state">
              {loadError}{" "}
              <button className="link" onClick={reload}>
                重試
              </button>
            </div>
          </div>
        ) : !books ? (
          <div className="list">
            <div className="state">載入中…</div>
          </div>
        ) : !books.length ? (
          <div className="list">
            <div className="empty">書櫃還是空的，按「新增書籍」開始記錄，或到「我的」匯入資料。</div>
          </div>
        ) : !shown.length ? (
          <div className="list">
            <div className="empty">{view === "journal" ? "還沒有讀完或棄讀的書，手帳是空的。" : "沒有符合條件的書。"}</div>
          </div>
        ) : view === "journal" ? (
          <Journal books={journal} onOpen={(b) => openEditor(b)} />
        ) : (
          <div className="list">
            {visible.map((b) => (
              <BookRow key={b.id} book={b} onClick={() => openEditor(b)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
