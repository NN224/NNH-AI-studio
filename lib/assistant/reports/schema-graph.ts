// lib/assistant/reports/schema-graph.ts
// The home-page @graph of the owner's club template (decision 2026-12-12): logo, Organization,
// the venue and WebSite, linked by @id. Built at display time from the stored venue entity, so
// saved reports get it too. Only values the profile gives: no email, price range or page title.
type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const filled = (node: Json): Json =>
  Object.fromEntries(Object.entries(node).filter(([, value]) => value !== null && value !== undefined && value !== ""));

/** The venue JSON-LD as a linked @graph; without a website there is no @id and it stays alone. */
export function homepageGraph(venue: Json): Json {
  const id = venue["@id"];
  if (typeof id !== "string" || !URL.canParse(id)) return venue;
  const home = `${new URL(id).origin}/`;
  const ref = (fragment: string): Json => ({ "@id": `${home}#${fragment}` });
  const logo = typeof venue.logo === "string" ? venue.logo : "";
  const logoRef = logo === "" ? null : ref("logo");
  const country = isObject(venue.address) ? venue.address.addressCountry : null;
  const { "@context": context, ...venueFields } = venue;

  const organization = filled({
    "@type": "Organization",
    ...ref("org"),
    name: venue.name,
    url: home,
    logo: logoRef,
    contactPoint:
      typeof venue.telephone === "string"
        ? filled({
            "@type": "ContactPoint",
            telephone: venue.telephone,
            contactType: "customer service",
            areaServed: country,
          })
        : null,
    sameAs: venue.sameAs,
  });
  const site = filled({
    "@type": "WebSite",
    ...ref("website"),
    url: home,
    name: venue.name,
    publisher: ref("org"),
  });
  const graph = [
    logoRef && { "@type": "ImageObject", ...logoRef, url: logo },
    organization,
    filled({ ...venueFields, logo: logoRef, parentOrganization: ref("org") }),
    site,
  ].filter(Boolean);
  return { "@context": context ?? "https://schema.org", "@graph": graph };
}
