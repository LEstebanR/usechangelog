import { describe, expect, test } from "bun:test";
import { validateSlug } from "@/lib/workspace/slug";
import { guidePages, marketingPages, useCasePages } from "./marketing";

describe("marketing pages", () => {
  test("paths are unique, and the first segment can't be taken as a changelog slug", () => {
    const paths = marketingPages.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) {
      expect(path.startsWith("/")).toBe(true);
      expect(path.split("/").length).toBeGreaterThanOrEqual(2);
      // /guides and /use-cases would otherwise be a customer's public changelog.
      expect(validateSlug(path.split("/")[1]!).ok).toBe(false);
    }
  });

  test("each page has its own title and a description a result can show", () => {
    for (const page of marketingPages) {
      expect(page.title.endsWith("UseChangelog")).toBe(true);
      expect(page.description.length).toBeGreaterThan(40);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(page.heading.length).toBeGreaterThan(0);
      expect(page.crumb.length).toBeGreaterThan(0);
    }
  });

  test("includes /pricing, so the sitemap lists it (#95)", () => {
    expect(marketingPages.map((page) => page.path)).toContain("/pricing");
  });

  test("covers the jobs and at least one guide", () => {
    expect(useCasePages.map((page) => page.path)).toEqual([
      "/use-cases/public-changelog",
      "/use-cases/release-notes",
      "/use-cases/whats-new-widget",
    ]);
    expect(guidePages.length).toBeGreaterThanOrEqual(1);
  });
});
