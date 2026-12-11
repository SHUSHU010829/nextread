// 線條圖示（24×24，跟著文字顏色）。
type P = { size?: number };

const svg = (size: number, children: React.ReactNode) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

export const IconSparkle = ({ size = 22 }: P) =>
  svg(size, (
    <>
      <path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.5l-1.8-5L5 9.7l5.2-1.8L12 3z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
    </>
  ));

export const IconBook = ({ size = 22 }: P) =>
  svg(size, (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    </>
  ));

export const IconUser = ({ size = 22 }: P) =>
  svg(size, (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ));

export const IconPlus = ({ size = 18 }: P) => svg(size, <path d="M12 5v14M5 12h14" />);

export const IconSend = ({ size = 18 }: P) =>
  svg(size, (
    <>
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </>
  ));

export const IconArrow = ({ size = 16 }: P) => svg(size, <path d="M7 17L17 7M8 7h9v9" />);

export const IconSun = ({ size = 18 }: P) =>
  svg(size, (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
    </>
  ));

export const IconMoon = ({ size = 18 }: P) =>
  svg(size, <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />);

export const IconSystem = ({ size = 18 }: P) =>
  svg(size, (
    <>
      <rect x="2.5" y="4" width="19" height="13" rx="2" />
      <path d="M8.5 21h7M12 17v4" />
    </>
  ));

/** 收起／展開側欄。 */
export const IconChevronLeft = ({ size = 18 }: P) => svg(size, <path d="M14.5 6l-6 6 6 6" />);

/**
 * 站台 logo（打開的書）。跟 app/icon.svg 是同一張圖的兩份複本，
 * 改這裡時請一起改 app/icon.svg（favicon／PWA 圖示用的那份）。
 * 配色跟著 Relianz：底 城信藍 #005FA2、書頁白、書頁線 友善棕 #BE9F86。
 */
export const IconLogo = ({ size = 38 }: P) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
    <rect width="64" height="64" rx="14" fill="#005FA2" />
    <g transform="translate(32 32.6) scale(1.2) translate(-32 -32.6)">
      <path d="M32 21c-4.5-3.2-10.5-4.2-17-3.2v26.4c6.5-1 12.5 0 17 3.2 4.5-3.2 10.5-4.2 17-3.2V17.8c-6.5-1-12.5 0-17 3.2z" fill="#fff" />
      <path d="M32 21v26.4" stroke="#005FA2" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M19.5 24.5c3.4-.3 6.6.3 9 1.6M19.5 30c3.4-.3 6.6.3 9 1.6M44.5 24.5c-3.4-.3-6.6.3-9 1.6M44.5 30c-3.4-.3-6.6.3-9 1.6"
        stroke="#BE9F86"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  </svg>
);
