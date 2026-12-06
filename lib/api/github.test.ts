import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CHANGELOG_PARSER, githubWorkflow, PR_TEMPLATE_SECTION } from "./github";

// The same text the workflow runs.
const changelogEntry = new Function(`${CHANGELOG_PARSER}\nreturn changelogEntry;`)() as (
  description: unknown,
) => null | { error: string } | { title: string; category: string; body: string };

const pr = (section: string) => `## What changes\n\nInternal notes: refactor of the queue.\n\n${section}\n## How it was tested\n\nLocally.`;

describe("changelogEntry (#86)", () => {
  test("reads only the Changelog section: title, category and body", () => {
    expect(changelogEntry(pr("## Changelog\n\nTitle: Faster exports\nCategory: Improved\n\nExports run in the **background**.\n"))).toEqual({
      title: "Faster exports",
      category: "improved",
      body: "Exports run in the **background**.",
    });
  });

  test("the template as is, or no section at all, is skipped", () => {
    expect(changelogEntry(pr(PR_TEMPLATE_SECTION))).toBeNull();
    expect(changelogEntry("Just a fix.")).toBeNull();
    expect(changelogEntry(null)).toBeNull();
  });

  test("the template's comment never reaches the body", () => {
    const filled = PR_TEMPLATE_SECTION.replace("Title:", "Title: Dark mode").replace("Category: improved", "Category: new");
    expect(changelogEntry(pr(filled))).toEqual({ title: "Dark mode", category: "new", body: "" });
  });

  test("a title with an invalid category is an error, not a silent skip", () => {
    expect(changelogEntry("## Changelog\nTitle: X\nCategory: shipped")).toEqual({ error: expect.any(String) });
    expect(changelogEntry("## Changelog\nTitle: X")).toEqual({ error: expect.any(String) });
  });

  test("a subheading stays in the body; a heading of the same level ends it", () => {
    expect(changelogEntry("### Changelog\r\nTitle: X\r\nCategory: fixed\r\n#### Details\r\nMore.\r\n### Next\r\nInternal")).toEqual({
      title: "X",
      category: "fixed",
      body: "#### Details\nMore.",
    });
  });
});

test("a # comment inside a code fence stays in the body", () => {
  const fence = "\x60\x60\x60";
  expect(changelogEntry(`## Changelog\nTitle: CLI\nCategory: new\n${fence}bash\n# install\nnpm i x\n${fence}\n~~~\n## not a heading\n~~~\nAfter.\n## Next\nInternal`)).toEqual({
    title: "CLI",
    category: "new",
    body: `${fence}bash\n# install\nnpm i x\n${fence}\n~~~\n## not a heading\n~~~\nAfter.`,
  });
});

