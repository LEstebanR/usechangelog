---
name: write-issue
description: How to write or rewrite a GitHub issue for UseChangelog so it can be developed without guessing. Use when asked to create, complete, fix or improve an issue, or to plan a piece of the MVP as an issue.
---

# Write an issue

An issue is ready when someone can develop it without asking questions, and the owner can approve or reject its decisions by reading it.

## Before writing

1. **Read the rules.** `AGENTS.md` → Product rules is the scope. Don't write an issue for something listed there as out of scope.
2. **Read the neighbors.** `gh issue list --state open`, then `gh issue view <n>` for the issues before and after this one. Check:
   - **Order:** does this issue need something a later issue builds, like a table, an env var or a route? If so, move that piece here or reorder, and say why.
   - **Overlap:** is part of this already in another issue? Remove it from one of them.
   - **Open PRs:** `gh pr list` before editing an issue that depends on one, and again right before publishing. A PR can merge, and close its issue, while you write, which changes what "Depende de" and "Hecho cuando" should say.
   - **Manual state:** when reviewing the backlog, compare the database with the vendor (for billing, `bun run polar:state <slug>` with production's env; it reads only). A workspace `active` without a Polar subscription, or a subscription without a workspace, is a decision made by hand that the issues should name.
   - **Vendor drift:** for an issue that touches a vendor already configured (PostHog, Polar, Neon Auth, Vercel), read its live settings through its MCP or CLI before writing, not only what the README or a past PR says. A console onboarding can change a setting with no code change; in #97, PostHog's onboarding turned session replay on after the PR set it off. Name any difference in the issue.
3. **Verify external facts.** For any vendor, library or service (pricing, limits, domain requirements, APIs, Next.js version behavior):
   - Read the current docs (`WebFetch`/`WebSearch`, or `node_modules/next/dist/docs/` for Next.js).
   - Cite them in **References**.
   - Never state a limit or a price from memory.
4. **Try package migrations first.** For an issue that replaces or upgrades a package, make the smallest version of the change in a temporary worktree in the scratchpad, run lint, typecheck, build, tests and `bun audit` there, and remove it. Write in the issue what passed, what broke and what wasn't tested, so the scope and the claims (for example, which advisories it closes) come from a real run. Don't push it or open a PR.
5. **When there's a choice of tool or approach,** compare 2–3 real options against this project's constraints: the `www.usechangelog.com` domain (the apex `usechangelog.com` answers with a 308 to `www`, so checks, allowed origins, URLs in vendor settings and `curl` use `www` or `-L`; no email domain yet, #24), a solo developer, the MVP scope, the services we already use. Pick one and say what we give up.

## Structure

Use `.github/ISSUE_TEMPLATE/feature.md` for product work and `.github/ISSUE_TEMPLATE/bug.md` for bugs. Those templates are the source of truth for the structure, so don't restate them here.

- **Title:** the result, starting with a verb and without a number, for example `Permitir borrar cuentas de spam desde /app/admin/users`. Older issues have a number in the title; don't add new ones.
- **Priority label:** every issue gets one.
  - `P0`: core product and billing.
  - `P1`: needed before opening sign-up.
  - `P2`: after launch.

  Within a priority, dependencies set the order. A tracking issue with no code (outreach, a run-through in production) also gets a label.
- **`auto` label:** only the owner adds it, because it makes Claude Code pick up the issue and develop it. Never add it when creating or editing an issue, and say in the report that it's missing on purpose.
- **Language:** the body is in Spanish; code, paths and identifiers stay in English.
- **References:** point to other issues by their GitHub number (`#12`), never by the number some older titles have.
- **Sections:** "Depende de", "Decisiones", "Impacto" and "Riesgos" go in only when they apply.

## Rules

- **Specific:** write "15-minute magic link expiry, sign-up on", not "configure auth". Write "`/app` redirects to `/sign-in`", not "protect routes".
- **Owner steps apart:** anything only the owner can do (a vendor console, a marketplace integration, a secret, a DNS record) goes in a "Lo hace el owner" section, with the exact path or command. Verify console paths in the current docs, and give the API or CLI alternative when there is one, because consoles change.
- **Vendor settings vs code:** for every decision a vendor can also hold (a price, a free trial, a plan interval, a token scope, webhook events), say where it lives: "configured in Polar, read by the code" or "in code". A decision that lives in the vendor can change without a code change, so the issue should say what the code does if it changes.
- **One outcome per issue.** If "Hecho cuando" needs two unrelated demos, split the issue.
- **Testable criteria:** every item can be checked as true or false. No "works well" or "looks good".
- **Checkable by the developer:** a "Hecho cuando" item is something the PR can show: a test, a preview check, a command's output. What only a person can do (a run by someone who didn't write the code, a real payment, the owner's approval of a text) goes under "Lo hace el owner", and "Hecho cuando" says only that it was handed over.
- **Production check when the preview can't show it:** if the change only acts in Production (analytics, billing webhooks, anything gated on `VERCEL_ENV=production`), "Hecho cuando" adds a check after the merge on `https://www.usechangelog.com`, with the exact signal: the network request and its status, the event or row that must appear, and what must not happen (for example, nothing stored in a reader's browser). The preview check then only proves nothing breaks.
- **No invented facts:** if something can't be confirmed before implementing, like an exact table name, say so and make confirming it part of the work.
- **Real names:** tables, columns, routes and functions that already exist are named exactly as in the code (`db/schema.ts` for columns, e.g. `published_on`, not `published_at`). Check them before writing.
- **Changing a decision:** if a rewrite changes a decision from the previous version, say so at the top in one line, and list the affected issues and PRs in "Impacto".
- **Decisions only in memory:** if the issue rests on, or changes, a decision recorded only in an agent's memory or in chat (not in `AGENTS.md`, the README or an issue), make writing it down part of the scope: the README for setup and operations, `AGENTS.md` for product rules. Otherwise the next agent can't find it.
- **One owner per rule:** product rules live in `AGENTS.md`. Shared logic (a validator, a renderer, a gate function) belongs to one issue, and the others reuse it by name.
- **Order changes:** if an issue now depends on another one, or its priority changes, update its priority label and every "Depende de".

## Publishing

- **New issue:** `gh issue create --title "…" --label <P0|P1|P2> --body-file <file>`, with the body built from the template.
- **Rewrite:** `gh issue edit <n> --title … --body-file <file>`.
- **Approval first:** don't start development in the same turn. The owner reads and approves the issue first.

## Final step: improvements

Before finishing, look back at the result, at how the work went, and at this skill. List up to 5 concrete improvements, each with what would change and why. Ask the owner which ones to apply. Apply only those; if they want none, stop.
