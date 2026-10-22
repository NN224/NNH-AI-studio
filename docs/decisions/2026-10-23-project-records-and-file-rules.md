# Project records and file rules

Date: 2026-10-23. Decided by: the owner.

## Decision
Everything done or decided is recorded in the places listed in `docs/README.md`: current state in `docs/status.md`, decisions in `docs/decisions/`, daily work in `docs/log/`, planned work in `.scratch/<feature>/`. No random or duplicate files: before creating anything, check that it does not already exist. Files stay small and split by topic with clear names: code files aim for under 300 lines and must not pass 400; docs stay under 150 lines.

## Why
The project had stale docs in several places, junk files at the root, and files over 1,000 lines. The owner wants every agent to find the truth in one known place.

## How to apply
Applies to every agent (rules in `AGENTS.md`). Existing oversized files are split when someone does real work in them; never grow them further.
