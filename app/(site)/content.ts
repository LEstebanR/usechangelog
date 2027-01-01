export type PostTag = "New" | "Improved" | "Fixed" | "Coming soon";

export type Post = {
  tag: PostTag;
  date: string;
  dateTime?: string;
  title: string;
  body: string;
};

export const brand = "UseChangelog";

// Sample public page used across the hero, steps and example.
export const publicPath = "usechangelog.com/acme";

export const hero = {
  headline: "Tell your users what shipped.",
  subhead:
    "UseChangelog gives your product a public changelog and an in-app widget. Write a post once, and people see it on your site and inside your app.",
  primaryCta: { label: "Start free", href: "/signup" },
  // Under the hero's button, so the free plan shows before the pricing section.
  freeNote: (projects: number) => `Free for ${projects} project${projects === 1 ? "" : "s"}. No card needed.`,
  secondaryCta: { label: "See a changelog", href: "#changelog" },
  facts: [
    { term: "Setup", value: "One script tag" },
    { term: "Editor", value: "Markdown" },
    { term: "Tags", value: "New, Improved, Fixed" },
    { term: "Public page", value: publicPath },
  ],
};

// Sign-up links from our own guides and alternative pages, tagged so each sign-up can be
// traced to the kind of page that sent it. The landing's links stay untagged.
export type SignupSource = "guide" | "alternative";

export function signupHref(source: SignupSource) {
  const params = new URLSearchParams({ utm_source: source, utm_medium: "cta" });
  return `${hero.primaryCta.href}?${params}`;
}

export const problem = {
  label: "The problem",
  title: "Your release notes are buried.",
  intro:
    "Most small teams already write down what they ship. The trouble is where it ends up.",
  places: [
    {
      name: "Notion",
      text: "A page called “Releases” that only people with the link can find, three clicks deep.",
    },
    {
      name: "Slack",
      text: "A #shipped channel your team reads and your customers never see.",
    },
    {
      name: "GitHub",
      text: "Release notes written for developers: commit hashes, PR numbers, no context.",
    },
  ],
  outcome:
    "So users miss what you built, and support keeps answering questions about features that shipped last month.",
};

export const how = {
  label: "How it works",
  title: "Three steps from release to readers.",
  steps: [
    {
      title: "Write a post",
      text: "Use a plain Markdown editor. Tag it New, Improved or Fixed, then publish.",
      detail: "Markdown editor",
    },
    {
      title: "Get a public page",
      text: "Every post lands on a clean public changelog at usechangelog.com/your-product. Link to it from your docs and emails.",
      detail: publicPath,
    },
    {
      title: "Embed the widget",
      text: "Add one script tag. Your app gets a small “What’s new” panel with your latest posts.",
      detail: "widget.js",
    },
  ],
};

export const example = {
  label: "Example",
  title: "What your readers see.",
  aside:
    "A public page with every post dated and tagged. Here is a sample for a product called Acme.",
  product: "Acme",
};

export const posts: Post[] = [
  {
    tag: "New",
    date: "Sep 30, 2026",
    dateTime: "2026-09-30",
    title: "CSV export",
    body: "Export any report to CSV from the Share menu. The columns match what you see on screen.",
  },
  {
    tag: "Improved",
    date: "Sep 22, 2026",
    dateTime: "2026-09-22",
    title: "Search as you type",
    body: "Search now shows results while you type and matches partial words, so “inv” finds every invoice.",
  },
  {
    tag: "Fixed",
    date: "Sep 15, 2026",
    dateTime: "2026-09-15",
    title: "Reminder time zones",
    body: "Reminders now go out in each teammate’s local time zone instead of the workspace default.",
  },
  {
    tag: "Coming soon",
    date: "Q4 2026",
    title: "Dark mode",
    body: "Acme will follow your system theme, with a manual switch in settings for when you want the opposite.",
  },
];

export const shippedPosts = posts.filter((post) => post.tag !== "Coming soon");

export const widget = {
  label: "Widget",
  title: "One line in your app.",
  text: "Paste the snippet before the closing body tag. A “What’s new” panel then shows your latest posts inside your app.",
  // The same shape as the snippet in /app/settings (lib/widget/snippets.ts), plus the optional trigger.
  snippet: `<script
  src="https://www.usechangelog.com/widget.js"
  data-key="your-widget-key"
  data-trigger="#whats-new"
  defer
></script>`,
  note: "Your key, and the snippet for HTML, Next.js and Vite, are in Settings once you sign up.",
};

