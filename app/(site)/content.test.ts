import { describe, expect, test } from "bun:test";
import { hero, signupHref } from "./content";

describe("sign-up links", () => {
  test("the landing's link stays untagged", () => {
    expect(hero.primaryCta.href).toBe("/signup");
  });

  test("guides and alternatives tag the link with their kind of page", () => {
    expect(signupHref("guide")).toBe("/signup?utm_source=guide&utm_medium=cta");
    expect(signupHref("alternative")).toBe("/signup?utm_source=alternative&utm_medium=cta");
  });
});

describe("hero free note", () => {
  test("follows the free plan's project limit in number", () => {
    expect(hero.freeNote(1)).toBe("Free for 1 project. No card needed.");
    expect(hero.freeNote(2)).toBe("Free for 2 projects. No card needed.");
  });
});
