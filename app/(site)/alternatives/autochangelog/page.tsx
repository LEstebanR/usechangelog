import type { Metadata } from "next";
import Link from "next/link";
import { TITLE_MAX } from "@/lib/posts/form";
import { pageMetadata } from "../../metadata";
import { autoChangelogAlternative, howToWrite, publicChangelog, releaseNotes, whatsNewWidget } from "../../marketing";
import { AlternativePage } from "../alternative-page";

export const metadata: Metadata = pageMetadata(autoChangelogAlternative);

const shutdownUrl = "https://autochangelog.com/shutdown";

export default function AutoChangelogAlternativePage() {
  return (
    <AlternativePage
      entry={autoChangelogAlternative}
      lede="AutoChangelog's last day of service is December 12, 2026. If your changelog lives there, export it first. Then you can keep a public changelog and a What's new widget in UseChangelog."
    >
      <h2>What happens to AutoChangelog</h2>
      <p>
        AutoChangelog announced on its{" "}
        <a href={shutdownUrl} rel="noopener">
          shutdown page
        </a>{" "}
        that December 12, 2026 is its final day of service. That day its hosted changelog pages, embeds and custom
        domains stop working, and your data is deleted after the shutdown. Their page is the source for the details;
        check it before you plan around a date.
      </p>

      <h2>Export your entries first</h2>
      <p>
        Do this before anything else. In AutoChangelog, go to Settings → Export Data and download the ZIP. Each entry
        comes as an HTML page with its images, plus a file with its metadata. Keep the ZIP: once the service is gone,
        it is the only copy.
      </p>

      <h2>Start in UseChangelog today</h2>
      <p>
        Sign up with a magic link or Google, and create a project. Its{" "}
        <Link href={publicChangelog.path}>public changelog</Link> lives at usechangelog.com/your-project, and the{" "}
        <Link href={whatsNewWidget.path}>What&apos;s new widget</Link> is one script tag in your app. Both show only
        what you publish.
      </p>
      <p>There are two ways to bring entries over. Both end with you reviewing and publishing them in the app.</p>
      <p>
        <strong>By hand, in the app.</strong> Create a post for each entry you want to keep: a title under{" "}
        {TITLE_MAX} characters, a Markdown body, and a tag (New, Improved or Fixed). The post form has a Date field,
        so you can give each post the day it originally shipped. For a short changelog, this is the quickest way, and
        it is the only one that keeps the original dates.
      </p>
      <p>
        <strong>Through the API.</strong> <code>POST /api/v1/posts</code>, with the project&apos;s API key from
        Settings, creates a draft from a title, a body and a category. It was built for drafts from merged pull
        requests, and it shows: every request must include a <code>source</code> with a GitHub repository and a pull
        request number, and one pull request makes one post. It also ignores any date you send, so a draft gets its
        date when you publish it, unless you set the Date field in the app first. Drafts are never public until you
        publish them.
      </p>

      <h2>What UseChangelog doesn&apos;t do yet</h2>
      <ul>
        <li>There is no importer for AutoChangelog&apos;s ZIP. Each entry is copied over by hand or through the API.</li>
        <li>The API doesn&apos;t keep an entry&apos;s original date, and it requires a GitHub pull request as its{" "}
          <code>source</code>. An entry that didn&apos;t come from a pull request is easier to add by hand.</li>
        <li>Post bodies don&apos;t show images. Text, lists, links, bold, italic and inline code come through; the images
          in your export don&apos;t.</li>
        <li>No custom domains. Your changelog is at usechangelog.com/your-project, so links to your old domain need
          updating.</li>
      </ul>
      <p>
        If that is a fair trade for your changelog, it&apos;s free to start. Moving is also a good moment to trim:{" "}
        <Link href={howToWrite.path}>how to write a changelog</Link> covers what is worth keeping, and{" "}
        <Link href={releaseNotes.path}>release notes</Link> covers drafts from merged pull requests from here on.
      </p>
    </AlternativePage>
  );
}
