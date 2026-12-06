import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";

// The browser side of PostHog (#97), with the SDK mocked and a minimal window and document.
// Needs `bun test --isolate` (the `test` script).
const calls: unknown[][] = [];
let distinctId = "anon-1";
let identified = false;
const posthog = {
  init: (...args: unknown[]) => calls.push(["init", ...args]),
  capture: (...args: unknown[]) => calls.push(["capture", ...args]),
  identify: (...args: unknown[]) => calls.push(["identify", ...args]),
  reset: () => calls.push(["reset"]),
  get_distinct_id: () => distinctId,
  _isIdentified: () => identified,
};
mock.module("posthog-js", () => ({ default: posthog }));
// A Server Action's cookies(): its Set-Cookie lands in the fake browser's jar, URI-encoded like Next's.
mock.module("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const found = cookie.split("; ").find((c) => c.startsWith(`${name}=`));
      return found ? { name, value: decodeURIComponent(found.slice(name.length + 1)) } : undefined;
    },
    set: (name: string, value: string) => {
      cookie = `${name}=${encodeURIComponent(value)}`;
    },
  }),
}));

const env = { ...process.env };
const globals = globalThis as unknown as { window?: unknown; document?: unknown };
let cookie = "";
let persistence: string | undefined;

function fakeBrowser() {
  globals.window = {};
  globals.document = {
    documentElement: { dataset: persistence ? { analyticsPersistence: persistence } : {} },
    get cookie() {
      return cookie;
    },
    set cookie(value: string) {
      // Enough of a cookie jar for one cookie: a Max-Age=0 deletes it.
      cookie = value.includes("Max-Age=0") ? "" : value.split(";")[0];
    },
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const client = await import("./client");
const load = async () => {
  client.initAnalytics();
  return client;
};

beforeEach(() => {
  calls.length = 0;
  cookie = "";
  persistence = undefined;
  distinctId = "anon-1";
  identified = false;
  process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test";
  process.env.NEXT_PUBLIC_POSTHOG_HOST = "https://us.i.posthog.com";
  process.env.NEXT_PUBLIC_VERCEL_ENV = "production";
  fakeBrowser();
});

afterAll(() => {
  process.env = env;
  delete globals.window;
  delete globals.document;
});

describe("initAnalytics", () => {
  test("starts PostHog with page views, exceptions and identified-only profiles", async () => {
    const client = await load();
    await flush();
    const [, key, config] = calls[0] as [string, string, Record<string, unknown>];
    expect(key).toBe("phc_test");
    expect(config).toMatchObject({
      api_host: "https://us.i.posthog.com",
      ui_host: "https://us.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: "history_change",
      capture_pageleave: true,
      capture_exceptions: true,
      autocapture: false,
      persistence: "localStorage",
      before_send: client.dropNoise,
    });
  });

  // Behind the managed proxy (#102) events go to our subdomain, and the toolbar's links still
  // point at PostHog, on readers' pages too.
  test("sends events through the proxy host and keeps PostHog's app as ui_host", async () => {
    process.env.NEXT_PUBLIC_POSTHOG_HOST = "https://e.usechangelog.com";
    await load();
    await flush();
    expect(calls[0][2]).toMatchObject({ api_host: "https://e.usechangelog.com", ui_host: "https://us.posthog.com" });

    calls.length = 0;
    persistence = "memory";
    fakeBrowser();
    await load();
    await flush();
    expect(calls[0][2]).toMatchObject({ api_host: "https://e.usechangelog.com", ui_host: "https://us.posthog.com" });
  });

  // Only public_changelog_viewed leaves a reader's page: no page views, leaves or errors.
  test("keeps nothing in a public changelog reader's browser and sends nothing automatic", async () => {
    persistence = "memory";
    fakeBrowser();
    await load();
    await flush();
    expect(calls[0][2]).toMatchObject({
      persistence: "memory",
      capture_pageview: false,
      capture_pageleave: false,
      capture_exceptions: false,
      capture_performance: false,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      autocapture: false,
    });
  });

  test("on a preview it never loads, and tracking does nothing", async () => {
    process.env.NEXT_PUBLIC_VERCEL_ENV = "preview";
    const client = await load();
    client.track({ event: "checkout_started", properties: {} });
    await flush();
    expect(calls).toEqual([]);
  });
});

describe("flushPending", () => {
  test("sends the queued events once, and deletes the cookie", async () => {
    const client = await load();
    const { pendingSetCookie } = await import("./events");
    const event = { event: "workspace_created", properties: { first: true } } as const;
    document.cookie = pendingSetCookie({ events: [event], reset: true });

    client.flushPending();
    client.flushPending();
    await flush();

    expect(cookie).toBe("");
    expect(calls.slice(1)).toEqual([["reset"], ["capture", "workspace_created", { first: true }, undefined]]);
  });

  // The queue belongs to the app tab that set it; a public changelog open in another tab
  // shares the cookie and must leave it alone.
  test("a public changelog tab never takes the app's queue", async () => {
    persistence = "memory";
    fakeBrowser();
    await load();
    const { pendingSetCookie } = await import("./events");
    document.cookie = pendingSetCookie({ events: [{ event: "workspace_created", properties: { first: true } }] });
    const queued = cookie;

    client.flushPending();
    const stop = client.watchPending(5);
    await new Promise((resolve) => setTimeout(resolve, 30));
    stop();

    expect(cookie).toBe(queued);
    expect(calls.slice(1)).toEqual([]);
  });
});

describe("identify", () => {
  // By id only: the email never reaches PostHog.
  test("identifies an anonymous visitor by id only", async () => {
    const client = await load();
    client.identify("user-1");
    await flush();
    expect(calls.slice(1)).toEqual([["identify", "user-1"]]);
  });

  test("does nothing when it's already that user", async () => {
    distinctId = "user-1";
    identified = true;
    const client = await load();
    client.identify("user-1");
    await flush();
    expect(calls.slice(1)).toEqual([]);
  });

  test("another user on the same browser starts fresh", async () => {
    distinctId = "user-1";
    identified = true;
    const client = await load();
    client.identify("user-2");
    await flush();
    expect(calls.slice(1)).toEqual([["reset"], ["identify", "user-2"]]);
  });
});

describe("dropNoise", () => {
  test("drops browser extension errors and keeps the rest", async () => {
    const { dropNoise } = await load();
    const extension = {
      uuid: "1",
      event: "$exception",
      properties: { $exception_list: [{ stacktrace: { frames: [{ filename: "chrome-extension://x/a.js" }] } }] },
    };
    const pageview = { uuid: "2", event: "$pageview", properties: {} };
    expect(dropNoise(extension)).toBeNull();
    expect(dropNoise(pageview)).toBe(pageview);
  });
});

describe("watchPending", () => {
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // The owner's case on #100: on /app, "New project" runs createWorkspace, which redirects back
  // to /app. The path never changes, so only the watcher can send the queued event.
  test("creating a project from /app without navigating still sends workspace_created", async () => {
    await load();
    const stop = client.watchPending(5);
    const { trackAfterRedirect } = await import("./server");

    await trackAfterRedirect({ event: "workspace_created", properties: { first: false } });
    expect(cookie).toStartWith("uc_analytics=");
    await sleep(30);
    stop();

    expect(cookie).toBe("");
    expect(calls.slice(1)).toEqual([["capture", "workspace_created", { first: false }, undefined]]);
  });

  test("a second action on the same route is sent too, once each", async () => {
    await load();
    const stop = client.watchPending(5);
    const { trackAfterRedirect } = await import("./server");

    await trackAfterRedirect({ event: "workspace_created", properties: { first: true } });
    await sleep(30);
    await trackAfterRedirect({ event: "workspace_created", properties: { first: false } });
    await sleep(30);
    stop();

    expect(calls.slice(1)).toEqual([
      ["capture", "workspace_created", { first: true }, undefined],
      ["capture", "workspace_created", { first: false }, undefined],
    ]);
  });

  test("on a preview it doesn't even start", async () => {
    process.env.NEXT_PUBLIC_VERCEL_ENV = "preview";
    await load();
    const stop = client.watchPending(5);
    cookie = "uc_analytics=x";
    await sleep(20);
    stop();
    expect(cookie).toBe("uc_analytics=x");
  });
});

describe("trackView", () => {
  // Polar's return to /app/billing?checkout=success counts once: a reload finds ?checkout=activating.
  test("sends the event, then replaces the address", async () => {
    const replaced: unknown[][] = [];
    (globals.window as { history?: unknown }).history = { replaceState: (...args: unknown[]) => replaced.push(args) };
    await load();
    client.trackView({ event: "subscription_started", properties: {} }, "/app/billing?checkout=activating");
    await flush();
    expect(calls.slice(1)).toEqual([["capture", "subscription_started", {}, undefined]]);
    expect(replaced).toEqual([[null, "", "/app/billing?checkout=activating"]]);
  });
});
