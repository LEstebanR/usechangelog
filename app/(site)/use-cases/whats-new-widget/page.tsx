import type { Metadata } from "next";
import Link from "next/link";
import { UseCaseJsonLd } from "../../../json-ld";
import { widget } from "../../content";
import { pageMetadata } from "../../metadata";
import { MarketingPage, Related, StartCta, prose } from "../../marketing-page";
import { WIDGET_LANGS } from "@/lib/widget/copy";
import { publicChangelog, releaseNotes, useCasesIndex, whatsNewWidget } from "../../marketing";

const langCodes = WIDGET_LANGS.join(", ");

export const metadata: Metadata = pageMetadata(whatsNewWidget);

export default function WhatsNewWidgetPage() {
  return (
    <MarketingPage
      label="Use case"
      title={whatsNewWidget.heading}
      lede="The public page is where someone goes on purpose. The widget is how the same product updates show up inside the app, for people who will never open a changelog URL."
      crumbs={[
        { href: "/", label: "Home" },
        { href: useCasesIndex.path, label: useCasesIndex.crumb },
        { href: whatsNewWidget.path, label: whatsNewWidget.crumb },
      ]}
    >
      <UseCaseJsonLd name={whatsNewWidget.heading} description={whatsNewWidget.description} path={whatsNewWidget.path} />
      <div className={prose}>
        <p>
          You add one script tag. It loads <code>widget.js</code> with your project&apos;s key. By default it draws a
          &ldquo;What&apos;s new&rdquo; button. If you already have a place for it, set <code>data-trigger</code> to a
          CSS selector, such as <code>#whats-new</code>, and that element opens the panel instead.
        </p>
      </div>
      <figure className="my-6 border border-hairline bg-wash">
        <figcaption className="border-b border-hairline px-5 py-3 text-sm text-graphite">
          The shape of the snippet. Your key, and the copy for HTML, Next.js and Vite, are in Settings.
        </figcaption>
        <pre className="overflow-x-auto p-5 font-mono text-[0.82rem] leading-relaxed text-ink">
          <code translate="no">{widget.snippet}</code>
        </pre>
      </figure>
      <div className={prose}>
        <p>
          The panel lists your latest published posts, with the same tags and dates as the{" "}
          <Link href={publicChangelog.path}>public changelog</Link>. &ldquo;View all updates&rdquo; opens that page.
          Drafts never appear. If nothing is published yet, the widget stays hidden. That is not an error, and it
          does not show an empty box.
        </p>

        <h2>The chrome can change language. The posts don&apos;t.</h2>
        <p>
          The button, the title, the tags and the dates can be English, Spanish, Portuguese, French or German. You
          pick one in Settings, and that choice covers the widget and the public page together. A single page can
          override it with <code>lang</code> on the script (<code>{langCodes}</code>), which is what a site that
          already switches language wants. The posts themselves are never translated. You write them once, in the
          language you write to your users.
        </p>

        <h2>It stays out of your page&apos;s way</h2>
        <p>
          The widget doesn&apos;t set cookies, and it doesn&apos;t track readers. It draws in a shadow DOM, so your
          CSS and its CSS leave each other alone. If the page has a Content Security Policy, Settings shows the two
          directives to allow: the script, and the request it makes for your posts. Without them, the browser blocks
          the widget and nothing appears.
        </p>
        <p>
          You still write one post. The page and the widget both read it after you publish. What that post
          should say is covered under <Link href={releaseNotes.path}>release notes</Link>.
        </p>
      </div>
      <Related
        links={[
          { href: publicChangelog.path, label: publicChangelog.crumb, text: publicChangelog.summary },
          { href: releaseNotes.path, label: releaseNotes.crumb, text: releaseNotes.summary },
        ]}
      />
      <StartCta />
    </MarketingPage>
  );
}
