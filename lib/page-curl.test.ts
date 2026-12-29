import assert from "node:assert/strict";
import { test } from "node:test";
import { createPaper, easeTurn, foldSheet, settled, shades, stepPaper, STRIPS } from "./page-curl.ts";

const area = (p: readonly (readonly [number, number])[]) =>
  Math.abs(p.reduce((sum, [x, y], i) => sum + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;

/** 讓手在 ms 內從 from 走到 to，回傳紙躺平花的時間（ms）。 */
function turn(from: 0 | 180, to: 0 | 180, ms: number, each?: (angle: number[]) => void): number {
  const paper = createPaper(from);
  for (let t = 0; t < 3000; t += 1000 / 60) {
    stepPaper(paper, from + (to - from) * easeTurn(Math.min(1, t / ms)), 1 / 60);
    each?.(paper.angle);
    if (t > ms && settled(paper, to)) return t;
  }
  return Infinity;
}

test("摺片拼起來剛好是整頁", () => {
  for (const hinge of ["l", "r"] as const) {
    for (const grab of [-1, 0, 0.7, 1]) {
      const folds = foldSheet(600, 760, hinge, grab);
      assert.equal(folds.length, STRIPS);
      const total = folds.reduce((sum, f) => sum + area(f.polygon), 0);
      // 只多出接縫重疊的那一點點
      assert.ok(total >= 600 * 760 && total < 600 * 760 * 1.03, `${hinge} ${grab}: ${total}`);
      for (const { box } of folds) assert.ok(box.x >= 0 && box.x + box.w <= 600 && box.w > 0 && box.h > 0);
    }
  }
});

test("第一條摺線就是書脊", () => {
  const [left] = foldSheet(600, 760, "l", 0.8);
  const [right] = foldSheet(600, 760, "r", 0.8);
  assert.deepEqual([left.origin[0], ...left.axis], [0, 0, 1]);
  assert.deepEqual([right.origin[0], ...right.axis], [600, 0, 1]);
});

test("手帶過去，紙會自己躺平，往回也一樣", () => {
  assert.ok(turn(0, 180, 700) < 1600);
  assert.ok(turn(180, 0, 700) < 1600);
});

test("紙是軟的：外緣先走，而且永遠不會穿過書頁", () => {
  let bend = 0;
  turn(0, 180, 700, (a) => {
    bend = Math.max(bend, a[a.length - 1] - a[0]);
    assert.ok(a.every((x) => x >= 0 && x <= 180));
  });
  assert.ok(bend > 60, `只彎了 ${bend}`);
});

test("手停在半路時紙會停住，躺平時沒有陰影", () => {
  const paper = createPaper(0);
  assert.ok(shades(paper).every((s) => s === 0));
  for (let i = 0; i < 300; i++) stepPaper(paper, 80, 1 / 60);
  assert.ok(paper.speed.every((v) => Math.abs(v) < 1));
  assert.equal(shades(paper).length, STRIPS + 1);
});
