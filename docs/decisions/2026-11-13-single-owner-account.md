# One owner account: admin@nnh.ae

Date: 2026-11-13. Decided by: the owner.

## Decision

`nnh.ai.studio@gmail.com` no longer has owner access. The only account that opens
`/dashboard/owner` and runs owner actions is `admin@nnh.ae`.

## Why

The owner asked for it ("remove owner from it"); no reason given.

## How to apply

The list is `OWNER_EMAILS` in `lib/config/owner.ts`; `tests/unit/owner-emails.test.ts` guards it.
Add an email there only on the owner's word. Production has no database policy or function that
names either email (checked 2026-11-13), so the code list is the only gate.
