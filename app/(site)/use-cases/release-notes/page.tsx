import type { Metadata } from "next";
import Link from "next/link";
import { TITLE_MAX } from "@/lib/posts/form";
import { UseCaseJsonLd } from "../../../json-ld";
import { pageMetadata } from "../../metadata";
import { MarketingPage, Related, StartCta, prose } from "../../marketing-page";
import {
  changelogVsReleaseNotes,
  howToWrite,
  publicChangelog,
  releaseNotes,
  useCasesIndex,
  whatsNewWidget,
} from "../../marketing";

export const metadata: Metadata = pageMetadata(releaseNotes);

export default function ReleaseNotesPage() {
  return (
    <MarketingPage
      label="Use case"
      title={releaseNotes.heading}
      lede="A GitHub release is a good record for the people who merged the pull request. It is a poor one for the person who has to use what shipped."
      crumbs={[
        { href: "/", label: "Home" },
        { href: useCasesIndex.path, label: useCasesIndex.crumb },
        { href: releaseNotes.path, label: releaseNotes.crumb },
      ]}
    >
      <UseCaseJsonLd name={releaseNotes.heading} description={releaseNotes.description} path={releaseNotes.path} />
      <div className={prose}>
        <p>
          Release notes and a changelog get mixed up, and the mix-up is why users don&apos;t read them. The note your
          users needed says what they can do now, and where. The commit message says what you changed in the code.
          Write the first one. Keep the second in Git.
        </p>
        <p>
          One change per post. A title a person can skim, under {TITLE_MAX} characters, and a short Markdown body that
          starts with the outcome.
        </p>
        <p>
          <strong>A release note:</strong> Export any report to CSV from the Share menu. The columns match what you
          see on screen.
        </p>
        <p>
          <strong>A commit message:</strong> Added CSV serialization to the report service (#482).
        </p>

        <h2>Tag it so the list stays honest</h2>
        <p>
          New means it was not there. Improved means it was, and it got better. Fixed means it was wrong. Mark a post
          Coming soon only when the work is real and on the way. The public page lists those first, above what
          already shipped. A promise you don&apos;t mean trains people to skip the top of the page.
        </p>

        <h2>If the note is already in the pull request</h2>
        <p>
          You don&apos;t have to write it twice. Add a Changelog section to the pull request description, with a title
          and a category. When it merges into your default branch, a GitHub Action sends that section to UseChangelog
          as a draft. You review it and publish. A pull request with an empty title, the usual case for a refactor or
          a docs change, is skipped. The workflow and the API key are in Settings.
        </p>
        <p>
          The draft is not public. Nothing reaches the{" "}
          <Link href={publicChangelog.path}>public changelog</Link> or the{" "}
          <Link href={whatsNewWidget.path}>widget</Link> until you publish it.{" "}
          <Link href={howToWrite.path}>How to write a changelog</Link> is the longer version of what belongs in the
          post, and <Link href={changelogVsReleaseNotes.path}>changelog or release notes</Link> is when you wanted a
          version note instead of a running list.
        </p>
      </div>
      <Related
        links={[
          { href: publicChangelog.path, label: publicChangelog.crumb, text: publicChangelog.summary },
          { href: howToWrite.path, label: howToWrite.crumb, text: howToWrite.summary },
          { href: changelogVsReleaseNotes.path, label: changelogVsReleaseNotes.crumb, text: changelogVsReleaseNotes.summary },
        ]}
      />
      <StartCta />
    </MarketingPage>
  );
}
