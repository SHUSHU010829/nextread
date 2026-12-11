// Postgres 版的書櫃（Neon）。每本書一列；ISBN 唯一性交給資料庫的 UNIQUE 約束。
import type { Book, Status } from "../types.ts";
import type { BookRow } from "./books.ts";
import type { BookRepo, Patch } from "./book-repo.ts";
import { duplicateIsbn, notFound } from "./errors.ts";

/** 執行 SQL 的最小介面：正式環境接 Neon，測試接 PGlite。 */
export interface Sql {
  query(text: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
  /** 在同一個交易裡依序執行，任何一句失敗就全部撤銷。 */
  transaction(statements: { text: string; params: unknown[] }[]): Promise<void>;
}

/**
 * 依序套用的資料表變更。已套用的版本記在 schema_version，不會重複執行。
 * 只能在最後面新增，不要修改已經上線的項目。
 */
export const MIGRATIONS: string[][] = [
  // 1：books 資料表
  [
    `CREATE TABLE IF NOT EXISTS books (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title       text NOT NULL CHECK (length(btrim(title)) > 0),
      author      text NOT NULL DEFAULT '',
      isbn        text UNIQUE,
      cover_url   text NOT NULL DEFAULT '',
      description text NOT NULL DEFAULT '',
      categories  text[] NOT NULL DEFAULT '{}',
      status      text NOT NULL DEFAULT 'want' CHECK (status IN ('want', 'reading', 'read')),
      rating      smallint CHECK (rating IN (-1, 0, 1)),
      finished_at date,
      note        text NOT NULL DEFAULT '',
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now()
    )`,
  ],
  // 2：棄讀、超級喜歡、想讀的推薦資訊
  [
    `ALTER TABLE books DROP CONSTRAINT IF EXISTS books_status_check`,
    `ALTER TABLE books ADD CONSTRAINT books_status_check CHECK (status IN ('want', 'reading', 'read', 'dropped'))`,
    `ALTER TABLE books DROP CONSTRAINT IF EXISTS books_rating_check`,
    `ALTER TABLE books ADD CONSTRAINT books_rating_check CHECK (rating IN (-1, 0, 1, 2))`,
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS rec_score smallint CHECK (rec_score BETWEEN 0 AND 100)`,
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS rec_reason text NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS rec_at timestamptz`,
  ],
  // 3：手帳欄位（起讀日、重點句、三個引導問題）
  [
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS started_at date`,
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS highlight text NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS why_read text NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS one_line text NOT NULL DEFAULT ''`,
    `ALTER TABLE books ADD COLUMN IF NOT EXISTS recommend_to text NOT NULL DEFAULT ''`,
  ],
];

// 日期以文字取出，避免時區轉換把日期變成前一天
const COLUMNS = `id::text AS id, title, author, isbn, cover_url, description, categories, status, rating,
  started_at::text AS started_at, finished_at::text AS finished_at, note,
  highlight, why_read, one_line, recommend_to, rec_score, rec_reason, rec_at, created_at, updated_at`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function iso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? String(v) : d.toISOString();
}

function toBook(r: Record<string, unknown>): Book {
  return {
    id: String(r.id),
    title: String(r.title),
    author: String(r.author ?? ""),
    isbn: (r.isbn as string | null) ?? null,
    cover_url: String(r.cover_url ?? ""),
    description: String(r.description ?? ""),
    categories: (r.categories as string[] | null) ?? [],
    status: r.status as Status,
    rating: r.rating === null || r.rating === undefined ? null : (Number(r.rating) as Book["rating"]),
    started_at: (r.started_at as string | null) ?? null,
    finished_at: (r.finished_at as string | null) ?? null,
    note: String(r.note ?? ""),
    highlight: String(r.highlight ?? ""),
    why_read: String(r.why_read ?? ""),
    one_line: String(r.one_line ?? ""),
    recommend_to: String(r.recommend_to ?? ""),
    rec_score: r.rec_score === null || r.rec_score === undefined ? null : Number(r.rec_score),
    rec_reason: String(r.rec_reason ?? ""),
    rec_at: r.rec_at ? iso(r.rec_at) : null,
    created_at: iso(r.created_at),
    updated_at: iso(r.updated_at),
  };
}

const isUniqueViolation = (e: unknown) => (e as { code?: string } | null)?.code === "23505";

const insertSql = `INSERT INTO books (title, author, isbn, cover_url, description, categories, status, rating,
    started_at, finished_at, note, highlight, why_read, one_line, recommend_to, rec_score, rec_reason, rec_at, created_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, COALESCE($19::timestamptz, now()))`;

function insertParams(r: BookRow): unknown[] {
  return [r.title, r.author, r.isbn, r.cover_url, r.description, r.categories, r.status, r.rating,
    r.started_at, r.finished_at, r.note, r.highlight, r.why_read, r.one_line, r.recommend_to,
    r.rec_score, r.rec_reason, r.rec_at, r.created_at ?? null];
}

