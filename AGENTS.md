<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# UseChangelog

Changelog and product announcements for small teams: a public changelog page and an embeddable "What's new" widget. Global market, USD, self-serve. Code, commits and UI copy are in English.

## Product rules

This list is the source of truth. The skills in `.agents/skills/` add implementation detail and don't restate these rules.

- **Account model:** one account, several projects (`workspaces` in code), as many as the plan allows. No teams, no organizations.
- **Staff role:** `admin` (table `user_roles`) is for us, not for customers. Admins read the feedback at `/app/admin`; anyone else gets a 404 there. Admins also have no project limit (see Paywall). Grant it with `bun run admin:grant <email>`.
- **Public page:** the slug lives in the path (`usechangelog.com/{slug}`), never in a subdomain.
- **Auth:** Neon Managed Better Auth with magic link and Google, nothing else. No passwords, SSO or other social providers. The same email by either method is the same user. See `.agents/skills/auth`.
- **Billing:** Polar, never Stripe. Two plans: Free, which never goes through Polar, and Pro, the only product in Polar, monthly. The subscription is the account's, not a project's. Pro's price is never hardcoded in code or copy; it comes from Polar. The project limits live in `lib/billing/plans.ts`. See `.agents/skills/polar-billing`.
- **Paywall:** sign-up is free. Free publishes 1 project and Pro up to 3: the account's oldest projects publish (public page, widget), as many as the plan allows; the rest keep their posts but aren't public. Only Pro and staff changelogs are indexed (in the sitemap, without `noindex`; `isIndexable`): a Free changelog is public but `noindex, nofollow`. Pro is a subscription in state `active`; a free trial counts as `active`, and whether there is one, and how long, is set on the product in Polar, never in code. `past_due`, `canceled` and `none` are Free. No quotas on posts or widget traffic. Exceptions: an account whose owner has the staff `admin` role has no project limit and all its projects publish, whatever its plan (`projectLimit` and the SQL in `lib/workspace/server.ts`). Courtesy accounts are Pro without paying, set by staff by hand in `accounts`, for non-staff accounts that need it; there is no UI or code to grant them (README → Courtesy accounts).
- **Out of scope:**
  - waitlist, voting, comments, reactions
  - RSS or feeds, email digests, scheduled posts
  - custom domains, unread badge
  - teams or roles, SSO or social login other than Google
  - Stripe, an Agency/Business plan, per-project, per-seat or annual pricing
  - Check `.agents/skills/mvp-scope` for what *is* in before adding a feature.
- **Language:** the app, landing and legal pages are English only. Posts are never translated. The exception is the chrome around the posts, in the widget (its button, title, tags and dates, `lib/widget/copy.ts`) and on the public page (its title, section labels, tags, dates and footer prefix, `lib/changelog/copy.ts`): English by default, or Spanish, Portuguese, French or German, chosen per workspace in settings with one setting for both.

## Code conventions

