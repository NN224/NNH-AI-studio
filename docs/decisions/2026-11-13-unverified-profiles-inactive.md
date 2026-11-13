# A profile Google does not report live is shown but never activated

Date: 2026-11-13. Decided by: the owner ("card without activation").

## Decision

A Google Business Profile that is not live for its manager (verification required, or
suspended / disabled: Google's `metadata.hasVoiceOfMerchant` is not `true`) appears on the
locations page as a calm card that says it needs verification on Google, with a link to Google
Business Profile and a "remove from list" action. It is not activated: no review / media /
posts / DNA sync, no AI, no dashboard tabs, no writes to Google, and it does not count toward
the plan's location cap or the billed quantity. When a later sync finds it live it activates by
itself and the plan cap is applied then.

## Why

An unverified profile ("Disco Dubai") was imported as a normal location: it took a plan slot,
every Google call for it failed ("The caller does not have permission") and nothing on it could
work. Hiding it would leave the customer asking where the profile went.

## How to apply

`locations.is_live_on_google` (migration 0066) is the single source of truth, set by
`sync-locations`. The copy must not claim more than Google tells us: "not verified yet, or not
active". Anything new that iterates locations or calls Google per location must skip not-live
ones (`locationSyncSkipReason`, `lib/locations/google-live.ts`); location actions are gated in
one place, `verifyLocationOwnership` in `lib/safe-action.ts`.
