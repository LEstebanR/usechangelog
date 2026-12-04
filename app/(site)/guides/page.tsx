import type { Metadata } from "next";
import Link from "next/link";
import { CollectionJsonLd } from "../../json-ld";
import { pageMetadata } from "../metadata";
import { MarketingPage, PageList, prose } from "../marketing-page";
import { guidePages, guidesIndex, useCasePages, useCasesIndex } from "../marketing";

export const metadata: Metadata = pageMetadata(guidesIndex);

export default function GuidesPage() {
  return (
    <MarketingPage
      label={guidesIndex.crumb}
      title={guidesIndex.heading}
      lede="Two short guides. One is about the post itself. The other is about whether you wanted a changelog or release notes."
      crumbs={[
        { href: "/", label: "Home" },
        { href: guidesIndex.path, label: guidesIndex.crumb },
      ]}
    >
      <CollectionJsonLd
        name={guidesIndex.heading}
        description={guidesIndex.description}
        path={guidesIndex.path}
        items={guidePages.map((page) => ({ name: page.crumb, path: page.path }))}
      />
      <PageList pages={guidePages} />
      <div className={`mt-8 ${prose}`}>
        <p>
          These are about the writing. For the product itself, see the{" "}
          {useCasePages.map((page, i) => (
            <span key={page.path}>
              {i > 0 && (i === useCasePages.length - 1 ? " and the " : ", the ")}
              <Link href={page.path}>{page.crumb.toLowerCase()}</Link>
            </span>
          ))}
          . They are listed together under <Link href={useCasesIndex.path}>use cases</Link>.
        </p>
      </div>
    </MarketingPage>
  );
}
