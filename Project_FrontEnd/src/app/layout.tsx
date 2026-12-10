import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DM_Mono, DM_Sans, Manrope } from "next/font/google";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { RouteProgress, ToastHost } from "@/components/ui";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const dmMono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-dm-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Binova — Shop management",
  description: "A clear, thoughtful workspace for running your shop.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${theme === "dark" ? "dark " : ""}${manrope.variable} ${dmSans.variable} ${dmMono.variable}`}
    >
      <body>
        <ThemeProvider initialTheme={theme}>
          <RouteProgress />
          {children}
          <ToastHost />
        </ThemeProvider>
      </body>
    </html>
  );
}
