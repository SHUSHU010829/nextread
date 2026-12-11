"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Cover, RatingPill, WantRow } from "@/components/BookBits";
import { IconPlus } from "@/components/icons";
import Seg from "@/components/Seg";
import { STATUS_LABEL } from "@/lib/types";
import {
  applyFilter,
  DEFAULT_FILTER,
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

/**
 * 首頁就是書櫃：未讀書單，加上一區「所有的書」。
 * 書一律用書封格呈現（和原本「評價過的書」同一種卡片），清單沒有自己的樣式。
 * 閱讀手帳是獨立的一頁（/journal），推薦是導覽列按鈕開的彈窗。
 */
export default function ShelfPage() {
  const { books, loadError, reload, openEditor } = useApp();
  const [filter, setFilter] = useState<ShelfFilter>(DEFAULT_FILTER);
  const visible = useMemo(() => (books ? applyFilter(books, filter) : []), [books, filter]);
  const wants = useMemo(() => (books ? wantList(books) : []), [books]);
  const stats = shelfStats(books ?? []);
  const set = <K extends keyof ShelfFilter>(k: K) => (v: ShelfFilter[K]) => setFilter((f) => ({ ...f, [k]: v }));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Bookshelf</p>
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
          <div className="empty small">還沒有想讀的書。按導覽列的「推薦」問問看，加入想讀時推薦分數和理由會一起存下來。</div>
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
          <h2 className="marked">所有的書</h2>
          <span className="muted">{books ? `${visible.length} 本` : " "}</span>
        </div>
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
        ) : !visible.length ? (
          <div className="empty small">沒有符合條件的書。</div>
        ) : (
          <div className="cover-grid">
            {visible.map((b) => (
              <button key={b.id} className="cover-card" onClick={() => openEditor(b)}>
                <Cover src={b.cover_url} title={b.title} id={b.id} size="lg" />
                <span className="t">{b.title}</span>
                <span className="meta">
                  <RatingPill rating={b.rating} />
                  {b.status !== "read" && (
                    <span className={"tag" + (b.status === "dropped" ? " dropped" : "")}>{STATUS_LABEL[b.status]}</span>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
