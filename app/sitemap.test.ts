import { describe, expect, mock, test } from "bun:test";

mock.module("@/lib/posts/server", () => ({
  listPublicChangelogs: async () => [{ slug: "conexory", lastPost: new Date("2026-11-01T00:00:00.000Z") }],
}));

process.env.DATABASE_URL ??= "postgresql://test:test@localhost/test";

const { default: sitemap } = await import("./sitemap");
const { marketingPages } = await import("./(site)/marketing");

describe("sitemap", () => {
  test("lists the marketing pages, the legal pages and a public changelog", async () => {
    const paths = (await sitemap()).map((entry) => new URL(entry.url).pathname);
    for (const page of marketingPages) expect(paths).toContain(page.path);
    expect(paths).toContain("/");
    expect(paths).toContain("/privacy");
    expect(paths).toContain("/terms");
    expect(paths).toContain("/conexory");
    expect(paths).not.toContain("/pricing");
    expect(paths).not.toContain("/app");
    expect(paths).not.toContain("/blog");
  });
});
