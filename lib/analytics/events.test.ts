import { describe, expect, test } from "bun:test";
import {
  analyticsSettings,
  decodePending,
  encodePending,
  isBrowserExtensionError,
  isNewSignUp,
  mergePending,
  pendingSetCookie,
} from "./events";

describe("analyticsSettings", () => {
  const env = { key: "phc_test", host: "https://us.i.posthog.com/", vercelEnv: "production" };

  test("on Production with both vars, it's on", () => {
    expect(analyticsSettings(env)).toEqual({ key: "phc_test", host: "https://us.i.posthog.com" });
  });

  // Previews must never send (#97), nor local dev.
  test.each(["preview", "development", "", undefined])("off on %p", (vercelEnv) => {
    expect(analyticsSettings({ ...env, vercelEnv })).toBeNull();
  });

  test("off without the key or the host", () => {
    expect(analyticsSettings({ ...env, key: "" })).toBeNull();
    expect(analyticsSettings({ ...env, host: undefined })).toBeNull();
  });
});

describe("the pending cookie", () => {
  const created = { event: "post_created", properties: { status: "draft", category: "new", type: "shipped" } } as const;

  test("round-trips", () => {
    const pending = { events: [created], reset: true };
    expect(decodePending(encodePending(pending))).toEqual(pending);
  });

  test("the Set-Cookie header is URI-encoded and short-lived", () => {
    const header = pendingSetCookie({ events: [created] });
    expect(header).toStartWith(`uc_analytics=${encodeURIComponent(encodePending({ events: [created] }))};`);
    expect(header).toContain("Max-Age=60");
    expect(header).not.toContain("HttpOnly");
    expect(pendingSetCookie(null)).toBe("uc_analytics=; Path=/; Max-Age=0; SameSite=Lax; Secure");
  });

  // The browser can write the cookie: anything that isn't a known event is dropped.
  test.each([undefined, "", "not json", "null", "[]", '"x"', '{"events":"x"}'])("garbage %p gives nothing", (value) => {
    expect(decodePending(value)).toEqual({ events: [] });
  });

  test("unknown events and malformed properties are dropped", () => {
    const value = JSON.stringify({
      events: [created, { event: "made_up", properties: {} }, { event: "post_published" }, { event: "post_published", properties: [] }, null],
      reset: "yes",
    });
    expect(decodePending(value)).toEqual({ events: [created] });
  });

  test("merging keeps both lists and any reset", () => {
    const merged = mergePending({ events: [created], reset: true }, { events: [created] });
    expect(merged).toEqual({ events: [created, created], reset: true });
    expect(mergePending({ events: [] }, { events: [] })).toEqual({ events: [] });
  });

  test("never grows past ten events", () => {
    const many = { events: Array.from({ length: 15 }, () => created) };
    expect(mergePending(many, many).events).toHaveLength(10);
    expect(decodePending(encodePending(many)).events).toHaveLength(10);
  });
});

describe("isNewSignUp", () => {
  const at = (iso: string) => ({ createdAt: iso });

  test("a user created with this session signed up", () => {
    expect(isNewSignUp(at("2026-12-01T10:00:00.000Z"), at("2026-12-01T10:00:01.000Z"))).toBe(true);
  });

  test("a magic link opened a few minutes after it was sent still counts", () => {
    expect(isNewSignUp(at("2026-12-01T10:00:00.000Z"), at("2026-12-01T10:12:00.000Z"))).toBe(true);
  });

  test("a returning user didn't", () => {
    expect(isNewSignUp(at("2026-11-01T10:00:00.000Z"), at("2026-12-01T10:00:00.000Z"))).toBe(false);
  });

  test("missing or invalid dates never count", () => {
    expect(isNewSignUp({}, at("2026-12-01T10:00:00.000Z"))).toBe(false);
    expect(isNewSignUp(at("nope"), at("2026-12-01T10:00:00.000Z"))).toBe(false);
  });
});

describe("isBrowserExtensionError", () => {
  const exception = (filename: string) => ({
    event: "$exception",
    properties: {
      $exception_list: [{ type: "TypeError", value: "x is undefined", stacktrace: { frames: [{ filename }] } }],
    },
  });

  test.each([
    "chrome-extension://abcdef/content.js",
    "moz-extension://1234/inject.js",
    "safari-web-extension://1234/script.js",
  ])("drops errors from %s", (filename) => {
    expect(isBrowserExtensionError(exception(filename))).toBe(true);
  });

  test("keeps our own errors", () => {
    expect(isBrowserExtensionError(exception("https://www.usechangelog.com/_next/static/chunks/app.js"))).toBe(false);
  });

  test("only looks at exceptions", () => {
    expect(isBrowserExtensionError({ event: "$pageview", properties: { $current_url: "chrome-extension://x" } })).toBe(false);
  });
});
