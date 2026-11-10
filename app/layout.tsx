import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";
import "sileo/styles.css";
import { Providers } from "@/components/providers";

const themeInitScript = `(() => {
  try {
    const saved = window.localStorage.getItem("cubicle-theme") || window.sessionStorage.getItem("cubicle-theme");
    const dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch {}
})();`;

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const heading = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Cubicle Members Portal",
  description: "The Cubicle workspace members portal",
  icons: {
    icon: "/sidebar-brand-mark.png",
    shortcut: "/sidebar-brand-mark.png",
    apple: "/sidebar-brand-mark.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${heading.variable} root`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
