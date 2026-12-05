import { initAnalytics } from "./lib/analytics/client";

// PostHog (#97): page views, errors and product events, on Vercel Production only.
try {
  initAnalytics();
} catch {
  // Analytics must never break the page it's measuring.
}
