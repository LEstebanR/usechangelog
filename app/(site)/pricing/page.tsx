import type { Metadata } from "next";
import { PLANS } from "@/lib/billing/plans";
import { readPlan } from "@/lib/billing/polar";
import { MarketingJsonLd } from "../../json-ld";
import { closing, hero, pricing } from "../content";
import { MarketingPage } from "../marketing-page";
import { pricingPage } from "../marketing";
import { pageMetadata } from "../metadata";
import { Plans } from "../plans";

export const metadata: Metadata = pageMetadata(pricingPage);

// Static, refreshed every hour like the landing, so both show the price Polar has (#9, #95).
export const revalidate = 3600;

export default async function PricingPage() {
  const { price, trial, offer } = await readPlan();
  // Offers only when Polar gave a price: Free in the same currency, and Pro as Polar has it.
  const offers = offer
    ? [
        { name: PLANS.free.name, amount: "0", currency: offer.currency },
        { name: PLANS.pro.name, amount: offer.amount, currency: offer.currency, interval: offer.interval },
      ]
    : undefined;
  return (
    <MarketingPage
      label={pricing.label}
      title={pricingPage.heading}
      lede={pricing.lede}
      crumbs={[
        { href: "/", label: "Home" },
        { href: pricingPage.path, label: pricingPage.crumb },
      ]}
    >
      <MarketingJsonLd offers={offers} />
      <Plans price={price} trial={trial} heading="h2" />
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-hairline pt-8">
        <a
          href={hero.primaryCta.href}
          className="motion-press bg-blue px-6 py-3.5 font-medium text-canvas transition-colors hover:bg-ink"
        >
          {hero.primaryCta.label}
        </a>
        <p className="max-w-sm text-sm leading-relaxed text-graphite">{closing.status}</p>
      </div>
      <section aria-labelledby="faq-title" className="mt-16">
        <h2 id="faq-title" className="font-display text-2xl font-medium tracking-tight">
          {pricing.faqTitle}
        </h2>
        <dl className="mt-6 divide-y divide-hairline border-y border-ink">
          {pricing.faq(PLANS.free.projects, PLANS.pro.projects, trial).map((item) => (
            <div key={item.question} className="py-6">
              <dt className="font-display text-lg font-medium">{item.question}</dt>
              <dd className="mt-2 leading-relaxed text-graphite">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </MarketingPage>
  );
}
