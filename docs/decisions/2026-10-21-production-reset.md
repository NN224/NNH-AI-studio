# Production accounts reset

Date: 2026-10-21. Decided by: the owner.

## Decision

All production accounts were the owner's own test and demo accounts. The owner chose a full reset: only admin@nnh.ae and nnh.ai.studio@gmail.com remain (no Google links, no locations). Backup: `~/Backups/nnh-ai-studio/2026-10-21-before-reset.dump` on the owner's Mac.

## Why

Old test data was mixed with real behaviour checks.

## How to apply

Create new test accounts before live UI checks. Still confirm with the owner before deleting anything.

## Update 2026-10-26

Same reset again on the owner's word: the 5 test accounts made since 21 Oct and all their data were removed; the same two accounts remain. Backup: `~/Backups/nnh-ai-studio/2026-10-26-before-reset.dump`.

## Update 2026-11-13

Third reset on the owner's word ("remove every customer, email and business profile, keep only
admin@nnh.ae and nnh.ai.studio@gmail.com"), confirmed against the exact list including the Ora
profile linked to nnh.ai.studio@gmail.com. Backup:
`~/Backups/nnh-ai-studio/2026-11-13-before-reset.dump` (pg_dump -Fc, public + auth).
