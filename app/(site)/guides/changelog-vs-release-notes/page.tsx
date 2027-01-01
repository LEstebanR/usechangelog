import type { Metadata } from "next";
import Link from "next/link";
import { GuideJsonLd } from "../../../json-ld";
import { hero, signupHref } from "../../content";
import { pageMetadata } from "../../metadata";
import { MarketingPage, Related, prose } from "../../marketing-page";
import {
  changelogVsReleaseNotes,
  guideDate,
  guidesIndex,
  howToWrite,
  publicChangelog,
  releaseNotes,
} from "../../marketing";

export const metadata: Metadata = pageMetadata(changelogVsReleaseNotes);

export default function ChangelogVsReleaseNotesPage() {
  return (
    <MarketingPage
      label="Guide"
      signupSource="guide"
      title={changelogVsReleaseNotes.heading}
      lede="Teams use the two words as if they were the same note. They aren't, and writing the wrong one is why nobody reads it."
      updated={guideDate.label}
      crumbs={[
        { href: "/", label: "Home" },
        { href: guidesIndex.path, label: guidesIndex.crumb },
        { href: changelogVsReleaseNotes.path, label: changelogVsReleaseNotes.crumb },
      ]}
    >
      <GuideJsonLd
        headline={changelogVsReleaseNotes.heading}
        description={changelogVsReleaseNotes.description}
        path={changelogVsReleaseNotes.path}
        datePublished={guideDate.iso}
        dateModified={guideDate.iso}
      />
      <div className={prose}>
        <h2>A changelog is the list that stays</h2>
        <p>
          Every meaningful change, in order, still there after the next one ships. Someone arriving in March can see
          what happened in January without hunting through old emails. The unit is the change, not the version. That
          is the <Link href={publicChangelog.path}>public changelog</Link>.
        </p>

        <h2>Release notes belong to one version</h2>
        <p>
          They answer &ldquo;what is in 2.4?&rdquo; for someone who is about to install it, or who just did. They are
          written once, attached to that version, and they go stale on purpose: the next version gets its own note.
          The unit is the release.{" "}
          <Link href={releaseNotes.path}>Release notes your users can read</Link> is that note, minus the commit
          hashes.
        </p>

        <h2>A small product often has no version the user sees</h2>
        <p>
          The product updates when you deploy. There is no 2.4 on a download page. A versioned release note then has
          nothing to attach to, and a changelog fits: what changed, the day it changed, still on the page.
        </p>
        <p>
          If you do ship versions, a desktop app, a mobile release, an API the caller has to bump, write the release
          note as the summary of that version and keep each item on the changelog. The note gets them through the
          upgrade. The changelog is where they find it six weeks later, when they no longer remember which version it
          was.
        </p>

        <h2>Developer notes are a third thing</h2>
        <p>
          Breaking changes, migrations and commit ranges are for developers, in the GitHub release or the upgrade
          guide, where they expect to look. Don&apos;t make your users read a migration to learn that search got
          faster. Don&apos;t make your developers learn about a migration from a page that will be edited by someone
          who wasn&apos;t in the pull request.
        </p>

        <h2>What to publish where</h2>
        <ul>
          <li>Users, and a product that updates continuously: a changelog. One post per change, tagged and dated.</li>
          <li>
            Users, and a numbered release: release notes for that version, and the same items on the changelog so
            they survive it.
          </li>
          <li>Developers: the GitHub release or the upgrade guide.</li>
        </ul>
        <p>
          UseChangelog is built for the user-facing list. Posts, not versions. You can still title a post
          &ldquo;Version 2.4&rdquo; if that is how your users think about the product. The page keeps it, in order,
          with everything that came after.{" "}
          <Link href={howToWrite.path}>How to write a changelog</Link> is what to put in each post.
        </p>
      </div>
      <Related
        links={[
          { href: howToWrite.path, label: howToWrite.crumb, text: howToWrite.summary },
          { href: publicChangelog.path, label: publicChangelog.crumb, text: publicChangelog.summary },
          { href: releaseNotes.path, label: releaseNotes.crumb, text: releaseNotes.summary },
        ]}
      />
      <p className="mt-8 text-graphite">
        <a href={signupHref("guide")} className="text-blue underline underline-offset-4 hover:text-ink">
          {hero.primaryCta.label}
        </a>{" "}
        when you want that list on your own URL.
      </p>
    </MarketingPage>
  );
}
