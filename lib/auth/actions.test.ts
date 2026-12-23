import { beforeEach, describe, expect, mock, test } from "bun:test";

// signInWithGoogle with Neon's signIn.social and redirect mocked. Needs `bun test --isolate`
// (the `test` script): mocking ./server would otherwise leak into server.test.ts.
let social: { data: { url?: string } | null; error: { status: number; message?: string } | null };
let socialArgs: unknown;
let magicLinkArgs: unknown[];
let existingUsers: Set<string>;
let lookupFails: boolean;

mock.module("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
mock.module("@/lib/site", () => ({ getOrigin: async () => "https://www.usechangelog.com" }));
mock.module("./users", () => ({
  authUserExists: async (email: string) => {
    if (lookupFails) throw new Error("connection refused");
    return existingUsers.has(email.trim().toLowerCase());
  },
}));
mock.module("./server", () => ({
  getAuth: () => ({
    signIn: {
      magicLink: async (args: unknown) => {
        magicLinkArgs.push(args);
        return { data: {}, error: null };
      },
      social: async (args: unknown) => {
        socialArgs = args;
        return social;
      },
    },
  }),
}));

const { sendMagicLink, signInWithGoogle } = await import("./actions");

const form = (email: string) => {
  const data = new FormData();
  data.set("email", email);
  return data;
};

describe("sendMagicLink", () => {
  beforeEach(() => {
    magicLinkArgs = [];
    existingUsers = new Set();
    lookupFails = false;
  });

  test("a normal address gets a link", async () => {
    await expect(sendMagicLink(form(" someone@gmail.com "))).rejects.toThrow("redirect:/sign-in?sent=1");
    expect(magicLinkArgs).toEqual([
      {
        email: "someone@gmail.com",
        callbackURL: "https://www.usechangelog.com/auth/callback",
        errorCallbackURL: "https://www.usechangelog.com/sign-in",
      },
    ]);
  });

  test("a disposable address goes back with DISPOSABLE_EMAIL and Neon is never asked", async () => {
    for (const email of ["spam@ripelane.com", "spam@sharklasers.com", "  Spam@SHARKLASERS.com "]) {
      await expect(sendMagicLink(form(email))).rejects.toThrow("redirect:/sign-in?error=DISPOSABLE_EMAIL");
    }
    expect(magicLinkArgs).toEqual([]);
  });

  test("an existing account on a disposable domain still gets its link", async () => {
    existingUsers.add("old@mailinator.com");
    await expect(sendMagicLink(form("old@mailinator.com"))).rejects.toThrow("redirect:/sign-in?sent=1");
    expect(magicLinkArgs).toHaveLength(1);
  });

  test("an existing account on a confirmed spam domain is still refused", async () => {
    existingUsers.add("spam@sharklasers.com");
    await expect(sendMagicLink(form("spam@sharklasers.com"))).rejects.toThrow("redirect:/sign-in?error=DISPOSABLE_EMAIL");
    expect(magicLinkArgs).toEqual([]);
  });

  test("when the lookup fails, a disposable address gets SEND_FAILED and a normal one isn't affected", async () => {
    lookupFails = true;
    const log = console.error;
    console.error = () => {};
    try {
      await expect(sendMagicLink(form("old@mailinator.com"))).rejects.toThrow("redirect:/sign-in?error=SEND_FAILED");
      await expect(sendMagicLink(form("someone@gmail.com"))).rejects.toThrow("redirect:/sign-in?sent=1");
    } finally {
      console.error = log;
    }
    expect(magicLinkArgs).toHaveLength(1);
  });
});

describe("signInWithGoogle", () => {
  beforeEach(() => {
    social = { data: { url: "https://accounts.google.com/o/oauth2/v2/auth?client_id=x" }, error: null };
    socialArgs = undefined;
  });

  test("redirects to Google; new and returning users come back to the same absolute callback", async () => {
    await expect(signInWithGoogle()).rejects.toThrow("redirect:https://accounts.google.com/o/oauth2/v2/auth?client_id=x");
    expect(socialArgs).toEqual({
      provider: "google",
      callbackURL: "https://www.usechangelog.com/auth/callback?via=google",
      newUserCallbackURL: "https://www.usechangelog.com/auth/callback?via=google",
      errorCallbackURL: "https://www.usechangelog.com/sign-in",
    });
  });

  test("when Neon fails, back to /sign-in with GOOGLE_FAILED", async () => {
    social = { data: null, error: { status: 403, message: "Forbidden" } };
    const log = console.error;
    console.error = () => {};
    try {
      await expect(signInWithGoogle()).rejects.toThrow("redirect:/sign-in?error=GOOGLE_FAILED");
    } finally {
      console.error = log;
    }
  });
});
