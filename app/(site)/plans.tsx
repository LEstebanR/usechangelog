import { PLANS } from "@/lib/billing/plans";
import { closing } from "./content";

// Free and Pro side by side, on the landing and on /pricing (#95). The limits come from
// PLANS; `price` and `trial` from readPlan(), so both pages show what Polar has.
export function Plans({
  price,
  trial,
  heading: Heading = "h3",
  className = "",
}: {
  price: string | null;
  trial: string | null;
  heading?: "h2" | "h3";
  className?: string;
}) {
  const plans = [
    { name: PLANS.free.name, price: closing.plans.free.price, text: closing.plans.free.text(PLANS.free.projects) },
    { name: PLANS.pro.name, price: price ?? closing.plans.pro.price, text: closing.plans.pro.text(PLANS.pro.projects, trial) },
  ];
  return (
    <div className={`grid border-t border-ink sm:grid-cols-2 ${className}`}>
      {plans.map((plan, i) => (
        <div
          key={plan.name}
          className={`py-6 ${i === 0 ? "border-b border-hairline sm:border-b-0 sm:pr-8" : "sm:pl-8"}`}
        >
          <Heading className="flex items-baseline justify-between gap-4 font-display text-2xl font-medium tracking-tight">
            {plan.name}
            <span className="text-lg tabular-nums text-graphite">{plan.price}</span>
          </Heading>
          <p className="mt-3 leading-relaxed text-graphite">{plan.text}</p>
        </div>
      ))}
    </div>
  );
}
