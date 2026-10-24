# Work on DEV, merge to main when ready

Date: 2026-10-23. Decided by: the owner.

## Decision

All work happens on the `DEV` branch. The owner tests locally on `localhost:5050` (his Google OAuth client allows it) and merges `DEV` into `main` when everything is right. `main` deploys to nnh.ae.

## Why

Every change on `main` went live at once, before the owner could see it.

## How to apply

Agents never commit, push or merge (changed 2026-10-24: the reviewing session does, see
`2026-10-24-reviewer-commits-to-dev.md`). After a `main` deploy that touches `lib/inngest/`, run `curl -X PUT https://nnh.ae/api/inngest`.
