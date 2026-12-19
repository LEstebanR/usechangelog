// PostHog product analytics (#97): the event names and properties, and the short-lived cookie
// that carries an event from a Server Action or route handler to the browser that sends it.
// Pure: imported by the server and the browser. Tracking is client-side only; nothing here
// reads or writes the database.

import type { FeedbackKind } from "@/lib/feedback/form";
import type { Category, PostType } from "@/lib/posts/form";

// Never a post's body, a feedback message or anything else the user wrote.
export type AnalyticsEvents = {
  signup_completed: { method: "email" | "google" };
  workspace_created: { first: boolean };
  post_created: { status: "draft" | "published"; category: Category; type: PostType };
  post_published: { category: Category; type: PostType };
  widget_snippet_copied: { snippet: string };
  public_link_copied: Record<string, never>;
  public_changelog_viewed: { slug: string };
  checkout_started: Record<string, never>;
  subscription_started: Record<string, never>;
  feedback_submitted: { kind: FeedbackKind };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

export type AnalyticsEvent = {
  [E in AnalyticsEventName]: { event: E; properties: AnalyticsEvents[E] };
}[AnalyticsEventName];

const EVENT_NAMES: Record<AnalyticsEventName, true> = {
  signup_completed: true,
  workspace_created: true,
  post_created: true,
  post_published: true,
  widget_snippet_copied: true,
  public_link_copied: true,
  public_changelog_viewed: true,
  checkout_started: true,
  subscription_started: true,
  feedback_submitted: true,
};

// Only Vercel Production sends: previews and local dev never do. NEXT_PUBLIC_VERCEL_ENV is set
// from VERCEL_ENV in next.config.ts so the browser bundle has it inlined.
export function analyticsSettings(env: { key?: string; host?: string; vercelEnv?: string }) {
  if (!env.key || !env.host || env.vercelEnv !== "production") return null;
  return { key: env.key, host: env.host.replace(/\/+$/, "") };
}

// Each NEXT_PUBLIC_ variable is read by its full name, the only form Next inlines.
export function analyticsConfig() {
  return analyticsSettings({
    key: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    vercelEnv: process.env.NEXT_PUBLIC_VERCEL_ENV,
  });
}

// What a Server Action leaves for the next page the browser shows: events to send and whether
// to forget the signed-in user (sign out, account deleted).
export type PendingAnalytics = { events: AnalyticsEvent[]; reset?: boolean };

export const PENDING_COOKIE = "uc_analytics";
// Long enough to survive the redirect, short enough not to fire on some later visit.
export const PENDING_MAX_AGE = 60;
// A cookie holds about 4 KB; a handful of events is far below that.
const MAX_EVENTS = 10;

// The cookie's value is this JSON, URI-encoded on the wire (as Next's cookies() does).
export function encodePending(pending: PendingAnalytics): string {
  return JSON.stringify(pending);
}

// The browser reads and deletes it, so it can't be HttpOnly. Without `pending`, it deletes it.
export function pendingSetCookie(pending: PendingAnalytics | null): string {
  const value = pending ? encodeURIComponent(encodePending(pending)) : "";
  return `${PENDING_COOKIE}=${value}; Path=/; Max-Age=${pending ? PENDING_MAX_AGE : 0}; SameSite=Lax; Secure`;
}

// The cookie is readable and writable in the browser, so anything unknown is dropped.
// `value` is already URI-decoded.
export function decodePending(value: string | undefined | null): PendingAnalytics {
  if (!value) return { events: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return { events: [] };
  }
  if (!parsed || typeof parsed !== "object") return { events: [] };
  const { events, reset } = parsed as { events?: unknown; reset?: unknown };
  const valid = (Array.isArray(events) ? events : []).filter(
    (e): e is AnalyticsEvent =>
      Boolean(e) &&
      typeof e === "object" &&
      typeof e.event === "string" &&
      Object.hasOwn(EVENT_NAMES, e.event) &&
      Boolean(e.properties) &&
      typeof e.properties === "object" &&
      !Array.isArray(e.properties),
  );
  return { events: valid.slice(-MAX_EVENTS), ...(reset === true ? { reset: true } : {}) };
}

export function mergePending(current: PendingAnalytics, next: PendingAnalytics): PendingAnalytics {
  const events = [...current.events, ...next.events].slice(-MAX_EVENTS);
  return { events, ...(current.reset || next.reset ? { reset: true } : {}) };
}

// A first sign-in creates the user and its first session together; a returning user's session
// is newer than the user. The window covers a magic link opened a while after it was sent.
const SIGN_UP_WINDOW_MS = 15 * 60 * 1000;

export function isNewSignUp(user: { createdAt?: unknown }, session: { createdAt?: unknown }): boolean {
  const userCreated = toTime(user.createdAt);
  const sessionCreated = toTime(session.createdAt);
  if (userCreated === null || sessionCreated === null) return false;
  return sessionCreated - userCreated < SIGN_UP_WINDOW_MS;
}

function toTime(value: unknown): number | null {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

// Browser extensions inject scripts into every page; their errors aren't ours. PostHog puts the
// stack frames' file names in $exception_list.
const EXTENSION_SOURCE = /\b(?:chrome|moz|safari(?:-web)?|ms-browser|edge)-extension:\/\//i;

export function isBrowserExtensionError(event: { event: string; properties?: Record<string, unknown> }): boolean {
  if (event.event !== "$exception") return false;
  const { $exception_list: list, $exception_message: message, $exception_stack_trace_raw: raw } = event.properties ?? {};
  const text = [safeStringify(list), message, raw].filter((v) => typeof v === "string").join("\n");
  return EXTENSION_SOURCE.test(text);
}

function safeStringify(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}
