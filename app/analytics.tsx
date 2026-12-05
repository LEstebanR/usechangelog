"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { flushPending, identify, trackView, watchPending } from "@/lib/analytics/client";
import type { AnalyticsEvent } from "@/lib/analytics/events";

// In the shared document: sends the events a Server Action queued. Right away when the path
// changes (most actions redirect to another page), and from the cookie watcher for an action
// that ends on the same route.
export function PendingAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    flushPending();
  }, [pathname]);
  useEffect(() => watchPending(), []);
  return null;
}

// In the /app layout, so a session started before PostHog existed is identified too.
export function IdentifyUser({ id }: { id: string }) {
  useEffect(() => {
    identify(id);
  }, [id]);
  return null;
}

// Sends one event when a page shows (a public changelog, the return from the checkout).
export function TrackView({ event, replaceUrl }: { event: AnalyticsEvent; replaceUrl?: string }) {
  const key = JSON.stringify(event);
  useEffect(() => {
    trackView(JSON.parse(key) as AnalyticsEvent, replaceUrl);
  }, [key, replaceUrl]);
  return null;
}
