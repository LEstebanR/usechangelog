import { brand, legal } from "./(site)/content";
import { siteDescription } from "./(site)/metadata";
import { articleJsonLd, collectionJsonLd, jsonLdScript, marketingJsonLd, organizationId, organizationJsonLd, softwareId, webPageJsonLd, type PlanOffer } from "@/lib/seo/json-ld";
import { siteUrl } from "@/lib/site";

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />;
}

function siteRoot() {
  return `${siteUrl()}/`;
}

// Organization for every public marketing page, including the landing, privacy and terms.
export function OrganizationJsonLd() {
  return <JsonLd data={organizationJsonLd({ name: brand, url: siteRoot(), email: legal.contact })} />;
}

// Organization and SoftwareApplication. Not the app or sign-in. A price only through
// `offers`, which /pricing builds from Polar (#95).
export function MarketingJsonLd({ offers }: { offers?: PlanOffer[] }) {
  const url = siteRoot();
  return (
    <>
      <OrganizationJsonLd />
      <JsonLd data={marketingJsonLd({ name: brand, description: siteDescription, url, offers })} />
    </>
  );
}

// A use-case page: the product, plus this page pointing at it.
export function UseCaseJsonLd({ name, description, path }: { name: string; description: string; path: string }) {
  const origin = siteUrl();
  return (
    <>
      <MarketingJsonLd />
      <JsonLd data={webPageJsonLd({ name, description, url: `${origin}${path}`, about: softwareId(siteRoot()) })} />
    </>
  );
}

// An index of real pages (use cases or guides).
export function CollectionJsonLd({
  name,
  description,
  path,
  items,
  product = false,
}: {
  name: string;
  description: string;
  path: string;
  items: { name: string; path: string }[];
  product?: boolean;
}) {
  const origin = siteUrl();
  return (
    <>
      {product ? <MarketingJsonLd /> : <OrganizationJsonLd />}
      <JsonLd
        data={collectionJsonLd({
          name,
          description,
          url: `${origin}${path}`,
          items: items.map((item) => ({ name: item.name, url: `${origin}${item.path}` })),
        })}
      />
    </>
  );
}

// A guide. The author is the organization, not a made-up person.
export function GuideJsonLd({
  headline,
  description,
  path,
  datePublished,
  dateModified,
}: {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified: string;
}) {
  const origin = siteUrl();
  return (
    <>
      <OrganizationJsonLd />
      <JsonLd
        data={articleJsonLd({
          headline,
          description,
          url: `${origin}${path}`,
          datePublished,
          dateModified,
          publisherId: organizationId(siteRoot()),
        })}
      />
    </>
  );
}