describe("githubWorkflow (#86)", () => {
  const workflow = githubWorkflow("https://www.usechangelog.com");

  // GitHub blocks pull_request_target by default in public repositories since December 2026:
  // those runs end in startup_failure without a single job (#101).
  test("runs on pushes to the default branch, with a read-only token and no pull_request_target", () => {
    expect(workflow).toContain("push:\n    branches: [main, master]");
    expect(workflow).toContain("if: github.ref_name == github.event.repository.default_branch");
    expect(workflow).toContain("permissions:\n  contents: read\n  pull-requests: read\n\njobs:");
    expect(workflow).not.toContain("pull_request_target");
    expect(workflow).not.toContain("actions/checkout");
  });

  test("reads the key from a secret, sends it only as a header and never prints it", () => {
    expect(workflow).toContain("USECHANGELOG_API_KEY: ${{ secrets.USECHANGELOG_API_KEY }}");
    expect(workflow).toContain("USECHANGELOG_URL: https://www.usechangelog.com/api/v1/posts");
    // Read twice: to check it's set, and for the Authorization header.
    expect(workflow.match(/process\.env\.USECHANGELOG_API_KEY/g)?.length).toBe(2);
    expect(workflow).toContain('authorization: "Bearer " + process.env.USECHANGELOG_API_KEY');
    expect(workflow).not.toMatch(/console\.log\([^)]*(process\.env|entry\.(title|body)|JSON\.stringify)/);
  });

  test("reads the push from the event file and nothing is interpolated into the script", () => {
    expect(workflow).toContain("process.env.GITHUB_EVENT_PATH");
    expect(workflow).toContain("GITHUB_TOKEN: ${{ github.token }}");
    // Only the two env values: the token and the key.
    expect(workflow.match(/\$\{\{/g)?.length).toBe(2);
    expect(workflow.split("node <<'SCRIPT'")[1]).not.toContain("${{");
  });

  test("the copies in examples/ match what settings hands out", () => {
    expect(readFileSync("examples/github-actions/usechangelog.yml", "utf8")).toBe(workflow);
    expect(readFileSync("examples/github-actions/pull_request_template.md", "utf8")).toBe(PR_TEMPLATE_SECTION);
  });

  // We use it ourselves: our merged pull requests become drafts in /usechangelog.
  test("this repo runs the same workflow and template section", () => {
    expect(readFileSync(".github/workflows/usechangelog.yml", "utf8")).toBe(workflow);
    // Before Checklist, so that heading ends it and the attribution line at the bottom of our
    // PR descriptions is never sent.
    expect(readFileSync(".github/pull_request_template.md", "utf8")).toContain(`${PR_TEMPLATE_SECTION}\n## Checklist`);
  });
});

// Runs the workflow's own script with a fake event file, env and fetch.
async function runWorkflow({ event, pulls, postStatus = 201 }: { event: object; pulls: (() => Response)[]; postStatus?: number }) {
  const script = githubWorkflow("https://uc.test")
    .split("node <<'SCRIPT'\n")[1]
    .split("\n          SCRIPT")[0]
    .replace(/^ {10}/gm, "")
    .replace("(async () => {", "return (async () => {");
  const calls: { url: string; init: RequestInit }[] = [];
  const logs: string[] = [];
  const waits: number[] = [];
  const fakeProcess = {
    exitCode: undefined as number | undefined,
    env: {
      GITHUB_EVENT_PATH: "event.json",
      GITHUB_API_URL: "https://api.github.test",
      GITHUB_REPOSITORY: "acme/web",
      GITHUB_TOKEN: "ghs_token",
      USECHANGELOG_API_KEY: "uc_key",
      USECHANGELOG_URL: "https://uc.test/api/v1/posts",
    },
  };
  const fakeRequire = () => ({ readFileSync: () => JSON.stringify(event) });
  const fakeFetch = async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    if (url.startsWith("https://api.github.test")) return (pulls.shift() ?? (() => Response.json([])))();
    return Response.json({ created: true }, { status: postStatus });
  };
  const run = new Function("require", "process", "fetch", "setTimeout", "console", script);
  await run(fakeRequire, fakeProcess, fakeFetch, (resolve: () => void, ms: number) => {
    waits.push(ms);
    resolve();
  }, { log: (line: string) => logs.push(line) });
  return { calls, logs, waits, exitCode: fakeProcess.exitCode };
}

describe("the workflow's script (#101)", () => {
  const sha = "abc123";
  const event = { after: sha, deleted: false, repository: { default_branch: "main" } };
  const merged = (fields: object = {}) => ({
    number: 42,
    merged_at: "2026-12-06T00:00:00Z",
    merge_commit_sha: sha,
    base: { ref: "main" },
    body: "## Changelog\nTitle: Dark mode\nCategory: new\n\nA darker theme.",
    ...fields,
  });

  test("sends the entry of the pull request whose merge made the push", async () => {
    const { calls, logs, exitCode } = await runWorkflow({ event, pulls: [() => Response.json([merged()])] });
    expect(exitCode).toBeUndefined();
    expect(calls[0].url).toBe(`https://api.github.test/repos/acme/web/commits/${sha}/pulls`);
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe("Bearer ghs_token");
    expect(calls[1].url).toBe("https://uc.test/api/v1/posts");
    expect(JSON.parse(String(calls[1].init.body))).toEqual({
      title: "Dark mode",
      body: "A darker theme.",
      category: "new",
      source: { repo: "acme/web", pr: 42 },
    });
    expect(logs).toEqual(["Draft created in UseChangelog."]);
  });

  test("waits for GitHub to link the commit to its pull request", async () => {
    const { calls, exitCode } = await runWorkflow({ event, pulls: [() => Response.json([]), () => Response.json([merged()])] });
    expect(exitCode).toBeUndefined();
    expect(calls.map((call) => call.url.startsWith("https://uc.test"))).toEqual([false, false, true]);
  });

  // The link can take a while: about 50 seconds of retries, well within the job's 5 minutes.
  test("keeps waiting for the link with a growing backoff", async () => {
    const empty = () => Response.json([]);
    const late = await runWorkflow({ event, pulls: [empty, empty, empty, () => Response.json([merged()])] });
    expect(late.exitCode).toBeUndefined();
    expect(late.waits).toEqual([5000, 15000, 30000]);
    expect(late.logs).toEqual(["Draft created in UseChangelog."]);

    const never = await runWorkflow({ event, pulls: [] });
    expect(never.calls).toHaveLength(4);
    expect(never.waits).toEqual([5000, 15000, 30000]);
  });

  test("a direct push, or a pull request this push didn't merge, is skipped", async () => {
    const direct = await runWorkflow({ event, pulls: [] });
    expect(direct.exitCode).toBeUndefined();
    expect(direct.calls.every((call) => call.url.startsWith("https://api.github.test"))).toBe(true);
    expect(direct.logs).toEqual(["No pull request was merged in this push: skipped."]);

    const other = await runWorkflow({
      event,
      pulls: [merged({ merge_commit_sha: "other" }), merged({ merged_at: null }), merged({ base: { ref: "develop" } })].map(
        (pull) => () => Response.json([pull]),
      ),
    });
    expect(other.calls.some((call) => call.url.startsWith("https://uc.test"))).toBe(false);
    expect(other.logs).toEqual(["No pull request was merged in this push: skipped."]);
  });

  test("a pull request without a changelog title is skipped", async () => {
    const { calls, logs } = await runWorkflow({ event, pulls: [() => Response.json([merged({ body: "Internal." })])] });
    expect(calls).toHaveLength(1);
    expect(logs).toEqual(["No changelog title in this pull request: skipped."]);
  });

  // A GitHub outage must not look like a direct push: the draft would be lost without a word.
  test("GitHub failing on every attempt fails the job so it can be re-run", async () => {
    const down = () => new Response("{}", { status: 503 });
    const { calls, logs, exitCode } = await runWorkflow({ event, pulls: [down, down, down, down] });
    expect(exitCode).toBe(1);
    expect(calls).toHaveLength(4);
    expect(logs).toEqual(["::error::GitHub couldn't be reached to look up the pull request. Re-run this job to try again."]);

    const recovered = await runWorkflow({ event, pulls: [down, () => Response.json([merged()])] });
    expect(recovered.exitCode).toBeUndefined();
    expect(recovered.logs).toEqual(["Draft created in UseChangelog."]);
  });

  test("GitHub refusing the lookup fails the job without sending anything", async () => {
    const { calls, logs, exitCode } = await runWorkflow({ event, pulls: [() => new Response("{}", { status: 403 })] });
    expect(exitCode).toBe(1);
    expect(calls).toHaveLength(1);
    expect(logs).toEqual(["::error::GitHub answered 403 when looking up the pull request."]);
  });
});
