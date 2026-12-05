import { describe, expect, test } from "bun:test";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  changelogJsonLd,
  collectionJsonLd,
  jsonLdScript,
  marketingJsonLd,
  organizationJsonLd,
  softwareId,
  webPageJsonLd,
} from "./json-ld";

const marketing = marketingJsonLd({
  name: "UseChangelog",
  description: "A public changelog.",
  url: "https://www.usechangelog.com/",
});

describe("marketingJsonLd", () => {
  test("describes the product, without a price", () => {
    expect(marketing["@type"]).toBe("SoftwareApplication");
    expect(marketing["@id"]).toBe("https://www.usechangelog.com/#software");
    expect(marketing.url).toBe("https://www.usechangelog.com/");
    expect(marketing.publisher).toEqual({ "@id": "https://www.usechangelog.com/#organization" });
    expect(JSON.stringify(marketing)).not.toMatch(/price|offers/i);
  });

  test("lists the offers it is given, and none when the list is empty", () => {
    const data = marketingJsonLd({
      name: "UseChangelog",
      description: "A public changelog.",
      url: "https://www.usechangelog.com/",
      offers: [
        { name: "Free", amount: "0", currency: "USD" },
        { name: "Pro", amount: "9.99", currency: "USD", interval: "month" },
      ],
    });
    expect(data.offers).toEqual([
      { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
      {
        "@type": "Offer",
        name: "Pro",
        price: "9.99",
        priceCurrency: "USD",
        priceSpecification: { "@type": "UnitPriceSpecification", price: "9.99", priceCurrency: "USD", unitText: "month" },
      },
    ]);
    const none = marketingJsonLd({ name: "UseChangelog", description: "…", url: "https://www.usechangelog.com/", offers: [] });
    expect(JSON.stringify(none)).not.toMatch(/price|offers/i);
  });
});

describe("organizationJsonLd", () => {
  test("names the publisher, without a price or a social profile", () => {
    const data = organizationJsonLd({
      name: "UseChangelog",
      url: "https://www.usechangelog.com/",
      email: "support@usechangelog.com",
    });
    expect(data["@type"]).toBe("Organization");
    expect(data["@id"]).toBe("https://www.usechangelog.com/#organization");
    expect(data.email).toBe("support@usechangelog.com");
    expect(JSON.stringify(data)).not.toMatch(/price|offers|sameAs/i);
  });
});

describe("webPageJsonLd", () => {
  test("points at the product and does not invent a price", () => {
    const about = softwareId("https://www.usechangelog.com/");
    const data = webPageJsonLd({
      name: "Public changelog",
      description: "A public page.",
      url: "https://www.usechangelog.com/use-cases/public-changelog",
      about,
    });
    expect(data["@type"]).toBe("WebPage");
    expect(data.about).toEqual({ "@id": "https://www.usechangelog.com/#software" });
    expect(JSON.stringify(data)).not.toMatch(/price|offers/i);
  });
});

describe("collectionJsonLd", () => {
  test("lists the pages in order", () => {
    const data = collectionJsonLd({
      name: "Guides",
      description: "Two guides.",
      url: "https://www.usechangelog.com/guides",
      items: [
        { name: "How to write a changelog", url: "https://www.usechangelog.com/guides/how-to-write-a-changelog" },
        { name: "Changelog or release notes", url: "https://www.usechangelog.com/guides/changelog-vs-release-notes" },
      ],
    });
    expect(data["@type"]).toBe("CollectionPage");
    expect(data.mainEntity.itemListElement.map((item) => item.position)).toEqual([1, 2]);
    expect(data.mainEntity.itemListElement[0]?.url).toBe("https://www.usechangelog.com/guides/how-to-write-a-changelog");
  });
});

describe("articleJsonLd", () => {
  test("is an article by the organization, without a price", () => {
    const data = articleJsonLd({
      headline: "How to write a changelog",
      description: "A guide.",
      url: "https://www.usechangelog.com/guides/how-to-write-a-changelog",
      datePublished: "2026-12-04",
      dateModified: "2026-12-04",
      publisherId: "https://www.usechangelog.com/#organization",
    });
    expect(data["@type"]).toBe("Article");
    expect(data.author).toEqual({ "@id": "https://www.usechangelog.com/#organization" });
    expect(data.dateModified).toBe("2026-12-04");
    expect(JSON.stringify(data)).not.toMatch(/price|offers/i);
  });
});

describe("breadcrumbJsonLd", () => {
  test("numbers the crumbs from the home page", () => {
    const data = breadcrumbJsonLd([
      { name: "Home", url: "https://www.usechangelog.com/" },
      { name: "Guides", url: "https://www.usechangelog.com/guides" },
    ]);
    expect(data.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.usechangelog.com/" },
      { "@type": "ListItem", position: 2, name: "Guides", item: "https://www.usechangelog.com/guides" },
    ]);
  });
});

describe("changelogJsonLd", () => {
  test("is a blog of the published posts, without inventing a permalink", () => {
    const data = changelogJsonLd({
      name: "Acme Changelog",
      description: "What's new in Acme.",
      url: "https://www.usechangelog.com/acme",
      inLanguage: "es",
      posts: [
        { title: "Listo", body: "Ya está.", publishedOn: "2026-10-08" },
        { title: "Sin cuerpo", body: "  ", publishedOn: null },
      ],
    });
    expect(data["@type"]).toBe("Blog");
    expect(data.inLanguage).toBe("es");
    expect(data.blogPost).toEqual([
      { "@type": "BlogPosting", headline: "Listo", inLanguage: "es", datePublished: "2026-10-08", articleBody: "Ya está." },
      { "@type": "BlogPosting", headline: "Sin cuerpo", inLanguage: "es" },
    ]);
    expect(JSON.stringify(data)).not.toContain("/acme/");
  });
});

describe("jsonLdScript", () => {
  test("escapes < so a body cannot close the script", () => {
    expect(jsonLdScript({ articleBody: "</script><script>alert(1)" })).not.toContain("</script>");
    expect(jsonLdScript({ articleBody: "</script><script>alert(1)" })).toContain("\\u003c/script>");
  });
});
