import { test } from "node:test";
import assert from "node:assert/strict";
import { answersIntoNote, applyFilter, applyLookup, DEFAULT_FILTER, emptyInput, journalList, parseCategories, readingDays, readingPeriod, shelfStats, wantList } from "./shelf.ts";
import type { Book } from "./types.ts";

function book(p: Partial<Book>): Book {
  return {
    id: p.title ?? "x",
    
    title: "x",
    author: "",
    isbn: null,
    cover_url: "",
    description: "",
    categories: [],
    status: "read",
    rating: null,
    started_at: null,
    finished_at: null,
    note: "",
    highlight: "",
    why_read: "",
    one_line: "",
    recommend_to: "",
    rec_score: null,
    rec_reason: "",
    rec_at: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...p,
  };
}

const books = [
  book({ title: "A", author: "村上春樹", rating: 1, finished_at: "2026-03-01" }),
  book({ title: "B", rating: -1, finished_at: "2026-05-01" }),
  book({ title: "C", status: "want", created_at: "2026-06-01T00:00:00Z" }),
  book({ title: "D", rating: 0, created_at: "2026-02-01T00:00:00Z", description: "d", cover_url: "c" }),
];

test("sort by finished date, undated books after, newest first", () => {
  assert.deepEqual(
    applyFilter(books, DEFAULT_FILTER).map((b) => b.title),
    ["B", "A", "C", "D"],
  );
});

test("filters by status, rating and query", () => {
  assert.deepEqual(applyFilter(books, { ...DEFAULT_FILTER, status: "want" }).map((b) => b.title), ["C"]);
  assert.deepEqual(applyFilter(books, { ...DEFAULT_FILTER, rating: "0" }).map((b) => b.title), ["D"]);
  assert.deepEqual(applyFilter(books, { ...DEFAULT_FILTER, rating: "none" }).map((b) => b.title), ["C"]);
  assert.deepEqual(applyFilter(books, { ...DEFAULT_FILTER, q: "村上" }).map((b) => b.title), ["A"]);
});

test("stats", () => {
  const st = shelfStats(
    [...books, book({ title: "E", status: "dropped", rating: -1, finished_at: "2025-01-01" }), book({ title: "F", rating: 2, finished_at: "2026-02-01" })],
    2026,
  );
  assert.equal(st.total, 6);
  assert.equal(st.read, 4);
  assert.equal(st.dropped, 1);
  assert.equal(st.superLiked, 1);
  assert.equal(st.liked, 1);
  assert.equal(st.rated, 5);
  assert.equal(st.readThisYear, 3);
  assert.equal(st.want, 1);
});

test("wantList sorts by recommendation score", () => {
  const list = wantList([
    book({ title: "W1", status: "want", rec_score: 60, created_at: "2026-01-03T00:00:00Z" }),
    book({ title: "W2", status: "want", rec_score: null, created_at: "2026-01-05T00:00:00Z" }),
    book({ title: "W3", status: "want", rec_score: 90, created_at: "2026-01-01T00:00:00Z" }),
    book({ title: "R", status: "read" }),
  ]);
  assert.deepEqual(list.map((b) => b.title), ["W3", "W1", "W2"]);
});

test("journalList 只收讀完和棄讀的書，依日期由舊到新", () => {
  const list = journalList([
    ...books,
    book({ title: "E", status: "dropped", rating: -1, finished_at: "2026-04-01" }),
    book({ title: "F", status: "reading", started_at: "2026-06-01" }),
  ]);
  assert.deepEqual(list.map((b) => b.title), ["A", "E", "B", "D"]);
});

test("applyLookup keeps existing values when result is empty", () => {
  const input = emptyInput({ title: "三体", author: "", description: "我自己貼的", note: "好看" });
  const out = applyLookup(input, {
    source: "google",
    title: "三體",
    authors: ["劉慈欣"],
    isbn: "9789573327059",
    categories: [],
  });
  assert.equal(out.title, "三體");
  assert.equal(out.author, "劉慈欣");
  assert.equal(out.description, "我自己貼的");
  assert.equal(out.note, "好看");
  assert.equal(out.isbn, "9789573327059");
});

test("parseCategories", () => {
  assert.deepEqual(parseCategories("小說, 科幻，日本、 "), ["小說", "科幻", "日本"]);
});

test("readingPeriod 與 readingDays", () => {
  assert.equal(readingPeriod(book({ started_at: "2026-08-20", finished_at: "2026-09-01" })), "2026.08.20 → 2026.09.01");
  assert.equal(readingPeriod(book({ finished_at: "2026-09-01" })), "2026.09.01");
  assert.equal(readingPeriod(book({ started_at: "2026-08-20" })), "2026.08.20 →");
  assert.equal(readingPeriod(book({ status: "reading", started_at: "2026-08-20" })), "2026.08.20 → 閱讀中");
  assert.equal(readingPeriod(book({ status: "want" })), "");
  assert.equal(readingPeriod(book({})), "");
  assert.equal(readingDays(book({ started_at: "2026-08-20", finished_at: "2026-09-01" })), 13);
  assert.equal(readingDays(book({ finished_at: "2026-09-01" })), null);
  assert.equal(readingDays(book({ started_at: "2026-09-02", finished_at: "2026-09-01" })), null); // 日期顛倒
});

test("以前填的三個問題會搬進心得，原本的心得留在後面", () => {
  const moved = answersIntoNote(emptyInput({ why_read: "朋友推薦", recommend_to: " 上班族 ", note: "很好看" }));
  assert.equal(moved.note, "為什麼想讀：朋友推薦\n推薦給：上班族\n很好看");
  assert.deepEqual([moved.why_read, moved.one_line, moved.recommend_to], ["", "", ""]);
  const plain = emptyInput({ note: "只有心得" });
  assert.equal(answersIntoNote(plain), plain);
});
