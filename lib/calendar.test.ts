import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, addMonths, monthGrid, spellDay } from "./calendar.ts";

test("月曆固定六週，從星期日開始，包含整個月", () => {
  for (const [y, m, days] of [[2026, 2, 28], [2024, 2, 29], [2026, 12, 31]]) {
    const grid = monthGrid(y, m);
    assert.equal(grid.length, 42);
    assert.equal(new Date(grid[0] + "T00:00:00Z").getUTCDay(), 0);
    const key = `${y}-${String(m).padStart(2, "0")}`;
    assert.equal(grid.filter((d) => d.startsWith(key)).length, days);
  }
});

test("移動日期會跨月跨年，換月時停在月底", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2026-01-15", -1), "2025-12-15");
  assert.equal(addMonths("2024-02-29", 12), "2025-02-28");
});

test("日期唸法", () => assert.equal(spellDay("2026-09-01"), "2026 年 9 月 1 日"));
