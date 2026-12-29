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

/** 三顆手畫的星，每本書固定用其中一顆：fill 是色鉛筆來回塗的線，line 是一筆畫完、收筆衝過頭的外框。 */
const STARS = [
  {
    fill: "M5.7 13.8Q5.7 13.5 5.9 13.5Q8.2 12.3 10.8 12.0Q9.0 13.9 7.5 16.1Q9.1 16.7 10.1 18.2Q14.2 13.0 18.3 7.9Q19.0 9.0 19.3 10.3Q15.4 16.1 10.6 21.3Q10.1 24.3 9.6 27.2Q15.2 19.4 21.6 12.2Q23.3 12.4 24.9 12.8Q21.3 18.2 16.8 23.0Q18.4 23.0 19.8 23.9Q23.8 18.7 28.0 13.5Q25.3 18.7 23.2 24.2Q23.1 25.1 22.3 25.4",
    line: "M14.8 5.8Q17.4 8.8 19.4 12.1Q23.8 11.6 28.2 12.7Q25.0 15.2 22.2 18.3Q24.2 22.3 24.3 26.8Q20.3 24.4 16.3 22.2Q12.0 25.6 7.5 28.6Q8.1 23.3 10.5 18.7Q6.1 15.2 1.6 11.7Q7.0 10.6 12.4 11.5Q14.7 7.4 17.3 3.4",
  },
  {
    fill: "M5.5 15.5Q6.5 14.2 7.6 12.9Q12.3 9.4 16.7 5.5Q12.2 10.8 8.1 16.4Q9.3 17.2 9.8 18.5Q13.3 13.2 17.7 8.6Q19.0 9.7 20.0 11.0Q15.3 17.4 10.1 23.5Q9.9 25.3 10.4 27.0Q16.3 20.0 21.8 12.7Q23.6 13.0 25.4 13.1Q21.2 18.2 17.1 23.5Q18.0 24.5 19.0 25.1Q20.3 22.8 22.3 21.0Q22.9 22.6 23.3 24.3Q23.0 25.4 22.0 26.0",
    line: "M15.1 3.8Q17.3 7.9 19.5 12.0Q23.7 12.3 28.0 11.9Q25.1 15.0 22.7 18.6Q24.1 23.2 23.9 28.0Q19.4 26.6 16.0 23.3Q12.5 25.7 8.7 27.6Q8.5 23.3 9.3 19.1Q6.0 15.4 1.8 12.8Q6.8 12.5 11.8 11.3Q14.8 6.5 17.6 1.4",
  },
  {
    fill: "M6.2 14.0Q6.0 14.0 6.0 14.1Q11.2 10.0 16.2 5.7Q11.9 10.5 8.1 15.9Q9.1 16.8 9.6 18.1Q14.0 12.8 18.2 7.3Q18.0 8.9 18.7 10.3Q14.1 15.4 10.2 21.1Q10.3 24.0 9.7 26.8Q15.5 19.8 21.0 12.5Q22.7 13.1 24.4 13.4Q20.3 18.7 16.1 23.9Q17.5 24.7 19.0 24.3Q23.1 19.2 27.1 14.1Q25.0 19.3 22.9 24.4Q21.8 24.9 21.5 26.1",
    line: "M15.2 3.9Q17.3 8.0 19.7 11.9Q25.0 12.4 30.3 12.2Q25.5 14.9 21.4 18.7Q23.2 23.2 23.9 28.0Q20.1 25.6 16.0 23.9Q11.8 24.8 8.2 27.2Q9.8 22.9 9.6 18.3Q6.3 16.2 3.9 13.0Q8.4 12.9 12.7 12.1Q15.5 6.9 17.7 1.5",
  },
] as const;

/** 超級喜歡：先用色鉛筆塗，再用筆勾邊，兩層沒有對得很準。 */
function Star({ hash }: { hash: number }) {
  const { fill, line } = STARS[(hash >>> 20) % STARS.length];
  return (
    <svg className="j-star" viewBox="0 0 32 32" aria-hidden>
      <path className="crayon" d={fill} />
      <path className="pen" d={line} />
    </svg>
  );
}

/** 從雜湊值的某幾個位元取出 -max ~ max 的角度。 */
function tilt(hash: number, shift: number, max: number): string {
  return `${((((hash >>> shift) & 15) / 7.5 - 1) * max).toFixed(2)}deg`;
}

export default function JournalEntry({ book, onOpen }: { book: Book; onOpen: (b: Book) => void }) {
  // 沒寫的欄位就不出現，手帳上只有寫下來的東西
  const filled = ASKS.map((a) => ({ ...a, text: book[a.key].trim() })).filter((a) => a.text);
  const period = readingPeriod(book);
  const days = readingDays(book);
  const note = book.note.trim();
  const highlight = book.highlight.trim();

  // 用 Array.from 取最後一個字，罕用字和 emoji 才不會被切成兩半
  const last = Array.from(book.title).at(-1) ?? "";
  const loved = book.rating === 2;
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
        {/* 點書名就打開編輯；星星和日期直接寫在書名旁邊 */}
        <button className="j-open" onClick={() => onOpen(book)} aria-label={`編輯《${book.title}》的手帳${loved ? `（${RATING_LABEL["2"]}）` : ""}`}>
          <span className="t">
            {book.title.slice(0, book.title.length - last.length)}
            {/* 星星跟著書名最後一個字換行，不會自己掉到下一行 */}
            <span className="end">
              {last}
              {loved && <Star hash={hash} />}
            </span>
          </span>
          {period ? <span className="j-date">{period}</span> : <span className="j-date ghost">還沒記日期</span>}
        </button>
        {book.author && <span className="a">{book.author}</span>}
        <span className="j-meta">
          {days !== null && <span className="j-days">共 {days} 天</span>}
          {/* 只標記特別的：超級喜歡在書名旁畫星星，不喜歡和棄讀蓋章；喜歡、沒想法就不標 */}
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

      {book.status === "want" && book.rec_at && <p className="j-todo">推薦於 {formatDay(book.rec_at)}</p>}
    </div>
  );
}
