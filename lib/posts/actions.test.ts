import { beforeEach, describe, expect, mock, test } from "bun:test";
import { formData } from "@/lib/test/form-data";

// savePost with several projects (#65): a post is saved in its own project, never in the one
// another tab switched to. The session, the database and redirect are mocked. Needs
// `bun test --isolate` (the `test` script).
const oldest = { id: "ws-1", rank: 1, subscriptionStatus: "none" as const };
const second = { id: "ws-2", rank: 2, subscriptionStatus: "none" as const };
let calls: { op: string; row?: Record<string, unknown> }[];
// What a select finds: an example draft already in the project, or nothing.
let found: { id: string }[] = [];

mock.module("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
}));
mock.module("next/cache", () => ({ revalidatePath: () => {} }));
mock.module("@/db", () => ({
  getDb: () => ({
    select: () => ({ from: () => ({ where: () => ({ limit: async () => found }) }) }),
    insert: () => ({ values: async (row: Record<string, unknown>) => calls.push({ op: "insert", row }) }),
    update: () => ({ set: (row: Record<string, unknown>) => ({ where: async () => calls.push({ op: "update", row }) }) }),
  }),
}));
// The cookie's project would be `oldest`; these ignore it, as the actions must.
mock.module("@/lib/workspace/server", () => ({
  listWorkspaces: async () => [oldest, second],
  requireOwnWorkspace: async (id: string) => [oldest, second].find((p) => p.id === id),
  openProject: async (id: string) => calls.push({ op: `open:${id}` }),
}));
mock.module("./server", () => ({
  requirePost: async (id: string) => ({
    post: { id, workspaceId: "ws-2", status: "draft", publishedOn: null },
    workspace: second,
  }),
}));

// PostHog events (#97) queued for the browser: kept here to check them.
mock.module("@/lib/analytics/server", () => ({
  trackAfterRedirect: async (...events: unknown[]) => calls.push({ op: "track", row: { events } }),
}));

const { createExampleDraft, savePost } = await import("./actions");
const form = (intent: string) =>
  formData({ title: "Dark mode", body: "", category: "new", type: "shipped", intent, today: "2026-11-13" });

describe("savePost across projects", () => {
  beforeEach(() => {
    calls = [];
  });

  test("a new post goes to the project bound by the page", async () => {
    await expect(savePost({ workspaceId: "ws-2" }, { values: {} as never }, form("save"))).rejects.toThrow("redirect:/app?done=drafted");
    // ...and /app then shows that project, whatever the cookie said.
    expect(calls).toEqual([
      { op: "open:ws-2" },
      { op: "insert", row: expect.objectContaining({ workspaceId: "ws-2", title: "Dark mode" }) },
      { op: "track", row: { events: [{ event: "post_created", properties: { status: "draft", category: "new", type: "shipped" } }] } },
    ]);
  });

  test("editing a post checks its own project: on Free, the second project can't publish", async () => {
    const state = await savePost({ postId: "post-1" }, { values: {} as never }, form("publish"));
    expect(state).toMatchObject({ blocked: "none" });
    expect(calls).toEqual([]);
  });

  test("saving a draft of a post in a project that doesn't publish still works", async () => {
    const state = await savePost({ postId: "post-1" }, { values: {} as never }, form("save"));
    expect(state).toMatchObject({ notice: "Draft saved." });
    expect(calls).toEqual([
      { op: "open:ws-2" },
      { op: "update", row: expect.objectContaining({ title: "Dark mode", status: "draft" }) },
    ]);
  });

  // Tags only, never the title or body.
  test("creating a published post queues post_created and post_published", async () => {
    // The first project publishes on Free.
    await expect(savePost({ workspaceId: "ws-1" }, { values: {} as never }, form("publish"))).rejects.toThrow("redirect:/app?done=published");
    const tags = { category: "new", type: "shipped" };
    expect(calls.at(-1)).toEqual({
      op: "track",
      row: {
        events: [
          { event: "post_created", properties: { status: "published", ...tags } },
          { event: "post_published", properties: tags },
        ],
      },
    });
  });
});

describe("createExampleDraft", () => {
  beforeEach(() => {
    calls = [];
    found = [];
  });

  // #114: the sample fills title, body and tags and is saved as a draft, never published.
  test("saves the example as a draft in the bound project and opens it", async () => {
    await expect(createExampleDraft("ws-2")).rejects.toThrow(/^redirect:\/app\/posts\/[0-9a-f-]{36}$/);
    const insert = calls.find((c) => c.op === "insert")?.row;
    expect(insert).toMatchObject({ workspaceId: "ws-2", status: "draft", publishedOn: null, category: "new", type: "shipped" });
    expect(insert?.title).toBeTruthy();
    expect(insert?.body).toBeTruthy();
    expect(calls).toContainEqual({ op: "open:ws-2" });
    expect(calls).toContainEqual({
      op: "track",
      row: { events: [{ event: "post_created", properties: { status: "draft", category: "new", type: "shipped" } }] },
    });
  });

  test("the redirect opens the post that was inserted", async () => {
    const error = await createExampleDraft("ws-1").catch((e: Error) => e);
    const insert = calls.find((c) => c.op === "insert")?.row;
    expect(String(error)).toContain(`redirect:/app/posts/${insert?.id}`);
  });

  test("an untouched example draft is opened again, not duplicated", async () => {
    found = [{ id: "post-9" }];
    await expect(createExampleDraft("ws-2")).rejects.toThrow("redirect:/app/posts/post-9");
    expect(calls).toEqual([{ op: "open:ws-2" }]);
  });
});
