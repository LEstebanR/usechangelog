import { describe, expect, test } from "bun:test";
import { emailDomain, isDisposableEmail, isSpamDomainEmail } from "./disposable-email";

describe("isDisposableEmail", () => {
  test("the domains behind the spam sign-ups are disposable", () => {
    expect(isDisposableEmail("spam@ripelane.com")).toBe(true);
    expect(isDisposableEmail("spam@sharklasers.com")).toBe(true);
  });

  test("other well-known throwaway inboxes are disposable", () => {
    expect(isDisposableEmail("someone@mailinator.com")).toBe(true);
    expect(isDisposableEmail("someone@guerrillamail.com")).toBe(true);
  });

  test("subdomains of a disposable domain are disposable", () => {
    expect(isDisposableEmail("someone@mx.sharklasers.com")).toBe(true);
    expect(isDisposableEmail("someone@inbox.mailinator.com")).toBe(true);
  });

  test("case, surrounding spaces and a trailing dot don't get around it", () => {
    expect(isDisposableEmail("  Spam@SharkLasers.COM  ")).toBe(true);
    expect(isDisposableEmail("spam@RIPELANE.com")).toBe(true);
    expect(isDisposableEmail("spam@sharklasers.com.")).toBe(true);
  });

  test("personal and work addresses are not disposable", () => {
    for (const email of ["someone@gmail.com", "Someone@Outlook.com", "founder@usechangelog.com", "a.b+tag@company.co", "me@sub.company.io"]) {
      expect(isDisposableEmail(email)).toBe(false);
    }
  });

  test("a lookalike domain that only ends like a disposable one is not disposable", () => {
    expect(isDisposableEmail("someone@notsharklasers.com")).toBe(false);
  });

  test("input without a domain is not disposable (the format check handles it)", () => {
    expect(isDisposableEmail("")).toBe(false);
    expect(isDisposableEmail("no-at-sign")).toBe(false);
  });
});

describe("emailDomain", () => {
  test("is the lowercased part after the last @", () => {
    expect(emailDomain(" User@Example.COM ")).toBe("example.com");
    expect(emailDomain("no-at-sign")).toBe("");
  });
});

describe("isSpamDomainEmail", () => {
  test("is only the confirmed spam domains and their subdomains", () => {
    expect(isSpamDomainEmail(" Spam@SharkLasers.com ")).toBe(true);
    expect(isSpamDomainEmail("spam@mx.ripelane.com")).toBe(true);
    expect(isSpamDomainEmail("someone@mailinator.com")).toBe(false);
    expect(isSpamDomainEmail("someone@gmail.com")).toBe(false);
  });
});
