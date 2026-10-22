# Never claim a fix that was not seen working

Date: 2026-10-19. Decided by: the owner.

## Decision
Say "fixed" only after the problem was reproduced and the same reproduction passes after the change. Report each change with its level: verified in the real app, type-check/tests only, or not verified. Never write tests just to be able to say "done".

## Why
A redirect loop was reported fixed from a hypothesis and was still there after deploy. The owner cannot read code and relies on honest reports.

## How to apply
Reproduce first (a local production build or a headless browser with a real session), then confirm the same steps pass. Say plainly what was not verified.
