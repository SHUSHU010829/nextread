import type { Metadata, Viewport } from "next";
import { Caveat, IBM_Plex_Mono, Iansui, Noto_Sans_TC, Noto_Serif_TC } from "next/font/google";
import AppProvider from "@/components/AppProvider";
import ThemeProvider from "@/components/ThemeProvider";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// 字體（design/HANDOFF.md §1）。變數名對應 app/tokens.css 的 --font-* 第一順位。
const serif = Noto_Serif_TC({ weight: "600", subsets: ["latin"], variable: "--font-noto-serif", display: "swap" });
const sans = Noto_Sans_TC({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });
const mono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-plex-mono", display: "swap" });
// 手寫體，只有閱讀手帳用得到（見 app/tokens.css 的 --font-hand）
const caveat = Caveat({ weight: ["500", "600", "700"], subsets: ["latin"], variable: "--font-caveat", display: "swap" });
const iansui = Iansui({ weight: "400", subsets: ["latin"], variable: "--font-iansui", display: "swap" });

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
    // bg-canvas，亮色與深色各一（見 app/tokens.css）
    { media: "(prefers-color-scheme: light)", color: "#f5f1e8" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1a17" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme 先給 light，下面的 inline script 會在第一次繪製前改成實際的主題。
    <html
      lang="zh-Hant-TW"
      data-theme="light"
      className={`${serif.variable} ${sans.variable} ${mono.variable} ${caveat.variable} ${iansui.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <AppProvider>{children}</AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
