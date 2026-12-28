import { describe, expect, test } from "bun:test";
import { PLANS, PRO_STATUSES } from "@/lib/billing/plans";

// The query is only built, never run: no database in CI. The client needs a URL to exist.
process.env.DATABASE_URL ??= "postgresql://test:test@localhost/test";
const { listPublicChangelogs, listPublishedPosts } = await import("./server");

const workspaceId = "00000000-0000-0000-0000-000000000000";

describe("listPublishedPosts", () => {
  test("only the workspace's published posts", () => {
    const { sql, params } = listPublishedPosts(workspaceId).toSQL();
    expect(sql).toContain('"posts"."workspace_id" = $1');
    expect(sql).toContain('"posts"."status" = $2');
    expect(params).toEqual([workspaceId, "published"]);
  });

  test("Coming soon first, then the newest date, then the newest created", () => {
    const { sql } = listPublishedPosts(workspaceId).toSQL();
    expect(sql).toMatch(
      /order by "posts"\."type" = 'coming' desc, "posts"\."published_on" desc, "posts"\."created_at" desc/,
    );
  });

  test("never more than the limit, and no limit without one", () => {
    expect(listPublishedPosts(workspaceId, { limit: 10 }).toSQL()).toMatchObject({ params: [workspaceId, "published", 10] });
    expect(listPublishedPosts(workspaceId).toSQL().sql).not.toContain("limit");
  });

  test("the body is selected (the page and the widget render it)", () => {
    expect(listPublishedPosts(workspaceId).toSQL().sql).toContain('"body"');
  });
});

describe("listPublicChangelogs (sitemap)", () => {
  const { sql, params } = listPublicChangelogs().toSQL();

  // The same rule as isIndexable (the page's noindex). First canPublish: the project's rank
  // among its account's projects, against a limit built from PRO_STATUSES and PLANS, with no
  // limit (Postgres' largest int, as projectLimit's Infinity) when the owner is staff (#77)...
  // The limits are cast: Postgres would infer the CASE's params as text and refuse `int <= text`.
  test("only projects the account's plan publishes, by age", () => {
    expect(sql).toContain('"workspaces"."id" in (select "workspaces"."id" from "workspaces" left join "accounts" on "accounts"."user_id" = "workspaces"."owner_id"');
    expect(sql).toMatch(/\(select count\(\*\)::int \+ 1 from "workspaces" as older\s+where older\.owner_id = "workspaces"\."owner_id"\s+and \(older\.created_at, older\.id\) < \("workspaces"\."created_at", "workspaces"\."id"\)\) <= case when exists \(select 1 from "user_roles" where "user_roles"\."user_id" = "workspaces"\."owner_id" and "user_roles"\."role" = 'admin'\) then \$\d+::int when coalesce\("accounts"\."subscription_status", 'none'\) in \(\$\d+\) then \$\d+::int else \$\d+::int end/);
    expect(params).toEqual(["published", 2147483647, ...PRO_STATUSES, PLANS.pro.projects, PLANS.free.projects, ...PRO_STATUSES]);
  });

  // ...then only Pro or staff accounts (#125): Free changelogs publish but aren't indexed...
  test("only projects of a staff or Pro account", () => {
    expect(sql).toMatch(/end and \(exists \(select 1 from "user_roles" where "user_roles"\."user_id" = "workspaces"\."owner_id" and "user_roles"\."role" = 'admin'\) or coalesce\("accounts"\."subscription_status", 'none'\) in \(\$\d+\)\)\)/);
  });

  // ...and at least one published post.
  test("only with at least one published post, joined per workspace", () => {
    expect(sql).toMatch(/inner join "posts" on \("posts"\."workspace_id" = "workspaces"\."id" and "posts"\."status" = \$\d\)/);
    expect(params).toContain("published");
  });

  test("one row per slug, with its newest publish date", () => {
    expect(sql).toContain('max("posts"."published_on")');
    expect(sql).toContain('group by "workspaces"."slug"');
  });
});
