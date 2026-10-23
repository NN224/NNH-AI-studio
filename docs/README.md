# Project records: where everything lives

Every agent and every person working on this project reads this map first.
If something you want to write has no place below, ask the owner before inventing one.

## Read first, in this order
1. `docs/status.md`: where we are now, what is next, what waits on the owner.
2. `docs/decisions/`: every decision the owner made. These override any other doc.
3. `AGENTS.md`: how to work in this repo (rules, commands, patterns).

## Where each kind of record goes

| What | Where | Name |
|---|---|---|
| Where we are now, next steps, open questions | `docs/status.md` (one file, kept current, under 150 lines) | fixed |
| A decision (what was decided, why, by whom) | `docs/decisions/` (one decision per file) | `YYYY-MM-DD-short-topic.md` |
| What was done on a day | `docs/log/` (one file per day) | `YYYY-MM-DD.md` |
| A planned piece of work, spec or backlog item | `.scratch/<feature>/` | `spec.md` or `plan.md` |
| How-to guides that stay true (style, setup) | `docs/guides/` | `short-topic.md` |
| Which folder draws which page | `docs/guides/ui-map.md` | fixed |
| Database migrations | `drizzle/` | `NNNN_short_topic.sql` |

## Rules for records
- Before creating a file, search for an existing one on the same topic and update it instead.
- One topic per file. Short, clear, English file names in kebab-case.
- A changed decision gets a new decision file that names the one it replaces; the old file
  gets a first line `Replaced by: <file>`. Never silently edit history.
- After each piece of work: update `docs/status.md` and add lines to today's `docs/log/` file.
- Write dates as `YYYY-MM-DD`. No relative dates ("yesterday", "next week").

## Old material (read-only)
- `.ai-docs/`: written by earlier agents, partly wrong. Hints only, never requirements.
- `.context/`: local-only notes and handoffs up to 2026-10-23 (git-ignored, not on other
  machines). Do not add new files there; new records go in the places above.
