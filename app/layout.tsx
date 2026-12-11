import type { Metadata, Viewport } from "next";
import AppProvider from "@/components/AppProvider";
import ThemeProvider from "@/components/ThemeProvider";
import { NAV_SCRIPT } from "@/lib/nav-pref";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "nextread｜下一本，讀什麼？",
    template: "%s｜nextread",
  },
  description: "記錄讀過的每一本書，依照你的口味推薦下一本。",
  applicationName: "nextread",
  appleWebApp: { title: "nextread", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    // 清爽白 / 深色主題的頁底（見 app/tokens.css）
    { media: "(prefers-color-scheme: light)", color: "#f5f3f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1b26" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme 先給 light，下面的 inline script 會在第一次繪製前改成實際的主題。
    <html lang="zh-Hant" data-theme="light" data-nav="expanded" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${THEME_SCRIPT};${NAV_SCRIPT}` }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/*
          Relianz 的字體：標題 Libre Baskerville（Baskerville 的可嵌入替代，見 handoff
          CAVEATS）＋ Noto Serif TC，內文 Noto Sans TC。
          Caveat／Iansui 留著給閱讀手帳的手寫感，那是產品本身的設計。
        */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Noto+Serif+TC:wght@500;600;700&family=Noto+Sans+TC:wght@400;500;700&family=Caveat:wght@500;600;700&family=Iansui&display=swap"
        />
      </head>
      <body>
        <ThemeProvider>
          <AppProvider>{children}</AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
