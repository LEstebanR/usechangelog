import { neon } from "@neondatabase/serverless";
import { previewDatabaseProblem } from "./preview-database";

// Runs first in `vercel-build`: a malformed env var fails the deploy with a clear
// message instead of failing at runtime (where the driver echoes the URL, password
// included). It never prints a value. CI builds without secrets and skips this.
const isProduction = process.env.VERCEL_ENV === "production";

const checks: [name: string, pattern: RegExp, hint: string][] = [
  ["DATABASE_URL", /^postgres(ql)?:\/\/[^/\s]+\/\S+/, "a postgresql:// connection string (Neon → Connect, pooled)"],
  ["DATABASE_URL_UNPOOLED", /^postgres(ql)?:\/\/[^/\s]+\/\S+/, "a postgresql:// connection string (Neon → Connect, direct)"],
  ["NEON_AUTH_BASE_URL", /^https:\/\/\S+\/auth$/, "the https://…/auth URL from Neon → Better Auth"],
  ["NEON_AUTH_COOKIE_SECRET", /^\S{32,}$/, "a random value of at least 32 characters"],
  // Deleting an account (#31) deletes the user through the Neon API, on this deployment's branch.
  ["NEON_API_KEY", /^\S{20,}$/, "a Neon API key (Neon → Organization settings → API keys)"],
  ["NEON_PROJECT_ID", /^[a-z]+-[a-z]+-\d+$/, "the Neon project id (neonctl projects list)"],
  ["NEON_BRANCH_ID", /^br-[a-z0-9-]+$/, "the id of this deployment's Neon branch, br-… (neonctl branches list)"],
  ["POLAR_ACCESS_TOKEN", /^polar_\S+$/, "an organization access token from Polar (polar_…)"],
  ["POLAR_PRODUCT_ID", /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "the monthly plan's product id (a UUID) from Polar"],
  ["POLAR_WEBHOOK_SECRET", /^\S{16,}$/, "the webhook endpoint's secret from Polar"],
  // Production bills for real; previews never do.
  isProduction
    ? ["POLAR_SERVER", /^production$/, "production"]
    : ["POLAR_SERVER", /^sandbox$/, "sandbox (only Production uses production)"],
];
// Previews and local use their own URL; only Production needs the canonical one (#13).
if (isProduction) checks.push(["NEXT_PUBLIC_SITE_URL", /^https:\/\/[^/\s]+\/?$/, "the https:// origin of the production site"]);
// The welcome email (#76). Optional elsewhere: without it, nothing is sent.
if (isProduction) checks.push(["RESEND_API_KEY", /^re_\S+$/, "a Resend API key (re_…) with sending access to usechangelog.com"]);
// PostHog (#97) is optional, but half set means silently off: once one is set, check both.
if (isProduction && (process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.NEXT_PUBLIC_POSTHOG_HOST)) {
  checks.push(
    ["NEXT_PUBLIC_POSTHOG_KEY", /^phc_\S+$/, "the PostHog project API key (phc_…)"],
    ["NEXT_PUBLIC_POSTHOG_HOST", /^https:\/\/[^/\s]+\/?$/, "the PostHog ingest host, like https://e.usechangelog.com (our proxy) or https://us.i.posthog.com"],
  );
}

const problems = checks.flatMap(([name, pattern, hint]) => {
  const value = process.env[name];
  if (!value) return [`${name} is missing: expected ${hint}.`];
  return pattern.test(value) ? [] : [`${name} looks wrong: expected ${hint}.`];
});

// Locally, also check the database and auth answer: a deleted or expired Neon branch otherwise
// shows up as "We couldn't send the link" on sign-in. Vercel skips this; its build migrates next.
if (!problems.length && !process.env.VERCEL) problems.push(...(await reachability()));
// A preview migrates its database next, so check it isn't production (#87).
if (!problems.length && process.env.VERCEL_ENV === "preview") {
  const problem = await previewDatabaseProblem(process.env);
  if (problem) problems.push(problem);
}

if (problems.length) {
  console.error(`Environment check failed (${process.env.VERCEL_ENV ?? "local"}):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log("Environment check passed.");

async function reachability() {
  const found: string[] = [];
  try {
    await neon(process.env.DATABASE_URL!)`select 1`;
  } catch (error) {
    // The driver's message names the cause (password, endpoint) but never the URL.
    found.push(`DATABASE_URL doesn't answer (${(error as Error).message.slice(0, 120)}). Check the Neon branch still exists: neonctl branches list.`);
  }
  const auth = await fetch(`${process.env.NEON_AUTH_BASE_URL}/ok`).catch(() => null);
  if (!auth?.ok) found.push(`NEON_AUTH_BASE_URL doesn't answer (${auth?.status ?? "no response"}). Check Neon Auth is on for that branch.`);
  return found;
}
