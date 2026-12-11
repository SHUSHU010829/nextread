"use client";

// 清單檢視：把書擺成一座書架，一排五本（手機三本），點書就打開編輯。
import { useMemo } from "react";
import { STATUS_LABEL, type Book } from "@/lib/types";
import { Cover, RatingLogos } from "./BookBits";
import { NARROW, useMedia } from "./useMedia";

/** 一排幾本：桌機五本，手機擺不下就三本。 */
const PER_SHELF = 5;
const PER_SHELF_NARROW = 3;

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export default function Bookshelf({ books, onOpen }: { books: Book[]; onOpen: (b: Book) => void }) {
  const narrow = useMedia(NARROW);
  const per = narrow ? PER_SHELF_NARROW : PER_SHELF;
  const shelves = useMemo(() => chunk(books, per), [books, per]);

  return (
    <div className="library" style={{ ["--per" as string]: per }}>
      {shelves.map((shelf, i) => (
        <div className="shelf" key={i}>
          <div className="shelf-books">
            {shelf.map((b) => (
              <button key={b.id} className="shelf-book" onClick={() => onOpen(b)}>
                <span className="shelf-cover">
                  <Cover src={b.cover_url} title={b.title} id={b.id} size="lg" />
                </span>
                <span className="shelf-info">
                  <span className="t">{b.title}</span>
                  {b.author && <span className="a">{b.author}</span>}
                  <span className="m">
                    {b.finished_at && <span className="tag date">{b.finished_at}</span>}
                    {b.status !== "read" && (
                      <span className={"tag" + (b.status === "dropped" ? " dropped" : "")}>{STATUS_LABEL[b.status]}</span>
                    )}
                  </span>
                  <RatingLogos rating={b.rating} size={14} />
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
