# Dashboard colour: status and action carry colour, not only one orange button

Date: 2026-11-17. Decided by: the owner ("many places are dry; buttons must be coloured,
things must stand out and have a soul").

## Decision

The dashboard keeps its light surfaces and the orange brand, but colour is no longer limited
to one filled orange button per view:

- Buttons gain a fifth look, `soft` (tinted orange): the action that matters next to the one
  filled orange. `outline` stays for neutral actions. Still one filled orange per view.
- Icons that name a thing (a card's subject, a metric) sit on a tinted tile, `IconChip`, in the
  status or brand token that fits: reviews amber, posts and views blue, profile and calls green,
  directions orange, bookings red.
- Bars and fills are never black: rating bars amber, progress orange, complete green.
- Trend chips are tinted green or red, not outlined.

## Replaces

The colour part of `2026-10-24-one-orange-per-view-calls.md` and the "four button looks" line
of `2026-10-24-button-variants-and-glass-rules.md`. Their other rules stay.

## How to apply

Colour must mean something (action, status, category). No decorative gradients or coloured
backgrounds without a role. First applied to Overview, Performance and the list cards; the
other tabs follow the same roles.
