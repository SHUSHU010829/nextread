"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./AppProvider";
import { IconLogo } from "./icons";

/**
 * 頂部導覽列。
 * 選項還不多，所以寬螢幕就是一條 topbar（不是側欄）；窄螢幕收成漢堡選單。
 * 「推薦」不是一個頁面，是右邊那顆特別的按鈕，點了直接跳出提問視窗。
 * 圖示是 Lucide 的 Sparkles／Library／User，stroke 1.5、20px。
 */

const Sparkles = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
  </svg>
);

const Library = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="m16 6 4 14" />
    <path d="M12 6v14" />
    <path d="M8 8v12" />
    <path d="M4 4v16" />
  </svg>
);

const User = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <circle cx="12" cy="8" r="5" />
    <path d="M20 21a8 8 0 0 0-16 0" />
  </svg>
);

const Notebook = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M2 6h4" />
    <path d="M2 10h4" />
    <path d="M2 14h4" />
    <path d="M2 18h4" />
    <rect width="16" height="20" x="4" y="2" rx="2" />
    <path d="M16 2v20" />
  </svg>
);

const Menu = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M4 6h16" />
    <path d="M4 12h16" />
    <path d="M4 18h16" />
  </svg>
);

const Close = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const ITEMS = [
  { href: "/", label: "書櫃", Icon: Library },
  { href: "/journal", label: "手帳", Icon: Notebook },
  { href: "/me", label: "我的", Icon: User },
];

export default function Nav() {
  const path = usePathname();
  const { openRecommend } = useApp();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 換頁就把選單收起來
  useEffect(() => setOpen(false), [path]);

  // 點外面或按 Esc 關掉選單
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const links = ITEMS.map(({ href, label, Icon }) => {
    const active = href === "/" ? path === "/" : path.startsWith(href);
    return (
      <Link key={href} href={href} className="nav-item" aria-current={active ? "page" : undefined}>
        <Icon />
        {label}
      </Link>
    );
  });

  const recommendBtn = (
    <button type="button" className="nav-cta" onClick={() => { setOpen(false); openRecommend(); }}>
      <Sparkles />
      推薦
    </button>
  );

  return (
    <header className="nav" ref={menuRef}>
      <Link href="/" className="nav-brand" aria-label="NextRead 首頁">
        <IconLogo size={36} />
      </Link>

      {/* 寬螢幕：導覽直接攤在列上 */}
      <nav className="nav-items" aria-label="主要導覽">
        {links}
        {recommendBtn}
      </nav>

      {/* 窄螢幕：漢堡 */}
      <button
        type="button"
        className="nav-burger"
        aria-label={open ? "關閉選單" : "開啟選單"}
        aria-expanded={open}
        aria-controls="nav-menu"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <Close /> : <Menu />}
      </button>
      <nav id="nav-menu" className="nav-menu" aria-label="主要導覽" hidden={!open}>
        {links}
        {recommendBtn}
      </nav>
    </header>
  );
}
