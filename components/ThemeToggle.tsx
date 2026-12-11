"use client";

import { THEME_LABELS, THEMES, type Theme } from "@/lib/theme";
import { IconMoon, IconSun, IconSystem } from "./icons";
import { useTheme } from "./ThemeProvider";

const ICONS: Record<Theme, (p: { size?: number }) => React.ReactElement> = {
  light: IconSun,
  dark: IconMoon,
  system: IconSystem,
};

/**
 * 主題切換。
 * - `seg`：亮／暗／跟系統三選一，側欄展開時用。
 * - `icon`：一顆按鈕輪流切換，側欄收起時和手機底欄用。
 */
export default function ThemeToggle({ variant = "seg" }: { variant?: "seg" | "icon" }) {
  const { theme, setTheme } = useTheme();

  if (variant === "icon") {
    const Icon = ICONS[theme];
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
    return (
      <button
        className="theme-cycle"
        onClick={() => setTheme(next)}
        title={`主題：${THEME_LABELS[theme]}（點一下切到${THEME_LABELS[next]}）`}
        aria-label={`主題：${THEME_LABELS[theme]}。點一下切到${THEME_LABELS[next]}`}
      >
        <Icon size={20} />
      </button>
    );
  }

  return (
    <div className="theme-seg" role="group" aria-label="外觀主題">
      {THEMES.map((t) => {
        const Icon = ICONS[t];
        const on = theme === t;
        return (
          <button
            key={t}
            className={on ? "on" : ""}
            onClick={() => setTheme(t)}
            aria-pressed={on}
            title={THEME_LABELS[t]}
          >
            <Icon size={16} />
            <span>{THEME_LABELS[t]}</span>
          </button>
        );
      })}
    </div>
  );
}
