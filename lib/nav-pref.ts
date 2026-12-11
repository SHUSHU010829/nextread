/**
 * 側欄收起／展開的偏好。跟主題一樣掛在 <html> 上（data-nav），
 * 並在第一次繪製前由 inline script 補上，避免側欄先寬一下再縮。
 */

export const NAV_KEY = "nextread-nav";

export type NavState = "expanded" | "collapsed";

export const DEFAULT_NAV: NavState = "expanded";

export function readNav(): NavState {
  try {
    return localStorage.getItem(NAV_KEY) === "collapsed" ? "collapsed" : DEFAULT_NAV;
  } catch {
    return DEFAULT_NAV;
  }
}

export function applyNav(state: NavState): void {
  document.documentElement.setAttribute("data-nav", state);
}

export const NAV_SCRIPT = `(function(){try{document.documentElement.setAttribute("data-nav",localStorage.getItem("${NAV_KEY}")==="collapsed"?"collapsed":"expanded")}catch(e){}})()`;
