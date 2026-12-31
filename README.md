<p align="center">
  <img src="public/opengraph-image.png" alt="UseChangelog: Tell your users what shipped. Sample changelog entries tagged New, Improved and Fixed." width="720">
</p>

<h1 align="center">UseChangelog</h1>

<p align="center">
  A public changelog and an in-app "What's new" widget for indie hackers and small product teams.
</p>

<p align="center">
  <a href="https://www.usechangelog.com"><strong>Live site</strong></a> ·
  <a href="https://github.com/LEstebanR/usechangelog/issues">Roadmap</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#contributing">Contributing</a>
</p>

<p align="center">
  <a href="https://github.com/LEstebanR/usechangelog/actions/workflows/ci.yml"><img src="https://github.com/LEstebanR/usechangelog/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
</p>

---

## Status

> **Live at [usechangelog.com](https://www.usechangelog.com).** Free publishes one project (its public page and widget); Pro, billed monthly by Polar, publishes up to three. The MVP was built issue by issue, in the order listed in [Roadmap](#roadmap); see [End-to-end check](#end-to-end-check) for how it's verified. Our own updates are at [usechangelog.com/usechangelog](https://www.usechangelog.com/usechangelog): a regular project in the owner's account, linked from the landing's footer and opened from its header with our own widget.

## What it is

Most small teams already write down what they ship, but the notes end up buried in Notion, Slack or GitHub releases, where customers never see them. UseChangelog gives a product one place to publish updates and two places where people actually read them:

- **A public changelog page** at `usechangelog.com/{slug}`.
- **A "What's new" widget**: one script tag that shows the latest posts inside the product.

Each post has:
- a **category**: New, Improved or Fixed;
- a **type**: Shipped, or Coming for what's on the way.

Posts are written in plain Markdown, saved as drafts and published when ready.

It's global, self-serve and priced in USD. Two plans: **Free** publishes one project, **Pro** up to three, with no other difference for now.

## How it works

```mermaid
flowchart LR
  A["Write a post in /app"] -->|publish| B[("Postgres (Neon)")]
  B --> C["Public page /your-slug"]
  B --> D["Widget API"]
  D --> E["widget.js on your site"]
  F["Polar subscription"] -->|webhook| B
```

1. **Write a post:** title, Markdown body, category and type. Save it as a draft or publish it.
2. **Get a public page:** published posts appear at `/{slug}`, with "Coming soon" first and then everything that shipped, newest first.
3. **Embed the widget:** paste one `<script>` tag. The widget's chrome is English by default, or Spanish with `lang="es"`; posts show exactly as written.
4. **Or draft from GitHub:** a merged pull request with a "Changelog" section becomes a draft, through the [API](#api); someone reviews and publishes it.

An account has several projects (`workspaces` in code). The plan is the account's and comes from its Polar subscription: `active` (a trial included) is Pro, anything else is Free. Its oldest projects publish, as many as the plan allows (`lib/billing/plans.ts`); the rest keep their posts and drafts but have no public page, widget or sitemap entry. Only Pro and staff changelogs are indexed: a Free changelog is public but `noindex, nofollow` and stays out of the sitemap. If Pro lapses, only the oldest project stays public; nothing is deleted, and the others come back as soon as it's active again.

## API

One endpoint, for creating drafts from CI (#86). Each project has at most one API key, created, rotated and revoked in **/app/settings → Drafts from GitHub**. The key (`uc_…`) is shown once; we store only its SHA-256.

```
POST /api/v1/posts
Authorization: Bearer uc_…
Content-Type: application/json

{ "title": "Faster exports", "body": "Markdown, optional", "category": "new" | "improved" | "fixed",
  "source": { "repo": "owner/name", "pr": 123 } }
```

- It always creates a **draft** of type Shipped in the key's project. Any other field (status, date, project) is ignored. Publishing happens in /app, where the plan applies.
- Title and body follow the post form's limits (120 and 10,000 characters) and are rendered with the same safe Markdown.
- One post per pull request: sending the same `source` again returns the existing post. Deleting the post lets it be created again.

| Status | Body | When |
| --- | --- | --- |
| `201` | `{ id, status: "draft", created: true }` | Draft created |
| `200` | `{ id, status: "draft" \| "published", created: false }` | That pull request already has a post (its current status) |
| `400` | `{ error: "invalid_json" \| "invalid_request", message, fields? }` | Not JSON, not a JSON object, or invalid fields (one message per field) |
| `401` | `{ error: "unauthorized", message }` | Missing, malformed, unknown or revoked key |
| `413` | `{ error: "too_large", message }` | Request over 64 KB |
| `429` | `{ error: "rate_limited", message }`, `Retry-After` | Over 60 drafts in the last hour for the project |
| `500` | `{ error: "internal", message }` | Anything unexpected; nothing internal is returned or logged |

The GitHub Actions workflow and the pull request template section are in [`examples/github-actions/`](examples/github-actions/) (settings hands out the same text with the deployment's URL). The workflow runs on the `push` that merging a pull request makes to the default branch (`main` or `master`; another name goes in its `branches`), looks up that pull request with the job's read-only `GITHUB_TOKEN`, never checks out code, reads the key from the `USECHANGELOG_API_KEY` secret, and sends only the "Changelog" section: pull requests with an empty title there, and direct pushes, are skipped. It doesn't use `pull_request_target`, which GitHub blocks by default in public repositories since December 2026 (those runs end in `startup_failure` with no jobs, #101). It looks up the pull request of the push's last commit only, waiting about 50 seconds for GitHub to link them: merging from GitHub makes one push per pull request, but a push carrying several merges at once (merged locally and pushed together) sends only the last one's entry.

## Tech stack

| Layer | Choice | Status |
| --- | --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack), React 19, TypeScript | ✅ In use |
| Styling | Tailwind CSS 4, `next/font` (Funnel Display + Instrument Sans) | ✅ In use |
| Hosting | [Vercel](https://vercel.com): production on `main`, a preview per PR | ✅ In use |
| CI | GitHub Actions: lint, typecheck, build and test as separate jobs | ✅ In use |
| Package manager | [Bun](https://bun.sh) | ✅ In use |
| Database | [Neon](https://neon.com) Postgres, with Drizzle ORM and migrations in the repo | ✅ In use |
| Auth | Neon Managed Better Auth: magic link and Google | ✅ In use |
| Payments | [Polar](https://polar.sh) as merchant of record: the Pro plan (Free never goes through Polar), sandbox on previews | ✅ In use |
| Email | [Resend](https://resend.com) through its API (`resend`): the magic link (from Neon Auth's `send.magic_link` webhook) and the welcome email | ✅ In use |
| Analytics | [Vercel Web Analytics](https://vercel.com/docs/analytics): cookieless page views on the site and public changelogs (`@vercel/analytics`) | ✅ In use |
| Product analytics and errors | [PostHog](https://posthog.com) from the browser only (`posthog-js`, `instrumentation-client.ts`, `lib/analytics/`): page views, exceptions and the product events in `lib/analytics/events.ts`, on Production only. Nothing is tracked from the server or the widget | ✅ In use |

The reasoning behind each choice is in its issue. For example, [#4](https://github.com/LEstebanR/usechangelog/issues/4) explains why it's Neon's auth and not Clerk.

## Project structure

```
app/
  document.tsx          Shared <html> shell (fonts, analytics)
  analytics.tsx         PostHog islands: events queued by Server Actions, identify, one-off views
  global-not-found.tsx  Unmatched URLs: the 404 document, lang="en"
  manifest.ts           Web app manifest
  sitemap.ts, robots.ts SEO: the landing, pricing, use cases, guides, legal pages and Pro or staff changelogs with a post; /app, sign-in and /api blocked
  globals.css           Design tokens (@theme) and motion
  (site)/               Marketing site, sign-in and the app. Document language is English
    page.tsx            Landing page
    content.ts          All landing copy (edit text here, not in page.tsx)
    layout.tsx          Metadata and Open Graph for that tree
    not-found.tsx       404 page (unknown routes and notFound())
    privacy/, terms/    Privacy policy and terms (shell in legal-page.tsx)
    pricing/            Pricing: Free and Pro (plans.tsx, shared with the landing) and a short FAQ
    use-cases/          Public pages: a public changelog, release notes, and the What's new widget
    guides/             Guides: how to write a changelog, and changelog vs release notes
    alternatives/       For people leaving another changelog tool (AutoChangelog); alternative-page.tsx is the template
    site-footer.tsx     Footer of the landing, the public page and the legal pages (brand; Use cases · Guides · Pricing · Privacy · Terms, except on a customer's changelog)
    layout-styles.ts    Page width and gutters shared by those pages
    latest.tsx          Rotating "Latest from Acme" feed in the hero
    reveal.tsx          Scroll reveals (IntersectionObserver)
    section-label.tsx   Section label with the brand square
    tag.tsx             New / Improved / Fixed / Coming soon tags
    markdown-body.tsx   A post body rendered from Markdown (styles in markdown-styles.ts)
    (auth)/sign-in/     Sign-in: Google or a magic link
    app/                The signed-in app: /app (posts), /app/posts/new, /app/posts/[id], /app/onboarding, /app/projects/new, /app/settings, /app/billing
    app/admin/          Admin only: the feedback users send (#28, statuses #75) and, at /app/admin/users, who signed up (#57)
  [slug]/               The public changelog at /{slug}. Its own root layout sets lang from the workspace
  [slug]/og/            Its share image (next/og): name, latest posts and words in the workspace's language
  api/widget/[key]/     Public widget data (CORS open, 60-second CDN cache)
  api/v1/posts/         Creates a draft from CI with a project's API key (#86, see API)
  api/polar/            Polar checkout, customer portal and webhook (the only writer of subscription state)
  icon.svg, apple-icon.png
  api/auth/[...path]/   Auth handler, proxied to Neon
  api/auth/webhook/     Neon Auth's send.magic_link webhook: verifies Neon's signature and sends our sign-in email (#83)
lib/auth/               Server auth client, Server Actions (sign in, sign out) and the Neon webhook's signature check (webhook.ts)
lib/account/            Deleting an account: deleteAccount() and the Neon API call (#31)
lib/workspace/          Slug rules, form parsing, the open project (uc_project cookie), the account, getWorkspaceBySlug() and project Server Actions
lib/posts/              Post form parsing, workspace-scoped queries and post Server Actions
lib/onboarding/         The first-steps checklist on /app: its steps, the example post and the per-project uc_steps_<id> cookie (#114)
lib/api/                API keys (create, rotate, revoke), the API's input and draft insert, and the GitHub workflow and PR template settings hands out (#86)
lib/billing/            Plans and their limits (plans.ts), Polar config, revokeSubscriptionsInPolar(), mapPolarStatus(), canPublish() (the one publish gate) and the webhook handler
lib/markdown.ts         renderMarkdown(): safe Markdown to HTML for the public page and the widget
lib/widget/             The widget's words in 5 languages and the API payload
lib/changelog/          The public page's words and what its share image says, per language
lib/email/              The Resend client, the shared sender and design (layout.ts), the welcome email (#76) and the magic link email (#83)
public/widget.js        The embeddable "What's new" widget (vanilla JS, Shadow DOM)
public/opengraph-image.png  Shared social image (1200×630) of the marketing site; each changelog has its own
assets/fonts/           TTF fonts (OFL) for the share image
scripts/smoke-app.ts    Signed-in smoke test (`bun run smoke`)
scripts/widget-test.ts  Host pages to try the widget from another origin (`bun run widget-test`)
scripts/api-test.ts     End-to-end check of the API (`bun run api-test`)
db/
  schema.ts             Our tables (public schema): accounts (billing), workspaces (projects), posts, api_keys, feedback, user_roles
  neon-auth.ts          Read-only view of Neon's user table, for foreign keys
  migrations/           SQL migrations generated by drizzle-kit
proxy.ts                Redirects /app to /sign-in without a session
examples/github-actions/  The workflow and PR template section for drafts from GitHub (#86), kept equal to settings' by a test
.github/workflows/ci.yml  CI: lint, typecheck, build
.github/workflows/usechangelog.yml  Our own merged pull requests with a "Changelog" title become drafts in /usechangelog (#86)
AGENTS.md               Product rules and conventions (read by AI agents and humans)
.agents/skills/         Project skills for AI agents (symlinked in .claude/skills)
.cursor/agents/         Verifier agent (symlinked in .claude/agents)
```

## Run locally

Requires Node.js 22+ and Bun.

```bash
git clone https://github.com/LEstebanR/usechangelog.git
cd usechangelog
bun install
bun run dev
```

Open http://localhost:3000.

### Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Dev server with Turbopack |
| `bun run build` | Production build |
| `bun run start` | Serve the production build |
| `bun run lint` | ESLint |
| `bun run typecheck` | `next typegen` + `tsc --noEmit` (typegen creates route types like `LayoutProps` on a clean checkout) |
| `bun run check` | Lint, typecheck, build and tests |
| `bun run test` | Unit tests with `bun test --isolate` (`*.test.ts`; each file gets its own module mocks) |
| `bun run db:generate` | Generate a migration from `db/schema.ts` |
| `bun run db:migrate` | Apply pending migrations (uses `DATABASE_URL_UNPOOLED`) |
| `bun run check-env` | Check the required env vars and their format, without printing them. Locally it also checks the database and auth answer; on a preview, that the database isn't production. Vercel runs it before migrating |
| `bun run admin:grant <email>` | Gives an existing user the staff `admin` role (see [Admin](#admin)) |
| `bun run hooks:install` | Once per clone: new worktrees get `.env.local` as a link to the main checkout's |
| `bun run polar:state <slug>` | Read only: the subscription of a project's account in our database next to what Polar has, and what differs. Uses `.env.local` (develop + sandbox); for production, see below |
| `bun run widget-test <widget-key> [base-url] [port]` | Host pages on another origin (`localhost:5050`) that load the widget: floating button, trigger + Spanish, hostile CSS, invalid key. For a protected preview, set `VERCEL_AUTOMATION_BYPASS_SECRET` |
| `bun run api-test [base-url]` | End-to-end check of `POST /api/v1/posts` (#86): a throwaway project and key in `.env.local`'s database (develop), every answer checked (201, 200, 400, 401, 413, 429, revoked), then deleted. Refuses production. For a protected preview, set `VERCEL_AUTOMATION_BYPASS_SECRET` |
| `bun run smoke <email> [base-url]` | Signed-in smoke test of `/app`. Reuses the last session (`.smoke-session-*.json`, git-ignored), so it only sends a magic link when that expires; `SMOKE_LINK=<link>` skips the request. Never writes data, and refuses production URLs unless `SMOKE_ALLOW_PRODUCTION=1` |

### Environment variables

Every variable the code reads is in `.env.example`, by name only. `bun run check-env` checks the required ones and their format without printing them. Vercel runs it before every deploy, and locally it also checks that the database and auth answer.

| Variable | Used for | Preview | Production | Where the value comes from |
| --- | --- | --- | --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Postgres (pooled for the app, direct for migrations) | `develop` branch | `production` branch | Neon → the branch → Connect |
| `NEON_AUTH_BASE_URL` | Managed Better Auth endpoint | `develop` branch | `production` branch | Neon → the branch → Auth |
| `NEON_AUTH_COOKIE_SECRET` | Session cookie signing | Random, 32+ chars | Random, 32+ chars | `openssl rand -base64 32` |
| `NEON_API_KEY`, `NEON_PROJECT_ID`, `NEON_BRANCH_ID` | Deleting an account: the user is deleted through the Neon API (#31) | `develop` branch id | `production` branch id | Neon → Organization settings → API keys (project-scoped); ids from `neonctl projects list` and `neonctl branches list` |
| `POLAR_ACCESS_TOKEN` | Checkout, portal, plan price, cancelling on account deletion | Sandbox token | Production token | Polar → Settings → Developers (scopes: `checkouts:write`, `customer_sessions:write`, `products:read`, `subscriptions:read`, `subscriptions:write`) |
| `POLAR_PRODUCT_ID` | The Pro plan | Sandbox product | Production product | Polar → Products |
| `POLAR_SERVER` | Which Polar to call | `sandbox` | `production` | Fixed; `check-env` enforces it |
| `POLAR_WEBHOOK_SECRET` | Webhook signature check | Sandbox endpoint secret | Production endpoint secret | Polar → Settings → Webhooks. Locally, the secret `polar listen` prints |
| `POLAR_ALLOW_DISCOUNT_CODES` | Optional and temporary: discount field in the checkout during Polar's account review | — | Only during the review | Set by hand, delete after |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata (`metadataBase`, `og:url`) | Unset: the preview's own URL (`VERCEL_URL`) | `https://www.usechangelog.com` | Fixed |
| `RESEND_API_KEY` | The welcome email (#76) and the magic link (#83). Without it nothing is sent, and a branch whose `send.magic_link` webhook is on can't sign in by email | Optional, the same key to try it | Required (`check-env`) | Resend → API Keys: `usechangelog-production`, *Sending access*, domain `usechangelog.com` |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Optional: PostHog in the browser (#97). Turn on *Discard client IP data* in the PostHog project first. Only Production sends, and only with both set; on Production, `check-env` checks both once either is set | Unset (ignored if set) | UseChangelog's own PostHog project | PostHog → Project settings: the project API key (`phc_…`). The host on Production is our managed proxy, `https://e.usechangelog.com` (PostHog → Organization settings → Proxy, #102); without it, the ingest host `https://us.i.posthog.com` |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Optional, local only: `widget-test`, `api-test` and `smoke` against a protected preview | — | — | Vercel → Deployment Protection → Protection Bypass for Automation |
| `SMOKE_LINK`, `SMOKE_ALLOW_PRODUCTION` | Optional, local only: `bun run smoke` | — | — | You |
| `VERCEL`, `VERCEL_ENV`, `VERCEL_URL` | Which environment this is | Set by Vercel | Set by Vercel | Never set them yourself |

**Running locally, step by step:**
1. `cp .env.example .env.local`.
2. Fill in the Neon values from the `develop` branch (Connect for the URLs, Auth for the auth URL). If `develop` is missing, see [Local database](#local-database).
3. `NEON_AUTH_COOKIE_SECRET`: any random 32+ characters. For `NEON_API_KEY`, `NEON_PROJECT_ID` and `NEON_BRANCH_ID`, use a Neon API key and the `develop` branch's id.
4. Polar: the sandbox organization's token and product. For the webhook secret, see [Billing webhooks locally](#billing-webhooks-locally).
5. Leave `NEXT_PUBLIC_SITE_URL` and the optional ones empty.
6. `bun run check-env`, then `bun run dev`.

### Reading feedback

Users send feedback from **Feedback** in the app's nav (#28). Every message is in the `feedback` table, and admins read them at `/app/admin` (see below). To query them in Neon's SQL editor:

```sql
select f.created_at, f.kind, f.status, u.email, w.slug, f.page, f.message
from feedback f
join neon_auth."user" u on u.id = f.user_id
left join workspaces w on w.id = f.workspace_id
order by f.created_at desc
limit 50;
```

Answer by email, by hand. Then mark the message in `/app/admin` (#75): each one is open, done or dismissed, named after its kind (a bug is Fixed or Won't fix, an idea Shipped or Declined, other Answered or Archived).

### Admin

`admin` is our own staff role, in the `user_roles` table (customers never have one). An admin sees an **Admin** tab in the app, and `/app/admin` lists the feedback, newest first, filterable by kind and status (open by default, with the open count per kind), and marks each message resolved or reopens it. `/app/admin/users` lists everyone who signed up (newest 200), with their workspace, subscription (as the webhook stored it), posts and latest sign-in, plus totals. Anyone else gets a 404 on both.

Grant it to someone who has signed in at least once on that environment:

```bash
bun run admin:grant you@example.com            # develop (.env.local)
DATABASE_URL="$(neonctl connection-string production --pooled)" bun run admin:grant you@example.com   # production
```

`vercel env pull` doesn't work for this: Vercel marks the database URL as sensitive and pulls it empty.

To take it away, delete the user's row from `user_roles`.

### Product analytics

PostHog (#97) runs in the browser only, and only on Production with `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` set: previews and local dev never load it. `instrumentation-client.ts` starts it with page views (`$pageview`, `$pageleave`), exception autocapture (errors from browser extensions are dropped) and `person_profiles: "identified_only"`. The `/app` layout identifies the user by id only (never the email); signing out or deleting the account resets it in that browser, but PostHog keeps the id and its events until deleted there by hand. On public changelogs nothing is stored in the reader's browser (memory persistence), no one is identified, and only `public_changelog_viewed` is sent: no page views, page leaves or errors there. The PostHog project must have **Discard client IP data** on (Project settings) before the env vars are set: posthog-js can't drop the IP itself, and the privacy page says it's discarded.

On Production the browser sends events to `https://e.usechangelog.com` (#102), PostHog's managed reverse proxy, so ad blockers that block `us.i.posthog.com` don't drop them. The proxy lives in PostHog (organization UseChangelog → Settings → Organization → Proxy), its `CNAME` `e` → `….proxy-us.posthog.com` lives in Vercel DNS for `usechangelog.com`, and the SDK reads the host from `NEXT_PUBLIC_POSTHOG_HOST`. It strips the `Cookie` header before forwarding, so the auth session never reaches PostHog. We don't set a `domain` on the auth cookie, so it should also be host-only on `www.usechangelog.com` and not even be sent to `e.usechangelog.com`; that comes from the SDK's code and hasn't been checked against production's `Set-Cookie` yet (Neon Managed Auth could set `Domain` on its side). `ui_host` is fixed to `https://us.posthog.com` in `lib/analytics/client.ts` so the toolbar's links point at PostHog, not the proxy; a change of PostHog region changes that constant. **If the proxy goes down or is deleted, events are lost** until `NEXT_PUBLIC_POSTHOG_HOST` is set back to `https://us.i.posthog.com` on Production and Production is redeployed (check its state in PostHog's Proxy page, ⋯ → *Diagnose*).

The product events and their properties are typed in `lib/analytics/events.ts`; never a post's text or a feedback message. Events that happen in a Server Action (`post_created`, `post_published`, `workspace_created`) or in `/auth/callback` (`signup_completed`) are queued in a one-minute cookie, `uc_analytics`, and the browser sends them (`app/analytics.tsx`): on the next path change, or, for an action that ends on the same route (creating a project from `/app`), when the cookie appears (Cookie Store change event, plus a check every second). Nothing is sent from the server and nothing reads the database for analytics. The embeddable widget isn't instrumented.

### Checking a production subscription

`bun run polar:state <slug>` reads whatever env it runs with. For production, take the database URL from Neon and Polar's production token from the Polar dashboard. Both stay in your shell, never in a file:

```bash
DATABASE_URL="$(neonctl connection-string production --pooled)" \
POLAR_SERVER=production POLAR_PRODUCT_ID=<production product id> POLAR_ACCESS_TOKEN=<production token> \
bun run polar:state <slug>
```

It never writes. `vercel env pull` won't do: Vercel pulls sensitive values (the database URL) empty.

### Local database

Local dev and previews share the `develop` Neon branch. It must not expire: create or recreate it with `neonctl branches create --name develop --parent production`, not from the Neon console (its "Automatically delete branch after" is on by default). Then copy its connection strings and auth URL into `.env.local`, run `bun run db:migrate`, and add `http://localhost:3000` to its auth domains (`neonctl neon-auth domain add http://localhost:3000 --branch develop`).

### Billing webhooks locally

Polar can't reach `localhost`, so the [Polar CLI](https://polar.sh/docs/integrate/cli/webhooks) forwards sandbox events:

```bash
polar listen http://localhost:3000/api/polar/webhook
```

- It asks for the environment (Sandbox) and the organization interactively, so run it in its own terminal, not through a tool without a keyboard.
- It prints its own secret. Put that one in `.env.local` as `POLAR_WEBHOOK_SECRET`; the secret of the sandbox endpoint in the Polar dashboard is for previews.
- Pay with Polar's test card `4242 4242 4242 4242`, any future date and any CVC. `bun run polar:state <slug>` shows whether the webhook landed.

## Deployment

- **Production:** https://www.usechangelog.com (`usechangelog.com` redirects there), deployed from `main`. Neon Auth on the `production` branch trusts `https://www.usechangelog.com`, and the Polar production webhook points to `https://www.usechangelog.com/api/polar/webhook`; a webhook doesn't follow the redirect.
- **Sign-in email:** production sends magic links from `UseChangelog <hello@usechangelog.com>` through [Resend](https://resend.com)'s SMTP, set on the `production` branch with `neonctl neon-auth config email-provider update` (#24). DNS on Vercel: Resend's DKIM (`resend._domainkey`), SPF and bounce MX (`send`), and DMARC `p=none` (`_dmarc`). The app name in the email is set with the auth config API, and `allow_localhost` is off on production. Previews and local use `develop`, which keeps Neon's shared sender and template. Support is `support@usechangelog.com`: [ImprovMX](https://improvmx.com) forwards the domain's mail (MX `mx1`/`mx2.improvmx.com` and SPF `include:spf.improvmx.com` on the root).
- **No passwords:** Neon Auth's email and password sign-in stays on in `production` and `develop`, with sign-up disabled, so nobody can create a password account. Don't turn it off: Neon then stops serving the magic link too, and sign-in by email fails. Check it with `neonctl neon-auth config email-password get --project-id old-sunset-93069865 --branch <branch>`; the `auth` skill has the command to set it on a new branch.
- **Magic link email (#83):** on `production`, Neon Auth's `send.magic_link` webhook points to `https://www.usechangelog.com/api/auth/webhook` (the final host: Neon doesn't follow redirects). With it on, Neon stops sending its own email and calls us; we verify its signature (Ed25519 detached JWS, keys from `${NEON_AUTH_BASE_URL}/.well-known/jwks.json`) and send our own through Resend's API, in the welcome email's design, keyed by the event id so a Neon retry never sends twice. Only `link_type: sign-in` is handled; anything else gets 400 and a `[magic-link]` log. New disposable addresses (#124) get 400 too, so no email is sent: `/sign-in` refuses them first with `DISPOSABLE_EMAIL`, and the webhook covers calls straight to Neon's API. An account that already exists keeps signing in with its disposable address, except on the domains of the confirmed spam accounts (`spamDomains`). The rule is `mayGetMagicLink` (`lib/auth/magic-link-policy.ts`); the list is the `disposable-email-domains-js` package (bundled, no network call) plus the extra domains in `lib/auth/disposable-email.ts`. Google sign-in isn't checked. Check it with `neonctl neon-auth config webhook get --project-id old-sunset-93069865 --branch production`.
  - **Availability:** the event is blocking. If the endpoint or Resend fails 3 times within 15 seconds, the sign-in fails and the user sees an error; there is no fallback to Neon's email. Google sign-in doesn't go through it. The SMTP setting above stays as is but no longer sends magic links while the webhook is on.
  - **`develop` has no webhook** (one URL per branch, shared by local and every preview). To try it on a PR's preview, point it there and turn it off afterwards:
    `neonctl neon-auth config webhook update --project-id old-sunset-93069865 --branch develop --enabled --url "https://usechangelog-git-<branch>-lestebanrs-projects.vercel.app/api/auth/webhook?x-vercel-protection-bypass=<VERCEL_AUTOMATION_BYPASS_SECRET>" --enabled-events send.magic_link --timeout 10`, then the same with `--enabled=false`. A rotated bypass secret shows up as a 302.
- **Welcome email:** one per account, sent right after signing up, by magic link or Google: Neon Auth doesn't tell us about sign-ups, so the onboarding page (`/app/onboarding`, where a new account lands) sends it, through Resend's API, from the same sender with Reply-To `support@usechangelog.com` (#76). It asks for the first project and runs in `after()`, so it never slows or blocks onboarding. The claim is one upsert on `accounts` that also creates the row: it sets `welcome_email_sent_at` only while it's null, and a failed send sets it back to null (logged as `[welcome]`), so the next visit to onboarding tries again. Accounts that had a project before #76 were backfilled. Without `RESEND_API_KEY` nothing is sent.
- **Resend account:** `usechangelog.com` lives in the same free Resend team as Conexory, with its own sending-only key restricted to the domain. The quota is the team's and shared by both products, magic links included: 100 emails a day and 3,000 a month, received mail counting too. If Conexory spends the day's quota, nobody can sign in to UseChangelog until the next day. When the team goes past ~70 emails in a day or ~2,000 in a month (Resend → Usage), move UseChangelog to a team of its own on Pro: a new key and plan in Resend, no code changes.
- **Google sign-in:** production uses UseChangelog's own Google OAuth client (brand-verified consent screen, scopes `openid`, `email`, `profile`), set on the `production` branch with `neonctl neon-auth oauth-provider` (#25). Its redirect URI is `{NEON_AUTH_BASE_URL}/callback/google`. Previews and local use `develop`, which keeps Neon's shared Google credentials, so Google's screen shows Neon there.
- **Previews:** every pull request gets its own Vercel preview. Previews don't get their own Neon branch: they share `develop` with local dev, database and auth (see [Local database](#local-database)), so a preview's URL must be added to `develop`'s auth domains before signing in there. Its URL goes in the PR description.
- **Build:** `vercel-build` runs `check-env`, `db:migrate` and `next build`. Migrations stay in the build: they take about 2 s, and on a preview they reach `develop`, never production. `check-env` enforces that: on a preview it asks the Neon API which branch `DATABASE_URL_UNPOOLED` is on, and fails before migrating if it's the default (production) branch or not `NEON_BRANCH_ID` (#87). Lint and tests run only in CI. `next build` still type-checks (about 4 s), because Vercel deploys `main` without waiting for CI.
- **Function size:** the share image route leaves `sharp` out of its trace (`next.config.ts`); `next/og` renders with its bundled resvg wasm, and the images are byte-identical. That took the function from about 25 MB to about 6 MB (#87). Route keys in `outputFileTracingIncludes`/`Excludes` are globs that Turbopack can't match against a literal `[slug]`, so they use `/*/og`.
- **Migrations:** Vercel runs `vercel-build`: it checks the env vars (`check-env`), applies pending migrations to the deployment's database, then runs `next build`.
- **Billing:** Production uses the `UseChangelog` organization in Polar production; previews and local use the `UseChangelog` organization in Polar sandbox (`POLAR_SERVER`, enforced by `check-env`). The organization belongs to this app alone: Polar has one customer per email per organization, so sharing it with another app blocks that app's customers from subscribing here (#60). Polar sends webhooks to `/api/polar/webhook`. Locally, `polar listen` forwards them.
  - **Sandbox webhook on a preview:** the sandbox endpoint in Polar points to one preview at a time, so change it in every PR that tests payments: the branch URL plus `?x-vercel-protection-bypass=<VERCEL_AUTOMATION_BYPASS_SECRET>`. An unsigned `POST` to that URL must answer 403 (our endpoint); a 302 means Vercel is sending it to its login.
  - **Rotating the bypass secret:** if `VERCEL_AUTOMATION_BYPASS_SECRET` is rotated in Vercel, sandbox webhooks stop arriving (Vercel answers 302) until the endpoint URL in Polar is updated with the new secret. It happened on 2026-10-13.
- **CI:** [GitHub Actions](.github/workflows/ci.yml) runs `lint`, `typecheck`, `build` and `test` as separate checks on every PR and on each push to `main`.

### Courtesy accounts

A courtesy account is Pro without paying (#65): its account has `subscription_status = 'active'` and no subscription in Polar, so it publishes like Pro. It's a staff exception, set by hand in the `production` Neon branch; there is no UI or code for it, and no column marks it. The status lives in `accounts` (one row per user); a user who never opened a checkout may have no row yet, so giving it is an upsert:

```bash
# Give it
psql "$(neonctl connection-string production)" -c "insert into accounts (user_id, subscription_status) select id, 'active' from neon_auth.\"user\" where email = '<email>' on conflict (user_id) do update set subscription_status = 'active'"
# Take it away (the account goes back to Free: only its oldest project publishes)
psql "$(neonctl connection-string production)" -c "update accounts set subscription_status = 'none' where user_id = (select id from neon_auth.\"user\" where email = '<email>')"
```

- The webhook still owns that column. If a courtesy account ever subscribes and then cancels, the webhook leaves it `canceled` and the courtesy is gone; give it again by hand if it should stay.
- Staff don't need one: an account whose owner has the `admin` role has no project limit and publishes every project on any plan ([#77](https://github.com/LEstebanR/usechangelog/issues/77)). Courtesy is for non-staff accounts only; today there are none.
- If there are ever more than a handful, open an issue for a real flag instead of this list.

## End-to-end check

The manual run-through of the whole product (#10). Run it on a preview with Polar sandbox before a release, and on production with your own account. There is no demo button and no test data in production. The automated part is `bun run test` (the rules in `lib/`); everything below is what a person checks.

| # | Step | Expected |
| --- | --- | --- |
| 1 | Open the landing and click **Get started** | `/signup` lands on `/sign-in`. The closing section shows Free and Pro, with Pro's price and trial read from Polar |
| 2 | Ask for the magic link, open it from the email | You land in `/app` (onboarding the first time) |
| 3 | Onboarding: name the project and pick its slug | `/app` with the public URL `/{slug}` |
| 4 | Write 4 posts: New, Improved and Fixed as Shipped, and one Coming soon. Publish them. Then **+ New project** in the picker | The posts show on `/{slug}` on Free. The new project leads to `/app/billing` |
| 5 | **Billing → Upgrade to Pro**, pay in Polar's checkout (sandbox: `4242 4242 4242 4242`) | Back on `/app/billing`: "Free trial" or "Active" within a few seconds (the webhook) |
| 6 | Publish the 4 posts, open `/{slug}` | The posts are there, "Coming soon" first |
| 7 | Install the widget using only **Settings → Widget**: a static HTML page and a Next.js app with a CSP (`bun run widget-test <key> [url]` serves host pages). Also with `lang="es"` | The panel shows the posts, in English and in Spanish, with no errors or warnings in the console |
| 8 | **Manage subscription → Cancel** in Polar's portal. Then revoke it (Polar → Sales → Subscriptions) | "Ends on <date>" after cancelling. After revoking: only the oldest project stays on `/{slug}`; the others are a 404, their widget shows nothing, and `/app` shows the banner there. Their posts stay in the app |
| 9 | Send feedback from the app | After [#28](https://github.com/LEstebanR/usechangelog/issues/28), which isn't built yet |
| 10 | **Sign out** | `/app` redirects to `/sign-in` |
| 11 | Sign in again, **Settings → Delete account**, type your email | Lands on `/` with "Your account was deleted." The subscription is cancelled in Polar, `/{slug}` is a 404, and the slug is free for a new project (#31) |

**Runs so far:**
- **Local, Polar sandbox, 2026-10-07:**
  - steps 1–5 and 8 passed, plus the trial, ending the trial with a $9.99 charge, uncancelling and a simulated `past_due` (banner and a link to the portal);
  - the checkout opened from a tampered URL still used the session's workspace and email.
  - Step 6 (publishing with a plan) wasn't run, by the owner's choice. Step 7 was verified when the widget shipped (#8, `bun run widget-test`).
- **Production, 2026-10-08:**
  - Polar's account review went through the production checkout;
  - every webhook delivery to `https://www.usechangelog.com/api/polar/webhook` returned 200;
  - an unsigned request returned 403;
  - `/`, `/sign-in`, `/privacy` and `/terms` answer.
  - A full production pass with a real subscription is the owner's to run.

## Roadmap

The issue tracker is the backlog. Each issue carries a number in its title, in build order, and lists its dependencies, decisions and a "Hecho cuando" (done when) checklist. Bugs have no number and aren't listed.

| # | Issue | | Status |
| --- | --- | --- | --- |
| 0 | CI: lint, typecheck and build on every PR | [#11](https://github.com/LEstebanR/usechangelog/issues/11) | ✅ Done |
| 0 | Repo skills and agents | [#20](https://github.com/LEstebanR/usechangelog/issues/20) | ✅ Done |
| 1 | Database and auth: Neon + magic link | [#4](https://github.com/LEstebanR/usechangelog/issues/4) | ✅ Done |
| 2 | Workspace: onboarding, slug, settings | [#5](https://github.com/LEstebanR/usechangelog/issues/5) | ✅ Done |
| 3 | Post admin: create, edit, publish | [#6](https://github.com/LEstebanR/usechangelog/issues/6) | ✅ Done |
| 4 | Public changelog page | [#7](https://github.com/LEstebanR/usechangelog/issues/7) | ✅ Done |
| 5 | Embeddable widget | [#8](https://github.com/LEstebanR/usechangelog/issues/8) | ✅ Done |
| 6 | Polar checkout: one monthly plan | [#14](https://github.com/LEstebanR/usechangelog/issues/14) | ✅ Done |
| 7 | Polar webhook and subscription state | [#15](https://github.com/LEstebanR/usechangelog/issues/15) | ✅ Done |
| 8 | Publishing, page and widget only with an active plan | [#16](https://github.com/LEstebanR/usechangelog/issues/16) | ✅ Done |
| 9 | Polar customer portal | [#17](https://github.com/LEstebanR/usechangelog/issues/17) | ✅ Done |
| 10 | Privacy and terms | [#18](https://github.com/LEstebanR/usechangelog/issues/18) | ✅ Done |
| 11 | Feedback from the app | [#28](https://github.com/LEstebanR/usechangelog/issues/28) | ✅ Done |
| 12 | Tests for the critical rules | [#12](https://github.com/LEstebanR/usechangelog/issues/12) | ✅ Done |
| 13 | Environment variables and site URL | [#13](https://github.com/LEstebanR/usechangelog/issues/13) | ✅ Done |
| 14 | Landing: open sign-up | [#9](https://github.com/LEstebanR/usechangelog/issues/9) | ✅ Done |
| 15 | End-to-end check of the MVP | [#10](https://github.com/LEstebanR/usechangelog/issues/10) | ✅ Done |
| 16 | SEO: metadata, sitemap, robots | [#19](https://github.com/LEstebanR/usechangelog/issues/19) | ✅ Done |
| 17 | Custom domain and branded auth email *(post-MVP)* | [#24](https://github.com/LEstebanR/usechangelog/issues/24) | ✅ Done |
| 18 | Sign in with Google | [#25](https://github.com/LEstebanR/usechangelog/issues/25) | ✅ Done |
| 19 | Delete your account | [#31](https://github.com/LEstebanR/usechangelog/issues/31) | ✅ Done |
| 20 | Custom 404 page | [#33](https://github.com/LEstebanR/usechangelog/issues/33) | ✅ Done |
| 22 | Polar: an organization of our own | [#60](https://github.com/LEstebanR/usechangelog/issues/60) | ✅ Done |
| 23 | Security: rotate the database password exposed in Vercel logs | [#61](https://github.com/LEstebanR/usechangelog/issues/61) | ✅ Done |
| 24 | Docs: courtesy accounts, roadmap and previews in the README | [#64](https://github.com/LEstebanR/usechangelog/issues/64) | ✅ Done |
| 25 | Plans: Free and Pro, with several projects per account | [#65](https://github.com/LEstebanR/usechangelog/issues/65) | ✅ Done |
| 26 | Admin: see the registered users | [#57](https://github.com/LEstebanR/usechangelog/issues/57) | ✅ Done |
| 27 | Launch: full test sign-up in production before outreach | [#62](https://github.com/LEstebanR/usechangelog/issues/62) | ✅ Done |
| 28 | Launch: get the first 5 to 10 real users | [#58](https://github.com/LEstebanR/usechangelog/issues/58) | ✅ Done |
| 29 | Share image for each changelog, in its language | [#73](https://github.com/LEstebanR/usechangelog/issues/73) | ✅ Done |
| 30 | Admin: no project limit for staff | [#77](https://github.com/LEstebanR/usechangelog/issues/77) | ✅ Done |
| 31 | Own changelog: UseChangelog publishes its updates at `/usechangelog` | [#67](https://github.com/LEstebanR/usechangelog/issues/67) | ✅ Done |
| 32 | Admin: mark feedback as resolved | [#75](https://github.com/LEstebanR/usechangelog/issues/75) | ✅ Done |
| 33 | Email: welcome when the first project is created | [#76](https://github.com/LEstebanR/usechangelog/issues/76) | ✅ Done |
| 34 | Email: magic link in our own design | [#83](https://github.com/LEstebanR/usechangelog/issues/83) | ✅ Done |
| 35 | Drafts from merged GitHub pull requests | [#86](https://github.com/LEstebanR/usechangelog/issues/86) | ✅ Done |

### Out of scope

Kept out on purpose:
- waitlist, voting, comments, reactions;
- RSS, email digests, scheduled posts;
- custom domains per project, an unread badge in the widget;
- teams and roles, SSO, social login other than Google;
- Stripe, an Agency/Business plan;
- translations, apart from the chrome around the posts (widget and public page) in the workspace's language.

The full list lives in [`AGENTS.md`](AGENTS.md#product-rules).

## Design

The landing is the **Quiet grid** direction. It has five parts:

- **Background:** white, over a faint 12-column grid that headings align to.
- **Type:**
  - Funnel Display for display text;
  - Instrument Sans for body text.
- **Colors:**
  - ink-blue accent `#1D3A8F`;
  - tag colors: blue for New, violet for Improved, green for Fixed (one palette in `app/(site)/tag.tsx`).
- **Motion:** sober, and it respects `prefers-reduced-motion`.
- **Copy:** all of it lives in `app/(site)/content.ts`.

Lighthouse on the production build: **98 / 100 / 100 / 100** on mobile and **100 / 100 / 100 / 100** on desktop (performance, accessibility, best practices, SEO).

## Contributing

- **One issue, one branch, one PR,** opened from an up-to-date `main`. PRs are ready for review, never draft; the owner merges, or asks an agent to.
- **The PR description** carries the Vercel preview URL and `Closes #<issue>`, so GitHub closes the issue on merge. Issue and PR templates live in `.github/`.
- **Our changelog comes from the PRs:** a PR whose "Changelog" section has a title becomes a draft at `/usechangelog` when it's merged. Write it for customers, short, and leave the title empty for internal changes. The rules are in [`AGENTS.md`](AGENTS.md#pull-requests).
- **Language:** code, commits, UI copy and PRs are in English; issues are in Spanish.
- **Never commit secrets** or `.env*` files (except `.env.example`).

### Working with AI agents

[`AGENTS.md`](AGENTS.md) is the source of truth for product rules and conventions, and [`CLAUDE.md`](CLAUDE.md) imports it. The repo ships its own agent tooling:

| Tool | Purpose |
| --- | --- |
| `mvp-scope` | What's in the MVP, checked before adding a feature |
| `polar-billing` | How to implement checkout, webhook, subscription states and the publish gate |
| `auth` | How sign-in, the session and `/app` protection work |
| `neon-auth` | Official Neon skill for Managed Better Auth (vendored, not edited) |
| `write-issue` | How to write an issue that can be built without guessing |
| `develop-issue` | The full process to develop an issue: plan checkpoint, implementation, preview verification, `simplify`, `code-review`, README update, PR |
| `next-dev-loop` | Official Next.js skill to verify changes in a running `next dev` |
| `verifier` agent | Runs lint, typecheck, build and tests, and reports without editing code |

Every project skill ends with an **improvements** step: it lists what could be better and asks the owner which changes to apply.
