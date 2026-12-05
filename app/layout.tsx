import type { Metadata } from "next";
import { Inter, Rubik } from "next/font/google";
import Header from "@/components/Header";
import { usingDemoData } from "@/lib/listings";
import { KEEP_PROMISE, TRADE_PROMISE } from "@/lib/sets";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const rubik = Rubik({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-rubik" });

// Every page checks who is signed in, so render on each request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Monster Marketplace — buy, sell and trade cards",
  description: "A marketplace for collectors to buy, sell and trade trading cards, organised by set.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${rubik.variable}`}>
      <body>
        <Header />
        {usingDemoData && (
          <div className="banner"><div className="wrap">Preview mode: showing example listings. Connect the database to see real ones.</div></div>
        )}
        {children}
        <footer className="site-footer">
          <div className="wrap"><strong style={{ color: "var(--ink)" }}>{KEEP_PROMISE}</strong> {TRADE_PROMISE} Listing is always free. · © {new Date().getFullYear()} Monster Marketplace. Not affiliated with any card publisher.</div>
        </footer>
      </body>
    </html>
  );
}
