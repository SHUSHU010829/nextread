import assert from "node:assert/strict";
import { test } from "node:test";
import { curl, easeTurn, STRIPS } from "./page-curl.ts";

const angles = (p: number) => {
  let sum = 0;
  return curl(p).map((s) => (sum += s.turn));
};
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test("還沒翻和翻完時紙是平的", () => {
  assert.equal(curl(0).length, STRIPS);
  angles(0).forEach((a) => near(a, 0));
  angles(1).forEach((a) => near(a, 180));
  for (const p of [0, 1]) curl(p).forEach((s) => near(s.shadeOut, 0));
});

test("翻到一半紙是彎的，外緣領先書脊，而且不會穿過書頁", () => {
  for (let p = 0.05; p < 1; p += 0.05) {
    const a = angles(p);
    for (let i = 1; i < a.length; i++) assert.ok(a[i] > a[i - 1]);
    assert.ok(a[0] >= 0 && a[a.length - 1] <= 180);
  }
});

test("相鄰紙條的陰影接得起來", () => {
  const s = curl(0.4);
  for (let i = 1; i < s.length; i++) near(s[i].shadeIn, s[i - 1].shadeOut);
});

test("超出範圍的進度會被夾住，緩動頭尾對齊", () => {
  assert.deepEqual(curl(-1), curl(0));
  assert.deepEqual(curl(2), curl(1));
  near(easeTurn(0), 0);
  near(easeTurn(1), 1);
});
