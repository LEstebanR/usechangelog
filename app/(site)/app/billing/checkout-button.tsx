"use client";

import { track } from "@/lib/analytics/client";

// The checkout leaves for Polar right after the click, so the event goes as a beacon.
export function CheckoutButton({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      onClick={() => track({ event: "checkout_started", properties: {} }, { beacon: true })}
      className={className}
    >
      {children}
    </button>
  );
}
