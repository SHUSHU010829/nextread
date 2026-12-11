"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * 側欄（design/HANDOFF.md §3）。
 * 寬螢幕時在左邊，窄螢幕時靠 flex-wrap 換到上方。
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

const ITEMS = [
  { href: "/", label: "推薦", Icon: Sparkles },
  { href: "/shelf", label: "書櫃", Icon: Library },
  { href: "/me", label: "我的", Icon: User },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="主要導覽">
      <Link href="/" className="nav-brand">
        <span className="t-h2">NextRead</span>
        <span className="t-overline">Reading log</span>
      </Link>
      <div className="nav-items">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} className="nav-item" aria-current={active ? "page" : undefined}>
              <Icon />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
