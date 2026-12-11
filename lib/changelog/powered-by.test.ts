import { describe, expect, test } from "bun:test";
import { poweredByUrl } from "./powered-by";

describe("poweredByUrl", () => {
  test("tags the widget's link with the workspace's slug", () => {
    expect(poweredByUrl("https://www.usechangelog.com", "widget", "acme")).toBe(
      "https://www.usechangelog.com/?utm_source=widget&utm_medium=powered_by&utm_campaign=acme",
    );
  });

  test("stays relative on our own public page", () => {
    expect(poweredByUrl("", "public_changelog", "conexory")).toBe(
      "/?utm_source=public_changelog&utm_medium=powered_by&utm_campaign=conexory",
    );
  });
});
