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

// A public changelog's readers aren't our users (see the privacy page). The changelog's root
// layout marks its <html> for this.
function isReaderPage() {
  return document.documentElement.dataset.analyticsPersistence === "memory";
}

// On a reader's page: nothing stored in their browser, and only public_changelog_viewed is sent
// (no page views, page leaves, errors or other automatic events).
const READER_CONFIG = {
  persistence: "memory",
  capture_pageview: false,
  capture_pageleave: false,
  capture_exceptions: false,
  capture_performance: false,
  capture_heatmaps: false,
  capture_dead_clicks: false,
} as const;

// PostHog's own app, for the links the toolbar builds. Events go to config.host, which on
// Production is our managed proxy (e.usechangelog.com, #102); without ui_host those links
// would point at the proxy. A change of PostHog region changes it too.
export const POSTHOG_UI_HOST = "https://us.posthog.com";

const APP_CONFIG = {
  persistence: "localStorage",
  // App Router navigations change the URL without a page load.
  capture_pageview: "history_change",
  capture_pageleave: true,
  capture_exceptions: true,
} as const;

export function initAnalytics() {
  const config = analyticsConfig();
  loading = Promise.resolve(null);
  if (!config || typeof window === "undefined") return;
  const reader = isReaderPage();
  loading = import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(config.key, {
        api_host: config.host,
        ui_host: POSTHOG_UI_HOST,
        person_profiles: "identified_only",
        // Only the events listed in lib/analytics/events.ts, never the text of what was clicked.
        autocapture: false,
        disable_session_recording: true,
        ...(reader ? READER_CONFIG : APP_CONFIG),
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

// A page's own event (TrackView). `replaceUrl` then swaps the address without re-rendering the
// page (Next syncs replaceState with its router), so a reload doesn't send it again.
export function trackView(event: AnalyticsEvent, replaceUrl?: string) {
  track(event);
  if (replaceUrl && typeof window !== "undefined") window.history.replaceState(null, "", replaceUrl);
}

// Called on every /app page, by id only: PostHog never gets the email. A different user on the
// same browser starts from a fresh id, so two accounts never merge into one person.
export function identify(userId: string) {
  withPostHog((posthog) => {
    if (posthog.get_distinct_id() === userId) return;
    if (posthog._isIdentified()) posthog.reset();
    posthog.identify(userId);
  });
}

// Sends what a Server Action left in the pending cookie (lib/analytics/server.ts), once.
// Never from a public changelog tab: the queue belongs to the app tab that set it.
export function flushPending() {
  if (typeof document === "undefined" || isReaderPage()) return;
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

// A Server Action that stays on the same route (or redirects to the one it was posted from,
// like creating a project from /app) changes no path, so nothing in React says it finished.
// Its Set-Cookie still reaches the browser: watch the cookie itself. The Cookie Store API
// reports it right away where it exists; a cheap check every second covers every browser.
export function watchPending(intervalMs = 1000): () => void {
  if (!analyticsConfig() || typeof document === "undefined" || isReaderPage()) return () => {};
  const check = () => {
    if (document.cookie.includes(`${PENDING_COOKIE}=`)) flushPending();
  };
  const timer = setInterval(check, intervalMs);
  const store = (globalThis as { cookieStore?: EventTarget }).cookieStore;
  store?.addEventListener?.("change", check);
  return () => {
    clearInterval(timer);
    store?.removeEventListener?.("change", check);
  };
}
