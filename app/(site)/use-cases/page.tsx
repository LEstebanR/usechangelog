import type { Metadata } from "next";
import Link from "next/link";
import { CollectionJsonLd } from "../../json-ld";
import { pageMetadata } from "../metadata";
import { MarketingPage, PageList, StartCta } from "../marketing-page";
import { changelogVsReleaseNotes, guidesIndex, howToWrite, useCasePages, useCasesIndex } from "../marketing";

export const metadata: Metadata = pageMetadata(useCasesIndex);

export default function UseCasesPage() {
  return (
    <MarketingPage
      label={useCasesIndex.crumb}
      title={useCasesIndex.heading}
      lede="A public page, a release note a user can actually read, and a panel inside the app. The posts are the same. These are the three things people use UseChangelog for."
      crumbs={[
        { href: "/", label: "Home" },
        { href: useCasesIndex.path, label: useCasesIndex.crumb },
      ]}
    >
      <CollectionJsonLd
        product
        name={useCasesIndex.heading}
        description={useCasesIndex.description}
        path={useCasesIndex.path}
        items={useCasePages.map((page) => ({ name: page.crumb, path: page.path }))}
      />
      <PageList pages={useCasePages} />
      <p className="mt-8 leading-relaxed text-graphite">
        The writing is in the{" "}
        <Link href={guidesIndex.path} className="text-blue underline underline-offset-4 hover:text-ink">
          guides
        </Link>
        :{" "}
        <Link href={howToWrite.path} className="text-blue underline underline-offset-4 hover:text-ink">
          how to write a changelog
        </Link>{" "}
        and{" "}
        <Link href={changelogVsReleaseNotes.path} className="text-blue underline underline-offset-4 hover:text-ink">
          changelog or release notes
        </Link>
        .
      </p>
      <StartCta />
    </MarketingPage>
  );
}
