"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useLayoutEffect, useState } from "react";
import { applyNav, DEFAULT_NAV, NAV_KEY, readNav, type NavState } from "@/lib/nav-pref";
import { IconBook, IconChevronLeft, IconLogo, IconSparkle, IconUser } from "./icons";
import ThemeToggle from "./ThemeToggle";

/** 雙語並置是品牌語氣的一部分：中文帶情緒，英文補說明。 */
const ITEMS = [
  { href: "/", label: "推薦", en: "Recommend", Icon: IconSparkle },
  { href: "/shelf", label: "書櫃", en: "Shelf", Icon: IconBook },
  { href: "/me", label: "我的", en: "Profile", Icon: IconUser },
];

/**
 * 側欄：桌機是左側的直欄（可收起成圖示列），手機變成底部的分頁列。
 * 平面、1px 細框、選中用城信藍——沒有陰影，深淺靠顏色與留白。
 */
export default function Nav() {
  const path = usePathname();
  const [nav, setNav] = useState<NavState>(() => (typeof window === "undefined" ? DEFAULT_NAV : readNav()));

  // 開發模式 Strict Mode 重掛時 React 會清掉 inline script 設的屬性，繪製前補回來。
  useLayoutEffect(() => {
    applyNav(nav);
  }, [nav]);

  const toggle = useCallback(() => {
    setNav((prev) => {
      const next: NavState = prev === "collapsed" ? "expanded" : "collapsed";
      try {
        localStorage.setItem(NAV_KEY, next);
      } catch {
        // 存不了就只在這個分頁生效。
      }
      return next;
    });
  }, []);

  const collapsed = nav === "collapsed";

  return (
    <nav className="nav" aria-label="主選單">
      <div className="nav-brand">
        <Link href="/" className="nav-logo" aria-label="nextread 首頁">
          <IconLogo size={34} />
        </Link>
        <span className="nav-wordmark">
          <b>nextread</b>
          <small>下一本，讀什麼？</small>
        </span>
      </div>

      <p className="nav-eyebrow">MENU／選單</p>

      <div className="nav-items">
        {ITEMS.map(({ href, label, en, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={"nav-item" + (active ? " active" : "")}
              aria-current={active ? "page" : undefined}
              title={label}
            >
              <span className="nav-icon">
                <Icon />
              </span>
              <span className="nav-text">
                <span className="nav-label">{label}</span>
                <span className="nav-en">{en}</span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="nav-foot">
        <p className="nav-eyebrow">APPEARANCE／外觀</p>
        <div className="nav-theme-seg">
          <ThemeToggle variant="seg" />
        </div>
        <div className="nav-theme-icon">
          <ThemeToggle variant="icon" />
        </div>
        <button
          className="nav-collapse"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "展開側欄" : "收起側欄"}
          title={collapsed ? "展開側欄" : "收起側欄"}
        >
          <span className="nav-icon">
            <IconChevronLeft />
          </span>
          <span className="nav-text">
            <span className="nav-label">收起</span>
          </span>
        </button>
      </div>
    </nav>
  );
}
