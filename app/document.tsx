import { Analytics } from "@vercel/analytics/next";
import { Funnel_Display, Instrument_Sans } from "next/font/google";
import { PendingAnalytics } from "./analytics";

const funnelDisplay = Funnel_Display({
  variable: "--font-funnel-display",
  subsets: ["latin"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

// The document shell shared by the two root layouts: the marketing site (English) and a
// public changelog (the workspace's language). Fonts stay here so both trees use one setup.
// `readers`: a public changelog, whose visitors PostHog keeps nothing about in their browser.
export function Document({ lang, readers, children }: { lang: string; readers?: boolean; children: React.ReactNode }) {
  return (
    <html
      lang={lang}
      className={`${funnelDisplay.variable} ${instrumentSans.variable} antialiased`}
      data-analytics-persistence={readers ? "memory" : undefined}
    >
      <body>
        {children}
        {/* PostHog (#97): sends the events a Server Action queued before redirecting. */}
        <PendingAnalytics />
        {/* Vercel Web Analytics: cookieless page views, only where the project has it enabled. */}
        <Analytics />
      </body>
    </html>
  );
}
