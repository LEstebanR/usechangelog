import Link from "next/link";
import { PLANS } from "@/lib/billing/plans";
import { breadcrumbJsonLd } from "@/lib/seo/json-ld";
import { siteUrl } from "@/lib/site";
import { type SignupSource, closing, hero, signIn, signupHref } from "./content";
import { Grid } from "./grid";
import { JsonLd } from "../json-ld";
import { container } from "./layout-styles";
import { markdownClass } from "./markdown-styles";
import type { MarketingEntry } from "./marketing";
import { SectionLabel } from "./section-label";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./wordmark";

// The same type treatment as the legal pages, for the body of a guide or a use case.
export const prose = `text-graphite ${markdownClass} [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-medium [&_h2]:tracking-tight [&_h2]:text-balance [&_h2]:text-ink`;

// `source` tags the sign-up link with the kind of page it's on; untagged elsewhere.
export function MarketingNav({ source }: { source?: SignupSource }) {
  return (
    <nav aria-label="Main" className="flex items-center gap-4 text-sm sm:gap-6">
      <Link href="/use-cases" className="hidden text-graphite hover:text-ink md:inline">
        Use cases
      </Link>
      <Link href="/guides" className="hidden text-graphite hover:text-ink sm:inline">
        Guides
      </Link>
      <Link href="/pricing" className="hidden text-graphite hover:text-ink sm:inline">
        Pricing
      </Link>
      <Link href={signIn.href} className="hidden whitespace-nowrap text-graphite hover:text-ink sm:inline">
        {signIn.label}
      </Link>
      <Link
        href={source ? signupHref(source) : hero.primaryCta.href}
        className="motion-press whitespace-nowrap border border-ink px-4 py-2 font-medium transition-colors hover:bg-ink hover:text-canvas"
      >
        {hero.primaryCta.label}
      </Link>
    </nav>
  );
}

// The shell of /use-cases and /guides: the landing's grid and type, a label on the left,
// and the text in the content column. `crumbs` includes the current page; it is the last item.
export function MarketingPage({
  label,
  title,
  lede,
  crumbs,
  updated,
  signupSource,
  children,
}: {
  label: string;
  title: string;
  lede: string;
  crumbs: { href: string; label: string }[];
  updated?: string;
  // Tags the header's sign-up link, for guides and alternatives. Pass the same to StartCta.
  signupSource?: SignupSource;
  children: React.ReactNode;
}) {
  const origin = siteUrl();
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader compact>
        <MarketingNav source={signupSource} />
      </SiteHeader>
      <main className="relative isolate flex-1">
        <Grid />
        <JsonLd
          data={breadcrumbJsonLd(
            crumbs.map((crumb) => ({ name: crumb.label, url: `${origin}${crumb.href === "/" ? "/" : crumb.href}` })),
          )}
        />
        <div className={`${container} pb-20 pt-12 md:pb-28 md:pt-20`}>
          <div className="grid gap-y-6 md:grid-cols-12">
            <SectionLabel className="self-start md:col-span-3 md:pt-3">{label}</SectionLabel>
            <div className="min-w-0 md:col-span-9">
              <nav aria-label="Breadcrumb" className="text-sm text-graphite">
                <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {crumbs.map((crumb, i) => {
                    const last = i === crumbs.length - 1;
                    return (
                      <li key={crumb.href} className="flex items-center gap-2">
                        {i > 0 && <span aria-hidden="true">/</span>}
                        {last ? (
                          <span className="text-ink">{crumb.label}</span>
                        ) : (
                          <Link href={crumb.href} className="hover:text-ink">
                            {crumb.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
              <h1 className="mt-4 text-balance font-display text-4xl font-medium tracking-tight sm:text-5xl">{title}</h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-graphite">{lede}</p>
              {updated && <p className="mt-4 text-sm text-graphite">Updated {updated}</p>}
              <div className="mt-10 max-w-2xl">{children}</div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function PageList({ pages }: { pages: readonly MarketingEntry[] }) {
  return (
    <ul className="divide-y divide-hairline border-y border-ink">
      {pages.map((page) => (
        <li key={page.path} className="py-6">
          <h2 className="font-display text-2xl font-medium tracking-tight">
            <Link href={page.path} className="hover:text-blue">
              {page.crumb}
            </Link>
          </h2>
          <p className="mt-2 leading-relaxed text-graphite">{page.summary}</p>
        </li>
      ))}
    </ul>
  );
}

export function Related({ links }: { links: { href: string; label: string; text: string }[] }) {
  return (
    <div className="mt-12 border-t border-hairline pt-8">
      <h2 className="font-display text-xl font-medium tracking-tight text-ink">Related</h2>
      <ul className="mt-4 divide-y divide-hairline border-y border-hairline">
        {links.map((link) => (
          <li key={link.href} className="py-4">
            <Link href={link.href} className="font-medium text-ink underline decoration-blue underline-offset-4 hover:text-blue">
              {link.label}
            </Link>
            <p className="mt-1 leading-relaxed text-graphite">{link.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The plan limits, in the landing's own words. No price: Pro's price comes from Polar.
// `source` tags the sign-up link with the kind of page it's on.
export function StartCta({ source }: { source?: SignupSource }) {
  return (
    <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-hairline pt-8">
      <a
        href={source ? signupHref(source) : hero.primaryCta.href}
        className="motion-press bg-blue px-6 py-3.5 font-medium text-canvas transition-colors hover:bg-ink"
      >
        {hero.primaryCta.label}
      </a>
      <p className="max-w-sm text-sm leading-relaxed text-graphite">
        {closing.plans.free.text(PLANS.free.projects)} {closing.plans.pro.text(PLANS.pro.projects, null)}
      </p>
    </div>
  );
}
