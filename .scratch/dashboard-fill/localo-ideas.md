# Filling the dashboard: ideas from Localo (owner screenshots, 2026-10-25)

Status: ready-for-human (owner agreed the five ideas on 2026-10-25; decision in docs/decisions/2026-10-25-overview-explains-and-acts.md; next: map existing code, then design the layout).

Rule for every idea: real data we already have, or data we can start storing. Never filler.

## Screen 1: Localo "My Business Profiles" (location list)

What they show per location: audit score ring (79%), rank + change, visibility % + change,
a Tasks count badge, a Reviews link, Open now.

For us (locations list / `single-location-showcase.tsx`):

- Profile completeness ring: we have it (Profile audit side column). Reuse the same score.
- "N things to fix" badge: count of the audit fix-now list. Opens Profile.
- Pending reviews count: we have `pendingReviewsCount`.
- Open now: `getOpenStatus` already exists.
- Skip: rank and visibility (we do not track rankings), the All active / Pinned / Inactive
  counters (meaningless with one or two locations).

## Screen 2: Localo "Profile dashboard" (one location home)

Layout lesson: a bento grid (one wide card + small stat cards, then 2/3 + 1/3 rows, then three
equal cards). Our Overview is one stacked column inside 1280px, which is why it reads empty.

| Localo card                                      | Our data                                                | Verdict                                          |
| ------------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------ |
| Header: name, address, stars, Open now           | have                                                    | keep (NarrativeHero)                             |
| Audit score trend (line over time)               | score now only, no history                              | needs a daily score snapshot table; later        |
| Visibility %, Average position                   | none (needs paid rank grid)                             | skip for now                                     |
| Profile views vs previous period                 | have (performance metrics)                              | yes, stat card                                   |
| New reviews                                      | have                                                    | yes, stat card                                   |
| Keywords with trend lines                        | GBP search keywords with monthly impressions (not rank) | yes: top 5 searches with impressions trend       |
| Tasks (3)                                        | audit fix-now list                                      | yes: top 3 fixes, each opens its Profile section |
| Reviews: "all handled" or latest pending         | have                                                    | yes                                              |
| Content calendar (posts, photos, offers as dots) | post dates (+ media dates)                              | yes: month calendar with dots, Publish button    |
| Competitors                                      | none                                                    | skip (would cost paid API calls)                 |

Do not copy: their blue, "Updated 54s ago" noise, the empty Competitors illustration.

## Owner correction (2026-10-25)

The first grid copied Localo card for card and was rejected: screenshots are for the idea, not the
layout. Localo is a metrics board (numbers here, generic tasks there). Our angle: every number comes
with its reason and an action the AI can do.

## Our own direction (draft, for discussion)

- Numbers that explain themselves: not "1446 views, -77" but the change plus the likely reason
  (fewer posts this week, a new 1-star review) and one button that acts on it.
- Tasks from the real profile, done by the AI: Localo's tasks are generic ("create citations");
  ours come from this profile's gaps and each has "Let the AI do it" with approval.
- A content calendar that fills itself: empty days show a drafted post ready to approve,
  instead of an empty grid with a Publish button.
- Reviews ready to send: not "all handled" or a count, but drafted replies to approve in place.
- Search terms tied to the profile: each top search says whether the description, categories and
  posts mention it, with a fix when they do not.

Layout comes after we agree on the content, and it is designed for these blocks, not borrowed.
