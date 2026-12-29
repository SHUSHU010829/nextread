import type { Book, BookInput, LookupResult, Status } from "./types";

export type StatusFilter = Status | "all";
export type RatingFilter = "2" | "1" | "0" | "-1" | "none" | "all";
export type SortKey = "finished" | "created" | "title";

export interface ShelfFilter {
  q: string;
  status: StatusFilter;
  rating: RatingFilter;
  sort: SortKey;
}

export const DEFAULT_FILTER: ShelfFilter = { q: "", status: "all", rating: "all", sort: "finished" };

function matchesRating(b: Book, r: RatingFilter): boolean {
  if (r === "all") return true;
  if (r === "none") return b.rating === null;
  return String(b.rating) === r;
}

/** 依讀完日期排序：有日期的在前（新到舊），沒日期的依建立時間（新到舊）。 */
function compareFinished(a: Book, b: Book): number {
  if (a.finished_at && b.finished_at) {
    const c = b.finished_at.localeCompare(a.finished_at);
    if (c !== 0) return c;
  } else if (a.finished_at) {
    return -1;
  } else if (b.finished_at) {
    return 1;
  }
  return b.created_at.localeCompare(a.created_at);
}

export function applyFilter(books: Book[], f: ShelfFilter): Book[] {
  const q = f.q.trim().toLowerCase();
  const out = books.filter(
    (b) =>
      (f.status === "all" || b.status === f.status) &&
      matchesRating(b, f.rating) &&
      (!q || `${b.title} ${b.author}`.toLowerCase().includes(q)),
  );
  switch (f.sort) {
    case "finished":
      return out.sort(compareFinished);
    case "created":
      return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case "title":
      return out.sort((a, b) => a.title.localeCompare(b.title, "zh-Hant"));
  }
}

export function shelfStats(books: Book[], year = new Date().getFullYear()) {
  const finished = books.filter((b) => b.status === "read");
  return {
    total: books.length,
    read: finished.length,
    dropped: books.filter((b) => b.status === "dropped").length,
    reading: books.filter((b) => b.status === "reading").length,
    want: books.filter((b) => b.status === "want").length,
    superLiked: books.filter((b) => b.rating === 2).length,
    liked: books.filter((b) => b.rating === 1).length,
    meh: books.filter((b) => b.rating === 0).length,
    disliked: books.filter((b) => b.rating === -1).length,
    rated: books.filter((b) => b.rating !== null).length,
    readThisYear: finished.filter((b) => b.finished_at?.startsWith(String(year))).length,
    missingInfo: books.filter((b) => !b.description.trim() || !b.cover_url.trim()).length,
  };
}

/** 想讀清單：有推薦分數的依分數高到低，其餘依加入時間新到舊。 */
export function wantList(books: Book[]): Book[] {
  return books
    .filter((b) => b.status === "want")
    .sort((a, b) => (b.rec_score ?? -1) - (a.rec_score ?? -1) || b.created_at.localeCompare(a.created_at));
}

/** 手帳的順序：像真的手帳一樣從最早讀的那本開始，沒有日期的放到最後面。 */
function compareJournal(a: Book, b: Book): number {
  if (a.finished_at && b.finished_at) {
    const c = a.finished_at.localeCompare(b.finished_at);
    if (c !== 0) return c;
  } else if (a.finished_at) {
    return -1;
  } else if (b.finished_at) {
    return 1;
  }
  return a.created_at.localeCompare(b.created_at);
}

/**
 * 手帳上的書：讀完的和棄讀的（也就是有閱讀紀錄可以寫的書），依日期由舊到新，
 * 第一頁是最早讀完的那本，往後翻就是往現在走。手帳不吃篩選條件，想篩選請切到清單。
 */
export function journalList(books: Book[]): Book[] {
  return books.filter((b) => b.status === "read" || b.status === "dropped").sort(compareJournal);
}

