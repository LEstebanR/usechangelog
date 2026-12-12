import { PLANS } from "@/lib/billing/plans";
import { brand } from "./content";

// Public pages a search can land on. The sitemap, the footer and each page's metadata
// read this list, so a new page can't be written and then forgotten.
// Bump `guideDate` when a guide's text changes. It is the article's dateModified.
export const guideDate = { iso: "2026-12-04", label: "December 4, 2026" } as const;

export type MarketingEntry = {
  path: string;
  // Document title, with the brand. Search results show this.
  title: string;
  description: string;
  // The h1.
  heading: string;
  // Short name for the index, the breadcrumb and related links.
  crumb: string;
  summary: string;
};

export const useCasesIndex: MarketingEntry = {
  path: "/use-cases",
  title: `Use cases — ${brand}`,
  description: "Public changelogs, release notes and a What's new widget for product updates.",
  heading: "Three ways to tell people what shipped",
  crumb: "Use cases",
  summary: "A public page, release notes a user can read, and a panel inside the app.",
};

export const publicChangelog: MarketingEntry = {
  path: "/use-cases/public-changelog",
  title: `Public changelog for your product — ${brand}`,
  description:
    "A public changelog at your own URL: dated posts tagged New, Improved or Fixed, ready to link from your site, docs and emails.",
  heading: "A public changelog, at a URL anyone can open",
  crumb: "Public changelog",
  summary: "A page of what you shipped, at a URL anyone can open. Dated, tagged, and still there next month.",
};

export const releaseNotes: MarketingEntry = {
  path: "/use-cases/release-notes",
  title: `Release notes your users can read — ${brand}`,
  description:
    "Release notes for the people who use the product. One post per change, tagged and dated, on a page they can open later.",
  heading: "Release notes for the people who use the product",
  crumb: "Release notes",
  summary: "The note your users needed, without the commit hashes. One change, a tag, and a date.",
};

export const whatsNewWidget: MarketingEntry = {
  path: "/use-cases/whats-new-widget",
  title: `What's new widget for product updates — ${brand}`,
  description:
    "Add a What's new widget with one script tag. It shows the latest published posts inside your app and links to the full changelog.",
  heading: "A What's new panel for your product updates",
  crumb: "What's new widget",
  summary: "The same posts, inside the product. One script tag, and a panel that only shows what you published.",
};

export const guidesIndex: MarketingEntry = {
  path: "/guides",
  title: `Guides — ${brand}`,
  description:
    "Two short guides: how to write a changelog people finish reading, and when you want a changelog instead of release notes.",
  heading: "Write it so people finish",
  crumb: "Guides",
  summary: "How to write a changelog, and how that differs from release notes.",
};

export const howToWrite: MarketingEntry = {
  path: "/guides/how-to-write-a-changelog",
  title: `How to write a changelog — ${brand}`,
  description:
    "How to write a changelog: one change per post, a sentence a user would repeat, honest tags, and the day it actually shipped.",
  heading: "How to write a changelog people finish reading",
  crumb: "How to write a changelog",
  summary: "What to put in a post, what to leave in the pull request, and how to tag it so the list stays believable.",
};

export const changelogVsReleaseNotes: MarketingEntry = {
  path: "/guides/changelog-vs-release-notes",
  title: `Changelog or release notes — ${brand}`,
  description:
    "A changelog is the list that stays. Release notes belong to one version. Which to write, and where developer notes belong.",
  heading: "A changelog and release notes do different jobs",
  crumb: "Changelog or release notes",
  summary: "A changelog is the running list. Release notes belong to one version. Most small products need the list.",
};

export const pricingPage: MarketingEntry = {
  path: "/pricing",
  title: `Pricing — ${brand}`,
  description: `UseChangelog pricing: Free publishes ${PLANS.free.projects} changelog with its widget, no card needed. Pro, billed monthly, publishes up to ${PLANS.pro.projects} projects.`,
  heading: "Free to start. Pro for more projects.",
  crumb: "Pricing",
  summary: "Free and Pro, what each one publishes, and how billing works.",
};

// For people leaving another changelog tool. Copy one to add /alternatives/<competitor>:
// its entry here and a page that renders AlternativePage.
export const autoChangelogAlternative: MarketingEntry = {
  path: "/alternatives/autochangelog",
  title: `AutoChangelog alternative — ${brand}`,
  description:
    "AutoChangelog shut down on December 12, 2026. With or without your export, how to keep a public changelog and widget with UseChangelog.",
  heading: "AutoChangelog shut down on December 12, 2026. Here is how to move.",
  crumb: "AutoChangelog alternative",
  summary: "What happened on December 12, 2026, what to do with or without your export, and what moving to UseChangelog takes.",
};

export const useCasePages = [publicChangelog, releaseNotes, whatsNewWidget] as const;
export const guidePages = [howToWrite, changelogVsReleaseNotes] as const;
export const alternativePages = [autoChangelogAlternative] as const;

export const marketingPages: readonly MarketingEntry[] = [
  pricingPage,
  useCasesIndex,
  ...useCasePages,
  guidesIndex,
  ...guidePages,
  ...alternativePages,
];
