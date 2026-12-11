import { describe, expect, it } from "@jest/globals";
import { homepageGraph } from "@/lib/assistant/reports/schema-graph";
import { jsonLdScriptTag } from "@/lib/assistant/reports/local-business-schema";

const VENUE = {
  "@context": "https://schema.org",
  "@type": "NightClub",
  "@id": "https://club.example/#nightclub",
  name: "Club One",
  url: "https://club.example/en/",
  logo: "https://club.example/logo.png",
  telephone: "+97140000000",
  address: { "@type": "PostalAddress", addressCountry: "AE" },
  sameAs: ["https://instagram.com/clubone"],
};

describe("homepageGraph", () => {
  it("links logo, organization, venue and website by @id", () => {
    const graph = homepageGraph(VENUE)["@graph"] as Record<string, unknown>[];
    expect(graph.map((node) => node["@id"])).toEqual([
      "https://club.example/#logo",
      "https://club.example/#org",
      "https://club.example/#nightclub",
      "https://club.example/#website",
    ]);
    expect(graph[1]).toEqual({
      "@type": "Organization",
      "@id": "https://club.example/#org",
      name: "Club One",
      url: "https://club.example/",
      logo: { "@id": "https://club.example/#logo" },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+97140000000",
        contactType: "customer service",
        areaServed: "AE",
      },
      sameAs: ["https://instagram.com/clubone"],
    });
    expect(graph[2]).toMatchObject({
      url: "https://club.example/en/",
      logo: { "@id": "https://club.example/#logo" },
      parentOrganization: { "@id": "https://club.example/#org" },
    });
    expect(graph[2]).not.toHaveProperty("@context");
    expect(graph[3]).toEqual({
      "@type": "WebSite",
      "@id": "https://club.example/#website",
      url: "https://club.example/",
      name: "Club One",
      publisher: { "@id": "https://club.example/#org" },
    });
  });

  it("adds nothing the profile lacks", () => {
    const { logo: _logo, telephone: _phone, sameAs: _same, ...bare } = VENUE;
    const graph = homepageGraph(bare)["@graph"] as Record<string, unknown>[];
    expect(graph.map((node) => node["@type"])).toEqual(["Organization", "NightClub", "WebSite"]);
    expect(graph[0]).not.toHaveProperty("contactPoint");
    expect(graph[0]).not.toHaveProperty("logo");
    expect(graph[1]).not.toHaveProperty("logo");
  });

  it("leaves a venue without a website alone", () => {
    const { "@id": _id, ...noSite } = VENUE;
    expect(homepageGraph(noSite)).toBe(noSite);
  });

  it("orders the keys of every graph node in the script tag", () => {
    const tag = jsonLdScriptTag(homepageGraph(VENUE));
    const venue = tag.slice(tag.indexOf('"@type": "NightClub"'));
    expect(venue.indexOf('"@id"')).toBeLessThan(venue.indexOf('"name"'));
    expect(venue.indexOf('"name"')).toBeLessThan(venue.indexOf('"parentOrganization"'));
  });
});