- **Bun, never npm:** `bun install`, `bun add`, `bun run <script>`, `bunx`. `bun.lock` is the only lockfile.
- **SSR first:** read data in Server Components and write it with Server Actions posted from plain forms. Use a client component only for a small interactive island (a pending button, a toggle), and prefer a server form over a client UI library.
- **Access checks in pages, not layouts:** every page and Server Action under `/app` calls `requireUser()` or `requireWorkspace()` itself. Layouts don't re-run on client navigation and don't stop nested routes from rendering, so a layout check protects nothing.
- **Migrations in an open PR:** if a migration hasn't reached `main`, change it by regenerating it (delete the file, its snapshot and its journal entry, then `bun run db:generate`) instead of stacking a fix-up migration. Re-apply it on `develop` only after telling the owner, since local dev and previews share that database; never drop or alter tables there while the owner is using the app. Pushing the branch counts: the preview's `vercel-build` runs `db:migrate` on `develop`.
- **Destructive migrations and deploy order:** `vercel-build` migrates before the new deployment replaces the old one, so for the length of the build the old code runs against the new schema. Dropping or renaming something the current code reads breaks production for that time. Do it in two PRs: first add the new structure and stop reading the old one, then drop it in a later PR. Ship it in one PR only if the owner accepts that window.
- **The `develop` Neon branch is permanent:** local dev and previews share it. Create or recreate it with `neonctl branches create --name develop --parent production` (no expiration), never from the Neon console, whose "Automatically delete branch after" is on by default and deleted the previous one after a day. Protect it in Neon if the plan allows.
- **Env vars are checked before deploying:** `vercel-build` runs `bun run check-env` (`scripts/check-env.ts`) first. Add every new required var there with its expected format.
- **No env vars at import time:** create clients (auth, database, SDKs) on first use, so `bun run build` passes without secrets.
- **Tracing route keys are globs:** in `outputFileTracingIncludes` and `outputFileTracingExcludes` (`next.config.ts`), Turbopack can't match a literal `[slug]`, so a key like `"/[slug]/og"` matches nothing, without any error. Use `*` for the dynamic segment (`"/*/og"`) and check the route's `.next/server/app/**/*.nft.json` after `bun run build`.
- **Worktrees in `.claude/worktrees/<issue>`:** one per issue, inside the repo, never as sibling folders. The folder is in `.gitignore` and in ESLint's ignores. Run `bun install` in each one. `.env.local` is never copied: a `post-checkout` hook links it to the main checkout's (`scripts/hooks/post-checkout`), so a rotated secret reaches every worktree. Install the hook once per clone with `bun run hooks:install`; it covers every worktree created afterwards, by herdr or by hand.

## Verifying changes

- **Checks:** `bun run check` runs lint, typecheck, build and the tests. `bun run test` runs only the tests (`bun test --isolate`, so a `mock.module` stays in its file; files named `*.test.ts`, next to the code they cover; no database, see `lib/posts/server.test.ts`). CI runs all four as separate jobs on every PR.
- **Verifier:** the `verifier` agent (`.cursor/agents/verifier.md`, linked for Claude Code at `.claude/agents/verifier.md`) runs these checks and reports the result without changing code.
- **Runtime:** for runtime behavior in `next dev`, use the `next-dev-loop` skill.

## Pull requests

- One branch and one PR per issue, opened from an up-to-date `main`.
- PRs are ready for review, never draft. The owner merges. An agent merges only when the owner asks for it in the conversation, for that PR, and only with CI green on the PR's last commit (`gh pr merge <n> --merge --match-head-commit <sha>`).
- Fill in `.github/pull_request_template.md`: the Vercel preview URL and `Closes #<issue>` for every issue it resolves, so GitHub closes them on merge.
- **The Changelog section is our own changelog:** on merge, `.github/workflows/usechangelog.yml` sends it as a draft to `/usechangelog`, and the owner reviews and publishes it.
  - Fill in `Title:` only for a change customers notice (a feature, an improvement or a fix they'd see), with the matching `Category:` (`new`, `improved` or `fixed`). Leave it empty for anything internal (refactors, docs, CI, skills, tests): the pull request is then skipped.
  - Write it for customers, in English: a title under 120 characters and a body of one to three short sentences. No issue numbers, file names, table names or other internals.
  - No headings in the body: the section ends at the next heading. Keep the section where the template puts it, before `## Checklist`, so the attribution line at the end of the description is never sent.
- Issues follow `.github/ISSUE_TEMPLATE/` and the `write-issue` skill.
- To develop an issue, follow the `develop-issue` skill. It covers the plan checkpoint, the preview verification, the code review (the project's `review-pr` skill, not the generic `code-review`) and the README update.

## Skills

Every project skill ends with an **improvements** step. It looks back at the result, the process and the skill itself, lists concrete improvements, and asks the owner which to apply. Apply only the ones the owner approves.

This also applies to vendored skills like `next-dev-loop`, which we don't edit, so the hash in `skills-lock.json` stays valid.
- Never commit secrets, `node_modules` or `.env*` files. The one exception is `.env.example`, which lists every env var name with no values.
