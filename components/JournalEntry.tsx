"use client";

// 手帳上的一本書：封面、閱讀期間、螢光筆重點句、三個引導問題與心得。
import { formatDay, readingDays, readingPeriod } from "@/lib/shelf";
import { STATUS_LABEL, type Book } from "@/lib/types";
import { Cover, RatingPill } from "./BookBits";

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
    <button className="j-entry" onClick={() => onOpen(book)} aria-label={`編輯《${book.title}》的手帳`}>
      <span className="j-head">
        <span className="j-cover">
          <Cover src={book.cover_url} title={book.title} size="md" />
        </span>
        <span className="j-title">
          <span className="t">{book.title}</span>
          {book.author && <span className="a">{book.author}</span>}
          <span className="j-meta">
            {period ? <span className="j-date">{period}</span> : <span className="j-date ghost">還沒記日期</span>}
            {days !== null && <span className="j-days">共 {days} 天</span>}
            {book.status !== "read" && <span className="chip">{STATUS_LABEL[book.status]}</span>}
            <RatingPill rating={book.rating} />
          </span>
        </span>
      </span>

      {highlight ? (
        <span className={"j-highlight" + (book.status === "dropped" ? " alt" : "")}>
          <mark>{highlight}</mark>
        </span>
      ) : (
        <span className="j-highlight ghost">還沒畫下代表這本書的句子</span>
      )}

      {filled.length > 0 && (
        <span className="j-asks">
          {filled.map((a) => (
            <span key={a.key} className="j-ask">
              <span className="q">{a.label}</span>
              <span className="ans">{a.text}</span>
            </span>
          ))}
        </span>
      )}

      {note && <span className="j-note">{note}</span>}

      {missing.length > 0 && (
        <span className="j-todo">還沒寫下「{missing.map((m) => m.label).join("」「")}」 · 點一下補上</span>
      )}

      {book.status === "want" && book.rec_at && <span className="j-todo">推薦於 {formatDay(book.rec_at)}</span>}
    </button>
  );
}
