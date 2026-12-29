// 封面網址轉成較高解析度的版本（顯示時轉換，已存的封面也會變清楚）。

/**
 * - Google Books：拿掉 edge=curl（右下角的捲頁效果），加上 fife 要求較大的圖。
 * - Open Library：-S／-M 換成 -L（大圖）。
 * 其他網址原樣回傳。
 */
export function hiResCover(url: string): string {
  if (!url) return url;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  if (/(^|\.)books\.google\.[a-z.]+$/.test(u.hostname) && u.pathname.includes("/content")) {
    u.protocol = "https:";
    u.searchParams.delete("edge");
    u.searchParams.set("fife", "w800-h1200");
    return u.toString();
  }
  if (u.hostname === "covers.openlibrary.org") {
    u.pathname = u.pathname.replace(/-[SM]\.jpg$/, "-L.jpg");
    return u.toString();
  }
  return url;
}

/**
 * 沒有封面圖時，書封底色從這六個材質色裡挑一個（design/HANDOFF.md §4 書封）。
 * 刻意不含 brick：DESIGN.md 規定紅磚一個畫面最多一處，不適合拿來隨機分配。
 */
export const COVER_MATERIALS = ["oat", "khaki", "wood", "concrete", "dusty-blue", "dusty-rose"] as const;

export type CoverMaterial = (typeof COVER_MATERIALS)[number];

/** FNV-1a：短字串夠分散，而且在各平台上結果一致。 */
export function hashKey(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * 用書的 id（沒有 id 就用書名）雜湊出固定的材質色，
 * 同一本書在列表、手帳、書櫃裡都會是同一個顏色，重新整理也不會變。
 */
export function coverMaterial(key: string): CoverMaterial {
  return COVER_MATERIALS[hashKey(key) % COVER_MATERIALS.length];
}
