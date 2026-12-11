# Schema Generator: rules for the website schema code

Date: 2026-12-12. Decided by the owner, approving the reviewer's recommendations after a live
test on xoclubissam.com (GBP read through Composio, site JSON-LD and visible text compared).

## Decision

The Schema Generator is the existing `schema` assistant report (Assistant tab,
`lib/assistant/reports/local-business-schema.ts`), upgraded. No new surface.

- The Google Business Profile stays read-only; nothing is published automatically.
- One business entity. `@type` comes from the primary category with exact mappings only; an
  additional category that maps exactly to another type is added as an `@type` array.
  `hookah_bar` -> LocalBusiness, `spa` -> HealthAndBeautyBusiness, `disco` -> NightClub,
  `dental_clinic` -> Dentist; `lounge` stays BarOrPub, `barber_shop` stays HairSalon.
- Hidden address (`serviceArea.businessType` CUSTOMER_LOCATION_ONLY): no `address` and no
  `geo`, ever (the sync back-fills coordinates from Places). `areaServed` from the service-area
  places; the owner is told Google needs an address for LocalBusiness.
- Values are never invented. Missing name or address is an error and blocks copying; other gaps
  are warnings; notes (hidden address, general type, name check) are listed apart.
- A client-only "name as on your website" field changes the code, never the profile.
- The report is a saved snapshot showing the profile sync date.
- Phone in international form; a night past midnight is one specification; special hours use
  `validFrom`/`validThrough` on the opening day, with a warning to show them on the page.
- `@id` is `<origin>/#nightclub` for a NightClub, `<origin>/#business` otherwise (owner's club
  templates, 2026-12-12). The code is the templates' home-page `@graph`: ImageObject `#logo`,
  Organization `#org`, the venue (`parentOrganization` -> `#org`) and WebSite `#website`, built
  at display time. Values the profile lacks (email, price range, page title, WebPage) are left out.
- No `aggregateRating` by default. Google's review-snippet guide calls self-serving ratings
  ineligible, while the owner has seen stars appear; a later opt-in (off by default, value from
  GBP and visible on the page) is planned.

## Later phases, approved

- Add `openInfo` to the sync read mask; a permanently closed profile becomes an error.
- Event code (built 2026-12-12, from posts only): the owner's event template; `location` links
  `#nightclub`, `organizer` links `#org`; page address and end time are typed on the report page
  and never saved.
- Custom schema: Event/MusicEvent from an existing GBP event post (no model) or a prompt (the
  model extracts fields, code builds the JSON-LD). One dated event per own page; `endDate`
  suggested from closing time and confirmed by the user; a note that Google's event experience
  is not offered in the UAE. Update -> BlogPosting only when a news page exists. No standalone
  Offer in v1. Prompt runs count against `aiReportsPerMonth`; runs from a post are free.
  MusicEvent is the default for nightclubs.
- "Compare with my website": reads only the GBP website URL and shows conflicting values with
  their sources, without picking one.

## References

Google Search Central (developers.google.com/search/docs/appearance/structured-data/):
`local-business`, `event` (region list has no UAE), `sd-policies`, `review-snippet`, `article`,
`faqpage` (FAQ rich result removed 7 May 2026). Schema.org: `DayOfWeek`, `Offer`, `NightClub`.
