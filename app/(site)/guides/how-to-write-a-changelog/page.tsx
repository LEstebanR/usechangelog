import type { Metadata } from "next";
import Link from "next/link";
import { TITLE_MAX } from "@/lib/posts/form";
import { GuideJsonLd } from "../../../json-ld";
import { pageMetadata } from "../../metadata";
import { MarketingPage, Related, prose } from "../../marketing-page";
import {
  changelogVsReleaseNotes,
  guideDate,
  guidesIndex,
  howToWrite,
  publicChangelog,
  whatsNewWidget,
} from "../../marketing";
import { hero, signupHref } from "../../content";

export const metadata: Metadata = pageMetadata(howToWrite);

export default function HowToWritePage() {
  return (
    <MarketingPage
      label="Guide"
      signupSource="guide"
      title={howToWrite.heading}
      lede="A changelog fails when it is written for the person who shipped the change. Write it for the person who has to use it."
      updated={guideDate.label}
      crumbs={[
        { href: "/", label: "Home" },
        { href: guidesIndex.path, label: guidesIndex.crumb },
        { href: howToWrite.path, label: howToWrite.crumb },
      ]}
    >
      <GuideJsonLd
        headline={howToWrite.heading}
        description={howToWrite.description}
        path={howToWrite.path}
        datePublished={guideDate.iso}
        dateModified={guideDate.iso}
      />
      <div className={prose}>
        <h2>Start from the sentence they would repeat</h2>
        <p>
          If a teammate asked &ldquo;what shipped?&rdquo;, the answer is the post. &ldquo;Search finds invoices while
          you type&rdquo; is that sentence. &ldquo;Refactor the invoice query and add a trigram index&rdquo; is the
          work you did to get there. Put the sentence in the title. Keep the mechanism for the body, and only if a
          user needs it to succeed.
        </p>

        <h2>One change per post</h2>
        <p>
          A reader skims. A post that lists twelve things is a dump, and the one they cared about is in the middle.
          Split them. If two changes only make sense together, say so in one post and leave the rest out.
        </p>
        <p>
          The title has to carry the decision to keep reading. Keep it under {TITLE_MAX} characters. That is also the
          limit when you publish with UseChangelog, and it is a good limit even when you don&apos;t.
        </p>

        <h2>Say what they can do now</h2>
        <p>Lead with the outcome, then the place they&apos;ll find it.</p>
        <p>
          <strong>Weak:</strong> Added CSV serialization to the report service.
        </p>
        <p>
          <strong>Strong:</strong> Export any report to CSV from the Share menu. The columns match what you see on
          screen.
        </p>
        <p>
          The second one tells them it exists, where it is, and what they get. The first one tells them you were busy.
        </p>

        <h2>Tag it honestly</h2>
        <p>
          New means it wasn&apos;t there. Improved means it was, and it&apos;s better. Fixed means it was wrong.
          Don&apos;t tag a fix as New to make a quiet week look bigger. People learn the tags. Once New means
          &ldquo;anything&rdquo;, they stop reading it.
        </p>

        <h2>Date the day it shipped</h2>
        <p>
          A changelog is a record, not a post you backdate for effect. If you publish on Friday about something that
          went out on Monday, set the date to Monday. Readers use the date to decide whether an entry is about the
          problem they have today.
        </p>

        <h2>Coming soon is a promise</h2>
        <p>
          A line about work that is actually on the way is useful. People stop asking, and they know you aren&apos;t
          surprised by the gap. A line you don&apos;t intend to ship, or a date you already know is fiction, trains
          them to ignore the page. If it slips, change the entry or take it down. Don&apos;t leave a stale promise at
          the top of the list, which is where &ldquo;coming soon&rdquo; sits.
        </p>

        <h2>Leave the rest in the pull request</h2>
        <p>
          Commit hashes, migrations and the name of an internal service belong in GitHub, where the next developer
          will look. Link out if a user truly needs a migration step. Don&apos;t paste the pull request into the
          changelog and call it done.{" "}
          <Link href={changelogVsReleaseNotes.path}>Changelog or release notes</Link> is the longer version of which
          note belongs where.
        </p>

        <h2>Put the page where they already are</h2>
        <p>
          The best changelog doesn&apos;t require a separate habit. Link it from the footer, the docs and the release
          email you already send. An in-app What&apos;s new panel reaches people who will never visit the URL. Write
          the post once. Both should show it, and nothing should show it before you meant to publish.
        </p>
        <p>
          In UseChangelog a post is a title, a Markdown body and a tag. Drafts stay private. The{" "}
          <Link href={publicChangelog.path}>public changelog</Link> and the{" "}
          <Link href={whatsNewWidget.path}>What&apos;s new widget</Link> only list what you published.
        </p>
      </div>
      <Related
        links={[
          { href: changelogVsReleaseNotes.path, label: changelogVsReleaseNotes.crumb, text: changelogVsReleaseNotes.summary },
          { href: publicChangelog.path, label: publicChangelog.crumb, text: publicChangelog.summary },
          { href: whatsNewWidget.path, label: whatsNewWidget.crumb, text: whatsNewWidget.summary },
        ]}
      />
      <p className="mt-8 text-graphite">
        <a href={signupHref("guide")} className="text-blue underline underline-offset-4 hover:text-ink">
          {hero.primaryCta.label}
        </a>{" "}
        when you want the page and the widget. The post is yours either way.
      </p>
    </MarketingPage>
  );
}
