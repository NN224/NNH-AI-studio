# Blueprint look for the whole public site

Date: 2026-10-26. Decided by: the owner ("I like this page and this design very much; apply it to
the whole site, page by page"). Builds on `2026-10-24-one-look-site-wide.md` (glass light stays the
base theme).

## Decision

The public site (homepage, pricing, features, compare, alternatives, about, contact, status,
privacy, terms, blog, free tools) and auth / onboarding / 404 use the design language of the
approved homepage prototype (`app/preview/design/home/`), inspired by the craft of Cloudflare's
Quick Tunnels page but not copied:

- blueprint frame: dashed rails on both sides of the content column, a dashed line between
  sections, small orange ticks at the corners, a faint grid only behind hero-like areas;
- a muted section index in the margin ("01", "02"…), hidden below lg;
- an orange eyebrow chip above each section title (clean sans, not a code font);
- large tight headlines with exactly one orange phrase (optionally one grey phrase);
- product moments instead of illustrations; diagrams with dashed arrows; numbered steps;
- hairline columns instead of heavy cards; one primary orange button per section at most.

Arabic copy follows the Google-style rule (formal MSA, "Google" in Latin, western digits); every
page in Arabic and English. The dashboard keeps its product (glass) UI; whether it adopts any of
this is a later owner call.

## How to apply

1. Real homepage + a shared kit in `components/marketing/blueprint/` (frame, eyebrow, headline,
   index), copy in messages.
2. Pages in three parallel batches with separate files; the reviewing session checks each page live
   in ar/en, desktop and mobile, including the "text touching a divider" scan, then commits to DEV.
