import type { Metadata } from "next";
import Link from "next/link";
import { API_DRAFTS_PER_HOUR } from "@/lib/api/server";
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
      lede="AutoChangelog's last day of service was December 12, 2026. Whether you exported your entries in time or not, you can keep a public changelog and a What's new widget in UseChangelog."
    >
      <h2>What happened to AutoChangelog</h2>
      <p>
        AutoChangelog announced on its{" "}
        <a href={shutdownUrl} rel="noopener">
          shutdown page
        </a>{" "}
        that December 12, 2026 was its final day of service, and asked users to download their data before that day.
        On December 12, 2026 its hosted changelog pages, embeds and custom domains stopped working, and the data is
        deleted after the shutdown. Their page is the source for the details.
      </p>

      <h2>If you didn&apos;t export in time</h2>
      <p>
        This is most people now: AutoChangelog&apos;s settings and export are gone with the service. Your entries were written somewhere before
        they were published: the pull requests, release emails, docs or notes they came from are still yours. Rebuild
        the changelog from those, starting with the most recent changes; a changelog doesn&apos;t need every old entry
        to be useful again.
      </p>

      <h2>If you already have the ZIP</h2>
      <p>
        If you downloaded AutoChangelog&apos;s export (Settings → Export Data) before the shutdown, it is a ZIP with each entry as an HTML page with its images,
        plus a file with its metadata. Keep it somewhere safe: once the service is gone, it is the only copy. Each
        entry&apos;s title, text and date are what you copy into UseChangelog below.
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
        so you can give each post the day it originally shipped. For a short changelog, this is the quickest way.
      </p>
      <p>
        <strong>Through the API.</strong> <code>POST /api/v1/posts</code>, with the project&apos;s API key from
        Settings, creates a draft from a title, a body and a category. It was built for drafts from merged pull
        requests, and it shows: every request must include a <code>source</code> with a GitHub repository and a pull
        request number, and one pull request makes one post. It doesn&apos;t import dates: any date you send is
        ignored, so to keep an entry&apos;s original date, set the draft&apos;s Date field in the app before you publish
        it. Otherwise it gets the day you publish. It creates up to {API_DRAFTS_PER_HOUR} drafts per project per hour;
        past that it answers <code>429</code> with a <code>Retry-After</code> header, so a long changelog goes in
        batches. Drafts are never public until you publish them.
      </p>

      <h2>What UseChangelog doesn&apos;t do yet</h2>
      <ul>
        <li>There is no importer for AutoChangelog&apos;s ZIP. Each entry is copied over by hand or through the API.</li>
        <li>The API doesn&apos;t import an entry&apos;s original date (you set it in the app before publishing), and it requires a GitHub pull request as its{" "}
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
