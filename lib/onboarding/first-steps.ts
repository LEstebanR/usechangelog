// The first-steps checklist on /app (#114). Pure: imported by the server and the browser.
//
// Steps 1 and 2 come from the database (the project exists, a post is published). Nothing
// in the database says whether the widget was installed or the public page shared, so steps 3
// and 4 count as done once the user copies the widget snippet or the public link, which the
// browser remembers in a per-project cookie. It's only a hint for the checklist: nothing else
// reads it, and clearing it brings those steps back.

export type StepId = "project" | "post" | "widget" | "share";

export type Step = { id: StepId; done: boolean };

// Steps the browser marks done; the others are read from the database.
export const COPY_STEPS = ["widget", "share"] as const;
export type CopyStep = (typeof COPY_STEPS)[number];

export function firstSteps({ hasPublishedPost, copied }: { hasPublishedPost: boolean; copied: ReadonlySet<CopyStep> }): Step[] {
  return [
    { id: "project", done: true },
    { id: "post", done: hasPublishedPost },
    { id: "widget", done: copied.has("widget") },
    { id: "share", done: copied.has("share") },
  ];
}

// The checklist hides once nothing is left to do.
export const hasPendingSteps = (steps: Step[]) => steps.some((step) => !step.done);

export const stepsCookieName = (workspaceId: string) => `uc_steps_${workspaceId}`;

// A year: long enough that the checklist doesn't come back on its own.
const STEPS_MAX_AGE = 60 * 60 * 24 * 365;

// The cookie is written by the browser, so anything unknown is dropped. Its value is the done
// steps joined by dots, e.g. "widget.share".
export function parseStepsCookie(value: string | undefined | null): Set<CopyStep> {
  if (!value) return new Set();
  const known = new Set<string>(COPY_STEPS);
  return new Set(value.split(".").filter((s): s is CopyStep => known.has(s)));
}

// The Set-Cookie value (for `document.cookie`) that adds `step` to what `current` holds.
export function markStepCookie(workspaceId: string, current: string | undefined | null, step: CopyStep): string {
  const done = parseStepsCookie(current);
  done.add(step);
  const value = COPY_STEPS.filter((s) => done.has(s)).join(".");
  return `${stepsCookieName(workspaceId)}=${value}; Path=/; Max-Age=${STEPS_MAX_AGE}; SameSite=Lax; Secure`;
}

// The value of `name` in a `document.cookie` string.
export function readCookie(cookies: string, name: string): string | undefined {
  for (const part of cookies.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

// "Start from an example": saved as a draft, never published by itself.
export const EXAMPLE_POST = {
  title: "Dark mode is here",
  body: [
    "You asked for it, and it's here: the whole app now has a dark theme.",
    "",
    "- It follows your system setting by default.",
    "- Switch it any time from **Settings → Appearance**.",
    "",
    "Thanks to everyone who sent feedback. Keep it coming!",
  ].join("\n"),
  category: "new",
  type: "shipped",
} as const;
