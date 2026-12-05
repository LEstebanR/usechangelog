import type { WidgetLang } from "@/lib/widget/copy";

// JSON-LD for a <script> tag. "<" is escaped so a post body cannot close the script.
export function jsonLdScript(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Stable ids so a page can point at the same Organization and SoftwareApplication.
export const organizationId = (url: string) => `${url.replace(/\/$/, "")}/#organization`;
export const softwareId = (url: string) => `${url.replace(/\/$/, "")}/#software`;

// Who publishes the site. No logo URL we don't actually serve, and no price.
export function organizationJsonLd({ name, url, email }: { name: string; url: string; email: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId(url),
    name,
    url,
    email,
  };
}

// One plan as a schema.org Offer. `amount` is a decimal string ("9.99"); `interval` is
// the billing period as Polar names it ("month"), absent for Free.
export type PlanOffer = { name: string; amount: string; currency: string; interval?: string };

// The product, on the marketing pages. No price by default: /pricing passes `offers`, built
// from what Polar returns at render time, never from a price written in code (#95).
export function marketingJsonLd({
  name,
  description,
  url,
  offers,
}: {
  name: string;
  description: string;
  url: string;
  offers?: PlanOffer[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": softwareId(url),
    name,
    description,
    url,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    publisher: { "@id": organizationId(url) },
    ...(offers?.length
      ? {
          offers: offers.map((offer) => ({
            "@type": "Offer",
            name: offer.name,
            price: offer.amount,
            priceCurrency: offer.currency,
            ...(offer.interval
              ? {
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    price: offer.amount,
                    priceCurrency: offer.currency,
                    unitText: offer.interval,
                  },
                }
              : {}),
          })),
        }
      : {}),
  };
}

// A use-case page. `about` points at the SoftwareApplication, which carries no price.
export function webPageJsonLd({ name, description, url, about }: { name: string; description: string; url: string; about: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name,
    description,
    url,
    inLanguage: "en",
    about: { "@id": about },
  };
}

// The use-case index and the guides index: a list of real pages, not a search box.
export function collectionJsonLd({
  name,
  description,
  url,
  items,
}: {
  name: string;
  description: string;
  url: string;
  items: { name: string; url: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url,
    inLanguage: "en",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.name,
        url: item.url,
      })),
    },
  };
}

// A guide. The publisher is the Organization id, so the article doesn't invent an author.
export function articleJsonLd({
  headline,
  description,
  url,
  datePublished,
  dateModified,
  publisherId,
}: {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified: string;
  publisherId: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    url,
    inLanguage: "en",
    datePublished,
    dateModified,
    mainEntityOfPage: url,
    author: { "@id": publisherId },
    publisher: { "@id": publisherId },
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

type ChangelogPost = { title: string; body: string; publishedOn: string | null };

// A public changelog that has published posts. No per-post URL: entries are not separate pages.
export function changelogJsonLd({
  name,
  description,
  url,
  inLanguage,
  posts,
}: {
  name: string;
  description: string;
  url: string;
  inLanguage: WidgetLang;
  posts: ChangelogPost[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    name,
    description,
    url,
    inLanguage,
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      inLanguage,
      ...(post.publishedOn ? { datePublished: post.publishedOn } : {}),
      ...(post.body.trim() ? { articleBody: post.body } : {}),
    })),
  };
}
