"use client";

import { useRouter } from "next/navigation";
import { markStepInBrowser } from "@/lib/onboarding/first-steps";

// Closes the first-steps checklist for this project, in this browser (#114).
export function HideFirstSteps({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Don't show again (first steps)"
      onClick={() => {
        markStepInBrowser(workspaceId, "dismissed");
        router.refresh();
      }}
      className="text-sm text-graphite underline underline-offset-4 hover:text-ink"
    >
      Don&apos;t show again
    </button>
  );
}
