"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { track } from "@/lib/analytics/client";
import type { AnalyticsEvent } from "@/lib/analytics/events";
import { markStepCookie, readCookie, stepsCookieName, type CopyStep } from "@/lib/onboarding/first-steps";
import { secondaryButtonClass } from "../form-styles";

// Copies `text` to the clipboard and says so for a moment. If the browser blocks the
// clipboard, nothing happens; the text itself stays selectable. `event` goes to PostHog on a copy.
// `step` marks that first step done on /app (#114) and refreshes the page so the checklist follows.
export function CopyButton({
  text,
  label,
  event,
  step,
}: {
  text: string;
  label: string;
  event?: AnalyticsEvent;
  step?: { workspaceId: string; id: CopyStep };
}) {
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          return;
        }
        if (event) track(event);
        if (step) {
          const current = readCookie(document.cookie, stepsCookieName(step.workspaceId));
          document.cookie = markStepCookie(step.workspaceId, current, step.id);
        }
        setCopied(true);
        setTimeout(() => {
          setCopied(false);
          if (step) router.refresh();
        }, 2000);
      }}
      className={`${secondaryButtonClass} py-2 text-sm`}
    >
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
