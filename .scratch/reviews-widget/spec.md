# Reviews widget (embed on the venue's own website)

Status: needs-triage

Owner asked on 2026-10-21 to record this and build it fully later (not now).

## Idea

Competitors (Elfsight, Trustindex, EmbedSocial, Birdeye) give each business a small
embed code. Pasted into the venue's own website, it shows the Google rating, review count
and latest reviews, and updates itself as new reviews arrive.

## Why it fits us

- We already sync each location's Google reviews with the owner's consent, so no new data source is needed.
- Free plan shows "Powered by NNH" with a link: free marketing and backlinks for us. Paid plans hide it.
- A widget live on the customer's site makes cancelling less likely.

## First version (proposal, not yet approved in detail)

- Two layouts: a small rating badge, and a carousel or list of latest reviews.
- Works on any website (script embed), Arabic + English, light + dark.
- Dashboard page with a live preview and a "Copy code" button.
- "Powered by NNH" on the free plan only.

## Constraints and open questions

- Verify Google's current terms before building, using Google's own policy pages; vendor blogs are not enough. Points to check:
  - Author attribution.
  - A link back to the review on Google.
  - Whether filtering by rating ("only show 4–5 stars") is allowed.
  - Caching rules for Business Profile API data.
- Do NOT promise star rich results in Google Search: Google does not show them for reviews a business publishes about itself.
- Locations where Google withholds reviews (e.g. the AVENUE case: count reported, no review texts) would show an empty widget. Decide what to display then.
- Needs a public, cached, read-only endpoint. This is an exception to the "server actions, not REST" rule, so it must be rate limited and expose only public review fields.

## Comments