/** 評價過的書，依完讀日期新到舊。 */
export function ratedList(books: Book[], rating: RatingFilter = "all"): Book[] {
  return applyFilter(
    books.filter((b) => b.rating !== null),
    { ...DEFAULT_FILTER, rating },
  );
}

/** 2026-09-01 → 2026.09.01。 */
export function formatDay(d: string): string {
  return d.slice(0, 10).replace(/-/g, ".");
}

/** 手帳上的閱讀期間標記，例如「2026.08.20 → 2026.09.01」。沒有任何日期時回傳空字串。 */
export function readingPeriod(b: Book): string {
  const start = b.started_at ? formatDay(b.started_at) : "";
  const end = b.finished_at ? formatDay(b.finished_at) : "";
  if (b.status === "reading") return start ? `${start} → 閱讀中` : "閱讀中";
  if (b.status === "want") return "";
  if (start && end) return `${start} → ${end}`;
  if (end) return end;
  if (start) return `${start} →`;
  return "";
}

/** 讀了幾天（含頭尾）；缺日期或日期顛倒時回傳 null。 */
export function readingDays(b: Book): number | null {
  if (!b.started_at || !b.finished_at) return null;
  const ms = Date.parse(b.finished_at + "T00:00:00Z") - Date.parse(b.started_at + "T00:00:00Z");
  if (!Number.isFinite(ms) || ms < 0) return null;
  return Math.round(ms / 86400000) + 1;
}

export function emptyInput(preset: Partial<BookInput> = {}): BookInput {
  return {
    title: "",
    author: "",
    isbn: "",
    cover_url: "",
    description: "",
    categories: [],
    status: "read",
    rating: null,
    started_at: "",
    finished_at: "",
    note: "",
    highlight: "",
    why_read: "",
    one_line: "",
    recommend_to: "",
    rec_score: null,
    rec_reason: "",
    rec_at: "",
    ...preset,
  };
}

export function bookToInput(b: Book): BookInput {
  return {
    title: b.title,
    author: b.author,
    isbn: b.isbn ?? "",
    cover_url: b.cover_url,
    description: b.description,
    categories: b.categories ?? [],
    status: b.status,
    rating: b.rating,
    started_at: b.started_at ?? "",
    finished_at: b.finished_at ?? "",
    note: b.note,
    highlight: b.highlight,
    why_read: b.why_read,
    one_line: b.one_line,
    recommend_to: b.recommend_to,
    rec_score: b.rec_score,
    rec_reason: b.rec_reason,
    rec_at: b.rec_at ?? "",
  };
}

/**
 * 為什麼想讀、一句話說明、推薦給誰，現在只是寫心得時的提示，不再是三個欄位。
 * 以前填過的答案搬進心得最前面，才不會打開編輯就看不到；要按儲存才會真的寫回去。
 */
export function answersIntoNote(input: BookInput): BookInput {
  const answers = [
    ["為什麼想讀", input.why_read],
    ["一句話說明", input.one_line],
    ["推薦給", input.recommend_to],
  ]
    .filter(([, text]) => text.trim())
    .map(([label, text]) => `${label}：${text.trim()}`);
  if (!answers.length) return input;
  return {
    ...input,
    note: [...answers, input.note].filter((s) => s.trim()).join("\n"),
    why_read: "",
    one_line: "",
    recommend_to: "",
  };
}

/** 把查詢結果套進表單：書名作者以查詢結果為準，其他資料只覆蓋有值的欄位。 */
export function applyLookup(input: BookInput, r: LookupResult): BookInput {
  return {
    ...input,
    title: r.title || input.title,
    author: r.authors.length ? r.authors.join("、") : input.author,
    isbn: r.isbn || input.isbn,
    cover_url: r.cover_url || input.cover_url,
    description: r.description || input.description,
    categories: r.categories.length ? r.categories : input.categories,
  };
}

export function parseCategories(s: string): string[] {
  return s
    .split(/[,，、]/)
    .map((c) => c.trim())
    .filter(Boolean);
}

export function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
