// 日期欄位的月曆：只用 YYYY-MM-DD 字串與 UTC 計算，不受時區影響。

const DAY = 86400000;
const pad = (n: number, len = 2) => String(n).padStart(len, "0");
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** month 是 1–12；超出範圍會進位（13 月就是隔年 1 月）。 */
export function dayOf(year: number, month: number, day: number): string {
  return iso(Date.UTC(year, month - 1, day));
}

export function parts(d: string): { year: number; month: number; day: number } {
  const [year, month, day] = d.split("-").map(Number);
  return { year, month, day };
}

export function addDays(d: string, n: number): string {
  return iso(Date.parse(d + "T00:00:00Z") + n * DAY);
}

/** 往前後移幾個月；那個月沒有這一天時停在月底（1/31 往後一個月是 2/28）。 */
export function addMonths(d: string, n: number): string {
  const { year, month, day } = parts(d);
  const last = parts(dayOf(year, month + n + 1, 0)).day;
  return dayOf(year, month + n, Math.min(day, last));
}

/** 某個月的月曆：從星期日開始，固定六週，切換月份時高度不會跳。 */
export function monthGrid(year: number, month: number): string[] {
  const first = dayOf(year, month, 1);
  const start = addDays(first, -new Date(first + "T00:00:00Z").getUTCDay());
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** 2026-09-01 → 2026 年 9 月 1 日。 */
export function spellDay(d: string): string {
  const { year, month, day } = parts(d);
  return `${year} 年 ${month} 月 ${day} 日`;
}

/** 這個字串屬於哪個月（YYYY-MM）。 */
export const monthKey = (year: number, month: number) => `${pad(year, 4)}-${pad(month)}`;
