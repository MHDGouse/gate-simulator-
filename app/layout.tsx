import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GATE Simulator",
  description: "Practice GATE PYQs with instant scoring and AI-classified topics",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
