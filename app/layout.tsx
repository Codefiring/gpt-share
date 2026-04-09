import "./globals.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GPT Share",
  description: "Share and organize ChatGPT answers in a tree-based markdown workspace.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
