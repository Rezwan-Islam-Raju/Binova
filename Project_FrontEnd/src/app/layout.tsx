import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Binova — Shop management",
  description: "A clear, thoughtful workspace for running your shop.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body>{children}</body>
    </html>
  );
}
