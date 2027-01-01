import { UseCaseJsonLd } from "../../json-ld";
import { MarketingPage, Related, StartCta, prose } from "../marketing-page";
import { type MarketingEntry, publicChangelog, releaseNotes, whatsNewWidget } from "../marketing";

// The shell of /alternatives/<competitor>: what is happening to their tool, how to get the
// data out, how to start in UseChangelog, and what we don't do. Every section is the page's
// own text, so each claim can be checked against that tool and against production.
export function AlternativePage({
  entry,
  lede,
  children,
}: {
  entry: MarketingEntry;
  lede: string;
  children: React.ReactNode;
}) {
  return (
    <MarketingPage
      label="Alternative"
      signupSource="alternative"
      title={entry.heading}
      lede={lede}
      crumbs={[
        { href: "/", label: "Home" },
        { href: entry.path, label: entry.crumb },
      ]}
    >
      <UseCaseJsonLd name={entry.heading} description={entry.description} path={entry.path} />
      <div className={prose}>{children}</div>
      <Related
        links={[publicChangelog, whatsNewWidget, releaseNotes].map((page) => ({
          href: page.path,
          label: page.crumb,
          text: page.summary,
        }))}
      />
      <StartCta source="alternative" />
    </MarketingPage>
  );
}
