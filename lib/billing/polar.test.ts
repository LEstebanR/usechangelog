import { beforeEach, describe, expect, mock, test } from "bun:test";

// revokeSubscriptionsInPolar and readPlan with Polar's SDK mocked (`bun test --isolate`).
let product: unknown;
let subscriptions: { id: string; status: string }[];
let listedFor: unknown;
let revoked: string[];

mock.module("@polar-sh/sdk/2026-10", () => ({ createPolarCore: () => ({}) }));
mock.module("@polar-sh/sdk/2026-10/services/products", () => ({ getProducts: () => async () => product }));
mock.module("@polar-sh/sdk/2026-10/services/subscriptions", () => ({
  listSubscriptions: () => async (query: unknown) => {
    listedFor = query;
    return { items: subscriptions };
  },
  revokeSubscriptions: () => async (id: string) => {
    revoked.push(id);
  },
}));

process.env.POLAR_ACCESS_TOKEN = "polar_test";
process.env.POLAR_PRODUCT_ID = "00000000-0000-0000-0000-000000000000";
process.env.POLAR_SERVER = "sandbox";
const { readPlan, revokeSubscriptionsInPolar } = await import("./polar");

describe("revokeSubscriptionsInPolar", () => {
  beforeEach(() => {
    revoked = [];
    listedFor = undefined;
  });

  test("revokes every subscription of the workspace that could still bill", async () => {
    subscriptions = [
      { id: "trial", status: "trialing" },
      { id: "live", status: "active" },
      { id: "late", status: "past_due" },
      { id: "checkout", status: "incomplete" },
      { id: "owed", status: "unpaid" },
      { id: "paused", status: "paused" },
      { id: "done", status: "canceled" },
      { id: "never", status: "incomplete_expired" },
    ];
    await revokeSubscriptionsInPolar("ws-1");
    expect(listedFor).toMatchObject({ external_customer_id: "ws-1" });
    expect(revoked.sort()).toEqual(["checkout", "late", "live", "owed", "paused", "trial"]);
  });

  test("with only ended subscriptions, it revokes nothing", async () => {
    subscriptions = [
      { id: "done", status: "canceled" },
      { id: "never", status: "incomplete_expired" },
    ];
    await revokeSubscriptionsInPolar("ws-1");
    expect(revoked).toEqual([]);
  });
});

const fixedPrice = (price_amount: number, price_currency: string, is_archived = false) => ({
  amount_type: "fixed",
  price_amount,
  price_currency,
  is_archived,
});

describe("readPlan", () => {
  test("gives the active fixed price as an offer for the JSON-LD", async () => {
    product = { prices: [fixedPrice(999, "usd")], recurring_interval: "month", trial_interval: null };
    const plan = await readPlan();
    expect(plan.offer).toEqual({ amount: "9.99", currency: "USD", interval: "month" });
    expect(plan.price).toBe("$9.99 / month");
  });

  test("skips archived prices and defaults the interval to a month", async () => {
    product = { prices: [fixedPrice(500, "usd", true), fixedPrice(1200, "usd")], recurring_interval: null };
    expect((await readPlan()).offer).toEqual({ amount: "12.00", currency: "USD", interval: "month" });
  });

  test("with only archived prices, there is no offer", async () => {
    product = { prices: [fixedPrice(999, "usd", true)], recurring_interval: "month" };
    const plan = await readPlan();
    expect(plan.offer).toBeNull();
    expect(plan.price).toBeNull();
  });
});
