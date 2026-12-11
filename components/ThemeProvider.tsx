"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  applyTheme,
  DEFAULT_THEME,
  readTheme,
  resolveTheme,
  systemTheme,
  THEME_KEY,
  type Resolved,
  type Theme,
} from "@/lib/theme";

interface ThemeState {
  /** 使用者選的偏好：light／dark／system。 */
  theme: Theme;
  /** 現在實際套用的主題。 */
  resolved: Resolved;
  setTheme: (t: Theme) => void;
}

const Ctx = createContext<ThemeState | null>(null);

export function useTheme(): ThemeState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTheme must be used inside ThemeProvider");
  return v;
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  // 用 lazy initializer 讀 localStorage，跟 layout 裡的 inline script 同一個來源，
  // React 的初始狀態才會跟 DOM 上已經有的 data-theme 一致。
  const [theme, setThemeState] = useState<Theme>(() => (typeof window === "undefined" ? DEFAULT_THEME : readTheme()));
  const [resolved, setResolved] = useState<Resolved>(() =>
    typeof window === "undefined" ? "light" : resolveTheme(readTheme()),
  );

  // 開發模式下 Strict Mode 會重掛一次，把 <html> 上非 JSX 來源的屬性清掉
  // （含 inline script 設的那個），所以在繪製前補回來。正式環境是 no-op。
  useLayoutEffect(() => {
    applyTheme(resolved);
  }, [resolved]);

  // 偏好是「跟系統」時，作業系統中途換色也要跟著換。
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setResolved(systemTheme());
    mq.addEventListener("change", onChange);
    onChange();
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  // 同一個帳號開了多個分頁時，一起切換。
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== THEME_KEY) return;
      const next = readTheme();
      setThemeState(next);
      setResolved(resolveTheme(next));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    setResolved(resolveTheme(next));
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // 無痕模式等情況下存不了，就只在這個分頁生效。
    }
  }, []);

  const value = useMemo(() => ({ theme, resolved, setTheme }), [theme, resolved, setTheme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
