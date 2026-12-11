"use client";

// 手帳上的一本書：封面、閱讀期間、螢光筆重點句、三個引導問題與心得。
// 只有書名（含日期那一行）可以點，點了就打開編輯；頁面其他地方留給翻頁。
import { formatDay, readingDays, readingPeriod } from "@/lib/shelf";
import { STATUS_LABEL, type Book } from "@/lib/types";
import { Cover, RatingLogos } from "./BookBits";

const ASKS = [
  { key: "why_read", label: "為什麼想讀" },
  { key: "one_line", label: "一句話說明" },
  { key: "recommend_to", label: "推薦給" },
] as const;

export default function JournalEntry({ book, onOpen }: { book: Book; onOpen: (b: Book) => void }) {
  const answers = ASKS.map((a) => ({ ...a, text: book[a.key].trim() }));
  const filled = answers.filter((a) => a.text);
  const missing = answers.filter((a) => !a.text);
  const period = readingPeriod(book);
  const days = readingDays(book);
  const note = book.note.trim();
  const highlight = book.highlight.trim();

  return (
    <div className="j-entry">
      <div className="j-head">
        <span className="j-cover">
          <Cover src={book.cover_url} title={book.title} id={book.id} size="md" />
        </span>
        <div className="j-title">
          {/* 點書名就打開編輯；日期直接寫在書名旁邊 */}
          <button className="j-open" onClick={() => onOpen(book)} aria-label={`編輯《${book.title}》的手帳`}>
            <span className="t">{book.title}</span>
            {period ? <span className="j-date">{period}</span> : <span className="j-date ghost">還沒記日期</span>}
          </button>
          {book.author && <span className="a">{book.author}</span>}
          <span className="j-meta">
            {days !== null && <span className="j-days">共 {days} 天</span>}
            {book.status !== "read" && <span className="chip">{STATUS_LABEL[book.status]}</span>}
            <RatingLogos rating={book.rating} />
          </span>
        </div>
      </div>

      {highlight ? (
        <p className={"j-highlight" + (book.status === "dropped" ? " alt" : "")}>
          <mark>{highlight}</mark>
        </p>
      ) : (
        <p className="j-highlight ghost">還沒畫下代表這本書的句子</p>
      )}

      {filled.length > 0 && (
        <div className="j-asks">
          {filled.map((a) => (
            <span key={a.key} className="j-ask">
              <span className="q">{a.label}</span>
              <span className="ans">{a.text}</span>
            </span>
          ))}
        </div>
      )}

      {note && <p className="j-note">{note}</p>}

      {missing.length > 0 && (
        <p className="j-todo">還沒寫下「{missing.map((m) => m.label).join("」「")}」 · 點書名補上</p>
      )}

      {book.status === "want" && book.rec_at && <p className="j-todo">推薦於 {formatDay(book.rec_at)}</p>}
    </div>
  );
}
