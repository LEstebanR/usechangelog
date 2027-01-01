import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MarketingNav, StartCta } from "./marketing-page";

const signupLinks = (html: string) => [...html.matchAll(/href="(\/signup[^"]*)"/g)].map((match) => match[1]);

describe("sign-up links on marketing pages", () => {
  test.each(["guide", "alternative"] as const)("the header and the closing CTA on a %s page carry its UTM", (source) => {
    const expected = `/signup?utm_source=${source}&amp;utm_medium=cta`;
    expect(signupLinks(renderToStaticMarkup(createElement(MarketingNav, { source })))).toEqual([expected]);
    expect(signupLinks(renderToStaticMarkup(createElement(StartCta, { source })))).toEqual([expected]);
  });

  test("without a source, both links stay untagged", () => {
    expect(signupLinks(renderToStaticMarkup(createElement(MarketingNav, {})))).toEqual(["/signup"]);
    expect(signupLinks(renderToStaticMarkup(createElement(StartCta, {})))).toEqual(["/signup"]);
  });
});
