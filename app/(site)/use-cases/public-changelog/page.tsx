import type { Metadata } from "next";
import Link from "next/link";
import { UseCaseJsonLd } from "../../../json-ld";
import { liveChangelogs } from "../../content";
import { pageMetadata } from "../../metadata";
import { MarketingPage, Related, StartCta, prose } from "../../marketing-page";
import { guidesIndex, howToWrite, publicChangelog, releaseNotes, useCasesIndex, whatsNewWidget } from "../../marketing";

export const metadata: Metadata = pageMetadata(publicChangelog);

export default function PublicChangelogPage() {
  return (
    <MarketingPage
      label="Use case"
      title={publicChangelog.heading}
      lede="A public changelog is the list of what changed, in the order it happened, that anyone with the link can open next month."
      crumbs={[
        { href: "/", label: "Home" },
        { href: useCasesIndex.path, label: useCasesIndex.crumb },
        { href: publicChangelog.path, label: publicChangelog.crumb },
      ]}
    >
      <UseCaseJsonLd name={publicChangelog.heading} description={publicChangelog.description} path={publicChangelog.path} />
      <div className={prose}>
        <p>
          Most small teams already write this down. It ends up in a Notion page three clicks deep, a Slack channel
          customers never see, or a GitHub release written for the people who merged the pull request. The work
          happened. The people who use the product missed it, and support keeps answering questions about something
          that shipped weeks ago.
        </p>
        <p>
          UseChangelog publishes the page at <code>usechangelog.com/your-product</code>. The name is in the path, not
          on a subdomain. Posts run newest first. Anything you mark as coming soon stays at the top, above what
          already shipped. Each post has a title, a Markdown body, a tag (New, Improved or Fixed) and the day you
          published it. You can change that date. If you publish on Friday about something that went out on Monday,
          set it to Monday.
        </p>

        <h2>Drafts stay in the app</h2>
        <p>
          A draft is not on the page, not in the widget, and not in the sitemap. Publishing is the step that makes a
          post exist for readers. Unpublish it and it leaves the page again. Nothing half-written is public by
          accident.
        </p>

        <h2>Link it from where people already are</h2>
        <p>
          Put the URL in your docs, your site footer and the emails you already send. The page does not email anyone
          for you. If you also want the same posts inside the product, that is the{" "}
          <Link href={whatsNewWidget.path}>What&apos;s new widget</Link>. You still write the post once.
        </p>
        <p>
          {liveChangelogs.text}{" "}
          {liveChangelogs.links.map((link, i) => (
            <span key={link.href}>
              {i > 0 && " and "}
              <a href={link.href}>{link.label}</a>
            </span>
          ))}
          .
        </p>
      </div>
      <Related
        links={[
          { href: releaseNotes.path, label: releaseNotes.crumb, text: releaseNotes.summary },
          { href: whatsNewWidget.path, label: whatsNewWidget.crumb, text: whatsNewWidget.summary },
          { href: howToWrite.path, label: howToWrite.crumb, text: howToWrite.summary },
        ]}
      />
      <p className="mt-8 text-sm text-graphite">
        All three use cases are on the{" "}
        <Link href={useCasesIndex.path} className="text-blue underline underline-offset-4 hover:text-ink">
          use cases
        </Link>{" "}
        page. The longer version of the writing advice is in the{" "}
        <Link href={guidesIndex.path} className="text-blue underline underline-offset-4 hover:text-ink">
          guides
        </Link>
        .
      </p>
      <StartCta />
    </MarketingPage>
  );
}
