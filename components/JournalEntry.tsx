"use client";

// 手帳上的一本書：貼上去的封面、閱讀期間、螢光筆重點句、三個引導問題與心得。
// 沒有外框，直接寫在紙上；每本書的歪斜、膠帶、封面貼哪邊都由 id 決定，重新整理不會變。
// 只有書名（含日期那一行）可以點，點了就打開編輯；頁面其他地方留給翻頁。
import { hashKey } from "@/lib/cover";
import { formatDay, readingDays, readingPeriod } from "@/lib/shelf";
import { RATING_LABEL, STATUS_LABEL, type Book } from "@/lib/types";
import { Cover } from "./BookBits";

const ASKS = [
  { key: "why_read", label: "為什麼想讀" },
  { key: "one_line", label: "一句話說明" },
  { key: "recommend_to", label: "推薦給" },
] as const;

const TAPES = ["marker", "rose", "blue"] as const;

/** 超級喜歡：用筆畫的一顆星，中間塗上螢光筆。 */
function Star() {
  return (
    <svg className="j-star" viewBox="0 0 24 24" role="img" aria-label={`評價：${RATING_LABEL["2"]}`}>
      <title>{RATING_LABEL["2"]}</title>
      <path d="M12.3 2.4 14.9 8.6 21.8 9.1 16.5 13.7 18.3 20.6 12.1 16.9 6 20.9 7.4 13.9 2.3 9.4 9.2 8.7Z" />
    </svg>
  );
}

/** 從雜湊值的某幾個位元取出 -max ~ max 的角度。 */
function tilt(hash: number, shift: number, max: number): string {
  return `${((((hash >>> shift) & 15) / 7.5 - 1) * max).toFixed(2)}deg`;
}

export default function JournalEntry({ book, onOpen }: { book: Book; onOpen: (b: Book) => void }) {
  const answers = ASKS.map((a) => ({ ...a, text: book[a.key].trim() }));
  const filled = answers.filter((a) => a.text);
  const period = readingPeriod(book);
  const days = readingDays(book);
  const note = book.note.trim();
  const highlight = book.highlight.trim();
  const missing = [...(highlight ? [] : ["代表這本書的句子"]), ...answers.filter((a) => !a.text).map((a) => a.label)];

  const hash = hashKey(book.id);
  const style = {
    "--tilt-cover": tilt(hash, 0, 3.2),
    "--tilt-tape": tilt(hash, 4, 9),
    "--tilt-text": tilt(hash, 8, 0.2),
    "--tilt-stamp": tilt(hash, 12, 9),
  } as React.CSSProperties;

  return (
    <div className="j-entry" style={style}>
      <span className="j-cover" data-tape={TAPES[(hash >>> 16) % TAPES.length]}>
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
          {/* 只標記特別的：超級喜歡一顆星，不喜歡和棄讀蓋章；喜歡、沒想法就不標 */}
          {book.rating === 2 && <Star />}
          {book.rating === -1 && <span className="j-stamp">{RATING_LABEL["-1"]}</span>}
          {book.status !== "read" && <span className="j-stamp">{STATUS_LABEL[book.status]}</span>}
        </span>
      </div>

      {highlight && (
        <p className={"j-highlight" + (book.status === "dropped" ? " alt" : "")}>
          <mark>{highlight}</mark>
        </p>
      )}

      {filled.map((a) => (
        <p key={a.key} className="j-ask">
          <span className="q">{a.label}</span>
          {a.text}
        </p>
      ))}

      {note && <p className="j-note">{note}</p>}

      {missing.length > 0 && <p className="j-todo">還沒寫下「{missing.join("」「")}」 · 點書名補上</p>}

      {book.status === "want" && book.rec_at && <p className="j-todo">推薦於 {formatDay(book.rec_at)}</p>}
    </div>
  );
}
