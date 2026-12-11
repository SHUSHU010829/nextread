"use client";

// 共用的小元件：封面、評價標籤、書籍列。
import { useState } from "react";
import { hiResCover } from "@/lib/cover";
import { RATING_LABEL, STATUS_LABEL, type Book, type Rating, type RatingKey } from "@/lib/types";

export function Cover({ src, title, size = "sm" }: { src?: string; title: string; size?: "sm" | "md" | "lg" }) {
  // 先用高解析度版本，載入失敗時退回原本的網址，再失敗就顯示書名首字
  const [attempt, setAttempt] = useState(0);
  const candidates = src ? [...new Set([hiResCover(src), src])] : [];
  const current = candidates[attempt];
  return current ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={current}
      className={`cover cover-${size}`}
      src={current}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setAttempt((a) => a + 1)}
    />
  ) : (
    <span className={`cover cover-${size} ph`} aria-hidden>
      {title.slice(0, 1)}
    </span>
  );
}

export function RatingPill({ rating }: { rating: Rating }) {
  if (rating === null) return null;
  const key = String(rating) as RatingKey;
  return <span className={`pill r${key}`}>{rating === 2 ? "★ " : ""}{RATING_LABEL[key]}</span>;
}

export function ScoreBadge({ score }: { score: number }) {
  const tone = score >= 75 ? "hi" : score >= 50 ? "mid" : "lo";
  return (
    <span className={`score-badge ${tone}`} title="推薦分數">
      {score}
    </span>
  );
}

/** 未讀書單用的簡潔列：書名、作者、推薦分數與加入日期。 */
export function WantRow({ book, onClick }: { book: Book; onClick: () => void }) {
  return (
    <button className="row" onClick={onClick}>
      <Cover src={book.cover_url} title={book.title} />
      <span className="main">
        <span className="t">{book.title}</span>
        {book.author && <span className="a">{book.author}</span>}
      </span>
      {book.rec_score !== null && <span className="tag score">推薦 {book.rec_score}</span>}
      <span className="tag date">{book.created_at.slice(0, 10)} 加入</span>
    </button>
  );
}

export function BookRow({ book, onClick }: { book: Book; onClick: () => void }) {
  return (
    <button className="row" onClick={onClick}>
      <Cover src={book.cover_url} title={book.title} />
      <span className="main">
        <span className="t">{book.title}</span>
        {book.author && <span className="a">{book.author}</span>}
      </span>
      {book.finished_at && <span className="tag date">{book.finished_at}</span>}
      <span className={"tag" + (book.status === "dropped" ? " dropped" : "")}>{STATUS_LABEL[book.status]}</span>
      <RatingPill rating={book.rating} />
    </button>
  );
}
