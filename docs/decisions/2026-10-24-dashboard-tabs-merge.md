# Dashboard tabs: merge the profile pages, one content width, a useful side column

Date: 2026-10-24. Decided by: the owner. Status: decided, scheduled as the NEXT step, after the
site-wide glass look (`2026-10-24-one-look-site-wide.md`) is finished on every page. Nothing of
this starts before that.

## Decision

- Ten location tabs become seven: Overview, Reviews, Posts, Profile, Performance, AI assistant,
  and Settings as a gear icon at the end of the tab bar instead of a full tab.
- Profile absorbs Attributes, Media and Audit. Main column: the profile sections as expandable
  blocks (basic info, hours, description, location, attributes, photos, social). Side column,
  sticky: the audit result (completeness score and a "fix now" list; each item opens its section).
  Old routes `/attributes`, `/media`, `/audit` redirect into the matching Profile section.
- Every tab uses one content width (about 1280px), so moving between tabs never jumps between
  670px and full screen. Form-only pages may use a narrower reading column inside that frame.
- Tabs with list content get a side column with real information, never filler: Reviews (star
  distribution, reply rate, average reply time, most used templates); Posts (live Google preview
  while writing, last posts with views and clicks, a reminder after a quiet stretch). Performance
  and the AI assistant stay full width.

## Why

On a wide screen the narrow tabs leave most of the page empty and the product reads as having
little in it; four tabs are one job for the customer (a complete Google profile); ten tabs do not
fit a small laptop's tab bar.

## How to apply

When it starts: a prototype of the merged Profile tab on `/preview/design/` for the owner first,
then a written brief, then implementation sessions on Sonnet per `~/.claude/rules/common/delegation.md`,
reviewed and committed by the reviewing session.
