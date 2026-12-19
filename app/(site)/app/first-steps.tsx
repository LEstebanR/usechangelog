import Link from "next/link";
import type { Step, StepId } from "@/lib/onboarding/first-steps";
import { primaryButtonClass, secondaryButtonClass } from "../form-styles";
import { SubmitButton } from "../submit-button";
import { CopyButton } from "./copy-button";
import { HideFirstSteps } from "./hide-first-steps";

const TITLES: Record<StepId, string> = {
  project: "Create your project",
  post: "Publish your first post",
  widget: "Add the widget to your product",
  share: "Share your public page",
};

const smallSecondary = `${secondaryButtonClass} py-2 text-sm`;

// The checklist on /app after onboarding (#114). The page hides it once every step is done.
export function FirstSteps({
  steps,
  url,
  workspaceId,
  startFromExample,
}: {
  steps: Step[];
  url: string;
  workspaceId: string;
  startFromExample: () => Promise<void>;
}) {
  const left = steps.filter((s) => !s.done).length;
  return (
    <section aria-labelledby="first-steps" className="mt-10 border border-hairline bg-canvas">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline px-6 py-4">
        <h2 id="first-steps" className="font-display text-xl font-medium tracking-tight">First steps</h2>
        <div className="flex items-baseline gap-4">
          <p className="text-sm text-graphite">
            {steps.length - left} of {steps.length} done
          </p>
          <HideFirstSteps workspaceId={workspaceId} />
        </div>
      </div>
      <ol className="divide-y divide-hairline">
        {steps.map((step, i) => (
          <li key={step.id} className="flex gap-4 px-6 py-5">
            <span
              aria-hidden="true"
              className={`mt-0.5 flex size-6 shrink-0 items-center justify-center text-xs font-medium tabular-nums ${
                step.done ? "bg-green text-canvas" : "border border-graphite text-graphite"
              }`}
            >
              {step.done ? "✓" : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className={`font-medium ${step.done ? "text-graphite line-through" : ""}`}>
                {TITLES[step.id]}
                <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
              </h3>
              {!step.done && (
                <StepBody id={step.id} url={url} workspaceId={workspaceId} startFromExample={startFromExample} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function StepBody({
  id,
  url,
  workspaceId,
  startFromExample,
}: {
  id: StepId;
  url: string;
  workspaceId: string;
  startFromExample: () => Promise<void>;
}) {
  switch (id) {
    case "project":
      return null;
    case "post":
      return (
        <>
          <p className="mt-1 text-sm text-graphite">
            Tell your users what shipped, or what&apos;s coming next. Not sure what to write? Start from an example: it&apos;s
            saved as a draft, so nothing goes public until you publish it.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link href="/app/posts/new" className={`${primaryButtonClass} py-2 text-sm`}>
              Write a post
            </Link>
            <form action={startFromExample}>
              <SubmitButton pendingLabel="Creating draft…" className={smallSecondary}>
                Start from an example
              </SubmitButton>
            </form>
          </div>
          <p className="mt-3 text-sm text-graphite">
            Ship from GitHub?{" "}
            <Link href="/app/settings#github" className="text-blue underline underline-offset-4">
              Get drafts from your pull requests
            </Link>
            .
          </p>
        </>
      );
    case "widget":
      return (
        <>
          <p className="mt-1 text-sm text-graphite">
            Copy one snippet into your site to show a &ldquo;What&rsquo;s new&rdquo; button with your latest posts.
          </p>
          <Link href="/app/settings#widget" className={`mt-3 ${smallSecondary}`}>
            Get the widget snippet
          </Link>
        </>
      );
    case "share":
      return (
        <>
          <p className="mt-1 text-sm text-graphite">
            Link it from your site, your app or your next release email.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <code translate="no" className="min-w-0 break-all bg-wash px-3 py-2 font-mono text-sm">
              {url}
            </code>
            <CopyButton
              text={url}
              label="Copy link"
              event={{ event: "public_link_copied", properties: {} }}
              step={{ workspaceId, id: "share" }}
            />
          </div>
        </>
      );
  }
}
