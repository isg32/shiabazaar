import type { Metadata } from "next";
// Fonts are self-hosted from npm so builds don't depend on fetching Google Fonts.
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import { AuthProvider } from "./auth-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Shia Bazaar — Islamic Books & Gifts",
    template: "%s | Shia Bazaar",
  },
  description:
    "Discover a curated collection of Islamic and religious books, gifts, and more.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased bg-canvas text-body">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
