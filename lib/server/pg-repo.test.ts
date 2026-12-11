// 用 PGlite（在 Node 裡執行的真 Postgres）測試 PgRepo 的 SQL。
import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { toRow } from "./books.ts";
import { HttpError } from "./errors.ts";
import { MIGRATIONS, PgRepo, type Sql } from "./pg-repo.ts";

function pgliteSql(db: PGlite): Sql {
  return {
    query: async (text, params = []) => (await db.query<Record<string, unknown>>(text, params)).rows,
    transaction: async (statements) => {
      await db.transaction(async (tx) => {
        for (const s of statements) await tx.query(s.text, s.params);
      });
    },
  };
}

const status = (code: number) => (e: unknown) => e instanceof HttpError && e.status === code;

test("PgRepo against real Postgres", async () => {
  const db = new PGlite();
  const repo = new PgRepo(pgliteSql(db));
  try {
    assert.deepEqual(await repo.list(), []); // 自動建表

    const a = await repo.create(toRow({
      title: "挪威的森林", author: "村上春樹", isbn: "978-957-13-3082-5", status: "read", rating: 1,
      started_at: "2026-08-20", finished_at: "2026-09-01", categories: ["小說", "日本"], note: "很喜歡",
      highlight: "死不是生的對立面", why_read: "朋友推薦", one_line: "關於失去的故事", recommend_to: "想安靜一下的人",
    }));
    assert.match(a.id, /^[0-9a-f-]{36}$/);
    assert.equal(a.finished_at, "2026-09-01"); // 日期不受時區影響
    assert.equal(a.started_at, "2026-08-20");
    assert.equal(a.highlight, "死不是生的對立面");
    assert.equal(a.why_read, "朋友推薦");
    assert.equal(a.one_line, "關於失去的故事");
    assert.equal(a.recommend_to, "想安靜一下的人");
    assert.deepEqual(a.categories, ["小說", "日本"]);
    assert.equal(a.rating, 1);
    assert.match(a.created_at, /^\d{4}-\d{2}-\d{2}T.*Z$/);

    await assert.rejects(repo.create(toRow({ title: "別本", isbn: "9789571330825" })), status(409));

    const u = await repo.update(a.id, toRow({
      title: "挪威的森林", status: "read", rating: null, note: "重讀", started_at: "2026-10-01", highlight: "新畫的句子",
    }));
    assert.equal(u.started_at, "2026-10-01");
    assert.equal(u.highlight, "新畫的句子");
    assert.equal(u.one_line, ""); // 整筆更新：沒送的手帳欄位會清空
    assert.equal(u.rating, null);
    assert.equal(u.isbn, null);
    assert.equal(u.note, "重讀");
    assert.equal(u.created_at, a.created_at);
    await assert.rejects(repo.update("not-a-uuid", toRow({ title: "x" })), status(404));
    await assert.rejects(repo.update("00000000-0000-0000-0000-000000000000", toRow({ title: "x" })), status(404));

    // 匯入：保留 created_at；ISBN 跟現有書重複的清掉 ISBN
    const b = await repo.create(toRow({ title: "三體", isbn: "9789573327059" }));
    const n = await repo.importRows([
      { ...toRow({ title: "三體 平裝版", isbn: "9789573327059" }) },
      { ...toRow({ title: "人類大歷史", status: "read", rating: 0 }), created_at: "2026-07-01T08:00:00.000Z" },
    ]);
    assert.equal(n, 2);
    const list = await repo.list();
    assert.equal(list.length, 4);
    assert.equal(list.find((x) => x.title === "三體 平裝版")?.isbn, null);
    assert.equal(list.find((x) => x.title === "人類大歷史")?.created_at, "2026-07-01T08:00:00.000Z");

    // 補資料：ISBN 已被使用時只略過 ISBN
    await repo.applyPatches(new Map([
      [a.id, { description: "簡介", cover_url: "https://c", categories: ["Fiction"], isbn: "9789573327059" }],
    ]));
    const patched = (await repo.list()).find((x) => x.id === a.id)!;
    assert.equal(patched.description, "簡介");
    assert.deepEqual(patched.categories, ["Fiction"]);
    assert.equal(patched.isbn, null);

    await repo.delete(b.id);
    await assert.rejects(repo.delete(b.id), status(404));
    assert.equal((await repo.list()).length, 3);
  } finally {
    await db.close();
  }
});

test("importRows is all-or-nothing", async () => {
  const db = new PGlite();
  const repo = new PgRepo(pgliteSql(db));
  try {
    await repo.list();
    // 第二列違反 CHECK（標題空白）：整批撤銷
    const bad = { ...toRow({ title: "x" }), title: " " };
    await assert.rejects(repo.importRows([toRow({ title: "好書" }), bad]));
    assert.equal((await repo.list()).length, 0);
  } finally {
    await db.close();
  }
});

test("migrates an existing v1 table without losing data", async () => {
  const db = new PGlite();
  try {
    // 模擬已上線的舊版資料表（沒有 schema_version）
    await db.query(MIGRATIONS[0][0]);
    await db.query(`INSERT INTO books (title, status, rating) VALUES ('舊書', 'read', 1)`);
    const repo = new PgRepo(pgliteSql(db));

    const [old] = await repo.list();
    assert.equal(old.title, "舊書");
    assert.equal(old.rating, 1);
    assert.equal(old.rec_score, null);

    const dropped = await repo.create(toRow({ title: "棄讀的書", status: "dropped" }));
    assert.equal(dropped.status, "dropped");
    assert.equal(dropped.rating, -1); // 棄讀預設不喜歡
    const fav = await repo.create(toRow({ title: "最愛", status: "read", rating: 2 }));
    assert.equal(fav.rating, 2);
    const want = await repo.create(toRow({
      title: "想讀的書", status: "want", rating: 1, rec_score: 82.4, rec_reason: "像你喜歡的書", rec_at: "2026-11-24T10:00:00.000Z",
    }));
    assert.equal(want.rating, null); // 想讀不能評價
    assert.equal(want.rec_score, 82);
    assert.equal(want.rec_reason, "像你喜歡的書");
    assert.equal(want.rec_at, "2026-11-24T10:00:00.000Z");

    // 第二個 repo（另一個請求）不會重複套用
    const again = new PgRepo(pgliteSql(db));
    assert.equal((await again.list()).length, 4);
    const versions = await db.query<{ version: number }>(`SELECT version FROM schema_version ORDER BY version`);
    assert.deepEqual(versions.rows.map((r) => r.version), [1, 2, 3]);
  } finally {
    await db.close();
  }
});