export class PgRepo implements BookRepo {
  private sql: Sql;
  private ready: Promise<void> | null = null;

  constructor(sql: Sql) {
    this.sql = sql;
  }

  /** 第一次使用時建立資料表並套用尚未執行的 migration（之後是 no-op）。失敗時下次再試。 */
  private ensureSchema(): Promise<void> {
    this.ready ??= this.migrate().catch((e) => {
      this.ready = null;
      throw e;
    });
    return this.ready;
  }

  private async migrate(): Promise<void> {
    await this.sql.query(`CREATE TABLE IF NOT EXISTS schema_version (version int PRIMARY KEY)`);
    for (let attempt = 0; ; attempt++) {
      const [row] = await this.sql.query(`SELECT COALESCE(MAX(version), 0) AS v FROM schema_version`);
      const current = Number(row.v);
      if (current >= MIGRATIONS.length) return;
      const statements = MIGRATIONS.slice(current).flatMap((stmts, i) => [
        ...stmts.map((text) => ({ text, params: [] as unknown[] })),
        { text: `INSERT INTO schema_version (version) VALUES ($1)`, params: [current + i + 1] },
      ]);
      try {
        await this.sql.transaction(statements);
        return;
      } catch (e) {
        // 另一個請求同時在套用（版本號重複）：重新讀一次版本
        if (isUniqueViolation(e) && attempt < 2) continue;
        throw e;
      }
    }
  }

  async list(): Promise<Book[]> {
    await this.ensureSchema();
    const rows = await this.sql.query(`SELECT ${COLUMNS} FROM books ORDER BY created_at`);
    return rows.map(toBook);
  }

  async create(row: BookRow): Promise<Book> {
    await this.ensureSchema();
    try {
      const [r] = await this.sql.query(`${insertSql} RETURNING ${COLUMNS}`, insertParams(row));
      return toBook(r);
    } catch (e) {
      if (isUniqueViolation(e)) throw duplicateIsbn();
      throw e;
    }
  }

  async update(id: string, row: BookRow): Promise<Book> {
    if (!UUID_RE.test(id)) throw notFound();
    await this.ensureSchema();
    try {
      const rows = await this.sql.query(
        `UPDATE books SET title = $1, author = $2, isbn = $3, cover_url = $4, description = $5, categories = $6,
           status = $7, rating = $8, started_at = $9, finished_at = $10, note = $11, highlight = $12, why_read = $13,
           one_line = $14, recommend_to = $15, rec_score = $16, rec_reason = $17, rec_at = $18,
           updated_at = now()
         WHERE id = $19 RETURNING ${COLUMNS}`,
        [row.title, row.author, row.isbn, row.cover_url, row.description, row.categories, row.status, row.rating,
          row.started_at, row.finished_at, row.note, row.highlight, row.why_read, row.one_line, row.recommend_to,
          row.rec_score, row.rec_reason, row.rec_at, id],
      );
      if (!rows.length) throw notFound();
      return toBook(rows[0]);
    } catch (e) {
      if (isUniqueViolation(e)) throw duplicateIsbn();
      throw e;
    }
  }

  async delete(id: string): Promise<void> {
    if (!UUID_RE.test(id)) throw notFound();
    await this.ensureSchema();
    const rows = await this.sql.query(`DELETE FROM books WHERE id = $1 RETURNING id`, [id]);
    if (!rows.length) throw notFound();
  }

  async importRows(rows: BookRow[]): Promise<number> {
    if (!rows.length) return 0;
    await this.ensureSchema();
    const existing = await this.sql.query(`SELECT isbn FROM books WHERE isbn IS NOT NULL`);
    const isbns = new Set(existing.map((r) => r.isbn as string));
    const statements = rows.map((row) => {
      const r = row.isbn && isbns.has(row.isbn) ? { ...row, isbn: null } : row;
      if (r.isbn) isbns.add(r.isbn);
      return { text: insertSql, params: insertParams(r) };
    });
    await this.sql.transaction(statements);
    return statements.length;
  }

  async applyPatches(patches: Map<string, Patch>): Promise<void> {
    await this.ensureSchema();
    const allowed = ["description", "cover_url", "categories", "isbn", "author"] as const;
    for (const [id, patch] of patches) {
      if (!UUID_RE.test(id)) continue;
      const write = async (fields: Patch) => {
        const keys = allowed.filter((k) => fields[k] !== undefined);
        if (!keys.length) return;
        const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
        await this.sql.query(`UPDATE books SET ${sets}, updated_at = now() WHERE id = $${keys.length + 1}`, [
          ...keys.map((k) => fields[k]),
          id,
        ]);
      };
      try {
        await write(patch);
      } catch (e) {
        // ISBN 已被別本書使用：不填 ISBN 再寫一次
        if (!isUniqueViolation(e) || !patch.isbn) throw e;
        const { isbn: _skip, ...rest } = patch;
        await write(rest);
      }
    }
  }
}
