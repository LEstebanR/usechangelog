import { describe, expect, test } from "bun:test";
import { CATEGORIES, TYPES } from "@/lib/posts/form";
import {
  EXAMPLE_POST,
  firstSteps,
  markStepCookie,
  parseStepsCookie,
  readCookie,
  FIRST_STEPS_DAYS,
  showFirstSteps,
  stepsCookieName,
  type StepMark,
} from "./first-steps";

const done = (steps: ReturnType<typeof firstSteps>) => Object.fromEntries(steps.map((s) => [s.id, s.done]));

const day = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-19T12:00:00Z");
const age = (days: number) => ({ createdAt: new Date(now.getTime() - days * day), now });
const fresh = age(1);

describe("firstSteps", () => {
  const none = new Set<StepMark>();

  test("a new project has steps 2 to 4 pending", () => {
    const steps = firstSteps({ hasPublishedPost: false, publishes: true, marks: none });
    expect(steps.map((s) => s.id)).toEqual(["project", "post", "widget", "share"]);
    expect(done(steps)).toEqual({ project: true, post: false, widget: false, share: false });
    expect(showFirstSteps(steps, none, fresh)).toBe(true);
  });

  test("a published post marks step 2 done", () => {
    expect(done(firstSteps({ hasPublishedPost: true, publishes: true, marks: none }))).toMatchObject({ post: true, widget: false });
  });

  test("copying the snippet and the link marks steps 3 and 4 done", () => {
    const marks = new Set<StepMark>(["widget", "share"]);
    expect(done(firstSteps({ hasPublishedPost: false, publishes: true, marks }))).toMatchObject({ post: false, widget: true, share: true });
  });

  test("with nothing pending, the checklist hides", () => {
    const marks = new Set<StepMark>(["widget", "share"]);
    expect(showFirstSteps(firstSteps({ hasPublishedPost: true, publishes: true, marks }), marks, fresh)).toBe(false);
  });

  test("hidden by the user, it stays hidden with steps pending", () => {
    const marks = new Set<StepMark>(["dismissed"]);
    expect(showFirstSteps(firstSteps({ hasPublishedPost: false, publishes: true, marks }), marks, fresh)).toBe(false);
  });

  // #114 review: existing customers have no cookie, so the widget and share steps look pending.
  test("a project that published and is past its first days doesn't show it", () => {
    const steps = firstSteps({ hasPublishedPost: true, publishes: true, marks: none });
    expect(showFirstSteps(steps, none, age(FIRST_STEPS_DAYS - 1))).toBe(true);
    expect(showFirstSteps(steps, none, age(FIRST_STEPS_DAYS))).toBe(false);
  });

  test("a project with nothing published shows it at any age", () => {
    const steps = firstSteps({ hasPublishedPost: false, publishes: true, marks: none });
    expect(showFirstSteps(steps, none, age(365))).toBe(true);
  });

  // Its public page is a 404 and its widget shows nothing.
  test("a project that doesn't publish has no widget or share step", () => {
    const steps = firstSteps({ hasPublishedPost: false, publishes: false, marks: none });
    expect(steps.map((s) => s.id)).toEqual(["project", "post"]);
  });
});

describe("steps cookie", () => {
  test("is per project", () => {
    expect(stepsCookieName("ws-1")).toBe("uc_steps_ws-1");
  });

  test("keeps only known steps", () => {
    expect([...parseStepsCookie("share.widget.dismissed.post.__proto__.")]).toEqual(["share", "widget", "dismissed"]);
    expect(parseStepsCookie(undefined).size).toBe(0);
    expect(parseStepsCookie("").size).toBe(0);
  });

  const https = { secure: true };

  test("marking a step adds it to what's there, once", () => {
    expect(markStepCookie("ws-1", undefined, "share", https)).toStartWith("uc_steps_ws-1=share; Path=/;");
    expect(markStepCookie("ws-1", "share", "widget", https)).toStartWith("uc_steps_ws-1=widget.share;");
    expect(markStepCookie("ws-1", "widget.share", "widget", https)).toStartWith("uc_steps_ws-1=widget.share;");
    expect(markStepCookie("ws-1", "widget", "dismissed", https)).toStartWith("uc_steps_ws-1=widget.dismissed;");
  });

  test("lasts a year", () => {
    expect(markStepCookie("ws-1", "", "share", https)).toContain(`Max-Age=${60 * 60 * 24 * 365}`);
  });

  // Some browsers drop a Secure cookie on http://localhost.
  test("is Secure only over https", () => {
    expect(markStepCookie("ws-1", "", "share", https)).toEndWith("; Secure");
    expect(markStepCookie("ws-1", "", "share", { secure: false })).not.toContain("Secure");
  });

  test("readCookie finds a cookie by its exact name", () => {
    const jar = "uc_project=ws-1; uc_steps_ws-10=share; uc_steps_ws-1=widget";
    expect(readCookie(jar, "uc_steps_ws-1")).toBe("widget");
    expect(readCookie(jar, "uc_steps_ws-2")).toBeUndefined();
  });
});

test("the example post is a valid draft", () => {
  expect(EXAMPLE_POST.title.length).toBeGreaterThan(0);
  expect(EXAMPLE_POST.body.length).toBeGreaterThan(0);
  expect(CATEGORIES).toContain(EXAMPLE_POST.category);
  expect(TYPES).toContain(EXAMPLE_POST.type);
});
