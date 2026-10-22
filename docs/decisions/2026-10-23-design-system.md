# Design system with split token files

Date: 2026-10-23. Decided by: the owner.

## Decision
Every colour, font, size, radius and shadow is defined once, in its own file under `styles/tokens/` (`colors.css`, `typography.css`, `spacing.css`, `radius.css`, `shadows.css`), imported by `app/globals.css`. Component shapes live once in `components/ui/`. Names describe the role (page background, card, border, text, action), not the colour. First the site is converted with no visible change; only after that does the owner change the look (possibly a light look).

## Why
Colours and sizes were hardcoded in hundreds of places, so changing the look meant editing hundreds of files.

## How to apply
Plan and progress: `.scratch/design-system/plan.md`. After the conversion, new hardcoded colours are blocked by a check.
