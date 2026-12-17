import { describe, expect, test } from "bun:test";
import { CATEGORIES, TYPES } from "@/lib/posts/form";
import {
  EXAMPLE_POST,
  firstSteps,
  hasPendingSteps,
  markStepCookie,
  parseStepsCookie,
  readCookie,
  stepsCookieName,
  type CopyStep,
} from "./first-steps";

const done = (steps: ReturnType<typeof firstSteps>) => Object.fromEntries(steps.map((s) => [s.id, s.done]));

describe("firstSteps", () => {
  test("a new project has steps 2 to 4 pending", () => {
    const steps = firstSteps({ hasPublishedPost: false, copied: new Set() });
    expect(steps.map((s) => s.id)).toEqual(["project", "post", "widget", "share"]);
    expect(done(steps)).toEqual({ project: true, post: false, widget: false, share: false });
    expect(hasPendingSteps(steps)).toBe(true);
  });

  test("a published post marks step 2 done", () => {
    expect(done(firstSteps({ hasPublishedPost: true, copied: new Set() }))).toMatchObject({ post: true, widget: false });
  });

  test("copying the snippet and the link marks steps 3 and 4 done", () => {
    const copied = new Set<CopyStep>(["widget", "share"]);
    expect(done(firstSteps({ hasPublishedPost: false, copied }))).toMatchObject({ post: false, widget: true, share: true });
  });

  test("with nothing pending, the checklist hides", () => {
    const steps = firstSteps({ hasPublishedPost: true, copied: new Set(["widget", "share"]) });
    expect(hasPendingSteps(steps)).toBe(false);
  });
});

describe("steps cookie", () => {
  test("is per project", () => {
    expect(stepsCookieName("ws-1")).toBe("uc_steps_ws-1");
  });

  test("keeps only known steps", () => {
    expect([...parseStepsCookie("share.widget.post.__proto__.")]).toEqual(["share", "widget"]);
    expect(parseStepsCookie(undefined).size).toBe(0);
    expect(parseStepsCookie("").size).toBe(0);
  });

  test("marking a step adds it to what's there, once", () => {
    expect(markStepCookie("ws-1", undefined, "share")).toStartWith("uc_steps_ws-1=share; Path=/;");
    expect(markStepCookie("ws-1", "share", "widget")).toStartWith("uc_steps_ws-1=widget.share;");
    expect(markStepCookie("ws-1", "widget.share", "widget")).toStartWith("uc_steps_ws-1=widget.share;");
  });

  test("lasts a year", () => {
    expect(markStepCookie("ws-1", "", "share")).toContain(`Max-Age=${60 * 60 * 24 * 365}`);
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
