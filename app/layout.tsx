import { PageTransition } from "@/components/page-transition";
import { SiteSignals } from "@/components/site-signals";
import type { Metadata } from "next";
import { Jersey_25, VT323 } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { CommandPalette } from "@/components/command-palette";
import { Analytics } from "@/components/analytics";
import { Toaster } from "sonner";
import { preconnect } from "react-dom";
import type { Viewport } from "next";

// Display: "Jersey 25" — a pixelated varsity jersey-number face, kept for big
// page titles + the hero as brand identity. Body/UI text is a clean modern sans
// (set in globals.css) to match the navbar.
const pixelDisplay = Jersey_25({
  weight: "400",
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});
// Data: monospace pixel digits for value/year/# columns and prices (brand accent).
const pixelData = VT323({
  weight: "400",
  variable: "--font-data",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Coqui Cardboard — collecting tools & guides",
    template: "%s · Coqui Cardboard",
  },
  description:
    "Coqui Cardboard: tools and guides for sports-card collectors. Track complete vaults for Michael Jordan, Kobe Bryant, Roberto Clemente and Harmon Killebrew — grade your copies, follow market value, build a want list, and share your collection.",
  // Google Search Console (HTML-tag method). Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
  // to the token from the property; omitted when unset.
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#efe6cd" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1712" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (process.env.R2_PUBLIC_URL) preconnect(new URL(process.env.R2_PUBLIC_URL).origin);
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${pixelDisplay.variable} ${pixelData.variable} h-full`}
    >
      <head>
        {/* Flags a visitor who has a session cookie before first paint, so the cached
            "Sign in" button can be hidden instead of flashing for signed-in users. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(/(?:^|; )sb-[^=]*-auth-token/.test(document.cookie))document.documentElement.dataset.session="1"}catch(e){}try{var p=localStorage.getItem("cc-palette");if(p==="amber"||p==="gameboy")document.documentElement.dataset.palette=p}catch(e){}` }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <Providers>
          <SiteNav />
          <CommandPalette />
          <main className="flex-1 pt-[5.5rem]"><PageTransition>{children}</PageTransition></main>
          <SiteFooter />
          <Toaster
            theme="system"
            position="bottom-right"
            closeButton
            // Follow the site palette (incl. amber / Game Boy) instead of the OS light/dark.
            style={{ "--normal-bg": "var(--card)", "--normal-text": "var(--foreground)", "--normal-border": "var(--border)" } as React.CSSProperties}
            toastOptions={{ className: "rounded-xl border border-border/50" }}
          />
          {/* Global CRT / scanline overlay — sits above content, never blocks clicks. */}
          <div className="crt-overlay" aria-hidden="true" />
        </Providers>
        <Analytics />
        <SiteSignals />
      </body>
    </html>
  );
}
