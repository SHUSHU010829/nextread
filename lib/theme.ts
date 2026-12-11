/**
 * 主題（亮／暗／跟著系統）的共用定義。
 *
 * 存的是「偏好」（可能是 system），掛到 <html data-theme> 的一定是解析後的
 * light 或 dark，所以 CSS 只要處理兩種狀態（見 app/tokens.css）。
 */

export const THEME_KEY = "nextread-theme";

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];
/** 真正套用到畫面上的主題。 */
export type Resolved = "light" | "dark";

export const DEFAULT_THEME: Theme = "system";

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

/** 讀出存下來的偏好；沒有或壞掉就回預設值。 */
export function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return isTheme(v) ? v : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function systemTheme(): Resolved {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(theme: Theme): Resolved {
  return theme === "system" ? systemTheme() : theme;
}

export function applyTheme(resolved: Resolved): void {
  document.documentElement.setAttribute("data-theme", resolved);
}

/**
 * 在瀏覽器解析 HTML 時同步跑的那段程式：第一次繪製之前就把 data-theme 補上，
 * 所以不會先閃一下亮色再變暗（見 Next.js 的 preventing-flash-before-hydration）。
 * 跟上面的 readTheme／resolveTheme 讀同一個來源，狀態才不會對不起來。
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export const THEME_LABELS: Record<Theme, string> = {
  light: "亮色",
  dark: "暗色",
  system: "跟系統",
};
