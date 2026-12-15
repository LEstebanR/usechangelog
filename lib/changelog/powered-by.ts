// The "Powered by UseChangelog" link on a customer's widget and public page (#113), tagged so
// visits and sign-ups can be traced to the changelog that sent them. `site` is our own origin
// (siteUrl()), or "" for a link on our own domain.
export type PoweredBySource = "widget" | "public_changelog";

export function poweredByUrl(site: string, source: PoweredBySource, slug: string) {
  const params = new URLSearchParams({ utm_source: source, utm_medium: "powered_by", utm_campaign: slug });
  return `${site}/?${params}`;
}
