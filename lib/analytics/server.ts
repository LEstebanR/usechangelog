import { cookies } from "next/headers";
import {
  analyticsConfig,
  type AnalyticsEvent,
  decodePending,
  encodePending,
  mergePending,
  PENDING_COOKIE,
  PENDING_MAX_AGE,
  type PendingAnalytics,
} from "./events";

// For Server Actions that redirect: the browser sends these on the page it lands on
// (app/analytics.tsx). Nothing goes to PostHog from the server, and nothing touches the database.
// Without PostHog configured for this deployment, no cookie is set.
export async function queueAnalytics(pending: PendingAnalytics) {
  if (!analyticsConfig()) return;
  const jar = await cookies();
  const merged = mergePending(decodePending(jar.get(PENDING_COOKIE)?.value), pending);
  jar.set(PENDING_COOKIE, encodePending(merged), pendingCookieOptions);
}

export const trackAfterRedirect = (...events: AnalyticsEvent[]) => queueAnalytics({ events });

// The browser reads and deletes it, so it can't be httpOnly.
export const pendingCookieOptions = {
  path: "/",
  maxAge: PENDING_MAX_AGE,
  sameSite: "lax",
  secure: true,
  httpOnly: false,
} as const;
