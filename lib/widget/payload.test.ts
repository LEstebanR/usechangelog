import { describe, expect, test } from "bun:test";
import { WIDGET_COPY } from "./copy";
import { widgetPayload } from "./payload";

const workspace = { name: "Acme", slug: "acme", widgetLang: "en" as const };
const post = {
  id: "1",
  title: "Dark mode",
  body: "Now **live**. <script>alert(1)</script>",
  category: "new" as const,
  type: "shipped" as const,
  publishedOn: "2026-09-30",
};

describe("widgetPayload", () => {
  test("links to the public page and renders bodies safely", () => {
    const payload = widgetPayload({ workspace, posts: [post], origin: "https://usechangelog.com", site: "https://www.usechangelog.com", lang: null });
    expect(payload.enabled).toBe(true);
    expect(payload.url).toBe("https://usechangelog.com/acme");
    expect(payload.name).toBe("Acme");
    expect(payload.posts[0].html).toBe("<p>Now <strong>live</strong>. &lt;script&gt;alert(1)&lt;/script&gt;</p>\n");
    expect(payload.posts[0]).not.toHaveProperty("body");
  });

  test("uses the workspace's language without an override", () => {
    const payload = widgetPayload({ workspace: { ...workspace, widgetLang: "de" }, posts: [], origin: "", site: "", lang: null });
    expect(payload.lang).toBe("de");
    expect(payload.copy).toEqual(WIDGET_COPY.de);
  });

  test("lets the embed's lang win, and ignores unknown ones", () => {
    expect(widgetPayload({ workspace, posts: [], origin: "", site: "", lang: "es" }).copy.title).toBe("Novedades");
    expect(widgetPayload({ workspace, posts: [], origin: "", site: "", lang: "xx" }).lang).toBe("en");
  });

  test("links Powered by UseChangelog with the workspace's slug as the campaign (#113)", () => {
    const payload = widgetPayload({ workspace, posts: [], origin: "https://usechangelog.com", site: "https://www.usechangelog.com", lang: "fr" });
    expect(payload.poweredByUrl).toBe(
      "https://www.usechangelog.com/?utm_source=widget&utm_medium=powered_by&utm_campaign=acme",
    );
    expect(payload.copy.poweredBy).toBe("Propulsé par");
  });

  test("says Powered by in every language", () => {
    for (const copy of Object.values(WIDGET_COPY)) expect(copy.poweredBy.length).toBeGreaterThan(0);
  });
});
