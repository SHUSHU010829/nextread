"use client";

import { useTheme } from "./ThemeProvider";
import Switch from "./Switch";

/**
 * 深色主題開關（design/HANDOFF.md §4 我的閱讀）。
 * 關掉時回到「跟系統」，而不是鎖死在亮色——使用者沒有特別選擇時，
 * 跟著系統走才是預設行為。
 */
export default function ThemeSwitch() {
  const { resolved, setTheme } = useTheme();
  return <Switch label="深色主題" checked={resolved === "dark"} onChange={(on) => setTheme(on ? "dark" : "system")} />;
}
