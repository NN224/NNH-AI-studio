# Component organization: one building block per job, clear places, nothing unused

Date: 2026-10-23. Decided by: the owner.

## Decision
- Every repeated UI piece comes from one component in `components/ui/`: `Button`, `Card`
  (`size="compact"` for a single padded box), `Input`, `Textarea`, `Select`, `Checkbox`,
  `Switch`, `Table`, `Badge`, `EmptyState` (any "nothing here yet" screen), `SectionHeader`,
  `Skeleton` / `PageSkeleton`, dialogs and menus. No hand-built copies.
- Where files live:
  - `components/ui/`: base building blocks, no product logic.
  - `components/<area>/`: a product area used across pages (auth, marketing, chat widget,
    locations list, reviews). Keep an area's pieces together even if one piece has one user.
  - `app/**/_components/`: a feature that belongs to one page or tab lives next to it (the
    location assistant, brand DNA in location settings, owner diagnostics).
  - Folder names use `_components` (never a plain `components` folder inside `app/`).
- Nothing duplicated and nothing unused: code that no page or test uses is deleted after
  checking it is truly unused (search for every import, dynamic import and string reference).
- Files stay small (see `2026-10-23-project-records-and-file-rules.md`).

## Why
The owner wants every change made in one place and applied everywhere, with no random or
dead files. Cards, fields and empty screens were built by hand in dozens of files.

## How to apply
New UI uses only the building blocks above; `scripts/check-design-tokens.sh` blocks raw
colours and raw buttons and will grow to block the other hand-built copies.

## Addendum 2026-10-23: every page owns its look
The owner will redesign whole pages and tabs, not only colours. So:
- Each page or dashboard tab keeps everything that only it shows in its own `_components`
  folder, one file per section (header, stats, list, each dialog). Redesigning a page means
  editing that folder only.
- `components/<area>/` keeps only pieces used by two or more pages; `components/ui/` keeps
  the base building blocks; `components/layout/` the dashboard shell.
- A page never imports another page's `_components`. If two pages need it, it moves to
  `components/<area>/`.
- The map of which folder draws which page: `docs/guides/ui-map.md`.

