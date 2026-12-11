# Schema Generator plan

Status: ready-for-agent (phase 1 built 2026-12-12, waiting on review and commit)

Rules: `docs/decisions/2026-12-12-schema-generator.md`.

## Phase 1: LocalBusiness code from the profile (built)

- `lib/assistant/reports/schema-hours.ts`: regular hours with split nights merged; special hours.
- `lib/assistant/reports/schema-type.ts`: category -> type, @type array from additional categories.
- `lib/assistant/reports/schema-phone.ts`: international phone (libphonenumber-js).
- `lib/assistant/reports/schema-checks.ts`: errors, warnings, notes; details used.
- `local-business-schema.ts`: hidden address, `@id`, `logo`, `areaServed`, new content shape.
- `types.ts`: schema content with defaults, so reports saved before keep opening.
- `app/actions/assistant-reports/data-loaders.ts`: also reads additional categories, service
  area, special hours, live flag, last sync.
- UI (chat folder): `schema-report-body.tsx` (name field, copy blocked on errors, validator
  link), `schema-report-checks.tsx`, `schema-details-used.tsx`; keys in `messages/*.json`.
- Tests: `schema-hours`, `schema-type`, `schema-checks`, `local-business-schema`,
  `assistant-report-types`.

Acceptance (unit tests): XO Club real hours -> 7 specs 20:00-05:00; phone +971559971917;
NightClub; hidden address leaks no street or coordinates; empty profile invents nothing;
unmapped category -> LocalBusiness with a note; two profiles never mix values; an old saved
report still parses. Still to check by hand: the report in the app on localhost:5050.

## Phase 2: open status

- Add `openInfo` to `SYNC_READ_MASK` (`lib/google/business-locations.ts`), store it in
  `metadata`; CLOSED_PERMANENTLY becomes an error, CLOSED_TEMPORARILY a warning.

## Phase 3: custom schema

- New report kind for Event/MusicEvent (from a `posts` row of topic EVENT, or a prompt through
  `generateStructuredAI`), linked to the venue `@id`; `+04:00` times; offers only when a price is
  stated; a URL or price not in the prompt is dropped. Update -> BlogPosting with a page URL.
- Tests: event from a post, prompt without a date, hidden address, recurring night, coupon text
  never becomes an Event, a post from another location is refused, quota only on prompt runs.

## Phase 4: compare with my website

- Fetch the GBP website URL server-side (https only, timeout, size cap), extract JSON-LD and
  visible name, address, phone and hours, show each value with its source.
