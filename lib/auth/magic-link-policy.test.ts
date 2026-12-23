import { beforeEach, describe, expect, mock, test } from "bun:test";

// The policy with the user lookup mocked: no database.
let existing: Set<string>;
const lookups: string[] = [];
mock.module("./users", () => ({
  authUserExists: async (email: string) => {
    lookups.push(email);
    return existing.has(email.trim().toLowerCase());
  },
}));

const { mayGetMagicLink } = await import("./magic-link-policy");

beforeEach(() => {
  existing = new Set();
  lookups.length = 0;
});

describe("mayGetMagicLink", () => {
  test("a normal address always gets a link, without a database lookup", async () => {
    expect(await mayGetMagicLink("someone@gmail.com")).toBe(true);
    expect(await mayGetMagicLink("founder@company.co")).toBe(true);
    expect(lookups).toEqual([]);
  });

  test("a new disposable address can't sign up", async () => {
    expect(await mayGetMagicLink("new@mailinator.com")).toBe(false);
  });

  test("an existing account on a disposable domain keeps signing in", async () => {
    existing.add("old@mailinator.com");
    expect(await mayGetMagicLink("old@mailinator.com")).toBe(true);
    expect(await mayGetMagicLink("  Old@MAILINATOR.com ")).toBe(true);
  });

  test("the confirmed spam domains are refused even for existing accounts", async () => {
    existing.add("spam@ripelane.com");
    existing.add("spam@sharklasers.com");
    expect(await mayGetMagicLink("spam@ripelane.com")).toBe(false);
    expect(await mayGetMagicLink("Spam@SharkLasers.com")).toBe(false);
    expect(lookups).toEqual([]);
  });
});
