import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Swan Brothers Project Planner",
  description: "A planning questionnaire for the Swan Brothers Outdoors website redesign."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
