"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { flushPending, identify, track } from "@/lib/analytics/client";
import type { AnalyticsEvent } from "@/lib/analytics/events";

// In the shared document: after a Server Action redirects, the page it lands on sends the
// events it queued. The path changes with every one of those redirects.
export function PendingAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    flushPending();
  }, [pathname]);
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
