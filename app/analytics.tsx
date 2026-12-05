"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { flushPending, identify, track, watchPending } from "@/lib/analytics/client";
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
export function IdentifyUser({ id, email }: { id: string; email: string }) {
  useEffect(() => {
    identify(id, email);
  }, [id, email]);
  return null;
}

// Sends one event when a page shows (a public changelog, the return from the checkout).
export function TrackView({ event }: { event: AnalyticsEvent }) {
  const key = JSON.stringify(event);
  useEffect(() => {
    track(JSON.parse(key) as AnalyticsEvent);
  }, [key]);
  return null;
}
