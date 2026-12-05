import type { CaptureResult, PostHog } from "posthog-js";
import {
  analyticsConfig,
  type AnalyticsEvent,
  decodePending,
  isBrowserExtensionError,
  PENDING_COOKIE,
  pendingSetCookie,
} from "./events";

// Browser only. Started by instrumentation-client.ts on every full page load. The SDK is
// downloaded only where PostHog is on (Vercel Production with both env vars), so previews,
// local dev and every other visitor's bundle stay as they were.
let loading: Promise<PostHog | null> = Promise.resolve(null);

export function initAnalytics() {
  const config = analyticsConfig();
  loading = Promise.resolve(null);
  if (!config || typeof window === "undefined") return;
  // A public changelog's readers aren't our users: nothing is stored in their browser (see the
  // privacy page). The changelog's root layout marks its <html> for this.
  const memory = document.documentElement.dataset.analyticsPersistence === "memory";
  loading = import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(config.key, {
        api_host: config.host,
        person_profiles: "identified_only",
        // App Router navigations change the URL without a page load.
        capture_pageview: "history_change",
        capture_pageleave: true,
        capture_exceptions: true,
        // Only the events listed in lib/analytics/events.ts, never the text of what was clicked.
        autocapture: false,
        disable_session_recording: true,
        persistence: memory ? "memory" : "localStorage",
        before_send: dropNoise,
      });
      return posthog;
    })
    .catch(() => null);
}

export function dropNoise(event: CaptureResult | null): CaptureResult | null {
  if (!event) return event;
  return isBrowserExtensionError(event) ? null : event;
}

// Analytics must never break the page: every call swallows its own errors.
function withPostHog(send: (posthog: PostHog) => void) {
  void loading.then((posthog) => {
    if (!posthog) return;
    try {
      send(posthog);
    } catch {
      // Ignored on purpose.
    }
  });
}

// `beacon` for a click that leaves the page right after (the checkout).
export function track(event: AnalyticsEvent, options?: { beacon?: boolean }) {
  withPostHog((posthog) =>
    posthog.capture(event.event, event.properties, options?.beacon ? { transport: "sendBeacon" } : undefined),
  );
}

// Called on every /app page. A different user on the same browser starts from a fresh id,
// so two accounts never merge into one person.
export function identify(userId: string, email: string) {
  withPostHog((posthog) => {
    if (posthog.get_distinct_id() === userId) return;
    if (posthog._isIdentified()) posthog.reset();
    posthog.identify(userId, { email });
  });
}

// Sends what a Server Action left in the pending cookie (lib/analytics/server.ts), once.
export function flushPending() {
  if (typeof document === "undefined") return;
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${PENDING_COOKIE}=`))
    ?.slice(PENDING_COOKIE.length + 1);
  if (raw === undefined) return;
  document.cookie = pendingSetCookie(null);
  let pending;
  try {
    pending = decodePending(decodeURIComponent(raw));
  } catch {
    return;
  }
  withPostHog((posthog) => {
    if (pending.reset) posthog.reset();
  });
  for (const event of pending.events) track(event);
}
