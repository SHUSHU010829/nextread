"use client";

import { useEffect, useState } from "react";

/** 監看 media query（SSR 時一律回傳 false，掛載後才更新）。 */
export function useMedia(query: string): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  return on;
}

/** 手機版（單頁手帳、書架一排放少一點）。 */
export const NARROW = "(max-width: 760px)";
