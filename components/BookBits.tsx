"use client";

// 共用的小元件：封面、評價標籤、書籍列。
import { useState } from "react";
import { coverMaterial, hiResCover } from "@/lib/cover";
import { RATING_LABEL, type Book, type Rating, type RatingKey } from "@/lib/types";
import { IconLogo } from "./icons";

/**
 * 書封（design/HANDOFF.md §4）。有封面圖就用圖，沒有就用材質色的 fallback：
 * 材質底 + 左側書背條，大尺寸再加上直排的宋體書名。
 * 材質色由 `id`（沒有就用書名）雜湊決定，同一本書到哪裡都是同一個顏色。
 */
export function Cover({
  src,
  title,
  id,
  size = "sm",
}: {
  src?: string;
  title: string;
  /** 書的 id；拿不到時（例如推薦來的書還沒加進書櫃）會改用書名雜湊。 */
  id?: string;
  size?: "sm" | "md" | "lg";
}) {
  // 先用高解析度版本，載入失敗時退回原本的網址，再失敗就用材質色 fallback
  const [attempt, setAttempt] = useState(0);
  const candidates = src ? [...new Set([hiResCover(src), src])] : [];
  const current = candidates[attempt];
  if (current) {
    return (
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
    );
  }
  return <CoverFallback title={title} id={id} size={size} />;
}

/**
 * 材質色書封。書名只放在 lg：DESIGN.md 規定材質色上不放小字，
 * 只能放 24px 以上的 ink 字，所以 sm/md 就只有底色和書背條。
 */
export function CoverFallback({
  title,
  id,
  size = "sm",
}: {
  title: string;
  id?: string;
  size?: "sm" | "md" | "lg";
}) {
  const material = coverMaterial(id || title);
  return (
    <span className={`cover cover-${size} ph`} data-material={material} aria-hidden>
      {size === "lg" && <span className="cover-title">{title}</span>}
    </span>
  );
}

export function RatingPill({ rating }: { rating: Rating }) {
  if (rating === null) return null;
  const key = String(rating) as RatingKey;
  return <span className={`pill r${key}`}>{rating === 2 ? "★ " : ""}{RATING_LABEL[key]}</span>;
}

/** 每個評價對應幾個亮起來的 logo（共三個）：超級喜歡三個、喜歡兩個、沒想法一個、不喜歡零個。 */
const RATING_MARKS: Record<RatingKey, number> = { "2": 3, "1": 2, "0": 1, "-1": 0 };
const MARK_SLOTS = [0, 1, 2];

/** 用站台 logo 當評價標記，一格一格對應喜歡的程度。 */
export function RatingLogos({ rating, size = 15 }: { rating: Rating; size?: number }) {
  if (rating === null) return null;
  const key = String(rating) as RatingKey;
  const on = RATING_MARKS[key];
  return (
    <span className="rating-logos" data-rating={key} role="img" aria-label={`評價：${RATING_LABEL[key]}`} title={RATING_LABEL[key]}>
      {MARK_SLOTS.map((i) => (
        <span key={i} className={"mark" + (i < on ? "" : " off")}>
          <IconLogo size={size} />
        </span>
      ))}
    </span>
  );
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
      <Cover src={book.cover_url} title={book.title} id={book.id} />
      <span className="main">
        <span className="t">{book.title}</span>
        {book.author && <span className="a">{book.author}</span>}
      </span>
      {book.rec_score !== null && <span className="tag score">推薦 {book.rec_score}</span>}
      <span className="tag date">{book.created_at.slice(0, 10)} 加入</span>
    </button>
  );
}
