import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geist = localFont({
  src: "../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Company Search | FileSure",
  description: "Search the FileSure directory by company name, former name or CIN.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={geist.className}><body>{children}</body></html>;
}
