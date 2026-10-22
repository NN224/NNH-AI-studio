# Review and fix one page at a time, and finish it

Date: 2026-10-19 (finish rule 2026-10-21). Decided by: the owner.

## Decision
Work on one tab or page at a time: everything visible and everything behind it (components, actions, data, jobs), for every account type (free, paid via Stripe, hand-granted paid, expired Google link, new user). Fix every gap found before moving on; no "later" items. The owner tests, then the next page starts.

## Why
A broad all-tabs audit missed obvious problems the owner found in a minute (three "Add location" buttons). Gaps listed as "later" were never closed.

## How to apply
For each page: walk it live as several account types, click every non-destructive button, read its code paths, fix, verify in the browser, report, wait for the owner's test.
