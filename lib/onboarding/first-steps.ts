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

// What the cookie can hold: the copy steps done, and whether the checklist was hidden.
const MARKS = [...COPY_STEPS, "dismissed"] as const;
export type StepMark = (typeof MARKS)[number];

// A project that doesn't publish under its plan has no public page (it's a 404) and its widget
// shows nothing, so those two steps are left out rather than offered.
export function firstSteps({
  hasPublishedPost,
  publishes,
  marks,
}: {
  hasPublishedPost: boolean;
  publishes: boolean;
  marks: ReadonlySet<StepMark>;
}): Step[] {
  const steps: Step[] = [
    { id: "project", done: true },
    { id: "post", done: hasPublishedPost },
  ];
  if (!publishes) return steps;
  return [...steps, { id: "widget", done: marks.has("widget") }, { id: "share", done: marks.has("share") }];
}

// How long a project that already published keeps the checklist for the steps the browser
// marks: a project older than this, with posts out, is an established one.
export const FIRST_STEPS_DAYS = 14;

// The checklist shows while something is left to do, unless the user hid it. Once a post is
// published, only in the project's first FIRST_STEPS_DAYS: the widget and share steps live in a
// cookie that existing customers, or a new browser, don't have, and an established project
// mustn't be told to do what it already did.
export function showFirstSteps(
  steps: Step[],
  marks: ReadonlySet<StepMark>,
  { createdAt, now }: { createdAt: Date; now: Date },
): boolean {
  if (marks.has("dismissed") || steps.every((step) => step.done)) return false;
  const published = steps.some((step) => step.id === "post" && step.done);
  return !published || now.getTime() - createdAt.getTime() < FIRST_STEPS_DAYS * 24 * 60 * 60 * 1000;
}

export const stepsCookieName = (workspaceId: string) => `uc_steps_${workspaceId}`;

// A year: long enough that the checklist doesn't come back on its own.
const STEPS_MAX_AGE = 60 * 60 * 24 * 365;

// The cookie is written by the browser, so anything unknown is dropped. Its value is the done
// marks joined by dots, e.g. "widget.share".
export function parseStepsCookie(value: string | undefined | null): Set<StepMark> {
  if (!value) return new Set();
  const known = new Set<string>(MARKS);
  return new Set(value.split(".").filter((s): s is StepMark => known.has(s)));
}

// The Set-Cookie value (for `document.cookie`) that adds `mark` to what `current` holds.
// `secure` only over https: some browsers drop a Secure cookie on http://localhost.
export function markStepCookie(
  workspaceId: string,
  current: string | undefined | null,
  mark: StepMark,
  { secure }: { secure: boolean },
): string {
  const marks = parseStepsCookie(current);
  marks.add(mark);
  const value = MARKS.filter((m) => marks.has(m)).join(".");
  return `${stepsCookieName(workspaceId)}=${value}; Path=/; Max-Age=${STEPS_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

// Adds `mark` to this project's cookie, from the browser.
export function markStepInBrowser(workspaceId: string, mark: StepMark) {
  const current = readCookie(document.cookie, stepsCookieName(workspaceId));
  document.cookie = markStepCookie(workspaceId, current, mark, { secure: location.protocol === "https:" });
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