// Drafts from merged pull requests (#86): the PR template's Changelog section, sent by the
// GitHub Actions workflow in examples/github-actions/ to POST /api/v1/posts.
export const github = {
  label: "From GitHub",
  title: "Merge the PR. The draft writes itself.",
  text: "Add a short Changelog section to your pull requests. When one is merged into your default branch, a GitHub Action sends it to UseChangelog as a draft, ready to review and publish.",
  repo: "acme/web",
  pr: 128,
  description: `## Changelog

Title: CSV export
Category: new

Export any report to CSV from the Share menu.
The columns match what you see on screen.`,
  draft: {
    tag: "New" as PostTag,
    title: "CSV export",
    body: "Export any report to CSV from the Share menu. The columns match what you see on screen.",
  },
  note: "The workflow and your API key are in Settings. Pull requests with an empty title, like refactors or docs, are skipped.",
};

export const audience = {
  label: "Who it’s for",
  title: "Made for teams of one to twenty.",
  groups: [
    {
      title: "Indie hackers",
      text: "You ship every week and you’re the whole team. Posting an update should take two minutes, not an afternoon.",
    },
    {
      title: "Small product teams",
      text: "Product, design and engineering publish from one place, in one voice, without a release-management process.",
    },
  ],
};

// Free and Pro (#65). The limits come from PLANS; Pro's price and trial from Polar (#9).
export const closing = {
  label: "Next",
  title: "Start your changelog.",
  plans: {
    free: { price: "Free", text: (projects: number) => `${projects} project with its public page and widget. No card needed.` },
    pro: {
      // Without the price from Polar, the card says only this.
      price: "Monthly",
      text: (projects: number, trial: string | null) =>
        `Up to ${projects} projects, each with its own page and widget.${trial ? ` Starts with a ${trial}.` : ""} Cancel any time.`,
    },
  },
  status: "Sign up free and publish your first changelog today.",
  pricingLink: { href: "/pricing", label: "Compare plans" },
};

// /pricing (#95): the plans above plus a short FAQ. The limits come from PLANS, Pro's price
// and trial from Polar; past_due and canceled are Free (AGENTS.md → Paywall).
export const pricing = {
  label: "Pricing",
  lede: "Sign up free and publish your first changelog. Move to Pro when you have more than one product to announce.",
  faqTitle: "Questions",
  faq: (free: number, pro: number, trial: string | null) => [
    {
      question: "Is there a free plan?",
      answer: `Yes. Free publishes ${free} project, with its public page and widget. Signing up is free and needs no card.`,
    },
    {
      question: "What does Pro add?",
      answer: `Up to ${pro} projects, each with its own public page and widget. Neither plan has a limit on posts or on widget traffic.`,
    },
    {
      question: "How is Pro billed?",
      answer: `Monthly, through Polar, our merchant of record: it takes the payment and sends the receipts.${trial ? ` A new subscription starts with a ${trial}.` : ""}`,
    },
    {
      question: "How do I cancel?",
      answer:
        "Any time, from Billing in the app, which opens Polar's customer portal. There you also change the card. When the subscription ends, the account is on Free again.",
    },
    {
      question: "What happens to my projects on Free?",
      answer: `The oldest ${free === 1 ? "project keeps" : `${free} projects keep`} publishing. The others keep their posts, but their page and widget aren't public until the account is on Pro again. The same applies while a payment is failing.`,
    },
  ],
};

export const signIn = { label: "Sign in", href: "/sign-in" };

// Our own changelog (#67): a regular project, slug `usechangelog`, in the owner's account.
// The landing links its public page and opens its widget from the header. The key is the
// project's, public by design; it must exist on the database the page reads, so local and
// previews (the `develop` branch) have a copy of the project with the same key.
export const ownChangelog = {
  link: { href: "/usechangelog", label: "Changelog" },
  whatsNew: "What's new",
  widgetKey: "vfUfQVy7shwe5NvqS9JYfg",
};

// Pages a search can land on. The footer of our own pages links them. A customer's
// changelog does not: that footer is theirs.
export const discover = {
  links: [
    { href: "/use-cases", label: "Use cases" },
    { href: "/guides", label: "Guides" },
    { href: "/pricing", label: "Pricing" },
    { href: "/alternatives/autochangelog", label: "AutoChangelog alternative" },
  ],
};

// Real public changelogs, linked from the home so a crawler finds them there and not
// only in the sitemap. /usechangelog is ours (#67). /conexory publishes with UseChangelog.
export const liveChangelogs = {
  text: "Two changelogs already published with UseChangelog:",
  links: [
    { href: "/conexory", label: "Conexory" },
    { href: "/usechangelog", label: "UseChangelog" },
  ],
};

// Who runs UseChangelog, and the legal pages (#18). Each page keeps its own "Last updated" date.
export const legal = {
  operator: "LEsteban (Luis Esteban Ramírez)",
  contact: "support@usechangelog.com",
  links: [
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ],
};

export const footer = {
  year: 2026,
  // The maker's credit, next to the copyright.
  credit: { name: "LEsteban", href: "https://www.lesteban.dev" },
};
