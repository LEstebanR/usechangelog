// What /app/settings hands out to create drafts from merged pull requests (#86): the section
// to add to a pull request template and the GitHub Actions workflow that sends it. Pure, so
// the exact text is tested; examples/github-actions/ holds copies for production's origin.

// The PR template section. Only what's written in it is sent; the rest of the description,
// the diff and the commits stay in GitHub.
export const PR_TEMPLATE_SECTION = `## Changelog

<!-- Optional: a post for your customers, sent to UseChangelog as a draft when this pull request is merged.
Write a title to send it, or leave it empty to skip (internal changes). Category: new, improved or fixed.
Below Title and Category, the post's body in Markdown: a few short sentences, written for customers.
The section ends at the next heading. Nothing else in this pull request is sent. -->

Title:
Category: improved
`;

// Reads the "Changelog" section of a pull request description: null when there is none or
// its title is empty (the workflow skips it), { error } when the category isn't valid. The
// section ends at the next heading of its level or higher, outside code fences.
// Plain JavaScript in a string, because the workflow runs it with Node; the tests run the same text.
export const CHANGELOG_PARSER = String.raw`function changelogEntry(description) {
  const lines = String(description || "").replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{1,6}\s+changelog\s*$/i.test(line.trim()));
  if (start === -1) return null;
  const level = lines[start].trim().match(/^#+/)[0].length;
  const fields = {};
  const body = [];
  let fence = null;
  for (const line of lines.slice(start + 1)) {
    // Inside a code fence, a "# comment" is code, not a heading that ends the section.
    const marker = line.trim().match(/^(\x60{3,}|~{3,})/);
    if (marker && !fence) fence = marker[1][0];
    else if (marker && marker[1][0] === fence) fence = null;
    const heading = !fence && !marker && line.trim().match(/^(#{1,6})\s/);
    if (heading && heading[1].length <= level) break;
    const field = line.match(/^\s*(title|category)\s*:(.*)$/i);
    if (field && !(field[1].toLowerCase() in fields)) fields[field[1].toLowerCase()] = field[2].trim();
    else body.push(line);
  }
  if (!fields.title) return null;
  const category = (fields.category || "").toLowerCase();
  if (!["new", "improved", "fixed"].includes(category)) {
    return { error: "Set the changelog Category to new, improved or fixed." };
  }
  return { title: fields.title, category, body: body.join("\n").trim() };
}`;

// Finds the pull request merged by the push and sends its entry, retrying when GitHub or
// UseChangelog can't be reached or fails. It never prints the keys or the pull request's text:
// only the outcome and our own error messages.
const SEND = String.raw`const fs = require("node:fs");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The pull request whose merge produced this push, or null for a direct push. GitHub links
// the commit to its pull request a moment after the merge, so an empty answer is retried for
// about 50 seconds. Null only when GitHub's last answer was fine: if it can't be reached, the
// job fails so it can be re-run instead of skipping the draft. Only the push's last commit is
// looked up: a push carrying several merges at once (merged locally and pushed together) sends
// only the last pull request's entry. Merging from GitHub makes one push per pull request.
async function mergedPullRequest(sha, defaultBranch) {
  const url = process.env.GITHUB_API_URL + "/repos/" + process.env.GITHUB_REPOSITORY + "/commits/" + sha + "/pulls";
  const delays = [5000, 15000, 30000];
  let answered = false;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    const response = await fetch(url, {
      headers: { accept: "application/vnd.github+json", authorization: "Bearer " + process.env.GITHUB_TOKEN },
    }).catch(() => null);
    answered = Boolean(response && response.ok);
    if (response && response.ok) {
      const pulls = await response.json();
      const pr = pulls.find((pull) => pull.merged_at && pull.merge_commit_sha === sha && pull.base.ref === defaultBranch);
      if (pr) return pr;
    } else if (response && response.status < 500) {
      throw new Error("GitHub answered " + response.status + " when looking up the pull request.");
    }
    if (attempt < delays.length) await wait(delays[attempt]);
  }
  if (!answered) throw new Error("GitHub couldn't be reached to look up the pull request. Re-run this job to try again.");
  return null;
}

(async () => {
  const fail = (message) => {
    console.log("::error::" + message);
    process.exitCode = 1;
  };
  const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  if (event.deleted) return console.log("Branch deleted: skipped.");
  let pr;
  try {
    pr = await mergedPullRequest(event.after, event.repository.default_branch);
  } catch (error) {
    return fail(error.message);
  }
  if (!pr) return console.log("No pull request was merged in this push: skipped.");
  const entry = changelogEntry(pr.body);
  if (!entry) return console.log("No changelog title in this pull request: skipped.");
  if (entry.error) return fail(entry.error);
  if (!process.env.USECHANGELOG_API_KEY) return fail("Add the USECHANGELOG_API_KEY secret to this repository.");

  const request = {
    title: entry.title,
    body: entry.body,
    category: entry.category,
    source: { repo: process.env.GITHUB_REPOSITORY, pr: pr.number },
  };
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(process.env.USECHANGELOG_URL, {
      method: "POST",
      headers: { authorization: "Bearer " + process.env.USECHANGELOG_API_KEY, "content-type": "application/json" },
      body: JSON.stringify(request),
    }).catch(() => null);
    if (response && response.status < 500) {
      const result = await response.json().catch(() => ({}));
      if (response.ok) {
        return console.log(result.created ? "Draft created in UseChangelog." : "This pull request already has a post in UseChangelog.");
      }
      const fields = Object.values(result.fields || {}).join(" ");
      return fail("UseChangelog answered " + response.status + ": " + (result.message || "no message") + (fields ? " " + fields : ""));
    }
    if (attempt < 3) await wait(5000 * attempt);
  }
  fail("UseChangelog couldn't be reached. Re-run this job to try again.");
})();`;

const indent = (text: string, spaces: number) =>
  text
    .split("\n")
    .map((line) => (line ? " ".repeat(spaces) + line : line))
    .join("\n");

// The workflow, for .github/workflows/usechangelog.yml.
export function githubWorkflow(origin: string) {
  return `# Sends the "Changelog" section of each merged pull request to UseChangelog as a draft.
# Setup: add your project's API key as the USECHANGELOG_API_KEY secret
# (Settings → Secrets and variables → Actions → New repository secret).
name: UseChangelog

on:
  # Runs on the merge commit pushed to your default branch and reads the merged pull request
  # from GitHub's API. It never checks out code, so pull requests from forks work too.
  # If your default branch has another name, put it here.
  push:
    branches: [main, master]

permissions:
  contents: read
  pull-requests: read

jobs:
  draft:
    if: github.ref_name == github.event.repository.default_branch
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - name: Send the changelog entry as a draft
        env:
          GITHUB_TOKEN: \${{ github.token }}
          USECHANGELOG_API_KEY: \${{ secrets.USECHANGELOG_API_KEY }}
          USECHANGELOG_URL: ${origin}/api/v1/posts
        run: |
          node <<'SCRIPT'
${indent(`${CHANGELOG_PARSER}\n\n${SEND}`, 10)}
          SCRIPT
`;
}
